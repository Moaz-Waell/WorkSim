import { expect, test } from "../fixtures";

for (const path of [
  "/dev/design-system",
  "/dev/api",
  "/dev/shells/public",
  "/dev/throw",
  "/dev/throw/server",
]) {
  test(`the production build has no ${path} (FE-R7)`, async ({ request }) => {
    expect((await request.get(path)).status()).toBe(404);
  });
}

for (const path of ["/", "/dashboard"]) {
  test(`the production build has no mock hook on ${path} (FE-R7)`, async ({
    page,
  }) => {
    const scripts: Promise<string>[] = [];
    page.on("response", (response) => {
      if (response.url().includes(".js")) scripts.push(response.text());
    });
    await page.goto(path, { waitUntil: "networkidle" });
    expect(await page.evaluate(() => "__WORKSIM_MOCK__" in window)).toBe(false);
    expect(scripts.length).toBeGreaterThan(0);
    expect((await Promise.all(scripts)).join("")).not.toContain(
      "__WORKSIM_MOCK__",
    );
  });
}
