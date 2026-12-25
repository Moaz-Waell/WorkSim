import {
  ApiError,
  type EnrollmentCard,
  type EnrollmentStatus,
  type EnrollmentView,
  type GenesisStage,
} from "../../contracts";
import type { EnrollmentApi } from "../../ports";

import type { Context, SimEngine } from "./engine/sim-engine";
import type { EnrollmentRow } from "./engine/tables";
import { ownEnrollment } from "./ownership";

/** The order of the list (I-89). Withdrawn ones are not in it. */
const LISTED: EnrollmentStatus[] = [
  "active",
  "paused",
  "onboarding",
  "completed",
];

function toCard({ tables }: Context, row: EnrollmentRow): EnrollmentCard {
  const confirmed = Object.values(tables.genesisConfirmations).filter(
    ({ enrollmentId }) => enrollmentId === row.id,
  ).length;
  return {
    id: row.id,
    simulationId: row.simulationId,
    simulationTitle: tables.simulations[row.simulationId]!.title,
    track: row.track,
    status: row.status,
    currentSprintNo: row.currentSprintNo,
    sprintCount: tables.versions[row.versionId]!.estimatedSprints,
    genesisConfirmed: confirmed as 0 | GenesisStage,
    workspaceUnlocked: row.status !== "onboarding",
    createdAt: row.createdAt,
    activatedAt: row.activatedAt,
    completedAt: row.completedAt,
  };
}

function toView({ tables }: Context, row: EnrollmentRow): EnrollmentView {
  const version = tables.versions[row.versionId]!;
  return {
    id: row.id,
    simulationId: row.simulationId,
    simulationTitle: tables.simulations[row.simulationId]!.title,
    versionNo: version.versionNo,
    track: row.track,
    status: row.status,
    currentSprintNo: row.currentSprintNo,
    estimatedSprints: version.estimatedSprints,
    createdAt: row.createdAt,
  };
}

function endPause({ now }: Context, { pauses }: EnrollmentRow): void {
  for (const pause of pauses) pause.to ??= now;
}

const illegal = () => new ApiError("IllegalEnrollmentTransition");

/** What the dashboard reads and changes about an enrollment that exists. */
export function mockEnrollmentStatus(
  engine: SimEngine,
): Pick<EnrollmentApi, "myEnrollments" | "shift" | "resume" | "withdraw"> {
  return {
    myEnrollments: () =>
      engine.read("enrollment.myEnrollments", (context) =>
        Object.values(context.tables.enrollments)
          .filter(
            ({ learnerId, status }) =>
              learnerId === context.user.id && LISTED.includes(status),
          )
          .toSorted(
            (a, b) =>
              LISTED.indexOf(a.status) - LISTED.indexOf(b.status) ||
              Date.parse(b.createdAt) - Date.parse(a.createdAt),
          )
          .map((row) => toCard(context, row)),
      ),

    shift: (id) =>
      engine.read("enrollment.shift", (context) => {
        const row = ownEnrollment(context, id);
        const { user, now, clockOf } = context;
        const versions = user.shiftVersions;
        const inForce =
          versions.findLast(({ effectiveFrom }) => effectiveFrom <= now) ??
          versions[0];
        // No document says what the answer is here (P2.1 report, §9).
        if (row.status === "onboarding" || !inForce) {
          throw new ApiError("OnboardingIncomplete");
        }
        const clock = clockOf(row);
        // With at least one workday there is always a next shift.
        const next = clock.shiftAt(now)?.end ?? clock.nextShiftStart(now)!;
        return {
          enrollmentId: row.id,
          enrollmentStatus: row.status,
          onShift: clock.state(now) === "on_shift",
          timezone: inForce.timezone,
          nextChangeAt: new Date(next).toISOString(),
        };
      }),

    resume: (id) =>
      engine.write("enrollment.resume", (context) => {
        const row = ownEnrollment(context, id);
        if (row.status === "paused") {
          row.status = "active";
          endPause(context, row);
        } else if (row.status !== "active") {
          throw illegal();
        }
        return toView(context, row);
      }),

    withdraw: (id) =>
      engine.write("enrollment.withdraw", (context) => {
        const row = ownEnrollment(context, id);
        if (row.status === "withdrawn") return;
        if (row.status === "completed") throw illegal();
        row.status = "withdrawn";
        row.withdrawnAt = new Date(context.now).toISOString();
        endPause(context, row);
      }),
  };
}
