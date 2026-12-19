import { readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");

export function fromRoot(...segments: string[]): string {
  return path.join(ROOT, ...segments);
}

export function readText(...segments: string[]): string {
  return readFileSync(fromRoot(...segments), "utf8");
}
