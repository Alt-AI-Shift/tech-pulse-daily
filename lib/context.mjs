// Shared build settings. Env: SITE_BASE (path prefix, default "/"), SITE_URL (full origin+path, for RSS/sitemap/OG)
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const OUT = path.join(ROOT, 'dist');
export const MEDIA = path.join(ROOT, '.cache', 'media');
export const config = JSON.parse(readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));

let base = process.env.SITE_BASE ?? '/';
if (!base.startsWith('/')) base = '/' + base;
if (!base.endsWith('/')) base += '/';
export const BASE = base;
export const SITE_URL = (process.env.SITE_URL || config.siteUrl || '').replace(/\/$/, '');
export const abs = (p) => (SITE_URL ? SITE_URL + '/' : BASE) + p.replace(/^\//, '');
