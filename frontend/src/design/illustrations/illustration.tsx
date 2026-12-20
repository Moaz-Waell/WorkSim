import type { ReactNode } from "react";

import { staggerDelay } from "@/design/motion";
import { cn } from "@/lib/utils";

export interface IllustrationProps {
  /** Set it only when the drawing says something the text next to it does not. */
  title?: string;
  /** Draws the lines once when it appears. Reduced motion always shows the finished form. */
  draw?: boolean;
  className?: string;
}

interface FrameProps extends IllustrationProps {
  /** Larger drawings get a larger sheet, so that the strokes keep their width. */
  size?: readonly [width: number, height: number];
  children: ReactNode;
}

/**
 * The frame of every illustration (§2.8.2): 1.5 px strokes in the text colour and one
 * accent. The plain styles are the finished drawing; the animation only leads up to it.
 */
export function Illustration({
  title,
  draw = true,
  size: [width, height] = [240, 160],
  className,
  children,
}: FrameProps) {
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinejoin="round"
      data-draw={draw || undefined}
      {...(title
        ? { role: "img", "aria-label": title }
        : { "aria-hidden": true })}
      className={cn(
        "group/drawing h-auto max-w-full text-ink-muted",
        className,
      )}
    >
      {children}
    </svg>
  );
}

/** A pen stroke. `order` staggers the strokes. */
export function Line({ d, order = 0 }: { d: string; order?: number }) {
  return (
    <path
      d={d}
      pathLength={1}
      style={{ animationDelay: `${staggerDelay(order)}ms` }}
      className="motion-safe:group-data-draw/drawing:animate-draw"
    />
  );
}

/** Everything that is not a stroke appears once the lines are there. */
export function Detail({ children }: { children: ReactNode }) {
  return (
    <g
      style={{ animationDelay: "var(--dur-story-min)" }}
      className="motion-safe:group-data-draw/drawing:animate-appear"
    >
      {children}
    </g>
  );
}

/** The one accent of a drawing. */
export function Accent({
  cx,
  cy,
  r = 4,
}: {
  cx: number;
  cy: number;
  r?: number;
}) {
  return (
    <Detail>
      <circle cx={cx} cy={cy} r={r} fill="var(--signal)" stroke="none" />
    </Detail>
  );
}
