import { expect, test, type Role } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";

test.use({ baseURL: DEV_TOOLS_URL });

const PAGES: Record<Role, { path: string; heading: string }> = {
  learner: { path: "/dashboard", heading: "Dashboard" },
  admin: { path: "/admin", heading: "Dashboard" },
  proctor: { path: "/proctor", heading: "Proctor Portal" },
};
const ROLES = Object.keys(PAGES) as Role[];

for (const path of [
  "/dashboard",
  "/settings/profile",
  "/admin/users",
  "/proctor",
  "/w/enr-1?panel=chat&channel=qa",
]) {
  test(`signed out, ${path} leads to sign-in and keeps the address`, async ({
    mock,
    page,
  }) => {
    await mock.signOut();
    await page.goto(path);
    await expect(page).toHaveURL(
      `/sign-in?returnTo=${encodeURIComponent(path)}`,
    );
    await expect(
      page.getByRole("heading", { level: 1, name: "Sign in" }),
    ).toBeVisible();
    // Nobody was signed in, so nothing has expired.
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
  });
}

for (const role of ROLES) {
  test(`${role}: own pages open, the others are forbidden`, async ({
    mock,
    page,
  }) => {
    await mock.signInAs(role);
    for (const owner of ROLES) {
      const { path, heading } = PAGES[owner];
      await page.goto(path);
      if (owner === role) {
        await expect(
          page.getByRole("heading", { level: 1, name: heading }),
        ).toBeVisible();
        await expect(page).toHaveURL(path);
        continue;
      }
      await expect(page).toHaveURL("/forbidden");
      await expect(
        page.getByRole("heading", {
          name: "You don't have access to this page.",
        }),
      ).toBeVisible();
      // The way back is the home of this role, and it works.
      await page
        .getByRole("main")
        .getByRole("link", { name: /^Go to / })
        .click();
      await expect(page).toHaveURL(PAGES[role].path);
    }
    await page.goto("/settings");
    await expect(
      page.getByRole("heading", { level: 1, name: "Settings" }),
    ).toBeVisible();
  });
}

test.describe("before the session resolves", () => {
  for (const path of ["/dashboard", "/admin", "/w/enr-1"]) {
    test(`${path} shows the frame and nothing protected`, async ({
      mock,
      page,
    }) => {
      await mock.signInAs(path === "/admin" ? "admin" : "learner");
      await page.evaluate(() => window.__WORKSIM_MOCK__!.setLatency(1_500));
      // Every heading, link and name that ever reaches the page, also for one frame.
      await page.addInitScript(() => {
        const seen: string[] = [];
        Object.assign(window, { __seen: seen });
        const look = () => {
          const visible = document.querySelectorAll(
            "main h1, main h2, nav a, [aria-label^='Account']",
          );
          if (visible.length > 0) seen.push(`${performance.now()}`);
        };
        new MutationObserver(look).observe(document, {
          childList: true,
          subtree: true,
        });
      });
      await page.goto(path);
      await expect(page.locator("[data-skeleton]")).toBeVisible();
      expect(
        await page.evaluate(
          () => (window as unknown as { __seen: string[] }).__seen,
        ),
      ).toEqual([]);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator("[data-skeleton]")).toHaveCount(0);
    });
  }

  test.describe("without JavaScript", () => {
    // The browser reports every script it skips as a failed request.
    test.use({ javaScriptEnabled: false, allowedErrors: /^request failed/ });

    test("the HTML has no protected content either", async ({ page }) => {
      await page.goto("/dashboard");
      await expect(page.getByRole("banner")).toBeVisible();
      await expect(page.getByRole("heading")).toHaveCount(0);
      await expect(page.getByRole("navigation")).toHaveCount(0);
    });
  });
});

test("a profile that cannot load shows the error, and Try again recovers", async ({
  mock,
  page,
}) => {
  await mock.signInAs("learner");
  await page.evaluate(() =>
    window.__WORKSIM_MOCK__!.injectFault("auth.me", "InternalError"),
  );
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Something went wrong on our side." }),
  ).toBeVisible();
  await expect(page.getByText(/^Reference: mock-/)).toBeVisible();
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Dashboard" }),
  ).toBeVisible();
});

test("settings: an unknown tab is a 404", async ({ page }) => {
  expect((await page.request.get("/settings/profile")).status()).toBe(200);
  expect((await page.request.get("/settings/nothing")).status()).toBe(404);
});
