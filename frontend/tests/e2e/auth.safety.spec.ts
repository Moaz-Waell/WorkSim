import { expect, expectNoA11yViolations, test } from "../fixtures";
import { APP_URL, DEV_TOOLS_URL } from "../servers";
import {
  DEMO_PASSWORD,
  emailField,
  hydrated,
  mailedLink,
  NEW_PASSWORD,
  NOUR,
  openIn,
  passwordField,
  register,
  signIn,
  storageOf,
  submit,
} from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

test("the browser stores no password in plain text", async ({ page }) => {
  await openIn(page, "auth.signed-out", "/register");
  await register(page);
  await expect(page).toHaveURL("/verify-email");
  const registered = await storageOf(page);
  // The account is there, so this looks in the right place.
  expect(registered).toContain("omar.khaled@example.com");
  expect(registered).not.toContain(NEW_PASSWORD);

  await openIn(page, "auth.signed-out", "/sign-in");
  await signIn(page);
  await expect(page).toHaveURL("/dashboard");
  expect(await storageOf(page)).not.toContain(DEMO_PASSWORD);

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
  expect(await storageOf(page)).not.toContain(NEW_PASSWORD);
});

test("the fields tell a password manager what they are", async ({ page }) => {
  const expected = {
    "/sign-in": ["username", "current-password"],
    "/register": ["name", "email", "new-password", "new-password"],
    "/forgot-password": ["username"],
    "/reset-password?token=x": ["new-password", "new-password"],
  };
  for (const [path, values] of Object.entries(expected)) {
    await page.goto(path);
    await hydrated(page);
    expect(
      await page
        .locator("form input[name]:not([type=checkbox])")
        .evaluateAll((inputs) =>
          inputs.map((input) => input.getAttribute("autocomplete")),
        ),
    ).toEqual(values);
  }
});

for (const path of ["/verify-email/confirm", "/reset-password"]) {
  test(`${path} tells nobody its address`, async ({ page }) => {
    const origin = new URL(DEV_TOOLS_URL).origin;
    const elsewhere: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).origin !== origin) {
        elsewhere.push(request.url());
      }
    });
    await page.goto(`${path}?token=secret-token`);
    await expect(page.locator("meta[name=referrer]")).toHaveAttribute(
      "content",
      "no-referrer",
    );
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // The page's own scripts start before the browser has read the element, so only a header
    // could cover them. They come from the server that was just sent the token anyway.
    expect(elsewhere).toEqual([]);
    const asked = page.waitForRequest(/\/forbidden/);
    await page.evaluate(() => void fetch("/forbidden").catch(() => {}));
    expect((await asked).headers()["referer"]).toBeFalsy();
  });
}

test("the production build has no way to read the emails", async ({ page }) => {
  await page.goto(`${APP_URL}/forgot-password`);
  await hydrated(page);
  await emailField(page).fill(NOUR);
  await submit(page).click();
  await expect(
    page.getByRole("heading", { name: /^If an account exists/ }),
  ).toBeVisible();
  expect(await page.evaluate(() => "__WORKSIM_MOCK__" in window)).toBe(false);
  await expect(page.locator("main")).not.toContainText("token");
});

// One test for each page: together they take Firefox longer than a test may last.
for (const [seedId, path] of [
  ["auth.signed-out", "/sign-in?error=provider_already_linked"],
  ["auth.signed-out", "/register"],
  ["auth.signed-out", "/forgot-password"],
  ["auth.signed-out", "/reset-password?token=x"],
  ["auth.pending-link", "/sign-in/link-account"],
  ["auth.unverified", "/verify-email"],
  ["auth.unverified", "/verify-email/confirm"],
  ["auth.suspended", "/suspended"],
  ["auth.unverified", "/dashboard"],
] as const) {
  test(`${path} does not scroll sideways at 360 px`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openIn(page, seedId, path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await expectNoA11yViolations(page);
  });
}
