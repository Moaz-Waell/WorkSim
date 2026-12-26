import type { Page } from "@playwright/test";

import type { OperationName } from "../../src/lib/api/ports";
import { expect, expectNoA11yViolations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import { openIn } from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

const enroll = (page: Page, track = "Backend") =>
  page
    .getByRole("main")
    .getByRole("button", { name: `Enroll in ${track} track` });
const dialog = (page: Page) => page.getByRole("alertdialog");
const confirm = (page: Page) =>
  dialog(page).getByRole("button", { name: /^Enroll in/ });
const ONBOARDING = /\/enrollments\/[\w-]+\/onboarding$/;

/** From the catalog to a simulation, as a learner goes. */
async function choose(page: Page, title: string) {
  await page.getByRole("link", { name: title }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
}

async function start(page: Page, seedId: string, title = "Campus Library") {
  await openIn(page, seedId, "/catalog");
  await choose(page, title);
}

const fail = (
  page: Page,
  code: "NotFound" | "EmailNotVerified" | "InternalError",
) =>
  page.evaluate(
    ([operation, error]) =>
      window.__WORKSIM_MOCK__!.injectFault(operation, error),
    ["enrollment.enroll" as OperationName, code] as const,
  );

for (const track of ["Frontend", "Backend"]) {
  test(`enroll in the ${track} track (UC-10)`, async ({ page }) => {
    await start(page, "default");
    await enroll(page, track).click();
    await expect(dialog(page)).toHaveAccessibleName(
      `Enroll in the ${track} track?`,
    );
    await expect(dialog(page)).toContainText(
      "The track can't be changed later",
    );
    await confirm(page).click();
    await expect(page).toHaveURL(ONBOARDING);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Project Genesis",
    );
    const onboarding = page.url();

    // Back shows the simulation without the dialog, and with the new enrollment.
    await page.goBack();
    await expect(
      page.getByText(`You're already enrolled (${track} track)`),
    ).toBeVisible();
    await expect(dialog(page)).toHaveCount(0);
    await page.reload();
    await page.getByRole("link", { name: "Open", exact: true }).click();
    await expect(page).toHaveURL(onboarding);

    await page.goto("/catalog");
    await expect(
      page.getByRole("article").filter({ hasText: "Campus Library" }),
    ).toContainText("Enrolled · Onboarding");
  });
}

test("cancel changes nothing, by keyboard too (A1)", async ({ page }) => {
  await start(page, "default");
  await enroll(page).focus();
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toBeVisible();
  await expect(
    dialog(page).getByRole("button", { name: "Cancel" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toHaveCount(0);
  await expect(enroll(page)).toBeFocused();

  await enroll(page).click();
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(enroll(page)).toBeFocused();
  await page.reload();
  await expect(enroll(page)).toBeVisible();
});

test("an unverified learner can only read (A2)", async ({ page }) => {
  await start(page, "catalog.unverified");
  await expect(enroll(page)).toHaveAttribute("aria-disabled", "true");
  await expect(enroll(page)).toHaveAccessibleDescription(
    "Verify your email to enroll",
  );
  await enroll(page).focus();
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toHaveCount(0);
});

test("the email is found to be unverified by the server only (A2)", async ({
  page,
}) => {
  await start(page, "default");
  await enroll(page).click();
  await fail(page, "EmailNotVerified");
  await confirm(page).click();
  const alert = dialog(page).getByRole("alert");
  await expect(alert).toContainText("email is not verified");
  await dialog(page).getByRole("button", { name: "Resend link" }).click();
  await expect(page).toHaveURL(/\/catalog\//);
  await expect(dialog(page)).toBeVisible();
});

test("two simulations are open already (A3)", async ({ page }) => {
  await start(page, "catalog.limit");
  for (const track of ["Frontend", "Backend"]) {
    await expect(enroll(page, track)).toHaveAttribute("aria-disabled", "true");
    await expect(enroll(page, track)).toHaveAccessibleDescription(
      "You can have at most 2 active simulations",
    );
  }

  await page.goBack();
  await choose(page, "Courier Dispatch");
  await expect(
    page.getByText("You're already enrolled (Backend track)"),
  ).toBeVisible();
  await expect(enroll(page)).toHaveCount(0);
  await page.getByRole("link", { name: "Open", exact: true }).click();
  await expect(page).toHaveURL(/\/w\/[\w-]+/);
});

test("no longer available, and an error of the server (A4)", async ({
  page,
}) => {
  await start(page, "default");
  await enroll(page).click();
  const alert = dialog(page).getByRole("alert");
  await fail(page, "NotFound");
  await confirm(page).click();
  await expect(alert).toContainText("We couldn't find that");
  await fail(page, "InternalError");
  await confirm(page).click();
  await expect(alert).toContainText("Reference:");
  // The third try has no fault.
  await confirm(page).click();
  await expect(page).toHaveURL(ONBOARDING);
});

test("two tabs at the same time (A5)", async ({ context, page: first }) => {
  await start(first, "default");
  const second = await context.newPage();
  await second.goto(first.url());
  for (const page of [first, second]) {
    await enroll(page).click();
    await expect(confirm(page)).toBeVisible();
  }
  await Promise.all([confirm(first).click(), confirm(second).click()]);

  const refused = (page: Page) =>
    dialog(page).getByText(
      /already have an active enrollment in this simulation/,
    );
  const outcome = async (page: Page) => {
    if (ONBOARDING.test(page.url())) return "enrolled";
    return (await refused(page).count()) > 0 ? "refused" : "waiting";
  };
  await expect
    .poll(async () => [await outcome(first), await outcome(second)].sort())
    .toEqual(["enrolled", "refused"]);

  // The other tab has asked again, and knows now where the enrollment is.
  const loser = (await outcome(first)) === "refused" ? first : second;
  await dialog(loser).getByRole("button", { name: "Cancel" }).click();
  await expect(
    loser.getByText("You're already enrolled (Backend track)"),
  ).toBeVisible();
  // The button that opened the dialog is gone.
  await expect(loser.getByRole("heading", { name: "Tracks" })).toBeFocused();
});

test("again after a withdrawal (A6)", async ({ page }) => {
  await start(page, "catalog.withdrawn", "Courier Dispatch");
  await enroll(page, "Frontend").click();
  await confirm(page).click();
  await expect(page).toHaveURL(ONBOARDING);
  await page.goto("/catalog");
  await choose(page, "Courier Dispatch");
  await expect(
    page.getByText("You're already enrolled (Frontend track)"),
  ).toBeVisible();
});

test("a double click enrolls once, and nothing closes the dialog (AC7)", async ({
  page,
}) => {
  await start(page, "default");
  await page.evaluate(() => window.__WORKSIM_MOCK__!.setLatency(4_000));
  await enroll(page).click();
  await confirm(page).dblclick();
  await expect(
    dialog(page).getByText("Creating your repository…"),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await dialog(page)
    .getByRole("button", { name: "Cancel" })
    // It is `aria-disabled`, and Playwright would wait for it.
    .click({ force: true });
  await expect(dialog(page)).toBeVisible();
  // A second request would be refused, and the dialog would say so.
  await expect(page).toHaveURL(ONBOARDING);
  await page.evaluate(() => window.__WORKSIM_MOCK__!.setLatency(null));
  await page.goto("/catalog");
  await expect(page.getByText(/^Enrolled/)).toHaveCount(2);
});

/** One scan for each test: with a trace, Firefox needs up to 12 s for it. */
test.describe("accessibility (AC8)", () => {
  test("the dialog", async ({ page }) => {
    await start(page, "default");
    await enroll(page).click();
    await expect(confirm(page)).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test("the dialog with an error and an action", async ({ page }) => {
    await start(page, "default");
    await enroll(page).click();
    await fail(page, "EmailNotVerified");
    await confirm(page).click();
    await expect(
      dialog(page).getByRole("button", { name: "Resend link" }),
    ).toBeVisible();
    await expectNoA11yViolations(page);
  });

  for (const [seedId, title, name] of [
    ["catalog.unverified", "Campus Library", "not verified"],
    ["catalog.limit", "Event Ticketing", "at the limit"],
    ["default", "Courier Dispatch", "already enrolled"],
  ] as const) {
    test(name, async ({ page }) => {
      await start(page, seedId, title);
      if (name === "already enrolled") {
        await expect(page.getByText("You're already enrolled")).toBeVisible();
      } else {
        await expect(enroll(page)).toHaveAttribute("aria-disabled", "true");
      }
      await expectNoA11yViolations(page);
    });
  }
});
