import type { Page } from "@playwright/test";

import { expect, expectNoA11yViolations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import { openIn } from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

const SCENARIOS = [
  "default",
  "dashboard.empty",
  "dashboard.unverified",
  "dashboard.onboarding",
  "dashboard.two-active",
  "dashboard.paused",
  "dashboard.completed",
];

/** Every part has its answer. */
const loaded = async (page: Page) => {
  await expect(
    page.getByRole("heading", { name: "Sprint seals" }),
  ).toBeVisible();
  await expect(page.locator("[aria-busy=true], [data-skeleton]")).toHaveCount(
    0,
  );
  await page.waitForLoadState("networkidle");
  await expect(
    page.getByRole("region", { name: "Sprint seals" }).locator("p").first(),
  ).toBeVisible();
};

test.beforeEach(async ({ clock }) => {
  await clock.setFixedTime("2026-12-14T08:00:00Z");
});

for (const seedId of SCENARIOS) {
  test(`${seedId}: axe, and no sideways scrolling at 768 px (AC7)`, async ({
    page,
  }) => {
    await openIn(page, seedId, "/dashboard");
    await loaded(page);
    await expectNoA11yViolations(page);
    for (const width of [1024, 768, 360]) {
      await page.setViewportSize({ width, height: 800 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        ),
        `at ${width} px`,
      ).toBeLessThanOrEqual(0);
    }
  });
}

test("the menu and the withdraw dialog: axe", async ({ page }) => {
  await openIn(page, "default", "/dashboard");
  await page.getByRole("button", { name: /^More actions/ }).click();
  const item = page.getByRole("button", { name: "Withdraw from simulation" });
  await expect(item).toBeVisible();
  await expectNoA11yViolations(page);
  await item.click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await expectNoA11yViolations(page);
});

test("everything works with the keyboard alone (AC7)", async ({
  browserName,
  page,
}) => {
  test.skip(
    browserName === "webkit",
    "Safari leaves links out of the Tab order unless the user asks for them.",
  );
  await openIn(page, "dashboard.two-active", "/dashboard");
  await loaded(page);
  await page.getByRole("heading", { name: "Active enrollments" }).focus();
  const reached: string[] = [];
  for (let step = 0; step < 10; step++) {
    await page.keyboard.press("Tab");
    reached.push(
      await page.evaluate(() => {
        const { activeElement: element } = document;
        return (
          element?.getAttribute("aria-label") ??
          element?.textContent ??
          ""
        ).trim();
      }),
    );
  }
  const order = [
    "More actions for Courier Dispatch (Backend)",
    "Open workspace",
    "Take Sprint 1 knowledge check",
    "More actions for Library Loans (Frontend)",
    "Continue onboarding (stage 5 of 6)",
  ];
  expect(reached.slice(0, 5)).toEqual(order);
  expect(reached.slice(5, 9).join()).toMatch(
    /SIM-6.*SIM-22.*has started.*Welcome/,
  );

  // Withdraw, without the mouse.
  await page
    .getByRole("button", { name: "More actions for Library Loans (Frontend)" })
    .focus();
  await page.keyboard.press("Enter");
  const item = page.getByRole("button", { name: "Withdraw from simulation" });
  await expect(item).toBeVisible();
  await expect
    .poll(async () => {
      if (!(await item.evaluate((el) => el === document.activeElement))) {
        await page.keyboard.press("Tab");
      }
      return item.evaluate((el) => el === document.activeElement);
    })
    .toBe(true);
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("alertdialog");
  const cancel = dialog.getByRole("button", { name: "Cancel" });
  await expect(cancel).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("article")).toHaveCount(1);
});
