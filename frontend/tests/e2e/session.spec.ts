import type { Page } from "@playwright/test";

import { expect, expectNoA11yViolations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";

test.use({ baseURL: DEV_TOOLS_URL });

const expired = (page: Page) =>
  page.getByRole("alertdialog", { name: "Session expired" });
const catalog = (page: Page) =>
  page.getByRole("heading", { name: "Courier Dispatch" });
const fault = (page: Page, operation: string, code: string, times = 1) =>
  page.evaluate(
    ([name, error, count]) =>
      window.__WORKSIM_MOCK__!.injectFault(name as "auth.me", error, count),
    [operation, code as "TokenExpired", times] as const,
  );
const loadAgain = (page: Page) =>
  page.getByRole("button", { name: "Load again" }).click();

test.beforeEach(async ({ page }) => {
  await page.goto("/dev/api");
  await expect(catalog(page)).toBeVisible();
  // Both requests are answered, so a fault waits for the next one.
  await expect(page.getByText("Signed in as Nour Adel")).toBeVisible();
});

for (const code of ["SessionExpired", "SessionRevoked"]) {
  test(`${code} opens M-14, which leads to sign-in and back`, async ({
    page,
  }) => {
    await page.evaluate(() => history.replaceState(null, "", "/dev/api?tab=2"));
    await fault(page, "enrollment.catalog", code);
    await loadAgain(page);
    await expect(expired(page)).toContainText(
      "Your session has expired. Sign in again to continue.",
    );
    await expectNoA11yViolations(page);

    // There is no way past it but signing in.
    await page.keyboard.press("Escape");
    await expect(expired(page)).toBeVisible();
    await expect(
      expired(page).getByRole("button", { name: "Close" }),
    ).toHaveCount(0);

    const signIn = expired(page).getByRole("button", { name: "Sign in" });
    await expect(signIn).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(
      `/sign-in?returnTo=${encodeURIComponent("/dev/api?tab=2")}`,
    );
    await expect(expired(page)).toHaveCount(0);
  });
}

test("TokenExpired recovers silently after one refresh", async ({ page }) => {
  await fault(page, "enrollment.catalog", "TokenExpired");
  await loadAgain(page);
  await expect(catalog(page)).toBeVisible();
  await expect(expired(page)).toHaveCount(0);
  await expect(page.getByRole("alert")).toHaveText("");
});

test("TokenExpired opens M-14 when the refresh fails", async ({ page }) => {
  await fault(page, "auth.refresh", "SessionExpired");
  await fault(page, "enrollment.catalog", "TokenExpired");
  await loadAgain(page);
  await expect(expired(page)).toBeVisible();
});

test("TokenExpired opens M-14 when the retry fails as well", async ({
  page,
}) => {
  await fault(page, "enrollment.catalog", "TokenExpired", 2);
  await loadAgain(page);
  await expect(expired(page)).toBeVisible();
});

test("on the first request of a shell, M-14 opens over the empty frame", async ({
  page,
}) => {
  await fault(page, "auth.refresh", "SessionExpired");
  await fault(page, "auth.me", "TokenExpired");
  await page.goto("/dashboard");
  await expect(expired(page)).toBeVisible();
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expired(page).getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/sign-in?returnTo=%2Fdashboard");
});

test("any other error leaves the session alone", async ({ page }) => {
  await fault(page, "enrollment.catalog", "InternalError");
  await loadAgain(page);
  await expect(page.getByText("Something went wrong")).toBeVisible();
  await expect(expired(page)).toHaveCount(0);
});

test.describe("theme (§8, 2026-12-19)", () => {
  const toggle = (page: Page) => page.getByRole("button", { name: /^Theme: / });
  const account = (page: Page) =>
    page.evaluate(() => localStorage.getItem("worksim.theme.pending"));

  test("a signed-out pick stays off the account, which wins at sign-in", async ({
    mock,
    page,
  }) => {
    // The account says Light.
    await page.goto("/dashboard");
    await toggle(page).click();
    await expect(toggle(page)).toHaveAccessibleName("Theme: Light");
    await expect.poll(() => account(page)).toBeNull();

    await page.getByRole("button", { name: /^Account/ }).click();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL("/sign-in");
    await toggle(page).click();
    await expect(toggle(page)).toHaveAccessibleName("Theme: Dark");
    expect(await account(page)).toBeNull();
    // It holds on the signed-out pages.
    await page.goto("/");
    await expect(toggle(page)).toHaveAccessibleName("Theme: Dark");

    await mock.signInAs("learner");
    await page.goto("/dashboard");
    await expect(toggle(page)).toHaveAccessibleName("Theme: Light");
    expect(
      await page.evaluate(() => localStorage.getItem("worksim.theme")),
    ).toBe("light");
  });
});
