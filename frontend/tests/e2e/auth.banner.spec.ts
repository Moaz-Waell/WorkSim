import type { Page } from "@playwright/test";

import { expect, expectNoA11yViolations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import { mailedLink, openIn } from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

const MESSAGE = "Verify your email to enroll in simulations.";
const banner = (page: Page) => page.getByText(MESSAGE);
const resend = (page: Page) =>
  page.getByRole("button", { name: /^Resend link/ });

test("on every page of a learner, the workspace too", async ({ page }) => {
  await openIn(page, "auth.unverified", "/dashboard");
  for (const path of ["/dashboard", "/catalog", "/settings", "/w/enr-1"]) {
    await page.goto(path);
    await expect(banner(page), path).toBeVisible();
    await expectNoA11yViolations(page);
  }
  // The workspace still fits the window.
  expect(
    await page.evaluate(
      () => document.documentElement.scrollHeight <= innerHeight,
    ),
  ).toBe(true);
});

test("for nobody else", async ({ mock, page }) => {
  await openIn(page, "default", "/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
  await mock.signInAs("admin");
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
});

test("one cooldown for the banner and /verify-email", async ({
  clock,
  page,
}) => {
  await clock.install();
  await openIn(page, "auth.unverified", "/dashboard");
  await resend(page).focus();
  await page.keyboard.press("Enter");
  await expect(resend(page)).toHaveText(/^Resend link in/);
  await expect(resend(page)).toBeFocused();
  await expect(page.locator("[data-sonner-toast]")).toContainText(
    "We sent a new link.",
  );
  await page.goto("/verify-email");
  await expect(resend(page)).toHaveText(/^Resend link in 0:[45]\d$/);
  await page.goto("/dashboard");
  await expect(resend(page)).toHaveText(/^Resend link in 0:[345]\d$/);
  await clock.runFor("01:01");
  await expect(resend(page)).toHaveText("Resend link");
});

test("the server knows better how long to wait", async ({ page }) => {
  await openIn(page, "auth.unverified", "/dashboard");
  await resend(page).click();
  await expect(resend(page)).toHaveText(/^Resend link in/);
  // Another tab: it knows nothing of the link that was just sent.
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await expect(resend(page)).toHaveText("Resend link");
  await resend(page).click();
  await expect(resend(page)).toHaveText(/^Resend link in 0:[345]\d$/);
});

test("it goes away without a reload once the email is verified", async ({
  page,
}) => {
  await openIn(page, "auth.unverified", "/dashboard");
  await resend(page).click();
  const link = await mailedLink(page, "email_verification");
  await page.goto(link);
  await page.getByRole("link", { name: "Go to catalog" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Catalog" }),
  ).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
});
