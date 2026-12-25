import type { Locator, Page } from "@playwright/test";

import { expect, expectNoA11yViolations, test } from "../fixtures";
import { APP_URL } from "../servers";

const STEPS = [
  "Backlog",
  "To Do",
  "In Progress",
  "Code Review",
  "In QA",
  "Done",
];
const LENGTH = 5.5;
const REDUCE_MOTION_KEY = "worksim.reduce-motion";
const EVIDENCE = "Evidence recruiters can check";
const HEADLINE = "Ship real tickets with an AI squad before your first job.";

test.use({ reducedMotion: "no-preference" });

const story = (page: Page) => page.locator("[data-story]");
const active = (page: Page) => page.locator("[data-step][data-active]");
const slot = (page: Page, name: "hero" | "story") =>
  page.locator(`[data-scene-slot="${name}"]`);
const heading = (page: Page, name: string) =>
  page.getByRole("heading", { name, exact: true });
const top = async (target: Locator) => (await target.boundingBox())!.y;

/**
 * For a test that needs the canvas, before it opens the app: without this, a computer that
 * cannot draw WebGL looks like an error of the app. Firefox needs a GPU or a window for it.
 */
async function expectWebGl(page: Page) {
  const works = await page.evaluate(
    () => document.createElement("canvas").getContext("webgl2") !== null,
  );
  expect(
    works,
    "This browser has no WebGL2. Check the display and the GPU of this computer, not the app.",
  ).toBe(true);
}

async function openPinned(page: Page, path = "/") {
  await page.goto(path);
  await expect(story(page)).toHaveAttribute("data-pinned");
  await page.evaluate(() => document.fonts.ready);
}

/** The space between the header and the story: 0 while the story is pinned. */
const pinGap = (page: Page) =>
  page.evaluate(() => {
    const box = (selector: string) =>
      document.querySelector(selector)!.getBoundingClientRect();
    return Math.round(box("[data-story]").top - box("header").bottom) || 0;
  });

/**
 * Whether the window and the settings ask for the pinned form (R1). It does not look at the
 * story, so that a pin that never comes still fails the test. 720 px is the lowest window in
 * which the story has to pin.
 */
const expectsPin = (page: Page) =>
  page.evaluate(
    (key) =>
      innerWidth >= 1024 &&
      innerHeight >= 720 &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      localStorage.getItem(key) !== "always",
    REDUCE_MOTION_KEY,
  );

/**
 * Scrolls to a place in the pinned story: 2.5 is the middle of the third step. Inside the
 * story it waits until the page really shows it under the header: the browser scrolls first,
 * and GSAP pins in a later frame. Returns the scroll position that it asked for.
 */
async function scrollToStep(page: Page, position: number) {
  const goal = await page.evaluate((at) => {
    const header = document.querySelector("header")!.offsetHeight;
    const start =
      document
        .querySelector(".pin-spacer, [data-story]")!
        .getBoundingClientRect().top +
      scrollY -
      header;
    const top = start + at * (innerHeight - header);
    scrollTo({ top, behavior: "instant" });
    return top;
  }, position);
  if (position >= 0 && position <= LENGTH && (await expectsPin(page))) {
    await expect
      .poll(() => pinGap(page), "The story is pinned under the header")
      .toBe(0);
  }
  return goal;
}

/** Two whole frames: what a scroll or a change of state starts has been done. */
const twoFrames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );

async function expectStep(page: Page, step: number) {
  await expect(active(page)).toHaveCount(1);
  await expect(active(page).getByRole("heading", { level: 3 })).toHaveText(
    STEPS[step]!,
  );
}

/** Leaves the story without a trace: no pin, no split text, nothing hidden or moved. */
async function expectStaticStory(page: Page) {
  await expect(story(page)).not.toHaveAttribute("data-pinned");
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
  await expect(page.locator("[data-active]")).toHaveCount(0);
  const leftovers = await story(page).evaluate((root) => {
    const shown = [
      ...root.querySelectorAll("[data-copy], [data-panel], [data-stamp]"),
    ];
    return {
      attributes: root.getAttributeNames().sort(),
      style: root.getAttribute("style") ?? "",
      hidden: shown.filter((one) => getComputedStyle(one).opacity !== "1")
        .length,
      tabIndex: [...root.querySelectorAll("[role=region]")].map((one) =>
        one.getAttribute("tabindex"),
      ),
    };
  });
  expect(leftovers.attributes.filter((name) => name !== "style")).toEqual([
    "class",
    "data-story",
  ]);
  expect(leftovers.style).toBe("");
  expect(leftovers.hidden).toBe(0);
  expect(leftovers.tabIndex).toEqual(["0"]);
  await expect(story(page).getByText("Merged", { exact: true })).toBeVisible();
}

test.describe("headlines", () => {
  test("the hero headline is there in the first frame and never goes away", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const seen: string[] = [];
      Object.assign(window, { seen });
      const look = () => {
        const headline = document.querySelector<HTMLElement>("h1");
        if (headline) {
          let opacity = 1;
          for (let one: Element | null = headline; one;) {
            const style = getComputedStyle(one);
            opacity *= Number(style.opacity);
            if (style.visibility !== "visible" || style.display === "none") {
              opacity = 0;
            }
            one = one.parentElement;
          }
          const { width, height, top } = headline.getBoundingClientRect();
          seen.push(
            [opacity, width > 0 && height > 0, top >= 0, headline.innerHTML]
              .map(String)
              .join("|"),
          );
        }
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await openPinned(page);
    await page.waitForTimeout(1000);
    const records = () =>
      page.evaluate(() => (window as unknown as { seen: string[] }).seen);
    // A browser that has just started can need longer for its first frames.
    await expect
      .poll(async () => (await records()).length, {
        message: "the page paints frames, and each one records the headline",
      })
      .toBeGreaterThan(10);
    const seen = await records();
    expect(seen.length).toBeGreaterThan(10);
    expect([...new Set(seen)]).toEqual([`1|true|true|${HEADLINE}`]);
  });

  for (const [name, id] of [
    ["One ticket, start to merge", "how-it-works"],
    [EVIDENCE, "for-recruiters"],
  ] as const) {
    test(`"${name}" comes in by lines and has its own HTML again`, async ({
      page,
    }) => {
      // One column: the headline of the story starts below the window, and lines break.
      await page.setViewportSize({ width: 360, height: 780 });
      await page.goto("/");
      const headline = page.locator(`#${id}`);
      const lines = headline.locator("> * > *");
      await expect(lines.first()).toBeAttached();
      await expect(headline).toHaveAccessibleName(name);
      await expect(heading(page, name)).toHaveCount(1);
      const narrow = await lines.count();
      expect(narrow).toBeGreaterThan(1);

      // The lines are found again when the width changes.
      await page.setViewportSize({ width: 900, height: 780 });
      await expect(lines).toHaveCount(1);
      await page.setViewportSize({ width: 360, height: 780 });
      await expect(lines).toHaveCount(narrow);

      await headline.evaluate((one) => one.scrollIntoView({ block: "center" }));
      await expect.poll(() => headline.innerHTML()).toBe(name);
      await expect(headline).not.toHaveAttribute("aria-label");
      await expect(heading(page, name)).toBeInViewport();
    });
  }

  test("a headline that is on the screen already stays as it is", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 1100 });
    await openPinned(page);
    await expect(page.locator("#for-recruiters > *").first()).toBeAttached();
    expect(await page.locator("#how-it-works").innerHTML()).toBe(
      "One ticket, start to merge",
    );
  });
});

test.describe("the pinned story", () => {
  test("shows the six steps in order, down and back up", async ({ page }) => {
    await openPinned(page);
    await page.evaluate(() => {
      const order: string[] = [];
      Object.assign(window, { order });
      new MutationObserver(() => {
        const now = document.querySelector("[data-step][data-active]");
        const step = now?.getAttribute("data-step") ?? "";
        if (step && step !== order.at(-1)) order.push(step);
      }).observe(document.querySelector("[data-story]")!, {
        subtree: true,
        attributeFilter: ["data-active"],
      });
    });
    const order = () =>
      page.evaluate(() => (window as unknown as { order: string[] }).order);
    const columns = [
      "backlog",
      "to_do",
      "in_progress",
      "code_review",
      "in_qa",
      "done",
    ];
    await scrollToStep(page, 0);
    await page.mouse.move(640, 400);
    const pinned = await top(story(page));
    // Only as many turns as the story is long. A slow computer shows "Done" late, and more turns
    // would leave the story at its end.
    const turns = await page.evaluate(
      (length) =>
        Math.floor(
          (length *
            (innerHeight - document.querySelector("header")!.offsetHeight)) /
            200,
        ),
      LENGTH,
    );
    for (let turn = 0; turn < turns; turn += 1) {
      await page.mouse.wheel(0, 200);
      if ((await order()).at(-1) === "done") break;
      await page.waitForTimeout(30);
    }
    await expect.poll(order).toEqual(columns.slice(1));
    expect(await top(story(page))).toBeCloseTo(pinned, 0);
    await expect(active(page).getByText("Merged", { exact: true })).toHaveCSS(
      "opacity",
      "1",
    );
    await expect(active(page)).toContainText("main@r42");

    for (let turn = 0; turn < 40; turn += 1) {
      await page.mouse.wheel(0, -200);
      if ((await order()).at(-1) === "backlog") break;
      await page.waitForTimeout(30);
    }
    await expect
      .poll(order)
      .toEqual([...columns.slice(1), ...columns.slice(0, -1).toReversed()]);
  });

  test("text, panel and dimension line belong to the step on the screen", async ({
    page,
  }) => {
    await openPinned(page);
    for (const [step, name] of STEPS.entries()) {
      await scrollToStep(page, step + 0.5);
      await expectStep(page, step);
      const item = page.locator("[data-step]").nth(step);
      await expect(item.locator("[data-copy]")).toHaveCSS("opacity", "1");
      await expect(item.locator("[data-panel]")).toHaveCSS("opacity", "1");
      await expect(item.locator("[data-dimension]")).toHaveCSS(
        "clip-path",
        /^inset\(0(%|px)?( 0(%|px)?)*\)$/,
      );
      // It ends at the panel, and the whole step is between the header and the lower edge.
      const [line, panel, copy] = await Promise.all(
        ["[data-dimension]", "[data-panel]", "[data-copy]"].map((part) =>
          item.locator(part).boundingBox(),
        ),
      );
      expect(line!.x + line!.width, name).toBeCloseTo(panel!.x, 0);
      expect(line!.y).toBeGreaterThan(panel!.y);
      expect(panel!.y).toBeGreaterThanOrEqual(53);
      expect(panel!.y + panel!.height).toBeLessThanOrEqual(720);
      expect(copy!.y + copy!.height).toBeLessThanOrEqual(720);
      for (const other of STEPS.keys()) {
        if (other === step) continue;
        const hidden = page.locator("[data-step]").nth(other);
        await expect(hidden.locator("[data-panel]")).toHaveCSS("opacity", "0");
        await expect(hidden).toHaveCSS("pointer-events", "none");
      }
      // Screen readers have all six in every step.
      await expect(
        story(page)
          .getByRole("heading", { level: 3 })
          .filter({
            hasText: /^(Backlog|To Do|In Progress|Code Review|In QA|Done)$/,
          }),
      ).toHaveCount(6);
    }
  });

  test("the dimension line is gone while the card is on its way", async ({
    page,
  }) => {
    await openPinned(page);
    await scrollToStep(page, 2.85);
    await expectStep(page, 2);
    await expect(active(page).locator("[data-dimension]")).toHaveCSS(
      "clip-path",
      /100%\)$/,
    );
  });

  test("scrolls with the keyboard and does not pass over a step", async ({
    page,
  }) => {
    await openPinned(page);
    // Two equal readings are not enough for "at rest": a smooth scroll can pause on a slow
    // computer. The browser itself says when it is over.
    await page.evaluate(() => {
      const ends: number[] = [];
      Object.assign(window, { ends });
      document.addEventListener("scrollend", () => ends.push(scrollY));
    });
    const lastEnd = () =>
      page.evaluate(() =>
        (window as unknown as { ends: number[] }).ends.at(-1),
      );
    const goal = await scrollToStep(page, 0.1);
    await expect
      .poll(async () => Math.abs(((await lastEnd()) ?? 0) - goal))
      .toBeLessThanOrEqual(1);
    await expectStep(page, 0);
    /** The step at this place. It follows in a later frame than the scroll. */
    const settled = async () => {
      const { at, step } = await page.evaluate(() => {
        const header = document.querySelector("header")!.offsetHeight;
        const spacer = document.querySelector(".pin-spacer")!;
        const into = header - spacer.getBoundingClientRect().top;
        return { at: scrollY, step: Math.floor(into / (innerHeight - header)) };
      });
      await expectStep(page, step);
      return { at, step };
    };
    let before = await settled();
    for (const key of ["PageDown", "Space", "PageDown", "Space", "ArrowDown"]) {
      await page.keyboard.press(key);
      await expect
        .poll(lastEnd, `${key} scrolls the page down, and the scroll ends`)
        .toBeGreaterThan(before.at);
      const now = await settled();
      expect(now.step - before.step, key).toBeLessThanOrEqual(1);
      before = now;
    }
    expect(before.step).toBeGreaterThanOrEqual(3);
    await page.keyboard.press("PageUp");
    await expect
      .poll(lastEnd, "PageUp scrolls the page up, and the scroll ends")
      .toBeLessThan(before.at);
  });

  test("Skip story works in the middle of the story", async ({ page }) => {
    await openPinned(page);
    await scrollToStep(page, 3.5);
    await expectStep(page, 3);
    const skip = page.getByRole("link", { name: "Skip story" });
    await skip.focus();
    await expect(skip).toBeInViewport();
    expect(await top(skip)).toBeGreaterThanOrEqual(52);
    await expectStep(page, 3);
    await page.keyboard.press("Enter");
    const squad = heading(page, "Your squad");
    await expect(squad).toBeFocused();
    await expect(squad).toBeInViewport();
    await expect.poll(() => top(squad)).toBeGreaterThanOrEqual(52);
    await twoFrames(page);
    expect(await top(squad)).toBeGreaterThanOrEqual(52);
  });

  for (const [link, target] of [
    ["How it works", "how-it-works"],
    ["For recruiters", "for-recruiters"],
    ["Metrics", "metrics"],
  ] as const) {
    test(`"${link}" lands on its heading, by link and by address`, async ({
      page,
    }) => {
      const goal = page.locator(`#${target}`);
      // `scroll-mt-20`: 80 px below the top of the window, unless the page ends before.
      const expectLanded = async () => {
        await expect(goal).toBeInViewport();
        await expect
          .poll(async () => {
            const box = await top(goal);
            const end = await page.evaluate(
              () =>
                scrollY + innerHeight >=
                document.documentElement.scrollHeight - 2,
            );
            return Math.abs(box - 80) <= 2 || (end && box >= 52);
          })
          .toBe(true);
      };
      await openPinned(page);
      await scrollToStep(page, 2.5);
      await page
        .getByRole("banner")
        .getByRole("link", { name: link, exact: true })
        .click();
      await expectLanded();

      await page.goto("about:blank");
      await openPinned(page, `/#${target}`);
      await expectLanded();
      await page.waitForTimeout(400);
      await expectLanded();
    });
  }

  test("changes its form with the window, and keeps the reader's step", async ({
    page,
  }) => {
    await openPinned(page);
    await scrollToStep(page, 3.5);
    await expectStep(page, 3);
    await page.setViewportSize({ width: 900, height: 720 });
    await expectStaticStory(page);
    await expect(heading(page, "Code Review")).toBeInViewport();
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(story(page)).toHaveAttribute("data-pinned");
    await expectStep(page, 3);

    // Too low for the tallest step.
    await page.setViewportSize({ width: 1280, height: 560 });
    await expectStaticStory(page);
  });

  test('follows "Always reduce" from another tab, and back', async ({
    context,
    page,
  }) => {
    await expectWebGl(page);
    await openPinned(page);
    await expect(slot(page, "hero")).toHaveAttribute("data-scene");
    // Split, so that "always" has something to put back.
    await expect(page.locator("#for-recruiters > *").first()).toBeAttached();
    await scrollToStep(page, 1.5);
    const other = await context.newPage();
    await other.goto("/sign-in");
    const set = (value: string) =>
      other.evaluate(
        ([key, next]) => localStorage.setItem(key!, next!),
        [REDUCE_MOTION_KEY, value],
      );
    await set("always");
    await expectStaticStory(page);
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.locator("[data-scene]")).toHaveCount(0);
    await expect
      .poll(() => page.locator("#for-recruiters").innerHTML())
      .toBe(EVIDENCE);
    await set("system");
    await expect(story(page)).toHaveAttribute("data-pinned");
  });

  test("leaves nothing behind when the reader leaves and comes back", async ({
    page,
  }) => {
    await expectWebGl(page);
    await page.addInitScript(() => {
      const counts = { scroll: 0, resize: 0 };
      Object.assign(window, { counts });
      const live = new Map<string, Set<unknown>>();
      for (const target of [window, document]) {
        const { addEventListener, removeEventListener } = target;
        const label = target === window ? "window" : "document";
        const key = (type: string) => `${label} ${type}`;
        const note = (type: string) => {
          if (type in counts) {
            counts[type as keyof typeof counts] =
              (live.get(`window ${type}`)?.size ?? 0) +
              (live.get(`document ${type}`)?.size ?? 0);
          }
        };
        target.addEventListener = function (
          this: Window,
          ...args: Parameters<typeof addEventListener>
        ) {
          const set = live.get(key(args[0])) ?? new Set();
          live.set(key(args[0]), set.add(args[1]));
          note(args[0]);
          return addEventListener.apply(this, args);
        } as typeof addEventListener;
        target.removeEventListener = function (
          this: Window,
          ...args: Parameters<typeof removeEventListener>
        ) {
          live.get(key(args[0]))?.delete(args[1]);
          note(args[0]);
          return removeEventListener.apply(this, args);
        } as typeof removeEventListener;
      }
    });
    const counts = () =>
      page.evaluate(() => ({
        ...(window as unknown as { counts: Record<string, number> }).counts,
      }));
    await openPinned(page);
    await expect(slot(page, "hero")).toHaveAttribute("data-scene");
    await expect(page.locator("#for-recruiters > *").first()).toBeAttached();
    const first = await counts();
    for (let visit = 0; visit < 2; visit += 1) {
      await scrollToStep(page, 2.5);
      await expectStep(page, 2);
      await page
        .getByRole("banner")
        .getByRole("link", { name: "Sign in" })
        .click();
      await expect(page).toHaveURL(/\/sign-in$/);
      await expect(page.locator("[data-story], .pin-spacer")).toHaveCount(0);
      await expect(page.locator("canvas")).toHaveCount(0);
      await page.goBack();
      await expect(story(page)).toHaveAttribute("data-pinned");
      await expect(page.locator(".pin-spacer")).toHaveCount(1);
    }
    await scrollToStep(page, 4.5);
    await expectStep(page, 4);
    await page.evaluate(() => scrollTo(0, 0));
    await expect(slot(page, "hero")).toHaveAttribute("data-scene");
    await expect.poll(counts).toEqual(first);
  });
});

/**
 * What the reader has in front of them while the story is a list: which heading, and how far
 * below the header. A step counts from 200 px on; the first one only when it is at the header.
 */
const READING = [
  { name: "the first step not reached yet", at: 0, below: 60, step: "before" },
  { name: "the headline above the story", at: 0, below: 300, step: "before" },
  { name: "the first step at the header", at: 0, below: 0, step: 0 },
  { name: "the second step at the header", at: 1, below: 0, step: 1 },
  ...[1, 2, 3, 4, 5].map((at) => ({
    name: `"${STEPS[at]}" 100 px below the header`,
    at,
    below: 100,
    step: at,
  })),
  { name: "a step 190 px below the header", at: 2, below: 190, step: 2 },
  { name: "a step 210 px below the header", at: 2, below: 210, step: 1 },
  { name: "the next section 190 px below", at: 6, below: 190, step: "after" },
  { name: "the next section 210 px below", at: 6, below: 210, step: 5 },
] as const;

/** Scrolls the list: heading `at` (6 is "Your squad") comes to `below` px below the header. */
async function readList(page: Page, at: number, below: number) {
  await expect(story(page)).not.toHaveAttribute("data-pinned");
  const target = heading(page, [...STEPS, "Your squad"][at]!);
  const gap = () =>
    target.evaluate(
      (one) =>
        one.getBoundingClientRect().top -
        document.querySelector("header")!.getBoundingClientRect().bottom,
    );
  await target.evaluate((one, distance) => {
    const line = document.querySelector("header")!.offsetHeight + distance;
    scrollTo({
      top: Math.ceil(one.getBoundingClientRect().top + scrollY - line),
      behavior: "instant",
    });
  }, below);
  await expect
    .poll(async () => Math.abs((await gap()) - below))
    .toBeLessThanOrEqual(1);
  await twoFrames(page);
}

/** After the list has become the pinned form. */
async function expectSamePlace(
  page: Page,
  { below, step }: (typeof READING)[number],
  /** Where the headline of the story was on the screen. */
  before: number,
) {
  const headline = page.locator("#how-it-works");
  await expect(story(page)).toHaveAttribute("data-pinned");
  await expect(page.locator(".pin-spacer")).toHaveCount(1);
  const check = async () => {
    if (step === "before") {
      // Still above it: the story has not been pinned, and shows its first step.
      expect(await pinGap(page)).toBeGreaterThan(0);
      expect(Math.abs((await top(headline)) - before)).toBeLessThanOrEqual(2);
      await expectStep(page, 0);
    } else if (step === "after") {
      const line = await page.evaluate(
        () => document.querySelector("header")!.offsetHeight,
      );
      const squad = await top(heading(page, "Your squad"));
      expect(Math.abs(squad - line - below)).toBeLessThanOrEqual(2);
    } else {
      await expect.poll(() => pinGap(page)).toBe(0);
      await expectStep(page, step);
    }
  };
  await twoFrames(page);
  await check();
  await page.waitForTimeout(300);
  await check();
}

/**
 * Opens the landing page on a slow connection: the scripts wait until the returned function is
 * called. The text and its fonts are there, and nothing else moves the page.
 */
async function openLate(page: Page) {
  let open = () => {};
  const gate = new Promise<void>((resolve) => {
    open = resolve;
  });
  let held = 0;
  await page.route(/\/_next\/static\/.*\.js/, async (route) => {
    held += 1;
    await gate;
    await route.continue();
  });
  await countShifts(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await fontsLoaded(page);
  expect(held).toBeGreaterThan(0);
  return open;
}

/** Not `fonts.ready`: in WebKit that waits for the scripts. */
const fontsLoaded = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(() => {
        const states = [...document.fonts].map(({ status }) => status);
        return states.includes("loaded") && !states.includes("loading");
      }),
    )
    .toBe(true);

/** The page has loaded and has the code of the story: it has split a headline further down. */
const codeArrived = (page: Page) =>
  expect(page.locator("#for-recruiters > *").first()).toBeAttached();

/** Adds up the layout shifts, from the start of the page. Only Chromium reports them. */
const countShifts = (page: Page) =>
  page.addInitScript(() => {
    const shifts = { cls: 0 };
    Object.assign(window, { shifts });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & {
        value: number;
        hadRecentInput: boolean;
      })[]) {
        if (!entry.hadRecentInput) shifts.cls += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });

async function expectNoShift(page: Page, browserName: string) {
  const { cls, reported } = await page.evaluate(() => ({
    cls: (window as unknown as { shifts: { cls: number } }).shifts.cls,
    reported: PerformanceObserver.supportedEntryTypes.includes("layout-shift"),
  }));
  test.info().annotations.push({ type: "cls", description: String(cls) });
  if (browserName === "chromium") expect(reported).toBe(true);
  expect(cls).toBeLessThanOrEqual(0.1);
}

/**
 * Notes in every frame how far a text moves on the screen, and whether the story is pinned.
 * With `below` the page first jumps, so that the text is this far below the header.
 */
const watchText = (target: Locator, below?: number) =>
  target.evaluate((one, distance) => {
    if (distance !== undefined) {
      const line = document.querySelector("header")!.offsetHeight + distance;
      scrollTo({
        top: Math.round(one.getBoundingClientRect().top + scrollY - line),
        behavior: "instant",
      });
    }
    const from = one.getBoundingClientRect().top;
    const watched = { from, moved: 0, frames: 0, pinned: false };
    const host = window as unknown as { watched?: typeof watched };
    host.watched = watched;
    const look = () => {
      if (host.watched !== watched) return;
      watched.frames += 1;
      const now = one.getBoundingClientRect().top;
      watched.moved = Math.max(watched.moved, Math.abs(now - from));
      watched.pinned ||= document.querySelector("[data-pinned]") !== null;
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, below);

/** The text has not moved since `watchText`, and the list has or has not been pinned. */
async function expectTextStayed(page: Page, pinned: boolean) {
  const watched = () =>
    page.evaluate(
      () =>
        (
          window as unknown as {
            watched: { moved: number; frames: number; pinned: boolean };
          }
        ).watched,
    );
  await expect
    .poll(async () => (await watched()).frames, "the page paints frames")
    .toBeGreaterThan(2);
  const seen = await watched();
  expect(seen.moved).toBeLessThanOrEqual(2);
  expect(seen.pinned).toBe(pinned);
}

/** The list that waits: it is complete, and the text that the reader reads does not move. */
async function expectListStays(page: Page) {
  await codeArrived(page);
  await page.waitForTimeout(500);
  await expectTextStayed(page, false);
  await expectStaticStory(page);
}

/** The reader leaves the list: it is pinned, and the text on the screen does not move. */
async function leaveList(page: Page, to: "up" | "down") {
  const text =
    to === "up" ? page.locator("#how-it-works") : heading(page, "Your squad");
  await watchText(text, 100);
  await expect(story(page)).toHaveAttribute("data-pinned");
  await expect(page.locator(".pin-spacer")).toHaveCount(1);
  await page.waitForTimeout(300);
  await expectTextStayed(page, true);
  await expect(text).toBeInViewport();
}

/** Back in the story, from above or from below. */
async function comeBack(page: Page, from: "up" | "down") {
  await scrollToStep(page, from === "up" ? 0.5 : 5.3);
  await expectStep(page, from === "up" ? 0 : 5);
}

test.describe("the reader's place", () => {
  for (const reading of READING) {
    // The story has crossed the lower edge of the header.
    const inStory = reading.step !== "before";
    test(`is kept when the page loads late: ${reading.name}`, async ({
      browserName,
      page,
    }) => {
      const open = await openLate(page);
      await readList(page, reading.at, reading.below);
      const before = await top(page.locator("#how-it-works"));
      if (!inStory) {
        open();
        return expectSamePlace(page, reading, before);
      }
      const names = [...STEPS, "Your squad"];
      await watchText(heading(page, names[reading.at]!));
      open();
      await expectListStays(page);
      const way = reading.at < 3 ? "up" : "down";
      await leaveList(page, way);
      await expectNoShift(page, browserName);
      await comeBack(page, way);
    });
  }

  test("is kept when the reader is back before the code has arrived", async ({
    page,
  }) => {
    let open = () => {};
    const gate = new Promise<void>((resolve) => {
      open = resolve;
    });
    let asked = false;
    await page.route(/\/_next\/static\/.*\.js/, async (route) => {
      const response = await route.fetch();
      if ((await response.text()).includes("pin-spacer")) {
        asked = true;
        await gate;
      }
      await route.fulfill({ response });
    });
    await page.goto("/");
    await fontsLoaded(page);
    await readList(page, 3, 0);
    await expect.poll(() => asked).toBe(true);
    // Out of the story, for long enough that the scroll has ended, and in again.
    await readList(page, 0, 300);
    await page.waitForTimeout(300);
    await readList(page, 3, 0);
    await watchText(heading(page, "Code Review"));
    open();
    await expectListStays(page);
    await leaveList(page, "down");
    await comeBack(page, "down");
  });

  for (const [link, way] of [
    ["Skip story", "down"],
    ["How it works", "up"],
    ["Metrics", "down"],
  ] as const) {
    test(`the list that waits is complete, and "${link}" leaves it`, async ({
      page,
    }) => {
      const open = await openLate(page);
      await readList(page, 2, 0);
      await watchText(heading(page, "In Progress"));
      open();
      await expectListStays(page);
      for (const name of STEPS) {
        await expect(heading(page, name)).toBeVisible();
      }
      // The code of "In Progress" scrolls by itself, so the keyboard has to reach it.
      await story(page).getByRole("region").focus();
      await expect(story(page).getByRole("region")).toBeFocused();
      if (link === "Skip story") {
        await page.keyboard.press("Shift+Tab");
        await expect(page.getByRole("link", { name: link })).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(heading(page, "Your squad")).toBeFocused();
      } else {
        await page
          .getByRole("banner")
          .getByRole("link", { name: link, exact: true })
          .click();
      }
      const goal = {
        "Skip story": heading(page, "Your squad"),
        "How it works": page.locator("#how-it-works"),
        Metrics: page.locator("#metrics"),
      }[link];
      await expect(story(page)).toHaveAttribute("data-pinned");
      await expect(goal).toBeInViewport();
      await twoFrames(page);
      expect(await top(goal)).toBeGreaterThanOrEqual(52);
      await comeBack(page, way);
    });
  }

  for (const change of ["the window", '"Always reduce"'] as const) {
    test(`is kept when ${change} changes while the list waits`, async ({
      context,
      page,
    }) => {
      const open = await openLate(page);
      await readList(page, 3, 0);
      await watchText(heading(page, "Code Review"));
      open();
      await expectListStays(page);
      if (change === "the window") {
        await page.setViewportSize({ width: 900, height: 720 });
        await readList(page, 3, 0);
        await page.setViewportSize({ width: 1280, height: 720 });
      } else {
        const other = await context.newPage();
        await other.goto("/sign-in");
        for (const value of ["always", "system"]) {
          await other.evaluate(
            ([key, next]) => localStorage.setItem(key!, next!),
            [REDUCE_MOTION_KEY, value],
          );
          // Each change has to reach the page before the next one.
          await page.waitForTimeout(300);
        }
      }
      await expect(story(page)).toHaveAttribute("data-pinned");
      await expect.poll(() => pinGap(page)).toBe(0);
      await expectStep(page, 3);
    });
  }

  test("is kept when a page that loaded narrow becomes wide", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 720 });
    await page.goto("/");
    await codeArrived(page);
    await fontsLoaded(page);
    await readList(page, 3, 0);
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(story(page)).toHaveAttribute("data-pinned");
    await expect.poll(() => pinGap(page)).toBe(0);
    await expectStep(page, 3);
  });

  test("is kept with Back when the list was waiting", async ({ page }) => {
    const open = await openLate(page);
    await readList(page, 3, 0);
    await watchText(heading(page, "Code Review"));
    open();
    await expectListStays(page);
    await page
      .getByRole("banner")
      .getByRole("link", { name: "Sign in" })
      .click();
    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(story(page)).toHaveCount(0);
    await page.goBack();
    await expect(story(page)).toHaveAttribute("data-pinned");
    await expect.poll(() => pinGap(page)).toBe(0);
    await expectStep(page, 3);
  });

  test("a large window that opens normally pins the story", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1920, height: 1200 });
    await openPinned(page);
    await expect(page.locator(".pin-spacer")).toHaveCount(1);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await scrollToStep(page, 2.5);
    await expectStep(page, 2);
  });

  for (const reading of READING) {
    test(`is kept when the window becomes wide: ${reading.name}`, async ({
      page,
    }) => {
      await openPinned(page);
      await page.setViewportSize({ width: 900, height: 720 });
      await readList(page, reading.at, reading.below);
      const before = await top(page.locator("#how-it-works"));
      await page.setViewportSize({ width: 1280, height: 720 });
      await expectSamePlace(page, reading, before);
    });
  }

  test('is kept with "Always reduce" and back', async ({ context, page }) => {
    await openPinned(page);
    const other = await context.newPage();
    await other.goto("/sign-in");
    const set = (value: string) =>
      other.evaluate(
        ([key, next]) => localStorage.setItem(key!, next!),
        [REDUCE_MOTION_KEY, value],
      );
    await scrollToStep(page, 3.5);
    await expectStep(page, 3);
    await set("always");
    await expectStaticStory(page);
    await expect(heading(page, "Code Review")).toBeInViewport();
    await set("system");
    await expect(story(page)).toHaveAttribute("data-pinned");
    await expect.poll(() => pinGap(page)).toBe(0);
    await expectStep(page, 3);

    await set("always");
    await expectStaticStory(page);
    await readList(page, 2, 100);
    await set("system");
    await expect(story(page)).toHaveAttribute("data-pinned");
    await expect.poll(() => pinGap(page)).toBe(0);
    await expectStep(page, 2);
  });

  test("is kept when the reader comes back with Back", async ({ page }) => {
    await openPinned(page);
    for (const step of [1, 4]) {
      await scrollToStep(page, step + 0.5);
      await expectStep(page, step);
      await page
        .getByRole("banner")
        .getByRole("link", { name: "Sign in" })
        .click();
      await expect(page).toHaveURL(/\/sign-in$/);
      await expect(page.locator("[data-story]")).toHaveCount(0);
      await page.goBack();
      await expect(story(page)).toHaveAttribute("data-pinned");
      await expect.poll(() => pinGap(page)).toBe(0);
      await expectStep(page, step);
    }
  });

  // Seen in WebKit: its scroll anchoring took a late pin for content that had moved, and
  // scrolled on until the last step.
  test("does not move when the page reacts late to a jump", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const late = { by: 0 };
      Object.assign(window, { late });
      for (const target of [window, document]) {
        const add = target.addEventListener;
        target.addEventListener = function (
          this: Window,
          type: string,
          run: EventListener,
          options: never,
        ) {
          const slow: EventListener = (event) => {
            if (late.by === 0) return run.call(this, event);
            // The time starts in the second frame, so the first one has been painted. A slow
            // computer may not paint at all during a delay that starts at once.
            requestAnimationFrame(() =>
              requestAnimationFrame(() =>
                setTimeout(() => run.call(this, event), late.by),
              ),
            );
          };
          return add.call(this, type, type === "scroll" ? slow : run, options);
        } as never;
      }
    });
    await openPinned(page);
    // Right after the start GSAP still has an update to do, and that one would see the jump
    // without waiting for the scroll event. So a small scroll and back comes first. It stays
    // above the story: the drift comes only with the first pin.
    for (const top of [100, 0]) {
      await page.evaluate(
        (goal) =>
          new Promise((done) => {
            document.addEventListener("scroll", done, { once: true });
            scrollTo({ top: goal, behavior: "instant" });
          }),
        top,
      );
      await twoFrames(page);
    }
    const seen = await page.evaluate(async () => {
      const root = document.querySelector("[data-story]")!;
      const header = document.querySelector("header")!.offsetHeight;
      const start =
        document.querySelector(".pin-spacer")!.getBoundingClientRect().top +
        scrollY -
        header;
      (window as unknown as { late: { by: number } }).late.by = 300;
      scrollTo({
        top: Math.round(start + 0.5 * (innerHeight - header)),
        behavior: "instant",
      });
      const from = scrollY;
      let unpinned = 0;
      let moved = 0;
      let pinnedAt = 0;
      const steps = new Set<string | undefined>();
      await new Promise<void>((done) => {
        const look = () => {
          const gap = root.getBoundingClientRect().top - header;
          if (Math.abs(gap) > 1) unpinned += 1;
          else pinnedAt ||= performance.now();
          moved = Math.max(moved, Math.abs(scrollY - from));
          steps.add(
            root.querySelector<HTMLElement>("[data-active]")?.dataset.step,
          );
          if (pinnedAt && performance.now() - pinnedAt > 2000) done();
          else requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      });
      return { unpinned, moved, steps: [...steps] };
    });
    // Without a late pin this test would prove nothing. Between two frames there is a paint.
    expect(seen.unpinned).toBeGreaterThan(1);
    expect(seen.moved).toBeLessThanOrEqual(1);
    expect(seen.steps).toEqual(["backlog"]);
    expect(await pinGap(page)).toBe(0);
  });
});

test.describe("keyboard focus in the story", () => {
  const code = (page: Page) =>
    story(page).getByRole("region", { name: "app/routes/deliveries.py" });

  test("moves to the story when its step goes away", async ({ page }) => {
    await openPinned(page);
    await scrollToStep(page, 2.5);
    await expectStep(page, 2);
    await page.getByRole("link", { name: "Skip story" }).focus();
    await page.keyboard.press("Tab");
    await expect(code(page)).toBeFocused();
    const goal = await scrollToStep(page, 3.5);
    await expectStep(page, 3);
    await expect(story(page)).toBeFocused();
    await expect(
      page.getByRole("group", { name: "One ticket, start to merge" }),
    ).toBeFocused();
    // The focus did not scroll the page.
    await twoFrames(page);
    expect(
      Math.abs((await page.evaluate(() => scrollY)) - goal),
    ).toBeLessThanOrEqual(1);
    await expectStep(page, 3);
  });

  test("never reaches a step that is not shown", async ({ page }) => {
    await openPinned(page);
    for (const step of STEPS.keys()) {
      await scrollToStep(page, step + 0.5);
      await expectStep(page, step);
      const reachable = await story(page).evaluate((root) =>
        [
          ...root.querySelectorAll<HTMLElement>(
            "a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]",
          ),
        ]
          .filter((one) => one.tabIndex >= 0 && !one.closest("[inert]"))
          .map((one) => one.closest("[data-step]")?.getAttribute("data-step")),
      );
      expect(reachable).toEqual(
        step === 2 ? [undefined, "in_progress"] : [undefined],
      );
      await page.getByRole("link", { name: "Skip story" }).focus();
      await page.keyboard.press("Tab");
      const inside = await story(page).evaluate((root) =>
        root.contains(document.activeElement),
      );
      expect(inside).toBe(step === 2);
    }
  });
});

test.describe("the 3D scene", () => {
  /** Counts what WebGL does, before any script of the page runs. */
  async function watchWebGl(page: Page) {
    await page.addInitScript(() => {
      const webgl = { draws: 0, contexts: [] as WebGL2RenderingContext[] };
      Object.assign(window, { webgl });
      const { getContext } = HTMLCanvasElement.prototype;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        ...args: unknown[]
      ) {
        const context = getContext.apply(this, args as never);
        if (
          context instanceof WebGL2RenderingContext &&
          !webgl.contexts.includes(context)
        ) {
          webgl.contexts.push(context);
        }
        return context;
      } as typeof getContext;
      const { prototype } = WebGL2RenderingContext;
      for (const name of [
        "drawArrays",
        "drawElements",
        "drawArraysInstanced",
        "drawElementsInstanced",
      ] as const) {
        const draw = prototype[name] as (...args: unknown[]) => void;
        prototype[name] = function (this: unknown, ...args: unknown[]) {
          webgl.draws += 1;
          return draw.apply(this, args);
        } as never;
      }
    });
    type Watched = {
      webgl: { draws: number; contexts: WebGL2RenderingContext[] };
    };
    const draws = () =>
      page.evaluate(() => (window as unknown as Watched).webgl.draws);
    return {
      draws,
      /**
       * Waits until the card has arrived: nothing has been drawn for 100 ms and for three
       * frames. While it moves, every frame draws; a slow computer has none in 100 ms.
       */
      rest: async () => {
        await twoFrames(page);
        await expect
          .poll(() =>
            page.evaluate(async () => {
              const { webgl } = window as unknown as Watched;
              const before = webgl.draws;
              await new Promise((resolve) => setTimeout(resolve, 100));
              for (let frame = 0; frame < 3; frame += 1) {
                await new Promise(requestAnimationFrame);
              }
              return webgl.draws - before;
            }),
          )
          .toBe(0);
      },
      contexts: () =>
        page.evaluate(() =>
          (window as unknown as Watched).webgl.contexts.map((one) =>
            one.isContextLost() ? "lost" : "live",
          ),
        ),
      lose: () =>
        page.evaluate(() =>
          (window as unknown as Watched).webgl.contexts[0]!.getExtension(
            "WEBGL_lose_context",
          )!.loseContext(),
        ),
    };
  }

  /** Where the orange dot of the card is in a slot, in percent of its size. */
  async function cardIn(page: Page, name: "hero" | "story") {
    // While the canvas fades in, its colours are not those of the card.
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.querySelector("[data-scene-host]")!.getAnimations().length,
        ),
      )
      .toBe(0);
    const frame = slot(page, name).locator("> svg");
    const box = (await frame.boundingBox())!;
    const y = Math.max(box.y, 53);
    const clip = { ...box, y, height: Math.min(box.y + box.height, 720) - y };
    const png = (await page.screenshot({ clip })).toString("base64");
    const dot = await page.evaluate(async (data) => {
      const image = await createImageBitmap(
        await (await fetch(`data:image/png;base64,${data}`)).blob(),
      );
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const pen = canvas.getContext("2d")!;
      const read = (from: CanvasImageSource) => {
        pen.drawImage(from, 0, 0);
        return pen.getImageData(0, 0, image.width, image.height).data;
      };
      pen.fillStyle = getComputedStyle(
        document.documentElement,
      ).getPropertyValue("--signal");
      pen.fillRect(0, 0, 1, 1);
      const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
      const pixels = read(image);
      let [count, sumX, sumY] = [0, 0, 0];
      for (let index = 0; index < pixels.length; index += 4) {
        const far =
          Math.abs(pixels[index]! - r!) +
          Math.abs(pixels[index + 1]! - g!) +
          Math.abs(pixels[index + 2]! - b!);
        if (far > 24) continue;
        count += 1;
        sumX += (index / 4) % image.width;
        sumY += Math.floor(index / 4 / image.width);
      }
      return count > 10
        ? { x: sumX / count, y: sumY / count, scale: image.width }
        : null;
    }, png);
    if (!dot) return null;
    const pixel = box.width / dot.scale;
    return {
      x: ((dot.x * pixel) / box.width) * 540,
      y: ((dot.y * pixel + y - box.y) / box.height) * 420,
    };
  }

  /** The dot for a card at In Progress, as the poster draws it. */
  const IN_PROGRESS = { x: 326, y: 241 };

  test("the poster stays until the first frame, then the two change places", async ({
    page,
  }) => {
    await expectWebGl(page);
    await page.addInitScript(() => {
      const log: { scene: boolean; canvas: boolean; poster: number }[] = [];
      Object.assign(window, { log });
      const look = () => {
        const hero = document.querySelector<HTMLElement>(
          '[data-scene-slot="hero"]',
        );
        const poster = hero?.querySelector(":scope > svg");
        if (hero && poster) {
          log.push({
            scene: hero.dataset.scene !== undefined,
            canvas: hero.querySelector("canvas") !== null,
            poster: Number(getComputedStyle(poster).opacity),
          });
        }
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    const webgl = await watchWebGl(page);
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const poster = page.getByRole("img", { name: /./ }).first();
    const before = await poster.boundingBox();
    await expect(slot(page, "hero")).toHaveAttribute("data-scene");
    await expect(slot(page, "hero").locator("> svg")).toHaveCSS("opacity", "0");
    expect(await webgl.draws()).toBeGreaterThan(20);
    const log = await page.evaluate(
      () =>
        (
          window as unknown as {
            log: { scene: boolean; canvas: boolean; poster: number }[];
          }
        ).log,
    );
    expect(log.some(({ scene }) => !scene)).toBe(true);
    expect(log.some(({ scene }) => scene)).toBe(true);
    for (const frame of log) {
      expect(frame.canvas).toBe(frame.scene);
      if (!frame.scene) expect(frame.poster).toBe(1);
    }
    // One description, and the canvas is not part of it.
    expect(await poster.boundingBox()).toEqual(before);
    await expect(
      slot(page, "hero").getByRole("img", { name: /./ }),
    ).toHaveCount(1);
    await expect(
      page.locator("[aria-hidden=true] > canvas:not([tabindex])"),
    ).toHaveCount(1);
    const card = await cardIn(page, "hero");
    expect(Math.abs(card!.x - IN_PROGRESS.x)).toBeLessThan(6);
    expect(Math.abs(card!.y - IN_PROGRESS.y)).toBeLessThan(6);
  });

  test("the canvas changes slots only while the hero is off the screen", async ({
    page,
  }) => {
    await expectWebGl(page);
    const webgl = await watchWebGl(page);
    await openPinned(page);
    await expect(slot(page, "hero").locator("> svg")).toHaveCSS("opacity", "0");
    const end = await page.evaluate(() => {
      const spacer = document.querySelector(".pin-spacer")!;
      return Math.round(spacer.getBoundingClientRect().top + scrollY + 200);
    });
    const look = () =>
      page.evaluate(() => {
        const hero = document.querySelector('[data-scene-slot="hero"]')!;
        const { bottom } = hero
          .querySelector(":scope > svg")!
          .getBoundingClientRect();
        const owner = document
          .querySelector("canvas")
          ?.closest<HTMLElement>("[data-scene-slot]");
        return { heroShows: bottom > 53, owner: owner?.dataset.sceneSlot };
      });
    const places = async (positions: number[]) => {
      const seen: { at: number; x: number; y: number }[] = [];
      const owners: string[] = [];
      for (const at of positions) {
        await page.evaluate((y) => scrollTo(0, y), at);
        await twoFrames(page);
        // The last place is in the story, which gets the canvas when it is pinned.
        if (at >= end)
          await expect.poll(async () => (await look()).owner).toBe("story");
        const { heroShows, owner } = await look();
        if (owners.at(-1) !== owner) owners.push(owner!);
        if (!heroShows) continue;
        // Any part of the hero on the screen: the canvas is in it, with the card on it.
        expect(owner, `at ${at}`).toBe("hero");
        // After the first frame the card still glides to its place.
        if (at < 230) await webgl.rest();
        const card = at < 230 ? await cardIn(page, "hero") : null;
        if (at < 230) expect(card, `at ${at}`).not.toBeNull();
        if (card) seen.push({ at, ...card });
      }
      return { seen, owners };
    };
    const down = Array.from(
      { length: Math.ceil(end / 60) + 1 },
      (_, index) => index * 60,
    );
    const goingDown = await places(down);
    const goingUp = await places(down.toReversed());
    expect(goingDown.owners).toEqual(["hero", "story"]);
    expect(goingUp.owners).toEqual(["story", "hero"]);
    // The same page position shows the same card, whichever way the reader came.
    const back = goingUp.seen.toReversed();
    goingDown.seen.forEach(({ at, x, y }, index) => {
      expect(back[index]!.at).toBe(at);
      expect(Math.abs(back[index]!.x - x), `at ${at}`).toBeLessThan(4);
      expect(Math.abs(back[index]!.y - y), `at ${at}`).toBeLessThan(4);
    });
    // It moves on in small parts, never from one station to another at once.
    for (let index = 1; index < goingDown.seen.length; index += 1) {
      const [a, b] = [goingDown.seen[index - 1]!, goingDown.seen[index]!];
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(75);
    }
    expect(await webgl.contexts()).toEqual(["live"]);
  });

  test("a jump from the story to the top finds the hero as it was", async ({
    page,
  }) => {
    await expectWebGl(page);
    await openPinned(page);
    await expect(slot(page, "hero").locator("> svg")).toHaveCSS("opacity", "0");
    await scrollToStep(page, 0.5);
    await expect(slot(page, "story")).toHaveAttribute("data-scene");
    await page.evaluate(() => scrollTo(0, 0));
    // In the first frame at the top the canvas is there, and the card at its place.
    const first = await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => {
            const hero = document.querySelector<HTMLElement>(
              '[data-scene-slot="hero"]',
            )!;
            resolve({
              canvas: hero.querySelector("canvas") !== null,
              poster: getComputedStyle(hero.querySelector(":scope > svg")!)
                .opacity,
            });
          }),
        ),
    );
    expect(first).toEqual({ canvas: true, poster: "0" });
    const card = await cardIn(page, "hero");
    expect(Math.abs(card!.x - IN_PROGRESS.x)).toBeLessThan(6);
  });

  test("the card stands at the station of each step", async ({ page }) => {
    await expectWebGl(page);
    const webgl = await watchWebGl(page);
    await openPinned(page);
    await scrollToStep(page, 0.5);
    await expect(slot(page, "story").locator("> svg")).toHaveCSS(
      "opacity",
      "0",
    );
    const at: { x: number; y: number }[] = [];
    for (const step of STEPS.keys()) {
      await scrollToStep(page, step + 0.5);
      await expectStep(page, step);
      await webgl.rest();
      at.push((await cardIn(page, "story"))!);
    }
    // Along the front to the lower right, then to the far side, and back to the upper left.
    expect(at[1]!.x).toBeGreaterThan(at[0]!.x + 60);
    expect(at[2]!.x).toBeGreaterThan(at[1]!.x + 60);
    expect(at[3]!.y).toBeLessThan(at[2]!.y - 40);
    expect(at[4]!.x).toBeLessThan(at[3]!.x - 60);
    expect(at[5]!.x).toBeLessThan(at[4]!.x - 60);
  });

  test("surfaces have the colours of their tokens, also after a theme change", async ({
    page,
  }) => {
    await expectWebGl(page);
    await page.goto("/");
    await expect(slot(page, "hero").locator("> svg")).toHaveCSS("opacity", "0");
    const difference = async (
      token: string,
      point: { x: number; y: number },
    ) => {
      const box = (await slot(page, "hero").locator("> svg").boundingBox())!;
      const shot = await page.screenshot({
        clip: {
          x: Math.round(box.x + (point.x / 540) * box.width) - 1,
          y: Math.round(box.y + (point.y / 420) * box.height) - 1,
          width: 3,
          height: 3,
        },
      });
      return page.evaluate(
        async ([data, name]) => {
          const image = await createImageBitmap(
            await (await fetch(`data:image/png;base64,${data}`)).blob(),
          );
          const pen = document.createElement("canvas").getContext("2d")!;
          pen.drawImage(image, 0, 0);
          const seen = pen.getImageData(1, 1, 1, 1).data;
          pen.fillStyle = getComputedStyle(
            document.documentElement,
          ).getPropertyValue(`--${name}`);
          pen.fillRect(0, 0, 3, 3);
          const wanted = pen.getImageData(1, 1, 1, 1).data;
          return Math.max(
            ...[0, 1, 2].map((part) => Math.abs(seen[part]! - wanted[part]!)),
          );
        },
        [shot.toString("base64"), token] as const,
      );
    };
    // The middle of the table, the two sides of a plinth (Done), and the dot on the card.
    const points = {
      surface: { x: 252, y: 150 },
      "surface-sunken": { x: 236, y: 107 },
      canvas: { x: 282, y: 107 },
      signal: IN_PROGRESS,
    };
    const check = async () => {
      for (const [token, point] of Object.entries(points)) {
        await expect
          .poll(() => difference(token, point), token)
          .toBeLessThanOrEqual(3);
      }
    };
    await check();
    const was = await page.evaluate(() => document.documentElement.className);
    await page.evaluate(() => {
      const root = document.documentElement;
      const dark = root.classList.contains("dark");
      root.classList.replace(dark ? "dark" : "light", dark ? "light" : "dark");
    });
    expect(
      await page.evaluate(() => document.documentElement.className),
    ).not.toBe(was);
    await check();
  });

  test("draws nothing while the page is still, and has one context", async ({
    page,
  }) => {
    await expectWebGl(page);
    const webgl = await watchWebGl(page);
    await openPinned(page);
    await expect(slot(page, "hero")).toHaveAttribute("data-scene");
    for (const position of [-0.5, 0.5, 2.9]) {
      const before = await webgl.draws();
      await scrollToStep(page, position);
      await page.waitForTimeout(1000);
      const rest = await webgl.draws();
      // It did draw on the way, so the silence after it means something.
      expect(rest, `on the way to ${position}`).toBeGreaterThan(before);
      await page.waitForTimeout(500);
      expect(await webgl.draws(), `at ${position}`).toBe(rest);
    }
    expect(await webgl.contexts()).toEqual(["live"]);
    await page
      .getByRole("banner")
      .getByRole("link", { name: "Sign in" })
      .click();
    await expect(page).toHaveURL(/\/sign-in$/);
    await expect.poll(webgl.contexts).toEqual(["lost"]);
  });

  test("nothing leaves the app while the page loads and scrolls", async ({
    context,
    page,
  }) => {
    await expectWebGl(page);
    const urls: string[] = [];
    context.on("request", (request) => urls.push(request.url()));
    await openPinned(page);
    await expect(slot(page, "hero")).toHaveAttribute("data-scene");
    for (const step of STEPS.keys()) await scrollToStep(page, step + 0.5);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect(page.getByRole("contentinfo")).toBeInViewport();
    await page.waitForLoadState("networkidle");
    expect(
      urls.filter(
        (url) => !/^(data|blob):/.test(url) && new URL(url).origin !== APP_URL,
      ),
    ).toEqual([]);
  });

  test.describe("the poster and the drawn route stay", () => {
    const withoutWebGl = () => {
      const { getContext } = HTMLCanvasElement.prototype;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        ...args: unknown[]
      ) {
        if (!/webgl/.test(String(args[0]))) {
          return getContext.apply(this, args as never);
        }
        Object.assign(window, { refused: true });
        return null;
      } as typeof getContext;
    };
    const saveData = () => {
      Object.defineProperty(Navigator.prototype, "connection", {
        configurable: true,
        get: () => ({ saveData: true }),
      });
    };
    const lowEnd = () => {
      Object.defineProperty(Navigator.prototype, "hardwareConcurrency", {
        configurable: true,
        get: () => 2,
      });
    };

    /** Otherwise the drawings are only there because the app has not tried yet. */
    const expectRefused = (page: Page) =>
      expect.poll(() => page.evaluate(() => "refused" in window)).toBe(true);

    const measure = async (page: Page) => {
      await scrollToStep(page, 0.5);
      await expectStep(page, 0);
      return page.evaluate(() => {
        const box = document
          .querySelector('[data-scene-slot="story"]')!
          .getBoundingClientRect();
        return {
          slot: [box.x, box.y, box.width, box.height].map(Math.round),
          page: document.documentElement.scrollHeight,
        };
      });
    };

    const expectDrawings = async (page: Page) => {
      await expect(page.locator("canvas")).toHaveCount(0);
      for (const name of ["hero", "story"] as const) {
        await expect(slot(page, name)).not.toHaveAttribute("data-scene");
        await expect(slot(page, name).locator("> svg")).toHaveCSS(
          "opacity",
          "1",
        );
      }
      for (const box of await page.locator("[data-station-box]").all()) {
        await expect(box).toHaveCSS("opacity", "1");
      }
    };

    for (const [name, script] of [
      ["without WebGL", withoutWebGl],
      ["with saveData", saveData],
      ["on a low-end device", lowEnd],
    ] as const) {
      test(name, async ({ page }) => {
        await page.addInitScript(script);
        await openPinned(page);
        await page.waitForLoadState("networkidle");
        if (script === withoutWebGl) await expectRefused(page);
        await scrollToStep(page, 3.5);
        await expectStep(page, 3);
        await twoFrames(page);
        await expectDrawings(page);
      });
    }

    test("after the context is lost, with the same slot and pin", async ({
      page,
    }) => {
      await expectWebGl(page);
      const webgl = await watchWebGl(page);
      await openPinned(page);
      await expect(slot(page, "hero")).toHaveAttribute("data-scene");
      await scrollToStep(page, 0.5);
      await expect(slot(page, "story")).toHaveAttribute("data-scene");
      const withScene = await measure(page);
      await webgl.lose();
      await expectDrawings(page);
      expect(await measure(page)).toEqual(withScene);
      await page.evaluate(() => scrollTo(0, 0));
      await expect.poll(() => pinGap(page)).toBeGreaterThan(0);
      await twoFrames(page);
      await expectDrawings(page);
    });

    test("when the renderer cannot start", async ({ page }) => {
      await page.addInitScript(() => {
        // The context is there, but the renderer cannot be built with it.
        WebGL2RenderingContext.prototype.getContextAttributes = () => {
          Object.assign(window, { refused: true });
          throw new Error("no renderer");
        };
      });
      await openPinned(page);
      await expectRefused(page);
      await page.waitForLoadState("networkidle");
      await expectDrawings(page);
    });
  });
});

test.describe("quality", () => {
  test("axe finds nothing at the hero and at each pinned step", async ({
    page,
  }) => {
    await expectWebGl(page);
    test.slow();
    await openPinned(page);
    await expect(slot(page, "hero")).toHaveAttribute("data-scene");
    await expectNoA11yViolations(page);
    for (const step of STEPS.keys()) {
      await scrollToStep(page, step + 0.5);
      await expectStep(page, step);
      await expectNoA11yViolations(page);
    }
  });

  test("the headline or the poster is the LCP, and nothing shifts", async ({
    browserName,
    page,
  }) => {
    await expectWebGl(page);
    await page.addInitScript(() => {
      const shifts =
        PerformanceObserver.supportedEntryTypes.includes("layout-shift");
      const vitals = { lcp: 0, element: "", cls: 0, shifts };
      Object.assign(window, { vitals });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & {
          element?: Element;
        })[]) {
          vitals.lcp = entry.startTime;
          vitals.element = entry.element?.id || entry.element?.tagName || "";
        }
      }).observe({ type: "largest-contentful-paint", buffered: true });
      // Only Chromium has this one; the places below are compared in every browser.
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
        })[]) {
          if (!entry.hadRecentInput) vitals.cls += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    await openPinned(page);
    await expect(slot(page, "hero")).toHaveAttribute("data-scene");
    // Where the sections are in the page, and how long it is.
    const places = () =>
      page.evaluate(() => [
        document.documentElement.scrollHeight,
        ...["#how-it-works", ".pin-spacer", "#for-recruiters", "#metrics"].map(
          (one) =>
            Math.round(
              document.querySelector(one)!.getBoundingClientRect().top +
                scrollY,
            ),
        ),
      ]);
    const before = await places();
    for (let at = 0; at <= LENGTH + 1; at += 0.5) {
      await scrollToStep(page, at - 1);
      await page.waitForTimeout(50);
      expect(await places(), `at ${at - 1}`).toEqual(before);
    }
    const vitals = await page.evaluate(
      () =>
        (
          window as unknown as {
            vitals: {
              lcp: number;
              element: string;
              cls: number;
              shifts: boolean;
            };
          }
        ).vitals,
    );
    test.info().annotations.push({
      type: "vitals",
      description: JSON.stringify(vitals),
    });
    expect(vitals.element).toBe("hero");
    expect(vitals.lcp).toBeLessThanOrEqual(2500);
    if (browserName === "chromium") expect(vitals.shifts).toBe(true);
    expect(vitals.cls).toBeLessThanOrEqual(0.1);
  });
});
