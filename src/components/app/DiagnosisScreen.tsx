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
import { Report } from './Report';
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

const futurePreview = () =>
  import.meta.env.PUBLIC_READINESS_PREVIEW === 'true' ||
  (window as { enclaroReadinessPreview?: boolean }).enclaroReadinessPreview ===
    true;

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
  if (v.audience === 'shared') return 'Para compartir';
  return v.perspective === 'individual' ? 'Tú' : 'Tu hogar';
}

const about = (step: Step) =>
  step.instance.label && step.instance.label !== 'Tú'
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
      ? 'Tu diagnóstico'
      : safe
        ? 'Diagnóstico del hogar'
        : 'Diagnóstico de tu hogar';

  const FuturePlanningSection =
    import.meta.env.DEV && futurePreview() ? FuturePlanning : null;
  const showFuture =
    import.meta.env.DEV && page === 'future' && FuturePlanningSection !== null;
  const planOpen = page === 'plan' || page === 'future';
  const section = page === 'future' ? 'plan' : page;
  const plan = planOpen
    ? planImprovement({ ...input, diagnosis }).views.find(
        (p) => `${p.audience}-${p.perspective}` === viewId(view),
      )
    : undefined;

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
          <div className="report-switch" role="group" aria-label="Qué ver">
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
        <nav className="report-nav" aria-label="Secciones del informe">
          {pages.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-current={section === id ? 'page' : undefined}
              onClick={() => open(id)}
            >
              {label}
              {/* Short enough for one row; the full name is still read. */}
              {id === 'plan' && <span className="app-sr-only"> de mejora</span>}
            </button>
          ))}
        </nav>
        {several && (
          <p className="report-privacy">
            {safe
              ? 'Esta vista no muestra tus respuestas. Quien use este dispositivo puede cambiar de pestaña y verlas.'
              : 'Si otras personas usan o miran este dispositivo, podrían ver lo que hay en pantalla.'}
          </p>
        )}
        <h1 ref={heading} tabIndex={-1}>
          {section !== 'plan' && (
            <span className="report-kicker">
              {!safe && name ? `${name}, ${greeting(whose)}` : whose}
            </span>
          )}
          {import.meta.env.DEV && showFuture
            ? 'Planificación y futuro financiero'
            : section === 'plan'
              ? 'Tu plan de mejora financiera'
              : section === 'answers'
                ? 'Revisar y completar'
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
                <h2 id="future-entry">Planificación y futuro financiero</h2>
                <p>
                  Opcional y educativo. Lo primero sigue siendo tu plan de
                  mejora.
                </p>
                <button
                  type="button"
                  className="app-link"
                  onClick={() => open('future')}
                >
                  Abrir esta sección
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
                Para completar o cambiar respuestas, vuelve a «Tú».
              </p>
            )}
            <button
              type="button"
              className="app-secondary"
              onClick={onOverview}
            >
              Ver resumen provisional
            </button>
          </>
        ) : (
          <>
            {view.situation.statements
              .filter((s) => s.role !== 'missing' && !repeated(view, s))
              .map((s) => (
                <p key={s.text}>{s.text}</p>
              ))}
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
            Salir y borrar
          </a>
        </div>
      </main>
    </>
  );
}

const pages = [
  ['diagnosis', 'Diagnóstico'],
  ['plan', 'Plan'],
  ['answers', 'Respuestas'],
] as const;

/** «Tu diagnóstico» and «Diagnóstico de tu hogar» take different articles. */
const greeting = (title: string) =>
  title.startsWith('Tu ')
    ? `este es t${title.slice(1)}`
    : `este es el d${title.slice(1)}`;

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
  const limits = [
    ...new Set(
      view.dimensions.flatMap((d) =>
        d.blockers
          .filter((b) => b.reason === 'no_rule' || b.reason === 'private')
          .map((b) => `${d.label}: ${b.text}`),
      ),
    ),
  ];
  return (
    <section aria-labelledby="report-limits">
      <h2 id="report-limits">Lo que falta y hasta dónde fiarse</h2>
      {view.missing.length === 0 && (
        <p>No falta ningún dato que cambie las áreas revisadas.</p>
      )}
      {view.missing.length + limits.length > 0 && (
        <details>
          <summary>
            Qué no se ha podido valorar ({view.missing.length + limits.length})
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

      {gaps.length > 0 && (
        <section>
          <h2>Información importante que falta</h2>
          <details>
            <summary>Completar datos ({gaps.length})</summary>
            <ul className="app-list app-plain">
              {gaps.map((gap) => (
                <li key={gap.stepId}>
                  <p>{gap.text}</p>
                  <p className="app-muted">{gap.impact}</p>
                  {button(gap.stepId, 'Completar', gap.text)}
                </li>
              ))}
            </ul>
          </details>
          <p className="app-muted">
            No tienes que dar lo que no sepas o no quieras contar.
          </p>
        </section>
      )}

      {extra.length > 0 && (
        <section>
          <h2>Preguntas opcionales</h2>
          <p className="app-muted">
            No cambian las cifras. Añaden contexto sobre hábitos, apoyos y en
            qué se va el gasto.
          </p>
          {button(extra[0]!.id, 'Responder', 'preguntas opcionales')}
        </section>
      )}

      <section>
        <h2>Tus respuestas</h2>
        <p className="app-muted">
          Al cambiar una, se vuelve a calcular todo. {tally}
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
                  Son respuestas personales. En un dispositivo compartido, otra
                  persona podría verlas.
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
    </>
  );
}
