"use client";

import { onDemand } from "@/lib/on-demand";

import { useMotionAllowed } from "./use-landing-motion";

const HeadlineTimeline = onDemand(async () => ({
  default: (await import("./story-timeline")).HeadlineTimeline,
}));

/** Lets the headline with this id come in line by line, once, where motion is allowed. */
export function HeadlineReveal({ id }: { id: string }) {
  return useMotionAllowed() ? <HeadlineTimeline id={id} /> : null;
}
