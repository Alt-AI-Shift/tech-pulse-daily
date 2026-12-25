/* Mascot pet: a small fixed widget on every page. Picks a random clip from assets/pet/pets.json
   (written by build.mjs from whatever *.gif files sit in src/assets/pet/). Nothing is hardcoded here.
   Clips are transparent WebP made by scripts/media.mjs. A raw GIF (no WebP yet) still works: its green screen
   is removed live with an SVG colour-matrix filter.
   It swaps to another clip by itself every few seconds, and ducks while the reader scrolls down.
   The footer button hides it, and the choice is remembered. */
(() => {
  const script = document.currentScript;
  if (!script) return;
  const base = new URL('pet/', script.src);
  const button = document.querySelector('[data-pet-toggle]');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'tpd-pet';
  let off = false;
  try { off = localStorage.getItem(KEY) === 'off'; } catch {}
  let box = null;
  let timer = 0;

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

  const start = async () => {
    const all = await fetch(new URL('pets.json', base)).then((r) => (r.ok ? r.json() : [])).catch(() => []);
    if (!Array.isArray(all) || !all.length || off || box) return;
    // Six clips per page is enough variety and keeps a long read from downloading all of them.
    const list = all.map((f) => [Math.random(), f]).sort((a, b) => a[0] - b[0]).slice(0, 6).map(([, f]) => f);

    box = document.createElement('div');
    box.className = 'pet';
    const img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    img.addEventListener('load', () => box?.classList.add('ready'));
    box.append(img);
    document.body.appendChild(box);
    place();

    let n = 0;
    const show = () => {
      const f = list[n++ % list.length];
      const gif = /\.gif$/i.test(f);
      if (gif) greenKey();
      img.classList.toggle('green', gif);
      img.src = new URL(encodeURIComponent(still && !gif ? f.replace(/\.webp$/, '-still.webp') : f), base).href;
    };
    show();
    const loop = () => { timer = setTimeout(() => { if (!document.hidden && !box.classList.contains('duck')) show(); loop(); }, 6000 + Math.random() * 6000); };
    if (!still && list.length > 1) loop();
  };
  const stop = () => { clearTimeout(timer); box?.remove(); box = null; };

  // Duck while moving down the page, return on scroll up, at the top and at the end.
  // On a post it would stand on the text, so there it only shows at the end or in a wide side margin.
  const wide = matchMedia('(min-width: 1640px)');
  const article = !!document.querySelector('article.post');
  let y = window.scrollY;
  let down = false;
  const place = () => {
    const now = window.scrollY;
    if (Math.abs(now - y) >= 8) { down = now > y; y = now; }
    const end = now + window.innerHeight > document.documentElement.scrollHeight - 160;
    box?.classList.toggle('duck', !end && !(article && wide.matches) && (article || (down && now > 80)));
  };
  window.addEventListener('scroll', place, { passive: true });
  wide.addEventListener('change', place);

  if (button) {
    const label = () => { button.textContent = off ? 'Show the mascot' : 'Hide the mascot'; };
    label();
    button.hidden = false;
    button.addEventListener('click', () => {
      off = !off;
      try { localStorage.setItem(KEY, off ? 'off' : 'on'); } catch {}
      label();
      if (off) stop(); else start();
    });
  }
  // Wait until the page itself has loaded, so the pet never competes with the article for bandwidth.
  if (!off) { if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true }); }
})();
