import {
  useState,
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
import type { Answers, RawValue, Step } from '../../lib/questionnaire/types';
import { BottomActionArea } from './BottomActionArea';
import { FormField } from './FormField';
import { PrimaryAction } from './PrimaryAction';
import { useRevealOnResize } from './useRevealOnResize';

interface Props {
  screen: Screen;
  answers: Answers;
  heading: Ref<HTMLHeadingElement>;
  onSubmit: (given: [string, Answer<RawValue> | undefined][]) => void;
}

/** Several related amounts on one screen. Each keeps its own answer. */
export function GroupScreen({ screen, answers, heading, onSubmit }: Props) {
  const { steps } = screen;
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(
      steps.map((s) => [s.id, draftOf(s.question, answers[s.id])]),
    ),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  useRevealOnResize();

  // A step can join the screen while it is open (never remove typed values).
  const read = (step: Step) =>
    drafts[step.id] ?? draftOf(step.question, answers[step.id]);
  const change = (step: Step, part: Partial<Draft>) => {
    setDrafts({ ...drafts, [step.id]: { ...read(step), ...part } });
    setErrors({ ...errors, [step.id]: '' });
  };

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const given = steps.map(
      (s) => [s.id, answerOf(s.question, read(s))] as const,
    );
    const problems: Record<string, string> = {};
    steps.forEach((step, i) => {
      const problem = validate(step, given[i]![1]);
      if (problem) problems[step.id] = problem;
    });
    setErrors(problems);
    const first = steps.find((s) => problems[s.id]);
    if (first) document.getElementById(`field-${first.id}`)?.focus();
    else onSubmit(given.map(([id, answer]) => [id, answer]));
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
    following.focus();
  }

  return (
    <form className="app-form" onSubmit={handleSubmit} noValidate>
      <main className="app-main">
        <h1 ref={heading} tabIndex={-1}>
          {screen.title}
        </h1>
        {screen.help && <p className="app-lead">{screen.help}</p>}
        {steps[0]?.reason && (
          <p className="app-reason">
            Te lo preguntamos porque {steps[0].reason}.
          </p>
        )}
        {steps.map((step, i) => {
          const draft = read(step);
          const id = `field-${step.id}`;
          const money = step.question.type === 'money';
          const offered = step.question.periods ?? [];
          const label = step.short ?? step.text;
          const last = i === steps.length - 1;
          const inputProps = {
            'data-field': true,
            autoComplete: 'off',
            enterKeyHint: last ? ('done' as const) : ('next' as const),
            onKeyDown: nextField,
          };
          return (
            <fieldset className="app-item" key={step.id}>
              <legend className="app-sr-only">{label}</legend>
              <div className="app-item__row">
                <FormField
                  {...inputProps}
                  id={id}
                  label={label}
                  hint={draft.status ? statusLabels[draft.status] : ''}
                  error={errors[step.id] ?? ''}
                  inputMode={money ? 'decimal' : 'numeric'}
                  value={draft.text}
                  onChange={(e) =>
                    change(step, { status: null, text: e.target.value })
                  }
                  suffix={money ? '€' : undefined}
                  after={
                    offered.length > 1 && (
                      <select
                        aria-label={`Cada cuánto: ${label}`}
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
              </div>
              <details
                className="app-item__more"
                open={draft.range || Boolean(draft.status) || undefined}
              >
                <summary>
                  No tengo la cifra exacta
                  <span className="app-sr-only">: {label}</span>
                </summary>
                {money && (
                  <label className="app-toggle">
                    <input
                      type="checkbox"
                      checked={draft.range}
                      onChange={() => change(step, { range: !draft.range })}
                    />
                    Dar un intervalo
                  </label>
                )}
                {draft.range && (
                  <FormField
                    {...inputProps}
                    id={`${id}-max`}
                    label="Máximo en euros"
                    hint="Arriba, la cantidad más baja probable."
                    error=""
                    suffix="€"
                    inputMode="decimal"
                    value={draft.max}
                    onChange={(e) =>
                      change(step, { status: null, max: e.target.value })
                    }
                  />
                )}
                <div
                  className="app-statuses"
                  role="group"
                  aria-label={`Si no puedes dar el dato: ${label}`}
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
            </fieldset>
          );
        })}
      </main>
      <BottomActionArea>
        <PrimaryAction>Continuar</PrimaryAction>
      </BottomActionArea>
    </form>
  );
}
