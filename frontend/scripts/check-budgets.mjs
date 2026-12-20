/**
 * Builds the app for the real backend (`NEXT_PUBLIC_API_MODE=http`) and checks the first-load
 * JavaScript of each route against plan §4.6. `pnpm verify` runs it at its end, when the mock
 * builds of Playwright exist; they are shown for comparison. KB is 1024 bytes, gzip.
 *
 * Next.js writes the script files of every route to `diagnostics/route-bundle-stats.json`.
 * They are the files that the page cannot start without. Files that come later (a tooltip, a
 * dialog, the mock engine, the 3D scene) are not in that list; `tests/e2e/bundles.spec.ts`
 * watches those.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const BUDGETS = [
  { name: "landing", route: "/", limit: 220 },
  { name: "dashboard", route: "/dashboard", limit: 200 },
  { name: "workspace", route: "/w/[enrollmentId]", limit: 300 },
  {
    name: "public portfolio",
    route: "/portfolio/[slug]/[tab]",
    limit: 160,
    // The route comes in P9.2. Until then, the shell it will use. Only the dev-tools build
    // has it; it asks for no data, so the API mode makes no difference.
    standIn: "/dev/shells/public",
  },
];

const root = path.resolve(import.meta.dirname, "..");

function build() {
  const { status } = spawnSync("pnpm build", {
    cwd: root,
    shell: true,
    stdio: ["ignore", "ignore", "inherit"],
    env: {
      ...process.env,
      NEXT_PUBLIC_API_MODE: "http",
      NEXT_PUBLIC_DEV_TOOLS: "0",
      WORKSIM_BUILD_VARIANT: "http",
    },
  });
  if (status !== 0) throw new Error("The http build failed.");
}

function readStats(folder) {
  const file = path.join(root, folder, "diagnostics/route-bundle-stats.json");
  if (!existsSync(file)) return undefined;
  return new Map(
    JSON.parse(readFileSync(file, "utf8")).map((entry) => [
      entry.route,
      entry.firstLoadChunkPaths,
    ]),
  );
}

const gzipSizes = new Map();

function sizeOf(chunks) {
  if (!chunks?.length) return undefined;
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

const show = (size) => (size === undefined ? "–" : size.toFixed(1)).padStart(7);

/** The demo data and its engine belong to mock builds only (FE-R1). */
function hasMockEngine(folder) {
  const chunks = path.join(root, folder, "static/chunks");
  return readdirSync(chunks)
    .filter((file) => file.endsWith(".js"))
    .some((file) =>
      readFileSync(path.join(chunks, file), "utf8").includes("worksim-mock-v"),
    );
}

build();
const http = readStats(".next-http");
const mock = readStats(".next");
const devTools = readStats(".next-devtools");
let failed = false;

console.log("First load, KB gzip       http   mock  budget");
for (const { name, route, limit, standIn } of BUDGETS) {
  const real = http.has(route) || !standIn;
  const size = sizeOf(real ? http.get(route) : devTools?.get(standIn));
  const compared = sizeOf(real ? mock?.get(route) : devTools?.get(standIn));
  const ok = size !== undefined && size <= limit;
  if (!ok) failed = true;
  console.log(
    `${ok ? "✔" : "✘"} ${name.padEnd(20)}${show(size)}${show(compared)}${String(limit).padStart(8)}  ${real ? route : `${standIn} for ${route}`}`,
  );
}

if (process.argv.includes("--all")) {
  console.log("\nEvery route");
  for (const [route, chunks] of http) {
    console.log(
      `  ${show(sizeOf(chunks))}${show(sizeOf(mock?.get(route)))}  ${route}`,
    );
  }
}

if (hasMockEngine(".next-http")) {
  console.error("✘ The http build contains the mock engine.");
  failed = true;
}

if (failed) {
  console.error(
    "\nOver budget, or something is missing or should not be there (plan §4.6).",
  );
  process.exitCode = 1;
}
