import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('los botones principales abren la evaluación', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Tus finanzas,',
  );
  const links = page.getByRole('link', { name: 'Empezar evaluación' });
  await expect(links).toHaveCount(3);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('href', '/evaluacion');
  }
  await expect(page.locator('#como-funciona')).toContainText(
    'no pone nota a tus finanzas',
  );
  await page.getByRole('main').getByRole('link').first().click();
  await expect(page).toHaveURL(/\/evaluacion\/?$/);
});

test('la portada no pide datos ni guarda nada', async ({ page, context }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('form, input, select, textarea')).toHaveCount(0);
  // The only buttons choose the language.
  await expect(page.locator('button:not([data-lang])')).toHaveCount(0);
  expect(await context.cookies()).toEqual([]);
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
});

for (const width of [320, 375, 390, 768, 861, 1280, 1440]) {
  test(`sin desbordamiento horizontal a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(
      page.locator('.hero').getByRole('link', {
        name: 'Empezar evaluación',
      }),
    ).toBeVisible();
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);
  });
}

test('navegación por teclado y accesibilidad automatizada', async ({
  page,
}) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('link', { name: 'Saltar al contenido' }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#contenido$/);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});

test('la página no solicita recursos a terceros', async ({ page }) => {
  const externalRequests: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith('http://127.0.0.1:4321/')) {
      externalRequests.push(request.url());
    }
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(externalRequests).toEqual([]);
});

test('el diagnóstico de la portada se identifica como ejemplo', async ({
  page,
}) => {
  await page.goto('/');
  const preview = page.getByRole('figure', { name: 'Ejemplo de resumen' });
  await expect(preview).toContainText('Posible señal de alerta');
  await expect(
    preview.getByText(
      'Datos ilustrativos. No es una evaluación de tus finanzas.',
    ),
  ).toBeVisible();
});

test('el menú móvil funciona con teclado', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  const toggle = page.locator('.site-menu summary');
  const link = page
    .getByRole('navigation', { name: 'Navegación móvil' })
    .getByRole('link', { name: 'Privacidad' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(link).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(link).toBeHidden();
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Enter');
  await link.click();
  await expect(page).toHaveURL(/#privacidad$/);
  await expect(link).toBeHidden();
});

for (const width of [320, 390, 430]) {
  test(`objetivos táctiles de 44px en móvil a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    const targets = page.locator('a:visible:not(.skip-link), summary:visible');
    for (const target of await targets.all()) {
      const box = await target.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  });
}

test('en horizontal el contenido respeta la zona segura', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { top: 0, bottom: 21, left: 47, right: 47 },
  });
  await page.goto('/');
  const logo = await page.locator('.site-header img').boundingBox();
  expect(logo!.x).toBeGreaterThanOrEqual(47);
  const heading = await page.getByRole('heading', { level: 1 }).boundingBox();
  expect(heading!.x).toBeGreaterThanOrEqual(47);
});
