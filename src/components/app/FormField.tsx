import type { InputHTMLAttributes, Ref } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  hint: string;
  error: string;
  inputRef?: Ref<HTMLInputElement>;
}

export function FormField({
  id,
  label,
  hint,
  error,
  inputRef,
  ...input
}: Props) {
  return (
    <div className="app-field">
      <label htmlFor={id}>{label}</label>
      <input
        {...input}
        id={id}
        ref={inputRef}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
      />
      <p className="app-field__hint" id={`${id}-hint`}>
        {hint}
      </p>
      {error && (
        <p className="app-error" id={`${id}-error`} role="alert">
          <span aria-hidden="true">!</span> {error}
        </p>
      )}
    </div>
  );
}
