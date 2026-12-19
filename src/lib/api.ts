/**
 * 线上接口：EdgeOne Functions + PostgreSQL，与 Web / Flutter 共用同一套 REST。
 * 基地址默认是线上站点，可用 `EXPO_PUBLIC_API_BASE` 覆盖（本地调试用）。
 */

export const API_BASE = (
  process.env.EXPO_PUBLIC_API_BASE || 'https://www.nognor.com'
).replace(/\/+$/, '');

/** 与后端白名单、app.json 的 scheme 三处保持一致（OAuth 原生回跳）。 */
export const REDIRECT_URI = 'com.rongon.blog.rn://auth';

export type AppErrorKind =
  | 'network'
  | 'timeout'
  | 'server'
  | 'notFound'
  | 'unauthorized'
  | 'cancelled'
  | 'decode'
  | 'unknown';

export class AppException extends Error {
  kind: AppErrorKind;
  status?: number;
  code?: string;
  serverMessage?: string;

  constructor(
    kind: AppErrorKind,
    options: { status?: number; code?: string; message?: string } = {},
  ) {
    super(options.message ?? kind);
    this.name = 'AppException';
    this.kind = kind;
    this.status = options.status;
    this.code = options.code;
    this.serverMessage = options.message;
  }

  get userMessage(): string {
    switch (this.kind) {
      case 'network':
        return '网络不可用，稍后再试';
      case 'timeout':
        return '请求超时，稍后再试';
      case 'server':
        return `服务端出错（${this.status ?? 500}），稍后再试`;
      case 'notFound':
        return '内容不存在或已被删除';
      case 'unauthorized':
        return this.serverMessage || '登录状态过期了，重新登录一下。';
      case 'cancelled':
        return '请求已取消';
      case 'decode':
        return this.serverMessage || '返回的数据格式不对';
      default:
        return this.serverMessage || '出了点问题';
    }
  }

  get retryable(): boolean {
    return (
      this.kind !== 'unauthorized' &&
      this.kind !== 'notFound' &&
      this.kind !== 'cancelled'
    );
  }
}

export interface AuthUser {
  id: string;
  login: string;
  name?: string | null;
  avatarUrl?: string | null;
}

export function displayNameOf(user: AuthUser | null | undefined): string {
  if (!user) return '';
  const name = user.name?.trim();
  return name || user.login.trim() || '匿名';
}

export interface Session {
  token: string;
  user: AuthUser;
}

export interface Comment {
  id: string;
  postSlug: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string;
  clientId?: string;
  /** 仅本地乐观更新时有：帖子还没发到服务端。 */
  pending?: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return fallback;
}

function errorFields(json: unknown): { code?: string; message?: string } {
  if (!isRecord(json)) return {};
  const err = json.error;
  if (typeof err === 'string') return { message: err };
  if (isRecord(err)) {
    return {
      code: typeof err.code === 'string' ? err.code : undefined,
      message: typeof err.message === 'string' ? err.message : undefined,
    };
  }
  if (typeof json.message === 'string') return { message: json.message };
  return {};
}

function normalizeUser(raw: unknown): AuthUser {
  const source = isRecord(raw) && isRecord(raw.user) ? raw.user : raw;
  if (!isRecord(source)) throw new AppException('decode');
  const id = asString(source.id);
  const login = asString(source.login);
  if (!id) throw new AppException('decode');
  const name = typeof source.name === 'string' ? source.name : null;
  const avatarUrl =
    typeof source.avatarUrl === 'string'
      ? source.avatarUrl
      : typeof source.avatar_url === 'string'
        ? source.avatar_url
        : null;
  return { id, login, name, avatarUrl };
}

function normalizeComment(raw: unknown): Comment {
  if (!isRecord(raw)) throw new AppException('decode');
  const id = asString(raw.id);
  if (!id) throw new AppException('decode');
  return {
    id,
    postSlug: asString(raw.postSlug),
    authorId: asString(raw.authorId),
    authorName: asString(raw.authorName),
    body: asString(raw.body),
    createdAt: asString(raw.createdAt),
    clientId: typeof raw.clientId === 'string' ? raw.clientId : undefined,
  };
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  token?: string;
  timeoutMs?: number;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token, timeoutMs = 15000 } = options;
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    clearTimeout(timer);
    if (timedOut) throw new AppException('timeout');
    if (error instanceof Error && error.name === 'AbortError') {
      throw new AppException('cancelled');
    }
    throw new AppException('network');
  }

  let text = '';
  try {
    text = await response.text();
  } catch (error) {
    clearTimeout(timer);
    if (timedOut) throw new AppException('timeout');
    if (error instanceof Error && error.name === 'AbortError') {
      throw new AppException('cancelled');
    }
    throw new AppException('network');
  }
  clearTimeout(timer);

  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = undefined;
    }
  }

  if (!response.ok) {
    const { code, message } = errorFields(json);
    if (response.status === 401) {
      throw new AppException('unauthorized', { status: 401, code, message });
    }
    if (response.status === 404) {
      throw new AppException('notFound', { status: 404, code, message });
    }
    if (response.status >= 500) {
      throw new AppException('server', { status: response.status, code, message });
    }
    throw new AppException('decode', { status: response.status, code, message });
  }

  if (response.status === 204 || text === '') return undefined as T;
  if (json === undefined) throw new AppException('decode');
  return json as T;
}

export async function exchangeCode(code: string): Promise<Session> {
  const data = await request<Record<string, unknown>>('/api/auth/token', {
    method: 'POST',
    body: { code },
  });
  const token = data && typeof data.token === 'string' ? data.token : '';
  if (!token || !isRecord(data)) throw new AppException('decode');
  return { token, user: normalizeUser(data) };
}

export async function fetchMe(token: string): Promise<AuthUser> {
  const data = await request<Record<string, unknown>>('/api/auth/me', { token });
  return normalizeUser(data);
}

export async function requestLogout(token: string): Promise<void> {
  await request<void>('/api/auth/logout', { method: 'POST', token });
}

export async function fetchComments(postSlug: string): Promise<Comment[]> {
  const data = await request<{ comments?: unknown }>(
    `/api/comments?post=${encodeURIComponent(postSlug)}`,
  );
  if (!isRecord(data) || !Array.isArray(data.comments)) {
    throw new AppException('decode');
  }
  return data.comments.map(normalizeComment);
}

export async function createComment(input: {
  postSlug: string;
  body: string;
  clientId: string;
  token: string;
}): Promise<Comment> {
  const { postSlug, body, clientId, token } = input;
  const data = await request<{ comment?: unknown }>('/api/comments', {
    method: 'POST',
    token,
    body: { postSlug, body, clientId },
  });
  if (!isRecord(data) || !data.comment) throw new AppException('decode');
  return normalizeComment(data.comment);
}

export async function removeComment(id: string, token: string): Promise<void> {
  await request<void>(`/api/comments/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}
