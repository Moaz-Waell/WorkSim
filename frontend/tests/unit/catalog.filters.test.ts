import { describe, expect, it } from "vitest";

import {
  readFilters,
  toCatalogFilter,
  toSearch,
} from "@/features/catalog/filter-params";

const DOMAINS = ["Education", "Food & Retail", "Logistics"];
const read = (search: string, domains = DOMAINS) =>
  readFilters(new URLSearchParams(search), domains);

describe("the filters in the address (R3)", () => {
  it("reads the example of the task", () => {
    expect(
      read(
        "?track=frontend&difficulty=beginner,advanced&domain=Logistics&q=courier",
      ),
    ).toEqual({
      track: "frontend",
      difficulties: ["beginner", "advanced"],
      domains: ["Logistics"],
      search: "courier",
    });
  });

  it("ignores what it does not know", () => {
    expect(
      read("?track=design&difficulty=hard,beginner,&domain=Mars&x=1&q=%20"),
    ).toEqual({ difficulties: ["beginner"], domains: [], search: "" });
    // Names of object members are no values either.
    expect(read("?track=toString&difficulty=constructor")).toEqual({
      difficulties: [],
      domains: [],
      search: "",
    });
  });

  it.each([
    "",
    "?track=backend",
    "?track=frontend&difficulty=beginner,advanced&domain=Logistics&q=courier",
    "?domain=Education,Food%20%26%20Retail&q=a%26b%2Cc%3D%25",
  ])("writes %j back as it was", (search) => {
    expect(toSearch(read(search))).toBe(search);
  });

  it("has one spelling for the same choice", () => {
    expect(
      toSearch(
        read(
          "?q=%20x%20&domain=Logistics,Education,Logistics&difficulty=advanced,beginner",
        ),
      ),
    ).toBe("?difficulty=beginner,advanced&domain=Education,Logistics&q=x");
  });

  it("asks the port for no more than what is chosen", () => {
    // `{}` is also the key of the unfiltered list, so both are one request.
    expect(toCatalogFilter(read(""))).toEqual({});
    expect(Object.keys(toCatalogFilter(read("")))).toEqual([]);
    expect(
      toCatalogFilter(read("?track=backend&domain=Logistics&q=x")),
    ).toEqual({ track: "backend", domains: ["Logistics"], search: "x" });
  });
});
