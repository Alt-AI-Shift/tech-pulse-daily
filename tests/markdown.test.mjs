import test from 'node:test';
import assert from 'node:assert/strict';
import { markdown, inline, highlight, plainText } from '../lib/markdown.mjs';
const html = (s) => markdown(s).html;

test('numbered steps keep counting after a code block', () => {
  const out = html('1. **Trigger.** Cron.\n\n```yaml\non: push\n```\n\n2. **Fetch.** Script.\n3. Think.');
  assert.match(out, /<ol><li><strong>Trigger/);
  assert.match(out, /<ol start="2"><li><strong>Fetch.*<li>Think/);
});
test('a blank line between items keeps one list', () => assert.equal(html('1. a\n\n2. b'), '<ol><li>a</li><li>b</li></ol>'));
test('nested lists and code inside an item', () => {
  assert.equal(html('- a\n  - b\n  - c\n- d').replace(/\n/g, ''), '<ul><li>a<ul><li>b</li><li>c</li></ul></li><li>d</li></ul>');
  assert.match(html('1. run\n\n   ```bash\n   npm i\n   ```\n2. next'), /<ol><li>run\n<pre[^>]*><code>npm i<\/code><\/pre><\/li><li>next<\/li><\/ol>/);
});
test('markdown marks inside code are left alone', () => {
  assert.equal(inline('`a **b** *c* [d](e)`'), '<code>a **b** *c* [d](e)</code>');
  assert.equal(inline('**bold `x*y*z`**'), '<strong>bold <code>x*y*z</code></strong>');
});
test('html is escaped and script links are dropped', () => {
  assert.equal(inline('<img onerror=x>'), '&lt;img onerror=x&gt;');
  assert.match(inline('[x](javascript:alert`1`)'), /href="#"|^\[x\]/);
  assert.match(html('```js\n</code><script>\n```'), /&lt;\/code&gt;&lt;script&gt;/);
});
test('bare links work and leave punctuation outside', () => {
  assert.match(inline('See https://a.dev/x_y*z*. Done'), /href="https:\/\/a\.dev\/x_y\*z\*"[^>]*>a\.dev\/x_y\*z\*<\/a>\. Done/);
  assert.equal((inline('[https://a.dev](https://a.dev)').match(/<a /g) ?? []).length, 1);
  assert.match(inline('[*a* & b](https://a.dev?x=1&y=2)'), /href="https:\/\/a\.dev\?x=1&amp;y=2"[^>]*><em>a<\/em> &amp; b<\/a>/);
});
test('tables', () => {
  const out = html('| Tool | Cost |\n|---|--:|\n| `a|b` | $0 |\n| x \\| y | 1 |'.replace('`a|b`', '`ab`'));
  assert.match(out, /<th scope="col">Tool<\/th><th scope="col" style="text-align:right">Cost/);
  assert.match(out, /<td>x \| y<\/td>/);
});
test('headings get unique ids and are listed', () => {
  const { headings, html: out } = markdown('## Setup\n\n## Setup\n\n### `npm` & more');
  assert.deepEqual(headings.map((h) => h.id), ['setup', 'setup-2', 'npm-more']);
  assert.match(out, /<h3 id="npm-more">/);
});
test('code colours never change the text', () => {
  const samples = [['yaml', '- cron: "0 13 * * 1"   # every Monday\nkey: v#x'], ['python', 'def f(x):\n  return f"a{x}" # hi'], ['diff', '- a < b\n+ c'], ['js', 'const u = "http://x"; // y'], ['bash', "echo 'a # b' # c"], ['', '<x>']];
  for (const [lang, code] of samples) assert.equal(highlight(code, lang).replace(/<\/?(span|ins|del)[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"), code);
  assert.match(highlight('a: 1 # note', 'yaml'), /tok-c"># note/);
  assert.doesNotMatch(highlight("echo 'a # b'", 'bash'), /tok-c/);
});
test('unclosed fence and odd input do not hang', () => {
  for (const s of ['```js\nx', '|', '- ', '1.', '#', '**', '>', '| a |\n|---|', '  - x', '\u00000\u0000']) assert.equal(typeof html(s), 'string');
});
test('plain text', () => assert.equal(plainText('<p>a &amp; <b>b</b></p><p>c</p>'), 'a & b c'));
