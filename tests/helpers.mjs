// Makes a small copy of the project in a temporary folder, so tests can break things without touching the real one.
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
export const post = (over = {}, body = 'Hello.') => `---\n${Object.entries({ title: 'A post', date: '2026-12-01', series: 'tech-news', summary: 'Short.', tags: '[qa]', ...over }).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n\n${body}\n`;

export function project(t, posts = { 'a-post': post() }) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'tpd-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const f of ['build.mjs', 'site.config.json', 'package.json', 'lib', 'scripts']) cpSync(path.join(ROOT, f), path.join(dir, f), { recursive: true });
  symlinkSync(path.join(ROOT, 'src'), path.join(dir, 'src'));
  const write = (f, data) => { mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); writeFileSync(path.join(dir, f), data); };
  write('content/skills.json', '[]');
  for (const [slug, text] of Object.entries(posts)) write(`content/posts/${slug}/post.md`, text);
  const run = (file, { args = [], env = {}, node = [] } = {}) => {
    const r = spawnSync(process.execPath, [...node, path.join(dir, file), ...args], { cwd: dir, encoding: 'utf8', env: { ...process.env, CI: '', SITE_OUT: '', SITE_URL: 'https://x.dev/blog', SITE_BASE: '/blog/', ...env } });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  return { dir, write, run, file: (f) => path.join(dir, f) };
}
