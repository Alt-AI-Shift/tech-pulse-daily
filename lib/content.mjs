// Loads posts and skills from content/ and checks them, plus site.config.json.
import { readFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT, BASE, config } from './context.mjs';
import { markdown, plainText, unesc, PAGE_ID } from './markdown.mjs';

const IMG_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
const OTHER_IMG = /\.(?:heic|heif|avif|gif|tiff?|bmp|psd|ai|pdf|pptx?)$/i; // likely meant as slides
const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true });
const seriesById = new Map(config.series.map((s) => [s.id, s]));
export const seriesOf = (p) => seriesById.get(p.series);

/* ---------- front matter ----------
   A small part of YAML: text (plain, quoted, or a > or | block), lists ([a, "b, c"] or one "- a" per line) and # comments.
   Nested values, like metadata: in a SKILL.md, are skipped. */
const FREE_TEXT = new Set(['title', 'summary', 'name', 'description']); // a # inside these is text, as in "AI Is Not #1"

function quoted(s) {
  const double = s.match(/^"((?:[^"\\]|\\.)*)"\s*(?:#.*)?$/);
  if (double) return double[1].replace(/\\(u[\da-f]{4}|.)/gi, (_, c) => (c.length > 1 ? String.fromCharCode(parseInt(c.slice(1), 16)) : { n: '\n', t: '\t' }[c] ?? c));
  return s.match(/^'((?:[^']|'')*)'\s*(?:#.*)?$/)?.[1].replace(/''/g, "'");
}
const plain = (s) => quoted(s) ?? s.replace(/(?:^|\s+)#.*$/, '').trim();

// Splits [a, "b, c"] at the commas that are not inside quotes. Null when the closing bracket is missing.
function flowList(s) {
  const out = [];
  let from = 1;
  let quote = '';
  for (let i = 1; i < s.length; i++) {
    const c = s[i];
    if (quote) { if ((c === '\\' && quote === '"') || (c === "'" && s[i + 1] === "'" && c === quote)) i++; else if (c === quote) quote = ''; } else if ((c === '"' || c === "'") && !s.slice(from, i).trim()) quote = c;
    else if (c === ',' || c === ']') {
      out.push(plain(s.slice(from, i).trim()));
      from = i + 1;
      if (c === ']') return /^\s*(#.*)?$/.test(s.slice(from)) ? out.filter(Boolean) : null;
    }
  }
  return null;
}

function block(lines, folded) {
  const pad = lines.find((l) => l.trim())?.search(/\S/) ?? 0;
  const text = lines.map((l) => l.slice(Math.min(pad, Math.max(0, l.search(/\S/)))).trimEnd()).join('\n').trim();
  return folded ? text.replace(/(?<!\n)\n(?!\n)/g, ' ').replace(/\n\n/g, '\n') : text;
}

export function parseFront(src) {
  const text = src.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  const m = text.match(/^\s*?---[ \t]*\n([\s\S]*?)(?:^|\n)---[ \t]*(?:\n|$)/);
  if (!m) return { data: {}, body: text, error: /^\s*---[ \t]*\n/.test(text) ? 'the --- block at the top is never closed with a second ---' : 'the file must start with a --- block holding title, date, series and summary' };
  const data = {};
  const lines = m[1].split('\n');
  for (let i = 0; i < lines.length;) {
    const kv = lines[i++].match(/^([A-Za-z][\w-]*)[ \t]*:(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    let raw = kv[2].trim();
    const from = i;
    while (i < lines.length && (/^[ \t]/.test(lines[i]) || !lines[i].trim() || (!raw && /^- /.test(lines[i])))) i++;
    const more = lines.slice(from, i);
    if (/^[>|][-+\d]*\s*(#.*)?$/.test(raw)) { data[key] = block(more, raw[0] === '>'); continue; }
    const list = raw ? [] : more.filter((l) => /^\s*- /.test(l));
    if (!raw) { data[key] = list.length ? list.map((l) => plain(l.trim().slice(2).trim())).filter(Boolean) : ''; continue; }
    raw = [raw, ...more.map((l) => l.trim())].filter(Boolean).join(' ');
    data[key] = FREE_TEXT.has(key) ? quoted(raw) ?? raw : (raw[0] === '[' && flowList(raw)) || plain(raw);
  }
  return { data, body: text.slice(m[0].length) };
}

/* ---------- checks: each returns a list of plain-language problems, empty when all is fine ---------- */
export const PLACEHOLDER = { title: 'Your post title', summary: 'One or two sentences shown on the post card and in link previews.' };
export const PLACEHOLDER_TEXT = 'Paste the LinkedIn caption or write the full article here.';
const isDraft = (v) => /^(true|yes|on)$/i.test(v ?? '');
const isLink = (u) => typeof u === 'string' && /^https:\/\/[^\s/]+/.test(u) && URL.canParse(u);
const SLUG = /^[a-z0-9][a-z0-9_-]*$/;
const COLOR = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;

export function frontProblems(data) {
  const out = [];
  if (!data.title) out.push('title is missing');
  const d = new Date(`${data.date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date ?? '') || Number.isNaN(+d) || d.toISOString().slice(0, 10) !== data.date) out.push(`date must be a real day written as YYYY-MM-DD (got "${data.date ?? ''}")`);
  if (!seriesById.has(data.series)) out.push(`series "${data.series ?? ''}" is not in site.config.json. Use one of: ${[...seriesById.keys()].join(', ')}`);
  if (!data.summary) out.push('summary is missing (shown on the card and in link previews)');
  for (const k in PLACEHOLDER) if (data[k] === PLACEHOLDER[k]) out.push(`${k} still has the example text`);
  if (data.tags && !Array.isArray(data.tags)) out.push('tags must be a list, like [qa, ai]');
  if (data.draft && !/^(true|yes|on|false|no|off)$/i.test(data.draft)) out.push(`draft must be true or false (got "${data.draft}")`);
  for (const k of ['linkedin', 'instagram', 'youtube']) if (data[k] && !isLink(data[k])) out.push(`${k} must be a full https:// link (got "${data[k]}")`);
  return out;
}

export function configProblems(c = config) {
  const out = [];
  const need = (o, keys, where) => { for (const k of keys) if (typeof o?.[k] !== 'string' || !o[k].trim()) out.push(`${where}: ${k} is missing`); };
  const link = (u, where) => { if (u && !isLink(u)) out.push(`${where} must be a full https:// link (got "${u}")`); };
  const ids = (list, where) => {
    const seen = new Set();
    for (const [n, x] of list.entries()) {
      const at = `${where} ${x.id || n + 1}`;
      need(x, ['id', 'title', 'accent'], at);
      if (x.id && (!SLUG.test(x.id) || PAGE_ID.test(x.id))) out.push(`${at}: id may only use small letters, numbers and dashes, and not a name the page uses itself, like "main"`);
      if (x.accent && !COLOR.test(x.accent)) out.push(`${at}: accent must be a colour like #7fa877 (got "${x.accent}")`);
      if (seen.has(x.id)) out.push(`${at}: id is used twice`);
      seen.add(x.id);
    }
  };
  need(c, ['title', 'tagline', 'description'], 'site');
  need(c.author, ['name', 'bio', 'linkedin'], 'author');
  need(c.skillsRepo, ['repo', 'branch'], 'skillsRepo');
  for (const k of ['linkedin', 'instagram', 'youtube']) link(c.author?.[k], `author.${k}`);
  if (!c.series?.length) out.push('series: add at least one');
  ids(c.series ?? [], 'series');
  for (const s of c.series ?? []) need(s, ['description'], `series ${s.id}`);
  ids(c.projects ?? [], 'project');
  for (const p of c.projects ?? []) {
    need(p, ['status', 'summary'], `project ${p.id}`);
    for (const k of ['points', 'tags', 'links']) if (!Array.isArray(p[k])) out.push(`project ${p.id}: ${k} must be a list`);
    for (const l of Array.isArray(p.links) ? p.links : []) { need(l, ['label', 'url'], `project ${p.id} link`); link(l.url, `project ${p.id} link`); }
  }
  return out;
}

/* ---------- posts ---------- */
const isFile = (f) => stat(f).then((s) => s.isFile(), () => false);
const localPath = (u) => { try { return decodeURIComponent(u.replace(/[?#].*$/, '')); } catch { return u; } };

// Finds the files next to post.md that the article shows or links to, so the build can publish them. A missing image is a problem.
async function localFiles(html, dir, problems) {
  const files = new Set();
  for (const [, kind, raw] of html.matchAll(/ (src|href)="([^"]*)"/g)) {
    const u = localPath(unesc(raw));
    if (!u || /^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(u)) continue;
    const inside = path.relative(dir, path.resolve(dir, u));
    const ok = inside && !inside.startsWith('..') && await isFile(path.join(dir, inside));
    if (ok) files.add(inside); else if (kind === 'src') problems.push(`image "${u}" is not in the post folder`);
  }
  return [...files];
}

export async function loadPosts(dir = path.join(ROOT, 'content', 'posts')) {
  const entries = await readdir(dir, { withFileTypes: true });
  const posts = [];
  const problems = [];
  for (const e of entries) {
    if (!e.isDirectory() || e.name.startsWith('.')) continue;
    const srcDir = path.join(dir, e.name);
    const found = [];
    const report = () => problems.push(...found.map((p) => `content/posts/${e.name}/post.md: ${p}`));
    const names = (await readdir(srcDir)).filter((f) => !f.startsWith('.'));
    if (!names.length) continue;
    if (!names.includes('post.md')) { found.push('file is missing'); report(); continue; }
    const { data, body, error } = parseFront(await readFile(path.join(srcDir, 'post.md'), 'utf8'));
    const draft = isDraft(data.draft);
    if (draft && !process.env.SITE_DRAFTS) continue; // npm run dev shows them
    if (error && !draft) { found.push(error); report(); continue; }
    if (!SLUG.test(e.name)) found.push('the folder name becomes the page address, so it may only use small letters, numbers and dashes');
    found.push(...frontProblems(data));
    if (body.includes(PLACEHOLDER_TEXT)) found.push('the text still has the example sentence');
    const inFolder = (await readdir(path.join(srcDir, 'slides')).catch(() => [])).filter((f) => !f.startsWith('.'));
    const slides = inFolder.filter((f) => IMG_EXT.has(path.extname(f).toLowerCase())).sort(natural);
    for (const f of inFolder) if (OTHER_IMG.test(f)) found.push(`slides/${f} would not show. Export it as PNG, JPG, WebP or SVG`);
    // optional slides.txt: one line per slide saying what the slide shows, read out by screen readers. A slide without text has an empty line.
    const slideText = (await readFile(path.join(srcDir, 'slides.txt'), 'utf8').catch(() => '')).replace(/^\ufeff/, '').trimEnd().split('\n').map((l) => l.trim());
    while (slideText.length < slides.length && slideText.some(Boolean)) slideText.push('');
    if (slideText.some(Boolean) && slideText.length !== slides.length) found.push(`slides.txt has ${slideText.length} lines for ${slides.length} slides. Write one line per slide, in order, and leave a line empty for a slide without text`);
    slides.forEach((f, n) => { if (n && path.parse(f).name === path.parse(slides[n - 1]).name) found.push(`slides ${slides[n - 1]} and ${f} have the same name, so only one would show`); });
    const doc = markdown(body);
    found.push(...doc.warnings);
    // "/posts/x/" means the root of this site, which can live under a path like /tech-pulse-daily/
    const html = doc.html.replace(/ (href|src)="\/(?!\/)/g, ` $1="${BASE}`);
    const files = await localFiles(html, srcDir, found);
    if (draft && found.length) { console.warn(`Draft not shown yet:\n  - ${found.map((p) => `content/posts/${e.name}/post.md: ${p}`).join('\n  - ')}`); continue; }
    report();
    posts.push({
      draft,
      slug: e.name,
      title: data.title,
      date: data.date,
      series: data.series,
      tags: Array.isArray(data.tags) ? data.tags : [],
      summary: data.summary,
      linkedin: data.linkedin || '',
      instagram: data.instagram || '',
      youtube: data.youtube || '',
      slides,
      slideText,
      files,
      html,
      headings: doc.headings,
      text: plainText(html),
      minutes: Math.max(1, Math.round(body.trim().split(/\s+/).length / 200)),
      srcDir,
    });
  }
  if (problems.length) throw new Error(`Fix these before building:\n  - ${problems.join('\n  - ')}`);
  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

/* ---------- skills ---------- */
// skills.json is filled from another repo on every deploy, so only known fields with safe values get through.
// Control and text-direction characters are dropped: they can make a tile read differently from what it says.
const tidy = (s, max) => {
  const t = String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^(?:null|undefined|~)$/i.test(t)) return '';
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}\u2026` : t;
};
export function cleanSkills(list) {
  if (!Array.isArray(list)) throw new Error('content/skills.json must hold a list. Run: node scripts/sync-skills.mjs');
  const seen = new Set();
  return list.flatMap((k) => {
    const id = k?.id;
    if (typeof id !== 'string' || !/^[A-Za-z0-9][\w.-]{0,99}$/.test(id) || seen.has(id)) return [];
    seen.add(id);
    return [{
      id,
      name: tidy(k.name, 80) || id,
      description: tidy(k.description, 1024),
      ...(COLOR.test(k.accent) ? { accent: k.accent } : {}),
      ...(/^\w+$/.test(k.mascot) && existsSync(path.join(ROOT, 'src', 'assets', 'mascot', 'poses', `${k.mascot}.webp`)) ? { mascot: k.mascot } : {}),
    }];
  });
}
export async function loadSkills(file = path.join(ROOT, 'content', 'skills.json')) {
  const raw = await readFile(file, 'utf8');
  try { return cleanSkills(JSON.parse(raw)); } catch (e) { throw new Error(`content/skills.json cannot be read: ${e.message}`); }
}

// Closest posts by shared tags, then same series, then newest.
export function related(post, posts, n = 3) {
  const score = (o) => o.tags.filter((t) => post.tags.includes(t)).length * 2 + (o.series === post.series ? 1.5 : 0);
  return posts.filter((o) => o !== post).map((o) => [score(o), o]).filter(([s]) => s > 0)
    .sort((a, b) => b[0] - a[0] || b[1].date.localeCompare(a[1].date)).slice(0, n).map(([, o]) => o);
}
