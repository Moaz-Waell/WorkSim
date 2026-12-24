import { expect, expectNoA11yViolations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import {
  emailField,
  hydrated,
  mailedLink,
  NEW_PASSWORD,
  NOUR,
  openIn,
  passwordField,
  signIn,
  submit,
} from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

const SENT =
  "If an account exists for this email, we've sent a reset link. It expires in 15 minutes.";

test("the answer is the same for every address", async ({ page }) => {
  const pages: string[] = [];
  for (const [seedId, email] of [
    ["auth.signed-out", NOUR],
    ["auth.signed-out", "nobody@example.com"],
    ["auth.suspended", NOUR],
  ] as const) {
    await openIn(page, seedId, "/forgot-password", { signOut: true });
    await hydrated(page);
    await emailField(page).fill(email);
    await submit(page).click();
    await expect(page.getByRole("heading", { name: SENT })).toBeFocused();
    await expect(page).toHaveURL("/forgot-password");
    pages.push(await page.getByRole("main").innerText());
  }
  expect(new Set(pages).size).toBe(1);
  await expectNoA11yViolations(page);
});

test("a wrong address is caught before it is sent", async ({ page }) => {
  await openIn(page, "auth.signed-out", "/forgot-password");
  await hydrated(page);
  await emailField(page).fill("nour@");
  await emailField(page).press("Enter");
  await expect(emailField(page)).toHaveAccessibleDescription(
    /This email address is not valid/,
  );
  await expect(emailField(page)).toBeFocused();
  await expectNoA11yViolations(page);
});

test("a new password through the link, which works once", async ({ page }) => {
  await openIn(page, "auth.signed-out", "/forgot-password");
  await hydrated(page);
  await emailField(page).fill(NOUR);
  await submit(page).click();
  const link = await mailedLink(page, "password_reset");
  await page.goto(link);
  await hydrated(page);
  await expectNoA11yViolations(page);
  await submit(page).press("Enter");
  await expect(passwordField(page, "New password")).toBeFocused();
  await passwordField(page, "New password").fill(NEW_PASSWORD);
  await passwordField(page, "Confirm password").fill(NEW_PASSWORD);
  await submit(page).press("Enter");
  await expect(
    page.getByRole("heading", {
      name: "Password updated. All other sessions were signed out.",
    }),
  ).toBeFocused();
  await expect(page).toHaveURL("/reset-password");
  await expectNoA11yViolations(page);
  await page.getByRole("main").getByRole("link", { name: "Sign in" }).click();
  await signIn(page);
  await expect(page.locator("main [role=alert]")).toBeVisible();
  await signIn(page, NEW_PASSWORD);
  await expect(page).toHaveURL("/dashboard");

  await page.goto(link);
  await hydrated(page);
  await passwordField(page, "New password").fill(NEW_PASSWORD);
  await passwordField(page, "Confirm password").fill(NEW_PASSWORD);
  await submit(page).click();
  await expect(
    page.getByRole("heading", { name: /^This link has expired/ }),
  ).toBeFocused();
  await expect(page).toHaveURL("/reset-password");
  await expectNoA11yViolations(page);
  await page.getByRole("link", { name: "Request a new link" }).click();
  await expect(page).toHaveURL("/forgot-password");
});

test("the session of this browser ends as well", async ({ page }) => {
  await openIn(page, "default", "/dashboard");
  await page.waitForFunction(() => Boolean(window.__WORKSIM_MOCK__));
  // Asked for from this browser, while Nour is signed in here.
  await page.goto("/forgot-password");
  await hydrated(page);
  await emailField(page).fill(NOUR);
  await submit(page).click();
  await page.goto(await mailedLink(page, "password_reset"));
  await hydrated(page);
  await passwordField(page, "New password").fill(NEW_PASSWORD);
  await passwordField(page, "Confirm password").fill(NEW_PASSWORD);
  await submit(page).click();
  await expect(
    page.getByRole("heading", { name: /^Password updated/ }),
  ).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL("/sign-in?returnTo=%2Fdashboard");
});

test("without a token there is no form", async ({ page }) => {
  await page.goto("/reset-password");
  await expect(
    page.getByRole("heading", { name: /^This link has expired/ }),
  ).toBeVisible();
  await expect(page.locator("form")).toHaveCount(0);
});
