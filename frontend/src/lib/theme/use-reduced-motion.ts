"use client";

import { useSyncExternalStore } from "react";

import { onReducedMotionChange, prefersReducedMotion } from "./theme";

/**
 * The only reduced-motion check for components: true when the OS asks for it or the
 * setting is "Always reduce" (§2.7.3). Motion's own hook knows the OS query only, so
 * ESLint bans it. In CSS, use the `motion-safe:` and `motion-reduce:` variants.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    onReducedMotionChange,
    prefersReducedMotion,
    () => false,
  );
}
