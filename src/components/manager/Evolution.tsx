/*
 * How the year is going: planned against recorded, month by month. Only closed
 * months (every entry with its actual figure) are added up as real; an open one
 * is never completed with planned figures. No starting balance is assumed, so
 * there is no account balance here (docs/FM-01-DATA-MODEL.md).
 */
import { t } from '../../lib/i18n';
import {
  free,
  yearBudget,
  yearOf,
  type MonthBudget,
  type Sum,
} from '../../lib/manager/budget';
import type { Dataset } from '../../lib/manager/model';
import { monthLabel, realStatus, sum } from './format';
import { Pager } from './Pager';

const add = (list: Sum[]): Sum => ({
  value: list.reduce((total, s) => total + s.value, 0),
  incomplete: list.some((s) => s.incomplete),
});

export function Evolution(props: {
  data: Dataset;
  year: number;
  today: string;
  onYear: (year: number) => void;
}) {
  const budget = yearBudget(props.data, props.year);
  const closed = budget.months.filter(
    (m) => m.confirmed && m.month <= props.today,
  );
  const real = (pick: (m: MonthBudget) => Sum) =>
    closed.length ? sum(add(closed.map(pick))) : '—';
  return (
    <>
      <Pager
        onStep={(step) => props.onYear(props.year + step)}
        title={<h2 aria-live="polite">{props.year}</h2>}
      />
      <dl className="fm-pairs fm-card">
        <div>
          <dt>{t('manager.evolution.free_planned')}</dt>
          <dd>{sum(free(budget.total))}</dd>
        </div>
        <div>
          <dt>{t('manager.evolution.free_real')}</dt>
          <dd>{real((m) => free(m.actual))}</dd>
        </div>
        <div>
          <dt>{t('manager.evolution.saving_planned')}</dt>
          <dd>{sum(budget.total.saving)}</dd>
        </div>
        <div>
          <dt>{t('manager.evolution.saving_real')}</dt>
          <dd>{real((m) => m.actual.saving)}</dd>
        </div>
      </dl>
      <p className="app-muted">
        {closed.length
          ? t('manager.evolution.closed', closed.length)
          : t('manager.evolution.no_closed')}
      </p>
      <ul className="fm-lines fm-months">
        {budget.months.map((m) => (
          <li key={m.month}>
            <span className="fm-row__concept">{monthLabel(m.month)}</span>
            {!m.entries.length ? (
              <span className="fm-row__note">
                {t('manager.evolution.empty')}
              </span>
            ) : (
              <>
                <span className="fm-row__amount">
                  {t('manager.evolution.planned', sum(free(m.planned)))}
                </span>
                {yearOf(m.month) <= yearOf(props.today) &&
                  m.month <= props.today && (
                    <span className="fm-row__note">{realStatus(m)}</span>
                  )}
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
