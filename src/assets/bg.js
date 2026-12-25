// Background: a CI-style test grid. Random cells run and pass (green).
// Some are flaky: they fail (red), then retry and pass. Moving the pointer wakes cells nearby.
// It draws small patches 12 times a second and stops the timer when no cell is lit, because repainting the
// whole screen on every frame was by far the biggest battery cost on the page.
(() => {
  const root = document.documentElement;

  /* Rest: after half a minute without input the moving art stops, and starts again on the next touch, key or scroll.
     app.js (3D mascot), pet.js and style.css (.asleep) follow the same signal.
     The footer button "Stop animations" makes the rest last (.calm). The choice is remembered. */
  const REST = 30000;
  const KEY = 'tpd-motion';
  let restTimer = 0, lastInput = 0, calm = false;
  try { calm = localStorage.getItem(KEY) === 'off'; } catch {}
  root.classList.toggle('calm', calm);
  const rest = (on) => {
    on ||= calm;
    if (root.classList.contains('asleep') === on) return;
    root.classList.toggle('asleep', on);
    document.dispatchEvent(new Event('restchange'));
  };
  const checkRest = () => {
    const left = lastInput + REST - performance.now();
    restTimer = left > 0 ? setTimeout(checkRest, left) : 0;
    if (!restTimer) rest(true);
  };
  const awake = () => {
    lastInput = performance.now();
    if (!restTimer) checkRest();
    rest(false);
  };
  for (const type of ['pointermove', 'pointerdown', 'keydown', 'scroll', 'focus']) window.addEventListener(type, awake, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) awake(); });
  awake();

  const button = document.querySelector('[data-motion-toggle]');
  if (button && !matchMedia('(prefers-reduced-motion: reduce)').matches) { // with reduced motion nothing moves anyway
    const label = () => { button.textContent = calm ? 'Play animations' : 'Stop animations'; };
    label();
    button.hidden = false;
    button.addEventListener('click', () => {
      calm = !calm;
      try { localStorage.setItem(KEY, calm ? 'off' : 'on'); } catch {}
      label();
      root.classList.toggle('calm', calm);
      rest(false);
      document.dispatchEvent(new Event('calmchange'));
    });
  }

  const canvas = document.getElementById('bg');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  const CELL = 28;      // must match the CSS grid size
  const INSET = 4;
  const SIZE = CELL - INSET * 2;
  const FRAME = 1000 / 12;
  const GREEN = '127,168,119';
  const RED = '232,112,42';
  const cells = new Map();
  let w = 0, h = 0, timer = 0, next = 0, runEnds = 0, lastPointer = 0, scrolled = false;

  /* The grid fades out below 60% of the screen (see the mask in style.css), so the canvas ends there. */
  function resize() {
    if (w === root.clientWidth && h === window.innerHeight) return;
    w = root.clientWidth; h = window.innerHeight;
    canvas.width = w; canvas.height = Math.ceil(h * 0.6); // clears the canvas; lit cells are drawn again on the next tick
  }

  /* Same fade as the mask on the grid, worked out per cell. A mask on the canvas would cost a full-screen pass per frame. */
  function fade(cx, cy) {
    const r = Math.hypot(((cx + 0.5) * CELL - w / 2) / (0.9 * w), ((cy + 0.5) * CELL) / (0.7 * h));
    return Math.max(0, Math.min(1, (0.85 - r) / 0.65));
  }

  /* A lit cell behind text takes the grey text below the 4.5:1 contrast it needs, so cells only light in empty space. Under a picture nobody would see them. */
  const TEXT = 'h1, h2, h3, h4, p, li, a, button, label, input, blockquote, pre, table, summary, img, .site-header';
  function behindText(x, y) {
    for (const [dx, dy] of [[SIZE / 2, SIZE / 2], [0, 0], [SIZE, 0], [0, SIZE], [SIZE, SIZE]]) {
      if (document.elementFromPoint(x + dx, y + dy)?.closest(TEXT)) return true;
    }
    return false;
  }

  function spawn(cx, cy, boost, flakyChance) { // true when a cell was lit
    const key = cx + ',' + cy;
    const alpha = boost * fade(cx, cy);
    const x = cx * CELL + INSET, y = cy * CELL + INSET;
    if (alpha < 0.03 || cells.has(key) || behindText(x, y)) return false;
    cells.set(key, { x, y, t: performance.now(), dur: 1500 + Math.random() * 1500, flaky: Math.random() < flakyChance, alpha });
    return true;
  }

  function randomCell() {
    // bias toward the top of the page where the mask makes the grid visible
    const cols = Math.ceil(w / CELL), rows = Math.ceil(h / CELL);
    if (cells.size > 11) return;
    // on a phone most of the screen is text, so look a few times for a free cell
    for (let i = 0; i < 6; i++) if (spawn(Math.floor(Math.random() * cols), Math.floor(Math.pow(Math.random(), 1.6) * rows), 0.3, 0.18)) return;
  }

  /* Test runs: cells light up for about 5 seconds, then the grid is quiet for a few seconds. */
  function tick() {
    const now = performance.now();
    if (now < runEnds && Math.random() < (7 * FRAME) / 1000) randomCell();
    for (const [key, c] of cells) {
      const p = (now - c.t) / c.dur;
      ctx.clearRect(c.x, c.y, SIZE, SIZE);
      if (p >= 1 || (scrolled && behindText(c.x, c.y))) { cells.delete(key); continue; }
      ctx.fillStyle = `rgba(${c.flaky && p < 0.45 ? RED : GREEN},${(c.alpha * Math.sin(Math.PI * p)).toFixed(3)})`;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(c.x, c.y, SIZE, SIZE, 3); else ctx.rect(c.x, c.y, SIZE, SIZE);
      ctx.fill();
    }
    scrolled = false;
    if (!cells.size && now >= runEnds) { clearInterval(timer); timer = 0; }
  }
  const draw = () => { timer ||= setInterval(tick, FRAME); };

  function run() {
    runEnds = performance.now() + 4000 + Math.random() * 2000;
    draw();
    next = setTimeout(run, runEnds - performance.now() + 4000 + Math.random() * 3000);
  }

  function onPointer(e) {
    const now = performance.now();
    if (motion.matches || calm || now - lastPointer < 30) return;
    lastPointer = now;
    const cx = Math.floor(e.clientX / CELL), cy = Math.floor(e.clientY / CELL);
    for (let i = 0; i < 3; i++) {
      spawn(cx + Math.floor(Math.random() * 5) - 2, cy + Math.floor(Math.random() * 5) - 2, 0.55, 0.35);
    }
    if (cells.size) draw();
  }

  /* Off for reduced motion, a hidden tab and a resting page. Cells already lit finish their fade when the page rests. */
  function update() {
    if (motion.matches || document.hidden || root.classList.contains('asleep')) {
      clearTimeout(next); next = 0; runEnds = 0;
      if (motion.matches || document.hidden) { clearInterval(timer); timer = 0; cells.clear(); ctx.clearRect(0, 0, w, h); }
    } else if (!next) run();
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', () => { scrolled = true; }, { passive: true });
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('pointerdown', onPointer, { passive: true });
  document.addEventListener('visibilitychange', update);
  document.addEventListener('restchange', update);
  motion.addEventListener('change', update);
  update();
})();
