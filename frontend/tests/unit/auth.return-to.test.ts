import { beforeEach, describe, expect, it } from "vitest";

import { providerReturnTo, safeReturnTo } from "@/lib/session/return-to";

describe("safeReturnTo (R3)", () => {
  it.each([
    "/dashboard",
    "/w/enr-1?panel=chat&channel=qa",
    "/catalog?search=a%20b#top",
    "/dev/api?tab=2",
    "/settings/profile?next=//evil.example",
    "/verify-email",
    "/registers",
  ])("lets %s through unchanged", (path) => {
    expect(safeReturnTo(path)).toBe(path);
  });

  it.each([
    [undefined],
    [null],
    [""],
    ["dashboard"],
    ["https://evil.example"],
    ["https:evil.example"],
    ["//evil.example"],
    ["///evil.example"],
    ["/\\evil.example"],
    ["\\\\evil.example"],
    ["/%2Fevil.example"],
    ["/%2fevil.example"],
    ["/%5Cevil.example"],
    ["/%252Fevil.example"],
    ["/%25252Fevil.example"],
    ["%2F%2Fevil.example"],
    ["/.//evil.example"],
    ["/x/..//evil.example"],
    ["/%2e//evil.example"],
    ["/\t/evil.example"],
    ["/\n/evil.example"],
    ["/%09/evil.example"],
    [" //evil.example"],
    ["/ /evil.example"],
    ["javascript:alert(1)"],
    ["JaVaScRiPt:alert(1)"],
    ["java\tscript:alert(1)"],
    ["data:text/html,x"],
    ["/%"],
    ["/%E0%A4%A"],
  ])("refuses %j", (value) => {
    expect(safeReturnTo(value)).toBeUndefined();
  });

  it.each([
    "/sign-in",
    "/sign-in/",
    "/sign-in?returnTo=/dashboard",
    "/sign-in/link-account",
    "/register#x",
    "/forgot-password",
    "/reset-password?token=t",
    "/suspended",
    "/verify-email/",
    "/verify-email?x=1",
    "/verify-email#x",
    "/verify-email/confirm",
    "/verify-email/confirm?token=t",
    "/verify%2Demail/confirm",
    "/dashboard/../sign-in",
    "/dashboard/%2e%2e/sign-in",
    "/sign%2Din",
    "/SIGN-IN",
  ])("refuses the auth page %s", (path) => {
    expect(safeReturnTo(path)).toBeUndefined();
  });
});

describe("the way back from the provider (§3.7, 2)", () => {
  beforeEach(() => sessionStorage.clear());

  it("keeps a safe path until it is cleared", () => {
    providerReturnTo.set("/catalog");
    expect(providerReturnTo.get()).toBe("/catalog");
    providerReturnTo.clear();
    expect(providerReturnTo.get()).toBeUndefined();
  });

  it("a new start overwrites it, or clears it", () => {
    providerReturnTo.set("/catalog");
    providerReturnTo.set("/portfolio");
    expect(providerReturnTo.get()).toBe("/portfolio");
    providerReturnTo.set(undefined);
    expect(sessionStorage).toHaveLength(0);
    providerReturnTo.set("/catalog");
    providerReturnTo.set("//evil.example");
    expect(sessionStorage).toHaveLength(0);
  });

  it("checks what it reads", () => {
    providerReturnTo.set("/catalog");
    sessionStorage.setItem(sessionStorage.key(0)!, "//evil.example");
    expect(providerReturnTo.get()).toBeUndefined();
  });
});
