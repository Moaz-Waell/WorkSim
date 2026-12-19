import { describe, expect, it } from "vitest";

import {
  ELEVATIONS,
  RADII,
  TYPE_SPECIMENS,
} from "@/app/dev/design-system/specimens";
import { parseThemeTokens, parseTypeStyles } from "@/design/parse-tokens";
import { cn } from "@/lib/utils";

import { readText } from "../support/files";

const tokensCss = readText("src/styles/tokens.css");

describe("token page specimens", () => {
  it("cover every type style", () => {
    const styles = parseTypeStyles(readText("src/styles/typography.css"));
    expect(TYPE_SPECIMENS.map(({ name }) => name)).toEqual(
      styles.map(({ name }) => name),
    );
  });

  it("cover every radius with its real size", () => {
    const radii = [...tokensCss.matchAll(/--radius-(\w+): (\d+px);/g)];
    expect(RADII.map(({ name, size }) => [name, size])).toEqual(
      radii.map(([, name, size]) => [name, size]),
    );
  });

  it("cover every elevation", () => {
    const names = parseThemeTokens(tokensCss)
      .light.map(({ name }) => name)
      .filter((name) => name.startsWith("elev-"));
    expect(ELEVATIONS.map(({ name }) => name)).toEqual(names);
  });
});

describe("cn with the WorkSim utilities", () => {
  it.each([
    ["type-body type-label", "type-label"],
    ["type-body text-ink-muted", "type-body text-ink-muted"],
    ["rounded-sm rounded-pill", "rounded-pill"],
    ["shadow-elev-1 shadow-elev-drag", "shadow-elev-drag"],
  ])("merges %s", (input, expected) => {
    expect(cn(input)).toBe(expected);
  });
});
