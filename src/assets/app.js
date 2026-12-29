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

  /* smooth scrolling starts only once the page has settled: arriving at #section or coming Back jumps straight there */
  window.addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('glide'), 300));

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

  /* search: every post, project and skill, including article text. The index loads the first time it is opened.
     Matching is in search.js; this part is the dialog. */
  const finder = window.tpdSearch && (() => {
    const { make: makeIndex, mark } = window.tpdSearch;
    const opener = $('.search-open');
    const base = document.body.dataset.base;
    const LIMIT = 12;
    let box, input, list, note, topics, said, index, hits = [], sel = 0, sayTimer = 0;

    const load = () => (index ??= fetch(opener.dataset.index).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((items) => ({ items, ...makeIndex(items) })).catch((e) => { index = null; throw e; }));
    /* text with the search words marked, built from text nodes so nothing is parsed as HTML */
    const marked = (text, terms) => mark(text, terms).map(([piece, hit]) => (hit ? make('mark', { textContent: piece }) : piece));
    const short = (text) => { const t = text.trim(); return t.length > 40 ? `${t.slice(0, 40)}…` : t; };
    /* what a screen reader hears: once, after typing stops */
    const say = (text) => { clearTimeout(sayTimer); sayTimer = setTimeout(() => { said.textContent = text; }, 700); };

    const select = (n, byKey) => {
      if (!hits.length) return;
      sel = (n + hits.length) % hits.length;
      [...list.children].forEach((li, i) => li.firstChild.setAttribute('aria-selected', String(i === sel)));
      if (!byKey) return;
      list.children[sel].scrollIntoView({ block: 'nearest' });
      input.setAttribute('aria-activedescendant', `hit-${sel}`);
    };
    const row = (it, i, about, terms) => {
      const post = it.type === 'Post';
      const a = make('a', { id: `hit-${i}`, href: base + it.url + (about.id ? `#${about.id}` : ''), tabIndex: -1 },
        it.thumb ? make('img', { src: it.thumb, alt: '', width: 44, height: 55 }) : make('span', { className: 'finder-ph', textContent: it.title[0], ariaHidden: 'true' }),
        make('span', {},
          make('small', { className: 'where' }, ...marked([post ? '' : it.type, it.group, it.date].filter(Boolean).join(' · '), terms)),
          make('strong', {}, ...marked(it.title, terms)),
          make('span', { id: `hit-${i}-text` },
            about.heading ? make('small', { className: 'finder-part' }, ...marked(about.heading, terms)) : null,
            make('small', { className: 'finder-text' }, ...marked(about.text, terms)))));
      a.setAttribute('role', 'option');
      a.setAttribute('aria-label', [it.title, it.type, it.group, it.date].filter(Boolean).join(', '));
      a.setAttribute('aria-describedby', `hit-${i}-text`);
      const li = make('li', {}, a);
      li.setAttribute('role', 'presentation');
      li.style.setProperty('--accent', it.accent);
      li.addEventListener('pointermove', () => { if (sel !== i) select(i); });
      return li;
    };
    const draw = async (at = 0) => {
      const value = input.value;
      let ready;
      try { ready = await load(); } catch {
        const again = make('button', { type: 'button', textContent: 'Try again' });
        again.addEventListener('click', () => { note.textContent = 'Loading…'; input.focus(); draw(); });
        note.replaceChildren('Search could not load. Check your connection. ', again);
        say('Search could not load. Check your connection.');
        return;
      }
      if (value !== input.value) return;
      if (!topics.childElementCount) fillTopics(ready);
      const asked = value.trim();
      const found = asked ? ready.find(value) : { hits: ready.items.filter((it) => it.type === 'Post').slice(0, 5), terms: [] };
      const total = found.hits.length;
      hits = found.hits.slice(0, LIMIT);
      list.replaceChildren(...hits.map((it, i) => row(it, i, ready.about(it, found.terms), found.terms)));
      list.scrollTop = 0;
      input.removeAttribute('aria-activedescendant');
      input.setAttribute('aria-expanded', String(total > 0));
      const results = total > LIMIT ? `Top ${LIMIT} of ${total} results` : `${total} ${total === 1 ? 'result' : 'results'}`;
      note.textContent = !asked ? 'Latest posts'
        : !total ? `Nothing matches “${short(value)}”. Check the spelling or try one of these:`
        : found.partial ? 'Nothing has all of these words. Closest matches:'
        : found.fixed ? `Nothing matches “${short(value)}”. Showing ${results.replace(/^Top/, 'the top')} for “${found.fixed}”.`
        : results;
      topics.hidden = total > 0;
      say(asked ? note.textContent + (total ? `. Enter opens ${hits[0].title}` : '') : '');
      select(at < hits.length ? at : 0, at > 0);
    };
    const search = (text) => { input.value = text; input.focus(); draw(); };
    /* the tags used most, offered when nothing matches */
    const fillTopics = ({ items }) => {
      const uses = new Map();
      for (const it of items) if (it.type === 'Post') for (const t of it.tags.split(' ').filter(Boolean)) uses.set(t, (uses.get(t) ?? 0) + 1);
      const top = [...uses].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t]) => t.replace(/-/g, ' '));
      topics.append(...top.map((t) => { const b = make('button', { type: 'button', className: 'chip', textContent: t }); b.addEventListener('click', () => search(t)); return b; }));
    };
    const build = () => {
      input = make('input', { type: 'search', id: 'finder-q', placeholder: 'Search the site', autocomplete: 'off', spellcheck: false, maxLength: 100 });
      for (const [k, v] of Object.entries({ role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'finder-list', 'aria-autocomplete': 'list', 'aria-label': 'Search posts, projects and skills', autocapitalize: 'off', enterkeyhint: 'go' })) input.setAttribute(k, v);
      list = make('ul', { className: 'finder-list', id: 'finder-list', tabIndex: -1 });
      list.setAttribute('role', 'listbox');
      list.setAttribute('aria-label', 'Results');
      note = make('p', { className: 'finder-note', textContent: 'Loading…' });
      topics = make('div', { className: 'chips finder-topics', hidden: true });
      topics.setAttribute('role', 'group');
      topics.setAttribute('aria-label', 'Popular topics');
      said = make('p', { className: 'visually-hidden' });
      said.setAttribute('role', 'status');
      const close = make('button', { type: 'button', textContent: 'Close' });
      const top = make('div', { className: 'finder-top' }, input, close);
      top.prepend($('svg', opener).cloneNode(true));
      const keys = make('p', { className: 'finder-keys', ariaHidden: 'true', innerHTML: '<kbd>↑</kbd><kbd>↓</kbd> move <kbd>Enter</kbd> open <kbd>Esc</kbd> close' });
      box = make('dialog', { className: 'finder' }, top, note, topics, list, keys, said);
      box.setAttribute('aria-label', 'Search');
      close.addEventListener('click', () => box.close());
      box.addEventListener('close', () => { clearTimeout(sayTimer); said.textContent = ''; });
      /* a tap outside closes it, but not a text selection that was dragged out of the box */
      let outside = false;
      box.addEventListener('pointerdown', (e) => { outside = e.target === box; });
      box.addEventListener('click', (e) => { if (outside && e.target === box) box.close(); });
      list.addEventListener('click', (e) => {
        const a = e.target.closest('a');
        if (!a) return;
        /* a result opened in a new tab: stay here, ready for the next one */
        if (e.ctrlKey || e.metaKey || e.shiftKey) { input.focus(); return; }
        box.close();
        /* remember the search in this history entry, so Back returns to the results */
        if (a.pathname !== location.pathname) try { history.replaceState({ ...history.state, find: { q: input.value, at: sel } }, ''); } catch {}
      });
      list.addEventListener('auxclick', () => input.focus());
      input.addEventListener('input', () => draw());
      input.addEventListener('keydown', (e) => {
        /* Enter and Escape belong to the input method while it is composing. Safari reports that as key code 229. */
        if (e.isComposing || e.keyCode === 229) return;
        /* a search box uses the first Escape to clear itself; here it should close */
        if (e.key === 'Escape') { e.preventDefault(); box.close(); }
        if (e.key === 'ArrowDown') { e.preventDefault(); select(sel + 1, true); }
        if (e.key === 'ArrowUp') { e.preventDefault(); select(sel - 1, true); }
        if (e.key === 'Enter' && hits[sel]) { e.preventDefault(); list.children[sel].firstChild.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey })); }
      });
      document.body.append(box);
    };
    const open = (value = '', at = 0) => {
      if (!box) build();
      if (box.open) return;
      input.value = value;
      box.showModal();
      input.focus();
      input.select();
      draw(at);
    };
    /* Back from a result: show the search again, once */
    const reopen = () => {
      const last = history.state?.find;
      if (!last) return;
      try { history.replaceState({ ...history.state, find: undefined }, ''); } catch {}
      open(last.q, last.at);
    };
    if (window.HTMLDialogElement) {
      $$('[data-search-open]').forEach((b) => {
        b.hidden = false;
        b.setAttribute('aria-haspopup', 'dialog');
        b.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); open(); });
        /* a link without JavaScript, a button with it */
        if (b.matches('a')) {
          b.setAttribute('role', 'button');
          b.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); open(); } });
        }
      });
      opener.addEventListener('pointerenter', () => load().catch(() => {}), { once: true });
      document.addEventListener('keydown', (e) => {
        /* browsers send key events without a key when they fill in a form */
        if (!e.key || e.isComposing || e.altKey) return;
        const typing = e.target.closest?.('input, textarea, select, [contenteditable]');
        const combo = e.metaKey || e.ctrlKey;
        if ((e.key.toLowerCase() === 'k' && combo && !e.shiftKey) || (e.key === '/' && !typing && !combo)) {
          if ($('dialog[open]')) return;
          e.preventDefault();
          open();
        }
      });
      reopen();
      window.addEventListener('pageshow', (e) => { if (e.persisted) reopen(); });
    }
    /* how many results the full search has and the word it would correct to, for the home filter */
    const look = (text) => load().then((ready) => { const r = ready.find(text); return { total: r.hits.length, fixed: r.fixed, partial: r.partial }; });
    return { open, look };
  })();

  /* skills: copy an install command */
  $$('[data-copy-cmd]').forEach((button) => {
    const text = $('code', button.closest('.cmd')).textContent;
    button.hidden = false;
    button.addEventListener('click', async () => {
      button.textContent = await copyText(text) ? 'Copied' : 'Copy failed';
      setTimeout(() => { button.textContent = 'Copy'; }, 2000);
    });
  });

  /* pagination: 12 cards per page, so the whole archive fits on one page for now. Without JS every card stays visible. */
  const PAGE_SIZE = 12;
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
    /* same matching as the search dialog, on the title, tags, series and summary of each card. It does not guess at typos:
       cards hold few words, so "slack", which is only in an article, would turn into "stack". The full search is asked instead. */
    const index = window.tpdSearch?.make(cards.map((card) => { const [title, tags, group, sum] = card.dataset.search.split('\n'); return { card, title, tags, group, sum }; }));
    if (!index) q.closest('.search').hidden = true; // search.js did not load

    const showStatus = () => {
      const [from, to] = pager.range();
      const text = count > PAGE_SIZE ? `Showing ${from}-${to} of ${count} posts` : `${count} ${count === 1 ? 'post' : 'posts'}`;
      if (status.textContent !== text) status.textContent = text; // the same text again would be read out again
    };
    const emptyMsg = $('#empty-msg');
    const emptyTip = $('#empty-tip');
    const deep = $('#deep');
    /* keep the filter in the address so it can be shared, and the page number with this history entry.
       Typing waits for a pause: Safari refuses more than 100 changes in 30 seconds. */
    let saveTimer = 0;
    const save = () => {
      clearTimeout(saveTimer);
      saveTimer = 0;
      const url = new URL(location.href);
      const term = q.value.trim();
      if (term) url.searchParams.set('q', term); else url.searchParams.delete('q');
      if (series !== 'all') url.searchParams.set('series', series); else url.searchParams.delete('series');
      try { history.replaceState({ ...history.state, page: pager.current() }, '', url); } catch {}
    };
    /* nothing in the titles and topics: say whether the full search has it */
    let lookTimer = 0;
    let meant = ''; // a correction that would give posts
    let elsewhere = 0; // posts that match the text but sit in another series
    const lookDeeper = (term) => {
      clearTimeout(lookTimer);
      meant = '';
      deep.hidden = !term;
      deep.textContent = 'Search full articles';
      emptyTip.textContent = term ? 'This box looks at titles, topics and summaries. The full search also reads the articles.' : '';
      if (!term) return;
      lookTimer = setTimeout(() => finder.look(term).then(({ total: n, fixed, partial }) => {
        if (q.value.trim() !== term || empty.hidden) return;
        const better = fixed ? index.find(fixed, { guess: false, every: true }) : null;
        if (better?.hits.length) {
          meant = fixed;
          deep.textContent = `Show posts on “${fixed}”`;
          emptyTip.textContent = `Did you mean “${fixed}”?`;
          return;
        }
        deep.hidden = !n;
        deep.textContent = partial ? 'Show closest matches' : `Show ${n} ${n === 1 ? 'result' : 'results'}`;
        emptyTip.textContent = partial ? 'No article has all of these words, but some come close.' : n ? `The full search found it in ${n === 1 ? 'one other place' : `${n} other places`}.` : 'The full search has nothing either. Check the spelling or try one word.';
      }).catch(() => {}), 300);
    };
    const apply = (toPage = 1) => {
      const term = index ? q.value.trim() : '';
      const found = term ? index.find(term, { guess: false, every: true }) : null;
      const hit = new Set(found ? found.hits.map((x) => x.card) : []);
      const byText = term ? cards.filter((c) => hit.has(c)) : cards;
      const matched = byText.filter((c) => series === 'all' || c.dataset.series === series);
      cards.forEach((c) => { if (!matched.includes(c)) c.hidden = true; });
      /* the numbers on the chips follow the text filter */
      chips.forEach((chip) => {
        const f = chip.dataset.filter;
        chip.setAttribute('aria-pressed', String(f === series));
        $('.count', chip).textContent = f === 'all' ? byText.length : byText.filter((c) => c.dataset.series === f).length;
      });
      count = matched.length;
      pager.set(matched);
      if (toPage > 1) pager.goto(toPage);
      showStatus();
      empty.hidden = count !== 0;
      if (count) { clearTimeout(lookTimer); return; }
      const name = series === 'all' ? '' : ` in ${$(`.chip[data-filter="${series}"]`).firstChild.textContent.trim()}`;
      emptyMsg.textContent = term ? `No post title or topic${name} matches “${term.length > 40 ? `${term.slice(0, 40)}…` : term}”.` : `No posts${name} yet.`;
      elsewhere = byText.length;
      $('#reset').textContent = elsewhere ? 'Show all series' : 'Clear filters';
      if (!elsewhere) { lookDeeper(term); return; }
      clearTimeout(lookTimer);
      deep.hidden = true;
      emptyTip.textContent = `${elsewhere} ${elsewhere === 1 ? 'post' : 'posts'} in other series ${elsewhere === 1 ? 'does' : 'do'}.`;
    };
    $('#pager').addEventListener('click', () => { showStatus(); save(); });

    chips.forEach((chip) => chip.addEventListener('click', () => {
      series = chip.dataset.filter;
      glide(() => { apply(); save(); });
    }));
    q.addEventListener('input', () => { apply(); clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); });
    q.addEventListener('change', save); // leaving the field, for example to follow a link
    /* the list is already up to date: on a phone, Enter puts the keyboard away */
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing && matchMedia('(pointer: coarse)').matches) q.blur(); });
    deep.addEventListener('click', () => {
      if (!meant) { finder.open(q.value.trim()); return; }
      q.value = meant;
      apply();
      save();
      q.focus({ preventScroll: true });
    });
    $('#reset').addEventListener('click', () => {
      if (!elsewhere) q.value = '';
      series = 'all';
      glide(() => { apply(); save(); });
      /* the button that had focus is gone now, so carry on from the filters */
      chips[0].focus({ preventScroll: true });
      $('#posts').scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
    });

    /* The address holds the filter (?q=playwright, ?series=tech-news) and the history entry holds the page number,
       so Back, Forward, reload and shared links each show the list they belong to. The browser restores the scroll. */
    const restore = () => {
      clearTimeout(saveTimer);
      const params = new URLSearchParams(location.search);
      series = chips.some((c) => c.dataset.filter === params.get('series')) ? params.get('series') : 'all';
      q.value = params.get('q') || '';
      apply(history.state?.page);
    };
    restore();
    save();
    /* an entry without a page number is a new one, made by following a link to a section of this page */
    window.addEventListener('popstate', () => { if (history.state?.page) restore(); else save(); });
    window.addEventListener('pageshow', (e) => { if (e.persisted) restore(); });
    window.addEventListener('pagehide', () => { if (saveTimer) save(); });
  }

  /* series pages: pagination only */
  const sgrid = $('[data-paginate]');
  if (sgrid) {
    const nav = $('[data-pager]');
    const pager = makePager(nav, sgrid.closest('section'));
    pager.set($$('.card', sgrid));
    /* the page number stays with this history entry, so Back returns to it */
    if (history.state?.page > 1) pager.goto(history.state.page);
    nav.addEventListener('click', () => { try { history.replaceState({ ...history.state, page: pager.current() }, ''); } catch {} });
  }

  /* post: slides. The same swipe strip is used on the page and full screen.
     `at` is the slide the reader is on, or is moving to. `changed` runs when it becomes another one. */
  const strip = (track, prev, next, changed) => {
    const last = track.children.length - 1;
    const clamp = (n) => Math.max(0, Math.min(last, n));
    let at = 0;
    let width = track.clientWidth;
    let moving = false; // scrolling because go() asked for it, not because the reader swiped
    const ends = () => {
      prev.setAttribute('aria-disabled', String(at === 0));
      next.setAttribute('aria-disabled', String(at === last));
    };
    const set = (n) => {
      if (n === at) return;
      at = n;
      ends();
      changed(n);
    };
    ends();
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
        /* detail > 1: the second half of the double click that opened it */
        wide.addEventListener('click', (e) => { if (e.target.tagName !== 'IMG' && e.detail < 2) box.close(); });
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
      if (history.state?.slides) open(); // reloaded while full screen
      window.addEventListener('popstate', () => { if (!history.state?.slides) { if (box?.open) box.close(); } else if (!$('dialog[open]')) open(); });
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
      const list = thumb.dataset.flip.split(' ').map((u) => (devicePixelRatio > 1 ? u.replace(/\/s\/([^/]+\.webp)$/, '/m/$1') : u)); // the size the cover itself has
      const { srcset } = img;
      let bars = null;
      let at = 0;
      let timer = 0;
      let x = 0; // pointer now
      let from = null; // where the pointer rested; null until the bars are up
      let moving = false;
      const show = (n) => {
        if (n === at) return;
        at = n;
        if (srcset) img.srcset = n ? '' : srcset; // an empty srcset lets src decide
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

  /* moving art only runs in view and while someone is there (bg.js sends restchange after a while without input) */
  const resting = () => document.hidden || document.documentElement.classList.contains('asleep');
  const cutouts = $$('.mascot');
  if (cutouts.length && !reduced.matches) {
    const seen = new IntersectionObserver((list) => list.forEach((e) => e.target.classList.toggle('seen', e.isIntersecting)));
    cutouts.forEach((m) => seen.observe(m));
    document.documentElement.classList.add('js-seen');
  }

  /* 3D mascot loop: the poster stays for reduced motion, data saver and slow connections */
  const loops = $$('video[data-webm]');
  const net = navigator.connection;
  const lean = !!net?.saveData || /2g/.test(net?.effectiveType ?? '') || matchMedia('(prefers-reduced-data: reduce)').matches;
  /* Every browser on Apple's engine needs the HEVC file: it plays the WebM without transparency, on a black box.
     That includes Chrome on iPhone and the LinkedIn and Instagram in-app browsers, whose user agents do not say Safari. */
  const apple = /^Apple/.test(navigator.vendor);
  loops.forEach((v) => {
    const file = apple ? v.dataset.mov : v.dataset.webm;
    const type = apple ? 'video/mp4; codecs="hvc1"' : 'video/webm; codecs="vp9"';
    const plays = !reduced.matches && !lean && v.canPlayType(type);
    let visible = false;
    const sync = () => {
      if (visible && v.dataset.poster) { v.poster = v.dataset.poster; delete v.dataset.poster; }
      if (!plays) return;
      if (visible && !resting() && document.readyState === 'complete') { if (!v.src) v.src = file; v.play().catch(() => {}); } else v.pause();
    };
    new IntersectionObserver((list) => { visible = list.at(-1).isIntersecting; sync(); }, { threshold: 0.2 }).observe(v);
    document.addEventListener('visibilitychange', sync);
    document.addEventListener('restchange', sync);
    window.addEventListener('load', sync);
  });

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
