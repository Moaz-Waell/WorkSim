import { createEnrollment } from "../../engine/enrollment-service";
import { createIds, createRandom } from "../../engine/random";
import type { EngineState, UserRow } from "../../engine/tables";
import { createSeed } from "../seed";

import type { Scenarios } from "./types";

/** The default seed with a change. Its learner is Nour Adel, active in Courier Dispatch. */
function variant(change: (state: EngineState, nour: UserRow) => void) {
  const state = createSeed("default");
  change(state, state.tables.users[state.sessionUserId!]!);
  return state;
}

/** Mock states of the "catalog" area. Only the task that builds this area adds scenarios. */
export const catalog: Scenarios = {
  "catalog.none-published": () =>
    variant(({ tables }) => {
      for (const version of Object.values(tables.versions)) {
        version.status = "draft";
      }
    }),
  /** Active in Courier Dispatch, and in the onboarding of Clinic Appointments. */
  "catalog.limit": () =>
    variant(({ tables }, nour) => {
      const clinic = Object.values(tables.simulations).find(
        ({ title }) => title === "Clinic Appointments",
      )!;
      createEnrollment(tables, {
        learnerId: nour.id,
        simulationId: clinic.id,
        track: "frontend",
        now: Date.parse("2026-12-13T08:00:00.000Z"),
        newId: createIds(createRandom("catalog.limit")),
      });
    }),
  "catalog.withdrawn": () =>
    variant(({ tables }) => {
      for (const enrollment of Object.values(tables.enrollments)) {
        enrollment.status = "withdrawn";
        enrollment.withdrawnAt = "2026-12-13T16:00:00.000Z";
      }
    }),
  "catalog.unverified": () =>
    variant((_, nour) => {
      delete nour.emailVerifiedAt;
    }),
};
