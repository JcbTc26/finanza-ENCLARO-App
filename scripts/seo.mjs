/*
 * SEO-01: writes robots.txt and, only when the public address is known, the
 * sitemap. The address comes from PUBLIC_SITE_URL: no domain is assumed, so a
 * build without it has no canonical links or sitemap. Staging stays out of
 * search engines through the X-Robots-Tag header in netlify.toml, which search
 * crawlers can only see if they are allowed to fetch the pages.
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

/*
 * GEO-02: search and answer engines may read the public pages; crawlers that
 * gather training data are refused where the operator gives them their own
 * token. Sources and caveats: docs/SEO-GEO-STRATEGY.md. robots.txt is a
 * request, not access control: nothing private is ever published.
 */
export const searchCrawlers = [
  'Googlebot',
  'Bingbot',
  'OAI-SearchBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Applebot',
  'DuckAssistBot',
  'MistralAI-Index',
  'Amzn-SearchBot',
  'meta-webindexer',
];
export const trainingCrawlers = [
  'GPTBot',
  'Google-Extended',
  'ClaudeBot',
  'Applebot-Extended',
  'CCBot',
  'meta-externalagent',
  'Amazonbot',
  'MistralAI-Training',
];

const group = (agents, rule) =>
  `${agents.map((agent) => `User-agent: ${agent}\n`).join('')}${rule}\n`;

export const robots = (site) =>
  [
    group(searchCrawlers, 'Allow: /'),
    group(trainingCrawlers, 'Disallow: /'),
    group(['*'], 'Allow: /'),
    ...(site ? [`Sitemap: ${site}/sitemap.xml\n`] : []),
  ].join('\n');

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
