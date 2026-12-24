import type { Page } from "@playwright/test";

import { expect, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import {
  DEMO_PASSWORD,
  emailField,
  holdScripts,
  hydrated,
  mailedLink,
  NEW_PASSWORD,
  NEWCOMER,
  NOUR,
  openIn,
  passwordField,
  submit,
} from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

/** Types into the page as the server sent it, presses Enter, and then lets React run. */
async function typeTooEarly(
  page: Page,
  path: string,
  fields: [label: string, text: string][],
) {
  const { urls, release } = await holdScripts(page);
  await page.goto(path, { waitUntil: "commit" });
  for (const [label, text] of fields) {
    await page.getByLabel(label, { exact: true }).fill(text);
    await page.keyboard.press("Enter");
  }
  await expect(submit(page)).toBeDisabled();
  release();
  await hydrated(page);
  for (const [label, text] of fields) {
    await expect(page.getByLabel(label, { exact: true })).toHaveValue(text);
  }
  const { pathname } = new URL(path, DEV_TOOLS_URL);
  expect(new URL(page.url()).pathname).toBe(pathname);
  return () => {
    for (const secret of [DEMO_PASSWORD, NEW_PASSWORD]) {
      expect(urls.filter((url) => url.includes(secret))).toEqual([]);
    }
  };
}

test("/sign-in", async ({ page }) => {
  await openIn(page, "auth.signed-out", "/forbidden");
  const check = await typeTooEarly(page, "/sign-in", [
    ["Email", NOUR],
    ["Password", DEMO_PASSWORD],
  ]);
  await submit(page).click();
  await expect(page).toHaveURL("/dashboard");
  check();
});

test("/register", async ({ page }) => {
  await openIn(page, "auth.signed-out", "/forbidden");
  const check = await typeTooEarly(page, "/register", [
    ["Full name", NEWCOMER.fullName],
    ["Email", NEWCOMER.email],
    ["Password", NEW_PASSWORD],
    ["Confirm password", NEW_PASSWORD],
  ]);
  await expect(page.locator("li[data-met=true]")).toHaveCount(4);
  await page.getByRole("checkbox").click();
  await submit(page).click();
  await expect(page).toHaveURL("/verify-email");
  check();
});

test("/reset-password", async ({ page }) => {
  await openIn(page, "auth.signed-out", "/forgot-password");
  await hydrated(page);
  await emailField(page).fill(NOUR);
  await submit(page).click();
  const check = await typeTooEarly(
    page,
    await mailedLink(page, "password_reset"),
    [
      ["New password", NEW_PASSWORD],
      ["Confirm password", NEW_PASSWORD],
    ],
  );
  await submit(page).click();
  await expect(
    page.getByRole("heading", { name: /^Password updated/ }),
  ).toBeVisible();
  check();
});

test("/sign-in/link-account", async ({ page }) => {
  await openIn(page, "auth.pending-link", "/forbidden");
  const check = await typeTooEarly(page, "/sign-in/link-account", [
    ["Password", DEMO_PASSWORD],
  ]);
  await submit(page).click();
  await expect(page).toHaveURL("/dashboard");
  check();
});

test.describe("without JavaScript", () => {
  // The browser refuses the scripts, and says so.
  test.use({ javaScriptEnabled: false, allowedErrors: /\(csp\)/ });

  for (const path of [
    "/sign-in",
    "/register",
    "/forgot-password",
    "/reset-password?token=x",
    "/sign-in/link-account",
  ]) {
    test(`${path} says that it is needed, and sends nothing`, async ({
      browserName,
      page,
    }) => {
      const answer = await page.goto(path);
      expect(await answer!.text()).toMatch(
        /<noscript><p[^>]*>WorkSim needs JavaScript\./,
      );
      // Chromium only plays "no JavaScript" here, and does not show the element then.
      if (browserName !== "chromium") {
        await expect(page.getByText("WorkSim needs JavaScript.")).toBeVisible();
      }
      await expect(page.locator("form")).toHaveAttribute("method", "post");
      await expect(submit(page)).toBeDisabled();
      await expect(passwordFieldOrEmail(page).first()).toBeVisible();
    });
  }
});

const passwordFieldOrEmail = (page: Page) =>
  passwordField(page)
    .or(emailField(page))
    .or(passwordField(page, "New password"));
