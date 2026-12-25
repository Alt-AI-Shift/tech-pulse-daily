// Shared build settings. Env: SITE_BASE (path prefix, default "/"), SITE_URL (full origin+path, for RSS/sitemap/OG),
// SITE_OUT (folder to write and check, default dist/)
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const OUT = path.resolve(ROOT, process.env.SITE_OUT || 'dist');
export const MEDIA = path.join(ROOT, '.cache', 'media');
export const config = JSON.parse(readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));

// always one slash at each end: "//" would point at another website
export const BASE = `/${process.env.SITE_BASE ?? ''}/`.replace(/\/{2,}/g, '/');
export const SITE_URL = (process.env.SITE_URL || config.siteUrl || '').replace(/\/+$/, '');
export const abs = (p) => (SITE_URL ? SITE_URL + '/' : BASE) + p.replace(/^\//, '');
