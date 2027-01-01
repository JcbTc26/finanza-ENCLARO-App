import { localDecimal } from '../../lib/i18n/decimal';
import { useCurrentLocale } from '../../lib/i18n/useLocale';
import { localised, msg, t } from '../../lib/i18n';
import {
  useState,
  useEffect,
  type KeyboardEvent,
  type Ref,
  type SyntheticEvent,
} from 'react';
import type { Answer } from '../../lib/assessment';
import { answerOf, draftOf, type Draft } from '../../lib/questionnaire/draft';
import {
  statusLabels,
  validate,
  type Screen,
} from '../../lib/questionnaire/engine';
import { periods, type Period } from '../../lib/questionnaire/money';
import type {
  Answers,
  MissingStatus,
  RawValue,
  Step,
} from '../../lib/questionnaire/types';
import { BottomActionArea } from './BottomActionArea';
import { Breakdown } from './Breakdown';
import { FormField } from './FormField';
import { PrimaryAction } from './PrimaryAction';
import { useRevealOnResize } from './useRevealOnResize';

type Given = [string, Answer<RawValue> | undefined][];

interface Props {
  screen: Screen;
  answers: Answers;
  heading: Ref<HTMLHeadingElement>;
  showReason: boolean;
  /** The questions of this screen, given what is typed on it. */
  preview: (typed: Given) => Step[];
  onSubmit: (given: Given) => void;
}

const yesNo = localised([
  { id: 'yes', label: msg('group_screen.si') },
  { id: 'no', label: msg('common.no') },
]);
const isChoice = (step: Step) =>
  ['single', 'multi', 'yesno'].includes(step.question.type);
const chosen = (draft: Draft) => (draft.text ? draft.text.split(',') : []);

/** A draft starts from the stored answer; several choices travel as a list. */
function start(step: Step, answers: Answers): Draft {
  const answer = answers[step.id];
  const draft = draftOf(step.question, answer);
  return answer?.status === 'known' && Array.isArray(answer.value)
    ? { ...draft, text: answer.value.join(',') }
    : draft;
}

function answerFrom(step: Step, draft: Draft): Answer<RawValue> | undefined {
  if (step.question.type !== 'multi' || draft.status) {
    return answerOf(step.question, draft);
  }
  const value = chosen(draft);
  return value.length ? { status: 'known', value } : undefined;
}

/** Several related questions on one screen. Each keeps its own answer. */
export function GroupScreen(props: Props) {
  const { screen, answers, heading, showReason, preview, onSubmit } = props;
  const [typed, setTyped] = useState<
    Record<string, { step: Step; draft: Draft }>
  >({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  useRevealOnResize();

  // A half-typed value must not decide which other questions appear.
  const steps = preview(
    Object.values(typed).map(({ step, draft }) => {
      const answer = answerFrom(step, draft);
      return [step.id, validate(step, answer) ? undefined : answer];
    }),
  );
  // Say what can be skipped: once for the screen, or question by question.
  const skippable = steps.filter((s) => !s.question.required).length;
  const allOptional = skippable === steps.length;
  const note = (step: Step) =>
    [
      step.help !== screen.help && step.help,
      !allOptional && !step.question.required && t('group_screen.opcional'),
    ]
      .filter(Boolean)
      .join(' ');
  const read = (step: Step) => typed[step.id]?.draft ?? start(step, answers);
  const change = (step: Step, part: Partial<Draft>) => {
    setTyped({
      ...typed,
      [step.id]: { step, draft: { ...read(step), ...part } },
    });
    setErrors({ ...errors, [step.id]: '' });
  };

  const locale = useCurrentLocale();
  // Messages already on screen follow the language.
  useEffect(() => {
    setErrors((now) =>
      Object.fromEntries(
        steps
          .filter((step) => now[step.id])
          .map((step) => [
            step.id,
            validate(step, answerFrom(step, read(step))) ?? '',
          ]),
      ),
    );
  }, [locale]); // only a language change rewrites them

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const given: Given = steps.map((s) => [s.id, answerFrom(s, read(s))]);
    const problems: Record<string, string> = {};
    steps.forEach((step, i) => {
      const problem = validate(step, given[i]![1]);
      if (problem) problems[step.id] = problem;
    });
    setErrors(problems);
    const first = steps.find((s) => problems[s.id]);
    if (first) document.getElementById(`field-${first.id}`)?.focus();
    else onSubmit(given);
  }

  // The keyboard's action key moves down the screen before sending it.
  function nextField(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return;
    const inputs = [
      ...event.currentTarget.form!.querySelectorAll<HTMLInputElement>(
        'input[data-field]',
      ),
    ];
    const following = inputs[inputs.indexOf(event.currentTarget) + 1];
    if (!following) return;
    event.preventDefault();
    following.focus({ preventScroll: true });
    // Centred, so neither the keyboard nor the bottom bar covers it.
    following.scrollIntoView({ block: 'center' });
  }

  function choice(step: Step) {
    const { type } = step.question;
    const draft = read(step);
    const id = `field-${step.id}`;
    const error = errors[step.id];
    const options = type === 'yesno' ? yesNo : step.options;
    const statuses = step.question.allow ?? [];
    const picked = draft.status ? [] : chosen(draft);
    const help = note(step);

    const toggle = (value: string) => {
      if (type !== 'multi') return change(step, { status: null, text: value });
      const alone = (v: string) =>
        step.options.some((o) => o.exclusive && o.id === v);
      const next = picked.includes(value)
        ? picked.filter((p) => p !== value)
        : alone(value)
          ? [value]
          : [...picked.filter((p) => !alone(p)), value];
      change(step, { status: null, text: next.join(',') });
    };
    const option = (
      value: string,
      label: string,
      checked: boolean,
      onChange: () => void,
      first: boolean,
      quiet = false,
    ) => (
      <label
        className={quiet ? 'app-option app-option--quiet' : 'app-option'}
        key={value}
      >
        <input
          type={type === 'multi' ? 'checkbox' : 'radio'}
          id={first ? id : undefined}
          name={step.id}
          value={value}
          checked={checked}
          onChange={onChange}
        />
        <span>{label}</span>
      </label>
    );
    const skip = (status: MissingStatus) =>
      change(step, {
        status: draft.status === status ? null : status,
        text: '',
      });

    return (
      <fieldset
        className="app-item"
        key={step.id}
        data-step={step.id}
        data-label={step.text}
        aria-describedby={error ? `${id}-error` : undefined}
      >
        <legend>{step.short ?? step.text}</legend>
        {help && <p className="app-item__help">{help}</p>}
        {type === 'single' && options.length > 5 ? (
          <div className="app-field">
            <select
              id={id}
              data-choice
              aria-label={step.short ?? step.text}
              value={draft.status ?? draft.text}
              onChange={(e) => {
                const value = e.target.value as MissingStatus;
                change(
                  step,
                  statuses.includes(value)
                    ? { status: value, text: '' }
                    : { status: null, text: value },
                );
              }}
            >
              <option value="">{t('group_screen.elige_una_opcion')}</option>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {statusLabels[s]}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div
            className="app-options"
            data-stacked={
              type === 'multi' ||
              options.some((o) => o.label.length > 22) ||
              undefined
            }
          >
            {options.map((o, i) =>
              option(
                o.id,
                o.label,
                picked.includes(o.id),
                () => toggle(o.id),
                i === 0,
              ),
            )}
            {statuses.map((s) =>
              option(
                s,
                statusLabels[s],
                draft.status === s,
                () => skip(s),
                false,
                true,
              ),
            )}
          </div>
        )}
        {error && (
          <p className="app-error" id={`${id}-error`} role="alert">
            <span aria-hidden="true">!</span> {error}
          </p>
        )}
      </fieldset>
    );
  }

  function field(step: Step, last: boolean) {
    const draft = read(step);
    const id = `field-${step.id}`;
    const { type, max } = step.question;
    const money = type === 'money';
    const offered = step.question.periods ?? [];
    const label = step.short ?? step.text;
    const help = note(step);
    const inputProps = {
      'data-field': true,
      autoComplete: 'off',
      enterKeyHint: last ? ('done' as const) : ('next' as const),
      onKeyDown: nextField,
    };
    return (
      <fieldset
        className="app-item"
        key={step.id}
        data-step={step.id}
        data-label={step.text}
      >
        <legend className="app-sr-only">{label}</legend>
        {step.question.breakdown && (
          <div
            className="app-statuses app-breakdown__mode"
            role="group"
            aria-label={t('group_screen.como_indicarlo', label)}
          >
            {[
              [false, t('group_screen.se_el_total')],
              [true, t('group_screen.calcularlo_por_partes')],
            ].map(([split, text]) => (
              <button
                key={String(text)}
                type="button"
                className="app-chip"
                aria-pressed={Boolean(draft.split) === split}
                onClick={() =>
                  change(step, { split: Boolean(split), status: null })
                }
              >
                {text}
              </button>
            ))}
          </div>
        )}
        {draft.split ? (
          <>
            <p className="app-breakdown__title" aria-hidden="true">
              {label}
            </p>
            <Breakdown
              id={id}
              question={step.question}
              draft={draft}
              onChange={(part) => change(step, part)}
              onKeyDown={nextField}
            />
            {draft.status && (
              <p className="app-field__hint">{statusLabels[draft.status]}</p>
            )}
            {errors[step.id] && (
              <p className="app-error" role="alert">
                <span aria-hidden="true">!</span> {errors[step.id]}
              </p>
            )}
          </>
        ) : (
          <div className="app-item__row">
            <FormField
              {...inputProps}
              id={id}
              label={
                type === 'percent' && max !== 100
                  ? t('common.en_porcentaje', label)
                  : label
              }
              hint={draft.status ? statusLabels[draft.status] : help}
              error={errors[step.id] ?? ''}
              type={type === 'month' ? 'month' : 'text'}
              inputMode={
                money || type === 'percent'
                  ? 'decimal'
                  : type === 'count'
                    ? 'numeric'
                    : 'text'
              }
              value={localDecimal(draft.text)}
              onChange={(e) =>
                change(step, {
                  status: null,
                  text: localDecimal(e.target.value),
                })
              }
              suffix={money ? '€' : type === 'percent' ? '%' : undefined}
              after={
                offered.length > 1 && (
                  <select
                    aria-label={t('group_screen.cada_cuanto', label)}
                    value={draft.period}
                    onChange={(e) =>
                      change(step, { period: e.target.value as Period })
                    }
                  >
                    {offered.map((p) => (
                      <option key={p} value={p}>
                        {periods[p].label}
                      </option>
                    ))}
                  </select>
                )
              }
            />
            {draft.period === 'custom' && (
              <FormField
                {...inputProps}
                id={`${id}-times`}
                label={t('group_screen.pagas_al_ano')}
                hint={t('group_screen.por_ejemplo_15')}
                error=""
                inputMode="numeric"
                value={draft.times}
                onChange={(e) => change(step, { times: e.target.value })}
              />
            )}
          </div>
        )}
        {(money || step.question.allow) && (
          <details
            className="app-item__more"
            open={draft.range || Boolean(draft.status) || undefined}
          >
            <summary>
              {money
                ? t('group_screen.no_tienes_la_cifra')
                : t('group_screen.no_lo_tienes_claro')}
              <span className="app-sr-only">: {label}</span>
            </summary>
            {money && (
              <label className="app-toggle">
                <input
                  type="checkbox"
                  checked={draft.range}
                  onChange={() => change(step, { range: !draft.range })}
                />
                {t('group_screen.dar_un_intervalo')}
              </label>
            )}
            {draft.range && !draft.split && (
              <FormField
                {...inputProps}
                id={`${id}-max`}
                label={t('group_screen.maximo_en_euros')}
                hint={t('group_screen.arriba_la_cantidad_mas_baja')}
                error=""
                suffix="€"
                inputMode="decimal"
                value={localDecimal(draft.max)}
                onChange={(e) =>
                  change(step, {
                    status: null,
                    max: localDecimal(e.target.value),
                  })
                }
              />
            )}
            <div
              className="app-statuses"
              role="group"
              aria-label={t('group_screen.si_no_puedes_dar_el', label)}
            >
              {step.question.allow?.map((status) => (
                <button
                  key={status}
                  type="button"
                  className="app-chip"
                  aria-pressed={draft.status === status}
                  onClick={() =>
                    change(step, {
                      status: draft.status === status ? null : status,
                      text: '',
                      max: '',
                    })
                  }
                >
                  {statusLabels[status]}
                </button>
              ))}
            </div>
          </details>
        )}
      </fieldset>
    );
  }

  return (
    <form className="app-form" onSubmit={handleSubmit} noValidate>
      <main className="app-main">
        <h1 ref={heading} tabIndex={-1} aria-describedby="topic-intro">
          {screen.title}
        </h1>
        {screen.help && <p className="app-lead">{screen.help}</p>}
        {allOptional && (
          <p className="app-muted">
            {t('group_screen.todo_en_esta_pantalla_es')}
          </p>
        )}
        {steps[0]?.reason && showReason && (
          <p className="app-reason">
            {t('group_screen.te_lo_preguntamos_porque')}
            {steps[0].reason}.
          </p>
        )}
        {steps.map((step, i) =>
          isChoice(step) ? choice(step) : field(step, i === steps.length - 1),
        )}
      </main>
      <BottomActionArea>
        <PrimaryAction>{t('group_screen.continuar')}</PrimaryAction>
      </BottomActionArea>
    </form>
  );
}
