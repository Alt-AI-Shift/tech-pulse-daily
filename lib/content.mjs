// Loads posts and skills from content/ and checks their front matter.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, config } from './context.mjs';
import { markdown, plainText } from './markdown.mjs';

const IMG_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true });
const seriesById = new Map(config.series.map((s) => [s.id, s]));
export const seriesOf = (p) => seriesById.get(p.series);

export function parseFront(src) {
  const m = src.replace(/\r/g, '').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: src };
  const data = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    let val = line.slice(i + 1).trim();
    if (val.startsWith('[') && val.endsWith(']')) {
      val = val.slice(1, -1).split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    } else val = val.replace(/^["']|["']$/g, '');
    data[line.slice(0, i).trim()] = val;
  }
  return { data, body: m[2] };
}

// Returns a list of plain-language problems. Empty list means the post is fine.
export function frontProblems(data) {
  const out = [];
  if (!data.title) out.push('title is missing');
  const d = new Date(`${data.date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date ?? '') || Number.isNaN(+d) || d.toISOString().slice(0, 10) !== data.date) out.push(`date must be a real day written as YYYY-MM-DD (got "${data.date ?? ''}")`);
  if (!seriesById.has(data.series)) out.push(`series "${data.series ?? ''}" is not in site.config.json. Use one of: ${[...seriesById.keys()].join(', ')}`);
  if (!data.summary) out.push('summary is missing (shown on the card and in link previews)');
  if (data.tags && !Array.isArray(data.tags)) out.push('tags must be a list, like [qa, ai]');
  for (const k of ['linkedin', 'instagram', 'youtube']) if (data[k] && !/^https:\/\//.test(data[k])) out.push(`${k} must be a full https:// link (got "${data[k]}")`);
  return out;
}

export async function loadPosts() {
  const dir = path.join(ROOT, 'content', 'posts');
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const posts = [];
  const problems = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const raw = await readFile(path.join(dir, e.name, 'post.md'), 'utf8').catch(() => null);
    if (raw == null) continue;
    const { data, body } = parseFront(raw);
    if (String(data.draft) === 'true') continue;
    problems.push(...frontProblems(data).map((p) => `content/posts/${e.name}/post.md: ${p}`));
    const slides = (await readdir(path.join(dir, e.name, 'slides')).catch(() => []))
      .filter((f) => !f.startsWith('.') && IMG_EXT.has(path.extname(f).toLowerCase())).sort(natural);
    // optional slides.txt: one line per slide saying what the slide shows, read out by screen readers
    const slideText = (await readFile(path.join(dir, e.name, 'slides.txt'), 'utf8').catch(() => '')).split('\n').map((l) => l.trim()).filter(Boolean);
    if (slideText.length && slideText.length !== slides.length) console.warn(`content/posts/${e.name}/slides.txt has ${slideText.length} lines for ${slides.length} slides. Write one line per slide, in order.`);
    const { html, headings } = markdown(body);
    posts.push({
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
      html,
      headings,
      text: plainText(html),
      minutes: Math.max(1, Math.round(body.trim().split(/\s+/).length / 200)),
      srcDir: path.join(dir, e.name),
    });
  }
  if (problems.length) throw new Error(`Fix these before building:\n  - ${problems.join('\n  - ')}`);
  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

export const loadSkills = async () => JSON.parse(await readFile(path.join(ROOT, 'content', 'skills.json'), 'utf8').catch(() => '[]'));

// Closest posts by shared tags, then same series, then newest.
export function related(post, posts, n = 3) {
  const score = (o) => o.tags.filter((t) => post.tags.includes(t)).length * 2 + (o.series === post.series ? 1.5 : 0);
  return posts.filter((o) => o !== post).map((o) => [score(o), o]).filter(([s]) => s > 0)
    .sort((a, b) => b[0] - a[0] || b[1].date.localeCompare(a[1].date)).slice(0, n).map(([, o]) => o);
}
