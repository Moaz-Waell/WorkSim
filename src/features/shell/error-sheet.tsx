"use client";

import { ErrorState } from "@/components/patterns/error-state";
import { en } from "@/content/strings/en";
import { JammedPlotter } from "@/design/illustrations/jammed-plotter";

export interface ErrorSheetProps {
  /** Finds the error in the logs. */
  reference: string;
  onRetry: () => void;
}

export default function ErrorSheet({ reference, onRetry }: ErrorSheetProps) {
  return (
    <ErrorState
      variant="page"
      illustration={<JammedPlotter />}
      cause={en["system.errorCause"]}
      remedy={en["system.errorRemedy"]}
      status={500}
      reference={reference}
      onRetry={onRetry}
    />
  );
}
