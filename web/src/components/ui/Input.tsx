import { useId, type InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, id, ...rest }: InputProps) {
  const generatedId = useId();
  // useId sebagai cadangan: tanpa id, label tidak terhubung ke field.
  const inputId = id ?? rest.name ?? generatedId;
  return (
    <div className="av-field">
      {label ? (
        <label className="av-field__label" htmlFor={inputId}>
          {label}
        </label>
      ) : null}
      <input id={inputId} className="av-input" aria-invalid={error ? true : undefined} {...rest} />
      {error ? <span className="av-field__error">{error}</span> : hint ? <span className="av-field__hint">{hint}</span> : null}
    </div>
  );
}
