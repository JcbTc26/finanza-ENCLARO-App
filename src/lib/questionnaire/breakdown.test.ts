import { describe, expect, it } from 'vitest';
import { answerOf, draftOf, type Draft } from './draft';
import { buildQuestionnaire, calculateAssessment, validate } from './engine';
import { describeMoney, sumParts, type MoneyInput } from './money';

// UX-07 invariants: parts only build the total that calculations read, and a
// blank part is unknown, never zero.
const known = (value: string | string[] | MoneyInput) =>
  ({ status: 'known', value }) as const;
const base = {
  adults: known('1'),
  dependants: known('0'),
};
const stepFor = (id: string) =>
  buildQuestionnaire('personal', base).steps.find((s) => s.id === id)!;

const part = (id: string, min: string, period = 'annual' as const) => ({
  id,
  min,
  period,
});
const full = (values: string[]) =>
  ['insurance', 'taxes', 'repairs', 'holidays', 'rest'].map((id, i) =>
    part(id, values[i]!),
  );
const draft = (parts: Draft['parts'], extra: Partial<Draft> = {}): Draft => ({
  status: null,
  text: '',
  max: '',
  range: false,
  period: 'annual',
  times: '',
  split: true,
  parts,
  ...extra,
});
const typed = (values: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(values).map(([id, min]) => [
      id,
      { min, max: '', period: 'annual' as const },
    ]),
  );
const every = {
  insurance: '300',
  taxes: '200,50',
  repairs: '0',
  holidays: '600',
  rest: '0',
};

describe('desglose de gastos no mensuales', () => {
  it('suma las partes y conserva la periodicidad común', () => {
    const { total, annual } = sumParts(
      full(['300', '200,50', '0', '600', '0']),
    );
    expect(annual).toEqual({ min: 110_050, max: 110_050 });
    expect(total).toEqual({ min: '1100,50', period: 'annual' });
  });

  it('con periodicidades distintas expresa el total al año', () => {
    const { total } = sumParts([
      { id: 'a', min: '10', period: 'monthly' },
      { id: 'b', min: '30', period: 'quarterly' },
      { id: 'c', min: '100', period: 'annual' },
    ]);
    expect(total).toEqual({ min: '340,00', period: 'annual' });
  });

  it('una parte sin dato no vale cero: no hay total', () => {
    const result = sumParts([part('a', '300'), part('b', '')]);
    expect(result.total).toBeNull();
    expect(result.missing).toEqual(['b']);
    expect(result.annual.min).toBe(30_000);

    const step = stepFor('exp_annual');
    const answer = answerOf(step.question, draft(typed({ insurance: '300' })));
    expect(validate(step, answer)).toMatch(/Completa cada parte/);
  });

  it('suma los intervalos', () => {
    const { total } = sumParts([
      { id: 'a', min: '100', max: '150', period: 'annual' },
      { id: 'b', min: '50', period: 'annual' },
    ]);
    expect(total).toEqual({ min: '150,00', max: '200,00', period: 'annual' });
  });

  it('«No lo sé» sustituye al desglose y en blanco no responde', () => {
    const { question } = stepFor('exp_annual');
    expect(
      answerOf(question, draft(typed(every), { status: 'unknown' })),
    ).toEqual({ status: 'unknown' });
    expect(answerOf(question, draft({}))).toBeUndefined();
  });

  it('se calcula igual que el total escrito y no se cuenta dos veces', () => {
    const step = stepFor('exp_annual');
    const answer = answerOf(step.question, draft(typed(every)))!;
    expect(validate(step, answer)).toBeNull();
    const monthly = (given: typeof answer) =>
      calculateAssessment('personal', { ...base, exp_annual: given })
        .individual!.irregularExpenses;
    expect(monthly(answer)).toEqual(
      monthly(known({ min: '1100,50', period: 'annual' })),
    );
    expect(
      describeMoney(
        answer.status === 'known' ? (answer.value as MoneyInput) : { min: '' },
      ),
    ).toBe('1.100,50\u00a0€ al año');
    // Editing reopens the parts, with no total typed beside them.
    const again = draftOf(step.question, answer);
    expect(again).toMatchObject({ split: true, text: '' });
    expect(answerOf(step.question, again)).toEqual(answer);
  });
});
