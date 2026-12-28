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

/** Answers the screen from `replies`, or declines to give the datum. */
async function answer(page: Page, replies: Reply[]) {
  const text = await title(page).innerText();
  const reply = replies.find(([pattern]) => pattern.test(text))?.[1];
  if (typeof reply === 'string') {
    await page.getByRole('radio', { name: reply, exact: true }).check();
  } else if (reply && 'fill' in reply) {
    await page.locator('.app-field input').first().fill(reply.fill);
  } else if (reply) {
    for (const name of reply.check) {
      await page.getByRole('checkbox', { name, exact: true }).check();
    }
  } else if (!(await page.getByText('Pregunta opcional.').count())) {
    // Optional questions are left blank; the rest are declined.
    for (const name of ['No lo sé', 'Prefiero no responder']) {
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
}

async function finish(page: Page, replies: Reply[] = []) {
  const seen: string[] = [];
  for (let i = 0; i < 150; i++) {
    const text = await title(page).innerText();
    if (done.test(text)) return seen;
    seen.push(text);
    await answer(page, replies);
  }
  throw new Error('El cuestionario no termina');
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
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
    [/pagas tú en alimentación/, { fill: '0' }],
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
  await expect(page.locator('.app-field input')).toHaveValue('0');
  await page.locator('.app-field input').fill('250');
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
    [/Con quién vives/, 'Con mi pareja'],
    [/forman el hogar/, { fill: '2' }],
    [/dependen económicamente/, { fill: '0' }],
    [/cantidad parecida/, 'Sí, es parecida'],
    [/Cuánto cobra Adulto/, { fill: '600' }],
    [/en vivienda/, { fill: '900' }],
    [/Qué deudas/, { check: ['Ninguna'] }],
  ];
  const seen: string[] = [];
  for (let i = 0; i < 150; i++) {
    const text = await title(page).innerText();
    if (done.test(text) || /superan a los ingresos/.test(text)) break;
    seen.push(text);
    const replies = [...base];
    if (/Tiene ingresos/.test(text)) {
      replies.push([/Tiene ingresos/, earners++ === 0 ? 'Sí' : 'No']);
    }
    await answer(page, replies);
  }
  expect(seen.join('\n')).toMatch(/Solo una persona ingresa/);
  expect(seen.join('\n')).not.toMatch(/aportas tú|\bTú\b/);
  await expect(title(page)).toContainText('superan a los ingresos');
  await audit(page);
  await page.getByRole('checkbox', { name: 'Con ahorros' }).check();
  await next(page).click();
  await finish(page);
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
  expect(seen.filter((t) => /en alimentación/.test(t))).toHaveLength(1);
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
    for (let i = 0; i < 150; i++) {
      if (done.test(await title(page).innerText())) break;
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
      await expect(next(page)).toBeInViewport({ ratio: 1 });
      await answer(page, [[/forman el hogar/, { fill: '2' }]]);
    }
    expect(money).toBe(true);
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
