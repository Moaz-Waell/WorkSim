"use client";

import { useSyncExternalStore } from "react";

import { toast } from "@/components/patterns/toast";
import { Button } from "@/components/ui/button";
import { en } from "@/content/strings/en";
import { errors } from "@/content/strings/errors";
import { format } from "@/content/strings/format";
import type { UserId } from "@/lib/api/contracts";
import { endsSession } from "@/lib/api/query/session-errors";
import { useResendVerification } from "@/lib/api/query/use-auth";
import { resendCooldown } from "@/lib/session/resend-cooldown";

import { minutesAndSeconds, useCountdown } from "./use-countdown";

/** "Resend link" with its countdown, the same in the banner and on the pages (UI-13). */
export function useResendLink(user: UserId | undefined) {
  const until = useSyncExternalStore(
    resendCooldown.subscribe,
    () => (user ? resendCooldown.until(user) : 0),
    () => 0,
  );
  const left = useCountdown(until);
  const { isPending, mutate } = useResendVerification(user);

  return {
    label:
      left > 0
        ? format(en["auth.verify.countdown"], { time: minutesAndSeconds(left) })
        : en["action.resendLink"],
    loading: isPending,
    disabledReason: left > 0 ? en["auth.verify.waitReason"] : undefined,
    onClick: () =>
      mutate(undefined, {
        onSuccess: () => toast.success(en["auth.verify.sentAgain"]),
        onError: (error) => {
          // The countdown and M-14 say it already.
          if (error.code === "RateLimited" || endsSession(error)) return;
          toast.error(errors[error.code]);
        },
      }),
  };
}

export function ResendButton({ user }: { user: UserId }) {
  const { label, ...button } = useResendLink(user);
  return (
    <Button variant="secondary" size="lg" {...button}>
      {label}
    </Button>
  );
}
