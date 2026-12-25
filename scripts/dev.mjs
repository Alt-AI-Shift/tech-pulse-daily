// Preview server. Rebuilds and reloads the browser when content or source files change. Usage: npm run dev
import http from 'node:http';
import { watch } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const port = Number(process.env.PORT || 4173);

const run = (file) => spawnSync(process.execPath, [path.join(root, file)], { stdio: 'inherit', env: { ...process.env, SITE_BASE: '/', SITE_URL: '' } }).status === 0;
const build = () => run('scripts/media.mjs') && run('build.mjs');
if (!build()) process.exit(1);

// A failed rebuild prints its message and leaves the last good version up.
const open = new Set();
let timer = 0;
const changed = () => {
  clearTimeout(timer);
  timer = setTimeout(() => { if (build()) for (const res of open) res.write('data: reload\n\n'); }, 150);
};
for (const dir of ['content', 'src', 'lib']) watch(path.join(root, dir), { recursive: true }, changed);
for (const file of ['site.config.json', 'build.mjs']) watch(path.join(root, file), changed);
const reload = '<script>new EventSource("/__reload").onmessage = () => location.reload();</script>';

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.xml': 'application/xml', '.webm': 'video/webm', '.mov': 'video/quicktime', '.mp4': 'video/mp4', '.woff2': 'font/woff2',
};

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' }).write(':\n\n');
    open.add(res);
    req.on('close', () => open.delete(res));
    return;
  }
  let file = path.join(dist, path.normalize(decodeURIComponent(url.pathname)));
  if (file !== dist && !file.startsWith(dist + path.sep)) { res.writeHead(403).end('Forbidden'); return; }
  try {
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }).end(file.endsWith('.html') ? data + reload : data);
  } catch {
    const notFound = await readFile(path.join(dist, '404.html')).catch(() => 'Not found');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(notFound);
  }
}).listen(port, () => console.log(`Preview: http://localhost:${port}/`));
