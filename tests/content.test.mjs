import test from 'node:test';
import assert from 'node:assert/strict';
import { frontProblems, parseFront, loadPosts, related } from '../lib/content.mjs';

const good = { title: 'T', date: '2026-12-01', series: 'tech-news', summary: 'S', tags: ['a'] };
test('good front matter passes', () => assert.deepEqual(frontProblems(good), []));
test('mistakes are named', () => {
  assert.match(frontProblems({ ...good, date: '2026-02-30' })[0], /real day/);
  assert.match(frontProblems({ ...good, date: '1 Dec' })[0], /YYYY-MM-DD/);
  assert.match(frontProblems({ ...good, series: 'nope' })[0], /not in site\.config\.json.*tech-news/);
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
