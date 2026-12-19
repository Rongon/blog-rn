import assert from 'node:assert/strict';
import test from 'node:test';
import { LineSplitter, SseParser, Utf8StreamDecoder } from '@/lib/sse';

test('SseParser：多行 data 用换行拼接，空行才派发', () => {
  const parser = new SseParser();
  assert.deepEqual(parser.addLine('event: delta'), []);
  assert.deepEqual(parser.addLine('data: {"type":"delta"'), []);
  assert.deepEqual(parser.addLine('data: ,"text":"你"}'), []); // 去掉冒号后的一个空格
  assert.deepEqual(parser.addLine(''), ['{"type":"delta"\n,"text":"你"}']);
  assert.deepEqual(parser.addLine(''), []); // 连续空行不重复派发
});

test('SseParser：注释和未知字段忽略，data 可以没有冒号', () => {
  const parser = new SseParser();
  assert.deepEqual(parser.addLine(': keep-alive'), []);
  assert.deepEqual(parser.addLine('id: 7'), []);
  assert.deepEqual(parser.addLine('retry: 3000'), []);
  assert.deepEqual(parser.addLine('data'), []);
  assert.deepEqual(parser.addLine(''), ['']);
  // 两个空 data 行合成一个换行
  parser.addLine('data: a');
  parser.addLine('data:');
  assert.deepEqual(parser.addLine(''), ['a\n']);
});

test('SseParser：最后一条没有空行结尾时 finish 补派发一次', () => {
  const parser = new SseParser();
  parser.addLine('data: first');
  parser.addLine('');
  parser.addLine('data: tail');
  assert.deepEqual(parser.finish(), ['tail']);
  assert.deepEqual(parser.finish(), []);
  assert.deepEqual(parser.addLine(''), []);
});

test('LineSplitter：兼容 LF / CRLF / CR，跨块的 \\r\\n 不误切', () => {
  const splitter = new LineSplitter();
  assert.deepEqual(splitter.push('one\r'), []);
  assert.deepEqual(splitter.push('\ntwo\nthree\rfour'), ['one', 'two', 'three']);
  assert.deepEqual(splitter.push('\nlast'), ['four']);
  assert.deepEqual(splitter.push('\r'), []); // 末尾 CR 等下一块确认
  assert.deepEqual(splitter.push('\n'), ['last']);
  assert.deepEqual(splitter.push('final-without-newline'), []);
  assert.deepEqual(splitter.finish(), ['final-without-newline']);
  assert.deepEqual(splitter.finish(), []);
});

test('Utf8StreamDecoder：多字节字符被任意切块也能还原（中文 + emoji）', () => {
  const text = '你好，世界 🌊 café — SSE 流式解码';
  const bytes = new TextEncoder().encode(text);
  const decoder = new Utf8StreamDecoder();
  let out = '';
  // 逐字节喂入：每一个多字节字符都会被切开
  for (const b of bytes) out += decoder.push(new Uint8Array([b]));
  out += decoder.finish();
  assert.equal(out, text);
  assert.equal(decoder.push(new TextEncoder().encode('again')), 'again');
});
