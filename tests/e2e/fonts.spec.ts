import type { Page } from "@playwright/test";

import { expect, test } from "../fixtures";
import { APP_URL, DEV_TOOLS_URL } from "../servers";

const styleOf = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const { fontFamily, fontStretch } = getComputedStyle(element);
      return { fontFamily, fontStretch };
    });

test("the type scale uses the planned families, with the Archivo width axis", async ({
  page,
}) => {
  await page.goto(`${DEV_TOOLS_URL}/dev/design-system`);

  expect((await styleOf(page, "body")).fontFamily).toMatch(
    /^"?Atkinson Hyperlegible Next/,
  );
  expect((await styleOf(page, "h1")).fontFamily).toMatch(/^"?Archivo/);
  expect((await styleOf(page, "code")).fontFamily).toMatch(
    /^"?Atkinson Hyperlegible Mono/,
  );
  expect(await styleOf(page, "[data-type=display-2xl]")).toMatchObject({
    fontFamily: expect.stringMatching(/^"?Archivo/),
    fontStretch: "125%",
  });

  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts]
      .filter((face) => face.status === "loaded")
      .map(({ family, stretch, display }) => ({
        family: family.replaceAll('"', ""),
        stretch,
        display,
      }));
  });
  const face = (name: string) => loaded.find(({ family }) => family === name);
  expect(face("Archivo")).toMatchObject({
    stretch: "62% 125%",
    display: "swap",
  });
  expect(face("Atkinson Hyperlegible Next")?.display).toBe("swap");
  expect(face("Atkinson Hyperlegible Mono")?.display).toBe("swap");

  // The axis changes the drawn glyphs, not only the computed style.
  const widths = await page
    .locator("[data-type=display-xl]")
    .evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const measure = (stretch: string) => {
        (element as HTMLElement).style.fontStretch = stretch;
        return range.getBoundingClientRect().width;
      };
      return { planned: measure(""), normal: measure("100%") };
    });
  expect(widths.planned).toBeGreaterThan(widths.normal * 1.05);
});

for (const url of [`${APP_URL}/`, `${DEV_TOOLS_URL}/dev/design-system`]) {
  test(`${url} requests nothing from another host`, async ({ page }) => {
    const hosts = new Set<string>();
    page.on("request", (request) => hosts.add(new URL(request.url()).host));
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    expect([...hosts]).toEqual([new URL(url).host]);
  });
}
