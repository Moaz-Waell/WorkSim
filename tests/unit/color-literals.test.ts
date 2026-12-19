import { readdirSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { fromRoot, readText } from "../support/files";

/** WS-SLOP-09. CSS properties such as `white-space` are not colours. */
const PURE_COLOUR =
  /#(?:0{3}[0-9a-f]?|0{6}(?:[0-9a-f]{2})?|f{3}[0-9a-f]?|f{6}(?:[0-9a-f]{2})?)\b|\b(?:black|white)\b(?!-space)|oklch\(\s*[01](?:\.0+)?\s+0\s+0\s*\)/gi;

const find = (text: string) => text.match(PURE_COLOUR) ?? [];

describe("pure black and white", () => {
  it.each([
    "#000",
    "#FFF",
    "#ffffff",
    "#00000080",
    "bg-white",
    "color: black;",
    "oklch(1 0 0)",
  ])("the check catches %s", (sample) => {
    expect(find(sample)).toHaveLength(1);
  });

  it.each(["white-space: nowrap", "whitespace-nowrap", "#FDFEFF", "#0C1219"])(
    "the check allows %s",
    (sample) => {
      expect(find(sample)).toEqual([]);
    },
  );

  it("never appear in src/", () => {
    const files = readdirSync(fromRoot("src"), { recursive: true })
      .map(String)
      .filter((file) => /\.(?:css|[cm]?[jt]sx?|svg)$/.test(file));
    expect(files.length).toBeGreaterThan(5);
    const offenders = files.flatMap((file) =>
      find(readText("src", file)).map((literal) => `${file}: ${literal}`),
    );
    expect(offenders).toEqual([]);
  });
});
