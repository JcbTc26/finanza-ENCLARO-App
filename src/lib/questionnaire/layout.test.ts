import { describe, expect, it } from 'vitest';
import { buildQuestionnaire, toScreens } from './engine';
import { replyTo, scenarios } from './scenarios.fixtures';
import type { Answers, RawValue } from './types';
import type { Answer } from '../assessment';

/** Screens are presentation only: they must not touch what is asked. */
describe.each(scenarios.map((s) => [s.name, s] as const))(
  '%s: screens',
  (_, scenario) => {
    const answers: Record<string, Answer<RawValue>> = {};
    // Answer everything, including what each answer reveals.
    for (let i = 0; i < 300; i++) {
      const step = buildQuestionnaire(scenario.mode, answers).steps.find(
        (s) => !(s.id in answers) && replyTo(scenario, s),
      );
      if (!step) break;
      answers[step.id] = replyTo(scenario, step)!;
    }
    const { steps } = buildQuestionnaire(scenario.mode, answers as Answers);
    const screens = toScreens(scenario.mode, steps);

    it('keeps every question, in the same order', () => {
      expect(screens.flatMap((s) => s.steps.map((x) => x.id))).toEqual(
        steps.map((s) => s.id),
      );
    });

    it('never mixes people or stages, and stays short', () => {
      for (const screen of screens) {
        const own = new Set(
          screen.steps.map((s) => `${s.instance.key}/${s.tier}`),
        );
        expect(own.size, screen.id).toBe(1);
        expect(screen.steps.length, screen.id).toBeLessThanOrEqual(6);
        expect(screen.title, screen.id).not.toMatch(/undefined|\{x\}/);
        // Choice questions are tall.
        const choices = screen.steps.filter((s) =>
          ['single', 'multi'].includes(s.question.type),
        );
        expect(choices.length, screen.id).toBeLessThanOrEqual(3);
      }
    });
  },
);
