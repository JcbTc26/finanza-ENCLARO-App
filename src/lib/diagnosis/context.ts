import type { Perspective } from '../assessment';
import { createBase, type Base, type Scope } from '../detection/base';
import type { Finding } from '../detection/types';
import type { Contradiction } from '../questionnaire/analysis';
import type {
  Calculation,
  Outcome,
  View as Figures,
} from '../questionnaire/calculations';
import type { Questionnaire } from '../questionnaire/engine';
import type { Range } from '../questionnaire/money';
import { amount } from '../questionnaire/totals';
import type { Instance } from '../questionnaire/types';
import type { Audience, Signal, Statement } from './types';

/** Everything one view is allowed to read. */
export interface Ctx {
  questionnaire: Questionnaire;
  calculation: Calculation;
  base: Base;
  audience: Audience;
  perspective: Perspective;
  /** True where shared costs, cash and upcoming payments are declared. */
  main: boolean;
  /** Personal habits: only ever in one's own private view. */
  own: boolean;
  /** The home in combined mode: personal answers are out of its reach. */
  limited: boolean;
  asOf: string;
  scope: Scope;
  figures: Figures;
  people: Instance[];
  signals: Signal[];
  contradictions: Contradiction[];
}

export const complete = (o: Outcome): Range | null =>
  o.status === 'complete' ? o.value : null;

export const baseId = (stepId: string) => stepId.split(':')[0]!;

/** References to the answers given to these catalogue questions. */
export function answered(ctx: Ctx, ...ids: string[]): string[] {
  return Object.keys(ctx.questionnaire.active)
    .filter((id) => ids.includes(baseId(id)))
    .map((id) => `answer:${id}`);
}

export const calc = (ctx: Ctx, ...names: (keyof Figures)[]) =>
  names.map((n) => `calc:${ctx.perspective}.${n}`);

export const statement = (
  kind: Statement['kind'],
  role: Statement['role'],
  text: string,
  refs: string[],
  sensitive = false,
): Statement => ({ kind, role, text, refs, sensitive });

/**
 * A finding as the diagnosis sees it. Privacy invariant: `context` and
 * `personal` are never copied.
 */
export const signalFrom = (f: Finding): Signal => ({
  id: f.id,
  rule: f.rule,
  origin: 'detection',
  perspective: f.perspective,
  ...(f.id.split(':')[2] && { member: f.id.split(':')[2] }),
  status: f.status,
  severity: f.severity,
  confidence: f.confidence,
  // Title and description only: `context` and `personal` are never carried.
  title: f.title,
  what: f.what,
  why: f.why,
  evidence: f.evidence,
  refs: [
    `finding:${f.id}`,
    ...f.answers.map((a) => `answer:${a}`),
    ...f.calculations.map((c) => `calc:${c}`),
  ],
  missing: f.missing,
  impact: f.impact,
});

export const concerns = (signals: Signal[]) =>
  signals.filter((s) => s.status === 'problem' || s.status === 'warning');

export const find = (ctx: Ctx, ...rules: string[]) =>
  concerns(ctx.signals).find((s) => rules.includes(s.rule));

export const late = (ctx: Ctx) =>
  ctx.signals.some(
    (s) => s.rule === 'debt.arrears' || s.rule === 'debt.overdue_bills',
  );

export const isDeclared = (id: string) => /^(months|cushion|reserve)/.test(id);

/** Declared answers about one's own data that a shared view must not echo. */
const ownData = /_own|^cash_split|^contribution_/;

export function createContext(
  questionnaire: Questionnaire,
  calculation: Calculation,
  asOf: string,
) {
  const base = createBase(questionnaire, []);
  return (
    audience: Audience,
    perspective: Perspective,
    signals: Signal[],
  ): Ctx => {
    const main = perspective === base.main.perspective;
    const { adults, mode } = questionnaire.facts;
    return {
      questionnaire,
      calculation,
      base,
      audience,
      perspective,
      main,
      own:
        audience === 'private' &&
        perspective === 'individual' &&
        mode !== 'household',
      limited: perspective === 'household' && mode === 'combined',
      asOf,
      scope: base.scopes.find((s) => s.perspective === perspective)!,
      figures: calculation[perspective]!,
      people: perspective === 'individual' ? adults.slice(0, 1) : adults,
      signals,
      contradictions: questionnaire.unresolved.filter(
        (c) =>
          // D3: doubts about declared resilience never touch the figures.
          !isDeclared(c.id) &&
          (c.perspective === 'data' || c.perspective === perspective) &&
          !(audience === 'shared' && ownData.test(c.id)) &&
          // The use of credit for essentials is a personal answer.
          !(
            audience === 'shared' &&
            mode === 'combined' &&
            c.id.startsWith('credit')
          ),
      ),
    };
  };
}

/**
 * The signals a view may see. A shared view is built from household findings
 * only; nothing individual is filtered in afterwards.
 */
export function signalsFor(
  questionnaire: Questionnaire,
  all: Signal[],
  perspective: Perspective,
): Signal[] {
  const own = all.filter((s) => s.perspective === perspective);
  const { facts } = questionnaire;
  if (
    perspective !== 'individual' ||
    facts.mode !== 'combined' ||
    facts.adults.length < 2
  ) {
    return own;
  }
  // Late payments the respondent owes or pays are theirs too.
  const mine = facts.debts.some((d) => {
    if (facts.known('debt_arrears', d.key) !== 'yes') return false;
    if (!facts.asked('debt_owner', d.key)) return true;
    const owner = facts.known('debt_owner', d.key);
    const payer = facts.known('debt_payer', d.key);
    return (
      ['a1', 'shared', 'shared_outside'].includes(owner as string) ||
      ['a1', 'shared_home', 'shared_outside'].includes(payer as string)
    );
  });
  const bills = (amount(facts, 'other_liabilities_own')?.max ?? 0) > 0;
  return [
    ...own,
    ...all.filter(
      (s) =>
        s.perspective === 'household' &&
        ((s.rule === 'debt.arrears' && mine) ||
          (s.rule === 'debt.overdue_bills' && bills) ||
          s.rule === 'distress.reported'),
    ),
  ];
}
