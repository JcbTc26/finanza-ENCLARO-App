import {
  summarizeCompleteness,
  type Answer,
  type AssessmentMode,
} from '../assessment';
import { investigations } from '../detection/triggers';
import { findContradictions, type Contradiction, type Facts } from './analysis';
import { parsePercent } from './attribution';
import { calculate } from './calculations';
import {
  assetTypes,
  blocks,
  clarifyOptions,
  countable,
  debtTypes,
  deficitQuestion,
} from './catalog';
import { groupOf, helpOf, titleOf } from './layout';
import {
  describeMoney,
  normalizeMoney,
  parseAmount,
  paymentsPerYear,
  type MoneyInput,
} from './money';
import type {
  Answers,
  Context,
  Instance,
  Question,
  RawValue,
  RepeatKind,
  Signals,
  Step,
  Tier,
} from './types';
import { amount, expenses, income, payments } from './totals';

export const SUMMARY = 'summary';
/** The preliminary figures, between the essential and the detail stages. */
export const OVERVIEW = 'overview';
const nobody: Instance = { key: '', label: '', self: true };

const stepId = (id: string, key: string) => (key ? `${id}:${key}` : id);
const value = (answer: Answer<RawValue> | undefined) =>
  answer?.status === 'known' ? answer.value : undefined;
const count = (raw: RawValue | undefined, fallback: number) =>
  typeof raw === 'string' ? Number(raw) : fallback;
const letter = (i: number) => String.fromCharCode(65 + i);

export interface Questionnaire {
  steps: Step[];
  /** Answers to questions that currently apply. Others are ignored. */
  active: Answers;
  contradictions: Contradiction[];
  /** Contradictions without a reply that settles them. */
  unresolved: Contradiction[];
  facts: Facts;
}

export function buildQuestionnaire(
  mode: AssessmentMode,
  answers: Answers,
): Questionnaire {
  const steps: Step[] = [];
  const active: Record<string, Answer<RawValue>> = {};
  const read = (id: string, key = '') => value(active[stepId(id, key)]);

  const adults = (): Instance[] =>
    Array.from(
      { length: mode === 'personal' ? 1 : count(read('adults'), 1) },
      (_, i) => {
        const self = mode !== 'household' && i === 0;
        return {
          key: `a${i + 1}`,
          label: self ? 'Tú' : `Adulto ${letter(i)}`,
          self,
        };
      },
    );
  const instances = (kind: RepeatKind): Instance[] => {
    if (kind === 'adult') return adults();
    if (kind === 'dependant') {
      return Array.from({ length: count(read('dependants'), 0) }, (_, i) => ({
        key: `d${i + 1}`,
        label: `Dependiente ${i + 1}`,
        self: false,
      }));
    }
    if (kind === 'assetShare' || kind === 'debtShare') {
      return instances(kind === 'assetShare' ? 'asset' : 'debt').flatMap(
        (item) =>
          adults().map((adult) => ({
            ...item,
            key: `${item.key}.${adult.key}`,
            label: `${item.label} · ${adult.label}`,
            self: adult.self,
            parent: item.key,
          })),
      );
    }
    const chosen = read(kind === 'debt' ? 'debt_types' : 'asset_types');
    const picked = Array.isArray(chosen) ? chosen : [];
    const list = kind === 'debt' ? debtTypes : assetTypes;
    return list
      .filter((t) => picked.includes(t.id))
      .flatMap((t) => {
        const counted = kind === 'debt' || countable.includes(t.id);
        const total = counted ? count(read(`${kind}_count_${t.id}`), 1) : 1;
        return Array.from({ length: total }, (_, i) => ({
          // The first asset of a type keeps the type as its key.
          key:
            kind === 'debt'
              ? `${t.id}-${i + 1}`
              : i
                ? `${t.id}-${i + 1}`
                : t.id,
          label: total > 1 ? `${t.label} ${i + 1}` : t.label,
          self: true,
          type: t.id,
        }));
      });
  };

  const visit = (question: Question, instance: Instance) => {
    const context: Context = {
      mode,
      instance,
      adults: adults(),
      // Inside a repeat, a bare id means "for this same instance".
      known: (id, key) =>
        key === undefined
          ? (read(id, instance.key) ??
            (instance.parent ? read(id, instance.parent) : undefined) ??
            read(id))
          : read(id, key),
    };
    if (question.applies && !question.applies(context)) return;
    push(question, instance, context);
  };
  const push = (
    question: Question,
    instance: Instance,
    context: Context,
    text?: string,
  ) => {
    const id = stepId(question.id, instance.key);
    const resolve = (t: Question['text'] | undefined) =>
      typeof t === 'function' ? t(context) : t;
    const options =
      typeof question.options === 'function'
        ? question.options(context)
        : (question.options ?? []);
    steps.push({
      id,
      question,
      instance,
      text: text ?? resolve(question.text) ?? '',
      help: resolve(question.help),
      options,
      short: resolve(question.short),
      tier: 'essential',
      reason: undefined,
    });
    const answer = answers[id];
    if (answer) active[id] = answer;
  };

  for (const block of blocks) {
    const list = block.repeat ? instances(block.repeat) : [nobody];
    for (const instance of list) {
      for (const question of block.questions) visit(question, instance);
    }
  }

  const shown = new Set(steps.map((s) => s.id));
  const facts: Facts = {
    mode,
    adults: adults(),
    dependants: instances('dependant'),
    debts: instances('debt'),
    assets: instances('asset'),
    known: read,
    asked: (id, key = '') => shown.has(stepId(id, key)),
    notApplicable: (id, key = '') =>
      active[stepId(id, key)]?.status === 'not_applicable',
    withheld: (id, key = '') =>
      ['unknown', 'declined'].includes(active[stepId(id, key)]?.status ?? ''),
  };
  const contradictions = findContradictions(facts);
  const context: Context = {
    mode,
    instance: nobody,
    adults: facts.adults,
    known: (id, key) => read(id, key),
  };
  // Decide the stage of each step before the clarifications are added.
  const signals = readSignals(facts, contradictions);
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i]!;
    const { detail, redundant } = step.question;
    if (redundant?.(signals)) {
      delete active[step.id];
      steps.splice(i, 1);
    } else if (detail) {
      const reason = detail(signals);
      step.tier = reason ? 'detail' : 'extra';
      step.reason = reason ?? undefined;
    }
  }
  if (contradictions.some((c) => c.id.startsWith('deficit_'))) {
    push(deficitQuestion, nobody, context);
  }
  for (const found of contradictions) {
    if (found.id.startsWith('deficit_')) continue;
    const question: Question = {
      id: `clarify_${found.id}`,
      section: 'Q09',
      type: 'single',
      required: true,
      text: `${found.message} ¿Lo revisamos?`,
      help: found.id.startsWith('saving_')
        ? 'No significa que esté mal. En un mes normal no se pagan seguros, impuestos o vacaciones; aquí los repartimos entre los doce meses.'
        : 'Puede haber una buena explicación.',
      options: clarifyOptions.filter(
        (o) => found.severity === 'possible' || o.id !== 'explained',
      ),
      relevance: 'Fiabilidad de los datos.',
      missing: 'El dato queda marcado como no fiable.',
    };
    push(question, nobody, context);
    // It is asked in the stage of the figure it is about.
    const about = steps.find((s) => s.id === found.fix)?.tier;
    if (about && about !== 'essential') {
      const added = steps.at(-1)!;
      added.tier = 'detail';
      added.reason = 'hay datos que no coinciden';
    }
  }
  const order: Tier[] = ['essential', 'detail', 'extra'];
  steps.sort((a, b) => order.indexOf(a.tier) - order.indexOf(b.tier));

  // A reply only settles the figures it was given about.
  const unresolved = contradictions.filter((found) => {
    const deficit = found.id.startsWith('deficit_');
    const reply = value(
      active[deficit ? 'deficit_cover' : `clarify_${found.id}`],
    );
    if (!Array.isArray(reply) && typeof reply !== 'string') return true;
    const list = Array.isArray(reply) ? reply : [reply];
    if (deficit) return list.includes('estimate');
    if (found.severity === 'error') return true;
    return !(list[0] === 'explained' && list[1] === found.signature);
  });

  return { steps, active, contradictions, unresolved, facts };
}

function readSignals(facts: Facts, found: Contradiction[]): Signals {
  const zero = (id: string) => amount(facts, id)?.max === 0;
  const perspectives =
    facts.mode === 'personal'
      ? (['individual'] as const)
      : facts.mode === 'household'
        ? (['household'] as const)
        : (['individual', 'household'] as const);
  const earners = facts.adults.map((a) => facts.known('income_has', a.key));
  const strain = {
    deficit: found.some((c) => c.id.startsWith('deficit_')),
    creditUse: ['sometimes', 'often', 'monthly'].includes(
      facts.known('credit_essentials') as string,
    ),
    arrears:
      facts.known('other_overdue') === 'yes' ||
      facts.debts.some((d) => facts.known('debt_arrears', d.key) === 'yes'),
    noSaving: zero('saving_monthly') || zero('saving_own'),
  };
  return {
    ...strain,
    investigate: investigations(facts, Object.values(strain).some(Boolean)),
    irregular: facts.adults.some(
      (a) => facts.known('income_regularity', a.key) === 'irregular',
    ),
    incomeDown: facts.adults.some(
      (a) => facts.known('income_change', a.key) === 'down',
    ),
    singleEarner:
      earners.length > 1 &&
      earners.filter((a) => a === 'yes').length === 1 &&
      earners.filter((a) => a === 'no').length === earners.length - 1,
    marginUnknown: perspectives.some((p) =>
      [income, expenses, payments].some(
        (total) => total(facts, p).missing.length > 0,
      ),
    ),
    combinedAdults: facts.mode === 'combined' && facts.adults.length > 1,
  };
}

/** All financial results for a set of answers. */
export function calculateAssessment(mode: AssessmentMode, answers: Answers) {
  return calculate(buildQuestionnaire(mode, answers).facts);
}

/** Returns an error message, or null when the answer can be stored. */
export function validate(
  step: Step,
  answer: Answer<RawValue> | undefined,
): string | null {
  const { question } = step;
  if (!answer) {
    return question.required
      ? 'Responde o elige una opción para continuar.'
      : null;
  }
  if (answer.status !== 'known') {
    return question.allow?.includes(answer.status)
      ? null
      : 'Esa opción no está disponible en esta pregunta.';
  }
  const raw = answer.value;
  switch (question.type) {
    case 'money': {
      const money = typeof raw === 'object' && !Array.isArray(raw) ? raw : null;
      if (money?.parts && !money.min) {
        return 'Completa cada parte (0 si no la pagas), indica el total o elige «No lo sé».';
      }
      if (!money || parseAmount(money.min) === null) {
        return 'Escribe una cantidad válida, por ejemplo 1.250,50.';
      }
      if (money.max !== undefined && parseAmount(money.max) === null) {
        return 'Escribe también una cantidad máxima válida.';
      }
      if (money.period === 'custom' && !paymentsPerYear(money)) {
        return 'Indica cuántas pagas hay al año, de 1 a 366.';
      }
      return normalizeMoney(money)
        ? null
        : 'El máximo no puede ser menor que el mínimo.';
    }
    case 'count': {
      const n = Number(raw);
      const { min = 0, max = 99 } = question;
      return /^\d+$/.test(String(raw)) && n >= min && n <= max
        ? null
        : `Escribe un número entero entre ${min} y ${max}.`;
    }
    case 'percent':
      if (question.max !== undefined) {
        return parsePercent(String(raw)) === null
          ? 'Escribe un porcentaje entre 0 y 100.'
          : null;
      }
      return /^\d{1,4}([.,]\d{1,2})?$/.test(String(raw).trim())
        ? null
        : 'Escribe un porcentaje, por ejemplo 7,5.';
    case 'month':
      return /^\d{4}-(0[1-9]|1[0-2])$/.test(String(raw))
        ? null
        : 'Indica el mes con el formato AAAA-MM.';
    case 'multi': {
      const ids = Array.isArray(raw) ? raw : [];
      if (ids.length === 0) return 'Elige al menos una opción.';
      if (ids.some((id) => !step.options.some((o) => o.id === id))) {
        return 'Elige una opción de la lista.';
      }
      const exclusive = step.options.some(
        (o) => o.exclusive && ids.includes(o.id),
      );
      return exclusive && ids.length > 1
        ? 'Esa opción no se puede combinar con otras.'
        : null;
    }
    default: {
      const choice = Array.isArray(raw) ? raw[0] : raw;
      const valid =
        question.type === 'yesno'
          ? ['yes', 'no']
          : step.options.map((o) => o.id);
      return valid.includes(String(choice)) ? null : 'Elige una opción.';
    }
  }
}

/** The step after `current`; from an edit, the next one not yet seen. */
export function nextStepId(
  steps: Step[],
  current: string,
  seen: ReadonlySet<string>,
  editing: boolean,
): string {
  const after = steps.slice(steps.findIndex((s) => s.id === current) + 1);
  const next = editing ? after.find((s) => !seen.has(s.id)) : after[0];
  return next?.id ?? SUMMARY;
}

export interface Screen {
  /** Id of its first step. */
  id: string;
  title: string;
  help: string | undefined;
  steps: Step[];
}

/** Steps as the user sees them: related ones share a screen. */
export function toScreens(mode: AssessmentMode, steps: Step[]): Screen[] {
  const screens: Screen[] = [];
  for (const step of steps) {
    const last = screens.at(-1);
    const first = last?.steps[0];
    const group = groupOf(step.question, mode);
    if (
      group &&
      first &&
      groupOf(first.question, mode) === group &&
      first.instance.key === step.instance.key &&
      first.tier === step.tier
    ) {
      last!.steps.push(step);
    } else {
      screens.push({
        id: step.id,
        title: step.text,
        help: step.help,
        steps: [step],
      });
    }
  }
  for (const screen of screens) {
    const [first] = screen.steps;
    const group = groupOf(first!.question, mode);
    if (!group) continue;
    const context: Context = {
      mode,
      instance: first!.instance,
      // Group texts only look at the mode, the instance and the adults.
      adults: [
        ...new Map(
          steps
            .filter((s) => /^a\d$/.test(s.instance.key))
            .map((s) => [s.instance.key, s.instance]),
        ).values(),
      ],
      known: () => undefined,
    };
    screen.title = titleOf(group, context);
    screen.help = helpOf(group, context);
  }
  return screens;
}

/**
 * The next screen. The essential stage ends at the overview; detail ends at the
 * summary. From an edit, only screens with something not yet seen are visited.
 */
export function nextScreenId(
  screens: Screen[],
  current: string,
  seen: ReadonlySet<string>,
  editing: boolean,
): string {
  const at = screens.findIndex((s) => s.steps.some((x) => x.id === current));
  const tier = screens[at]?.steps[0]!.tier;
  const unseen = (s: Screen) => s.steps.some((x) => !seen.has(x.id));
  const next = screens.slice(at + 1).find((s) => !editing || unseen(s));
  const nextTier = next?.steps[0]!.tier;
  if (tier === 'essential' && nextTier !== 'essential') {
    const detailStarted = screens.some(
      (s) =>
        s.steps[0]!.tier === 'detail' && s.steps.some((x) => seen.has(x.id)),
    );
    if (!editing || !detailStarted) return OVERVIEW;
  }
  if (tier !== 'extra' && nextTier === 'extra') return SUMMARY;
  return next?.id ?? SUMMARY;
}

export const statusLabels = {
  unknown: 'No lo sé',
  declined: 'Prefiero no responder',
  not_applicable: 'No me corresponde',
} as const;

export function describeAnswer(
  step: Step,
  answer: Answer<RawValue> | undefined,
): string {
  if (!answer) return 'Sin responder';
  if (answer.status !== 'known') return statusLabels[answer.status];
  const raw = answer.value;
  if (step.question.type === 'money') return describeMoney(raw as MoneyInput);
  if (step.question.type === 'yesno') return raw === 'yes' ? 'Sí' : 'No';
  const label = (id: string) => step.options.find((o) => o.id === id)?.label;
  if (step.question.id.startsWith('clarify_')) {
    return label(String((raw as string[])[0])) ?? '';
  }
  if (Array.isArray(raw)) return raw.map((id) => label(id) ?? id).join(', ');
  if (step.question.type === 'percent') return `${String(raw)} %`;
  return label(String(raw)) ?? String(raw);
}

export interface Gap {
  stepId: string;
  text: string;
  impact: string;
}

/** Critical data that is not known, with what that prevents. */
export function completeness({ steps, active }: Questionnaire) {
  const asked = steps.filter((s) => s.question.section !== 'Q09');
  const gaps: Gap[] = asked
    .filter((s) => s.question.critical && active[s.id]?.status !== 'known')
    .filter((s) => active[s.id]?.status !== 'not_applicable')
    .map((s) => ({ stepId: s.id, text: s.text, impact: s.question.missing }));
  const given = asked.map((s) => active[s.id]).filter((a) => a !== undefined);
  return {
    gaps,
    counts: summarizeCompleteness(given),
    unanswered: asked.filter((s) => s.tier !== 'extra' && !active[s.id]).length,
  };
}
