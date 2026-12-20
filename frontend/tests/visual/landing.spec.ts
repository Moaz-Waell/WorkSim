import { expect, test } from "../fixtures";

const SECTIONS = [
  "hero",
  "how-it-works",
  "squad",
  "shift",
  "disruptions",
  "for-recruiters",
];

for (const width of [1280, 360]) {
  test(`landing sections at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 780 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);

    const shot = (name: string) => `landing-${name}-${width}.png`;
    const header = page.getByRole("banner");
    await expect.soft(page).toHaveScreenshot(shot("top"));

    await page.evaluate(() => window.scrollTo({ top: 300 }));
    await expect(header).toHaveAttribute("data-scrolled");
    await expect.soft(header).toHaveScreenshot(shot("header-scrolled"));

    // It would cover the top of each section.
    await page.addStyleTag({
      content: "header { visibility: hidden; }",
    });
    const ids = await page
      .locator("[data-section]")
      .evaluateAll((all) => all.map((one) => one.getAttribute("data-section")));
    expect(ids).toEqual(SECTIONS);
    for (const id of SECTIONS) {
      await expect
        .soft(page.locator(`[data-section="${id}"]`))
        .toHaveScreenshot(shot(id));
    }
    await expect
      .soft(page.getByRole("contentinfo"))
      .toHaveScreenshot(shot("footer"));
  });
}
