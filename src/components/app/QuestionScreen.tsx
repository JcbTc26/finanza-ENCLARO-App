import { localDecimal } from '../../lib/i18n/decimal';
import { useCurrentLocale } from '../../lib/i18n/useLocale';
import { localised, msg, t } from '../../lib/i18n';
import {
  useState,
  useEffect,
  type Ref,
  type SyntheticEvent,
  type ChangeEvent,
} from 'react';
import type { Answer } from '../../lib/assessment';
import type { Contradiction } from '../../lib/questionnaire/analysis';
import { statusLabels, validate } from '../../lib/questionnaire/engine';
import { answerOf, draftOf } from '../../lib/questionnaire/draft';
import { periods, type Period } from '../../lib/questionnaire/money';
import {
  type MissingStatus,
  type RawValue,
  type Step,
} from '../../lib/questionnaire/types';
import { BottomActionArea } from './BottomActionArea';
import { FormField } from './FormField';
import { PrimaryAction } from './PrimaryAction';
import { SelectionCard } from './SelectionCard';
import { useRevealOnResize } from './useRevealOnResize';

interface Props {
  step: Step;
  answer: Answer<RawValue> | undefined;
  contradictions: Contradiction[];
  heading: Ref<HTMLHeadingElement>;
  showReason: boolean;
  onSubmit: (answer: Answer<RawValue> | undefined) => void;
}

const yesNo = localised([
  { id: 'yes', label: msg('question_screen.si') },
  { id: 'no', label: msg('common.no') },
]);
const inputs = localised({
  count: {
    label: msg('question_screen.numero'),
    inputMode: 'numeric',
    type: 'text',
  },
  percent: {
    label: msg('question_screen.tae_en'),
    inputMode: 'decimal',
    type: 'text',
  },
  month: {
    label: msg('question_screen.mes_aaaa_mm'),
    inputMode: 'text',
    type: 'month',
  },
} as const);

export function QuestionScreen(props: Props) {
  const { step, answer, contradictions, heading, showReason, onSubmit } = props;
  const { question } = step;
  const clarifies = contradictions.find(
    (c) => question.id === `clarify_${c.id}`,
  );
  const stored = answer?.status === 'known' ? answer.value : undefined;
  const [initial] = useState(() => draftOf(question, answer));

  const [status, setStatus] = useState<MissingStatus | null>(initial.status);
  const [text, setText] = useState(initial.text);
  const [max, setMax] = useState(initial.max);
  const [range, setRange] = useState(initial.range);
  const [period, setPeriod] = useState<Period | undefined>(initial.period);
  const [times, setTimes] = useState(initial.times);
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

  useRevealOnResize();

  const isChoice = ['single', 'multi', 'yesno'].includes(question.type);
  const options = question.type === 'yesno' ? yesNo : step.options;
  const hintId = 'question-help';

  function build(): Answer<RawValue> | undefined {
    if (!isChoice) {
      const draft = { status, text, max, range, period, times };
      return answerOf(question, draft);
    }
    if (status) return { status };
    let value: RawValue | undefined;
    if (question.type === 'multi') value = picked.length ? picked : undefined;
    else {
      const [choice] = picked;
      if (choice) value = clarifies ? [choice, clarifies.signature] : choice;
    }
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

  const locale = useCurrentLocale();
  // A message already on screen follows the language.
  useEffect(() => {
    if (error) setError(validate(step, build()) ?? '');
  }, [locale]); // only a language change rewrites it

  const typed =
    (set: (value: string) => void) =>
    (event: ChangeEvent<HTMLInputElement>) => {
      setStatus(null);
      setError('');
      set(localDecimal(event.target.value));
    };

  const kicker = step.instance.label
    ? step.instance.label === t('question_screen.tu')
      ? t('question_screen.sobre_ti')
      : step.instance.label
    : '';
  const title = (
    <h1 ref={heading} tabIndex={-1} aria-describedby="topic-intro">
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
      {step.reason && showReason && (
        <p className="app-reason">
          {t('question_screen.te_lo_preguntamos_porque')}
          {step.reason}.
        </p>
      )}
      {!question.required && (
        <p className="app-muted">{t('question_screen.pregunta_opcional')}</p>
      )}
    </>
  );
  const alert = error && (
    <p className="app-error" role="alert" id="question-error">
      <span aria-hidden="true">!</span> {error}
    </p>
  );

  return (
    <form className="app-form" onSubmit={handleSubmit} noValidate>
      <main className="app-main" data-step={step.id} data-label={step.text}>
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
                quiet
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
                  label={
                    range
                      ? t('question_screen.minimo_en_euros')
                      : t('question_screen.cantidad_en_euros')
                  }
                  hint={t('question_screen.por_ejemplo_1_250_50')}
                  error={error}
                  inputMode="decimal"
                  autoComplete="off"
                  enterKeyHint={range ? 'next' : 'done'}
                  suffix="€"
                  value={localDecimal(text)}
                  onChange={typed(setText)}
                />
                {range && (
                  <FormField
                    id="amount-max"
                    label={t('question_screen.maximo_en_euros')}
                    hint={t('question_screen.la_cantidad_mas_alta_probable')}
                    error=""
                    suffix="€"
                    inputMode="decimal"
                    autoComplete="off"
                    value={localDecimal(max)}
                    onChange={typed(setMax)}
                  />
                )}
                {question.periods && question.periods.length > 1 && (
                  <div className="app-field">
                    <label htmlFor="period">
                      {t('question_screen.cada_cuanto')}
                    </label>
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
                    label={t('question_screen.pagas_al_ano')}
                    hint={t('question_screen.por_ejemplo_15')}
                    error=""
                    inputMode="numeric"
                    autoComplete="off"
                    value={times}
                    onChange={typed(setTimes)}
                  />
                )}
                <label className="app-toggle">
                  <input
                    type="checkbox"
                    checked={range}
                    onChange={() => setRange(!range)}
                  />
                  {t('question_screen.no_lo_se_exacto_dar')}
                </label>
              </>
            ) : (
              <FormField
                id="value"
                {...inputs[question.type as keyof typeof inputs]}
                {...(question.max === 100 && {
                  label: t('question_screen.porcentaje'),
                })}
                hint={
                  question.type === 'month'
                    ? t('question_screen.por_ejemplo_2027_03')
                    : ''
                }
                error={error}
                autoComplete="off"
                value={localDecimal(text)}
                onChange={typed(setText)}
              />
            )}
            {question.allow && (
              <div
                className="app-statuses"
                role="group"
                aria-label={t('question_screen.si_no_puedes_dar_el')}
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
        <PrimaryAction>{t('question_screen.continuar')}</PrimaryAction>
      </BottomActionArea>
    </form>
  );
}
