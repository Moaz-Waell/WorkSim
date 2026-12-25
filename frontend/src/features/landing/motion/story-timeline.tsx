"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";

import { duration, moment, seconds } from "@/design/motion";
import {
  stage,
  stepAt,
  STORY_LENGTH,
} from "@/features/landing/scene/scene-progress";

import { canReveal } from "./capabilities";
import { gsap, ScrollTrigger, SplitText, useGSAP } from "./gsap";
import {
  afterStory,
  headerHeight,
  placeInPin,
  restorePlace,
  steps,
  type Place,
} from "./scroll-anchor";

/** The part of a step in which its dimension line is drawn. */
const LINE = 0.3;

const FOCUSABLE =
  "a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]";

/**
 * Shows one step. The others are transparent: they leave the tab order, and a focus inside
 * one moves to the story itself. Returns a cleanup that gives every element its tabindex back.
 */
function createSwitch(story: HTMLElement) {
  const items = steps(story);
  const stops = items.map((item) =>
    [...item.querySelectorAll<HTMLElement>(FOCUSABLE)].map((element) => ({
      element,
      tabIndex: element.getAttribute("tabindex"),
    })),
  );
  const giveBack = (step: number) => {
    for (const { element, tabIndex } of stops[step]!) {
      if (tabIndex === null) element.removeAttribute("tabindex");
      else element.setAttribute("tabindex", tabIndex);
    }
  };
  let current: number | undefined;

  return {
    show(next: number) {
      if (next === current) return;
      current = next;
      items.forEach((item, step) => {
        item.toggleAttribute("data-active", step === next);
        if (step === next) return giveBack(step);
        if (item.contains(document.activeElement)) {
          story.focus({ preventScroll: true });
        }
        for (const { element } of stops[step]!) element.tabIndex = -1;
      });
    },
    end() {
      items.forEach((item, step) => {
        item.removeAttribute("data-active");
        giveBack(step);
      });
    },
  };
}

/** One step for each window of text, so that Page Down never passes over a step. */
const stepLength = () => window.innerHeight - headerHeight();

/** Turns the list into the pinned form. Returns what GSAP does not put back by itself. */
function pinStory(
  root: HTMLElement,
  labelledBy: string,
  start: Place,
  position: RefObject<number>,
) {
  const items = steps(root);
  const header = headerHeight();
  root.dataset.pinned = "";
  root.style.setProperty("--header", `${header}px`);
  root.tabIndex = -1;
  root.setAttribute("role", "group");
  root.setAttribute("aria-labelledby", labelledBy);
  const { show, end } = createSwitch(root);
  show(0);
  const focused = document.activeElement;

  // Not a part of the scroll: a reader who stops there would see half a stamp.
  const stamp = gsap.fromTo(
    root.querySelector("[data-stamp]"),
    { opacity: 0, scale: 1.12 },
    {
      opacity: 1,
      scale: 1,
      duration: seconds(moment.stamp),
      delay: seconds(duration.base),
      ease: "standard",
      paused: true,
    },
  );

  const follow = (trigger: ScrollTrigger) => {
    position.current = trigger.progress * STORY_LENGTH;
    const step = stepAt(position.current);
    show(step);
    if (step === items.length - 1) stamp.play();
    else stamp.pause(0);
    stage.setStory({ pinned: true, position: position.current });
  };
  const timeline = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: root,
      pin: true,
      scrub: true,
      start: () => `top ${headerHeight()}px`,
      end: () => `+=${stepLength() * STORY_LENGTH}`,
      invalidateOnRefresh: true,
      onUpdate: follow,
      onRefresh: follow,
    },
  });
  // Full length, so that a place in the timeline is a place in the story.
  timeline.set({}, {}, STORY_LENGTH);
  items.forEach((item, step) => {
    timeline.fromTo(
      item.querySelector("[data-dimension]"),
      { clipPath: "inset(0% 100% 0% 0%)" },
      { clipPath: "inset(0% 0% 0% 0%)", duration: LINE, ease: "draft" },
      step,
    );
    // The card is about to leave: the line would point from an empty station.
    if (step < items.length - 1) {
      timeline.to(
        item.querySelector("[data-dimension]"),
        { clipPath: "inset(0% 0% 0% 100%)", duration: LINE / 3, ease: "draft" },
        step + 2 * LINE,
      );
    }
  });
  root.querySelectorAll("[data-way]").forEach((way, from) => {
    timeline.fromTo(
      way,
      { strokeDashoffset: 1 },
      { strokeDashoffset: 0, duration: LINE, ease: "draft" },
      from + 1 - LINE,
    );
  });
  const trigger = timeline.scrollTrigger!;
  // Without this, GSAP measures only later, and the story would not have its new height yet.
  ScrollTrigger.refresh();
  restorePlace(
    root,
    start,
    // Not at the edge of the step, where its line is not drawn yet.
    (step) => trigger.start + stepLength() * (step + LINE),
  );
  ScrollTrigger.update();
  follow(trigger);
  // GSAP has moved the story into its spacer, and the browser takes the focus away from an
  // element that moves.
  if (
    focused instanceof HTMLElement &&
    focused !== document.activeElement &&
    root.contains(focused)
  ) {
    const hidden = focused.closest("[data-step]:not([data-active])");
    (hidden ? root : focused).focus({ preventScroll: true });
  }

  return () => {
    end();
    delete root.dataset.pinned;
    root.style.removeProperty("--header");
    for (const name of ["tabindex", "role", "aria-labelledby"]) {
      root.removeAttribute(name);
    }
    stage.setStory({ pinned: false, position: 0 });
  };
}

interface StoryTimelineProps {
  story: RefObject<HTMLDivElement | null>;
  labelledBy: string;
  /** Where the reader was in the list. */
  start: RefObject<Place>;
}

/**
 * MO-01: pins the list of the server and moves one ticket through it with the scroll
 * position. It changes attributes and classes only, and puts everything back at its end.
 */
export function StoryTimeline({
  story,
  labelledBy,
  start,
}: StoryTimelineProps) {
  const position = useRef(0);
  const place = useRef<Place>({ at: "before" });

  // The cleanups run in the order of the effects: remember the place, release, go back to it.
  useLayoutEffect(
    () => () => {
      place.current = placeInPin(
        position.current,
        story.current ? afterStory(story.current) : 0,
      );
    },
    [story],
  );

  useGSAP(() => pinStory(story.current!, labelledBy, start.current, position), {
    scope: story,
  });

  useLayoutEffect(
    () => () => {
      const root = story.current;
      if (!root?.isConnected) return;
      restorePlace(
        root,
        place.current,
        (step) =>
          window.scrollY +
          steps(root)[step]!.getBoundingClientRect().top -
          headerHeight(),
      );
    },
    [story],
  );
  return null;
}

/** The line reveal of one headline (R2). Its HTML is the original again when it ends. */
export function HeadlineTimeline({ id }: { id: string }) {
  useGSAP(() => {
    const headline = document.getElementById(id);
    if (!headline) return;
    const { top } = headline.getBoundingClientRect();
    if (!canReveal({ motion: true, top, height: window.innerHeight })) return;

    let reveal: gsap.core.Tween | undefined;
    let seen = false;
    const split = SplitText.create(headline, {
      type: "lines",
      mask: "lines",
      // Splits again after the fonts have loaded and when the width changes.
      autoSplit: true,
      onSplit: (self) =>
        (reveal = gsap.from(self.lines, {
          yPercent: 105,
          duration: seconds(duration.storyMin),
          ease: "standard",
          stagger: seconds(duration.instant),
          paused: !seen,
          onComplete: () => self.revert(),
        })),
    });
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        seen = true;
        observer.disconnect();
        reveal?.play();
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(headline);
    return () => {
      observer.disconnect();
      split.revert();
    };
  });
  return null;
}
