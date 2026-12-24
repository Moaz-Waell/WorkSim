import { expect, expectNoA11yViolations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import {
  emailField,
  hydrated,
  mailedLink,
  NEW_PASSWORD,
  NEWCOMER,
  NOUR,
  openIn,
  passwordField,
  register,
  submit,
} from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

test("from the form to a verified email", async ({ page }) => {
  await openIn(page, "auth.signed-out", "/register");
  await register(page);
  await expect(page).toHaveURL("/verify-email");
  await expect(
    page.getByRole("heading", { level: 1, name: "Check your inbox" }),
  ).toBeVisible();
  await expect(page.getByRole("main")).toContainText("o…@example.com");
  await expect(page.getByRole("main")).not.toContainText(NEWCOMER.email);
  // The first link has just gone out.
  await expect(
    page.getByRole("main").getByRole("button", { name: /^Resend link in/ }),
  ).toHaveAttribute("aria-disabled", "true");
  await expectNoA11yViolations(page);

  await page.goto(await mailedLink(page, "email_verification"));
  await expect(
    page.getByRole("heading", { name: /^Your email is verified/ }),
  ).toBeVisible();
  await expect(page.getByText("Email verified", { exact: true })).toBeVisible();
  await expect(page).toHaveURL("/verify-email/confirm");
  await expectNoA11yViolations(page);
  await page.getByRole("link", { name: "Go to catalog" }).click();
  await expect(page).toHaveURL("/catalog");
  await expect(page.getByText(/^Verify your email/)).toHaveCount(0);
});

test("the checklist follows the typing, and the button waits for it", async ({
  page,
}) => {
  await openIn(page, "auth.signed-out", "/register");
  await hydrated(page);
  await expect(submit(page)).toHaveAttribute("aria-disabled", "true");
  const met = page.locator("li[data-met=true]");
  await expect(met).toHaveCount(0);
  const password = passwordField(page);
  await password.pressSequentially("long");
  await password.pressSequentially("enough");
  await expect(met).toHaveText([/8\+ characters/]);
  await password.pressSequentially("P1");
  await expect(met).toHaveCount(3);
  await password.pressSequentially("!");
  await expect(met).toHaveCount(4);
  // Read together with the field.
  await expect(password).toHaveAccessibleDescription(/Met: 8\+ characters/);

  const confirm = passwordField(page, "Confirm password");
  await confirm.fill("different");
  await confirm.blur();
  await expect(confirm).toHaveAccessibleDescription(
    /The two passwords are different/,
  );
  await confirm.fill("longenoughP1!");
  await expect(confirm).not.toHaveAttribute("aria-invalid", "true");
  // Changing the first one makes the second one wrong again.
  await password.press("End");
  await password.pressSequentially("x");
  await expect(confirm).toHaveAttribute("aria-invalid", "true");
});

test("a blocked button shows what is missing, and sends nothing", async ({
  page,
}) => {
  await openIn(page, "auth.signed-out", "/register");
  await hydrated(page);
  await submit(page).press("Enter");
  await expect(page.getByLabel("Full name")).toBeFocused();
  await expect(page.locator("main [role=alert]")).toHaveCount(5);
  await expectNoA11yViolations(page);

  await page.getByLabel("Full name").fill(NEWCOMER.fullName);
  await emailField(page).fill(NEWCOMER.email);
  await passwordField(page).fill(NEW_PASSWORD);
  await passwordField(page, "Confirm password").fill(NEW_PASSWORD);
  await submit(page).press("Enter");
  // Without the consent there is no account.
  const consent = page.getByRole("checkbox");
  await expect(consent).toBeFocused();
  await expect(consent).toHaveAccessibleDescription(
    /Your agreement is missing/,
  );
  await expect(page).toHaveURL("/register");
  await page.keyboard.press("Space");
  await expect(submit(page)).not.toHaveAttribute("aria-disabled", "true");
  await submit(page).press("Enter");
  await expect(page).toHaveURL("/verify-email");
});

test("an email that has an account leads to sign-in and to the reset", async ({
  page,
}) => {
  await openIn(page, "auth.signed-out", "/register");
  await register(page, NOUR.toUpperCase());
  await expect(emailField(page)).toBeFocused();
  await expect(emailField(page)).toHaveAccessibleDescription(
    /An account with this email already exists\. Sign in instead\./,
  );
  const form = page.locator("form");
  await expect(form.getByRole("link")).toHaveText([
    "Sign in",
    "Forgot password?",
  ]);
  await expect(
    form.getByRole("link", { name: "Forgot password?" }),
  ).toHaveAttribute("href", "/forgot-password");
  await expectNoA11yViolations(page);
});

test("the sheet about the data opens without losing the form", async ({
  page,
}) => {
  await openIn(page, "auth.signed-out", "/register");
  await hydrated(page);
  await page.getByLabel("Full name").fill(NEWCOMER.fullName);
  await page.getByRole("button", { name: "What WorkSim stores" }).click();
  const sheet = page.getByRole("dialog", { name: "What WorkSim stores" });
  await expect(sheet.getByRole("listitem")).toHaveCount(4);
  await expectNoA11yViolations(page);
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await expect(page.getByLabel("Full name")).toHaveValue(NEWCOMER.fullName);
});

test("if the sign-in after it fails, the learner signs in by hand", async ({
  page,
}) => {
  await openIn(page, "auth.signed-out", "/forbidden");
  await page.waitForFunction(() => Boolean(window.__WORKSIM_MOCK__));
  await page.evaluate(() =>
    window.__WORKSIM_MOCK__!.injectFault("auth.login", "InternalError"),
  );
  await page.goto("/register");
  await register(page);
  await expect(page).toHaveURL("/sign-in");
});
