// Small Markdown renderer for post.md files. No dependencies.
// Supports: headings, paragraphs, nested lists, task-free ordered lists that keep their numbers, block quotes,
// fenced code (with light syntax colours), tables, rules, images, links, bold, italic and inline code.

export const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
export const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const safeHref = (u) => (/^\s*(javascript|data|vbscript):/i.test(u) ? '#' : u);

/* ---------- inline ---------- */
export function inline(src) {
  // Finished HTML is parked behind a marker so later rules cannot touch it (for example ** inside `code`).
  const parked = [];
  const park = (html) => `\u0000${parked.push(html) - 1}\u0000`;
  const anchor = (url, text) => {
    const ext = /^https?:/i.test(url);
    return park(`<a href="${safeHref(url)}"${ext ? ' rel="noopener noreferrer" target="_blank"' : ''}>`) + text + park('</a>');
  };

  let s = src.replace(/\u0000/g, '').replace(/`([^`]+)`/g, (_, code) => park(`<code>${esc(code)}</code>`));
  s = esc(s);
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, u) => park(`<img src="${safeHref(u)}" alt="${alt}" loading="lazy" decoding="async">`));
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, u) => anchor(u, text));
  // bare links; trailing punctuation stays outside the link
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s<\u0000]+)/g, (_, pre, u) => {
    const tail = u.match(/(?:[.,;:!?)]|&quot;|&#39;|&gt;)+$/)?.[0] ?? '';
    const url = tail ? u.slice(0, -tail.length) : u;
    return pre + anchor(url, park(url.replace(/^https?:\/\//, ''))) + tail;
  });
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  while (/\u0000\d+\u0000/.test(s)) s = s.replace(/\u0000(\d+)\u0000/g, (_, n) => parked[n]);
  return s;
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
    hash ? '(?<c>(?<=^|\\s)#[^\\n]*)' : '(?<c>\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)',
    '(?<s>"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'|`(?:\\\\.|[^`\\\\])*`)',
  ];
  if (lang === 'yaml' || lang === 'yml') parts.push('(?<k>(?<=^[ \\t]*(?:- )?)[\\w.-]+(?=:(?:\\s|$)))');
  else if (!['bash', 'sh', 'shell', 'json', 'toml', 'css'].includes(lang)) parts.push(`(?<k>${KEYWORDS.source})`);
  const re = new RegExp(parts.join('|'), 'gm');
  let out = '';
  let last = 0;
  for (const m of code.matchAll(re)) {
    const kind = m.groups.c != null ? 'c' : m.groups.s != null ? 's' : 'k';
    out += esc(code.slice(last, m.index)) + `<span class="tok-${kind}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(code.slice(last));
}

/* ---------- blocks ---------- */
const FENCE = /^(`{3,})\s*([\w+-]*)/;
const ITEM = /^(\s*)([-*]|\d+[.)])(\s+)(.*)$/;
const TABLE_RULE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
const isBlockStart = (l) => /^(#{1,4}\s|`{3}|>\s?|[-*]\s+|\d+[.)]\s+)/.test(l) || /^(-{3,}|\*{3,})\s*$/.test(l);
const cells = (l) => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));

function blocks(lines, ctx) {
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }

    const fence = l.match(FENCE);
    if (fence) {
      const buf = [];
      const lang = fence[2].toLowerCase();
      for (i++; i < lines.length && !lines[i].startsWith(fence[1]); i++) buf.push(lines[i]);
      i++;
      out.push(`<pre${lang ? ` data-lang="${esc(lang)}"` : ''} tabindex="0"><code>${highlight(buf.join('\n'), lang)}</code></pre>`);
      continue;
    }

    const h = l.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      const level = Math.max(2, h[1].length);
      const html = inline(h[2]);
      const base = slugify(html.replace(/&#?\w+;/g, '')) || 'section';
      let id = base;
      for (let n = 2; ctx.ids.has(id); n++) id = `${base}-${n}`;
      ctx.ids.add(id);
      ctx.headings.push({ level, id, html: html.replace(/<\/?a\b[^>]*>/g, '') });
      out.push(`<h${level} id="${id}">${html}</h${level}>`);
      i++;
      continue;
    }

    if (/^(-{3,}|\*{3,})\s*$/.test(l)) { out.push('<hr>'); i++; continue; }

    if (/^>\s?/.test(l)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${unwrap(blocks(buf, ctx))}</blockquote>`);
      continue;
    }

    if (l.includes('|') && TABLE_RULE.test(lines[i + 1] ?? '')) {
      const head = cells(l);
      const align = cells(lines[i + 1]).map((c) => (/^:.*:$/.test(c) ? 'center' : /:$/.test(c) ? 'right' : ''));
      const cell = (tag, c, n) => `<${tag}${tag === 'th' ? ' scope="col"' : ''}${align[n] ? ` style="text-align:${align[n]}"` : ''}>${inline(c ?? '')}</${tag}>`;
      const rows = [];
      for (i += 2; i < lines.length && lines[i].trim() && lines[i].includes('|'); i++) rows.push(cells(lines[i]));
      out.push(`<div class="table-wrap" tabindex="0"><table><thead><tr>${head.map((c, n) => cell('th', c, n)).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${head.map((_, n) => cell('td', r[n], n)).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }

    const first = l.match(ITEM);
    if (first) {
      const ordered = /\d/.test(first[2]);
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(ITEM);
        if (!m || m[1].length > first[1].length + 1 || /\d/.test(m[2]) !== ordered) break;
        const buf = [m[4]];
        i++;
        // lines indented under the marker belong to this item: wrapped text, nested lists, code
        while (i < lines.length) {
          if (!lines[i].trim()) {
            let j = i;
            while (j < lines.length && !lines[j].trim()) j++;
            if (j < lines.length && /^\s{2,}/.test(lines[j]) && lines[j].search(/\S/) > m[1].length + 1) { buf.push(''); i++; continue; }
            break;
          }
          if (lines[i].search(/\S/) <= m[1].length + 1) break;
          const strip = Math.min(lines[i].search(/\S/), m[1].length + m[2].length + m[3].length);
          buf.push(lines[i].slice(strip));
          i++;
        }
        items.push(`<li>${unwrap(blocks(buf, ctx))}</li>`);
        // a blank line between two items of the same list keeps them in one list
        let j = i;
        while (j < lines.length && !lines[j].trim()) j++;
        const next = lines[j]?.match(ITEM);
        if (next && next[1].length <= first[1].length + 1 && /\d/.test(next[2]) === ordered) i = j;
      }
      const start = ordered ? parseInt(first[2], 10) : 1;
      out.push(`<${ordered ? 'ol' : 'ul'}${start > 1 ? ` start="${start}"` : ''}>${items.join('')}</${ordered ? 'ol' : 'ul'}>`);
      continue;
    }

    const buf = [];
    do buf.push(lines[i++].trim()); while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i].trimStart()));
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return out;
}

// "<p>one line</p>" inside a list item or quote reads better without the paragraph tag
const unwrap = (list) => (/^<p>/.test(list[0] ?? '') && list.filter((b) => b.startsWith('<p>')).length === 1 ? [list[0].slice(3, -4), ...list.slice(1)] : list).join('\n');

export function markdown(src) {
  const ctx = { ids: new Set(), headings: [] };
  const html = blocks(src.replace(/\r/g, '').split('\n'), ctx).join('\n');
  return { html, headings: ctx.headings };
}

export const plainText = (html) => html
  .replace(/<\/(p|li|h\d|pre|td|th|blockquote)>/g, ' ').replace(/<[^>]+>/g, '')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();
