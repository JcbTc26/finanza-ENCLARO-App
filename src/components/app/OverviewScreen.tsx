import type { Ref } from 'react';
import { detect } from '../../lib/detection/detect';
import type { Questionnaire } from '../../lib/questionnaire/engine';
import { buildOverview } from '../../lib/questionnaire/overview';
import { BottomActionArea } from './BottomActionArea';
import { Findings } from './Findings';
import { shared } from './shared';
import { PrimaryAction } from './PrimaryAction';
import { Unresolved } from './Unresolved';

interface Props {
  questionnaire: Questionnaire;
  seen: ReadonlySet<string>;
  heading: Ref<HTMLHeadingElement>;
  onOpen: (stepId: string) => void;
  onContinue: (stepId: string) => void;
  onReview: () => void;
}

export function OverviewScreen(props: Props) {
  const { questionnaire, seen, heading, onOpen, onContinue, onReview } = props;
  const { groups, pending, next, notes } = buildOverview(questionnaire, seen);
  const unsure = questionnaire.unresolved.length > 0;

  return (
    <>
      <main className="app-main">
        <p className="app-kicker">Ya tenemos lo principal. Buen trabajo.</p>
        <h1 ref={heading} tabIndex={-1}>
          Resumen provisional
        </h1>
        {notes.map((note) => (
          <p className="app-muted" key={note}>
            {note}
          </p>
        ))}
        <Unresolved questionnaire={questionnaire} onOpen={onOpen} />

        {groups.map((group) => (
          <section key={group.title}>
            <h2>{group.title}</h2>
            {unsure && (
              <p className="app-muted">
                Cifras sin confirmar: hay datos que no cuadran.
              </p>
            )}
            <ul className="app-list app-figures">
              {group.figures.map((figure) => (
                <li
                  key={figure.id}
                  data-negative={figure.value?.startsWith('-') || undefined}
                >
                  <p className="app-muted">{figure.label}</p>
                  <p className="app-figures__value">
                    <strong>
                      {figure.value ??
                        (figure.blocked
                          ? 'No se puede calcular'
                          : 'Faltan datos')}
                    </strong>
                  </p>
                  {figure.blocked && (
                    <p className="app-muted">{figure.blocked}</p>
                  )}
                  {figure.missing.length > 0 && (
                    <button
                      type="button"
                      className="app-link"
                      aria-label={`Completar: ${figure.label} (${group.title})`}
                      onClick={() => onOpen(figure.missing[0]!.id)}
                    >
                      Completar ({figure.missing.length}{' '}
                      {figure.missing.length === 1 ? 'dato' : 'datos'})
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}

        <Findings
          findings={detect(questionnaire)}
          title="Lo que hemos visto hasta ahora"
          showWhose={groups.length > 1}
          shared={shared(questionnaire)}
        />

        {pending.length > 0 && (
          <section>
            <h2>Lo que queda por preguntar</h2>
            <p className="app-muted">
              Puede cambiar cómo se entienden las cifras de arriba.
            </p>
            <ul className="app-list app-plain">
              {pending.map((item) => (
                <li key={item.section}>
                  <p>
                    <strong>{item.section}</strong>
                  </p>
                  {item.reasons.map((reason) => (
                    <p className="app-muted" key={reason}>
                      Porque {reason}.
                    </p>
                  ))}
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <BottomActionArea>
        {next ? (
          <>
            <PrimaryAction type="button" onClick={() => onContinue(next.id)}>
              Seguir con el detalle
            </PrimaryAction>
            <button type="button" className="app-secondary" onClick={onReview}>
              Terminar aquí y revisar
            </button>
          </>
        ) : (
          <PrimaryAction type="button" onClick={onReview}>
            Revisar respuestas
          </PrimaryAction>
        )}
      </BottomActionArea>
    </>
  );
}
