import type { Page } from "@playwright/test";

import { SECTIONS } from "../../src/app/dev/design-system/specimens";
import { parseThemeTokens } from "../../src/design/parse-tokens";
import { expect, expectNoA11yViolations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import { readText } from "../support/files";

test.use({ baseURL: DEV_TOOLS_URL });

test.beforeEach(async ({ page }) => {
  const response = await page.goto("/dev/design-system");
  expect(response?.status()).toBe(200);
  await page.evaluate(() => document.fonts.ready);
  // They come 300 ms after the page (UI-59), and change its height.
  await expect(page.locator("[data-skeleton]")).toHaveCount(10);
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

test("every section matches its snapshot", async ({ page }) => {
  test.setTimeout(90_000);
  const ids = await page
    .locator("main > section")
    .evaluateAll((sections) => sections.map(({ id }) => id));
  expect(ids).toEqual(SECTIONS.map(({ id }) => id));

  for (const id of ids) {
    await expect
      .soft(page.locator(`#${id}`))
      .toHaveScreenshot(`design-system-${id}.png`);
  }
});

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

/** Panels that open above the page, in the theme of the project. */
const OVERLAYS: Record<string, (page: Page) => Promise<void>> = {
  tooltip: async (page) => {
    await button(page, "Tooltip with keys").focus();
    await page.getByRole("tooltip").waitFor();
  },
  popover: (page) => button(page, "Open popover").click(),
  select: async (page) => {
    await page.getByLabel("Branch, lg, mono").first().scrollIntoViewIfNeeded();
    await page.getByLabel("Track, default").first().press("Enter");
  },
  combobox: async (page) => {
    await page.getByLabel("Time zone, default").first().press("a");
  },
  "dialog-confirm": (page) => button(page, "Open confirm dialog").click(),
  "dialog-form": (page) => button(page, "Open form dialog").click(),
  "dialog-focus-task": (page) => button(page, "Open focus-task dialog").click(),
  "sheet-420": (page) => button(page, "Open 420 px sheet").click(),
  "sheet-560": (page) => button(page, "Open 560 px sheet").click(),
  "dialog-title-block": (page) => button(page, "Submit a PR").click(),
  "dialog-typed": (page) => button(page, "Delete an account").click(),
  toasts: async (page) => {
    for (const kind of ["success", "info", "warning", "error"]) {
      await button(page, `Show ${kind} toast`).press("Enter");
    }
    await expect(
      page.locator("[data-sonner-toast][data-visible=true]"),
    ).toHaveCount(3);
  },
};

for (const [name, open] of Object.entries(OVERLAYS)) {
  test(`open ${name} matches its snapshot and passes axe`, async ({ page }) => {
    await open(page);
    await expect(page).toHaveScreenshot(`overlay-${name}.png`);
    // Radix hides the page behind a Select with aria-hidden but not inert. Focus cannot
    // leave the list, so only the list itself is checked.
    await expectNoA11yViolations(
      page,
      name === "select" ? { include: ["[role=listbox]"] } : {},
    );
  });
}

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
