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
