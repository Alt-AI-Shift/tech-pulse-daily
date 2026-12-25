// Scaffold a new post. Usage: npm run new -- my-post-slug
import { mkdir, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { ROOT as root, config } from '../lib/context.mjs';
import { PLACEHOLDER } from '../lib/content.mjs';

// "My Été post" becomes my-ete-post
const slug = process.argv.slice(2).join(' ').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
if (!slug) {
  console.error('Give a slug. Example: npm run new -- ai-hallucinations-in-testing');
  process.exit(1);
}

const dir = path.join(root, 'content', 'posts', slug);
try { await access(dir); console.error(`Already exists: ${dir}`); process.exit(1); } catch {}

await mkdir(path.join(dir, 'slides'), { recursive: true });
const now = new Date(); // the day where you are, not in UTC
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
await writeFile(path.join(dir, 'post.md'), `---
title: ${PLACEHOLDER.title}
date: ${today}
series: ${config.series[0].id} # one of: ${config.series.map((s) => s.id).join(', ')}
tags: [qa, ai]
summary: ${PLACEHOLDER.summary}
linkedin:
instagram:
youtube:
---

Paste the LinkedIn caption or write the full article here.

## A heading

- Bullet points work
- So do **bold**, *italic*, \`code\` and [links](https://example.com)
`);
console.log(`Created content/posts/${slug}/
  1. Edit post.md
  2. Drop slide images into slides/ named 01.png, 02.png, ... (png, jpg, webp or svg)
  3. Set linkedin: to the post URL (optional)
  4. Run: npm run dev`);
