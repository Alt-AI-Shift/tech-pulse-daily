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

/* ---------- second pass: compared with the CommonMark rules ---------- */
test('links in angle brackets, with titles, brackets or code', () => {
  assert.match(inline('Repo: <https://a.dev/x?a=1&b=2>'), /^Repo: <a href="https:\/\/a\.dev\/x\?a=1&amp;b=2"[^>]*>a\.dev\/x\?a=1&amp;b=2<\/a>$/);
  assert.equal(inline('<me@a.dev> or <mailto:me@a.dev>'), '<a href="mailto:me@a.dev">me@a.dev</a> or <a href="mailto:me@a.dev">me@a.dev</a>');
  assert.equal(inline('<javascript:alert(1)> <b> a<b'), '&lt;javascript:alert(1)&gt; &lt;b&gt; a&lt;b');
  assert.match(inline('[x](https://a.dev/A_(b)) end'), /href="https:\/\/a\.dev\/A_\(b\)"[^>]*>x<\/a> end/);
  assert.match(inline('[x](https://a.dev "My \\"t\\"")'), /href="https:\/\/a\.dev" title="My &quot;t&quot;"/);
  assert.match(inline('[a [b] `c](d)`](https://a.dev)'), />a \[b\] <code>c\]\(d\)<\/code><\/a>/);
  assert.match(inline('(https://a.dev/x_(y)).'), /^\(<a href="https:\/\/a\.dev\/x_\(y\)"[^>]*>a\.dev\/x_\(y\)<\/a>\)\.$/);
  assert.match(inline('**https://a.dev**'), /^<strong><a href="https:\/\/a\.dev"/);
  assert.doesNotMatch(inline('[a [b](https://b.dev) c](https://a.dev)'), /<a [^>]*>((?!<\/a>).)*<a /);
});
test('emphasis next to punctuation, spaces and other emphasis', () => {
  assert.equal(inline('2 * 3 * 4 and 2 ** 3 ** 4'), '2 * 3 * 4 and 2 ** 3 ** 4');
  assert.equal(inline('***both*** and **a *b* c**'), '<em><strong>both</strong></em> and <strong>a <em>b</em> c</strong>');
  assert.equal(inline('_a_ snake_case_name __b__'), '<em>a</em> snake_case_name <strong>b</strong>');
  assert.equal(inline('**Note:**text, "**q**" (*x*)'), '<strong>Note:</strong>text, &quot;<strong>q</strong>&quot; (<em>x</em>)');
});
test('escapes, entities, comments and code spans', () => {
  assert.equal(inline('\\*a\\* \\[x\\](y) 1986\\. C:\\dir'), '*a* [x](y) 1986. C:\\dir');
  assert.equal(inline('&copy; &#8212; &lt;b&gt; AT&T &bogus; `&copy;`'), '\u00a9 \u2014 &lt;b&gt; AT&amp;T &amp;bogus; <code>&amp;copy;</code>');
  assert.equal(inline('``a ` b``'), '<code>a ` b</code>');
  const flat = (s) => html(s).replace(/\s+/g, ' ');
  assert.equal(flat('a <!-- note --> b\n\n<!-- one\n\ntwo -->\n\nc'), '<p>a b</p> <p>c</p>');
  assert.equal(flat('Hello <!-- one\n\ntwo --> after'), '<p>Hello after</p>');
  assert.doesNotMatch(flat('- a <!-- one\n\n  two -->\n- b\n\n> c <!-- one\n> two -->'), /one|two/);
  assert.match(flat('`<!-- a -->` and ``b ` <!-- c -->``'), /&lt;!-- a --&gt;.*&lt;!-- c --&gt;/);
  assert.match(html('```html\n<!-- kept -->\n```\n\n- x\n\n  ```\n  <!-- also\n  ```'), /kept[\s\S]*also/);
  assert.match(markdown('x\n\n<!-- open').warnings[0], /never closed/);
});
test('unsafe addresses never become links', () => {
  for (const u of ['javascript:alert(1)', 'JaVaScript:x', 'java&#115;cript:x', '<java\tscript:x>', 'data:text/html,x', 'file:///etc/passwd']) {
    assert.match(inline(`[x](${u})`), /^<a href="#">x<\/a>$/, u);
    assert.match(inline(`![x](${u})`), /^<img src="#"/, u);
  }
  assert.match(inline('![a" onerror="x](b.png)'), /alt="a&quot; onerror=&quot;x"/);
  assert.match(inline('[x](a"onclick="b)'), /href="a&quot;onclick=&quot;b"/);
});
test('a line that wraps to a number or a loose line stays in place', () => {
  assert.equal(html('It was in\n2026. A good year.'), '<p>It was in 2026. A good year.</p>');
  assert.equal(html('Do:\n1. a\n2. b'), '<p>Do:</p>\n<ol><li>a</li><li>b</li></ol>');
  assert.equal(html('- a\nmore\n- b'), '<ul><li>a more</li><li>b</li></ul>');
  assert.equal(html('> a\nmore'), '<blockquote>a more</blockquote>');
  assert.equal(html('a  \nb\\\nc'), '<p>a<br>b<br>c</p>');
});
test('list markers: +, tabs, empty items, start numbers', () => {
  assert.equal(html('+ a\n+ b'), '<ul><li>a</li><li>b</li></ul>');
  assert.equal(html('- a\n\t- b'), '<ul><li>a\n<ul><li>b</li></ul></li></ul>');
  assert.equal(html('-\n- b'), '<ul><li></li><li>b</li></ul>');
  assert.equal(html('0. a'), '<ol start="0"><li>a</li></ol>');
  assert.equal(html('- - -\n\n___'), '<hr>\n<hr>');
});
test('fences: ~~~, indented, longer closing marks, text after the marks', () => {
  assert.match(html('~~~js\nx\n~~~'), /<pre data-lang="js"[^>]*><code>x<\/code>/);
  assert.match(html('  ```\n  x\n    y\n  ```'), /<code>x\n {2}y<\/code>/);
  assert.match(html('```\na\n```js\nb\n````\nc'), /<code>a\n```js\nb<\/code><\/pre>\n<p>c<\/p>/);
  assert.equal(html('```x``` y'), '<p><code>x</code> y</p>');
  assert.deepEqual(markdown('```js\nx').warnings.length, 1);
});
test('headings: all levels, closing marks, underlined, none that clash with page ids', () => {
  assert.equal(html('##### a\n###### b ##'), '<h5 id="a">a</h5>\n<h6 id="b">b</h6>');
  assert.equal(html('Title\n---\ntext'), '<h2 id="title">Title</h2>\n<p>text</p>');
  assert.deepEqual(markdown('## Main\n## Slide 1\n## BG').headings.map((h) => h.id), ['main-2', 'slide-1-2', 'bg-2']);
  assert.deepEqual(markdown('## Lanc\u00e9 \u00e0 Paris\n## \u65e5\u672c').headings.map((h) => h.id), ['lanc\u00e9-\u00e0-paris', '\u65e5\u672c']);
  assert.deepEqual(markdown('## a\n## a 2\n## a').headings.map((h) => h.id), ['a', 'a-2', 'a-3']);
});
test('tables after text, with one-dash rules and pipes in code', () => {
  assert.match(html('Text\n| a | b |\n|-|-|\n| `x \\| y` | |'), /^<p>Text<\/p>\n<div class="table-wrap".*<td><code>x \| y<\/code><\/td><td><\/td>/);
  assert.doesNotMatch(html('a | b\n---\nc'), /<table/);
});
test('tags always close in the right order', () => {
  const bits = ['*', '**', '_', '`', '[', ']', '(', '![', '](', '<', '"', '\\', '\n', '\n\n', '- ', '  - ', '1. ', '> ', '# ', '|', '|---|', '```', 'a', 'b c', 'https://a.dev/', '\t', '<!--', '-->', '---', '<script>'];
  let seed = 7;
  const next = () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  for (let n = 0; n < 8000; n++) {
    const src = Array.from({ length: 1 + next() * 20 }, () => bits[Math.floor(next() * bits.length)]).join('');
    const open = [];
    const text = html(src).replace(/<(\/?)([a-z]+\d?)[^<>]*>/g, (_, end, tag) => { if (end) assert.equal(open.pop(), tag, JSON.stringify(src)); else if (!['hr', 'br', 'img'].includes(tag)) open.push(tag); return ''; });
    assert.ok(!open.length && !/[<>]/.test(text), JSON.stringify(src));
  }
});
test('large and hostile input stays fast and does not crash', () => {
  const r = (s, n = 100_000) => s.repeat(n / s.length);
  const start = performance.now();
  for (const s of [r('*a **b '), r('['), r('!['), r('[a]('), r('[a](b "c'), r('> '), r('>'), r('- '), r('1. '), r('# a\n'), `https://a.dev${r('"')}x`, `https://a.dev${r(')')}x`, `- a${r('\n')}  b`, `a|b\n${r(' ')}x`, r('`a'), r('<!--'), `\`\`\`yaml\n${r(' ')}`, `\`\`\`js\n${r('/* ')}`]) html(s);
  assert.ok(performance.now() - start < 8000, `took ${Math.round(performance.now() - start)} ms`);
});
