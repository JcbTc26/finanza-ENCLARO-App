import { t } from '../../lib/i18n';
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
        <p className="app-kicker">
          {t('overview_screen.ya_tenemos_los_datos_principales')}
        </p>
        <h1 ref={heading} tabIndex={-1}>
          {t('overview_screen.resumen_provisional')}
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
                {t('overview_screen.cifras_sin_confirmar_hay_datos')}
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
                          ? t('overview_screen.no_se_puede_calcular')
                          : t('overview_screen.faltan_datos'))}
                    </strong>
                  </p>
                  {figure.blocked && (
                    <p className="app-muted">{figure.blocked}</p>
                  )}
                  {figure.missing.length > 0 && (
                    <button
                      type="button"
                      className="app-link"
                      aria-label={t(
                        'overview_screen.completar',
                        figure.label,
                        group.title,
                      )}
                      onClick={() => onOpen(figure.missing[0]!.id)}
                    >
                      {t('overview_screen.completar_2')}
                      {figure.missing.length}{' '}
                      {figure.missing.length === 1
                        ? t('common.dato')
                        : t('common.datos')}
                      )
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}

        <Findings
          findings={detect(questionnaire)}
          title={t('overview_screen.lo_que_hemos_visto_hasta')}
          showWhose={groups.length > 1}
          shared={shared(questionnaire)}
        />

        {pending.length > 0 && (
          <section>
            <h2>{t('overview_screen.lo_que_queda_por_preguntar')}</h2>
            <p className="app-muted">
              {t('overview_screen.puede_cambiar_como_se_entienden')}
            </p>
            <ul className="app-list app-plain">
              {pending.map((item) => (
                <li key={item.section}>
                  <p>
                    <strong>{item.section}</strong>
                  </p>
                  {item.reasons.map((reason) => (
                    <p className="app-muted" key={reason}>
                      {t('overview_screen.porque')}
                      {reason}.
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
              {t('overview_screen.seguir_con_el_detalle')}
            </PrimaryAction>
            <button type="button" className="app-secondary" onClick={onReview}>
              {t('overview_screen.terminar_aqui_y_revisar')}
            </button>
          </>
        ) : (
          <PrimaryAction type="button" onClick={onReview}>
            {t('overview_screen.revisar_respuestas')}
          </PrimaryAction>
        )}
      </BottomActionArea>
    </>
  );
}
