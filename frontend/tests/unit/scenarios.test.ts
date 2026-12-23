import { describe, expect, it, vi } from "vitest";

import type { EngineState } from "@/lib/api/adapters/mock/engine/tables";
import { areas, createState } from "@/lib/api/adapters/mock/fixtures/scenarios";
import { createSeed } from "@/lib/api/adapters/mock/fixtures/seed";

const AREAS = [
  "admin",
  "auth",
  "board",
  "catalog",
  "certification",
  "chat",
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

const entries = Object.entries(areas).flatMap(([area, scenarios]) =>
  Object.keys(scenarios).map((id) => ({ area, id })),
);

describe("the scenario registry (FU-030)", () => {
  it("has exactly the planned areas", () => {
    expect(Object.keys(areas)).toEqual(AREAS);
  });

  it("defines no id in two areas", () => {
    const owners = new Map<string, string>();
    const shared: string[] = [];
    for (const { area, id } of entries) {
      const owner = owners.get(id);
      if (owner) shared.push(`"${id}" is in ${owner} and ${area}`);
      else owners.set(id, area);
    }
    expect(shared).toEqual([]);
  });

  it("starts every id with its area", () => {
    expect(
      entries.filter(({ area, id }) => !id.startsWith(`${area}.`)),
    ).toEqual([]);
  });

  // "toString" exists on every object, but it is not a scenario.
  it.each(["default", "not-registered", "toString"])(
    "falls back to the seed for %s",
    (id) => {
      expect(createState(id)).toEqual(createSeed(id));
    },
  );

  it("gives a registered scenario under its id, to the engine as well", async () => {
    const id = "auth.sample";
    const sample = { ...createSeed("sample"), sessionUserId: null };
    const expected = { ...sample, seedId: id };

    vi.resetModules();
    vi.doMock("@/lib/api/adapters/mock/fixtures/scenarios/auth", () => ({
      auth: { [id]: () => structuredClone(sample) },
    }));
    try {
      const registry =
        await import("@/lib/api/adapters/mock/fixtures/scenarios");
      expect(registry.createState(id)).toEqual(expected);

      const { SimEngine } =
        await import("@/lib/api/adapters/mock/engine/sim-engine");
      const saved: EngineState[] = [];
      const persistence = {
        load: async () => undefined,
        save: async (state: EngineState) => {
          saved.push(structuredClone(state));
        },
      };
      await new SimEngine({ persistence }).reset(id);
      await new SimEngine({ persistence, seedId: id }).signInAs(null);
      expect(saved).toEqual([expected, expected]);
    } finally {
      vi.doUnmock("@/lib/api/adapters/mock/fixtures/scenarios/auth");
      vi.resetModules();
    }
  });
});
