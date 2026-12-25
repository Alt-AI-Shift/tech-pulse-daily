// Sync skill tiles from the skills repo into content/skills.json.
// Usage: node scripts/sync-skills.mjs            (reads the GitHub repo in site.config.json)
//        node scripts/sync-skills.mjs --from DIR  (reads a local clone, no network)
// Each folder under skills/ with a SKILL.md becomes one tile.
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, config } from '../lib/context.mjs';
import { parseFront } from '../lib/content.mjs';

const { repo, branch = 'main' } = config.skillsRepo;
const fromIdx = process.argv.indexOf('--from');
const localDir = fromIdx > -1 ? process.argv[fromIdx + 1] : null;

async function listLocal() {
  const base = path.join(localDir, 'skills');
  const out = [];
  for (const e of await readdir(base, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const md = await readFile(path.join(base, e.name, 'SKILL.md'), 'utf8').catch(() => null);
    if (md != null) out.push({ folder: e.name, md });
  }
  return out;
}

async function listRemote() {
  const headers = { 'User-Agent': 'tech-pulse-daily-sync', Accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com/repos/${repo}/contents/skills?ref=${branch}`, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${repo}`);
  const out = [];
  for (const e of (await res.json()).filter((x) => x.type === 'dir')) {
    const r = await fetch(`https://raw.githubusercontent.com/${repo}/${branch}/skills/${e.name}/SKILL.md`);
    if (r.ok) out.push({ folder: e.name, md: await r.text() });
  }
  return out;
}

const found = await (localDir ? listLocal() : listRemote());
const skills = found.map(({ folder, md }) => {
  const d = parseFront(md).data;
  return { id: folder, name: d.name || folder, description: d.description || '' };
}).sort((a, b) => a.id.localeCompare(b.id));

await mkdir(path.join(ROOT, 'content'), { recursive: true });
await writeFile(path.join(ROOT, 'content', 'skills.json'), JSON.stringify(skills, null, 2) + '\n');
console.log(`Synced ${skills.length} skill(s) from ${localDir || repo}`);
