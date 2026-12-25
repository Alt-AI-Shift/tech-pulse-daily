// Static site builder. Runs without any packages installed. Usage: node build.mjs
// Env: SITE_BASE (path prefix, default "/"), SITE_URL (full origin+path, for RSS/sitemap/OG)
// Pages are written by lib/templates.mjs, content is read by lib/content.mjs, small images come from scripts/media.mjs.
import { writeFile, mkdir, readdir, cp, rm, rename } from 'node:fs/promises';
import { readFileSync, existsSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { ROOT, OUT as DIST, MEDIA, BASE, SITE_URL, config } from './lib/context.mjs';
import { loadPosts, loadSkills, configProblems } from './lib/content.mjs';
import * as t from './lib/templates.mjs';

// Pages are written to a side folder that replaces dist/ at the very end, so a build that fails leaves the last good site alone.
const OUT = path.join(ROOT, '.cache', `build-${process.pid}`);
await mkdir(OUT, { recursive: true });
process.on('exit', () => rmSync(OUT, { recursive: true, force: true }));

async function write(rel, content) {
  const file = path.join(OUT, rel);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
}

const stop = (message) => { console.error(message); process.exit(1); };
const wrong = configProblems();
if (wrong.length) stop(`Fix these in site.config.json before building:\n  - ${wrong.join('\n  - ')}`);
const posts = await loadPosts().catch((e) => stop(e.message));
if (!posts.length) stop('No posts found in content/posts, so nothing was built. An empty site must not replace the live one.');
const skills = await loadSkills().catch((e) => stop(e.message));
const search = t.searchJson(posts, skills);

const hash = (data) => createHash('sha1').update(data).digest('hex').slice(0, 8);
const assets = path.join(ROOT, 'src', 'assets');
t.setStamp((f) => `?v=${hash(f === 'search.json' ? search : readFileSync(path.join(assets, f)))}`);

/* Mascot pet: list every GIF in src/assets/pet so pet.js can pick one at random. Drop new GIFs in and rebuild.
   A GIF with a small WebP version (npm run media) is published as WebP only; otherwise the GIF itself is used. */
const petGifs = (await readdir(path.join(assets, 'pet')).catch(() => [])).filter((f) => /^[^.].*\.gif$/i.test(f)).sort();
const petWebp = (f) => `${path.parse(f).name}.webp`;
const converted = new Set(petGifs.filter((f) => existsSync(path.join(MEDIA, 'pet', petWebp(f)))));
await cp(assets, path.join(OUT, 'assets'), { recursive: true, filter: (src) => !path.basename(src).startsWith('._') && !converted.has(path.basename(src)) });
for (const dir of ['pet', 'mascot3d']) if (existsSync(path.join(MEDIA, dir))) await cp(path.join(MEDIA, dir), path.join(OUT, 'assets', dir), { recursive: true });
// name and pixel size of every clip; a GIF is measured as if it were made 400px wide, like the WebP versions
await write('assets/pet/pets.json', JSON.stringify(petGifs.map((f) => {
  if (converted.has(f)) return { src: petWebp(f), ...t.webpSize(path.join(MEDIA, 'pet', petWebp(f))) };
  const head = readFileSync(path.join(assets, 'pet', f));
  return { src: f, w: 400, h: Math.round((400 * head.readUInt16LE(8)) / head.readUInt16LE(6)) };
})));

for (const f of ['og.jpg', 'apple-touch-icon.png']) if (existsSync(path.join(MEDIA, f))) await cp(path.join(MEDIA, f), path.join(OUT, f));
await write('.nojekyll', '');
await write('favicon.svg', t.favicon);
await write('index.html', t.homePage(posts));
await write('404.html', t.notFoundPage(posts));
if ((config.projects ?? []).length) await write('projects/index.html', t.projectsPage());
await write('skills/index.html', t.skillsPage(skills));
for (const s of config.series) await write(`series/${s.id}/index.html`, t.seriesPage(s, posts));
for (const p of posts) {
  const out = path.join(OUT, 'posts', p.slug);
  for (const f of p.files) await cp(path.join(p.srcDir, f), path.join(out, f));
  await write(`posts/${p.slug}/index.html`, t.postPage(p, posts));
  if (p.slides.length) await cp(path.join(p.srcDir, 'slides'), path.join(out, 'slides'), { recursive: true });
  const media = path.join(MEDIA, 'posts', p.slug);
  if (existsSync(media)) await cp(media, out, { recursive: true });
}
await write('search.json', search);
await write('feed.xml', t.feedXml(posts));
await write('sitemap.xml', t.sitemapXml(posts));
await write('robots.txt', `User-agent: *\nAllow: /\n${SITE_URL ? `Sitemap: ${SITE_URL}/sitemap.xml\n` : ''}`);

await rm(DIST, { recursive: true, force: true });
await rename(OUT, DIST).catch(() => cp(OUT, DIST, { recursive: true })); // copying is for a dist/ on another disk
console.log(`Built ${posts.length} post(s), ${config.series.length} series, ${skills.length} skill(s) -> ${path.relative(ROOT, DIST)}/ (base "${BASE}")`);
