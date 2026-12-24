import type { Page } from "@playwright/test";

import { expect, expectNoA11yViolations, test } from "../fixtures";
import { APP_URL } from "../servers";

const overflow = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

test.beforeEach(async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
});

test("has its sections in order, with one h1 and no skipped level", async ({
  page,
}) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Ship real tickets with an AI squad before your first job.",
  );
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "One ticket, start to merge",
    "Your squad",
    "Work like a real shift",
    "Disruptions happen",
    "Evidence recruiters can check",
  ]);
  const levels = await page
    .locator("h1, h2, h3, h4, h5, h6")
    .evaluateAll((all) => all.map(({ tagName }) => Number(tagName[1])));
  expect(levels[0]).toBe(1);
  levels.forEach((level, index) => {
    if (index > 0) expect(level - levels[index - 1]!).toBeLessThanOrEqual(1);
  });
});

test("has the landmarks of a page, each one once", async ({ page }) => {
  for (const role of ["banner", "main", "contentinfo", "navigation"] as const) {
    await expect(page.getByRole(role)).toHaveCount(1);
  }
  await expect(page.getByRole("main").locator("> section")).toHaveCount(6);
});

test("the story shows one ticket in all six columns", async ({ page }) => {
  const steps = page.locator("[data-step]");
  await expect(steps.getByRole("heading", { level: 3 })).toHaveText([
    "Backlog",
    "To Do",
    "In Progress",
    "Code Review",
    "In QA",
    "Done",
  ]);
  await expect(steps.nth(0)).toContainText("SIM-14");
  await expect(steps.nth(1)).toContainText("Due Wed 16 Dec");
  await expect(steps.nth(2)).toContainText("3 passed · 0 failed");
  await expect(steps.nth(3)).toContainText("Round 1 of 3");
  await expect(steps.nth(3)).toContainText("Blocking");
  await expect(steps.nth(4)).toContainText("Edge cases");
  await expect(steps.nth(5)).toContainText("main@r42");
  await expect(steps.nth(5)).toContainText("Merged");
});

test("every agent is labelled as AI", async ({ page }) => {
  const squad = page.getByRole("region", { name: "Your squad" });
  await expect(squad.getByRole("listitem")).toHaveCount(7);
  for (const agent of await squad.getByRole("listitem").all()) {
    await expect(agent.getByText("AI", { exact: true })).toBeVisible();
    await expect(
      agent.getByText(/^(Shift-bound|Available 24\/7)$/),
    ).toBeVisible();
  }
});

test("Skip story goes past the story with the keyboard", async ({ page }) => {
  const skip = page.getByRole("link", { name: "Skip story" });
  for (let press = 0; press < 20; press += 1) {
    await page.keyboard.press("Tab");
    if (await skip.evaluate((link) => link === document.activeElement)) break;
  }
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#squad$/);
  const heading = page.getByRole("heading", { name: "Your squad" });
  await expect(heading).toBeFocused();
  // The sticky header does not cover it.
  expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(52);
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("contentinfo").getByRole("link", { name: "Sign in" }),
  ).toBeFocused();
});

test("every link leads somewhere", async ({ page }) => {
  const links = await page.locator("a[href]").evaluateAll((all) =>
    all.map((link) => ({
      name: link.textContent!.trim(),
      href: link.getAttribute("href")!,
    })),
  );
  expect(links.length).toBeGreaterThan(8);
  for (const { name } of links) expect(name).not.toBe("");

  const targets = [...new Set(links.map(({ href }) => href))];
  expect(targets).toContain("/register");
  for (const href of targets) {
    if (href.startsWith("#")) {
      await expect(page.locator(href), href).toHaveCount(1);
    }
  }
  for (const href of targets.filter((target) => !target.startsWith("#"))) {
    expect(new URL(href, APP_URL).origin, href).toBe(APP_URL);
    const response = await page.goto(href);
    // Firefox asks again for a page it has, and hears that it is still the same.
    expect([200, 304], href).toContain(response?.status());
    await expect(page.getByRole("heading", { level: 1 }), href).toBeVisible();
  }
});

test("Start your first sprint opens the registration", async ({ page }) => {
  await page
    .getByRole("main")
    .getByRole("link", { name: "Start your first sprint" })
    .click();
  await expect(page).toHaveURL("/register");
  await expect(
    page.getByRole("heading", { level: 1, name: "Create your account" }),
  ).toBeVisible();
  await expect(page).toHaveTitle("Register · WorkSim");
});

test("the header gets a surface once the page scrolls", async ({ page }) => {
  const header = page.getByRole("banner");
  const fill = () =>
    header.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(await fill()).toBe("rgba(0, 0, 0, 0)");
  await page.mouse.wheel(0, 400);
  await expect(header).toHaveAttribute("data-scrolled");
  expect(await fill()).not.toBe("rgba(0, 0, 0, 0)");
  expect((await header.boundingBox())!.y).toBe(0);
});

test("no request leaves the app", async ({ context, page }) => {
  const urls: string[] = [];
  context.on("request", (request) => urls.push(request.url()));
  await page.goto("/");
  for (let step = 0; step < 14; step += 1) {
    await page.mouse.wheel(0, 700);
    await page.waitForTimeout(50);
  }
  await expect(page.getByRole("contentinfo")).toBeInViewport();
  await page.waitForLoadState("networkidle");
  expect(urls.length).toBeGreaterThan(3);
  const outside = urls.filter(
    (url) => !/^(data|blob):/.test(url) && new URL(url).origin !== APP_URL,
  );
  expect(outside).toEqual([]);
});

test.describe("sizes", () => {
  for (const width of [360, 768, 1024, 1280, 1920]) {
    test(`no sideways scroll at ${width} px, and axe finds nothing`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 780 });
      expect(await overflow(page)).toBe(0);
      await expectNoA11yViolations(page);
    });
  }
});

test.describe("without JavaScript", () => {
  // Chromium reports the preloaded scripts that it then may not run.
  test.use({
    javaScriptEnabled: false,
    allowedErrors: /request failed: .*\.js \(csp\)/,
  });

  test("the whole page is there", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(5);
    await expect(page.locator("[data-step]").last()).toContainText("main@r42");
  });
});

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("the squad drawing draws itself and ends in its static form", async ({
    page,
  }) => {
    const drawing = page
      .getByRole("region", { name: "Your squad" })
      .locator("svg[data-draw]");
    const names = await drawing
      .locator("path, [data-seat]")
      .evaluateAll((all) =>
        all.map((one) => getComputedStyle(one).animationName),
      );
    expect(names.filter((name) => name === "appear")).toHaveLength(7);
    expect(names.filter((name) => name === "draw").length).toBeGreaterThan(8);
    await drawing.evaluate((svg) =>
      Promise.all(
        svg.getAnimations({ subtree: true }).map(({ finished }) => finished),
      ),
    );
    const opacities = await drawing
      .locator("[data-seat]")
      .evaluateAll((seats) =>
        seats.map((seat) => getComputedStyle(seat).opacity),
      );
    expect(opacities).toEqual(Array(7).fill("1"));
  });
});

test("the squad drawing is static under reduced motion", async ({ page }) => {
  const animations = await page
    .getByRole("region", { name: "Your squad" })
    .locator("svg[data-draw]")
    .evaluate((svg) => svg.getAnimations({ subtree: true }).length);
  expect(animations).toBe(0);
});
