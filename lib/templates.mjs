// Page templates. Each exported function returns a finished HTML (or XML) string.
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT, MEDIA, BASE, SITE_URL, abs, config } from './context.mjs';
import { esc, unesc } from './markdown.mjs';
import { seriesOf, related } from './content.mjs';

const fmtDate = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const url = (p) => BASE + p.split('/').map(encodeURIComponent).join('/');
const outLink = 'rel="noopener noreferrer" target="_blank"';
const { author } = config;

/* ---------- images ---------- */
// Small WebP versions come from scripts/media.mjs. When they are missing the original slide is used.
const hasMedia = (rel) => existsSync(path.join(MEDIA, rel));
function slide(p, f) {
  const webp = `${path.parse(f).name}.webp`;
  const original = url(`posts/${p.slug}/slides/${f}`);
  if (!hasMedia(`posts/${p.slug}/s/${webp}`)) return { small: original, large: original, light: /\.svg$/i.test(f), srcset: '' };
  const small = url(`posts/${p.slug}/s/${webp}`);
  const large = url(`posts/${p.slug}/l/${webp}`);
  return { small, large, light: true, srcset: `${small} 480w, ${large} 1080w` };
}
const cover = (p) => (p.slides[0] ? slide(p, p.slides[0]) : null);
const shareImage = (p) => (hasMedia(`posts/${p.slug}/og.jpg`) ? `posts/${p.slug}/og.jpg` : p.slides[0] && !/\.svg$/i.test(p.slides[0]) ? `posts/${p.slug}/slides/${encodeURIComponent(p.slides[0])}` : ''); // LinkedIn and chat apps do not show SVG previews

const logoMark = `<svg class="logo-mark" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><rect x="2" y="2" width="9" height="9" rx="2" fill="#7fa877"/><rect x="13" y="2" width="9" height="9" rx="2" fill="#aeac92" opacity=".55"/><rect x="2" y="13" width="9" height="9" rx="2" fill="#e8702a" opacity=".8"/><rect x="13" y="13" width="9" height="9" rx="2" fill="#7fa877" opacity=".35"/></svg>`;
const icon = {
  chevron: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowL: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowR: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ext: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  link: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  copy: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 15H4V5a1 1 0 0 1 1-1h10v1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  expand: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 10v8M6 6v.01M10.5 18v-8M10.5 13.5c0-2 1.4-3.5 3.4-3.5s3.1 1.4 3.1 3.4V18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16.6" cy="7.4" r="1.1" fill="currentColor"/></svg>',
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

export const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#102716"/><rect x="4" y="4" width="7" height="7" rx="1.5" fill="#7fa877"/><rect x="13" y="4" width="7" height="7" rx="1.5" fill="#aeac92" opacity=".6"/><rect x="4" y="13" width="7" height="7" rx="1.5" fill="#e8702a"/><rect x="13" y="13" width="7" height="7" rx="1.5" fill="#7fa877" opacity=".4"/></svg>`;

/* ---------- shell ---------- */
// Assets get a content hash so a new deploy is never mixed with an old cached file.
let stamp = () => '';
export const setStamp = (fn) => { stamp = fn; };
const asset = (f) => `${BASE}assets/${f}${stamp(f)}`;

const NAV = [['Posts', '#posts', ['', 'posts/']], ['Series', '#series', ['series/']], ['Projects', 'projects/', ['projects/']], ['Skills', 'skills/', ['skills/']], ['About', '#about', []]];
const isHere = (page, prefixes) => prefixes.some((x) => (x === '' ? page === '' : page.startsWith(x)));

const socials = [
  ['LinkedIn', author.linkedin, icon.linkedin],
  ['Instagram', author.instagram, icon.instagram],
  ['YouTube', author.youtube, icon.play.replace(/"16"/g, '"22"')],
].filter(([, href]) => href);
const socialRow = () => `<ul class="socials" aria-label="Follow">${socials.map(([name, href, svg]) => `<li><a class="icon-btn" href="${esc(href)}" ${outLink} aria-label="Follow on ${name}" title="Follow on ${name}">${svg}</a></li>`).join('')}</ul>`;

const crumbsLd = (crumbs) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: crumbs.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(p) })),
});
const ld = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

function layout({ title, description, path: page = '', body, image, imageAlt, type = 'website', data = [], head = '', index = true }) {
  const fullTitle = page === '' ? `${config.title}: ${config.tagline}` : `${title} | ${config.title}`;
  const share = image || (hasMedia('og.jpg') ? 'og.jpg' : '');
  const isCard = share.endsWith('og.jpg');
  const desc = description || config.description;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#102716">
<meta name="color-scheme" content="dark">
${index ? `<link rel="canonical" href="${esc(abs(page))}">` : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(config.title)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(abs(page))}">
${share ? `<meta property="og:image" content="${esc(abs(share))}">
${isCard ? '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n' : ''}<meta property="og:image:alt" content="${esc(imageAlt || title)}">
<meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">'}
${head}<link rel="alternate" type="application/rss+xml" title="${esc(config.title)}" href="${BASE}feed.xml">
<link rel="icon" href="${BASE}favicon.svg" type="image/svg+xml">
${hasMedia('apple-touch-icon.png') ? `<link rel="apple-touch-icon" href="${BASE}apple-touch-icon.png">\n` : ''}<link rel="preload" href="${BASE}assets/fonts/sora-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset('style.css')}">
<script>addEventListener('pagereveal',(e)=>{const t=e.viewTransition;if(t)for(const p of [t.ready,t.finished,t.updateCallbackDone])p.catch(()=>{})})</script>
${data.map(ld).join('\n')}
</head>
<body data-base="${BASE}">
<canvas id="bg" aria-hidden="true"></canvas>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap bar">
    <a class="brand" href="${BASE}">${logoMark}<span>${esc(config.title)}</span></a>
    <div class="bar-end">
      <nav id="site-nav" class="nav" aria-label="Main">
        ${NAV.map(([name, href, here]) => `<a href="${BASE}${href}"${isHere(page, here) ? ' aria-current="true"' : ''}>${name}</a>`).join('\n        ')}
        ${author.youtube ? `<a class="btn btn-small" href="${esc(author.youtube)}" ${outLink}>${icon.play} Follow on YouTube</a>` : `<a class="btn btn-small" href="${esc(author.linkedin)}" ${outLink}>Follow on LinkedIn ${icon.ext}</a>`}
        ${mascot('wave', 'mascot-menu')}
      </nav>
      <a class="search-open" href="${BASE}#posts" data-search-open data-index="${BASE}search.json${stamp('search.json')}" aria-label="Search">${icon.search}<span class="search-open-text" aria-hidden="true">Search</span><kbd aria-hidden="true">/</kbd></a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Menu"><span class="burger" aria-hidden="true"><i></i><i></i><i></i></span></button>
    </div>
  </div>
  ${type === 'article' ? '<div class="progress" aria-hidden="true"></div>' : ''}
</header>
<main id="main">
${body}
</main>
<footer class="site-footer">
  <div class="wrap foot">
    <p>&copy; ${new Date().getUTCFullYear()} ${esc(author.name)}. Posts first shared on LinkedIn${author.instagram ? ' and Instagram' : ''}.</p>
    <p class="foot-links"><a href="${BASE}projects/">Projects</a><a href="${BASE}skills/">Skills</a><a href="${BASE}feed.xml">${icon.rss} RSS feed</a>${socials.map(([name, href]) => `<a href="${esc(href)}" ${outLink}>${name} ${icon.ext}</a>`).join('')}<button type="button" data-pet-toggle hidden>Hide the mascot</button></p>
  </div>
</footer>
<script src="${asset('bg.js')}" defer></script>
<script src="${asset('app.js')}" defer></script>
<script src="${asset('pet.js')}" defer></script>
</body>
</html>
`;
}

/* ---------- posts ---------- */
const placeholder = (p) => `<span class="thumb-ph" aria-hidden="true">${esc(p.title.charAt(0).toUpperCase())}</span>`;
const postMeta = (p) => `<time datetime="${p.date}">${fmtDate(p.date)}</time>${p.slides.length ? `<span>${plural(p.slides.length, 'slide')}</span>` : ''}<span>${p.minutes} min read</span>`;

function cardHtml(p, { heading = 'h3' } = {}) {
  const s = seriesOf(p);
  const search = [p.title, p.summary, p.tags.join(' '), p.tags.join(' ').replace(/-/g, ' '), s.title].join(' ').toLowerCase();
  const slides = p.slides.map((f) => slide(p, f));
  // Moving the pointer across a cover flips through the slides. Only offered when the small versions exist.
  const flip = slides.length > 1 && slides.every((x) => x.light) ? ` data-flip="${esc(slides.map((x) => x.small).join(' '))}"` : '';
  return `<article class="card" data-series="${esc(p.series)}" data-search="${esc(search)}" style="--accent:${s.accent}">
  <a class="card-link" href="${BASE}posts/${p.slug}/">
    <div class="thumb"${flip}>${slides[0] ? `<img src="${slides[0].small}" alt="" width="480" height="600" loading="lazy" decoding="async">` : placeholder(p)}</div>
    <div class="card-body">
      <p class="series-name">${esc(s.title)}</p>
      <${heading}>${esc(p.title)}</${heading}>
      <p class="sum">${esc(p.summary)}</p>
      <p class="meta">${postMeta(p)}</p>
    </div>
  </a>
</article>`;
}

function deck(p) {
  const s = seriesOf(p);
  const [front, ...behind] = p.slides.slice(0, 3).map((f) => slide(p, f));
  const back = behind.reverse().map((x) => (x.light ? `<img class="stack-back" src="${x.small}" alt="" width="480" height="600" decoding="async">` : '<span class="stack-back"></span>')).join('');
  return `<a class="featured" href="${BASE}posts/${p.slug}/" style="--accent:${s.accent}">
      <span class="featured-label">Latest post</span>
      <span class="stack">${back}<span class="stack-frame">${front ? `<img src="${front.small}"${front.srcset ? ` srcset="${front.srcset}" sizes="320px"` : ''} alt="Cover slide of ${esc(p.title)}" width="480" height="600" fetchpriority="high">` : placeholder(p)}</span></span>
      <span class="featured-title">${esc(p.title)}</span>
      <span class="featured-meta">${esc(s.title)} &middot; ${fmtDate(p.date)}</span>
    </a>`;
}

function seriesCard(s, posts) {
  const list = posts.filter((p) => p.series === s.id);
  const covers = list.map(cover).filter((c) => c?.light).slice(0, 3).reverse();
  const inner = `<div class="series-text"><h3>${esc(s.title)}</h3>
      <p>${esc(s.description)}</p>
      <span class="series-count">${list.length ? plural(list.length, 'post') : 'First post coming soon'}</span></div>
      <span class="fan" aria-hidden="true">${covers.map((c) => `<img src="${c.small}" alt="" width="480" height="600" loading="lazy" decoding="async">`).join('')}</span>`;
  return `<a class="series-card${list.length ? '' : ' is-empty'}" href="${BASE}series/${s.id}/" style="--accent:${s.accent}">${inner}</a>`;
}

const byPostCount = (posts) => {
  const has = (s) => posts.some((p) => p.series === s.id);
  return [...config.series.filter(has), ...config.series.filter((s) => !has(s))];
};

export function homePage(posts) {
  const latest = posts[0];
  const series = byPostCount(posts);
  const count = (s) => posts.filter((p) => p.series === s.id).length;
  const chips = [`<button type="button" class="chip" data-filter="all" aria-pressed="true">All <span class="count">${posts.length}</span></button>`]
    .concat(series.filter(count).map((s) => `<button type="button" class="chip" data-filter="${s.id}" aria-pressed="false" style="--accent:${s.accent}">${esc(s.title)} <span class="count">${count(s)}</span></button>`)).join('\n');

  const body = `
<section class="hero">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <h1>${esc(config.tagline)}</h1>
      <div class="rule" aria-hidden="true"></div>
      <p class="lede">Every carousel I publish, kept here as an article you can read, search and share, with the original slides.</p>
      <div class="actions">
        <a class="btn" href="#posts">Browse posts</a>
        <a class="btn btn-ghost" href="${BASE}skills/">Browse skills</a>
      </div>
      ${socialRow()}
    </div>
    ${latest ? `<div class="featured-wrap">${deck(latest)}${mascot3d('idle', 'mascot-hero')}</div>` : ''}
  </div>
</section>

<section id="posts" class="section">
  <div class="wrap">
    <div class="section-head">
      <div class="head-mascot">${mascot('present', 'mascot-present')}<h2>All posts</h2></div>
      <div class="search">
        <label for="q" class="search-label">Filter posts</label>
        <div class="search-field">
          ${icon.search}
          <input id="q" type="search" placeholder="e.g. testing" autocomplete="off" enterkeyhint="search">
        </div>
      </div>
    </div>
    <div class="chips" role="group" aria-label="Filter by series">
${chips}
    </div>
    <p class="status" id="status" role="status" aria-live="polite">${plural(posts.length, 'post')}</p>
    <div class="grid" id="grid">
${posts.map((p) => cardHtml(p)).join('\n')}
    </div>
    <nav class="pagination" id="pager" aria-label="Posts pages" hidden></nav>
    <div class="empty" id="empty" hidden>
      ${mascot3d('shrug', 'mascot-empty')}
      <p id="empty-msg">No posts match that search.</p>
      <p class="empty-tip">This box checks titles, summaries and tags. Full search also reads the articles.</p>
      <div class="actions"><button class="btn" type="button" id="deep">Search inside articles</button><button class="btn btn-ghost" type="button" id="reset">Clear filters</button></div>
    </div>
  </div>
</section>

<section id="series" class="section">
  <div class="wrap">
    <div class="section-head"><div class="head-mascot"><h2>Series</h2>${mascot('poses/counting_hand', 'mascot-thumbs')}</div></div>
    <div class="series-grid">
${series.map((s) => seriesCard(s, posts)).join('\n')}
    </div>
  </div>
</section>

<section id="about" class="section about">
  <div class="wrap about-grid">
    <div class="about-side">${mascot3d('wave', 'mascot-about')}</div>
    <div class="about-text">
      <h2>About</h2>
      <p class="about-name">${esc(author.name)}</p>
      <p class="about-bio">${esc(author.bio)}</p>
      <div class="actions">
        <a class="btn btn-ghost" href="${esc(author.linkedin)}" ${outLink}>Connect on LinkedIn ${icon.ext}</a>
        ${author.instagram ? `<a class="btn btn-ghost" href="${esc(author.instagram)}" ${outLink}>Follow ${esc(author.instagramHandle || 'on Instagram')} ${icon.ext}</a>` : ''}
      </div>
    </div>
  </div>
</section>`;
  return layout({
    title: config.title, description: config.description, path: '', body, image: latest && !hasMedia('og.jpg') ? shareImage(latest) : '', imageAlt: config.tagline,
    data: [{
      '@context': 'https://schema.org', '@type': 'WebSite', name: config.title, description: config.description, url: abs(''),
      author: { '@type': 'Person', name: author.name, sameAs: socials.map(([, href]) => href) },
    }],
  });
}

function viewer(p) {
  const total = p.slides.length;
  if (!total) return '';
  return `
<div class="viewer" data-total="${total}">
  <div class="stage">
    <div class="slides" tabindex="0" role="group" aria-roledescription="carousel" aria-label="Slides for ${esc(p.title)}">
${p.slides.map((f, n) => { const x = slide(p, f); return `      <figure class="slide" id="slide-${n + 1}"><img src="${x.large}"${x.srcset ? ` srcset="${x.srcset}" sizes="(max-width: 860px) min(440px, 100vw - 40px), 420px"` : ''} data-large="${x.large}" alt="Slide ${n + 1} of ${total}: ${esc(p.title)}" width="1080" height="1350" ${n === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></figure>`; }).join('\n')}
    </div>
    <button type="button" class="icon-btn expand" data-expand hidden aria-label="View slides full screen" title="View slides full screen">${icon.expand}</button>
  </div>
  <div class="viewer-bar">
    <button type="button" class="icon-btn" data-dir="-1" aria-label="Previous slide">${icon.arrowL}</button>
    <div class="dots" role="group" aria-label="Choose slide">
${p.slides.map((_, n) => `      <button type="button" class="dot" data-i="${n}" aria-label="Go to slide ${n + 1}"${n === 0 ? ' aria-current="true"' : ''}></button>`).join('\n')}
    </div>
    <button type="button" class="icon-btn" data-dir="1" aria-label="Next slide">${icon.arrowR}</button>
  </div>
  <p class="counter" aria-live="polite"><span data-current>1</span> of ${total}</p>
</div>`;
}

function toc(p) {
  const list = p.headings.filter((h) => h.level === 2);
  if (list.length < 3) return '';
  return `<details class="toc"><summary>On this page <span class="count">${plural(list.length, 'section')}</span>${icon.chevron}</summary><ol>${list.map((h) => `<li><a href="#${h.id}">${h.html}</a></li>`).join('')}</ol></details>`;
}

export function postPage(p, posts) {
  const s = seriesOf(p);
  const idx = posts.indexOf(p);
  const newer = posts[idx - 1];
  const older = posts[idx + 1];
  const more = related(p, posts);
  const page = `posts/${p.slug}/`;
  const canonical = abs(page);
  // The first link that exists is the main action.
  const links = [
    [p.linkedin, `View on LinkedIn ${icon.ext}`],
    [p.youtube, `${icon.play} Watch on YouTube`],
    [p.instagram, `Watch the reel ${icon.ext}`],
  ].filter(([href]) => href);

  const body = `
<article class="post" style="--accent:${s.accent}">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb">
      <a href="${BASE}">Home</a><span aria-hidden="true">/</span><a href="${BASE}series/${s.id}/">${esc(s.title)}</a>
    </nav>
    <div class="post-grid${p.slides.length ? '' : ' no-viewer'}">
      ${viewer(p)}
      <div class="post-main">
        <h1>${esc(p.title)}</h1>
        <p class="meta big">${postMeta(p)}</p>
        <div class="actions">
          ${links.map(([href, label], n) => `<a class="btn${n ? ' btn-ghost' : ''}" href="${esc(href)}" ${outLink}>${label}</a>`).join('\n          ')}
          <button class="btn btn-ghost" type="button" data-copy="${esc(SITE_URL ? canonical : '')}">${icon.link} <span aria-live="polite">Copy link</span></button>
          <button class="btn btn-ghost" type="button" data-share hidden>Share</button>
        </div>
        ${toc(p)}
        <div class="prose">
${p.html}
        </div>
        ${p.tags.length ? `<ul class="tags" aria-label="Tags">${p.tags.map((t) => `<li><a href="${BASE}?q=${encodeURIComponent(t)}#posts">#${esc(t)}</a></li>`).join('')}</ul>` : ''}
        <aside class="follow" aria-label="Follow">
          <div class="follow-head"><p class="follow-title">Follow for more</p>${mascot('poses/point_down', 'mascot-follow')}</div>
          <div class="actions">
            ${author.youtube ? `<a class="btn" href="${esc(author.youtube)}" ${outLink}>${icon.play} Follow on YouTube</a>` : ''}
            ${author.instagram ? `<a class="btn btn-ghost" href="${esc(author.instagram)}" ${outLink}>Follow ${esc(author.instagramHandle || 'on Instagram')} ${icon.ext}</a>` : ''}
            <a class="btn btn-ghost" href="${esc(author.linkedin)}" ${outLink}>Follow on LinkedIn ${icon.ext}</a>
          </div>
        </aside>
      </div>
    </div>
    <nav class="pager" aria-label="Newer and older posts">
      ${older ? `<a class="pager-link" href="${BASE}posts/${older.slug}/"><span class="pager-dir">Older</span><span>${esc(older.title)}</span></a>` : '<span></span>'}
      ${newer ? `<a class="pager-link next" href="${BASE}posts/${newer.slug}/"><span class="pager-dir">Newer</span><span>${esc(newer.title)}</span></a>` : '<span></span>'}
    </nav>
  </div>
</article>
${more.length ? `<section class="section related" aria-labelledby="related-title">
  <div class="wrap">
    <h2 id="related-title">Related posts</h2>
    <div class="grid">
${more.map((o) => cardHtml(o)).join('\n')}
    </div>
  </div>
</section>` : ''}`;
  const image = shareImage(p);
  return layout({
    title: p.title, description: p.summary, path: page, body, type: 'article', image, imageAlt: `Cover slide: ${p.title}`,
    head: `<meta property="article:published_time" content="${p.date}">\n<meta property="article:section" content="${esc(s.title)}">\n${p.tags.map((t) => `<meta property="article:tag" content="${esc(t)}">\n`).join('')}`,
    data: [{
      '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.summary, datePublished: p.date,
      mainEntityOfPage: canonical, url: canonical, ...(image ? { image: abs(image) } : {}), keywords: p.tags.join(', '), articleSection: s.title, inLanguage: 'en',
      author: { '@type': 'Person', name: author.name, url: author.linkedin }, publisher: { '@type': 'Person', name: author.name, url: author.linkedin },
    }, crumbsLd([['Home', ''], [s.title, `series/${s.id}/`], [p.title, page]])],
  });
}

/* ---------- other pages ---------- */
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

export function projectsPage() {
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
        <button class="proj-toggle" type="button" aria-expanded="false" aria-controls="proj-list"><span>All projects <span class="proj-count">${list.length}</span></span>${icon.chevron}</button>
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

export function skillsPage(skills) {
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

export function seriesPage(s, posts) {
  const list = posts.filter((p) => p.series === s.id);
  const others = byPostCount(posts).filter((o) => o !== s);
  const body = `
<section class="section series-page" style="--accent:${s.accent}">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="${BASE}">Home</a><span aria-hidden="true">/</span><a href="${BASE}#series">Series</a></nav>
    <h1>${esc(s.title)}</h1>
    <div class="rule" aria-hidden="true"></div>
    <p class="lede">${esc(s.description)}</p>
    ${list.length ? `<div class="grid" data-paginate>\n${list.map((p) => cardHtml(p, { heading: 'h2' })).join('\n')}\n</div>\n    <nav class="pagination" data-pager aria-label="Posts pages" hidden></nav>` : `<div class="empty">${mascot3d('shrug', 'mascot-empty')}<p>No posts in this series yet.</p><a class="btn btn-ghost" href="${BASE}#posts">Browse all posts</a></div>`}
    <nav class="more-series" aria-label="Other series"><span>Other series</span>${others.map((o) => `<a class="chip" href="${BASE}series/${o.id}/" style="--accent:${o.accent}">${esc(o.title)} <span class="count">${posts.filter((p) => p.series === o.id).length}</span></a>`).join('')}</nav>
  </div>
</section>`;
  return layout({ title: s.title, description: s.description, path: `series/${s.id}/`, body, data: [crumbsLd([['Home', ''], [s.title, `series/${s.id}/`]])] });
}

export function notFoundPage(posts) {
  const body = `
<section class="section">
  <div class="wrap">
    <div class="head-mascot"><h1>Page not found</h1>${mascot('poses/shrug_tilt', 'mascot-thumbs')}</div>
    <div class="rule" aria-hidden="true"></div>
    <p class="lede">That link does not lead anywhere. The post may have moved or the address has a typo.</p>
    <div class="actions"><a class="btn" href="${BASE}#posts">Browse all posts</a><button class="btn btn-ghost" type="button" data-search-open hidden>Search the site</button></div>
    <h2 class="nf-latest">Latest posts</h2>
    <div class="grid">
${posts.slice(0, 3).map((p) => cardHtml(p)).join('\n')}
    </div>
  </div>
</section>`;
  return layout({ title: 'Page not found', description: 'Page not found', path: '404.html', body, index: false });
}

/* ---------- feeds and data ---------- */
// Characters XML does not allow would make the whole feed unreadable, so they are dropped.
const xml = (s) => s.replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '');

// Article HTML for feed readers: page-only attributes go, and links and images get full addresses, worked out from the post's own page.
function feedHtml(html, page) {
  const origin = 'http://local.invalid'; // stands in when SITE_URL is not set
  const full = (u) => {
    if (/^[a-z][a-z0-9+.-]*:/i.test(u) || !URL.canParse(u, new URL(page, origin))) return u;
    const { href } = new URL(u, new URL(page, origin));
    return href.startsWith(origin) ? href.slice(origin.length) : href;
  };
  return html.replace(/<\/?span\b[^>]*>/g, '')
    .replace(/<[^>]+>/g, (tag) => tag.replace(/ (?:tabindex|loading|decoding|class|style|scope|target)="[^"]*"/g, '')
      .replace(/ (href|src)="([^"]*)"/g, (_, k, u) => ` ${k}="${esc(full(unesc(u)))}"`))
    .replace(/]]>/g, ']]]]><![CDATA[>');
}

export function feedXml(posts) {
  const items = posts.slice(0, 30).map((p) => {
    const link = abs(`posts/${p.slug}/`);
    const c = cover(p);
    const img = c ? `<p><img src="${esc(abs(c.large.slice(BASE.length)))}" alt="Cover slide"></p>` : '';
    return `  <item>
    <title>${esc(p.title)}</title>
    <link>${esc(link)}</link>
    <guid>${esc(link)}</guid>
    <pubDate>${new Date(p.date + 'T12:00:00Z').toUTCString()}</pubDate>
    ${[seriesOf(p).title, ...p.tags].map((t) => `<category>${esc(t)}</category>`).join('')}
    <description>${esc(p.summary)}</description>
    <content:encoded><![CDATA[${img}${feedHtml(p.html, link)}]]></content:encoded>
  </item>`;
  }).join('\n');
  return xml(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel>
  <title>${esc(config.title)}</title>
  <link>${esc(abs(''))}</link>
  <atom:link href="${esc(abs('feed.xml'))}" rel="self" type="application/rss+xml"/>
  <description>${esc(config.description)}</description>
  <language>en</language>
${posts[0] ? `  <lastBuildDate>${new Date(posts[0].date + 'T12:00:00Z').toUTCString()}</lastBuildDate>\n` : ''}${items}
</channel>
</rss>
`);
}

export function sitemapXml(posts) {
  const newest = (list) => list[0]?.date;
  const urls = [
    ['', newest(posts)],
    ...((config.projects ?? []).length ? [['projects/']] : []),
    ['skills/'],
    // empty series pages have nothing to index yet
    ...config.series.map((s) => [`series/${s.id}/`, newest(posts.filter((p) => p.series === s.id))]).filter(([, d]) => d),
    ...posts.map((p) => [`posts/${p.slug}/`, p.date]),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, d]) => `  <url><loc>${esc(abs(u))}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
}

// Data for the search box (src/assets/app.js). Fetched only when search is opened.
export function searchJson(posts, skills) {
  const items = [
    ...posts.map((p) => ({ type: 'Post', title: p.title, url: `posts/${p.slug}/`, group: seriesOf(p).title, accent: seriesOf(p).accent, date: fmtDate(p.date), thumb: cover(p)?.light ? cover(p).small : '', sum: p.summary, tags: p.tags.join(' '), sections: p.headings.map((h) => [h.id, h.html.replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')]), text: p.text })),
    ...(config.projects ?? []).map((x) => ({ type: 'Project', title: x.title, url: `projects/#${x.id}`, group: x.status, accent: x.accent, sum: x.summary, tags: x.tags.join(' '), text: x.points.join('. ') })),
    ...skills.map((k) => ({ type: 'Skill', title: titleCase(k.name), url: `skills/#${k.id}`, group: 'Claude skill', accent: '#7fa877', sum: k.description, tags: k.id, text: '' })),
  ];
  return JSON.stringify(items);
}
