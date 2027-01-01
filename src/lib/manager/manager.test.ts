import { describe, expect, it } from 'vitest';
import { buildQuestionnaire } from '../questionnaire/engine';
import type { Answers } from '../questionnaire/types';
import { lineId, proposals, type Proposal } from './assessment';
import { BackupError, createBackup, openBackup } from './backup';
import {
  monthBudget,
  recurringAverage,
  setAside,
  unassigned,
  yearBudget,
} from './budget';
import {
  confirmMonth,
  createDataset,
  removeLine,
  saveLine,
  setActual,
  setPlanned,
} from './dataset';
import { applyImport, findDuplicates, type Choice } from './duplicates';
import { DataError, readDataset, upgrade } from './migrations';
import type { Dataset, Line } from './model';

const line = (id: string, over: Partial<Line> = {}): Line => ({
  id,
  kind: 'expense',
  concept: id,
  amount: 10_000,
  frequency: 'monthly',
  from: '2027-01',
  ...over,
});
const dataset = (...lines: Line[]): Dataset =>
  lines.reduce(
    (data, l) => saveLine(data, l, '2027-01'),
    createDataset('personal', new Date('2027-01-01T00:00:00Z')),
  );

describe('monthly and annual budget', () => {
  it('keeps kinds apart and does not count savings as spending', () => {
    const data = dataset(
      line('pay', { kind: 'income', amount: 200_000 }),
      line('rent', { amount: 70_000 }),
      line('loan', { kind: 'debt', amount: 20_000 }),
      line('save', { kind: 'saving', amount: 30_000 }),
    );
    const { planned } = monthBudget(data, '2027-01');
    expect(planned.expense.value).toBe(70_000);
    expect(planned.debt.value).toBe(20_000);
    expect(planned.saving.value).toBe(30_000);
    expect(planned.margin.value).toBe(110_000);
  });

  it('computes yearly totals from yearly amounts, without drift', () => {
    const data = dataset(line('w', { amount: 1_000, frequency: 'weekly' }));
    expect(monthBudget(data, '2027-03').planned.expense.value).toBe(4_333);
    expect(yearBudget(data, 2027).total.expense.value).toBe(52_000);
  });

  it('places periodic payments only in their months', () => {
    const data = dataset(
      line('q', { frequency: 'quarterly', payMonth: 2 }),
      line('pay', {
        kind: 'income',
        frequency: 'pays14',
        extraMonths: [6, 12],
      }),
    );
    const year = yearBudget(data, 2027);
    const with_ = (kind: 'income' | 'expense') =>
      year.months.map((m) => m.planned[kind].value);
    expect(with_('expense').filter(Boolean)).toHaveLength(4);
    expect(with_('expense')[1]).toBe(10_000);
    expect(with_('income')[5]).toBe(20_000);
    expect(year.total.income.value).toBe(140_000);
    expect(year.total.expense.value).toBe(40_000);
    expect(year.unassigned).toEqual([]);
  });

  it('never places a payment whose month is unknown', () => {
    const data = dataset(line('car', { amount: 30_000, frequency: 'yearly' }));
    const year = yearBudget(data, 2027);
    expect(year.months.every((m) => m.planned.expense.value === 0)).toBe(true);
    expect(unassigned(data, 2027)[0]?.amount).toBe(30_000);
    expect(year.total.expense.value).toBe(30_000);
    expect(recurringAverage(data, '2027-01').expense.value).toBe(2_500);
  });

  it('never reads an unknown amount as zero', () => {
    const data = dataset(line('x', { amount: null }), line('y'));
    const month = monthBudget(data, '2027-01');
    expect(month.planned.expense).toEqual({ value: 10_000, incomplete: true });
    expect(month.planned.margin.incomplete).toBe(true);
    expect(yearBudget(data, 2027).total.expense.incomplete).toBe(true);
    expect(confirmMonth(data, '2027-01').records.map((r) => r.lineId)).toEqual([
      'y',
    ]);
  });

  it('respects the first and last month of a line', () => {
    const data = dataset(line('m', { from: '2027-03', endsIn: '2027-05' }));
    expect(yearBudget(data, 2027).total.expense.value).toBe(30_000);
    expect(yearBudget(data, 2026).total.expense.value).toBe(0);
  });

  it('rounds the monthly amount to set aside up', () => {
    const car = line('c', {
      amount: 10_000,
      frequency: 'yearly',
      payMonth: 4,
    });
    expect(setAside(car, '2027-01')).toBe(3_334);
    expect(setAside(car, '2027-04')).toBe(10_000);
    expect(setAside(line('none', { frequency: 'yearly' }), '2027-01')).toBe(
      null,
    );
  });
});

describe('months: adjustments and actual figures', () => {
  it('adjusts one month and leaves the others', () => {
    const data = setPlanned(dataset(line('m')), 'm', '2027-02', 25_000);
    expect(monthBudget(data, '2027-02').planned.expense.value).toBe(25_000);
    expect(monthBudget(data, '2027-03').planned.expense.value).toBe(10_000);
    expect(yearBudget(data, 2027).total.expense.value).toBe(135_000);
    const back = setPlanned(data, 'm', '2027-02', undefined);
    expect(back.records).toEqual([]);
  });

  it('keeps past months when a line is edited', () => {
    const data = saveLine(
      dataset(line('m')),
      line('m', { amount: 20_000 }),
      '2027-03',
    );
    expect(monthBudget(data, '2027-02').planned.expense.value).toBe(10_000);
    expect(monthBudget(data, '2027-03').planned.expense.value).toBe(20_000);
    expect(yearBudget(data, 2027).total.expense.value).toBe(220_000);
  });

  it('fills in a month later without losing or doubling the payment', () => {
    const loose = line('car', { amount: 30_000, frequency: 'yearly' });
    const placed = saveLine(
      dataset(loose),
      { ...loose, payMonth: 2 },
      '2027-05',
    );
    expect(yearBudget(placed, 2027).total.expense.value).toBe(30_000);
    const once = line('tv', { frequency: 'once', onceIn: '2027-02' });
    const moved = saveLine(
      dataset(once),
      { ...once, onceIn: '2027-08' },
      '2027-05',
    );
    expect(yearBudget(moved, 2027).total.expense.value).toBe(10_000);
  });

  it('records only what is typed or confirmed', () => {
    let data = dataset(line('a'), line('b'));
    expect(monthBudget(data, '2027-01').confirmed).toBe(false);
    data = setActual(data, 'a', '2027-01', 12_345);
    data = confirmMonth(data, '2027-01');
    const month = monthBudget(data, '2027-01');
    expect(month.confirmed).toBe(true);
    expect(month.actual.expense.value).toBe(22_345);
    expect(removeLine(data, 'a').records).toHaveLength(1);
  });
});

describe('validation and migrations', () => {
  const data = dataset(line('a'));

  it('refuses invalid, inconsistent and newer data', () => {
    expect(readDataset(data)).toEqual(data);
    for (const bad of [
      null,
      { ...data, extra: 1 },
      { ...data, lines: [{ ...data.lines[0], amount: 1.5 }] },
      { ...data, lines: [{ ...data.lines[0], amount: -1 }] },
      { ...data, records: [{ lineId: 'ghost', month: '2027-01', actual: 1 }] },
      { ...data, lines: [...data.lines, ...data.lines] },
    ]) {
      expect(() => readDataset(bad)).toThrow(DataError);
    }
    expect(() => readDataset({ ...data, schemaVersion: 2 })).toThrow('newer');
  });

  it('runs the steps in order and leaves the original untouched', () => {
    const old = { schemaVersion: 1, trail: '' };
    const add = (mark: string) => (d: Record<string, unknown>) => ({
      ...d,
      trail: `${d.trail as string}${mark}`,
    });
    expect(upgrade(old, [add('a'), add('b')], 3)).toEqual({
      schemaVersion: 3,
      trail: 'ab',
    });
    const fail = () => {
      throw new Error('broken step');
    };
    expect(() => upgrade(old, [add('a'), fail], 3)).toThrow('broken step');
    expect(old).toEqual({ schemaVersion: 1, trail: '' });
  });
});

describe('encrypted backup', () => {
  const data = dataset(line('secret concept', { amount: 987_654 }));
  const now = new Date('2027-01-01T00:00:00Z');

  it('restores the same data and shows nothing in clear', async () => {
    const file = await createBackup(data, 'correct horse', now);
    expect(file).not.toContain('secret concept');
    expect(file).not.toContain('987654');
    expect((await openBackup(file, 'correct horse')).data).toEqual(data);
  });

  it('refuses a wrong password, an altered file and other files', async () => {
    const file = await createBackup(data, 'correct horse', now);
    const problem = (text: string, password = 'correct horse') =>
      openBackup(text, password).catch((e: BackupError) => e.problem);
    expect(await problem(file, 'wrong horse')).toBe('password');
    expect(await problem(file.replace('2027-01-01', '2027-01-02'))).toBe(
      'password',
    );
    expect(await problem('{}')).toBe('format');
    expect(await problem('not json')).toBe('format');
    expect(await problem(file.replace('600000', '1'))).toBe('format');
    await expect(createBackup(data, 'short', now)).rejects.toThrow();
  });
});

describe('from the assessment', () => {
  const answers = (values: Record<string, unknown>): Answers =>
    Object.fromEntries(
      Object.entries(values).map(([key, value]) => [
        key,
        { status: 'known', value },
      ]),
    ) as Answers;
  const facts = buildQuestionnaire(
    'personal',
    answers({
      'income_has:a1': 'yes',
      'income_regularity:a1': 'regular',
      'income_net:a1': { min: '1.500', period: 'pays14' },
      exp_housing: { min: '600', period: 'monthly' },
      exp_food: { min: '200', max: '300', period: 'monthly' },
      exp_annual: { min: '900', period: 'annual' },
      debt_types: ['personal_loan'],
      debt_count_personal_loan: '1',
      'debt_payment:personal_loan-1': { min: '150' },
      'debt_payer:personal_loan-1': 'a1',
    }),
  ).facts;

  it('proposes declared figures, without months or invented values', () => {
    const list = proposals(facts, 'individual');
    const by = (id: string) => list.find((p) => p.id === id);
    expect(by('income:a1')).toMatchObject({
      kind: 'income',
      amount: 150_000,
      frequency: 'pays14',
    });
    expect(by('exp:housing')?.amount).toBe(60_000);
    expect(by('exp:food')).toMatchObject({
      amount: null,
      range: { min: 20_000, max: 30_000 },
    });
    expect(by('annual')).toMatchObject({ frequency: 'yearly' });
    // Not answered: nothing, not a zero.
    expect(by('exp:transport')).toBeUndefined();
    expect(list.every((p) => !('payMonth' in p))).toBe(true);
    expect(list.filter((p) => p.kind === 'debt')).toHaveLength(
      facts.debts.length,
    );
  });
});

describe('FM-04.1: copying does not duplicate', () => {
  const proposal = (id: string, over: Partial<Proposal> = {}): Proposal => ({
    id,
    kind: 'income',
    concept: 'Ingresos',
    amount: 150_000,
    frequency: 'monthly',
    ...over,
  });
  const pay = proposal('income:a1');
  const partner = proposal('income:a2', { concept: 'Ingresos (Pareja)' });
  const debt = proposal('debt:d1', {
    kind: 'debt',
    concept: 'Hipoteca',
    amount: 60_000,
  });
  const income = (id: string, over: Partial<Line> = {}) =>
    line(id, { kind: 'income', amount: 150_000, ...over });
  const match = (lines: Line[], list: Proposal[]) =>
    findDuplicates(
      lines,
      list,
      list.map((p) => p.amount),
      '2027-03',
    );
  const copy = (
    data: Dataset,
    list: Proposal[],
    choice: Choice = 'keep',
  ): ReturnType<typeof applyImport> => {
    const found = match(data.lines, list);
    return applyImport(
      data,
      list.map((p, i) => ({
        proposal: p,
        amount: p.amount!,
        choice,
        target: found[i]?.lines[0]?.id,
      })),
      '2027-03',
    );
  };

  it('asks about the same money or a related word under another name', () => {
    for (const over of [
      { concept: 'Nómina', amount: 140_000 },
      { concept: 'Trabajo' },
      { concept: 'Salary', frequency: 'pays14' as const },
    ]) {
      expect(match([income('x', over)], [pay])[0]?.status).toBe('probable');
    }
    expect(
      match([income('x', { concept: 'Beca', amount: 40_000 })], [pay])[0],
    ).toBeNull();
    expect(match([line('x', { concept: 'Ingresos' })], [pay])[0]).toBeNull();
    expect(match([income('x', { endsIn: '2027-02' })], [pay])[0]).toBeNull();
  });

  it('asks about every line of the category and never offers to pick one', () => {
    const food = proposal('exp:food', {
      kind: 'expense',
      concept: 'Alimentación',
      category: 'Alimentación',
      amount: 30_000,
    });
    const lines = [
      line('a', { concept: 'Mercado', category: 'Food', amount: 20_000 }),
      line('b', { concept: 'Fruta', category: 'Alimentación' }),
    ];
    expect(match(lines, [food])[0]?.lines).toHaveLength(2);
    const result = copy(dataset(...lines), [food], 'replace');
    expect(result).toMatchObject({ added: 0, replaced: 0 });
  });

  it('keeps two equal salaries apart', () => {
    const empty = createDataset('household', new Date());
    const first = copy(empty, [pay, partner]);
    expect(first.added).toBe(2);
    expect(
      match(first.data.lines, [pay, partner]).map((m) => m?.status),
    ).toEqual(['copied', 'copied']);
    // One salary typed by hand stands for one of the two, not both.
    const typed = dataset(income('x', { concept: 'Nómina' }));
    expect(copy(typed, [pay, partner]).added).toBe(1);
  });

  it('does what was chosen, and nothing more the second time', () => {
    const typed = dataset(income('x', { concept: 'Nómina', amount: 140_000 }));
    expect(copy(typed, [pay]).data).toEqual(typed);

    const replaced = copy(typed, [pay], 'replace');
    expect(replaced).toMatchObject({ added: 0, replaced: 1 });
    expect(replaced.data.lines).toHaveLength(1);
    expect(replaced.data.lines[0]).toMatchObject({
      id: 'x',
      amount: 150_000,
    });
    // Earlier months keep what was planned then.
    expect(monthBudget(replaced.data, '2027-01').planned.income.value).toBe(
      140_000,
    );

    const both = copy(typed, [pay], 'both');
    expect(both.data.lines).toHaveLength(2);
    for (const { data } of [replaced, both]) {
      for (const choice of ['keep', 'replace', 'both'] as const) {
        expect(copy(data, [pay], choice).data).toEqual(data);
      }
    }
  });

  it('asks again when an earlier copy now has another figure', () => {
    const data = copy(dataset(), [pay]).data;
    const raised = proposal('income:a1', { amount: 160_000 });
    expect(match(data.lines, [raised])[0]?.status).toBe('probable');
    const both = copy(data, [raised], 'both').data;
    expect(both.lines).toHaveLength(2);
    expect(copy(both, [raised], 'both').data).toEqual(both);
  });

  it('does not replace a line the person did not see', () => {
    const typed = dataset(income('x', { concept: 'Nómina' }));
    const result = applyImport(
      typed,
      [{ proposal: pay, amount: 150_000, choice: 'replace', target: 'gone' }],
      '2027-03',
    );
    expect(result.data).toEqual(typed);
  });

  it('recognises an earlier copy after a rename, and debts by amount', () => {
    const has = (p: Proposal, over: Partial<Line>) =>
      match([line('x', { kind: p.kind, ...over })], [p])[0]?.status;
    expect(
      has(pay, { id: lineId(pay), concept: 'Sueldo', amount: 150_000 }),
    ).toBe('copied');
    expect(
      has(debt, { id: lineId(debt), concept: 'Mortgage', amount: 60_000 }),
    ).toBe('copied');
    expect(
      has(debt, { id: lineId(debt), concept: 'Coche', amount: 20_000 }),
    ).toBeUndefined();
  });

  it('keeps ids valid and unique per debt', () => {
    expect(lineId(pay)).toBe('import:income:a1');
    expect(lineId(debt)).not.toBe(lineId(debt));
    expect(lineId(debt).length).toBeLessThanOrEqual(64);
  });
});
