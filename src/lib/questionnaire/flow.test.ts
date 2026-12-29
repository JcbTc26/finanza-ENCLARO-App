import { describe, expect, it } from 'vitest';
import type { Answer } from '../assessment';
import {
  buildQuestionnaire,
  calculateAssessment,
  completeness,
  nextScreenId,
  OVERVIEW,
  SUMMARY,
  toScreens,
  validate,
  type Screen,
} from './engine';
import { buildOverview } from './overview';
import { replyTo, scenarios, type Scenario } from './scenarios.fixtures';
import type { RawValue } from './types';

/** Goes through both stages the way the interface does. */
function walk(scenario: Scenario) {
  const { mode } = scenario;
  const answers: Record<string, Answer<RawValue>> = {};
  const seen = new Set<string>();
  const visited: Screen[] = [];
  let essential: Record<string, Answer<RawValue>> | undefined;
  const build = () => buildQuestionnaire(mode, answers);
  let current: string = build().steps[0]!.id;
  for (let i = 0; current !== SUMMARY && i < 300; i++) {
    if (current === OVERVIEW) {
      essential = { ...answers };
      const next = buildOverview(build(), seen).next;
      current = next?.id ?? SUMMARY;
      continue;
    }
    const shown = () =>
      toScreens(mode, build().steps).find((s) =>
        s.steps.some((x) => x.id === current),
      )!;
    // Follow-ups appear on the same screen as their trigger is answered.
    const asked = new Set<string>();
    let screen = shown();
    const visible = new Set<string>();
    for (;;) {
      // A question already on screen never vanishes while answering it.
      const now = screen.steps.map((x) => x.id);
      expect(now).toEqual(expect.arrayContaining([...visible]));
      for (const id of now) visible.add(id);
      const step = screen.steps.find((x) => !asked.has(x.id));
      if (!step) break;
      const reply = replyTo(scenario, step);
      expect(validate(step, reply), step.id).toBeNull();
      if (reply) answers[step.id] = reply;
      asked.add(step.id);
      seen.add(step.id);
      screen = shown();
    }
    visited.push(screen);
    const screens = toScreens(mode, build().steps);
    current = nextScreenId(screens, screen.id, seen, false);
  }
  return { answers, essential: essential!, seen, visited, last: current };
}

const all = scenarios.map((s) => [s.name, s] as const);

describe.each(all)('%s', (_, scenario) => {
  const run = walk(scenario);
  const final = buildQuestionnaire(scenario.mode, run.answers);
  const ids = run.visited.flatMap((s) => s.steps.map((x) => x.id));

  it('ends, without repeating or skipping anything it asks', () => {
    expect(run.last).toBe(SUMMARY);
    expect(new Set(ids).size).toBe(ids.length);
    const due = final.steps.filter((s) => s.tier !== 'extra');
    expect(due.filter((s) => !run.seen.has(s.id))).toEqual([]);
  });

  it('gives a reason for every detail question and none for the rest', () => {
    for (const step of final.steps) {
      expect(Boolean(step.reason), step.id).toBe(step.tier === 'detail');
    }
  });

  // The essential stage must already hold everything the figures need.
  it('keeps the preliminary figures after the detail stage', () => {
    const before = calculateAssessment(scenario.mode, run.essential);
    const after = calculateAssessment(scenario.mode, run.answers);
    for (const key of ['individual', 'household'] as const) {
      for (const figure of [
        'income',
        'expenses',
        'debtService',
        'cashFlow',
        'availableCash',
        'essentialAndDebtCoverage',
      ] as const) {
        expect(before[key]?.[figure], `${key}.${figure}`).toEqual(
          after[key]?.[figure],
        );
      }
    }
  });

  it('shows a figure only when it is complete', () => {
    const questionnaire = buildQuestionnaire(scenario.mode, run.essential);
    const result = calculateAssessment(scenario.mode, run.essential);
    const views = [result.individual, result.household].filter((v) => v);
    buildOverview(questionnaire, run.seen).groups.forEach((group, i) => {
      for (const figure of group.figures) {
        const outcome = views[i]![figure.id as 'income'];
        expect(figure.value !== null).toBe(outcome.status === 'complete');
      }
    });
  });
});

const find = (name: string) => scenarios.find((s) => s.name === name)!;
const tiers = (scenario: Scenario) =>
  new Map(
    buildQuestionnaire(scenario.mode, walk(scenario).answers).steps.map((s) => [
      s.question.id,
      s.tier,
    ]),
  );

describe('stages', () => {
  it('leaves habits and support as voluntary without any sign of strain', () => {
    const tier = tiers(find('Personal sencillo'));
    for (const id of ['impulse', 'budget', 'support', 'reserve']) {
      expect(tier.get(id), id).toBe('extra');
    }
    expect(tier.get('loss_months')).toBe('detail');
    expect(tier.get('asset_types')).toBe('detail');
    // Already a figure: it is not asked again in words.
    expect(tier.has('overspend')).toBe(false);
  });

  it('investigates when the answers show strain', () => {
    const tier = tiers(find('Con varias vulnerabilidades'));
    for (const id of ['impulse', 'budget', 'support', 'credit_cause']) {
      expect(tier.get(id), id).toBe('detail');
    }
  });

  it('asks in words only when the margin cannot be computed', () => {
    expect(tiers(find('Con información que falta')).get('overspend')).toBe(
      'detail',
    );
  });

  it('lists what is missing instead of assuming zero', () => {
    const scenario = find('Con información que falta');
    const questionnaire = buildQuestionnaire(
      scenario.mode,
      walk(scenario).essential,
    );
    const [group] = buildOverview(questionnaire, new Set()).groups;
    expect(group!.figures.every((f) => f.value === null)).toBe(true);
    expect(group!.figures.every((f) => f.missing.length > 0)).toBe(true);
    expect(completeness(questionnaire).gaps.length).toBeGreaterThan(0);
  });

  it('does not ask to complete what cannot be computed', () => {
    const scenario = find('Combinado con bienes propios y comunes');
    const { essential, seen } = walk(scenario);
    const [own] = buildOverview(
      buildQuestionnaire(scenario.mode, essential),
      seen,
    ).groups;
    const coverage = own!.figures.find(
      (f) => f.id === 'essentialAndDebtCoverage',
    )!;
    expect(coverage).toMatchObject({ value: null, missing: [] });
    expect(coverage.blocked).toMatch(/aportación/);
  });

  it('groups related amounts and keeps one answer each', () => {
    const { visited } = walk(find('Personal sencillo'));
    const basics = visited.find((s) => s.id === 'exp_housing')!;
    expect(basics.steps.map((s) => s.id)).toEqual([
      'exp_housing',
      'exp_utilities',
      'exp_food',
    ]);
  });

  it('asks living arrangements in a household only for a single adult', () => {
    const asked = (adults: string) =>
      buildQuestionnaire('household', {
        adults: { status: 'known', value: adults },
      }).steps.some((s) => s.id === 'living');
    expect(asked('1')).toBe(true);
    expect(asked('2')).toBe(false);
  });
});

describe('returning from the overview or the review', () => {
  const scenario = find('Personal sencillo');
  const run = walk(scenario);
  const screens = toScreens(
    scenario.mode,
    buildQuestionnaire(scenario.mode, run.answers).steps,
  );

  it('goes back to the overview after correcting before the detail', () => {
    const essential = new Set(Object.keys(run.essential));
    for (const s of screens.filter((s) => s.steps[0]!.tier === 'essential')) {
      for (const step of s.steps) essential.add(step.id);
    }
    expect(nextScreenId(screens, 'exp_housing', essential, true)).toBe(
      OVERVIEW,
    );
  });

  it('goes back to the review once everything was seen', () => {
    expect(nextScreenId(screens, 'exp_housing', run.seen, true)).toBe(SUMMARY);
    expect(nextScreenId(screens, 'loss_months', run.seen, true)).toBe(SUMMARY);
  });

  it('drops only what an earlier change makes irrelevant', () => {
    const changed = {
      ...run.answers,
      'income_regularity:a1': { status: 'known' as const, value: 'irregular' },
    };
    const { active } = buildQuestionnaire(scenario.mode, changed);
    expect(active['income_net:a1']).toBeUndefined();
    expect(active['exp_housing']).toEqual(run.answers['exp_housing']);
  });
});
