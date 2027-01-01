import { localised, msg, t } from '../../lib/i18n';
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

const readinessText: Record<ReadinessState, string> = localised({
  stabilise: msg('future_planning.hay_algo_serio_que_conviene'),
  insufficient: msg('future_planning.faltan_datos_para_valorarlo'),
  protect: msg('future_planning.conviene_reforzar_la_proteccion_antes'),
  foundations: msg('future_planning.no_se_ve_un_motivo'),
});

const capacityLabels: Record<CapacityValue, string> = localised({
  limited: msg('future_planning.limitada'),
  conditioned: msg('future_planning.condicionada'),
  none_observed: msg('future_planning.sin_limitaciones_observadas'),
  not_assessable: msg('future_planning.no_se_puede_valorar'),
});

const capacityText: Record<CapacityValue, string> = localised({
  limited: msg('future_planning.hoy_hay_poco_margen_para'),
  conditioned: msg('future_planning.hay_factores_que_reducen_el'),
  none_observed: msg('future_planning.con_lo_que_has_contado'),
  not_assessable: msg('future_planning.faltan_datos_o_respuestas_para'),
});

const NOT_HERE = () => t('future_planning.es_de_cada_persona_no');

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
          {t('future_planning.opcional_no_cambia_tu_diagnostico')}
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
            {t('future_planning.borrar_estas_respuestas')}
          </button>
        )}
      </details>
    );
  };

  /** One's own part: absent, opened on purpose, or simply there. */
  const mine = (content: ReactNode) => {
    if (!personal) return <p className="app-muted">{NOT_HERE()}</p>;
    if (!several) return content;
    return (
      <details>
        <summary>{t('future_planning.ver_lo_que_es_solo')}</summary>
        <p className="app-muted">
          {t('future_planning.en_un_dispositivo_compartido_otra')}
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
            ? t('future_planning.con_las_cifras_no_se')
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
        {t('future_planning.cuatro_cosas_distintas_que_no')}
      </p>

      <section aria-labelledby="future-readiness">
        <h2 id="future-readiness">
          {t('future_planning.preparacion_financiera')}
        </h2>
        <p className="future-state">{label}</p>
        <p>{readinessText[state]}</p>
        <Basis reasons={reasons} missing={missing} />
      </section>

      <section aria-labelledby="future-capacity">
        <h2 id="future-capacity">
          {t('future_planning.capacidad_de_asumir_perdidas')}
        </h2>
        {(!personal || several) && capacity(own.capacity, true)}
        {personal &&
          mine(
            <>
              {capacity(result.personal.capacity, false)}
              {ask('capacity', t('future_planning.plazo_y_efecto_de_una'))}
            </>,
          )}
      </section>

      <section aria-labelledby="future-tolerance">
        <h2 id="future-tolerance">
          {t('future_planning.tolerancia_al_riesgo')}
        </h2>
        <p>{t('future_planning.como_dices_que_reaccionarias_no')}</p>
        {mine(
          <>
            {tolerance ? (
              <>
                <p>
                  {t('future_planning.has_respondido')}{' '}
                  <strong>
                    {tolerance.answers
                      .map((a) => `«${a.answer}»`)
                      .join(t('future_planning.y'))}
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
              <p className="app-muted">{t('future_planning.sin_responder')}</p>
            )}
            {ask('tolerance', t('future_planning.dos_situaciones_de_ejemplo'))}
          </>,
        )}
      </section>

      <section aria-labelledby="future-knowledge">
        <h2 id="future-knowledge">
          {t('future_planning.conocimientos_financieros')}
        </h2>
        <p>{t('future_planning.para_saber_que_conviene_repasar')}</p>
        {mine(
          <>
            {clarify.length > 0 ? (
              <>
                <p>{t('future_planning.conviene_repasar')}</p>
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
                  ? t('future_planning.no_hay_nada_senalado_para')
                  : t('future_planning.sin_responder')}
              </p>
            )}
            {ask('knowledge', t('future_planning.seis_preguntas_cortas'))}
          </>,
        )}
      </section>

      <section aria-labelledby="future-learn">
        <h2 id="future-learn">{t('future_planning.para_aprender')}</h2>
        <p className="app-muted">
          {t('future_planning.el_mismo_contenido_para_todo')}
        </p>
        {publicPathways().map((topic) => (
          <details key={topic.id} data-topic={topic.id}>
            <summary>{topic.title}</summary>
            {topic.explains && <p>{topic.explains}</p>}
            {topic.concepts.map((c) => {
              const e = explanations.find((x) => x.concept === c);
              return e && <p key={c}>{e.text}</p>;
            })}
            <p>
              <strong>{t('future_planning.ten_en_cuenta')}</strong>{' '}
              {topic.limit}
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
      <summary>{t('future_planning.en_que_se_basa')}</summary>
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
              <span className="app-sr-only">
                {t('future_planning.se_abre_en_otra_pestana')}
              </span>
            </a>
          </li>
        ))}
    </ul>
  );
}
