/* Matching for the search dialog and the home filter. No page access here, so tests/search.test.mjs can run it in Node.
   make(items) reads items like { title, tags, group, type, sum, parts: [[id, heading, text], ...] } and returns:
     find(query, { guess, every }) { hits, terms, fixed, partial }
     about(item, terms)     the part of the item to show under its title
   mark(text, terms)        [[piece, isMatch], ...] */
globalThis.tpdSearch = (() => {
  /* lower case without accents. Every character stays in its place, so positions also fit the original text. */
  const fold = (s) => s.replace(/[^\x00-\x7f]/g, (c) => (/[\u2018\u2019]/.test(c) ? "'" : c.normalize('NFD')[0].toLowerCase()[0])).toLowerCase();
  const isWord = (c) => c !== undefined && /[\p{L}\p{N}]/u.test(c);
  const wordsOf = (low) => low.match(/[\p{L}\p{N}]+/gu) ?? [];
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const SMALL = new Set('a an and are as at be because but by can did do does for from has have how i if in is it its just me much my of on or really should so that the there this to vs was we were what when where which who why will with you your'.split(' '));
  const ALIAS = { e2e: ['end', 'to', 'end'], js: ['javascript'] };
  const WEIGHT = { title: 12, tags: 7, heads: 5, sum: 4, group: 3, text: 1 };
  const CLOSE = 0.5; // an item without some of the words is shown when it scores at least this share of the best one

  /* other endings of the same word: agents/agent, libraries/library, upscaling/upscaler */
  const endings = (w) => {
    const out = [];
    if (/[^aeiou]ies$/.test(w)) out.push([`${w.slice(0, -3)}y`, 0.9]);
    else if (/(ss|x|z|ch|sh)es$/.test(w)) out.push([w.slice(0, -2), 0.9]);
    else if (/[^sui]s$/.test(w) && w.length > 3 && w !== 'news') out.push([w.slice(0, -1), 0.9]);
    if (/[^aeiou]y$/.test(w)) out.push([`${w.slice(0, -1)}ies`, 0.9]);
    const root = w.replace(/(ing|ed|ers?)$/, '');
    if (root !== w && root.length >= 4) out.push([root, 0.5, root.length === 4]); // working: "work", but not "workflow"
    return out;
  };

  /* a term is one word, or words that must stand next to each other: "self-healing" also finds "self healing" */
  const makeTerm = (words) => {
    const last = words.at(-1);
    const forms = [[last, 1], ...endings(last)];
    if (words.length === 1 && ALIAS[last]) forms.push([ALIAS[last], 0.9]);
    return {
      words,
      size: words.join('').length,
      forms: forms.map(([form, q, whole]) => {
        const all = Array.isArray(form) ? form : [...words.slice(0, -1), form];
        return { re: new RegExp(all.map(escRe).join('[^a-z0-9.,;:!?\\n]{0,2}'), 'g'), q, whole, size: all.join('').length };
      }),
    };
  };

  const splitQuery = (query) => fold(query.normalize('NFC').slice(0, 200)).split(/\s+/)
    .map((w) => w.replace(/^#(?=[a-z])/, '').replace(/'s?$/, '').split(/[-_/\u2010-\u2015]+/).map((x) => x.replace(/^[^\p{L}\p{N}$#]+|[^\p{L}\p{N}#+%]+$/gu, '')).filter((x) => isWord(x[0]) || isWord(x[1])))
    .filter((w) => w.length).slice(0, 10);

  /* every place a term matches in a text, as [start, end, quality] */
  const places = (text, low, term, short) => {
    const out = [];
    for (const { re, q, size, whole } of term.forms) {
      for (const m of low.matchAll(re)) {
        const end = m.index + m[0].length;
        /* a word can also start at a capital inside a name: "hub" in GitHub */
        const starts = !isWord(low[m.index - 1]) || !isWord(low[m.index]) || (/[a-z]/.test(text[m.index - 1]) && /[A-Z]/.test(text[m.index]));
        const ends = !isWord(low[end]) || !isWord(low[end - 1]);
        if (whole ? !(starts && ends) : starts ? !ends && size < 3 && !short : size < 5) continue;
        if (out.some(([a, b]) => m.index < b && end > a)) continue;
        out.push([m.index, end, q * (starts ? (ends ? 1 : 0.8) : 0.4)]);
      }
    }
    return out;
  };

  const mark = (text, terms) => {
    const low = fold(text);
    const all = terms.flatMap((t) => places(text, low, t, t.size > 1)).sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    const out = [];
    let at = 0;
    for (const [from, to] of all) {
      if (from < at) continue;
      if (from > at) out.push([text.slice(at, from), false]);
      out.push([text.slice(from, to), true]);
      at = to;
    }
    if (at < text.length || !out.length) out.push([text.slice(at), false]);
    return out;
  };

  /* about 150 characters around the place with the most search words, cut between words */
  const excerpt = (text, terms, max = 150) => {
    if (text.length <= max) return text;
    const low = fold(text);
    const all = terms.flatMap((t, n) => places(text, low, t, false).map(([from]) => [from, n]));
    let best = 0, most = 0;
    for (const [from] of all) {
      const seen = new Set(all.filter(([p]) => p >= from && p < from + max - 50).map(([, n]) => n)).size;
      if (seen > most || (seen === most && from < best)) { best = from; most = seen; }
    }
    let from = 0;
    if (best > 60) {
      const before = text.slice(best - 60, best);
      const sentence = Math.max(before.lastIndexOf('. '), before.lastIndexOf('? '), before.lastIndexOf('! '));
      from = sentence >= 0 ? best - 58 + sentence : best - 40 + text.slice(best - 40, best).indexOf(' ') + 1;
      /* near the end there is little left to show, so start earlier */
      if (text.length - from < max * 0.6) from = text.indexOf(' ', text.length - max) + 1;
    }
    let to = from + max;
    if (to >= text.length) to = text.length;
    else to = Math.max(text.lastIndexOf(' ', to), from + 1);
    const cut = text.slice(from, to).trim();
    return (from && !/[.?!] $/.test(text.slice(from - 2, from)) ? '\u2026' : '') + (to < text.length ? `${cut.replace(/[\s.,;:!?(-]+$/, '')}\u2026` : cut);
  };

  /* letters to add, drop, change or swap to get from a to b */
  const distance = (a, b) => {
    let two = [], one = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++) {
        row[j] = Math.min(one[j] + 1, row[j - 1] + 1, one[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], two[j - 2] + 1);
      }
      [two, one] = [one, row];
    }
    return one[b.length];
  };

  const make = (items) => {
    const docs = items.map((item) => {
      const parts = item.parts ?? [];
      const text = {
        title: item.title ?? '', tags: item.tags ?? '', heads: parts.map((p) => p[1]).join('\n'), sum: item.sum ?? '',
        group: [item.type, item.group].filter(Boolean).join('\n'), text: parts.map((p) => p[2]).join('\n'),
      };
      return { item, fields: Object.entries(text).filter(([, s]) => s).map(([name, s]) => ({ name, text: s, low: fold(s) })) };
    });

    /* every word on the site, and how often it is in a title, tag or heading. Read on the first search. */
    let known;
    const vocabulary = () => {
      if (known) return known;
      known = new Map();
      for (const { fields } of docs) for (const f of fields) for (const w of wordsOf(f.low)) known.set(w, (known.get(w) ?? 0) + (WEIGHT[f.name] >= 5 ? 1 : 0));
      return known;
    };

    const scoreTerm = (term) => docs.map(({ fields }) => {
      let best = 0, sum = 0;
      for (const f of fields) {
        const at = places(f.text, f.low, term, f.name === 'title' || f.name === 'tags');
        if (!at.length) continue;
        const s = WEIGHT[f.name] * (Math.max(...at.map((p) => p[2])) + (f.name === 'text' ? Math.min(at.length, 10) / 10 : 0));
        best = Math.max(best, s);
        sum += s;
      }
      return best + (sum - best) * 0.2;
    });

    /* the closest word on the site. Short words are left alone: "rust" is not a mistyped "trust". */
    const nearest = (word) => {
      const vocab = vocabulary();
      for (let i = 2; i < word.length - 1; i++) {
        const pair = [word.slice(0, i), word.slice(i)];
        if (word.length > 6 && pair.every((p) => p.length > 2 && vocab.has(p)) && scoreTerm(makeTerm(pair)).some(Boolean)) return pair;
      }
      let pick = null, low = Infinity;
      for (const [w, uses] of vocab) {
        if (/\d/.test(w) || word.length < 4 || (!uses && word.length < 7)) continue;
        const far = word.length >= 8 ? 2 : 1;
        let d = Math.abs(w.length - word.length) <= far ? distance(word, w) : 9;
        if (d > 1 && word.length > 4 && w.length > word.length) d = Math.min(d, distance(word, w.slice(0, word.length)) + 0.5);
        if (d > far + 0.5 || (word.length === 4 && [...word].sort().join() !== [...w].sort().join())) continue;
        const cost = d + (w[0] === word[0] ? 0 : 0.6) - Math.min(uses, 9) / 100;
        if (cost < low) { low = cost; pick = [w]; }
      }
      return low <= (word.length >= 8 ? 2.5 : 1.5) ? pick : null;
    };

    /* guess: replace a word that is nowhere on the site with the closest one that is.
       every: only items that have all the words. Otherwise items without some of them follow, when they fit well. */
    const find = (query, { guess = true, every = false } = {}) => {
      let words = splitQuery(query);
      if (!words.length) return { hits: [], terms: [], fixed: '', partial: false };
      /* "play wright" is on the site as one word, so look for it as one */
      const vocab = vocabulary();
      for (let i = 0; i + 1 < words.length; i++) {
        const joined = words[i].join('') + words[i + 1].join('');
        if (joined.length > 4 && words[i].length + words[i + 1].length === 2 && vocab.has(joined)) words.splice(i, 2, [words[i][0], words[i + 1][0]]);
      }
      const phrase = words.length > 1 ? makeTerm(words.flat()) : null;
      const big = words.filter((w) => w.length > 1 || !SMALL.has(w[0]));
      if (big.length) words = big;

      const terms = words.map(makeTerm);
      const scores = terms.map(scoreTerm);
      let changed = false;
      terms.forEach((t, n) => {
        if (!guess || t.words.length > 1 || scores[n].some(Boolean)) return;
        const better = nearest(t.words[0]);
        if (!better) return;
        terms[n] = makeTerm(better);
        scores[n] = scoreTerm(terms[n]);
        changed = true;
      });

      /* rare words say more about what someone wants than words found everywhere */
      const rare = scores.map((s) => Math.log(1 + docs.length / (s.filter(Boolean).length || 1)));
      const all = rare.reduce((a, b) => a + b, 0);
      const rows = docs.map((d, i) => {
        const got = scores.filter((s) => s[i]).length;
        const share = scores.reduce((sum, s, n) => sum + (s[i] ? rare[n] : 0), 0) / all;
        let score = scores.reduce((sum, s, n) => sum + s[i] * rare[n], 0);
        if (phrase && got) for (const f of d.fields) if (places(f.text, f.low, phrase, false).length) score += WEIGHT[f.name] * 1.5;
        return { item: d.item, got, score: score * share * share };
      }).filter((r) => r.got).sort((a, b) => b.score - a.score);
      const partial = rows.length > 0 && !rows.some((r) => r.got === terms.length);
      const enough = (rows[0]?.score ?? 0) * CLOSE;
      const hits = rows.filter((r) => (r.got === terms.length || (!every && r.score >= enough)));
      return { hits: hits.map((r) => r.item), terms, fixed: changed ? terms.map((t) => t.words.join(' ')).join(' ') : '', partial };
    };

    const about = (item, terms) => {
      const seen = (text) => new Set(terms.filter((t) => places(text, fold(text), t, false).length));
      const shown = seen(`${item.title}\n${item.group ?? ''}`);
      const missing = terms.filter((t) => !shown.has(t));
      const count = (text) => { const s = seen(text); return missing.filter((t) => s.has(t)).length; };
      const show = missing.length ? missing : terms; // the title already shows the others
      let best = count(item.sum ?? ''), part = null;
      if (best < missing.length) {
        for (const p of item.parts ?? []) {
          const n = count(`${p[1]}\n${p[2]}`) + (count(p[1]) ? 0.5 : 0) - (/^(sources|links)$/i.test(p[1]) ? 0.6 : 0);
          if (n > best) { best = n; part = p; }
        }
      }
      return part ? { id: part[0], heading: part[1], text: excerpt(part[2], show) } : { id: '', heading: '', text: excerpt(item.sum ?? '', show) };
    };

    return { find, about };
  };

  return { make, mark, excerpt };
})();
