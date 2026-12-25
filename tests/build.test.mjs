import test from 'node:test';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { project, post, PNG } from './helpers.mjs';

const read = (p, f) => readFileSync(p.file(f), 'utf8');

test('images and links in a post work on the page and in the feed, under a path', (t) => {
  const p = project(t, { 'a-post': post({}, '![one](shot.png) ![two](slides/01.png) [file](notes.txt) [other](/skills/) [top](#main) [up](../a-post/)\n\n```js\nconst a = "]]>"; // <b>\n```') });
  p.write('content/posts/a-post/shot.png', PNG);
  p.write('content/posts/a-post/slides/01.png', PNG);
  p.write('content/posts/a-post/notes.txt', 'x');
  p.write('content/posts/a-post/private.txt', 'not linked');
  assert.equal(p.run('build.mjs').code, 0);
  const html = read(p, 'dist/posts/a-post/index.html');
  assert.match(html, /<img src="shot\.png"/);
  assert.match(html, /<a href="\/blog\/skills\/">other/);
  assert.deepEqual([existsSync(p.file('dist/posts/a-post/shot.png')), existsSync(p.file('dist/posts/a-post/notes.txt')), existsSync(p.file('dist/posts/a-post/private.txt'))], [true, true, false]);
  const feed = read(p, 'dist/feed.xml');
  const at = 'https://x.dev/blog/posts/a-post/';
  for (const s of [`src="${at}shot.png"`, `src="${at}slides/01.png"`, 'href="https://x.dev/blog/skills/"', `href="${at}#main"`, `href="${at}"`, `<guid>${at}</guid>`]) assert.ok(feed.includes(s), s);
  assert.ok(feed.includes('const a = &quot;]]&gt;&quot;; // &lt;b&gt;'), 'code is kept as text');
  assert.equal(p.run('scripts/check.mjs').code, 0);
});

test('a broken post, an empty site or bad data stops the build and leaves the last good site', (t) => {
  const p = project(t);
  assert.equal(p.run('build.mjs').code, 0);
  const good = read(p, 'dist/index.html');
  const fails = (why) => { const r = p.run('build.mjs'); assert.equal(r.code, 1, r.out); assert.match(r.out, why); assert.equal(read(p, 'dist/index.html'), good); assert.doesNotMatch(r.out, /\n\s+at /); };
  const breaks = (slug, text, why) => { p.write(`content/posts/${slug}/post.md`, text); fails(why); rmSync(p.file(`content/posts/${slug}`), { recursive: true }); };
  breaks('b', post({ date: 'soon' }), /b\/post\.md: date/);
  breaks('b', post({}, '![x](missing.png)'), /"missing\.png" is not in the post folder/);
  breaks('b', post({}, '![x](../../../package.json)'), /not in the post folder/);
  breaks('b', post({}, '```js\nx'), /code block is never closed/);
  breaks('b', 'no block', /must start with/);
  breaks('My "post"', post(), /folder name/);
  p.write('content/posts/c/slides/01.png', PNG);
  fails(/c\/post\.md: file is missing/);
  rmSync(p.file('content/posts/c'), { recursive: true });
  p.write('content/skills.json', '[{"id":');
  fails(/skills\.json cannot be read/);
  p.write('content/skills.json', '[]');
  rmSync(p.file('content/posts/a-post'), { recursive: true });
  fails(/No posts found/);
  assert.deepEqual(readdirSync(p.file('.cache')), []);
});

test('text from posts and skills cannot break out of the page, data or feed', (t) => {
  const evil = `</script><script>alert(1)</script>"'><img src=x onerror=alert(1)>]]>`;
  const p = project(t, { 'a-post': post({ title: `T ${evil}`, summary: `S\u0008 ${evil}`, tags: `['${evil.replaceAll("'", "''")}']` }, `# H ${evil}\n\n${evil}`) });
  p.write('content/skills.json', JSON.stringify([{ id: 'x', name: evil, description: evil, accent: '"><script>', mascot: '../../../../package' }]));
  const built = p.run('build.mjs');
  assert.equal(built.code, 0, built.out);
  for (const f of ['index.html', 'posts/a-post/index.html', 'skills/index.html', 'series/tech-news/index.html']) {
    const html = read(p, `dist/${f}`);
    assert.doesNotMatch(html, /<script>alert|<img src=x|--accent:"/, f);
  }
  const feed = read(p, 'dist/feed.xml');
  assert.doesNotMatch(feed, /<script>|<img src=x|\u0008/);
  const r = p.run('scripts/check.mjs');
  assert.equal(r.code, 0, r.out);
});

test('a draft with a comment after it stays hidden', (t) => {
  const p = project(t, { 'a-post': post(), b: post({ title: 'Secret', draft: 'true # until Friday' }) });
  assert.equal(p.run('build.mjs').code, 0);
  assert.ok(!existsSync(p.file('dist/posts/b')));
});

test('dist can be read by the web server, and the address needs no exact slashes', (t) => {
  const p = project(t);
  assert.equal(p.run('build.mjs', { env: { SITE_BASE: '//', SITE_URL: 'https://x.dev//' } }).code, 0);
  assert.equal(statSync(p.file('dist')).mode & 0o055, 0o055);
  assert.match(read(p, 'dist/index.html'), /href="\/feed\.xml"/);
  assert.match(read(p, 'dist/sitemap.xml'), /<loc>https:\/\/x\.dev\/skills\//);
});

test('new-post makes a post that must be filled in before it builds', (t) => {
  const p = project(t);
  assert.equal(p.run('scripts/new-post.mjs', { args: ['My', '\u00c9t\u00e9 post'] }).code, 0);
  const r = p.run('build.mjs');
  assert.equal(r.code, 1);
  assert.deepEqual(r.out.match(/my-ete-post\/post\.md: (\w+)/g)?.map((x) => x.split(' ')[1]), ['title', 'summary', 'the']);
  writeFileSync(p.file('content/posts/my-ete-post/post.md'), read(p, 'content/posts/my-ete-post/post.md').replace('Your post title', 'Mine').replace(/summary: .*/, 'summary: Mine.').replace(/Paste the .*/, 'Text.'));
  const again = p.run('build.mjs');
  assert.equal(again.code, 0, again.out);
});

test('the scripts sent to readers have no syntax errors', () => {
  const dir = new URL('../src/assets/', import.meta.url);
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.js'))) {
    const r = spawnSync(process.execPath, ['--check', new URL(f, dir).pathname], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
  }
});

const order = (text, ...parts) => { const at = parts.map((x) => text.indexOf(x)); assert.ok(at.every((n) => n >= 0) && at.every((n, i) => !i || n > at[i - 1]), `${parts.join(' < ')} -> ${at}`); };
test('a post page has its slides in order, their text, dates, links and neighbours', (t) => {
  const p = project(t, {
    old: post({ title: 'Oldest', date: '2026-01-02', tags: '[zebra]' }),
    mid: post({ title: 'Middle', date: '2026-02-03', tags: '[qa, ai]', linkedin: 'https://l.dev/1', youtube: 'https://y.dev/2' }, '## First part\n\nText.\n\n## Second part\n\nText.\n\n## Third part\n\nText.'),
    new: post({ title: 'Newest', date: '2026-03-04', tags: '[qa, ai]' }),
  });
  for (const f of ['1.png', '2.png', '10.png', 'notes.key']) p.write(`content/posts/mid/slides/${f}`, PNG);
  p.write('content/posts/mid/slides.txt', 'The "cover" <b>\n\nLast one.\n');
  p.write('content/skills.json', JSON.stringify([{ id: 'install', name: 'My tool', description: 'Does <b>it</b>. Use when <img src=x onerror=alert(1)> breaks.' }]));
  const built = p.run('build.mjs');
  assert.equal(built.code, 0, built.out);
  const html = read(p, 'dist/posts/mid/index.html');
  order(html, 'slides/1.png"', 'slides/2.png"', 'slides/10.png"');
  assert.match(html, /alt="Slide 1 of 3: The &quot;cover&quot; &lt;b&gt;"/);
  assert.match(html, /alt="Slide 2 of 3"/);
  assert.match(html, /alt="Slide 3 of 3: Last one\."/);
  assert.ok(!existsSync(p.file('dist/posts/mid/slides/notes.key')), 'only slides are published');
  assert.match(html, /<time datetime="2026-02-03">Feb 3, 2026</);
  assert.match(html, /property="og:image" content="https:\/\/x\.dev\/blog\/posts\/mid\/slides\/1\.png"/);
  assert.match(html, /data-copy="https:\/\/x\.dev\/blog\/posts\/mid\/"/);
  assert.match(html, /Also on <a href="https:\/\/l\.dev\/1"[^>]*>LinkedIn<\/a> <a href="https:\/\/y\.dev\/2"[^>]*>YouTube</);
  order(html, 'href="#first-part"', 'href="#second-part"', 'href="#third-part"', 'id="first-part"');
  const pager = html.match(/<nav class="pager"[\s\S]*?<\/nav>/)[0];
  assert.match(pager, /Newer[\s\S]*Newest/);
  assert.match(pager, /Older[\s\S]*Oldest/);
  order(html.slice(html.indexOf('id="related-title"')), 'posts/new/', 'posts/old/');
  order(read(p, 'dist/feed.xml'), '<title>Newest', '<title>Middle', '<title>Oldest');
  const skills = read(p, 'dist/skills/index.html');
  assert.ok(skills.includes('claude-skills/skills/install ~/.claude/skills/'), 'install command names the skill folder');
  assert.doesNotMatch(skills, /<img src=x|<b>it/);
  const r = p.run('scripts/check.mjs');
  assert.equal(r.code, 0, r.out);
});

test('posts about missing values, and a site without projects, pass the check', (t) => {
  const p = project(t, { 'a-post': post({ title: 'Why your page says [object Object]', summary: 'Safari shows Invalid Date and Chrome does not.', tags: '["null", undefined]' }, '## Slides top\n\n## Main') }, { projects: [] });
  p.write('content/skills.json', JSON.stringify([{ id: 'null', name: 'null', description: 'undefined' }]));
  assert.equal(p.run('build.mjs').code, 0);
  const r = p.run('scripts/check.mjs');
  assert.equal(r.code, 0, r.out);
  assert.doesNotMatch(read(p, 'dist/index.html'), /projects\//);
});

test('slides that would not show and unclosed notes are named; drafts only show in the preview', (t) => {
  const p = project(t);
  const fails = (why) => { const r = p.run('build.mjs'); assert.equal(r.code, 1); assert.match(r.out, why); };
  p.write('content/posts/a-post/slides/01.heic', 'x');
  fails(/01\.heic would not show/);
  rmSync(p.file('content/posts/a-post/slides'), { recursive: true });
  p.write('content/posts/a-post/slides/01.png', PNG);
  p.write('content/posts/a-post/slides.txt', 'one\ntwo');
  fails(/2 lines for 1 slides/);
  rmSync(p.file('content/posts/a-post/slides.txt'));
  p.write('content/posts/a-post/post.md', post({}, 'Hi <!-- todo'));
  fails(/never closed with -->/);
  p.write('content/posts/a-post/post.md', post());
  p.write('content/posts/later/post.md', post({ title: 'Later', draft: 'true' }));
  p.write('content/posts/half/post.md', '---\ntitle: Half\ndraft: true\n---\n');
  const r = p.run('build.mjs', { env: { SITE_DRAFTS: '1' } });
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /Draft not shown yet[\s\S]*half\/post\.md: date/);
  assert.match(read(p, 'dist/posts/later/index.html'), /Draft, only in this preview/);
  assert.equal(p.run('build.mjs').code, 0);
  assert.ok(!existsSync(p.file('dist/posts/later')));
});
