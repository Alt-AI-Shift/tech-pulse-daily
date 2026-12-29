// Page templates. Each exported function returns a finished HTML (or XML) string.
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { ROOT, MEDIA, BASE, SITE_URL, abs, config } from './context.mjs';
import { esc, unesc, plainText } from './markdown.mjs';
import { seriesOf, related } from './content.mjs';

const fmtDate = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const url = (p) => BASE + p.split('/').map(encodeURIComponent).join('/');
const outLink = 'rel="noopener noreferrer" target="_blank"';
const { author } = config;

/* ---------- images ---------- */
// Small WebP versions come from scripts/media.mjs. When they are missing the original slide is used.
const hasMedia = (rel) => statSync(path.join(MEDIA, rel), { throwIfNoEntry: false })?.size > 0;
function slide(p, f) {
  const file = (size) => `posts/${p.slug}/${size}/${f}.webp`;
  const original = url(`posts/${p.slug}/slides/${f}`);
  const sizes = ['s', 'm', 'l'].map((size) => hasMedia(file(size)) && webpSize(path.join(MEDIA, file(size))));
  if (!sizes.every(Boolean)) return { small: original, large: original, light: /\.svg$/i.test(f), srcset: '', cardSet: '' };
  const [s, m, l] = ['s', 'm', 'l'].map((size, n) => `${url(file(size))} ${sizes[n].w}w`);
  // Cards and covers stop at the middle size: nobody reads the small print there.
  return { small: url(file('s')), large: url(file('l')), light: true, srcset: `${s}, ${m}, ${l}`, cardSet: `${s}, ${m}` };
}
const cover = (p) => (p.slides[0] ? slide(p, p.slides[0]) : null);
const shareImage = (p) => (hasMedia(`posts/${p.slug}/og.jpg`) ? `posts/${p.slug}/og.jpg` : p.slides[0] && !/\.svg$/i.test(p.slides[0]) ? `posts/${p.slug}/slides/${encodeURIComponent(p.slides[0])}` : ''); // LinkedIn and chat apps do not show SVG previews

const logoMark = `<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><rect x="2" y="2" width="9" height="9" rx="2" fill="#7fa877"/><rect x="13" y="2" width="9" height="9" rx="2" fill="#aeac92" opacity=".55"/><rect x="2" y="13" width="9" height="9" rx="2" fill="#e8702a" opacity=".8"/><rect x="13" y="13" width="9" height="9" rx="2" fill="#7fa877" opacity=".35"/></svg>`;
const icon = {
  chevron: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowL: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowR: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ext: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  link: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  share: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 15V4M7.5 8L12 3.5 16.5 8M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  copy: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 15H4V5a1 1 0 0 1 1-1h10v1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  expand: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 10v8M6 6v.01M10.5 18v-8M10.5 13.5c0-2 1.4-3.5 3.4-3.5s3.1 1.4 3.1 3.4V18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16.6" cy="7.4" r="1.1" fill="currentColor"/></svg>',
  filter: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10.5 9.5l4 2.5-4 2.5z" fill="currentColor"/></svg>',
  rss: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="6" cy="18" r="1.6" fill="currentColor"/></svg>',
};

// Mascot cutouts (src/assets/mascot/*.webp, transparent PNG/WebP). Decorative, so hidden from screen readers.
// Width and height come from the WebP header so the image reserves its space before it loads (no layout shift).
export function webpSize(file) {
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
// No src here: app.js picks the codec, respects reduced motion and data saver, and only plays it in view. Without JS the poster shows.
// Clips: idle (hero), wave (about), shrug (empty states). Each is <name>-loop-400.webm / -loop.mov / -poster.png.
// The 400px WebM is <name>-loop.webm (512px) made smaller: half the bytes, and it is never drawn wider than 230px.
// `later` is for a clip that starts hidden: app.js adds the poster when it appears.
const mascot3d = (name, cls, later = false) => {
  const file = hasMedia(`mascot3d/${name}-poster.webp`) ? `${name}-poster.webp` : `${name}-poster.png`;
  return `<video class="mascot3d ${cls}" width="480" height="480" ${later ? 'data-poster' : 'poster'}="${BASE}assets/mascot3d/${file}" data-webm="${BASE}assets/mascot3d/${name}-loop-400.webm" data-mov="${BASE}assets/mascot3d/${name}-loop.mov" muted loop playsinline preload="none" disablepictureinpicture aria-hidden="true" tabindex="-1"></video>`;
};

export const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#102716"/><rect x="4" y="4" width="7" height="7" rx="1.5" fill="#7fa877"/><rect x="13" y="4" width="7" height="7" rx="1.5" fill="#aeac92" opacity=".6"/><rect x="4" y="13" width="7" height="7" rx="1.5" fill="#e8702a"/><rect x="13" y="13" width="7" height="7" rx="1.5" fill="#7fa877" opacity=".4"/></svg>`;

/* ---------- shell ---------- */
// Assets get a content hash so a new deploy is never mixed with an old cached file.
let stamp = () => '';
export const setStamp = (fn) => { stamp = fn; };
const asset = (f) => `${BASE}assets/${f}${stamp(f)}`;

// Third item: pages under this path belong to the link. "page" is the link's own page, "true" a page inside its section.
const NAV = [['Posts', '#posts', 'posts/'], ['Series', '#series', 'series/'], ...(config.projects?.length ? [['Projects', 'projects/', 'projects/']] : []), ['Skills', 'skills/', 'skills/'], ['About', '#about', '']];
const current = (page, href, section) => (page === href ? ' aria-current="page"' : section && page.startsWith(section) ? ' aria-current="true"' : '');
const footLinks = (name, links) => `<ul class="foot-links" aria-label="${name}">${links.map(([label, href, attrs = '']) => `<li><a href="${esc(href)}"${attrs}>${label}</a></li>`).join('')}</ul>`;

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
    <a class="brand" href="${BASE}"${page === '' ? ' aria-current="page"' : ''}>${logoMark}<span>${esc(config.title)}</span></a>
    <a class="search-open" href="${BASE}#posts" data-search-open data-index="${BASE}search.json${stamp('search.json')}" aria-label="Search">${icon.search}<span class="search-open-text" aria-hidden="true">Search</span><kbd aria-hidden="true">/</kbd></a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Menu"><span class="burger" aria-hidden="true"><i></i><i></i><i></i></span></button>
    <nav id="site-nav" class="nav" aria-label="Main">
      ${NAV.map(([name, href, section]) => `<a href="${BASE}${href}"${current(page, href, section)}>${name}</a>`).join('\n      ')}
      ${author.youtube ? `<a class="btn btn-small" href="${esc(author.youtube)}" ${outLink}>${icon.play} Follow on YouTube</a>` : `<a class="btn btn-small" href="${esc(author.linkedin)}" ${outLink}>Follow on LinkedIn ${icon.ext}</a>`}
      ${mascot('wave', 'mascot-menu')}
    </nav>
  </div>
  ${type === 'article' ? '<div class="progress" aria-hidden="true"></div>' : ''}
</header>
<main id="main">
${body}
</main>
<footer class="site-footer">
  <div class="wrap foot">
    <nav class="foot-nav" aria-label="Footer">
      <p class="foot-title" aria-hidden="true">Explore</p>
      ${footLinks('Explore', NAV.map(([name, href]) => [name, BASE + href]))}
      <p class="foot-title" aria-hidden="true">Follow</p>
      ${footLinks('Follow', [...socials.map(([name, href]) => [name, href, ` ${outLink}`]), [`${icon.rss} RSS feed`, `${BASE}feed.xml`]])}
    </nav>
    <div class="foot-end">
      <p>&copy; ${new Date().getUTCFullYear()} ${esc(author.name)}. Posts first shared on LinkedIn${author.instagram ? ' and Instagram' : ''}.</p>
      <button type="button" data-motion-toggle hidden>Stop animations</button>
      <button type="button" data-pet-toggle hidden>Hide the mascot</button>
    </div>
  </div>
</footer>
<script src="${asset('bg.js')}" defer></script>
<script src="${asset('search.js')}" defer></script>
<script src="${asset('app.js')}" defer></script>
<script src="${asset('pet.js')}" defer></script>
<script src="${asset('chaos.js')}" defer></script>
</body>
</html>
`;
}

/* ---------- posts ---------- */
const placeholder = (p) => `<span class="thumb-ph" aria-hidden="true">${esc(p.title.charAt(0).toUpperCase())}</span>`;
const postMeta = (p) => `<time datetime="${p.date}">${fmtDate(p.date)}</time>${p.slides.length ? `<span>${plural(p.slides.length, 'slide')}</span>` : ''}<span>${p.minutes} min read</span>`;

// The card shows one finished thought instead of a clipped paragraph. The full summary is on the post and in search.
const firstSentence = (s) => s.match(/^.+?[.!?](?=\s+[A-Z0-9"'])/)?.[0] ?? s;

function cardHtml(p, { heading = 'h3' } = {}) {
  const s = seriesOf(p);
  const search = [p.title, p.tags.join(' '), s.title, p.summary].join('\n'); // read by the home filter in app.js
  const slides = p.slides.map((f) => slide(p, f));
  // Moving the pointer across a cover flips through the slides. Only offered when the small versions exist.
  const flip = slides.length > 1 && slides.every((x) => x.light) ? ` data-flip="${esc(slides.map((x) => x.small).join(' '))}"` : '';
  return `<article class="card" data-series="${esc(p.series)}" data-search="${esc(search)}" style="--accent:${s.accent}">
  <a class="card-link" href="${BASE}posts/${p.slug}/">
    <div class="thumb"${flip}>${slides[0] ? `<img src="${slides[0].small}"${slides[0].cardSet ? ` srcset="${slides[0].cardSet}" sizes="auto, (max-width: 700px) calc(100vw - 40px), 360px"` : ''} alt="" width="480" height="600" loading="lazy" decoding="async">` : placeholder(p)}</div>
    <div class="card-body">
      <p class="series-name">${esc(s.title)}</p>
      <${heading}>${esc(p.title)}</${heading}>
      <p class="sum">${esc(firstSentence(p.summary))}</p>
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
      <span class="stack">${back}<span class="stack-frame">${front ? `<img src="${front.small}"${front.cardSet ? ` srcset="${front.cardSet}" sizes="270px"` : ''} alt="" width="480" height="600" fetchpriority="high">` : placeholder(p)}</span></span>
      <span class="featured-label">Latest post</span>
      <span class="featured-title">${esc(p.title)}</span>
      <span class="featured-meta">${p.slides.length ? `${plural(p.slides.length, 'slide')} &middot; ` : ''}${p.minutes} min read &middot; ${esc(s.title)}</span>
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
  const projects = (config.projects ?? []).slice(0, 2);
  const count = (s) => posts.filter((p) => p.series === s.id).length;
  const chips = [`<button type="button" class="chip" data-filter="all" aria-pressed="true">All <span class="count">${posts.length}</span></button>`]
    .concat(series.filter(count).map((s) => `<button type="button" class="chip" data-filter="${s.id}" aria-pressed="false" style="--accent:${s.accent}">${esc(s.title)} <span class="count">${count(s)}</span></button>`)).join('\n');

  const body = `
<section class="hero">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <h1>${esc(config.tagline)}</h1>
      <div class="rule" aria-hidden="true"></div>
      <p class="lede">${esc(config.intro ?? config.description).replace(esc(author.name), (name) => `<strong>${name}</strong>`)}</p>
      <div class="actions">
        <a class="btn" href="#posts">Browse posts</a>
        <a class="btn btn-ghost" href="${BASE}skills/">Get Claude skills</a>
      </div>
      ${socialRow()}
    </div>
    ${latest ? `<div class="featured-wrap">${deck(latest)}${mascot3d('idle', 'mascot-hero')}</div>` : ''}
  </div>
</section>

<section id="posts" class="section">
  <div class="wrap">
    <div class="section-head">
      <div class="head-mascot"><h2>All posts</h2>${mascot('poses/point_down', 'mascot-thumbs')}</div>
      <div class="search">
        <label for="q" class="search-label">Filter posts by title or topic</label>
        <div class="search-field">
          ${icon.filter}
          <input id="q" type="search" placeholder="e.g. testing" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100" enterkeyhint="done">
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
      ${mascot3d('shrug', 'mascot-empty', true)}
      <p id="empty-msg">No posts match that search.</p>
      <p class="empty-tip" id="empty-tip" role="status"></p>
      <div class="actions"><button class="btn" type="button" id="deep">Search full articles</button><button class="btn btn-ghost" type="button" id="reset">Clear filters</button></div>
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
      <h2>About ${esc(author.name)}</h2>
      <p class="about-bio">${esc(author.bio)}</p>
      <div class="actions">
        <a class="btn btn-ghost" href="${esc(author.linkedin)}" ${outLink}>Connect on LinkedIn ${icon.ext}</a>
        ${author.instagram ? `<a class="btn btn-ghost" href="${esc(author.instagram)}" ${outLink}>Follow on Instagram ${icon.ext}</a>` : ''}
      </div>
    </div>
    ${projects.length ? `<div class="about-projects">
      <h3>Side projects</h3>
      <ul>
${projects.map((x) => `        <li style="--accent:${x.accent}"><a href="${BASE}projects/#${x.id}"><strong>${esc(x.title)}</strong><span>${esc(x.status)}</span><small>${esc(x.summary)}</small></a></li>`).join('\n')}
      </ul>
    </div>` : ''}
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

const slideAlt = (p, n) => `Slide ${n + 1} of ${p.slides.length}${p.slideText?.[n] ? `: ${p.slideText[n]}` : ''}`;

function viewer(p) {
  const total = p.slides.length;
  if (!total) return '';
  return `
<div class="viewer" id="slides-top">
  <div class="slides" tabindex="0" role="group" aria-roledescription="carousel" aria-label="Slides. The article covers the same points.">
${p.slides.map((f, n) => { const x = slide(p, f); return `    <figure class="slide" id="slide-${n + 1}"><img src="${x.large}"${x.srcset ? ` srcset="${x.srcset}" sizes="(max-width: 620px) calc(100vw - 40px), (max-width: 860px) 360px, 420px"` : ''} data-large="${x.large}" alt="${esc(slideAlt(p, n))}" width="1080" height="1350" ${n === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></figure>`; }).join('\n')}
  </div>
  <div class="viewer-bar">
    <p class="counter"><span data-current>1</span> of ${total}</p>
    <span class="dots" aria-hidden="true">${p.slides.map((_, n) => `<i${n === 0 ? ' class="on"' : ''}></i>`).join('')}</span>
    <button type="button" class="icon-btn" data-dir="-1" aria-label="Previous slide" aria-disabled="true">${icon.arrowL}</button>
    <button type="button" class="icon-btn" data-dir="1" aria-label="Next slide">${icon.arrowR}</button>
    <button type="button" class="icon-btn" data-expand hidden aria-label="View slides full screen" title="View slides full screen">${icon.expand}</button>
  </div>
  <p class="visually-hidden" role="status" data-say></p>
</div>`;
}

// The same story elsewhere.
function alsoOn(p) {
  const links = [['LinkedIn', p.linkedin], ['YouTube', p.youtube], ['Instagram', p.instagram]].filter(([, href]) => href);
  return links.length ? `<p class="also">Also on ${links.map(([name, href]) => `<a href="${esc(href)}" ${outLink} aria-label="This post on ${name}">${name}</a>`).join(' ')}</p>` : '';
}

// Closed on phones. On wider screens app.js opens it, and it stays beside the text and marks the current section.
function toc(p) {
  const list = p.headings.filter((h) => h.level === 2);
  if (list.length < 3) return '';
  return `<details class="toc"><summary>On this page <span class="count">${plural(list.length, 'section')}</span>${icon.chevron}</summary><ol>${list.map((h) => `<li><a href="#${h.id}">${h.html}</a></li>`).join('')}</ol>${p.slides.length ? '<a class="toc-back" href="#slides-top" hidden>Back to the slides</a>' : ''}</details>`;
}

export function postPage(p, posts) {
  const s = seriesOf(p);
  const idx = posts.indexOf(p);
  const newer = posts[idx - 1];
  const older = posts[idx + 1];
  const more = related(p, posts);
  const page = `posts/${p.slug}/`;
  const canonical = abs(page);

  const body = `
<article class="post" style="--accent:${s.accent}">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb">
      <a href="${BASE}">Home</a><span aria-hidden="true">/</span><a href="${BASE}#series">Series</a><span aria-hidden="true">/</span><a href="${BASE}series/${s.id}/">${esc(s.title)}</a>
    </nav>
    <div class="post-grid${p.slides.length ? '' : ' no-viewer'}">
      <header class="post-head">
        <h1>${esc(p.title)}</h1>
        <p class="standfirst">${esc(p.summary)}</p>
        <div class="meta big">
          ${p.draft ? '<strong>Draft, only in this preview</strong>' : ''}<span>By <a href="${BASE}#about">${esc(author.name)}</a></span><time datetime="${p.date}">${fmtDate(p.date)}</time><span>${p.minutes} min read</span>
          <button type="button" data-copy="${esc(SITE_URL ? canonical : '')}">${icon.link} <span aria-live="polite">Copy link</span></button>
          <button type="button" data-share hidden>${icon.share} Share</button>
        </div>
      </header>
      <div class="post-side">
        ${viewer(p)}
        ${alsoOn(p)}
        ${toc(p)}
      </div>
      <div class="post-main">
        <div class="prose">
${p.html}
        </div>
        ${p.tags.length ? `<ul class="tags" aria-label="Tags">${p.tags.map((t) => `<li><a href="${BASE}?q=${encodeURIComponent(t)}#posts">#${esc(t)}</a></li>`).join('')}</ul>` : ''}
        <aside class="follow" aria-label="Follow">
          <div class="follow-head"><p class="follow-title">Follow for more</p>${mascot('poses/point_down', 'mascot-follow')}</div>
          <div class="actions">
            ${author.youtube ? `<a class="btn" href="${esc(author.youtube)}" ${outLink}>${icon.play} Follow on YouTube</a>` : ''}
            ${author.instagram ? `<a class="btn btn-ghost" href="${esc(author.instagram)}" ${outLink}>Follow on Instagram ${icon.ext}</a>` : ''}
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
    <div class="grid trio">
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
// Top of every page except home and posts: title, one line of text, and a mascot standing on the line below.
const pageHead = ({ title, lede, crumbs = '', more = '', pose = '' }) => `<header class="page-head">
      ${crumbs}
      <h1>${esc(title)}</h1>
      ${pose ? mascot(pose, 'mascot-head') : ''}
      <div class="page-intro"><p class="lede">${esc(lede)}</p>${more}</div>
    </header>`;

function projectCard(pr) {
  return `<article class="project" id="${esc(pr.id)}">
      <p class="status-pill${pr.active ? ' active' : ''}"><span class="status-dot" aria-hidden="true"></span>${esc(pr.status)}</p>
      <h2>${esc(pr.title)}</h2>
      <p class="project-sum">${esc(pr.summary)}</p>
      <ul class="project-points">${pr.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <ul class="meta project-tech" aria-label="Technologies">${pr.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="project-links">${pr.links.map((l, n) => `<a class="btn${n ? ' btn-ghost' : ''}" href="${esc(l.url)}" ${outLink}>${esc(l.label)} ${icon.ext}</a>`).join('')}</div>
    </article>`;
}

export function projectsPage() {
  const list = config.projects ?? [];
  const body = `
<section class="page">
  <div class="wrap">
    ${pageHead({ title: 'Projects', lede: 'Things I have built or am building.', pose: 'laptop' })}
    <div class="project-grid">
${list.map(projectCard).join('\n')}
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

const skillsUrl = `https://github.com/${config.skillsRepo.repo}`;
const skillsDir = config.skillsRepo.repo.split('/').pop();
// A command with a copy button. The button needs JavaScript, so it stays hidden without it; the text can always be selected.
const command = (label, text) => `<div class="cmd"><div class="cmd-bar"><span>${label}</span><button type="button" data-copy-cmd hidden aria-live="polite">Copy</button></div><code>${esc(text)}</code></div>`;

function skillCard(k, i) {
  // Skill descriptions are written for the assistant: what it does, then "Use when ...". Shown as two paragraphs.
  const [, what, when] = k.description.match(/^(.*?[.!?])\s+(Use (?:it |this |this skill )?when\b.*)$/is) || [null, k.description, ''];
  return `<article class="skill" id="skill-${esc(k.id)}">
      <div class="skill-head"><span class="skill-face">${mascot(skillMascot(k, i), 'mascot-skill')}</span><h2>${esc(titleCase(k.name))}</h2></div>
      <p class="skill-sum">${esc(what)}</p>
      ${when ? `<p class="skill-when">${esc(when)}</p>` : ''}
      <div class="skill-end">${command('Install', `mkdir -p ~/.claude/skills && cp -r ${skillsDir}/skills/${k.id} ~/.claude/skills/`)}
      <a class="btn btn-ghost" href="${esc(`${skillsUrl}/tree/${config.skillsRepo.branch}/skills/${encodeURIComponent(k.id)}`)}" ${outLink}>View on GitHub ${icon.ext}</a></div>
    </article>`;
}

// Placeholder tile shown after the real skill tiles: announces the next skill is on the way.
const comingSoonTile = () => `<article class="skill skill-soon">
      ${mascot('poses/hands_open', 'mascot-skill')}
      <div><h2>New skill coming soon</h2>
      <p class="skill-sum">A new skill is in the works. Check back soon.</p></div>
    </article>`;

// The steps follow the "Install" section of the skills repo's README.
const installPanel = () => `<aside class="install" id="install" aria-labelledby="install-title">
      <h2 id="install-title">How to install</h2>
      <h3>Claude Code</h3>
      <ol>
        <li>Get the repo. You only do this once.
          ${command('Terminal', `git clone ${skillsUrl}`)}</li>
        <li>In the same folder, run the install command from the skill's tile. The skill then works in all your projects.</li>
      </ol>
      <p>Only want it in one project? Copy it to <code>&lt;your-project&gt;/.claude/skills/</code> instead. If that folder does not exist yet, create it first.</p>
      <h3>Claude app and claude.ai</h3>
      <p>Zip the skill's folder, then upload it as a skill in Settings, if your plan or organization allows custom skills.</p>
      <p><a href="${esc(skillsUrl)}#install" ${outLink}>Full guide on GitHub</a></p>
    </aside>`;

export function skillsPage(skills) {
  const more = `<p class="page-facts">${skills.length ? `<span>${plural(skills.length, 'skill')}</span>` : ''}<a href="${esc(skillsUrl)}" ${outLink}>${esc(config.skillsRepo.repo)}</a><a class="to-install" href="#install">How to install</a></p>`;
  const body = `
<section class="page">
  <div class="wrap">
    ${pageHead({ title: 'Skills', lede: 'Reusable skills I build for AI assistants like Claude. Each one is a folder: copy it and it works.', more, pose: 'poses/present_right' })}
    <div class="skills-layout">
      <div class="skill-grid">
${skills.map(skillCard).join('\n')}
${comingSoonTile()}
      </div>
      ${installPanel()}
    </div>
  </div>
</section>`;
  return layout({ title: 'Skills', description: 'AI skills I publish, one tile per skill.', path: 'skills/', body });
}

export function seriesPage(s, posts) {
  const list = posts.filter((p) => p.series === s.id);
  const others = config.series.map((o) => [o, posts.filter((p) => p.series === o.id).length]).filter(([o, n]) => o !== s && n);
  const crumbs = `<nav class="crumbs" aria-label="Breadcrumb"><a href="${BASE}">Home</a><span aria-hidden="true">/</span><a href="${BASE}#series">Series</a></nav>`;
  const body = `
<section class="page" style="--accent:${s.accent}">
  <div class="wrap">
    ${pageHead({ title: s.title, lede: s.description, crumbs, pose: 'poses/finger_up', more: list.length ? `<p class="page-facts"><span>${plural(list.length, 'post')}</span></p>` : '' })}
    ${list.length ? `<div class="grid" data-paginate>\n${list.map((p) => cardHtml(p, { heading: 'h2' })).join('\n')}\n</div>\n    <nav class="pagination" data-pager aria-label="Posts pages" hidden></nav>` : `<div class="empty empty-row">${mascot3d('shrug', 'mascot-empty')}<div><h2>No posts in this series yet</h2><p>The first one is on its way. Until then, there is more to read below.</p></div></div>
    <h2 class="nf-latest">Latest posts</h2>
    <div class="grid trio">
${posts.slice(0, 3).map((p) => cardHtml(p)).join('\n')}
    </div>`}
    <nav class="more-series" aria-label="Other series"><span>${list.length ? 'Other series' : 'Series with posts'}</span>${others.map(([o, n]) => `<a class="chip" href="${BASE}series/${o.id}/">${esc(o.title)} <span class="count">${n}</span></a>`).join('')}<a class="chip" href="${BASE}#posts">All posts <span class="count">${posts.length}</span></a></nav>
  </div>
</section>`;
  return layout({ title: s.title, description: s.description, path: `series/${s.id}/`, body, data: [crumbsLd([['Home', ''], [s.title, `series/${s.id}/`]])] });
}

export function notFoundPage(posts) {
  const more = `<div class="actions"><a class="btn" href="${BASE}#posts">Browse all posts</a><button class="btn btn-ghost" type="button" data-search-open hidden>Search the site</button></div>`;
  const body = `
<section class="page">
  <div class="wrap">
    ${pageHead({ title: 'Page not found', lede: 'This link does not lead anywhere. The page may have moved, or the address has a typo.', more, pose: 'poses/shrug_tilt' })}
    <h2 class="nf-latest">Latest posts</h2>
    <div class="grid trio">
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

// Data for the search box, matched by src/assets/search.js. Fetched only when search is opened.
// An article is stored in parts, one per heading, so a result can open at the section that matched.
const searchParts = (p) => p.html.split(/(?=<h[2-4] id=")/).map((html) => {
  const [head = '', id = ''] = html.match(/^<h[2-4] id="([^"]*)">.*?<\/h[2-4]>/) ?? [];
  return [id, plainText(head), plainText(html.slice(head.length)).replace(/<(https?:[^\s>]+)>/g, '$1')];
}).filter((x) => x[1] || x[2]);

export function searchJson(posts, skills) {
  const items = [
    ...posts.map((p) => ({ type: 'Post', title: p.title, url: `posts/${p.slug}/`, group: seriesOf(p).title, accent: seriesOf(p).accent, date: fmtDate(p.date), thumb: cover(p)?.light ? cover(p).small : '', sum: p.summary, tags: p.tags.join(' '), parts: searchParts(p) })),
    ...(config.projects ?? []).map((x) => ({ type: 'Project', title: x.title, url: `projects/#${x.id}`, group: x.status, accent: x.accent, sum: x.summary, tags: x.tags.join(' '), parts: [['', '', x.points.join('. ')]] })),
    ...skills.map((k) => ({ type: 'Claude skill', title: titleCase(k.name), url: `skills/#skill-${k.id}`, group: '', accent: '#7fa877', sum: k.description, tags: k.id, parts: [] })),
  ];
  return JSON.stringify(items);
}
