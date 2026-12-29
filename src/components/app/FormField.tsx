import type { InputHTMLAttributes, ReactNode, Ref } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  hint: string;
  error: string;
  inputRef?: Ref<HTMLInputElement>;
  /** Unit shown inside the field. The label already says it aloud. */
  suffix?: string | undefined;
  /** A control that shares the row with the input, such as its frequency. */
  after?: ReactNode;
}

export function FormField({
  id,
  label,
  hint,
  error,
  inputRef,
  suffix,
  after,
  ...input
}: Props) {
  const [, name, detail] = /^(.+?) \((.+)\)$/.exec(label) ?? [];
  return (
    <div className="app-field">
      <label htmlFor={id}>
        {name ?? label}
        {detail && <span className="app-field__detail"> {detail}</span>}
      </label>
      <div className="app-field__control">
        <span className="app-field__box">
          <input
            {...input}
            id={id}
            ref={inputRef}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
          />
          {suffix && (
            <span className="app-field__suffix" aria-hidden="true">
              {suffix}
            </span>
          )}
        </span>
        {after}
      </div>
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
