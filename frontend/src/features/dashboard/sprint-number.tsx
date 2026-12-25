"use client";

import { useLayoutEffect, useRef } from "react";

import { cssEase, duration, ease } from "@/design/motion";
import { prefersReducedMotion } from "@/lib/theme/theme";

const ROLL = { duration: duration.slow, easing: cssEase(ease.standard) };

interface SprintNumberProps {
  value: number;
  /** The number that rolls away, when the sprint has just advanced (MO-09). */
  from?: number;
}

/** The number of the sprint, like the wheel of a counter. */
export function SprintNumber({ value, from }: SprintNumberProps) {
  const next = useRef<HTMLSpanElement>(null);
  const last = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (from === undefined || prefersReducedMotion()) return;
    const rolls = [
      next.current?.animate(
        [{ transform: "translateY(100%)" }, { transform: "none" }],
        ROLL,
      ),
      last.current?.animate(
        [
          { opacity: 1, transform: "none" },
          { opacity: 1, transform: "translateY(-100%)" },
        ],
        ROLL,
      ),
    ];
    return () => rolls.forEach((roll) => roll?.cancel());
  }, [from, value]);

  return (
    <span
      data-sprint-number
      className="relative inline-block overflow-hidden align-top tabular-nums"
    >
      <span ref={next} className="inline-block">
        {value}
      </span>
      {from !== undefined && (
        <span ref={last} aria-hidden className="absolute inset-0 opacity-0">
          {from}
        </span>
      )}
    </span>
  );
}
