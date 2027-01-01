import { expect, test } from '@playwright/test';
import { audit, checkLayout, finish, start } from './helpers';

/*
 * QA-05: how the savings simulation and the reserve read. Figures are invented.
 */
test.use({ viewport: { width: 320, height: 640 } });

test('ahorrar no se presenta como pérdida y el colchón va por partes', async ({
  page,
}) => {
  await start(page, 'Finanzas personales');
  await finish(page, [
    [/Con quién vives/, 'Sin nadie más'],
    [/dependen/, { fill: '0' }],
    [/Tienes ingresos/, 'Sí'],
    [/cantidad parecida/, 'Sí, es parecida'],
    [/tus ingresos netos/, { fill: '2.500' }],
    [/^Vivienda/, { fill: '900' }],
    [/^Alimentación/, { fill: '400' }],
    [/^Suministros|^Transporte|^Salud|^Educación/, { fill: '0' }],
    [/^Suscripciones|^Otros|^Anuales|^Ocio/, { fill: '0' }],
    [/Qué deudas/, { check: ['Ninguna'] }],
    [/disponible de inmediato/, 'No'],
    [/esenciales/, { check: ['Vivienda', 'Alimentación'] }],
    [/en cuentas y efectivo\?/, { fill: '1.000' }],
    [/ahorras en un mes/, { fill: '0' }],
    [/pagos grandes de los próximos tres meses/, { fill: '1.800' }],
  ]);
  await page
    .getByRole('button', { name: 'Plan de mejora', exact: true })
    .click();
  const sim = page.locator('main [data-simulation="liquidity"]');
  await sim.locator('summary').click();
  await sim.getByRole('textbox').fill('500');
  await sim.getByRole('button', { name: 'Simular' }).click();
  const result = sim.locator('.plan-result');
  const line = (label: string) =>
    result.locator('dl > div', { hasText: label }).locator('dd');
  await expect(line('Apartado al ahorro cada mes')).toHaveText(/^500,00/);
  await expect(line('Ahorro acumulado en 12 meses')).toHaveText(/^6\.?000,00/);
  await expect(line('Margen libre que quedaría')).toHaveText(/^700,00/);
  await expect(result).not.toContainText('Diferencia al año');
  await expect(line('Falta para el objetivo de colchón')).toHaveText(
    /^2\.?900,00/,
  );
  await expect(line('Pago grande en los próximos 3 meses')).toHaveText(
    /^1\.?800,00/,
  );
  await expect(line('solo si ese pago es adicional')).toHaveText(/^4\.?700,00/);
  await expect(result).toContainText('no es un gasto ni una pérdida');
  await checkLayout(page);
  await audit(page);
});
