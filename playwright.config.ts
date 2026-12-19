import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;
const useDevServer = process.env.PW_DEV === "1";

const viewport = { width: 1280, height: 720 };

export default defineConfig({
  testDir: "./tests",
  testMatch: "{e2e,visual,a11y,contract}/**/*.spec.ts",
  outputDir: "./test-results",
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
    baseURL,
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
      use: { ...devices["Desktop Firefox"], viewport, colorScheme: "light" },
    },
    {
      name: "webkit-paper",
      use: { ...devices["Desktop Safari"], viewport, colorScheme: "light" },
    },
  ],
  webServer: {
    command: useDevServer
      ? `pnpm dev -p ${PORT}`
      : `pnpm build && pnpm start -p ${PORT}`,
    url: baseURL,
    timeout: 240_000,
    // Never reuse a server by accident: the default run must test a fresh production build.
    reuseExistingServer: useDevServer,
  },
});
