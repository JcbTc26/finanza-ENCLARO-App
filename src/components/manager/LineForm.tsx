import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { t } from '../../lib/i18n';
import {
  frequencies,
  kinds,
  limits,
  type Frequency,
  type Kind,
  type Line,
} from '../../lib/manager/model';
import {
  frequencyLabel,
  kindLabel,
  monthLabel,
  monthName,
  readAmount,
  writeAmount,
} from './format';
import { addMonths } from '../../lib/manager/budget';

interface Props {
  /** The line being edited; absent to add one. */
  line?: Line | undefined;
  kind: Kind;
  month: string;
  categories: string[];
  onSave: (line: Line, another: boolean) => void;
  onDelete?: (() => void) | undefined;
  onClose: () => void;
}

const months = Array.from({ length: 12 }, (_, i) => i + 1);

/** Everyday concepts, to type less. The category only applies to expenses. */
const suggestions = {
  income: [['salary'], ['pension'], ['other_income']],
  expense: [
    ['rent', 'home'],
    ['food', 'food'],
    ['utilities', 'utilities'],
    ['phone', 'utilities'],
    ['transport', 'transport'],
    ['insurance', 'insurance'],
    ['leisure', 'leisure'],
  ],
  saving: [['monthly_saving'], ['cushion']],
  debt: [['mortgage'], ['loan'], ['card']],
} as const;

function MonthSelect(props: {
  label: string;
  value: string;
  options: [string, string][];
  onChange: (value: string) => void;
}) {
  return (
    <label className="fm-field">
      <span>{props.label}</span>
      <select
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      >
        {props.options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Concept, amount and frequency. Everything else waits until it applies. */
export function LineForm({ line, month, ...props }: Props) {
  const [kind, setKind] = useState<Kind>(line?.kind ?? props.kind);
  const [concept, setConcept] = useState(line?.concept ?? '');
  const [amount, setAmount] = useState(writeAmount(line?.amount));
  const [unknown, setUnknown] = useState(line?.amount === null);
  const [frequency, setFrequency] = useState<Frequency>(
    line?.frequency ?? 'monthly',
  );
  const [payMonth, setPayMonth] = useState(String(line?.payMonth ?? ''));
  const [extra, setExtra] = useState([
    String(line?.extraMonths?.[0] ?? ''),
    String(line?.extraMonths?.[1] ?? ''),
  ]);
  const [onceIn, setOnceIn] = useState(line ? (line.onceIn ?? '') : month);
  const [varies, setVaries] = useState(line?.varies ?? false);
  const [investment, setInvestment] = useState(line?.investment ?? false);
  const [category, setCategory] = useState(line?.category ?? '');
  const [from, setFrom] = useState(line?.from ?? month);
  const [endsIn, setEndsIn] = useState(line?.endsIn ?? '');
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const conceptField = useRef<HTMLInputElement>(null);
  const amountField = useRef<HTMLInputElement>(null);
  // Adding starts at the first field to type; editing starts at the title.
  useEffect(() => (line ? title : conceptField).current?.focus(), []);

  const optional = t('manager.form.unknown_month');
  const byNumber: [string, string][] = [
    ['', optional],
    ...months.map((m): [string, string] => [String(m), monthName(m)]),
  ];
  // Two years back and three ahead of today, plus whatever is already chosen.
  const span = (chosen: string): [string, string][] => {
    const list = Array.from({ length: 60 }, (_, i) => addMonths(month, i - 24));
    if (chosen && !list.includes(chosen)) list.unshift(chosen);
    return list.map((m) => [m, monthLabel(m)]);
  };

  function save(another: boolean) {
    const cents = unknown ? null : readAmount(amount);
    if (!concept.trim()) return setError(t('manager.form.need_concept'));
    if (!unknown && cents === null) {
      return setError(t('manager.form.need_amount'));
    }
    if (endsIn && endsIn < from) return setError(t('manager.form.bad_end'));
    const extras = extra.filter(Boolean).map(Number);
    props.onSave(
      {
        id: line?.id ?? crypto.randomUUID(),
        kind,
        concept: concept.trim(),
        amount: cents,
        frequency,
        from,
        ...(endsIn && frequency !== 'once' && { endsIn }),
        ...(['quarterly', 'halfYearly', 'yearly'].includes(frequency) &&
          payMonth && { payMonth: Number(payMonth) }),
        ...(frequency === 'pays14' &&
          extras.length > 0 && { extraMonths: extras }),
        ...(frequency === 'once' && onceIn && { onceIn }),
        ...(varies && { varies }),
        ...(kind === 'saving' && investment && { investment }),
        ...(category.trim() && { category: category.trim() }),
      },
      another,
    );
    setConcept('');
    setAmount('');
    setUnknown(false);
    setPayMonth('');
    setExtra(['', '']);
    setOnceIn(month);
    setEndsIn('');
    setCategory('');
    setError('');
    conceptField.current?.focus();
  }

  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    save(false);
  };

  return (
    <form className="fm-form" onSubmit={submit} noValidate>
      <h1 ref={title} tabIndex={-1}>
        {line ? t('manager.form.edit') : t('manager.form.add')}
      </h1>
      <fieldset className="fm-kinds">
        <legend className="app-sr-only">{t('manager.form.type')}</legend>
        {kinds.map((k) => (
          <label key={k}>
            <input
              type="radio"
              name="kind"
              checked={kind === k}
              onChange={() => {
                setKind(k);
                if (k !== 'income' && frequency === 'pays14') {
                  setFrequency('monthly');
                }
              }}
            />
            <span>{kindLabel(k)}</span>
          </label>
        ))}
      </fieldset>
      <label className="fm-field">
        <span>{t('manager.form.concept')}</span>
        <input
          ref={conceptField}
          value={concept}
          enterKeyHint="next"
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            amountField.current?.focus();
          }}
          maxLength={limits.concept}
          autoComplete="off"
          onChange={(e) => setConcept(e.target.value)}
        />
      </label>
      {!line && !concept && (
        <div
          className="fm-chips"
          role="group"
          aria-label={t('manager.form.suggestions')}
        >
          {suggestions[kind].map(([name, group]) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                setConcept(t(`manager.suggest.${name}`));
                setCategory(group ? t(`manager.category.${group}`) : '');
                amountField.current?.focus();
              }}
            >
              {t(`manager.suggest.${name}`)}
            </button>
          ))}
        </div>
      )}
      <label className="fm-field">
        <span>{t('manager.form.amount')}</span>
        <input
          ref={amountField}
          enterKeyHint="done"
          inputMode="decimal"
          value={amount}
          disabled={unknown}
          autoComplete="off"
          onChange={(e) => setAmount(e.target.value)}
        />
      </label>
      <label className="fm-check">
        <input
          type="checkbox"
          checked={unknown}
          onChange={(e) => setUnknown(e.target.checked)}
        />
        <span>{t('manager.form.do_not_know')}</span>
      </label>
      <label className="fm-field">
        <span>{t('manager.form.frequency')}</span>
        <select
          value={frequency}
          onChange={(e) => setFrequency(e.target.value as Frequency)}
        >
          {frequencies
            .filter((f) => f !== 'pays14' || kind === 'income')
            .map((f) => (
              <option key={f} value={f}>
                {frequencyLabel(f)}
              </option>
            ))}
        </select>
      </label>
      {['quarterly', 'halfYearly', 'yearly'].includes(frequency) && (
        <MonthSelect
          label={
            frequency === 'yearly'
              ? t('manager.form.pay_month')
              : t('manager.form.first_pay_month')
          }
          value={payMonth}
          options={byNumber}
          onChange={setPayMonth}
        />
      )}
      {frequency === 'pays14' &&
        [0, 1].map((i) => (
          <MonthSelect
            key={i}
            label={t('manager.form.extra_month', i + 1)}
            value={extra[i]!}
            options={byNumber}
            onChange={(v) => setExtra(extra.map((x, n) => (n === i ? v : x)))}
          />
        ))}
      {frequency === 'once' && (
        <MonthSelect
          label={t('manager.form.once_month')}
          value={onceIn}
          options={[['', optional], ...span(onceIn)]}
          onChange={setOnceIn}
        />
      )}
      <details>
        <summary>{t('manager.form.more')}</summary>
        <label className="fm-check">
          <input
            type="checkbox"
            checked={varies}
            onChange={(e) => setVaries(e.target.checked)}
          />
          <span>{t('manager.form.varies')}</span>
        </label>
        {kind === 'saving' && (
          <label className="fm-check">
            <input
              type="checkbox"
              checked={investment}
              onChange={(e) => setInvestment(e.target.checked)}
            />
            <span>{t('manager.form.investment')}</span>
          </label>
        )}
        <label className="fm-field">
          <span>{t('manager.form.category')}</span>
          <input
            value={category}
            maxLength={limits.category}
            list="fm-categories"
            autoComplete="off"
            onChange={(e) => setCategory(e.target.value)}
          />
        </label>
        <datalist id="fm-categories">
          {props.categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        {frequency !== 'once' && (
          <>
            <MonthSelect
              label={t('manager.form.from')}
              value={from}
              options={span(from)}
              onChange={setFrom}
            />
            <MonthSelect
              label={t('manager.form.until')}
              value={endsIn}
              options={[['', t('manager.form.no_end')], ...span(endsIn)]}
              onChange={setEndsIn}
            />
          </>
        )}
      </details>
      {error && (
        <p className="app-error" role="alert">
          <span>{error}</span>
        </p>
      )}
      <button type="submit" className="app-primary">
        {t('manager.save')}
      </button>
      {!line && (
        <button
          type="button"
          className="app-secondary"
          onClick={() => save(true)}
        >
          {t('manager.form.save_another')}
        </button>
      )}
      <button type="button" className="app-secondary" onClick={props.onClose}>
        {t('manager.cancel')}
      </button>
      {props.onDelete &&
        (removing ? (
          <div className="fm-card" role="group">
            <p>{t('manager.form.delete_warning')}</p>
            <button
              type="button"
              className="app-secondary fm-danger"
              onClick={props.onDelete}
            >
              {t('manager.form.delete_confirm')}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="app-secondary fm-danger"
            onClick={() => setRemoving(true)}
          >
            {t('manager.form.delete')}
          </button>
        ))}
    </form>
  );
}
