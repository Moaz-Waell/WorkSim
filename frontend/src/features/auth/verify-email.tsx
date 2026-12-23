"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { StateSheet } from "@/components/patterns/empty-state";
import { ErrorState } from "@/components/patterns/error-state";
import { Skeleton } from "@/components/patterns/skeleton";
import { buttonStyles } from "@/components/ui/button-styles";
import { en } from "@/content/strings/en";
import { errors } from "@/content/strings/errors";
import { Envelope } from "@/design/illustrations/envelope";
import { isSignedOut } from "@/lib/api/query/session-errors";
import { useMe } from "@/lib/api/query/use-me";
import { useShownError } from "@/lib/api/query/use-shown-error";
import { ROLE_HOME, signInPath } from "@/lib/session/roles";

import { ResendButton } from "./resend-button";

/** Enough to recognise the address, and not enough to read it over a shoulder. */
export const maskEmail = (email: string) =>
  `${email.charAt(0)}…${email.slice(email.lastIndexOf("@"))}`;

/** S-12, while the link is on its way (UC-01, steps 10 and A3). */
export function VerifyEmail() {
  const router = useRouter();
  const me = useMe();
  const error = useShownError(me);
  const leaveTo = me.data?.emailVerified
    ? ROLE_HOME[me.data.role]
    : error && isSignedOut(error)
      ? signInPath("/verify-email")
      : error?.code === "AccountSuspended"
        ? "/suspended"
        : null;

  useEffect(() => {
    if (leaveTo) router.replace(leaveTo);
  }, [leaveTo, router]);

  if (error && !leaveTo) {
    const [cause = "", ...rest] = errors[error.code].split(/(?<=\.) /);
    return (
      <ErrorState
        variant="page"
        cause={cause}
        remedy={rest.join(" ")}
        status={error.status}
        reference={error.reference}
        retrying={me.isFetching}
        onRetry={() => void me.refetch()}
      />
    );
  }
  if (!me.data || leaveTo) return <Skeleton variant="text" />;
  return (
    <div className="grid justify-items-start gap-6">
      <StateSheet>
        <Envelope />
      </StateSheet>
      <h1 className="type-heading-xl">{en["auth.verify.title"]}</h1>
      <p className="type-body-lg">
        {en["auth.verify.sentTo"]}{" "}
        <strong className="break-all">{maskEmail(me.data.email)}</strong>.{" "}
        {en["auth.verify.expires"]}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/dashboard"
          tabIndex={0}
          className={buttonStyles({ variant: "primary", size: "lg" })}
        >
          {en["auth.verify.continue"]}
        </Link>
        <ResendButton user={me.data.id} />
      </div>
    </div>
  );
}
