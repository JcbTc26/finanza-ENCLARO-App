import { describe, expect, it } from 'vitest';
import {
  assessmentModes,
  isAssessmentMode,
  knownValue,
  modeDefinitions,
  summarizeCompleteness,
  type Answer,
} from './assessment';

describe('modos de evaluación', () => {
  it('define exactamente tres modos', () => {
    expect(assessmentModes).toEqual(['personal', 'household', 'combined']);
    expect(isAssessmentMode('combined')).toBe(true);
    expect(isAssessmentMode('')).toBe(false);
    expect(isAssessmentMode('hogar')).toBe(false);
  });

  it('el modo personal solo pide la perspectiva individual', () => {
    expect(modeDefinitions.personal.perspectives).toEqual(['individual']);
    expect(modeDefinitions.personal.crossAnalyses).toEqual([]);
  });

  it('el modo hogar solo pide la perspectiva del hogar', () => {
    expect(modeDefinitions.household.perspectives).toEqual(['household']);
    expect(modeDefinitions.household.crossAnalyses).toEqual([]);
  });

  it('el modo combinado separa ambas perspectivas y las compara', () => {
    expect(modeDefinitions.combined.perspectives).toEqual([
      'individual',
      'household',
    ]);
    expect(modeDefinitions.combined.crossAnalyses).toHaveLength(2);
  });
});

describe('información parcial', () => {
  it('nunca convierte un dato ausente en cero', () => {
    const missing: Answer<number>[] = [
      { status: 'unknown' },
      { status: 'declined' },
      { status: 'not_applicable' },
    ];
    for (const answer of missing) expect(knownValue(answer)).toBeUndefined();
    expect(knownValue({ status: 'known', value: 0 })).toBe(0);
  });

  it('cuenta cada estado por separado', () => {
    expect(
      summarizeCompleteness([
        { status: 'known', value: 10 },
        { status: 'unknown' },
        { status: 'unknown' },
        { status: 'declined' },
      ]),
    ).toEqual({ known: 1, unknown: 2, declined: 1, not_applicable: 0 });
  });
});
