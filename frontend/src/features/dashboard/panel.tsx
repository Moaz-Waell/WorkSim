import { useId, type ReactNode } from "react";

import { ErrorState } from "@/components/patterns/error-state";
import { en } from "@/content/strings/en";
import type { ApiError } from "@/lib/api/contracts";

interface PanelProps {
  title: string;
  /** Beside the title, such as a count. */
  note?: ReactNode;
  children: ReactNode;
}

/** One part of the right column. */
export function Panel({ title, note, children }: PanelProps) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="min-w-0 border border-line-strong bg-surface"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line-strong px-4 py-2.5">
        <h2 id={id} className="type-heading-sm">
          {title}
        </h2>
        {note}
      </div>
      {children}
    </section>
  );
}

interface LoadErrorProps {
  cause: string;
  /** Unknown while it tries again. */
  error: ApiError | undefined;
  retrying: boolean;
  onRetry: () => void;
}

/** One part could not load. It says so in its own place, and the rest of the page goes on. */
export function LoadError({ cause, error, retrying, onRetry }: LoadErrorProps) {
  return (
    <ErrorState
      cause={cause}
      remedy={en["loadError.remedy"]}
      status={error?.status}
      reference={error?.reference}
      retrying={retrying}
      onRetry={onRetry}
    />
  );
}
