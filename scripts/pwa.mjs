/*
 * P08: writes dist/sw.js after each build, with the exact files of that build.
 * The version is a hash of their contents, so every change is a new cache.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const PAGES = {
  'index.html': '/',
  'evaluacion/index.html': '/evaluacion/',
  'acerca-de/index.html': '/acerca-de/',
  'como-funciona/index.html': '/como-funciona/',
  'en/how-it-works/index.html': '/en/how-it-works/',
  '404.html': '/404.html',
  // Only exists in builds with the manager enabled (FM-02).
  'gestor/index.html': '/gestor/',
};

/** Public URL of a built file, or null if the app does not need it offline. */
export function urlFor(file) {
  if (PAGES[file]) return PAGES[file];
  if (file === 'manifest.webmanifest') return `/${file}`;
  return /^(_astro|brand)\//.test(file) ? `/${file}` : null;
}

export function writeWorker(dist) {
  const files = readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      relative(dist, join(entry.parentPath, entry.name)).split(sep).join('/'),
    )
    .filter((file) => urlFor(file))
    .sort();
  const hash = createHash('sha256');
  const template = readFileSync(
    new URL('../src/lib/pwa/sw.js', import.meta.url),
    'utf8',
  );
  hash.update(template);
  for (const file of files)
    hash.update(file).update(readFileSync(join(dist, file)));
  const worker = template
    .replace("'__VERSION__'", JSON.stringify(hash.digest('hex').slice(0, 12)))
    .replace("['__PRECACHE__']", JSON.stringify(files.map(urlFor)));
  writeFileSync(join(dist, 'sw.js'), worker);
}

export default {
  name: 'enclaro-pwa',
  hooks: {
    'astro:build:done': ({ dir }) => writeWorker(fileURLToPath(dir)),
  },
};
