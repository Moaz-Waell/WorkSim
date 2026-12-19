import type { ReactNode } from "react";

import { CornerTicks } from "@/design/drafting/corner-ticks";
import { GridPaper } from "@/design/drafting/grid-paper";

type HeadingLevel = 1 | 2 | 3 | 4;

/** The sheet that a page-size state is drawn on. */
export function StateSheet({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex justify-center border border-line-strong bg-surface px-10 py-8 max-sm:px-4">
      <GridPaper />
      <CornerTicks />
      <div className="relative">{children}</div>
    </div>
  );
}

/** Two thirds of the size, with the strokes still 1.5 px wide on screen. */
export function InlineDrawing({ children }: { children: ReactNode }) {
  return <div className="w-40 [&>svg]:stroke-[2.25px]">{children}</div>;
}

interface EmptyStateProps {
  /** Inside a panel, or as the content of a whole page. */
  variant?: "inline" | "page";
  /** One of src/design/illustrations. */
  illustration?: ReactNode;
  /** One sentence that says what belongs here. */
  message: string;
  /** One button or link: the next step. */
  action?: ReactNode;
  /** For the page variant, where the message is the heading. */
  headingLevel?: HeadingLevel;
}

/** Nothing here yet, and what to do about it (UI-59). */
export function EmptyState({
  variant = "inline",
  illustration,
  message,
  action,
  headingLevel = 1,
}: EmptyStateProps) {
  if (variant === "inline") {
    return (
      <div className="grid justify-items-center gap-3 px-4 py-8 text-center">
        {illustration && <InlineDrawing>{illustration}</InlineDrawing>}
        <p className="text-ink-muted">{message}</p>
        {action}
      </div>
    );
  }
  const Heading = `h${headingLevel}` as const;
  return (
    <div className="grid max-w-140 justify-items-start gap-6">
      {illustration && <StateSheet>{illustration}</StateSheet>}
      <Heading className="type-heading-xl">{message}</Heading>
      {action}
    </div>
  );
}
