import type { Page } from "@playwright/test";

import { expect, expectNoA11yViolations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";

test.use({ baseURL: DEV_TOOLS_URL });

const catalog = (page: Page) => page.getByRole("list", { name: "Catalog" });
const entry = (page: Page) =>
  catalog(page).getByRole("heading", { name: "Courier Dispatch" });

test.beforeEach(async ({ page }) => {
  await page.goto("/dev/api");
  await expect(entry(page)).toBeVisible();
});

test("the seeded catalog comes through hook, query, port and mock", async ({
  page,
}) => {
  await expect(page.getByText("Signed in as Nour Adel")).toBeVisible();
  await expect(catalog(page).getByRole("listitem")).toHaveCount(6);
  await expectNoA11yViolations(page);
});

test("shows nothing, then the skeleton after 300 ms, then the data", async ({
  page,
}) => {
  await page.evaluate(() => window.__WORKSIM_MOCK__!.setLatency(2_000));
  await page.clock.install({ time: "2026-12-14T08:00:00Z" });
  await page.clock.pauseAt("2026-12-14T09:00:00Z");
  await page.getByRole("button", { name: "Load again" }).click();
  const skeleton = page.locator("[data-skeleton=card]");

  await page.clock.runFor(1);
  await expect(catalog(page)).toHaveCount(0);
  await page.clock.runFor(290);
  await expect(skeleton).toHaveCount(0);
  await page.clock.runFor(60);
  await expect(skeleton).toBeVisible();
  await expect(catalog(page)).toHaveCount(0);
  await page.clock.runFor(2_000);
  // The engine reads the saved state in real time; a paused clock holds back the page update.
  await page.clock.resume();
  await expect(entry(page)).toBeVisible();
  await expect(skeleton).toHaveCount(0);
});

test("a fault shows the error state, and Try again recovers", async ({
  page,
}) => {
  await page.evaluate(() =>
    window.__WORKSIM_MOCK__!.injectFault("enrollment.catalog", "InternalError"),
  );
  // The fault also hits the first request after a reload.
  await page.reload();
  const alert = page.getByRole("alert").filter({ hasText: "went wrong" });
  await expect(alert).toContainText("Something went wrong on our side.");
  await expect(page.getByText(/^Reference: mock-/)).toBeVisible();
  await expectNoA11yViolations(page);

  const retry = page.getByRole("button", { name: "Try again" });
  await retry.focus();
  await page.keyboard.press("Enter");
  await expect(entry(page)).toBeVisible();
  await expect(alert).toHaveCount(0);
});

test("an error that is not a 500 shows no reference", async ({ page }) => {
  await page.evaluate(() =>
    window.__WORKSIM_MOCK__!.injectFault("enrollment.catalog", "RateLimited"),
  );
  await page.getByRole("button", { name: "Load again" }).click();
  await expect(page.getByText("Too many requests.")).toBeVisible();
  await expect(page.getByText(/^Reference/)).toHaveCount(0);
});

test("a theme change goes to the account and survives a reload", async ({
  mock,
  page,
  theme,
}) => {
  // The profile comes apart from the catalog, and brings the theme of the account.
  await expect(page.getByText("Signed in as Nour Adel")).toBeVisible();
  const toggle = page.getByRole("button", { name: /^Theme: / });
  await expect(toggle).toHaveAccessibleName("Theme: System");
  await toggle.click();
  await toggle.click();
  await expect(toggle).toHaveAccessibleName("Theme: Dark");
  // The mark goes when the account has the choice.
  const pending = () =>
    page.evaluate(() => localStorage.getItem("worksim.theme.pending"));
  await expect.poll(pending).toBeNull();

  await page.reload();
  await expect(toggle).toHaveAccessibleName("Theme: Dark");
  expect(await theme.current()).toBe("dark");

  // Without the local copy, only the account can know the choice.
  await page.evaluate(() => localStorage.removeItem("worksim.theme"));
  await page.reload();
  await expect(toggle).toHaveAccessibleName("Theme: Dark");
  expect(await page.evaluate(() => localStorage.getItem("worksim.theme"))).toBe(
    "dark",
  );

  await mock.reset("default");
  await expect(toggle).toHaveAccessibleName("Theme: System");
});

test("the clock helper moves the engine's time", async ({ page }) => {
  const [before, after] = await page.evaluate(() => {
    const { clock } = window.__WORKSIM_MOCK__!;
    const first = clock.now();
    clock.advance(86_400_000);
    return [first, clock.now()];
  });
  const moved = Date.parse(after!) - Date.parse(before!);
  expect(moved).toBeGreaterThanOrEqual(86_400_000);
  expect(moved).toBeLessThan(86_410_000);
});
