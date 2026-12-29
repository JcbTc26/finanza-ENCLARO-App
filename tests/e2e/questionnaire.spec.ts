import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({ viewport: { width: 390, height: 844 } });

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const next = (page: Page) =>
  page.getByRole('button', { name: 'Continuar', exact: true });
const back = (page: Page) =>
  page.getByRole('button', { name: 'Volver al paso anterior' });
const done = /Cuestionario completado|Faltan respuestas/;

type Reply = [RegExp, string | { fill: string } | { check: string[] }];

async function start(page: Page, mode: string) {
  await page.goto('/evaluacion');
  const card = page.getByRole('radio', { name: new RegExp(`^${mode}`) });
  await expect(card).toBeEnabled();
  await card.check();
  await next(page).click();
  await page.getByRole('button', { name: 'Empezar cuestionario' }).click();
}

const overview = 'Resumen provisional';
const unavailable = ['No lo sé', 'Prefiero no responder'];

/** Fills a screen with several amounts, matching replies against each label. */
async function answerGroup(page: Page, replies: Reply[]) {
  const labels: string[] = [];
  for (const item of await page.locator('fieldset.app-item').all()) {
    const label = await item.locator('legend').innerText();
    labels.push(label);
    const reply = replies.find(([pattern]) => pattern.test(label))?.[1];
    if (typeof reply === 'object' && 'fill' in reply) {
      await item.locator('input[data-field]').first().fill(reply.fill);
      continue;
    }
    const details = item.locator('details');
    if (!((await details.getAttribute('open')) !== null)) {
      await item.locator('summary').click();
    }
    for (const name of unavailable) {
      const chip = item.getByRole('button', { name, exact: true });
      if (await chip.count()) {
        if ((await chip.getAttribute('aria-pressed')) !== 'true') {
          await chip.click();
        }
        break;
      }
    }
  }
  return labels;
}

/** Answers the screen from `replies`, or declines to give the datum. */
async function answer(page: Page, replies: Reply[]) {
  const text = await title(page).innerText();
  if (text === overview) {
    await page.getByRole('button', { name: 'Seguir con el detalle' }).click();
    return [];
  }
  let labels: string[] = [];
  const reply = replies.find(([pattern]) => pattern.test(text))?.[1];
  if (await page.locator('fieldset.app-item').count()) {
    labels = await answerGroup(page, replies);
  } else if (typeof reply === 'string') {
    await page.getByRole('radio', { name: reply, exact: true }).check();
  } else if (reply && 'fill' in reply) {
    await page.locator('.app-field input').first().fill(reply.fill);
  } else if (reply) {
    for (const name of reply.check) {
      await page.getByRole('checkbox', { name, exact: true }).check();
    }
  } else if (!(await page.getByText('Pregunta opcional.').count())) {
    // Optional questions are left blank; the rest are declined.
    for (const name of unavailable) {
      const option = page
        .getByRole('radio', { name, exact: true })
        .or(page.getByRole('checkbox', { name, exact: true }))
        .or(page.getByRole('button', { name, exact: true }));
      if (await option.count()) {
        await option.click();
        break;
      }
    }
  }
  await next(page).click();
  return labels;
}

/** Both stages, up to the review. Returns screen titles and field labels. */
async function finish(page: Page, replies: Reply[] = []) {
  const seen: string[] = [];
  for (let i = 0; i < 150; i++) {
    const text = await title(page).innerText();
    if (done.test(text)) return seen;
    seen.push(text, ...(await answer(page, replies)));
  }
  throw new Error('El cuestionario no termina');
}

async function audit(page: Page) {
  // The sticky bar covers whatever is scrolled under it, which axe reports as
  // a small target. Unstick it here; focus clearance is asserted separately.
  const unstick = await page.addStyleTag({
    content: '.app-actions { position: static !important }',
  });
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  await unstick.evaluate((node) => (node as Element).remove());
  expect(results.violations).toEqual([]);
}

/** A focused control is never left behind the bottom bar. */
async function checkFocusClearance(page: Page) {
  for (const control of await page.locator('main select:visible').all()) {
    await control.focus();
    const box = (await control.boundingBox())!;
    const bar = (await page.locator('.app-actions').boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(bar.y);
  }
}

async function checkLayout(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    ),
  ).toBe(false);
  const targets = page.locator(
    'a:visible, button:visible, label:visible, select:visible, summary:visible, .app-field input:visible',
  );
  for (const target of await targets.all()) {
    // Field labels name an input, which is checked on its own.
    if (await target.evaluate((el) => el.matches('.app-field > label'))) {
      continue;
    }
    const box = await target.boundingBox();
    expect(box!.height, await target.innerText()).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
  }
}

test('personal sin deudas: omite el detalle y permite corregir', async ({
  page,
}) => {
  await start(page, 'Mis finanzas personales');
  const seen = await finish(page, [
    [/Con quién vives/, 'Sin nadie más'],
    [/dependen económicamente/, { fill: '0' }],
    [/Tienes ingresos/, 'Sí'],
    [/cantidad parecida/, 'Sí, es parecida'],
    [/Cuánto cobras/, { fill: '1.800' }],
    [/Qué deudas/, { check: ['Ninguna'] }],
    [/pagar cosas básicas/, 'Nunca'],
    [/^Alimentación/, { fill: '0' }],
    [/¿Lo revisamos/, 'No estoy seguro'],
  ]);
  const all = seen.join('\n');
  expect(all).not.toMatch(/queda por pagar|El hogar|forman el hogar/i);
  await expect(title(page)).toHaveText('Cuestionario completado');
  await expect(title(page)).toBeFocused();
  await expect(
    page.getByText('El gasto en alimentación es cero.', { exact: true }),
  ).toBeVisible();
  await audit(page);

  await page
    .getByRole('button', {
      name: 'Corregir cifras: El gasto en alimentación es cero.',
    })
    .click();
  const food = page.getByRole('textbox', { name: 'Alimentación' });
  await expect(food).toHaveValue('0');
  await food.fill('250');
  await next(page).click();
  // Nothing new to ask: straight back to the review.
  await expect(title(page)).toHaveText('Cuestionario completado');
  await expect(
    page.getByText('El gasto en alimentación es cero.', { exact: true }),
  ).toHaveCount(0);

  // Adding a debt while editing opens only its questions.
  await page.getByText(/^Deudas \(/).click();
  await page.getByRole('button', { name: /^Cambiar: ¿Qué deudas/ }).click();
  await page.getByRole('checkbox', { name: 'Tarjeta de crédito' }).check();
  await next(page).click();
  const added = await finish(page);
  expect(added[0]).toMatch(/de este tipo/);
  expect(added.join('\n')).toMatch(/Cómo pagas normalmente esta tarjeta/);
  expect(added.join('\n')).not.toMatch(/Con quién vives|alimentación/);
});

test('hogar: un solo ingreso, déficit y aclaración', async ({ page }) => {
  await start(page, 'Las finanzas de mi familia');
  let earners = 0;
  const base: Reply[] = [
    [/forman el hogar/, { fill: '2' }],
    [/dependen económicamente/, { fill: '0' }],
    [/cantidad parecida/, 'Sí, es parecida'],
    [/Cuánto cobra Adulto/, { fill: '600' }],
    [/^Vivienda/, { fill: '900' }],
    [/Qué deudas/, { check: ['Ninguna'] }],
  ];
  const seen: string[] = [];
  for (let i = 0; i < 150; i++) {
    const text = await title(page).innerText();
    if (done.test(text) || /superan a los ingresos/.test(text)) break;
    const replies = [...base];
    if (/Tiene ingresos/.test(text)) {
      replies.push([/Tiene ingresos/, earners++ === 0 ? 'Sí' : 'No']);
    }
    seen.push(text, ...(await answer(page, replies)));
  }
  await expect(title(page)).toContainText('superan a los ingresos');
  await audit(page);
  await page.getByRole('checkbox', { name: 'Con ahorros' }).check();
  await next(page).click();
  await expect(title(page)).toHaveText(overview);
  seen.push(...(await finish(page)));
  expect(seen.join('\n')).toMatch(/Podría otra persona del hogar/);
  expect(seen.join('\n')).not.toMatch(/aportas tú|\bTú\b|Con quién vives/);
  await expect(page.getByText('Datos que no cuadran')).toHaveCount(0);
});

test('combinado: termina sin importes, sin guardar ni enviar nada', async ({
  page,
  context,
}) => {
  const external: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith('http://127.0.0.1:4321/')) {
      external.push(request.url());
    }
  });
  await start(page, 'Mi economía y la de mi hogar');
  const seen = await finish(page, [
    [/forman el hogar/, { fill: '2' }],
    [/dependen económicamente/, { fill: '1' }],
  ]);
  expect(seen.filter((t) => /^Alimentación/.test(t))).toHaveLength(1);
  expect(seen.join('\n')).toMatch(/Cuánto aportas tú/);
  expect(seen.join('\n')).toMatch(/Dependiente 1/);
  await expect(
    page.getByText('Información importante que falta'),
  ).toBeVisible();
  await expect(page.locator('main')).toContainText('No lo sé:');
  await expect(page.locator('main')).not.toContainText(/0,00/);

  await expect(page).toHaveURL(/\/evaluacion$/);
  expect(await context.cookies()).toEqual([]);
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(external).toEqual([]);
});

test('con texto al 200 % nada se sale y avisa de la pérdida de datos', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await start(page, 'Mis finanzas personales');
  await expect(
    page.getByText('Si cierras o recargas la página, pierdes las respuestas.'),
  ).toBeVisible();
  await page.addStyleTag({ content: 'html{font-size:200%}' });
  await expect(page.getByRole('link', { name: 'Salir' })).toBeInViewport({
    ratio: 1,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    ),
  ).toBe(false);
  // Leaving with answers asks the browser to confirm.
  await page.getByRole('radio', { name: 'Sin nadie más' }).check();
  await next(page).click();
  const dialog = page.waitForEvent('dialog');
  void page.reload().catch(() => undefined);
  const warning = await dialog;
  expect(warning.type()).toBe('beforeunload');
  await warning.accept();
});

test('teclado, foco, validación y vuelta atrás', async ({ page }) => {
  await start(page, 'Mis finanzas personales');
  await expect(title(page)).toBeFocused();
  await next(page).click();
  await expect(page.getByRole('alert')).toContainText('Responde');

  await page.getByRole('radio', { name: 'Con mi pareja' }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await expect(title(page)).toContainText('dependen');
  await expect(title(page)).toBeFocused();

  const input = page.getByRole('textbox', { name: 'Número' });
  await expect(input).toHaveAttribute('inputmode', 'numeric');
  await input.fill('uno');
  await input.press('Enter');
  await expect(input).toHaveAttribute('aria-invalid', 'true');

  await back(page).click();
  await expect(
    page.getByRole('radio', { name: 'Con mi pareja' }),
  ).toBeChecked();
  await page.goForward();
  await expect(title(page)).toContainText('dependen');
});

for (const width of [320, 375, 390, 430, 768, 1280]) {
  test(`preguntas y revisión a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await start(page, 'Mi economía y la de mi hogar');
    await checkLayout(page);
    let money = false;
    let group = false;
    for (let i = 0; i < 150; i++) {
      const text = await title(page).innerText();
      if (done.test(text)) break;
      if (text === overview) {
        await checkLayout(page);
        await audit(page);
      }
      if (!group && (await page.locator('fieldset.app-item').count())) {
        group = true;
        await page.locator('fieldset.app-item summary').first().click();
        await checkLayout(page);
        await checkFocusClearance(page);
        await audit(page);
      }
      if (!money && (await page.locator('#amount').count())) {
        money = true;
        await expect(page.locator('#amount')).toHaveAttribute(
          'inputmode',
          'decimal',
        );
        await page.getByText('dar un intervalo').click();
        await checkLayout(page);
        await audit(page);
        await page.getByText('dar un intervalo').click();
      }
      if (text !== overview) {
        await expect(next(page)).toBeInViewport({ ratio: 1 });
      }
      await answer(page, [[/forman el hogar/, { fill: '2' }]]);
    }
    expect(money && group).toBe(true);
    await page.getByText(/^Ingresos \(/).click();
    await checkLayout(page);
    await audit(page);
  });
}

// Found on a Pixel 8 Pro: the keyboard could leave the field behind the bar.
test('el campo enfocado queda por encima de la barra al reducirse la altura', async ({
  page,
}) => {
  await page.setViewportSize({ width: 395, height: 675 });
  await start(page, 'Mis finanzas personales');
  await answer(page, [[/Con quién vives/, 'Sin nadie más']]);
  const field = page.locator('.app-field input');
  await field.focus();
  await page.setViewportSize({ width: 395, height: 383 });
  await expect
    .poll(async () => {
      const input = (await field.boundingBox())!;
      const bar = (await page.locator('.app-actions').boundingBox())!;
      return input.y + input.height - bar.y;
    })
    .toBeLessThanOrEqual(0);
});

test('combinado: atribuye un bien compartido y distingue quién paga', async ({
  page,
}) => {
  await start(page, 'Mi economía y la de mi hogar');
  const seen = await finish(page, [
    [/Con quién vives/, 'Con mi pareja'],
    [/forman el hogar/, { fill: '2' }],
    [/dependen económicamente/, { fill: '0' }],
    [/Qué deudas/, { check: ['Hipoteca'] }],
    [/de este tipo: hipoteca/, { fill: '1' }],
    [/responde legalmente/, 'Compartida en el hogar'],
    [/paga en realidad/, 'Entre varias personas del hogar'],
    [/qué parte te corresponde de: hipoteca/i, 'En porcentaje'],
    [/porcentaje te corresponde de: hipoteca/, { fill: '140' }],
    [/qué bienes|Qué bienes/, { check: ['Vivienda habitual'] }],
    [/A nombre de quién/, 'Compartido en el hogar'],
    [/qué parte te corresponde de: vivienda/i, 'En euros'],
  ]).catch((error: Error) => error);
  // An impossible percentage stops the flow with a message.
  expect(seen).toBeInstanceOf(Error);
  await expect(page.getByRole('alert')).toContainText('entre 0 y 100');
  await page.locator('.app-field input').fill('40');
  await next(page).click();

  const rest = await finish(page, [
    [/qué parte te corresponde de: vivienda/i, 'En euros'],
    [/A nombre de quién/, 'Compartido en el hogar'],
    [/Qué bienes/, { check: ['Vivienda habitual'] }],
  ]);
  const all = rest.join('\n');
  expect(all).toMatch(/cuántos euros te corresponde/i);
  expect(all.match(/A nombre de quién está: vivienda/g)).toHaveLength(1);
  await audit(page);
});

test('una nómina con otro número de pagas pide cuántas', async ({ page }) => {
  await start(page, 'Mis finanzas personales');
  const replies: Reply[] = [
    [/Tienes ingresos/, 'Sí'],
    [/cantidad parecida/, 'Sí, es parecida'],
  ];
  while (!/Cuánto cobras, ya sin/.test(await title(page).innerText())) {
    await answer(page, replies);
  }
  await page.locator('#amount').fill('1000');
  await page.locator('#period').selectOption('custom');
  await next(page).click();
  await expect(page.getByRole('alert')).toContainText('pagas');
  await page.getByRole('textbox', { name: 'Pagas al año' }).fill('15');
  await checkLayout(page);
  await next(page).click();
  await back(page).click();
  await expect(page.getByRole('textbox', { name: 'Pagas al año' })).toHaveValue(
    '15',
  );
});

test('el resumen provisional no inventa cifras y permite parar', async ({
  page,
}) => {
  await start(page, 'Mis finanzas personales');
  const replies: Reply[] = [
    [/Con quién vives/, 'Sin nadie más'],
    [/dependen económicamente/, { fill: '0' }],
    [/Tienes ingresos/, 'Sí'],
    [/cantidad parecida/, 'Sí, es parecida'],
    [/Cuánto cobras/, { fill: '1.800' }],
    [/^Vivienda/, { fill: '600' }],
    [/^Alimentación/, { fill: '200' }],
    [/^Suministros|^Transporte|^Salud|^Educación/, { fill: '0' }],
    [/^Suscripciones|^Ocio|^Otros|^Anuales/, { fill: '0' }],
    [/Qué deudas/, { check: ['Ninguna'] }],
    [/no se pueda usar/, 'No'],
  ];
  while ((await title(page).innerText()) !== overview) {
    await answer(page, replies);
  }
  await expect(title(page)).toBeFocused();
  const figure = (label: string) =>
    page.getByRole('listitem').filter({ hasText: label });
  await expect(figure('Ingresos al mes')).toContainText('1.800,00');
  await expect(figure('Gastos al mes')).toContainText('800,00');
  await expect(figure('Margen al mes')).toContainText('1.000,00');
  // Cash was declined: no figure and no zero.
  await expect(figure('Dinero disponible')).toContainText('Faltan datos');
  await expect(page.locator('main')).toContainText('Patrimonio');
  await expect(page.locator('main')).not.toContainText(
    /puntuación|riesgo|deberías/i,
  );

  // Correcting from here comes back here.
  await figure('Dinero disponible').getByRole('button').click();
  await expect(title(page)).toContainText('cuentas y efectivo');
  await page.locator('#amount').fill('3000');
  await next(page).click();
  await expect(title(page)).toHaveText(overview);
  await expect(figure('Dinero disponible')).toContainText('3.000,00');

  await page.getByRole('button', { name: 'Terminar aquí y revisar' }).click();
  await expect(title(page)).toHaveText('Faltan respuestas');
  await page.goBack();
  await expect(title(page)).toHaveText(overview);
});

test('un grupo valida cada campo y el teclado pasa al siguiente', async ({
  page,
}) => {
  await start(page, 'Mis finanzas personales');
  while (!(await page.locator('fieldset.app-item').count())) {
    await answer(page, [
      [/Tienes ingresos/, 'Sí'],
      [/cantidad parecida/, 'Sí, es parecida'],
    ]);
  }
  const housing = page.getByRole('textbox', { name: 'Vivienda' });
  const utilities = page.getByRole('textbox', { name: 'Suministros' });
  await housing.fill('600');
  await housing.press('Enter');
  await expect(utilities).toBeFocused();
  await next(page).click();
  await expect(utilities).toBeFocused();
  await expect(utilities).toHaveAttribute('aria-invalid', 'true');
  await expect(housing).toHaveValue('600');

  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: 'html{font-size:200%}' });
  await page.locator('fieldset.app-item summary').first().click();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    ),
  ).toBe(false);
});

test('detecta un descuadre, pregunta lo justo y lo explica a 320px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await start(page, 'Mis finanzas personales');
  const replies: Reply[] = [
    [/Con quién vives/, 'Sin nadie más'],
    [/dependen económicamente/, { fill: '0' }],
    [/Tienes ingresos/, 'Sí'],
    [/cantidad parecida/, 'Sí, es parecida'],
    [/Cuánto cobras/, { fill: '1.000' }],
    [/^Vivienda/, { fill: '900' }],
    [/^Alimentación/, { fill: '200' }],
    [/^Suministros/, { fill: '100' }],
    [/^Suscripciones/, { fill: '30' }],
    [/^Transporte|^Salud|^Educación|^Ocio|^Otros|^Anuales/, { fill: '0' }],
    [/imprescindibles/, { check: ['Vivienda', 'Suministros', 'Alimentación'] }],
    [/Qué deudas/, { check: ['Ninguna'] }],
    [/en cuentas y efectivo\?/, { fill: '100' }],
    [/no se pueda usar/, 'No'],
    [/superan a los ingresos/, { check: ['Con ahorros'] }],
    [/ahorras en un mes/, { fill: '0' }],
    [/En qué situación está la vivienda/, 'De alquiler'],
    [/Pasa algo de esto/, { check: ['Hay servicios repetidos'] }],
    [/las que sobran/, { fill: '12' }],
    [/dar de baja/, 'Sí, sin coste'],
  ];
  while ((await title(page).innerText()) !== overview) {
    await answer(page, replies);
  }
  const main = page.locator('main');
  await expect(main).toContainText('Problema detectado · Presupuesto');
  await expect(main).toContainText(
    'Los ingresos no cubren lo imprescindible y las cuotas',
  );

  await page.getByRole('button', { name: 'Seguir con el detalle' }).click();
  const reasons: string[] = [];
  while (!done.test(await title(page).innerText())) {
    if (
      (await title(page).innerText()).includes('situación está la vivienda')
    ) {
      reasons.push(await page.locator('.app-reason').innerText());
    }
    await answer(page, replies);
  }
  expect(reasons).toEqual([
    'Te lo preguntamos porque queremos entender cuánto pesa la vivienda.',
  ]);
  await expect(main).toContainText('Hay suscripciones que sobran en parte');

  for (const summary of await main.locator('.app-finding summary').all()) {
    if (await summary.isVisible()) await summary.click();
  }
  await expect(main).toContainText(
    'Ahorro posible estimado, solo si se cambia: 12,00 € al mes, 144,00 € al año.',
  );
  await checkLayout(page);
  await audit(page);
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
});
