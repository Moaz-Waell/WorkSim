import type { Page } from "@playwright/test";

import { expect, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import { mailedLink, openIn } from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

const banner = (page: Page) =>
  page.getByText("Verify your email to enroll in simulations.");
const theme = (page: Page) => page.getByRole("button", { name: /^Theme: / });

/** Playwright does not hide a tab in the background, so the page is told. */
const comeBackTo = async (page: Page) => {
  await page.bringToFront();
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true })),
  );
};

test("an email that is verified in a second tab (FU-046)", async ({
  context,
  page: first,
}) => {
  await openIn(first, "auth.unverified", "/dashboard");
  await expect(banner(first)).toBeVisible();
  await first.getByRole("button", { name: /^Resend link/ }).click();
  const link = await mailedLink(first, "email_verification");

  const second = await context.newPage();
  await second.goto(link);
  await expect(
    second.getByText("Email verified", { exact: true }),
  ).toBeVisible();

  await comeBackTo(first);
  await expect(banner(first)).toHaveCount(0);

  // A change in the first tab does not undo it.
  await theme(first).click();
  await expect(theme(first)).toHaveAccessibleName("Theme: Light");
  await expect
    .poll(() =>
      first.evaluate(() => localStorage.getItem("worksim.theme.pending")),
    )
    .toBeNull();
  for (const page of [first, second]) {
    await page.goto("/dashboard");
    // It comes with the profile, and so does the banner.
    await expect(page.getByRole("button", { name: /^Account/ })).toBeVisible();
    await expect(theme(page)).toHaveAccessibleName("Theme: Light");
    await expect(banner(page)).toHaveCount(0);
  }
});

test("signing out in one tab ends the session of the other (FU-046)", async ({
  context,
  page: first,
}) => {
  await openIn(first, "default", "/dev/api");
  await expect(first.getByText("Signed in as Nour Adel")).toBeVisible();
  await expect(
    first.getByRole("heading", { name: "Courier Dispatch" }),
  ).toBeVisible();

  const second = await context.newPage();
  await second.goto("/dashboard");
  await second.getByRole("button", { name: /^Account/ }).click();
  await second.getByRole("button", { name: "Sign out" }).click();
  await expect(second).toHaveURL("/sign-in");

  await first.bringToFront();
  await first.getByRole("button", { name: "Load again" }).click();
  await expect(
    first.getByRole("alertdialog", { name: "Session expired" }),
  ).toBeVisible();
});
