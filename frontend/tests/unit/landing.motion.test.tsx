import { act, cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import {
  followList,
  restorePlace,
  type Place,
} from "@/features/landing/motion/scroll-anchor";
import { useMotionAllowed } from "@/features/landing/motion/use-landing-motion";
import { reduceMotionStore } from "@/lib/theme/theme";

import { installMatchMedia } from "../support/media";

const REDUCE = "(prefers-reduced-motion: reduce)";

let readyState: DocumentReadyState;
let media: ReturnType<typeof installMatchMedia>;

beforeEach(() => {
  readyState = "complete";
  vi.spyOn(document, "readyState", "get").mockImplementation(() => readyState);
  media = installMatchMedia();
});

afterEach(() => {
  cleanup();
  act(() => reduceMotionStore.set("system"));
  vi.restoreAllMocks();
});

const seen: boolean[] = [];
function Probe() {
  const allowed = useMotionAllowed();
  seen.push(allowed);
  return <p>{allowed ? "moves" : "still"}</p>;
}

it("waits for the page to load", () => {
  readyState = "interactive";
  render(<Probe />);
  expect(screen.getByText("still")).toBeTruthy();
  readyState = "complete";
  act(() => window.dispatchEvent(new Event("load")));
  expect(screen.getByText("moves")).toBeTruthy();
});

it("is never true while React hydrates a page with reduced motion", () => {
  media.set(REDUCE, true);
  const container = document.createElement("div");
  container.innerHTML = renderToString(<Probe />);
  document.body.append(container);
  seen.length = 0;
  render(<Probe />, { container, hydrate: true });
  expect(seen.length).toBeGreaterThan(0);
  expect(seen).not.toContain(true);
});

it("follows the system and the setting", () => {
  render(<Probe />);
  expect(screen.getByText("moves")).toBeTruthy();
  act(() => media.set(REDUCE, true));
  expect(screen.getByText("still")).toBeTruthy();
  act(() => media.set(REDUCE, false));
  act(() => reduceMotionStore.set("always"));
  expect(screen.getByText("still")).toBeTruthy();
});

/** A list with two steps of 400 px, and a section after it. */
function page(scrolled: () => number) {
  document.body.innerHTML = `
    <header></header>
    <section data-section="story"><div data-story>
      <p data-step="a"></p><p data-step="b"></p>
    </div></section>
    <section data-section="next"></section>`;
  const place = (selector: string, top: number, height: number) => {
    const element = document.querySelector<HTMLElement>(selector)!;
    element.getBoundingClientRect = () =>
      new DOMRect(0, top - scrolled(), 100, height);
    return element;
  };
  document.querySelector("header")!.getBoundingClientRect = () =>
    new DOMRect(0, 0, 100, 53);
  place("[data-step=a]", 1000, 400);
  place("[data-step=b]", 1400, 400);
  place("[data-section=next]", 1900, 400);
  return place("[data-story]", 1000, 800);
}

it("keeps the place of the reader while the story is a list", async () => {
  let scrolled = 0;
  const story = page(() => scrolled);
  let now: Place | undefined;
  const stop = followList(story, (place) => (now = place));
  const scrollTo = (top: number) => {
    scrolled = top;
    window.dispatchEvent(new Event("scroll"));
  };
  expect(now).toEqual({ at: "before", top: Infinity });
  scrollTo(1400);
  expect(now).toEqual({ at: "step", step: 1 });
  scrollTo(1850);
  expect(now).toEqual({ at: "after", top: 50 });

  // The pinned form knows its place itself; when it ends, the list looks again.
  story.dataset.pinned = "";
  scrollTo(0);
  expect(now).toEqual({ at: "after", top: 50 });
  delete story.dataset.pinned;
  await Promise.resolve();
  expect(now).toEqual({ at: "before", top: Infinity });

  stop();
  scrollTo(1400);
  expect(now).toEqual({ at: "before", top: Infinity });

  // Infinity never reaches a scroll call, also when a heading is there by now.
  const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  vi.spyOn(window, "scrollY", "get").mockReturnValue(500);
  restorePlace(story, { at: "before", top: Infinity }, () => 5000);
  story.before(document.createElement("h2"));
  restorePlace(story, { at: "before", top: Infinity }, () => 5000);
  expect(scroll).not.toHaveBeenCalled();
});

it("goes back to the place, and does not move a reader before the story", () => {
  const story = page(() => 0);
  const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  restorePlace(story, { at: "before" }, () => 5000);
  expect(scroll).not.toHaveBeenCalled();
  restorePlace(story, { at: "step", step: 1 }, (step) => 2000 + step);
  expect(scroll).toHaveBeenLastCalledWith({ top: 2001, behavior: "instant" });
  restorePlace(story, { at: "after", top: 100 }, () => 0);
  expect(scroll).toHaveBeenLastCalledWith({ top: 1800, behavior: "instant" });
});
