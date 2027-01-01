import { localDecimal } from '../../lib/i18n/decimal';
import { t } from '../../lib/i18n';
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
    : t('breakdown.entre_y', formatSummary(min), formatSummary(max));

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
      <p className="app-item__help">{t('breakdown.pon_0_en_lo_que')}</p>
      {list.map(({ id: key, label }, at) => (
        <div key={key}>
          <FormField
            {...input}
            id={at === 0 ? id : `${id}-${key}`}
            label={label}
            hint=""
            value={localDecimal(read(key).min)}
            onChange={(e) => set(key, { min: localDecimal(e.target.value) })}
            after={
              <select
                aria-label={t('breakdown.cada_cuanto', label)}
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
              label={t('breakdown.maximo', label.toLowerCase())}
              hint=""
              value={localDecimal(read(key).max ?? '')}
              onChange={(e) => set(key, { max: localDecimal(e.target.value) })}
            />
          )}
        </div>
      ))}
      <p className="app-breakdown__total" role="status">
        {total
          ? t('breakdown.total_al_ano_al_mes', shown(annual), shown(month))
          : missing.length < list.length
            ? t(
                'breakdown.suma_incompleta_al_menos_al',
                formatSummary(annual.min),
                list
                  .filter((p) => missing.includes(p.id))
                  .map((p) => p.label.toLowerCase())
                  .join(', '),
              )
            : t('breakdown.el_total_se_calcula_al')}
      </p>
    </div>
  );
}
