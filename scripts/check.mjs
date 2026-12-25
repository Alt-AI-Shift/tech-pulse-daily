// Checks the built site: broken links, missing or damaged files, duplicate ids, missing names and alt text, page details, JSON-LD,
// search data, feed and sitemap. Problems stop a deploy, notes do not. Usage: npm run check   (run a build first)
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { OUT, BASE, SITE_URL } from '../lib/context.mjs';
import { unesc } from '../lib/markdown.mjs';

const problems = [];
const notes = [];
const entries = await readdir(OUT, { recursive: true, withFileTypes: true }).catch(() => []);
const files = entries.filter((e) => e.isFile()).map((e) => path.relative(OUT, path.join(e.parentPath ?? e.path, e.name)).split(path.sep).join('/'));
const fileSet = new Set(files);
const read = (f) => readFile(path.join(OUT, f), 'utf8').catch(() => { problems.push(`${f}: file is missing`); return ''; });
const json = async (f) => { try { return JSON.parse(await read(f)); } catch (e) { problems.push(`${f}: does not parse: ${e.message}`); return []; } };
const all = (s, re) => [...s.matchAll(re)].map((m) => m[1]);

const pages = new Map();
for (const f of files.filter((x) => x.endsWith('.html'))) {
  const html = await read(f);
  pages.set(f, { html, ids: all(html, /\sid="([^"]+)"/g) });
}
const posts = [...pages.keys()].filter((f) => /^posts\/[^/]+\/index\.html$/.test(f));
if (!pages.has('index.html')) problems.push('index.html: file is missing');
if (!posts.length) problems.push('no post pages were built');

// Turns a link on `page` into {file, hash}, or null when it leaves the site.
function resolve(page, href) {
  if (SITE_URL && (href === SITE_URL || href.startsWith(`${SITE_URL}/`))) href = BASE + href.slice(SITE_URL.length + 1);
  if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(href)) return null;
  try {
    const u = new URL(href, `http://x${BASE}${page.replace(/index\.html$/, '')}`);
    if (!u.pathname.startsWith(BASE)) return { file: `(outside ${BASE}) ${u.pathname}`, hash: '' };
    let file = decodeURIComponent(u.pathname.slice(BASE.length));
    if (file === '' || file.endsWith('/')) file += 'index.html';
    return { file, hash: decodeURIComponent(u.hash.slice(1)) };
  } catch { return { file: '(not a valid address)', hash: '' }; }
}
function checkLink(page, ref, bad) {
  if (!ref) { bad('empty link or image address'); return; }
  const to = resolve(page, ref);
  if (!to) return;
  if (!fileSet.has(to.file)) bad(`"${ref}" points to a file that does not exist`);
  else if (to.hash && !pages.get(to.file)?.ids.includes(to.hash)) bad(`"${ref}" points to a section that does not exist`);
}

const titles = new Map();
for (const [page, { html, ids }] of pages) {
  const bad = (msg) => problems.push(`${page}: ${msg}`);
  const markup = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, (s) => s.slice(0, s.indexOf('>') + 1));
  const refs = all(markup, /\s(?:href|src|poster|data-poster|data-webm|data-mov|data-large|data-index)="([^"]*)"/g);
  for (const v of all(markup, /\ssrcset="([^"]*)"/g)) refs.push(...v.split(',').map((x) => x.trim().split(' ')[0]));
  for (const v of all(markup, /\sdata-flip="([^"]*)"/g)) refs.push(...v.split(' '));
  refs.push(...all(markup, /property="og:(?:image|url)" content="([^"]*)"/g));

  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const walk = (v, k) => { if (v && typeof v === 'object') for (const [n, x] of Object.entries(v)) walk(x, Array.isArray(v) ? k : n); else if (['url', 'item', 'image', 'mainEntityOfPage'].includes(k)) refs.push(String(v).replace(/&/g, '&amp;')); };
      walk(JSON.parse(m[1]));
    } catch (e) { bad(`JSON-LD does not parse: ${e.message}`); }
  }
  for (const ref of new Set(refs.map(unesc))) checkLink(page, ref, bad);

  // Pages must not load anything from other websites.
  for (const [tag, name] of markup.matchAll(/<(script|link|iframe|img|video|source)\b[^>]*>/g)) {
    const u = unesc(tag.match(/\s(?:src|href)="([^"]*)"/)?.[1] ?? '');
    if (!/^(https?:)?\/\//i.test(u) || resolve(page, u) || (name === 'link' && /rel="(canonical|alternate|me)"/.test(tag))) continue;
    (name === 'img' ? notes : problems).push(`${page}: loads ${u} from another website`);
  }

  const twice = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (twice.length) bad(`id used more than once: ${[...new Set(twice)].join(', ')}`);
  for (const v of all(markup, /\s(?:aria-controls|aria-labelledby|aria-describedby|for)="([^"]*)"/g)) for (const id of v.split(/\s+/)) if (!ids.includes(id)) bad(`refers to id "${id}", which is not on the page`);
  for (const [img] of markup.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(img)) bad(`image without alt text: ${img.slice(0, 90)}`);
  for (const [whole, tag, attrs, inner] of markup.matchAll(/<(a|button)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    if (!/\saria-label="[^"]+"/.test(attrs) && !inner.replace(/<img\b[^>]*\salt="([^"]*)"[^>]*>/g, '$1').replace(/<[^>]*>/g, '').trim()) bad(`${tag === 'a' ? 'link' : 'button'} without a name: ${whole.slice(0, 90)}`);
  }
  const h1 = (markup.match(/<h1\b/g) ?? []).length;
  if (h1 !== 1) bad(`has ${h1} h1 headings, expected 1`);
  if (!/<html lang="[a-z]/.test(markup)) bad('has no language');
  if (!/<meta name="description" content="[^"]+">/.test(markup)) bad('has no description');
  const title = markup.match(/<title>([^<]*)<\/title>/)?.[1].trim();
  if (!title) bad('has no title');
  else if (titles.has(title)) notes.push(`${page}: has the same title as ${titles.get(title)}`);
  titles.set(title, page);
  const canonical = markup.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  if (canonical == null ? !/<meta name="robots" content="noindex">/.test(markup) : resolve(page, unesc(canonical))?.file !== page) bad(`canonical address is ${canonical ?? 'missing'}`);
  // Looks at names, dates and attributes only: the text of an article may well be about undefined.
  const own = markup.replace(/<(pre|code)\b[\s\S]*?<\/\1>/g, '').replace(/\s(?:content|alt|title|aria-label|data-search)="[^"]*"/g, '');
  if (/="(?:undefined|null|NaN|[^"]*(?:\[object Object\]|Invalid Date)[^"]*)"|<(?:title|h1|time|\w+ class="[^"]*")[^>]*>\s*(?:undefined|null|NaN|Invalid Date|\[object Object\])\s*</.test(own)) bad('shows "undefined" or another missing value');

  // Only a note: a post may show these on purpose.
  const prose = markup.match(/<div class="prose">([\s\S]*?)<aside/)?.[1].replace(/<(pre|code)\b[\s\S]*?<\/\1>/g, '').replace(/<[^>]*>/g, ' ') ?? '';
  const left = prose.match(/.{0,30}(?:\]\(|\]\[|\*\*|`{3}|&lt;(?:https?:|\/?[a-z]+&gt;)).{0,30}/);
  if (left) notes.push(`${page}: this may be Markdown or HTML that did not work: ${unesc(left[0]).trim()}`);
}

/* ---------- search, mascots, styles ---------- */
const search = await json('search.json');
for (const item of search) {
  checkLink('index.html', BASE + item.url, (msg) => problems.push(`search.json: ${msg}`));
  if (item.thumb) checkLink('index.html', item.thumb, (msg) => problems.push(`search.json: ${msg}`));
}
for (const { src } of await json('assets/pet/pets.json')) if (!fileSet.has(`assets/pet/${src}`)) problems.push(`assets/pet/pets.json: ${src} does not exist`);
for (const f of files.filter((x) => x.endsWith('.css'))) {
  for (const u of all(await read(f), /url\(\s*["']?([^"')]+)/g)) if (!/^(data:|#)/.test(u)) checkLink(f, u, (msg) => problems.push(`${f}: ${msg}`));
}

/* ---------- feed and sitemap ---------- */
function checkXml(name, text) {
  const bad = (msg) => problems.push(`${name}: ${msg}`);
  if (/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/u.test(text)) bad('has a character that XML does not allow');
  const bare = text.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '').replace(/<\?[\s\S]*?\?>/g, '');
  const stack = [];
  for (const [, end, tag, self] of bare.matchAll(/<(\/?)([\w:]+)[^>]*?(\/?)>/g)) if (end) { if (stack.pop() !== tag) { bad(`</${tag}> does not match an open tag`); return; } } else if (!self) stack.push(tag);
  if (stack.length) bad(`<${stack.pop()}> is never closed`);
  if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);)|\]\]>/i.test(bare)) bad('has a character that is not escaped');
}
const feed = await read('feed.xml');
const sitemap = await read('sitemap.xml');
checkXml('feed.xml', feed);
checkXml('sitemap.xml', sitemap);
const locs = all(sitemap, /<loc>([^<]*)<\/loc>/g).map(unesc);
const guids = all(feed, /<guid[^>]*>([^<]*)<\/guid>/g).map(unesc);
for (const u of locs) checkLink('index.html', u, (msg) => problems.push(`sitemap.xml: ${msg}`));
for (const u of new Set([...all(feed, /<(?:link|guid)[^>]*>([^<]*)</g), ...all(feed, /\s(?:href|src)="([^"]*)"/g)].map(unesc))) {
  // readers show the feed away from the site, so every address has to be a full one
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u) && (SITE_URL || !u.startsWith(BASE))) problems.push(`feed.xml: "${u}" is not a full address`);
  else checkLink('index.html', u, (msg) => problems.push(`feed.xml: ${msg}`));
}
for (const d of [...all(feed, /<(?:pubDate|lastBuildDate)>([^<]*)</g), ...all(sitemap, /<lastmod>([^<]*)</g)]) if (Number.isNaN(Date.parse(d))) problems.push(`"${d}" in the feed or sitemap is not a date`);
if (new Set(guids).size !== guids.length) problems.push('feed.xml: two posts have the same guid');
if (guids.length < Math.min(posts.length, 30)) problems.push(`feed.xml: has ${guids.length} posts, expected ${Math.min(posts.length, 30)}`);

// A post has to be reachable from everywhere it is listed.
const targets = (list) => new Set(list.map((u) => resolve('index.html', unesc(u))?.file));
for (const [where, set] of [['index.html', targets(all(pages.get('index.html')?.html ?? '', /\shref="([^"]*)"/g))], ['sitemap.xml', targets(locs)], ['search.json', targets(search.map((x) => BASE + x.url))]]) {
  for (const p of posts) if (!set.has(p)) problems.push(`${where}: does not list ${p}`);
}

/* ---------- images ---------- */
// Cut-off files, for example from a damaged image cache.
const whole = {
  webp: (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' && b.length >= b.readUInt32LE(4) + 8,
  png: (b) => b.toString('latin1', 1, 4) === 'PNG' && b.includes('IEND'),
  jpg: (b) => b[0] === 0xff && b[1] === 0xd8 && b.lastIndexOf(Buffer.from([0xff, 0xd9])) > 0,
  gif: (b) => b.toString('latin1', 0, 3) === 'GIF',
};
whole.jpeg = whole.jpg;
let biggest = [0, ''];
for (const f of files) {
  const test = whole[path.extname(f).slice(1).toLowerCase()];
  if (!test) continue;
  const b = await readFile(path.join(OUT, f));
  if (b.length < 20 || !test(b)) problems.push(`${f}: image is damaged or cut off`);
  if (/\/s\/[^/]+\.webp$/.test(f) && b.length > biggest[0]) biggest = [b.length, f];
}
if (biggest[0] > 90_000) notes.push(`${biggest[1]}: card image is ${Math.round(biggest[0] / 1000)} KB, better under 90 KB`);

if (notes.length) console.log(`${notes.length} note(s):\n  - ${notes.join('\n  - ')}`);
if (problems.length) {
  console.error(`${problems.length} problem(s):\n  - ${problems.join('\n  - ')}`);
  process.exit(1);
}
console.log(`Checked ${pages.size} pages and ${files.length} files. No problems.`);
