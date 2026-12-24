"use client";

import { EyeIcon } from "@phosphor-icons/react/dist/ssr/Eye";
import { EyeSlashIcon } from "@phosphor-icons/react/dist/ssr/EyeSlash";
import { useId, useState, type ComponentProps } from "react";
import { useWatch, type Control, type UseFormGetValues } from "react-hook-form";

import { IconButton } from "@/components/ui/button";
import { Field, useFieldControl } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { en } from "@/content/strings/en";

import type { useAuthForm } from "./auth-form";
import { PasswordChecklist } from "./password-checklist";
import { useHydrated } from "./use-hydrated";

interface PasswordFieldProps extends Omit<
  ComponentProps<typeof Input>,
  "type" | "size"
> {
  label: string;
  error?: string;
  autoComplete: "current-password" | "new-password";
  /** The id of a list that describes the field as well. */
  describedBy?: string;
}

/** A password with a button that shows it. Pasting always works (R11). */
export function PasswordField({
  label,
  error,
  describedBy,
  ...input
}: PasswordFieldProps) {
  return (
    <Field label={label} error={error}>
      <PasswordInput describedBy={describedBy} {...input} />
    </Field>
  );
}

function PasswordInput({
  describedBy,
  ...props
}: Omit<PasswordFieldProps, "label" | "error">) {
  const [shown, setShown] = useState(false);
  const field = useFieldControl()["aria-describedby"];
  const description = [describedBy, field].filter(Boolean).join(" ");
  return (
    <div className="relative">
      <Input
        {...props}
        {...(description && { "aria-describedby": description })}
        type={shown ? "text" : "password"}
        size="lg"
        autoCapitalize="none"
        spellCheck={false}
        className="pr-11"
      />
      <div className="absolute inset-y-0 right-1 flex items-center">
        {/* An IconButton is type="button", so it can never send the form. */}
        <IconButton
          label={en["auth.showPassword"]}
          icon={shown ? <EyeSlashIcon /> : <EyeIcon />}
          aria-pressed={shown}
          onClick={() => setShown(!shown)}
        />
      </div>
    </div>
  );
}

type NewPassword = { password: string; confirm: string };

/** A new password with its checklist, and once more to be sure. */
export function NewPasswordFields({
  form,
  label,
}: {
  form: Pick<
    ReturnType<typeof useAuthForm<NewPassword>>,
    | "control"
    | "formState"
    | "getFieldState"
    | "getValues"
    | "register"
    | "trigger"
  >;
  label: string;
}) {
  const { control, formState, getFieldState, getValues, register, trigger } =
    form;
  const listId = useId();
  const { password: weak, confirm: different } = formState.errors;
  return (
    <>
      <div className="grid gap-2">
        <PasswordField
          label={label}
          autoComplete="new-password"
          error={weak?.message}
          describedBy={listId}
          {...register("password", {
            // The second field may be right or wrong again because of the first one.
            onChange: () => {
              if (getFieldState("confirm").isTouched) void trigger("confirm");
            },
          })}
        />
        <LiveChecklist id={listId} control={control} getValues={getValues} />
      </div>
      <PasswordField
        label={en["auth.field.confirm"]}
        autoComplete="new-password"
        error={different?.message}
        {...register("confirm")}
      />
    </>
  );
}

function LiveChecklist({
  id,
  control,
  getValues,
}: {
  id: string;
  control: Control<NewPassword>;
  getValues: UseFormGetValues<NewPassword>;
}) {
  // Text from before React ran is taken over without telling anybody. This renders once
  // more after that, and then `getValues` has it.
  useHydrated();
  const typed = useWatch({ control, name: "password" }) as string | undefined;
  const password = typed ?? getValues("password");
  return <PasswordChecklist id={id} password={password ?? ""} />;
}
