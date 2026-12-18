/* Mascot pet: a small fixed widget on every page. Picks a random GIF from assets/pet/pets.json
   (written by build.mjs from whatever *.gif files sit in src/assets/pet/). Nothing is hardcoded here.
   The GIFs have a green-screen background, removed live with an SVG colour-matrix filter.
   The small button on the pet swaps to another random one. */
(() => {
  const script = document.currentScript;
  if (!script) return;
  const base = new URL('pet/', script.src);

  fetch(new URL('pets.json', base)).then((r) => (r.ok ? r.json() : [])).then((list) => {
    if (!Array.isArray(list) || !list.length) return;

    // Green-screen key: alpha rises with red+blue and falls with green. Works on any GIF with a green backdrop.
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    svg.innerHTML = '<filter id="pet-key" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">'
      + '<feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  3 -2.5 3 0 -0.1"/></filter>';
    document.body.appendChild(svg);

    const box = document.createElement('div');
    box.className = 'pet';
    const img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pet-swap';
    btn.textContent = '\u21bb';
    btn.setAttribute('aria-label', 'Show another mascot');
    btn.title = 'Another mascot';
    box.append(img, btn);
    document.body.appendChild(box);

    let last = -1;
    const pick = () => {
      let i = Math.floor(Math.random() * list.length);
      if (list.length > 1 && i === last) i = (i + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
      last = i;
      img.src = new URL(encodeURIComponent(list[i]), base).href;
    };
    img.addEventListener('load', () => box.classList.add('ready'));
    btn.addEventListener('click', pick);
    pick();
  }).catch(() => {});
})();
