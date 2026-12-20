import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PAGE_SIZE,
  assetFor,
  categories,
  categorySlug,
  emptyQuery,
  findPost,
  formatPostDate,
  hasFilter,
  posts,
  queryPosts,
  tags,
} from '@/data/content';

test('内容包：9 篇文章按日期倒序，素材都能映射', () => {
  assert.equal(posts.length, 9);
  const dates = posts.map((p) => p.date);
  assert.deepEqual(dates, [...dates].sort().reverse());
  assert.equal(posts[0].slug, 'first-screen-30mb-to-1mb');
  for (const post of posts) {
    assert.ok(post.title.length > 0, post.slug);
    assert.ok(post.paragraphs.length > 0, post.slug);
    assert.ok(post.readingMinutes > 0, post.slug);
    assert.ok(assetFor(post.cover) !== undefined, `cover: ${post.cover}`);
  }
  assert.equal(findPost('dark-mode-is-not-inverting')?.category, '技术');
  assert.equal(findPost('nope'), undefined);
  assert.equal(findPost(undefined), undefined);
});

test('REST 查询：每页 8 篇，9 篇分两页，页码自动夹紧', () => {
  assert.equal(PAGE_SIZE, 8);
  const first = queryPosts(emptyQuery, 1);
  assert.equal(first.total, 9);
  assert.equal(first.items.length, 8);
  assert.equal(first.pageCount, 2);
  assert.equal(first.page, 1);

  const second = queryPosts(emptyQuery, 2);
  assert.equal(second.items.length, 1);
  assert.equal(second.items[0].slug, 'dark-mode-is-not-inverting');

  assert.equal(queryPosts(emptyQuery, 0).page, 1);
  assert.equal(queryPosts(emptyQuery, 99).page, 2);
  const none = queryPosts({ category: null, tag: null, keyword: '不存在的词条xyz' }, 5);
  assert.equal(none.total, 0);
  assert.equal(none.items.length, 0);
  assert.equal(none.pageCount, 1);
  assert.equal(none.page, 1);
});

test('筛选：分类、标签、大小写不敏感搜索，以及正文搜索', () => {
  assert.deepEqual(categories, [
    { name: '技术', postCount: 8 },
    { name: '旅行', postCount: 1 },
  ]);
  assert.equal(categorySlug('技术'), 'tech');
  assert.equal(categorySlug('旅行'), 'travel');
  assert.equal(categorySlug('其他'), 'other');

  assert.equal(queryPosts({ category: 'travel', tag: null, keyword: '' }, 1).total, 1);
  assert.equal(queryPosts({ category: 'tech', tag: null, keyword: '' }, 1).total, 8);
  assert.equal(queryPosts({ category: 'industry', tag: null, keyword: '' }, 1).total, 0);

  const lighthouse = tags.find((t) => t.name === 'Lighthouse');
  assert.equal(lighthouse?.postCount, 3);
  const byTag = queryPosts({ category: null, tag: 'Lighthouse', keyword: '' }, 1);
  assert.equal(byTag.total, 3);
  assert.ok(byTag.items.every((p) => p.tags.includes('Lighthouse')));

  const lower = queryPosts({ category: null, tag: null, keyword: '  lighthouse ' }, 1);
  const upper = queryPosts({ category: null, tag: null, keyword: 'LIGHTHOUSE' }, 1);
  assert.equal(lower.total, 3);
  assert.deepEqual(lower.items.map((p) => p.slug), upper.items.map((p) => p.slug));

  // 只在正文里出现的词也要能搜到（标题/摘要都没有这个片段）
  const target = findPost('dark-mode-is-not-inverting');
  if (!target) throw new Error('样例文章不见了');
  const phrase = target.paragraphs[0].slice(0, 8);
  assert.ok(!target.title.includes(phrase));
  const bodyHit = queryPosts({ category: null, tag: null, keyword: phrase }, 1);
  assert.ok(bodyHit.items.some((p) => p.slug === target.slug));

  // 多条件是与关系
  assert.equal(
    queryPosts({ category: 'travel', tag: null, keyword: 'lighthouse' }, 1).total,
    0,
  );
  assert.equal(
    queryPosts({ category: 'travel', tag: null, keyword: 'lighthouse' }, 1).pageCount,
    1,
  );
});

test('筛选状态、日期格式与素材映射', () => {
  assert.equal(hasFilter(emptyQuery), false);
  assert.equal(hasFilter({ category: 'tech', tag: null, keyword: '' }), true);
  assert.equal(hasFilter({ category: null, tag: 'Lighthouse', keyword: '' }), true);
  assert.equal(hasFilter({ category: null, tag: null, keyword: 'abc' }), true);
  assert.equal(formatPostDate('2026-10-19T00:00:00'), '2026-10-19');
  assert.equal(formatPostDate('2026-10-19'), '2026-10-19');
  assert.equal(assetFor(undefined), undefined);
  assert.equal(assetFor(null), undefined);
  assert.equal(assetFor('images/tech/lcp-preload-ab.webp'), assetFor('tech/lcp-preload-ab.webp'));
});

test('正文 AST：表格、图片尺寸、代码块都来自构建期，与 Web Markdown 同源', () => {
  const allBlocks = posts.flatMap((post) => post.blocks);

  const tables = allBlocks.filter(
    (block): block is Extract<(typeof allBlocks)[number], { type: 'table' }> =>
      block.type === 'table',
  );
  assert.equal(tables.length, 10);
  assert.deepEqual(
    tables.map((table) => [table.header.length, table.rows.length]),
    [
      [3, 4],
      [3, 4],
      [3, 2],
      [3, 2],
      [2, 2],
      [3, 8],
      [3, 5],
      [3, 3],
      [3, 3],
      [3, 5],
    ],
  );
  for (const table of tables) {
    assert.ok(table.header.length > 0);
    assert.ok(table.rows.length > 0);
    for (const row of table.rows) {
      assert.equal(row.length, table.header.length);
    }
  }

  const images = allBlocks.filter(
    (block): block is Extract<(typeof allBlocks)[number], { type: 'img' }> =>
      block.type === 'img',
  );
  assert.equal(images.length, 23);
  for (const image of images) {
    assert.ok((image.width ?? 0) > 0, image.src);
    assert.ok((image.height ?? 0) > 0, image.src);
    assert.notEqual(assetFor(image.src), undefined, image.src);
  }

  const codeBlocks = allBlocks.filter(
    (block): block is Extract<(typeof allBlocks)[number], { type: 'code' }> =>
      block.type === 'code',
  );
  assert.equal(codeBlocks.length, 24);
  const colors = new Set<string>();
  for (const code of codeBlocks) {
    assert.ok(code.tokens.length > 0, code.lang);
    assert.equal(
      code.tokens
        .map((line) => line.map((token) => token.v).join(''))
        .join('\n'),
      code.text.replace(/\n$/, ''),
      `token 拼接要与原文一致：${code.lang}`,
    );
    for (const token of code.tokens.flat()) {
      assert.match(token.l, /^#[0-9a-fA-F]{6}$/);
      assert.match(token.d, /^#[0-9a-fA-F]{6}$/);
      colors.add(token.l);
    }
  }
  assert.ok(colors.size > 5, '代码块应带多色语法高亮');
});
