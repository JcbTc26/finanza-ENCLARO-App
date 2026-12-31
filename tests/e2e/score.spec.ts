import { expect, test, type Page } from '@playwright/test';
import {
  audit,
  checkLayout,
  finish,
  next,
  start,
  title,
  type Reply,
} from './helpers';

/* P06.3 and MON-01, on the development server. */
// Invented figures, with everything the score needs.
const stable: Reply[] = [
  [/Con quién vives/, 'Sin nadie más'],
  [/dependen/, { fill: '0' }],
  [/Tienes ingresos/, 'Sí'],
  [/cantidad parecida/, 'Sí, es parecida'],
  [/tus ingresos netos/, { fill: '2.500' }],
  [/^Vivienda/, { fill: '500' }],
  [/^Alimentación/, { fill: '200' }],
  [/^Ocio/, { fill: '100' }],
  [/^Suministros|^Transporte|^Salud|^Educación/, { fill: '0' }],
  [/^Suscripciones|^Otros|^Anuales/, { fill: '0' }],
  [/Qué deudas/, { check: ['Ninguna'] }],
  [/disponible de inmediato/, 'No'],
  [/esenciales/, { check: ['Vivienda', 'Alimentación'] }],
  [/en cuentas y efectivo\?/, { fill: '12.000' }],
  [/ahorras en un mes/, { fill: '0' }],
  [/vencido y sin pagar/, 'No'],
  [/Recurres al crédito/, 'Nunca'],
  [/otros importes pendientes/, { fill: '0' }],
  [/¿Esperas que cambien/, 'Sin cambios'],
  [/¿Qué bienes o inversiones/, { check: ['Ninguno'] }],
  [/pagos grandes de los próximos tres meses/, { fill: '0' }],
];

const preview = (page: Page) =>
  page.addInitScript(() => {
    (window as { enclaroScorePreview?: boolean }).enclaroScorePreview = true;
  });

test('la puntuación no aparece si no se pide expresamente', async ({
  page,
}) => {
  await start(page, 'Finanzas personales');
  await finish(page, stable);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText(/salud financiera|sobre 100/i)).toHaveCount(0);
});

test('vista previa: se recalcula al cambiar una respuesta', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await preview(page);
  await start(page, 'Finanzas personales');
  await finish(page, stable);
  const panel = page.getByRole('region', { name: 'Tu salud financiera' });
  const value = panel.locator('.score-value strong');
  await expect(panel).toContainText('Vista previa experimental');
  await expect(value).toHaveText('100');
  await expect(panel).toContainText('Sólida');
  await panel.getByText('Resultado por áreas').click();
  await panel.getByText('Cómo se calcula').click();
  await checkLayout(page);
  await audit(page);

  const main = page.locator('main');
  await main.getByText(/^Gastos \(\d+\)/).click();
  await main.getByRole('button', { name: /^Cambiar: .*en vivienda/i }).click();
  await page.getByRole('textbox', { name: 'Vivienda' }).fill('2.600');
  await next(page).click();
  // A shortfall brings one question of its own.
  await finish(page, [[/superan a los ingresos/, { check: ['Con ahorros'] }]]);
  await expect(value).not.toHaveText('100');
  await expect(panel).toContainText('Cada mes sale más dinero del que entra');
  // Savings cover it for now: said next to the band and above the number.
  await expect(panel.locator('.score-band')).toContainText(
    'con déficit cada mes',
  );
  const top = async (selector: string) =>
    (await panel.locator(selector).boundingBox())!.y;
  expect(await top('.score-warnings')).toBeLessThan(await top('.score-value'));
  await checkLayout(page);
  await audit(page);
  await panel.getByRole('button', { name: 'Ir al plan de mejora' }).click();
  await expect(title(page)).toContainText('Tu plan de mejora financiera');
});

test('vista previa: sin datos suficientes no hay cifra', async ({ page }) => {
  await preview(page);
  await start(page, 'Finanzas personales');
  await finish(page);
  const panel = page.getByRole('region', { name: 'Tu salud financiera' });
  await expect(panel).toContainText('Todavía no podemos calcular');
  await expect(panel.locator('.score-value')).toHaveCount(0);
});

test('el apoyo voluntario es un enlace externo aislado', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const external: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith('http://127.0.0.1:4321/')) external.push(r.url());
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  const footer = page.getByRole('contentinfo');
  await footer.getByText('Apoyar el proyecto').click();
  const link = footer.getByRole('link', { name: /Ir a Ko-fi/ });
  await expect(link).toHaveAttribute('href', 'https://ko-fi.com/josecarlosdev');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(footer).toContainText('completamente opcional');
  expect(external).toEqual([]);
  await checkLayout(page);
  await audit(page);
});
