import { expect, test, type Page } from '@playwright/test';
import {
  audit,
  checkLayout,
  finish,
  start,
  title,
  type Reply,
} from './helpers';

/* P07.3, on the development server. Invented figures. */
const stable: Reply[] = [
  [/Con quién vives/, 'Sin nadie más'],
  [/dependen/, { fill: '0' }],
  [/Tienes ingresos|Tiene ingresos/, 'Sí'],
  [/cantidad parecida/, 'Sí, es parecida'],
  [/ingresos netos/, { fill: '2.500' }],
  [/estabilidad/, 'Estables'],
  [/situación laboral/, 'Contrato indefinido'],
  [/^Vivienda/, { fill: '500' }],
  [/^Alimentación/, { fill: '200' }],
  [/^Ocio/, { fill: '100' }],
  [/^Suministros|^Transporte|^Salud|^Educación/, { fill: '0' }],
  [/^Suscripciones|^Otros|^Anuales|^Gastos personales/, { fill: '0' }],
  [/Qué deudas/, { check: ['Ninguna'] }],
  [/disponible de inmediato/, 'No'],
  [/esenciales/, { check: ['Vivienda', 'Alimentación'] }],
  [/en cuentas y efectivo\?/, { fill: '12.000' }],
  [/ahorras en un mes/, { fill: '300' }],
  [/vencido y sin pagar/, 'No'],
  [/Recurres al crédito/, 'Nunca'],
  [/otros importes pendientes/, { fill: '0' }],
  [/¿Esperas que cambien/, 'Sin cambios'],
  [/¿Qué bienes o inversiones/, { check: ['Ninguno'] }],
  [/pagos grandes de los próximos tres meses/, { fill: '0' }],
];
const SECTION = 'Planificación y futuro financiero';

const preview = (page: Page) =>
  page.addInitScript(() => {
    (window as { enclaroReadinessPreview?: boolean }).enclaroReadinessPreview =
      true;
  });

async function open(page: Page) {
  await page
    .getByRole('button', { name: 'Plan de mejora', exact: true })
    .click();
  await page.getByRole('button', { name: 'Abrir esta sección' }).click();
  await expect(title(page)).toContainText(SECTION);
}

const area = (page: Page, name: string) => page.getByRole('region', { name });

const pick = (page: Page, id: string, label: string) =>
  page
    .locator(`[data-question="${id}"]`)
    .getByRole('radio', { name: label, exact: true })
    .check();

test('la sección no aparece si no se pide expresamente', async ({ page }) => {
  await start(page, 'Finanzas personales');
  await finish(page, stable);
  await page
    .getByRole('button', { name: 'Plan de mejora', exact: true })
    .click();
  await expect(title(page)).toContainText('plan de mejora');
  await expect(page.getByText(SECTION)).toHaveCount(0);
});

for (const width of [320, 375, 768, 1280]) {
  test(`cuatro áreas, preguntas opcionales y aprendizaje a ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await preview(page);
    await start(page, 'Finanzas personales');
    await finish(page, stable);
    const external: string[] = [];
    page.on('request', (r) => {
      if (!r.url().startsWith('http://127.0.0.1:4321/')) external.push(r.url());
    });
    await open(page);

    for (const name of [
      'Preparación financiera',
      'Capacidad de asumir pérdidas',
      'Tolerancia al riesgo',
      'Conocimientos financieros',
    ]) {
      await expect(area(page, name)).toBeVisible();
    }
    const readiness = area(page, 'Preparación financiera');
    await expect(readiness).toContainText('Base para planificar');
    await expect(readiness).toContainText('No es una señal para invertir');
    const capacity = area(page, 'Capacidad de asumir pérdidas');
    await expect(capacity).toContainText('No se puede valorar');
    await checkLayout(page);

    // Keyboard: open a group and answer with the arrow keys.
    await capacity.getByText('Plazo y efecto de una bajada').focus();
    await page.keyboard.press('Enter');
    await capacity
      .locator('[data-question="rk_horizon"] input')
      .first()
      .focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await pick(page, 'rk_loss_effect', 'Nada importante');
    await expect(capacity).toContainText('Sin limitaciones observadas');
    await expect(capacity).toContainText('No indica que puedas permitirte');

    const tolerance = area(page, 'Tolerancia al riesgo');
    await tolerance.getByText('Dos situaciones de ejemplo').click();
    await pick(page, 'rk_drop_reaction', 'Sacarlo todo');
    await pick(page, 'rk_drop_bearable', 'Más de 200 €');
    await expect(tolerance).toContainText('Se toma la más prudente');

    const knowledge = area(page, 'Conocimientos financieros');
    await knowledge.getByText('Seis preguntas cortas').click();
    await pick(page, 'rk_know_inflation', 'Lo mismo');
    await expect(knowledge).toContainText('Conviene repasar');
    await expect(knowledge).toContainText('se compran menos cosas');

    const learn = area(page, 'Para aprender');
    await expect(learn.locator('summary')).toHaveText([
      'Estabilidad financiera',
      'Ahorro y objetivos',
      'Inflación y poder de compra',
      'Riesgo y rentabilidad',
      'Diversificación',
      'Disponer del dinero',
      'Costes y pérdidas',
    ]);
    for (const summary of await learn.locator('summary').all()) {
      await summary.click();
    }
    await checkLayout(page);
    await audit(page);

    // Leaving and coming back keeps the answers; the plan is untouched.
    await page
      .getByRole('button', { name: 'Plan de mejora', exact: true })
      .click();
    await expect(title(page)).toContainText('plan de mejora');
    await page.getByRole('button', { name: 'Abrir esta sección' }).click();
    await expect(capacity).toContainText('Sin limitaciones observadas');
    expect(
      await page.evaluate(
        () =>
          localStorage.length + sessionStorage.length + document.cookie.length,
      ),
    ).toBe(0);
    expect(page.url()).not.toMatch(/rk_|\?/);
    expect(external).toEqual([]);
  });
}

test('hogar: lo propio se abre a propósito y no entra en el resumen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await preview(page);
  await start(page, 'Finanzas familiares');
  await finish(page, [[/personas adultas/, { fill: '2' }], ...stable]);
  await open(page);
  const tolerance = area(page, 'Tolerancia al riesgo');
  await expect(tolerance.getByText('Dos situaciones de ejemplo')).toBeHidden();
  await tolerance.getByText('Ver lo que es solo sobre ti').click();
  await expect(tolerance).toContainText('otra persona podría verlo');
  await tolerance.getByText('Dos situaciones de ejemplo').click();
  await pick(page, 'rk_drop_reaction', 'Esperar');
  await checkLayout(page);
  await audit(page);
});

test('combinada: «Tu hogar» y «Para compartir» no muestran lo personal', async ({
  page,
}) => {
  await preview(page);
  await start(page, 'Evaluación personal y familiar');
  await finish(page, [[/personas adultas/, { fill: '2' }], ...stable]);
  await open(page);
  const tolerance = area(page, 'Tolerancia al riesgo');
  await tolerance.getByText('Ver lo que es solo sobre ti').click();
  await tolerance.getByText('Dos situaciones de ejemplo').click();
  await pick(page, 'rk_drop_reaction', 'Sacar una parte');

  for (const name of ['Tu hogar', 'Para compartir']) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(title(page)).toContainText(SECTION);
    await expect(page.locator('main')).not.toContainText('Sacar una parte');
    await expect(page.locator('main fieldset')).toHaveCount(0);
    await expect(tolerance).toContainText('no se muestra en esta vista');
  }
});
