import type { Page } from "@playwright/test";

import { expect, expectNoA11yViolations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import { openIn } from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

type Fault = [operation: string, code: string, times?: number];

/** Opens the page with faults that wait for its first requests. */
async function openWith(page: Page, seedId: string, faults: Fault[]) {
  await openIn(page, seedId, "/forbidden");
  await page.getByRole("link", { name: /^Go to / }).waitFor();
  await page.evaluate((list) => {
    for (const [operation, code, times] of list) {
      window.__WORKSIM_MOCK__!.injectFault(
        operation as "auth.me",
        code as "InternalError",
        times,
      );
    }
  }, faults);
  await page.goto("/dashboard");
}

const region = (page: Page, name: string) => page.getByRole("region", { name });
const sheet = (page: Page) =>
  page.getByRole("article", { name: "Courier Dispatch" });

test.beforeEach(async ({ clock }) => {
  await clock.setFixedTime("2026-12-14T08:00:00Z");
});

const WORKS: Record<string, (page: Page) => Promise<void>> = {
  "Active enrollments": (page) =>
    expect(
      sheet(page).getByRole("link", { name: "Open workspace" }),
    ).toBeVisible(),
  Notifications: (page) =>
    expect(region(page, "Notifications").getByRole("listitem")).toHaveCount(4),
  "Shift window": (page) =>
    expect(region(page, "Shift window")).toContainText("On shift until 17:00"),
  "Sprint seals": (page) =>
    expect(region(page, "Sprint seals").getByRole("listitem")).toHaveCount(1),
};

for (const { operation, cause, place, broken } of [
  {
    operation: "enrollment.myEnrollments",
    cause: "We couldn't load your simulations.",
    place: "Active enrollments",
    // These two are about the enrollments, so they wait for the list.
    broken: ["Active enrollments", "Shift window", "Sprint seals"],
  },
  {
    operation: "notification.list",
    cause: "We couldn't load your notifications.",
    place: "Notifications",
    broken: ["Notifications"],
  },
  {
    operation: "enrollment.shift",
    cause: "We couldn't check your shift.",
    place: "Shift window",
    broken: ["Shift window"],
  },
  {
    operation: "kanban.sprints",
    cause: "We couldn't load all of your seals.",
    place: "Sprint seals",
    broken: ["Sprint seals"],
  },
]) {
  test(`${operation} fails alone, and "Try again" repairs it (R5)`, async ({
    page,
  }) => {
    await openWith(page, "dashboard.two-active", [
      [operation, "InternalError"],
    ]);
    await expect(region(page, place)).toContainText(cause);
    for (const [name, works] of Object.entries(WORKS)) {
      if (!broken.includes(name)) await works(page);
    }
    await expectNoA11yViolations(page);

    await region(page, place)
      .getByRole("button", { name: "Try again" })
      .press("Enter");
    for (const works of Object.values(WORKS)) await works(page);
    await expect(page.getByText(/^We couldn't/)).toHaveCount(0);
  });
}

test("one retry repairs the sheet and the seals, which share an answer", async ({
  page,
}) => {
  await openWith(page, "dashboard.two-active", [
    ["kanban.sprints", "InternalError"],
  ]);
  await expect(sheet(page)).toContainText("We couldn't load this sprint.");
  await sheet(page).getByRole("button", { name: "Try again" }).click();
  await expect(sheet(page)).toContainText("Sprint goal");
  await WORKS["Sprint seals"]!(page);
});

test("a second failure keeps the error and the focus in place", async ({
  page,
}) => {
  await openWith(page, "default", [["notification.list", "NetworkError", 2]]);
  const retry = region(page, "Notifications").getByRole("button", {
    name: "Try again",
  });
  await retry.press("Enter");
  await expect(retry).toBeFocused();
  await expect(retry).not.toHaveAttribute("aria-busy", "true");
  await retry.press("Enter");
  await WORKS.Notifications!(page);
});

test("a session that ends opens M-14 once, not once per panel (§3.4)", async ({
  page,
}) => {
  await openWith(page, "default", [
    ["enrollment.myEnrollments", "SessionExpired"],
    ["notification.list", "SessionExpired"],
  ]);
  const expired = page.getByRole("alertdialog", { name: "Session expired" });
  await expect(expired).toHaveCount(1);
  await expect(expired).toBeVisible();
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
  await expect(page.getByText(/^We couldn't/)).toHaveCount(3);
  await expect(page.getByRole("alertdialog")).toHaveCount(1);
  await expired.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/sign-in?returnTo=%2Fdashboard");
});
