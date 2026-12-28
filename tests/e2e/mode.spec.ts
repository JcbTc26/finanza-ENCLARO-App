import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({ viewport: { width: 390, height: 844 } });

const next = (page: Page) => page.getByRole('button', { name: 'Continuar' });
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name: new RegExp(`^${name}`) });

async function open(page: Page) {
  await page.goto('/evaluacion');
  await expect(radio(page, 'Mis finanzas personales')).toBeEnabled();
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
}

const modes = [
  {
    title: 'Mis finanzas personales',
    sections: ['Sobre ti'],
    absent: ['Sobre tu hogar', 'Las dos juntas'],
  },
  {
    title: 'Las finanzas de mi familia',
    sections: ['Sobre tu hogar'],
    absent: ['Sobre ti', 'Las dos juntas'],
  },
  {
    title: 'Mi economía y la de mi hogar',
    sections: ['Sobre ti', 'Sobre tu hogar', 'Las dos juntas'],
    absent: [],
  },
];

for (const mode of modes) {
  test(`modo «${mode.title}»: elegir, continuar y volver`, async ({ page }) => {
    await open(page);
    await expect(next(page)).toBeDisabled();
    await radio(page, mode.title).check();
    await next(page).click();

    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toHaveText(mode.title);
    await expect(heading).toBeFocused();
    for (const name of mode.sections) {
      await expect(
        page.getByRole('heading', { level: 2, name, exact: true }),
      ).toBeVisible();
    }
    for (const name of mode.absent) {
      await expect(
        page.getByRole('heading', { level: 2, name, exact: true }),
      ).toHaveCount(0);
    }
    await audit(page);

    await page.getByRole('button', { name: 'Volver al paso anterior' }).click();
    await expect(radio(page, mode.title)).toBeChecked();
    await expect(next(page)).toBeEnabled();
  });
}

test('se maneja con teclado y no guarda ni envía nada', async ({
  page,
  context,
}) => {
  const external: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith('http://127.0.0.1:4321/')) {
      external.push(request.url());
    }
  });
  await open(page);
  await audit(page);
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);

  await page.keyboard.press('Tab'); // Salir
  await page.keyboard.press('Tab');
  await expect(radio(page, 'Mis finanzas personales')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(radio(page, 'Las finanzas de mi familia')).toBeChecked();
  await page.keyboard.press('Tab');
  await expect(next(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Las finanzas de mi familia',
  );
  await page.goBack();
  await expect(radio(page, 'Las finanzas de mi familia')).toBeChecked();

  await expect(page).toHaveURL(/\/evaluacion$/);
  expect(await context.cookies()).toEqual([]);
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(external).toEqual([]);
});

for (const width of [320, 375, 390, 430]) {
  test(`selección de modo en móvil a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await open(page);
    await expect(next(page)).toBeInViewport({ ratio: 1 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      ),
    ).toBe(false);
    for (const target of await page.locator('a, button, label').all()) {
      const box = await target.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
    // The whole card is the target, not just the radio
    await page.getByText('Miembros, ingresos, gastos').click();
    await expect(radio(page, 'Las finanzas de mi familia')).toBeChecked();
  });
}

for (const [width, height] of [
  [375, 812],
  [390, 844],
  [430, 932],
] as const) {
  test(`las tres opciones se ven enteras a ${width}x${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    const actions = await page.locator('.app-actions').boundingBox();
    const cards = page.locator('.app-choice');
    await expect(cards).toHaveCount(3);
    for (const card of await cards.all()) {
      const box = await card.boundingBox();
      expect(box!.y + box!.height).toBeLessThanOrEqual(actions!.y);
    }
  });
}
