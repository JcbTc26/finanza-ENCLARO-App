/*
 * FIN-01: the conclusions printed in docs/FIN-01-EXPERT-REVIEW.md, over the
 * QA-04 households (their figures are checked in qa-04.test.ts). They record
 * what ENCLARO says today for a financial expert to judge: passing is not
 * professional validation. A change here must update that document.
 */
import { describe, expect, it } from 'vitest';
import { run } from './plan/fixtures';
import { matrix } from './qa-04.fixtures';
import { scoreAssessment } from './score/assess';

/** [problems of the first view, plan strategies, experimental score]. */
const expected: Record<string, [string, string, number | null]> = {
  lowIncomeSustainable: ['', 'P1 P2', 100],
  highIncomeDeficit: ['shortfall liquidity?', 'F2 V1 L3 D6 D5 G3', 12],
  essentialsUncovered: ['shortfall', 'N1 F3 L3 F2 V1 G3', 0],
  heavyHousing: ['shortfall liquidity?', 'F2 V1 L3 V2 G3', 5],
  necessaryVehicle: ['shortfall', 'F2 C3 V1 L3 D6 D5', 31],
  optionalVehicle: ['shortfall', 'F2 C2 V1 L3 D6 D5', 31],
  overdue: ['arrears liquidity? margin?', 'N2 D6 G3', 14],
  debtFree: ['', 'P1 P2', 100],
  assetRichCashPoor: ['liquidity?', 'L2', 60],
  irregular: ['shortfall? income?', 'F1 I1 V1 G3', 89],
  dependantsOneIncome: ['income? member?', 'H2 I2', 100],
  stable: ['', 'P1 P2', 100],
  vulnerableMember: ['member margin?', 'F2 L3 H2 G3', null],
  externalCoBorrower: ['', 'D3 P1 P2', 80],
  missingAndEstimated: ['', 'F1', null],
  contradictory: ['', 'F1', null],
  upcomingPayments: ['upcoming? margin?', 'N4 G3', 57],
};

describe('FIN-01: conclusions offered for expert review', () => {
  it('covers every scenario', () => {
    expect(Object.keys(expected).sort()).toEqual(Object.keys(matrix).sort());
  });

  it.each(Object.entries(expected))('%s', (name, row) => {
    const [mode, replies] = matrix[name]!;
    const { input, diagnosis, plan } = run(mode, {
      loss_months: 'unknown',
      ...replies,
    });
    // "?" marks a problem that is not confirmed by the figures alone.
    const problems = diagnosis.views[0]!.problems.map(
      (p) => p.id.split(':')[0] + (p.confirmed ? '' : '?'),
    );
    const [score] = scoreAssessment(input);
    expect([
      problems.join(' '),
      plan.views[0]!.proposals.map((p) => p.strategy).join(' '),
      score!.score?.min ?? null,
    ]).toEqual(row);
  });
});
