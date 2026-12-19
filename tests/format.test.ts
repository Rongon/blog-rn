import assert from 'node:assert/strict';
import test from 'node:test';
import { AppException, displayNameOf } from '@/lib/api';
import { formatRelativeTime } from '@/lib/format';

const NOW = new Date('2026-12-19T12:00:00+08:00').getTime();

test('相对时间：刚刚 / 分钟 / 小时 / 天 / 日期', () => {
  assert.equal(formatRelativeTime('', NOW), '');
  assert.equal(formatRelativeTime('not-a-date', NOW), '');
  assert.equal(formatRelativeTime('2026-12-19T11:59:30+08:00', NOW), '刚刚');
  assert.equal(formatRelativeTime('2026-12-19T12:00:00+08:00', NOW), '刚刚');
  assert.equal(formatRelativeTime('2026-12-19T11:59:00+08:00', NOW), '1 分钟前');
  assert.equal(formatRelativeTime('2026-12-19T11:15:00+08:00', NOW), '45 分钟前');
  assert.equal(formatRelativeTime('2026-12-19T10:59:00+08:00', NOW), '1 小时前');
  assert.equal(formatRelativeTime('2026-12-19T01:00:00+08:00', NOW), '11 小时前');
  assert.equal(formatRelativeTime('2026-12-18T11:00:00+08:00', NOW), '1 天前');
  assert.equal(formatRelativeTime('2026-11-25T12:00:00+08:00', NOW), '24 天前');
  assert.equal(formatRelativeTime('2026-11-01T12:00:00+08:00', NOW), '2026-11-01');
});

test('AppException：文案与是否可重试', () => {
  assert.equal(new AppException('network').userMessage, '网络不可用，稍后再试');
  assert.equal(new AppException('timeout').userMessage, '请求超时，稍后再试');
  assert.equal(new AppException('server', { status: 503 }).userMessage, '服务端出错（503），稍后再试');
  assert.equal(new AppException('server').userMessage, '服务端出错（500），稍后再试');
  assert.equal(new AppException('notFound').userMessage, '内容不存在或已被删除');
  assert.equal(new AppException('unauthorized', { message: '请先登录' }).userMessage, '请先登录');
  assert.equal(new AppException('unauthorized').userMessage, '登录状态过期了，重新登录一下。');
  assert.equal(new AppException('cancelled').userMessage, '请求已取消');
  assert.equal(new AppException('decode', { message: '格式不对' }).userMessage, '格式不对');
  assert.equal(new AppException('unknown').userMessage, '出了点问题');

  assert.equal(new AppException('network').retryable, true);
  assert.equal(new AppException('timeout').retryable, true);
  assert.equal(new AppException('server', { status: 500 }).retryable, true);
  assert.equal(new AppException('unauthorized').retryable, false);
  assert.equal(new AppException('notFound').retryable, false);
  assert.equal(new AppException('cancelled').retryable, false);

  const err = new AppException('server', { status: 500, code: 'BOOM', message: '炸了' });
  assert.ok(err instanceof Error);
  assert.equal(err.name, 'AppException');
  assert.equal(err.status, 500);
  assert.equal(err.code, 'BOOM');
  assert.equal(err.serverMessage, '炸了');
});

test('displayNameOf：优先 name，再 login，都没有给匿名', () => {
  assert.equal(displayNameOf(null), '');
  assert.equal(displayNameOf(undefined), '');
  assert.equal(displayNameOf({ id: '1', login: 'rongon', name: '曾泽龙' }), '曾泽龙');
  assert.equal(displayNameOf({ id: '1', login: 'rongon', name: '  曾泽龙  ' }), '曾泽龙');
  assert.equal(displayNameOf({ id: '1', login: 'rongon', name: '   ' }), 'rongon');
  assert.equal(displayNameOf({ id: '1', login: 'rongon' }), 'rongon');
  assert.equal(displayNameOf({ id: '1', login: '  ' }), '匿名');
});
