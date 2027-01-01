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
    await rent.getByLabel('Solo este mes').fill('700');
    await rent.getByLabel('Solo este mes').press('Enter');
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

test('primer presupuesto, categorías, importes reales y evolución', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await accept(page);
  await button(page, 'Añadir ingreso').click();
  // A new movement starts in the concept; Enter moves on and then saves.
  await expect(page.getByLabel('Concepto')).toBeFocused();
  await button(page, 'Nómina').click();
  await page.keyboard.type('2.000');
  await page.keyboard.press('Enter');
  await button(page, 'Añadir').click();
  await page.getByRole('radio', { name: 'Gasto', exact: true }).check();
  await button(page, 'Comida').click();
  await page.keyboard.type('300');
  await page.keyboard.press('Enter');
  const main = page.locator('main');
  await expect(main.locator('.fm-big')).toHaveText('1.700 €');

  await button(page, 'Presupuesto').click();
  await expect(main).toContainText('Libre previsto');
  await main.getByText('Gastos por categoría').click();
  await expect(main.locator('.fm-categories')).toContainText('Alimentación');
  await button(page, 'Apuntar importes reales').click();
  await main.getByLabel('Comida (previsto 300 €)').fill('280');
  await main.getByLabel('Comida (previsto 300 €)').press('Enter');
  await expect(main).toContainText('1 de 2 apuntados');
  await main.getByLabel('Nómina (previsto 2.000 €)').fill('2.000');
  await main.getByLabel('Nómina (previsto 2.000 €)').press('Enter');
  await expect(main).toContainText('Real: 1.720 €');
  await button(page, 'Terminar').click();

  // The usual amount changes from this month on.
  const food = main.locator('details', { hasText: 'Comida' }).first();
  await food.locator('summary').click();
  await food.getByLabel('Importe habitual, desde ahora').fill('350');
  await food.getByLabel('Importe habitual, desde ahora').press('Enter');
  await expect(main.locator('.fm-summary')).toContainText('1.650 €');
  await audit(page);
  await checkLayout(page);

  await button(page, 'Evolución').click();
  await expect(title(page)).toHaveText('Evolución financiera');
  await expect(main).toContainText('Meses cerrados: 1.');
  await expect(main).toContainText('Real: 1.720 €');
  await audit(page);
  await checkLayout(page);

  // Text at 200 %: nothing spills sideways.
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  for (const tab of ['Inicio', 'Presupuesto', 'Evolución', 'Ajustes']) {
    await button(page, tab).click();
    await checkLayout(page);
  }
});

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
  await expect(panel).toContainText('Copiados: 2. Sustituidos: 0.');
  await page.goto('/gestor');
  await expect(page.locator('main')).toContainText('1.250 €');

  // The same figures again: nothing is offered twice (UX-10).
  page.on('dialog', (dialog) => void dialog.accept());
  await start(page, 'Finanzas personales');
  await finish(page, alone);
  await button(page, 'Copiar a mi presupuesto').click();
  await expect(panel).toContainText('Ya está en tu presupuesto');
  for (const box of await panel.getByRole('checkbox').all()) {
    await expect(box).toBeDisabled();
  }
  await expect(button(page, 'Copiar lo marcado')).toBeDisabled();
});

test('un posible duplicado se pregunta y por defecto no se copia', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await accept(page);
  await button(page, 'Añadir ingreso').click();
  await add(page, 'Ingreso', 'Nómina', '1.400');
  await expect(page.locator('main')).toContainText('1.400 €');

  await start(page, 'Finanzas personales');
  await finish(page, alone);
  await button(page, 'Copiar a mi presupuesto').click();
  const panel = page.locator('[aria-labelledby="fm-import"]');
  await expect(panel).toContainText('Parece que ya lo tienes apuntado');
  await expect(panel).toContainText('Nómina');
  await expect(
    panel.getByRole('radio', { name: 'Conservar lo que tengo' }),
  ).toBeChecked();
  await audit(page);
  await checkLayout(page);
  await panel
    .getByRole('radio', {
      name: 'Sustituirlo por lo copiado (nombre, importe y frecuencia)',
    })
    .check();
  await button(page, 'Copiar lo marcado').click();
  await expect(panel).toContainText('Copiados: 1. Sustituidos: 1.');
});

for (const width of [320, 375, 768, 1280]) {
  test(`las dos funciones se distinguen a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const main = page.getByRole('main');
    await expect(
      main.getByRole('heading', { name: 'Salud financiera' }),
    ).toBeVisible();
    await expect(
      main.getByRole('link', { name: 'Abrir mis finanzas' }),
    ).toHaveAttribute('href', '/gestor');
    await check(page);
    await checkLayout(page);
    expect(await stored(page)).toEqual({ databases: [], local: [], other: 0 });
  });
}

test('«Acerca de» se alcanza desde Mis finanzas y se vuelve', async ({
  page,
}) => {
  await accept(page);
  await button(page, 'Ajustes').click();
  await page.getByRole('link', { name: 'Acerca de' }).click();
  await expect(title(page)).toHaveText('Acerca de');
  await page.locator('summary', { hasText: 'Política de privacidad' }).click();
  await expect(page.getByRole('main')).toContainText('No está cifrado');
  await page
    .locator('summary', { hasText: 'Licencias y agradecimientos' })
    .click();
  await page.locator('summary', { hasText: 'Zod · MIT' }).click();
  await expect(page.getByRole('main')).toContainText('Colin McDonnell');
  await check(page);
  await page
    .getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('link', { name: 'Mis finanzas' })
    .click();
  await expect(title(page)).toHaveText('Mi presupuesto');
});

test.describe('compilación pública', () => {
  test.use({ baseURL: 'http://127.0.0.1:4322' });

  test('no contiene el gestor', async ({ page }) => {
    const response = await page.goto('/gestor');
    expect(response?.status()).toBe(404);
    for (const path of ['/', '/acerca-de']) {
      await page.goto(path);
      await expect(page.locator('a[href="/gestor"]')).toHaveCount(0);
      await expect(page.getByText(/mis finanzas/i)).toHaveCount(0);
    }
    await start(page, 'Finanzas personales');
    await finish(page, alone);
    await expect(page.locator('[aria-labelledby="fm-import"]')).toHaveCount(0);
  });
});
