import type { Page } from "@playwright/test";

import { expect, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import { openIn } from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

const seal = (page: Page) => page.locator("[data-seal]");
const medal = (page: Page) => page.locator("[data-seal] > span");
const stamped = /animate-stamp/;

/** Counts what the number of the sprint does, from the first paint on. */
const watchRolls = (page: Page) =>
  page.addInitScript(() => {
    const seen = window as unknown as { rolls: number };
    seen.rolls = 0;
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      if (this.closest("[data-sprint-number]")) seen.rolls++;
      return animate.apply(this, args);
    };
  });
const rolls = (page: Page) =>
  page.evaluate(() => (window as unknown as { rolls: number }).rolls);

/** This browser knows Sprint 1; the enrollment has moved on to Sprint 2 since then. */
async function advance(page: Page) {
  await openIn(page, "default", "/dashboard");
  await expect(page.locator("[data-sprint-number]")).toHaveText("1");
  expect(await rolls(page)).toBe(0);
  await openIn(page, "dashboard.two-active", "/dashboard");
  await expect(seal(page)).toBeVisible();
}

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("a new sprint rolls in and stamps its seal, once (R11, MO-09)", async ({
    page,
  }) => {
    await watchRolls(page);
    await advance(page);
    expect(await rolls(page)).toBe(2);
    await expect(seal(page)).toHaveClass(stamped);
    await expect(
      page.locator("[data-sprint-number] > :not([aria-hidden])"),
    ).toHaveText("2");

    await page.reload();
    await expect(seal(page)).toBeVisible();
    expect(await rolls(page)).toBe(0);
    await expect(seal(page)).not.toHaveClass(stamped);
  });

  test("the first visit shows the end state", async ({ page }) => {
    await watchRolls(page);
    await openIn(page, "dashboard.two-active", "/dashboard");
    await expect(seal(page)).toBeVisible();
    expect(await rolls(page)).toBe(0);
    await expect(seal(page)).not.toHaveClass(stamped);
  });

  test("a seal leans towards the pointer, at most 8° (R10)", async ({
    page,
  }) => {
    await openIn(page, "dashboard.two-active", "/dashboard");
    await seal(page).scrollIntoViewIfNeeded();
    const box = (await seal(page).boundingBox())!;
    const style = () =>
      medal(page).evaluate(
        (element) => (element as HTMLElement).style.transform,
      );
    // The first contact loads the code; the next movement tilts.
    await expect
      .poll(async () => {
        await page.mouse.move(box.x + box.width - 6, box.y + 40);
        await page.mouse.move(box.x + box.width - 3, box.y + 40);
        return style();
      })
      .toMatch(/rotateY\([1-8](\.\d+)?deg\)/);
    await page.mouse.move(0, 0);
    await expect.poll(style).toBe("");
  });
});

test("with reduced motion nothing rolls, stamps or tilts (AC6)", async ({
  page,
}) => {
  await watchRolls(page);
  await advance(page);
  expect(await rolls(page)).toBe(0);
  expect(
    await seal(page).evaluate(
      (element) => getComputedStyle(element).animationName,
    ),
  ).toBe("none");
  const code = page.waitForResponse((response) =>
    response.url().includes("/_next/"),
  );
  await seal(page).hover();
  await code;
  await page.mouse.move(5, 5);
  await seal(page).hover({ position: { x: 70, y: 40 } });
  expect(
    await medal(page).evaluate(
      (element) => (element as HTMLElement).style.transform,
    ),
  ).toBe("");
});
