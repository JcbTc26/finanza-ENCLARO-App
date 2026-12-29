import type { Answer } from '../assessment';
import type { MoneyInput, Period } from './money';
import type { MissingStatus, Question, RawValue } from './types';

/** What is typed in an amount or number field, before it becomes an answer. */
export interface Draft {
  status: MissingStatus | null;
  text: string;
  max: string;
  range: boolean;
  period: Period | undefined;
  times: string;
}

export function draftOf(
  question: Question,
  answer: Answer<RawValue> | undefined,
): Draft {
  const stored = answer?.status === 'known' ? answer.value : undefined;
  const money =
    question.type === 'money' ? (stored as MoneyInput | undefined) : undefined;
  return {
    status: answer && answer.status !== 'known' ? answer.status : null,
    text: money?.min ?? (typeof stored === 'string' ? stored : ''),
    max: money?.max ?? '',
    range: money?.max !== undefined,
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
