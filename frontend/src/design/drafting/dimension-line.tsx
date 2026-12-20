import { cn } from "@/lib/utils";

interface DimensionLineProps {
  /** Printed at the two ends. */
  from: string;
  to: string;
  /** What the distance measures. */
  label: string;
  className?: string;
}

const line = "h-px flex-1 bg-ink-muted";
const end = "h-3 w-px shrink-0 bg-ink-muted";
const arrow = "size-0 border-y-3 border-y-transparent";

/** An annotated distance, such as "14 Dec, 10 business days, 25 Dec". */
export function DimensionLine({
  from,
  to,
  label,
  className,
}: DimensionLineProps) {
  return (
    <span
      className={cn("type-mono-sm flex items-center gap-2 text-ink", className)}
    >
      <span>{from}</span>
      <span className="flex min-w-8 flex-1 items-center">
        <span aria-hidden className={end} />
        <span
          aria-hidden
          className={cn(arrow, "border-r-6 border-r-ink-muted")}
        />
        <span aria-hidden className={line} />
        <span className="px-2">{label}</span>
        <span aria-hidden className={line} />
        <span
          aria-hidden
          className={cn(arrow, "border-l-6 border-l-ink-muted")}
        />
        <span aria-hidden className={end} />
      </span>
      <span>{to}</span>
    </span>
  );
}
