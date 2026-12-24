import type { Page } from "@playwright/test";

import { expect, expectNoA11yViolations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import {
  DEMO_PASSWORD,
  hydrated,
  NOUR,
  openIn,
  passwordField,
  submit,
} from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

const google = (page: Page) =>
  page.getByRole("button", { name: "Continue with Google" });
const waysBack = (page: Page) =>
  page.evaluate(() =>
    Object.keys(sessionStorage).filter((key) => key.includes("return-to")),
  );

test("Google asks for the password once, and keeps the way back", async ({
  page,
}) => {
  await openIn(page, "auth.signed-out", "/sign-in?returnTo=%2Fcatalog");
  await google(page).click();
  await expect(page).toHaveURL("/sign-in/link-account");
  await expect(page.getByRole("main")).toContainText(
    `An account with ${NOUR} already exists. Enter its password to link Google sign-in.`,
  );
  await expectNoA11yViolations(page);
  await hydrated(page);
  await submit(page).press("Enter");
  await expect(passwordField(page)).toBeFocused();
  await passwordField(page).fill(DEMO_PASSWORD);
  await submit(page).press("Enter");
  await expect(page).toHaveURL("/catalog");
  expect(await waysBack(page)).toEqual([]);

  // From now on Google is enough.
  await openLinked(page, "/sign-in");
  await google(page).click();
  await expect(page).toHaveURL("/dashboard");
});

/** Signs out and keeps the data, so the accounts stay linked. */
async function openLinked(page: Page, path: string) {
  await page.evaluate(() => window.__WORKSIM_MOCK__!.signOut());
  await page.goto(path);
}

test("Cancel forgets the way back", async ({ page }) => {
  await openIn(page, "auth.signed-out", "/sign-in?returnTo=%2Fcatalog");
  await google(page).click();
  await expect(page).toHaveURL("/sign-in/link-account");
  expect(await waysBack(page)).toHaveLength(1);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page).toHaveURL("/sign-in");
  expect(await waysBack(page)).toEqual([]);
});

test("a new trip without a way back drops the old one", async ({ page }) => {
  await openIn(page, "auth.signed-out", "/sign-in?returnTo=%2Fcatalog");
  await google(page).click();
  await expect(page).toHaveURL("/sign-in/link-account");
  await page.goto("/sign-in");
  await google(page).click();
  await expect(page).toHaveURL("/sign-in/link-account");
  expect(await waysBack(page)).toEqual([]);
});

test("a wrong password counts toward the lockout", async ({ page }) => {
  await openIn(page, "auth.pending-link", "/sign-in/link-account");
  await hydrated(page);
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    await passwordField(page).fill("Wrong-Pass1");
    await submit(page).click();
    await expect(page.locator("main [role=alert]")).toHaveText(
      "This password is incorrect. Check it and try again.",
    );
    await expect(submit(page)).not.toHaveAttribute("aria-busy", "true");
  }
  await submit(page).click();
  await expect(
    page.getByRole("group", { name: /^Too many failed attempts/ }),
  ).toBeFocused();
  await expect(submit(page)).toBeDisabled();
  await expectNoA11yViolations(page);
});

test("without a pending link it goes back to sign-in", async ({ page }) => {
  await openIn(page, "auth.signed-out", "/sign-in/link-account");
  await expect(page).toHaveURL("/sign-in");
  await expect(page.locator("main [role=alert]")).toHaveText(
    "This sign-in attempt expired. Please try again.",
  );
});
