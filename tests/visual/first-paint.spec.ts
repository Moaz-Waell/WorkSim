import { expect, test } from "../fixtures";

/*
 * The app's scripts are held back, so the screenshot shows what the browser paints
 * before React runs. A flash of the OS theme would show up here.
 */
for (const { stored, os } of [
  { stored: "dark", os: "light" },
  { stored: "light", os: "dark" },
] as const) {
  test.describe(`stored ${stored}, OS ${os}`, () => {
    test.use({ colorScheme: os });

    test("first paint shows the stored theme", async ({ page }) => {
      let release = () => {};
      const released = new Promise<void>((resolve) => (release = resolve));
      await page.route(/\/_next\/static\/.*\.js/, async (route) => {
        await released;
        await route.continue();
      });
      await page.addInitScript(
        (value) => localStorage.setItem("worksim.theme", value),
        stored,
      );

      await page.goto("/", { waitUntil: "commit" });
      await page.waitForFunction(
        () => performance.getEntriesByName("first-contentful-paint").length > 0,
      );
      await expect(page).toHaveScreenshot(`first-paint-stored-${stored}.png`);

      release();
      await page.waitForLoadState("load");
    });
  });
}
