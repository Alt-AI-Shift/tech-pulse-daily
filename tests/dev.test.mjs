import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { cpSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import path from 'node:path';
import { project, post, PNG } from './helpers.mjs';

async function serve(t, p) {
  const child = spawn(process.execPath, [p.file('scripts/dev.mjs')], { cwd: p.dir, env: { ...process.env, PORT: '0' } });
  t.after(() => child.kill());
  let log = '';
  for (const s of [child.stdout, child.stderr]) s.on('data', (d) => { log += d; });
  const until = async (fn, why) => { for (let n = 0; n < 100; n++) { const x = await fn(); if (x) return x; await wait(100); } throw new Error(`${why}\n${log}`); };
  const port = await until(() => log.match(/localhost:(\d+)/)?.[1], 'did not start');
  // http.request sends the address as written; fetch would tidy it first
  const get = (path) => new Promise((ok, no) => http.request({ port, path }, (res) => { let body = ''; res.on('data', (d) => { body += d; }).on('end', () => ok({ status: res.statusCode, body, to: res.headers.location })); }).on('error', no).end());
  return { get, until, child, builds: () => (log.match(/Built \d+/g) ?? []).length, log: () => log };
}
const page = (s, path, re) => s.until(async () => re.test((await s.get(path)).body), `${path} never matched ${re}`);
// Saves the way sed -i and many editors do: a new file takes the place of the old one.
const replace = (p, file, text) => { p.write(`${file}.new`, text); renameSync(p.file(`${file}.new`), p.file(file)); };

test('odd addresses do not crash the server or leave dist/', async (t) => {
  const s = await serve(t, project(t));
  for (const [path, status] of [['/%E0%A4%A', 400], ['//', 200], ['/%00', 404], ['/..%2f..%2fpackage.json', 404], ['/../package.json', 404], ['/nope', 404], ['/', 200]]) assert.equal((await s.get(path)).status, status, path);
  assert.doesNotMatch((await s.get('/..%2fpackage.json')).body, /"scripts"/);
  assert.deepEqual([(await s.get('/posts/a-post')).status, (await s.get('/posts/a-post')).to], [302, '/posts/a-post/']);
  assert.equal(s.child.exitCode, null);
});

test('new, broken, fixed and deleted posts show up', async (t) => {
  const p = project(t);
  const s = await serve(t, p);
  p.write('content/posts/later/post.md', post({ title: 'Later' }));
  p.write('content/posts/later/slides/01.png', PNG);
  await page(s, '/posts/later/', /<h1>Later/);
  await page(s, '/posts/later/slides/01.png', /PNG/);
  p.write('content/posts/later/post.md', post({ date: 'x' }));
  await s.until(() => /Waiting for a fix/.test(s.log()), 'no message');
  await page(s, '/posts/later/', /<h1>Later/); // the last good version stays up
  p.write('content/posts/later/post.md', post({ title: 'Fixed' }));
  await page(s, '/posts/later/', /<h1>Fixed/);
  rmSync(p.file('content/posts/later'), { recursive: true });
  await s.until(async () => (await s.get('/posts/later/')).status === 404, 'deleted post is still up');
});

test('files saved by replacing them are noticed every time, and nothing rebuilds on its own', async (t) => {
  const p = project(t);
  rmSync(p.file('src')); // a real copy instead of the link, because this test edits it
  cpSync(path.resolve(import.meta.dirname, '../src'), p.file('src'), { recursive: true });
  const css = readFileSync(p.file('src/assets/style.css'), 'utf8');
  const config = JSON.parse(readFileSync(p.file('site.config.json'), 'utf8'));
  const s = await serve(t, p);
  for (const n of [1, 2, 3]) {
    replace(p, 'src/assets/style.css', `${css}\n/* save ${n} */`);
    await page(s, '/assets/style.css', new RegExp(`save ${n}`));
    replace(p, 'content/posts/a-post/post.md', post({ title: `Save ${n}` }));
    await page(s, '/posts/a-post/', new RegExp(`<h1>Save ${n}`));
    replace(p, 'site.config.json', JSON.stringify({ ...config, tagline: `Line ${n}` }));
    await page(s, '/', new RegExp(`<h1>Line ${n}`));
  }
  p.write('src/assets/style.css', `${css}\n/* plain save */`);
  await page(s, '/assets/style.css', /plain save/);
  await wait(800);
  const before = s.builds();
  await wait(900);
  assert.equal(s.builds(), before, 'keeps rebuilding with nothing changed');
});

test('starts with a broken post and recovers when it is fixed', async (t) => {
  const p = project(t, { 'a-post': post({ series: 'nope' }) });
  const s = await serve(t, p);
  assert.match((await s.get('/')).body, /terminal/);
  p.write('content/posts/a-post/post.md', post());
  await page(s, '/', /A post/);
});
