"use client";

import { useEffect, useState, type ReactNode } from "react";

import { en } from "@/content/strings/en";
import { moment } from "@/design/motion";
import { cn } from "@/lib/utils";

/** One grey block. The size comes from the text or control it stands for. */
function Bar({ className }: { className?: string }) {
  return <div className={cn("rounded-xs bg-line", className)} />;
}

/** A bar inside the line box of its text, so that the height stays the same. */
function TextBar({ line = "h-5", width }: { line?: string; width: string }) {
  return (
    <div className={cn("flex items-center", line)}>
      <Bar className={cn("h-2.5", width)} />
    </div>
  );
}

const times = (count: number, render: (index: number) => ReactNode) =>
  Array.from({ length: count }, (_, index) => render(index));

const WIDTHS = ["w-full", "w-11/12", "w-full", "w-4/5", "w-2/3"];
const CODE = ["w-1/3", "w-1/2", "w-3/5", "w-2/5", "w-1/4", "w-1/2", "w-1/5"];
const INDENT = ["", "ml-4", "ml-8", "ml-8", "ml-4", "ml-4", ""];

const pick = (list: string[], index: number) => list[index % list.length]!;

function TicketCard() {
  return (
    <div className="grid gap-1 rounded-md border border-line bg-surface p-3">
      <TextBar line="h-4" width="w-16" />
      <TextBar width="w-full" />
      <TextBar width="w-2/3" />
      <div className="flex items-center justify-between">
        <Bar className="size-6 rounded-pill" />
        <TextBar line="h-4" width="w-12" />
      </div>
    </div>
  );
}

const LAYOUTS = {
  text: (count: number) =>
    times(count, (i) => <TextBar key={i} width={pick(WIDTHS, i)} />),
  card: (count: number) => (
    <div className="grid gap-2">
      {times(count, (i) => (
        <TicketCard key={i} />
      ))}
    </div>
  ),
  // The row height of a comfortable Table.
  "table-row": (count: number) =>
    times(count, (i) => (
      <div
        key={i}
        className="grid h-11 grid-cols-[2fr_1fr_1fr] items-center gap-6 border-b border-line px-3"
      >
        <Bar className={cn("h-2.5", pick(WIDTHS, i + 3))} />
        <Bar className="h-2.5 w-3/4" />
        <Bar className="h-2.5 w-1/3 justify-self-end" />
      </div>
    )),
  "board-column": (count: number) => (
    <div className="grid gap-2 rounded-md bg-surface-sunken p-2">
      <div className="flex h-8 items-center justify-between px-1">
        <Bar className="h-2.5 w-20" />
        <Bar className="h-2.5 w-8" />
      </div>
      {times(count, (i) => (
        <TicketCard key={i} />
      ))}
    </div>
  ),
  editor: (count: number) => (
    <div className="border border-line bg-surface">
      <div className="flex h-9 items-center gap-6 border-b border-line bg-surface-sunken px-4">
        <Bar className="h-2.5 w-24" />
        <Bar className="h-2.5 w-20" />
      </div>
      <div className="grid grid-cols-[48px_minmax(0,1fr)] py-2">
        <div className="grid justify-items-end border-r border-line pr-3">
          {times(count, (i) => (
            <TextBar key={i} width="w-3" />
          ))}
        </div>
        <div className="pl-4">
          {times(count, (i) => (
            <div key={i} className={pick(INDENT, i)}>
              <TextBar width={pick(CODE, i)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  ),
};

export type SkeletonVariant = keyof typeof LAYOUTS;

const COUNTS: Record<SkeletonVariant, number> = {
  text: 3,
  card: 1,
  "table-row": 5,
  "board-column": 3,
  editor: 12,
};

interface SkeletonProps {
  variant: SkeletonVariant;
  /** Lines, cards or rows: as many as the content will probably have. */
  count?: number;
  className?: string;
}

/**
 * Stands in for content that loads. It shows nothing for the first 300 ms (UI-59), because
 * a quick flash of grey is worse than a short wait.
 */
export function Skeleton({
  variant,
  count = COUNTS[variant],
  className,
}: SkeletonProps) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), moment.skeletonDelay);
    return () => clearTimeout(timer);
  }, []);

  if (!late) return null;
  return (
    <div
      data-skeleton={variant}
      className={cn("relative overflow-hidden", className)}
    >
      <span role="status" className="sr-only">
        {en["state.loading"]}
      </span>
      <div aria-hidden>{LAYOUTS[variant](count)}</div>
      <div
        aria-hidden
        data-scan-line
        className="absolute inset-0 hidden border-l-2 border-primary/30 motion-safe:block motion-safe:animate-scan"
      />
    </div>
  );
}
