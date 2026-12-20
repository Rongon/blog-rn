/**
 * AI 助手回答的 Markdown 渲染（对齐 Flutter 端 gpt_markdown 1.4.2 + val_highlight 1.0.0）。
 *
 * - 正文：STSong 14.5 / 行高 1.75 / 墨色字；
 * - 标题：h1–h6 = 32/28/24/22/16/14，字重 700，上下留白同 GptMarkdown 的 heading 样式；
 * - 代码块：paper 底 + 1px rule 描边 + 圆角 3；头部左侧是表面色胶囊（终端图标 + 语言名），
 *   右侧是 32×32 表面色圆形复制按钮（content-copy → check，显示 2 秒「已复制」）；
 *   正文 JetBrainsMono 12.5，用 val_highlight 的浅/深两套 token 色（见 lib/syntax.ts）。
 * - 第三方 markdown-display 默认的 FenceBlock 图标/配色/default code style 全部弃用。
 */
import { MaterialIcons } from '@expo/vector-icons';
import Markdown, {
  type MarkdownStyleMap,
  type RenderRules,
} from '@ronradtke/react-native-markdown-display';
import * as Clipboard from 'expo-clipboard';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  highlightCode,
  normalizeLanguageName,
  tokenStyle,
  type HighlightedCode,
} from '@/lib/syntax';
import { useBlogTheme } from '@/theme/theme';
import { FONT } from '@/theme/tokens';

/** Flutter 截图里代码块语言胶囊 / 复制按钮用 M3 的 surfaceContainerHighest（约 #E2E1EC / #35353E）。 */
const CHIP_COLORS = {
  light: { background: '#E2E1EC', foreground: '#46464F' },
  dark: { background: '#35353E', foreground: '#C9C5D0' },
} as const;

function trimTrailingNewlines(code: string): string {
  return code.replace(/[\r\n]+$/, '');
}

function languageOf(node: { sourceInfo?: unknown }): string {
  if (typeof node.sourceInfo !== 'string') return '';
  return node.sourceInfo.trim().split(/\s+/)[0] ?? '';
}

function displayLanguage(language: string): string {
  const name = language.trim();
  return name.length === 0 ? 'Code' : name;
}

function CodeBlock({
  code,
  language,
  highlight,
}: {
  code: string;
  language: string;
  highlight: boolean;
}) {
  const { colors, scheme } = useBlogTheme();
  const chip = CHIP_COLORS[scheme];
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busy = useRef(false);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  // 语言名先按 Flutter 的别名表归一（python3→python、shellscript→bash 等）；
  // 不认识的、text/plain、空字符串都不着色，保留原文（继承墨色）。
  const highlighted = useMemo<HighlightedCode | null>(() => {
    if (!highlight) return null;
    const normalized = normalizeLanguageName(language);
    if (!normalized) return null;
    return highlightCode(code, normalized);
  }, [code, highlight, language]);

  const copy = async () => {
    // Flutter 端在「已复制」的两秒内忽略重复点击；这里同样加锁，避免连点把计时器打乱。
    if (busy.current || copied) return;
    busy.current = true;
    try {
      await Clipboard.setStringAsync(code);
    } catch {
      // 剪贴板不可用时不显示「已复制」，也不打断对话
      return;
    } finally {
      busy.current = false;
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  const codeTextStyle = [styles.codeText, { color: colors.ink }];

  return (
    <View
      style={[
        styles.codeBlock,
        { backgroundColor: colors.paper, borderColor: colors.rule },
      ]}>
      <View style={styles.codeHeader}>
        <View
          style={[styles.langChip, { backgroundColor: chip.background }]}>
          <MaterialIcons name="terminal" size={13} color={chip.foreground} />
          <Text
            numberOfLines={1}
            style={[styles.codeLanguage, { color: colors.muted }]}>
            {displayLanguage(language)}
          </Text>
        </View>
        <View style={styles.headerSpace} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copied ? '已复制' : '复制代码'}
          accessibilityHint="复制这段代码到剪贴板"
          onPress={() => void copy()}
          style={({ pressed }) => [
            styles.copyButton,
            { backgroundColor: chip.background },
            pressed && { opacity: 0.65 },
          ]}>
          <MaterialIcons
            name={copied ? 'check' : 'content-copy'}
            size={17}
            color={chip.foreground}
          />
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.codeScroll}
        contentContainerStyle={styles.codeScrollContent}>
        {highlighted ? (
          <Text selectable style={codeTextStyle}>
            {highlighted.lines.map((line, lineIndex) => (
              <Text key={lineIndex}>
                {line.map((token, tokenIndex) => (
                  <Text
                    key={tokenIndex}
                    style={tokenStyle(token.types, scheme)}>
                    {token.content}
                  </Text>
                ))}
                {lineIndex < highlighted.lines.length - 1 ? '\n' : null}
              </Text>
            ))}
          </Text>
        ) : (
          <Text selectable style={codeTextStyle}>
            {code}
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

/** 仅放行 http / https / mailto，在系统浏览器里打开（与 Flutter 端一致）。 */
function handleLink(url: string): boolean {
  let protocol: string;
  try {
    protocol = new URL(url).protocol;
  } catch {
    return false;
  }
  if (protocol !== 'http:' && protocol !== 'https:' && protocol !== 'mailto:') {
    return false;
  }
  Linking.openURL(url).catch(() => {});
  return false;
}

export function MarkdownContent({
  content,
  streaming = false,
}: {
  content: string;
  streaming?: boolean;
}) {
  const { colors } = useBlogTheme();

  const rules = useMemo<RenderRules>(
    () => ({
      fence: (node) => (
        <CodeBlock
          key={node.key}
          code={trimTrailingNewlines(String(node.content ?? ''))}
          language={languageOf(node)}
          highlight={!streaming}
        />
      ),
      code_block: (node) => (
        <CodeBlock
          key={node.key}
          code={trimTrailingNewlines(String(node.content ?? ''))}
          language=""
          highlight={!streaming}
        />
      ),
    }),
    [streaming],
  );

  const style = useMemo<MarkdownStyleMap>(() => {
    // GptMarkdown 的默认标题：h1–h4 取 Theme.of(context).textTheme 的 headlineLarge/Medium/Small、
    // titleLarge（本 App 的 Material3 字号 32/28/24/22）；h5/h6 取 titleMedium/titleSmall 16/14。
    // App 的 HeadingStyle 再统一成墨色 + 700 + 上下 padding 2，并关闭 h1/h2 分割线。
    const headingBase = {
      fontFamily: FONT,
      color: colors.ink,
      fontWeight: '700' as const,
      marginTop: 2,
      marginBottom: 10,
    };
    return {
      body: {},
      text: {
        fontFamily: FONT,
        fontSize: 14.5,
        lineHeight: 25.375,
        color: colors.ink,
      },
      paragraph: { marginTop: 0, marginBottom: 10, width: '100%' },
      strong: { fontWeight: '700' },
      em: { fontStyle: 'italic' },
      s: { textDecorationLine: 'line-through' },
      link: { color: colors.accent },
      blockquote: {
        backgroundColor: colors.paper,
        borderColor: colors.accent,
        borderLeftWidth: 2,
        marginLeft: 0,
        marginTop: 2,
        marginBottom: 2,
        paddingHorizontal: 0,
        paddingLeft: 10,
        paddingRight: 0,
      },
      heading1: { ...headingBase, fontSize: 32, lineHeight: 40 },
      heading2: { ...headingBase, fontSize: 28, lineHeight: 36 },
      heading3: { ...headingBase, fontSize: 24, lineHeight: 28.8 },
      heading4: { ...headingBase, fontSize: 22, lineHeight: 27.5 },
      heading5: { ...headingBase, fontSize: 16, lineHeight: 24 },
      heading6: { ...headingBase, fontSize: 14, lineHeight: 20 },
      hr: { backgroundColor: colors.rule, height: 1, marginVertical: 8 },
      code_inline: {
        fontFamily: FONT,
        fontSize: 13.05,
        lineHeight: 22.8,
        color: colors.ink,
        backgroundColor: colors.paper,
        borderColor: colors.rule,
        borderWidth: 1,
        borderRadius: 2,
        paddingHorizontal: 3,
        paddingVertical: 1,
      },
      bullet_list: { marginTop: 2, marginBottom: 10 },
      ordered_list: { marginTop: 2, marginBottom: 10 },
      bullet_list_icon: {
        fontFamily: FONT,
        color: colors.ink,
        fontSize: 13,
        lineHeight: 25.375,
        marginLeft: 4,
        marginRight: 8,
      },
      bullet_list_content: { flex: 1 },
      ordered_list_icon: {
        fontFamily: FONT,
        color: colors.ink,
        fontSize: 14.5,
        lineHeight: 25.375,
        marginLeft: 4,
        marginRight: 8,
      },
      ordered_list_content: { flex: 1 },
      table: {
        borderWidth: 1,
        borderColor: colors.rule,
        borderRadius: 2,
        overflow: 'hidden',
      },
      tr: {
        borderBottomColor: colors.rule,
        borderBottomWidth: 1,
        flexDirection: 'row',
      },
      th: {
        flex: 1,
        paddingHorizontal: 8,
        paddingVertical: 5,
        backgroundColor: colors.paper,
        fontWeight: '700',
      },
      td: { flex: 1, paddingHorizontal: 8, paddingVertical: 5 },
      image: { flex: 1 },
    };
  }, [colors]);

  return (
    <Markdown
      style={style}
      rules={rules}
      onLinkPress={handleLink}
      mergeStyle>
      {content}
    </Markdown>
  );
}

const styles = StyleSheet.create({
  codeBlock: {
    borderWidth: 1,
    borderRadius: 3,
    marginTop: 2,
    marginBottom: 10,
    overflow: 'hidden',
  },
  codeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 8,
    paddingRight: 4,
    paddingTop: 6,
  },
  langChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 5,
    flexShrink: 1,
  },
  codeLanguage: {
    fontFamily: FONT,
    fontSize: 10.5,
    lineHeight: 15,
    fontWeight: '600',
    letterSpacing: 0.3,
    marginLeft: 5,
    flexShrink: 1,
  },
  headerSpace: { flex: 1, minWidth: 8 },
  copyButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeScroll: { alignSelf: 'stretch' },
  codeScrollContent: {
    paddingLeft: 12,
    paddingRight: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  codeText: {
    fontFamily: 'JetBrainsMono',
    fontSize: 12.5,
  },
});
