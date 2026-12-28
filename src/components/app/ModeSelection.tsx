import { useEffect, useState, type SyntheticEvent } from 'react';
import {
  assessmentModes,
  informationAreas,
  isAssessmentMode,
  modeDefinitions,
  type AssessmentMode,
  type Perspective,
} from '../../lib/assessment';
import {
  buildQuestionnaire,
  nextStepId,
  SUMMARY,
} from '../../lib/questionnaire/engine';
import type { Answers, RawValue } from '../../lib/questionnaire/types';
import type { Answer } from '../../lib/assessment';
import { AppHeader } from './AppHeader';
import { BottomActionArea } from './BottomActionArea';
import { PrimaryAction } from './PrimaryAction';
import { QuestionScreen } from './QuestionScreen';
import { SummaryScreen } from './SummaryScreen';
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

const perspectiveTitles: Record<Perspective, string> = {
  individual: 'Sobre ti',
  household: 'Sobre tu hogar',
};

export function ModeSelection() {
  const { ready, index, heading, next, back } = useStepHistory();
  // Kept in memory only, as docs/PRIVACY.md requires: a reload clears it.
  const [mode, setMode] = useState<AssessmentMode | null>(null);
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
    const first = steps.find((s) => !session.seen.has(s.id));
    go(first?.id ?? SUMMARY, started);
  }

  function answer(id: string, given: Answer<RawValue> | undefined) {
    if (!mode || !visit) return;
    const answers = { ...session.answers };
    if (given) answers[id] = given;
    else delete answers[id];
    const seen = new Set(session.seen).add(id);
    setSessions({ ...sessions, [mode]: { answers, seen } });

    const after = buildQuestionnaire(mode, answers);
    const reply = given?.status === 'known' ? given.value : undefined;
    const found = after.contradictions.find((c) => id === `clarify_${c.id}`);
    if (found && Array.isArray(reply) && reply[0] === 'fix') {
      go(found.fix, true);
    } else go(nextStepId(after.steps, id, seen, visit.editing), visit.editing);
  }

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode) next();
  }

  if (mode && questionnaire && visit) {
    const step = questionnaire.steps.find((s) => s.id === visit.id);
    return (
      <div className="app-screen">
        <AppHeader exitHref="/" onBack={back} />
        <p className="app-notice">
          Si cierras o recargas la página, pierdes las respuestas.
        </p>
        {step ? (
          <QuestionScreen
            key={`${index}:${step.id}`}
            step={step}
            answer={session.answers[step.id]}
            contradictions={questionnaire.contradictions}
            heading={heading}
            onSubmit={(given) => answer(step.id, given)}
          />
        ) : (
          <SummaryScreen
            questionnaire={questionnaire}
            heading={heading}
            onOpen={(id) => go(id, true)}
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
            <p>
              El cuestionario trata estos temas y se adapta a tus respuestas.
              Podrás decir si no sabes un dato o prefieres no darlo.
            </p>
            <p>
              Tus respuestas solo están en esta pestaña: si la cierras o la
              recargas, se borran.
            </p>
            {chosen.perspectives.map((perspective) => (
              <section key={perspective}>
                <h2>{perspectiveTitles[perspective]}</h2>
                <ul>
                  {informationAreas[perspective].map((area) => (
                    <li key={area}>{area}</li>
                  ))}
                </ul>
              </section>
            ))}
            {chosen.crossAnalyses.length > 0 && (
              <section>
                <h2>Las dos juntas</h2>
                <ul>
                  {chosen.crossAnalyses.map((analysis) => (
                    <li key={analysis}>{analysis}</li>
                  ))}
                </ul>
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
                  ¿Qué situación financiera quieres analizar?
                </h1>
              </legend>
              <p className="app-lead" id="mode-help">
                Elige el diagnóstico que mejor se adapte a tu situación.
              </p>
              {assessmentModes.map((id) => (
                <SelectionCard
                  key={id}
                  name="mode"
                  value={id}
                  title={modeDefinitions[id].title}
                  description={modeDefinitions[id].description}
                  detail={modeDefinitions[id].summary}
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
