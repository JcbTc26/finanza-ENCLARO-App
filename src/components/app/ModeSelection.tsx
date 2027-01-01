import { useLocale } from '../../lib/i18n/useLocale';
import { localised, msg, t } from '../../lib/i18n';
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

const stages: Record<Tier, string> = localised({
  essential: msg('mode_selection.datos_principales'),
  detail: msg('mode_selection.detalle'),
  extra: msg('mode_selection.opcionales'),
});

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
      label={
        clarifying ? name : t('mode_selection.de', name, current, topics.length)
      }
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
  const where =
    questionnaire.facts.mode === 'personal' ? '' : t('mode_selection.en_casa');
  return t('mode_selection.con_lo_que_has_contado', where, value);
}

const topicLists: Record<Perspective, string> = localised({
  individual: msg('mode_selection.ingresos_gastos_deudas_ahorro_y'),
  household: msg('mode_selection.quien_vive_en_casa_que'),
});

const perspectiveTitles: Record<Perspective, string> = localised({
  individual: msg('mode_selection.sobre_ti'),
  household: msg('mode_selection.sobre_tu_hogar'),
});

/**
 * Owns the whole assessment. Privacy boundary: mode, name and answers exist
 * only in this component's state. Never write them to storage, the URL or
 * history, and never send them anywhere (docs/PRIVACY.md).
 */
export function ModeSelection() {
  // Everything below is rebuilt from the answers in the language in use.
  useLocale();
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
                    <p className="app-topic__done">
                      {around.done}
                      {t('mode_selection.hecho')}
                    </p>
                  )}
                  <p>{around.intro}</p>
                  {step.question.section === 'Q05' && early && (
                    <p>
                      <strong>{t('mode_selection.adelanto')}</strong> {early}
                    </p>
                  )}
                  {around.newStage && (
                    <p className="app-topic__note">
                      {t('mode_selection.si_cierras_o_recargas_la')}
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
        {t('mode_selection.si_cierras_o_recargas_la')}
      </p>
      {chosen ? (
        <>
          <main className="app-main">
            <h1 ref={heading} tabIndex={-1}>
              {chosen.title}
            </h1>
            <p>{t('mode_selection.la_evaluacion_tiene_tres_partes')}</p>
            <ol className="app-steps">
              <li>{t('mode_selection.datos_principales_2')}</li>
              <li>{t('mode_selection.un_resumen_provisional')}</li>
              <li>{t('mode_selection.informacion_adicional_si_hace_falta')}</li>
            </ol>
            <p>{t('mode_selection.si_no_sabes_un_dato')}</p>
            <div className="app-field">
              <label htmlFor="first-name">
                {t('mode_selection.tu_nombre_opcional')}
              </label>
              <p id="first-name-help" className="app-muted">
                {t('mode_selection.solo_sirve_para_dirigirnos_a')}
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
                <h2>{t('mode_selection.comparacion')}</h2>
                <p>{t('mode_selection.tus_cifras_frente_a_las')}</p>
              </section>
            )}
          </main>
          <BottomActionArea>
            <PrimaryAction type="button" onClick={start}>
              {started
                ? t('mode_selection.continuar_cuestionario')
                : t('mode_selection.empezar_cuestionario')}
            </PrimaryAction>
            <a className="app-secondary" href="/">
              {t('mode_selection.volver_a_la_portada')}
            </a>
          </BottomActionArea>
        </>
      ) : (
        <form className="app-form" onSubmit={handleSubmit}>
          <main className="app-main">
            <fieldset disabled={!ready} aria-describedby="mode-help">
              <legend>
                <h1 ref={heading} tabIndex={-1}>
                  {t('mode_selection.que_situacion_financiera_quieres_evaluar')}
                </h1>
              </legend>
              <p className="app-lead" id="mode-help">
                {t('mode_selection.elige_una_opcion')}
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
              <p>{t('mode_selection.para_elegir_una_opcion_necesitas')}</p>
            </noscript>
          </main>
          <BottomActionArea>
            {!mode && (
              <p className="app-actions__hint" id="continue-help">
                {t('mode_selection.elige_una_opcion_para_continuar')}
              </p>
            )}
            <PrimaryAction
              disabled={!ready || !mode}
              aria-describedby={mode ? undefined : 'continue-help'}
            >
              {t('mode_selection.continuar')}
            </PrimaryAction>
          </BottomActionArea>
        </form>
      )}
    </div>
  );
}
