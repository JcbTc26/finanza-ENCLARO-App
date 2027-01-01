/* SEO-01 and GEO-01: what a crawler gets from the production build. */
import { expect, test } from '@playwright/test';
import { audit, checkLayout } from './helpers';

const BUILT = 'http://127.0.0.1:4322';
const pages = [
  ['/como-funciona/', 'es', 'Cómo funciona ENCLARO', '/en/how-it-works/'],
  ['/en/how-it-works/', 'en', 'How ENCLARO works', '/como-funciona/'],
] as const;

for (const [path, lang, heading, other] of pages) {
  // A browser in the other language must not change the page.
  test.describe(path, () => {
    test.use({ locale: lang === 'es' ? 'en-GB' : 'es-ES' });
    test('keeps its language and links the other one', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 720 });
      await page.goto(BUILT + path);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
      await expect(
        page.locator(`main a[hreflang][href="${other}"]`),
      ).toBeVisible();
      await expect(page.locator('main')).not.toContainText(/gestor|Ko-fi/i);
      await audit(page);
      await checkLayout(page);
    });
  });
}

test('robots, metadata and no assumed domain', async ({ page, request }) => {
  const robots = await request.get(`${BUILT}/robots.txt`);
  const rules = await robots.text();
  expect(rules).toMatch(/User-agent: GPTBot\n[^]*?Disallow: \/\n/);
  expect(rules).toContain('User-agent: *\nAllow: /\n');
  expect(rules).not.toContain('Sitemap');
  expect(robots.headers()['x-robots-tag']).toContain('noindex');
  await page.goto(BUILT);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
  const data = await page
    .locator('script[type="application/ld+json"]')
    .textContent();
  expect(JSON.parse(data!)).toMatchObject({
    '@type': 'WebApplication',
    name: 'ENCLARO',
  });
  await page.locator('a[href="/como-funciona/"]').first().click();
  await expect(page).toHaveURL(`${BUILT}/como-funciona/`);
});
