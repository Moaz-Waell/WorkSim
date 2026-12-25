import type { Page } from "@playwright/test";

import { expect, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import { openIn } from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

const sheet = (page: Page, name = "Courier Dispatch") =>
  page.getByRole("article", { name });
const panel = (page: Page, name: string) => page.getByRole("region", { name });

test.beforeEach(async ({ clock }) => {
  // Monday, 10:00 in Cairo: on shift until 17:00.
  await clock.setFixedTime("2026-12-14T08:00:00Z");
});

test("an active enrollment, and what is around it (R1, R3, R8 - R10)", async ({
  page,
}) => {
  await openIn(page, "default", "/dashboard");
  const courier = sheet(page);
  await expect(courier).toContainText("Backend");
  await expect(courier).toContainText("Active");
  await expect(courier).toContainText(/1 of 3/);
  await expect(courier).toContainText("Sprint goal");
  await expect(courier).toContainText(/\d+ of \d+ required points done/);
  await expect(
    courier.getByRole("link", { name: "Open workspace" }),
  ).toHaveAttribute("href", /^\/w\/[^/]+$/);
  await expect(courier.getByRole("link")).toHaveCount(1);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dashboard");
  const main = page.getByRole("main");
  await expect(main).toContainText("Nour Adel");
  await expect(main).toContainText("Mon 14 Dec 2026");
  await expect(main).toContainText("Africa/Cairo");

  const inbox = panel(page, "Notifications");
  await expect(inbox.getByRole("listitem")).toHaveCount(4);
  await expect(inbox.getByRole("link").first()).toHaveAccessibleName(
    /SIM-6 was approved.*Unread/,
  );
  await expect(inbox.getByText("Unread", { exact: true })).toHaveCount(2);
  await expect(panel(page, "Shift window")).toContainText(
    "On shift until 17:00",
  );
  await expect(panel(page, "Sprint seals")).toContainText(
    "Close a sprint to earn your first seal.",
  );

  await courier.getByRole("link", { name: "Open workspace" }).click();
  await expect(page).toHaveURL(/\/w\/[^/]+/);
});

test("a notification leads to its page (R9)", async ({ page }) => {
  await openIn(page, "default", "/dashboard");
  await panel(page, "Notifications")
    .getByRole("link", { name: /Welcome to WorkSim/ })
    .click();
  await expect(page).toHaveURL("/settings/profile");
});

for (const [seedId, stages, action] of [
  [
    "dashboard.onboarding",
    "2 of 6 stages confirmed",
    "Continue onboarding (stage 3 of 6)",
  ],
  [
    "dashboard.stages-confirmed",
    "6 of 6 stages confirmed",
    "Set your shift window",
  ],
] as const) {
  test(`${seedId}: ${action}`, async ({ page }) => {
    await openIn(page, seedId, "/dashboard");
    const library = sheet(page, "Library Loans");
    await expect(library).toContainText("Onboarding");
    await expect(library).toContainText(/0 of 2/);
    await expect(library).toContainText(stages);
    await expect(library.getByRole("link")).toHaveCount(1);
    await expect(library.getByRole("link", { name: action })).toHaveAttribute(
      "href",
      "/enrollments/enrollment-library/onboarding",
    );
    await expect(panel(page, "Shift window")).toContainText(
      "You set your shift window in the last step of Project Genesis.",
    );
  });
}

test("two open enrollments, one with a ready check (R3)", async ({ page }) => {
  await openIn(page, "dashboard.two-active", "/dashboard");
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(page.getByRole("article").first()).toContainText(
    "Courier Dispatch",
  );
  await expect(
    sheet(page).getByRole("link", { name: "Take Sprint 1 knowledge check" }),
  ).toHaveAttribute("href", /^\/w\/[^/]+\/knowledge-checks\/check-courier-1$/);
  await expect(
    sheet(page, "Library Loans").getByRole("link", {
      name: "Continue onboarding (stage 5 of 6)",
    }),
  ).toBeVisible();
  const seals = panel(page, "Sprint seals").getByRole("listitem");
  await expect(seals).toHaveCount(1);
  await expect(seals).toContainText(/Sprint 1.*Courier Dispatch.*10 Dec 2026/);
});

test("of several ready checks the oldest one shows (R3)", async ({ page }) => {
  await openIn(page, "dashboard.several-checks", "/dashboard");
  const checks = sheet(page).getByRole("link", { name: /knowledge check/ });
  await expect(checks).toHaveText(["Take Sprint 1 knowledge check"]);
  await expect(checks).toHaveAttribute("href", /check-courier-1$/);
});

test("a paused enrollment (R3, R8)", async ({ page }) => {
  await openIn(page, "dashboard.paused", "/dashboard");
  const courier = sheet(page);
  await expect(courier).toContainText("Paused");
  await expect(courier).toContainText(
    "Timers are stopped. They continue when you resume.",
  );
  await expect(courier).toContainText("required points done");
  await expect(
    courier.getByRole("button", { name: "Resume now" }),
  ).toBeVisible();
  await expect(courier.getByRole("link")).toHaveCount(0);
  await expect(panel(page, "Shift window")).toContainText("Paused");
});

test("only completed simulations (R3, R4, R10)", async ({ page }) => {
  await openIn(page, "dashboard.completed", "/dashboard");
  const done = panel(page, "Completed simulations").getByRole("listitem");
  await expect(done).toContainText("Courier Dispatch (Backend)");
  await expect(done).toContainText("Completed 10 Dec 2026");
  await expect(
    done.getByRole("link", { name: "View completion" }),
  ).toHaveAttribute("href", /^\/enrollments\/[^/]+\/complete$/);
  await expect(page.getByRole("button", { name: /^More/ })).toHaveCount(0);
  await expect(
    page.getByRole("main").getByRole("link", { name: "Browse catalog" }),
  ).toHaveAttribute("href", "/catalog");
  await expect(
    panel(page, "Sprint seals").getByRole("heading", { level: 3 }),
  ).toHaveText(["Sprint 3", "Sprint 2", "Sprint 1"]);
});

test("nothing enrolled (R4)", async ({ page }) => {
  await openIn(page, "dashboard.empty", "/dashboard");
  await expect(
    page.getByText("You're not enrolled in a simulation yet."),
  ).toBeVisible();
  await expect(panel(page, "Notifications")).toContainText(
    "No notifications yet.",
  );
  await page
    .getByRole("main")
    .getByRole("link", { name: "Browse catalog" })
    .click();
  await expect(page).toHaveURL("/catalog");
});

test("nothing enrolled, and the email is not verified (R4)", async ({
  page,
}) => {
  await openIn(page, "dashboard.unverified", "/dashboard");
  await expect(
    page.getByRole("heading", { name: "Verify your email to enroll" }),
  ).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("link", { name: "Browse catalog" }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Resend link/ })).toHaveCount(
    1,
  );
});
