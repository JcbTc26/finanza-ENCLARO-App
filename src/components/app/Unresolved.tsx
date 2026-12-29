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
      <h2>Datos que no coinciden</h2>
      <p className="app-muted">
        Mientras no se aclaren, no se consideran fiables.
      </p>
      <ul className="app-list">
        {unresolved.map((found) => {
          const clarify = exists(`clarify_${found.id}`)
            ? `clarify_${found.id}`
            : 'deficit_cover';
          return (
            <li key={found.id}>
              <p>{found.message}</p>
              {exists(found.fix) &&
                button(found.fix, 'Corregir cifras', found.message)}
              {exists(clarify) && button(clarify, 'Aclarar', found.message)}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
