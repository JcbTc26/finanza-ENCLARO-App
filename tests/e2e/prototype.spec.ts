import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({ viewport: { width: 390, height: 844 } });

async function open(page: Page) {
  await page.goto('/prototipo/evaluacion');
  await expect(page.getByRole('button', { name: 'Continuar' })).toBeEnabled();
}
const next = (page: Page) =>
  page.getByRole('button', { name: 'Continuar' }).click();
const heading = (page: Page) => page.getByRole('heading', { level: 1 });

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
}

test('avanza, valida y conserva las respuestas al volver', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('progressbar')).toHaveAccessibleName(
    'Paso 1 de 3',
  );
  await audit(page);
  await page.getByRole('textbox').fill('Ana');
  await next(page);

  await expect(heading(page)).toBeFocused();
  await next(page);
  await expect(page.getByRole('alert')).toContainText('Elige una opción');
  await audit(page);
  await page.getByRole('radio', { name: /hogar/ }).check();
  await next(page);

  const number = page.getByRole('textbox', { name: 'Número de ejemplo' });
  await expect(number).toHaveAttribute('inputmode', 'decimal');
  await number.fill('abc');
  await next(page);
  await expect(number).toHaveAttribute('aria-invalid', 'true');
  await expect(number).toBeFocused();
  await audit(page);

  await page.getByRole('button', { name: 'Volver al paso anterior' }).click();
  await expect(page.getByRole('radio', { name: /hogar/ })).toBeChecked();
  await page.goBack();
  await expect(page.getByRole('textbox')).toHaveValue('Ana');
});

test('se completa solo con teclado y no guarda nada', async ({
  page,
  context,
}) => {
  await open(page);
  await page.getByRole('textbox').press('Enter');
  await expect(heading(page)).toHaveText('¿Qué quieres mirar?');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await page.getByRole('textbox').fill('25,50');
  await page.getByRole('textbox').press('Enter');
  await expect(heading(page)).toHaveText('Hasta aquí el prototipo.');
  await audit(page);
  await expect(page).toHaveURL(/\/prototipo\/evaluacion$/);
  expect(await context.cookies()).toEqual([]);
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
});

for (const [width, height] of [
  [320, 568],
  [430, 932],
  // Roughly the space left above an open virtual keyboard
  [390, 420],
] as const) {
  test(`cabe y se puede tocar a ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    await page.getByRole('textbox').focus();
    await expect(page.getByRole('textbox')).toBeInViewport({ ratio: 1 });
    await expect(
      page.getByRole('button', { name: 'Continuar' }),
    ).toBeInViewport({ ratio: 1 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      ),
    ).toBe(false);
    for (const target of await page.locator('a, button, input').all()) {
      const box = await target.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  });
}
