"use client";

import { ErrorState } from "@/components/patterns/error-state";
import { errors } from "@/content/strings/errors";
import { JammedPlotter } from "@/design/illustrations/jammed-plotter";
import type { ApiError } from "@/lib/api/contracts";

interface SessionErrorProps {
  error: ApiError;
  retrying: boolean;
  onRetry: () => void;
}

/** The profile could not be loaded, so nobody knows yet who this is. */
export default function SessionError({
  error,
  retrying,
  onRetry,
}: SessionErrorProps) {
  const [cause = "", ...rest] = errors[error.code].split(/(?<=\.) /);
  return (
    <main id="main" tabIndex={-1} className="px-6 py-12 max-md:px-4">
      <ErrorState
        variant="page"
        illustration={<JammedPlotter />}
        cause={cause}
        remedy={rest.join(" ")}
        status={error.status}
        reference={error.reference}
        retrying={retrying}
        onRetry={onRetry}
      />
    </main>
  );
}
