import { localised, msg, t } from '../../lib/i18n';
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { detect } from '../../lib/detection/detect';
import { diagnose } from '../../lib/diagnosis/diagnose';
import type { Statement, View } from '../../lib/diagnosis/types';
import { planImprovement } from '../../lib/plan/plan';
import type { OptionalAnswers } from '../../lib/readiness/types';
import { calculate } from '../../lib/questionnaire/calculations';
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
import { PlanReport } from './PlanReport';
import { PrintReport } from './PrintReport';
import { limitTexts, Report } from './Report';
import { shared } from './shared';
import { Unresolved } from './Unresolved';

// The build replaces DEV with false: neither the panel nor the score ships.
const ScorePanel = import.meta.env.DEV
  ? lazy(() => import('./ScorePanel'))
  : null;

// P07.3 waits for legal and financial review: development only, too.
const FuturePlanning = import.meta.env.DEV
  ? lazy(() => import('./FuturePlanning'))
  : null;

/**
 * Both previews need a development build and an explicit switch. The switch
 * alone does nothing in a published build, where the code is not bundled.
 */
const futurePreview = () =>
  import.meta.env.PUBLIC_READINESS_PREVIEW === 'true' ||
  (window as { enclaroReadinessPreview?: boolean }).enclaroReadinessPreview ===
    true;

// FM-02: replaced with false in public builds (astro.config.mjs).
const ImportAssessment = __MANAGER__
  ? lazy(() => import('../manager/ImportAssessment'))
  : null;

export type ReportPage = 'diagnosis' | 'plan' | 'answers' | 'future';

/** Even in development the unapproved score has to be asked for. */
const scorePreview = () =>
  import.meta.env.PUBLIC_SCORE_PREVIEW === 'true' ||
  (window as { enclaroScorePreview?: boolean }).enclaroScorePreview === true;

interface Props {
  questionnaire: Questionnaire;
  /** Optional first name, only for one's own views. */
  name: string;
  heading: RefObject<HTMLHeadingElement | null>;
  /** Held above, so editing an answer returns to the same screen. */
  page: ReportPage;
  onPage: (page: ReportPage) => void;
  /** Optional P07.3 answers: memory only, and never part of the assessment. */
  future: OptionalAnswers;
  onFuture: (answers: OptionalAnswers) => void;
  onOpen: (stepId: string) => void;
  onOverview: () => void;
}

/** `AAAA-MM` of today: the domain never reads the clock itself. */
function month() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

const viewId = (v: View) => `${v.audience}-${v.perspective}`;

function viewName(v: View) {
  if (v.audience === 'shared') return t('diagnosis_screen.para_compartir');
  return v.perspective === 'individual'
    ? t('diagnosis_screen.tu')
    : t('diagnosis_screen.tu_hogar');
}

const about = (step: Step) =>
  step.instance.label && step.instance.label !== t('diagnosis_screen.tu')
    ? `${step.instance.label}: ${step.text}`
    : step.text;

export function DiagnosisScreen(props: Props) {
  const { questionnaire, name, heading, onOpen, onOverview } = props;
  const { page, onPage, future, onFuture } = props;
  // Recalculated from the answers on every change; nothing is cached.
  const input = {
    questionnaire,
    calculation: calculate(questionnaire.facts),
    findings: detect(questionnaire),
  };
  const diagnosis = diagnose({ ...input, asOf: month() });
  const { views } = diagnosis;
  const [chosen, setChosen] = useState(viewId(views[0]!));
  const view = views.find((v) => viewId(v) === chosen) ?? views[0]!;
  const { mode } = questionnaire.facts;
  const several = shared(questionnaire);
  // Nothing of one's own goes into the view meant to be shown to others.
  const safe = mode === 'combined' && view.audience === 'shared';
  // Answers include personal ones: they stay in one's own view.
  const answering = mode !== 'combined' || view === views[0];
  const whose =
    mode === 'personal' || view.perspective === 'individual'
      ? t('diagnosis_screen.tu_diagnostico')
      : safe
        ? t('diagnosis_screen.diagnostico_del_hogar')
        : t('diagnosis_screen.diagnostico_de_tu_hogar');

  const FuturePlanningSection =
    import.meta.env.DEV && futurePreview() ? FuturePlanning : null;
  const showFuture =
    import.meta.env.DEV && page === 'future' && FuturePlanningSection !== null;
  const planOpen = page === 'plan' || page === 'future';
  const section = page === 'future' ? 'plan' : page;
  // REPORT-01: the view a download was asked for, and how many times. Another
  // view starts unprinted, so one view's document never stays behind another.
  const [print, setPrint] = useState({ view: '', request: 0 });
  const printing = section === 'diagnosis' && print.view === viewId(view);
  const planned =
    planOpen || printing
      ? planImprovement({ ...input, diagnosis }).views.find(
          (p) => `${p.audience}-${p.perspective}` === viewId(view),
        )
      : undefined;
  const plan = planOpen ? planned : undefined;

  // Moving between diagnosis and plan starts at the top, on the title.
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    window.scrollTo(0, 0);
    heading.current?.focus();
  }, [page, heading]);
  const open = (next: ReportPage) => {
    moved.current = true;
    onPage(next);
  };

  return (
    <>
      <main className="app-main report">
        {views.length > 1 && (
          <div
            className="report-switch"
            role="group"
            aria-label={t('diagnosis_screen.que_ver')}
          >
            {views.map((v) => (
              <button
                key={viewId(v)}
                type="button"
                aria-pressed={v === view}
                onClick={() => setChosen(viewId(v))}
              >
                {viewName(v)}
              </button>
            ))}
          </div>
        )}
        <nav
          className="report-nav"
          aria-label={t('diagnosis_screen.secciones_del_informe')}
        >
          {pages.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-current={section === id ? 'page' : undefined}
              onClick={() => open(id)}
            >
              {label}
              {/* Short enough for one row; the full name is still read. */}
              {id === 'plan' && (
                <span className="app-sr-only">
                  {t('diagnosis_screen.de_mejora')}
                </span>
              )}
            </button>
          ))}
        </nav>
        {several && (
          <p className="report-privacy">
            {safe
              ? t('diagnosis_screen.esta_vista_no_muestra_tus')
              : t('diagnosis_screen.si_otras_personas_usan_o')}
          </p>
        )}
        <h1 ref={heading} tabIndex={-1}>
          {section !== 'plan' && (
            <span className="report-kicker">
              {!safe && name ? `${name}, ${greeting(whose)}` : whose}
            </span>
          )}
          {import.meta.env.DEV && showFuture
            ? t('diagnosis_screen.planificacion_y_futuro_financiero')
            : section === 'plan'
              ? t('diagnosis_screen.tu_plan_de_mejora_financiera')
              : section === 'answers'
                ? t('diagnosis_screen.revisar_y_completar')
                : view.situation.headline}
        </h1>
        {import.meta.env.DEV && showFuture && FuturePlanningSection ? (
          <Suspense fallback={null}>
            <FuturePlanningSection
              key={viewId(view)}
              input={{ ...input, diagnosis }}
              view={view}
              answers={future}
              onAnswers={onFuture}
              personal={answering}
              several={several}
            />
          </Suspense>
        ) : plan ? (
          <>
            {/* A fresh tree per view: simulations do not carry over. */}
            <PlanReport
              key={viewId(view)}
              plan={plan}
              view={view}
              hide={several}
            />
            {import.meta.env.DEV && FuturePlanningSection && (
              <section aria-labelledby="future-entry">
                <h2 id="future-entry">
                  {t('diagnosis_screen.planificacion_y_futuro_financiero')}
                </h2>
                <p>{t('diagnosis_screen.opcional_y_educativo_lo_primero')}</p>
                <button
                  type="button"
                  className="app-link"
                  onClick={() => open('future')}
                >
                  {t('diagnosis_screen.abrir_esta_seccion')}
                </button>
              </section>
            )}
          </>
        ) : section === 'answers' ? (
          <>
            {answering ? (
              <Answers questionnaire={questionnaire} onOpen={onOpen} />
            ) : (
              <p className="app-muted">
                {t('diagnosis_screen.para_completar_o_cambiar_respuestas')}
              </p>
            )}
            <button
              type="button"
              className="app-secondary"
              onClick={onOverview}
            >
              {t('diagnosis_screen.ver_resumen_provisional')}
            </button>
          </>
        ) : (
          <>
            {view.situation.statements
              .filter((s) => s.role !== 'missing' && !repeated(view, s))
              .map((s) => (
                <p key={s.text}>{s.text}</p>
              ))}
            <div className="report-download">
              <button
                type="button"
                className="app-secondary"
                onClick={() =>
                  setPrint((p) => ({
                    view: viewId(view),
                    request: p.request + 1,
                  }))
                }
              >
                {t('pdf.download')}
              </button>
              <p className="app-muted">
                {t('pdf.sensitive')} {t('pdf.how')}
              </p>
            </div>
            {printing && planned && (
              <PrintReport
                view={view}
                plan={planned}
                calculation={input.calculation}
                title={whose}
                name={safe ? '' : name}
                hide={several}
                contradictions={
                  safe ? [] : questionnaire.unresolved.map((u) => u.message)
                }
                request={print.request}
              />
            )}
            {ImportAssessment && !safe && (
              <Suspense fallback={null}>
                <ImportAssessment
                  key={viewId(view)}
                  facts={questionnaire.facts}
                  perspective={view.perspective}
                />
              </Suspense>
            )}
            {!safe && (
              <Unresolved questionnaire={questionnaire} onOpen={onOpen} />
            )}

            {ScorePanel && scorePreview() && (
              <Suspense fallback={null}>
                <ScorePanel
                  key={viewId(view)}
                  {...input}
                  perspective={view.perspective}
                  onPlan={() => open('plan')}
                />
              </Suspense>
            )}

            {/* A fresh tree per view: nothing opened carries over. */}
            <Report key={viewId(view)} view={view} hide={several} />

            <Limits view={view} />
          </>
        )}
        {/* At the end, not pinned: a long reading needs the whole screen. */}
        <div className="report-actions">
          <a className="app-secondary" href="/">
            {t('diagnosis_screen.salir_y_borrar')}
          </a>
        </div>
      </main>
    </>
  );
}

const pages = localised([
  ['diagnosis', msg('diagnosis_screen.diagnostico')],
  ['plan', msg('diagnosis_screen.plan')],
  ['answers', msg('diagnosis_screen.respuestas')],
] as const);

/** «Tu diagnóstico» and «Diagnóstico de tu hogar» take different articles. */
const greeting = (title: string) =>
  t(
    title === t('diagnosis_screen.tu_diagnostico')
      ? 'diagnosis_screen.este_es_t'
      : 'diagnosis_screen.este_es_el_d',
    title.charAt(0).toLowerCase() + title.slice(1),
  );

/** Margin and coverage are already shown as figures right below. */
function repeated(view: View, statement: Statement) {
  const shown = (id: string) => view.figures.find((f) => f.id === id);
  return statement.refs.some(
    (ref) =>
      (ref.endsWith('.cashFlow') && Boolean(shown('monthly_margin')?.amount)) ||
      (ref.endsWith('.essentialAndDebtCoverage') &&
        Boolean(shown('emergency_coverage')?.months)),
  );
}

function Limits({ view }: { view: View }) {
  const limits = limitTexts(view);
  return (
    <section aria-labelledby="report-limits">
      <h2 id="report-limits">{t('diagnosis_screen.lo_que_falta_y_hasta')}</h2>
      {view.missing.length === 0 && (
        <p>{t('diagnosis_screen.no_falta_ningun_dato_que')}</p>
      )}
      {view.missing.length + limits.length > 0 && (
        <details>
          <summary>
            {t('diagnosis_screen.que_no_se_ha_podido')}
            {view.missing.length + limits.length})
          </summary>
          <ul>
            {view.missing.map((s) => (
              <li key={s.text}>{s.text}</li>
            ))}
            {limits.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </details>
      )}
      {view.notices.map((n) => (
        <p className="app-muted" key={n}>
          {n}
        </p>
      ))}
    </section>
  );
}

/** Missing data, pending questions and every answer, all editable. */
function Answers({
  questionnaire,
  onOpen,
}: {
  questionnaire: Questionnaire;
  onOpen: (stepId: string) => void;
}) {
  const { steps, active } = questionnaire;
  const { gaps, counts } = completeness(questionnaire);
  const pending = steps.filter(
    (s) => s.tier !== 'extra' && s.question.required && !active[s.id],
  );
  const extra = steps.filter((s) => s.tier === 'extra' && !active[s.id]);
  // Zero counts say nothing, so they are left out.
  const tally = [
    [t('diagnosis_screen.respondidas'), counts.known],
    [t('diagnosis_screen.no_lo_se'), counts.unknown],
    [t('diagnosis_screen.prefiero_no_responder'), counts.declined],
    [t('diagnosis_screen.no_me_corresponde'), counts.not_applicable],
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
      {pending.length > 0 && (
        <section>
          <h2>{t('diagnosis_screen.preguntas_pendientes')}</h2>
          <ul className="app-list app-plain">
            {pending.map((step) => (
              <li key={step.id}>
                <p>{about(step)}</p>
                {button(step.id, t('diagnosis_screen.responder'), about(step))}
              </li>
            ))}
          </ul>
        </section>
      )}

      {gaps.length > 0 && (
        <section>
          <h2>{t('diagnosis_screen.informacion_importante_que_falta')}</h2>
          <details>
            <summary>
              {t('diagnosis_screen.completar_datos')}
              {gaps.length})
            </summary>
            <ul className="app-list app-plain">
              {gaps.map((gap) => (
                <li key={gap.stepId}>
                  <p>{gap.text}</p>
                  <p className="app-muted">{gap.impact}</p>
                  {button(
                    gap.stepId,
                    t('diagnosis_screen.completar'),
                    gap.text,
                  )}
                </li>
              ))}
            </ul>
          </details>
          <p className="app-muted">
            {t('diagnosis_screen.no_tienes_que_dar_lo')}
          </p>
        </section>
      )}

      {extra.length > 0 && (
        <section>
          <h2>{t('diagnosis_screen.preguntas_opcionales')}</h2>
          <p className="app-muted">
            {t('diagnosis_screen.no_cambian_las_cifras_anaden')}
          </p>
          {button(
            extra[0]!.id,
            t('diagnosis_screen.responder'),
            t('diagnosis_screen.preguntas_opcionales_2'),
          )}
        </section>
      )}

      <section>
        <h2>{t('diagnosis_screen.tus_respuestas')}</h2>
        <p className="app-muted">
          {t('diagnosis_screen.al_cambiar_una_se_vuelve')}
          {tally}
        </p>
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
                  {t('diagnosis_screen.son_respuestas_personales_en_un')}
                </p>
              )}
              <ul className="app-list app-plain">
                {list.map((step) => (
                  <li key={step.id} data-answer={step.id}>
                    <p className="app-muted">{about(step)}</p>
                    <p>
                      <strong>{describeAnswer(step, active[step.id])}</strong>
                    </p>
                    {button(
                      step.id,
                      t('diagnosis_screen.cambiar'),
                      about(step),
                    )}
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </section>
    </>
  );
}
