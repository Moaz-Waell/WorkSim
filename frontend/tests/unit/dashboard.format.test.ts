import { describe, expect, it } from "vitest";

import {
  formatDate,
  formatDayTime,
  formatMoment,
  formatTime,
  formatToday,
} from "@/features/dashboard/format";

const CAIRO = "Africa/Cairo";

describe("dates of the dashboard", () => {
  it("shows the day of the learner's zone, not of UTC", () => {
    const late = Date.parse("2026-12-14T23:30:00Z");
    expect(formatToday(late, CAIRO)).toBe("Tue 15 Dec 2026");
    expect(formatToday(late, "UTC")).toBe("Mon 14 Dec 2026");
  });

  it("shows times on a 24-hour clock", () => {
    expect(formatTime("2026-12-14T15:00:00Z", CAIRO)).toBe("17:00");
    expect(formatTime("2026-12-14T22:00:00Z", CAIRO)).toBe("00:00");
    expect(formatDayTime("2026-12-20T07:00:00Z", CAIRO)).toBe("Sun 09:00");
  });

  it("shows a date, and a moment", () => {
    expect(formatDate("2026-12-10T14:20:00Z", CAIRO)).toBe("10 Dec 2026");
    expect(formatMoment("2026-12-13T12:40:00Z", CAIRO)).toBe(
      "Sun 13 Dec, 14:40",
    );
  });
});
