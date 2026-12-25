import type { EngineState, EnrollmentRow, UserRow } from "../../engine/tables";
import { confirmedStages, createSeed } from "../seed";

import type { Scenarios } from "./types";

const DAY = 24 * 60 * 60_000;
const at = (date: string) => `2026-${date}:00.000Z`;

/** The default seed with a change. Its learner is Nour Adel, in Courier Dispatch. */
function variant(
  change: (state: EngineState, nour: UserRow, courier: EnrollmentRow) => void,
) {
  const state = createSeed("default");
  const courier = Object.values(state.tables.enrollments)[0]!;
  change(state, state.tables.users[state.sessionUserId!]!, courier);
  return state;
}

/** A learner who has just registered: no enrollment, and so no shift window either. */
function newcomer({ tables }: EngineState, nour: UserRow) {
  tables.enrollments = {};
  tables.genesisConfirmations = {};
  tables.sprints = {};
  tables.tickets = {};
  tables.notifications = {};
  nour.shiftVersions = [];
}

/** A second simulation, which only these scenarios have, with an enrollment in onboarding. */
function boarding({ tables }: EngineState, nour: UserRow, stages: number) {
  tables.simulations["simulation-library"] = {
    id: "simulation-library",
    title: "Library Loans",
    businessDomain: "Public services",
  };
  const version = Object.values(tables.versions)[0]!;
  tables.versions["version-library"] = {
    ...structuredClone(version),
    id: "version-library",
    simulationId: "simulation-library",
    difficulty: "beginner",
    estimatedSprints: 2,
    description: "A city library moves its loans from cards to a web service.",
  };
  const id = "enrollment-library";
  tables.enrollments[id] = {
    id,
    learnerId: nour.id,
    simulationId: "simulation-library",
    versionId: "version-library",
    track: "frontend",
    status: "onboarding",
    createdAt: at("12-13T09:00"),
    mainRevision: 1,
    pauses: [],
  };
  Object.assign(
    tables.genesisConfirmations,
    confirmedStages(id, stages, at("12-13T10:00")),
  );
}

const GOALS = [
  "Couriers and depots are in the system.",
  "Dispatchers can plan the routes of a day.",
  "Customers can follow their delivery.",
];

/**
 * Puts closed sprints before the current one, two weeks each, the last one closed on
 * 10 December. `checks` says for each sprint whether its knowledge check is done.
 */
function closeSprints(
  { tables }: EngineState,
  courier: EnrollmentRow,
  checks: ("ready" | "done")[],
) {
  const [current] = Object.values(tables.sprints);
  current!.sprintNo = checks.length + 1;
  current!.startedAt = at("12-13T07:00");
  courier.currentSprintNo = checks.length + 1;
  for (const notification of Object.values(tables.notifications)) {
    if (notification.type === "sprint_transition") {
      notification.title = `Sprint ${checks.length + 1} has started`;
    }
  }

  const end = Date.parse(at("12-10T14:20"));
  const day = (days: number) => new Date(end - days * DAY).toISOString();
  courier.createdAt = day(14 * checks.length + 1);
  courier.activatedAt = day(14 * checks.length);
  checks.forEach((state, index) => {
    const sprintNo = index + 1;
    const age = 14 * (checks.length - sprintNo);
    const sprintId = `sprint-courier-${sprintNo}`;
    const checkId = `check-courier-${sprintNo}`;
    tables.sprints[sprintId] = {
      id: sprintId,
      enrollmentId: courier.id,
      sprintNo,
      goal: GOALS[index]!,
      status: "closed",
      startedAt: day(age + 14),
      closedAt: day(age),
      completedPoints: 18 + sprintNo,
    };
    tables.knowledgeChecks[checkId] = {
      id: checkId,
      enrollmentId: courier.id,
      sprintId,
      createdAt: day(age),
    };
    if (state === "done") {
      const attemptId = `attempt-courier-${sprintNo}`;
      tables.quizAttempts[attemptId] = {
        id: attemptId,
        knowledgeCheckId: checkId,
        attemptNo: 1,
        status: "submitted",
        scorePct: 80,
        submittedAt: day(age),
      };
    }
  });
}

/** Onboarding is the only enrollment, so there is no shift window yet. */
const onlyBoarding = (stages: number) => () =>
  variant((state, nour) => {
    newcomer(state, nour);
    boarding(state, nour, stages);
  });

/** Mock states of the "dashboard" area. Only the task that builds this area adds scenarios. */
export const dashboard: Scenarios = {
  "dashboard.empty": () => variant(newcomer),
  "dashboard.unverified": () =>
    variant((state, nour) => {
      newcomer(state, nour);
      delete nour.emailVerifiedAt;
    }),
  "dashboard.onboarding": onlyBoarding(2),
  "dashboard.two-active": () =>
    variant((state, nour, courier) => {
      closeSprints(state, courier, ["ready"]);
      boarding(state, nour, 4);
    }),
  "dashboard.paused": () =>
    variant((state, _, courier) => {
      closeSprints(state, courier, ["done"]);
      courier.status = "paused";
      courier.pauses = [{ from: Date.parse(at("12-13T15:00")) }];
    }),
  "dashboard.completed": () =>
    variant((state, _, courier) => {
      closeSprints(state, courier, ["done", "done", "done"]);
      const { tables } = state;
      // All three sprints are behind it: the running one and its tickets go.
      for (const [id, { status }] of Object.entries(tables.sprints)) {
        if (status !== "closed") delete tables.sprints[id];
      }
      tables.tickets = {};
      for (const [id, { type }] of Object.entries(tables.notifications)) {
        if (type !== "account") delete tables.notifications[id];
      }
      courier.currentSprintNo = 3;
      courier.status = "completed";
      courier.completedAt = at("12-10T14:20");
    }),

  /** For tests only: the last step of onboarding is open. */
  "dashboard.stages-confirmed": onlyBoarding(6),
  /** For tests only: two checks wait, and the first sprint is the oldest. */
  "dashboard.several-checks": () =>
    variant((state, _, courier) => {
      closeSprints(state, courier, ["ready", "ready"]);
    }),
};
