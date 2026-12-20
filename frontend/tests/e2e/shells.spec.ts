import type { Page } from "@playwright/test";

import { expect, expectNoA11yViolations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";

test.use({ baseURL: DEV_TOOLS_URL });

const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });
const box = async (page: Page, selector: string) =>
  (await page.locator(selector).boundingBox())!;

const RAILS = {
  learner: {
    home: "/dashboard",
    links: ["Dashboard", "Catalog", "Portfolio", "Settings"],
  },
  admin: {
    home: "/admin",
    links: ["Dashboard", "Users", "Content", "Quotas", "Audit log"],
  },
  proctor: { home: "/proctor", links: ["Proctor Portal"] },
} as const;

for (const [role, { home, links }] of Object.entries(RAILS)) {
  test(`${role}: the rail has its items, and each one opens`, async ({
    mock,
    page,
  }) => {
    await mock.signInAs(role as keyof typeof RAILS);
    await page.goto(home);
    await expect(nav(page).getByRole("link")).toHaveText([...links]);
    for (const name of links) {
      const link = nav(page).getByRole("link", { name, exact: true });
      await link.click();
      await expect(link).toHaveAttribute("aria-current", "page");
      await expect(nav(page).locator("[aria-current]")).toHaveCount(1);
      await expect(
        page.getByRole("heading", { level: 1, name, exact: true }),
      ).toBeVisible();
    }
    await page.getByRole("banner").getByRole("link").click();
    await expect(page).toHaveURL(home);
    await expectNoA11yViolations(page);
  });
}

test("the Workspace item is locked and says why", async ({ page }) => {
  await page.goto("/dashboard");
  const item = nav(page).getByRole("button", { name: "Workspace" });
  await expect(item).toHaveAttribute("aria-disabled", "true");
  await item.focus();
  await expect(page.getByRole("tooltip")).toHaveText(
    "Finish onboarding to unlock the workspace",
  );
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/dashboard");
});

test("the rail is 232 or 64 px wide, and remembers it without a jump", async ({
  page,
}) => {
  await page.goto("/dashboard");
  const toggle = page.getByRole("button", { name: "Collapse navigation" });
  await expect(toggle).toBeVisible();
  expect((await box(page, "[data-rail]")).width).toBe(232);
  expect((await box(page, "header")).height).toBe(52);

  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect
    .poll(async () => (await box(page, "[data-rail]")).width)
    .toBe(64);

  // The first rail that is painted has the stored width already.
  await page.addInitScript(() => {
    const widths: number[] = [];
    Object.assign(window, { __widths: widths });
    new MutationObserver(() => {
      const rail = document.querySelector("[data-rail]");
      if (rail) widths.push(rail.getBoundingClientRect().width);
    }).observe(document, { childList: true, subtree: true });
  });
  await page.reload();
  const expand = page.getByRole("button", { name: "Expand navigation" });
  await expect(expand).toBeVisible();
  const widths = await page.evaluate(
    () => (window as unknown as { __widths: number[] }).__widths,
  );
  expect([...new Set(widths)]).toEqual([64]);

  // Without its label, an item has a tooltip.
  await nav(page).getByRole("link", { name: "Catalog" }).focus();
  await expect(page.getByRole("tooltip")).toHaveText("Catalog");
  await expectNoA11yViolations(page);
});

test("a narrow window always gets the narrow rail", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 800 });
  await page.goto("/dashboard");
  await expect(nav(page)).toBeVisible();
  expect((await box(page, "[data-rail]")).width).toBe(64);
  await expect(page.getByRole("button", { name: /navigation$/ })).toHaveCount(
    0,
  );
});

test("help lists the recent messages, newest first", async ({ page }) => {
  await page.goto("/dashboard");
  const help = page.getByRole("button", { name: "Help" });
  const panel = page.getByRole("dialog", { name: "Help" });
  await help.click();
  await expect(panel).toContainText("No messages yet.");
  await expectNoA11yViolations(page);
  await help.click();
  await expect(panel).toHaveCount(0);

  // Two failing sign-outs, each with a toast.
  await page.evaluate(() =>
    window.__WORKSIM_MOCK__!.injectFault("auth.logout", "NetworkError"),
  );
  await page.getByRole("button", { name: /^Account/ }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(1);
  await page.evaluate(() =>
    window.__WORKSIM_MOCK__!.injectFault("auth.logout", "RateLimited"),
  );
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(2);

  await page.keyboard.press("Escape");
  await help.focus();
  await page.keyboard.press("Enter");
  await expect(panel.getByRole("listitem")).toHaveText([
    /^Error: Too many requests\..*\d\d:\d\d$/,
    /^Error: The server did not answer\..*\d\d:\d\d$/,
  ]);
  // The keyboard can scroll the list.
  await page.keyboard.press("Tab");
  await expect(panel.getByRole("list")).toBeFocused();
  await expectNoA11yViolations(page);
  await page.keyboard.press("Escape");
  await expect(help).toBeFocused();
});

test("the account menu opens profile and settings, and signs out", async ({
  page,
}) => {
  await page.goto("/dashboard");
  const account = page.getByRole("button", { name: /^Account/ });
  const menu = page.getByRole("dialog", { name: "Account" });
  await account.focus();
  await page.keyboard.press("Enter");
  await expect(menu).toContainText("Nour Adel");
  // On the panel itself, so that the first Tab reaches the first item.
  await expect(menu).toBeFocused();
  await expectNoA11yViolations(page);
  await page.keyboard.press("Tab");
  await expect(menu.getByRole("link", { name: "Profile" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/settings/profile");
  await expect(menu).toHaveCount(0);

  await account.click();
  await menu.getByRole("link", { name: "Settings" }).click();
  await expect(page).toHaveURL("/settings");

  await account.click();
  await menu.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/sign-in");
  // The session is over for the next page too, and the back button shows nothing.
  await page.goto("/catalog");
  await expect(page).toHaveURL("/sign-in?returnTo=%2Fcatalog");
});

test("what later tasks build is not there yet", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(nav(page)).toBeVisible();
  await expect(page.getByRole("banner").getByRole("button")).toHaveCount(3);
  for (const name of [/search/i, /notification/i]) {
    await expect(page.getByRole("button", { name })).toHaveCount(0);
  }
});

test("the keyboard goes from the skip link through the bar and the rail", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(nav(page)).toBeVisible();
  const order: string[] = [];
  for (let press = 0; press < 11; press += 1) {
    await page.keyboard.press("Tab");
    order.push(
      await page.evaluate(() => {
        const element = document.activeElement!;
        return (element.getAttribute("aria-label") ?? element.textContent)!;
      }),
    );
  }
  expect(order).toEqual([
    "Skip to main content",
    "WorkSim",
    "Theme: System",
    "Help",
    "Account NA",
    "Dashboard",
    "Catalog",
    "Workspace",
    "Portfolio",
    "Settings",
    "Collapse navigation",
  ]);
});

test.describe("workspace", () => {
  test("has three columns and a 28 px status bar, on one screen", async ({
    page,
  }) => {
    await page.goto("/w/enr-1");
    const status = page.getByRole("region", { name: "Workspace status" });
    await expect(status.getByRole("term")).toHaveText([
      "Sprint",
      "Time",
      "Shift",
      "Autosave",
      "main",
      "Connection",
    ]);
    await expect(status.getByRole("definition")).toHaveText(
      Array.from({ length: 6 }, () => "—"),
    );
    expect(await status.boundingBox()).toMatchObject({
      height: 28,
      y: 720 - 28,
    });
    for (const name of ["Board", "Editor", "Console", "Chat"]) {
      await expect(page.getByRole("region", { name })).toBeVisible();
    }
    expect((await box(page, "[data-rail]")).width).toBe(64);
    await expect(
      nav(page).getByRole("link", { name: "Workspace" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      await page.evaluate(() => {
        const { scrollHeight, scrollWidth } = document.documentElement;
        return [scrollWidth, scrollHeight];
      }),
    ).toEqual([1280, 720]);
    await expectNoA11yViolations(page);
  });

  const failSignOut = async (page: Page) => {
    await page.evaluate(() =>
      window.__WORKSIM_MOCK__!.injectFault("auth.logout", "NetworkError"),
    );
    await page.getByRole("button", { name: /^Account/ }).click();
    await page.getByRole("button", { name: "Sign out" }).click();
    const toast = page.locator("[data-sonner-toast][data-visible=true]");
    await expect(toast).toBeVisible();
    await page.keyboard.press("Escape");
    return toast;
  };

  test("toasts come at the bottom left, and at the bottom right elsewhere", async ({
    page,
  }) => {
    for (const [path, side] of [
      ["/w/enr-1", "left"],
      ["/dashboard", "right"],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const toast = await failSignOut(page);
      await expect
        .poll(async () => {
          const { x, y, width, height } = (await toast.boundingBox())!;
          const edge = side === "left" ? x : 1280 - x - width;
          return [Math.round(edge), Math.round(720 - y - height)];
        })
        .toEqual([16, 16]);
    }
  });

  for (const { width, height, shown } of [
    { width: 1279, height: 720, shown: true },
    { width: 1280, height: 719, shown: true },
    { width: 1280, height: 720, shown: false },
  ]) {
    test(`${width} × ${height}: the viewport guard is ${shown ? "shown" : "not shown"}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/w/enr-1");
      const guard = page.getByRole("heading", {
        name: "The workspace needs a screen of at least 1280 × 720.",
      });
      const board = page.getByRole("region", { name: "Board" });
      if (!shown) {
        await expect(board).toBeVisible();
        await expect(guard).toHaveCount(0);
        return;
      }
      await expect(guard).toBeVisible();
      await expect(board).toHaveCount(0);
      await expectNoA11yViolations(page);
      await page.getByRole("link", { name: "Open dashboard" }).click();
      await expect(page).toHaveURL("/dashboard");
      await page.goto("/w/enr-1");
      await page.getByRole("link", { name: "View my portfolio" }).click();
      await expect(page).toHaveURL("/portfolio");
    });
  }

  test("a window that shrinks hides the workspace and keeps it", async ({
    page,
  }) => {
    await page.goto("/w/enr-1");
    const board = page.locator("section[aria-label=Board]");
    await board.evaluate((element) => {
      element.dataset.same = "yes";
    });
    await page.setViewportSize({ width: 1000, height: 720 });
    await expect(board).toBeHidden();
    await expect(page.getByRole("main")).toHaveCount(1);
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(board).toBeVisible();
    await expect(board).toHaveAttribute("data-same", "yes");
  });
});

test("public shell: the logo, the footer sentence and no navigation", async ({
  page,
}) => {
  await page.goto("/dev/shells/public");
  await expect(page.getByRole("contentinfo")).toHaveText(
    "Records on this page are generated by WorkSim from system events.",
  );
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expect(page.getByRole("banner").getByRole("button")).toHaveCount(0);
  await expectNoA11yViolations(page);
  await page.setViewportSize({ width: 360, height: 780 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page.getByRole("banner").getByRole("link").click();
  await expect(page).toHaveURL("/");
});

test("auth shell: one column on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/sign-in");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await expectNoA11yViolations(page);
});
