import type { Locator, Page } from "@playwright/test";

import { expect, test } from "../fixtures";
import { openGallery } from "../support/gallery";

test.beforeEach(({ page }) => openGallery(page));

/** The Paper copy of a section; the Night copy is identical. */
const paper = (page: Page, id: string) =>
  page.locator(`#${id} [data-theme-panel=light]`);

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

/** Everything a user can operate, leaving out `inert` pictures and disabled controls. */
const INTERACTIVE = [
  "a[href]",
  "button:not(:disabled)",
  "input:not(:disabled)",
  "textarea:not(:disabled)",
  // Radix groups take focus only to pass it on to an item.
  "[tabindex='0']:not([role=toolbar], [role=radiogroup], [role=tablist])",
]
  .map((selector) => `${selector}:not([inert] *)`)
  .join(", ");

test("every interactive element shows the 2 px focus ring", async ({
  page,
}) => {
  // A key press first, so that the browser treats focus as keyboard focus.
  await page.keyboard.press("Tab");
  const { checked, wrong } = await page
    .locator(INTERACTIVE)
    .filter({ visible: true })
    .evaluateAll((elements) => {
      const probe = document.createElement("i");
      const wrong: string[] = [];
      for (const element of elements as HTMLElement[]) {
        element.focus();
        element.after(probe);
        probe.style.color = "var(--focus)";
        const expected = getComputedStyle(probe).color;
        probe.remove();
        const { outlineStyle, outlineWidth, outlineOffset, outlineColor } =
          getComputedStyle(element);
        const ring = `${outlineStyle} ${outlineWidth} ${outlineOffset} ${outlineColor}`;
        if (
          document.activeElement !== element ||
          ring !== `solid 2px 2px ${expected}`
        ) {
          wrong.push(`${element.outerHTML.slice(0, 120)} → ${ring}`);
        }
      }
      return { checked: elements.length, wrong };
    });
  expect(wrong).toEqual([]);
  expect(checked).toBeGreaterThan(200);
});

test("every interactive element is at least 24 × 24 px", async ({ page }) => {
  const { checked, small } = await page
    .locator(`${INTERACTIVE}, button:disabled:not([inert] *)`)
    .filter({ visible: true })
    .evaluateAll((elements) => {
      const boxes = elements
        // The skip link has no size until it gets focus; the smoke test covers it.
        .filter((element) => !element.matches("a[href='#main']"))
        .map((element) => {
          const { width, height } = element.getBoundingClientRect();
          return { html: element.outerHTML.slice(0, 120), width, height };
        });
      return {
        checked: boxes.length,
        // Layout rounding can leave a hundredth of a pixel.
        small: boxes.filter((box) => Math.min(box.width, box.height) < 23.99),
      };
    });
  expect(small).toEqual([]);
  expect(checked).toBeGreaterThan(200);
});

test.describe("Button", () => {
  test("Enter and Space activate it", async ({ page }) => {
    for (const key of ["Enter", "Space"]) {
      await button(page, "Open popover").focus();
      await page.keyboard.press(key);
      await expect(
        page.getByRole("dialog", { name: "Shift window" }),
      ).toBeVisible();
      await page.keyboard.press("Escape");
    }
  });

  test("Tab reaches blocked and loading buttons, and skips disabled ones", async ({
    page,
  }) => {
    const row = paper(page, "button").getByRole("button", { name: /^Save/ });
    // The first row: default, hover, focus, active, disabled, loading.
    await row.nth(3).focus();
    await page.keyboard.press("Tab");
    await expect(row.nth(5)).toBeFocused();
    await expect(row.nth(5)).toHaveAttribute("aria-busy", "true");

    const blocked = paper(page, "button").getByRole("button", {
      name: "Submit PR",
    });
    await blocked.focus();
    await expect(page.getByRole("tooltip")).toHaveText(
      "Run the tests first. Submit PR needs a passing run.",
    );
  });

  test("loading does not change the width", async ({ page }) => {
    const buttons = paper(page, "button").getByRole("button", {
      name: /^(Save|Run Tests)/,
    });
    const widths = await buttons.evaluateAll((all) =>
      all.map((element) => element.getBoundingClientRect().width),
    );
    // Five variants by three sizes, each with six states.
    for (let start = 0; start < 5 * 3 * 6; start += 6) {
      expect(widths[start + 5], `row ${start / 6}`).toBeCloseTo(
        widths[start]!,
        1,
      );
    }
    expect(widths[91]).toBeCloseTo(widths[90]!, 1);
  });
});

test.describe("Field", () => {
  test("Tab moves through the controls in order", async ({ page }) => {
    const panel = paper(page, "input");
    await panel.getByLabel("Full name, default").focus();
    await page.keyboard.press("Tab");
    await expect(panel.getByLabel("Full name, hover")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(panel.getByLabel("Full name, focus-visible")).toBeFocused();
    await page.keyboard.press("Tab");
    // The disabled one is skipped.
    const invalid = panel.getByLabel("Email, invalid");
    await expect(invalid).toBeFocused();
    await expect(invalid).toHaveAccessibleDescription(
      "This address has no @. Check the spelling.",
    );
  });
});

test.describe("Select", () => {
  const open = async (page: Page, key: string) => {
    const trigger = paper(page, "select").getByRole("combobox", {
      name: "Track, default",
    });
    await trigger.focus();
    await page.keyboard.press(key);
    await expect(page.getByRole("listbox")).toBeVisible();
    return trigger;
  };

  test("arrows and Enter choose an option", async ({ page }) => {
    const trigger = await open(page, "Enter");
    const options = page.getByRole("option");
    await expect(options.first()).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(options.nth(1)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("listbox")).toBeHidden();
    await expect(trigger).toHaveText("Backend Developer");
    await expect(trigger).toBeFocused();
  });

  test("type-ahead finds an option, and Escape keeps the value", async ({
    page,
  }) => {
    const trigger = await open(page, "Space");
    await page.keyboard.press("b");
    await expect(
      page.getByRole("option", { name: "Backend Developer" }),
    ).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).toBeHidden();
    await expect(trigger).toHaveText("Choose a track");
    await expect(trigger).toBeFocused();
  });
});

test.describe("Combobox", () => {
  const trigger = (page: Page) =>
    paper(page, "combobox").getByRole("combobox", {
      name: "Time zone, default",
    });
  const highlighted = (page: Page) =>
    page.locator("[role=option][aria-selected=true]");

  test("typing on the closed control searches, and Enter chooses", async ({
    page,
  }) => {
    await trigger(page).focus();
    await page.keyboard.press("j");
    const search = page.getByRole("combobox", { name: "Search" });
    await expect(search).toBeFocused();
    await expect(search).toHaveValue("j");
    await page.keyboard.type("apan");
    await expect(search).toHaveValue("japan");
    await expect(page.getByRole("option")).toHaveText(["Asia/Tokyo"]);
    await expect(highlighted(page)).toHaveText("Asia/Tokyo");
    await page.keyboard.press("Enter");
    await expect(search).toBeHidden();
    await expect(trigger(page)).toHaveText("Asia/Tokyo");
    await expect(trigger(page)).toBeFocused();
  });

  test("arrows move through the list, and Escape closes it", async ({
    page,
  }) => {
    await trigger(page).focus();
    await page.keyboard.press("ArrowDown");
    await expect(highlighted(page)).toHaveText("Africa/Cairo");
    await page.keyboard.press("ArrowDown");
    await expect(highlighted(page)).toHaveText("Africa/Lagos");
    await page.keyboard.press("ArrowUp");
    await expect(highlighted(page)).toHaveText("Africa/Cairo");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("option")).toHaveCount(0);
    await expect(trigger(page)).toHaveText("Choose a time zone");
    await expect(trigger(page)).toBeFocused();
  });

  test("says when nothing matches", async ({ page }) => {
    await trigger(page).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.type("zzz");
    await expect(
      page.getByText("No matches. Try a shorter search."),
    ).toBeVisible();
  });
});

test("Checkbox: Space toggles it", async ({ page }) => {
  const box = paper(page, "checkbox").getByRole("checkbox", {
    name: "default",
  });
  await box.focus();
  await page.keyboard.press("Space");
  await expect(box).toBeChecked();
  await page.keyboard.press("Space");
  await expect(box).not.toBeChecked();
});

test("Switch: Space and Enter toggle it, and the word follows", async ({
  page,
}) => {
  const toggle = paper(page, "switch").getByRole("switch", {
    name: "Portfolio",
    exact: true,
  });
  await toggle.focus();
  await expect(toggle).toHaveAccessibleDescription("Private");
  await page.keyboard.press("Space");
  await expect(toggle).toBeChecked();
  await expect(toggle).toHaveAccessibleDescription("Public");
  await page.keyboard.press("Enter");
  await expect(toggle).not.toBeChecked();
});

test("Toggle group: one tab stop, arrows move, Space toggles", async ({
  page,
}) => {
  const days = paper(page, "toggle-group").getByRole("toolbar", {
    name: "Working days",
  });
  const day = (name: string) => days.getByRole("button", { name });
  await day("Monday").focus();
  await page.keyboard.press("ArrowRight");
  await expect(day("Tuesday")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(day("Wednesday")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(day("Wednesday")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("ArrowLeft");
  await expect(day("Tuesday")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(days.locator(":focus")).toHaveCount(0);
});

for (const variant of ["underline", "segmented"]) {
  test(`Tabs, ${variant}: arrows change the tab, Tab enters the panel`, async ({
    page,
  }) => {
    const list = paper(page, "tabs").getByRole("tablist", {
      name: `Portfolio, ${variant}`,
    });
    await list.getByRole("tab", { name: "Overview" }).focus();
    await page.keyboard.press("ArrowRight");
    const second = list.getByRole("tab", { name: "Hover" });
    await expect(second).toBeFocused();
    await expect(second).toHaveAttribute("aria-selected", "true");
    // From the last enabled tab, the disabled one is skipped.
    await page.keyboard.press("End");
    await expect(list.getByRole("tab", { name: "Focus" })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(list.getByRole("tab", { name: "Overview" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("tabpanel", { name: "Overview" }).first(),
    ).toHaveText("Closed sprints.");
    await expect(page.locator("[role=tabpanel]:focus")).toHaveCount(1);
  });
}

test("Tooltip: opens at once on focus, after 400 ms on hover", async ({
  page,
}) => {
  await page.clock.install({ time: "2026-12-14T08:00:00Z" });
  await page.clock.pauseAt("2026-12-14T09:00:00Z");
  const trigger = button(page, "Tooltip with keys");
  const tooltip = page.getByRole("tooltip");
  await trigger.focus();
  await expect(tooltip).toContainText("Search or run a command");
  await page.keyboard.press("Escape");
  await expect(tooltip).toBeHidden();
  await trigger.blur();

  // Just after one tooltip closes, the next opens without a delay. Let that pass.
  await page.clock.runFor(1_000);
  await trigger.hover();
  await page.clock.runFor(399);
  await expect(tooltip).toBeHidden();
  await page.clock.runFor(1);
  await expect(tooltip).toBeVisible();
});

test.describe("Tooltip: WCAG 1.4.13 and UI-02", () => {
  const TEXT = "Search or run a command";

  test("Escape closes it and leaves the focus where it is", async ({
    page,
  }) => {
    const trigger = button(page, "Tooltip with keys");
    const tooltip = page.getByRole("tooltip");
    await trigger.focus();
    await expect(tooltip).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(tooltip).toBeHidden();
    await expect(trigger).toBeFocused();

    // Opened by the pointer, while the focus is on another control.
    const other = button(page, "Open popover");
    await other.focus();
    await trigger.hover();
    await expect(tooltip).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(tooltip).toBeHidden();
    await expect(other).toBeFocused();
  });

  test("it stays while the pointer is over it, and closes after", async ({
    page,
  }) => {
    const trigger = button(page, "Tooltip with keys");
    const tooltip = page.getByRole("tooltip");
    await trigger.hover();
    await expect(tooltip).toContainText(TEXT);
    await tooltip.hover();
    // Well past the 100 ms that the pointer has to cross the gap.
    await page.waitForTimeout(500);
    await expect(tooltip).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(tooltip).toBeHidden();
  });

  test("a focused control keeps it when the pointer passes by", async ({
    page,
  }) => {
    const trigger = button(page, "Tooltip with keys");
    const tooltip = page.getByRole("tooltip");
    await trigger.focus();
    await page.keyboard.press("Shift");
    await expect(tooltip).toBeVisible();
    await trigger.hover();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(500);
    await expect(tooltip).toBeVisible();
    await trigger.blur();
    await expect(tooltip).toBeHidden();
  });

  test("it has the role and describes its control while it is open", async ({
    page,
  }) => {
    const trigger = button(page, "Tooltip with keys");
    await expect(trigger).not.toHaveAttribute("aria-describedby");
    await trigger.focus();
    const tooltip = page.getByRole("tooltip");
    await expect(tooltip).toContainText(TEXT);
    await expect(trigger).toHaveAttribute(
      "aria-describedby",
      (await tooltip.getAttribute("id"))!,
    );
    await expect(trigger).toHaveAccessibleDescription(new RegExp(TEXT));
  });
});

test("Popover: Escape closes it and focus returns", async ({ page }) => {
  const trigger = button(page, "Open popover");
  await trigger.focus();
  await page.keyboard.press("Enter");
  const panel = page.getByRole("dialog", { name: "Shift window" });
  await expect(panel.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
});

/** Tab and Shift+Tab have to stay inside the panel and visit all its controls. */
async function expectFocusTrap(page: Page, panel: Locator): Promise<void> {
  const count = await panel.locator(INTERACTIVE).count();
  expect(count).toBeGreaterThan(1);
  for (const key of ["Tab", "Shift+Tab"]) {
    const visited = new Set<string>();
    for (let press = 0; press < count + 1; press += 1) {
      await page.keyboard.press(key);
      await expect(panel.locator(":focus")).toHaveCount(1);
      visited.add(
        await panel
          .locator(":focus")
          .evaluate((element) => element.outerHTML.slice(0, 200)),
      );
    }
    expect(visited.size, `${key} visits every control`).toBe(count);
  }
}

for (const { trigger, role, name, first } of [
  {
    trigger: "Open confirm dialog",
    role: "alertdialog",
    name: "Withdraw from simulation",
    first: "Cancel",
  },
  {
    trigger: "Open form dialog",
    role: "dialog",
    name: "Flag as Blocked",
    first: "Reason",
  },
  {
    trigger: "Open focus-task dialog",
    role: "dialog",
    name: "Knowledge check",
    first: "Cancel",
  },
  {
    trigger: "Open 420 px sheet",
    role: "dialog",
    name: "Project Docs",
    first: "Done",
  },
  {
    trigger: "Open 560 px sheet",
    role: "dialog",
    name: "Project Docs",
    first: "Done",
  },
] as const) {
  test(`${trigger}: traps focus, Escape closes, focus returns`, async ({
    page,
  }) => {
    await button(page, trigger).focus();
    await page.keyboard.press("Enter");
    const panel = page.getByRole(role, { name });
    await expect(panel).toBeVisible();
    const start =
      first === "Reason"
        ? panel.getByLabel(first)
        : panel.getByRole("button", { name: first });
    await expect(start).toBeFocused();
    await expectFocusTrap(page, panel);

    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(button(page, trigger)).toBeFocused();
  });
}

test("Sheet: is 420 or 560 px wide", async ({ page }) => {
  for (const width of [420, 560]) {
    await button(page, `Open ${width} px sheet`).click();
    const box = await page.getByRole("dialog").boundingBox();
    expect(box).toMatchObject({ width, height: 720, x: 1280 - width });
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  }
});

test("Dialog: is 440, 560 or 880 px wide", async ({ page }) => {
  for (const [kind, width] of [
    ["confirm", 440],
    ["form", 560],
    ["focus-task", 880],
  ] as const) {
    await button(page, `Open ${kind} dialog`).click();
    const panel = page.getByRole(kind === "confirm" ? "alertdialog" : "dialog");
    expect((await panel.boundingBox())?.width).toBe(width);
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
  }
});

test("Dialog: Escape does nothing while a task is in progress", async ({
  page,
}) => {
  await button(page, "Open busy dialog").click();
  const panel = page.getByRole("alertdialog", { name: "Publish version" });
  await panel.getByRole("button", { name: "Publish version" }).click();
  await page.keyboard.press("Escape");
  await expect(panel).toBeVisible();
  await panel.getByRole("button", { name: "Stop publishing" }).click();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
});

test("Dialog: a Select inside it opens above it, and Escape closes one at a time", async ({
  page,
}) => {
  await button(page, "Open form dialog").click();
  const panel = page.getByRole("dialog", { name: "Flag as Blocked" });
  await panel.getByLabel("Who can help").focus();
  await page.keyboard.press("Enter");
  const option = page.getByRole("option", { name: "Tech Lead" });
  await expect(option).toBeVisible();
  // A real click fails when the dialog covers the option.
  await option.click({ trial: true });
  await page.keyboard.press("Escape");
  await expect(option).toBeHidden();
  await expect(panel).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
});

test("Table: the header sorts from the keyboard and stays in view", async ({
  page,
}) => {
  const region = paper(page, "table").getByRole("region", {
    name: "Users, comfortable",
  });
  const header = region.getByRole("columnheader", { name: "Name" });
  await expect(header).toHaveAttribute("aria-sort", "ascending");
  await header.getByRole("button").focus();
  await page.keyboard.press("Enter");
  await expect(header).toHaveAttribute("aria-sort", "descending");
  await expect(region.getByRole("row").nth(1)).toContainText("Elif Kaya");

  await region.evaluate((element) => element.scrollTo(0, 80));
  const top = (locator: Locator) =>
    locator.evaluate((element) => element.getBoundingClientRect().top);
  // One pixel for the border of the scroll area.
  expect((await top(header)) - (await top(region))).toBeCloseTo(1, 0);
});
