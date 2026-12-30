import type { SelectHTMLAttributes } from "react";
import { inputClass, labelClass } from "./field";

type Option = { value: string; label: string };
type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & { label: string; id: string; options: readonly Option[] };

/** A labelled native select that matches `Field`. */
export function SelectField({ label, id, options, className = "", ...select }: SelectFieldProps) {
  return (
    <label htmlFor={id} className={labelClass}>
      {label}
      <select id={id} className={`${inputClass} cursor-pointer font-normal ${className}`} {...select}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
