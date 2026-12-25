import type { Page } from "@playwright/test";

import { expect, settleAnimations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import {
  DEMO_PASSWORD,
  hydrated,
  mailedLink,
  openIn,
  passwordField,
  signIn,
  submit,
} from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

const shoot = async (page: Page, name: string) => {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await settleAnimations(page);
  await expect(page).toHaveScreenshot(`auth-${name}.png`, { fullPage: true });
};
/** Countdowns stand still, always at the same second. */
const COUNTING = /^(Resend link in|Too many failed attempts\. Try again in) \d/;

for (const [name, seedId, path] of [
  ["register", "auth.signed-out", "/register"],
  ["forgot-password", "auth.signed-out", "/forgot-password"],
  ["reset-password", "auth.signed-out", "/reset-password?token=x"],
  ["link-account", "auth.pending-link", "/sign-in/link-account"],
  ["redirect-error", "auth.signed-out", "/sign-in?error=federated_expired"],
] as const) {
  test(name, async ({ page }) => {
    await openIn(page, seedId, path);
    await hydrated(page);
    if (name === "link-account") {
      await expect(page.getByRole("main")).toContainText("@example.com");
    }
    await shoot(page, name);
  });
}

for (const [name, seedId, path] of [
  ["verify-email", "auth.unverified", "/verify-email"],
  ["bad-link", "auth.unverified", "/verify-email/confirm"],
  ["already-verified", "default", "/verify-email/confirm"],
  ["bad-reset-link", "auth.signed-out", "/reset-password"],
  ["suspended", "auth.suspended", "/suspended"],
  ["banner", "auth.unverified", "/dashboard"],
  ["banner-workspace", "auth.unverified", "/w/enr-1"],
] as const) {
  test(name, async ({ clock, page }) => {
    // The dashboard shows dates and the shift of today.
    if (name === "banner") await clock.setFixedTime("2026-12-14T08:00:00Z");
    await openIn(page, seedId, path);
    if (name.startsWith("banner")) {
      await expect(
        page.getByRole("button", { name: "Resend link" }),
      ).toBeVisible();
    }
    if (name === "banner") {
      const main = page.getByRole("main");
      await expect(main).toContainText("required points done");
      await expect(main).toContainText("Welcome to WorkSim");
      await expect(main).toContainText("On shift until 17:00");
      await expect(main).toContainText("Close a sprint to earn");
    }
    if (name === "bad-link" || name === "already-verified") {
      await expect(page).toHaveURL("/verify-email/confirm");
      await expect(page.locator("main a, main button")).toHaveCount(1);
    }
    await shoot(page, name);
  });
}

test("sign-in refused", async ({ page }) => {
  await openIn(page, "auth.signed-out", "/sign-in");
  await signIn(page, "Wrong-Pass1");
  await expect(page.locator("main [role=alert]")).toBeVisible();
  await shoot(page, "sign-in-refused");
});

test("locked out", async ({ page }) => {
  await openIn(page, "auth.locked", "/sign-in");
  await signIn(page, DEMO_PASSWORD);
  const text = page.getByText(COUNTING);
  await expect(text).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await settleAnimations(page);
  await expect(page).toHaveScreenshot("auth-locked.png", {
    fullPage: true,
    mask: [text],
  });
});

test("registration with errors", async ({ page }) => {
  await openIn(page, "auth.signed-out", "/register");
  await hydrated(page);
  await passwordField(page).fill("longenoughP1");
  await submit(page).press("Enter");
  await expect(page.locator("main [role=alert]")).toHaveCount(5);
  await shoot(page, "register-errors");
});

test("email verified", async ({ page }) => {
  await openIn(page, "auth.unverified", "/verify-email");
  await page
    .getByRole("main")
    .getByRole("button", { name: "Resend link" })
    .click();
  await page.goto(await mailedLink(page, "email_verification"));
  await expect(page.getByText("Email verified", { exact: true })).toBeVisible();
  await shoot(page, "verified");
});

test("on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openIn(page, "auth.signed-out", "/register");
  await hydrated(page);
  await shoot(page, "register-phone");
});
