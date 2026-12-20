import { readdirSync } from "node:fs";

import { extendTailwindMerge, getDefaultConfig } from "tailwind-merge";
import { expect, it } from "vitest";

import { mergeClasses } from "@/lib/class-groups";

import { fromRoot, readText } from "../support/files";

/** The complete table, with the names that src/styles adds to Tailwind. */
const full = extendTailwindMerge<"type">({
  cacheSize: 0,
  extend: {
    theme: {
      radius: ["pill"],
      shadow: ["elev-1", "elev-2", "elev-3", "elev-drag"],
    },
    classGroups: { type: [{ type: [() => true] }] },
  },
});

/** The full table replaces a utility by another one of its group; text stays as it is. */
const PROBES = ["sr-only", "block", "type-body", "truncate", "border-0"].concat(
  Object.values(getDefaultConfig().classGroups)
    .flat(2)
    .flatMap((entry) =>
      typeof entry === "object"
        ? Object.keys(entry).map((name) => `${name}-[0px]`)
        : [],
    ),
);
const isUtility = (word: string) =>
  PROBES.some((probe) => probe !== word && full(`${word} ${probe}`) === probe);

/** Every word of a string in src that is a utility to one of the two tables. */
function usedUtilities(): string[] {
  const words = new Set<string>();
  for (const file of readdirSync(fromRoot("src"), {
    recursive: true,
    encoding: "utf8",
  })) {
    if (!/\.tsx?$/.test(file) || file.endsWith("class-groups.ts")) continue;
    for (const [, text = ""] of readText("src", file).matchAll(
      /["'`]([^"'`\n]+)["'`]/g,
    )) {
      for (const word of text.split(/\s+/)) {
        // Variants do not change the group, so they are cut off.
        const utility = word.split(/:(?![^[(]*[\])])/).at(-1)!;
        if (/^-?[a-z][a-z0-9]*(?:-|$)/.test(utility) && isUtility(utility)) {
          words.add(utility);
        }
      }
    }
  }
  return [...words];
}

it("merges every pair of utilities in src like the full tailwind-merge", () => {
  const utilities = usedUtilities();
  expect(utilities).toContain("rounded-pill");
  expect(utilities.length).toBeGreaterThan(250);

  const differences: string[] = [];
  for (const first of utilities) {
    for (const second of utilities) {
      if (first === second) continue;
      const pair = `${first} ${second}`;
      const expected = full(pair);
      if (mergeClasses(pair) !== expected) {
        differences.push(`${pair} → ${expected}`);
      }
    }
  }
  expect(differences.slice(0, 40)).toEqual([]);
}, 120_000);
