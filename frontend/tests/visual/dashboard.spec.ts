import type { Page } from "@playwright/test";

import { expect, settleAnimations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import { openIn } from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

const region = (page: Page, name: string) => page.getByRole("region", { name });

const ready = async (page: Page) => {
  await page.evaluate(() => document.fonts.ready);
  await settleAnimations(page);
};

test.beforeEach(async ({ clock }) => {
  // Monday, 10:00 in Cairo. The clock stands still, and timers run.
  await clock.setFixedTime("2026-12-14T08:00:00Z");
});

for (const [name, enrollments, shift, seals] of [
  ["empty", "Browse catalog", "Project Genesis", "Close a sprint"],
  ["unverified", "Verify your email", "Project Genesis", "Close a sprint"],
  ["onboarding", "2 of 6 stages", "Project Genesis", "Close a sprint"],
  ["two-active", "required points done", "On shift until", "10 Dec 2026"],
  ["paused", "required points done", "Paused", "10 Dec 2026"],
  ["completed", "Browse catalog", "Sunday", "12 Nov 2026"],
] as const) {
  test(name, async ({ page }) => {
    await openIn(page, `dashboard.${name}`, "/dashboard");
    await expect(region(page, "Active enrollments")).toContainText(enrollments);
    await expect(region(page, "Shift window")).toContainText(shift);
    await expect(region(page, "Sprint seals")).toContainText(seals);
    await expect(region(page, "Notifications")).toContainText(
      /No notifications yet|Welcome to WorkSim/,
    );
    await ready(page);
    await expect(page).toHaveScreenshot(`dashboard-${name}.png`, {
      fullPage: true,
    });
  });
}

test("withdraw", async ({ page }) => {
  await openIn(page, "dashboard.two-active", "/dashboard");
  await expect(region(page, "Shift window")).toContainText("On shift until");
  await expect(region(page, "Sprint seals")).toContainText("10 Dec 2026");
  await expect(region(page, "Notifications")).toContainText("Welcome");
  await page
    .getByRole("button", { name: /^More actions for Courier/ })
    .press("Enter");
  await page
    .getByRole("button", { name: "Withdraw from simulation" })
    .press("Enter");
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await ready(page);
  await expect(page).toHaveScreenshot("dashboard-withdraw.png");
});
