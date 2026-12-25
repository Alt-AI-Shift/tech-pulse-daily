// Checks the built site in dist/: broken links, missing files, duplicate ids, missing alt text, headings, JSON-LD and feeds.
// Usage: npm run check   (run a build first)
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { OUT, BASE, SITE_URL } from '../lib/context.mjs';

const problems = [];
const files = (await readdir(OUT, { recursive: true, withFileTypes: true })).filter((e) => e.isFile()).map((e) => path.relative(OUT, path.join(e.parentPath ?? e.path, e.name)).split(path.sep).join('/'));
const fileSet = new Set(files);
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const pages = new Map();
for (const f of files.filter((x) => x.endsWith('.html'))) {
  const html = await readFile(path.join(OUT, f), 'utf8');
  pages.set(f, { html, ids: [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]) });
}

// Turns a link on `page` into {file, hash}, or null when it leaves the site.
function resolve(page, href) {
  if (SITE_URL && href.startsWith(SITE_URL)) href = BASE + href.slice(SITE_URL.length + 1);
  if (/^[a-z]+:|^\/\//i.test(href)) return null;
  const u = new URL(href, `http://x${BASE}${page.replace(/index\.html$/, '')}`);
  if (!u.pathname.startsWith(BASE)) return { file: `(outside ${BASE}) ${u.pathname}`, hash: '' };
  let file = decodeURIComponent(u.pathname.slice(BASE.length));
  if (file === '' || file.endsWith('/')) file += 'index.html';
  return { file, hash: decodeURIComponent(u.hash.slice(1)) };
}

for (const [page, { html, ids }] of pages) {
  const bad = (msg) => problems.push(`${page}: ${msg}`);
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, (s) => s.slice(0, s.indexOf('>') + 1));
  const refs = [...markup.matchAll(/\s(?:href|src|poster|data-poster|data-webm|data-mov|data-large|data-index)="([^"]*)"/g)].map((m) => m[1]);
  for (const m of markup.matchAll(/\ssrcset="([^"]*)"/g)) refs.push(...m[1].split(',').map((x) => x.trim().split(' ')[0]));
  for (const m of markup.matchAll(/\sdata-flip="([^"]*)"/g)) refs.push(...m[1].split(' '));
  for (const m of markup.matchAll(/property="og:image" content="([^"]*)"/g)) refs.push(m[1]);
  for (const ref of new Set(refs.map(decode))) {
    if (!ref) { bad('empty link or image address'); continue; }
    const to = resolve(page, ref);
    if (!to) continue;
    if (!fileSet.has(to.file)) bad(`"${ref}" points to a file that does not exist`);
    else if (to.hash && !/^slide-/.test(to.hash) && !pages.get(to.file)?.ids.includes(to.hash)) bad(`"${ref}" points to a section that does not exist`);
  }
  const twice = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (twice.length) bad(`id used more than once: ${[...new Set(twice)].join(', ')}`);
  for (const [img] of markup.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(img)) bad(`image without alt text: ${img.slice(0, 90)}`);
  const h1 = (markup.match(/<h1\b/g) ?? []).length;
  if (h1 !== 1) bad(`has ${h1} h1 headings, expected 1`);
  if (!/<meta name="description" content="[^"]+">/.test(markup)) bad('has no description');
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { JSON.parse(m[1]); } catch (e) { bad(`JSON-LD does not parse: ${e.message}`); }
}

for (const item of JSON.parse(await readFile(path.join(OUT, 'search.json'), 'utf8'))) {
  const to = resolve('index.html', BASE + item.url);
  if (!fileSet.has(to.file) || (to.hash && !pages.get(to.file).ids.includes(to.hash))) problems.push(`search.json: "${item.url}" does not exist`);
}
for (const f of ['feed.xml', 'sitemap.xml']) if (/\bundefined\b|\bNaN\b|Invalid Date/.test(await readFile(path.join(OUT, f), 'utf8'))) problems.push(`${f}: contains undefined or an invalid date`);

const size = async (f) => (await stat(path.join(OUT, f))).size;
const biggest = Math.max(...await Promise.all(files.filter((f) => /\/s\/[^/]+\.webp$/.test(f)).map(size)), 0);
if (biggest > 90_000) problems.push(`a card image is ${Math.round(biggest / 1000)} KB, expected under 90 KB`);

if (problems.length) {
  console.error(`${problems.length} problem(s):\n  - ${problems.join('\n  - ')}`);
  process.exit(1);
}
console.log(`Checked ${pages.size} pages and ${files.length} files. No problems.`);
