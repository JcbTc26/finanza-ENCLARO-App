import { t } from '../../lib/i18n';
import {
  free,
  monthBudget,
  monthId,
  recurringAverage,
  yearBudget,
  yearOf,
} from '../../lib/manager/budget';
import type { Dataset, Kind } from '../../lib/manager/model';
import { kindPlural, monthLabel, realStatus, sum } from './format';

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
  const left = free(now.planned);
  // Only a complete month can be said not to add up.
  const short = year.months.find((m) => {
    const figure = free(m.planned);
    return m.month >= month && !figure.incomplete && figure.value < 0;
  });
  const first = monthId(yearOf(month), 1);
  return (
    <div className="fm-home">
      <section className="fm-card fm-hero" aria-labelledby="fm-month">
        <h2 id="fm-month">{monthLabel(month)}</h2>
        <p>{t('manager.free.month')}</p>
        <p className="fm-big" data-negative={left.value < 0 || undefined}>
          {sum(left)}
        </p>
        <p className="app-muted">{t('manager.free.note')}</p>
        {now.entries.length > 0 && <p className="fm-real">{realStatus(now)}</p>}
        <button
          type="button"
          className="app-primary"
          onClick={() => onAdd('expense')}
        >
          {t('manager.add')}
        </button>
        <dl className="fm-pairs">
          {(['income', 'expense', 'debt', 'saving'] as const).map((kind) => (
            <div key={kind}>
              <dt>{kindPlural(kind)}</dt>
              <dd>{sum(now.planned[kind])}</dd>
            </div>
          ))}
        </dl>
      </section>
      <div>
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
              <dd>{sum(free(year.total))}</dd>
            </div>
            <div>
              <dt>{t('manager.home.average')}</dt>
              <dd>
                {sum(
                  free(recurringAverage(data, month < first ? first : month)),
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
      </div>
    </div>
  );
}
