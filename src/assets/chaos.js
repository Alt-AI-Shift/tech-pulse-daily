/* Chaos Mode: playful desktop margins. Calm by default (slide scraps + a TV buddy whose
   eyes follow the cursor) with one suspicious button. Pressing it opens portals with
   throwable physics balls, summons the Flaky Test King boss, and unlocks gravity,
   reality and snack controls. Desktop only: below 1280px there is no margin to play in.
   Respects the footer's "Stop animations" (.calm) and prefers-reduced-motion by
   skipping the shake and confetti; the toys themselves stay usable. */
(() => {
  const root = document.documentElement;
  const base = document.body.dataset.base || '/';
  const wide = matchMedia('(min-width: 1280px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => reduced.matches || root.classList.contains('calm');
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };

  const ui = document.createElement('div');
  ui.className = 'chaos-ui';
  ui.innerHTML = `
    <div class="chaos-scraps" aria-hidden="true"></div>
    <div class="chaos-buddy">
      <p class="chaos-bubble" role="status">Psst. I see your cursor.<br>Whatever you do, don't press that button.</p>
      <div class="chaos-fig">
        <img src="${base}assets/mascot/poses/wave.webp" alt="" width="190">
        <span class="chaos-eyes"><span class="chaos-eye"><i></i></span><span class="chaos-eye"><i></i></span></span>
      </div>
      <button type="button" class="chaos-press" aria-pressed="false">do not press</button>
    </div>
    <div class="chaos-portal left" aria-hidden="true"></div>
    <div class="chaos-portal right" aria-hidden="true"></div>
    <div class="chaos-balls" aria-hidden="true"></div>
    <aside class="chaos-boss" hidden aria-label="Margin boss">
      <p class="chaos-kicker">☠ Margin boss</p>
      <img src="${base}assets/mascot/poses/hands_on_head.webp" alt="" width="150">
      <strong>The Flaky Test King</strong>
      <div class="chaos-hp"><i></i></div>
      <span class="chaos-hp-text"></span>
      <button type="button" class="chaos-attack">⚔ Attack with a post</button>
      <p class="chaos-boss-note">He fails on Mondays.<br>Passes when watched.</p>
    </aside>
    <div class="chaos-bar" hidden role="group" aria-label="Chaos controls">
      <button type="button" data-chaos="gravity">Gravity: down</button>
      <button type="button" data-chaos="reality">Reality: normal</button>
      <button type="button" data-chaos="snack">Feed Pulse a snack</button>
      <span class="chaos-level" aria-live="polite">CHAOS LVL 1</span>
      <button type="button" data-chaos="sound">Sound: off</button>
      <button type="button" data-chaos="calm">Calm down</button>
    </div>
    <p class="chaos-toast" role="status" hidden></p>
    <button type="button" class="chaos-bug" hidden aria-label="Golden bug, click for loot">🐛✨</button>
    <div class="chaos-roamer">
      <p class="chaos-roam-bubble" role="status" hidden></p>
      <button type="button" class="chaos-roam-btn" aria-label="Pulse the mascot. Tap him five times for chaos.">
        <video muted loop playsinline preload="none" disablepictureinpicture aria-hidden="true" tabindex="-1"></video>
      </button>
    </div>`;
  document.body.appendChild(ui);

  const $ = (s) => ui.querySelector(s);
  const bubble = $('.chaos-bubble');
  const press = $('.chaos-press');
  const boss = $('.chaos-boss');
  const bar = $('.chaos-bar');
  const toast = $('.chaos-toast');
  let toastTimer = 0;
  const say = (msg) => {
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3400);
  };

  /* Slide scraps: the reader's own archive, taped into the margins. */
  const scraps = $('.chaos-scraps');
  const cards = [...document.querySelectorAll('.card')].slice(0, 6);
  const spots = [
    { side: 'left', top: '56vh', x: 26, r: -7 }, { side: 'left', top: '76vh', x: 64, r: 5 },
    { side: 'right', top: '58vh', x: 30, r: 6 }, { side: 'right', top: '78vh', x: 70, r: -5 },
    { side: 'left', top: '38vh', x: 12, r: 4 }, { side: 'right', top: '40vh', x: 14, r: -6 },
  ];
  cards.forEach((card, i) => {
    const img = card.querySelector('.thumb img');
    const link = card.querySelector('a[href]');
    if (!img || !link || !spots[i]) return;
    const a = document.createElement('a');
    a.className = 'chaos-scrap';
    a.href = link.href;
    a.tabIndex = -1;
    a.setAttribute('aria-hidden', 'true');
    const s = spots[i];
    a.style.cssText = `${s.side}:${s.x}px;top:${s.top};--r:${s.r}deg;animation-delay:${i * 0.9}s`;
    const copy = document.createElement('img');
    copy.src = img.currentSrc || img.src;
    copy.alt = '';
    copy.loading = 'lazy';
    a.appendChild(copy);
    scraps.appendChild(a);
  });

  /* TV buddy eyes follow the cursor. */
  const pupils = [...ui.querySelectorAll('.chaos-eye i')];
  addEventListener('pointermove', (e) => {
    if (!wide.matches) return;
    const fig = $('.chaos-fig').getBoundingClientRect();
    const dx = e.clientX - (fig.left + fig.width / 2);
    const dy = e.clientY - (fig.top + fig.height * 0.3);
    const d = Math.max(1, Math.hypot(dx, dy));
    const x = (dx / d) * 5, y = (dy / d) * 4;
    pupils.forEach((p) => { p.style.transform = `translate(${x}px, ${y}px)`; });
  }, { passive: true });

  /* Physics balls: drag, throw, bounce, portal. */
  const ballBox = $('.chaos-balls');
  const faces = ['✓', '!', 'AI', '?', '★', '🐛', '▶', '✓'];
  const colours = ['#8fce7d', '#f07d2e', '#79c7b8', '#f3efe2', '#ffd166', '#e85d75', '#79c7b8', '#8fce7d'];
  let balls = [];
  let gravity = 0.16;
  let raf = 0;
  const makeBalls = () => {
    ballBox.innerHTML = '';
    balls = faces.map((face, i) => {
      const el = document.createElement('span');
      el.className = 'chaos-ball';
      const size = 40 + (i % 3) * 10;
      el.style.cssText = `width:${size}px;height:${size}px;background:${colours[i]}`;
      el.textContent = face;
      ballBox.appendChild(el);
      const b = {
        el, size,
        x: 46 + (i % 4) * 46 + (i > 3 ? innerWidth - 300 : 0),
        y: innerHeight - 320 + (i % 4) * 64,
        vx: (i % 2 ? -1 : 1) * (1 + i * 0.22),
        vy: 0, held: false, px: 0, py: 0,
      };
      el.addEventListener('pointerdown', (e) => {
        b.held = true; b.px = e.clientX; b.py = e.clientY; b.vx = 0; b.vy = 0;
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove', (e) => {
        if (!b.held) return;
        b.vx = e.clientX - b.px; b.vy = e.clientY - b.py;
        b.px = e.clientX; b.py = e.clientY;
        b.x = e.clientX - b.size / 2; b.y = e.clientY - b.size / 2;
      });
      el.addEventListener('pointerup', () => { b.held = false; });
      return b;
    });
  };
  const tick = () => {
    if (!root.classList.contains('chaos-on')) { raf = 0; return; }
    for (const b of balls) {
      if (!b.held) {
        b.vy += gravity;
        b.x += b.vx; b.y += b.vy;
        b.vx *= 0.999; b.vy *= 0.999;
        /* portals: out one side, in the other, same height and speed */
        if (b.x < -b.size * 0.6) b.x = innerWidth - b.size * 0.4;
        if (b.x > innerWidth - b.size * 0.4) b.x = -b.size * 0.6;
        if (b.y > innerHeight - b.size - 4) { b.y = innerHeight - b.size - 4; b.vy *= -0.72; b.vx *= 0.92; }
        if (b.y < 70) { b.y = 70; b.vy *= -0.72; }
      }
      b.el.style.transform = `translate(${b.x}px, ${b.y}px) rotate(${b.x * 0.4}deg)`;
    }
    raf = requestAnimationFrame(tick);
  };

  const confetti = () => {
    if (calm()) return;
    for (let i = 0; i < 56; i++) {
      const c = document.createElement('span');
      c.className = 'chaos-confetti';
      c.style.cssText = `left:${Math.random() * 100}vw;background:${colours[i % colours.length]};animation-delay:${Math.random() * 0.35}s;transform:rotate(${Math.random() * 360}deg)`;
      ui.appendChild(c);
      setTimeout(() => c.remove(), 3200);
    }
  };

  /* Boss: HP persists, defeat respawns him stronger. */
  let level = Number(store.get('tpd-chaos-level')) || 1;
  let hp = Number(store.get('tpd-chaos-hp'));
  const maxHp = () => 400 + level * 200;
  if (!hp || hp > maxHp()) hp = maxHp();
  const drawBoss = () => {
    $('.chaos-hp i').style.width = `${Math.max(0, (hp / maxHp()) * 100)}%`;
    $('.chaos-hp-text').textContent = `HP ${hp} / ${maxHp()} · Lv ${level}`;
    store.set('tpd-chaos-hp', String(hp));
    store.set('tpd-chaos-level', String(level));
  };
  $('.chaos-attack').addEventListener('click', () => {
    const crit = Math.random() < 0.22;
    const dmg = crit ? 42 + Math.floor(Math.random() * 30) : 9 + Math.floor(Math.random() * 16);
    hp -= dmg;
    boss.classList.remove('hit'); void boss.offsetWidth; boss.classList.add('hit');
    if (hp <= 0) {
      level += 1; hp = maxHp();
      say(`💥 The Flaky Test King is defeated! He respawns at Lv ${level}: It Works On My Machine.`);
      confetti();
    } else {
      say(crit ? `-${dmg} CRIT! The King is flaking under pressure.` : `-${dmg} HP. He passes when watched, so keep watching.`);
    }
    drawBoss();
  });

  const realities = ['normal', 'vaporwave', 'terminal', 'geocities'];
  let reality = 0;
  let snacks = Number(store.get('tpd-chaos-snacks')) || 0;
  const gravities = [['down', 0.16], ['up', -0.16], ['zero-g', 0]];
  let grav = 0;

  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-chaos]');
    if (!btn) return;
    const act = btn.dataset.chaos;
    if (act === 'gravity') {
      grav = (grav + 1) % gravities.length;
      gravity = gravities[grav][1];
      btn.textContent = `Gravity: ${gravities[grav][0]}`;
      say(grav === 1 ? 'Gravity flipped. The footer is the ceiling now.' : grav === 2 ? 'Zero-G. Bat the balls around.' : 'Gravity restored. Boring, but stable.');
    } else if (act === 'reality') {
      root.classList.remove(...realities.slice(1).map((r) => `chaos-${r}`));
      reality = (reality + 1) % realities.length;
      if (reality) root.classList.add(`chaos-${realities[reality]}`);
      btn.textContent = `Reality: ${realities[reality]}`;
      say(reality ? `Reality set to ${realities[reality]}. Same posts, worse decisions.` : 'Reality restored. Probably.');
    } else if (act === 'snack') {
      snacks += 1;
      store.set('tpd-chaos-snacks', String(snacks));
      bubble.innerHTML = snacks % 5 === 0
        ? `${snacks} snacks! Pulse is evolving… ✨`
        : `Nom. Snack #${snacks}. Pulse approves. 💚`;
      say(`Pulse ate snack #${snacks}. Test coverage +1%.`);
    } else if (act === 'calm') {
      setChaos(false);
    }
  });

  function setChaos(on) {
    root.classList.toggle('chaos-on', on);
    press.setAttribute('aria-pressed', String(on));
    press.textContent = on ? 'press again 😱' : 'do not press';
    boss.hidden = !on;
    bar.hidden = !on;
    if (on) {
      bubble.innerHTML = 'You pressed it.<br>The portals are open. Good luck.';
      if (!balls.length) makeBalls();
      drawBoss();
      confetti();
      if (!calm()) { root.classList.add('chaos-shake'); setTimeout(() => root.classList.remove('chaos-shake'), 650); }
      if (!raf) raf = requestAnimationFrame(tick);
      say('🌀 Chaos Mode on. Throw the balls through the portals.');
    } else {
      bubble.innerHTML = 'Psst. I see your cursor.<br>Whatever you do, don\'t press that button.';
      root.classList.remove(...realities.slice(1).map((r) => `chaos-${r}`));
      reality = 0;
      bar.querySelector('[data-chaos="reality"]').textContent = 'Reality: normal';
      resetChaos(); say('Chaos contained. The King sleeps… for now.');
    }
  }
  press.addEventListener('click', () => {
    if (!root.classList.contains('chaos-on')) setChaos(true);
    else escalate();
  });


  /* ---------- escalation: every press makes it worse ---------- */
  let chaosLevel = 1;
  let chaosTimers = [];
  let soundOn = false;
  let audio = null;
  const beep = (freq = 660, dur = 0.09) => {
    if (!soundOn) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = freq; o.type = 'square';
      g.gain.setValueAtTime(0.05, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
      o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
    } catch {}
  };
  const every = (ms, fn) => chaosTimers.push(setInterval(fn, ms));
  const parade = () => {
    if (calm()) return;
    const poses = ['wave', 'thumbs_up', 'coffee', 'peace_sign', 'present_right', 'rub_hands'];
    poses.forEach((pose, i) => {
      const img = document.createElement('img');
      img.className = 'chaos-parade';
      img.src = `${base}assets/mascot/poses/${pose}.webp`;
      img.alt = '';
      img.style.cssText = `bottom:${8 + (i % 3) * 26}px;animation-delay:${i * 0.45}s`;
      ui.appendChild(img);
      setTimeout(() => img.remove(), 9000);
    });
  };
  const bug = $('.chaos-bug');
  const spawnBug = () => {
    bug.style.left = `${8 + Math.random() * 80}vw`;
    bug.style.top = `${16 + Math.random() * 62}vh`;
    bug.hidden = false;
    setTimeout(() => { bug.hidden = true; }, 6000);
  };
  bug.addEventListener('click', () => {
    bug.hidden = true;
    hp = Math.max(1, hp - 100); drawBoss(); confetti(); beep(1180, 0.16);
    say('✨ Golden bug caught! Loot: -100 boss HP and bragging rights.');
  });
  function escalate(quiet = false) {
    if (chaosLevel >= 5) { say('MAXIMUM CHAOS. There is no level 6. Probably.'); confetti(); return; }
    chaosLevel += 1;
    root.classList.add(`chaos-l${chaosLevel}`);
    $('.chaos-level').textContent = `CHAOS LVL ${chaosLevel}`;
    beep(420 + chaosLevel * 140, 0.14);
    if (!quiet) confetti();
    if (chaosLevel === 2) {
      makeBalls(); balls.forEach((b) => { b.vx *= 1.8; b.vy -= 4; });
      say('LVL 2: cards tilt, headlines wobble, your cursor leaves test cells.');
    } else if (chaosLevel === 3) {
      say('LVL 3: the King enrages and fights back. Watch for the golden bug 🐛✨');
      every(6500, () => {
        if (calm()) return;
        hp = Math.min(maxHp(), hp + 20); drawBoss();
        boss.classList.remove('hit'); void boss.offsetWidth; boss.classList.add('hit');
        say('The King retries… and passes. +20 HP. Flaky!');
      });
      every(11000, spawnBug); setTimeout(spawnBug, 2500);
    } else if (chaosLevel === 4) {
      say('LVL 4: reality and gravity now shuffle themselves. Mascot parade incoming.');
      parade(); every(16000, parade);
      every(7500, () => bar.querySelector('[data-chaos="reality"]').click());
      every(9000, () => bar.querySelector('[data-chaos="gravity"]').click());
    } else if (chaosLevel === 5) {
      say('LVL 5: MAXIMUM CHAOS. The page sways, portals hunger, confetti rains.');
      every(7000, confetti);
    }
  }
  function resetChaos() {
    chaosTimers.forEach(clearInterval); chaosTimers = [];
    chaosLevel = 1;
    root.classList.remove('chaos-l2', 'chaos-l3', 'chaos-l4', 'chaos-l5');
    $('.chaos-level').textContent = 'CHAOS LVL 1';
    bug.hidden = true;
  }
  bar.addEventListener('click', (e) => {
    if (!e.target.closest('[data-chaos="sound"]')) return;
    soundOn = !soundOn;
    e.target.textContent = `Sound: ${soundOn ? 'on' : 'off'}`;
    beep(880, 0.12);
    say(soundOn ? '🔊 Arcade beeps on.' : 'Beeps off. Silence, mostly.');
  });
  /* cursor trail of test cells from level 2 */
  let lastTrail = 0;
  addEventListener('pointermove', (e) => {
    if (chaosLevel < 2 || calm() || performance.now() - lastTrail < 90) return;
    lastTrail = performance.now();
    const c = document.createElement('span');
    c.className = 'chaos-trail';
    c.textContent = Math.random() < 0.18 ? '!' : '✓';
    c.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;background:${Math.random() < 0.18 ? '#f07d2e' : '#8fce7d'}`;
    ui.appendChild(c);
    setTimeout(() => c.remove(), 750);
  }, { passive: true });
  /* type PASS anywhere: confetti and boss damage */
  let typed = '';
  addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, [contenteditable]')) return;
    typed = (typed + e.key.toUpperCase()).slice(-4);
    if (typed === 'PASS' && root.classList.contains('chaos-on')) {
      hp = Math.max(1, hp - 25); drawBoss(); confetti(); beep(990, 0.15);
      say('✓ PASS typed. The King takes 25 damage from sheer confidence.');
    }
  });

  /* ---------- roaming Pulse: animated mascot on every screen, every page ---------- */
  const roamer = $('.chaos-roamer');
  const roamBtn = $('.chaos-roam-btn');
  const roamVideo = roamBtn.querySelector('video');
  const roamBubble = $('.chaos-roam-bubble');
  const clips = ['idle', 'wave', 'shrug'];
  let clip = 0;
  const apple = /^Apple/.test(navigator.vendor);
  const net = navigator.connection;
  const lean = !!net?.saveData || /2g/.test(net?.effectiveType ?? '');
  const setClip = () => {
    const name = clips[clip % clips.length];
    roamVideo.poster = `${base}assets/mascot3d/${name}-poster.png`;
    if (calm() || lean) { roamVideo.removeAttribute('src'); return; }
    roamVideo.src = `${base}assets/mascot3d/${name}-loop${apple ? '.mov' : '-400.webm'}`;
    roamVideo.play().catch(() => {});
  };
  setClip();
  setInterval(() => { clip += 1; setClip(); }, 14000);
  document.addEventListener('calmchange', setClip);

  const lines = [
    'One slide at a time 📺', 'Ship it 🚀', 'That test? Flaky.',
    'Tap me five times. I dare you.', 'Coffee first. Then CI. ☕',
    'Green build, green heart 💚', 'I live in the margins now.',
  ];
  let line = 0, taps = 0, tapTimer = 0;
  const roamSay = (msg, ms = 3200) => {
    roamBubble.textContent = msg;
    roamBubble.hidden = false;
    clearTimeout(roamSay.t);
    roamSay.t = setTimeout(() => { roamBubble.hidden = true; }, ms);
  };
  setInterval(() => { if (!document.hidden) roamSay(lines[line++ % lines.length]); }, 16000);
  setTimeout(() => roamSay('Hi! I roam here now 👋'), 1800);

  /* wander the edges of the screen: bottom on phones, all around on desktop */
  let rx = 14, ry = innerHeight - 130;
  const place = () => { roamer.style.transform = `translate(${rx}px, ${ry}px)`; };
  const wander = () => {
    if (calm() || document.hidden) return;
    const size = roamer.offsetWidth || 96;
    const spots = wide.matches
      ? [[14, innerHeight - 150], [innerWidth - size - 14, innerHeight - 150],
         [14, innerHeight * 0.42], [innerWidth - size - 14, innerHeight * 0.42]]
      : [[10, innerHeight - 126], [innerWidth - size - 10, innerHeight - 126]];
    const [nx, ny] = spots[Math.floor(Math.random() * spots.length)];
    roamBtn.classList.toggle('flip', nx < rx);
    rx = nx; ry = ny; place();
  };
  place();
  setInterval(wander, 5200);
  setTimeout(wander, 2600);
  addEventListener('resize', () => { rx = Math.min(rx, innerWidth - 110); ry = innerHeight - (wide.matches ? 150 : 126); place(); });

  let lastScroll = scrollY, scrollSay = 0;
  addEventListener('scroll', () => {
    const speed = Math.abs(scrollY - lastScroll);
    lastScroll = scrollY;
    roamBtn.style.setProperty('--lean', `${Math.max(-14, Math.min(14, speed / 6))}deg`);
    if (speed > 220 && performance.now() - scrollSay > 9000) {
      scrollSay = performance.now();
      roamSay('Wheee! Scroll surfing 🏄');
    }
  }, { passive: true });

  roamBtn.addEventListener('click', () => {
    taps += 1;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => { taps = 0; }, 2600);
    roamBtn.classList.remove('spin'); void roamBtn.offsetWidth; roamBtn.classList.add('spin');
    beep(520 + taps * 90, 0.08);
    for (let i = 0; i < 5; i++) {
      const h = document.createElement('span');
      h.className = 'chaos-heart';
      h.textContent = ['💚', '⭐', '✓'][i % 3];
      h.style.cssText = `left:${rx + 20 + Math.random() * 56}px;top:${ry - 6}px;animation-delay:${i * 0.09}s`;
      ui.appendChild(h);
      setTimeout(() => h.remove(), 1900);
    }
    if (taps >= 5) {
      taps = 0;
      if (!root.classList.contains('chaos-on')) { setChaos(true); roamSay('You did this. 😱'); }
      else { escalate(); roamSay('MORE CHAOS?!'); }
    } else {
      roamSay(taps === 4 ? 'One more tap… 👀' : lines[Math.floor(Math.random() * lines.length)]);
    }
  });

  const sync = () => { ui.hidden = false; };
  wide.addEventListener('change', sync);
  sync();
  const params = new URLSearchParams(location.search);
  if (params.has('chaos')) {
    setChaos(true);
    const wanted = realities.indexOf(params.get('reality')); const lvl = Number(params.get('level')); if (lvl > 1) for (let i = 1; i < Math.min(lvl, 5); i++) escalate(true);
    if (wanted > 0) { reality = wanted; root.classList.add(`chaos-${realities[reality]}`); bar.querySelector('[data-chaos="reality"]').textContent = `Reality: ${realities[reality]}`; }
  }
})();
