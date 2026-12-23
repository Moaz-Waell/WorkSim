import { describe, expect, it } from "vitest";

import { areas, en } from "@/content/strings";

const AREAS = [
  "admin",
  "auth",
  "board",
  "catalog",
  "certification",
  "chat",
  "common",
  "dashboard",
  "editor",
  "landing",
  "notifications",
  "onboarding",
  "portfolio",
  "quiz",
  "review",
  "settings",
  "workspace",
];

const entries = Object.entries(areas).flatMap(([area, strings]) =>
  Object.keys(strings).map((key) => ({ area, key })),
);

describe("the UI strings by area (FU-030)", () => {
  it("has exactly the planned areas", () => {
    expect(Object.keys(areas)).toEqual(AREAS);
  });

  it("defines no key in two areas", () => {
    const owners = new Map<string, string>();
    const shared: string[] = [];
    for (const { area, key } of entries) {
      const owner = owners.get(key);
      if (owner) shared.push(`"${key}" is in ${owner} and ${area}`);
      else owners.set(key, area);
    }
    expect(shared).toEqual([]);
  });

  it("puts every key of every area into en", () => {
    expect(Object.keys(en)).toHaveLength(entries.length);
  });
});
