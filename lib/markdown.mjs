// Small Markdown renderer for post.md files. No dependencies.
// Supports: headings, paragraphs, nested lists, ordered lists that keep their numbers, block quotes, fenced code (with light
// syntax colours), tables, rules, images, links, bold, italic, inline code, backslash escapes and common &entities;.
// Not supported, shown as typed: raw HTML, reference links ([a][1]) and code made by indenting only.

export const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
// Keeps letters of every alphabet, so a heading in French or Hindi still gets a readable link.
export const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
export const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
// Only web, mail and phone links are allowed. Browsers ignore spaces and control characters inside "java script:", so they go first.
export const safeHref = (u) => {
  const scheme = u.replace(/[\u0000-\u0020\u007f-\u009f]/g, '').match(/^([a-z][a-z0-9+.-]*):/i)?.[1].toLowerCase();
  return scheme && !['http', 'https', 'mailto', 'tel'].includes(scheme) ? '#' : u;
};

/* ---------- inline ---------- */
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', copy: '\u00a9', reg: '\u00ae', trade: '\u2122', hellip: '\u2026', mdash: '\u2014', ndash: '\u2013', lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201c', rdquo: '\u201d', bull: '\u2022', middot: '\u00b7', times: '\u00d7', deg: '\u00b0', larr: '\u2190', rarr: '\u2192', euro: '\u20ac', pound: '\u00a3' };
const ENTITY = /&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]+));/iy;
function entity(src, i) {
  ENTITY.lastIndex = i;
  const m = ENTITY.exec(src);
  if (!m) return null;
  if (m[3]) return Object.hasOwn(ENTITIES, m[3]) ? [ENTITIES[m[3]], m[0].length] : null;
  const n = m[1] ? parseInt(m[1], 10) : parseInt(m[2], 16);
  const ok = n >= 32 && n <= 0x10ffff && !(n >= 0x7f && n < 0xa0) && !(n >= 0xd800 && n <= 0xdfff);
  return [ok ? String.fromCodePoint(n) : '\ufffd', m[0].length];
}
const ESCAPABLE = /[!-/:-@[-`{-~]/;
const literal = (s) => {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const e = s[i] === '&' ? entity(s, i) : null;
    if (e) { out += e[0]; i += e[1] - 1; } else if (s[i] === '\\' && ESCAPABLE.test(s[i + 1] ?? '')) out += s[++i];
    else out += s[i];
  }
  return out;
};

const linkTag = (url, text, title) => `<a href="${esc(safeHref(url).replace(/\s/g, '%20'))}"${title ? ` title="${esc(title)}"` : ''}${/^(https?:)?\/\//i.test(url) ? ' rel="noopener noreferrer" target="_blank"' : ''}>${text}</a>`;

// Reads `(address "title")` starting at the bracket. Addresses may hold balanced brackets, like wiki/A_(b).
function linkTarget(src, i) {
  const space = () => { while (/\s/.test(src[i] ?? '')) i++; };
  let url = '';
  let title = '';
  i++;
  space();
  if (src[i] === '<') {
    const end = src.slice(i + 1, i + 2000).search(/[<>\n]/);
    if (end < 0 || src[i + 1 + end] !== '>') return null;
    url = src.slice(i + 1, i + 1 + end);
    i += end + 2;
  } else {
    const from = i;
    for (let depth = 0; i < src.length && !/\s/.test(src[i]); i++) {
      if (i - from > 2000) return null;
      if (src[i] === '\\' && ESCAPABLE.test(src[i + 1] ?? '')) i++;
      else if (src[i] === '(') { if (++depth > 32) return null; }
      else if (src[i] === ')' && depth-- === 0) break;
    }
    url = src.slice(from, i);
  }
  const gap = i;
  space();
  const close = { '"': '"', "'": "'", '(': ')' }[src[i]];
  if (close && i > gap) {
    const from = ++i;
    while (i < src.length && src[i] !== close) { if (i - from > 1000) return null; i += src[i] === '\\' ? 2 : 1; }
    title = src.slice(from, i++);
    space();
  }
  return src[i] === ')' ? { url: literal(url), title: literal(title), end: i + 1 } : null;
}

// Cuts sentence punctuation and closing marks off the end of a bare address.
function trimUrl(u) {
  let end = u.length;
  let extra = 0;
  for (const c of u) extra += c === ')' ? 1 : c === '(' ? -1 : 0;
  for (; end; end--) {
    const c = u[end - 1];
    if (c === ')') { if (extra-- <= 0) break; } else if (!/[.,:;!?"'>]/.test(c)) break;
  }
  const mark = u.slice(0, end).match(/(?<![*_])[*_]+$/)?.[0];
  if (mark && !u.slice(0, end - mark.length).includes(mark[0])) return trimUrl(u.slice(0, end - mark.length));
  return u.slice(0, end);
}

const PUNCT = /[\p{P}\p{S}]/u;
// CommonMark rules for which * and _ can open or close, with one easing: **Note:**text closes too.
function mark(src, i, ch) {
  let n = 1;
  while (src[i + n] === ch) n++;
  const before = [...src.slice(Math.max(0, i - 2), i)].pop() ?? ' ';
  const after = String.fromCodePoint(src.codePointAt(i + n) ?? 32);
  const [ws, wsAfter, p, pAfter] = [/\s/.test(before), /\s/.test(after), PUNCT.test(before), PUNCT.test(after)];
  const left = !wsAfter && (!pAfter || ws || p);
  const right = !ws && (!p || wsAfter || pAfter);
  return ch === '*'
    ? { ch, n, size: n, open: left, close: right || (p && !/[([{\u201c\u2018]/.test(before)), pre: '', post: '' }
    : { ch, n, size: n, open: left && (!right || p), close: right && (!left || pAfter), pre: '', post: '' };
}

// Pairs up the marks and returns finished HTML. `floor` remembers failed searches, so long runs of marks stay fast.
function finish(parts) {
  const waiting = [];
  const floor = {};
  const cut = (k) => { waiting.length = k; for (const f in floor) floor[f] = Math.min(floor[f], k); };
  for (const d of parts) {
    if (!d.ch) continue;
    while (d.n && d.close) {
      const key = `${d.ch}${d.open}${d.size % 3}`;
      let k = waiting.length - 1;
      const fits = (o) => o.ch === d.ch && !((o.close || d.open) && (o.size + d.size) % 3 === 0 && (o.size % 3 || d.size % 3));
      while (k >= (floor[key] ?? 0) && !fits(waiting[k])) k--;
      if (k < (floor[key] ?? 0)) { floor[key] = waiting.length; break; }
      const o = waiting[k];
      const two = o.n > 1 && d.n > 1;
      o.n -= two ? 2 : 1;
      d.n -= two ? 2 : 1;
      o.post = (two ? '<strong>' : '<em>') + o.post;
      d.pre += two ? '</strong>' : '</em>';
      cut(o.n ? k + 1 : k);
    }
    if (d.n && d.open) waiting.push(d);
  }
  return parts.map((d) => (typeof d === 'string' ? d : d.ch ? d.pre + d.ch.repeat(d.n) + d.post : d.html)).join('');
}

// One pass from left to right. `out` holds finished HTML, emphasis marks and bare links ({html, text}, undone inside another link).
export function inline(src) {
  src = src.replace(/\u0000/g, '');
  const out = [];
  const brackets = [];
  let noLinkBelow = 0; // a link cannot hold another link, so open brackets before one stop counting
  const noTick = new Set(); // lengths of backtick runs with no partner further on
  let text = '';
  const push = (x) => { if (text) out.push(esc(text)); text = ''; if (x) out.push(x); };
  const bare = (url) => { const t = esc(url.replace(/^(https?:\/\/|mailto:)/i, '')); push({ html: linkTag(/^[^:/?#]+@/.test(url) ? `mailto:${url}` : url, t), text: t }); };
  const plain = /[^\\`*_[\]!<&\nh]+/y;
  const auto = /<((?:https?:\/\/|mailto:)[^\s<>]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)>/iy;
  const url = /https?:\/\/[^\s<]+/iy;

  for (let i = 0; i < src.length;) {
    plain.lastIndex = i;
    const run = plain.exec(src);
    if (run) { text += run[0]; i += run[0].length; continue; }
    const c = src[i];
    if (c === '\\' && ESCAPABLE.test(src[i + 1] ?? '')) { text += src[i + 1]; i += 2; continue; }
    if (c === '\n') { push('<br>'); i++; continue; }
    if (c === '`') {
      let n = 1;
      while (src[i + n] === '`') n++;
      let end = -1;
      if (!noTick.has(n)) {
        for (let j = i + n; (j = src.indexOf('`', j)) >= 0;) {
          const from = j;
          while (src[j] === '`') j++;
          if (j - from === n) { end = from; break; }
        }
        if (end < 0) noTick.add(n);
      }
      if (end < 0) { text += '`'.repeat(n); i += n; continue; }
      let code = src.slice(i + n, end).replace(/\n/g, ' ');
      if (code.startsWith(' ') && code.endsWith(' ') && code.trim()) code = code.slice(1, -1);
      push(`<code>${esc(code)}</code>`);
      i = end + n;
      continue;
    }
    if (c === '*' || c === '_') { const m = mark(src, i, c); push(m); i += m.size; continue; }
    if (c === '[' || (c === '!' && src[i + 1] === '[')) {
      push();
      brackets.push({ at: out.length, image: c === '!' });
      push(c === '!' ? '![' : '[');
      i += c === '!' ? 2 : 1;
      continue;
    }
    if (c === ']') {
      const b = brackets.pop();
      const dead = b && !b.image && brackets.length < noLinkBelow;
      noLinkBelow = Math.min(noLinkBelow, brackets.length);
      const to = b && !dead && src[i + 1] === '(' ? linkTarget(src, i + 1) : null;
      if (!to) { text += ']'; i++; continue; }
      push();
      const inner = finish(out.splice(b.at).slice(1).map((x) => (x.html && !b.image ? x.text : x)));
      if (b.image) push(`<img src="${esc(safeHref(to.url).replace(/\s/g, '%20'))}" alt="${inner.replace(/<[^>]+>/g, '')}"${to.title ? ` title="${esc(to.title)}"` : ''} loading="lazy" decoding="async">`);
      else { push(linkTag(to.url, inner, to.title)); noLinkBelow = brackets.length; }
      i = to.end;
      continue;
    }
    if (c === '<') {
      auto.lastIndex = i;
      const m = auto.exec(src);
      if (m) { bare(m[1]); i += m[0].length; continue; }
    }
    if (c === '&') { const e = entity(src, i); if (e) { text += e[0]; i += e[1]; continue; } }
    if (c === 'h' && (i === 0 || /[\s([*_"'>]/.test(src[i - 1]))) {
      url.lastIndex = i;
      let u = url.exec(src)?.[0] ?? '';
      if (brackets.length && u.includes(']')) u = u.slice(0, u.indexOf(']'));
      u = trimUrl(u);
      if (/^https?:\/\/[^/]/i.test(u)) { bare(u); i += u.length; continue; }
    }
    text += c;
    i++;
  }
  push();
  return finish(out);
}

/* ---------- code colours: comments, strings, keywords and diff lines only ---------- */
const HASH_COMMENT = new Set(['bash', 'sh', 'shell', 'yaml', 'yml', 'python', 'py', 'toml']);
const SLASH_COMMENT = new Set(['js', 'javascript', 'ts', 'typescript', 'java', 'apex', 'css', 'json', 'jsx', 'tsx']);
const KEYWORDS = /\b(?:import|from|export|default|const|let|var|function|return|if|else|elif|for|while|in|of|await|async|class|new|def|with|as|try|except|catch|finally|raise|throw|not|and|or|None|True|False|true|false|null)\b/;

export function highlight(code, lang = '') {
  if (lang === 'diff') {
    return code.split('\n').map((l) => (/^\+/.test(l) ? `<ins>${esc(l)}</ins>` : /^-/.test(l) ? `<del>${esc(l)}</del>` : esc(l))).join('\n');
  }
  const hash = HASH_COMMENT.has(lang);
  const slash = SLASH_COMMENT.has(lang);
  if (!hash && !slash) return esc(code);
  const parts = [
    hash ? '(?<c>(?<=^|\\s)#[^\\n]*)' : '(?<c>\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?(?:\\*\\/|$(?![\\s\\S])))',
    '(?<s>"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'|`(?:\\\\.|[^`\\\\]){0,5000}`)',
  ];
  if (lang === 'yaml' || lang === 'yml') parts.push('(?<pre>^[ \\t]*(?:- )?)(?<k>[\\w.-]+(?=:(?:\\s|$)))');
  else if (!['bash', 'sh', 'shell', 'json', 'toml', 'css'].includes(lang)) parts.push(`(?<k>${KEYWORDS.source})`);
  const re = new RegExp(parts.join('|'), 'gm');
  let out = '';
  let last = 0;
  for (const m of code.matchAll(re)) {
    const kind = m.groups.c != null ? 'c' : m.groups.s != null ? 's' : 'k';
    const pre = m.groups.pre ?? '';
    out += esc(code.slice(last, m.index) + pre) + `<span class="tok-${kind}">${esc(m[0].slice(pre.length))}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(code.slice(last));
}

/* ---------- blocks ---------- */
const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*))?$/;
const QUOTE = /^ {0,3}> ?/;
const MAX_DEPTH = 40; // quotes and lists inside each other; deeper than this is shown as plain text

const indentOf = (l) => { let n = 0; for (const c of l) { if (c === ' ') n++; else if (c === '\t') n += 4 - (n % 4); else break; } return n; };
// Removes up to `cols` columns of leading space. A tab counts as up to 4.
const dedent = (l, cols) => { const n = indentOf(l); return ' '.repeat(Math.max(0, n - cols)) + l.trimStart(); };
const isRule = (l) => /^ {0,3}([-*_])[ \t]*(?:\1[ \t]*){2,}$/.test(l);

function item(l) {
  const m = l.match(/^([ \t]*)([-*+]|\d{1,9}[.)])(?:([ \t]+)(.*))?$/);
  return m && !isRule(l) ? { indent: indentOf(l), kind: m[2].at(-1), start: parseInt(m[2], 10), width: m[2].length + (m[3]?.length ?? 1), text: m[4] ?? '' } : null;
}

function fence(l) {
  const m = l.match(/^[ \t]*(`{3,}|~{3,})[ \t]*([\w+-]*)/);
  return m && !(m[1][0] === '`' && l.slice(l.indexOf(m[1]) + m[1].length).includes('`')) ? { mark: m[1], lang: m[2].toLowerCase() } : null;
}
const closesFence = (l, mark) => { const t = l.trim(); return t.length >= mark.length && t === mark[0].repeat(t.length); };
// Follows fences line by line: returns the mark of the block that is open after this line, or ''.
const fenceAfter = (open, l) => (open ? (closesFence(l, open) ? '' : open) : fence(l)?.mark ?? '');

// These end a paragraph. A numbered list only does so when it starts at 1, so a line that wraps to "2026. A good year" stays text.
function isBlockStart(l) {
  if (HEADING.test(l) || QUOTE.test(l) || isRule(l) || fence(l)) return true;
  const it = item(l);
  return !!it && !!it.text.trim() && !(it.start > 1 || it.start === 0);
}
// True when an unindented line after `l` still belongs to the same paragraph.
const wraps = (l) => !!l.trim() && !HEADING.test(l) && !isRule(l) && !fence(l) && !/^\s*\|/.test(l);
const isLazy = (l, prev, open) => !open && wraps(prev) && !!l.trim() && !isBlockStart(l) && !item(l);

function cells(l) {
  const t = l.trim();
  const out = [];
  let cell = '';
  for (let i = t[0] === '|' ? 1 : 0; i < t.length; i++) {
    if (t[i] === '\\' && t[i + 1] === '|') { cell += '|'; i++; } else if (t[i] === '\\' && i + 1 < t.length) cell += t[i] + t[++i];
    else if (t[i] === '|') { out.push(cell.trim()); cell = ''; } else cell += t[i];
  }
  if (cell.trim() || t.at(-1) !== '|') out.push(cell.trim());
  return out;
}
// Column alignments when line `i` is a table heading with a |---| line under it, otherwise null.
function tableAt(lines, i) {
  const rule = lines[i + 1] ?? '';
  if (!lines[i].includes('|') || !rule.includes('|') || !/^[\s|:-]+$/.test(rule)) return null;
  const cols = cells(rule);
  if (cols.length !== cells(lines[i]).length || !cols.every((c) => /^:?-+:?$/.test(c))) return null;
  return cols.map((c) => (/^:.*:$/.test(c) ? 'center' : /:$/.test(c) ? 'right' : ''));
}

// Ids the page itself uses (see lib/templates.mjs), so a "Main" heading cannot clash with them.
export const PAGE_ID = /^(?:bg|main|site-nav|related-title|slides-top|slide-\d+)$/;
function heading(level, text, ctx) {
  const html = inline(text);
  if (!html.trim()) return '';
  const base = slugify(html.replace(/&#?\w+;/g, '')) || 'section';
  let n = ctx.next.get(base) ?? (PAGE_ID.test(base) ? 2 : 1);
  let id;
  do id = n > 1 ? `${base}-${n}` : base; while (n++, ctx.ids.has(id));
  ctx.next.set(base, n);
  ctx.ids.add(id);
  ctx.headings.push({ level, id, html: html.replace(/<\/?a\b[^>]*>/g, '') });
  return `<h${level} id="${id}">${html}</h${level}>`;
}

function blocks(lines, ctx, depth = 0) {
  if (depth > MAX_DEPTH) return [`<p>${inline(lines.join(' ').trim())}</p>`];
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }

    const f = fence(l);
    if (f) {
      const buf = [];
      const pad = indentOf(l);
      for (i++; i < lines.length && !closesFence(lines[i], f.mark); i++) buf.push(pad ? dedent(lines[i], pad) : lines[i]);
      if (i >= lines.length) ctx.warnings.push(`a code block is never closed: ${l.trim()}`);
      i++;
      out.push(`<pre${f.lang ? ` data-lang="${esc(f.lang)}"` : ''} tabindex="0"><code>${highlight(buf.join('\n'), f.lang)}</code></pre>`);
      continue;
    }

    const h = l.match(HEADING);
    if (h) {
      let text = (h[2] ?? '').trimEnd();
      let end = text.length;
      while (text[end - 1] === '#') end--;
      if (!end || /\s/.test(text[end - 1])) text = text.slice(0, end); // closing marks, as in "## Title ##"
      out.push(heading(Math.max(2, h[1].length), text.trim(), ctx));
      i++;
      continue;
    }

    if (isRule(l)) { out.push('<hr>'); i++; continue; }

    if (QUOTE.test(l)) {
      const buf = [];
      let open = '';
      for (; i < lines.length; i++) {
        const quoted = QUOTE.test(lines[i]);
        if (!quoted && !isLazy(lines[i], buf.at(-1), open)) break;
        buf.push(quoted ? lines[i].replace(QUOTE, '') : lines[i]);
        open = fenceAfter(open, buf.at(-1));
      }
      out.push(`<blockquote>${unwrap(blocks(buf, ctx, depth + 1))}</blockquote>`);
      continue;
    }

    const align = tableAt(lines, i);
    if (align) {
      const cell = (tag, c, n) => `<${tag}${tag === 'th' ? ' scope="col"' : ''}${align[n] ? ` style="text-align:${align[n]}"` : ''}>${inline(c ?? '')}</${tag}>`;
      const head = cells(l);
      const rows = [];
      for (i += 2; i < lines.length && lines[i].includes('|') && !isBlockStart(lines[i]); i++) rows.push(cells(lines[i]));
      out.push(`<div class="table-wrap" tabindex="0"><table><thead><tr>${head.map((c, n) => cell('th', c, n)).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${head.map((_, n) => cell('td', r[n], n)).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }

    const first = item(l);
    if (first) {
      const edge = first.indent + 1;
      const sameList = (x) => x && x.indent <= edge && x.kind === first.kind;
      const items = [];
      for (let it = first; sameList(it); it = i < lines.length ? item(lines[i]) : null) {
        const buf = [it.text];
        let open = fenceAfter('', it.text);
        i++;
        // lines indented under the marker belong to this item: wrapped text, nested lists, code
        while (i < lines.length) {
          let j = i;
          while (j < lines.length && !lines[j].trim()) j++;
          if (j > i) {
            if (j === lines.length || indentOf(lines[j]) <= it.indent + 1) break;
            for (; i < j; i++) buf.push('');
          }
          const deep = indentOf(lines[i]) > it.indent + 1;
          if (!deep && !isLazy(lines[i], buf.at(-1), open)) break;
          buf.push(deep ? dedent(lines[i], it.indent + it.width) : lines[i]);
          open = fenceAfter(open, buf.at(-1));
          i++;
        }
        items.push(`<li>${unwrap(blocks(buf, ctx, depth + 1))}</li>`);
        // a blank line between two items of the same list keeps them in one list
        let j = i;
        while (j < lines.length && !lines[j].trim()) j++;
        if (j < lines.length && sameList(item(lines[j]))) i = j;
      }
      const tag = Number.isNaN(first.start) ? 'ul' : 'ol';
      out.push(`<${tag}${tag === 'ol' && first.start !== 1 ? ` start="${first.start}"` : ''}>${items.join('')}</${tag}>`);
      continue;
    }

    // Lines join with a space. Two spaces or a backslash at the end of a line force a break.
    const parts = [];
    let underline = null;
    for (; i < lines.length && lines[i].trim(); i++) {
      if (parts.length) {
        underline = lines[i].match(/^ {0,3}(=+|-{2,})[ \t]*$/);
        if (underline) { i++; break; }
        if (isBlockStart(lines[i]) || tableAt(lines, i)) break;
        const prev = parts.pop();
        parts.push(prev.endsWith('  ') ? `${prev.trimEnd()}\n` : prev.endsWith('\\') ? `${prev.slice(0, -1).trimEnd()}\n` : `${prev.trimEnd()} `);
      }
      parts.push(lines[i].trimStart());
    }
    const text = parts.join('').trimEnd();
    out.push(underline ? heading(2, text, ctx) : `<p>${inline(text)}</p>`);
  }
  return out.filter(Boolean);
}

// "<p>one line</p>" inside a list item or quote reads better without the paragraph tag
const unwrap = (list) => (/^<p>/.test(list[0] ?? '') && list.filter((b) => b.startsWith('<p>')).length === 1 ? [list[0].slice(3, -4), ...list.slice(1)] : list).join('\n');

// <!-- notes to self --> are not published, wherever they start or end. Comments shown as code stay.
function dropComments(lines, warnings) {
  const out = [];
  let open = ''; // the code block we are in
  let note = null; // the line a comment started on, while it is open
  let kept = ''; // the text before a comment that runs over several lines
  for (const line of lines) {
    let i = 0;
    if (note !== null) {
      const end = line.indexOf('-->');
      if (end < 0) continue;
      note = null;
      i = end + 3;
    } else {
      const was = open;
      open = fenceAfter(open, line.replace(/^(?:[ \t]|>|[-*+][ \t]|\d{1,9}[.)][ \t])+/, ''));
      if (was || open) { out.push(line); continue; }
    }
    let text = kept;
    kept = '';
    const noRun = new Set(); // lengths of backtick runs that are not closed on this line
    while (i < line.length) {
      const c = line[i];
      if (c === '\\') { text += line.slice(i, i + 2); i += 2; continue; }
      if (c === '`') {
        const run = line.slice(i).match(/^`+/)[0];
        let end = noRun.has(run.length) ? -1 : i + run.length;
        while (end >= 0) {
          end = line.indexOf(run, end);
          if (end < 0 || line[end + run.length] !== '`') break;
          while (line[end] === '`') end++;
        }
        if (end < 0) noRun.add(run.length);
        const to = end < 0 ? i + run.length : end + run.length;
        text += line.slice(i, to);
        i = to;
        continue;
      }
      if (c === '<' && line.startsWith('<!--', i)) {
        const end = line.indexOf('-->', i + 4);
        if (end < 0) { note = line.trim(); break; }
        i = end + 3;
        continue;
      }
      text += c;
      i++;
    }
    if (note !== null) kept = text; else out.push(text);
  }
  if (note !== null) {
    out.push(kept);
    warnings.push(`a <!-- note is never closed with -->: ${note.slice(0, 60)}`);
  }
  return out;
}

export function markdown(src) {
  const ctx = { ids: new Set(), next: new Map(), headings: [], warnings: [] };
  const lines = src.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').split('\n');
  const html = blocks(dropComments(lines, ctx.warnings), ctx).join('\n');
  return { html, headings: ctx.headings, warnings: ctx.warnings };
}

export const plainText = (html) => unesc(html
  .replace(/<br>|<\/(p|li|h\d|pre|td|th|blockquote)>/g, ' ').replace(/<[^>]+>/g, ''))
  .replace(/\s+/g, ' ').trim();
