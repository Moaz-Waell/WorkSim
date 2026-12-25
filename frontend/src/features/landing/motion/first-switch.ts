import { headerHeight, isInStory } from "./scroll-anchor";

/** Without `scrollend` (Safari before 26.2): a scroll is over after this time without an event. */
const QUIET = 150;

/** The browser puts the reader back within a few frames. A link never does. */
const RESTORED = 1000;

/**
 * Calls `pin` once, as soon as the code of the story is there and the change of form does not
 * happen in front of the reader. A reader who is not in the story does not wait. One who is, or
 * who comes in before the code, has to leave it first, and the scroll has to end.
 */
export function whenOutside(
  story: Element,
  load: () => Promise<void>,
  pin: () => void,
): () => void {
  const inside = () => isInStory(story.getBoundingClientRect(), headerHeight());
  const hasScrollEnd = "onscrollend" in window;
  let over = false;
  let wasInside = inside();
  let scrolling = false;
  let last = window.scrollY;
  let quiet: number | undefined;

  const attempt = async () => {
    if (over) return;
    await load().then(
      () => {
        if (over || inside()) return;
        // The page can have moved before its scroll event comes.
        if (wasInside && (scrolling || window.scrollY !== last)) return;
        stop();
        pin();
      },
      // The list stays. The end of the next scroll tries again.
      () => {},
    );
  };
  const onScrollEnd = () => {
    scrolling = false;
    // After a jump this is still the frame that shows the new place. Paint it first: together
    // with the change of form, the jump would count as a layout shift.
    requestAnimationFrame(() => requestAnimationFrame(() => void attempt()));
  };
  const onScroll = () => {
    scrolling = true;
    last = window.scrollY;
    wasInside ||= inside();
    if (hasScrollEnd) return;
    window.clearTimeout(quiet);
    quiet = window.setTimeout(onScrollEnd, QUIET);
  };
  const stop = () => {
    over = true;
    window.clearTimeout(quiet);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("scrollend", onScrollEnd);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  if (hasScrollEnd) window.addEventListener("scrollend", onScrollEnd);
  void attempt();
  return stop;
}

/**
 * For a reader who left the page while the story was a list. Back mounts the page first and
 * scrolls to `top` a little later, and that place is right only in the list. Calls `pin` once.
 */
export function whenRestored(top: number, pin: () => void): () => void {
  const isThere = () => Math.abs(window.scrollY - top) <= 1;
  const finish = () => {
    stop();
    pin();
  };
  const onScroll = () => {
    if (isThere()) finish();
  };
  const limit = window.setTimeout(finish, isThere() ? 0 : RESTORED);
  const stop = () => {
    window.clearTimeout(limit);
    window.removeEventListener("scroll", onScroll);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  return stop;
}
