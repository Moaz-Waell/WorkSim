import { beforeEach, describe, expect, it, vi } from "vitest";

import { minutesAndSeconds } from "@/features/auth/use-countdown";
import { resendCooldown } from "@/lib/session/resend-cooldown";

const NOW = Date.parse("2026-12-14T08:00:00Z");

beforeEach(() => {
  sessionStorage.clear();
  vi.useFakeTimers({ now: NOW });
  return () => vi.useRealTimers();
});

describe("the resend cooldown (R9)", () => {
  it("ends the given seconds from now, for one user only", () => {
    resendCooldown.start("user-1", 60);
    expect(resendCooldown.until("user-1")).toBe(NOW + 60_000);
    expect(resendCooldown.until("user-2")).toBe(0);
  });

  it("the last answer of the server wins, also when it is shorter", () => {
    resendCooldown.start("user-1", 60);
    resendCooldown.start("user-1", 12);
    expect(resendCooldown.until("user-1")).toBe(NOW + 12_000);
  });

  it("tells everyone who shows it", () => {
    const listener = vi.fn();
    const stop = resendCooldown.subscribe(listener);
    resendCooldown.start("user-1", 60);
    expect(listener).toHaveBeenCalledOnce();
    stop();
    resendCooldown.start("user-1", 60);
    expect(listener).toHaveBeenCalledOnce();
  });

  it("ignores a stored value that is no time", () => {
    resendCooldown.start("user-1", 60);
    sessionStorage.setItem(sessionStorage.key(0)!, "soon");
    expect(resendCooldown.until("user-1")).toBe(0);
  });
});

it.each([
  [892, "14:52"],
  [60, "1:00"],
  [42, "0:42"],
  [5, "0:05"],
  [0, "0:00"],
])("%i seconds are shown as %s", (seconds, text) => {
  expect(minutesAndSeconds(seconds)).toBe(text);
});
