"use client";

import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { useEffect, useRef, useState } from "react";

import { Banner } from "@/components/patterns/banner";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import type { ApiError } from "@/lib/api/contracts";

import { minutesAndSeconds, useCountdown } from "./use-countdown";

/** An error of the whole form, which blames no field. It is read out when it appears. */
export function FormMessage({ children }: { children: string }) {
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-sm border border-danger bg-danger-soft px-3 py-2 text-ink"
    >
      <WarningCircleIcon
        size={20}
        aria-hidden
        className="shrink-0 text-danger"
      />
      {children}
    </p>
  );
}

/** A refusal that ends by itself. `until` is in ms since 1970. */
export interface SignInLimit {
  code: "AccountLocked" | "RateLimited";
  until: number;
}

export function limitOf({ code, retryAfter }: ApiError): SignInLimit | null {
  if (code !== "AccountLocked" && code !== "RateLimited") return null;
  return retryAfter ? { code, until: Date.now() + retryAfter * 1000 } : null;
}

const textOf = (code: SignInLimit["code"], seconds: number) =>
  code === "AccountLocked"
    ? format(en["auth.locked"], { time: minutesAndSeconds(seconds) })
    : format(en["auth.rateLimited"], { seconds });

/**
 * The refusal with its countdown (UI-14). It takes the focus, because the form behind it is
 * disabled, and is read once then. After that a screen reader hears each new minute, and
 * not the seconds.
 */
export function LimitNotice({
  limit: { code, until },
  onEnd,
}: {
  limit: SignInLimit;
  onEnd: () => void;
}) {
  const left = useCountdown(until);
  const element = useRef<HTMLDivElement>(null);
  const minutes = Math.ceil(left / 60);
  const firstMinutes = useRef(minutes);
  // As it was at the start: a name that ticks would be read out again each second.
  const [name] = useState(() => textOf(code, left));

  useEffect(() => element.current?.focus(), []);
  useEffect(() => {
    if (left === 0) onEnd();
  }, [left, onEnd]);

  return (
    <div
      ref={element}
      tabIndex={-1}
      role="group"
      aria-label={name}
      className="overflow-hidden rounded-sm border border-b-0 border-danger outline-none"
    >
      <div aria-hidden className="tabular-nums">
        <Banner tone="danger" message={textOf(code, left)} />
      </div>
      <MinuteReader minutes={minutes} code={code} first={firstMinutes} />
    </div>
  );
}

function MinuteReader({
  minutes,
  code,
  first,
}: {
  minutes: number;
  code: SignInLimit["code"];
  first: { readonly current: number };
}) {
  const region = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (code !== "AccountLocked" || minutes === first.current) return;
    region.current!.textContent = format(en["auth.lockedMinutes"], { minutes });
  }, [code, minutes, first]);
  return <p ref={region} aria-live="polite" className="sr-only" />;
}
