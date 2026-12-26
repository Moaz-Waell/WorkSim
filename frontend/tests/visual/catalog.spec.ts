import type { Page } from "@playwright/test";

import { expect, settleAnimations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import { openIn } from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

const shoot = async (page: Page, name: string, fullPage = true) => {
  await page.evaluate(() => document.fonts.ready);
  await settleAnimations(page);
  await expect(page).toHaveScreenshot(`catalog-${name}.png`, { fullPage });
};

async function openSimulation(page: Page, seedId: string, title: string) {
  await openIn(page, seedId, "/catalog");
  await page.getByRole("link", { name: title }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  // Its text needs the profile, which has an answer of its own.
  await expect(page.getByRole("button", { name: /^Account/ })).toBeVisible();
}

test("catalog", async ({ page }) => {
  await openIn(page, "catalog.limit", "/catalog");
  await expect(page.getByRole("article")).toHaveCount(6);
  await shoot(page, "all");
});

test("no match", async ({ page }) => {
  await openIn(page, "default", "/catalog?difficulty=beginner&q=submarine");
  await expect(
    page.getByRole("button", { name: "Clear filters" }),
  ).toBeVisible();
  await shoot(page, "no-match");
});

test("detail", async ({ page }) => {
  await openSimulation(page, "default", "Campus Library");
  await shoot(page, "detail");
});

test("blocked detail", async ({ page }) => {
  await openSimulation(page, "catalog.limit", "Event Ticketing");
  await expect(
    page.getByRole("button", { name: "Enroll in Backend track" }),
  ).toHaveAttribute("aria-disabled", "true");
  await shoot(page, "blocked");
});

test("dialog", async ({ page }) => {
  await openSimulation(page, "default", "Campus Library");
  await page.getByRole("button", { name: "Enroll in Backend track" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await shoot(page, "dialog", false);
});
