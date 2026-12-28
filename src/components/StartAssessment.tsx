import { useEffect, useState, type SyntheticEvent } from 'react';
import { firstNameSchema, getGreeting } from '../lib/name';

export function StartAssessment() {
  const [ready, setReady] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [started, setStarted] = useState(false);

  useEffect(() => setReady(true), []);

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = firstNameSchema.safeParse(name);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Revisa el nombre.');
      return;
    }
    setError('');
    setName(result.data);
    setStarted(true);
  }

  return (
    <div className="start-card" id="empezar">
      {started ? (
        <div className="start-card__result" role="status" aria-live="polite">
          <span className="start-card__icon" aria-hidden="true">
            ✓
          </span>
          <h2>{getGreeting(name)}</h2>
          <p>
            La evaluación estará disponible próximamente. Podrás hacerla sin
            registrarte y a tu ritmo.
          </p>
          <button
            type="button"
            className="text-button"
            onClick={() => setStarted(false)}
          >
            Volver al inicio
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <p className="start-card__eyebrow">EMPIEZA POR AQUÍ</p>
          <h2>Un poco más de claridad empieza hoy.</h2>
          <p className="start-card__intro">
            Tu nombre es opcional. Puedes continuar directamente.
          </p>
          <label htmlFor="first-name">
            ¿Cómo te llamas? <span>(opcional)</span>
          </label>
          <input
            id="first-name"
            name="first-name"
            type="text"
            disabled={!ready}
            autoComplete="given-name"
            maxLength={41}
            placeholder="Tu nombre"
            value={name}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'name-error' : 'name-help'}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError('');
            }}
          />
          {error ? (
            <p className="start-card__error" id="name-error">
              {error}
            </p>
          ) : (
            <p className="start-card__help" id="name-help">
              Solo lo usamos para hablarte de forma más cercana en esta
              pantalla.
            </p>
          )}
          <button
            className="start-card__button"
            type="submit"
            disabled={!ready}
          >
            Empezar mi evaluación
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M4 10h11m-4-4 4 4-4 4"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <p className="start-card__footnote">
            Sin cuenta. Sin datos bancarios. Sin prisas.
          </p>
        </form>
      )}
    </div>
  );
}
