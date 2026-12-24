import { defineConfig, devices } from "@playwright/test";

import {
  APP_PORT,
  APP_URL,
  DEV_TOOLS_PORT,
  DEV_TOOLS_URL,
} from "./tests/servers";

const useDevServer = process.env.PW_DEV === "1";

const viewport = { width: 1280, height: 720 };

/*
 * The browsers of the official Docker image, started by scripts/visual.mjs. The visual
 * projects exist only with them, so no other computer can write or fail a baseline (FU-012).
 */
const visualServer = process.env.WORKSIM_VISUAL_SERVER;
const inDocker = visualServer && {
  testMatch: "visual/**/*.spec.ts",
  testIgnore: [],
};
const connectOptions = {
  wsEndpoint: visualServer ?? "",
  // The container reaches the servers of this computer as "localhost".
  exposeNetwork: "<loopback>",
};

const serve = (port: number) =>
  useDevServer ? `pnpm dev -p ${port}` : `pnpm build && pnpm start -p ${port}`;

export default defineConfig({
  testDir: "./tests",
  testMatch: "{e2e,a11y,contract}/**/*.spec.ts",
  outputDir: "./test-results",
  snapshotPathTemplate:
    "{testDir}/visual/__screenshots__/{arg}-{projectName}{ext}",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  // With the default (half of the cores), tests on a 16-thread laptop became so slow that some
  // reached their time limit, and the run was not faster (FU-033). CI keeps the default.
  workers: process.env.CI ? undefined : "25%",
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
      use: {
        ...devices["Desktop Firefox"],
        viewport,
        colorScheme: "light",
        // On Linux without a GPU, Firefox has WebGL2 only with a window. CI gives it a virtual
        // display (.github/workflows/ci.yml).
        headless: !process.env.CI,
      },
    },
    {
      name: "webkit-paper",
      use: { ...devices["Desktop Safari"], viewport, colorScheme: "light" },
    },
    ...(inDocker
      ? (["light", "dark"] as const).map((colorScheme) => ({
          name: colorScheme === "light" ? "visual-paper" : "visual-night",
          ...inDocker,
          use: {
            ...devices["Desktop Chrome"],
            viewport,
            colorScheme,
            connectOptions,
          },
        }))
      : []),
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
        WORKSIM_BUILD_VARIANT: "devtools",
      },
      timeout: 240_000,
      reuseExistingServer: useDevServer,
    },
  ],
});
