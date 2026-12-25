import type { Page } from "@playwright/test";

import { expect, settleAnimations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import { openIn } from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

const sheet = (page: Page) =>
  page.getByRole("article", { name: "Courier Dispatch" });
const dialog = (page: Page) => page.getByRole("alertdialog");
const toast = (page: Page, text: string) =>
  page.locator("[data-sonner-toast]", { hasText: text });
const listHeading = (page: Page) =>
  page.getByRole("heading", { name: "Active enrollments" });
const fault = (page: Page, operation: string, code: string) =>
  page.evaluate(
    ([name, error]) =>
      window.__WORKSIM_MOCK__!.injectFault(name as "auth.me", error),
    [operation, code as "InternalError"] as const,
  );
const askToWithdraw = async (page: Page) => {
  await page
    .getByRole("button", {
      name: "More actions for Courier Dispatch (Backend)",
    })
    .press("Enter");
  await page
    .getByRole("button", { name: "Withdraw from simulation" })
    .press("Enter");
  await expect(dialog(page)).toBeVisible();
};
const confirm = (page: Page) =>
  dialog(page).getByRole("button", { name: "Withdraw", exact: true });

test.beforeEach(async ({ clock }) => {
  await clock.setFixedTime("2026-12-14T08:00:00Z");
});

/** The dialog and the menu leave with an animation here, and can hand the focus back late. */
test.describe("the focus, with motion (AC7)", () => {
  test.use({ reducedMotion: "no-preference" });

  test("Cancel goes back to the menu button, Withdraw to the heading", async ({
    page,
  }) => {
    await openIn(page, "default", "/dashboard");
    await askToWithdraw(page);
    await dialog(page).getByRole("button", { name: "Cancel" }).press("Enter");
    await expect(dialog(page)).toHaveCount(0);
    await settleAnimations(page);
    await expect(
      page.getByRole("button", { name: /^More actions/ }),
    ).toBeFocused();

    await askToWithdraw(page);
    await confirm(page).press("Enter");
    await expect(dialog(page)).toHaveCount(0);
    await expect(sheet(page)).toHaveCount(0);
    await settleAnimations(page);
    await expect(listHeading(page)).toBeFocused();
  });

  test("Resume goes on to the next step", async ({ page }) => {
    await openIn(page, "dashboard.paused", "/dashboard");
    await page.getByRole("button", { name: "Resume now" }).press("Enter");
    const next = page.getByRole("link", { name: "Open workspace" });
    await expect(next).toBeVisible();
    await settleAnimations(page);
    await expect(next).toBeFocused();
  });
});

test.describe("resume (R6, I-91)", () => {
  test("starts the simulation and its shift again", async ({ page }) => {
    await openIn(page, "dashboard.paused", "/dashboard");
    const resume = page.getByRole("button", { name: "Resume now" });
    // The mock has loaded once there is an answer.
    await expect(resume).toBeVisible();
    await page.evaluate(() => window.__WORKSIM_MOCK__!.setLatency(700));
    await resume.press("Enter");
    // Nothing is claimed before the answer.
    await expect(resume).toHaveAttribute("aria-busy", "true");
    await expect(sheet(page)).toContainText("Paused");

    await expect(sheet(page)).toContainText("Active");
    await expect(toast(page, "Your simulation has resumed.")).toBeVisible();
    await expect(
      sheet(page).getByRole("link", { name: "Open workspace" }),
    ).toBeFocused();
    await expect(
      page.getByRole("region", { name: "Shift window" }),
    ).toContainText("On shift until 17:00");
    await page.reload();
    await expect(sheet(page)).toContainText("Active");
  });

  test("an error changes nothing, and the next press works", async ({
    page,
  }) => {
    await openIn(page, "dashboard.paused", "/dashboard");
    const resume = page.getByRole("button", { name: "Resume now" });
    await expect(resume).toBeVisible();
    await fault(page, "enrollment.resume", "InternalError");
    await resume.click();
    await expect(page.locator("[data-sonner-toast]")).toBeVisible();
    await expect(sheet(page)).toContainText("Paused");
    await resume.click();
    await expect(sheet(page)).toContainText("Active");
  });

  test("another tab was faster", async ({ context, page }) => {
    await openIn(page, "dashboard.paused", "/dashboard");
    const resume = page.getByRole("button", { name: "Resume now" });
    await expect(resume).toBeVisible();

    const other = await context.newPage();
    await other.clock.setFixedTime("2026-12-14T08:00:00Z");
    await other.goto("/dashboard");
    await other.getByRole("button", { name: "Resume now" }).click();
    await expect(sheet(other)).toContainText("Active");

    await resume.click();
    await expect(sheet(page)).toContainText("Active");
    await expect(resume).toHaveCount(0);
  });
});

test.describe("withdraw (R7, UC-13)", () => {
  test("says what happens, and Cancel changes nothing (A1)", async ({
    page,
  }) => {
    await openIn(page, "default", "/dashboard");
    await askToWithdraw(page);
    await expect(dialog(page)).toContainText(
      "Withdraw from Courier Dispatch (Backend)?",
    );
    await expect(dialog(page)).toContainText(
      "The enrollment is archived and removed from your public portfolio. This can't be undone.",
    );
    await expect(dialog(page)).toContainText(
      "You can start a new enrollment later.",
    );
    await dialog(page).getByRole("button", { name: "Cancel" }).press("Enter");
    await expect(dialog(page)).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /^More actions/ }),
    ).toBeFocused();
    await expect(sheet(page)).toBeVisible();
  });

  for (const seedId of ["default", "dashboard.paused"]) {
    test(`takes the enrollment of "${seedId}" away`, async ({ page }) => {
      await openIn(page, seedId, "/dashboard");
      await askToWithdraw(page);
      await confirm(page).press("Enter");
      await expect(dialog(page)).toHaveCount(0);
      await expect(sheet(page)).toHaveCount(0);
      await expect(
        toast(page, "You withdrew from Courier Dispatch (Backend)."),
      ).toBeVisible();
      await expect(listHeading(page)).toBeFocused();
      await expect(
        page.getByText("You're not enrolled in a simulation yet."),
      ).toBeVisible();
      await page.reload();
      await expect(
        page.getByText("You're not enrolled in a simulation yet."),
      ).toBeVisible();
    });
  }

  test("works during onboarding, and keeps the other enrollment (A3)", async ({
    page,
  }) => {
    await openIn(page, "dashboard.two-active", "/dashboard");
    await page
      .getByRole("button", {
        name: "More actions for Library Loans (Frontend)",
      })
      .click();
    await page
      .getByRole("button", { name: "Withdraw from simulation" })
      .click();
    await confirm(page).click();
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(sheet(page)).toBeVisible();
    await expect(listHeading(page)).toBeFocused();
  });

  test("an error stays in the dialog, and a second try works", async ({
    page,
  }) => {
    await openIn(page, "default", "/dashboard");
    await askToWithdraw(page);
    await fault(page, "enrollment.withdraw", "InternalError");
    await confirm(page).click();
    await expect(dialog(page).getByRole("alert")).not.toBeEmpty();
    await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
    await confirm(page).click();
    await expect(sheet(page)).toHaveCount(0);
  });

  test("a simulation that was completed meanwhile stays", async ({ page }) => {
    await openIn(page, "default", "/dashboard");
    await askToWithdraw(page);
    await fault(page, "enrollment.withdraw", "IllegalEnrollmentTransition");
    await confirm(page).click();
    await expect(dialog(page).getByRole("alert")).toContainText(
      "This simulation is already completed",
    );
  });

  test("another tab was faster (A4)", async ({ context, page }) => {
    await openIn(page, "default", "/dashboard");
    await askToWithdraw(page);

    const other = await context.newPage();
    await other.clock.setFixedTime("2026-12-14T08:00:00Z");
    await other.goto("/dashboard");
    await askToWithdraw(other);
    await confirm(other).click();
    await expect(sheet(other)).toHaveCount(0);

    await confirm(page).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(sheet(page)).toHaveCount(0);
  });
});
