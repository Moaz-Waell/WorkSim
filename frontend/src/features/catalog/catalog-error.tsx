"use client";

import { ErrorState } from "@/components/patterns/error-state";
import { errors } from "@/content/strings/errors";
import type { ApiError } from "@/lib/api/contracts";

interface CatalogErrorProps {
  error: ApiError;
  retrying: boolean;
  onRetry: () => void;
}

/** The catalog did not load (UC-09 A5). Both screens live from the same request. */
export function CatalogError({ error, retrying, onRetry }: CatalogErrorProps) {
  // The catalogue of errors has "{What happened}. {What to do}."
  const [cause = "", ...remedy] = errors[error.code].split(/(?<=\.) /);
  return (
    <ErrorState
      cause={cause}
      remedy={remedy.join(" ")}
      status={error.status}
      reference={error.reference}
      retrying={retrying}
      onRetry={onRetry}
    />
  );
}
