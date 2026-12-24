"use client";

import Link from "next/link";
import { useState } from "react";

import { buttonStyles } from "@/components/ui/button-styles";
import { en } from "@/content/strings/en";
import { errors } from "@/content/strings/errors";
import type { ApiError } from "@/lib/api/contracts";
import { useResetPassword } from "@/lib/api/query/use-auth";

import { AuthForm, showFieldErrors, useAuthForm } from "./auth-form";
import { Result } from "./confirm-email";
import { FormMessage } from "./form-message";
import { NewPasswordFields } from "./password-field";
import { resetSchema } from "./schemas";
import { SubmitButton } from "./submit-button";
import { oneTimeToken, useHasToken } from "./use-one-time-token";

/** S-14 (UC-04). */
export function ResetPasswordForm() {
  const form = useAuthForm(resetSchema);
  const reset = useResetPassword();
  const hasToken = useHasToken();
  const [refusal, setRefusal] = useState<string | null>(null);
  const [badLink, setBadLink] = useState(false);

  const refuse = (error: ApiError) => {
    if (error.code === "NotFound") {
      oneTimeToken.drop();
      setBadLink(true);
    } else if (
      !showFieldErrors(error, form, {
        password: en["auth.error.passwordWeak"],
      })
    ) {
      setRefusal(errors[error.code]);
    }
  };

  if (reset.isSuccess) {
    return (
      <Result title={en["auth.reset.done"]}>
        <Link
          href="/sign-in"
          tabIndex={0}
          className={buttonStyles({ variant: "primary", size: "lg" })}
        >
          {en["action.signIn"]}
        </Link>
      </Result>
    );
  }
  if (badLink || hasToken === false) {
    return (
      <Result title={en["auth.badLink"]}>
        <Link
          href="/forgot-password"
          tabIndex={0}
          className={buttonStyles({ variant: "primary", size: "lg" })}
        >
          {en["auth.reset.requestNew"]}
        </Link>
      </Result>
    );
  }
  return (
    <div className="grid gap-6">
      <h1 className="type-heading-xl">{en["auth.reset.title"]}</h1>
      {refusal && <FormMessage>{refusal}</FormMessage>}
      <AuthForm
        form={form}
        busy={reset.isPending}
        onSubmit={({ password }) => {
          setRefusal(null);
          reset.mutate(() => ({ token: oneTimeToken.read(), password }), {
            onSuccess: oneTimeToken.drop,
            onError: refuse,
          });
        }}
      >
        <NewPasswordFields form={form} label={en["auth.field.newPassword"]} />
        <SubmitButton
          loading={reset.isPending}
          blocked={!form.formState.isValid}
        >
          {en["auth.reset.submit"]}
        </SubmitButton>
      </AuthForm>
    </div>
  );
}
