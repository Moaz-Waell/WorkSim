import { describe, expect, it } from "vitest";

import { parseThemeTokens, type ThemeName } from "@/design/parse-tokens";

import {
  contrast,
  mixOklch,
  oklchToRgb,
  rgbToHex,
  type Rgb,
} from "../support/color";
import { readText } from "../support/files";

const themes = parseThemeTokens(readText("src/styles/tokens.css"));

const MIX =
  /^color-mix\(in oklch, var\(--([\w-]+)\) (\d+)%, var\(--([\w-]+)\)\)$/;

/** The opaque oklch() value of a token, through aliases and mixes. */
function resolve(theme: ThemeName, name: string): string {
  const token = themes[theme].find((entry) => entry.name === name);
  if (!token) throw new Error(`--${name} is missing in the ${theme} theme`);
  const alias = /^var\(--([\w-]+)\)$/.exec(token.value)?.[1];
  if (alias) return resolve(theme, alias);
  const [, first, share, second] = MIX.exec(token.value) ?? [];
  return first && second
    ? mixOklch(
        resolve(theme, first),
        Number(share) / 100,
        resolve(theme, second),
      )
    : token.value;
}

const rgbOf = (theme: ThemeName, name: string): Rgb =>
  oklchToRgb(resolve(theme, name));

type Pair = [foreground: string, background: string, minimum: number];

/** Plan §2.2.3, row by row. */
const PLAN_PAIRS: Pair[] = [
  ["ink", "canvas", 4.5],
  ["ink", "surface-raised", 4.5],
  ["ink", "surface", 4.5],
  ["ink", "surface-sunken", 4.5],
  ["ink-muted", "canvas", 4.5],
  ["ink-muted", "surface", 4.5],
  ["ink-muted", "surface-sunken", 4.5],
  ["ink-subtle", "surface", 3],
  ["line-input", "surface", 3],
  ["primary-fg", "primary", 4.5],
  ["primary-fg", "primary-hover", 4.5],
  ["primary", "surface", 4.5],
  ["success", "surface", 4.5],
  ["warning", "surface", 4.5],
  ["danger", "surface", 4.5],
  ["dusk", "surface", 4.5],
  ["success", "success-soft", 4.5],
  ["warning", "warning-soft", 4.5],
  ["danger", "danger-soft", 4.5],
  ["dusk", "dusk-soft", 4.5],
  ["signal", "surface", 3],
  ["focus", "surface", 3],
  ["focus", "canvas", 3],
];

const EXTRA_PAIRS: Pair[] = [
  // The label of a danger button, at rest and hovered or pressed.
  ["primary-fg", "danger", 4.5],
  ["primary-fg", "danger-hover", 4.5],
  ["ink", "primary-soft", 4.5],
  ["ink-muted", "surface-raised", 4.5],
  ["danger", "surface-raised", 4.5],
  ["primary-soft-fg", "primary-soft", 4.5],
  ["signal-soft-fg", "signal-soft", 4.5],
];

const ROLES = [
  "project-manager",
  "product-owner",
  "scrum-master",
  "tech-lead",
  "peer-developer",
  "qa-automation",
  "technical-mentor",
];

const ROLE_PAIRS = ROLES.map((role): Pair => [
  `role-${role}-glyph`,
  `role-${role}-tint`,
  4.5,
]);

describe.each<ThemeName>(["light", "dark"])("%s theme contrast", (theme) => {
  it.each([...PLAN_PAIRS, ...EXTRA_PAIRS, ...ROLE_PAIRS])(
    "--%s on --%s is at least %s:1",
    (foreground, background, minimum) => {
      const ratio = contrast(
        rgbOf(theme, foreground),
        rgbOf(theme, background),
      );
      expect(ratio).toBeGreaterThanOrEqual(minimum);
    },
  );
});

describe("danger hover and backdrop", () => {
  it.each<ThemeName>(["light", "dark"])(
    "use the planned mixes (%s)",
    (theme) => {
      const value = (name: string) =>
        themes[theme].find((token) => token.name === name)?.value;
      expect(value("danger-hover")).toBe(
        "color-mix(in oklch, var(--danger) 86%, var(--ink))",
      );
      expect(value("backdrop")).toBe(
        theme === "light"
          ? "color-mix(in oklch, var(--ink) 40%, transparent)"
          : "color-mix(in oklch, var(--surface-sunken) 80%, transparent)",
      );
    },
  );
});

describe("token values", () => {
  it("define the same names in both themes", () => {
    const names = (theme: ThemeName) => themes[theme].map(({ name }) => name);
    expect(names("dark")).toEqual(names("light"));
  });

  it("give every role in the stylesheet a checked pair", () => {
    const roleTokens = themes.light
      .map(({ name }) => name)
      .filter((name) => name.startsWith("role-"));
    expect(roleTokens.toSorted()).toEqual(
      ROLE_PAIRS.flatMap(([glyph, tint]) => [glyph, tint]).toSorted(),
    );
  });

  it.each<ThemeName>(["light", "dark"])(
    "carry the matching sRGB hex in a comment (%s)",
    (theme) => {
      const literals = themes[theme].filter(({ value }) =>
        value.startsWith("oklch("),
      );
      expect(literals.length).toBeGreaterThan(30);
      expect(literals.map(({ name, hex }) => [name, hex])).toEqual(
        literals.map(({ name, value }) => [name, rgbToHex(oklchToRgb(value))]),
      );
    },
  );
});
