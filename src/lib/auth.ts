import * as Linking from 'expo-linking';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { create } from 'zustand';
import {
  API_BASE,
  AppException,
  REDIRECT_URI,
  exchangeCode,
  fetchMe,
  type AuthUser,
  type Session,
} from './api';

/**
 * 登录态与 Flutter 端一致：
 * - token + user 放系统安全存储（Android Keystore / iOS Keychain），不落普通偏好；
 * - 启动时先信任本地会话让界面可用，再向 /api/auth/me 校验，只有明确 401 才清；
 * - 退出登录只清本地，不调服务端（和 Flutter 一致）。
 */
const SESSION_KEY = 'nognor.session';

WebBrowser.maybeCompleteAuthSession();

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  /** 最近一次登录失败的原因，展示在「我的」页；登录成功后清空。 */
  error: string | null;
  /** 启动时本地会话是否已读完。Web 没有安全存储，直接视为读完。 */
  hydrated: boolean;
  setError: (error: string | null) => void;
  forget: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  error: null,
  hydrated: Platform.OS === 'web',
  setError: (error) => set({ error }),
  forget: async () => {
    try {
      if (Platform.OS !== 'web') await SecureStore.deleteItemAsync(SESSION_KEY);
    } catch {
      // 删不掉本地记录也照样退出当前会话
    }
    set({ user: null, token: null, error: null });
  },
  logout: () => get().forget(),
}));

export function isLoggedIn(state: Pick<AuthState, 'user' | 'token'>): boolean {
  return state.user !== null && state.token !== null;
}

async function readSavedSession(): Promise<Session | null> {
  if (Platform.OS === 'web') return null;
  try {
    const raw = await SecureStore.getItemAsync(SESSION_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Partial<Session>;
    if (
      saved &&
      typeof saved.token === 'string' &&
      saved.token &&
      saved.user &&
      typeof saved.user.id === 'string'
    ) {
      return { token: saved.token, user: saved.user };
    }
  } catch {
    // 损坏的本地记录当作没登录
  }
  return null;
}

async function saveSession(session: Session): Promise<void> {
  if (Platform.OS === 'web') return;
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
}

async function verifySession(saved: Session): Promise<void> {
  try {
    const user = await fetchMe(saved.token);
    const next: Session = { token: saved.token, user };
    await saveSession(next);
    // 只有当前 token 仍是这一个时才更新，避免退出后又被迟到的响应写回来
    if (useAuthStore.getState().token === saved.token) {
      useAuthStore.setState({ user: next.user, token: next.token });
    }
  } catch (error) {
    if (error instanceof AppException && error.kind === 'unauthorized') {
      if (useAuthStore.getState().token === saved.token) {
        await useAuthStore.getState().forget();
      }
    }
    // 网络抖动：保留本地登录态，真正写评论时后端 401 会再触发一次清理
  }
}

let hydrateStarted = false;

/** 启动时调用一次：读安全存储 → 先信任 → 后台校验。 */
export async function hydrateAuth(): Promise<void> {
  if (hydrateStarted) return;
  hydrateStarted = true;
  const saved = await readSavedSession();
  if (!saved) {
    useAuthStore.setState({ hydrated: true });
    return;
  }
  useAuthStore.setState({ token: saved.token, user: saved.user, hydrated: true });
  void verifySession(saved);
}

/** 深链里的 code 换会话。失败时保留当前会话，只记下 error 给「我的」页显示。 */
export async function completeLogin(code: string): Promise<void> {
  const current = useAuthStore.getState();
  try {
    const session = await exchangeCode(code);
    await saveSession(session);
    useAuthStore.setState({
      token: session.token,
      user: session.user,
      error: null,
    });
  } catch (error) {
    useAuthStore.setState({
      user: current.user,
      token: current.token,
      error:
        error instanceof AppException
          ? error.userMessage
          : '登录失败了，请再试一次。',
    });
  }
}

function extractCode(url: string): string | null {
  try {
    const parsed = Linking.parse(url);
    if (parsed.scheme !== 'com.rongon.blog.rn') return null;
    if (parsed.hostname !== 'auth' && parsed.path !== 'auth') return null;
    const raw = parsed.queryParams?.code;
    const code = Array.isArray(raw) ? raw[0] : raw;
    return typeof code === 'string' && code ? code : null;
  } catch {
    return null;
  }
}

let handlingCode: string | null = null;

/** 接住 `com.rongon.blog.rn://auth?code=...`；同一次回跳可能从多个入口到达，只处理一次。 */
export async function handleAuthUrl(url: string | null | undefined): Promise<void> {
  if (!url) return;
  const code = extractCode(url);
  if (!code || code === handlingCode) return;
  handlingCode = code;
  await completeLogin(code);
}

/**
 * 打开系统浏览器（Android Custom Tabs）去 GitHub 登录。
 * 返回 false 表示浏览器没能打开，UI 负责提示「没能打开浏览器，稍后再试。」。
 * 用户在浏览器里取消/返回不算失败，只是没有 code。
 */
export async function beginGithubLogin(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  useAuthStore.setState({ error: null });
  handlingCode = null;
  const url = `${API_BASE}/api/auth/github/login?redirect_uri=${encodeURIComponent(REDIRECT_URI)}`;
  try {
    const result = await WebBrowser.openAuthSessionAsync(url, REDIRECT_URI);
    if (result.type === 'success' && result.url) {
      await handleAuthUrl(result.url);
    }
    return true;
  } catch {
    return false;
  }
}

/** 根布局挂载一次：读会话 + 监听原生回跳。 */
export function initAuthListeners(): () => void {
  void hydrateAuth();
  if (Platform.OS === 'web') return () => {};
  const sub = Linking.addEventListener('url', ({ url }) => {
    void handleAuthUrl(url);
  });
  Linking.getInitialURL()
    .then((url) => handleAuthUrl(url))
    .catch(() => {});
  return () => sub.remove();
}
