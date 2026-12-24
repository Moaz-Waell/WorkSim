import { expect, expectNoA11yViolations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import {
  DEMO_PASSWORD,
  emailField,
  hydrated,
  NOUR,
  openIn,
  passwordField,
  signIn,
  submit,
} from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

const WRONG = "Wrong-Pass1";
const REFUSED = "Email or password is incorrect. Check both and try again.";
/** Next has an empty announcer with the same role. */
const ALERT = "main [role=alert]";

test("a learner signs in with the keyboard alone", async ({ page }) => {
  await openIn(page, "auth.signed-out", "/sign-in");
  await hydrated(page);
  await expect(page).toHaveTitle("Sign in · WorkSim");
  await expect(
    page.getByRole("heading", { level: 1, name: "Sign in to WorkSim" }),
  ).toBeVisible();
  await expect(page.getByText("Continue with LinkedIn")).toHaveCount(0);
  await emailField(page).focus();
  await page.keyboard.type("Nour.Adel@Example.com");
  await page.keyboard.press("Tab");
  await page.keyboard.type(DEMO_PASSWORD);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/dashboard");
  await expect(page.getByRole("button", { name: /^Account/ })).toBeVisible();
});

test("the button shows and hides the password, and sends nothing", async ({
  page,
}) => {
  await openIn(page, "auth.signed-out", "/sign-in");
  await hydrated(page);
  const password = passwordField(page);
  const toggle = page.getByRole("button", { name: "Show password" });
  await password.fill(WRONG);
  await expect(password).toHaveAttribute("type", "password");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveValue(WRONG);
  await expect(page.locator(ALERT)).toHaveCount(0);
});

test("empty fields: messages, and the focus on the first one", async ({
  page,
}) => {
  await openIn(page, "auth.signed-out", "/sign-in");
  await hydrated(page);
  await submit(page).press("Enter");
  await expect(emailField(page)).toBeFocused();
  await expect(emailField(page)).toHaveAttribute("aria-invalid", "true");
  await expect(emailField(page)).toHaveAccessibleDescription(
    /Your email is missing/,
  );
  await expect(page.getByText(/Your password is missing/)).toBeVisible();
  await expectNoA11yViolations(page);
});

test("wrong credentials blame no field", async ({ page }) => {
  await openIn(page, "auth.signed-out", "/sign-in");
  for (const email of [NOUR, "nobody@example.com"]) {
    await signIn(page, WRONG, email);
    await expect(page.locator(ALERT)).toHaveText(REFUSED);
    await expect(page.locator("[aria-invalid=true]")).toHaveCount(0);
  }
  await expectNoA11yViolations(page);
});

test("lockout: the 6th attempt counts down, then signing in works again", async ({
  clock,
  page,
}) => {
  await clock.install();
  await openIn(page, "auth.signed-out", "/sign-in");
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    await signIn(page, WRONG);
    await expect(page.locator(ALERT)).toHaveText(REFUSED);
    await expect(submit(page)).not.toHaveAttribute("aria-busy", "true");
  }
  await submit(page).click();
  const limit = page.getByRole("group", { name: /^Too many failed attempts/ });
  await expect(limit).toBeFocused();
  await expect(limit).toContainText(/Try again in 1[45]:\d\d\./);
  const name = (await limit.getAttribute("aria-label"))!;
  await expect(emailField(page)).toBeDisabled();
  await expect(passwordField(page)).toBeDisabled();
  await expect(submit(page)).toBeDisabled();
  await expectNoA11yViolations(page);

  // Once a minute for a screen reader, and not every second.
  const spoken = limit.locator("p.sr-only[aria-live=polite]");
  await expect(spoken).toBeEmpty();
  await clock.runFor("01:05");
  await expect(spoken).toHaveText(/Minutes until you can try again: 1[34]\./);
  const words = await spoken.textContent();
  await clock.runFor("00:03");
  await expect(spoken).toHaveText(words!);
  await expect(limit).toHaveAccessibleName(name);

  // Straight there: playing every frame of 14 minutes takes WebKit too long.
  await page.clock.fastForward("14:00");
  await expect(limit).toHaveCount(0);
  await expect(passwordField(page)).toBeFocused();
  await signIn(page);
  await expect(page).toHaveURL("/dashboard");
});

test("too many attempts from one network", async ({ clock, page }) => {
  await clock.install();
  await openIn(page, "auth.signed-out", "/forbidden");
  await page.waitForFunction(() => Boolean(window.__WORKSIM_MOCK__));
  await page.evaluate(() =>
    window.__WORKSIM_MOCK__!.injectFault("auth.login", "RateLimited"),
  );
  await page.goto("/sign-in");
  await signIn(page);
  const limit = page.getByRole("group", { name: /^Too many sign-in/ });
  await expect(limit).toContainText(/from this network\. Wait \d+ seconds\./);
  await expect(submit(page)).toHaveAttribute("aria-disabled", "true");
  await clock.runFor("01:01");
  await expect(limit).toHaveCount(0);
  await submit(page).click();
  await expect(page).toHaveURL("/dashboard");
});

test("a suspended account hears it only with the right password", async ({
  page,
}) => {
  await openIn(page, "auth.suspended", "/sign-in", { signOut: true });
  await signIn(page, WRONG);
  await expect(page.locator(ALERT)).toHaveText(REFUSED);
  await signIn(page);
  await expect(page).toHaveURL("/suspended");
  await expect(
    page.getByRole("heading", { name: /^Your account is suspended\./ }),
  ).toBeVisible();
  await expect(page.locator("main a, main button")).toHaveText(["Sign out"]);
  await expectNoA11yViolations(page);

  // There is no session to end here (UC-02 A11).
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/sign-in");
  await hydrated(page);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
});

test("a suspended account with a session leaves every page", async ({
  page,
}) => {
  await openIn(page, "auth.suspended", "/dashboard");
  await expect(page).toHaveURL("/suspended");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/sign-in");
  await hydrated(page);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/^[^?]*\/sign-in\?returnTo=%2Fdashboard$/);
});

const KEYS = {
  federated_expired: "This sign-in attempt expired. Please try again.",
  provider_unavailable: "The sign-in provider is not responding.",
  email_unverified: "The provider has not verified your email address.",
  account_suspended: "This account is suspended.",
  account_locked: "This account is locked after too many failed attempts.",
  provider_already_linked:
    "Your WorkSim account is linked to a different account at this provider.",
};
for (const [key, text] of Object.entries(KEYS)) {
  test(`?error=${key} is explained once`, async ({ page }) => {
    await page.goto(`/sign-in?error=${key}&returnTo=%2Fcatalog`);
    await expect(page.locator(ALERT)).toContainText(text);
    await expect(page).toHaveURL("/sign-in?returnTo=%2Fcatalog");
    await expectNoA11yViolations(page);
    await page.reload();
    await hydrated(page);
    await expect(page.locator(ALERT)).toHaveCount(0);
  });
}

test("an unknown ?error= says nothing", async ({ page }) => {
  await page.goto("/sign-in?error=%3Cb%3Ehello%3C%2Fb%3E");
  await expect(page).toHaveURL("/sign-in");
  await hydrated(page);
  await expect(page.locator(ALERT)).toHaveCount(0);
});

test("after signing in, the page the learner wanted opens", async ({
  page,
}) => {
  await openIn(page, "auth.signed-out", "/catalog");
  await expect(page).toHaveURL("/sign-in?returnTo=%2Fcatalog");
  await signIn(page);
  await expect(page).toHaveURL("/catalog");
});

test("a hostile way back never leaves the app", async ({ page }) => {
  const origin = new URL(DEV_TOOLS_URL).origin;
  const asked: string[] = [];
  page.on("request", (request) => asked.push(new URL(request.url()).origin));
  for (const way of [
    "https://evil.example.com/",
    "//evil.example.com",
    "/\\evil.example.com",
    "%252F%252Fevil.example.com",
    "javascript:alert(1)",
  ]) {
    await openIn(
      page,
      "auth.signed-out",
      `/sign-in?returnTo=${way.startsWith("%") ? way : encodeURIComponent(way)}`,
    );
    await signIn(page);
    await expect(page, way).toHaveURL("/dashboard");
  }
  expect(asked.filter((from) => from !== origin && from !== "null")).toEqual(
    [],
  );
});
