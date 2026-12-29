import { describe, expect, it } from 'vitest';
import type { Answer, AssessmentMode } from '../assessment';
import { buildQuestionnaire } from '../questionnaire/engine';
import type { RawValue } from '../questionnaire/types';
import { detect } from './detect';

const k = (value: RawValue): Answer<RawValue> => ({ status: 'known', value });
const eur = (min: string) => k({ min, period: 'monthly' });
const sensitive =
  /^(hidden|overspend|avoidance|impulse|unneeded|budget|support)(:|$)/;
const habitText = /impulso|no se usan|presupuesto\./i;

/** No saving despite a margin, with every habit admitted. */
function findings(mode: AssessmentMode, adults: string) {
  const answers: Record<string, Answer<RawValue>> = {
    adults: k(adults),
    living: k('partner'),
    dependants: k('0'),
    exp_contribution: eur('200'),
    exp_personal: eur('100'),
    'exp_personal:a1': eur('100'),
    'exp_personal:a2': eur('100'),
    debt_types: k(['none']),
    cash: k({ min: '50' }),
    saving_monthly: eur('0'),
    saving_own: eur('0'),
    impulse: k('often'),
    unneeded: k('often'),
    budget: k('no'),
    hidden: k('often'),
    avoidance: k('often'),
    support: k('no'),
  };
  for (const who of ['a1', 'a2']) {
    answers[`income_has:${who}`] = k('yes');
    answers[`income_regularity:${who}`] = k('regular');
    answers[`income_net:${who}`] = eur('2000');
    answers[`income_extra:${who}`] = eur('0');
  }
  for (const id of [
    'housing',
    'utilities',
    'food',
    'transport',
    'health',
    'education',
    'subscriptions',
    'leisure',
    'other',
    'annual',
  ]) {
    answers[`exp_${id}`] = eur('50');
  }
  return detect(buildQuestionnaire(mode, answers));
}

describe.each([
  ['household', '1'],
  ['household', '2'],
  ['combined', '2'],
] as const)('%s with %s adults: personal habits', (mode, adults) => {
  const all = findings(mode, adults);
  const home = all.filter((f) => f.perspective === 'household');

  it('never reach the household view', () => {
    expect(home.map((f) => f.rule)).toContain('budget.no_saving');
    for (const finding of home) {
      expect(finding.personal ?? []).toEqual([]);
      expect(JSON.stringify(finding)).not.toMatch(habitText);
      expect(
        [...finding.answers, ...finding.followUps].filter((id) =>
          sensitive.test(id),
        ),
      ).toEqual([]);
    }
  });
});

describe('own view', () => {
  it.each(['personal', 'combined'] as const)(
    '%s keeps the habits apart from the shared context',
    (mode) => {
      const own = findings(mode, '2').find(
        (f) => f.id === 'budget.no_saving:individual',
      )!;
      expect(own.personal).toHaveLength(3);
      expect(own.context.join(' ')).not.toMatch(habitText);
    },
  );
});
