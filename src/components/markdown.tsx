/**
 * AI 助手回答的 Markdown 渲染。
 * 视觉照 Flutter 端 GptMarkdown 的样式表（字号 14.5、行高 1.75、墨色字、纸色底），
 * 代码块单独自绘：细线边框 + 语言标签 +「复制代码」按钮（点击后两秒显示「已复制」），
 * 不沿用第三方默认的 prism 高亮配色。
 */
import Markdown, {
  type MarkdownStyleMap,
  type RenderRules,
} from '@ronradtke/react-native-markdown-display';
import * as Clipboard from 'expo-clipboard';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useBlogTheme } from '@/theme/theme';
import { FONT } from '@/theme/tokens';

const MONO = Platform.select({
  android: 'monospace',
  ios: 'Menlo',
  default: 'monospace',
});

function trimTrailingNewlines(code: string): string {
  return code.replace(/[\r\n]+$/, '');
}

function languageOf(node: { sourceInfo?: unknown }): string {
  if (typeof node.sourceInfo !== 'string') return '';
  return node.sourceInfo.trim().split(/\s+/)[0] ?? '';
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const { colors } = useBlogTheme();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const copy = async () => {
    try {
      await Clipboard.setStringAsync(code);
    } catch {
      // 剪贴板不可用时不显示「已复制」，也不打断对话
      return;
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View
      style={[
        styles.codeBlock,
        { backgroundColor: colors.paper, borderColor: colors.rule },
      ]}>
      <View style={styles.codeHeader}>
        <Text style={[styles.codeLanguage, { color: colors.muted }]} numberOfLines={1}>
          {language}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="复制代码"
          hitSlop={8}
          onPress={() => void copy()}
          style={({ pressed }) => [styles.copyButton, pressed && { opacity: 0.6 }]}>
          <Text style={[styles.copyLabel, { color: colors.muted }]}>
            {copied ? '已复制' : '复制代码'}
          </Text>
        </Pressable>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.codeScroll}>
        <Text selectable style={[styles.codeText, { color: colors.ink }]}>
          {code}
        </Text>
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

export function MarkdownContent({ content }: { content: string }) {
  const { colors } = useBlogTheme();

  const rules = useMemo<RenderRules>(
    () => ({
      fence: (node) => (
        <CodeBlock
          key={node.key}
          code={trimTrailingNewlines(String(node.content ?? ''))}
          language={languageOf(node)}
        />
      ),
      code_block: (node) => (
        <CodeBlock
          key={node.key}
          code={trimTrailingNewlines(String(node.content ?? ''))}
          language=""
        />
      ),
    }),
    [],
  );

  const style = useMemo<MarkdownStyleMap>(() => {
    const headingBase = {
      fontFamily: FONT,
      color: colors.ink,
      fontWeight: '700' as const,
      marginTop: 4,
      marginBottom: 2,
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
      link: { color: colors.accent, textDecorationLine: 'underline' },
      blockquote: {
        backgroundColor: colors.paper,
        borderColor: colors.accent,
        borderLeftWidth: 2,
        marginLeft: 0,
        marginVertical: 2,
        paddingHorizontal: 0,
        paddingLeft: 10,
        paddingRight: 0,
      },
      heading1: { ...headingBase, fontSize: 24, lineHeight: 33 },
      heading2: { ...headingBase, fontSize: 21, lineHeight: 29 },
      heading3: { ...headingBase, fontSize: 19, lineHeight: 27 },
      heading4: { ...headingBase, fontSize: 17, lineHeight: 25 },
      heading5: { ...headingBase, fontSize: 16, lineHeight: 24 },
      heading6: { ...headingBase, fontSize: 15, lineHeight: 23 },
      hr: { backgroundColor: colors.rule, height: 1, marginVertical: 8 },
      code_inline: {
        fontFamily: FONT,
        fontSize: 13,
        lineHeight: 22,
        color: colors.ink,
        backgroundColor: colors.paper,
        borderColor: colors.rule,
        borderWidth: 1,
        borderRadius: 2,
        paddingHorizontal: 3,
        paddingVertical: 1,
      },
      bullet_list: { marginVertical: 2 },
      ordered_list: { marginVertical: 2 },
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
      tr: { borderBottomColor: colors.rule, borderBottomWidth: 1, flexDirection: 'row' },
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
    marginVertical: 2,
    overflow: 'hidden',
  },
  codeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 8,
    paddingRight: 4,
    paddingTop: 6,
    minHeight: 26,
  },
  codeLanguage: {
    fontFamily: FONT,
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 0.3,
    flexShrink: 1,
  },
  copyButton: { paddingHorizontal: 6, paddingVertical: 3 },
  copyLabel: {
    fontFamily: FONT,
    fontSize: 11,
    fontWeight: '500',
  },
  codeScroll: { paddingLeft: 12, paddingRight: 12, paddingBottom: 12, paddingTop: 2 },
  codeText: {
    fontFamily: MONO,
    fontSize: 12.5,
    lineHeight: 19.5,
  },
});
