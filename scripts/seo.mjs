/*
 * SEO-01: writes robots.txt and, only when the public address is known, the
 * sitemap. The address comes from PUBLIC_SITE_URL: no domain is assumed, so a
 * build without it has no canonical links or sitemap. Staging stays out of
 * search engines through the X-Robots-Tag header in netlify.toml, which
 * crawlers must be able to fetch pages to see: nothing is disallowed here.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, URL } from 'node:url';

/** Pages meant to be indexed, with their other language versions. */
export const indexable = [
  { path: '/' },
  { path: '/acerca-de/' },
  { path: '/como-funciona/', en: '/en/how-it-works/' },
  { path: '/en/how-it-works/', es: '/como-funciona/' },
];

/** The configured address, or undefined. Anything but an https origin fails. */
export function siteUrl(value) {
  if (!value) return undefined;
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.pathname !== '/' || url.search) {
    throw new Error('PUBLIC_SITE_URL must be an https origin');
  }
  return url.origin;
}

export const robots = (site) =>
  `User-agent: *\nAllow: /\n${site ? `\nSitemap: ${site}/sitemap.xml\n` : ''}`;

export const sitemap = (site) =>
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  indexable
    .map((page) => `  <url><loc>${site}${page.path}</loc></url>\n`)
    .join('') +
  '</urlset>\n';

export default function seo(site) {
  return {
    name: 'enclaro-seo',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const dist = fileURLToPath(dir);
        writeFileSync(join(dist, 'robots.txt'), robots(site));
        if (site) writeFileSync(join(dist, 'sitemap.xml'), sitemap(site));
      },
    },
  };
}
