import type { KeyboardEvent } from 'react';
import {
  partsOf,
  type Draft,
  type DraftPart,
} from '../../lib/questionnaire/draft';
import {
  formatSummary,
  monthlyFromAnnual,
  periods,
  sumParts,
  type Period,
  type Range,
} from '../../lib/questionnaire/money';
import type { Question } from '../../lib/questionnaire/types';
import { FormField } from './FormField';

interface Props {
  id: string;
  question: Question;
  draft: Draft;
  onChange: (part: Partial<Draft>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
}

const shown = ({ min, max }: Range) =>
  min === max
    ? formatSummary(min)
    : `entre ${formatSummary(min)} y ${formatSummary(max)}`;

/** The same total, added up by the app instead of by the person. */
export function Breakdown(props: Props) {
  const { id, question, draft, onChange, onKeyDown } = props;
  const list = question.breakdown!;
  const offered = question.periods ?? [];
  const parts = partsOf(question, draft);
  const { annual, missing, total } = sumParts(parts);
  const month = {
    min: monthlyFromAnnual(annual.min),
    max: monthlyFromAnnual(annual.max),
  };
  const read = (key: string): DraftPart =>
    draft.parts?.[key] ?? { min: '', max: '', period: offered[0] ?? 'annual' };
  const set = (key: string, part: Partial<DraftPart>) =>
    onChange({
      status: null,
      parts: { ...draft.parts, [key]: { ...read(key), ...part } },
    });
  const input = {
    'data-field': true,
    autoComplete: 'off',
    inputMode: 'decimal' as const,
    enterKeyHint: 'next' as const,
    suffix: '€',
    error: '',
    onKeyDown,
  };

  return (
    <div className="app-breakdown">
      <p className="app-item__help">Pon 0 en lo que no pagues.</p>
      {list.map(({ id: key, label }, at) => (
        <div key={key}>
          <FormField
            {...input}
            id={at === 0 ? id : `${id}-${key}`}
            label={label}
            hint=""
            value={read(key).min}
            onChange={(e) => set(key, { min: e.target.value })}
            after={
              <select
                aria-label={`Cada cuánto: ${label}`}
                value={read(key).period}
                onChange={(e) => set(key, { period: e.target.value as Period })}
              >
                {offered.map((p) => (
                  <option key={p} value={p}>
                    {periods[p].label}
                  </option>
                ))}
              </select>
            }
          />
          {draft.range && (
            <FormField
              {...input}
              id={`${id}-${key}-max`}
              label={`Máximo: ${label.toLowerCase()}`}
              hint=""
              value={read(key).max}
              onChange={(e) => set(key, { max: e.target.value })}
            />
          )}
        </div>
      ))}
      <p className="app-breakdown__total" role="status">
        {total
          ? `Total: ${shown(annual)} al año · ${shown(month)} al mes.`
          : missing.length < list.length
            ? `Suma incompleta: al menos ${formatSummary(annual.min)} al año. Falta: ${list
                .filter((p) => missing.includes(p.id))
                .map((p) => p.label.toLowerCase())
                .join(', ')}.`
            : 'El total se calcula al completar las partes.'}
      </p>
    </div>
  );
}
