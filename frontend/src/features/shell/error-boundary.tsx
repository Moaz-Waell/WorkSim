"use client";

import { useEffect, useState } from "react";

import { onDemand } from "@/lib/on-demand";

import type { ErrorSheetProps } from "./error-sheet";

/** When even the sheet cannot be loaded, for example offline. Needs nothing else. */
function PlainSheet({ reference, onRetry }: ErrorSheetProps) {
  return (
    <div role="alert">
      <h1>Something went wrong on our side.</h1>
      <p>Check your connection, then try again.</p>
      <button type="button" onClick={onRetry}>
        Try again
      </button>
      <p>Reference: {reference}</p>
    </div>
  );
}

const ErrorSheet = onDemand<ErrorSheetProps>(() =>
  import("./error-sheet").catch(() => ({ default: PlainSheet })),
);

const field = (error: unknown, name: "digest" | "reference") => {
  const value =
    typeof error === "object" && error !== null
      ? (error as Record<string, unknown>)[name]
      : undefined;
  return typeof value === "string" ? value : undefined;
};

export interface BoundaryProps {
  error: unknown;
  retry: () => void;
}

/**
 * S-71. Next.js ships an error boundary with every page, so this part is tiny and the sheet
 * loads when something fails. The reference is the digest in the server log or the
 * correlation id of the API. An error of the browser has neither, so it gets an id here,
 * written to the console together with it and under the same "Reference: …" label.
 */
export function ErrorBoundaryView({ error, retry }: BoundaryProps) {
  const [ownId] = useState(() => crypto.randomUUID().slice(0, 8));
  const known = field(error, "digest") ?? field(error, "reference");
  const reference = known ?? ownId;

  useEffect(() => {
    if (!known) console.error(`Reference: ${ownId}`, error);
  }, [error, known, ownId]);

  return <ErrorSheet reference={reference} onRetry={retry} />;
}
