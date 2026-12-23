"use client";

import { useEffect, useState } from "react";

/** "14:52", as in "Try again in 14:52." */
export const minutesAndSeconds = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${`${seconds % 60}`.padStart(2, "0")}`;

const secondsUntil = (time: number) =>
  Math.max(0, Math.ceil((time - Date.now()) / 1000));

/**
 * Whole seconds until a point in time, down to 0. It is worked out from the clock on every
 * tick and not counted down, so a tab that slept shows the right value at once.
 */
export function useCountdown(until: number): number {
  const [state, setState] = useState({ until, left: secondsUntil(until) });
  // A new end shows with the same render and not one tick later.
  const left = state.until === until ? state.left : secondsUntil(until);

  useEffect(() => {
    const tick = () => {
      const next = secondsUntil(until);
      setState({ until, left: next });
      if (next === 0) clearInterval(timer);
    };
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [until]);

  return left;
}
