import assert from 'node:assert/strict';
import test from 'node:test';
import { findPost, type Block, type Inline } from '@/data/content';
import {
  blockGaps,
  blockMargins,
  collapseMargins,
  isImageCaption,
  tableColumnWidths,
} from '@/lib/article-layout';

test('文章间距：按 Web 的 CSS margin 折叠规则计算', () => {
  assert.equal(collapseMargins(22, 10), 22);
  assert.equal(collapseMargins(-6, -2), -6);
  assert.equal(collapseMargins(-6, 12), 6);
  assert.equal(collapseMargins(12, -6), 6);
  assert.equal(collapseMargins(0, 0), 0);

  assert.deepEqual(blockMargins({ type: 'h', level: 2, inlines: [] }), { top: 52, bottom: 18 });
  assert.deepEqual(blockMargins({ type: 'h', level: 3, inlines: [] }), { top: 36, bottom: 14 });
  assert.deepEqual(blockMargins({ type: 'p', inlines: [{ t: 'text', v: 'x' }] }), {
    top: 0,
    bottom: 22,
  });
  assert.deepEqual(blockMargins({ type: 'code', lang: 'ts', text: '', tokens: [] }), {
    top: 0,
    bottom: 24,
  });
  assert.deepEqual(blockMargins({ type: 'table', align: [], header: [], rows: [] }), {
    top: 0,
    bottom: 26,
  });
});

test('海岸线文章：图片 → 图注 6px，图注 → 正文 22px，段落 → 图片 22px', () => {
  const post = findPost('coastline');
  assert.ok(post);
  const captionIndex = post.blocks.findIndex((block) => isImageCaption(block));
  assert.ok(captionIndex > 0);
  assert.equal(post.blocks[captionIndex - 1].type, 'img');
  const caption = post.blocks[captionIndex];
  assert.equal(caption.type, 'p');
  assert.equal(caption.inlines.length, 1);
  assert.equal(caption.inlines[0].t, 'em');

  const gaps = blockGaps(post.blocks);
  assert.equal(gaps[0], 0);
  assert.equal(gaps[captionIndex], 6);
  assert.equal(gaps[captionIndex + 1], 22);
  // 图片后紧跟下一张图（第 8、9 块）时取两个正 margin 的较大值：max(12, 10)
  const secondCaption = post.blocks.findIndex(
    (block, index) => index > captionIndex && isImageCaption(block),
  );
  assert.ok(secondCaption > 0);
  assert.equal(gaps[secondCaption + 1], 22);
  assert.equal(gaps[secondCaption], 6);
});

test('表格列宽：按内容估宽、不小于最小宽度；短表不拉伸，宽表交给横向滚动', () => {
  const header: Inline[][] = [
    [{ t: 'text', v: '角色' }],
    [{ t: 'text', v: '浅色' }],
    [{ t: 'text', v: '深色' }],
  ];
  const rows: Inline[][][] = [
    [
      [{ t: 'text', v: '正文' }],
      [{ t: 'code', v: '#1f0909' }],
      [{ t: 'code', v: '#e8e6e1' }],
    ],
    [
      [{ t: 'text', v: '数据/强调（唯一的彩色）' }],
      [{ t: 'code', v: '#0d9488' }],
      [{ t: 'code', v: '#2dd4bf' }],
    ],
  ];
  const natural = tableColumnWidths(header, rows);
  assert.equal(natural.length, 3);
  for (const width of natural) {
    assert.ok(width >= 52);
  }
  // 第一列中文最长，必须比短表头宽
  assert.ok(natural[0] > 120);
  // 代码内容列比两个汉字的表头宽
  assert.ok(natural[1] > 70);
  assert.ok(natural[2] > 70);

  // 真实内容：三张表都与 Web 430px 实测列宽对得上（允许字体度量带来的几像素误差）
  const post = findPost('first-screen-30mb-to-1mb');
  assert.ok(post);
  const tables = post.blocks.filter(
    (block): block is Extract<Block, { type: 'table' }> => block.type === 'table',
  );
  assert.equal(tables.length, 3);
  const webColumnWidths = [
    [104, 225, 188],
    [50, 74, 52],
    [154, 67, 60],
  ];
  for (const [index, table] of tables.entries()) {
    const widths = tableColumnWidths(table.header, table.rows);
    assert.equal(widths.length, table.header.length);
    widths.forEach((width, column) => {
      assert.ok(
        Math.abs(width - webColumnWidths[index][column]) <= 8,
        `table ${index} col ${column}: RN估 ${width}px，Web实测 ${webColumnWidths[index][column]}px`,
      );
    });
  }
});
