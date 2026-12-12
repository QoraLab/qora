"use client";

import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";

/**
 * Label row: the label text is the control's accessible name; the hint sits
 * beside it but outside the <label>, so a hint that is itself a button (Max)
 * never becomes part of the name or a nested interactive element.
 */
const LabelRow = ({ htmlFor, children, hint }: { htmlFor: string; children: ReactNode; hint?: ReactNode }) => (
  <span className="flex items-baseline justify-between gap-3">
    <label htmlFor={htmlFor} className="font-display text-ink-muted text-[0.6875rem] tracking-[0.14em] uppercase">
      {children}
    </label>
    {hint && <span className="text-ink-quiet text-[0.75rem]">{hint}</span>}
  </span>
);

const control =
  "border-line bg-code text-ink placeholder:text-ink-quiet focus:border-accent/70 mt-2 h-11 w-full rounded-panel border px-3 text-[0.9375rem] outline-none transition-colors";

export const Input = ({
  label,
  hint,
  error,
  className = "",
  id,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; hint?: ReactNode; error?: string }) => {
  const auto = useId();
  const inputId = id ?? auto;
  return (
    <div className={`block ${className}`}>
      <LabelRow htmlFor={inputId} hint={hint}>{label}</LabelRow>
      <input id={inputId} aria-invalid={error ? true : undefined} aria-describedby={error ? `${inputId}-error` : undefined} className={`${control} ${error ? "border-danger/70" : ""}`} {...rest} />
      {error && <span id={`${inputId}-error`} className="text-danger mt-1.5 block text-[0.8125rem]">{error}</span>}
    </div>
  );
};

export const Select = ({
  label,
  hint,
  children,
  className = "",
  id,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { label: ReactNode; hint?: ReactNode; children: ReactNode }) => {
  const auto = useId();
  const selectId = id ?? auto;
  return (
    <div className={`block ${className}`}>
      <LabelRow htmlFor={selectId} hint={hint}>{label}</LabelRow>
      <select id={selectId} className={`${control} appearance-none`} {...rest}>
        {children}
      </select>
    </div>
  );
};
