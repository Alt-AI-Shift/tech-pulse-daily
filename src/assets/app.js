(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const make = (tag, props = {}, ...kids) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...kids.filter((k) => k != null));
    return node;
  };

  /* run once a view transition ends, including when the browser skips it */
  const after = (transition, done) => transition.finished.then(done, done);

  /* true when the text reached the clipboard; false when the browser refuses or has no clipboard */
  const copyText = async (text) => { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } };

  /* smooth scrolling starts after the first jump to #section is done, so arriving from another page does not scroll past everything */
  window.addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('glide')));

  /* mobile menu. It is not a dialog, so focus is not trapped: moving on with Tab closes it.
     So do Escape, a tap anywhere outside, and growing the window to the desktop layout. */
  const toggle = $('.nav-toggle');
  const nav = $('#site-nav');
  if (toggle && nav) {
    const header = toggle.closest('header');
    const isOpen = () => nav.classList.contains('open');
    const set = (open) => {
      nav.classList.toggle('open', open);
      if (open) nav.scrollTop = 0;
      document.documentElement.classList.toggle('menu-open', open); // dims the page and stops it scrolling
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', () => set(!isOpen()));
    /* the dimmed page is a pseudo-element of the header, so taps outside the menu land here too */
    header.addEventListener('click', (e) => { if (isOpen() && !toggle.contains(e.target) && (!nav.contains(e.target) || e.target.closest('a'))) set(false); });
    header.addEventListener('focusout', (e) => { if (isOpen() && e.relatedTarget && !nav.contains(e.relatedTarget) && e.relatedTarget !== toggle) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { set(false); toggle.focus(); } });
    matchMedia('(min-width: 861px)').addEventListener('change', () => set(false));
  }

  /* search: every post, project and skill, including article text. The index loads the first time it is opened. */
  const finder = (() => {
    const opener = $('.search-open');
    const base = document.body.dataset.base;
    let box, input, list, note, index, hits = [], sel = 0;

    const load = () => (index ??= fetch(opener.dataset.index).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { index = null; throw e; }));
    const words = (s) => s.toLowerCase().split(/[\s-]+/).filter(Boolean);
    const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    /* text with the search words marked, built from text nodes so nothing is parsed as HTML */
    const marked = (text, terms) => {
      if (!terms.length) return [text];
      return text.split(new RegExp(`(${terms.map(escRe).join('|')})`, 'gi')).map((part, i) => (i % 2 ? make('mark', { textContent: part }) : part));
    };

    /* every word must appear somewhere; a title match counts most, body text least */
    const rank = (item, terms) => {
      const fields = [[item.title, 12], [item.tags.replace(/-/g, ' '), 7], [(item.sections || []).map((s) => s[1]).join(' '), 5], [item.sum, 4], [item.group, 3], [item.text, 1]];
      let total = 0;
      for (const t of terms) {
        let best = 0;
        for (const [text, weight] of fields) {
          const at = text.toLowerCase().replace(/-/g, ' ').indexOf(t);
          if (at >= 0) best = Math.max(best, weight + (at === 0 || /\W/.test(text[at - 1]) ? weight / 2 : 0));
        }
        if (!best) return 0;
        total += best;
      }
      return total;
    };
    const describe = (item, terms) => {
      const has = (s) => terms.some((t) => s.toLowerCase().includes(t));
      if (!terms.length || has(item.title) || has(item.sum)) return { text: item.sum };
      const section = (item.sections || []).find((s) => has(s[1]));
      if (section) return { text: `Section: ${section[1]}`, hash: `#${section[0]}` };
      const at = Math.min(...terms.map((t) => item.text.toLowerCase().indexOf(t)).filter((n) => n >= 0));
      if (!Number.isFinite(at)) return { text: item.sum };
      const from = Math.max(0, item.text.lastIndexOf(' ', Math.max(0, at - 40)));
      return { text: `${from ? '…' : ''}${item.text.slice(from, at + 110).trim()}…` };
    };

    const select = (n) => {
      if (!hits.length) return;
      sel = (n + hits.length) % hits.length;
      [...list.children].forEach((li, i) => li.firstChild.setAttribute('aria-selected', String(i === sel)));
      list.children[sel].scrollIntoView({ block: 'nearest' });
      input.setAttribute('aria-activedescendant', `hit-${sel}`);
    };
    const draw = async () => {
      const value = input.value;
      const terms = words(value);
      let items;
      try { items = await load(); } catch { note.textContent = 'Search could not load. Check your connection and type again to retry.'; return; }
      if (value !== input.value) return;
      hits = terms.length ? items.map((it) => [rank(it, terms), it]).filter(([n]) => n).sort((a, b) => b[0] - a[0]).slice(0, 12).map(([, it]) => it) : items.filter((it) => it.type === 'Post').slice(0, 5);
      list.replaceChildren(...hits.map((it, i) => {
        const d = describe(it, terms);
        const a = make('a', { href: base + it.url + (d.hash || ''), tabIndex: -1 },
          it.thumb ? make('img', { src: it.thumb, alt: '', width: 44, height: 55 }) : make('span', { className: 'finder-ph', textContent: it.title[0], ariaHidden: 'true' }),
          make('span', {}, make('small', { className: 'where', textContent: [it.type, it.group, it.date].filter((x) => x && x !== 'Claude skill').join(' · ') }), make('strong', {}, ...marked(it.title, terms)), make('small', {}, ...marked(d.text.length > 150 ? d.text.slice(0, 150).replace(/\s\S*$/, '…') : d.text, terms))));
        a.id = `hit-${i}`;
        a.setAttribute('role', 'option');
        const li = make('li', {}, a);
        li.setAttribute('role', 'presentation');
        li.style.setProperty('--accent', it.accent);
        li.addEventListener('pointermove', () => { if (sel !== i) select(i); });
        return li;
      }));
      input.removeAttribute('aria-activedescendant');
      if (hits.length) select(0);
      note.textContent = !terms.length ? 'Latest posts. Type to search titles, tags and full articles.' : hits.length ? `${hits.length} ${hits.length === 1 ? 'result' : 'results'}.${matchMedia('(pointer: fine)').matches ? ' Arrow keys to move, Enter to open.' : ''}` : `Nothing matches "${value.trim()}". Try one shorter word.`;
    };
    const build = () => {
      input = make('input', { type: 'search', id: 'finder-q', placeholder: 'Search posts, projects and skills', autocomplete: 'off', spellcheck: false });
      for (const [k, v] of Object.entries({ role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'finder-list', 'aria-autocomplete': 'list', 'aria-label': 'Search posts, projects and skills', enterkeyhint: 'go' })) input.setAttribute(k, v);
      list = make('ul', { className: 'finder-list', id: 'finder-list' });
      list.setAttribute('role', 'listbox');
      list.setAttribute('aria-label', 'Results');
      note = make('p', { className: 'finder-note', textContent: 'Loading…' });
      note.setAttribute('role', 'status');
      const close = make('button', { type: 'button', textContent: 'Close' });
      const top = make('div', { className: 'finder-top' }, input, close);
      top.prepend($('svg', opener).cloneNode(true));
      box = make('dialog', { className: 'finder' }, top, list, note);
      box.setAttribute('aria-label', 'Search');
      close.addEventListener('click', () => box.close());
      box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('a')) box.close(); });
      input.addEventListener('input', draw);
      input.addEventListener('keydown', (e) => {
        /* a search box uses the first Escape to clear itself; here it should close */
        if (e.key === 'Escape') { e.preventDefault(); box.close(); }
        if (e.key === 'ArrowDown') { e.preventDefault(); select(sel + 1); }
        if (e.key === 'ArrowUp') { e.preventDefault(); select(sel - 1); }
        if (e.key === 'Enter' && hits[sel]) { e.preventDefault(); list.children[sel].firstChild.click(); }
      });
      document.body.append(box);
    };
    const open = (value = '') => {
      if (!box) build();
      if (box.open) return;
      input.value = value;
      box.showModal();
      input.focus();
      input.select();
      draw();
    };
    if (window.HTMLDialogElement) {
      $$('[data-search-open]').forEach((b) => { b.hidden = false; b.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); open(); }); });
      opener.addEventListener('pointerenter', () => load().catch(() => {}), { once: true });
      document.addEventListener('keydown', (e) => {
        const typing = e.target.closest?.('input, textarea, select, [contenteditable]');
        if ((e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey)) {
          if ($('dialog[open]')) return;
          e.preventDefault();
          open();
        }
      });
    }
    return { open };
  })();

  /* skills: copy an install command */
  $$('[data-copy-cmd]').forEach((button) => {
    const text = $('code', button.closest('.cmd')).textContent;
    button.hidden = false;
    button.addEventListener('click', async () => {
      button.textContent = await navigator.clipboard.writeText(text).then(() => 'Copied', () => 'Copy failed');
      setTimeout(() => { button.textContent = 'Copy'; }, 2000);
    });
  });

  /* pagination: 6 cards per page. Without JS every card stays visible. */
  const PAGE_SIZE = 6;
  const makePager = (el, scrollTo) => {
    let page = 1;
    let items = [];
    const draw = () => {
      const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
      page = Math.min(page, pages);
      items.forEach((c, i) => { c.hidden = Math.floor(i / PAGE_SIZE) + 1 !== page; });
      el.hidden = pages <= 1;
      if (pages <= 1) { el.innerHTML = ''; return; }
      const btn = (label, n, opts = {}) => `<button type="button" class="page-btn${opts.current ? ' current' : ''}" data-page="${n}"${opts.current ? ` aria-current="page" data-of="${pages}"` : ''}${opts.disabled ? ` aria-disabled="true"${$('#status') ? ' aria-describedby="status"' : ''} title="${opts.why}"` : ''} aria-label="${opts.aria || 'Page ' + n}">${label}</button>`;
      let html = btn('Previous', page - 1, { disabled: page === 1, aria: 'Previous page', why: 'You are on the first page' });
      for (let n = 1; n <= pages; n++) html += btn(n, n, { current: n === page });
      html += btn('Next', page + 1, { disabled: page === pages, aria: 'Next page', why: 'You are on the last page' });
      el.innerHTML = html;
      el.classList.toggle('many', pages > 3); // phones then show "2 of 5" instead of every number
    };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-page]');
      if (!b || b.getAttribute('aria-disabled') === 'true') return;
      page = Number(b.dataset.page);
      draw();
      /* the buttons were just redrawn, so focus would be lost: carry on from the first card of the new page */
      $('.card-link', items[(page - 1) * PAGE_SIZE])?.focus({ preventScroll: true });
      scrollTo?.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
    });
    return {
      set(list, reset = true) { items = list; if (reset) page = 1; draw(); },
      goto(n) { page = n; draw(); },
      current() { return page; },
      range() { const from = (page - 1) * PAGE_SIZE; return [items.length ? from + 1 : 0, Math.min(items.length, from + PAGE_SIZE)]; },
    };
  };

  /* home: search + series filter + pagination */
  const grid = $('#grid');
  if (grid) {
    const cards = $$('.card', grid);
    const chips = $$('.chip');
    const q = $('#q');
    const status = $('#status');
    const empty = $('#empty');
    const pager = makePager($('#pager'), $('#posts'));
    /* filter changes glide: each card gets its own view-transition name so survivors move to their new spot.
       Names are removed afterwards so they do not take part in page-to-page transitions. */
    const glide = (change) => {
      if (!document.startViewTransition || reduced.matches) { change(); return; }
      cards.forEach((c, i) => { c.style.viewTransitionName = `card-${i}`; });
      const t = document.startViewTransition(change);
      t.ready.catch(() => {});
      after(t, () => cards.forEach((c) => { c.style.viewTransitionName = ''; }));
    };
    let series = 'all';
    let count = cards.length;

    const showStatus = () => {
      const [from, to] = pager.range();
      status.textContent = count > PAGE_SIZE ? `Showing ${from}-${to} of ${count} posts` : `${count} ${count === 1 ? 'post' : 'posts'}`;
    };
    const emptyMsg = $('#empty-msg');
    const apply = (keepPage) => {
      const term = (q.value || '').trim().toLowerCase();
      const matched = cards.filter((c) => (series === 'all' || c.dataset.series === series) && (!term || c.dataset.search.includes(term)));
      cards.forEach((c) => { if (!matched.includes(c)) c.hidden = true; });
      count = matched.length;
      pager.set(matched);
      if (keepPage > 1) pager.goto(keepPage);
      showStatus();
      empty.hidden = count !== 0;
      $('#deep').hidden = !term;
      /* keep the filter in the address so it can be shared */
      const url = new URL(location.href);
      if (term) url.searchParams.set('q', q.value.trim()); else url.searchParams.delete('q');
      if (series !== 'all') url.searchParams.set('series', series); else url.searchParams.delete('series');
      if (url.href !== location.href) history.replaceState(history.state, '', url);
      emptyMsg.textContent = term ? `No posts match "${q.value.trim()}".` : 'No posts match that filter.';
    };
    $('#pager').addEventListener('click', showStatus);

    chips.forEach((chip) => chip.addEventListener('click', () => {
      series = chip.dataset.filter;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      glide(() => apply());
    }));
    q.addEventListener('input', () => apply());
    $('#deep').addEventListener('click', () => finder.open(q.value.trim()));
    $('#reset')?.addEventListener('click', () => {
      q.value = ''; series = 'all';
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filter === 'all')));
      glide(() => apply());
    });

    /* keep list state (filter, search, page, scroll) when the reader returns from a post */
    const KEY = 'tpd-home-state';
    let saved = null;
    try {
      const nav = performance.getEntriesByType('navigation')[0];
      if (nav && nav.type === 'back_forward') saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    } catch {}
    if (saved) {
      series = chips.some((c) => c.dataset.filter === saved.series) ? saved.series : 'all';
      q.value = saved.q || '';
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filter === series)));
      history.scrollRestoration = 'manual';
      apply(saved.page);
      requestAnimationFrame(() => window.scrollTo(0, saved.y || 0));
    } else {
      /* ?q=playwright and ?series=tech-news come from tag links and shared addresses */
      const params = new URLSearchParams(location.search);
      if (chips.some((c) => c.dataset.filter === params.get('series'))) series = params.get('series');
      q.value = params.get('q') || '';
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filter === series)));
      apply();
    }
    window.addEventListener('pagehide', () => {
      try { sessionStorage.setItem(KEY, JSON.stringify({ series, q: q.value, page: pager.current(), y: window.scrollY })); } catch {}
    });
  }

  /* series pages: pagination only */
  const sgrid = $('[data-paginate]');
  if (sgrid) {
    const pager = makePager($('[data-pager]'), sgrid.closest('section'));
    pager.set($$('.card', sgrid));
  }

  /* post: slides. The same swipe strip is used on the page and full screen.
     `at` is the slide the reader is on, or is moving to. `changed` runs when it becomes another one. */
  const strip = (track, prev, next, changed) => {
    const last = track.children.length - 1;
    const clamp = (n) => Math.max(0, Math.min(last, n));
    let at = 0;
    let width = track.clientWidth;
    let moving = false; // scrolling because go() asked for it, not because the reader swiped
    const set = (n) => {
      if (n === at) return;
      at = n;
      prev.setAttribute('aria-disabled', String(n === 0));
      next.setAttribute('aria-disabled', String(n === last));
      changed(n);
    };
    const arrived = () => Math.abs(track.scrollLeft - at * track.clientWidth) < 8;
    const go = (n, smooth = true) => {
      set(clamp(n));
      moving = !arrived();
      track.scrollTo({ left: at * track.clientWidth, behavior: smooth && !reduced.matches ? 'smooth' : 'instant' });
    };
    track.addEventListener('scroll', () => {
      if (!track.clientWidth || track.clientWidth !== width) return;
      if (moving) moving = !arrived(); else set(clamp(Math.round(track.scrollLeft / width)));
    }, { passive: true });
    for (const type of ['pointerdown', 'wheel']) track.addEventListener(type, () => { moving = false; }, { passive: true });
    /* stay on the same slide when the width changes; the scroll position alone would drift */
    new ResizeObserver(() => { if (track.clientWidth !== width) { width = track.clientWidth; go(at, false); } }).observe(track);
    prev.addEventListener('click', () => go(at - 1));
    next.addEventListener('click', () => go(at + 1));
    return { go, get at() { return at; } };
  };
  const arrowKeys = (node, slides) => node.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    slides.go(slides.at + step);
  });

  const viewer = $('.viewer');
  if (viewer) {
    const track = $('.slides', viewer);
    const images = $$('.slide img', track);
    const total = images.length;
    const dots = $$('.dots i', viewer);
    const say = $('[data-say]', viewer);
    const slides = strip(track, $('[data-dir="-1"]', viewer), $('[data-dir="1"]', viewer), (n) => {
      dots.forEach((d, i) => d.classList.toggle('on', i === n));
      $('[data-current]', viewer).textContent = String(n + 1);
      say.textContent = images[n].alt;
    });
    arrowKeys(track, slides);

    /* links like /posts/my-post/#slide-3 */
    const fromHash = () => {
      const n = Number(location.hash.match(/^#slide-(\d+)$/)?.[1]);
      if (n >= 1 && n <= total) slides.go(n - 1, false);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);

    /* pinched in: one finger should move around the slide, not swipe to the next one */
    window.visualViewport?.addEventListener('resize', () => document.documentElement.classList.toggle('zoomed', visualViewport.scale > 1.05));

    /* full screen. It has its own history step, so the back button or back swipe on a phone closes it and stays on the post. */
    const expand = $('[data-expand]', viewer);
    if (window.HTMLDialogElement) {
      let box, big;
      const build = () => {
        const button = (cls, props = {}) => make('button', { type: 'button', className: cls, ...props });
        const arrow = (d) => { const from = $(`[data-dir="${d}"]`, viewer); const b = button('icon-btn', { innerHTML: from.innerHTML }); b.setAttribute('aria-label', from.getAttribute('aria-label')); return b; };
        const [prev, next] = [arrow(-1), arrow(1)];
        const count = make('span', { textContent: `1 of ${total}` });
        const status = make('p', { className: 'visually-hidden' });
        status.setAttribute('role', 'status');
        const link = button('btn btn-ghost', { textContent: 'Copy slide link' });
        const close = button('btn', { textContent: 'Close' });
        const pictures = images.map((im) => make('img', { alt: im.alt, width: 1080, height: 1350, draggable: false }));
        const load = (n) => { for (const i of [n, n + 1, n - 1]) if (pictures[i] && !pictures[i].src) pictures[i].src = images[i].dataset.large; };
        const wide = make('div', { className: 'lightbox-slides', tabIndex: 0 }, ...pictures.map((im) => make('figure', {}, im)));
        wide.setAttribute('role', 'group');
        wide.setAttribute('aria-label', 'Slides');
        box = make('dialog', { className: 'lightbox' }, wide, make('div', { className: 'lightbox-bar' }, prev, count, next, link, close), status);
        box.setAttribute('aria-label', 'Slides, full screen');
        big = strip(wide, prev, next, (n) => {
          load(n);
          count.textContent = `${n + 1} of ${total}`;
          link.textContent = 'Copy slide link';
          status.textContent = images[n].alt;
        });
        load(0);
        arrowKeys(box, big);
        next.autofocus = true;
        link.addEventListener('click', async () => {
          const url = new URL(location.href);
          url.hash = `slide-${big.at + 1}`;
          link.textContent = await copyText(url.href) ? 'Link copied' : 'Copy failed';
        });
        close.addEventListener('click', () => box.close());
        wide.addEventListener('click', (e) => { if (e.target.tagName !== 'IMG') box.close(); });
        box.addEventListener('close', () => {
          slides.go(big.at, false);
          if (history.state?.slides) history.back();
        });
        document.body.append(box);
      };
      const open = () => {
        if (!box) build();
        if (box.open) return;
        box.showModal();
        big.go(slides.at, false);
        if (!history.state?.slides) history.pushState({ ...history.state, slides: true }, '');
      };
      if (history.state?.slides) history.replaceState(null, ''); // reloaded while full screen
      window.addEventListener('popstate', () => { if (history.state?.slides) open(); else if (box?.open) box.close(); });
      expand.hidden = false;
      expand.addEventListener('click', open);
      track.addEventListener('click', open);
      track.style.cursor = 'zoom-in';
    }
  }

  /* covers: rest the pointer on one and bars show how many slides there are; move sideways to flip through them.
     Passing over a card or heading for a click changes nothing, and a slide is only fetched when it is about to show. */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !navigator.connection?.saveData) {
    const REST = 120; // ms the pointer holds still before the bars appear
    const MOVE = 12; // px sideways before the slide changes
    $$('.thumb[data-flip]').forEach((thumb) => {
      const img = $('img', thumb);
      const list = thumb.dataset.flip.split(' ');
      let bars = null;
      let at = 0;
      let timer = 0;
      let x = 0; // pointer now
      let from = null; // where the pointer rested; null until the bars are up
      let moving = false;
      const show = (n) => {
        if (n === at) return;
        at = n;
        img.src = list[n];
        if (list[n + 1]) new Image().src = list[n + 1];
        $$('i', bars).forEach((b, i) => b.classList.toggle('on', i === n));
      };
      const start = () => {
        if (!bars) {
          bars = make('span', { className: 'flip-bars', ariaHidden: 'true' }, ...list.map((_, i) => make('i', { className: i ? '' : 'on' })));
          thumb.append(bars);
        }
        from = x;
        requestAnimationFrame(() => { if (from !== null) thumb.classList.add('flipping'); });
      };
      const stop = () => { clearTimeout(timer); from = null; moving = false; show(0); thumb.classList.remove('flipping'); };
      thumb.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        x = e.clientX;
        if (from === null) { clearTimeout(timer); timer = setTimeout(start, REST); return; }
        moving ||= Math.abs(x - from) > MOVE;
        if (!moving) return;
        const r = thumb.getBoundingClientRect();
        show(Math.max(0, Math.min(list.length - 1, Math.floor(((x - r.left) / r.width) * list.length))));
      });
      thumb.addEventListener('pointerleave', stop);
      /* back to the cover before the page changes: the post opens on slide 1, and the cover grows into it */
      thumb.addEventListener('click', stop);
    });
  }

  /* page-to-page: the tapped cover grows into the first slide, and shrinks back on return */
  if ('onpageswap' in window) {
    const inView = (node) => { const r = node.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; };
    const coverFor = (address) => {
      const slides = $('.slides');
      if (slides) return slides.scrollLeft < 4 && inView(slides) ? slides : null;
      return $$('.card-link, .featured').filter((a) => a.href === address).map((a) => $('.thumb, .stack-frame', a)).find(inView);
    };
    const run = (e, node) => {
      if (!e.viewTransition) return;
      for (const step of ['ready', 'finished', 'updateCallbackDone']) e.viewTransition[step].catch(() => {}); // skipped transitions are fine
      if (!node) return;
      node.style.viewTransitionName = 'cover';
      after(e.viewTransition, () => { node.style.viewTransitionName = ''; });
    };
    let clicked = null;
    document.addEventListener('click', (e) => { clicked = e.target.closest?.('.card-link, .featured'); }, true);
    window.addEventListener('pageswap', (e) => run(e, clicked ? $('.thumb, .stack-frame', clicked) : coverFor()));
    window.addEventListener('pagereveal', (e) => run(e, coverFor(window.navigation?.activation?.from?.url)));
  }

  /* code blocks: language label and copy button */
  $$('.prose pre').forEach((pre) => {
    const button = make('button', { type: 'button', textContent: 'Copy' });
    button.setAttribute('aria-live', 'polite');
    let timer = 0;
    button.addEventListener('click', async () => {
      clearTimeout(timer);
      button.textContent = await copyText($('code', pre).textContent) ? 'Copied' : 'Copy failed';
      timer = setTimeout(() => { button.textContent = 'Copy'; }, 2000);
    });
    const box = make('div', { className: 'code' });
    pre.replaceWith(box);
    box.append(make('div', { className: 'code-bar' }, make('span', { textContent: pre.dataset.lang || '' }), button), pre);
  });

  /* on this page: open beside the slides or the text on wider screens, closed on phones.
     It marks the section being read. On phones it closes after a jump so the section is not pushed down. */
  const toc = $('.toc');
  if (toc) {
    const roomy = matchMedia('(min-width: 621px)');
    const fit = () => { toc.open = roomy.matches; };
    fit();
    roomy.addEventListener('change', fit);
    toc.addEventListener('click', (e) => { if (e.target.closest('a') && !roomy.matches) toc.open = false; });
    const links = $$('ol a', toc);
    const heads = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
    const back = $('.toc-back', toc);
    let now = -1;
    let frame = 0;
    const mark = () => {
      frame = 0;
      const line = Math.max(100, innerHeight * .25);
      const n = heads.findLastIndex((h) => h.getBoundingClientRect().top <= line);
      if (back) back.hidden = $('.viewer').getBoundingClientRect().bottom > 64;
      if (n === now) return;
      links[now]?.removeAttribute('aria-current');
      links[n]?.setAttribute('aria-current', 'location');
      now = n;
      /* a list taller than the window scrolls by itself to keep the marked line in view */
      if (n >= 0 && toc.scrollHeight > toc.clientHeight) toc.scrollTop = links[n].offsetTop - toc.clientHeight / 2;
    };
    window.addEventListener('scroll', () => { frame ||= requestAnimationFrame(mark); }, { passive: true });
    mark();
  }

  /* 3D mascot loop: alpha codec per browser, still poster for reduced motion, paused when off-screen or tab hidden */
  const loops = $$('video[data-webm]');
  if (loops.length && !reduced.matches) {
    const safari = /^((?!chrome|chromium|android|crios|fxios).)*safari/i.test(navigator.userAgent);
    loops.forEach((v) => {
      v.src = safari ? v.dataset.mov : v.dataset.webm;
      let visible = false;
      const sync = () => { if (visible && !document.hidden) v.play().catch(() => {}); else v.pause(); };
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { threshold: 0.2 }).observe(v);
      document.addEventListener('visibilitychange', sync);
    });
  }

  /* post: copy link, or the share sheet on phones that have one (it can copy too) */
  const copy = $('[data-copy]');
  if (copy) {
    const address = () => copy.dataset.copy || location.href.split('#')[0];
    const share = $('[data-share]');
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      share.hidden = false;
      copy.hidden = true;
      share.addEventListener('click', () => navigator.share({ title: $('h1').textContent, url: address() }).catch(() => {}));
    }
    const text = $('span', copy);
    const linkIcon = $('svg', copy).outerHTML;
    const checkIcon = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    let timer = 0;
    copy.addEventListener('click', async () => {
      clearTimeout(timer);
      const done = await copyText(address());
      if (done) $('svg', copy).outerHTML = checkIcon;
      copy.classList.toggle('copied', done);
      text.textContent = done ? 'Link copied' : 'Copy failed';
      timer = setTimeout(() => {
        $('svg', copy).outerHTML = linkIcon;
        copy.classList.remove('copied');
        text.textContent = 'Copy link';
      }, 2200);
    });
  }
})();
