import { expect, type Locator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

export const title = (page: Page) => page.getByRole('heading', { level: 1 });
export const next = (page: Page) =>
  page.getByRole('button', { name: 'Continuar', exact: true });
export const back = (page: Page) =>
  page.getByRole('button', { name: 'Volver al paso anterior' });
export const done =
  /(tu diagnóstico|Diagnóstico de tu hogar|Diagnóstico del hogar)/i;

/** Report sections: diagnosis, plan and one's answers. */
export const section = (
  page: Page,
  name: 'Diagnóstico' | 'Plan de mejora' | 'Respuestas',
) => page.getByRole('button', { name, exact: true }).click();

export type Reply = [RegExp, string | { fill: string } | { check: string[] }];

export async function start(page: Page, mode: string) {
  await page.goto('/evaluacion');
  const card = page.getByRole('radio', { name: new RegExp(`^${mode}`) });
  await expect(card).toBeEnabled();
  await card.check();
  await next(page).click();
  await page.getByRole('button', { name: 'Empezar cuestionario' }).click();
}

export const overview = 'Resumen provisional';
export const unavailable = ['No lo sé', 'Prefiero no responder'];

/** Optional questions are left blank, except in the lists of amounts. */
export async function leftBlank(unit: Locator) {
  const id = (await unit.getAttribute('data-step'))!;
  if (/^(exp_|income_month|debt_balance|debt_payment|.*_count_)/.test(id)) {
    return false;
  }
  const note = unit
    .page()
    .getByText(/^(Pregunta opcional|Todo en esta pantalla es opcional)\.$/);
  return (
    (await unit.getByText(/Opcional\./).count()) > 0 || (await note.count()) > 0
  );
}

/** Gives one question its reply, or declines to give the datum. */
export async function answerUnit(
  unit: Locator,
  labels: string[],
  replies: Reply[],
) {
  const reply = replies.find(([pattern]) =>
    labels.some((label) => pattern.test(label)),
  )?.[1];
  if (typeof reply === 'string') {
    const list = unit.locator('select[data-choice]');
    if (await list.count()) await list.selectOption({ label: reply });
    else await unit.getByRole('radio', { name: reply, exact: true }).check();
  } else if (reply && 'fill' in reply) {
    await unit.locator('.app-field input').first().fill(reply.fill);
  } else if (reply) {
    for (const name of reply.check) {
      await unit.getByRole('checkbox', { name, exact: true }).check();
    }
  } else if (!(await leftBlank(unit))) {
    const list = unit.locator('select[data-choice]');
    const more = unit.locator('details');
    if (await list.count()) {
      await list.selectOption({ label: unavailable[0]! });
      return;
    }
    if ((await more.count()) && (await more.getAttribute('open')) === null) {
      await more.locator('summary').click();
    }
    for (const name of unavailable) {
      const option = unit
        .getByRole('radio', { name, exact: true })
        .or(unit.getByRole('checkbox', { name, exact: true }))
        .or(unit.getByRole('button', { name, exact: true }));
      if (await option.count()) {
        const on =
          (await option.getAttribute('aria-pressed')) === 'true' ||
          (await option.evaluate((el) => (el as HTMLInputElement).checked));
        if (!on) await option.click();
        break;
      }
    }
  }
}

/** Answers every question on the screen, including the ones it reveals. */
export async function answer(page: Page, replies: Reply[]) {
  if ((await title(page).innerText()) === overview) {
    await page.getByRole('button', { name: 'Seguir con el detalle' }).click();
    return [];
  }
  const asked = new Map<string, string[]>();
  for (;;) {
    let pending: string | undefined;
    for (const unit of await page.locator('[data-step]').all()) {
      const id = (await unit.getAttribute('data-step'))!;
      if (!asked.has(id)) {
        pending = id;
        break;
      }
    }
    if (!pending) break;
    const unit = page.locator(`[data-step="${pending}"]`);
    // The full question and, on a shared screen, its short name.
    const legend = unit.locator(':scope > legend');
    const labels = [(await unit.getAttribute('data-label'))!];
    if (await legend.count()) labels.unshift(await legend.innerText());
    asked.set(pending, [...new Set(labels)]);
    await answerUnit(unit, labels, replies);
  }
  await next(page).click();
  const alert = page.getByRole('alert');
  if (await alert.count()) throw new Error(await alert.first().innerText());
  return [...asked.values()].flat();
}

/** Both stages, up to the review. Returns screen titles and field labels. */
export async function finish(page: Page, replies: Reply[] = []) {
  const seen: string[] = [];
  for (let i = 0; i < 150; i++) {
    const text = await title(page).innerText();
    if (done.test(text)) return seen;
    seen.push(text, ...(await answer(page, replies)));
  }
  throw new Error('El cuestionario no termina');
}

export async function audit(page: Page) {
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
export async function checkFocusClearance(page: Page) {
  for (const control of await page.locator('main select:visible').all()) {
    await control.focus();
    const box = (await control.boundingBox())!;
    const bar = (await page.locator('.app-actions').boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(bar.y);
  }
}

export async function checkLayout(page: Page) {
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
