import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { useStepHistory } from './useStepHistory';
import { stepIds, validateStep, type StepId } from '../../lib/flow';
import { AppHeader } from './AppHeader';
import { BottomActionArea } from './BottomActionArea';
import { FormField } from './FormField';
import { PrimaryAction } from './PrimaryAction';
import { ProgressIndicator } from './ProgressIndicator';
import { SelectionCard } from './SelectionCard';

const empty: Record<StepId, string> = { nombre: '', ambito: '', cifra: '' };

export function AssessmentPrototype() {
  const { ready, index, heading, next, back } = useStepHistory();
  const [values, setValues] = useState(empty);
  const [error, setError] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const step = stepIds[index];

  // An error belongs to the step where it happened.
  useEffect(() => setError(''), [index]);

  function set(id: StepId, value: string) {
    setValues((current) => ({ ...current, [id]: value }));
    setError('');
  }

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!step) return;
    const result = validateStep(step, values[step]);
    if (!result.ok) {
      setError(result.error);
      (field.current ?? event.currentTarget.querySelector('input'))?.focus();
      return;
    }
    set(step, result.value);
    next();
  }

  const title = (text: string) => (
    <h1 ref={heading} tabIndex={-1}>
      {text}
    </h1>
  );

  return (
    <div className="app-screen">
      <AppHeader exitHref="/" onBack={index > 0 ? back : undefined} />
      <p className="app-notice">
        Prototipo de diseño. No es una evaluación y no guarda nada.
      </p>
      {step ? (
        <form className="app-form" onSubmit={handleSubmit} noValidate>
          <main className="app-main">
            <ProgressIndicator current={index + 1} total={stepIds.length} />
            {step === 'nombre' && (
              <>
                {title('¿Cómo quieres que te llamemos?')}
                <FormField
                  key={step}
                  id="nombre"
                  label="Nombre (opcional)"
                  hint="Solo cambia el saludo. Puedes dejarlo en blanco."
                  error={error}
                  inputRef={field}
                  type="text"
                  autoComplete="given-name"
                  autoCapitalize="words"
                  enterKeyHint="next"
                  value={values.nombre}
                  onChange={(event) => set('nombre', event.target.value)}
                />
              </>
            )}
            {step === 'ambito' && (
              <fieldset
                aria-describedby={error ? 'ambito-error' : undefined}
                aria-invalid={Boolean(error)}
              >
                <legend>{title('¿Qué quieres mirar?')}</legend>
                <SelectionCard
                  name="ambito"
                  value="personal"
                  title="Solo mis cuentas"
                  description="Mi situación personal."
                  checked={values.ambito === 'personal'}
                  onSelect={(value) => set('ambito', value)}
                />
                <SelectionCard
                  name="ambito"
                  value="hogar"
                  title="Las de mi hogar"
                  description="Lo que compartimos en casa."
                  checked={values.ambito === 'hogar'}
                  onSelect={(value) => set('ambito', value)}
                />
                {error && (
                  <p className="app-error" id="ambito-error" role="alert">
                    <span aria-hidden="true">!</span> {error}
                  </p>
                )}
              </fieldset>
            )}
            {step === 'cifra' && (
              <>
                {title('Prueba el teclado numérico')}
                <FormField
                  key={step}
                  id="cifra"
                  label="Número de ejemplo"
                  hint="Cualquier cifra inventada. No la usamos para nada."
                  error={error}
                  inputRef={field}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  enterKeyHint="done"
                  value={values.cifra}
                  onChange={(event) => set('cifra', event.target.value)}
                />
              </>
            )}
          </main>
          <BottomActionArea>
            <PrimaryAction disabled={!ready}>Continuar</PrimaryAction>
          </BottomActionArea>
        </form>
      ) : (
        <>
          <main className="app-main">
            {title(
              values.nombre
                ? `Hasta aquí, ${values.nombre}.`
                : 'Hasta aquí el prototipo.',
            )}
            <p>
              No hay resultado ni puntuación: la evaluación todavía no está
              disponible.
            </p>
          </main>
          <BottomActionArea>
            <a className="app-primary" href="/">
              Volver a la portada
            </a>
          </BottomActionArea>
        </>
      )}
    </div>
  );
}
