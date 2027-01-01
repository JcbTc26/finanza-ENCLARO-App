import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {
  checkLayout,
  finish,
  next,
  start,
  title,
  type Reply,
  section,
} from './helpers';

/*
 * P05.3: the plan screen. Figures are invented.
 */
test.use({ viewport: { width: 320, height: 640 } });

const basics: Reply[] = [
  [/Con quién vives/, 'Sin nadie más'],
  [/dependen/, { fill: '0' }],
  [/Tienes ingresos/, 'Sí'],
  [/cantidad parecida/, 'Sí, es parecida'],
  [/^Alimentación/, { fill: '200' }],
  [/^Suministros|^Transporte|^Salud|^Educación/, { fill: '0' }],
  [/^Suscripciones|^Otros|^Anuales/, { fill: '0' }],
  [/Qué deudas/, { check: ['Ninguna'] }],
  [/disponible de inmediato/, 'No'],
  [/esenciales/, { check: ['Vivienda', 'Alimentación'] }],
];

async function audit(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations).toEqual([]);
}

const openPlan = (page: Page) =>
  page.getByRole('button', { name: 'Plan de mejora', exact: true }).click();

test('personal: prioridades, simulación y cambio de una respuesta', async ({
  page,
}) => {
  await start(page, 'Finanzas personales');
  await finish(page, [
    ...basics,
    [/tus ingresos netos/, { fill: '1.000' }],
    [/^Vivienda/, { fill: '900' }],
    [/^Ocio/, { fill: '100' }],
    [/bares, restaurantes y salidas/, { fill: '40' }],
    [/Cuántas salidas/, { fill: '4' }],
    [/en cuentas y efectivo\?/, { fill: '500' }],
    [/superan a los ingresos/, { check: ['Con ahorros'] }],
    [/ahorras en un mes/, { fill: '0' }],
  ]);
  await openPlan(page);
  const main = page.locator('main');
  await expect(title(page)).toContainText('Tu plan de mejora financiera');
  await expect(title(page)).toBeFocused();
  await expect(main.getByRole('heading', { name: 'Protección' })).toBeVisible();
  await expect(
    main.getByRole('heading', { name: 'Consolidación' }),
  ).toHaveCount(0);
  const shown = main.locator(
    'section[aria-labelledby="plan-priorities"] > div > ol > li',
  );
  await expect(shown).toHaveCount(3);
  const reading = main.locator('[data-spending]');
  await reading.locator('summary').click();
  await expect(
    reading.locator('[data-class="excessive"]').first(),
  ).toContainText('Ocio');
  await expect(reading.locator('[data-class="optimisable"]')).toContainText(
    'Alimentación',
  );
  await expect(reading).toContainText('Bares, restaurantes y salidas');
  await expect(reading).toContainText('incluido en otro gasto');
  await checkLayout(page);
  await audit(page);

  const spending = main.locator('[data-simulation="recurring"]');
  await spending.locator('summary').click();
  const scenarios = spending.locator('[data-scenarios]');
  await expect(scenarios).toContainText('Una vez menos al mes');
  await expect(scenarios).toContainText('No son ahorro conseguido');
  // A category and its own detail are not cut at once.
  const leisure = spending.getByLabel(/Cuánto reducirías en ocio/);
  const out = spending.getByLabel(/Cuánto reducirías en bares/);
  await leisure.fill('20');
  await out.fill('20');
  await spending.getByRole('button', { name: 'Simular' }).click();
  await expect(spending).toContainText('indica solo una de las dos');
  await out.fill('');
  await leisure.fill('60');
  await spending.getByRole('button', { name: 'Simular' }).click();
  await expect(spending).toContainText(
    'Resultado simulado: no es tu situación actual',
  );
  await expect(spending).toContainText('Hoy, margen mensual real');
  // A new figure clears the old result.
  await leisure.fill('5.000');
  await expect(spending.locator('.plan-result')).toHaveCount(0);
  await spending.getByRole('button', { name: 'Simular' }).click();
  await expect(spending).toContainText('No se puede recortar más');
  await checkLayout(page);
  await audit(page);

  // Editing an answer recalculates and comes back to the plan.
  await section(page, 'Respuestas');
  await main.getByText(/^Gastos \(\d+\)/).click();
  await main.getByRole('button', { name: /^Cambiar: .*en vivienda/i }).click();
  await page.getByRole('textbox', { name: 'Vivienda' }).fill('300');
  await next(page).click();
  await finish(page);
  await openPlan(page);
  await expect(title(page)).toContainText('Tu plan de mejora financiera');
  await expect(main.getByRole('heading', { name: 'Protección' })).toHaveCount(
    0,
  );
  await page.getByRole('button', { name: 'Diagnóstico', exact: true }).click();
  await expect(title(page)).toContainText('Tu diagnóstico');
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
});

test('situación estable: orientación proporcionada', async ({ page }) => {
  await start(page, 'Finanzas personales');
  await finish(page, [
    ...basics,
    [/tus ingresos netos/, { fill: '2.500' }],
    [/^Vivienda/, { fill: '500' }],
    [/^Ocio/, { fill: '100' }],
    [/en cuentas y efectivo\?/, { fill: '12.000' }],
    [/ahorras en un mes/, { fill: '500' }],
    [/vencido y sin pagar/, 'No'],
    [/Recurres al crédito/, 'Nunca'],
    [/otros importes pendientes/, { fill: '0' }],
    [/¿Esperas que cambien/, 'Sin cambios'],
    [/¿Qué bienes o inversiones/, { check: ['Ninguno'] }],
    [/pagos grandes de los próximos tres meses/, { fill: '0' }],
  ]);
  await openPlan(page);
  const main = page.locator('main');
  await expect(main).toContainText('Mantener lo que funciona');
  await expect(main.getByRole('heading', { name: 'Protección' })).toHaveCount(
    0,
  );
  await expect(main).not.toContainText('Corregir el déficit');
  await expect(main).not.toContainText('Difícil de sostener');
  await checkLayout(page);
  await audit(page);
});

for (const mode of [
  'Finanzas familiares',
  'Evaluación personal y familiar',
] as const) {
  test(`${mode}: el plan respeta la privacidad`, async ({ page }) => {
    await start(page, mode);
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
    await openPlan(page);
    const main = page.locator('main');
    await expect(title(page)).toContainText('Tu plan de mejora financiera');
    // Habits are never open on a screen other people may see.
    await expect(main.getByText('Probar un presupuesto sencillo')).toBeHidden();
    await checkLayout(page);
    await audit(page);

    const views =
      mode === 'Finanzas familiares' ? [] : ['Tu hogar', 'Para compartir'];
    for (const name of views) {
      await page.getByRole('button', { name, exact: true }).click();
      await expect(title(page)).toContainText('Tu plan de mejora financiera');
      expect(await main.textContent()).not.toMatch(
        /impulso|no planificada|solo sobre ti|Revisar un hábito|Tus respuestas/,
      );
      await checkLayout(page);
      await audit(page);
    }
  });
}
