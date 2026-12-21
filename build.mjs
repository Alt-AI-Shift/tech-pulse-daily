// Static site builder. No dependencies. Usage: node build.mjs
// Env: SITE_BASE (path prefix, default "/"), SITE_URL (full origin+path, for RSS/sitemap/OG)
import { readFile, writeFile, mkdir, readdir, cp, rm } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'dist');
const config = JSON.parse(await readFile(path.join(ROOT, 'site.config.json'), 'utf8'));

let BASE = process.env.SITE_BASE ?? '/';
if (!BASE.startsWith('/')) BASE = '/' + BASE;
if (!BASE.endsWith('/')) BASE += '/';
const SITE_URL = (process.env.SITE_URL ?? config.siteUrl ?? '').replace(/\/$/, '');
const IMG_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);

/* ---------- helpers ---------- */
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const fmtDate = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
const safeHref = (u) => (/^\s*(javascript|data|vbscript):/i.test(u) ? '#' : u);
const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true });

function parseFront(src) {
  const m = src.replace(/\r/g, '').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: src };
  const data = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    const key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim();
    if (val.startsWith('[') && val.endsWith(']')) {
      val = val.slice(1, -1).split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    } else val = val.replace(/^["']|["']$/g, '');
    data[key] = val;
  }
  return { data, body: m[2] };
}

/* ---------- tiny markdown ---------- */
function inline(s) {
  s = esc(s);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, u) => `<img src="${safeHref(u)}" alt="${alt}" loading="lazy">`);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
    const ext = /^https?:/i.test(u);
    return `<a href="${safeHref(u)}"${ext ? ' rel="noopener noreferrer" target="_blank"' : ''}>${t}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  return s;
}

function markdown(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  const out = [];
  const isBlockStart = (l) => /^(#{1,4}\s|```|>\s?|[-*]\s+|\d+\.\s+)/.test(l);
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith('```')) {
      const buf = []; i++;
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
      i++;
      out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`);
      continue;
    }
    const h = l.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      const n = Math.max(2, h[1].length);
      out.push(`<h${n} id="${slugify(h[2])}">${inline(h[2])}</h${n}>`);
      i++; continue;
    }
    if (/^>\s?/.test(l)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${inline(buf.join(' '))}</blockquote>`);
      continue;
    }
    if (/^[-*]\s+/.test(l) || /^\d+\.\s+/.test(l)) {
      const ordered = /^\d+\./.test(l);
      const re = ordered ? /^\d+\.\s+/ : /^[-*]\s+/;
      const items = [];
      while (i < lines.length && re.test(lines[i])) items.push(`<li>${inline(lines[i++].replace(re, ''))}</li>`);
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.join('')}</${ordered ? 'ol' : 'ul'}>`);
      continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) buf.push(lines[i++]);
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return out.join('\n');
}

/* ---------- load content ---------- */
const seriesById = new Map(config.series.map((s) => [s.id, s]));
const fallbackSeries = { id: 'other', title: 'Other', description: '', accent: '#aeac92' };
const seriesOf = (p) => seriesById.get(p.series) ?? fallbackSeries;

async function loadPosts() {
  const dir = path.join(ROOT, 'content', 'posts');
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const posts = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const mdPath = path.join(dir, e.name, 'post.md');
    const raw = await readFile(mdPath, 'utf8').catch(() => null);
    if (raw == null) continue;
    const { data, body } = parseFront(raw);
    if (String(data.draft) === 'true') continue;
    const slideDir = path.join(dir, e.name, 'slides');
    const slideFiles = (await readdir(slideDir).catch(() => []))
      .filter((f) => !f.startsWith('.') && IMG_EXT.has(path.extname(f).toLowerCase())).sort(natural);
    const words = body.trim().split(/\s+/).filter(Boolean).length;
    posts.push({
      slug: e.name,
      title: data.title || e.name,
      date: data.date || '1970-01-01',
      series: data.series || 'other',
      tags: Array.isArray(data.tags) ? data.tags : [],
      summary: data.summary || '',
      linkedin: data.linkedin || '',
      instagram: data.instagram || '',
      youtube: data.youtube || '',
      slides: slideFiles,
      html: markdown(body),
      minutes: Math.max(1, Math.round(words / 200)),
      srcDir: path.join(dir, e.name),
    });
  }
  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

async function loadSkills() {
  const raw = await readFile(path.join(ROOT, 'content', 'skills.json'), 'utf8').catch(() => '[]');
  return JSON.parse(raw);
}

/* ---------- templates ---------- */
const abs = (p) => (SITE_URL ? SITE_URL + '/' + p.replace(/^\//, '') : BASE + p.replace(/^\//, ''));
const slideUrl = (p, f) => `${BASE}posts/${p.slug}/slides/${encodeURIComponent(f)}`;

const logoMark = `<svg class="logo-mark" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><rect x="2" y="2" width="9" height="9" rx="2" fill="#7fa877"/><rect x="13" y="2" width="9" height="9" rx="2" fill="#aeac92" opacity=".55"/><rect x="2" y="13" width="9" height="9" rx="2" fill="#e8702a" opacity=".8"/><rect x="13" y="13" width="9" height="9" rx="2" fill="#7fa877" opacity=".35"/></svg>`;
const icon = {
  arrowL: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowR: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ext: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  link: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10.5 9.5l4 2.5-4 2.5z" fill="currentColor"/></svg>',
  rss: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="6" cy="18" r="1.6" fill="currentColor"/></svg>',
};

// Mascot cutouts (src/assets/mascot/*.webp, transparent PNG/WebP). Decorative, so hidden from screen readers.
// Width and height come from the WebP header so the image reserves its space before it loads (no layout shift).
function webpSize(file) {
  const b = readFileSync(file);
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
  if (kind === 'VP8X') return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 };
  return null;
}
const mascotSize = (name) => webpSize(path.join(ROOT, 'src', 'assets', 'mascot', `${name}.webp`));
// The hero mascot sits above the fold, so it loads eagerly; the rest are lazy.
const mascot = (name, cls) => {
  const s = mascotSize(name);
  const dims = s ? ` width="${s.w}" height="${s.h}"` : '';
  const loading = cls.includes('mascot-hero') ? '' : ' loading="lazy"';
  return `<img class="mascot ${cls}" src="${BASE}assets/mascot/${name}.webp" alt="" aria-hidden="true"${dims}${loading} decoding="async">`;
};

// 3D mascot loop (rendered in Blender by scripts/3d/mascot.py). Transparent WebM for Chrome/Firefox, HEVC-with-alpha for Safari.
// No src here: app.js picks the codec, respects reduced motion and pauses it off-screen. Without JS the poster shows.
// Clips: idle (hero), wave (about), shrug (empty states). Each is <name>-loop.webm / .mov / -poster.png.
const mascot3d = (name, cls) => `<video class="mascot3d ${cls}" width="480" height="480" poster="${BASE}assets/mascot3d/${name}-poster.png" data-webm="${BASE}assets/mascot3d/${name}-loop.webm" data-mov="${BASE}assets/mascot3d/${name}-loop.mov" muted loop playsinline preload="none" disablepictureinpicture aria-hidden="true" tabindex="-1"></video>`;

function layout({ title, description, path: pagePath = '', body, image, type = 'website', pageScripts = '' }) {
  const fullTitle = pagePath === '' ? `${config.title}: ${config.tagline}` : `${title} | ${config.title}`;
  const canonical = abs(pagePath);
  const ogImage = image ? (image.startsWith('http') ? image : abs(image)) : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || config.description)}">
<meta name="theme-color" content="#102716">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(config.title)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description || config.description)}">
<meta property="og:url" content="${esc(canonical)}">
${ogImage ? `<meta property="og:image" content="${esc(ogImage)}">\n<meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">'}
<link rel="alternate" type="application/rss+xml" title="${esc(config.title)}" href="${BASE}feed.xml">
<link rel="icon" href="${BASE}favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap">
<link rel="stylesheet" href="${BASE}assets/style.css">
</head>
<body>
<canvas id="bg" aria-hidden="true"></canvas>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap bar">
    <a class="brand" href="${BASE}">${logoMark}<span>${esc(config.title)}</span></a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Menu"><span class="burger" aria-hidden="true"><i></i><i></i><i></i></span></button>
    <nav id="site-nav" class="nav" aria-label="Main">
      <a href="${BASE}#posts">Posts</a>
      <a href="${BASE}#series">Series</a>
      <a href="${BASE}projects/">Projects</a>
      <a href="${BASE}skills/">Skills</a>
      <a href="${BASE}#about">About</a>
      ${config.author.youtube ? `<a class="btn btn-small" href="${esc(config.author.youtube)}" rel="noopener noreferrer" target="_blank">${icon.play} Follow on YouTube</a>` : `<a class="btn btn-small" href="${esc(config.author.linkedin)}" rel="noopener noreferrer" target="_blank">Follow on LinkedIn ${icon.ext}</a>`}
      ${mascot('wave', 'mascot-menu')}
    </nav>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="site-footer">
  <div class="wrap foot">
    <p>&copy; ${new Date().getUTCFullYear()} ${esc(config.author.name)}. Posts first shared on LinkedIn${config.author.instagram ? ' and Instagram' : ''}.</p>
    <p class="foot-links"><a href="${BASE}projects/">Projects</a><a href="${BASE}skills/">Skills</a><a href="${BASE}feed.xml">${icon.rss} RSS feed</a><a href="${esc(config.author.linkedin)}" rel="noopener noreferrer" target="_blank">LinkedIn ${icon.ext}</a>${config.author.instagram ? `<a href="${esc(config.author.instagram)}" rel="noopener noreferrer" target="_blank">Instagram ${icon.ext}</a>` : ''}${config.author.youtube ? `<a href="${esc(config.author.youtube)}" rel="noopener noreferrer" target="_blank">YouTube ${icon.ext}</a>` : ''}</p>
  </div>
</footer>
<script src="${BASE}assets/bg.js" defer></script>
<script src="${BASE}assets/app.js" defer></script>
<script src="${BASE}assets/pet.js" defer></script>
${pageScripts}
</body>
</html>
`;
}

function cardHtml(p) {
  const s = seriesOf(p);
  const search = [p.title, p.summary, p.tags.join(' '), s.title].join(' ').toLowerCase();
  const thumb = p.slides[0]
    ? `<img src="${slideUrl(p, p.slides[0])}" alt="" width="390" height="488" loading="lazy" decoding="async">`
    : `<span class="thumb-ph" aria-hidden="true">${esc(p.title.charAt(0).toUpperCase())}</span>`;
  return `<article class="card" data-series="${esc(p.series)}" data-search="${esc(search)}" style="--accent:${s.accent}">
  <a class="card-link" href="${BASE}posts/${p.slug}/">
    <div class="thumb">${thumb}</div>
    <div class="card-body">
      <p class="series-name">${esc(s.title)}</p>
      <h3>${esc(p.title)}</h3>
      <p class="sum">${esc(p.summary)}</p>
      <p class="meta"><time datetime="${p.date}">${fmtDate(p.date)}</time><span>${p.slides.length ? `${p.slides.length} slides` : `${p.minutes} min read`}</span></p>
    </div>
  </a>
</article>`;
}

function homePage(posts) {
  const latest = posts[0];
  const usedSeries = config.series.filter((s) => posts.some((p) => p.series === s.id));
  const featured = latest ? (() => {
    const s = seriesOf(latest);
    const img = latest.slides[0]
      ? `<img src="${slideUrl(latest, latest.slides[0])}" alt="Cover slide of ${esc(latest.title)}" width="390" height="488">`
      : `<span class="thumb-ph" aria-hidden="true">${esc(latest.title.charAt(0))}</span>`;
    return `<a class="featured" href="${BASE}posts/${latest.slug}/" style="--accent:${s.accent}">
      <span class="featured-label">Latest post</span>
      <span class="stack"><span class="stack-frame">${img}</span></span>
      <span class="featured-title">${esc(latest.title)}</span>
      <span class="featured-meta">${esc(s.title)}</span>
    </a>`;
  })() : '';

  const chips = [`<button type="button" class="chip" data-filter="all" aria-pressed="true">All <span class="count">${posts.length}</span></button>`]
    .concat(usedSeries.map((s) => `<button type="button" class="chip" data-filter="${s.id}" aria-pressed="false" style="--accent:${s.accent}">${esc(s.title)} <span class="count">${posts.filter((p) => p.series === s.id).length}</span></button>`)).join('\n');

  const seriesCards = config.series.map((s) => {
    const n = posts.filter((p) => p.series === s.id).length;
    return `<a class="series-card" href="${BASE}series/${s.id}/" style="--accent:${s.accent}">
      <h3>${esc(s.title)}</h3>
      <p>${esc(s.description)}</p>
      <span class="series-count">${n} ${n === 1 ? 'post' : 'posts'}</span>
    </a>`;
  }).join('\n');

  const body = `
<section class="hero">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <h1>${esc(config.tagline)}</h1>
      <div class="rule" aria-hidden="true"></div>
      <p class="lede">Every LinkedIn carousel I publish, collected here as a readable article with the original slides. Browse by series, search by topic, and share any post with a link.</p>
      <div class="actions">
        <a class="btn" href="#posts">Browse posts</a>
        <a class="btn btn-ghost" href="${BASE}skills/">Browse skills</a>
        <a class="btn btn-ghost" href="${esc(config.author.linkedin)}" rel="noopener noreferrer" target="_blank">Follow on LinkedIn ${icon.ext}</a>
        ${config.author.instagram ? `<a class="btn btn-ghost" href="${esc(config.author.instagram)}" rel="noopener noreferrer" target="_blank">Follow on Instagram ${icon.ext}</a>` : ''}
        ${config.author.youtube ? `<a class="btn btn-ghost" href="${esc(config.author.youtube)}" rel="noopener noreferrer" target="_blank">${icon.play} Follow on YouTube</a>` : ''}
      </div>
    </div>
    <div class="featured-wrap">${featured}${mascot3d('idle', 'mascot-hero')}</div>
  </div>
</section>

<section id="posts" class="section">
  <div class="wrap">
    <div class="section-head">
      <div class="head-mascot">${mascot('present', 'mascot-present')}<h2>All posts</h2></div>
      <div class="search">
        <label for="q" class="search-label">Search posts</label>
        <div class="search-field">
          ${icon.search}
          <input id="q" type="search" placeholder="e.g. testing" autocomplete="off">
        </div>
      </div>
    </div>
    <div class="chips" role="group" aria-label="Filter by series">
${chips}
    </div>
    <p class="status" id="status" role="status" aria-live="polite">${posts.length} ${posts.length === 1 ? 'post' : 'posts'}</p>
    <div class="grid" id="grid">
${posts.map(cardHtml).join('\n')}
    </div>
    <nav class="pagination" id="pager" aria-label="Posts pages" hidden></nav>
    <div class="empty" id="empty" hidden>
      ${mascot3d('shrug', 'mascot-empty')}
      <p id="empty-msg">No posts match that search.</p>
      <p class="empty-tip">Try a shorter search or another series.</p>
      <button class="btn btn-ghost" type="button" id="reset">Clear search and filters</button>
    </div>
  </div>
</section>

<section id="series" class="section">
  <div class="wrap">
    <div class="section-head"><div class="head-mascot"><h2>Series</h2>${mascot('poses/counting_hand', 'mascot-thumbs')}</div></div>
    <div class="series-grid">
${seriesCards}
    </div>
  </div>
</section>

<section id="about" class="section about">
  <div class="wrap about-grid">
    <div class="about-side"><h2>About</h2>${mascot3d('wave', 'mascot-about')}</div>
    <div>
      <p class="about-name">${esc(config.author.name)}</p>
      <p class="about-bio">${esc(config.author.bio)}</p>
      <a class="btn btn-ghost" href="${esc(config.author.linkedin)}" rel="noopener noreferrer" target="_blank">Connect on LinkedIn ${icon.ext}</a>
      ${config.author.instagram ? `<a class="btn btn-ghost" href="${esc(config.author.instagram)}" rel="noopener noreferrer" target="_blank">Follow ${esc(config.author.instagramHandle || 'on Instagram')} on Instagram ${icon.ext}</a>` : ''}
    </div>
  </div>
</section>`;
  return layout({
    title: config.title, description: config.description, path: '', body,
    image: latest?.slides[0] ? `posts/${latest.slug}/slides/${latest.slides[0]}` : '',
  });
}

function postPage(p, posts) {
  const s = seriesOf(p);
  const idx = posts.indexOf(p);
  const newer = posts[idx - 1];
  const older = posts[idx + 1];
  const total = p.slides.length;

  const viewer = total ? `
<div class="viewer" data-total="${total}">
  <div class="slides" tabindex="0" role="group" aria-roledescription="carousel" aria-label="Slides for ${esc(p.title)}">
${p.slides.map((f, n) => `    <figure class="slide"><img src="${slideUrl(p, f)}" alt="Slide ${n + 1} of ${total}: ${esc(p.title)}" width="390" height="488" ${n === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></figure>`).join('\n')}
  </div>
  <div class="viewer-bar">
    <button type="button" class="icon-btn" data-dir="-1" aria-label="Previous slide">${icon.arrowL}</button>
    <div class="dots" role="group" aria-label="Choose slide">
${p.slides.map((_, n) => `      <button type="button" class="dot" data-i="${n}" aria-label="Go to slide ${n + 1}"${n === 0 ? ' aria-current="true"' : ''}></button>`).join('\n')}
    </div>
    <button type="button" class="icon-btn" data-dir="1" aria-label="Next slide">${icon.arrowR}</button>
  </div>
  <p class="counter" aria-live="polite"><span data-current>1</span> of ${total}</p>
</div>` : '';

  const body = `
<article class="post" style="--accent:${s.accent}">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb">
      <a href="${BASE}">Home</a><span aria-hidden="true">/</span><a href="${BASE}series/${s.id}/">${esc(s.title)}</a>
    </nav>
    <div class="post-grid${total ? '' : ' no-viewer'}">
      ${viewer}
      <div class="post-main">
        <p class="series-name">${esc(s.title)}</p>
        <h1>${esc(p.title)}</h1>
        <p class="meta big"><time datetime="${p.date}">${fmtDate(p.date)}</time><span>${total ? `${total} slides` : `${p.minutes} min read`}</span></p>
        <div class="actions">
          ${p.linkedin ? `<a class="btn" href="${esc(p.linkedin)}" rel="noopener noreferrer" target="_blank">View on LinkedIn ${icon.ext}</a>` : ''}
          ${p.instagram ? `<a class="btn btn-ghost" href="${esc(p.instagram)}" rel="noopener noreferrer" target="_blank">Watch the reel ${icon.ext}</a>` : ''}
          ${p.youtube ? `<a class="btn btn-ghost" href="${esc(p.youtube)}" rel="noopener noreferrer" target="_blank">${icon.play} Watch on YouTube</a>` : ''}
          <button class="btn btn-ghost" type="button" data-copy>${icon.link} <span aria-live="polite">Copy link</span></button>
        </div>
        <div class="prose">
${p.html}
        </div>
        <aside class="follow" aria-label="Follow">
          <div class="follow-head"><p class="follow-title">Follow for more</p>${mascot('poses/point_down', 'mascot-follow')}</div>
          <div class="actions">
            ${config.author.youtube ? `<a class="btn" href="${esc(config.author.youtube)}" rel="noopener noreferrer" target="_blank">${icon.play} Follow on YouTube</a>` : ''}
            ${config.author.instagram ? `<a class="btn btn-ghost" href="${esc(config.author.instagram)}" rel="noopener noreferrer" target="_blank">Follow ${esc(config.author.instagramHandle || 'on Instagram')} ${icon.ext}</a>` : ''}
            <a class="btn btn-ghost" href="${esc(config.author.linkedin)}" rel="noopener noreferrer" target="_blank">Follow on LinkedIn ${icon.ext}</a>
          </div>
        </aside>
        ${p.tags.length ? `<ul class="tags" aria-label="Tags">${p.tags.map((t) => `<li>#${esc(t)}</li>`).join('')}</ul>` : ''}
      </div>
    </div>
    <nav class="pager" aria-label="More posts">
      ${older ? `<a class="pager-link" href="${BASE}posts/${older.slug}/"><span class="pager-dir">Older</span><span>${esc(older.title)}</span></a>` : '<span></span>'}
      ${newer ? `<a class="pager-link next" href="${BASE}posts/${newer.slug}/"><span class="pager-dir">Newer</span><span>${esc(newer.title)}</span></a>` : '<span></span>'}
    </nav>
  </div>
</article>`;
  return layout({
    title: p.title, description: p.summary, path: `posts/${p.slug}/`, body, type: 'article',
    image: p.slides[0] ? `posts/${p.slug}/slides/${p.slides[0]}` : '',
  });
}

function projectCard(pr) {
  return `<article class="project" id="${esc(pr.id)}" style="--accent:${pr.accent}">
      <p class="status-pill${pr.active ? ' active' : ''}"><span class="status-dot" aria-hidden="true"></span>${esc(pr.status)}</p>
      <h2>${esc(pr.title)}</h2>
      <p class="project-sum">${esc(pr.summary)}</p>
      <ul class="project-points">${pr.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <ul class="tags" aria-label="Technologies">${pr.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="project-links">${pr.links.map((l) => `<a class="btn btn-ghost" href="${esc(l.url)}" rel="noopener noreferrer" target="_blank">${esc(l.label)} ${icon.ext}</a>`).join('')}</div>
    </article>`;
}

function projectsPage() {
  const list = config.projects ?? [];
  const body = `
<section class="section projects-page">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="${BASE}">Home</a><span aria-hidden="true">/</span><span>Projects</span></nav>
    <h1>Projects</h1>
    <div class="rule" aria-hidden="true"></div>
    <p class="lede">Things I have built or am building.</p>
    <div class="projects-layout">
      <aside class="proj-side" aria-label="Project list">
        <button class="proj-toggle" type="button" aria-expanded="false" aria-controls="proj-list"><span>All projects <span class="proj-count">${list.length}</span></span><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <ul class="proj-list" id="proj-list">
${list.map((pr) => `          <li><a href="#${esc(pr.id)}" style="--accent:${pr.accent}"><span class="status-dot${pr.active ? ' active' : ''}" aria-hidden="true"></span><span>${esc(pr.title)}</span><small>${esc(pr.status)}</small></a></li>`).join('\n')}
        </ul>
        ${mascot('laptop', 'mascot-projects')}
      </aside>
      <div class="project-stack">
${list.map(projectCard).join('\n')}
      </div>
    </div>
  </div>
</section>`;
  return layout({ title: 'Projects', description: 'Projects built or in progress.', path: 'projects/', body });
}

// Pick a mascot pose that fits the skill's content. Override by setting "mascot" on a skill entry.
const MASCOT_RULES = [
  [/image|photo|picture|video|design|visual|upscal|logo|slide|diagram/i, 'present_tilt'],
  [/phone|mobile|app\b|demo/i, 'phone_show'],
  [/code|script|build|deploy|test|debug|git|api|automat|data|sql|cli/i, 'rub_hands'],
  [/review|audit|check|validate|lint|security|warn|block/i, 'arms_crossed'],
  [/write|summar|explain|teach|learn|guide|plan|note/i, 'notebook'],
  [/audio|podcast|voice|speech|listen/i, 'headphones_call'],
];
const MASCOT_POOL = ['finger_up', 'thumbs_up', 'hands_on_hips', 'point_self', 'peace_sign'];
const skillMascot = (k, i) => 'poses/' + (k.mascot || (MASCOT_RULES.find(([re]) => re.test(`${k.name} ${k.description}`)) || [])[1] || MASCOT_POOL[i % MASCOT_POOL.length]);
const titleCase = (s) => s.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
const ACCENTS = ['#7fa877', '#e8702a', '#f2a03d', '#aeac92'];

function skillCard(k, i) {
  const repoUrl = `https://github.com/${config.skillsRepo.repo}`;
  const folderUrl = `${repoUrl}/tree/${config.skillsRepo.branch}/skills/${encodeURIComponent(k.id)}`;
  return `<article class="skill" id="${esc(k.id)}" style="--accent:${k.accent || ACCENTS[i % ACCENTS.length]}">
      <div class="skill-head"><div><p class="series-name">Claude skill</p><h2>${esc(titleCase(k.name))}</h2></div>${mascot(skillMascot(k, i), 'mascot-skill')}</div>
      <p class="skill-sum">${esc(k.description)}</p>
      <code class="skill-id">${esc(k.id)}</code>
      <div class="project-links"><a class="btn" href="${esc(folderUrl)}" rel="noopener noreferrer" target="_blank">View skill ${icon.ext}</a><a class="btn btn-ghost" href="${esc(repoUrl)}#install" rel="noopener noreferrer" target="_blank">How to install ${icon.ext}</a></div>
    </article>`;
}

// Placeholder tile shown after the real skill tiles: announces the next skill is on the way.
const comingSoonTile = () => `<article class="skill skill-soon" aria-label="New skill coming soon">
      <div class="skill-head"><div><p class="series-name">Next up</p><h2>New skill coming soon</h2></div>${mascot('poses/hands_open', 'mascot-skill')}</div>
      <p class="skill-sum">A new skill is in the works. Check back soon.</p>
    </article>`;

function skillsPage(skills) {
  const repoUrl = `https://github.com/${config.skillsRepo.repo}`;
  const body = `
<section class="section skills-page">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="${BASE}">Home</a><span aria-hidden="true">/</span><span>Skills</span></nav>
    <div class="head-mascot"><h1>Skills</h1>${mascot('poses/present_right', 'mascot-thumbs')}</div>
    <div class="rule" aria-hidden="true"></div>
    <p class="lede">Reusable skills I build for AI assistants like Claude. Each tile is one skill from my open repo. Copy the folder and it works.</p>
    <p class="status">${skills.length} ${skills.length === 1 ? 'skill' : 'skills'} &middot; <a href="${esc(repoUrl)}" rel="noopener noreferrer" target="_blank">${esc(config.skillsRepo.repo)}</a></p>
    <div class="skill-grid">
${skills.map(skillCard).join('\n')}
${comingSoonTile()}
    </div>
  </div>
</section>`;
  return layout({ title: 'Skills', description: 'AI skills I publish, one tile per skill.', path: 'skills/', body });
}

function seriesPage(s, posts) {
  const list = posts.filter((p) => p.series === s.id);
  const body = `
<section class="section series-page" style="--accent:${s.accent}">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="${BASE}">Home</a><span aria-hidden="true">/</span><a href="${BASE}#series">Series</a></nav>
    <h1>${esc(s.title)}</h1>
    <div class="rule" aria-hidden="true"></div>
    <p class="lede">${esc(s.description)}</p>
    ${list.length ? `<div class="grid" data-paginate>\n${list.map(cardHtml).join('\n')}\n</div>\n    <nav class="pagination" data-pager aria-label="Posts pages" hidden></nav>` : `<div class="empty">${mascot3d('shrug', 'mascot-empty')}<p>No posts in this series yet.</p><a class="btn btn-ghost" href="${BASE}#posts">Browse all posts</a></div>`}
  </div>
</section>`;
  return layout({ title: s.title, description: s.description, path: `series/${s.id}/`, body });
}

function notFoundPage() {
  const body = `
<section class="section">
  <div class="wrap narrow">
    <div class="head-mascot"><h1>Page not found</h1>${mascot('poses/shrug_tilt', 'mascot-thumbs')}</div>
    <div class="rule" aria-hidden="true"></div>
    <p class="lede">That link does not lead anywhere. The post may have moved or the address has a typo.</p>
    <div class="actions"><a class="btn" href="${BASE}">Go to all posts</a></div>
  </div>
</section>`;
  return layout({ title: 'Page not found', description: 'Page not found', path: '404.html', body });
}

function feedXml(posts) {
  const items = posts.slice(0, 30).map((p) => `  <item>
    <title>${esc(p.title)}</title>
    <link>${esc(abs(`posts/${p.slug}/`))}</link>
    <guid>${esc(abs(`posts/${p.slug}/`))}</guid>
    <pubDate>${new Date(p.date + 'T12:00:00Z').toUTCString()}</pubDate>
    <description>${esc(p.summary)}</description>
  </item>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>${esc(config.title)}</title>
  <link>${esc(abs(''))}</link>
  <description>${esc(config.description)}</description>
${items}
</channel>
</rss>
`;
}

function sitemapXml(posts) {
  const urls = ['', ...((config.projects ?? []).length ? ['projects/'] : []), 'skills/', ...config.series.map((s) => `series/${s.id}/`), ...posts.map((p) => `posts/${p.slug}/`)];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(abs(u))}</loc></url>`).join('\n')}
</urlset>
`;
}

/* ---------- write ---------- */
async function write(rel, content) {
  const file = path.join(OUT, rel);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
}

const posts = await loadPosts();
const skills = await loadSkills();
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await cp(path.join(ROOT, 'src', 'assets'), path.join(OUT, 'assets'), { recursive: true, filter: (src) => !path.basename(src).startsWith('._') });
// Mascot pet: list every GIF in src/assets/pet so pet.js can pick one at random. Drop new GIFs in and rebuild.
const petFiles = (await readdir(path.join(ROOT, 'src', 'assets', 'pet')).catch(() => [])).filter((f) => !f.startsWith('.') && /\.gif$/i.test(f)).sort();
await write('assets/pet/pets.json', JSON.stringify(petFiles));
await write('.nojekyll', '');
await write('favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#102716"/><rect x="4" y="4" width="7" height="7" rx="1.5" fill="#7fa877"/><rect x="13" y="4" width="7" height="7" rx="1.5" fill="#aeac92" opacity=".6"/><rect x="4" y="13" width="7" height="7" rx="1.5" fill="#e8702a"/><rect x="13" y="13" width="7" height="7" rx="1.5" fill="#7fa877" opacity=".4"/></svg>`);
await write('index.html', homePage(posts));
await write('404.html', notFoundPage());
if ((config.projects ?? []).length) await write('projects/index.html', projectsPage());
await write('skills/index.html', skillsPage(skills));
for (const s of config.series) await write(`series/${s.id}/index.html`, seriesPage(s, posts));
for (const p of posts) {
  await write(`posts/${p.slug}/index.html`, postPage(p, posts));
  if (p.slides.length) await cp(path.join(p.srcDir, 'slides'), path.join(OUT, 'posts', p.slug, 'slides'), { recursive: true });
}
await write('feed.xml', feedXml(posts));
await write('sitemap.xml', sitemapXml(posts));
await write('robots.txt', `User-agent: *\nAllow: /\n${SITE_URL ? `Sitemap: ${SITE_URL}/sitemap.xml\n` : ''}`);

console.log(`Built ${posts.length} post(s), ${config.series.length} series, ${skills.length} skill(s) -> dist/ (base "${BASE}")`);
