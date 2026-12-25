import type { Page } from "@playwright/test";

import { expect, test } from "../fixtures";
import { DEV_TOOLS_URL } from "../servers";
import { openIn } from "../support/auth";

test.use({ baseURL: DEV_TOOLS_URL });

const shift = (page: Page) =>
  page.getByRole("region", { name: "Shift window" });

test("changes at the end of the shift, and asks nothing before (AC4, I-92)", async ({
  clock,
  page,
}) => {
  // Monday, 16:50 in Cairo.
  await clock.install("2026-12-14T14:50:00Z");
  await openIn(page, "default", "/dashboard");
  await expect(shift(page)).toContainText("On shift until 17:00");

  // Any request from here on would show an error.
  await page.evaluate(() =>
    window.__WORKSIM_MOCK__!.injectFault("enrollment.shift", "InternalError"),
  );
  await clock.runFor("09:00");
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true })),
  );
  await clock.runFor(2000);
  await expect(shift(page)).toContainText("On shift until 17:00");
  await expect(shift(page)).not.toContainText("We couldn't");

  await page.evaluate(() => window.__WORKSIM_MOCK__!.clearFaults());
  await clock.runFor("01:05");
  await expect(shift(page)).toContainText("Off shift until Tue 09:00");
});

test("keeps the room for the state while it loads (R5)", async ({
  clock,
  page,
}) => {
  await clock.setFixedTime("2026-12-14T08:00:00Z");
  await openIn(page, "default", "/forbidden");
  await page.getByRole("link", { name: /^Go to / }).waitFor();
  await page.evaluate(() => window.__WORKSIM_MOCK__!.setLatency(900));
  await page.goto("/dashboard");
  /** From the top of the panel to the week. */
  const offset = async () => {
    const week = await shift(page).getByRole("figure").boundingBox();
    return week!.y - (await shift(page).boundingBox())!.y;
  };
  await expect(shift(page).getByRole("figure")).toBeVisible();
  await expect(shift(page)).not.toContainText("On shift");
  const loading = await offset();
  await expect(shift(page)).toContainText("On shift until 17:00");
  expect(await offset()).toBe(loading);
});

test("on the last day of the week it names the next working day", async ({
  clock,
  page,
}) => {
  // Friday.
  await clock.setFixedTime("2026-12-18T10:00:00Z");
  await openIn(page, "default", "/dashboard");
  await expect(shift(page)).toContainText("Off shift until Sun 09:00");
});
