// Runs the real image step on a tiny project. Skipped where sharp is not installed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync, symlinkSync, truncateSync } from 'node:fs';
import path from 'node:path';
import { project } from './helpers.mjs';

const sharp = await import('sharp').then((m) => m.default, () => null);
const image = (color) => sharp({ create: { width: 1080, height: 1350, channels: 3, background: color } }).png().toBuffer();

test('small images are made, used by the pages, and made again when a slide changes', { skip: !sharp && 'sharp is not installed' }, async (t) => {
  const p = project(t);
  symlinkSync(path.resolve(import.meta.dirname, '..', 'node_modules'), p.file('node_modules'));
  const media = () => p.run('scripts/media.mjs', { env: { MEDIA_SKIP: 'pet' } });
  const small = '.cache/media/posts/a-post/s/01.png.webp';
  p.write('content/posts/a-post/slides/01.png', await image('#ff0000'));
  let r = media();
  assert.equal(r.code, 0, r.out);
  assert.equal(p.run('build.mjs').code, 0);
  const home = readFileSync(p.file('dist/index.html'), 'utf8');
  assert.match(home, /\/posts\/a-post\/s\/01\.png\.webp/);
  assert.doesNotMatch(home, /slides\/01\.png/);
  assert.match(readFileSync(p.file('dist/posts/a-post/index.html'), 'utf8'), /\/l\/01\.png\.webp[\s\S]*og\.jpg|og\.jpg[\s\S]*\/l\/01\.png\.webp/);
  assert.ok(existsSync(p.file('dist/posts/a-post/og.jpg')));
  assert.match(media().out, /0 made/);

  const red = readFileSync(p.file(small));
  p.write('content/posts/a-post/slides/01.png', await image('#0000ff'));
  assert.equal(media().code, 0);
  assert.notDeepEqual(readFileSync(p.file(small)), red);

  truncateSync(p.file(small), 0); // an empty file in a saved cache
  assert.equal(p.run('build.mjs').code, 0);
  assert.equal(media().code, 0);
  assert.ok(statSync(p.file(small)).size > 0);

  // one damaged slide: named, exit code 2, and the other images are kept
  p.write('content/posts/a-post/slides/02.png', (await image('#00ff00')).fill(0, 60, 400));
  r = media();
  assert.equal(r.code, 2, r.out);
  assert.match(r.out, /slides\/02\.png/);
  assert.deepEqual(readdirSync(p.file('.cache/media/posts/a-post/s')), ['01.png.webp']);
});
