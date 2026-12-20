/**
 * 文章正文的排版计算：纯函数，方便单测；与组件里的视觉渲染分开。
 *
 * 数值来自 Web 端线上 computedStyle（Program2026/src/styles/article.scss）：
 * CSS 相邻 margin 会折叠，而 React Native 不会，所以这里显式算每一块前的间距。
 */
import type { Block, Inline } from '@/data/content';

export interface BlockMargins {
  top: number;
  bottom: number;
}

/** Web: `.article-body p > em:only-child` —— 整段只有一个 em 时是图片说明。 */
export function isImageCaption(block: Block): boolean {
  return block.type === 'p' && block.inlines.length === 1 && block.inlines[0].t === 'em';
}

/** 各块在 Web 上的上下 margin（px）。 */
export function blockMargins(block: Block): BlockMargins {
  switch (block.type) {
    case 'h':
      return block.level === 2 ? { top: 52, bottom: 18 } : { top: 36, bottom: 14 };
    case 'p':
      return isImageCaption(block) ? { top: -6, bottom: 22 } : { top: 0, bottom: 22 };
    case 'img':
      return { top: 10, bottom: 12 };
    case 'code':
      return { top: 0, bottom: 24 };
    case 'table':
      return { top: 0, bottom: 26 };
    case 'quote':
      return { top: 0, bottom: 24 };
    case 'ul':
    case 'ol':
      return { top: 0, bottom: 22 };
    case 'hr':
      return { top: 44, bottom: 44 };
  }
}

/** 两个相邻正 margin 取大、两个负 margin 取小、一正一负相加。 */
export function collapseMargins(previousBottom: number, nextTop: number): number {
  if (previousBottom >= 0 && nextTop >= 0) return Math.max(previousBottom, nextTop);
  if (previousBottom <= 0 && nextTop <= 0) return Math.min(previousBottom, nextTop);
  return previousBottom + nextTop;
}

/**
 * 每个块前的 margin-top；第一块保留正的 top margin（RN 的父容器有 padding，不折叠）。
 * 注意只返回「块前」的间距，最后一块的 margin-bottom 不占容器高度（与 CSS 折叠一致）。
 */
export function blockGaps(blocks: Block[]): number[] {
  return blocks.map((block, index) => {
    const current = blockMargins(block);
    if (index === 0) return Math.max(current.top, 0);
    const previous = blockMargins(blocks[index - 1]);
    return Math.max(0, collapseMargins(previous.bottom, current.top));
  });
}

/* ------------------------------------------------------------------ */
/* 表格列宽估算：RN 没有浏览器那种按内容自动分配列宽的原生 table。          */
/* 中文按 1em、等宽按 0.6em、常见拉丁字符按比例估，宁可略宽（横向滚动）      */
/* 也不让单元格换行 —— 对应 Web 的 white-space:nowrap + overflow-x:auto。   */
/* ------------------------------------------------------------------ */

interface MeasureStyle {
  size: number;
  bold: boolean;
  mono: boolean;
  letterSpacing: number;
  uppercase?: boolean;
}

const TABLE_HEAD_STYLE: MeasureStyle = {
  size: 12.5,
  bold: true,
  mono: false,
  letterSpacing: 0.75,
  uppercase: true,
};
const TABLE_BODY_STYLE: MeasureStyle = {
  size: 15,
  bold: false,
  mono: false,
  letterSpacing: 0,
};

const CELL_PADDING_X = 20;
/** 每个单元格有 1px 右边框 + 1px 下边框，CSS border-collapse 时占据列宽。 */
const CELL_BORDER_X = 2;
const MIN_COLUMN_WIDTH = 52;

function isWideCodePoint(cp: number): boolean {
  return (
    (cp >= 0x1100 && cp <= 0x115f) ||
    (cp >= 0x2e80 && cp <= 0xa4cf) ||
    (cp >= 0xac00 && cp <= 0xd7a3) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0xfe30 && cp <= 0xfe4f) ||
    (cp >= 0xff00 && cp <= 0xff60) ||
    (cp >= 0xffe0 && cp <= 0xffe6) ||
    (cp >= 0x20000 && cp <= 0x3fffd)
  );
}

function charEm(ch: string, mono: boolean): number {
  const cp = ch.codePointAt(0) ?? 0;
  if (isWideCodePoint(cp)) return 1;
  if (mono) return /\s/.test(ch) ? 0.6 : 0.6;
  if (/\s/.test(ch)) return 0.28;
  if ("ilI.,:;!|'`".includes(ch)) return 0.3;
  if ('mwMW@'.includes(ch)) return 0.78;
  if (cp >= 65 && cp <= 90) return 0.62;
  if (cp >= 97 && cp <= 122) return 0.47;
  if (cp >= 48 && cp <= 57) return 0.52;
  if (cp >= 0x2190 && cp <= 0x22ff) return 1;
  return 0.5;
}

function measureText(text: string, style: MeasureStyle): number {
  const value = style.uppercase ? text.toUpperCase() : text;
  // STSong 的粗体不会像西文无衬线那样横向撑开，实测 Web 中文粗体宽度≈字号本身。
  const weight = style.bold ? 1.02 : 1;
  let width = 0;
  for (const ch of value) {
    width += charEm(ch, style.mono) * style.size * weight + style.letterSpacing;
  }
  return width;
}

/** 一行内联内容的视觉宽度（px）；行内代码按 0.9em 等宽 + 左右 6px 估算。 */
export function measureInlines(inlines: Inline[], base: MeasureStyle): number {
  let width = 0;
  for (const node of inlines) {
    switch (node.t) {
      case 'text':
        width += measureText(node.v, base);
        break;
      case 'code':
        width +=
          measureText(node.v, {
            ...base,
            size: base.size * 0.9,
            mono: true,
            bold: base.bold,
          }) + 12;
        break;
      case 'strong':
        width += measureInlines(node.c, { ...base, bold: true });
        break;
      case 'em':
      case 'del':
      case 'link':
        width += measureInlines(node.c, base);
        break;
      case 'image':
        width += measureText(node.alt || '[image]', base);
        break;
    }
  }
  return width;
}

/** 每列的「自然宽度」：取表头和所有单元格里最宽的一行 + 左右 padding。 */
export function tableColumnWidths(header: Inline[][], rows: Inline[][][]): number[] {
  const columnCount = Math.max(header.length, ...rows.map((row) => row.length), 0);
  const widths: number[] = [];
  for (let col = 0; col < columnCount; col += 1) {
    let widest = 0;
    const head = header[col];
    if (head) widest = Math.max(widest, measureInlines(head, TABLE_HEAD_STYLE));
    for (const row of rows) {
      const cell = row[col];
      if (cell) widest = Math.max(widest, measureInlines(cell, TABLE_BODY_STYLE));
    }
    widths.push(
      Math.max(MIN_COLUMN_WIDTH, Math.ceil(widest + CELL_PADDING_X + CELL_BORDER_X)),
    );
  }
  return widths;
}
