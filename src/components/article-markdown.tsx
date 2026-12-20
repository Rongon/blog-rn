/**
 * 文章正文渲染：按 Web 端 `Program2026/src/styles/article.scss` 的实测样式，
 * 把构建期生成的 block AST 画成 RN 视图。与 AI 回答的 markdown.tsx 分开：
 * 这里不沿用 gpt_markdown / val_highlight 的规则，段落、标题、代码、表格、
 * 图片、图注、列表全部以 Web 线上 computedStyle 为准。
 */
import { useMemo, type ReactNode } from 'react';
import {
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import {
  assetFor,
  type Block,
  type CodeToken,
  type Inline,
  type TableAlign,
} from '@/data/content';
import {
  blockGaps,
  isImageCaption,
  tableColumnWidths,
} from '@/lib/article-layout';
import { useBlogTheme } from '@/theme/theme';
import { FONT, type ThemeScheme } from '@/theme/tokens';

const MONO = 'JetBrainsMono';

interface ArticlePalette {
  ink: string;
  muted: string;
  faint: string;
  rule: string;
  ruleSoft: string;
  link: string;
  codeBg: string;
  codeFg: string;
  thBg: string;
  zebra: string;
}

/** 取自 Web 线上文章正文的 CSS 变量（2026-12-20 实测）。 */
const ARTICLE_PALETTE: Record<ThemeScheme, ArticlePalette> = {
  light: {
    ink: '#1F0909',
    muted: '#6B635E',
    faint: '#8A827C',
    rule: '#D6D2C9',
    ruleSoft: '#E4E1D9',
    link: '#065588',
    codeBg: '#E7E5DF',
    codeFg: '#24292E',
    thBg: '#DADADA',
    zebra: '#E8E7E7',
  },
  dark: {
    ink: '#E8E6E1',
    muted: '#9A968F',
    faint: '#7C7A76',
    rule: '#2E323A',
    ruleSoft: '#262A31',
    link: '#7FB4DD',
    codeBg: '#0F1216',
    codeFg: '#E1E4E8',
    thBg: '#22262E',
    zebra: '#1D2027',
  },
};

function openLink(href: string): void {
  if (!href) return;
  const url =
    /^https?:\/\//i.test(href) || /^mailto:/i.test(href)
      ? href
      : href.startsWith('/')
        ? `https://www.nognor.com${href}`
        : href;
  void Linking.openURL(url).catch(() => {});
}

function renderInline(
  node: Inline,
  key: number,
  palette: ArticlePalette,
  baseSize: number,
): ReactNode {
  switch (node.t) {
    case 'text':
      return <Text key={key}>{node.v}</Text>;
    case 'code':
      // CSS: .article-body code { font-size: .9em; line-height: 1.9 }
      return (
        <Text
          key={key}
          style={[
            styles.inlineCode,
            {
              color: palette.ink,
              backgroundColor: palette.codeBg,
              fontSize: baseSize * 0.9,
              lineHeight: baseSize * 1.9 * 0.9,
            },
          ]}>
          {node.v}
        </Text>
      );
    case 'strong':
      return (
        <Text key={key} style={styles.bold}>
          {node.c.map((child, index) => renderInline(child, index, palette, baseSize))}
        </Text>
      );
    case 'em':
      return (
        <Text key={key} style={styles.italic}>
          {node.c.map((child, index) => renderInline(child, index, palette, baseSize))}
        </Text>
      );
    case 'del':
      return (
        <Text key={key} style={styles.strike}>
          {node.c.map((child, index) => renderInline(child, index, palette, baseSize))}
        </Text>
      );
    case 'link':
      return (
        <Text
          key={key}
          style={[styles.link, { color: palette.link }]}
          onPress={() => openLink(node.href)}>
          {node.c.map((child, index) => renderInline(child, index, palette, baseSize))}
        </Text>
      );
    case 'image':
      return <Text key={key}>{node.alt || '[image]'}</Text>;
  }
}

function InlineText({
  inlines,
  style,
  palette,
  baseSize,
}: {
  inlines: Inline[];
  style?: StyleProp<TextStyle>;
  palette: ArticlePalette;
  baseSize: number;
}) {
  return (
    <Text style={style}>
      {inlines.map((node, index) => renderInline(node, index, palette, baseSize))}
    </Text>
  );
}

function ArticleHeading({
  block,
  palette,
}: {
  block: Extract<Block, { type: 'h' }>;
  palette: ArticlePalette;
}) {
  const level = block.level === 2 ? 2 : 3;
  const isH2 = level === 2;
  return (
    <View
      style={
        isH2
          ? { paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: palette.ruleSoft }
          : undefined
      }>
      <InlineText
        inlines={block.inlines}
        style={[isH2 ? styles.h2 : styles.h3, { color: palette.ink }]}
        palette={palette}
        baseSize={isH2 ? 26 : 20}
      />
    </View>
  );
}

function ArticleImage({
  block,
  palette,
  placeholder,
}: {
  block: Extract<Block, { type: 'img' }>;
  palette: ArticlePalette;
  placeholder: string;
}) {
  const asset = assetFor(block.src);
  const ratio =
    block.width && block.height ? block.width / block.height : 16 / 9;
  // 比例必须放在外层 View：react-native-web 的 Image 会按源图固有尺寸铺开，
  // 直接给 Image 设 aspectRatio 在 Web 上会变成长条（真机与 Web 写法统一放在外层）。
  const frameStyle = [
    styles.imageFrame,
    {
      aspectRatio: ratio,
      borderColor: palette.ruleSoft,
      backgroundColor: placeholder,
    },
  ];
  if (!asset) {
    return <View style={frameStyle} accessibilityLabel={block.alt || undefined} />;
  }
  return (
    <View style={frameStyle} accessibilityLabel={block.alt || undefined}>
      <Image source={asset} style={styles.image} resizeMode="cover" />
    </View>
  );
}

/** Shiki 的 tokens 在构建期生成；这里只按当前主题选 light/dark 色，不再运行时分词。 */
function ArticleCode({
  block,
  palette,
  scheme,
}: {
  block: Extract<Block, { type: 'code' }>;
  palette: ArticlePalette;
  scheme: ThemeScheme;
}) {
  const lines: CodeToken[][] =
    block.tokens && block.tokens.length
      ? block.tokens
      : block.text
          .replace(/\n$/, '')
          .split('\n')
          .map((text) => [{ v: text, l: palette.codeFg, d: palette.codeFg }]);
  return (
    <View
      style={[
        styles.pre,
        {
          backgroundColor: palette.codeBg,
          borderColor: palette.ruleSoft,
          borderLeftColor: palette.link,
        },
      ]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.preScroll}
        contentContainerStyle={styles.preContent}>
        <View>
          {lines.map((line, lineIndex) => (
            <Text
              key={lineIndex}
              style={[styles.codeLine, { color: palette.codeFg }]}>
              {line.length === 0
                ? '\u200b'
                : line.map((token, tokenIndex) => (
                    <Text
                      key={tokenIndex}
                      style={{
                        color:
                          (scheme === 'dark' ? token.d || token.l : token.l || token.d) ||
                          palette.codeFg,
                      }}>
                      {token.v}
                    </Text>
                  ))}
            </Text>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function TableCell({
  inlines,
  width,
  align,
  header,
  palette,
}: {
  inlines: Inline[];
  width: number;
  align: TableAlign;
  header: boolean;
  palette: ArticlePalette;
}) {
  return (
    <View
      style={[
        styles.tdWrap,
        {
          width,
          borderColor: palette.ruleSoft,
        },
      ]}>
      <InlineText
        inlines={inlines}
        style={[
          header ? styles.thText : styles.tdText,
          { color: palette.ink, textAlign: align ?? 'left' },
        ]}
        palette={palette}
        baseSize={header ? 12.5 : 15}
      />
    </View>
  );
}

function ArticleTable({
  block,
  palette,
}: {
  block: Extract<Block, { type: 'table' }>;
  palette: ArticlePalette;
}) {
  const widths = useMemo(
    () => tableColumnWidths(block.header, block.rows),
    [block.header, block.rows],
  );
  return (
    <View style={styles.tableWrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tableScroll}>
        <View style={[styles.tableGrid, { borderColor: palette.ruleSoft }]}>
          <View style={[styles.tr, { backgroundColor: palette.thBg }]}>
            {block.header.map((cell, column) => (
              <TableCell
                key={column}
                inlines={cell}
                width={widths[column] ?? 44}
                align={block.align[column] ?? null}
                header
                palette={palette}
              />
            ))}
          </View>
          {block.rows.map((row, rowIndex) => (
            <View
              key={rowIndex}
              style={[
                styles.tr,
                rowIndex % 2 === 1 ? { backgroundColor: palette.zebra } : undefined,
              ]}>
              {row.map((cell, column) => (
                <TableCell
                  key={column}
                  inlines={cell}
                  width={widths[column] ?? 44}
                  align={block.align[column] ?? null}
                  header={false}
                  palette={palette}
                />
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function ArticleList({
  block,
  palette,
  scheme,
  placeholder,
}: {
  block: Extract<Block, { type: 'ul' | 'ol' }>;
  palette: ArticlePalette;
  scheme: ThemeScheme;
  placeholder: string;
}) {
  return (
    <View>
      {block.items.map((item, index) => (
        <View
          key={index}
          style={[
            styles.li,
            index < block.items.length - 1 ? styles.liSpacing : undefined,
          ]}>
          <View style={styles.markerCol}>
            <Text style={[styles.marker, { color: palette.ink }]}>
              {block.type === 'ol' ? `${index + 1}.` : '•'}
            </Text>
          </View>
          <View style={styles.liBody}>
            <BlockSequence
              blocks={item}
              palette={palette}
              scheme={scheme}
              placeholder={placeholder}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

function BlockBody({
  block,
  palette,
  scheme,
  placeholder,
}: {
  block: Block;
  palette: ArticlePalette;
  scheme: ThemeScheme;
  placeholder: string;
}) {
  switch (block.type) {
    case 'h':
      return <ArticleHeading block={block} palette={palette} />;
    case 'p':
      if (isImageCaption(block) && block.inlines[0].t === 'em') {
        return (
          <InlineText
            inlines={block.inlines[0].c}
            style={[styles.caption, { color: palette.faint }]}
            palette={palette}
            baseSize={14}
          />
        );
      }
      if (block.inlines.length === 0) return <View />;
      return (
        <InlineText
          inlines={block.inlines}
          style={[styles.paragraph, { color: palette.ink }]}
          palette={palette}
          baseSize={17}
        />
      );
    case 'img':
      return <ArticleImage block={block} palette={palette} placeholder={placeholder} />;
    case 'code':
      return <ArticleCode block={block} palette={palette} scheme={scheme} />;
    case 'table':
      return <ArticleTable block={block} palette={palette} />;
    case 'ul':
    case 'ol':
      return (
        <ArticleList
          block={block}
          palette={palette}
          scheme={scheme}
          placeholder={placeholder}
        />
      );
    case 'quote':
      return (
        <View style={[styles.quote, { borderLeftColor: palette.rule }]}>
          <BlockSequence
            blocks={block.blocks}
            palette={palette}
            scheme={scheme}
            placeholder={placeholder}
          />
        </View>
      );
    case 'hr':
      return <View style={[styles.hr, { backgroundColor: palette.rule }]} />;
  }
}

function BlockSequence({
  blocks,
  palette,
  scheme,
  placeholder,
}: {
  blocks: Block[];
  palette: ArticlePalette;
  scheme: ThemeScheme;
  placeholder: string;
}) {
  const gaps = blockGaps(blocks);
  return (
    <View>
      {blocks.map((block, index) => (
        <View key={index} style={{ marginTop: gaps[index] }}>
          <BlockBody
            block={block}
            palette={palette}
            scheme={scheme}
            placeholder={placeholder}
          />
        </View>
      ))}
    </View>
  );
}

export function ArticleMarkdown({ blocks }: { blocks: Block[] }) {
  const { colors, scheme } = useBlogTheme();
  return (
    <BlockSequence
      blocks={blocks}
      palette={ARTICLE_PALETTE[scheme]}
      scheme={scheme}
      placeholder={colors.paperAlt}
    />
  );
}

const styles = StyleSheet.create({
  paragraph: {
    fontFamily: FONT,
    fontSize: 17,
    lineHeight: 32.3,
    fontWeight: '400',
  },
  caption: {
    fontFamily: FONT,
    fontSize: 14,
    lineHeight: 26.6,
    fontWeight: '400',
    fontStyle: 'normal',
  },
  h2: {
    fontFamily: FONT,
    fontSize: 26,
    lineHeight: 35.1,
    fontWeight: '400',
  },
  h3: {
    fontFamily: FONT,
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '400',
  },
  bold: { fontWeight: '700' },
  italic: { fontStyle: 'italic' },
  strike: { textDecorationLine: 'line-through' },
  link: { textDecorationLine: 'underline' },
  inlineCode: {
    fontFamily: MONO,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 2,
  },
  imageFrame: {
    width: '100%',
    borderWidth: 1,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  pre: {
    width: '100%',
    borderWidth: 1,
    borderLeftWidth: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  preScroll: { alignSelf: 'stretch' },
  preContent: { paddingHorizontal: 18, paddingVertical: 16 },
  codeLine: {
    fontFamily: MONO,
    fontSize: 13.5,
    lineHeight: 22.95,
    fontWeight: '400',
  },
  tableWrap: { alignSelf: 'stretch' },
  tableScroll: { alignSelf: 'stretch' },
  tableGrid: { borderTopWidth: 1, borderLeftWidth: 1 },
  tr: { flexDirection: 'row', alignItems: 'stretch' },
  tdWrap: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    justifyContent: 'center',
  },
  thText: {
    fontSize: 12.5,
    lineHeight: 23.75,
    fontWeight: '700',
    letterSpacing: 0.75,
    textTransform: 'uppercase',
  },
  tdText: {
    fontFamily: FONT,
    fontSize: 15,
    lineHeight: 28.5,
    fontWeight: '400',
  },
  li: { flexDirection: 'row', alignItems: 'flex-start' },
  liSpacing: { marginBottom: 8 },
  markerCol: {
    width: 16.8,
    marginRight: 7,
    alignItems: 'flex-end',
  },
  marker: {
    fontFamily: FONT,
    fontSize: 17,
    lineHeight: 32.3,
    fontWeight: '400',
  },
  liBody: { flex: 1, minWidth: 0 },
  quote: {
    borderLeftWidth: 5,
    paddingLeft: 20,
    paddingVertical: 2,
  },
  hr: { width: '100%', height: 1 },
});
