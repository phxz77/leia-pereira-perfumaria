import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

interface FieldProps {
  label: string;
  name: string;
  error?: string[] | string;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

export function Field({ label, name, error, hint, required, className, children }: FieldProps) {
  const message = Array.isArray(error) ? error[0] : error;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={name} className="text-xs font-medium tracking-wide text-grafite">
        {label}
        {required && <span className="ml-0.5 text-[#b42318]">*</span>}
      </label>
      {children}
      {message ? (
        <p id={`${name}-error`} className="text-xs text-[#b42318]" role="alert">
          {message}
        </p>
      ) : hint ? (
        <p className="text-xs text-grafite-soft">{hint}</p>
      ) : null}
    </div>
  );
}

type InputProps = ComponentProps<"input"> & { invalid?: boolean };
export function Input({ className, invalid, name, ...props }: InputProps) {
  return (
    <input
      id={props.id ?? name}
      name={name}
      aria-invalid={invalid || undefined}
      aria-describedby={invalid ? `${name}-error` : undefined}
      className={cn("field-input", className)}
      {...props}
    />
  );
}

type TextareaProps = ComponentProps<"textarea"> & { invalid?: boolean };
export function Textarea({ className, invalid, name, ...props }: TextareaProps) {
  return (
    <textarea
      id={props.id ?? name}
      name={name}
      aria-invalid={invalid || undefined}
      className={cn("field-input min-h-24 resize-y", className)}
      {...props}
    />
  );
}

type SelectProps = ComponentProps<"select"> & { invalid?: boolean };
export function Select({ className, invalid, name, children, ...props }: SelectProps) {
  return (
    <select
      id={props.id ?? name}
      name={name}
      aria-invalid={invalid || undefined}
      className={cn("field-input appearance-auto pr-8", className)}
      {...props}
    >
      {children}
    </select>
  );
}

type CheckboxProps = Omit<ComponentProps<"input">, "type"> & { label: ReactNode; description?: string };
export function Checkbox({ label, description, className, name, ...props }: CheckboxProps) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3 rounded-md border border-linha bg-white p-3 transition hover:border-dourado/60", className)}>
      <input type="checkbox" name={name} className="mt-0.5 size-4 accent-[#59151E]" {...props} />
      <span className="flex flex-col">
        <span className="text-sm font-medium text-grafite">{label}</span>
        {description && <span className="text-xs text-grafite-soft">{description}</span>}
      </span>
    </label>
  );
}
