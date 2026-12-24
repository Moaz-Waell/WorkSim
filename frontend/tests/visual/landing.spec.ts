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

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  /**
   * With `saveData` there is no canvas, and the drawn route is in its place. The picture of
   * WebGL comes from software here and differs between computers.
   */
  test("landing story at the steps 1, 4 and 6", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "connection", {
        configurable: true,
        get: () => ({ saveData: true }),
      });
    });
    await page.goto("/");
    await expect(page.locator("[data-story]")).toHaveAttribute("data-pinned");
    await page.evaluate(() => document.fonts.ready);
    for (const step of [1, 4, 6]) {
      await page.evaluate((at) => {
        const header = document.querySelector("header")!.offsetHeight;
        const spacer = document.querySelector(".pin-spacer")!;
        const start = spacer.getBoundingClientRect().top + scrollY - header;
        scrollTo(0, start + at * (innerHeight - header));
      }, step - 0.6);
      // Step 1 is active before the scroll, so the pin itself has to be there.
      await expect
        .poll(() =>
          page.evaluate(() => {
            const box = (selector: string) =>
              document.querySelector(selector)!.getBoundingClientRect();
            return (
              Math.round(box("[data-story]").top - box("header").bottom) || 0
            );
          }),
        )
        .toBe(0);
      await expect(page.locator("[data-step]").nth(step - 1)).toHaveAttribute(
        "data-active",
      );
      if (step === 6) {
        await expect(page.locator("[data-active] [data-stamp]")).toHaveCSS(
          "opacity",
          "1",
        );
      }
      await expect
        .soft(page)
        .toHaveScreenshot(`landing-story-step-${step}-1280.png`);
    }
  });
});
