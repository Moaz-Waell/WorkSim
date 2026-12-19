/**
 * Checks the first-load JavaScript of each route against plan §4.6. Run it after the builds:
 * `pnpm verify` does so at its end. KB is 1024 bytes, gzip, as in FU-022.
 *
 * Next.js writes the script files of every route to `diagnostics/route-bundle-stats.json`.
 * They are the files that the page cannot start without. Files that come later (a tooltip, a
 * dialog, the mock engine, the 3D scene) are not in that list; `tests/e2e/bundles.spec.ts`
 * watches those.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const BUDGETS = [
  { name: "landing", route: "/", limit: 220 },
  { name: "dashboard", route: "/dashboard", limit: 170 },
  { name: "workspace", route: "/w/[enrollmentId]", limit: 300 },
  {
    name: "public portfolio",
    route: "/portfolio/[slug]/[tab]",
    limit: 140,
    // The route comes in P9.2. Until then, the shell it will use.
    standIn: "/dev/shells/public",
  },
];

/** The production build, and the same code with the dev-only pages. */
const PRODUCTION = ".next";
const DEV_TOOLS = ".next-devtools";

const root = path.resolve(import.meta.dirname, "..");

function readStats(folder) {
  const file = path.join(root, folder, "diagnostics/route-bundle-stats.json");
  if (!existsSync(file)) {
    throw new Error(`${folder} has no build statistics. Build the app first.`);
  }
  return new Map(
    JSON.parse(readFileSync(file, "utf8")).map((entry) => [
      entry.route,
      entry.firstLoadChunkPaths,
    ]),
  );
}

const gzipSizes = new Map();

function sizeOf(chunks) {
  let total = 0;
  for (const chunk of chunks) {
    if (!gzipSizes.has(chunk)) {
      const size = gzipSync(readFileSync(path.join(root, chunk))).length;
      gzipSizes.set(chunk, size);
    }
    total += gzipSizes.get(chunk);
  }
  return total / 1024;
}

const production = readStats(PRODUCTION);
let failed = false;

for (const { name, route, limit, standIn } of BUDGETS) {
  let chunks = production.get(route);
  let shown = route;
  if (!chunks && standIn) {
    chunks = readStats(DEV_TOOLS).get(standIn);
    shown = `${standIn} for ${route}`;
  }
  if (!chunks?.length) {
    console.error(`✘ ${name}: the build has no ${route}`);
    failed = true;
    continue;
  }
  const size = sizeOf(chunks);
  const ok = size <= limit;
  if (!ok) failed = true;
  console.log(
    `${ok ? "✔" : "✘"} ${name.padEnd(17)}${size.toFixed(1).padStart(6)} of ${limit} KB  ${shown}`,
  );
}

if (process.argv.includes("--all")) {
  console.log("\nEvery route of the production build:");
  for (const [route, chunks] of production) {
    console.log(`  ${sizeOf(chunks).toFixed(1).padStart(6)} KB  ${route}`);
  }
}

if (failed) {
  console.error("\nOver budget, or a route is missing (plan §4.6).");
  process.exitCode = 1;
}
