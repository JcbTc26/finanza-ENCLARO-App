import type { Ref } from 'react';
import { detect } from '../../lib/detection/detect';
import {
  completeness,
  describeAnswer,
  type Questionnaire,
} from '../../lib/questionnaire/engine';
import {
  sections,
  type SectionId,
  type Step,
} from '../../lib/questionnaire/types';
import { BottomActionArea } from './BottomActionArea';
import { Findings } from './Findings';
import { shared } from './shared';
import { Unresolved } from './Unresolved';

interface Props {
  questionnaire: Questionnaire;
  heading: Ref<HTMLHeadingElement>;
  onOpen: (stepId: string) => void;
  onOverview: () => void;
}

const about = (step: Step) =>
  step.instance.label && step.instance.label !== 'Tú'
    ? `${step.instance.label}: ${step.text}`
    : step.text;

export function SummaryScreen(props: Props) {
  const { questionnaire, heading, onOpen, onOverview } = props;
  const { steps, active } = questionnaire;
  const { gaps, counts } = completeness(questionnaire);
  const pending = steps.filter(
    (s) => s.tier !== 'extra' && s.question.required && !active[s.id],
  );
  const extra = steps.filter((s) => s.tier === 'extra' && !active[s.id]);
  // Zero counts say nothing, so they are left out.
  const tally = [
    ['Respondidas', counts.known],
    ['No lo sé', counts.unknown],
    ['Prefiero no responder', counts.declined],
    ['No me corresponde', counts.not_applicable],
  ]
    .filter(([, n]) => n)
    .map(([label, n]) => `${label}: ${n}.`)
    .join(' ');

  const button = (id: string, label: string, context: string) => (
    <button
      type="button"
      className="app-link"
      aria-label={`${label}: ${context}`}
      onClick={() => onOpen(id)}
    >
      {label}
    </button>
  );

  return (
    <>
      <main className="app-main">
        <h1 ref={heading} tabIndex={-1}>
          {pending.length ? 'Faltan respuestas' : 'Cuestionario completado'}
        </h1>
        <p>
          {pending.length
            ? 'Puedes responderlas ahora o dejarlo así.'
            : 'Has llegado al final. Revisa y cambia lo que quieras.'}{' '}
          Sin notas ni consejos.
        </p>
        <p className="app-muted">{tally}</p>
        <Unresolved questionnaire={questionnaire} onOpen={onOpen} />

        <Findings
          findings={detect(questionnaire)}
          title="Lo que hemos detectado"
          showWhose={questionnaire.facts.mode === 'combined'}
          shared={shared(questionnaire)}
        />

        {pending.length > 0 && (
          <section>
            <h2>Preguntas pendientes</h2>
            <ul className="app-list app-plain">
              {pending.map((step) => (
                <li key={step.id}>
                  <p>{about(step)}</p>
                  {button(step.id, 'Responder', about(step))}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2>Información importante que falta</h2>
          {gaps.length === 0 ? (
            <p>No falta ningún dato importante.</p>
          ) : (
            <ul className="app-list app-plain">
              {gaps.map((gap) => (
                <li key={gap.stepId}>
                  <p>{gap.text}</p>
                  <p className="app-muted">{gap.impact}</p>
                  {button(gap.stepId, 'Completar', gap.text)}
                </li>
              ))}
            </ul>
          )}
          {gaps.length > 0 && (
            <p className="app-muted">
              No tienes que dar lo que no sepas o no quieras contar.
            </p>
          )}
        </section>

        {extra.length > 0 && (
          <section>
            <h2>Preguntas opcionales</h2>
            <p className="app-muted">
              No cambian las cifras. Añaden contexto sobre hábitos y apoyos.
            </p>
            {button(extra[0]!.id, 'Responder', 'preguntas opcionales')}
          </section>
        )}

        <section>
          <h2>Tus respuestas</h2>
          {(Object.keys(sections) as SectionId[]).map((id) => {
            const list = steps.filter((s) => s.question.section === id);
            if (list.length === 0) return null;
            return (
              <details key={id}>
                <summary>
                  {sections[id]} ({list.length})
                </summary>
                {shared(questionnaire) && (id === 'Q07' || id === 'Q08') && (
                  <p className="app-muted">
                    Son respuestas personales. En un dispositivo compartido,
                    otra persona podría verlas.
                  </p>
                )}
                <ul className="app-list app-plain">
                  {list.map((step) => (
                    <li key={step.id} data-answer={step.id}>
                      <p className="app-muted">{about(step)}</p>
                      <p>
                        <strong>{describeAnswer(step, active[step.id])}</strong>
                      </p>
                      {button(step.id, 'Cambiar', about(step))}
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </section>
      </main>
      <BottomActionArea>
        <button type="button" className="app-primary" onClick={onOverview}>
          Ver resumen provisional
        </button>
        <a className="app-secondary" href="/">
          Salir y borrar
        </a>
      </BottomActionArea>
    </>
  );
}
