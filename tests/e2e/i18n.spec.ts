/* I18N-01: the two languages. The other specs run in es-ES. */
import { expect, test, type Page } from '@playwright/test';
import {
  answer,
  audit,
  checkLayout,
  finish,
  section,
  start,
  title,
} from './helpers';

/** Words that only Spanish text would carry on an English screen. */
const spanish =
  /[¿¡]|\b(los|las|que|para|con|una|gastos?|ingresos?|cuotas?|deudas?|dinero|hogar|mes)\b/i;
/** Official names stay in Spanish. */
const names =
  /Banco de España|Finanzas para Todos|Español|Ingreso Mínimo Vital/g;

const shown = async (page: Page) =>
  (await page.locator('body').innerText()).replace(names, '');
const storage = (page: Page) =>
  page.evaluate(() => ({
    local: { ...localStorage },
    other: sessionStorage.length + document.cookie.length,
  }));
const toggle = (page: Page) => page.locator('.app-header__lang');
const choose = (page: Page, name: 'Español' | 'English') =>
  page.locator('.site-header__nav').getByRole('button', { name }).click();

test.describe('navegador en inglés', () => {
  test.use({ locale: 'en-GB' });

  test('detects English, stores nothing until a choice is made', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveTitle(
      'ENCLARO — Free personal and household finance check',
    );
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'unfiltered',
    );
    expect(await shown(page)).not.toMatch(spanish);
    await audit(page);
    expect(await storage(page)).toEqual({ local: {}, other: 0 });

    await page.goto('/acerca-de');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('About');
    expect(await shown(page)).not.toMatch(spanish);

    await page.goto('/');
    await choose(page, 'Español');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    expect(await storage(page)).toEqual({
      local: { 'enclaro-lang': 'es' },
      other: 0,
    });
    // The choice wins over the browser's language.
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'sin filtros',
    );
  });

  test('English amounts are read as the same figures', async ({ page }) => {
    await page.goto('/evaluacion');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    const card = page.getByRole('radio', { name: /^Personal finances/ });
    await expect(card).toBeEnabled();
    await card.check();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'Start the questionnaire' }).click();
    expect(await shown(page)).not.toMatch(spanish);
    await audit(page);
    await checkLayout(page);
  });
});

test('cambiar de idioma no pierde respuestas ni cambia las cifras', async ({
  page,
}) => {
  await start(page, 'Finanzas personales');
  await expect(toggle(page)).toHaveText(/EN/);
  await finish(page, [
    [/Con quién vives/, 'Sin nadie más'],
    [/dependen/, { fill: '0' }],
    [/Tienes ingresos/, 'Sí'],
    [/cantidad parecida/, 'Sí, es parecida'],
    [/tus ingresos netos/, { fill: '1.800,50' }],
    [/Qué deudas/, { check: ['Ninguna'] }],
    [/pagar gastos básicos/, 'Nunca'],
    [/^Alimentación/, { fill: '300' }],
  ]);
  const amounts = (text: string) =>
    (text.match(/\d[\d.,]*/g) ?? []).map((n) => n.replace(/[.,]/g, ''));
  const before = await page.locator('main').innerText();
  await expect(page.locator('main')).toContainText('1.800,50 €');

  await toggle(page).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(title(page)).toContainText('Your assessment');
  await expect(page.locator('main')).toContainText('€1,800.50');
  expect(await shown(page)).not.toMatch(spanish);
  const after = await page.locator('main').innerText();
  expect(amounts(after).sort()).toEqual(amounts(before).sort());
  await audit(page);

  for (const name of ['Plan for improvement', 'Answers']) {
    await page.getByRole('button', { name, exact: true }).click();
    for (const summary of await page.locator('main summary').all()) {
      if (await summary.isVisible()) await summary.click();
    }
    expect(await shown(page), name).not.toMatch(spanish);
  }
  expect((await storage(page)).local).toEqual({ 'enclaro-lang': 'en' });

  await toggle(page).click();
  await section(page, 'Diagnóstico');
  await expect(page.locator('main')).toContainText('1.800,50 €');
});

test('lo escrito a medias sobrevive al cambio de idioma', async ({ page }) => {
  await start(page, 'Finanzas personales');
  const amount = page.locator('input[inputmode="decimal"]:visible').first();
  for (let i = 0; i < 20 && !(await amount.count()); i++) {
    await answer(page, [
      [/Con quién vives/, 'Sin nadie más'],
      [/Tienes ingresos/, 'Sí'],
      [/cantidad parecida/, 'Sí, es parecida'],
    ]);
  }
  await amount.fill('1.250,5');
  await toggle(page).click();
  await expect(amount).toHaveValue('1,250.5');
  await toggle(page).click();
  await expect(amount).toHaveValue('1.250,5');
});

test.describe('sin conexión', () => {
  test.use({ baseURL: 'http://127.0.0.1:4322' });

  test('both languages work offline and only the choice is stored', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise((resolve) =>
          navigator.serviceWorker.addEventListener('controllerchange', resolve),
        );
      }
    });
    await context.setOffline(true);
    await page.goto('/evaluacion/');
    const card = page.getByRole('radio', { name: /^Finanzas personales/ });
    await expect(card).toBeEnabled();
    await card.check();
    await toggle(page).click();
    await expect(
      page.getByRole('radio', { name: /^Personal finances/ }),
    ).toBeChecked();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(
      page.getByRole('radio', { name: /^Personal finances/ }),
    ).toBeEnabled();
    expect((await storage(page)).local).toEqual({ 'enclaro-lang': 'en' });

    // Restricted features stay out of the published build in both languages.
    await page.goto('/acerca-de/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('a[href*="ko-fi"]')).toHaveCount(0);
  });
});
