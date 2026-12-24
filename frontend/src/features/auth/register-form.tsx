"use client";

import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Controller } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { buttonStyles } from "@/components/ui/button-styles";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { en } from "@/content/strings/en";
import { errors } from "@/content/strings/errors";
import { ApiError } from "@/lib/api/contracts";
import { useLogin, useRegister } from "@/lib/api/query/use-auth";
import { onDemand } from "@/lib/on-demand";

import { AuthForm, showFieldErrors, useAuthForm } from "./auth-form";
import { FormMessage } from "./form-message";
import { NewPasswordFields } from "./password-field";
import { registerSchema } from "./schemas";
import { SubmitButton } from "./submit-button";

const DataSheet = onDemand(() => import("./data-sheet"));

const TAKEN = "taken";
const SERVER_MESSAGES = {
  fullName: en["auth.error.fullName"],
  email: errors.InvalidEmail,
  password: en["auth.error.passwordWeak"],
};

/** S-11 (UC-01). */
export function RegisterForm() {
  const form = useAuthForm(registerSchema);
  const router = useRouter();
  const register = useRegister();
  const login = useLogin();
  const [refusal, setRefusal] = useState<string | null>(null);
  const [explained, setExplained] = useState(false);
  const consentErrorId = useId();
  const { errors: wrong, isValid } = form.formState;
  const taken = wrong.email?.type === TAKEN;
  const busy = register.isPending || register.isSuccess;

  const refuse = (error: ApiError) => {
    if (error.code === "EmailTaken") {
      form.setError(
        "email",
        { type: TAKEN, message: errors.EmailTaken },
        { shouldFocus: true },
      );
    } else if (error.code === "InvalidEmail") {
      form.setError(
        "email",
        { type: "server", message: errors.InvalidEmail },
        { shouldFocus: true },
      );
    } else if (!showFieldErrors(error, form, SERVER_MESSAGES)) {
      setRefusal(errors[error.code]);
    }
  };

  return (
    <div className="grid gap-6">
      {refusal && <FormMessage>{refusal}</FormMessage>}
      <AuthForm
        form={form}
        busy={busy}
        onSubmit={({ fullName, email, password, consent }) => {
          setRefusal(null);
          register.mutate(
            () => ({
              fullName,
              email,
              password,
              acceptsDataProcessing: consent,
            }),
            {
              onError: refuse,
              // Registering gives no session, but "Resend link" needs one (I-86).
              onSuccess: () =>
                login.mutate(() => ({ email, password }), {
                  onSuccess: () => router.replace("/verify-email"),
                  onError: () => router.replace("/sign-in"),
                }),
            },
          );
        }}
      >
        <Field
          label={en["auth.field.fullName"]}
          error={wrong.fullName?.message}
        >
          <Input size="lg" autoComplete="name" {...form.register("fullName")} />
        </Field>
        <Field
          label={en["auth.field.email"]}
          error={wrong.email?.message}
          helper={
            taken && (
              <span className="flex flex-wrap gap-x-4">
                <Link
                  href="/sign-in"
                  tabIndex={0}
                  className={buttonStyles({ variant: "link" })}
                >
                  {en["action.signIn"]}
                </Link>
                <Link
                  href="/forgot-password"
                  tabIndex={0}
                  className={buttonStyles({ variant: "link" })}
                >
                  {en["auth.signIn.forgot"]}
                </Link>
              </span>
            )
          }
        >
          <Input
            type="email"
            size="lg"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            {...form.register("email")}
          />
        </Field>
        <NewPasswordFields
          // The part of this form that the reset form has as well.
          form={
            form as unknown as Parameters<typeof NewPasswordFields>[0]["form"]
          }
          label={en["auth.field.password"]}
        />
        <div className="grid justify-items-start gap-1.5">
          <Controller
            control={form.control}
            name="consent"
            render={({ field: { value, onChange, onBlur, ref } }) => (
              <Checkbox
                ref={ref}
                label={en["auth.register.consent"]}
                checked={value === true}
                onCheckedChange={onChange}
                onBlur={onBlur}
                aria-invalid={wrong.consent ? true : undefined}
                aria-describedby={wrong.consent ? consentErrorId : undefined}
              />
            )}
          />
          {wrong.consent && (
            <p
              id={consentErrorId}
              role="alert"
              className="flex items-start gap-1.5 text-danger"
            >
              <WarningCircleIcon
                size={16}
                aria-hidden
                className="mt-0.5 shrink-0"
              />
              {wrong.consent.message}
            </p>
          )}
          <Button
            variant="link"
            aria-haspopup="dialog"
            onClick={() => setExplained(true)}
          >
            {en["auth.register.dataLink"]}
          </Button>
        </div>
        <SubmitButton loading={busy} blocked={!isValid}>
          {en["auth.register.submit"]}
        </SubmitButton>
      </AuthForm>
      {explained && <DataSheet close={() => setExplained(false)} />}

      <p className="flex flex-wrap items-center gap-x-2 border-t border-line pt-4 text-ink-muted">
        {en["auth.register.haveAccount"]}
        <Link
          href="/sign-in"
          tabIndex={0}
          className={buttonStyles({ variant: "link" })}
        >
          {en["action.signIn"]}
        </Link>
      </p>
    </div>
  );
}
