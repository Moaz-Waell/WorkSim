import { describe, expect, it } from "vitest";

import {
  meetsPasswordPolicy,
  PASSWORD_RULES,
} from "@/lib/session/password-policy";

const met = (password: string) =>
  PASSWORD_RULES.filter(({ test }) => test(password)).map(({ id }) => id);

describe("the password policy (FR-01)", () => {
  it.each([
    ["", []],
    ["abcdefg", []],
    ["abcdefgh", ["length"]],
    ["A", ["uppercase"]],
    ["É", ["uppercase"]],
    ["1", ["digit"]],
    ["-", ["special"]],
    // A space is no special character, and neither is a letter with an accent.
    [" é", []],
    ["Abcdef1!", ["length", "uppercase", "digit", "special"]],
  ])("%j meets %j", (password, rules) => {
    expect(met(password)).toEqual(rules);
  });

  it("needs all four rules", () => {
    expect(meetsPasswordPolicy("Abcdef1!")).toBe(true);
    for (const weak of ["Abcde1!", "abcdef1!", "Abcdefg!", "Abcdefg1"]) {
      expect(meetsPasswordPolicy(weak), weak).toBe(false);
    }
  });
});
