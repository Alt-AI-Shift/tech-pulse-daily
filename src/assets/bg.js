// Background: a CI-style test grid. Random cells run and pass (green).
// Some are flaky: they fail (red), then retry and pass. Moving the pointer wakes cells nearby.
(() => {
  const canvas = document.getElementById('bg');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  const CELL = 28;      // must match the CSS grid size
  const INSET = 4;
  const GREEN = '127,168,119';
  const RED = '232,112,42';
  const cells = new Map();
  let w = 0, h = 0, raf = 0, last = 0, lastPointer = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawn(cx, cy, boost, flakyChance) {
    const key = cx + ',' + cy;
    if (cells.has(key)) return;
    cells.set(key, { cx, cy, t: performance.now(), dur: 1500 + Math.random() * 1500, flaky: Math.random() < flakyChance, boost });
  }

  function randomCell() {
    // bias toward the top of the page where the mask makes the grid visible
    const cols = Math.ceil(w / CELL), rows = Math.ceil(h / CELL);
    const cx = Math.floor(Math.random() * cols);
    const cy = Math.floor(Math.pow(Math.random(), 1.6) * rows);
    spawn(cx, cy, 0.3, 0.18);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < 30) return; // about 30 frames a second is plenty for slow fades, and saves battery
    const dt = Math.min(now - last, 100); last = now;
    if (Math.random() < (7 * dt) / 1000) randomCell();
    ctx.clearRect(0, 0, w, h);
    for (const [key, c] of cells) {
      const p = (now - c.t) / c.dur;
      if (p >= 1) { cells.delete(key); continue; }
      const failing = c.flaky && p < 0.45;
      const alpha = c.boost * Math.sin(Math.PI * p);
      ctx.fillStyle = `rgba(${failing ? RED : GREEN},${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect
        ? ctx.roundRect(c.cx * CELL + INSET, c.cy * CELL + INSET, CELL - INSET * 2, CELL - INSET * 2, 3)
        : ctx.rect(c.cx * CELL + INSET, c.cy * CELL + INSET, CELL - INSET * 2, CELL - INSET * 2);
      ctx.fill();
    }
  }

  function onPointer(e) {
    const now = performance.now();
    if (now - lastPointer < 30) return;
    lastPointer = now;
    const cx = Math.floor(e.clientX / CELL), cy = Math.floor(e.clientY / CELL);
    for (let i = 0; i < 3; i++) {
      spawn(cx + Math.floor(Math.random() * 5) - 2, cy + Math.floor(Math.random() * 5) - 2, 0.55, 0.35);
    }
  }

  function start() {
    if (raf || motion.matches) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    cancelAnimationFrame(raf); raf = 0; cells.clear(); ctx.clearRect(0, 0, w, h);
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('pointerdown', onPointer, { passive: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  motion.addEventListener('change', () => (motion.matches ? stop() : start()));
  start();
})();
