import type { BusinessDate, Instant } from "@/lib/api/contracts";

const parts = (
  at: number | Date,
  options: Intl.DateTimeFormatOptions,
): Record<string, string> =>
  Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options })
      .formatToParts(at)
      .map(({ type, value }) => [type, value]),
  );

/** "Wed 16 Dec". A date of the business calendar has no time, so it needs no zone (UI-05). */
export function formatBusinessDate(date: BusinessDate): string {
  const { weekday, day, month } = parts(Date.parse(`${date}T00:00:00Z`), {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return `${weekday} ${day} ${month}`;
}

/** "14 Dec 2026, 10:42 UTC", as the integrity markers have it (UI-54). */
export function formatRecordedAt(instant: Instant): string {
  const { day, month, year, hour, minute } = parts(Date.parse(instant), {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  return `${day} ${month} ${year}, ${hour}:${minute} UTC`;
}

/** 2026-11-01 was a Sunday, and `workdays` counts from Sunday. */
const dayName = (index: number, weekday: "short" | "long") =>
  parts(Date.UTC(2026, 10, 1 + index), { weekday }).weekday!;

export const WEEKDAYS = Array.from({ length: 7 }, (_, index) => ({
  index,
  short: dayName(index, "short"),
  long: dayName(index, "long"),
}));
