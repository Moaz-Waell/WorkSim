"use client";

import Link from "next/link";
import { useState } from "react";

import { buttonStyles } from "@/components/ui/button-styles";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { en } from "@/content/strings/en";
import { errors } from "@/content/strings/errors";
import { useRequestPasswordReset } from "@/lib/api/query/use-auth";
import { cn } from "@/lib/utils";

import { AuthForm, useAuthForm } from "./auth-form";
import { Result } from "./confirm-email";
import { FormMessage } from "./form-message";
import { forgotSchema } from "./schemas";
import { SubmitButton } from "./submit-button";

/** S-13 (UC-04). It says the same for every address, so it tells nobody who has an account. */
export function ForgotPasswordForm() {
  const form = useAuthForm(forgotSchema);
  const request = useRequestPasswordReset();
  const [refusal, setRefusal] = useState<string | null>(null);
  const back = (
    <Link
      href="/sign-in"
      tabIndex={0}
      className={cn(buttonStyles({ variant: "link" }), "justify-self-start")}
    >
      {en["auth.backToSignIn"]}
    </Link>
  );

  if (request.isSuccess) {
    return <Result title={en["auth.forgot.sent"]}>{back}</Result>;
  }
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <h1 className="type-heading-xl">{en["auth.forgot.title"]}</h1>
        <p className="type-body-lg text-ink-muted">{en["auth.forgot.intro"]}</p>
      </div>
      {refusal && <FormMessage>{refusal}</FormMessage>}
      <AuthForm
        form={form}
        busy={request.isPending}
        onSubmit={(values) => {
          setRefusal(null);
          request.mutate(values, {
            onError: ({ code }) => setRefusal(errors[code]),
          });
        }}
      >
        <Field
          label={en["auth.field.email"]}
          error={form.formState.errors.email?.message}
        >
          <Input
            type="email"
            size="lg"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            {...form.register("email")}
          />
        </Field>
        <SubmitButton loading={request.isPending}>
          {en["auth.forgot.submit"]}
        </SubmitButton>
      </AuthForm>
      {back}
    </div>
  );
}
