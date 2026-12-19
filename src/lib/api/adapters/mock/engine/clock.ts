import { TZDate } from "@date-fns/tz";

import type { ShiftWindow } from "../../../contracts";

const MINUTE = 60_000;
/** FR-19: a shift lasts 8 hours, also over a daylight-saving change. */
const SHIFT_LENGTH = 8 * 60 * MINUTE;

/** All times are epoch milliseconds. */
export interface ShiftVersion extends ShiftWindow {
  effectiveFrom: number;
}

export interface Pause {
  from: number;
  /** Absent while the pause lasts. */
  to?: number;
}

export interface CalendarData {
  /** Oldest first. A shift belongs to the version in force when it starts (ADR-030). */
  versions: ShiftVersion[];
  pauses: Pause[];
}

interface Span {
  start: number;
  end: number;
}

export type ShiftState = "on_shift" | "off_shift" | "paused";

/** Parts of a shift that fall outside every pause. */
function withoutPauses(shift: Span, pauses: Pause[]): Span[] {
  let parts = [shift];
  for (const { from, to = Infinity } of pauses) {
    parts = parts.flatMap(({ start, end }) =>
      [
        { start, end: Math.min(end, from) },
        { start: Math.max(start, to), end },
      ].filter((part) => part.end > part.start),
    );
  }
  return parts;
}

/**
 * Business time (ADR-028): it passes only inside the learner's shift on workdays, and stops
 * while the enrollment is paused.
 */
export class ClockService {
  constructor(private readonly calendar: CalendarData) {
    if (calendar.versions.some(({ workdays }) => workdays.length === 0)) {
      throw new Error("A shift window needs at least one workday");
    }
  }

  state(at: number): ShiftState {
    const paused = this.calendar.pauses.some(
      ({ from, to = Infinity }) => from <= at && at < to,
    );
    if (paused) return "paused";
    return this.shiftAt(at) ? "on_shift" : "off_shift";
  }

  shiftAt(at: number): Span | undefined {
    for (const shift of this.shiftsFrom(at)) {
      return shift.start <= at ? shift : undefined;
    }
    return undefined;
  }

  /** The start of the next shift; during a shift, of the one after it. */
  nextShiftStart(at: number): number | undefined {
    for (const { start } of this.shiftsFrom(at)) {
      if (start > at) return start;
    }
    return undefined;
  }

  businessMinutesBetween(from: number, to: number): number {
    let total = 0;
    for (const shift of this.shiftsFrom(from)) {
      if (shift.start >= to) break;
      for (const { start, end } of withoutPauses(shift, this.calendar.pauses)) {
        total += Math.max(0, Math.min(end, to) - Math.max(start, from));
      }
    }
    return total / MINUTE;
  }

  /**
   * The first moment at which so many business minutes have passed. Undefined when an open
   * pause comes first: the due time is known only after the resume.
   */
  addBusinessMinutes(from: number, minutes: number): number | undefined {
    let rest = minutes * MINUTE;
    if (rest <= 0) return from;
    const openPause = this.calendar.pauses.find(({ to }) => to === undefined);
    for (const shift of this.shiftsFrom(from)) {
      for (const part of withoutPauses(shift, this.calendar.pauses)) {
        const start = Math.max(part.start, from);
        const available = part.end - start;
        if (available >= rest) return start + rest;
        if (available > 0) rest -= available;
      }
      if (openPause && shift.end >= openPause.from) return undefined;
    }
    return undefined;
  }

  /** Every shift that ends after `from`, in order and without end. */
  private *shiftsFrom(from: number): Generator<Span> {
    const { versions } = this.calendar;
    for (const [index, version] of versions.entries()) {
      const since = version.effectiveFrom;
      const until = versions[index + 1]?.effectiveFrom ?? Infinity;
      if (until + SHIFT_LENGTH <= from) continue;

      const [hour = 0, minute = 0] = version.shiftStart.split(":").map(Number);
      const first = new TZDate(
        Math.max(since, from) - SHIFT_LENGTH,
        version.timezone,
      );
      for (let day = 0; ; day += 1) {
        const start = new TZDate(
          first.getFullYear(),
          first.getMonth(),
          first.getDate() + day,
          hour,
          minute,
          version.timezone,
        );
        const shift = {
          start: start.getTime(),
          end: start.getTime() + SHIFT_LENGTH,
        };
        if (shift.start >= until) break;
        if (!version.workdays.includes(start.getDay() as 0)) continue;
        // The first window holds from its confirmation, even in the middle of a shift. A
        // later one starts with the next business day.
        if (index === 0) shift.start = Math.max(shift.start, since);
        if (shift.start < since) continue;
        if (shift.end > Math.max(from, shift.start)) yield shift;
      }
    }
  }
}
