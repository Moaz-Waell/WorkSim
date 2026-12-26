import type { Locator, Page } from "@playwright/test";

import { expect, expectNoA11yViolations, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import { openIn } from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

const ALL = [
  "Courier Dispatch",
  "Food Delivery Platform",
  "Clinic Appointments",
  "Expense Claims",
  "Campus Library",
  "Event Ticketing",
];

const cards = (page: Page) =>
  page.getByRole("list", { name: "Simulations" }).getByRole("heading");
const count = (page: Page, text: string) =>
  page.getByRole("status").filter({ hasText: text });
const search = (page: Page) =>
  page.getByRole("searchbox", { name: "Search simulations" });
const track = (page: Page, name: string) =>
  page.getByRole("radiogroup", { name: "Track" }).getByRole("radio", { name });
const toggle = (page: Page, group: string, name: string) =>
  page.getByRole("toolbar", { name: group }).getByRole("button", { name });
const isOn = (control: Locator) =>
  expect(control).toHaveAttribute("data-state", "on");

const fitsTheWidth = async (page: Page) =>
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);

test("every published simulation, and no draft (UC-09)", async ({ page }) => {
  await openIn(page, "default", "/dashboard");
  await page.getByRole("link", { name: "Catalog" }).click();
  await expect(cards(page)).toHaveText(ALL);
  await expect(count(page, "6 simulations")).toBeVisible();
  await expect(page.getByText(/draft/i)).toHaveCount(0);

  const courier = page.getByRole("article").filter({ hasText: ALL[0] });
  for (const text of [
    "Logistics",
    "Intermediate",
    "TypeScript, React",
    "Python, FastAPI",
    "≈ 3 sprints",
    "+1",
    "Enrolled · Sprint 1",
  ]) {
    await expect(courier).toContainText(text);
  }
  await expect(page.getByText(/^Enrolled/)).toHaveCount(1);
  await expectNoA11yViolations(page);
});

test("a simulation in onboarding says so", async ({ page }) => {
  await openIn(page, "catalog.limit", "/catalog");
  await expect(
    page.getByRole("article").filter({ hasText: "Clinic Appointments" }),
  ).toContainText("Enrolled · Onboarding");
});

test("each filter, all together, and the address (R2, R3)", async ({
  page,
}) => {
  await openIn(page, "default", "/catalog");
  await expect(cards(page)).toHaveText(ALL);

  await track(page, "Frontend").click();
  await expect(page).toHaveURL("/catalog?track=frontend");
  await expect(cards(page)).toHaveText(ALL);

  await toggle(page, "Difficulty", "Beginner").click();
  await expect(cards(page)).toHaveText(["Expense Claims", "Campus Library"]);
  await toggle(page, "Difficulty", "Intermediate").click();
  await expect(count(page, "5 simulations")).toBeVisible();

  await toggle(page, "Domain", "Logistics").click();
  await expect(count(page, "1 simulation")).toHaveText("1 simulation");
  await toggle(page, "Domain", "Food & Retail").click();
  await search(page).fill("  restaurants ");
  await expect(cards(page)).toHaveText(["Food Delivery Platform"]);
  await expect(page).toHaveURL(
    "/catalog?track=frontend&difficulty=beginner,intermediate&domain=Food%20%26%20Retail,Logistics&q=restaurants",
  );

  await page.reload();
  await expect(cards(page)).toHaveText(["Food Delivery Platform"]);
  await expect(search(page)).toHaveValue("restaurants");
  await isOn(track(page, "Frontend"));
  await isOn(toggle(page, "Difficulty", "Beginner"));
  await isOn(toggle(page, "Difficulty", "Intermediate"));
  await isOn(toggle(page, "Domain", "Food & Retail"));
});

test("Back from a simulation keeps the filters, Back from the catalog leaves it", async ({
  page,
}) => {
  await openIn(page, "default", "/dashboard");
  await page.getByRole("link", { name: "Catalog" }).click();
  await toggle(page, "Difficulty", "Advanced").click();
  await search(page).fill("concert");
  await expect(page).toHaveURL("/catalog?difficulty=advanced&q=concert");

  await page.getByRole("link", { name: "Event Ticketing" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Event Ticketing",
  );
  await page.goBack();
  await expect(page).toHaveURL("/catalog?difficulty=advanced&q=concert");
  await expect(cards(page)).toHaveText(["Event Ticketing"]);
  await expect(search(page)).toHaveValue("concert");

  // The changes made no history entries of their own.
  await page.goBack();
  await expect(page).toHaveURL("/dashboard");
});

test("a shared address with unknown values", async ({ page }) => {
  await openIn(
    page,
    "default",
    "/catalog?track=design&difficulty=hard,beginner&domain=Mars&sort=x",
  );
  await expect(cards(page)).toHaveText(["Expense Claims", "Campus Library"]);
  await isOn(track(page, "All"));
});

test("no match, and the way out (A1)", async ({ page }) => {
  await openIn(page, "default", "/catalog?track=backend");
  await search(page).fill("submarine");
  await expect(
    page.getByText("No simulations match these filters."),
  ).toBeVisible();
  await expect(count(page, "0 simulations")).toBeVisible();
  await expectNoA11yViolations(page);

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(cards(page)).toHaveText(ALL);
  await expect(page).toHaveURL("/catalog");
  await expect(search(page)).toHaveValue("");
  // The button is gone, so the focus goes to the first filter.
  await expect(search(page)).toBeFocused();
});

test("nothing is published (A2)", async ({ page }) => {
  await openIn(page, "catalog.none-published", "/catalog?track=backend");
  await expect(
    page.getByText("No simulation is available yet. Check back soon."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Clear filters" })).toHaveCount(
    0,
  );
  await expectNoA11yViolations(page);
});

test("the load fails, then works (A5)", async ({ page }) => {
  await openIn(page, "default", "/dev/api");
  // Its own request is over, or it would take the fault.
  await expect(
    page.getByRole("heading", { name: "Courier Dispatch" }),
  ).toBeVisible();
  await page.evaluate(() =>
    window.__WORKSIM_MOCK__!.injectFault("enrollment.catalog", "RateLimited"),
  );
  await page.goto("/catalog");
  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toContainText("Too many requests");
  await expectNoA11yViolations(page);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(cards(page)).toHaveText(ALL);
});

test("skeletons at first, then the old cards until the new ones are here", async ({
  page,
}) => {
  await openIn(page, "default", "/dev/api");
  await expect(
    page.getByRole("heading", { name: "Courier Dispatch" }),
  ).toBeVisible();
  await page.evaluate(() => window.__WORKSIM_MOCK__!.setLatency(1_500));
  await page.goto("/catalog");
  await expect(page.locator("[data-skeleton=card]")).toBeVisible();
  await expect(cards(page)).toHaveText(ALL);

  // Note every number of cards on the page until the answer is there.
  await page.evaluate(() => {
    const seen = new Set<number>();
    const list = document.querySelector("main")!;
    const note = () => seen.add(list.querySelectorAll("article").length);
    new MutationObserver(note).observe(list, {
      childList: true,
      subtree: true,
    });
    Object.assign(window, { seen });
  });
  await toggle(page, "Difficulty", "Beginner").click();
  await expect(page).toHaveURL("/catalog?difficulty=beginner");
  await expect(cards(page)).toHaveText(ALL);
  await expect(cards(page)).toHaveText(["Expense Claims", "Campus Library"]);
  expect(
    await page.evaluate(() => [
      ...(window as unknown as { seen: Set<number> }).seen,
    ]),
  ).not.toContain(0);
});

test("the keyboard alone (AC3)", async ({ page }) => {
  await openIn(page, "default", "/catalog");
  await expect(cards(page)).toHaveText(ALL);
  await search(page).focus();
  await page.keyboard.press("Tab");
  await expect(track(page, "All")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(track(page, "Frontend")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page).toHaveURL("/catalog?track=frontend");
  await page.keyboard.press("Tab");
  await expect(toggle(page, "Difficulty", "Beginner")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(count(page, "2 simulations")).toBeVisible();
  await expect(toggle(page, "Difficulty", "Beginner")).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Expense Claims" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Expense Claims",
  );
});

test("one simulation (S-22)", async ({ page }) => {
  await openIn(page, "default", "/catalog");
  // The whole card is the link.
  await page
    .getByRole("article")
    .filter({ hasText: "Campus Library" })
    .click({ position: { x: 24, y: 120 } });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Campus Library",
  );
  await expect(
    page.getByRole("main").getByRole("heading", { level: 2 }),
  ).toHaveText([
    "What you'll build",
    "Tracks",
    "Baseline competencies",
    "How progress works",
    "Your squad",
  ]);
  const main = page.getByRole("main");
  await expect(main).toContainText("Vitest, React Testing Library, jsdom");
  await expect(main).toContainText("pytest, httpx, SQLite in-memory, ruff");
  await expect(main).toContainText("Reading test results");
  await expect(main.getByText("AI", { exact: true })).toHaveCount(7);
  await expectNoA11yViolations(page);
});

test("a simulation that does not exist", async ({ page }) => {
  await openIn(page, "default", "/catalog/nothing-here");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "We couldn't find that page.",
  );
  await expectNoA11yViolations(page);
  await page.getByRole("link", { name: "Back to catalog" }).click();
  await expect(cards(page)).toHaveText(ALL);
});

for (const [width, columns] of [
  [1280, 3],
  [1024, 2],
  [768, 1],
] as const) {
  test(`${columns} in a row at ${width} px, nothing sideways`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await openIn(page, "catalog.limit", "/catalog");
    await expect(cards(page)).toHaveText(ALL);
    const tops = await page
      .getByRole("article")
      .evaluateAll((all) => all.map((card) => card.getBoundingClientRect().y));
    expect(tops.filter((top) => top === tops[0])).toHaveLength(columns);
    await fitsTheWidth(page);
    await page.getByRole("link", { name: "Event Ticketing" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Event Ticketing",
    );
    await fitsTheWidth(page);
  });
}

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("the cards that stay move to their new place", async ({ page }) => {
    await openIn(page, "default", "/catalog");
    await expect(cards(page)).toHaveText(ALL);
    await page.waitForLoadState("networkidle");
    // Notes the places of the last card in each frame.
    await page.evaluate(() => {
      const places = new Set<number>();
      const note = () => {
        const card = [...document.querySelectorAll("article")].find((article) =>
          article.textContent?.includes("Event Ticketing"),
        );
        if (card) places.add(Math.round(card.getBoundingClientRect().x));
        requestAnimationFrame(note);
      };
      note();
      Object.assign(window, { places });
    });
    await toggle(page, "Difficulty", "Advanced").click();
    await expect(cards(page)).toHaveText(["Event Ticketing"]);
    const places = () =>
      page.evaluate(
        () => (window as unknown as { places: Set<number> }).places.size,
      );
    // Without motion there are two: the old one and the new one.
    await expect.poll(places).toBeGreaterThan(4);
  });
});
