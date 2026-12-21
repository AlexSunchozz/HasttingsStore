import assert from 'node:assert/strict';
import { test } from 'node:test';
import { strip } from './comments.js';

test('CSS: removes comments, retains strings and URLs', () => {
  assert.equal(strip('.css', '/*top*/.x { color: red; /* note */ content: "/*text*/"; background: url("https://x/a"); }'),
    '.x { color: red;  content: "/*text*/"; background: url("https://x/a"); }');
});
test('CSS: rejects ambiguous token merging', () => {
  assert.throws(() => strip('.css', '.x { --parts: red/**/blue; }'), /изменяет токены/);
});
test('JS: preserves URL, regex and line terminators', () => {
  const input = 'const url = "https://example.org"; // note\nconst regex = /a\\/b/;';
  const output = strip('.js', input);
  assert.equal(output.length, input.length);
  assert.ok(output.includes('https://example.org'));
  assert.ok(output.includes('/a\\/b/'));
  assert.ok(!output.includes('note'));
});
test('HTML: strips actual comments, not attribute strings or JSON', () => {
  assert.equal(strip('.html', '<!--note--><p title="<!--text-->">Hi</p><script type="application/json">{"a":"// text"}</script>'),
    '<p title="<!--text-->">Hi</p><script type="application/json">{"a":"// text"}</script>');
});
test('SVG: strips XML comments, retains attributes', () => {
  assert.equal(strip('.svg', '<svg><!--note--><path d="M0 0"/></svg>'), '<svg><path d="M0 0"/></svg>');
});
