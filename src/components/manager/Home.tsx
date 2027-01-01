import { t } from '../../lib/i18n';
import {
  monthBudget,
  monthId,
  recurringAverage,
  yearBudget,
  yearOf,
} from '../../lib/manager/budget';
import type { Dataset, Kind } from '../../lib/manager/model';
import { monthLabel, sum } from './format';

interface Props {
  data: Dataset;
  month: string;
  onAdd: (kind: Kind) => void;
  onConfirm: () => void;
}

export function Home({ data, month, onAdd, onConfirm }: Props) {
  if (!data.lines.length) {
    return (
      <>
        <p>{t('manager.home.empty')}</p>
        <button
          type="button"
          className="app-primary"
          onClick={() => onAdd('income')}
        >
          {t('manager.home.add_income')}
        </button>
        <button
          type="button"
          className="app-secondary"
          onClick={() => onAdd('expense')}
        >
          {t('manager.home.add_expense')}
        </button>
      </>
    );
  }
  const now = monthBudget(data, month);
  const year = yearBudget(data, yearOf(month));
  const { margin, income, expense, debt, saving } = now.planned;
  // Only a complete month can be said not to add up.
  const short = year.months.find(
    (m) =>
      m.month >= month &&
      !m.planned.margin.incomplete &&
      m.planned.margin.value - m.planned.saving.value < 0,
  );
  const first = monthId(yearOf(month), 1);
  return (
    <>
      <section className="fm-card" aria-labelledby="fm-month">
        <h2 id="fm-month">{monthLabel(month)}</h2>
        <p className="app-muted">{t('manager.home.margin')}</p>
        <p className="fm-big" data-negative={margin.value < 0 || undefined}>
          {sum(margin)}
        </p>
        <dl className="fm-pairs">
          <div>
            <dt>{t('manager.kinds.income')}</dt>
            <dd>{sum(income)}</dd>
          </div>
          <div>
            <dt>{t('manager.kinds.expense')}</dt>
            <dd>{sum(expense)}</dd>
          </div>
          <div>
            <dt>{t('manager.kinds.debt')}</dt>
            <dd>{sum(debt)}</dd>
          </div>
          <div>
            <dt>{t('manager.kinds.saving')}</dt>
            <dd>{sum(saving)}</dd>
          </div>
        </dl>
      </section>
      {short && (
        <p className="fm-warning">
          {t('manager.home.short', monthLabel(short.month))}
        </p>
      )}
      <section className="fm-card" aria-labelledby="fm-year">
        <h2 id="fm-year">{t('manager.home.year', yearOf(month))}</h2>
        <dl className="fm-pairs">
          <div>
            <dt>{t('manager.home.year_margin')}</dt>
            <dd>{sum(year.total.margin)}</dd>
          </div>
          <div>
            <dt>{t('manager.home.average')}</dt>
            <dd>
              {sum(
                recurringAverage(data, month < first ? first : month).margin,
              )}
            </dd>
          </div>
        </dl>
        <p className="app-muted">{t('manager.home.average_note')}</p>
        {year.unassigned.length > 0 && (
          <p className="app-muted">
            {t('manager.home.unassigned', year.unassigned.length)}
          </p>
        )}
      </section>
      {now.entries.length > 0 && !now.confirmed && (
        <button type="button" className="app-secondary" onClick={onConfirm}>
          {t('manager.budget.confirm_month')}
        </button>
      )}
      <button
        type="button"
        className="app-primary"
        onClick={() => onAdd('expense')}
      >
        {t('manager.add')}
      </button>
    </>
  );
}
