import type { Page, Response } from "@playwright/test";

import { expect, test } from "../fixtures";

/** Words that stay in the minified code of each part that loads on demand (FU-022). */
const PARTS = {
  motion: "layoutDependency",
  toasts: "data-sonner-toaster",
  positioning: "--radix-popper-available-height",
  dialogs: "onOpenAutoFocus",
  mockEngine: "worksim-mock-v",
};
type Part = keyof typeof PARTS;

function watch(page: Page) {
  const scripts: Response[] = [];
  page.on("response", (response) => {
    if (/\/_next\/.*\.js/.test(response.url())) scripts.push(response);
  });
  return async (): Promise<Part[]> => {
    await page.waitForLoadState("networkidle");
    // Not earlier: in Firefox, reading a script while it arrives can hide its end, and the
    // page then never counts as idle.
    const bodies = scripts.map((response) => response.text());
    const code = (await Promise.all(bodies)).join("\n");
    return (Object.keys(PARTS) as Part[]).filter((part) =>
      code.includes(PARTS[part]),
    );
  };
}

test("a page loads only the parts that it uses", async ({ page }) => {
  const landing = watch(page);
  await page.goto("/");
  expect(await landing()).toEqual([]);

  const dashboard = watch(page);
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await dashboard()).toEqual(["mockEngine"]);
});

test("positioning comes with the first tooltip, dialogs with the first panel", async ({
  page,
}) => {
  const loaded = watch(page);
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Help" }).click();
  await expect(page.getByRole("dialog", { name: "Help" })).toBeVisible();
  const parts = await loaded();
  expect(parts).toContain("positioning");
  expect(parts).not.toContain("motion");
  expect(parts).not.toContain("toasts");
});
