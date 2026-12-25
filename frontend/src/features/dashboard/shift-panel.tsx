"use client";

import { ShiftWeek } from "@/components/patterns/shift-week";
import { Skeleton } from "@/components/patterns/skeleton";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import type {
  EnrollmentCard,
  ShiftStatusView,
  ShiftWindow,
} from "@/lib/api/contracts";
import { useShift } from "@/lib/api/query/use-enrollments";
import { useShownError } from "@/lib/api/query/use-shown-error";

import { useDrawings } from "./drawings-context";
import { formatDayTime, formatTime } from "./format";
import { LoadError, Panel } from "./panel";

function ShiftState({ shift }: { shift: ShiftStatusView }) {
  const { enrollmentStatus, onShift, nextChangeAt, timezone } = shift;
  const { chips, onShift: onDuty, offShift: offDuty } = useDrawings();
  if (enrollmentStatus === "paused") {
    return <>{chips.paused}</>;
  }
  return onShift ? (
    <span className="type-body-strong flex items-center gap-2">
      <span className="text-primary">{onDuty}</span>
      {format(en["shift.onUntil"], {
        time: formatTime(nextChangeAt, timezone),
      })}
    </span>
  ) : (
    <span className="type-body-strong flex items-center gap-2">
      <span className="text-dusk">{offDuty}</span>
      {format(en["shift.offUntil"], {
        time: formatDayTime(nextChangeAt, timezone),
      })}
    </span>
  );
}

/** Mounted only for a running enrollment: nobody else has a clock. */
function ShiftNow({ card }: { card: EnrollmentCard }) {
  const shift = useShift(card);
  const shown = useShownError(shift);
  // An old answer says "until 17:00" after 17:00, so an error hides it too.
  const error = shift.error ?? shown;
  if (error) {
    return (
      <div className="border-b border-line">
        <LoadError
          cause={en["loadError.shift"]}
          error={error}
          retrying={shift.isFetching}
          onRetry={() => void shift.refetch()}
        />
      </div>
    );
  }
  return (
    // Read out when the shift starts or ends.
    <div aria-live="polite" className="min-h-11 px-4 pt-3">
      {shift.data ? (
        <ShiftState shift={shift.data} />
      ) : (
        <Skeleton variant="text" count={1} />
      )}
    </div>
  );
}

interface ShiftPanelProps {
  shiftWindow: ShiftWindow | undefined;
  /** The first enrollment that is active or paused. */
  running: EnrollmentCard | undefined;
  /** The enrollments are not known yet. */
  loading: boolean;
}

export function ShiftPanel({ shiftWindow, running, loading }: ShiftPanelProps) {
  return (
    <Panel title={en["shift.title"]}>
      {shiftWindow ? (
        <>
          {loading && (
            // The room for the state, so that the week below stays where it is.
            <div className="min-h-11 px-4 pt-3">
              <Skeleton variant="text" count={1} />
            </div>
          )}
          {running && <ShiftNow card={running} />}
          <div className="p-4">
            <ShiftWeek shift={shiftWindow} />
          </div>
        </>
      ) : (
        <p className="px-4 py-4 text-ink-muted">{en["shift.none"]}</p>
      )}
    </Panel>
  );
}
