import { create } from 'zustand';
import {
  AppException,
  createComment,
  fetchComments,
  removeComment,
  type Comment,
} from './api';
import { displayNameOf } from './api';
import { useAuthStore } from './auth';

export interface CommentsEntry {
  status: 'loading' | 'ready' | 'error';
  list: Comment[];
  error: string | null;
}

interface CommentsState {
  bySlug: Record<string, CommentsEntry>;
}

/**
 * 每篇文章的评论列表 + 乐观增删，规则照 Flutter CommentsController：
 * 增：先 todo 临时评论（pending）上屏，服务端确认后换成真 id；失败就撤掉并把错误抛回 UI 恢复草稿。
 * 删：先从列表拿掉，失败再恢复；遇到 401 顺手清掉本地登录态。
 */
export const useCommentsStore = create<CommentsState>(() => ({ bySlug: {} }));

function entryOf(slug: string): CommentsEntry | undefined {
  return useCommentsStore.getState().bySlug[slug];
}

function setEntry(slug: string, entry: CommentsEntry): void {
  useCommentsStore.setState((state) => ({
    bySlug: { ...state.bySlug, [slug]: entry },
  }));
}

export async function loadComments(slug: string): Promise<void> {
  setEntry(slug, { status: 'loading', list: entryOf(slug)?.list ?? [], error: null });
  try {
    const list = await fetchComments(slug);
    setEntry(slug, { status: 'ready', list, error: null });
  } catch (error) {
    setEntry(slug, {
      status: 'error',
      list: [],
      error: error instanceof AppException ? error.userMessage : '评论加载失败',
    });
  }
}

/** 详情页挂载时调用；已有结果的不重复拉。 */
export function ensureCommentsLoaded(slug: string): void {
  const entry = entryOf(slug);
  if (entry && entry.status !== 'error') return;
  void loadComments(slug);
}

function newClientId(): string {
  const now = Date.now() * 1000;
  const random = Math.floor(Math.random() * 0xffffffff)
    .toString(16)
    .padStart(8, '0');
  return `app-rn-${now}-${random}`;
}

function expireIfUnauthorized(error: unknown): void {
  if (error instanceof AppException && error.kind === 'unauthorized') {
    void useAuthStore.getState().logout();
  }
}

export async function addComment(slug: string, body: string): Promise<void> {
  const auth = useAuthStore.getState();
  const { token, user } = auth;
  if (!token || !user) throw new Error('未登录');
  const trimmed = body.trim();
  if (!trimmed) return;
  const clientId = newClientId();
  const current = entryOf(slug) ?? { status: 'ready' as const, list: [], error: null };
  const optimistic: Comment = {
    id: `tmp-${clientId}`,
    postSlug: slug,
    authorId: user.id,
    authorName: displayNameOf(user),
    body: trimmed,
    createdAt: new Date().toISOString(),
    clientId,
    pending: true,
  };
  setEntry(slug, { status: 'ready', list: [optimistic, ...current.list], error: null });
  try {
    const saved = await createComment({ postSlug: slug, body: trimmed, clientId, token });
    const list = entryOf(slug)?.list ?? [];
    const rest = list.filter((c) => c.id !== optimistic.id);
    setEntry(slug, { status: 'ready', list: [saved, ...rest], error: null });
  } catch (error) {
    const rest = (entryOf(slug)?.list ?? []).filter((c) => c.id !== optimistic.id);
    setEntry(slug, { status: 'ready', list: rest, error: null });
    expireIfUnauthorized(error);
    throw error;
  }
}

export async function deleteComment(slug: string, target: Comment): Promise<void> {
  const { token } = useAuthStore.getState();
  if (!token) throw new Error('未登录');
  const before = entryOf(slug)?.list ?? [];
  setEntry(slug, {
    status: 'ready',
    list: before.filter((c) => c.id !== target.id),
    error: null,
  });
  try {
    await removeComment(target.id, token);
  } catch (error) {
    setEntry(slug, { status: 'ready', list: before, error: null });
    expireIfUnauthorized(error);
    throw error;
  }
}

/** 测试或退出后需要时重置（正常流程不调用）。 */
export function resetComments(): void {
  useCommentsStore.setState({ bySlug: {} });
}
