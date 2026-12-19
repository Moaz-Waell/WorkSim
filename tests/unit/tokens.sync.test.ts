import { describe, expect, it } from "vitest";

import {
  parseThemeTokens,
  parseTypeStyles,
  type ThemeName,
} from "@/design/parse-tokens";

import { readText } from "../support/files";

const tokensCss = readText("src/styles/tokens.css");
const themes = parseThemeTokens(tokensCss);
const design = readText("DESIGN.md");
const plan = readText("docs/spec/UI_FRONTEND_PLAN.md");

const valueOf = (theme: ThemeName, name: string) =>
  themes[theme].find((token) => token.name === name);

/** The token rows of the core colour table: [names, Paper cell, Night cell]. */
function coreRows(markdown: string) {
  return markdown
    .split("\n")
    .filter((line) => /^\| `--[\w-]+`/.test(line) && line.includes("oklch(0."))
    .map((line) => line.split("|").map((cell) => cell.trim()))
    .filter((cells) => cells.length === 6)
    .map(([, names = "", , paper = "", night = ""]) => ({
      names: [...names.matchAll(/`--([\w-]+)`/g)].map((match) => match[1]!),
      light: paper.match(/oklch\([^)]*\)/g) ?? [],
      dark: night.match(/oklch\([^)]*\)/g) ?? [],
    }));
}

const numbers = (value = "") => (value.match(/[\d.]+/g) ?? []).map(Number);

describe.each([
  ["the plan §2.2.1", plan],
  ["DESIGN.md", design],
])("tokens.css and %s", (_, markdown) => {
  const rows = coreRows(markdown);

  it("finds every row of the table", () => {
    expect(rows.flatMap(({ names }) => names)).toHaveLength(28);
  });

  it.each<ThemeName>(["light", "dark"])("agree on every %s value", (theme) => {
    for (const row of rows) {
      const actual = row.names.map((n) => numbers(valueOf(theme, n)?.value));
      expect(actual, row.names.join(", ")).toEqual(row[theme].map(numbers));
    }
  });

  it("agree on the role tints and glyphs", () => {
    const hexes = markdown
      .split("\n")
      .filter((line) => /\*\*.+\*\* h\d+/.test(line))
      .flatMap((line) => line.match(/#[0-9A-F]{6}/g) ?? []);
    expect(hexes).toHaveLength(28);
    const inCss = new Set(
      [...themes.light, ...themes.dark]
        .filter(({ name }) => name.startsWith("role-"))
        .map(({ hex }) => hex),
    );
    expect([...inCss].toSorted()).toEqual(hexes.toSorted());
  });
});

describe("DESIGN.md frontmatter", () => {
  it("lists colours with the values of tokens.css", () => {
    const frontmatter = design.split("---")[1] ?? "";
    const colours = [
      ...frontmatter.matchAll(/^ {2}([\w-]+): "(#[0-9A-F]{6}|oklch\(.+\))"$/gm),
    ];
    expect(colours.length).toBeGreaterThan(50);
    for (const [, key = "", value = ""] of colours) {
      const night = key.endsWith("-night");
      const token = valueOf(
        night ? "dark" : "light",
        key.replace("-night", ""),
      );
      expect([token?.hex, token?.value], key).toContain(value);
    }
  });
});

describe("DESIGN.md type scale", () => {
  it("lists every type style with the values of typography.css", () => {
    const entries = [
      ...(design.split("---")[1] ?? "").matchAll(
        /^ {2}([\w-]+):\n {4}fontFamily: .+\n {4}fontSize: "(.+)"\n {4}fontWeight: (\d+)\n {4}lineHeight: "(.+)"$/gm,
      ),
    ].map(([, name, size, weight, height]) => [name, size, weight, height]);
    const styles = parseTypeStyles(readText("src/styles/typography.css"));
    expect(entries).toEqual(
      styles.map(({ name, declarations: d }) => [
        name,
        d["font-size"],
        d["font-weight"],
        d["line-height"],
      ]),
    );
  });
});

describe("Tailwind mapping", () => {
  it("exposes every colour token as a utility colour", () => {
    const colours = themes.light
      .map(({ name }) => name)
      .filter((name) => !name.startsWith("elev-"));
    const unmapped = colours.filter(
      (name) => !tokensCss.includes(`--color-${name}: var(--${name});`),
    );
    expect(unmapped).toEqual([]);
  });

  it("drops the default Tailwind palette", () => {
    expect(tokensCss).toContain("--color-*: initial;");
  });
});

describe("type scale (plan §2.3)", () => {
  const D = "var(--font-archivo)";
  const S = "var(--font-atkinson-next)";
  const M = "var(--font-atkinson-mono)";
  const expected: Record<string, (string | undefined)[]> = {
    "display-2xl": [D, "clamp(44px, 6vw, 72px)", "1.02", "720", "125%"],
    "display-xl": [D, "48px", "52px", "700", "122%"],
    "display-lg": [D, "36px", "40px", "680", "118%"],
    "heading-xl": [D, "28px", "34px", "660", "112%"],
    "heading-lg": [D, "22px", "28px", "640", "110%"],
    "heading-md": [S, "18px", "24px", "700", undefined],
    "heading-sm": [S, "15px", "20px", "700", undefined],
    "body-lg": [S, "16px", "24px", "400", undefined],
    body: [S, "14px", "20px", "400", undefined],
    "body-strong": [S, "14px", "20px", "650", undefined],
    label: [D, "12px", "16px", "640", "118%"],
    mono: [M, "13px", "20px", "400", undefined],
    "mono-sm": [M, "12px", "16px", "500", undefined],
    "numeral-xl": [D, "40px", "44px", "700", "112%"],
  };
  const styles = parseTypeStyles(readText("src/styles/typography.css"));

  it("has one utility per token, with the planned values", () => {
    const actual = Object.fromEntries(
      styles.map(({ name, declarations: d }) => [
        name,
        [
          d["font-family"],
          d["font-size"],
          d["line-height"],
          d["font-weight"],
          d["font-stretch"],
        ],
      ]),
    );
    expect(actual).toEqual(expected);
  });

  it("sets labels in tracked capitals and numerals in tabular figures", () => {
    const byName = (name: string) =>
      styles.find((style) => style.name === name)?.declarations;
    expect(byName("label")).toMatchObject({
      "text-transform": "uppercase",
      "letter-spacing": "0.08em",
    });
    expect(byName("numeral-xl")).toMatchObject({
      "font-variant-numeric": "tabular-nums",
    });
  });
});
