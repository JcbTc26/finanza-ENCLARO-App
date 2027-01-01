import { t } from '../../lib/i18n';
import type { Questionnaire } from '../../lib/questionnaire/engine';

interface Props {
  questionnaire: Questionnaire;
  onOpen: (stepId: string) => void;
}

export function Unresolved({ questionnaire, onOpen }: Props) {
  const { steps, unresolved } = questionnaire;
  const exists = (id: string) => steps.some((s) => s.id === id);
  if (unresolved.length === 0) return null;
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
    <section className="app-alert">
      <h2>{t('unresolved.datos_que_no_coinciden')}</h2>
      <p className="app-muted">{t('unresolved.mientras_no_se_aclaren_no')}</p>
      <ul className="app-list">
        {unresolved.map((found) => {
          const clarify = exists(`clarify_${found.id}`)
            ? `clarify_${found.id}`
            : 'deficit_cover';
          return (
            <li key={found.id}>
              <p>{found.message}</p>
              {exists(found.fix) &&
                button(
                  found.fix,
                  t('unresolved.corregir_cifras'),
                  found.message,
                )}
              {exists(clarify) &&
                button(clarify, t('unresolved.aclarar'), found.message)}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
