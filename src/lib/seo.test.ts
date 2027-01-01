import { describe, expect, it } from 'vitest';
import {
  indexable,
  robots,
  searchCrawlers,
  siteUrl,
  sitemap,
  trainingCrawlers,
} from '../../scripts/seo.mjs';

/** The rule that applies to a crawler: its own group, otherwise `*`. */
const ruleFor = (agent: string) => {
  const groups = robots(undefined).split('\n\n');
  const own = (name: string) =>
    groups.find((g) => g.split('\n').includes(`User-agent: ${name}`));
  return (own(agent) ?? own('*'))!.trim().split('\n').at(-1);
};

describe('GEO-02: crawler policy', () => {
  it('lets search engines in and refuses training crawlers', () => {
    for (const agent of ['Googlebot', 'Bingbot', 'OAI-SearchBot']) {
      expect(ruleFor(agent)).toBe('Allow: /');
    }
    for (const agent of ['GPTBot', 'Google-Extended']) {
      expect(ruleFor(agent)).toBe('Disallow: /');
    }
    for (const agent of searchCrawlers) expect(ruleFor(agent)).toBe('Allow: /');
    for (const agent of trainingCrawlers) {
      expect(ruleFor(agent)).toBe('Disallow: /');
    }
  });

  it('never blocks everyone', () => {
    expect(ruleFor('SomeOtherBot')).toBe('Allow: /');
  });
});

describe('SEO-01: public address', () => {
  it('assumes no domain', () => {
    expect(siteUrl(undefined)).toBeUndefined();
    expect(robots(undefined)).not.toContain('Sitemap');
  });

  it('accepts only an https origin', () => {
    expect(siteUrl('https://example.org/')).toBe('https://example.org');
    for (const bad of ['http://example.org', 'https://example.org/app']) {
      expect(() => siteUrl(bad)).toThrow();
    }
  });

  it('lists only indexable pages, never the assessment or the manager', () => {
    const xml = sitemap('https://example.org');
    expect(xml.match(/<loc>/g)).toHaveLength(indexable.length);
    expect(xml).toContain('<loc>https://example.org/en/how-it-works/</loc>');
    expect(xml).not.toMatch(/evaluacion|gestor/);
    expect(robots('https://example.org')).toContain(
      'Sitemap: https://example.org/sitemap.xml',
    );
  });
});
