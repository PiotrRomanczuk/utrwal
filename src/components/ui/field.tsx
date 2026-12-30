import type { InputHTMLAttributes, ReactNode } from "react";

export const inputClass =
  "min-h-11 w-full rounded-md border-[1.5px] border-line-strong bg-surface px-3 text-[0.9375rem] text-ink focus:border-focus focus:shadow-[0_0_0_3px_var(--accent-soft)] focus:outline-none";

export const labelClass = "flex flex-col gap-1 text-[0.8125rem] font-semibold";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; id: string; children?: ReactNode };

export function Field({ label, id, className = "", children, ...input }: FieldProps) {
  return (
    <label htmlFor={id} className={labelClass}>
      {label}
      <input id={id} className={`${inputClass} font-normal ${className}`} {...input} />
      {children}
    </label>
  );
}
