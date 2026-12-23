import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

import type {} from "../src/lib/api/adapters/mock/dev-hook";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const BLOCKING_IMPACTS = ["critical", "serious"];

export type Theme = "light" | "dark";
export type Role = "learner" | "admin" | "proctor";

interface A11yOptions {
  /** Limit the scan to these CSS selectors. */
  include?: string[];
  /** Leave these CSS selectors out of the scan. */
  exclude?: string[];
}

interface ClockHelper {
  /** Must be called before any other clock method, and before the page loads. */
  install(time?: Date | string | number): Promise<void>;
  setFixedTime(time: Date | string | number): Promise<void>;
  /** Advance by milliseconds, or by a "mm:ss" / "hh:mm:ss" string, firing due timers. */
  runFor(ticks: number | string): Promise<void>;
}

interface MockHelper {
  /**
   * Puts the mock engine back to a seed and reloads the page. The page has to be one of the
   * dev-tools build that asks the API for something: production has no hook (FE-R7).
   */
  reset(seedId: string): Promise<void>;
  /** Changes the session of the mock. Leaves the page on /forbidden; go on from there. */
  signInAs(role: Role): Promise<void>;
  signOut(): Promise<void>;
}

interface ThemeHelper {
  /** The theme class on <html>, or null while no theme is applied. */
  current(): Promise<Theme | null>;
}

interface WorkSimFixtures {
  /** Browser errors that a test causes on purpose. Everything else still fails it. */
  allowedErrors: RegExp | undefined;
  consoleGuard: void;
  clock: ClockHelper;
  mock: MockHelper;
  theme: ThemeHelper;
}

/**
 * Waits until every finite animation and transition on the page has finished
 * (at most `timeoutMs`). axe measures colours as they are painted, so text inside
 * a panel or toast that is still fading in reads as low contrast (FU-032).
 * Endless animations (spinners) are skipped; reduced motion keeps them static.
 */
export async function settleAnimations(
  page: Page,
  timeoutMs = 2000,
): Promise<void> {
  await page.evaluate(async (timeout) => {
    const running = document.getAnimations().filter((animation) => {
      const timing = animation.effect?.getComputedTiming();
      return (
        animation.playState === "running" && timing?.iterations !== Infinity
      );
    });
    await Promise.race([
      Promise.all(
        running.map((animation) => animation.finished.catch(() => undefined)),
      ),
      new Promise((resolve) => setTimeout(resolve, timeout)),
    ]);
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  }, timeoutMs);
}

/** Fail on any critical or serious WCAG 2.1 A/AA violation (NFR-21). */
export async function expectNoA11yViolations(
  page: Page,
  options: A11yOptions = {},
): Promise<void> {
  await settleAnimations(page);
  const builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  for (const selector of options.include ?? []) builder.include(selector);
  for (const selector of options.exclude ?? []) builder.exclude(selector);

  const { violations } = await builder.analyze();
  const blocking = violations
    .filter(({ impact }) => BLOCKING_IMPACTS.includes(impact ?? ""))
    .map(({ id, impact, help, nodes }) => ({
      id,
      impact,
      help,
      targets: nodes.map((node) => node.target.join(" ")),
    }));

  expect(blocking, "critical or serious axe violations").toEqual([]);
}

export const test = base.extend<WorkSimFixtures>({
  allowedErrors: [undefined, { option: true }],

  consoleGuard: [
    async ({ allowedErrors, context }, provide) => {
      const problems: string[] = [];

      context.on("console", (message) => {
        if (message.type() === "error") {
          problems.push(`console.error: ${message.text()}`);
        }
      });
      // "weberror" covers uncaught exceptions and unhandled rejections in every page.
      context.on("weberror", (webError) => {
        problems.push(`pageerror: ${webError.error().message}`);
      });
      context.on("requestfailed", (request) => {
        const reason = request.failure()?.errorText ?? "unknown";
        // Navigating away cancels in-flight requests; that is not a failure.
        const cancelled = /ERR_ABORTED|NS_BINDING_ABORTED|cancelled/i;
        if (isNextAsset(request.url()) && !cancelled.test(reason)) {
          problems.push(`request failed: ${request.url()} (${reason})`);
        }
      });
      context.on("response", (response) => {
        if (isNextAsset(response.url()) && response.status() >= 400) {
          problems.push(`HTTP ${response.status()}: ${response.url()}`);
        }
      });

      await provide();

      const unexpected = problems.filter(
        (problem) => !allowedErrors?.test(problem),
      );
      expect(unexpected, "browser errors during the test").toEqual([]);
    },
    { auto: true },
  ],

  clock: async ({ page }, provide) => {
    await provide({
      install: (time) =>
        page.clock.install(time === undefined ? undefined : { time }),
      setFixedTime: (time) => page.clock.setFixedTime(time),
      runFor: (ticks) => page.clock.runFor(ticks),
    });
  },

  mock: async ({ page }, provide) => {
    await provide({
      reset: async (seedId) => {
        await page.waitForFunction(() => Boolean(window.__WORKSIM_MOCK__));
        await page.evaluate((id) => window.__WORKSIM_MOCK__!.reset(id), seedId);
        await page.reload();
      },
      signInAs: (role) => setSession(page, role),
      signOut: () => setSession(page, null),
    });
  },

  theme: async ({ page }, provide) => {
    await provide({
      current: () =>
        page.evaluate(() => {
          const { classList } = document.documentElement;
          if (classList.contains("dark")) return "dark";
          if (classList.contains("light")) return "light";
          return null;
        }),
    });
  },
});

export { expect };

/** /forbidden asks who is signed in, which loads the mock, and is open to everyone. */
async function setSession(page: Page, role: Role | null): Promise<void> {
  await page.goto("/forbidden");
  // The link comes with the answer, so no request is left that could take a later fault.
  await page.getByRole("link", { name: /^Go to / }).waitFor();
  await page.evaluate((next) => {
    const hook = window.__WORKSIM_MOCK__!;
    return next ? hook.signInAs(next) : hook.signOut();
  }, role);
}

function isNextAsset(url: string): boolean {
  return new URL(url).pathname.startsWith("/_next");
}
