import type { Page, Response } from "@playwright/test";

import { expect, test } from "../fixtures";

/** Words that stay in the minified code of each part that loads on demand (FU-022). */
const PARTS = {
  motion: "layoutDependency",
  toasts: "data-sonner-toaster",
  positioning: "--radix-popper-available-height",
  dialogs: "onOpenAutoFocus",
  mockEngine: "worksim-mock-v",
  gsap: "pin-spacer",
  three: "CatmullRomCurve3",
};
type Part = keyof typeof PARTS;

function watch(page: Page) {
  const scripts: Response[] = [];
  page.on("response", (response) => {
    if (/\/_next\/.*\.js/.test(response.url())) scripts.push(response);
  });
  return async (): Promise<Part[]> => {
    await page.waitForLoadState("networkidle");
    // Not earlier: in Firefox, reading a script while it arrives can hide its end, and the
    // page then never counts as idle.
    const bodies = scripts.map((response) => response.text());
    const code = (await Promise.all(bodies)).join("\n");
    return (Object.keys(PARTS) as Part[]).filter((part) =>
      code.includes(PARTS[part]),
    );
  };
}

test("a page loads only the parts that it uses", async ({ page }) => {
  const landing = watch(page);
  await page.goto("/");
  expect(await landing()).toEqual([]);

  const dashboard = watch(page);
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await dashboard()).toEqual(["mockEngine"]);
});

test("positioning comes with the first tooltip, dialogs with the first panel", async ({
  page,
}) => {
  const loaded = watch(page);
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Help" }).click();
  await expect(page.getByRole("dialog", { name: "Help" })).toBeVisible();
  const parts = await loaded();
  expect(parts).toContain("positioning");
  expect(parts).not.toContain("motion");
  expect(parts).not.toContain("toasts");
});

/** Goes through the whole page, as a reader does. */
async function readToTheEnd(page: Page) {
  await page.evaluate(async () => {
    for (let at = 0; at < document.documentElement.scrollHeight; at += 600) {
      scrollTo(0, at);
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
    // "networkidle" is over since the page has loaded, so it does not see what the scroll asks
    // for: wait until nothing has arrived for 500 ms.
    const arrived = () => performance.getEntriesByType("resource").length;
    for (let last = -1; last !== arrived();) {
      last = arrived();
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  });
}

test("with reduced motion the landing page never asks for GSAP or three.js", async ({
  page,
}) => {
  const loaded = watch(page);
  await page.goto("/");
  await readToTheEnd(page);
  await expect(page.getByRole("contentinfo")).toBeInViewport();
  expect(await loaded()).toEqual([]);
  await expect(page.locator(".pin-spacer, canvas")).toHaveCount(0);
});

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  /** Before the app opens: a computer without WebGL must not look like an error of the app. */
  async function expectWebGl(page: Page) {
    const works = await page.evaluate(
      () => document.createElement("canvas").getContext("webgl2") !== null,
    );
    expect(
      works,
      "This browser has no WebGL2. Check the display and the GPU of this computer, not the app.",
    ).toBe(true);
  }

  test("GSAP and three.js come after the page has loaded", async ({ page }) => {
    await expectWebGl(page);
    const loaded = watch(page);
    await page.goto("/");
    await expect(page.locator("canvas")).toBeAttached();
    expect(await loaded()).toEqual(["gsap", "three"]);
    const early = await page.evaluate(
      async (words) => {
        const [navigation] = performance.getEntriesByType(
          "navigation",
        ) as PerformanceNavigationTiming[];
        const scripts = performance
          .getEntriesByType("resource")
          .filter(({ name }) => /\/_next\/.*\.js/.test(name));
        const found: string[] = [];
        for (const { name, startTime } of scripts) {
          if (startTime >= navigation!.loadEventStart) continue;
          const code = await (await fetch(name)).text();
          found.push(...words.filter((word) => code.includes(word)));
        }
        return found;
      },
      [PARTS.gsap, PARTS.three],
    );
    expect(early).toEqual([]);
  });

  test("three.js waits until the scene is near the screen", async ({
    page,
  }) => {
    await expectWebGl(page);
    const loaded = watch(page);
    await page.goto("/#metrics");
    await expect(page.locator(".pin-spacer")).toBeAttached();
    expect(await loaded()).toEqual(["gsap"]);
    await page.evaluate(() => scrollTo(0, 0));
    await expect(page.locator("canvas")).toBeAttached();
    expect(await loaded()).toEqual(["gsap", "three"]);
  });

  test("a narrow window loads GSAP for the headlines only", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 780 });
    const loaded = watch(page);
    await page.goto("/");
    await expect(page.locator("#for-recruiters > *").first()).toBeAttached();
    await readToTheEnd(page);
    await expect(page.getByRole("contentinfo")).toBeInViewport();
    expect(await loaded()).toEqual(["gsap"]);
  });
});
