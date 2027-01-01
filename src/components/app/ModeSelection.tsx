import { useEffect, useState, type SyntheticEvent } from 'react';
import {
  assessmentModes,
  isAssessmentMode,
  modeDefinitions,
  type AssessmentMode,
  type Perspective,
} from '../../lib/assessment';
import {
  buildQuestionnaire,
  nextScreenId,
  OVERVIEW,
  SUMMARY,
  toScreens,
  type Questionnaire,
  type Screen,
} from '../../lib/questionnaire/engine';
import { buildOverview } from '../../lib/questionnaire/overview';
import { groupOf } from '../../lib/questionnaire/layout';
import {
  sections,
  type Answers,
  type RawValue,
  type Tier,
} from '../../lib/questionnaire/types';
import type { Answer } from '../../lib/assessment';
import { firstNameSchema } from '../../lib/name';
import { AppHeader } from './AppHeader';
import { BottomActionArea } from './BottomActionArea';
import { GroupScreen } from './GroupScreen';
import { OverviewScreen } from './OverviewScreen';
import { PrimaryAction } from './PrimaryAction';
import { ProgressIndicator } from './ProgressIndicator';
import { QuestionScreen } from './QuestionScreen';
import { DiagnosisScreen, type ReportPage } from './DiagnosisScreen';
import type { OptionalAnswers } from '../../lib/readiness/types';
import { topicIntros } from './topics';
import { SelectionCard } from './SelectionCard';
import { useStepHistory } from './useStepHistory';

interface Session {
  answers: Answers;
  /** Steps already submitted, including optional ones left blank. */
  seen: ReadonlySet<string>;
}
interface Visit {
  id: string;
  /** Reached from a correction: skip what was already seen. */
  editing: boolean;
}
const emptySession: Session = { answers: {}, seen: new Set() };

const stages: Record<Tier, string> = {
  essential: 'Datos principales',
  detail: 'Detalle',
  extra: 'Opcionales',
};

/** Topics of the current stage. The number of questions is never promised. */
function Progress({ screens, screen }: { screens: Screen[]; screen: Screen }) {
  const { tier, question } = screen.steps[0]!;
  const topics = [
    ...new Set(
      screens
        .map((s) => s.steps[0]!)
        // Clarifications come and go: counting them would move the total.
        .filter((s) => s.tier === tier && s.question.section !== 'Q09')
        .map((s) => s.question.section),
    ),
  ].sort();
  const clarifying = question.section === 'Q09';
  const current = clarifying
    ? topics.length
    : topics.indexOf(question.section) + 1;
  const name = `${stages[tier]} · ${sections[question.section]}`;
  return (
    <ProgressIndicator
      current={current}
      total={topics.length}
      segments
      label={clarifying ? name : `${name} (${current} de ${topics.length})`}
    />
  );
}

/**
 * What changes with this screen: a new topic, perhaps after finishing one, and
 * a reason not given on the screen before.
 */
function context(screens: Screen[], screen: Screen, seen: ReadonlySet<string>) {
  const at = screens.indexOf(screen);
  const first = screen.steps[0]!;
  const before = screens[at - 1]?.steps[0];
  const opens =
    before?.question.section !== first.question.section ||
    before.tier !== first.tier;
  const done =
    opens &&
    before &&
    before.question.section !== 'Q09' &&
    screens
      .flatMap((s) => s.steps)
      .filter(
        (s) =>
          s.question.section === before.question.section &&
          s.tier === before.tier,
      )
      .every((s) => seen.has(s.id))
      ? sections[before.question.section]
      : null;
  return {
    intro: opens ? topicIntros[first.question.section] : null,
    newStage: before?.tier !== first.tier,
    done,
    newReason: opens || before?.reason !== first.reason,
  };
}

/** The monthly margin so far, only when it is complete and consistent. */
function margin(questionnaire: Questionnaire, seen: ReadonlySet<string>) {
  if (questionnaire.unresolved.length) return null;
  const { groups } = buildOverview(questionnaire, seen);
  // With two views, the household one: it is safe to have others see it.
  const value = groups.at(-1)?.figures.find((f) => f.id === 'cashFlow')?.value;
  if (!value) return null;
  const where = questionnaire.facts.mode === 'personal' ? '' : ' en casa';
  return `con lo que has contado, al mes${where} queda ${value}.`;
}

const topicLists: Record<Perspective, string> = {
  individual: 'Ingresos, gastos, deudas, ahorro y bienes.',
  household: 'Quién vive en casa, qué entra, qué sale, deudas y ahorro.',
};

const perspectiveTitles: Record<Perspective, string> = {
  individual: 'Sobre ti',
  household: 'Sobre tu hogar',
};

export function ModeSelection() {
  const { ready, index, heading, next, back } = useStepHistory();
  const [page, setPage] = useState<ReportPage>('diagnosis');
  // Optional P07.3 answers, per mode and in memory only.
  const [future, setFuture] = useState<
    Partial<Record<AssessmentMode, OptionalAnswers>>
  >({});
  // Kept in memory only, as docs/PRIVACY.md requires: a reload clears it.
  const [mode, setMode] = useState<AssessmentMode | null>(null);
  // Optional, presentation only: it never reaches the questionnaire.
  const [name, setName] = useState('');
  const chosen = index > 0 && mode ? modeDefinitions[mode] : null;
  // One session per mode, so trying another mode never discards answers.
  const [sessions, setSessions] = useState<
    Partial<Record<AssessmentMode, Session>>
  >({});
  // Step id shown at each history position from the second on.
  const [trail, setTrail] = useState<Visit[]>([]);
  const session = (mode && sessions[mode]) || emptySession;
  const questionnaire = mode ? buildQuestionnaire(mode, session.answers) : null;
  const visit = index > 1 ? trail[index - 2] : undefined;
  const started = session.seen.size > 0;
  const dirty = Object.values(sessions).some((s) => s.seen.size > 0);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function go(id: string, editing: boolean) {
    setTrail([...trail.slice(0, Math.max(0, index - 1)), { id, editing }]);
    next();
  }

  function start() {
    const steps = questionnaire?.steps ?? [];
    const unseen = (tier: Tier) =>
      steps.find((s) => s.tier === tier && !session.seen.has(s.id));
    const essential = unseen('essential');
    const detailStarted = steps.some(
      (s) => s.tier === 'detail' && session.seen.has(s.id),
    );
    go(
      essential?.id ??
        (detailStarted ? (unseen('detail')?.id ?? SUMMARY) : OVERVIEW),
      started,
    );
  }

  function answer(given: [string, Answer<RawValue> | undefined][]) {
    if (!mode || !visit) return;
    const answers = { ...session.answers };
    const seen = new Set(session.seen);
    for (const [id, value] of given) {
      if (value) answers[id] = value;
      else delete answers[id];
      seen.add(id);
    }
    setSessions({ ...sessions, [mode]: { answers, seen } });

    const after = buildQuestionnaire(mode, answers);
    const [id, value] = given[0]!;
    const reply = value?.status === 'known' ? value.value : undefined;
    const found = after.contradictions.find((c) => id === `clarify_${c.id}`);
    if (found && Array.isArray(reply) && reply[0] === 'fix') {
      go(found.fix, true);
    } else {
      const screens = toScreens(mode, after.steps);
      go(nextScreenId(screens, id, seen, visit.editing), visit.editing);
    }
  }

  /** The screen's questions as they would be with what is being typed. */
  const preview =
    (screen: Screen) => (typed: [string, Answer<RawValue> | undefined][]) => {
      if (!mode) return screen.steps;
      const answers = { ...session.answers };
      for (const [id, value] of typed) {
        if (value) answers[id] = value;
        else delete answers[id];
      }
      const { steps } = buildQuestionnaire(mode, answers);
      const shown = toScreens(mode, steps).find((s) =>
        s.steps.some((x) => x.id === screen.id),
      );
      return shown?.steps ?? screen.steps;
    };

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode) next();
  }

  if (mode && questionnaire && visit) {
    const screens = toScreens(mode, questionnaire.steps);
    const screen = screens.find((s) => s.steps.some((x) => x.id === visit.id));
    const step = screen?.steps[0];
    const around = screen ? context(screens, screen, session.seen) : null;
    const early = margin(questionnaire, session.seen);
    return (
      <div className="app-screen">
        <AppHeader exitHref="/" onBack={back} />
        {screen && step ? (
          <>
            <div className="app-stage">
              <Progress screens={screens} screen={screen} />
              {around?.intro && (
                <div className="app-topic" id="topic-intro">
                  {around.done && (
                    <p className="app-topic__done">{around.done}: hecho.</p>
                  )}
                  <p>{around.intro}</p>
                  {step.question.section === 'Q05' && early && (
                    <p>
                      <strong>Adelanto:</strong> {early}
                    </p>
                  )}
                  {around.newStage && (
                    <p className="app-topic__note">
                      Si cierras o recargas la página, pierdes las respuestas.
                    </p>
                  )}
                </div>
              )}
            </div>
            {groupOf(step.question, mode) ? (
              <GroupScreen
                key={`${index}:${screen.id}`}
                screen={screen}
                preview={preview(screen)}
                answers={session.answers}
                heading={heading}
                showReason={around!.newReason}
                onSubmit={answer}
              />
            ) : (
              <QuestionScreen
                key={`${index}:${step.id}`}
                step={step}
                answer={session.answers[step.id]}
                contradictions={questionnaire.contradictions}
                heading={heading}
                showReason={around!.newReason}
                onSubmit={(given) => answer([[step.id, given]])}
              />
            )}
          </>
        ) : visit.id === OVERVIEW ? (
          <OverviewScreen
            questionnaire={questionnaire}
            seen={session.seen}
            heading={heading}
            onOpen={(id) => go(id, true)}
            onContinue={(id) => go(id, false)}
            onReview={() => go(SUMMARY, false)}
          />
        ) : (
          <DiagnosisScreen
            questionnaire={questionnaire}
            page={page}
            onPage={setPage}
            future={future[mode] ?? {}}
            onFuture={(answers) => setFuture({ ...future, [mode]: answers })}
            name={firstNameSchema.safeParse(name).data ?? ''}
            heading={heading}
            onOpen={(id) => go(id, true)}
            onOverview={() => go(OVERVIEW, true)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="app-screen app-screen--modes">
      <AppHeader exitHref="/" onBack={chosen ? back : undefined} />
      <p className="app-notice">
        Si cierras o recargas la página, pierdes las respuestas.
      </p>
      {chosen ? (
        <>
          <main className="app-main">
            <h1 ref={heading} tabIndex={-1}>
              {chosen.title}
            </h1>
            <p>La evaluación tiene tres partes:</p>
            <ol className="app-steps">
              <li>Datos principales.</li>
              <li>Un resumen provisional.</li>
              <li>Información adicional, si hace falta.</li>
            </ol>
            <p>
              Si no sabes un dato o prefieres no darlo, puedes decirlo. Ayuda
              tener a mano una nómina o el extracto del banco.
            </p>
            <div className="app-field">
              <label htmlFor="first-name">Tu nombre (opcional)</label>
              <p id="first-name-help" className="app-muted">
                Solo sirve para dirigirnos a ti. No se guarda ni se envía.
              </p>
              <input
                id="first-name"
                aria-describedby="first-name-help"
                type="text"
                autoComplete="off"
                maxLength={40}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            {chosen.perspectives.map((perspective) => (
              <section key={perspective}>
                <h2>{perspectiveTitles[perspective]}</h2>
                <p>{topicLists[perspective]}</p>
              </section>
            ))}
            {chosen.crossAnalyses.length > 0 && (
              <section>
                <h2>Comparación</h2>
                <p>Tus cifras frente a las del hogar.</p>
              </section>
            )}
          </main>
          <BottomActionArea>
            <PrimaryAction type="button" onClick={start}>
              {started ? 'Continuar cuestionario' : 'Empezar cuestionario'}
            </PrimaryAction>
            <a className="app-secondary" href="/">
              Volver a la portada
            </a>
          </BottomActionArea>
        </>
      ) : (
        <form className="app-form" onSubmit={handleSubmit}>
          <main className="app-main">
            <fieldset disabled={!ready} aria-describedby="mode-help">
              <legend>
                <h1 ref={heading} tabIndex={-1}>
                  ¿Qué situación financiera quieres evaluar?
                </h1>
              </legend>
              <p className="app-lead" id="mode-help">
                Elige una opción.
              </p>
              {assessmentModes.map((id) => (
                <SelectionCard
                  key={id}
                  name="mode"
                  value={id}
                  title={modeDefinitions[id].title}
                  description={modeDefinitions[id].description}
                  checked={mode === id}
                  onSelect={(value) => {
                    if (isAssessmentMode(value)) setMode(value);
                  }}
                />
              ))}
            </fieldset>
            <noscript>
              <p>Para elegir una opción necesitas activar JavaScript.</p>
            </noscript>
          </main>
          <BottomActionArea>
            {!mode && (
              <p className="app-actions__hint" id="continue-help">
                Elige una opción para continuar.
              </p>
            )}
            <PrimaryAction
              disabled={!ready || !mode}
              aria-describedby={mode ? undefined : 'continue-help'}
            >
              Continuar
            </PrimaryAction>
          </BottomActionArea>
        </form>
      )}
    </div>
  );
}
