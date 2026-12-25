// Plants one fault at a time in a finished site and expects npm run check to name it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { project, post, PNG } from './helpers.mjs';

test('check finds every planted fault', (t) => {
  const p = project(t, { 'a-post': post({}, '## One\n\nHello, `undefined` and NaN.'), 'b-post': post({ title: 'undefined is not NaN' }) });
  p.write('content/posts/a-post/slides/01.png', PNG);
  assert.equal(p.run('build.mjs').code, 0);
  const clean = p.run('scripts/check.mjs');
  assert.equal(clean.code, 0, clean.out);
  const A = 'posts/a-post/index.html';
  const swap = (file, from, to) => [file, () => { const f = p.file(`bad/${file}`); const s = readFileSync(f, 'utf8'); assert.ok(from instanceof RegExp ? from.test(s) : s.includes(from), `${from} not in ${file}`); writeFileSync(f, s.replace(from, to)); }];
  const drop = (file) => [file, () => rmSync(p.file(`bad/${file}`), { recursive: true })];
  const cut = (file) => [file, () => writeFileSync(p.file(`bad/${file}`), readFileSync(p.file(`bad/${file}`)).subarray(0, 40))];
  const faults = [
    [swap(A, 'href="/blog/skills/"', 'href="/blog/skils/"'), /skils.*does not exist/],
    [swap(A, 'href="/blog/skills/"', 'href="/skills/"'), /outside|does not exist/],
    [swap(A, 'href="#main"', 'href="#mian"'), /section that does not exist/],
    [swap('index.html', 'href="/blog/posts/a-post/"', 'href="/blog/posts/a-post/#slide-9"'), /slide-9.*section/],
    [swap(A, 'href="/blog/skills/"', 'href="/blog/%E0%A4%A"'), /does not exist/],
    [swap(A, 'id="one"', 'id="main"'), /more than once: main/],
    [swap(A, 'aria-controls="site-nav"', 'aria-controls="nav"'), /id "nav", which is not/],
    [swap(A, /(<img[^>]*) alt="Slide[^"]*"/, '$1'), /without alt/],
    [swap(A, /<button type="button" class="dot"[^>]*>/, '<button>'), /button without a name/],
    [swap(A, '<h1>', '<h2>'), /0 h1/],
    [swap(A, /<title>[^<]*/, '<title>'), /no title/],
    [swap(A, /<link rel="canonical" href="[^"]*"/, '<link rel="canonical" href="https://x.dev/blog/"'), /canonical/],
    [swap(A, /"@type":"BlogPosting"/, '"@type":'), /JSON-LD does not parse/],
    [swap(A, /"mainEntityOfPage":"[^"]*"/, '"mainEntityOfPage":"https://x.dev/blog/gone/"'), /gone.*does not exist/],
    [swap(A, '<span>1 min read</span>', '<span class="m">undefined</span>'), /missing value/],
    [swap(A, '</head>', '<script src="https://cdn.dev/x.js"></script></head>'), /loads https:\/\/cdn\.dev/],
    [swap(A, '</head>', '<link rel="stylesheet" href="https://fonts.dev/x.css"></head>'), /loads https:\/\/fonts\.dev/],
    [swap('feed.xml', '</title>', ''), /feed\.xml: <\/|never closed|does not match/],
    [swap('feed.xml', 'Short.', 'Q&A'), /not escaped/],
    [swap('feed.xml', 'Short.', 'a\u0008'), /does not allow/],
    [swap('feed.xml', /<pubDate>[^<]*/, '<pubDate>Invalid Date'), /not a date/],
    [swap('feed.xml', /src="https:\/\/x\.dev\/blog\/posts\/a-post\//, 'src="'), /not a full address/],
    [swap('feed.xml', /src="https:\/\/x\.dev\/blog\/posts\/a-post\//, 'src="https://x.dev/blog/'), /does not exist/],
    [swap('feed.xml', /<item>[\s\S]*?<\/item>/, ''), /has 1 posts, expected 2/],
    [swap('sitemap.xml', 'posts/a-post/', 'posts/gone/'), /gone.*does not exist/],
    [swap('search.json', 'posts/a-post/', 'posts/gone/'), /gone.*does not exist/],
    [swap('search.json', '[', '{'), /does not parse/],
    [swap('assets/style.css', 'fonts/sora-latin.woff2', 'fonts/gone.woff2'), /gone\.woff2.*does not exist/],
    [swap('assets/pet/pets.json', '["', '["gone.gif","'), /gone\.gif does not exist/],
    [swap('index.html', /<div class="grid" id="grid">[\s\S]*?<\/div>\n    <nav/, '<div class="grid" id="grid"></div>\n    <nav'), /index\.html: does not list posts\//],
    [cut('posts/a-post/slides/01.png'), /damaged/],
    [cut('assets/mascot/wave.webp'), /damaged/],
    [drop('assets/app.js'), /app\.js.*does not exist/],
    [drop('posts'), /no post pages/],
    [drop('index.html'), /index\.html: file is missing/],
    [drop('feed.xml'), /feed\.xml/],
  ];
  const missed = [];
  for (const [[file, plant], expected] of faults) {
    rmSync(p.file('bad'), { recursive: true, force: true });
    cpSync(p.file('dist'), p.file('bad'), { recursive: true });
    plant();
    const r = p.run('scripts/check.mjs', { env: { SITE_OUT: 'bad' } });
    if (r.code !== 1 || !expected.test(r.out) || /\n\s+at /.test(r.out)) missed.push(`${file}: ${expected} -> ${r.code} ${r.out.slice(0, 300)}`);
  }
  assert.deepEqual(missed, []);
});

test('an empty folder is not a passed check', (t) => {
  const p = project(t);
  const r = p.run('scripts/check.mjs');
  assert.equal(r.code, 1);
  assert.match(r.out, /no post pages/);
});
