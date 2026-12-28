import type { Ref } from 'react';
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
import { ProgressIndicator } from './ProgressIndicator';

interface Props {
  questionnaire: Questionnaire;
  heading: Ref<HTMLHeadingElement>;
  onOpen: (stepId: string) => void;
}

const about = (step: Step) =>
  step.instance.label && step.instance.label !== 'Tú'
    ? `${step.instance.label}: ${step.text}`
    : step.text;

export function SummaryScreen({ questionnaire, heading, onOpen }: Props) {
  const { steps, active, unresolved } = questionnaire;
  const { gaps, counts } = completeness(questionnaire);
  const pending = steps.filter((s) => s.question.required && !active[s.id]);
  const exists = (id: string) => steps.some((s) => s.id === id);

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
        <ProgressIndicator
          current={10}
          total={10}
          label={`Sección 10 de 10 · ${sections.Q10}`}
        />
        <h1 ref={heading} tabIndex={-1}>
          {pending.length ? 'Faltan respuestas' : 'Cuestionario completado'}
        </h1>
        <p>
          Aquí no hay puntuación ni recomendaciones. Revisa los datos y cambia
          lo que necesites.
        </p>
        <p className="app-muted">
          Respondidas: {counts.known}. No lo sé: {counts.unknown}. Prefiero no
          responder: {counts.declined}. No me corresponde:{' '}
          {counts.not_applicable}.
        </p>

        {unresolved.length > 0 && (
          <section>
            <h2>Datos que no cuadran</h2>
            <p className="app-muted">
              Mientras no se aclaren, no se consideran fiables.
            </p>
            <ul className="app-list">
              {unresolved.map((found) => {
                const clarify = exists(`clarify_${found.id}`)
                  ? `clarify_${found.id}`
                  : 'deficit_cover';
                return (
                  <li key={found.id}>
                    <p>{found.message}</p>
                    {exists(found.fix) &&
                      button(found.fix, 'Corregir cifras', found.message)}
                    {exists(clarify) &&
                      button(clarify, 'Aclarar', found.message)}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {pending.length > 0 && (
          <section>
            <h2>Preguntas pendientes</h2>
            <ul className="app-list">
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
            <ul className="app-list">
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
                <ul className="app-list">
                  {list.map((step) => (
                    <li key={step.id}>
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
        <a className="app-primary" href="/">
          Salir y borrar
        </a>
      </BottomActionArea>
    </>
  );
}
