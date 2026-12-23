"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  useForm,
  type FieldValues,
  type Path,
  type PathValue,
  type UseFormReturn,
} from "react-hook-form";
import type * as z from "zod/mini";

import type { ApiError } from "@/lib/api/contracts";

import { resolve } from "./resolver";

/** Checks a field when it is left, and from then on while it is typed in (UI-12). */
export const useAuthForm = <Values extends FieldValues>(
  schema: z.ZodMiniType<Values, Values>,
) => useForm<Values>({ mode: "onTouched", resolver: resolve(schema) });

/**
 * What is in the text fields counts, however it got there: typed before React ran, or filled
 * in by a password manager that tells nobody (R10).
 */
function readFields<Values extends FieldValues>(
  element: HTMLFormElement,
  { getValues, setValue }: UseFormReturn<Values>,
): void {
  for (const input of element.querySelectorAll<HTMLInputElement>(
    "input[name]:not([type=checkbox])",
  )) {
    const name = input.name as Path<Values>;
    const text = input.value as PathValue<Values, Path<Values>>;
    if (input.value !== "" || getValues(name)) setValue(name, text);
  }
}

/** Puts the messages of the server under their fields. False when it names none of them. */
export function showFieldErrors<Values extends FieldValues>(
  { fieldErrors = {} }: ApiError,
  { setError }: UseFormReturn<Values>,
  messages: Partial<Record<string, string>>,
): boolean {
  const known = Object.keys(fieldErrors).filter((name) => name in messages);
  known.forEach((name, index) => {
    setError(
      name as Path<Values>,
      { type: "server", message: messages[name] },
      { shouldFocus: index === 0 },
    );
  });
  return known.length > 0;
}

interface AuthFormProps<Values extends FieldValues> {
  form: UseFormReturn<Values>;
  /** While a request runs, another submit does nothing. */
  busy: boolean;
  onSubmit: (values: Values) => void;
  children: ReactNode;
}

/**
 * No default values anywhere, because they would overwrite the fields. `method="post"` is
 * the second lock: should the browser ever send the form itself, nothing of it is in the
 * address.
 */
export function AuthForm<Values extends FieldValues>({
  form,
  busy,
  onSubmit,
  children,
}: AuthFormProps<Values>) {
  const element = useRef<HTMLFormElement>(null);
  useEffect(() => readFields(element.current!, form), [form]);
  return (
    <form
      ref={element}
      method="post"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (busy) return;
        readFields(event.currentTarget, form);
        void form.handleSubmit(onSubmit)(event);
      }}
      className="grid gap-5"
    >
      {children}
    </form>
  );
}
