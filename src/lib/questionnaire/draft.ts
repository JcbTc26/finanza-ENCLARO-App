import type { Answer } from '../assessment';
import { sumParts, type MoneyInput, type Period } from './money';
import type { MissingStatus, Question, RawValue } from './types';

/** What is typed in an amount or number field, before it becomes an answer. */
export interface Draft {
  status: MissingStatus | null;
  text: string;
  max: string;
  range: boolean;
  period: Period | undefined;
  times: string;
  /** True while the total is being added up part by part. */
  split?: boolean;
  parts?: Record<string, DraftPart>;
}

export interface DraftPart {
  min: string;
  max: string;
  period: Period;
}

/** The parts of a question as they would be stored. */
export function partsOf(question: Question, draft: Draft) {
  return (question.breakdown ?? []).map(({ id }) => {
    const part = draft.parts?.[id];
    const max = draft.range ? part?.max.trim() : '';
    return {
      id,
      min: part?.min.trim() ?? '',
      ...(max && { max }),
      period: part?.period ?? question.periods?.[0] ?? 'annual',
    };
  });
}

export function draftOf(
  question: Question,
  answer: Answer<RawValue> | undefined,
): Draft {
  const stored = answer?.status === 'known' ? answer.value : undefined;
  const money =
    question.type === 'money' ? (stored as MoneyInput | undefined) : undefined;
  // A total that came from its parts is edited in its parts.
  const split = money?.parts !== undefined;
  return {
    status: answer && answer.status !== 'known' ? answer.status : null,
    text: split
      ? ''
      : (money?.min ?? (typeof stored === 'string' ? stored : '')),
    max: split ? '' : (money?.max ?? ''),
    range: money?.max !== undefined,
    ...(money?.parts && {
      split,
      parts: Object.fromEntries(
        money.parts.map((p) => [
          p.id,
          { min: p.min, max: p.max ?? '', period: p.period },
        ]),
      ),
    }),
    period: money?.period ?? question.periods?.[0],
    times: money?.timesPerYear ?? '',
  };
}

/** Undefined when nothing was given: blank is never zero. */
export function answerOf(
  question: Question,
  draft: Draft,
): Answer<RawValue> | undefined {
  const { status, text, max, range, period, times } = draft;
  if (status) return { status };
  if (question.type !== 'money') {
    const value = text.trim();
    return value ? { status: 'known', value } : undefined;
  }
  if (draft.split && question.breakdown) {
    const parts = partsOf(question, draft);
    if (parts.every((p) => !p.min)) return undefined;
    // Incomplete: no amount at all, so `validate` asks for what is missing.
    const total = sumParts(parts).total ?? { min: '' };
    return { status: 'known', value: { ...total, parts } };
  }
  if (!text.trim() && !(range && max.trim())) return undefined;
  return {
    status: 'known',
    value: {
      min: text,
      ...(range && { max }),
      ...(period && { period }),
      ...(period === 'custom' && { timesPerYear: times.trim() }),
    },
  };
}
