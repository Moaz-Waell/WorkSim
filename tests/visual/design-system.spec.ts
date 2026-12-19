import { readText } from "../support/files";

import { parseThemeTokens } from "../../src/design/parse-tokens";
import { expect, expectNoA11yViolations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";

test.use({ baseURL: DEV_TOOLS_URL });

test.beforeEach(async ({ page }) => {
  const response = await page.goto("/dev/design-system");
  expect(response?.status()).toBe(200);
  await page.evaluate(() => document.fonts.ready);
});

test("shows a swatch for every colour token", async ({ page }) => {
  const names = parseThemeTokens(readText("src/styles/tokens.css"))
    .light.map(({ name }) => name)
    .filter((name) => !name.startsWith("elev-"));
  const shown = await page
    .locator("[data-token]")
    .evaluateAll((rows) => rows.map((row) => row.getAttribute("data-token")));
  expect(shown.toSorted()).toEqual(names.toSorted());
});

test("token page matches its snapshot", async ({ page }) => {
  await expect(page).toHaveScreenshot("design-system-tokens.png", {
    fullPage: true,
  });
});

test("has no critical or serious axe violations", async ({ page }) => {
  await expectNoA11yViolations(page);
});

test("does not scroll sideways at 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
