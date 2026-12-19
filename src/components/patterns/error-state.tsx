"use client";

import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";

import { InlineDrawing, StateSheet } from "./empty-state";

interface ErrorStateProps {
  variant?: "inline" | "page";
  illustration?: ReactNode;
  /** What happened, as a sentence in plain words. */
  cause: string;
  /** What the user can do, as a sentence. */
  remedy: string;
  onRetry: () => void;
  retrying?: boolean;
  /** The HTTP status and the correlation id. The id shows for a 5xx only (UI-58). */
  status?: number;
  reference?: string;
  headingLevel?: 1 | 2 | 3 | 4;
}

/** Cause, remedy and "Try again" (UI-58). */
export function ErrorState({
  variant = "inline",
  illustration,
  cause,
  remedy,
  onRetry,
  retrying,
  status = 0,
  reference,
  headingLevel = 1,
}: ErrorStateProps) {
  const retry = (
    <Button
      variant={variant === "page" ? "primary" : "secondary"}
      loading={retrying}
      onClick={onRetry}
    >
      {en["action.tryAgain"]}
    </Button>
  );
  const trace = status >= 500 && reference && (
    <p className="type-mono-sm text-ink-muted">
      {format(en["error.reference"], { id: reference })}
    </p>
  );

  if (variant === "inline") {
    return (
      <div className="grid justify-items-center gap-3 px-4 py-8 text-center">
        {illustration && <InlineDrawing>{illustration}</InlineDrawing>}
        <div role="alert" className="grid justify-items-center gap-1">
          <p className="type-body-strong flex items-start gap-1.5 text-danger">
            <WarningCircleIcon
              size={16}
              aria-hidden
              className="mt-0.5 shrink-0"
            />
            {cause}
          </p>
          <p className="text-ink-muted">{remedy}</p>
        </div>
        {retry}
        {trace}
      </div>
    );
  }
  const Heading = `h${headingLevel}` as const;
  return (
    <div className="grid max-w-140 justify-items-start gap-6">
      {illustration && <StateSheet>{illustration}</StateSheet>}
      <div role="alert" className="grid gap-2">
        <Heading className="type-heading-xl">{cause}</Heading>
        <p className="type-body-lg text-ink-muted">{remedy}</p>
      </div>
      {retry}
      {trace}
    </div>
  );
}
