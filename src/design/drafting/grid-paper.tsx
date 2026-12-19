import { useId } from "react";

import { cn } from "@/lib/utils";

const CELL = 8;

interface GridPaperProps {
  /** How many small squares lie between two heavier lines. */
  density?: 5 | 10;
  className?: string;
}

/**
 * Drafting grid that fills its positioned parent. Only for marketing, onboarding and
 * empty states (WS-SLOP-15).
 */
export function GridPaper({ density = 5, className }: GridPaperProps) {
  const id = useId();
  const block = CELL * density;
  const minor = Array.from({ length: density - 1 }, (_, i) => (i + 1) * CELL);
  return (
    <svg
      aria-hidden
      className={cn("absolute inset-0 size-full text-grid", className)}
    >
      <defs>
        <pattern
          id={id}
          width={block}
          height={block}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={minor.map((at) => `M${at} 0V${block}M0 ${at}H${block}`).join("")}
            fill="none"
            stroke="currentColor"
            strokeWidth={0.5}
          />
          <path
            d={`M0 0V${block}M0 0H${block}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
