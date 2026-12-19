import { defineConfig, devices } from "@playwright/test";

import {
  APP_PORT,
  APP_URL,
  DEV_TOOLS_PORT,
  DEV_TOOLS_URL,
} from "./tests/servers";

const useDevServer = process.env.PW_DEV === "1";

const viewport = { width: 1280, height: 720 };
// Snapshot baselines exist for Chromium only.
const noVisual = { testIgnore: "visual/**" };

const serve = (port: number) =>
  useDevServer ? `pnpm dev -p ${port}` : `pnpm build && pnpm start -p ${port}`;

export default defineConfig({
  testDir: "./tests",
  testMatch: "{e2e,visual,a11y,contract}/**/*.spec.ts",
  outputDir: "./test-results",
  snapshotPathTemplate:
    "{testDir}/visual/__screenshots__/{arg}-{projectName}-{platform}{ext}",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [
    ["list"],
    ["html", { open: "never" }],
    ["json", { outputFile: "tests/results/summary.json" }],
  ],
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.01 },
  },
  use: {
    baseURL: APP_URL,
    // Deterministic rendering for snapshots (plan §2.7.3). Motion-on specs opt out with test.use().
    reducedMotion: "reduce",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium-paper",
      use: { ...devices["Desktop Chrome"], viewport, colorScheme: "light" },
    },
    {
      name: "chromium-night",
      use: { ...devices["Desktop Chrome"], viewport, colorScheme: "dark" },
    },
    {
      name: "firefox-paper",
      ...noVisual,
      use: { ...devices["Desktop Firefox"], viewport, colorScheme: "light" },
    },
    {
      name: "webkit-paper",
      ...noVisual,
      use: { ...devices["Desktop Safari"], viewport, colorScheme: "light" },
    },
  ],
  // Started one after the other, so the two builds never overlap.
  webServer: [
    {
      command: serve(APP_PORT),
      url: APP_URL,
      env: { NEXT_PUBLIC_DEV_TOOLS: "0" },
      timeout: 240_000,
      // Never reuse a server by accident: the default run must test a fresh production build.
      reuseExistingServer: useDevServer,
    },
    {
      command: serve(DEV_TOOLS_PORT),
      url: DEV_TOOLS_URL,
      env: {
        NEXT_PUBLIC_DEV_TOOLS: "1",
        WORKSIM_SEPARATE_DEV_TOOLS_BUILD: "1",
      },
      timeout: 240_000,
      reuseExistingServer: useDevServer,
    },
  ],
});
