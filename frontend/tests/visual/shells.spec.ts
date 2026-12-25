import type { Page } from "@playwright/test";

import { expect, test, type Role } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";

test.use({
  baseURL: DEV_TOOLS_URL,
  allowedErrors: /status of 404|Thrown by \/dev\/throw/,
});

const ready = async (page: Page) => {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

/** The dashboard shows dates and the shift of today. Before the page loads. */
const MONDAY = "2026-12-14T08:00:00Z";
/** Each part of the dashboard has its answer. */
const dashboardReady = async (page: Page) => {
  const main = page.getByRole("main");
  await expect(main).toContainText("required points done");
  await expect(main).toContainText("Welcome to WorkSim");
  await expect(main).toContainText("On shift until 17:00");
  await expect(main).toContainText("Close a sprint to earn your first seal.");
};

const SHELLS: { name: string; path: string; role?: Role }[] = [
  { name: "learner", path: "/dashboard" },
  { name: "admin", path: "/admin", role: "admin" },
  { name: "proctor", path: "/proctor", role: "proctor" },
  { name: "workspace", path: "/w/enr-1" },
  { name: "auth", path: "/sign-in" },
  { name: "public", path: "/dev/shells/public" },
  { name: "not-found", path: "/nothing/here" },
  { name: "forbidden", path: "/forbidden" },
];

for (const { name, path, role = "learner" } of SHELLS) {
  test(`${name} shell`, async ({ clock, mock, page }) => {
    if (name === "learner") await clock.setFixedTime(MONDAY);
    await mock.signInAs(role);
    await page.goto(path);
    await ready(page);
    if (name === "forbidden") {
      await expect(page.getByRole("main").getByRole("link")).toBeVisible();
    }
    if (name === "learner") await dashboardReady(page);
    await expect(page).toHaveScreenshot(`shell-${name}.png`);
  });
}

test("learner shell with the rail collapsed, and its menus", async ({
  clock,
  page,
}) => {
  await clock.setFixedTime(MONDAY);
  await page.goto("/dashboard");
  await dashboardReady(page);
  await page.getByRole("button", { name: "Collapse navigation" }).click();
  await page.mouse.move(640, 600);
  await page.getByRole("button", { name: /^Account/ }).press("Enter");
  await expect(page.getByRole("dialog", { name: "Account" })).toBeVisible();
  await expect(page).toHaveScreenshot("shell-account-menu.png");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Help" }).press("Enter");
  await expect(page.getByRole("dialog", { name: "Help" })).toBeVisible();
  await expect(page).toHaveScreenshot("shell-help-menu.png");
});

test("the viewport guard", async ({ page }) => {
  await page.setViewportSize({ width: 1279, height: 720 });
  await page.goto("/w/enr-1");
  await ready(page);
  await expect(page).toHaveScreenshot("shell-viewport-guard.png");
});

test("the error page", async ({ page }) => {
  await page.goto("/dev/throw");
  await ready(page);
  await expect(page).toHaveScreenshot("shell-error.png", {
    mask: [page.getByText(/^Reference: /)],
  });
});

test("the expired session", async ({ clock, page }) => {
  await clock.setFixedTime(MONDAY);
  await page.goto("/dashboard");
  await ready(page);
  await dashboardReady(page);
  await page.evaluate(() =>
    window.__WORKSIM_MOCK__!.injectFault("auth.logout", "TokenExpired", 2),
  );
  await page.getByRole("button", { name: /^Account/ }).press("Enter");
  await page.getByRole("button", { name: "Sign out" }).press("Enter");
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Account" })).toHaveCount(0);
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
  await expect(page).toHaveScreenshot("shell-session-expired.png");
});
