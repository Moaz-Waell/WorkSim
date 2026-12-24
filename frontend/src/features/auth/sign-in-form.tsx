"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { buttonStyles } from "@/components/ui/button-styles";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { en } from "@/content/strings/en";
import { errors } from "@/content/strings/errors";
import type { ApiError } from "@/lib/api/contracts";
import { useFederatedStart, useLogin } from "@/lib/api/query/use-auth";
import { cn } from "@/lib/utils";

import { AuthForm, useAuthForm } from "./auth-form";
import { PROVIDERS } from "./config";
import {
  FormMessage,
  limitOf,
  LimitNotice,
  type SignInLimit,
} from "./form-message";
import { PasswordField } from "./password-field";
import { signInSchema } from "./schemas";
import { SubmitButton } from "./submit-button";
import { returnToOfPage, useAfterSignIn } from "./use-after-sign-in";
import { useHydrated } from "./use-hydrated";

/** What the server can put into `?error=` after a trip to a provider (I-93). */
const REDIRECT_KEYS = [
  "federated_expired",
  "provider_unavailable",
  "email_unverified",
  "account_suspended",
  "account_locked",
  "provider_already_linked",
] as const;

/** Reads the key once and takes it out of the address, so a reload does not repeat it. */
function useRedirectError(): [string | null, () => void] {
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    const url = new URL(location.href);
    const value = url.searchParams.get("error");
    if (value === null) return;
    const key = REDIRECT_KEYS.find((known) => known === value);
    // Not while rendering: the server has no address, and after a client navigation the
    // router writes the new one only when it commits.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (key) setMessage(en[`auth.key.${key}`]);
    url.searchParams.delete("error");
    history.replaceState(null, "", url.pathname + url.search);
  }, []);
  return [message, useCallback(() => setMessage(null), [])];
}

/** The limit, and the focus back on the password when it is over. */
export function useSignInLimit(focusPassword: () => void) {
  const [limit, setLimit] = useState<SignInLimit | null>(null);
  const [ended, setEnded] = useState(false);
  const end = useCallback(() => {
    setLimit(null);
    setEnded(true);
  }, []);
  useEffect(() => {
    if (ended && !limit) focusPassword();
    // Once for each end, and not when the caller renders again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended, limit]);
  return { limit, setLimit, end };
}

/** S-10 (UC-02). */
export function SignInForm() {
  const form = useAuthForm(signInSchema);
  const router = useRouter();
  const hydrated = useHydrated();
  const afterSignIn = useAfterSignIn();
  const login = useLogin();
  const start = useFederatedStart();
  const [redirectError, clearRedirectError] = useRedirectError();
  const { limit, setLimit, end } = useSignInLimit(() =>
    form.setFocus("password"),
  );
  const [refusal, setRefusal] = useState<string | null>(null);
  const { email, password } = form.formState.errors;
  const busy = login.isPending || login.isSuccess;
  const message = refusal ?? redirectError;

  const refuse = (error: ApiError) => {
    const next = limitOf(error);
    if (next) setLimit(next);
    else if (error.code === "AccountSuspended") router.push("/suspended");
    else setRefusal(errors[error.code]);
  };

  return (
    <div className="grid gap-6">
      {limit && <LimitNotice key={limit.until} limit={limit} onEnd={end} />}
      {message && !limit && <FormMessage>{message}</FormMessage>}

      <AuthForm
        form={form}
        busy={busy || limit !== null}
        onSubmit={(values) => {
          // Read now: the address may change while the answer is on its way.
          const returnTo = returnToOfPage();
          setRefusal(null);
          clearRedirectError();
          login.mutate(() => values, {
            onSuccess: (session) => afterSignIn(session, returnTo),
            onError: refuse,
          });
        }}
      >
        <fieldset
          disabled={limit?.code === "AccountLocked"}
          className="grid min-w-0 gap-5"
        >
          <Field label={en["auth.field.email"]} error={email?.message}>
            <Input
              type="email"
              size="lg"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              {...form.register("email")}
            />
          </Field>
          <PasswordField
            label={en["auth.field.password"]}
            autoComplete="current-password"
            error={password?.message}
            {...form.register("password")}
          />
          <SubmitButton loading={busy} blocked={limit !== null}>
            {en["action.signIn"]}
          </SubmitButton>
        </fieldset>
      </AuthForm>

      <Link
        href="/forgot-password"
        tabIndex={0}
        className={cn(buttonStyles({ variant: "link" }), "justify-self-start")}
      >
        {en["auth.signIn.forgot"]}
      </Link>

      <p className="flex items-center gap-3 text-ink-muted before:h-px before:flex-1 before:bg-line-strong after:h-px after:flex-1 after:bg-line-strong">
        {en["auth.or"]}
      </p>
      {PROVIDERS.map(({ id, label }) => (
        <Button
          key={id}
          variant="secondary"
          size="lg"
          className="w-full"
          disabled={!hydrated}
          loading={start.isPending || start.isSuccess}
          onClick={() => {
            setRefusal(null);
            clearRedirectError();
            start.mutate(
              { provider: id, returnTo: returnToOfPage() },
              { onError: refuse },
            );
          }}
        >
          {en[label]}
        </Button>
      ))}

      <p className="flex flex-wrap items-center gap-x-2 border-t border-line pt-4 text-ink-muted">
        {en["auth.signIn.newHere"]}
        <Link
          href="/register"
          tabIndex={0}
          className={buttonStyles({ variant: "link" })}
        >
          {en["auth.signIn.register"]}
        </Link>
      </p>
    </div>
  );
}
