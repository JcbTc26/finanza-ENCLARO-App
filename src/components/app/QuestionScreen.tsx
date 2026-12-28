import {
  useEffect,
  useState,
  type Ref,
  type SyntheticEvent,
  type ChangeEvent,
} from 'react';
import type { Answer } from '../../lib/assessment';
import type { Contradiction } from '../../lib/questionnaire/analysis';
import { statusLabels, validate } from '../../lib/questionnaire/engine';
import {
  periods,
  type MoneyInput,
  type Period,
} from '../../lib/questionnaire/money';
import {
  sections,
  type MissingStatus,
  type RawValue,
  type Step,
} from '../../lib/questionnaire/types';
import { BottomActionArea } from './BottomActionArea';
import { FormField } from './FormField';
import { PrimaryAction } from './PrimaryAction';
import { ProgressIndicator } from './ProgressIndicator';
import { SelectionCard } from './SelectionCard';

interface Props {
  step: Step;
  answer: Answer<RawValue> | undefined;
  contradictions: Contradiction[];
  heading: Ref<HTMLHeadingElement>;
  onSubmit: (answer: Answer<RawValue> | undefined) => void;
}

const yesNo = [
  { id: 'yes', label: 'Sí' },
  { id: 'no', label: 'No' },
];
const inputs = {
  count: { label: 'Número', inputMode: 'numeric', type: 'text' },
  percent: {
    label: 'Porcentaje (TAE)',
    inputMode: 'decimal',
    type: 'text',
  },
  month: { label: 'Mes (AAAA-MM)', inputMode: 'text', type: 'month' },
} as const;

export function QuestionScreen(props: Props) {
  const { step, answer, contradictions, heading, onSubmit } = props;
  const { question } = step;
  const clarifies = contradictions.find(
    (c) => question.id === `clarify_${c.id}`,
  );
  const stored = answer?.status === 'known' ? answer.value : undefined;
  const money =
    question.type === 'money' ? (stored as MoneyInput | undefined) : undefined;

  const [status, setStatus] = useState<MissingStatus | null>(
    answer && answer.status !== 'known' ? answer.status : null,
  );
  const [text, setText] = useState(
    money?.min ?? (typeof stored === 'string' ? stored : ''),
  );
  const [max, setMax] = useState(money?.max ?? '');
  const [range, setRange] = useState(money?.max !== undefined);
  const [period, setPeriod] = useState<Period | undefined>(
    money?.period ?? question.periods?.[0],
  );
  const [times, setTimes] = useState(money?.timesPerYear ?? '');
  const [picked, setPicked] = useState<string[]>(() => {
    if (question.type === 'multi') return (stored as string[]) ?? [];
    // A clarification given about older figures is not preselected.
    if (clarifies) {
      const [choice, signature] = (stored as string[] | undefined) ?? [];
      return choice && signature === clarifies.signature ? [choice] : [];
    }
    return typeof stored === 'string' ? [stored] : [];
  });
  const [error, setError] = useState('');

  // Android does not scroll a field that the keyboard leaves inside the page
  // but behind the bottom bar. `scroll-padding-bottom` marks the clear area.
  useEffect(() => {
    const reveal = () => {
      const field = document.activeElement;
      if (field instanceof HTMLInputElement) {
        field.scrollIntoView({ block: 'nearest' });
      }
    };
    window.addEventListener('resize', reveal);
    return () => window.removeEventListener('resize', reveal);
  }, []);

  const isChoice = ['single', 'multi', 'yesno'].includes(question.type);
  const options = question.type === 'yesno' ? yesNo : step.options;
  const hintId = 'question-help';

  function build(): Answer<RawValue> | undefined {
    if (status) return { status };
    let value: RawValue | undefined;
    if (question.type === 'multi') value = picked.length ? picked : undefined;
    else if (isChoice) {
      const [choice] = picked;
      if (choice) {
        value = clarifies ? [choice, clarifies.signature] : choice;
      }
    } else if (question.type === 'money') {
      if (text.trim() || (range && max.trim())) {
        value = {
          min: text,
          ...(range && { max }),
          ...(period && { period }),
          ...(period === 'custom' && { timesPerYear: times.trim() }),
        };
      }
    } else if (text.trim()) value = text.trim();
    return value === undefined ? undefined : { status: 'known', value };
  }

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const given = build();
    const problem = validate(step, given);
    setError(problem ?? '');
    if (!problem) onSubmit(given);
  }

  function choose(id: string) {
    setError('');
    setStatus(null);
    if (question.type !== 'multi') return setPicked([id]);
    const exclusive = (value: string) =>
      options.some((o) => 'exclusive' in o && o.exclusive && o.id === value);
    if (picked.includes(id)) {
      return setPicked(picked.filter((p) => p !== id));
    }
    setPicked(
      exclusive(id) ? [id] : [...picked.filter((p) => !exclusive(p)), id],
    );
  }

  const typed =
    (set: (value: string) => void) =>
    (event: ChangeEvent<HTMLInputElement>) => {
      setStatus(null);
      setError('');
      set(event.target.value);
    };

  const section = Number(question.section.slice(1));
  const kicker = step.instance.label
    ? step.instance.label === 'Tú'
      ? 'Sobre ti'
      : step.instance.label
    : '';
  const title = (
    <h1 ref={heading} tabIndex={-1}>
      {step.text}
    </h1>
  );
  const help = (
    <>
      {step.help && (
        <p className="app-lead" id={hintId}>
          {step.help}
        </p>
      )}
      {!question.required && <p className="app-muted">Pregunta opcional.</p>}
    </>
  );
  const alert = error && (
    <p className="app-error" role="alert" id="question-error">
      <span aria-hidden="true">!</span> {error}
    </p>
  );

  return (
    <form className="app-form" onSubmit={handleSubmit} noValidate>
      <main className="app-main">
        <ProgressIndicator
          current={section}
          total={10}
          label={`Sección ${section} de 10 · ${sections[question.section]}`}
        />
        {kicker && <p className="app-kicker">{kicker}</p>}
        {isChoice ? (
          <fieldset
            aria-describedby={
              [step.help && hintId, error && 'question-error']
                .filter(Boolean)
                .join(' ') || undefined
            }
          >
            <legend>{title}</legend>
            {help}
            {options.map((option) => (
              <SelectionCard
                key={option.id}
                type={question.type === 'multi' ? 'checkbox' : 'radio'}
                name={step.id}
                value={option.id}
                title={option.label}
                checked={!status && picked.includes(option.id)}
                onSelect={choose}
              />
            ))}
            {question.allow?.map((id) => (
              <SelectionCard
                key={id}
                type={question.type === 'multi' ? 'checkbox' : 'radio'}
                name={step.id}
                value={id}
                title={statusLabels[id]}
                checked={status === id}
                onSelect={() => {
                  setError('');
                  setPicked([]);
                  setStatus(status === id ? null : id);
                }}
              />
            ))}
            {alert}
          </fieldset>
        ) : (
          <>
            {title}
            {help}
            {question.type === 'money' ? (
              <>
                <FormField
                  id="amount"
                  label={range ? 'Mínimo en euros' : 'Cantidad en euros'}
                  hint="Por ejemplo: 1.250,50"
                  error={error}
                  inputMode="decimal"
                  autoComplete="off"
                  enterKeyHint="next"
                  value={text}
                  onChange={typed(setText)}
                />
                {range && (
                  <FormField
                    id="amount-max"
                    label="Máximo en euros"
                    hint="La cantidad más alta probable."
                    error=""
                    inputMode="decimal"
                    autoComplete="off"
                    value={max}
                    onChange={typed(setMax)}
                  />
                )}
                <label className="app-toggle">
                  <input
                    type="checkbox"
                    checked={range}
                    onChange={() => setRange(!range)}
                  />
                  No sé la cifra exacta: dar un intervalo
                </label>
                {question.periods && question.periods.length > 1 && (
                  <div className="app-field">
                    <label htmlFor="period">Cada cuánto</label>
                    <select
                      id="period"
                      value={period}
                      onChange={(e) => setPeriod(e.target.value as Period)}
                    >
                      {question.periods.map((id) => (
                        <option key={id} value={id}>
                          {periods[id].label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {period === 'custom' && (
                  <FormField
                    id="times"
                    label="Pagas al año"
                    hint="Por ejemplo: 15"
                    error=""
                    inputMode="numeric"
                    autoComplete="off"
                    value={times}
                    onChange={typed(setTimes)}
                  />
                )}
              </>
            ) : (
              <FormField
                id="value"
                {...inputs[question.type as keyof typeof inputs]}
                {...(question.max === 100 && { label: 'Porcentaje' })}
                hint={
                  question.type === 'month'
                    ? 'Por ejemplo: 2027-03'
                    : 'Solo números.'
                }
                error={error}
                autoComplete="off"
                value={text}
                onChange={typed(setText)}
              />
            )}
            {question.allow && (
              <div
                className="app-statuses"
                role="group"
                aria-label="Si no puedes dar el dato"
              >
                {question.allow.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className="app-chip"
                    aria-pressed={status === id}
                    onClick={() => {
                      setError('');
                      setText('');
                      setMax('');
                      setStatus(status === id ? null : id);
                    }}
                  >
                    {statusLabels[id]}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </main>
      <BottomActionArea>
        <PrimaryAction>Continuar</PrimaryAction>
      </BottomActionArea>
    </form>
  );
}
