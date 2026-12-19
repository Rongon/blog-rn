import type { TextStyle } from 'react-native';

/**
 * 报纸风配色：纸色底、墨色字、一条细线做分隔，不要渐变和阴影。
 * 取值与 Flutter 端 `flutter/app/lib/ui/theme.dart` 的 BlogColors 一一对应。
 */
export type ThemeScheme = 'light' | 'dark';
export type ThemeMode = 'system' | ThemeScheme;

export interface BlogColors {
  paper: string;
  paperAlt: string;
  ink: string;
  muted: string;
  rule: string;
  accent: string;
  error: string;
}

export const lightColors: BlogColors = {
  paper: '#F6F2E9',
  paperAlt: '#EDE8DC',
  ink: '#1A1A1A',
  muted: '#6B665C',
  rule: '#D5CEBE',
  accent: '#1F3A5F',
  error: '#BA1A1A',
};

export const darkColors: BlogColors = {
  paper: '#15161A',
  paperAlt: '#1F2027',
  ink: '#E9E5DA',
  muted: '#9A948A',
  rule: '#34353D',
  accent: '#9DB9DA',
  error: '#FFB4AB',
};

export const colorsFor = (scheme: ThemeScheme): BlogColors =>
  scheme === 'dark' ? darkColors : lightColors;

/** Flutter 的 withValues(alpha:) 等价物：#RRGGBB + 透明度 → #RRGGBBAA。 */
export function withAlpha(hex: string, alpha: number): string {
  const byte = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${byte}`;
}

/** 全局字体：随包携带的 STSong（Flutter 端同一份字体文件）。 */
export const FONT = 'STSong';

/**
 * M3 字号 + Flutter 端的覆盖项。React Native 的 lineHeight 是像素值，
 * 所以这里把 Flutter 的倍数（height）换算好写死，避免字号变化时行高错位。
 */
export const type = {
  display: { fontFamily: FONT, fontSize: 36, lineHeight: 41.4, fontWeight: '700' },
  pageTitle: { fontFamily: FONT, fontSize: 30, lineHeight: 34.5, fontWeight: '700' },
  titleLarge: { fontFamily: FONT, fontSize: 22, lineHeight: 27.5, fontWeight: '700' },
  titleMedium: { fontFamily: FONT, fontSize: 16, lineHeight: 24, fontWeight: '700' },
  titleSmall: { fontFamily: FONT, fontSize: 14, lineHeight: 20, fontWeight: '700' },
  bodyLarge: { fontFamily: FONT, fontSize: 16, lineHeight: 24 },
  bodyMedium: { fontFamily: FONT, fontSize: 14, lineHeight: 23.8 },
  bodySmall: { fontFamily: FONT, fontSize: 12, lineHeight: 19.2 },
  labelLarge: { fontFamily: FONT, fontSize: 14, lineHeight: 20, fontWeight: '500' },
  labelMedium: { fontFamily: FONT, fontSize: 12, lineHeight: 16, fontWeight: '500' },
  labelSmall: { fontFamily: FONT, fontSize: 11, lineHeight: 16, fontWeight: '600', letterSpacing: 1.2 },
} satisfies Record<string, TextStyle>;

/** 文案里的 1px 细线 / 圆角统一取值。 */
export const radius = { chip: 2, pill: 999 } as const;
