import { readFileSync } from "node:fs";
import path from "node:path";

/** The frontend package (frontend/): src/, tests/, configs. */
const ROOT = path.resolve(import.meta.dirname, "../..");
/** The repository root: docs/spec/ lives there since the monorepo move (H-01). */
const REPO_ROOT = path.resolve(ROOT, "..");

export function fromRoot(...segments: string[]): string {
  return path.join(ROOT, ...segments);
}

/** Files kept at the repository root since H-01: the specs and the Impeccable context. */
const AT_REPO_ROOT = /^(docs\/|DESIGN\.md$|PRODUCT\.md$)/;

/** Repo-root files (above) are read from the repository root, everything else from frontend/. */
export function readText(...segments: string[]): string {
  const base = AT_REPO_ROOT.test(segments[0] ?? "") ? REPO_ROOT : ROOT;
  return readFileSync(path.join(base, ...segments), "utf8");
}
