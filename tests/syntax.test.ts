import assert from 'node:assert/strict';
import test from 'node:test';
import {
  highlightCode,
  normalizeLanguageName,
  resolveLanguage,
  tokenStyle,
} from '@/lib/syntax';

test('语言别名归一：与 Flutter 端 _normalizeLanguage 一致', () => {
  assert.equal(normalizeLanguageName('  Python3  '), 'python');
  assert.equal(normalizeLanguageName('shellscript'), 'bash');
  assert.equal(normalizeLanguageName('Dockerfile'), 'docker');
  assert.equal(normalizeLanguageName('ts'), 'ts');
  assert.equal(normalizeLanguageName(''), '');
  assert.equal(resolveLanguage('ts'), 'ts');
  assert.equal(resolveLanguage('typescript'), 'typescript');
  assert.equal(resolveLanguage('bash'), 'bash');
  assert.equal(resolveLanguage('plaintext'), null);
  assert.equal(resolveLanguage('not-a-real-language'), null);
});

test('TypeScript 高亮：保留原文、按行切分，并带出关键字/字符串等 token', () => {
  const code = 'const message: string = "Hello, World!";\nconsole.log(message);';
  const result = highlightCode(code, 'typescript');
  assert.ok(result);
  assert.equal(result.language, 'typescript');
  assert.deepEqual(
    result.lines.map((line) => line.map((token) => token.content).join('')),
    code.split('\n'),
  );

  const tokens = result.lines.flat();
  assert.ok(tokens.some((token) => token.types.includes('keyword')));
  assert.ok(tokens.some((token) => token.types.includes('string')));
  assert.ok(tokens.some((token) => token.types.includes('function') || token.types.includes('method')));
  assert.ok(tokens.some((token) => token.types.includes('operator')));
});

test('bash 高亮可用；未知语言、纯文本和空代码返回 null（界面回退为墨色纯文本）', () => {
  const result = highlightCode('npm install -g typescript', 'bash');
  assert.ok(result);
  assert.equal(result.language, 'bash');
  assert.ok(result.lines.flat().length > 0);
  assert.equal(highlightCode('x', 'not-a-real-language'), null);
  assert.equal(highlightCode('x', 'text'), null);
  assert.equal(highlightCode('', 'typescript'), null);
});

test('token 语义 → Flutter val_highlight 浅/深两套色值', () => {
  assert.deepEqual(tokenStyle(['keyword'], 'light'), { color: '#B0226E' });
  assert.deepEqual(tokenStyle(['keyword'], 'dark'), { color: '#FF7AB6' });
  assert.deepEqual(tokenStyle(['string'], 'light'), { color: '#1E7A3A' });
  assert.deepEqual(tokenStyle(['string'], 'dark'), { color: '#8BD49C' });
  assert.deepEqual(tokenStyle(['comment', 'doc-comment'], 'light'), {
    color: '#55705F',
    fontStyle: 'italic',
  });
  assert.deepEqual(tokenStyle(['strong'], 'dark'), { fontWeight: '700' });
  assert.equal(tokenStyle(['plain'], 'light'), undefined);
});
