import type { Instant, TimeZone } from "@/lib/api/contracts";

const parts = (at: Instant | number, timeZone: TimeZone) =>
  Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone,
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(at))
      .map(({ type, value }) => [type, value]),
  );

/** The zone of this device, for a learner without a shift window. */
export const deviceZone = (): TimeZone =>
  new Intl.DateTimeFormat().resolvedOptions().timeZone;

/** "Mon 14 Dec 2026" */
export function formatToday(at: number, zone: TimeZone): string {
  const { weekday, day, month, year } = parts(at, zone);
  return `${weekday} ${day} ${month} ${year}`;
}

/** "10 Dec 2026" */
export function formatDate(at: Instant, zone: TimeZone): string {
  const { day, month, year } = parts(at, zone);
  return `${day} ${month} ${year}`;
}

/** "17:00" */
export function formatTime(at: Instant, zone: TimeZone): string {
  const { hour, minute } = parts(at, zone);
  return `${hour}:${minute}`;
}

/** "Sun 09:00", for a moment in the next seven days. */
export function formatDayTime(at: Instant, zone: TimeZone): string {
  return `${parts(at, zone).weekday} ${formatTime(at, zone)}`;
}

/** "Sun 13 Dec, 14:40" */
export function formatMoment(at: Instant, zone: TimeZone): string {
  const { weekday, day, month } = parts(at, zone);
  return `${weekday} ${day} ${month}, ${formatTime(at, zone)}`;
}
