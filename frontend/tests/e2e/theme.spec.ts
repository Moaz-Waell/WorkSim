import type { Page } from "@playwright/test";

import { expect, test, type Theme } from "../fixtures";

const THEME_KEY = "worksim.theme";
const REDUCE_MOTION_KEY = "worksim.reduce-motion";

interface ThemeProbe {
  atDomContentLoaded?: { className: string; source: string | null };
  transitions: number;
}

declare global {
  interface Window {
    __themeProbe: ThemeProbe;
  }
}

/** Records the theme at DOMContentLoaded and counts view transitions. Call before goto. */
async function installProbe(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const probe: ThemeProbe = { transitions: 0 };
    window.__themeProbe = probe;
    document.addEventListener("DOMContentLoaded", () => {
      const root = document.documentElement;
      probe.atDomContentLoaded = {
        className: root.className,
        source: root.getAttribute("data-theme-source"),
      };
    });
    const original = document.startViewTransition?.bind(document);
    if (original) {
      document.startViewTransition = (...args) => {
        probe.transitions += 1;
        return original(...args);
      };
    }
  });
}

async function store(page: Page, key: string, value: string): Promise<void> {
  // Only on the first load, so that a later reload sees what the app saved.
  await page.addInitScript(
    ([name, initial]) => {
      if (localStorage.getItem(name!) === null) {
        localStorage.setItem(name!, initial!);
      }
    },
    [key, value],
  );
}

const probe = (page: Page) => page.evaluate(() => window.__themeProbe);
const toggle = (page: Page) => page.getByRole("button", { name: /^Theme: / });

/*
 * The server draws the toggle as "Theme: System", and it does nothing until React has
 * hydrated it. The attributes on <html> come from the inline script, so they prove nothing.
 */

/** With "light" stored, the name changes only when the toggle works and knows its theme. */
const lightToggleReady = (page: Page) =>
  expect(toggle(page)).toHaveAccessibleName("Theme: Light");

/** With "system" the name stays the same, but only a hydrated toggle reacts to focus. */
const systemToggleReady = (page: Page) =>
  expect(async () => {
    await toggle(page).blur();
    await toggle(page).focus();
    await expect(page.getByRole("tooltip")).toHaveText("Theme: System", {
      timeout: 500,
    });
  }).toPass();

const OPPOSITE: Record<Theme, Theme> = { light: "dark", dark: "light" };

test.beforeEach(({ page }) => installProbe(page));

for (const stored of ["dark", "light"] as const) {
  test.describe(`stored "${stored}" on an OS set to ${OPPOSITE[stored]}`, () => {
    test.use({ colorScheme: OPPOSITE[stored] });

    test("is applied before DOMContentLoaded", async ({ page }) => {
      await store(page, THEME_KEY, stored);
      await page.goto("/");

      const { atDomContentLoaded } = await probe(page);
      const classes = atDomContentLoaded?.className.split(" ");
      expect(classes).toContain(stored);
      expect(classes).not.toContain(OPPOSITE[stored]);
      expect(atDomContentLoaded?.source).toBe("account");
    });
  });
}

for (const os of ["light", "dark"] as const) {
  test.describe(`no stored choice on an OS set to ${os}`, () => {
    test.use({ colorScheme: os });

    test("uses the OS theme and follows a live change", async ({
      page,
      theme,
    }) => {
      await page.goto("/");
      const { atDomContentLoaded } = await probe(page);
      expect(atDomContentLoaded?.className.split(" ")).toContain(os);
      expect(atDomContentLoaded?.source).toBe("system");
      await expect(toggle(page)).toHaveAccessibleName("Theme: System");

      await page.emulateMedia({ colorScheme: OPPOSITE[os] });
      await expect.poll(() => theme.current()).toBe(OPPOSITE[os]);
      await expect(page.locator("html")).toHaveAttribute(
        "data-theme-source",
        "system",
      );
    });
  });
}

test("the toggle cycles System, Light, Dark and survives a reload", async ({
  page,
  theme,
}) => {
  await page.goto("/");
  await systemToggleReady(page);
  const os = await theme.current();
  const html = page.locator("html");

  const steps = [
    { name: "Theme: Light", theme: "light", source: "account" },
    { name: "Theme: Dark", theme: "dark", source: "account" },
    { name: "Theme: System", theme: os, source: "system" },
  ];
  for (const step of steps) {
    await toggle(page).click();
    await expect(toggle(page)).toHaveAccessibleName(step.name);
    await expect.poll(() => theme.current()).toBe(step.theme);
    await expect(html).toHaveAttribute("data-theme-source", step.source);

    await page.reload();
    await expect(toggle(page)).toHaveAccessibleName(step.name);
    expect(await theme.current()).toBe(step.theme);
    await expect(html).toHaveAttribute("data-theme-source", step.source);
  }
});

test("the tooltip shows the theme on focus and stays open after a change", async ({
  page,
}) => {
  await page.goto("/");
  await systemToggleReady(page);

  await page.keyboard.press("Enter");
  await expect(page.getByRole("tooltip")).toHaveText("Theme: Light");
});

test.describe("switching with motion", () => {
  test.use({ reducedMotion: "no-preference", colorScheme: "light" });

  test("reveals the new theme for 280 ms when the setting matches the system", async ({
    page,
    theme,
  }) => {
    await store(page, THEME_KEY, "light");
    await store(page, REDUCE_MOTION_KEY, "system");
    await page.goto("/");
    await page.evaluate(() => {
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (keyframes, options) {
        document.documentElement.dataset.reveal = JSON.stringify(options);
        return animate.call(this, keyframes, options);
      };
    });

    await lightToggleReady(page);
    await toggle(page).click();
    await expect.poll(() => theme.current()).toBe("dark");
    expect((await probe(page)).transitions).toBe(1);
    await expect(page.locator("html")).toHaveAttribute(
      "data-reveal",
      /"duration":280.*"pseudoElement":"::view-transition-new\(root\)"/,
    );
  });

  test("is instant when the setting is Always reduce", async ({
    page,
    theme,
  }) => {
    await store(page, THEME_KEY, "light");
    await store(page, REDUCE_MOTION_KEY, "always");
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute(
      "data-reduce-motion",
      "always",
    );

    await lightToggleReady(page);
    await toggle(page).click();
    await expect.poll(() => theme.current()).toBe("dark");
    expect((await probe(page)).transitions).toBe(0);
  });

  test("crossfades in a browser without view transitions", async ({
    page,
    theme,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "chromium-paper",
      "The fallback does not depend on the engine.",
    );
    await store(page, THEME_KEY, "light");
    await page.addInitScript(() => {
      // The probe shadows the native method, so both have to go.
      Reflect.deleteProperty(document, "startViewTransition");
      Reflect.deleteProperty(Document.prototype, "startViewTransition");
    });
    await page.goto("/");
    const html = page.locator("html");
    await page.evaluate(() => {
      const root = document.documentElement;
      new MutationObserver(() => {
        if (!root.hasAttribute("data-theme-crossfade")) return;
        root.dataset.fades = document
          .getAnimations()
          .filter((animation) => animation instanceof CSSTransition)
          .map(
            (transition) =>
              `${transition.transitionProperty} ${transition.effect?.getTiming().duration}`,
          )
          .join(", ");
      }).observe(root, { attributeFilter: ["data-theme-crossfade"] });
    });
    expect(await page.evaluate(() => "startViewTransition" in document)).toBe(
      false,
    );

    await lightToggleReady(page);
    await toggle(page).click();
    await expect.poll(() => theme.current()).toBe("dark");
    await expect(html).toHaveAttribute("data-fades", /background-color 280/);
    await expect(html).not.toHaveAttribute("data-theme-crossfade");
    expect((await probe(page)).transitions).toBe(0);
  });
});

test.describe("switching with reducedMotion 'reduce'", () => {
  test.use({ reducedMotion: "reduce" });

  // "off" is a value from before the change; it must not bring motion back.
  for (const setting of ["system", "off"]) {
    test(`is instant with the stored setting "${setting}"`, async ({
      page,
      theme,
    }) => {
      await store(page, THEME_KEY, "light");
      await store(page, REDUCE_MOTION_KEY, setting);
      await page.goto("/");
      await expect(page.locator("html")).toHaveAttribute(
        "data-reduce-motion",
        "system",
      );

      await lightToggleReady(page);
      await toggle(page).click();
      await expect.poll(() => theme.current()).toBe("dark");
      expect((await probe(page)).transitions).toBe(0);
    });
  }
});
