import { describe, expect, expectTypeOf, it } from "vitest";

import * as contracts from "@/lib/api/contracts";
import type { ApiMode } from "@/lib/api/contracts";

describe("api contracts", () => {
  it("resolves through the @ alias and has no runtime exports yet", () => {
    expect(Object.keys(contracts)).toEqual([]);
  });

  it("limits ApiMode to the two adapters", () => {
    expectTypeOf<ApiMode>().toEqualTypeOf<"mock" | "http">();
  });

  it("runs in jsdom", () => {
    expect(document.documentElement.tagName).toBe("HTML");
  });
});
