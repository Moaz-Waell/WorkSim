import { describe, expect, it } from "vitest";

import {
  ClockService,
  type CalendarData,
} from "@/lib/api/adapters/mock/engine/clock";

const at = (iso: string) => Date.parse(iso);
const iso = (time: number | undefined) =>
  time === undefined ? undefined : new Date(time).toISOString();

const CAIRO = {
  timezone: "Africa/Cairo",
  shiftStart: "09:00",
  workdays: [0, 1, 2, 3, 4],
} as const;

const calendar = (data: Partial<CalendarData> = {}) =>
  new ClockService({
    versions: [
      {
        ...CAIRO,
        workdays: [...CAIRO.workdays],
        effectiveFrom: at("2026-01-01T00:00Z"),
      },
    ],
    pauses: [],
    ...data,
  });

// December 2026 in Cairo is UTC+2, so a shift runs from 07:00Z to 15:00Z.
// 13 December is a Sunday; Friday 18 and Saturday 19 are the weekend.

describe("shift state (FR-19, FR-64)", () => {
  it.each([
    ["2026-12-13T06:59:59Z", "off_shift"],
    ["2026-12-13T07:00:00Z", "on_shift"],
    ["2026-12-13T14:59:59Z", "on_shift"],
    ["2026-12-13T15:00:00Z", "off_shift"],
    ["2026-12-18T10:00:00Z", "off_shift"],
    ["2026-12-19T10:00:00Z", "off_shift"],
  ])("at %s is %s", (time, state) => {
    expect(calendar().state(at(time))).toBe(state);
  });

  it("is paused whatever the hour", () => {
    const clock = calendar({ pauses: [{ from: at("2026-12-14T10:00Z") }] });
    expect(clock.state(at("2026-12-14T09:59Z"))).toBe("on_shift");
    expect(clock.state(at("2026-12-14T10:00Z"))).toBe("paused");
    expect(clock.state(at("2026-12-20T02:00Z"))).toBe("paused");
  });
});

describe("next shift start", () => {
  it.each([
    ["before the shift", "2026-12-13T05:00Z", "2026-12-13T07:00:00.000Z"],
    ["during the shift", "2026-12-13T10:00Z", "2026-12-14T07:00:00.000Z"],
    ["across the weekend", "2026-12-17T15:00Z", "2026-12-20T07:00:00.000Z"],
  ])("%s", (_, from, expected) => {
    expect(iso(calendar().nextShiftStart(at(from)))).toBe(expected);
  });
});

describe("business minutes", () => {
  it.each([
    ["inside one shift", "2026-12-13T08:00Z", "2026-12-13T09:30Z", 90],
    ["a night counts nothing", "2026-12-13T15:00Z", "2026-12-14T07:00Z", 0],
    ["over one night", "2026-12-13T14:00Z", "2026-12-14T08:00Z", 120],
    ["a weekend counts nothing", "2026-12-17T15:00Z", "2026-12-20T07:00Z", 0],
    [
      "a full week is five shifts",
      "2026-12-13T00:00Z",
      "2026-12-20T00:00Z",
      5 * 480,
    ],
  ])("%s", (_, from, to, minutes) => {
    expect(calendar().businessMinutesBetween(at(from), at(to))).toBe(minutes);
  });

  it.each([
    ["inside the shift", "2026-12-13T08:00Z", 90, "2026-12-13T09:30:00.000Z"],
    [
      "up to the end of the shift",
      "2026-12-13T14:00Z",
      60,
      "2026-12-13T15:00:00.000Z",
    ],
    ["across a night", "2026-12-13T14:00Z", 90, "2026-12-14T07:30:00.000Z"],
    ["across the weekend", "2026-12-17T14:00Z", 90, "2026-12-20T07:30:00.000Z"],
    [
      "from outside the shift",
      "2026-12-13T20:00Z",
      15,
      "2026-12-14T07:15:00.000Z",
    ],
    [
      "three business days",
      "2026-12-16T09:00Z",
      3 * 480,
      "2026-12-21T09:00:00.000Z",
    ],
    ["nothing", "2026-12-18T10:00Z", 0, "2026-12-18T10:00:00.000Z"],
  ])("adding: %s", (_, from, minutes, expected) => {
    expect(iso(calendar().addBusinessMinutes(at(from), minutes))).toBe(
      expected,
    );
  });

  it("adding and measuring are inverse", () => {
    const clock = calendar();
    const from = at("2026-12-13T11:17Z");
    for (const minutes of [1, 59, 223, 480, 1000, 4000]) {
      const to = clock.addBusinessMinutes(from, minutes)!;
      expect(clock.businessMinutesBetween(from, to)).toBe(minutes);
    }
  });
});

describe("pause (FR-69, ADR-028)", () => {
  const paused = calendar({
    pauses: [{ from: at("2026-12-14T09:00Z"), to: at("2026-12-16T09:00Z") }],
  });

  it("stops the clock and keeps the remaining time", () => {
    // Two business days pass on the wall, none on the clock.
    expect(
      paused.businessMinutesBetween(
        at("2026-12-14T09:00Z"),
        at("2026-12-16T09:00Z"),
      ),
    ).toBe(0);
    const due = at("2026-12-14T08:00Z");
    expect(iso(paused.addBusinessMinutes(due, 120))).toBe(
      "2026-12-16T10:00:00.000Z",
    );
  });

  it("has no due time while the pause is open", () => {
    const clock = calendar({ pauses: [{ from: at("2026-12-14T09:00Z") }] });
    expect(iso(clock.addBusinessMinutes(at("2026-12-14T08:00Z"), 60))).toBe(
      "2026-12-14T09:00:00.000Z",
    );
    expect(
      clock.addBusinessMinutes(at("2026-12-14T08:00Z"), 61),
    ).toBeUndefined();
  });
});

describe("Africa/Cairo across a daylight-saving change", () => {
  // Summer time starts on Friday 24 April 2026 and ends on Thursday 29 October at 24:00.
  const clock = calendar();

  it("keeps the shift at 09:00 local time", () => {
    expect(clock.shiftAt(at("2026-04-23T08:00Z"))).toEqual({
      start: at("2026-04-23T07:00Z"),
      end: at("2026-04-23T15:00Z"),
    });
    expect(clock.shiftAt(at("2026-04-26T08:00Z"))).toEqual({
      start: at("2026-04-26T06:00Z"),
      end: at("2026-04-26T14:00Z"),
    });
    expect(iso(clock.nextShiftStart(at("2026-10-29T14:00Z")))).toBe(
      "2026-11-01T07:00:00.000Z",
    );
  });

  it("adds business minutes over the change without gaining or losing an hour", () => {
    // Thursday 16:00 local, one hour left, then Sunday 10:00 local.
    expect(iso(clock.addBusinessMinutes(at("2026-04-23T14:00Z"), 120))).toBe(
      "2026-04-26T07:00:00.000Z",
    );
    expect(
      clock.businessMinutesBetween(
        at("2026-04-19T00:00Z"),
        at("2026-05-03T00:00Z"),
      ),
    ).toBe(10 * 480);
  });

  it("a night shift over the change is still 8 hours", () => {
    const night = calendar({
      versions: [
        {
          timezone: "Africa/Cairo",
          shiftStart: "20:00",
          workdays: [0, 1, 2, 3, 4],
          effectiveFrom: at("2026-01-01T00:00Z"),
        },
      ],
    });
    const shift = night.shiftAt(at("2026-04-23T20:00Z"))!;
    expect(iso(shift.start)).toBe("2026-04-23T18:00:00.000Z");
    expect(shift.end - shift.start).toBe(8 * 3_600_000);
  });
});

describe("effective-dated shift windows (ADR-030)", () => {
  const versions = [
    {
      ...CAIRO,
      workdays: [...CAIRO.workdays],
      effectiveFrom: at("2026-12-13T09:00Z"),
    },
    {
      timezone: "Europe/Berlin",
      shiftStart: "12:00",
      workdays: [1, 2, 3, 4, 5] as (0 | 1 | 2 | 3 | 4 | 5 | 6)[],
      effectiveFrom: at("2026-12-14T22:00Z"),
    },
  ];
  const clock = calendar({ versions });

  it("the first one counts from its confirmation, in the middle of a shift", () => {
    expect(clock.shiftAt(at("2026-12-13T10:00Z"))).toEqual({
      start: at("2026-12-13T09:00Z"),
      end: at("2026-12-13T15:00Z"),
    });
    expect(clock.state(at("2026-12-13T08:00Z"))).toBe("off_shift");
  });

  it("a later one changes nothing that is already recorded", () => {
    expect(
      clock.businessMinutesBetween(
        at("2026-12-14T00:00Z"),
        at("2026-12-15T00:00Z"),
      ),
    ).toBe(480);
    expect(iso(clock.nextShiftStart(at("2026-12-14T15:00Z")))).toBe(
      "2026-12-15T11:00:00.000Z",
    );
    expect(clock.state(at("2026-12-18T12:00Z"))).toBe("on_shift");
  });
});

it("refuses a window without workdays, which would never end", () => {
  expect(() =>
    calendar({ versions: [{ ...CAIRO, workdays: [], effectiveFrom: 0 }] }),
  ).toThrow(/workday/);
});
