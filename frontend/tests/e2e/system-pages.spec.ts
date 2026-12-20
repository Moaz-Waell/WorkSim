import { expect, expectNoA11yViolations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";

test.describe("S-70", () => {
  test.use({ allowedErrors: /the server responded with a status of 404/ });

  test("an unknown address is a 404 with two ways on", async ({ page }) => {
    const response = await page.goto("/nothing/here");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "We couldn't find that page." }),
    ).toBeVisible();
    await expect(page.getByRole("main").locator("svg").first()).toBeVisible();
    await expect(page).toHaveTitle("Page not found · WorkSim");
    await expectNoA11yViolations(page);
    await page.getByRole("link", { name: "Go to dashboard" }).click();
    await expect(page).toHaveURL("/dashboard");
    await page.goto("/nothing/here");
    await page.getByRole("link", { name: "Go to home" }).click();
    await expect(page).toHaveURL("/");
  });
});

test.describe("S-71", () => {
  test.use({
    baseURL: DEV_TOOLS_URL,
    allowedErrors:
      // Firefox reports an error without its message.
      /Thrown by \/dev\/throw|console\.error: (?:Reference: \w+ )?Error$|An error occurred in the Server Components render|React error #441|the server responded with a status of 500/,
  });

  test("an error in the browser: reference, retry, recovery", async ({
    page,
  }) => {
    const logged: string[] = [];
    page.on("console", (message) => logged.push(message.text()));
    await page.goto("/dev/throw");
    await expect(
      page.getByRole("heading", { name: "Something went wrong on our side." }),
    ).toBeVisible();
    const reference = page.getByText(/^Reference: [0-9a-f]{8}$/);
    await expect(reference).toBeVisible();
    await expect(page.getByRole("main").locator("svg").first()).toBeVisible();
    await expectNoA11yViolations(page);
    // The id on the page finds the error in the console.
    const id = (await reference.textContent())!.replace("Reference: ", "");
    expect(logged.some((text) => text.includes(`Reference: ${id}`))).toBe(true);

    await page.evaluate(() => sessionStorage.setItem("worksim.throw", "off"));
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByText("Nothing was thrown.")).toBeVisible();
  });

  test("an error on the server keeps its digest and hides its text", async ({
    page,
  }) => {
    const response = await page.goto("/dev/throw/server");
    expect(response?.status()).toBe(500);
    await expect(page.getByText(/^Reference: \S+$/)).toBeVisible();
    await expect(page.getByText("Thrown by")).toHaveCount(0);
  });
});

test("S-74 has its drawing and passes axe", async ({ page }) => {
  await page.goto("/forbidden");
  await expect(
    page.getByRole("link", { name: "Go to dashboard" }),
  ).toBeVisible();
  await expect(page.getByRole("main").locator("svg").first()).toBeVisible();
  await expectNoA11yViolations(page);
});

test.describe("S-74 for a visitor", () => {
  test.use({ baseURL: DEV_TOOLS_URL });

  test("leads to the landing page", async ({ mock, page }) => {
    await mock.signOut();
    await page.goto("/forbidden");
    await page.getByRole("link", { name: "Go to home" }).click();
    await expect(page).toHaveURL("/");
  });
});
