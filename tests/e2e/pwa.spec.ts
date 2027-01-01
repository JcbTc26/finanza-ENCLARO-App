/* P08: the production build, served with the staging headers. */
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { audit, checkLayout, finish, start, title } from './helpers';

test.use({ baseURL: 'http://127.0.0.1:4322' });
// One test rewrites the worker on disk.
test.describe.configure({ mode: 'serial' });

const ready = (page: Page) =>
  page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve) =>
        navigator.serviceWorker.addEventListener('controllerchange', resolve),
      );
    }
  });

const cached = (page: Page) =>
  page.evaluate(async () => {
    const list: { cache: string; path: string; body: string }[] = [];
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        const url = new URL(request.url);
        const response = await cache.match(request);
        list.push({
          cache: name,
          path: url.pathname + url.search,
          body: /\.(png|woff2)$/.test(url.pathname)
            ? ''
            : await response!.text(),
        });
      }
    }
    return list;
  });

const stored = (page: Page) =>
  page.evaluate(
    async () =>
      localStorage.length +
      sessionStorage.length +
      document.cookie.length +
      (await indexedDB.databases()).length,
  );

test('manifiesto, iconos y páginas que no pueden enviar nada', async ({
  page,
  request,
}) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await request.get(href!)).json();
  expect(manifest.display).toBe('standalone');
  for (const icon of manifest.icons) {
    expect((await request.get(icon.src)).status()).toBe(200);
  }
  const headers = (await request.get('/')).headers();
  expect(headers['content-security-policy']).toContain(
    "frame-ancestors 'none'",
  );
  expect(headers['x-frame-options']).toBe('DENY');
  await ready(page);
  const sent = await page.evaluate(() =>
    fetch('/', { method: 'POST', body: 'x' }).then(
      () => true,
      () => false,
    ),
  );
  expect(sent).toBe(false);
});

test('sin conexión se completa la evaluación y no queda nada guardado', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await ready(page);
  const before = await cached(page);
  expect(before.length).toBeGreaterThan(8);

  await context.setOffline(true);
  await page.goto('/acerca-de');
  await expect(title(page)).toHaveText('Acerca de');
  await page.goto('/no-existe');
  await expect(title(page)).toHaveText('Esta página no existe.');
  await start(page, 'Finanzas personales');
  await finish(page);
  await page
    .getByRole('button', { name: 'Plan de mejora', exact: true })
    .click();
  await expect(title(page)).toContainText('plan de mejora');

  const after = await cached(page);
  expect(after.map((e) => e.path).sort()).toEqual(
    before.map((e) => e.path).sort(),
  );
  expect(after.map((e) => e.body)).toEqual(before.map((e) => e.body));
  expect(new Set(after.map((e) => e.cache)).size).toBe(1);
  expect(await stored(page)).toBe(0);

  await context.setOffline(false);
  page.on('dialog', (dialog) => void dialog.accept());
  await page.reload();
  await expect(
    page.getByRole('radio', { name: /^Finanzas personales/ }),
  ).not.toBeChecked();
  await expect(title(page)).not.toContainText('plan de mejora');
});

test('al salir y volver atrás no reaparecen las respuestas', async ({
  page,
}) => {
  await page.goto('/');
  await ready(page);
  page.on('dialog', (dialog) => void dialog.accept());
  await start(page, 'Finanzas personales');
  await finish(page);
  await page.getByRole('link', { name: 'Salir y borrar' }).click();
  await expect(page).toHaveURL(/4322\/$/);
  await page.goBack();
  await expect(
    page.getByRole('radio', { name: /^Finanzas personales/ }),
  ).not.toBeChecked();
});

test('lo restringido no existe en la compilación', async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, {
      enclaroScorePreview: true,
      enclaroReadinessPreview: true,
    });
  });
  await page.goto('/acerca-de');
  await expect(page.getByRole('link', { name: /Ko-fi/ })).toHaveCount(0);
  await start(page, 'Finanzas personales');
  await finish(page);
  await expect(page.getByText(/salud financiera|sobre 100/i)).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Plan de mejora', exact: true })
    .click();
  await expect(page.getByText('Planificación y futuro financiero')).toHaveCount(
    0,
  );
});

for (const size of [
  { width: 320, height: 700 },
  { width: 375, height: 800 },
  { width: 844, height: 390 },
  { width: 1280, height: 800 },
]) {
  test(`instalar, discreto y accesible a ${size.width}x${size.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.goto('/acerca-de');
    const section = page.getByRole('region', { name: 'Instalar ENCLARO' });
    const button = section.getByRole('button', { name: 'Instalar ENCLARO' });
    await expect(section).toBeVisible();
    await expect(button).toBeHidden();
    await page.evaluate(() => {
      const event = new Event('beforeinstallprompt', { cancelable: true });
      Object.assign(event, {
        prompt: () => {
          document.body.dataset.prompted = 'yes';
          return Promise.resolve();
        },
      });
      window.dispatchEvent(event);
    });
    await section.getByText('Cómo instalarla').click();
    await expect(button).toBeVisible();
    await audit(page);
    await checkLayout(page);
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('body')).toHaveAttribute('data-prompted', 'yes');
    await expect(button).toBeHidden();
  });
}

test('el año del pie es el de quien lee', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2031-06-01T12:00:00Z'));
  await page.goto('/');
  await expect(page.getByRole('contentinfo')).toContainText(
    '© 2026–2031 Jose Carlos Dev. Todos los derechos reservados.',
  );
});

test('una versión nueva espera y no interrumpe la evaluación', async ({
  page,
  context,
}) => {
  const original = readFileSync('dist/sw.js', 'utf8');
  try {
    await page.goto('/evaluacion/');
    await ready(page);
    await page.getByRole('radio', { name: /^Finanzas personales/ }).check();
    writeFileSync(
      'dist/sw.js',
      original.replace(/const VERSION = "\w+"/, 'const VERSION = "nueva"'),
    );
    const state = await page.evaluate(async () => {
      const registration = (await navigator.serviceWorker.getRegistration())!;
      await registration.update();
      while (!registration.waiting) {
        await new Promise((r) => setTimeout(r, 100));
      }
      return registration.active!.state;
    });
    expect(state).toBe('activated');
    await expect(
      page.getByRole('radio', { name: /^Finanzas personales/ }),
    ).toBeChecked();

    // Closing every window is what lets it in.
    await page.close();
    const next = await context.newPage();
    await next.goto('/');
    await expect
      .poll(async () => next.evaluate(async () => (await caches.keys()).join()))
      .toBe('enclaro-nueva');
  } finally {
    writeFileSync('dist/sw.js', original);
  }
});
