"use client";

import { LazyMotion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";

import { useReducedMotion } from "@/lib/theme/use-reduced-motion";

const loadFeatures = () =>
  import("@/design/motion-features").then((module) => module.default);

/**
 * Once in the root layout. Components use `m` from "motion/react-m"; `strict` rejects the
 * full `motion` component, which would put every feature in the first load.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion={reduced ? "always" : "never"}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
