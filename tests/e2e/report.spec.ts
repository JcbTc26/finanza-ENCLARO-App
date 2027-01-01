/* REPORT-01: the PDF report, printed by the browser from what is on screen. */
import { readFile } from 'node:fs/promises';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { finish, next, start, title, type Reply } from './helpers';

const download = (page: Page, name = 'Descargar informe PDF') =>
  page.getByRole('button', { name }).click();

/** Replaces the print dialog, which no test can drive, with a counter. */
const stubPrint = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { printed: string[] };
    w.printed = [];
    window.print = () => {
      w.printed.push(document.title);
    };
  });
const printed = (page: Page) =>
  page.evaluate(() => (window as unknown as { printed: string[] }).printed);

/** Renders the document as the browser would save it; returns its pages. */
async function pdf(page: Page, info: TestInfo, name: string) {
  const path = info.outputPath(`${name}.pdf`);
  await page.pdf({ path, preferCSSPageSize: true });
  const raw = (await readFile(path)).toString('latin1');
  // A4 in points, whatever paper the browser would default to.
  expect(raw).toMatch(/\/MediaBox\s*\[0 0 59[45](\.\d+)? 84[12](\.\d+)?\]/);
  return raw.match(/\/Type\s*\/Page\b/g)!.length;
}

/** Nothing of the printed document is wider than the A4 text column. */
async function overflows(page: Page) {
  // 210 mm less 14 mm of margin on each side, at 96 dpi.
  await page.setViewportSize({ width: 688, height: 1000 });
  await page.emulateMedia({ media: 'print' });
  const wide = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.pdf *')]
      .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
      .map((el) => el.outerHTML.slice(0, 120)),
  );
  await page.emulateMedia({ media: null });
  return wide;
}

const alone: Reply[] = [
  [/Con quién vives/, 'Sin nadie más'],
  [/dependen/, { fill: '0' }],
  [/Tienes ingresos/, 'Sí'],
  [/cantidad parecida/, 'Sí, es parecida'],
  [/Qué deudas/, { check: ['Ninguna'] }],
];

test('personal: informe A4 con importes grandes y datos sin facilitar', async ({
  page,
}, info) => {
  await stubPrint(page);
  await start(page, 'Finanzas personales');
  await finish(page, [
    ...alone,
    [/tus ingresos netos/, { fill: '999.999.999' }],
    [/^Vivienda/, { fill: '888.888.888' }],
    [/^Ocio/, { fill: '77.777.777' }],
  ]);
  const doc = page.locator('body > .pdf');
  // Nothing is built until it is asked for.
  await expect(doc).toHaveCount(0);
  await download(page);
  await expect.poll(() => printed(page)).toHaveLength(1);
  expect((await printed(page))[0]).toMatch(/^ENCLARO-informe-\d{4}-\d\d-\d\d$/);
  await expect(doc).toBeHidden();
  const text = (await doc.textContent())!;
  for (const part of [
    'Evaluación del',
    'Resumen financiero',
    '999.999.999',
    'Faltan datos',
    'Problemas principales',
    'Datos que faltan y límites',
    'información financiera sensible',
    'Ninguna persona experta',
  ]) {
    expect(text).toContain(part);
  }
  expect(await overflows(page)).toEqual([]);
  expect(await pdf(page, info, 'personal')).toBeLessThanOrEqual(5);
  await download(page);
  await expect.poll(() => printed(page)).toHaveLength(2);
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
});

for (const mode of [
  'Finanzas familiares',
  'Evaluación personal y familiar',
] as const) {
  test(`${mode}: cada informe respeta los límites de su vista`, async ({
    page,
  }, info) => {
    await stubPrint(page);
    await page.goto('/evaluacion');
    const card = page.getByRole('radio', { name: new RegExp(`^${mode}`) });
    await expect(card).toBeEnabled();
    await card.check();
    await next(page).click();
    await page.getByRole('textbox').fill('Zacarías');
    await page.getByRole('button', { name: 'Empezar cuestionario' }).click();
    await finish(page, [
      [/personas adultas/, { fill: '2' }],
      [/dependen/, { fill: '0' }],
      [/Tienes ingresos|Tiene ingresos/, 'Sí'],
      [/cantidad parecida/, 'Sí, es parecida'],
      [/ingresos netos/, { fill: '900' }],
      [/otro ingreso/, { fill: '0' }],
      [/^Vivienda|^Suministros|^Alimentación|^Transporte/, { fill: '400' }],
      [
        /^Salud|^Educación|^Suscripciones|^Ocio|^Otros|^Anuales/,
        { fill: '50' },
      ],
      [/aportas tú/, { fill: '200' }],
      [/cosas solo tuyas|cosas solo suyas|cuánto es esencial/, { fill: '50' }],
      [/Qué deudas/, { check: ['Ninguna'] }],
      [/ahorra|ahorras|ahorro mensual/i, { fill: '0' }],
      [/no planificadas/, 'A menudo'],
    ]);
    const views =
      mode === 'Finanzas familiares'
        ? ['']
        : ['', 'Tu hogar', 'Para compartir'];
    const doc = page.locator('body > .pdf');
    let count = 0;
    for (const view of views) {
      if (view) {
        await page.getByRole('button', { name: view, exact: true }).click();
      }
      await expect(title(page)).toContainText(/diagnóstico/i);
      // The previous view's document is gone.
      await expect(doc).toHaveCount(0);
      await download(page);
      await expect.poll(() => printed(page)).toHaveLength(++count);
      const text = (await doc.textContent())!;
      expect(text).not.toMatch(/impulso|no planificada|Revisar un hábito/);
      if (view === 'Para compartir') {
        expect(text).not.toMatch(/Zacarías|solo sobre ti|Tus respuestas/);
      }
      expect(await overflows(page)).toEqual([]);
      expect(
        await pdf(page, info, `${mode}-${view || 'first'}`),
      ).toBeLessThanOrEqual(5);
    }
  });
}

test.describe('in English, offline', () => {
  test.use({ locale: 'en-GB', baseURL: 'http://127.0.0.1:4322' });

  test('the published build makes an English report with no network', async ({
    page,
    context,
  }, info) => {
    await stubPrint(page);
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
    const card = page.getByRole('radio', {
      name: /^Finanzas personales|^Personal finances/,
    });
    await expect(card).toBeEnabled();
    await page.locator('.app-header__lang').click();
    // The questionnaire is answered in Spanish, then the language is switched.
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await card.check();
    await next(page).click();
    await page.getByRole('button', { name: 'Empezar cuestionario' }).click();
    await finish(page, [...alone, [/tus ingresos netos/, { fill: '1.800' }]]);
    await page.locator('.app-header__lang').click();
    await download(page, 'Download PDF report');
    await expect.poll(() => printed(page)).toHaveLength(1);
    expect((await printed(page))[0]).toMatch(/^ENCLARO-report-/);
    const doc = page.locator('body > .pdf');
    await expect(doc).toContainText('Financial summary');
    await expect(doc).toContainText('sensitive financial information');
    expect(await doc.textContent()).not.toMatch(
      /[¿¡]|\b(los|las|que|para|con|gastos?|ingresos?|deudas?|mes)\b/i,
    );
    const logo = doc.locator('img');
    expect(
      await logo.evaluate((i) => (i as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(0);
    await pdf(page, info, 'english');
  });
});
