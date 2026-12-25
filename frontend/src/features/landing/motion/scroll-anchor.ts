import { stepAt, STORY_LENGTH } from "@/features/landing/scene/scene-progress";

/** Where the reader is: before the story, in one of its steps, or after it. */
export type Place =
  /** `top` is the heading above the story, if the reader has come as far as that. */
  | { at: "before"; top?: number }
  | { at: "step"; step: number }
  | { at: "after"; top: number };

interface Box {
  top: number;
  bottom: number;
}

/**
 * A heading less than this far below the header is what the reader reads: the end of the text
 * before it does not count. Less than the shortest step that has another one below it (234 px).
 */
const READING = 200;

/** The story crosses `line`, the lower edge of the header: its text is what the reader reads. */
export const isInStory = ({ top, bottom }: Box, line: number) =>
  // A few pixels of tolerance: browsers land on whole or on half pixels.
  top <= line + 1 && bottom > line + 1;

/**
 * In the stacked form. `next` is the section after the story, `line` the lower edge of the
 * header. The first step has to reach the line: nobody is pulled into the story.
 */
export function placeInList(
  story: Box & { heading: number },
  steps: readonly { top: number }[],
  next: { top: number; heading: number },
  line: number,
): Place {
  // The same tolerance as in `isInStory`.
  if (story.top > line + 1) return { at: "before", top: story.heading };
  if (story.bottom <= line + 1 || next.heading < line + READING) {
    return { at: "after", top: next.top };
  }
  const step = steps.findLastIndex(({ top }) => top < line + READING);
  return { at: "step", step: Math.max(step, 0) };
}

/** In the pinned form. */
export function placeInPin(position: number, after: number): Place {
  if (position <= 0) return { at: "before" };
  if (position >= STORY_LENGTH) return { at: "after", top: after };
  return { at: "step", step: stepAt(position) };
}

const top = (element: Element | null | undefined) =>
  element?.getBoundingClientRect().top ?? 0;

const section = (story: Element) => story.closest("[data-section]");

const nextSection = (story: Element) => section(story)?.nextElementSibling;

/** Without a heading there is nothing to come to. */
const headingOf = (part: Element | null | undefined) =>
  part?.querySelector("h2")?.getBoundingClientRect().top ?? Infinity;

export const afterStory = (story: Element) => top(nextSection(story));

export const steps = (story: Element) => [
  ...story.querySelectorAll<HTMLElement>("[data-step]"),
];

export const headerHeight = () =>
  document.querySelector("header")?.getBoundingClientRect().height ?? 0;

/** Where the reader is now, while the story is a list. */
export function lookAtList(story: Element): Place {
  const { top, bottom } = story.getBoundingClientRect();
  return placeInList(
    { top, bottom, heading: headingOf(section(story)) },
    steps(story).map((step) => step.getBoundingClientRect()),
    { top: afterStory(story), heading: headingOf(nextSection(story)) },
    headerHeight(),
  );
}

/**
 * Keeps the place of the reader up to date while the story is a list. After a resize it is
 * too late to look: the text has moved by then, and the page has not.
 */
export function followList(
  story: HTMLElement,
  onPlace: (place: Place) => void,
) {
  const look = () => {
    if (story.dataset.pinned !== undefined) return;
    onPlace(lookAtList(story));
  };
  look();
  const released = new MutationObserver(look);
  released.observe(story, { attributeFilter: ["data-pinned"] });
  window.addEventListener("scroll", look, { passive: true });
  return () => {
    released.disconnect();
    window.removeEventListener("scroll", look);
  };
}

/**
 * The story changes its height when it is pinned and when it is released. This puts the
 * reader back to the same place. `stepTop` says how far the page has to be scrolled for a step.
 */
export function restorePlace(
  story: Element,
  place: Place,
  stepTop: (step: number) => number,
): void {
  let target: number;
  if (place.at === "step") {
    target = stepTop(place.step);
  } else if (place.at === "after") {
    target = window.scrollY + afterStory(story) - place.top;
  } else {
    // In the hero nothing has to be put back. Below it, a wider window makes the hero lower,
    // and that would pull the reader into the story.
    const { top = Infinity } = place;
    if (window.scrollY <= 0 || top >= window.innerHeight) return;
    target = window.scrollY + headingOf(section(story)) - top;
  }
  if (Math.abs(target - window.scrollY) >= 1) {
    window.scrollTo({ top: target, behavior: "instant" });
  }
}
