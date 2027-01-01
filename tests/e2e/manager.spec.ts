/* FM-02/03: the financial manager, which exists only in development builds. */
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import {
  audit as check,
  checkLayout,
  finish,
  start,
  title,
  type Reply,
} from './helpers';

/** The sticky section bar is unstuck for axe, as the assessment's bar is. */
async function audit(page: Page) {
  const bar = await page.addStyleTag({
    content: '.fm-nav { position: static !important }',
  });
  await check(page);
  await bar.evaluate((node) => (node as Element).remove());
}

const stored = (page: Page) =>
  page.evaluate(async () => ({
    databases: (await indexedDB.databases()).map((d) => d.name),
    local: Object.keys(localStorage),
    other: sessionStorage.length + document.cookie.length,
  }));

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });

async function accept(page: Page) {
  await page.goto('/gestor');
  await button(page, 'Guardar en este dispositivo').click();
  await expect(title(page)).toHaveText('Mi presupuesto');
}

/** Concept, amount and, unless monthly, the frequency. */
async function add(
  page: Page,
  kind: string,
  concept: string,
  amount: string,
  frequency?: string,
) {
  await page.getByRole('radio', { name: kind, exact: true }).check();
  await page.getByLabel('Concepto').fill(concept);
  await page.getByLabel('Importe en euros').fill(amount);
  if (frequency) await page.getByLabel('Frecuencia').selectOption(frequency);
  await button(page, 'Guardar').click();
}

test('nada se guarda antes de aceptar', async ({ page }) => {
  await page.goto('/gestor');
  await expect(title(page)).toContainText('en este dispositivo');
  await audit(page);
  await checkLayout(page);
  expect(await stored(page)).toEqual({ databases: [], local: [], other: 0 });
});

for (const width of [320, 375, 768, 1280]) {
  test(`movimientos, presupuesto y persistencia a ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await accept(page);
    await button(page, 'Añadir ingreso').click();
    await add(page, 'Ingreso', 'Nómina', '1.800');
    await button(page, 'Añadir').click();
    await add(page, 'Gasto', 'Alquiler', '650');
    await button(page, 'Añadir').click();
    await add(page, 'Gasto', 'Seguro del coche', '300', 'yearly');
    const main = page.locator('main');
    await expect(main).toContainText('1.150 €');
    await expect(main).toContainText('Pagos sin mes asignado: 1');
    await audit(page);
    await checkLayout(page);

    await button(page, 'Presupuesto').click();
    await expect(main).toContainText('Sin mes asignado');
    await expect(main).toContainText('300 € al año');
    const rent = main.locator('details', { hasText: 'Alquiler' });
    await rent.locator('summary').click();
    await rent.getByLabel('Importe real').fill('662,50');
    await rent.getByLabel('Importe real').press('Enter');
    await expect(main).toContainText('Real: 662,50 €');
    // The row stays open after saving.
    await rent.getByLabel('Previsto solo este mes').fill('700');
    await rent.getByLabel('Previsto solo este mes').press('Enter');
    await expect(main).toContainText('Cambiado solo este mes');
    await audit(page);
    await checkLayout(page);
    await button(page, 'Este mes fue como estaba previsto').click();
    await expect(main).toContainText('Mes confirmado.');
    await button(page, 'Año').click();
    await expect(main).toContainText('21.600 €');
    await audit(page);
    await checkLayout(page);

    await page.reload();
    await expect(main).toContainText('1.100 €');
    expect(await stored(page)).toEqual({
      databases: ['enclaro-manager'],
      local: [],
      other: 0,
    });

    // The same data in English, with the same figures.
    await page.locator('.app-header__lang').click();
    await expect(title(page)).toHaveText('My budget');
    await expect(main).toContainText('€1,100');
    await audit(page);
  });
}

test('copia cifrada, borrado y restauración', async ({ page }) => {
  await accept(page);
  await button(page, 'Añadir ingreso').click();
  await add(page, 'Ingreso', 'Nómina secreta', '1.234');
  await button(page, 'Ajustes').click();
  await page.getByLabel('Contraseña de la copia').first().fill('caballo-grapa');
  await page.getByLabel('Repite la contraseña').fill('caballo-grapa');
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    button(page, 'Guardar copia').click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/^ENCLARO-copia-\d{4}-\d\d-\d\d/);
  const path = await file.path();
  const text = await readFile(path, 'utf8');
  expect(text).not.toContain('secreta');
  await audit(page);
  await checkLayout(page);

  await page.getByLabel(/Escribe BORRAR/).fill('BORRAR');
  await button(page, 'Borrar mi presupuesto').click();
  await expect(title(page)).toContainText('en este dispositivo');
  expect((await stored(page)).databases).toEqual([]);

  await button(page, 'Guardar en este dispositivo').click();
  await button(page, 'Ajustes').click();
  const restore = page.locator('[aria-labelledby="fm-restore"]');
  await restore.getByLabel('Archivo de copia').setInputFiles(path);
  await restore.getByLabel('Contraseña de la copia').fill('equivocada!');
  await button(page, 'Comprobar copia').click();
  await expect(restore).toContainText('No se ha cambiado nada');
  await restore.getByLabel('Contraseña de la copia').fill('caballo-grapa');
  await button(page, 'Comprobar copia').click();
  await button(page, 'Sustituir mis datos').click();
  await expect(restore).toContainText('Copia restaurada');
  await button(page, 'Presupuesto').click();
  await expect(page.locator('main')).toContainText('Nómina secreta');
});

test('una ventana desactualizada no pisa los datos', async ({
  page,
  context,
}) => {
  await accept(page);
  const other = await context.newPage();
  await other.goto('/gestor');
  await button(other, 'Añadir gasto').click();
  await add(other, 'Gasto', 'Primero', '10');
  await button(page, 'Añadir ingreso').click();
  await add(page, 'Ingreso', 'Segundo', '20');
  await expect(page.getByRole('alert')).toContainText('otra ventana');
  await button(page, 'Presupuesto').click();
  await expect(page.locator('main')).toContainText('Primero');
  await expect(page.locator('main')).not.toContainText('Segundo');
});

const alone: Reply[] = [
  [/Con quién vives/, 'Sin nadie más'],
  [/dependen/, { fill: '0' }],
  [/Tienes ingresos/, 'Sí'],
  [/cantidad parecida/, 'Sí, es parecida'],
  [/tus ingresos netos/, { fill: '1.500' }],
  [/^Alimentación/, { fill: '250' }],
  [/Qué deudas/, { check: ['Ninguna'] }],
];

test('copiar de la evaluación solo tras confirmarlo', async ({ page }) => {
  await start(page, 'Finanzas personales');
  await finish(page, alone);
  await button(page, 'Copiar a mi presupuesto').click();
  const panel = page.locator('[aria-labelledby="fm-import"]');
  await expect(panel).toContainText('No está cifrado');
  await expect(panel.getByRole('checkbox')).toHaveCount(2);
  expect((await stored(page)).databases).toEqual([]);
  await audit(page);
  await button(page, 'Guardar en este dispositivo y copiar').click();
  await expect(panel).toContainText('Copiados: 2.');
  await page.goto('/gestor');
  await expect(page.locator('main')).toContainText('1.250 €');
});

test.describe('compilación pública', () => {
  test.use({ baseURL: 'http://127.0.0.1:4322' });

  test('no contiene el gestor', async ({ page }) => {
    const response = await page.goto('/gestor');
    expect(response?.status()).toBe(404);
    await start(page, 'Finanzas personales');
    await finish(page, alone);
    await expect(page.locator('[aria-labelledby="fm-import"]')).toHaveCount(0);
  });
});
