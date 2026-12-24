"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";

import { SHEET } from "@/design/illustrations/sprint-machine";
import { onDemand } from "@/lib/on-demand";

import { canPin, WIDE } from "./capabilities";
import { followList, headerHeight, steps, type Place } from "./scroll-anchor";
import { useFits, useMotionAllowed } from "./use-landing-motion";

const StoryTimeline = onDemand(async () => ({
  default: (await import("./story-timeline")).StoryTimeline,
}));

/** From the first to the last child, without the padding of the stacked form. */
function extent(part: Element | null): number {
  const first = part?.firstElementChild;
  const last = part?.lastElementChild;
  if (!first || !last) return 0;
  return (
    last.getBoundingClientRect().bottom - first.getBoundingClientRect().top
  );
}

/** The height that the pinned form needs. The columns have the same widths in both forms. */
function tallestStep(story: Element): number {
  const width = story.getBoundingClientRect().width;
  const slot = ((width - 104) * (4 / 11) + 72) * (SHEET.height / SHEET.width);
  return Math.max(
    ...steps(story).map((step) =>
      Math.max(
        extent(step.querySelector("[data-panel]")),
        // The heading starts 6 px below the slot.
        slot + 6 + extent(step.querySelector("[data-copy]")),
      ),
    ),
  );
}

interface StoryMotionProps {
  /** The heading that names the story when the focus has to move to it. */
  labelledBy: string;
  children: ReactNode;
}

/** Pins the story while motion, the window and its height allow it (MO-01, R1). */
export function StoryMotion({ labelledBy, children }: StoryMotionProps) {
  const story = useRef<HTMLDivElement>(null);
  const motion = useMotionAllowed();
  const fits = useCallback(
    () =>
      motion &&
      window.innerWidth >= WIDE &&
      story.current !== null &&
      canPin({
        motion,
        width: window.innerWidth,
        height: window.innerHeight,
        header: headerHeight(),
        content: tallestStep(story.current),
      }),
    [motion],
  );
  const pinned = useFits(fits);

  const place = useRef<Place>({ at: "before" });
  useEffect(
    () =>
      followList(story.current!, (now) => {
        place.current = now;
      }),
    [],
  );
  return (
    <div
      ref={story}
      data-story
      // No scroll anchoring while pinned: when the pin comes late, WebKit takes it for content
      // that has moved, and scrolls on until the story is over.
      className="group/story data-pinned:flex data-pinned:h-[calc(100svh-var(--header))] data-pinned:items-center data-pinned:[overflow-anchor:none]"
    >
      {children}
      {pinned && (
        <StoryTimeline story={story} labelledBy={labelledBy} start={place} />
      )}
    </div>
  );
}
