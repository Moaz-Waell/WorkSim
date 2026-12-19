import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const TONES = {
  neutral: "border-line-strong bg-surface text-ink-muted",
  primary: "border-transparent bg-primary-soft text-primary-soft-fg",
  success: "border-transparent bg-success-soft text-success",
  warning: "border-transparent bg-warning-soft text-warning",
  danger: "border-transparent bg-danger-soft text-danger",
  dusk: "border-transparent bg-dusk-soft text-dusk",
};

export type BadgeTone = keyof typeof TONES;

interface BadgeProps {
  tone?: BadgeTone;
  /** Required with a tone: colour alone never carries the meaning. */
  icon?: ReactNode;
  children: ReactNode;
}

/** The base for status chips. P0.4 maps the domain values to it. */
export function Badge({ tone = "neutral", icon, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "type-label inline-flex h-5 items-center gap-1 rounded-xs border px-1.5 whitespace-nowrap",
        TONES[tone],
      )}
    >
      {icon && (
        <span aria-hidden className="inline-flex [&>svg]:size-3.5">
          {icon}
        </span>
      )}
      {children}
    </span>
  );
}

/** A number such as unread items. Give the reading in `label`: "3 unread". */
export function CountBadge({ count, label }: { count: number; label: string }) {
  return (
    <span className="type-mono-sm inline-flex h-5 min-w-5 items-center justify-center rounded-pill bg-primary px-1.5 text-primary-fg tabular-nums">
      <span aria-hidden>{count > 99 ? "99+" : count}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
