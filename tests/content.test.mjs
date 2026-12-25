import test from 'node:test';
import assert from 'node:assert/strict';
import { frontProblems, parseFront, loadPosts, related, configProblems, cleanSkills } from '../lib/content.mjs';
import { config } from '../lib/context.mjs';

const [first] = config.series; // the real names may change
const good = { title: 'T', date: '2026-12-01', series: first.id, summary: 'S', tags: ['a'] };
test('good front matter passes', () => assert.deepEqual(frontProblems(good), []));
test('mistakes are named', () => {
  assert.match(frontProblems({ ...good, date: '2026-02-30' })[0], /real day/);
  assert.match(frontProblems({ ...good, date: '1 Dec' })[0], /YYYY-MM-DD/);
  assert.match(frontProblems({ ...good, series: 'nope' })[0], new RegExp(`not in site\\.config\\.json.*${first.id}`));
  assert.match(frontProblems({ ...good, linkedin: 'lnkd.in/x' })[0], /https/);
  assert.equal(frontProblems({}).length, 4);
});
test('front matter values keep their colons', () => assert.equal(parseFront('---\ntitle: A: b\ntags: [x, "y"]\n---\nhi').data.title, 'A: b'));
test('every published post is valid, newest first', async () => {
  const posts = await loadPosts();
  assert.ok(posts.length > 0);
  assert.deepEqual(posts.map((p) => p.date), posts.map((p) => p.date).sort().reverse());
  for (const p of posts) assert.ok(!related(p, posts).includes(p));
  for (const p of posts) if (p.slideText.length) assert.equal(p.slideText.length, p.slides.length, `${p.slug}/slides.txt needs one line per slide`);
});

/* ---------- second pass ---------- */
const front = (s) => parseFront(`---\n${s}\n---\nbody`).data;
test('front matter: comments, quotes, lists and blocks', () => {
  assert.equal(front('draft: true # until Friday').draft, 'true');
  assert.equal(front('title: 3 Things. AI Is Not #1.').title, '3 Things. AI Is Not #1.');
  assert.equal(front("title: Don't say 'no'").title, "Don't say 'no'");
  assert.equal(front('title: "Fix" the thing').title, '"Fix" the thing');
  assert.equal(front('title: "Say \\"hi\\""').title, 'Say "hi"');
  assert.deepEqual(front('tags: [a, "b, c", d] # x').tags, ['a', 'b, c', 'd']);
  assert.deepEqual(front('tags:\n  - a\n  - "b: c"\ntitle: T'), { tags: ['a', 'b: c'], title: 'T' });
  assert.equal(front('description: >\n  one\n  two\n\n  three\nname: x').description, 'one two\nthree');
  assert.equal(front('description: |-\n  a: b\n  c').description, 'a: b\nc');
  assert.equal(front('summary: one\n  two').summary, 'one two');
  assert.equal(front('name: real\nmetadata:\n  name: other').name, 'real');
});
test('front matter survives Windows files and names a missing block', () => {
  assert.deepEqual(parseFront('\ufeff---\r\ntitle: x\r\n---\r\nhi'), { data: { title: 'x' }, body: 'hi' });
  assert.match(parseFront('---\ntitle: x\n\ntext').error, /never closed/);
  assert.match(parseFront('text').error, /start with/);
});
test('example text and unclear draft values are refused', () => {
  assert.match(frontProblems({ ...good, title: 'Your post title' })[0], /example text/);
  assert.match(frontProblems({ ...good, draft: 'maybe' })[0], /draft/);
  assert.match(frontProblems({ ...good, youtube: 'https://' })[0], /https/);
});
test('site.config.json: the real file is fine, unsafe or missing values are named', () => {
  assert.deepEqual(configProblems(), []);
  const broken = structuredClone(config);
  broken.series[0].accent = 'red;"><script>';
  broken.projects = [{ id: 'p', title: 'P', accent: '#fff', status: 'Built', summary: 'S', tags: [], links: [{ label: 'Go', url: 'javascript:alert(1)' }] }];
  broken.series.push({ ...broken.series[0], id: '../x' });
  broken.author.youtube = 'youtube.com/@x';
  const text = configProblems(broken).join('\n');
  for (const re of [/accent must be/, /link must be/, /points must be a list/, /id may only/, /author\.youtube/]) assert.match(text, re);
});
test('skills from the other repo keep only known fields with safe values', () => {
  const [a, b, ...rest] = cleanSkills([
    { id: 'ok', name: 'A\u202eb\n c', description: 'x'.repeat(5000), accent: 'red"onload=x', mascot: '../../x', extra: 1 },
    { id: 'styled', accent: '#7fa877', mascot: 'notebook' },
    { id: 'ok', name: 'twice' }, { id: '"><script>' }, { name: 'no id' }, null,
  ]);
  assert.deepEqual([Object.keys(a), a.name, a.description.length], [['id', 'name', 'description'], 'A b c', 1024]);
  assert.deepEqual(b, { id: 'styled', name: 'styled', description: '', accent: '#7fa877', mascot: 'notebook' });
  assert.equal(rest.length, 0);
  assert.throws(() => cleanSkills({ message: 'rate limit' }), /list/);
});
