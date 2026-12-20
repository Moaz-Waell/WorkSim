"use client";

import { LazyMotion } from "motion/react";
import type { ReactNode } from "react";

const loadFeatures = () =>
  import("@/design/motion-features").then((module) => module.default);

/**
 * Wraps the part of a component that moves with Motion, not the app: the 46 KB of features
 * load when the first scope appears, so a page without one pays nothing (FU-022). Use `m`
 * from "motion/react-m" inside; `strict` rejects the full `motion` component. Under reduced
 * motion (`useReducedMotion`), render the plain element instead of a scope.
 */
export function MotionScope({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      {children}
    </LazyMotion>
  );
}
