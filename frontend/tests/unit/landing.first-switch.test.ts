import { afterEach, beforeEach, expect, it, vi } from "vitest";

import {
  whenOutside,
  whenRestored,
} from "@/features/landing/motion/first-switch";
import { isInStory } from "@/features/landing/motion/scroll-anchor";

/** The story is 1000 to 1800 px down the page, the header is 53 px high. */
const STORY = { top: 1000, height: 800 };
const LINE = 53;

let scrolled: number;
let story: HTMLElement;
let stop = () => {};

function setUp(at: number, scrollEnd = true) {
  scrolled = at;
  if (scrollEnd) Object.assign(window, { onscrollend: null });
  const pin = vi.fn();
  let arrived = false;
  let arrive = () => {};
  let fail = () => {};
  const load = vi.fn(
    () =>
      new Promise<void>((resolve, reject) => {
        // Once the code is there, it is there for every later call.
        if (arrived) resolve();
        arrive = resolve;
        fail = () => reject(new Error("offline"));
      }),
  );
  stop = whenOutside(story, load, pin);
  /** Longer than two frames. */
  const settle = () => vi.advanceTimersByTimeAsync(40);
  return {
    pin,
    load,
    arrive: () => {
      arrived = true;
      arrive();
      return settle();
    },
    fail: () => (fail(), settle()),
    settle,
  };
}

function scroll(to: number) {
  scrolled = to;
  window.dispatchEvent(new Event("scroll"));
}
const end = () => window.dispatchEvent(new Event("scrollend"));

beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = "<header></header><div></div>";
  document.querySelector("header")!.getBoundingClientRect = () =>
    new DOMRect(0, 0, 100, LINE);
  story = document.querySelector("div")!;
  story.getBoundingClientRect = () =>
    new DOMRect(0, STORY.top - scrolled, 100, STORY.height);
  vi.spyOn(window, "scrollY", "get").mockImplementation(() => scrolled);
});

afterEach(() => {
  stop();
  Reflect.deleteProperty(window, "onscrollend");
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it("the reader is in the story when it crosses the lower edge of the header", () => {
  expect(isInStory({ top: 55, bottom: 855 }, LINE)).toBe(false);
  expect(isInStory({ top: 53, bottom: 853 }, LINE)).toBe(true);
  expect(isInStory({ top: -700, bottom: 60 }, LINE)).toBe(true);
  expect(isInStory({ top: -747, bottom: 53 }, LINE)).toBe(false);
});

it("pins as soon as the code is there, also while a reader outside scrolls", async () => {
  const { pin, arrive } = setUp(0);
  scroll(300);
  expect(pin).not.toHaveBeenCalled();
  await arrive();
  expect(pin).toHaveBeenCalledOnce();
});

it("waits until the reader has left the story and the scroll has ended", async () => {
  const { pin, arrive, settle } = setUp(1200);
  await arrive();
  scroll(1300);
  end();
  await arrive();
  expect(pin).not.toHaveBeenCalled();
  scroll(2000);
  await arrive();
  expect(pin).not.toHaveBeenCalled();
  end();
  await arrive();
  expect(pin).toHaveBeenCalledOnce();
  scroll(2100);
  end();
  await settle();
  expect(pin).toHaveBeenCalledOnce();
});

it("lets the browser paint the end of the scroll first", async () => {
  const { pin, arrive } = setUp(1200);
  await arrive();
  scroll(2000);
  // As in a jump: both events come in the frame that shows the new place.
  end();
  await vi.advanceTimersByTimeAsync(0);
  expect(pin).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(40);
  expect(pin).toHaveBeenCalledOnce();
});

it("does not pin while the code arrives in the middle of a scroll out of the story", async () => {
  const { pin, arrive } = setUp(1200);
  // The browser has moved the page, and its scroll event is still to come.
  scrolled = 2000;
  await arrive();
  expect(pin).not.toHaveBeenCalled();
  scroll(2000);
  end();
  await arrive();
  expect(pin).toHaveBeenCalledOnce();
});

it("looks again when the code arrives: the reader may be back", async () => {
  const { pin, arrive } = setUp(1200);
  scroll(0);
  end();
  scroll(1200);
  end();
  await arrive();
  expect(pin).not.toHaveBeenCalled();
});

it("pins without another scroll when the code arrives after the reader has left", async () => {
  const { pin, arrive } = setUp(1200);
  scroll(0);
  end();
  await arrive();
  expect(pin).toHaveBeenCalledOnce();
});

it("finds the end of a scroll in a browser without scrollend", async () => {
  const { pin, arrive } = setUp(1200, false);
  await arrive();
  for (const at of [1500, 1900, 2000]) {
    scroll(at);
    await vi.advanceTimersByTimeAsync(100);
  }
  await arrive();
  expect(pin).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(100);
  await arrive();
  expect(pin).toHaveBeenCalledOnce();
});

it("keeps the list when the code cannot be loaded, and tries again after a scroll", async () => {
  const { pin, load, arrive, fail, settle } = setUp(0);
  await fail();
  expect(pin).not.toHaveBeenCalled();
  scroll(100);
  end();
  await settle();
  expect(load).toHaveBeenCalledTimes(2);
  await arrive();
  expect(pin).toHaveBeenCalledOnce();
});

it("does nothing after it was stopped", async () => {
  const { pin, arrive } = setUp(0);
  stop();
  await arrive();
  scroll(100);
  end();
  await arrive();
  expect(pin).not.toHaveBeenCalled();
});

it("after Back, pins when the browser has put the reader back", async () => {
  scrolled = 0;
  const pin = vi.fn();
  stop = whenRestored(1400, pin);
  scroll(30);
  await vi.advanceTimersByTimeAsync(300);
  expect(pin).not.toHaveBeenCalled();
  scroll(1400);
  expect(pin).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(5000);
  expect(pin).toHaveBeenCalledOnce();
});

it("does not wait long for a place that never comes back", async () => {
  scrolled = 0;
  const pin = vi.fn();
  stop = whenRestored(1400, pin);
  await vi.advanceTimersByTimeAsync(1000);
  expect(pin).toHaveBeenCalledOnce();

  // Already there: no scroll event will come.
  scrolled = 1400;
  stop = whenRestored(1400, pin);
  await vi.advanceTimersByTimeAsync(0);
  expect(pin).toHaveBeenCalledTimes(2);

  stop = whenRestored(1400, pin);
  stop();
  await vi.advanceTimersByTimeAsync(5000);
  expect(pin).toHaveBeenCalledTimes(2);
});
