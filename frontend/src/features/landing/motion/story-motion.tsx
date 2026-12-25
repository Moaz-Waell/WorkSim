"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";

import { SHEET } from "@/design/illustrations/sprint-machine";
import { onDemand } from "@/lib/on-demand";

import { canPin, WIDE } from "./capabilities";
import { whenOutside, whenRestored } from "./first-switch";
import {
  followList,
  headerHeight,
  lookAtList,
  steps,
  type Place,
} from "./scroll-anchor";
import {
  useFits,
  useHydrating,
  useMotionAllowed,
  usePageLoaded,
} from "./use-landing-motion";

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

/** How far the page was scrolled when the reader last left it with the story as a list. */
let leftList: number | undefined;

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
  const canBePinned = useFits(fits);

  const place = useRef<Place>({ at: "before" });
  useEffect(
    () =>
      followList(story.current!, (now) => {
        place.current = now;
      }),
    [],
  );

  // The first change of form after a full page load does not happen in front of a reader who
  // is in the story (FU-040). A change of the window or of the motion setting ends the wait.
  // When a link or Back has opened the page, it had loaded before and nothing waits, except
  // for the scroll position of a list.
  const loaded = usePageLoaded();
  const hydrating = useHydrating();
  const [restore] = useState(hydrating ? undefined : leftList);
  const [waits, setWaits] = useState(hydrating || restore !== undefined);
  if (waits && loaded && !motion) setWaits(false);
  /** The size of a window in which the story could not be pinned after the page had loaded. */
  const tooSmall = useRef<string>(undefined);
  useEffect(() => {
    if (!waits || !loaded) return;
    const size = `${window.innerWidth}x${window.innerHeight}`;
    if (!canBePinned) {
      tooSmall.current = size;
      return;
    }
    // At once: the reader must not scroll between the last look and the change.
    const pin = () => flushSync(() => setWaits(false));
    if (tooSmall.current !== undefined && tooSmall.current !== size) {
      // The window has changed. The place is the one from before: the text has moved by now.
      queueMicrotask(pin);
      return;
    }
    const root = story.current!;
    const lookAndPin = () => {
      place.current = lookAtList(root);
      pin();
    };
    return restore === undefined
      ? whenOutside(root, StoryTimeline.preload, lookAndPin)
      : whenRestored(restore, lookAndPin);
  }, [waits, loaded, canBePinned, restore]);
  // A layout effect: at its cleanup the page still has its length and its place.
  useLayoutEffect(() => {
    const root = story.current!;
    return () => {
      const isList = root.dataset.pinned === undefined;
      leftList = isList && window.scrollY > 0 ? window.scrollY : undefined;
    };
  }, []);
  const pinned = canBePinned && !waits;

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
