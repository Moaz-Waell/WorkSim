import { readdirSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { fromRoot, readText } from "../support/files";

/** WS-SLOP-09. CSS properties such as `white-space` are not colours. */
const PURE_COLOUR =
  /#(?:0{3}[0-9a-f]?|0{6}(?:[0-9a-f]{2})?|f{3}[0-9a-f]?|f{6}(?:[0-9a-f]{2})?)\b|\b(?:black|white)\b(?!-space)|oklch\(\s*[01](?:\.0+)?\s+0\s+0\s*\)/gi;

const find = (text: string) => text.match(PURE_COLOUR) ?? [];

/** Drawings take every colour from the tokens or from the text (§2.6, §2.8). */
const ANY_LITERAL =
  /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\b(?:oklch|oklab|lch|lab|rgba?|hsla?|hwb|color)\(|\b(?:fill|stroke|color|stopColor)=(?:"(?!none"|currentColor"|var\(--)[^"]*"|\{"[^"]*"\})/gi;

const DRAWINGS = ["glyphs", "drafting", "illustrations"];

describe("colour literals in drawings", () => {
  const literals = (text: string) => text.match(ANY_LITERAL) ?? [];

  it.each([
    'fill="#E26B1B"',
    "color: oklch(0.66 0.17 48)",
    "rgb(1 2 3)",
    'stroke="orange"',
    'fill={"red"}',
  ])("the check catches %s", (sample) => {
    expect(literals(sample).length).toBeGreaterThan(0);
  });

  it.each([
    'fill="none"',
    'stroke="currentColor"',
    'fill="var(--signal)"',
    "fill={`url(#${id})`}",
  ])("the check allows %s", (sample) => {
    expect(literals(sample)).toEqual([]);
  });

  it.each(DRAWINGS)("src/design/%s has none", (folder) => {
    const files = readdirSync(fromRoot("src/design", folder)).filter((file) =>
      file.endsWith(".tsx"),
    );
    expect(files.length).toBeGreaterThan(3);
    const offenders = files.flatMap((file) =>
      literals(readText("src/design", folder, file)).map(
        (literal) => `${file}: ${literal}`,
      ),
    );
    expect(offenders).toEqual([]);
  });
});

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
