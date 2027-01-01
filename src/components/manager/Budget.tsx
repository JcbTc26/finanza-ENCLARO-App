import { useState } from 'react';
import { t } from '../../lib/i18n';
import {
  addMonths,
  byCategory,
  free,
  monthBudget,
  setAside,
  yearBudget,
  yearOf,
  type CategoryTotal,
  type Entry,
} from '../../lib/manager/budget';
import { kinds, type Dataset, type Kind } from '../../lib/manager/model';
import {
  frequencyLabel,
  kindPlural,
  money,
  monthLabel,
  readAmount,
  realStatus,
  sum,
  writeAmount,
} from './format';
import { Pager } from './Pager';

interface Props {
  data: Dataset;
  month: string;
  today: string;
  onMonth: (month: string) => void;
  onAdd: (kind: Kind) => void;
  onEdit: (lineId: string) => void;
  /** A new usual amount, from the current month on. */
  onAmount: (lineId: string, value: number) => void;
  onPlanned: (lineId: string, value: number | null | undefined) => void;
  onActual: (lineId: string, value: number | undefined) => void;
  onConfirm: () => void;
}

/** One figure typed for one line; saved on leaving the field. */
function Figure(props: {
  label: string;
  value: number | undefined;
  onSave: (value: number | undefined) => void;
}) {
  const [text, setText] = useState(writeAmount(props.value));
  const [bad, setBad] = useState(false);
  const save = () => {
    if (!text.trim()) {
      setBad(false);
      // Emptying a field never leaves it blank over a figure that stays.
      setText(writeAmount(props.value));
      if (props.value !== undefined) props.onSave(undefined);
      return;
    }
    const cents = readAmount(text);
    setBad(cents === null);
    if (cents !== null && cents !== props.value) props.onSave(cents);
  };
  return (
    <label className="fm-field">
      <span>{props.label}</span>
      <input
        inputMode="decimal"
        enterKeyHint="done"
        autoComplete="off"
        aria-invalid={bad}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
    </label>
  );
}

function Row(props: { entry: Entry; view: Props }) {
  const { line, planned, actual, adjusted, month } = props.entry;
  const { today } = props.view;
  const aside = setAside(line, today);
  return (
    <li>
      <details>
        <summary>
          <span className="fm-row__concept">{line.concept}</span>
          <span className="fm-row__amount">
            {money(planned)}
            {line.varies && ` ${t('manager.budget.approx')}`}
          </span>
          {actual !== undefined && (
            <span className="fm-row__note">
              {t('manager.budget.actual_is', money(actual))}
            </span>
          )}
          {adjusted && (
            <span className="fm-row__note">{t('manager.budget.adjusted')}</span>
          )}
        </summary>
        <p className="app-muted">
          {frequencyLabel(line.frequency)}
          {line.category && ` · ${line.category}`}
          {line.investment && ` · ${t('manager.budget.investment')}`}
        </p>
        {aside !== null && (
          <p className="app-muted">
            {t('manager.budget.set_aside', money(aside))}
          </p>
        )}
        {month <= today && (
          <Figure
            key={`a${actual ?? ''}`}
            label={t('manager.budget.actual')}
            value={actual}
            onSave={(v) => props.view.onActual(line.id, v)}
          />
        )}
        <Figure
          key={`p${planned ?? ''}`}
          label={t('manager.budget.only_this_month')}
          value={planned ?? undefined}
          onSave={(v) => props.view.onPlanned(line.id, v)}
        />
        <Figure
          key={`u${line.amount ?? ''}`}
          label={t('manager.budget.usual')}
          value={line.amount ?? undefined}
          onSave={(v) => v !== undefined && props.view.onAmount(line.id, v)}
        />
        {adjusted && (
          <button
            type="button"
            className="app-link"
            onClick={() => props.view.onPlanned(line.id, undefined)}
          >
            {t('manager.budget.undo_adjustment')}
          </button>
        )}
        <button
          type="button"
          className="app-link"
          onClick={() => props.view.onEdit(line.id)}
        >
          {t('manager.budget.edit_all')}
        </button>
      </details>
    </li>
  );
}

function Categories({ list }: { list: CategoryTotal[] }) {
  if (!list.some((c) => c.category)) return null;
  return (
    <details className="fm-categories">
      <summary>{t('manager.budget.by_category')}</summary>
      <dl className="fm-pairs">
        {list.map((c) => (
          <div key={c.category ?? ''}>
            <dt>{c.category ?? t('manager.budget.no_category')}</dt>
            <dd>
              {sum(c.planned)}
              {c.actual && (
                <span className="fm-row__note">
                  {t('manager.budget.actual_is', sum(c.actual))}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

function Month(props: Props) {
  const [quick, setQuick] = useState(false);
  const budget = monthBudget(props.data, props.month);
  const loose = yearBudget(props.data, yearOf(props.month)).unassigned;
  const past = props.month <= props.today;
  const left = free(budget.planned);
  const options = Array.from({ length: 61 }, (_, i) =>
    addMonths(props.today, i - 24),
  );
  if (!options.includes(props.month)) options.unshift(props.month);
  return (
    <>
      <Pager
        onStep={(step) => props.onMonth(addMonths(props.month, step))}
        title={
          <select
            aria-label={t('manager.budget.month_select')}
            value={props.month}
            onChange={(e) => props.onMonth(e.target.value)}
          >
            {options.map((m) => (
              <option key={m} value={m}>
                {monthLabel(m)}
              </option>
            ))}
          </select>
        }
      />
      {budget.entries.length > 0 && (
        <div className="fm-summary" aria-live="polite">
          <p>
            <span>{t('manager.free.any')}</span>
            <strong data-negative={left.value < 0 || undefined}>
              {sum(left)}
            </strong>
          </p>
          {past && <p className="app-muted">{realStatus(budget)}</p>}
        </div>
      )}
      {past && budget.entries.length > 0 && (
        <button
          type="button"
          className="app-secondary"
          aria-pressed={quick}
          onClick={() => setQuick(!quick)}
        >
          {t(quick ? 'manager.budget.quick_done' : 'manager.budget.quick')}
        </button>
      )}
      {quick && past && (
        <p className="app-muted">{t('manager.budget.quick_note')}</p>
      )}
      {kinds.map((kind) => {
        const list = budget.entries.filter((e) => e.line.kind === kind);
        if (!list.length) return null;
        const real = list.some((e) => e.actual !== undefined);
        return (
          <section key={kind} aria-labelledby={`fm-${kind}`}>
            <div className="fm-section">
              <h3 id={`fm-${kind}`}>{kindPlural(kind)}</h3>
              <p>
                {sum(budget.planned[kind])}
                {real && (
                  <span className="fm-row__note">
                    {t(
                      'manager.budget.actual_is',
                      money(budget.actual[kind].value),
                    )}
                  </span>
                )}
              </p>
            </div>
            {quick && past ? (
              list.map((e) => (
                <Figure
                  key={`${e.line.id}${e.month}${e.actual ?? ''}`}
                  label={t(
                    'manager.budget.quick_planned',
                    e.line.concept,
                    money(e.planned),
                  )}
                  value={e.actual}
                  onSave={(v) => props.onActual(e.line.id, v)}
                />
              ))
            ) : (
              <ul className="fm-lines">
                {list.map((e) => (
                  <Row key={`${e.line.id}${e.month}`} entry={e} view={props} />
                ))}
              </ul>
            )}
          </section>
        );
      })}
      {!budget.entries.length && <p>{t('manager.budget.empty')}</p>}
      {past &&
        budget.entries.length > 0 &&
        (budget.confirmed ? (
          <p>{t('manager.budget.confirmed')}</p>
        ) : (
          <button
            type="button"
            className="app-secondary"
            onClick={props.onConfirm}
          >
            {t('manager.budget.confirm_month')}
          </button>
        ))}
      <Categories list={byCategory(budget.entries)} />
      {loose.length > 0 && (
        <section aria-labelledby="fm-loose">
          <h3 id="fm-loose">{t('manager.budget.unassigned')}</h3>
          <p className="app-muted">{t('manager.budget.unassigned_note')}</p>
          <ul className="fm-lines">
            {loose.map(({ line, amount }) => (
              <li key={line.id}>
                <button type="button" onClick={() => props.onEdit(line.id)}>
                  <span className="fm-row__concept">{line.concept}</span>
                  <span className="fm-row__amount">
                    {t('manager.budget.a_year', money(amount))}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function Year(props: Props & { onOpen: (month: string) => void }) {
  const year = yearOf(props.month);
  const budget = yearBudget(props.data, year);
  const out = (totals: typeof budget.total) => ({
    value: totals.expense.value + totals.debt.value,
    incomplete: totals.expense.incomplete || totals.debt.incomplete,
  });
  return (
    <>
      <Pager
        onStep={(step) => props.onMonth(addMonths(props.month, step * 12))}
        title={<h2 aria-live="polite">{year}</h2>}
      />
      <dl className="fm-pairs fm-card">
        {kinds.map((kind) => (
          <div key={kind}>
            <dt>{kindPlural(kind)}</dt>
            <dd>{sum(budget.total[kind])}</dd>
          </div>
        ))}
        <div className="fm-pairs__total">
          <dt>{t('manager.budget.margin')}</dt>
          <dd>{sum(free(budget.total))}</dd>
        </div>
      </dl>
      {budget.unassigned.length > 0 && (
        <p className="app-muted">{t('manager.budget.year_unassigned')}</p>
      )}
      <ul className="fm-lines fm-months">
        {budget.months.map((m) => {
          const left = free(m.planned);
          return (
            <li key={m.month}>
              <button type="button" onClick={() => props.onOpen(m.month)}>
                <span className="fm-row__concept">{monthLabel(m.month)}</span>
                <span className="fm-row__amount">{sum(left)}</span>
                <span className="fm-row__note">
                  {t(
                    'manager.budget.in_out',
                    sum(m.planned.income),
                    sum(out(m.planned)),
                    sum(m.planned.saving),
                  )}
                </span>
                {m.confirmed && (
                  <span className="fm-row__note">
                    {t('manager.real.closed', sum(free(m.actual)))}
                  </span>
                )}
                {!left.incomplete && left.value < 0 && (
                  <span className="fm-row__note fm-danger">
                    {t('manager.budget.short')}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <Categories list={byCategory(budget.lines)} />
    </>
  );
}

export function Budget(props: Props) {
  const [view, setView] = useState<'month' | 'year'>('month');
  return (
    <>
      <div
        className="report-switch"
        role="group"
        aria-label={t('manager.budget.view')}
      >
        {(['month', 'year'] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => setView(v)}
          >
            {t(`manager.budget.${v}`)}
          </button>
        ))}
      </div>
      {view === 'month' ? (
        <Month {...props} />
      ) : (
        <Year
          {...props}
          onOpen={(month) => {
            props.onMonth(month);
            setView('month');
          }}
        />
      )}
      <button
        type="button"
        className="app-primary fm-add"
        onClick={() => props.onAdd('expense')}
      >
        {t('manager.add')}
      </button>
    </>
  );
}
