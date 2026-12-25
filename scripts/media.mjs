// Makes small web versions of the images in content/ and src/assets/pet/. Usage: npm run media
//   slides  -> WebP at 480px, 720px and full width (up to 1200px), plus a 1200x630 share card per post
//   pet     -> transparent animated WebP (green screen removed, empty edges trimmed) and a still frame
//   mascot3d posters -> WebP
// Output goes to .cache/media (not committed). build.mjs uses it when present and falls back to the
// originals when not, so the site still builds without sharp. Unchanged files are skipped.
// A file that cannot be read does not stop the others: it is listed at the end and the exit code is 2,
// which stops the deploy: the original would be just as broken on the site.
import { readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises';
import { statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { ROOT, MEDIA, config } from '../lib/context.mjs';
import { loadPosts, seriesOf } from '../lib/content.mjs';
import { esc } from '../lib/markdown.mjs';

const VERSION = 3; // raise this after changing any setting below, so every file is made again
const sharp = await import('sharp').then((m) => m.default, () => null);
if (!sharp) {
  console.log('media: sharp is not installed, so the site will use the original images. Run "npm install" to fix that.');
  process.exit(0);
}
sharp.concurrency(1);

const manifestFile = path.join(MEDIA, 'manifest.json');
const old = await readFile(manifestFile, 'utf8').then(JSON.parse).catch(() => ({})); // missing or damaged: make everything again
const next = {};
const jobs = [];
const failed = [];
let made = 0;

// One job: `key` names the output set, `from` is the source file, `inputs` decide whether it is stale, `make` returns {file: buffer}.
const job = (key, from, inputs, make) => jobs.push(async () => {
  const hash = createHash('sha1').update(`${VERSION}|`);
  for (const i of inputs) hash.update(i);
  const id = hash.digest('hex');
  if (old[key]?.id === id && old[key].files.every((f) => statSync(path.join(MEDIA, f), { throwIfNoEntry: false })?.size > 0)) { next[key] = old[key]; return; }
  const files = await make().catch((e) => { failed.push(`${path.relative(ROOT, from)}: ${e.message.trim().split('\n')[0]}`); });
  if (!files) return;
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
  text: { text: `<span foreground="${color}">${esc(str)}</span>`, font: `Sora ExtraBold, ${size}`, fontfile: FONT, width, height, rgba: true, spacing: 4, wrap: 'word-char' },
}).png().toBuffer({ resolveWithObject: true });

const logo = (s) => `<g transform="scale(${s / 24})"><rect x="2" y="2" width="9" height="9" rx="2" fill="#7fa877"/><rect x="13" y="2" width="9" height="9" rx="2" fill="#aeac92" opacity=".55"/><rect x="2" y="13" width="9" height="9" rx="2" fill="#e8702a" opacity=".85"/><rect x="13" y="13" width="9" height="9" rx="2" fill="#7fa877" opacity=".35"/></g>`;
const grid = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><pattern id="g" width="42" height="42" patternUnits="userSpaceOnUse"><path d="M42 0H0V42" fill="none" stroke="#7fa877" stroke-opacity=".16"/></pattern></defs><rect width="1200" height="630" fill="${BG}"/><rect width="1200" height="630" fill="url(#g)"/><g transform="translate(72 64)">${logo(44)}</g></svg>`;

// Share card: title on the left, artwork on the right.
async function shareCard({ title, label, accent, art }) {
  let size = 60;
  let t = await text(title, { size, width: 590, color: '#e7e7d6' });
  while (t.info.height > 300 && size > 36) t = await text(title, { size: (size -= 4), width: 590, color: '#e7e7d6' });
  // still too tall at the smallest size: drop words from the end
  for (let cut = title; t.info.height > 340 && cut.includes(' ');) {
    cut = cut.slice(0, cut.lastIndexOf(' '));
    t = await text(`${cut.replace(/[\s,;:.-]+$/, '')}…`, { size, width: 590, color: '#e7e7d6' });
  }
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
  const img = await sharp(input).autoOrient().resize(w, h, { fit: 'cover' }).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  const back = (deg, fill) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="560" height="630"><rect x="74" y="57" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="#35563f" stroke-width="2" transform="rotate(${deg} 280 315)"/></svg>`)).png().toBuffer();
  return [{ input: await back(-5, '#17301e'), left: 640, top: 0 }, { input: await back(4, '#20402a'), left: 640, top: 0 }, { input: img, left: 714, top: 57 }];
}

// build.mjs runs next and explains what is wrong with a post
const posts = await loadPosts().catch(() => process.exit(0));
for (const p of posts) {
  for (const f of p.slides) {
    if (/\.svg$/i.test(f)) continue; // already small and sharp at any size
    const file = path.join(p.srcDir, 'slides', f);
    const src = await readFile(file);
    // The full file name stays in the output name, so 01.png and 01.jpg do not overwrite each other.
    // Slides are mostly small text, so the large one keeps the original pixels when it can: shrinking 1170px to 1080px
    // made the text softer and saved nothing.
    const size = (width, quality) => sharp(src).autoOrient().resize({ width, withoutEnlargement: true }).webp({ quality, effort: 5 }).toBuffer();
    job(`slide:${p.slug}/${f}`, file, [src], async () => ({
      [`posts/${p.slug}/s/${f}.webp`]: await size(480, 78),
      [`posts/${p.slug}/m/${f}.webp`]: await size(720, 78),
      [`posts/${p.slug}/l/${f}.webp`]: await size(1200, 82),
    }));
  }
  if (p.slides[0]) {
    const file = path.join(p.srcDir, 'slides', p.slides[0]);
    const src = await readFile(file);
    const s = seriesOf(p);
    job(`og:${p.slug}`, file, [src, p.title, s.title, s.accent, config.title, fontBytes], async () => ({
      [`posts/${p.slug}/og.jpg`]: await shareCard({ title: p.title, label: s.title, accent: s.accent, art: await cover(src) }),
    }));
  }
}

const mascotFile = path.join(ROOT, 'src', 'assets', 'mascot', 'present.webp');
const mascot = await readFile(mascotFile);
job('og:site', mascotFile, [mascot, config.tagline, config.title, config.author.instagramHandle ?? '', fontBytes], async () => {
  const m = await sharp(mascot).resize({ height: 470, width: 500, fit: 'inside' }).toBuffer({ resolveWithObject: true });
  return { 'og.jpg': await shareCard({ title: config.tagline, label: config.author.instagramHandle ?? '', accent: '#e8702a', art: [{ input: m.data, left: 1180 - m.info.width, top: 630 - m.info.height }] }) };
});
job('touch-icon', 'logo', [], async () => ({
  'apple-touch-icon.png': await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><rect width="180" height="180" fill="${BG}"/><g transform="translate(26 26)">${logo(128)}</g></svg>`)).png().toBuffer(),
}));

// First frames of the 3D mascot loops. The PNGs are 120 KB each, the WebP versions about 15 KB.
const art3d = path.join(ROOT, 'src', 'assets', 'mascot3d');
for (const f of (await readdir(art3d).catch(() => [])).filter((x) => /-poster\.png$/.test(x))) {
  const file = path.join(art3d, f);
  const src = await readFile(file);
  job(`poster:${f}`, file, [src], async () => ({ [`mascot3d/${path.parse(f).name}.webp`]: await sharp(src).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toBuffer() }));
}

// Pet GIFs have a green screen. How much greener a pixel is than its red and blue says how much of the screen shows through.
// Dark clothes and outlines are not green at all, so they stay solid. The screen's own colour is read from the top edge of each clip.
const petDir = path.join(ROOT, 'src', 'assets', 'pet');
const pets = process.env.MEDIA_SKIP === 'pet' ? [] : await readdir(petDir).catch(() => []); // the tests skip them: they take the longest
for (const f of pets.filter((x) => /^[^.].*\.gif$/i.test(x))) {
  const file = path.join(petDir, f);
  const src = await readFile(file);
  job(`pet:${f}`, file, [src], async () => {
    const gif = sharp(src, { animated: true });
    const meta = await gif.metadata();
    const pages = meta.pages ?? 1;
    const { data, info } = await gif.resize({ width: 400 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const w = info.width;
    const h = info.height / pages;
    const edge = Array.from({ length: Math.floor(w / 4) }, (_, i) => (w * 2 + i * 4) * 4);
    const key = [0, 1, 2].map((c) => edge.map((o) => data[o + c]).sort((a, b) => a - b)[edge.length >> 1]);
    const screen = Math.max(1, key[1] - Math.max(key[0], key[2]));
    const box = { left: w, top: h, right: 0, bottom: 0 };
    for (let i = 0; i < data.length; i += 4) {
      const n = i / 4;
      const x = n % w;
      const green = (data[i + 1] - Math.max(data[i], data[i + 2])) / screen;
      // the outer pixels of some clips hold a stray line, so they are always cleared
      const a = x < 2 || x >= w - 2 || green >= 0.8 ? 0 : green <= 0.12 ? 1 : (0.8 - green) / 0.68;
      if (a > 0 && a < 1) for (let c = 0; c < 3; c++) data[i + c] = Math.max(0, Math.min(255, (data[i + c] - (1 - a) * key[c]) / a));
      if (a > 0) data[i + 1] = Math.max(Math.min(data[i + 1], Math.max(data[i], data[i + 2]) + (a < 1 ? 0 : 12)), a < 1 ? Math.min(data[i], data[i + 2]) : 0);
      else data[i] = data[i + 1] = data[i + 2] = 0;
      data[i + 3] = a * 255;
      if (a > 0.15) {
        const y = Math.floor(n / w) % h;
        box.left = Math.min(box.left, x); box.right = Math.max(box.right, x);
        box.top = Math.min(box.top, y); box.bottom = Math.max(box.bottom, y);
      }
    }
    // Trim to the part that is ever drawn, so the pet can stand right at the edge of the screen.
    const width = box.right - box.left + 1;
    const height = box.bottom - box.top + 1;
    if (width < 1) throw new Error('nothing is left after removing the green screen');
    const cut = Buffer.alloc(width * height * pages * 4);
    for (let y = 0; y < height * pages; y++) {
      const from = ((Math.floor(y / height) * h + box.top + (y % height)) * w + box.left) * 4;
      data.copy(cut, y * width * 4, from, from + width * 4);
    }
    const raw = { width, channels: 4 };
    const name = path.parse(f).name;
    return {
      // Two rounds, then it holds still until pet.js brings the next clip.
      [`pet/${name}.webp`]: await sharp(cut, { raw: { ...raw, height: height * pages, pageHeight: height } }).webp({ quality: 55, alphaQuality: 60, effort: 5, minSize: true, delay: meta.delay, loop: 2 }).toBuffer(),
      [`pet/${name}-still.webp`]: await sharp(cut.subarray(0, width * height * 4), { raw: { ...raw, height } }).webp({ quality: 75 }).toBuffer(),
    };
  });
}

const total = jobs.length;
await Promise.all(Array.from({ length: Math.min(availableParallelism(), 8) }, async () => { while (jobs.length) await jobs.shift()(); }));

// Delete everything the list does not name: sources that are gone, renamed posts, leftovers of an interrupted run.
const keep = new Set(Object.values(next).flatMap((e) => e.files).map((f) => path.join(MEDIA, f)));
async function tidy(dir) {
  let used = false;
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, e.name);
    if (e.isDirectory() ? await tidy(file) : keep.has(file)) used = true;
    else await rm(file, { recursive: true, force: true });
  }
  return used;
}
await mkdir(MEDIA, { recursive: true });
await tidy(MEDIA);
await writeFile(manifestFile, JSON.stringify(next));
console.log(`media: ${made} made, ${total - made - failed.length} already up to date`);
if (failed.length) {
  console.error(`media: ${failed.length} file(s) could not be read. Export them again:\n  - ${failed.join('\n  - ')}`);
  process.exit(2);
}
