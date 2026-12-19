import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';
import { create } from 'zustand';
import {
  colorsFor,
  type BlogColors,
  type ThemeMode,
  type ThemeScheme,
} from './tokens';

/** Flutter 端 SharedPreferences 里存的是 'ui.theme_mode'，键名保持一致语义。 */
const STORAGE_KEY = 'ui.theme_mode';

function currentSystemScheme(): ThemeScheme {
  return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
}

interface ThemeState {
  mode: ThemeMode;
  system: ThemeScheme;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  toggleMode: () => void;
  setMode: (mode: ThemeMode) => void;
}

function isMode(value: unknown): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark';
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: 'system',
  system: currentSystemScheme(),
  hydrated: false,
  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (isMode(saved)) set({ mode: saved });
    } catch {
      // 读不到偏好就按默认的跟随系统走，不打断启动
    } finally {
      set({ hydrated: true });
    }
  },
  setMode: (mode) => {
    set({ mode });
    AsyncStorage.setItem(STORAGE_KEY, mode).catch(() => {});
  },
  toggleMode: () => {
    // 与 Flutter 端一致：跟随系统 → 浅色 → 深色 → 跟随系统
    const mode = get().mode;
    const next: ThemeMode =
      mode === 'system' ? 'light' : mode === 'light' ? 'dark' : 'system';
    get().setMode(next);
  },
}));

Appearance.addChangeListener(({ colorScheme }) => {
  useThemeStore.setState({ system: colorScheme === 'dark' ? 'dark' : 'light' });
});

export interface BlogTheme {
  mode: ThemeMode;
  scheme: ThemeScheme;
  colors: BlogColors;
  modeLabel: string;
  toggleMode: () => void;
}

export function modeLabelOf(mode: ThemeMode): string {
  return mode === 'system' ? '跟随系统' : mode === 'light' ? '浅色' : '深色';
}

export function useBlogTheme(): BlogTheme {
  const mode = useThemeStore((s) => s.mode);
  const system = useThemeStore((s) => s.system);
  const toggleMode = useThemeStore((s) => s.toggleMode);
  const scheme: ThemeScheme = mode === 'system' ? system : mode;
  return {
    mode,
    scheme,
    colors: colorsFor(scheme),
    modeLabel: modeLabelOf(mode),
    toggleMode,
  };
}
