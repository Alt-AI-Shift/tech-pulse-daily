// Preview server. Rebuilds and reloads the browser when content or source files change. Usage: npm run dev
import http from 'node:http';
import { readdirSync, watch } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const port = Number(process.env.PORT || 4173);

const run = (file) => spawnSync(process.execPath, [path.join(root, file)], { stdio: 'inherit', env: { ...process.env, SITE_BASE: '/', SITE_URL: '', SITE_OUT: '', SITE_DRAFTS: '1' } }).status === 0;
// Small images are optional, so a problem there does not stop the pages.
const build = () => { run('scripts/media.mjs'); return run('build.mjs'); };
const waiting = 'Waiting for a fix. The page updates when you save.';

// A failed rebuild prints its message and leaves the last good version up.
const open = new Set();
let timer = 0;
const changed = () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    follow();
    if (build()) for (const res of open) res.write('data: reload\n\n'); else console.error(waiting);
  }, 150);
};

// Watches folders, not files. Many editors save by replacing the file, and on Linux a recursive watch goes blind to a file once that happens.
// The watches are renewed before each build, which picks up new folders and still catches a save made while the build runs.
let watches = [];
function follow() {
  for (const w of watches) w.close();
  watches = [];
  const add = (dir, wanted) => {
    try { watches.push(watch(dir, (_, name) => { if (!name || wanted(name)) changed(); }).on('error', changed)); } catch (e) {
      if (e.code !== 'ENOENT') console.error(`Cannot watch ${path.relative(root, dir) || 'the project folder'} (${e.code}). Restart npm run dev to see changes made there.`);
    }
  };
  add(root, (name) => ['site.config.json', 'build.mjs'].includes(name));
  for (const top of ['content', 'src', 'lib']) {
    let dirs = [];
    try { dirs = readdirSync(path.join(root, top), { recursive: true, withFileTypes: true }).filter((e) => e.isDirectory()); } catch { changed(); } // a folder went away while listing: look again
    for (const dir of [path.join(root, top), ...dirs.map((e) => path.join(e.parentPath ?? e.path, e.name))]) add(dir, (name) => !/^\.|~$/.test(name)); // not .DS_Store or editor swap files
  }
}
follow();
if (!build()) console.error(waiting);
const reload = '<script>new EventSource("/__reload").onmessage = () => location.reload();</script>';

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.xml': 'application/xml', '.webm': 'video/webm', '.mov': 'video/quicktime', '.mp4': 'video/mp4', '.woff2': 'font/woff2',
};

http.createServer(async (req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(`http://localhost${req.url}`).pathname); } catch { res.writeHead(400).end('Bad address'); return; }
  if (pathname === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' }).write(':\n\n');
    open.add(res);
    req.on('close', () => open.delete(res));
    return;
  }
  let file = path.join(dist, path.normalize(pathname));
  if (file !== dist && !file.startsWith(dist + path.sep)) { res.writeHead(403).end('Forbidden'); return; }
  try {
    if ((await stat(file)).isDirectory()) {
      // like GitHub Pages, so relative images and links work the same here
      if (!pathname.endsWith('/')) { res.writeHead(302, { Location: `${encodeURI(pathname).replace(/^\/+/, '/')}/` }).end(); return; }
      file = path.join(file, 'index.html');
    }
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream' }).end(file.endsWith('.html') ? data + reload : data);
  } catch {
    const notFound = await readFile(path.join(dist, '404.html')).catch(() => '<!doctype html><title>Preview</title><p>Nothing to show yet. See the messages in the terminal.</p>');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(notFound + reload);
  }
})
  .on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is in use. Try: PORT=${port + 1} npm run dev` : e.message); process.exit(1); })
  .listen(port, function ready() { console.log(`Preview: http://localhost:${this.address().port}/`); });
