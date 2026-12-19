import type { Locator, Page } from "@playwright/test";

import { expect, expectNoA11yViolations, test } from "../fixtures";
import { openGallery as open } from "../support/gallery";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

const paper = (page: Page, id: string) =>
  page.locator(`#${id} [data-theme-panel=light]`);

test.describe("Toast", () => {
  const region = (page: Page) =>
    page.getByRole("region", { name: /^Messages/ });
  const visible = (page: Page) =>
    page.locator("[data-sonner-toast][data-visible=true]");

  for (const [kind, role] of [
    ["success", "status"],
    ["info", "status"],
    ["warning", "status"],
    ["error", "alert"],
  ] as const) {
    test(`${kind}: role ${role}, above the page, passes axe`, async ({
      page,
    }) => {
      await open(page);
      await button(page, `Show ${kind} toast`).click();
      await expect(region(page).getByRole(role)).toBeVisible();
      await expectNoA11yViolations(page, {
        include: ["[data-sonner-toaster]"],
      });
    });
  }

  test("success leaves after 5 s, an error stays until it is dismissed", async ({
    clock,
    page,
  }) => {
    await clock.install("2026-12-14T08:00:00Z");
    await open(page);
    // The code of the toasts comes with the first one, which needs time to pass.
    await button(page, "Show error toast").click();
    await expect(page.locator("[data-sonner-toast]")).toHaveCount(1);
    // From here on, time moves only with runFor.
    await page.clock.pauseAt("2026-12-14T09:00:00Z");
    await button(page, "Show success toast").click();
    // The pointer must not rest on a toast: that holds its timer.
    await page.mouse.move(0, 0);
    await clock.runFor(100);
    const success = region(page).getByRole("status");
    const error = region(page).getByRole("alert");
    await clock.runFor(4_800);
    await expect(success).toBeVisible();
    // The end of the 5 s, then the exit.
    await clock.runFor(200);
    await clock.runFor(300);
    await expect(success).toHaveCount(0);
    await clock.runFor(600_000);
    await expect(error).toBeVisible();
  });

  test("shows three at most, keeps all in Recent messages", async ({
    page,
  }) => {
    await open(page);
    for (let count = 1; count <= 5; count += 1) {
      await button(page, "Show error toast").press("Enter");
      await expect(page.locator("[data-recent-messages]")).toHaveText(
        `Recent messages: ${count}`,
      );
    }
    await expect(page.locator("[data-sonner-toast]")).toHaveCount(5);
    await expect(visible(page)).toHaveCount(3);
    // The hidden ones are out of reach for the keyboard as well.
    await expect(
      region(page).getByRole("button", { name: "Dismiss" }),
    ).toHaveCount(3);
  });

  test("sits bottom-right outside the workspace", async ({ page }) => {
    await open(page);
    await button(page, "Show error toast").click();
    const card = visible(page);
    await expect(card).toBeVisible();
    await expect(page.locator("[data-sonner-toaster]")).toHaveAttribute(
      "data-x-position",
      "right",
    );
    await expect
      .poll(async () => {
        const box = (await card.boundingBox())!;
        return [Math.round(box.x + box.width), Math.round(box.y + box.height)];
      })
      .toEqual([
        await page.evaluate(() => document.documentElement.clientWidth - 16),
        720 - 16,
      ]);
  });

  test("the keyboard reaches and dismisses it, and focus goes back", async ({
    page,
  }) => {
    await open(page);
    const trigger = button(page, "Show error toast");
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(visible(page)).toHaveCount(1);
    await page.keyboard.press("Alt+KeyT");
    await page.keyboard.press("Tab");
    await expect(visible(page)).toBeFocused();
    await expect(visible(page)).toHaveCSS("outline-width", "2px");
    await page.keyboard.press("Tab");
    await expect(
      region(page).getByRole("button", { name: "Dismiss" }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(visible(page)).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test("can be dismissed above an open dialog, which stays open", async ({
    page,
  }) => {
    await open(page);
    await button(page, "Show error toast").click();
    await button(page, "Open 420 px sheet").click();
    const sheet = page.getByRole("dialog", { name: "Project Docs" });
    await expect(sheet).toBeVisible();
    await page.locator("[data-sonner-toast]").getByLabel("Dismiss").click();
    await expect(visible(page)).toHaveCount(0);
    await expect(sheet).toBeVisible();
  });
});

test("Banner: priority order, and the keyboard runs the action", async ({
  page,
}) => {
  await open(page);
  const live = page.locator("[data-live-banners]");
  for (const name of ["unverified email", "paused", "reconnecting"]) {
    await button(page, `Add ${name}`).press("Enter");
  }
  await expect(live.locator("p")).toHaveText([
    /^Reconnecting…/,
    /^This simulation is paused/,
    /^Verify your email/,
  ]);
  await button(page, "Add reconnecting").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(live.getByRole("button", { name: "Resume now" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(live.locator("p")).toHaveText([
    /^Reconnecting…/,
    /^Verify your email/,
  ]);
});

test("Skeleton: nothing before 300 ms, then the skeleton", async ({ page }) => {
  await page.clock.install({ time: "2026-12-14T08:00:00Z" });
  await open(page);
  await page.clock.pauseAt("2026-12-14T09:00:00Z");
  await button(page, "Load a card").click();
  const place = page.locator("[data-live-skeleton]");
  await page.clock.runFor(299);
  await expect(place).toBeEmpty();
  await page.clock.runFor(1);
  await expect(place.locator("[data-skeleton=card]")).toBeVisible();
});

test.describe("confirmation dialogs", () => {
  test("a destructive one opens on Cancel, and focus returns", async ({
    page,
  }) => {
    await open(page);
    const trigger = button(page, "Withdraw");
    await trigger.press("Enter");
    const dialog = page.getByRole("alertdialog", {
      name: "Withdraw from simulation",
    });
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("the title block is in the header, and confirming reports back", async ({
    page,
  }) => {
    await open(page);
    await button(page, "Submit a PR").press("Enter");
    const dialog = page.getByRole("alertdialog", {
      name: "Submit SIM-14 for review?",
    });
    await expect(dialog.getByRole("term")).toHaveText([
      "Ticket",
      "Base",
      "Status",
    ]);
    await expectNoA11yViolations(page);
    await dialog.getByRole("button", { name: "Submit PR" }).press("Enter");
    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole("region", { name: /^Messages/ }).getByRole("status"),
    ).toContainText("PR submitted. The gate is running.");
  });

  test("typed: only DELETE unlocks it, all from the keyboard", async ({
    page,
  }) => {
    await open(page);
    const trigger = button(page, "Delete an account");
    await trigger.press("Enter");
    const dialog = page.getByRole("alertdialog", { name: "Delete account" });
    const confirm = dialog.getByRole("button", { name: "Delete account" });
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await expect(confirm).toHaveAttribute("aria-disabled", "true");
    await expectNoA11yViolations(page);

    const input = dialog.getByLabel("Type DELETE to confirm");
    await input.focus();
    await page.keyboard.type("delete");
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await expect(confirm).toHaveAttribute("aria-disabled", "true");

    await input.fill("");
    await page.keyboard.type("DELETE");
    await expect(confirm).not.toHaveAttribute("aria-disabled");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(confirm).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});

/** Every place the marker is painted at after a click on the last tab. */
async function markerPositions(list: Locator): Promise<number[]> {
  return list.evaluate(async (element) => {
    const left = () =>
      Math.round(
        element.querySelector("[data-tab-marker]")!.getBoundingClientRect()
          .left,
      );
    const seen = [left()];
    element
      .querySelectorAll<HTMLElement>("[role=tab]")[2]!
      .dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
    const until = performance.now() + 900;
    while (performance.now() < until) {
      await new Promise(requestAnimationFrame);
      if (left() !== seen.at(-1)) seen.push(left());
    }
    return seen;
  });
}

const tabList = (page: Page, variant: string) =>
  paper(page, "tabs").getByRole("tablist", { name: `Portfolio, ${variant}` });

/** The CSS animations that run inside an element, by name. */
const running = (element: Locator) =>
  element.evaluate((node) =>
    node
      .getAnimations({ subtree: true })
      .map((animation) => (animation as CSSAnimation).animationName),
  );

const scene = {
  spinner: (page: Page) =>
    paper(page, "status").getByText("Running", { exact: true }),
  stamp: (page: Page) => page.locator("[data-replay-stamp]"),
  drawing: (page: Page) => page.locator("[data-replay-drawing]"),
  scan: (page: Page) =>
    paper(page, "skeleton").locator("[data-scan-line]").first(),
};

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("the tab marker slides, the spinner turns, the stamp lands, the drawing draws", async ({
    page,
  }) => {
    await open(page);
    for (const variant of ["underline", "segmented"]) {
      // Motion's features load on demand, after the first paint.
      await expect
        .poll(async () => {
          await tabList(page, variant).getByRole("tab").first().click();
          await page.waitForTimeout(700);
          return (await markerPositions(tabList(page, variant))).length;
        })
        .toBeGreaterThan(3);
    }

    expect(await running(scene.spinner(page))).toEqual(["spin"]);
    await expect(scene.scan(page)).toBeVisible();
    expect(await running(scene.scan(page))).toEqual(["scan"]);

    await page.evaluate(() => {
      document.addEventListener("animationstart", ({ animationName }) => {
        (window.__started ??= new Set()).add(animationName);
      });
    });
    await button(page, "Replay the stamp").click();
    await button(page, "Replay the drawing").click();
    await expect
      .poll(() => page.evaluate(() => [...(window.__started ?? [])].toSorted()))
      .toEqual(expect.arrayContaining(["appear", "draw", "stamp"]));
    // Drawn once: nothing is left running.
    await expect.poll(() => running(scene.drawing(page))).toEqual([]);
  });
});

for (const { source, os, setting } of [
  { source: "the OS asks for it", os: "reduce", setting: "system" },
  {
    source: "the setting is Always reduce",
    os: "no-preference",
    setting: "always",
  },
] as const) {
  test.describe(`reduced motion, because ${source}`, () => {
    test.use({ reducedMotion: os });

    test.beforeEach(async ({ page }) => {
      await page.addInitScript(
        (value) => localStorage.setItem("worksim.reduce-motion", value),
        setting,
      );
      await open(page);
    });

    test("the tab marker jumps", async ({ page }) => {
      for (const variant of ["underline", "segmented"]) {
        // The old place and the new one, with nothing in between.
        expect(await markerPositions(tabList(page, variant))).toHaveLength(2);
      }
    });

    test("the spinner and the stamp are still", async ({ page }) => {
      expect(await running(scene.spinner(page))).toEqual([]);
      await button(page, "Replay the stamp").click();
      expect(await running(scene.stamp(page))).toEqual([]);
      await expect(scene.stamp(page).locator("[data-stamp]")).toHaveCSS(
        "opacity",
        "1",
      );
    });

    test("illustrations show the finished drawing at once", async ({
      page,
    }) => {
      await button(page, "Replay the drawing").click();
      expect(await running(scene.drawing(page))).toEqual([]);
      await expect(scene.drawing(page).locator("path").first()).toHaveCSS(
        "stroke-dashoffset",
        "0px",
      );
    });

    test("skeletons have no scan line, toasts no transition", async ({
      page,
    }) => {
      await expect(
        paper(page, "skeleton").locator("[data-skeleton]"),
      ).toHaveCount(5);
      await expect(scene.scan(page)).toBeHidden();
      await button(page, "Show error toast").click();
      await expect(page.locator("[data-sonner-toast]").first()).toHaveCSS(
        "transition-property",
        "none",
      );
    });
  });
}

declare global {
  interface Window {
    __started?: Set<string>;
  }
}
