import { stepAt, STORY_LENGTH } from "@/features/landing/scene/scene-progress";

/** Where the reader is: before the story, in one of its steps, or after it. */
export type Place =
  | { at: "before" }
  | { at: "step"; step: number }
  | { at: "after"; top: number };

interface Box {
  top: number;
  bottom: number;
}

/** In the stacked form. `line` is the lower edge of the header. */
export function placeInList(
  story: Box,
  steps: readonly Box[],
  after: number,
  line: number,
): Place {
  // A few pixels of tolerance: browsers land on whole or on half pixels.
  if (story.top > line + 1) return { at: "before" };
  if (story.bottom <= line + 1) return { at: "after", top: after };
  const step = steps.findLastIndex(({ top }) => top <= line + 1);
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

const nextSection = (story: Element) =>
  story.closest("[data-section]")?.nextElementSibling;

export const afterStory = (story: Element) => top(nextSection(story));

export const steps = (story: Element) => [
  ...story.querySelectorAll<HTMLElement>("[data-step]"),
];

export const headerHeight = () =>
  document.querySelector("header")?.getBoundingClientRect().height ?? 0;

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
    onPlace(
      placeInList(
        story.getBoundingClientRect(),
        steps(story).map((step) => step.getBoundingClientRect()),
        afterStory(story),
        headerHeight(),
      ),
    );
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
  if (place.at === "before") return;
  const target =
    place.at === "after"
      ? window.scrollY + afterStory(story) - place.top
      : stepTop(place.step);
  if (Math.abs(target - window.scrollY) >= 1) {
    window.scrollTo({ top: target, behavior: "instant" });
  }
}
