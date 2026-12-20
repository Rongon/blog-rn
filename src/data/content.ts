import raw from './content.json';
import { images } from './images';

/** 构建期产出的内联节点（scripts/build-content.mjs）。 */
export type Inline =
  | { t: 'text'; v: string }
  | { t: 'code'; v: string }
  | { t: 'strong' | 'em' | 'del'; c: Inline[] }
  | { t: 'link'; href: string; c: Inline[] }
  | { t: 'image'; src: string; alt: string };

/** Shiki 的一个着色片段：v=原文，l=github-light 色，d=github-dark 色。 */
export interface CodeToken {
  v: string;
  l: string;
  d: string;
}

export type TableAlign = 'left' | 'center' | 'right' | null;

export type Block =
  | { type: 'h'; level: number; inlines: Inline[] }
  | { type: 'p'; inlines: Inline[] }
  | { type: 'code'; lang: string; text: string; tokens: CodeToken[][] }
  | {
      type: 'table';
      align: TableAlign[];
      header: Inline[][];
      rows: Inline[][][];
    }
  | { type: 'quote'; blocks: Block[] }
  | { type: 'ul' | 'ol'; items: Block[][] }
  | { type: 'img'; src: string; alt: string; width?: number; height?: number }
  | { type: 'hr' };

export interface Post {
  slug: string;
  title: string;
  summary: string;
  category: string;
  tags: string[];
  /** YYYY-MM-DD */
  date: string;
  readingMinutes: number;
  cover: string;
  /** 纯文本段落：搜索用的正文索引（由构建脚本生成）；详情页渲染用 blocks。 */
  paragraphs: string[];
  blocks: Block[];
}

export interface TagCount {
  name: string;
  postCount: number;
}

export interface CategoryCount {
  name: string;
  postCount: number;
}

interface ContentBundle {
  generatedAt: string;
  posts: Post[];
  tags: TagCount[];
  categories: CategoryCount[];
}

const bundle = raw as unknown as ContentBundle;

export const posts: Post[] = bundle.posts;
export const tags: TagCount[] = bundle.tags;
export const categories: CategoryCount[] = bundle.categories;
export const generatedAt: string = bundle.generatedAt;

/** 分类顺序照搬 Web / Flutter：技术 → 旅行，前面加「全部」。 */
export const CATEGORY_FILTERS: { slug: string | null; name: string }[] = [
  { slug: null, name: '全部' },
  { slug: 'tech', name: '技术' },
  { slug: 'travel', name: '旅行' },
];

const CATEGORY_SLUG: Record<string, string> = {
  技术: 'tech',
  旅行: 'travel',
  行业观察: 'industry',
};

export function categorySlug(name: string): string {
  return CATEGORY_SLUG[name] ?? 'other';
}

export const PAGE_SIZE = 8;

/** JSON 里的路径可能带 `images/` 前缀；映射表的 key 不带。 */
export function assetFor(source?: string | null): number | undefined {
  if (!source) return undefined;
  if (/^\d+$/.test(source)) return Number(source);
  const key = source.replace(/^images\//, '');
  return images[key];
}

export function findPost(slug: string | undefined): Post | undefined {
  if (!slug) return undefined;
  return posts.find((p) => p.slug === slug);
}

export function searchableText(post: Post): string {
  return [post.title, post.summary, post.tags.join(' '), post.paragraphs.join(' ')]
    .join(' ')
    .toLowerCase();
}

export function formatPostDate(date: string): string {
  // 内容里的日期是不带时区的 YYYY-MM-DD（Flutter 端相当于本地零点）
  return date.slice(0, 10);
}

export interface FeedQuery {
  category: string | null;
  tag: string | null;
  keyword: string;
}

export interface FeedPage {
  items: Post[];
  total: number;
  page: number;
  pageCount: number;
}

export const emptyQuery: FeedQuery = { category: null, tag: null, keyword: '' };

export function hasFilter(q: FeedQuery): boolean {
  return q.category !== null || q.tag !== null || q.keyword !== '';
}

/**
 * 搜索 / 分类 / 标签 / 分页。与 Flutter PostRepository 的规则一致：
 * 标题 + 摘要 + 标签 + 正文包含关键词（忽略大小写），每页 8 篇。
 */
export function queryPosts(query: FeedQuery, page: number): FeedPage {
  const keyword = query.keyword.trim().toLowerCase();
  const filtered = posts.filter((post) => {
    if (query.category !== null && categorySlug(post.category) !== query.category) {
      return false;
    }
    if (query.tag !== null && !post.tags.includes(query.tag)) return false;
    if (keyword && !searchableText(post).includes(keyword)) return false;
    return true;
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), pageCount);
  const start = (safePage - 1) * PAGE_SIZE;
  return {
    items: filtered.slice(start, start + PAGE_SIZE),
    total: filtered.length,
    page: safePage,
    pageCount,
  };
}
