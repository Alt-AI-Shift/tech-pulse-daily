// Makes small web versions of the images in content/ and src/assets/pet/. Usage: npm run media
//   slides  -> 480px and 1080px WebP, plus a 1200x630 share card per post
//   pet     -> transparent animated WebP (green screen removed) and a still frame
// Output goes to .cache/media (not committed). build.mjs uses it when present and falls back to the
// originals when not, so the site still builds without sharp. Unchanged files are skipped.
import { readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { ROOT, MEDIA, config } from '../lib/context.mjs';
import { loadPosts, seriesOf } from '../lib/content.mjs';
import { esc } from '../lib/markdown.mjs';

const VERSION = 1; // raise this after changing any setting below, so every file is made again
const sharp = await import('sharp').then((m) => m.default, () => null);
if (!sharp) {
  console.log('media: sharp is not installed, so the site will use the original images. Run "npm install" to fix that.');
  process.exit(0);
}
sharp.concurrency(1);

const manifestFile = path.join(MEDIA, 'manifest.json');
const old = JSON.parse(await readFile(manifestFile, 'utf8').catch(() => '{}'));
const next = {};
const jobs = [];
let made = 0;

// One job: `key` names the output set, `inputs` decide whether it is stale, `make` returns {file: buffer}.
const job = (key, inputs, make) => jobs.push(async () => {
  const hash = createHash('sha1').update(`${VERSION}|`);
  for (const i of inputs) hash.update(i);
  const id = hash.digest('hex');
  if (old[key]?.id === id) { next[key] = old[key]; return; }
  const files = await make();
  for (const [rel, buf] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(MEDIA, rel)), { recursive: true });
    await writeFile(path.join(MEDIA, rel), buf);
  }
  next[key] = { id, files: Object.keys(files) };
  made++;
});

const BG = '#102716';
const FONT = path.join(ROOT, 'scripts', 'fonts', 'Sora-ExtraBold.ttf');
const fontBytes = await readFile(FONT);
const text = (str, { size, width, color, height }) => sharp({
  text: { text: `<span foreground="${color}">${esc(str)}</span>`, font: `Sora ExtraBold, ${size}`, fontfile: FONT, width, height, rgba: true, spacing: 4 },
}).png().toBuffer({ resolveWithObject: true });

const logo = (s) => `<g transform="scale(${s / 24})"><rect x="2" y="2" width="9" height="9" rx="2" fill="#7fa877"/><rect x="13" y="2" width="9" height="9" rx="2" fill="#aeac92" opacity=".55"/><rect x="2" y="13" width="9" height="9" rx="2" fill="#e8702a" opacity=".85"/><rect x="13" y="13" width="9" height="9" rx="2" fill="#7fa877" opacity=".35"/></g>`;
const grid = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><pattern id="g" width="42" height="42" patternUnits="userSpaceOnUse"><path d="M42 0H0V42" fill="none" stroke="#7fa877" stroke-opacity=".16"/></pattern></defs><rect width="1200" height="630" fill="${BG}"/><rect width="1200" height="630" fill="url(#g)"/><g transform="translate(72 64)">${logo(44)}</g></svg>`;

// Share card: title on the left, artwork on the right.
async function shareCard({ title, label, accent, art }) {
  let size = 60;
  let t = await text(title, { size, width: 590, color: '#e7e7d6' });
  while (t.info.height > 300 && size > 34) t = await text(title, { size: (size -= 4), width: 590, color: '#e7e7d6' });
  const [brand, tag] = await Promise.all([
    text(config.title, { size: 26, width: 500, color: '#e7e7d6' }),
    text(label, { size: 24, width: 590, color: accent }),
  ]);
  return sharp(Buffer.from(grid)).composite([
    ...art,
    { input: brand.data, left: 130, top: 86 - Math.round(brand.info.height / 2) },
    { input: t.data, left: 72, top: Math.round(330 - t.info.height / 2) },
    { input: tag.data, left: 72, top: 536 },
  ]).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
}

async function cover(input) {
  const w = 412, h = 515, r = 20;
  const mask = Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}" fill="#fff"/></svg>`);
  const img = await sharp(input).resize(w, h, { fit: 'cover' }).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  const back = (deg, fill) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="560" height="630"><rect x="74" y="57" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="#35563f" stroke-width="2" transform="rotate(${deg} 280 315)"/></svg>`)).png().toBuffer();
  return [{ input: await back(-5, '#17301e'), left: 640, top: 0 }, { input: await back(4, '#20402a'), left: 640, top: 0 }, { input: img, left: 714, top: 57 }];
}

// build.mjs runs next and explains what is wrong with a post
const posts = await loadPosts().catch(() => process.exit(0));
for (const p of posts) {
  for (const f of p.slides) {
    if (/\.svg$/i.test(f)) continue; // already small and sharp at any size
    const src = await readFile(path.join(p.srcDir, 'slides', f));
    const name = `${path.parse(f).name}.webp`;
    job(`slide:${p.slug}/${f}`, [src], async () => ({
      [`posts/${p.slug}/s/${name}`]: await sharp(src).resize({ width: 480, withoutEnlargement: true }).webp({ quality: 78, effort: 5 }).toBuffer(),
      [`posts/${p.slug}/l/${name}`]: await sharp(src).resize({ width: 1080, withoutEnlargement: true }).webp({ quality: 84, effort: 5 }).toBuffer(),
    }));
  }
  if (p.slides[0]) {
    const src = await readFile(path.join(p.srcDir, 'slides', p.slides[0]));
    const s = seriesOf(p);
    job(`og:${p.slug}`, [src, p.title, s.title, s.accent, config.title, fontBytes], async () => ({
      [`posts/${p.slug}/og.jpg`]: await shareCard({ title: p.title, label: s.title, accent: s.accent, art: await cover(src) }),
    }));
  }
}

const mascot = await readFile(path.join(ROOT, 'src', 'assets', 'mascot', 'present.webp'));
job('og:site', [mascot, config.tagline, config.title, fontBytes], async () => {
  const m = await sharp(mascot).resize({ height: 470, width: 500, fit: 'inside' }).toBuffer({ resolveWithObject: true });
  return { 'og.jpg': await shareCard({ title: config.tagline, label: config.author.instagramHandle ?? '', accent: '#e8702a', art: [{ input: m.data, left: 1180 - m.info.width, top: 630 - m.info.height }] }) };
});
job('touch-icon', [], async () => ({
  'apple-touch-icon.png': await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><rect width="180" height="180" fill="${BG}"/><g transform="translate(26 26)">${logo(128)}</g></svg>`)).png().toBuffer(),
}));

// Pet GIFs have a green screen. Alpha rises with red and blue and falls with green, then leftover green is pulled out of the edges.
const petDir = path.join(ROOT, 'src', 'assets', 'pet');
for (const f of (await readdir(petDir).catch(() => [])).filter((x) => /^[^.].*\.gif$/i.test(x))) {
  const src = await readFile(path.join(petDir, f));
  job(`pet:${f}`, [src], async () => {
    const gif = sharp(src, { animated: true });
    const meta = await gif.metadata();
    const pages = meta.pages ?? 1;
    const { data, info } = await gif.resize({ width: 400 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const a = Math.max(0, Math.min(255, 3 * r - 2.5 * g + 3 * b - 25));
      if (a === 0) data[i] = data[i + 1] = data[i + 2] = 0;
      else if (a < 255) data[i + 1] = Math.min(g, Math.max(r, b));
      data[i + 3] = a;
    }
    const raw = { width: info.width, height: info.height, channels: 4 };
    const pageHeight = info.height / pages;
    const name = path.parse(f).name;
    return {
      [`pet/${name}.webp`]: await sharp(data, { raw: { ...raw, pageHeight } }).webp({ quality: 60, alphaQuality: 70, effort: 5, mixed: true, delay: meta.delay, loop: 0 }).toBuffer(),
      [`pet/${name}-still.webp`]: await sharp(data.subarray(0, info.width * pageHeight * 4), { raw: { ...raw, height: pageHeight } }).webp({ quality: 75 }).toBuffer(),
    };
  });
}

const total = jobs.length;
await Promise.all(Array.from({ length: Math.min(availableParallelism(), 8) }, async () => { while (jobs.length) await jobs.shift()(); }));

// drop files whose source is gone, then save what we have
const keep = new Set(Object.values(next).flatMap((e) => e.files));
for (const e of Object.values(old)) for (const f of e.files) if (!keep.has(f)) await rm(path.join(MEDIA, f), { force: true });
await mkdir(MEDIA, { recursive: true });
await writeFile(manifestFile, JSON.stringify(next));
console.log(`media: ${made} made, ${total - made} already up to date`);
