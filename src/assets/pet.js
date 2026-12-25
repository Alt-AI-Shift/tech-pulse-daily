/* Mascot pet: a small animated figure in the bottom right corner of every page. It picks from assets/pet/pets.json
   (written by build.mjs from whatever *.gif files sit in src/assets/pet/), so nothing is hardcoded here.
   Clips are transparent WebP made by scripts/media.mjs. A raw GIF (no WebP yet) still works: its green screen
   is removed live with an SVG colour-matrix filter.

   Where it stands: next to the page column when the side margin has room, scaled to fit. On narrower screens it
   only comes up when nothing is written underneath, and always at the end of the page, where the footer keeps a
   spot free for it (.has-pet in style.css). It never covers text or buttons.
   It swaps to another clip by itself. Clips are only downloaded when they are about to be seen.
   The footer button hides it, and the choice is remembered. */
(() => {
  const script = document.currentScript;
  if (!script) return;
  const base = new URL('pet/', script.src);
  const root = document.documentElement;
  const button = document.querySelector('[data-pet-toggle]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const still = () => reduced || root.classList.contains('calm'); // the footer's "Stop animations", see bg.js
  const net = navigator.connection;
  const lean = !!net?.saveData || /2g/.test(net?.effectiveType ?? '') || matchMedia('(prefers-reduced-data: reduce)').matches;
  const store = (area, key, value) => { try { if (value === undefined) return area().getItem(key); area().setItem(key, value); } catch {} return null; };
  const KEY = 'tpd-pet';
  const SCALE = 0.675;    // screen size of a clip pixel, so every figure has the same size
  const GAP = 12;
  const MOVE = 10000;     // time between clips, plus up to the same again at random
  const saved = store(() => localStorage, KEY);
  let off = saved ? saved === 'off' : lean; // data saver: no pet, unless the reader asked for it
  let all = null;
  let box = null, img = null, clip = null;
  let timer = 0, settle = 0, checked = 0, n = 0;

  const greenKey = () => {
    if (document.getElementById('pet-key')) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    svg.innerHTML = '<filter id="pet-key" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">'
      + '<feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  3 -2.5 3 0 -0.1"/></filter>';
    document.body.appendChild(svg);
  };

  /* Free width between the page column and the edge of the window. */
  const margin = () => root.clientWidth - (document.querySelector('main .wrap')?.getBoundingClientRect().right ?? 0) - GAP * 2;

  /* Size on screen for a clip, or null when it would not look right in the room there is. */
  const fit = (c) => {
    const room = margin();
    const most = root.clientWidth <= 900 ? 0.5 : SCALE;
    const k = room >= 40 ? Math.min(most, room / c.w) : most;
    return k < most * 0.7 || c.w * k > root.clientWidth / 2 ? null : { w: Math.round(c.w * k), h: Math.round(c.h * k) };
  };

  /* Is anything readable or clickable in the rectangle the clip would take? */
  const painted = (el) => {
    const s = getComputedStyle(el);
    return s.backgroundImage !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor) || s.borderRightStyle !== 'none';
  };
  const busy = (el, r) => {
    for (let e = el; e && e !== document.body && e !== root; e = e.parentElement) {
      if (e.matches('a, button, input, img, video, svg, pre, table') || (!e.matches('main, footer') && painted(e))) return true;
    }
    for (const node of el.childNodes) {
      if (node.nodeType !== 3 || !node.data.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const t of range.getClientRects()) if (t.right > r.left && t.left < r.right && t.bottom > r.top && t.top < r.bottom) return true;
    }
    return false;
  };
  const free = (size) => {
    const r = { right: root.clientWidth - 1, bottom: window.innerHeight };
    r.left = r.right - size.w - GAP;
    r.top = r.bottom - size.h - GAP / 2;
    const seen = new Set();
    for (let y = r.bottom - 4; y > r.top - 14; y -= 14) {
      for (let x = r.left; x <= r.right; x += Math.max(12, (r.right - r.left) / 6)) {
        const el = document.elementFromPoint(x, Math.max(y, r.top));
        // while a filter change is still gliding the browser only reports the page itself, so nobody can tell yet: look again
        if (el === root && r.bottom <= document.body.getBoundingClientRect().bottom + 1) { later(); return false; }
        if (el && !seen.has(el)) { seen.add(el); if (busy(el, r)) return false; }
      }
    }
    return true;
  };

  /* Four clips per visit is enough variety. The order is kept for the visit, so later pages reuse downloaded files. */
  const pick = () => {
    let order = null;
    try { order = JSON.parse(store(() => sessionStorage, `${KEY}-order`)); } catch {}
    if (order?.length !== all.length) {
      order = all.map((_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
      store(() => sessionStorage, `${KEY}-order`, JSON.stringify(order));
    }
    const list = order.map((i) => all[i]).filter((c) => fit(c)).slice(0, 4);
    return list[n % list.length] ?? null;
  };

  /* Shows, resizes or hides the pet for the current scroll position. */
  const place = () => {
    if (!box) return;
    checked = performance.now();
    if (!clip || !fit(clip)) clip = pick();
    const size = clip && fit(clip);
    const gif = !!clip && /\.gif$/i.test(clip.src);
    const show = !!size && !(gif && still()) && free(size); // a raw GIF cannot be held still
    if (show) {
      img.width = size.w;
      img.height = size.h;
      const src = new URL(encodeURIComponent(still() ? clip.src.replace(/\.webp$/, '-still.webp') : clip.src), base).href;
      if (img.src !== src) {
        if (gif) greenKey();
        img.classList.toggle('green', gif);
        img.src = src;
      }
    }
    box.classList.toggle('duck', !show);
  };
  const next = () => {
    timer = setTimeout(() => {
      if (!document.hidden && !root.classList.contains('asleep') && !box.classList.contains('duck')) {
        n += 1;
        store(() => sessionStorage, `${KEY}-n`, n);
        clip = null;
        place();
      }
      next();
    }, MOVE + Math.random() * MOVE);
  };

  const later = () => { clearTimeout(settle); settle = setTimeout(place, 250); };
  const onScroll = () => {
    if (!box) return;
    // leave at once when text moves underneath, come back only after the page has come to rest
    if (!box.classList.contains('duck') && performance.now() - checked > 100) {
      checked = performance.now();
      const size = clip && fit(clip);
      if (!size || !free(size)) box.classList.add('duck');
    }
    later();
  };

  const start = async () => {
    root.classList.add('has-pet');
    all ??= await fetch(new URL('pets.json', base)).then((r) => (r.ok ? r.json() : [])).catch(() => []);
    if (!all.length) { root.classList.remove('has-pet'); return; }
    if (off || box) return;
    n = Number(store(() => sessionStorage, `${KEY}-n`)) || 0;
    box = document.createElement('div');
    box.className = 'pet duck';
    img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    img.addEventListener('load', () => box?.classList.add('ready'));
    box.append(img);
    document.body.appendChild(box);
    place();
    if (!reduced && all.length > 1) next();
  };
  const stop = () => { clearTimeout(timer); clearTimeout(settle); box?.remove(); box = clip = null; root.classList.remove('has-pet'); };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', later, { passive: true });
  document.addEventListener('calmchange', place);
  new ResizeObserver(later).observe(document.body); // filters, open sections and late images move the page

  if (button) {
    const label = () => { button.textContent = off ? 'Show the mascot' : 'Hide the mascot'; };
    label();
    button.hidden = false;
    button.addEventListener('click', () => {
      off = !off;
      store(() => localStorage, KEY, off ? 'off' : 'on');
      label();
      if (off) stop(); else start();
    });
  }
  // Wait until the page itself has loaded, so the pet never competes with the article for bandwidth.
  if (!off) { if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true }); }
})();
