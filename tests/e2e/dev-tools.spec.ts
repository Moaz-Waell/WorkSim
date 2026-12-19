import { expect, test } from "../fixtures";

for (const path of ["/dev/design-system", "/dev/api"]) {
  test(`the production build has no ${path} (FE-R7)`, async ({ request }) => {
    expect((await request.get(path)).status()).toBe(404);
  });
}

test("the production build has no mock hook (FE-R7)", async ({ page }) => {
  const scripts: Promise<string>[] = [];
  page.on("response", (response) => {
    if (response.url().includes(".js")) scripts.push(response.text());
  });
  await page.goto("/", { waitUntil: "networkidle" });
  expect(await page.evaluate(() => "__WORKSIM_MOCK__" in window)).toBe(false);
  expect(scripts.length).toBeGreaterThan(0);
  expect((await Promise.all(scripts)).join("")).not.toContain(
    "__WORKSIM_MOCK__",
  );
});
