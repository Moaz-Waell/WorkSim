/**
 * Runs Playwright with the browsers of the official Docker image, so that the visual
 * baselines look the same on every computer (FU-012). It is the only way to write them.
 *
 *   node scripts/visual.mjs            compares with the baselines
 *   node scripts/visual.mjs --update   writes the baselines
 *   node scripts/visual.mjs --all      compares, and runs every other spec as well
 *
 * Anything else goes to Playwright, for example `-g landing`. Only the browsers are in the
 * container. The tests and the builds they open stay here; Playwright passes `localhost`
 * on. The server in the container is our own installed copy of playwright-core, so the
 * lockfile covers it and nothing is downloaded.
 */
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const PORT = 3102;
const WAIT_SECONDS = 30;

const args = process.argv.slice(2);
const take = (flag) => {
  const index = args.indexOf(flag);
  if (index >= 0) args.splice(index, 1);
  return index >= 0;
};
const update = take("--update");
const all = take("--all");

/** pnpm keeps each package next to its own dependencies, so this goes from one to the next. */
function packageFolder(name, from) {
  const manifest = createRequire(path.join(from, "package.json")).resolve(
    `${name}/package.json`,
  );
  return path.dirname(realpathSync(manifest));
}
const runner = packageFolder("@playwright/test", root);
const core = packageFolder(
  "playwright-core",
  packageFolder("playwright", runner),
);
const { version } = createRequire(import.meta.url)(
  path.join(runner, "package.json"),
);
const image = `mcr.microsoft.com/playwright:v${version}-noble`;

const docker = (...command) =>
  spawnSync("docker", command, { encoding: "utf8", windowsHide: true });

function fail(message) {
  console.error(`\n✘ ${message}\n`);
  process.exit(1);
}

if (docker("version").status !== 0) {
  fail(
    "Docker does not answer. Start Docker Desktop: the visual baselines exist for the Playwright image only (README.md).",
  );
}
if (docker("image", "inspect", image).status !== 0) {
  console.log(
    `Getting ${image}. This happens once for each Playwright version.`,
  );
  const pull = spawnSync("docker", ["pull", image], { stdio: "inherit" });
  if (pull.status !== 0) fail(`Could not get ${image}.`);
}

const started = docker(
  "run",
  "--detach",
  "--rm",
  "--init",
  "--ipc=host",
  "--user=pwuser",
  "--workdir=/home/pwuser",
  `--publish=127.0.0.1:${PORT}:${PORT}`,
  `--mount=type=bind,source=${core},target=/playwright-core,readonly`,
  image,
  "node",
  "/playwright-core/cli.js",
  "run-server",
  `--port=${PORT}`,
  "--host=0.0.0.0",
);
if (started.status !== 0)
  fail(`The container did not start: ${started.stderr}`);
const container = started.stdout.trim();

/** Docker opens the port before the server is there, so its own message counts. */
async function listening() {
  for (let second = 0; second < WAIT_SECONDS; second += 1) {
    const { stdout, stderr } = docker("logs", container);
    if (/Listening on ws:/.test(stdout + stderr)) return true;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return false;
}

let status = 1;
try {
  if (await listening()) {
    const run = spawnSync(
      process.execPath,
      [
        path.join(runner, "cli.js"),
        "test",
        ...(all ? [] : ["--project=visual-*"]),
        ...(update ? ["--update-snapshots"] : []),
        ...args,
      ],
      {
        cwd: root,
        stdio: "inherit",
        env: {
          ...process.env,
          WORKSIM_VISUAL_SERVER: `ws://127.0.0.1:${PORT}/`,
        },
      },
    );
    status = run.status ?? 1;
  } else {
    console.error(docker("logs", container).stderr);
    console.error("✘ The browser server in the container does not answer.");
  }
} finally {
  docker("stop", "--time=2", container);
}
process.exitCode = status;
