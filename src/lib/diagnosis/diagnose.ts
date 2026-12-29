import type { Perspective } from '../assessment';
import {
  createContext,
  signalFrom,
  signalsFor,
  statement,
  type Ctx,
} from './context';
import { dimensions } from './dimensions';
import {
  debts,
  declared,
  distribution,
  figures,
  independence,
  lenses,
  scenarios,
  situation,
  strengths,
} from './insights';
import { problems } from './problems';
import { current, SUPPORT_RESOURCES, type SupportResource } from './resources';
import type {
  Audience,
  Diagnosis,
  DiagnosisInput,
  Problem,
  Signal,
  View,
} from './types';
import { distressSignal, project, upcomingSignal } from './upcoming';

export const SHARED_NOTICE =
  'Las cifras del hogar no describen la situación de cada persona.';
export const DEVICE_NOTICE =
  'Esto es solo sobre ti. En un dispositivo compartido no podemos garantizar que nadie más lo vea.';
export const DECLARED_NOTICE =
  'Se basa solo en lo que has contado. No es asesoramiento legal, fiscal ni de inversión.';

/** Help is offered for late payments and for anything at the first level. */
function support(
  ctx: Ctx,
  found: Problem[],
  all: SupportResource[],
): SupportResource[] {
  const urgent = found.filter((p) => p.effectiveLevel === 1);
  if (!urgent.length) return [];
  const arrears = urgent.some((p) => p.override === 'arrears');
  const { facts } = ctx.questionnaire;
  const mortgage = facts.debts.some((d) => d.type === 'mortgage');
  const topics: SupportResource['topic'][] = [
    'social',
    ...(facts.debts.length ? (['bank_claim'] as const) : []),
    ...(mortgage ? (['mortgage'] as const) : []),
    ...(arrears ? (['legal_aid', 'tax'] as const) : []),
  ];
  return current(all, ctx.asOf).filter((r) => topics.includes(r.topic));
}

/**
 * P04.2: a pure reading of the P02 figures and P03 findings. Same input, same
 * output; it scores nothing and recommends nothing.
 */
export function diagnose(input: DiagnosisInput): Diagnosis {
  const { questionnaire, calculation, findings, asOf } = input;
  const context = createContext(questionnaire, calculation, asOf);
  const { mode, adults } = questionnaire.facts;
  const distress = distressSignal(questionnaire);
  const all: Signal[] = [
    ...findings.map(signalFrom),
    ...(distress ? [distress] : []),
  ];

  const many = adults.length > 1;
  const plan: [Audience, Perspective][] =
    mode === 'personal'
      ? [['private', 'individual']]
      : mode === 'household'
        ? [[many ? 'shared' : 'private', 'household']]
        : many
          ? [
              ['private', 'individual'],
              ['private', 'household'],
              ['shared', 'household'],
            ]
          : [['private', 'individual']];

  const views = plan.map(([audience, perspective]): View => {
    const signals = signalsFor(questionnaire, all, perspective);
    const ctx = context(audience, perspective, signals);
    const projection = project(ctx);
    const upcoming = upcomingSignal(ctx, projection);
    if (upcoming) ctx.signals = [...signals, upcoming];

    const list = dimensions(ctx, projection);
    const found = problems(ctx, projection);
    const amounts = figures(ctx, projection);
    return {
      audience,
      perspective,
      situation: situation(ctx, list, found, amounts),
      dimensions: list,
      lenses: lenses(ctx),
      problems: found,
      strengths: strengths(ctx, list),
      distribution: distribution(ctx),
      figures: amounts,
      scenarios: scenarios(ctx),
      debts: debts(ctx),
      declared: declared(ctx),
      independence: independence(ctx),
      missing: [
        ...new Map(
          list.flatMap((d) =>
            d.blockers
              .filter((b) => b.reason !== 'no_rule' && b.reason !== 'private')
              .map((b) => [
                b.text,
                statement('unknown', 'missing', b.text, b.refs),
              ]),
          ),
        ).values(),
      ],
      notices: [
        DECLARED_NOTICE,
        ...(audience === 'shared' ? [SHARED_NOTICE] : []),
        ...(audience === 'private' && perspective === 'individual' && many
          ? [DEVICE_NOTICE]
          : []),
      ],
      resources: support(ctx, found, input.resources ?? SUPPORT_RESOURCES),
    };
  });
  return { asOf, views };
}
