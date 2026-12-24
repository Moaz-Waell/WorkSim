import type { Page } from "@playwright/test";

import { expect, expectNoA11yViolations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import { mailedLink, openIn, signIn } from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

const BAD = "This link has expired or was already used. Request a new one.";
const badLink = (page: Page) => page.getByRole("heading", { name: BAD });
const resend = (page: Page) =>
  page.getByRole("main").getByRole("button", { name: /^Resend link/ });

test("resending: 60 seconds, also after a reload", async ({ clock, page }) => {
  await clock.install();
  await openIn(page, "auth.unverified", "/verify-email");
  await expect(resend(page)).toHaveText("Resend link");
  await resend(page).click();
  await expect(resend(page)).toHaveText(/^Resend link in (1:00|0:5\d)$/);
  await page.reload();
  await expect(resend(page)).toHaveText(/^Resend link in 0:[45]\d$/);
  await clock.runFor("01:01");
  await expect(resend(page)).toHaveText("Resend link");
});

test("signed out, it asks to sign in first and comes back", async ({
  page,
}) => {
  await openIn(page, "auth.unverified", "/verify-email", { signOut: true });
  await expect(page).toHaveURL("/sign-in?returnTo=%2Fverify-email");
  await signIn(page);
  await expect(page).toHaveURL("/verify-email");
  await page.getByRole("link", { name: "Continue to dashboard" }).click();
  await expect(page).toHaveURL("/dashboard");
});

test("nothing to do once the email is verified", async ({ page }) => {
  await openIn(page, "default", "/verify-email");
  await expect(page).toHaveURL("/dashboard");
});

test("a link works once; the second time it says so", async ({ page }) => {
  await openIn(page, "auth.unverified", "/verify-email");
  await resend(page).click();
  const link = await mailedLink(page, "email_verification");
  await page.goto(link);
  await expect(page.getByText("Email verified", { exact: true })).toBeVisible();
  await page.goto(link);
  await expect(
    page.getByRole("heading", { name: /is already verified/ }),
  ).toBeVisible();
  await expect(page).toHaveURL("/verify-email/confirm");
  await expectNoA11yViolations(page);
  await page.getByRole("link", { name: "Go to dashboard" }).click();
  await expect(page).toHaveURL("/dashboard");
});

test("a bad link offers a new one to a signed-in learner", async ({ page }) => {
  await openIn(
    page,
    "auth.unverified",
    "/verify-email/confirm?token=not-a-token",
  );
  await expect(badLink(page)).toBeFocused();
  await expect(page).toHaveURL("/verify-email/confirm");
  await expectNoA11yViolations(page);
  await resend(page).click();
  await expect(resend(page)).toHaveText(/^Resend link in/);
  await page.goto(await mailedLink(page, "email_verification"));
  await expect(page.getByText("Email verified", { exact: true })).toBeVisible();
});

test("a link that is older than 24 hours", async ({ page }) => {
  await openIn(page, "auth.unverified", "/verify-email");
  await resend(page).click();
  const link = await mailedLink(page, "email_verification");
  await page.evaluate(() =>
    window.__WORKSIM_MOCK__!.clock.advance(24 * 60 * 60_000 + 1000),
  );
  await page.goto(link);
  await expect(badLink(page)).toBeVisible();
});

test("a bad link offers sign-in to a visitor", async ({ page }) => {
  await openIn(page, "auth.unverified", "/verify-email/confirm", {
    signOut: true,
  });
  await expect(badLink(page)).toBeVisible();
  // Asking who is there is no reason for "Session expired".
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await page.getByRole("main").getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/sign-in?returnTo=%2Fverify-email");
});

test("when the server is down, the link stays good for another try", async ({
  page,
}) => {
  await openIn(page, "auth.unverified", "/verify-email");
  await resend(page).click();
  const link = await mailedLink(page, "email_verification");
  await page.evaluate(() =>
    window.__WORKSIM_MOCK__!.injectFault("auth.verifyEmail", "InternalError"),
  );
  await page.goto(link);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Email verified", { exact: true })).toBeVisible();
});
