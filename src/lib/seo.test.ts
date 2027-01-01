import { describe, expect, it } from 'vitest';
import { indexable, robots, siteUrl, sitemap } from '../../scripts/seo.mjs';

describe('SEO-01: public address', () => {
  it('assumes no domain', () => {
    expect(siteUrl(undefined)).toBeUndefined();
    expect(robots(undefined)).not.toContain('Sitemap');
    expect(robots(undefined)).not.toContain('Disallow');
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
