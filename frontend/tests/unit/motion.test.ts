import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  cssEase,
  duration,
  ease,
  moment,
  spring,
  stagger,
  staggerDelay,
} from "@/design/motion";
import { reduceMotionStore } from "@/lib/theme/theme";
import { useReducedMotion } from "@/lib/theme/use-reduced-motion";

import { readText } from "../support/files";
import { installMatchMedia } from "../support/media";

const REDUCE = "(prefers-reduced-motion: reduce)";
const tokensCss = readText("src/styles/tokens.css");
const plan = readText("docs/spec/UI_FRONTEND_PLAN.md");

/** The value cell of a row in plan §2.7.1. */
function planned(token: string): string {
  const row = plan
    .split("\n")
    .find((line) => line.startsWith(`| \`${token}\``));
  if (!row) throw new Error(`${token} is not in the plan`);
  return row.split("|")[2]!.trim();
}

const numbers = (text: string) =>
  (text.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);

const css = (name: string) =>
  new RegExp(`--${name}: ([^;]+);`).exec(tokensCss)?.[1];

describe("motion tokens (plan §2.7.1)", () => {
  it.each(["instant", "fast", "base", "moderate", "slow"] as const)(
    "dur-%s",
    (name) => {
      expect([duration[name]]).toEqual(numbers(planned(`dur-${name}`)));
      expect(css(`dur-${name}`)).toBe(`${duration[name]}ms`);
    },
  );

  it("dur-story is a range", () => {
    expect([duration.storyMin, duration.storyMax]).toEqual(
      numbers(planned("dur-story")),
    );
    expect(css("dur-story-min")).toBe(`${duration.storyMin}ms`);
    expect(css("dur-story-max")).toBe(`${duration.storyMax}ms`);
  });

  it.each(["standard", "exit", "draft"] as const)("ease-%s", (name) => {
    expect(planned(`ease-${name}`)).toBe(`\`${cssEase(ease[name])}\``);
    expect(css(`ease-${name}`)).toBe(cssEase(ease[name]));
  });

  it.each(["snap", "soft"] as const)("spring-%s", (name) => {
    const { type, ...physics } = spring[name];
    expect(type).toBe("spring");
    expect(Object.values(physics)).toEqual(numbers(planned(`spring-${name}`)));
    for (const [key, value] of Object.entries(physics)) {
      expect(css(`spring-${name}-${key}`)).toBe(String(value));
    }
  });

  it("stagger-list stops growing after the last item", () => {
    expect([stagger.step, stagger.max]).toEqual(
      numbers(planned("stagger-list")),
    );
    expect(css("stagger-list")).toBe(`${stagger.step}ms`);
    expect(css("stagger-list-max")).toBe(String(stagger.max));
    expect([0, 1, 7, 8, 40].map(staggerDelay)).toEqual([0, 24, 168, 168, 168]);
  });

  it("the moments with their own timing match the stylesheet", () => {
    expect(css("dur-stamp")).toBe(`${moment.stamp}ms`);
    expect(css("dur-scan")).toBe(`${moment.skeletonScan}ms`);
    expect(css("dur-reduced")).toBe(`${moment.reduced}ms`);
  });
});

describe("useReducedMotion", () => {
  let media: ReturnType<typeof installMatchMedia>;

  beforeEach(() => {
    media = installMatchMedia();
    reduceMotionStore.set("system");
  });
  afterEach(() => {
    cleanup();
    reduceMotionStore.set("system");
  });

  it.each([
    [false, "system", false],
    [true, "system", true],
    [false, "always", true],
    [true, "always", true],
  ] as const)(
    "OS reduce=%s with the setting %s gives %s",
    (os, setting, expected) => {
      media.set(REDUCE, os);
      reduceMotionStore.set(setting);
      expect(renderHook(useReducedMotion).result.current).toBe(expected);
    },
  );

  it("follows live changes of both sources", () => {
    const { result } = renderHook(useReducedMotion);
    act(() => media.set(REDUCE, true));
    expect(result.current).toBe(true);
    act(() => media.set(REDUCE, false));
    expect(result.current).toBe(false);
    act(() => reduceMotionStore.set("always"));
    expect(result.current).toBe(true);
  });
});

it("the theme switch takes its timing from the tokens (FU-011)", () => {
  expect(readText("src/lib/theme/theme-choice.ts")).not.toMatch(
    /\b280\b|cubic-bezier/,
  );
  expect(readText("src/styles/globals.css")).not.toMatch(
    /\b280ms|cubic-bezier/,
  );
});
