import type { Page } from "@playwright/test";

import { duration, moment } from "../../src/design/motion";
import { expect, test } from "../fixtures";
import { openGallery } from "../support/gallery";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

/** How to open each overlay, and the element that moves. */
const OVERLAYS = {
  Dialog: {
    open: (page: Page) => button(page, "Open form dialog").click(),
    panel: "[role=dialog]",
    animation: "dialog",
    enter: duration.moderate,
    exit: duration.base,
  },
  Sheet: {
    open: (page: Page) => button(page, "Open 420 px sheet").click(),
    panel: "[role=dialog]",
    animation: "sheet",
    enter: duration.moderate,
    exit: duration.base,
  },
  Popover: {
    open: (page: Page) => button(page, "Open popover").click(),
    panel: "[role=dialog]",
    animation: "floating",
    enter: duration.base,
    exit: duration.fast,
  },
  Menu: {
    open: (page: Page) =>
      page.getByLabel("Track, default").first().press("Enter"),
    panel: "[role=listbox]",
    animation: "floating",
    enter: duration.base,
    exit: duration.fast,
  },
} as const;

interface Phase {
  name: string;
  ms: number;
  moves: boolean;
}

/**
 * Notes the computed animation of each overlay at the moment it opens or closes. Reading it
 * later would race with an exit of 120 ms.
 */
const record = (page: Page) =>
  page.evaluate(() => {
    const phases: Record<string, Phase> = {};
    Object.assign(window, { __phases: phases });
    new MutationObserver(() => {
      document
        .querySelectorAll("[role=dialog][data-state], [role=listbox]")
        .forEach((element) => {
          const state = element.getAttribute("data-state") ?? "open";
          if (phases[state]) return;
          const { animationName, animationDuration } =
            getComputedStyle(element);
          // Radix holds a floating panel back until it knows its place.
          if (animationName === "none") return;
          const frames = element
            .getAnimations()
            .flatMap(({ effect }) => (effect as KeyframeEffect).getKeyframes());
          phases[state] = {
            name: animationName,
            ms: Math.round(Number.parseFloat(animationDuration) * 1000),
            moves: frames.some(
              ({ transform, translate, scale }) =>
                (transform && transform !== "none") || translate || scale,
            ),
          };
        });
    }).observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ["data-state", "style"],
    });
  });

/** Opens and closes an overlay, and returns both phases. */
async function phasesOf(
  page: Page,
  { open, panel }: { open: (page: Page) => Promise<void>; panel: string },
) {
  await openGallery(page);
  await record(page);
  await open(page);
  await expect(page.locator(panel)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(panel)).toHaveCount(0);
  const phases = await page.evaluate(
    () => (window as unknown as { __phases: Record<string, Phase> }).__phases,
  );
  return { enter: phases.open!, exit: phases.closed! };
}

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  for (const [name, overlay] of Object.entries(OVERLAYS)) {
    test(`${name} enters and leaves with the tokens, the exit faster`, async ({
      page,
    }) => {
      expect(overlay.exit).toBeLessThan(overlay.enter);
      const { animation, enter, exit } = overlay;
      expect(await phasesOf(page, overlay)).toEqual({
        enter: { name: `${animation}-in`, ms: enter, moves: true },
        exit: { name: `${animation}-out`, ms: exit, moves: true },
      });
    });
  }
});

for (const { source, os, setting } of [
  { source: "the OS asks for it", os: "reduce", setting: "system" },
  { source: "Always reduce", os: "no-preference", setting: "always" },
] as const) {
  test.describe(`reduced motion: ${source}`, () => {
    test.use({ reducedMotion: os });

    for (const [name, overlay] of Object.entries(OVERLAYS)) {
      test(`${name} only fades, for ${moment.reduced} ms at most`, async ({
        page,
      }) => {
        await page.addInitScript(
          (value) => localStorage.setItem("worksim.reduce-motion", value),
          setting,
        );
        expect(moment.reduced).toBeLessThanOrEqual(120);
        expect(await phasesOf(page, overlay)).toEqual({
          enter: { name: "fade-in", ms: moment.reduced, moves: false },
          exit: { name: "fade-out", ms: moment.reduced, moves: false },
        });
      });
    }
  });
}
