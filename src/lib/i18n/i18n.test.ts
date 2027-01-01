import { afterEach, describe, expect, it } from 'vitest';
import type { AssessmentMode } from '../assessment';
import { scenarios, run, type Replies } from '../plan/fixtures';
import { matrix } from '../qa-04.fixtures';
import { buildOverview } from '../questionnaire/overview';
import { toScreens } from '../questionnaire/engine';
import { formatEuros, parseAmount } from '../questionnaire/money';
import { scenarios as journeys } from '../questionnaire/scenarios.fixtures';
import { assessReadiness } from '../readiness/assess';
import { explanations, pathways, sources } from '../readiness/content';
import { questions } from '../readiness/questions';
import { scoreAssessment } from '../score/assess';
import { localDecimal } from './decimal';
import { messages } from '.';
import { detectLocale, setLocale, type Locale } from './locale';

afterEach(() => setLocale('es'));

const households: [AssessmentMode, Replies][] = [
  ...Object.values(scenarios),
  ...Object.values(matrix),
  ...journeys.map((j): [AssessmentMode, Replies] => [j.mode, j.replies]),
];

/** Everything the domain says about one household, in one language. */
function outputs(locale: Locale, [mode, replies]: (typeof households)[number]) {
  setLocale(locale);
  const { input, diagnosis, plan } = run(mode, replies);
  const { questionnaire } = input;
  return structuredClone(
    JSON.parse(
      JSON.stringify({
        steps: questionnaire.steps,
        overview: buildOverview(questionnaire, new Set()),
        screens: toScreens(mode, questionnaire.steps),
        diagnosis,
        plan,
        readiness: assessReadiness(input),
        score: scoreAssessment(input),
        contradictions: questionnaire.contradictions,
        content: [sources, explanations, pathways],
        questions,
      }),
    ),
  ) as unknown;
}

/** Same shape and numbers, words removed. */
const figures = (value: unknown): unknown =>
  typeof value === 'string'
    ? ''
    : Array.isArray(value)
      ? value.map(figures)
      : value && typeof value === 'object'
        ? Object.fromEntries(
            Object.entries(value).map(([k, v]) => [k, figures(v)]),
          )
        : value;

const strings = (value: unknown): string[] =>
  typeof value === 'string'
    ? [value]
    : value && typeof value === 'object'
      ? Object.values(value).flatMap(strings)
      : [];

/** Official names stay in Spanish inside English sentences. */
const names =
  /Banco de España|Finanzas para Todos|Ingreso Mínimo Vital|bono social|Real Decreto-ley|https?:\S+/g;
const spanish =
  /[ñ¿¡]|[áéíóú]|\b(el|la|los|las|de|del|que|para|con|sin|por|una|tus?|al|más|hay|falta[n]?|cuotas?|gastos?|ingresos?)\b/i;

describe('I18N-01: messages', () => {
  it('has the same ids and parameters in both languages', () => {
    const { es, en } = messages;
    expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort());
    const params = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const id of Object.keys(es) as (keyof typeof es)[]) {
      expect(params(en[id]), id).toEqual(params(es[id]));
      expect(en[id].trim() || es[id].trim() === '', id).toBeTruthy();
    }
  });

  it('detects a supported language and falls back to Spanish', () => {
    expect(detectLocale(null, ['en-US', 'es-ES'])).toBe('en');
    expect(detectLocale(null, ['fr-FR', 'es-AR'])).toBe('es');
    expect(detectLocale(null, ['fr-FR', 'de'])).toBe('es');
    expect(detectLocale('es', ['en-GB'])).toBe('es');
    expect(detectLocale('xx', ['en-GB'])).toBe('en');
  });
});

describe('I18N-01: figures', () => {
  it('formats euros by language', () => {
    expect(formatEuros(125050).replace(/\s/g, ' ')).toBe('1.250,50 €');
    setLocale('en');
    expect(formatEuros(125050)).toBe('€1,250.50');
  });

  it('reads English input as the same amount, in both directions', () => {
    setLocale('en');
    for (const [typed, cents] of [
      ['1,250.50', 125050],
      ['1,250', 125000],
      ['12.5', 1250],
      ['12,50', 1250],
    ] as const) {
      expect(parseAmount(localDecimal(typed)), typed).toBe(cents);
      expect(localDecimal(localDecimal(typed))).toBe(typed);
    }
    // Three decimals are refused, never read as thousands.
    expect(parseAmount(localDecimal('1.250'))).toBeNull();
    // Typed in Spanish, shown in English.
    expect(localDecimal('1.250,50')).toBe('1,250.50');
  });
});

describe('I18N-01: the domain in two languages', () => {
  const results = households.map((h) => ({
    es: outputs('es', h),
    en: outputs('en', h),
  }));

  it('gives the same figures, states and structure', () => {
    for (const { es, en } of results) expect(figures(en)).toEqual(figures(es));
  });

  it('leaves no Spanish sentence in English', () => {
    const left = new Set<string>();
    for (const { en } of results) {
      for (const text of strings(en)) {
        // Ids and references have no spaces.
        if (text.includes(' ') && spanish.test(text.replace(names, ''))) {
          left.add(text);
        }
      }
    }
    expect([...left]).toEqual([]);
  });

  it('switches a table built once without rebuilding it', () => {
    const first = explanations[0]!;
    const spanishText = JSON.stringify(first);
    setLocale('en');
    expect(JSON.stringify(first)).not.toBe(spanishText);
    setLocale('es');
    expect(JSON.stringify(first)).toBe(spanishText);
  });
});
