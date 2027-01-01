import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function check(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    ),
  ).toBe(false);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
}

for (const width of [320, 375, 768, 1280]) {
  test(`«Acerca de» se alcanza desde el menú a ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    const external: string[] = [];
    page.on('request', (r) => {
      if (!r.url().startsWith('http://127.0.0.1:4321/')) external.push(r.url());
    });
    await page.goto('/');
    await expect(page.getByRole('link', { name: /Ko-fi/ })).toHaveCount(0);

    const mobile = width <= 600;
    if (mobile) {
      await page.locator('.site-menu summary').focus();
      await page.keyboard.press('Enter');
    }
    const nav = page.getByRole('navigation', {
      name: mobile ? 'Navegación móvil' : 'Navegación principal',
    });
    await nav.getByRole('link', { name: 'Acerca de' }).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/acerca-de\/?$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Acerca de',
    );
    await expect(page.getByRole('main')).toContainText('Jose Carlos Dev');

    // The dev server shows the support block; published builds do not yet.
    const link = page.getByRole('link', { name: /Apoyar en Ko-fi/ });
    await expect(link).toHaveAttribute(
      'href',
      'https://ko-fi.com/josecarlosdev',
    );
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(page.getByRole('main')).toContainText(
      'completamente opcional',
    );
    expect(external).toEqual([]);
    await check(page);
  });
}

test('desde «Acerca de» el menú vuelve a las secciones de la portada', async ({
  page,
}) => {
  await page.goto('/acerca-de');
  await page
    .getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('link', { name: 'Privacidad' })
    .click();
  await expect(page).toHaveURL(/\/#privacidad$/);
});

test('«Acerca de» muestra la versión, quién lo desarrolla y el año', async ({
  page,
}) => {
  await page.goto('/acerca-de');
  const main = page.locator('main');
  await expect(main).toContainText('Jose Carlos Dev');
  await expect(main).toContainText(/Versión\s*\d+\.\d+\.\d+/);
  await expect(page.locator('[data-year]')).toHaveText(
    String(new Date().getFullYear()),
  );
});
