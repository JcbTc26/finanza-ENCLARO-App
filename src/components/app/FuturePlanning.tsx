import type { ReactNode } from 'react';
import type { View } from '../../lib/diagnosis/types';
import type { PlanInput } from '../../lib/plan/types';
import { assessReadiness } from '../../lib/readiness/assess';
import {
  publicExplanations,
  publicPathways,
  sources,
} from '../../lib/readiness/content';
import type {
  Capacity,
  CapacityValue,
  Factor,
  OptionalAnswers,
  Question,
  ReadinessState,
  SourceId,
} from '../../lib/readiness/types';
import './future.css';

/*
 * P07.3: development preview only (see DiagnosisScreen). It only words what the
 * P07.2 engine returns; four descriptions that are never added together.
 */

export interface FutureProps {
  input: PlanInput;
  view: View;
  answers: OptionalAnswers;
  onAnswers: (answers: OptionalAnswers) => void;
  /** False where the respondent's own answers do not belong. */
  personal: boolean;
  /** More than one adult: one's own part is opened on purpose. */
  several: boolean;
}

const readinessText: Record<ReadinessState, string> = {
  stabilise:
    'Hay algo serio que conviene resolver antes de pensar en el largo plazo.',
  insufficient: 'Faltan datos para valorarlo.',
  protect: 'Conviene reforzar la protección antes de asumir riesgos.',
  foundations:
    'No se ve un motivo para estabilizar o proteger antes. No es una señal para invertir.',
};

const capacityLabels: Record<CapacityValue, string> = {
  limited: 'Limitada',
  conditioned: 'Condicionada',
  none_observed: 'Sin limitaciones observadas',
  not_assessable: 'No se puede valorar',
};

const capacityText: Record<CapacityValue, string> = {
  limited: 'Hoy hay poco margen para soportar que un dinero pierda valor.',
  conditioned: 'Hay factores que reducen el margen para soportar una bajada.',
  none_observed: 'Con lo que has contado no se ven límites.',
  not_assessable: 'Faltan datos o respuestas para describirla.',
};

const NOT_HERE = 'Es de cada persona: no se muestra en esta vista.';

export default function FuturePlanning(props: FutureProps) {
  const { input, view, answers, onAnswers, personal, several } = props;
  const result = assessReadiness(input, answers);
  const own = result.views.find(
    (v) => v.audience === view.audience && v.perspective === view.perspective,
  )!;
  const explanations = publicExplanations();
  const { state, label, reasons, missing } = own.readiness;

  const answer = (question: Question, id: string) =>
    onAnswers({ ...answers, [question.id]: id });

  const ask = (group: Question['group'], summary: string) => {
    const list = result.questions.filter((q) => q.group === group);
    if (!list.length) return null;
    const given = list.some((q) => answers[q.id]);
    return (
      <details className="future-ask">
        <summary>{summary}</summary>
        <p className="app-muted">
          Opcional. No cambia tu diagnóstico ni tu plan, y no se guarda.
        </p>
        {list.map((q) => {
          const note =
            answers[q.id] &&
            explanations.find((e) => e.concept === q.concept)?.text;
          return (
            <fieldset key={q.id} data-question={q.id}>
              <legend>{q.text}</legend>
              <div className="app-options" data-stacked>
                {q.options.map((o) => (
                  <label className="app-option" key={o.id}>
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === o.id}
                      onChange={() => answer(q, o.id)}
                    />
                    <span>{o.label}</span>
                  </label>
                ))}
              </div>
              <p className="future-note" aria-live="polite">
                {note}
              </p>
            </fieldset>
          );
        })}
        {given && (
          <button
            type="button"
            className="app-link"
            onClick={() => {
              const rest = { ...answers };
              for (const q of list) delete rest[q.id];
              onAnswers(rest);
            }}
          >
            Borrar estas respuestas
          </button>
        )}
      </details>
    );
  };

  /** One's own part: absent, opened on purpose, or simply there. */
  const mine = (content: ReactNode) => {
    if (!personal) return <p className="app-muted">{NOT_HERE}</p>;
    if (!several) return content;
    return (
      <details>
        <summary>Ver lo que es solo sobre ti</summary>
        <p className="app-muted">
          En un dispositivo compartido, otra persona podría verlo.
        </p>
        {content}
      </details>
    );
  };

  const capacity = (value: Capacity, onlyFigures: boolean) => {
    // Readiness reasons are already listed above.
    const shown = value.limitations.filter(
      (f) => !reasons.some((r) => r.code === f.code),
    );
    const waiting =
      onlyFigures && value.value === 'not_assessable' && !value.missing.length;
    return (
      <>
        <p className="future-state">{capacityLabels[value.value]}</p>
        <p>
          {waiting
            ? 'Con las cifras no se ven límites. Falta saber el plazo y qué supondría una bajada, que son de cada persona.'
            : capacityText[value.value]}
        </p>
        <Basis reasons={shown} missing={value.missing} />
        <p className="app-muted">{value.note}</p>
      </>
    );
  };

  const { tolerance, clarify } = result.personal;
  const answeredKnowledge = result.questions.some(
    (q) => q.group === 'knowledge' && answers[q.id],
  );

  return (
    <div className="future">
      <p className="app-muted">
        Cuatro cosas distintas, que no se suman. Es información educativa, no
        asesoramiento.
      </p>

      <section aria-labelledby="future-readiness">
        <h2 id="future-readiness">Preparación financiera</h2>
        <p className="future-state">{label}</p>
        <p>{readinessText[state]}</p>
        <Basis reasons={reasons} missing={missing} />
      </section>

      <section aria-labelledby="future-capacity">
        <h2 id="future-capacity">Capacidad de asumir pérdidas</h2>
        {(!personal || several) && capacity(own.capacity, true)}
        {personal &&
          mine(
            <>
              {capacity(result.personal.capacity, false)}
              {ask('capacity', 'Plazo y efecto de una bajada')}
            </>,
          )}
      </section>

      <section aria-labelledby="future-tolerance">
        <h2 id="future-tolerance">Tolerancia al riesgo</h2>
        <p>Cómo dices que reaccionarías. No mejora tu capacidad.</p>
        {mine(
          <>
            {tolerance ? (
              <>
                <p>
                  Has respondido:{' '}
                  <strong>
                    {tolerance.answers.map((a) => `«${a.answer}»`).join(' y ')}
                  </strong>
                  .
                </p>
                {tolerance.notes.map((n) => (
                  <p className="future-warning" key={n}>
                    {n}
                  </p>
                ))}
              </>
            ) : (
              <p className="app-muted">Sin responder.</p>
            )}
            {ask('tolerance', 'Dos situaciones de ejemplo')}
          </>,
        )}
      </section>

      <section aria-labelledby="future-knowledge">
        <h2 id="future-knowledge">Conocimientos financieros</h2>
        <p>Para saber qué conviene repasar. No hay nota.</p>
        {mine(
          <>
            {clarify.length > 0 ? (
              <>
                <p>Conviene repasar:</p>
                <ul>
                  {clarify.map((c) => (
                    <li key={c.question}>
                      <strong>
                        {
                          explanations.find((e) => e.concept === c.concept)
                            ?.title
                        }
                        .
                      </strong>{' '}
                      {explanations.find((e) => e.concept === c.concept)?.text}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="app-muted">
                {answeredKnowledge
                  ? 'No hay nada señalado para repasar.'
                  : 'Sin responder.'}
              </p>
            )}
            {ask('knowledge', 'Seis preguntas cortas')}
          </>,
        )}
      </section>

      <section aria-labelledby="future-learn">
        <h2 id="future-learn">Para aprender</h2>
        <p className="app-muted">El mismo contenido para todo el mundo.</p>
        {publicPathways().map((topic) => (
          <details key={topic.id} data-topic={topic.id}>
            <summary>{topic.title}</summary>
            {topic.explains && <p>{topic.explains}</p>}
            {topic.concepts.map((c) => {
              const e = explanations.find((x) => x.concept === c);
              return e && <p key={c}>{e.text}</p>;
            })}
            <p>
              <strong>Ten en cuenta:</strong> {topic.limit}
            </p>
            <Sources ids={topic.sources} />
          </details>
        ))}
      </section>
    </div>
  );
}

function Basis({ reasons, missing }: { reasons: Factor[]; missing: Factor[] }) {
  if (!reasons.length && !missing.length) return null;
  return (
    <details>
      <summary>En qué se basa</summary>
      {reasons.length > 0 && (
        <ul>
          {reasons.map((f) => (
            <li key={f.code}>
              {f.text}
              {f.evidence?.map((e) => (
                <span className="future-evidence" key={e.label}>
                  {e.label}: {e.value}
                </span>
              ))}
            </li>
          ))}
        </ul>
      )}
      {missing.length > 0 && (
        <ul>
          {missing.map((f) => (
            <li key={f.code}>{f.text}</li>
          ))}
        </ul>
      )}
    </details>
  );
}

function Sources({ ids }: { ids: SourceId[] }) {
  return (
    <ul className="future-sources">
      {sources
        .filter((s) => ids.includes(s.id))
        .map((s) => (
          <li key={s.id}>
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              {s.title}
              <span className="app-sr-only"> (se abre en otra pestaña)</span>
            </a>
          </li>
        ))}
    </ul>
  );
}
