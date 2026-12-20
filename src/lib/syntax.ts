/**
 * 代码块语法着色：等价于 Flutter 端 gpt_markdown 用的 val_highlight。
 *
 * - 词法用 prismjs（prism-react-renderer 已自带一份 Prism，我们再按需加载
 *   它没带的语言组件）。
 * - 配色是 Flutter 端 val_highlight 1.0.0 light / dark 两套主题的原值，
 *   不是第三方代码高亮的默认皮肤。
 * - 不认识的语言、空的 info、或分词抛错都返回 null，由界面回退到纯墨色文本。
 */
import { normalizeTokens, Prism } from 'prism-react-renderer';
import type { TextStyle } from 'react-native';

// prismjs 的语言组件是挂在全局 Prism 上的 UMD/CJS 文件；
// Metro 与 Node（tsx 单测）下都需要先把同一个 Prism 实例放到 globalThis。
(globalThis as unknown as { Prism?: typeof Prism }).Prism = Prism;

/* eslint-disable @typescript-eslint/no-require-imports */
// 依赖要排在被依赖的语言前面：php → markup-templating；scala → java。
require('prismjs/components/prism-markup-templating');
require('prismjs/components/prism-bash');
require('prismjs/components/prism-java');
require('prismjs/components/prism-dart');
require('prismjs/components/prism-php');
require('prismjs/components/prism-scss');
require('prismjs/components/prism-less');
require('prismjs/components/prism-docker');
require('prismjs/components/prism-powershell');
require('prismjs/components/prism-groovy');
require('prismjs/components/prism-scala');
require('prismjs/components/prism-haskell');
require('prismjs/components/prism-elixir');
require('prismjs/components/prism-clojure');
require('prismjs/components/prism-ini');
require('prismjs/components/prism-toml');
require('prismjs/components/prism-nginx');
require('prismjs/components/prism-protobuf');
require('prismjs/components/prism-latex');
require('prismjs/components/prism-batch');
require('prismjs/components/prism-cmake');
require('prismjs/components/prism-makefile');
require('prismjs/components/prism-http');
require('prismjs/components/prism-ruby');
require('prismjs/components/prism-csharp');
require('prismjs/components/prism-zig');
require('prismjs/components/prism-solidity');
require('prismjs/components/prism-diff');
require('prismjs/components/prism-lua');
require('prismjs/components/prism-r');
require('prismjs/components/prism-fsharp');
require('prismjs/components/prism-erlang');
require('prismjs/components/prism-ocaml');
require('prismjs/components/prism-julia');
require('prismjs/components/prism-verilog');
require('prismjs/components/prism-hcl');
require('prismjs/components/prism-properties');
require('prismjs/components/prism-tcl');
require('prismjs/components/prism-vhdl');
require('prismjs/components/prism-wasm');
require('prismjs/components/prism-xquery');
/* eslint-enable @typescript-eslint/no-require-imports */

export type SyntaxScheme = 'light' | 'dark';

export interface HighlightedToken {
  types: string[];
  content: string;
}

export interface HighlightedCode {
  /** Prism 的语言键（例如 ts → typescript、shellscript → bash）。 */
  language: string;
  /** 按行拆分；每行是若干带 Prism token 类型的片段。 */
  lines: HighlightedToken[][];
}

/**
 * 与 Flutter 端 ai_chat_page.dart 的 `_normalizeLanguage` 对齐：
 * 只做两边都认的别名映射，其余交给 Prism.languages 判断。
 */
const LANGUAGE_ALIASES: Record<string, string> = {
  python3: 'python',
  shellscript: 'bash',
  shell: 'bash',
  sh: 'bash',
  zsh: 'bash',
  dockerfile: 'docker',
  'objective-c': 'objectivec',
  objc: 'objectivec',
  'c++': 'cpp',
  'c#': 'csharp',
  yml: 'yaml',
  'plaintext': 'plain',
};

/** 无语法着色的标记文本：仍显示语言胶囊，但正文不着色。 */
const PLAIN_LANGUAGES = new Set(['text', 'txt', 'plain', 'plaintext']);

export function normalizeLanguageName(language: string): string {
  const name = (language.trim().toLowerCase().split(/\s+/)[0] ?? '').toLowerCase();
  return LANGUAGE_ALIASES[name] ?? name;
}

/** 解析 info string 里的第一个词，返回 Prism 实际可用的语言键；不识别返回 null。 */
export function resolveLanguage(language: string): string | null {
  const name = normalizeLanguageName(language);
  if (!name) return null;
  if (PLAIN_LANGUAGES.has(name)) return null;
  return Prism.languages[name] ? name : null;
}

/**
 * 把整段代码切成按行的 Prism token。
 * 不认识的语言；空串；或者分词出错时返回 null（调用方回退纯文本）。
 */
export function highlightCode(code: string, language: string): HighlightedCode | null {
  if (!code) return null;
  const key = resolveLanguage(language);
  if (!key) return null;
  const grammar = Prism.languages[key];
  if (!grammar) return null;
  try {
    const lines = normalizeTokens(Prism.tokenize(code, grammar));
    return {
      language: key,
      lines: lines.map((line) =>
        line.map((token) => ({ types: token.types, content: token.content })),
      ),
    };
  } catch {
    return null;
  }
}

/**
 * Flutter 端 val_highlight 1.0.0 的 light 主题（语义 → RN TextStyle）。
 * 颜色为原值；fontStyle/fontWeight/underline/background 也照它的语义。
 */
const LIGHT_PALETTE: Record<string, TextStyle> = {
  comment: { color: '#687080', fontStyle: 'italic' },
  commentDoc: { color: '#55705F', fontStyle: 'italic' },
  string: { color: '#1E7A3A' },
  escape: { color: '#0E7C86' },
  interpolation: { color: '#2B2F36' },
  number: { color: '#9A5B00' },
  keyword: { color: '#B0226E' },
  literal: { color: '#0B61B8' },
  type: { color: '#6A3FB5' },
  typeBuiltin: { color: '#0B61B8' },
  function: { color: '#8A4B08' },
  variable: { color: '#8A3FB5' },
  meta: { color: '#7A5CC0' },
  property: { color: '#0B61B8' },
  punctuation: { color: '#5B616B' },
  operator: { color: '#5B616B' },
  tag: { color: '#B0226E' },
  attribute: { color: '#6A3FB5' },
  regexp: { color: '#0E7C86' },
  heading: { color: '#0B61B8', fontWeight: '700' },
  emphasis: { fontStyle: 'italic' },
  strong: { fontWeight: '700' },
  link: { color: '#0B61B8', textDecorationLine: 'underline' },
  code: { color: '#1E7A3A' },
  quote: { color: '#687080', fontStyle: 'italic' },
  addition: { color: '#1E7A3A', backgroundColor: '#E8F7EC' },
  deletion: { color: '#B42318', backgroundColor: '#FDECEA' },
  invalid: { color: '#B42318', textDecorationLine: 'underline' },
};

/** Flutter 端 val_highlight 1.0.0 的 dark 主题。 */
const DARK_PALETTE: Record<string, TextStyle> = {
  comment: { color: '#7F8792', fontStyle: 'italic' },
  commentDoc: { color: '#7E9A88', fontStyle: 'italic' },
  string: { color: '#8BD49C' },
  escape: { color: '#6BD9E3' },
  interpolation: { color: '#D6DAE0' },
  number: { color: '#F0B46A' },
  keyword: { color: '#FF7AB6' },
  literal: { color: '#79B8FF' },
  type: { color: '#C4A5FF' },
  typeBuiltin: { color: '#79B8FF' },
  function: { color: '#FFD580' },
  variable: { color: '#E0A5FF' },
  meta: { color: '#B392F0' },
  property: { color: '#79B8FF' },
  punctuation: { color: '#9BA3AE' },
  operator: { color: '#9BA3AE' },
  tag: { color: '#FF7AB6' },
  attribute: { color: '#C4A5FF' },
  regexp: { color: '#6BD9E3' },
  heading: { color: '#79B8FF', fontWeight: '700' },
  emphasis: { fontStyle: 'italic' },
  strong: { fontWeight: '700' },
  link: { color: '#79B8FF', textDecorationLine: 'underline' },
  code: { color: '#8BD49C' },
  quote: { color: '#7F8792', fontStyle: 'italic' },
  addition: { color: '#8BD49C', backgroundColor: '#1B3325' },
  deletion: { color: '#FF9492', backgroundColor: '#3D1F20' },
  invalid: { color: '#FF9492', textDecorationLine: 'underline' },
};

/**
 * 把 Prism token 的类型列表映射到 val_highlight 的语义颜色。
 * 返回 undefined 时让文字继承行内墨色（等价于 Flutter root 文本色）。
 */
export function tokenStyle(
  types: string[],
  scheme: SyntaxScheme,
): TextStyle | undefined {
  const palette = scheme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
  const has = (name: string) => types.includes(name);

  // 注释：Prism 的 doc-comment / comment.doc 一类归到 commentDoc。
  if (has('comment') || has('prolog') || has('cdata')) {
    return has('doc-comment') || has('comment-doc')
      ? palette.commentDoc
      : palette.comment;
  }
  if (has('regex') || has('regexp')) return palette.regexp;
  if (has('escape')) return palette.escape;
  if (has('interpolation') || has('interpolation-punctuation')) return palette.interpolation;
  if (
    has('string') ||
    has('char') ||
    has('template-string') ||
    has('template-punctuation') ||
    has('attr-value') ||
    has('url')
  ) {
    return has('url') ? palette.link : palette.string;
  }
  if (has('number')) return palette.number;
  if (has('boolean') || has('constant') || has('symbol') || has('null') || has('nil')) {
    return palette.literal;
  }
  if (has('keyword') || has('at-rule') || has('atrule') || has('important')) {
    return palette.keyword;
  }
  if (has('builtin')) return palette.typeBuiltin;
  if (
    has('class-name') ||
    has('maybe-class-name') ||
    has('type') ||
    has('type-param') ||
    has('namespace') ||
    has('selector-class')
  ) {
    return palette.type;
  }
  if (
    has('function') ||
    has('function-variable') ||
    has('method') ||
    has('method-variable') ||
    has('title')
  ) {
    return palette.function;
  }
  if (has('variable') || has('parameter') || has('decorator')) {
    return has('decorator') ? palette.meta : palette.variable;
  }
  if (has('meta') || has('annotation') || has('doctype') || has('directive')) {
    return palette.meta;
  }
  if (has('property') || has('property-access') || has('property-name') || has('literal-property') || has('key')) {
    return palette.property;
  }
  if (has('operator')) return palette.operator;
  if (has('punctuation')) return palette.punctuation;
  if (has('tag')) return palette.tag;
  if (has('attr-name') || has('attribute') || has('selector-attr')) return palette.attribute;
  if (has('selector')) return palette.tag;
  if (has('heading')) return palette.heading;
  if (has('strong') || has('bold')) return palette.strong;
  if (has('emphasis') || has('em') || has('italic')) return palette.emphasis;
  if (has('link')) return palette.link;
  if (has('code')) return palette.code;
  if (has('quote')) return palette.quote;
  if (has('inserted') || has('inserted-sign') || has('addition')) return palette.addition;
  if (has('deleted') || has('deleted-sign') || has('deletion')) return palette.deletion;
  if (has('invalid')) return palette.invalid;
  return undefined;
}
