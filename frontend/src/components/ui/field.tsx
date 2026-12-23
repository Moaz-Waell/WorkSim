"use client";

import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { createContext, useContext, useId, type ReactNode } from "react";

import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";

interface FieldControl {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}

const FieldContext = createContext<FieldControl>({});

/** The id and ARIA attributes that a control inside a Field needs. */
export const useFieldControl = () => useContext(FieldContext);

interface FieldProps {
  label: string;
  optional?: boolean;
  helper?: ReactNode;
  /** "{What happened}. {What to do}." (§2.10) */
  error?: string;
  counter?: { value: number } & ({ min: number } | { max: number });
  /** One Input, Textarea, Select or Combobox. */
  children: ReactNode;
}

/** Label above, helper below, then the error and the character counter (§2.9). */
export function Field({
  label,
  optional,
  helper,
  error,
  counter,
  children,
}: FieldProps) {
  const id = useId();
  const describedBy = [
    helper && `${id}-helper`,
    error && `${id}-error`,
    counter && `${id}-counter`,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <FieldContext
      value={{
        id,
        ...(describedBy && { "aria-describedby": describedBy }),
        ...(error && { "aria-invalid": true }),
      }}
    >
      <div className="grid min-w-0 content-start gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={id} className="type-body-strong">
            {label}
          </label>
          {optional && (
            <span className="text-ink-muted">{en["field.optional"]}</span>
          )}
        </div>
        {children}
        {helper && (
          <p id={`${id}-helper`} className="text-ink-muted">
            {helper}
          </p>
        )}
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1.5 empty:hidden">
          {error && (
            <p
              id={`${id}-error`}
              role="alert"
              className="flex flex-1 basis-40 items-start gap-1.5 text-danger"
            >
              <WarningCircleIcon
                size={16}
                aria-hidden
                className="mt-0.5 shrink-0"
              />
              {error}
            </p>
          )}
          {counter && (
            <p
              id={`${id}-counter`}
              className="ml-auto whitespace-nowrap text-ink-muted tabular-nums"
            >
              {"min" in counter
                ? format(en["field.counterMin"], {
                    count: counter.value,
                    min: counter.min,
                  })
                : format(en["field.counterMax"], {
                    count: counter.value,
                    max: counter.max,
                  })}
            </p>
          )}
        </div>
      </div>
    </FieldContext>
  );
}
