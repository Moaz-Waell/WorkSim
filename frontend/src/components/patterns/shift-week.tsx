import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import type { ShiftWindow } from "@/lib/api/contracts";
import { WEEKDAYS } from "@/lib/dates";

const DAY = 24 * 60;
/** FR-19 */
const SHIFT = 8 * 60;

const clock = (minutes: number) =>
  [Math.floor(minutes / 60) % 24, minutes % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");

/** The parts of each day inside the shift. A late shift runs on into the next morning. */
export function shiftBands({ shiftStart, workdays }: ShiftWindow) {
  const [hour = 0, minute = 0] = shiftStart.split(":").map(Number);
  const start = hour * 60 + minute;
  const end = start + SHIFT;
  const works = new Set<number>(workdays);
  return WEEKDAYS.map(({ index }) => [
    ...(end > DAY && works.has((index + 6) % 7)
      ? [{ from: 0, to: end - DAY }]
      : []),
    ...(works.has(index) ? [{ from: start, to: Math.min(end, DAY) }] : []),
  ]);
}

/** A week as seven day columns, with the 8-hour shift as a band (FR-19). */
export function ShiftWeek({ shift }: { shift: ShiftWindow }) {
  const bands = shiftBands(shift);
  const from = shift.shiftStart.slice(0, 5);
  const [hour = 0, minute = 0] = from.split(":").map(Number);
  const to = clock(hour * 60 + minute + SHIFT);
  /** The hours are written once, on the first workday. */
  const first = Math.min(...shift.workdays);
  const days = WEEKDAYS.filter(({ index }) =>
    (shift.workdays as number[]).includes(index),
  ).map(({ long }) => long);
  return (
    <figure className="@container min-w-0 overflow-hidden border border-line-strong bg-surface">
      <div aria-hidden className="grid grid-cols-7 divide-x divide-line">
        {WEEKDAYS.map(({ index, short }) => (
          <div key={index} className="min-w-0">
            <p className="type-label border-b border-line-strong py-2 text-center @max-xs:tracking-normal">
              {short}
            </p>
            <div className="relative h-48">
              {bands[index]!.map((band) => (
                <div
                  key={band.from}
                  style={{
                    top: `${(band.from / DAY) * 100}%`,
                    height: `${((band.to - band.from) / DAY) * 100}%`,
                  }}
                  className="absolute inset-x-0 flex flex-col justify-between border-y border-primary bg-primary-soft p-1 text-primary-soft-fg"
                >
                  {index === first && (
                    <>
                      <span className="type-mono-sm @max-xs:hidden">
                        {from}
                      </span>
                      <span className="type-mono-sm @max-xs:hidden">{to}</span>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <figcaption className="type-mono border-t border-line-strong px-3 py-2">
        {format(en["shift.summary"], {
          days: days.join(", "),
          from,
          to,
          zone: shift.timezone,
        })}
      </figcaption>
    </figure>
  );
}
