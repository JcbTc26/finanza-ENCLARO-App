import {
  summarizeCompleteness,
  type Answer,
  type AssessmentMode,
} from '../assessment';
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
  Step,
} from './types';

export const SUMMARY = 'summary';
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
      help: 'Puede haber una buena explicación.',
      options: clarifyOptions.filter(
        (o) => found.severity === 'possible' || o.id !== 'explained',
      ),
      relevance: 'Fiabilidad de los datos.',
      missing: 'El dato queda marcado como no fiable.',
    };
    push(question, nobody, context);
  }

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
      ? 'Responde o elige una opción para seguir.'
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
    unanswered: asked.length - given.length,
  };
}
