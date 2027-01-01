import { t } from '../lib/i18n';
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
      setError(
        result.error.issues[0]?.message ??
          t('start_assessment.revisa_el_nombre'),
      );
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
            {t('start_assessment.la_evaluacion_estara_disponible_proximamente')}
          </p>
          <button
            type="button"
            className="text-button"
            onClick={() => setStarted(false)}
          >
            {t('start_assessment.volver_al_inicio')}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <p className="start-card__eyebrow">
            {t('start_assessment.empieza_por_aqui')}
          </p>
          <h2>{t('start_assessment.un_poco_mas_de_claridad')}</h2>
          <p className="start-card__intro">
            {t('start_assessment.tu_nombre_es_opcional_puedes')}
          </p>
          <label htmlFor="first-name">
            {t('start_assessment.como_te_llamas')}
            <span>{t('start_assessment.opcional')}</span>
          </label>
          <input
            id="first-name"
            name="first-name"
            type="text"
            disabled={!ready}
            autoComplete="given-name"
            maxLength={41}
            placeholder={t('start_assessment.tu_nombre')}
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
              {t('start_assessment.solo_lo_usamos_para_hablarte')}
            </p>
          )}
          <button
            className="start-card__button"
            type="submit"
            disabled={!ready}
          >
            {t('start_assessment.empezar_mi_evaluacion')}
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
            {t('start_assessment.sin_cuenta_sin_datos_bancarios')}
          </p>
        </form>
      )}
    </div>
  );
}
