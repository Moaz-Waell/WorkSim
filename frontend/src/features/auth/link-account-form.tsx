"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { en } from "@/content/strings/en";
import { errors } from "@/content/strings/errors";
import type { ApiError } from "@/lib/api/contracts";
import { useLinkFederated, usePendingLink } from "@/lib/api/query/use-auth";
import { providerReturnTo } from "@/lib/session/return-to";

import { AuthForm, useAuthForm } from "./auth-form";
import { FormMessage, limitOf, LimitNotice } from "./form-message";
import { PasswordField } from "./password-field";
import { linkSchema } from "./schemas";
import { useSignInLimit } from "./sign-in-form";
import { SubmitButton } from "./submit-button";
import { useAfterSignIn } from "./use-after-sign-in";
import { useHydrated } from "./use-hydrated";

const EXPIRED = "/sign-in?error=federated_expired";

/** S-15 (UC-03 A2). The form is in the page at once; the address follows. */
export function LinkAccountForm() {
  const form = useAuthForm(linkSchema);
  const router = useRouter();
  const hydrated = useHydrated();
  const afterSignIn = useAfterSignIn();
  const pending = usePendingLink();
  const link = useLinkFederated();
  const { limit, setLimit, end } = useSignInLimit(() =>
    form.setFocus("password"),
  );
  const [refusal, setRefusal] = useState<string | null>(null);
  const busy = link.isPending || link.isSuccess;
  const noLink = pending.error?.code === "FederatedFlowInvalid";
  const email = pending.data?.email;
  const message =
    refusal ?? (pending.error && !noLink ? errors[pending.error.code] : null);

  useEffect(() => {
    // Not after a submit: a link that was just used is gone as well.
    if (noLink && !busy) router.replace(EXPIRED);
  }, [noLink, busy, router]);

  const refuse = (error: ApiError) => {
    const next = limitOf(error);
    if (next) setLimit(next);
    else if (error.code === "AccountSuspended") router.push("/suspended");
    else if (error.code === "FederatedFlowInvalid") router.replace(EXPIRED);
    else {
      setRefusal(
        error.code === "InvalidCredentials"
          ? en["auth.error.linkPassword"]
          : errors[error.code],
      );
    }
  };

  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <h1 className="type-heading-xl">{en["auth.link.title"]}</h1>
        <p className="type-body-lg">
          {en["auth.link.exists"]}{" "}
          <strong className="break-all">{email ?? "…"}</strong>{" "}
          {en["auth.link.explain"]}
        </p>
      </div>
      {limit && <LimitNotice key={limit.until} limit={limit} onEnd={end} />}
      {message && !limit && <FormMessage>{message}</FormMessage>}
      <AuthForm
        form={form}
        busy={busy || limit !== null}
        onSubmit={({ password }) => {
          setRefusal(null);
          link.mutate(() => ({ password }), {
            onSuccess: (session) =>
              afterSignIn(session, providerReturnTo.get()),
            onError: refuse,
          });
        }}
      >
        <fieldset
          disabled={limit?.code === "AccountLocked"}
          className="grid min-w-0 gap-5"
        >
          {/* Tells a password manager which account this is. */}
          <input
            type="text"
            autoComplete="username"
            value={email ?? ""}
            readOnly
            hidden
          />
          <PasswordField
            label={en["auth.field.password"]}
            autoComplete="current-password"
            error={form.formState.errors.password?.message}
            {...form.register("password")}
          />
          <SubmitButton loading={busy} blocked={limit !== null}>
            {en["auth.link.submit"]}
          </SubmitButton>
        </fieldset>
      </AuthForm>
      <Button
        variant="secondary"
        size="lg"
        disabled={!hydrated}
        onClick={() => {
          providerReturnTo.clear();
          router.replace("/sign-in");
        }}
      >
        {en["action.cancel"]}
      </Button>
    </div>
  );
}
