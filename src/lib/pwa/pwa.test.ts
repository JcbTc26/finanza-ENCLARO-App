import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { urlFor } from '../../../scripts/pwa.mjs';

const read = (path: string) => readFileSync(path, 'utf8');

describe('P08: installable app', () => {
  it('declares a complete identity and icons that exist', () => {
    const manifest = JSON.parse(read('public/manifest.webmanifest'));
    expect(manifest).toMatchObject({
      name: 'ENCLARO',
      id: '/',
      start_url: '/',
      scope: '/',
      display: 'standalone',
    });
    const icons = manifest.icons as {
      src: string;
      sizes: string;
      purpose?: string;
    }[];
    for (const size of ['192x192', '512x512']) {
      expect(icons.some((i) => i.sizes === size)).toBe(true);
    }
    expect(icons.some((i) => i.purpose === 'maskable')).toBe(true);
    for (const icon of icons)
      expect(existsSync(`public${icon.src}`)).toBe(true);
  });

  it('precaches only pages and static files of the app', () => {
    expect(urlFor('index.html')).toBe('/');
    expect(urlFor('evaluacion/index.html')).toBe('/evaluacion/');
    // The manager works offline in the builds that include it (FM-02).
    expect(urlFor('gestor/index.html')).toBe('/gestor/');
    expect(urlFor('_astro/x.js')).toBe('/_astro/x.js');
    expect(urlFor('brand/icon-192.png')).toBe('/brand/icon-192.png');
    expect(urlFor('sw.js')).toBeNull();
    expect(urlFor('otro/informe.json')).toBeNull();
  });

  it('never writes to a cache while in use, nor forces an update', () => {
    const worker = read('src/lib/pwa/sw.js');
    expect(worker).not.toMatch(/\.put\(|\.add\(|skipWaiting|indexedDB/);
    expect(worker.match(/addAll/g)).toHaveLength(1);
  });

  it('keeps pages unable to send data', () => {
    expect(read('src/components/Pwa.astro')).toContain(
      `content="connect-src 'none'"`,
    );
    expect(read('netlify.toml')).toContain("connect-src 'self'");
    expect(read('src/lib/pwa/client.ts')).not.toMatch(
      /localStorage|sessionStorage|indexedDB|fetch\(|sendBeacon/,
    );
  });
});
