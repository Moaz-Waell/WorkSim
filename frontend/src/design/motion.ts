/**
 * Motion tokens (UI_FRONTEND_PLAN.md §2.7.1), mirrored as CSS variables in tokens.css.
 * Durations are in milliseconds; Motion takes seconds, see `seconds`.
 */
export const duration = {
  instant: 80,
  fast: 140,
  base: 200,
  moderate: 280,
  slow: 420,
  /** Marketing and onboarding only. */
  storyMin: 700,
  storyMax: 1200,
} as const;

type Curve = readonly [number, number, number, number];

export const ease = {
  /** Enter and move. */
  standard: [0.2, 0, 0, 1],
  /** Leave. */
  exit: [0.4, 0, 1, 1],
  /** Line drawing. */
  draft: [0.65, 0, 0.35, 1],
} as const satisfies Record<string, Curve>;

export const spring = {
  snap: { type: "spring", stiffness: 520, damping: 40, mass: 0.9 },
  soft: { type: "spring", stiffness: 260, damping: 32 },
} as const;

/** For lists and test rows: the step between items, and the last item that adds one. */
export const stagger = { step: 24, max: 8 } as const;

/** Timings that the plan gives to one interaction (§2.7.4, §2.9) and not to a token. */
export const moment = {
  /** MO-05 */
  stamp: 240,
  /** MO-10: nothing shows before this, then a scan line crosses the skeleton. */
  skeletonDelay: 300,
  skeletonScan: 1600,
  /** UI-57 */
  toastLife: 5000,
  /** §2.7.3: the longest crossfade that replaces a movement under reduced motion. */
  reduced: 120,
} as const;

export const seconds = (milliseconds: number) => milliseconds / 1000;

export const cssEase = (curve: Curve) => `cubic-bezier(${curve.join(", ")})`;

export const staggerDelay = (index: number) =>
  Math.min(index, stagger.max - 1) * stagger.step;
