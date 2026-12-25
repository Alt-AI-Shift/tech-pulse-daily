// Sync skill tiles from the skills repo into content/skills.json.
// Usage: node scripts/sync-skills.mjs            (reads the GitHub repo in site.config.json)
//        node scripts/sync-skills.mjs --from DIR  (reads a local clone, no network)
// Each folder under skills/ with a SKILL.md becomes one tile. "accent" and "mascot" set by hand in skills.json are kept.
// Any failed request, or an empty answer, leaves skills.json as it was and exits with an error: half a list must not go live.
import { readFile, writeFile, readdir, mkdir, rename } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, config } from '../lib/context.mjs';
import { parseFront, cleanSkills, loadSkills } from '../lib/content.mjs';

const { repo, branch = 'main' } = config.skillsRepo;
const FILE = path.join(ROOT, 'content', 'skills.json');
const LAST_GOOD = path.join(ROOT, '.cache', 'skills', 'skills.json'); // kept between deploys by pages.yml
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

// Three tries. Only "404 not found" counts as an answer; everything else means we do not know, so it is an error.
async function get(url, headers = {}) {
  for (let n = 1; ; n++) {
    let problem;
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
      if (res.ok || res.status === 404) return { status: res.status, body: await res.text() };
      problem = `status ${res.status}`;
    } catch (e) { problem = e.cause?.code ?? e.message; }
    if (n === 3) throw new Error(`${problem} for ${url}`);
    await new Promise((r) => setTimeout(r, n * (Number(process.env.SYNC_RETRY_MS) || 2000)));
  }
}

async function listRemote() {
  const headers = { 'User-Agent': 'tech-pulse-daily-sync', Accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await get(`https://api.github.com/repos/${repo}/contents/skills?ref=${encodeURIComponent(branch)}`, headers);
  if (res.status === 404) throw new Error(`no skills folder in ${repo} (${branch}), or the repo is private`);
  const list = JSON.parse(res.body);
  if (!Array.isArray(list)) throw new Error(`unexpected answer from GitHub for ${repo}`);
  const found = await Promise.all(list.filter((x) => x.type === 'dir').map(async (e) => {
    const r = await get(`https://raw.githubusercontent.com/${repo}/${encodeURIComponent(branch)}/skills/${encodeURIComponent(e.name)}/SKILL.md`);
    return r.status === 404 ? null : { folder: e.name, md: r.body };
  }));
  return found.filter(Boolean);
}

// Written next to the target first, so a crash cannot leave half a file.
async function save(file, text) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(`${file}.tmp`, text);
  await rename(`${file}.tmp`, file);
}

try {
  if (fromIdx > -1 && !localDir) throw new Error('--from needs a folder');
  const known = new Map((await loadSkills(FILE).catch(() => [])).map((k) => [k.id, k]));
  const found = await (localDir ? listLocal() : listRemote());
  const skills = cleanSkills(found.map(({ folder, md }) => {
    const { name, description } = parseFront(md).data;
    const { accent, mascot } = known.get(folder) ?? {};
    return { id: folder, name, description, accent, mascot };
  })).sort((a, b) => a.id.localeCompare(b.id));
  if (!skills.length) throw new Error('no skills found, which looks like a mistake');
  const text = JSON.stringify(skills, null, 2) + '\n';
  await save(FILE, text);
  await save(LAST_GOOD, text);
  console.log(`Synced ${skills.length} skill(s) from ${localDir || repo}`);
} catch (e) {
  console.error(`Skills sync failed: ${e.message}`);
  // The live site can hold newer skills than the committed file, so a deploy goes back to the last good list instead.
  const last = process.env.CI ? await loadSkills(LAST_GOOD).catch(() => []) : [];
  if (last.length) {
    await save(FILE, JSON.stringify(last, null, 2) + '\n');
    console.error(`Using the ${last.length} skill(s) from the last good sync`);
  }
  process.exitCode = 1;
}
