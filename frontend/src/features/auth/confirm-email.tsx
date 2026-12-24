"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { ErrorState } from "@/components/patterns/error-state";
import { Skeleton } from "@/components/patterns/skeleton";
import { buttonStyles } from "@/components/ui/button-styles";
import { en } from "@/content/strings/en";
import { errors } from "@/content/strings/errors";
import { Stamp } from "@/design/drafting/stamp";
import { ApiError, type ProfileView } from "@/lib/api/contracts";
import { useVerifyEmail } from "@/lib/api/query/use-auth";
import { useRefreshMe } from "@/lib/api/query/use-me";
import { ROLE_HOME, signInPath } from "@/lib/session/roles";

import { ResendButton } from "./resend-button";
import { oneTimeToken } from "./use-one-time-token";

type Outcome =
  | { is: "verified" }
  /** With the profile as it is now, or null for a visitor. */
  | { is: "badLink"; me: ProfileView | null }
  | { is: "failed"; error: ApiError };

/** S-12, behind the link of the email (UC-01, steps 12 to 15). */
export function ConfirmEmail() {
  const { mutateAsync: verify } = useVerifyEmail();
  const refreshMe = useRefreshMe();
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [retrying, setRetrying] = useState(false);
  const asked = useRef(false);

  const check = useCallback(async (): Promise<Outcome> => {
    const badLink = async (): Promise<Outcome> => ({
      is: "badLink",
      // Asked again: the first link may have been used in another tab a moment ago.
      me: await refreshMe(),
    });
    const token = oneTimeToken.read();
    if (!token) return badLink();
    try {
      await verify(() => token);
    } catch (reason) {
      const error =
        reason instanceof ApiError ? reason : new ApiError("InternalError");
      // The token may still be good, so it stays for "Try again".
      if (error.code !== "NotFound") return { is: "failed", error };
      oneTimeToken.drop();
      return badLink();
    }
    oneTimeToken.drop();
    return { is: "verified" };
  }, [refreshMe, verify]);

  useEffect(() => {
    // Strict Mode runs an effect twice, and the link works once (R11).
    if (asked.current) return;
    asked.current = true;
    void check().then(setOutcome);
  }, [check]);

  if (!outcome) {
    return (
      <div className="grid gap-6">
        <h1 className="type-heading-xl">{en["auth.verify.checking"]}</h1>
        <Skeleton variant="text" />
      </div>
    );
  }
  if (outcome.is === "failed") {
    const { code, status, reference } = outcome.error;
    const [cause = "", ...rest] = errors[code].split(/(?<=\.) /);
    return (
      <ErrorState
        variant="page"
        cause={cause}
        remedy={rest.join(" ")}
        status={status}
        reference={reference}
        retrying={retrying}
        onRetry={() => {
          setRetrying(true);
          void check().then((next) => {
            setOutcome(next);
            setRetrying(false);
          });
        }}
      />
    );
  }
  if (outcome.is === "verified") {
    return (
      <Result
        before={<Stamp kind="verified" arriving />}
        title={en["auth.verify.done"]}
      >
        <Link
          href="/catalog"
          tabIndex={0}
          className={buttonStyles({ variant: "primary", size: "lg" })}
        >
          {en["auth.verify.goToCatalog"]}
        </Link>
      </Result>
    );
  }
  const { me } = outcome;
  if (me?.emailVerified) {
    return (
      <Result title={en["auth.verify.already"]}>
        <Link
          href={ROLE_HOME[me.role]}
          tabIndex={0}
          className={buttonStyles({ variant: "primary", size: "lg" })}
        >
          {
            en[
              me.role === "proctor"
                ? "action.goToProctorPortal"
                : "action.goToDashboard"
            ]
          }
        </Link>
      </Result>
    );
  }
  if (me) {
    return (
      <Result title={en["auth.badLink"]}>
        <ResendButton user={me.id} />
      </Result>
    );
  }
  return (
    <Result title={en["auth.badLink"]} text={en["auth.badLink.signIn"]}>
      <Link
        href={signInPath("/verify-email")}
        tabIndex={0}
        className={buttonStyles({ variant: "primary", size: "lg" })}
      >
        {en["action.signIn"]}
      </Link>
    </Result>
  );
}

/** What came of a link: it takes the focus, so that it is read out, and shows the way on. */
export function Result({
  before,
  title,
  text,
  children,
}: {
  before?: ReactNode;
  title: string;
  text?: string;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className="grid justify-items-start gap-6">
      {before}
      <div className="grid gap-2">
        {/* Nobody can tab to it, so it needs no ring. */}
        <h1
          ref={heading}
          tabIndex={-1}
          className="type-heading-xl outline-none"
        >
          {title}
        </h1>
        {text && <p className="type-body-lg text-ink-muted">{text}</p>}
      </div>
      {children}
    </div>
  );
}
