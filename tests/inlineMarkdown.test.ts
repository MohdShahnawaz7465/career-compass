import test from 'node:test';
import assert from 'node:assert/strict';
import { parseInlineTokens } from '../src/lib/inlineMarkdown.ts';

test('parseInlineTokens converts backticks to code tokens and asterisks to em tokens', () => {
  assert.deepEqual(parseInlineTokens(''), []);
  assert.deepEqual(parseInlineTokens('Plain text'), [
    { type: 'text', value: 'Plain text' },
  ]);
  assert.deepEqual(
    parseInlineTokens('What does `await` pause *after* `GROUP BY`?'),
    [
      { type: 'text', value: 'What does ' },
      { type: 'code', value: 'await' },
      { type: 'text', value: ' pause ' },
      { type: 'em', value: 'after' },
      { type: 'text', value: ' ' },
      { type: 'code', value: 'GROUP BY' },
      { type: 'text', value: '?' },
    ]
  );
});

test('parseInlineTokens treats unclosed backticks and html tags strictly as plain text', () => {
  assert.deepEqual(parseInlineTokens('<script>alert(1)</script> `unclosed'), [
    { type: 'text', value: '<script>alert(1)</script> `unclosed' },
  ]);
});
