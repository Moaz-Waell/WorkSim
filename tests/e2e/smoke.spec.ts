import { expect, expectNoA11yViolations, test } from "../fixtures";

test.describe("home page smoke", () => {
  test.beforeEach(async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
  });

  test("shows the WorkSim heading", async ({ page }) => {
    await expect(
      page.getByRole("heading", { level: 1, name: "WorkSim" }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("skip link is the first tab stop and moves focus to main", async ({
    page,
  }) => {
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await expect(skipLink).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
    await expect(page.getByRole("main")).toBeFocused();
  });

  test("has no critical or serious axe violations", async ({ page }) => {
    await expectNoA11yViolations(page);
  });

  test("harness helpers work before the mock engine exists", async ({
    clock,
    mock,
    page,
    theme,
  }) => {
    await clock.install("2026-12-14T08:00:00Z");
    await page.reload();
    await clock.runFor(60_000);
    const advanced = await page.evaluate(() => Date.now());
    expect(advanced).toBeGreaterThanOrEqual(Date.parse("2026-12-14T08:01:00Z"));
    expect(advanced).toBeLessThan(Date.parse("2026-12-14T08:05:00Z"));

    await clock.setFixedTime("2026-12-14T10:42:00Z");
    expect(await page.evaluate(() => new Date().toISOString())).toBe(
      "2026-12-14T10:42:00.000Z",
    );

    await mock.reset("default");
    expect(await theme.current()).toMatch(/^(light|dark)$/);
  });
});
