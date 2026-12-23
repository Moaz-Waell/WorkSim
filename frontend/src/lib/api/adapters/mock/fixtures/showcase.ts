import type { EventType } from "../../../contracts";
import type { EngineState, TicketRow } from "../engine/tables";

import { createSeed } from "./seed";

/** Wednesday 16 December 2026, 15:30 in Cairo: shortly after SIM-14 was merged. */
export const SHOWCASE_NOW = Date.parse("2026-12-16T13:30:00Z");

const COPY_ID = "copy-sim-14";
const VISIBLE_RUN_ID = "run-sim-14-visible";
const QA_RUN_ID = "run-sim-14-qa";
const PR_ID = "pr-sim-14";
const FILE = "app/routes/deliveries.py";
const MODEL = "app/models/delivery.py";

/** Which records the public pages show. The ports have no search, so the ids are given. */
export const SHOWCASE = {
  slug: "nour-adel",
  storyTicket: "SIM-14",
  copyId: COPY_ID,
  file: FILE,
  visibleRunId: VISIBLE_RUN_ID,
  qaRunId: QA_RUN_ID,
  pullRequestId: PR_ID,
  finishedEnrollmentId: "enrollment-clinic",
  incidents: [
    { eventType: "external_service_outage", displayKey: "SIM-22" },
    { eventType: "upstream_dependency_delay", displayKey: "SIM-26" },
    { eventType: "scope_adjustment", displayKey: "SIM-41" },
  ] as const satisfies { eventType: EventType; displayKey: string }[],
};

const CODE = `@router.patch("/deliveries/{delivery_id}/status")
def change_status(
    delivery_id: int, change: StatusChange, deliveries: Deliveries
) -> Delivery:
    delivery = deliveries.find(delivery_id)
    if delivery is None:
        raise HTTPException(status_code=404)
    if not delivery.can_move_to(change.status):
        raise HTTPException(status_code=409)
    return deliveries.save(delivery.moved_to(change.status))
`;

const added = (code: string) =>
  code
    .trimEnd()
    .split("\n")
    .map((line) => `+${line}`)
    .join("\n");

const ROUTE_DIFF = `--- a/${FILE}
+++ b/${FILE}
@@ -40,0 +41,10 @@
${added(CODE)}
`;

const modelDiff = (body: string, count: number) => `--- a/${MODEL}
+++ b/${MODEL}
@@ -28,0 +29,${count} @@
+
+    def can_move_to(self, status: Status) -> bool:
${added(body)}
`;

const FIRST_TRY =
  "        return ORDER.index(status) == ORDER.index(self.status) + 1";
const FIXED = `        if self.status is Status.CANCELLED:
            return False
${FIRST_TRY}`;

/**
 * What visitors without an account see (§4.3.4): the learner of the default seed three days
 * later, in Sprint 2, with one ticket merged, and an earlier simulation that is completed.
 * Every value is demo data, and the pages that show it say so.
 */
export function createShowcase(): EngineState {
  const state = createSeed("showcase");
  const { tables } = state;
  const user = Object.values(tables.users).find(
    ({ role }) => role === "learner",
  )!;
  const enrollment = Object.values(tables.enrollments)[0]!;
  const sprint = Object.values(tables.sprints)[0]!;
  const byKey = (key: string) =>
    Object.values(tables.tickets).find(({ displayKey }) => displayKey === key)!;

  // Events never fire in Sprint 1 (FR-72), and this board has two of them.
  enrollment.currentSprintNo = 2;
  enrollment.mainRevision = 42;
  sprint.sprintNo = 2;

  const merged = "2026-12-16T13:05:00.000Z";
  const story = byKey(SHOWCASE.storyTicket);
  Object.assign(story, {
    kanbanColumn: "done",
    doneAt: merged,
    facts: {},
  } satisfies Partial<TicketRow>);

  const finishedId = SHOWCASE.finishedEnrollmentId;
  const finishedSprint = "sprint-clinic-3";
  const incident = (
    ticket: Pick<
      TicketRow,
      "id" | "enrollmentId" | "sprintId" | "displayKey" | "title"
    > &
      Partial<TicketRow> & { description: string },
  ): TicketRow => ({
    type: "incident",
    owner: "learner",
    kanbanColumn: "to_do",
    storyPoints: 2,
    required: false,
    acceptanceCriteria: [],
    facts: {},
    ...ticket,
  });
  for (const ticket of [
    incident({
      id: "ticket-sim-26",
      enrollmentId: enrollment.id,
      sprintId: sprint.id,
      displayKey: "SIM-26",
      title: "The courier list is late",
      description:
        "SIM-25 will be ready two days later than planned, and SIM-24 depends on it.",
    }),
    incident({
      id: "ticket-sim-41",
      enrollmentId: finishedId,
      sprintId: finishedSprint,
      displayKey: "SIM-41",
      title: "Appointments need a reason for the visit",
      description:
        "The clinic asked for one more field. The acceptance criteria have changed.",
      kanbanColumn: "done",
      doneAt: "2026-11-24T12:20:00.000Z",
    }),
  ]) {
    tables.tickets[ticket.id] = ticket;
  }

  // The learner's reply and the second round came later on the same day.
  tables.workingCopies[COPY_ID] = {
    id: COPY_ID,
    ticketId: story.id,
    enrollmentId: enrollment.id,
    status: "archived",
  };
  tables.files[`${COPY_ID}:${FILE}`] = {
    workingCopyId: COPY_ID,
    path: FILE,
    content: CODE,
    revision: 7,
  };
  tables.runs[VISIBLE_RUN_ID] = {
    id: VISIBLE_RUN_ID,
    enrollmentId: enrollment.id,
    kind: "visible",
    workingCopyId: COPY_ID,
    status: "passed",
    outputTruncated: false,
    durationMs: 1800,
    startedAt: "2026-12-16T07:52:00.000Z",
    results: [
      { name: "test_moves_to_the_next_status", outcome: "passed" },
      { name: "test_refuses_a_status_that_goes_back", outcome: "passed" },
      { name: "test_unknown_delivery_gives_404", outcome: "passed" },
    ],
  };
  tables.runs[QA_RUN_ID] = {
    id: QA_RUN_ID,
    enrollmentId: enrollment.id,
    kind: "qa",
    prRevisionId: "revision-2",
    status: "passed",
    outputTruncated: false,
    durationMs: 4200,
    startedAt: "2026-12-16T13:04:00.000Z",
    results: [
      {
        name: "test_cancelled_delivery_stays_cancelled",
        outcome: "passed",
        category: "Edge cases",
      },
      {
        name: "test_same_status_twice_is_refused",
        outcome: "passed",
        category: "Edge cases",
      },
      {
        name: "test_two_dispatchers_change_one_delivery",
        outcome: "passed",
        category: "Concurrency",
      },
      {
        name: "test_error_body_has_code_and_message",
        outcome: "passed",
        category: "API contract",
      },
    ],
  };

  tables.pullRequests[PR_ID] = {
    id: PR_ID,
    ticketId: story.id,
    enrollmentId: enrollment.id,
    status: "merged",
    currentRevisionNo: 2,
    mergedAt: merged,
  };
  tables.revisions["revision-1"] = {
    id: "revision-1",
    pullRequestId: PR_ID,
    revisionNo: 1,
    submittedAt: "2026-12-16T07:55:00.000Z",
    unifiedDiff: ROUTE_DIFF + modelDiff(FIRST_TRY, 3),
    baseRevision: 41,
    files: [
      { path: FILE, linesAdded: 10, linesRemoved: 0 },
      { path: MODEL, linesAdded: 3, linesRemoved: 0 },
    ],
  };
  tables.revisions["revision-2"] = {
    id: "revision-2",
    pullRequestId: PR_ID,
    revisionNo: 2,
    submittedAt: "2026-12-16T10:10:00.000Z",
    unifiedDiff: ROUTE_DIFF + modelDiff(FIXED, 5),
    incrementalDiff: `--- a/${MODEL}
+++ b/${MODEL}
@@ -30,0 +31,2 @@
+        if self.status is Status.CANCELLED:
+            return False
`,
    baseRevision: 41,
    files: [
      { path: FILE, linesAdded: 10, linesRemoved: 0 },
      { path: MODEL, linesAdded: 5, linesRemoved: 0 },
    ],
  };
  tables.rounds["round-1"] = {
    id: "round-1",
    pullRequestId: PR_ID,
    prRevisionId: "revision-1",
    roundNo: 1,
    kind: "llm",
    recordedVerdict: "request_changes",
    reviewedAt: "2026-12-16T08:40:00.000Z",
  };
  tables.rounds["round-2"] = {
    id: "round-2",
    pullRequestId: PR_ID,
    prRevisionId: "revision-2",
    roundNo: 2,
    kind: "llm",
    recordedVerdict: "approve",
    reviewedAt: "2026-12-16T13:03:00.000Z",
  };
  tables.comments["comment-1"] = {
    id: "comment-1",
    reviewRoundId: "round-1",
    pullRequestId: PR_ID,
    filePath: MODEL,
    line: 31,
    severity: "blocking",
    downgraded: false,
    body: "A cancelled delivery can still move on, because this only compares positions. Refuse it, and add a test for it.",
    createdAt: "2026-12-16T08:40:00.000Z",
    resolved: true,
    replies: [
      {
        body: "Cancelled deliveries are refused now, and there is a test.",
        createdAt: "2026-12-16T10:08:00.000Z",
      },
    ],
  };

  tables.simulations["simulation-clinic"] = {
    id: "simulation-clinic",
    title: "Clinic Appointments",
    businessDomain: "Healthcare",
  };
  tables.enrollments[finishedId] = {
    id: finishedId,
    learnerId: user.id,
    simulationId: "simulation-clinic",
    versionId: "version-clinic",
    track: "backend",
    status: "completed",
    currentSprintNo: 3,
    createdAt: "2026-10-18T07:00:00.000Z",
    completedAt: "2026-11-26T13:40:00.000Z",
    mainRevision: 31,
    pauses: [],
  };
  tables.sprints[finishedSprint] = {
    id: finishedSprint,
    enrollmentId: finishedId,
    sprintNo: 3,
    goal: "Patients can book, move and cancel an appointment.",
    status: "closed",
  };
  tables.portfolios["portfolio-nour"] = {
    id: "portfolio-nour",
    userId: user.id,
    slug: SHOWCASE.slug,
    visibility: "public",
  };
  // Eight merged pull requests, 14 review rounds, 15 revisions and three events.
  tables.metrics[finishedId] = {
    enrollmentId: finishedId,
    computedAt: "2026-11-26T13:40:00.000Z",
    eventsHandled: 3,
    knowledgeScores: [
      { sprintNo: 1, scorePct: 80 },
      { sprintNo: 2, scorePct: 87.5 },
      { sprintNo: 3, scorePct: 100 },
    ],
    values: [
      { metric: "mt1", value: (7 / 8) * 100 },
      { metric: "mt2", value: 100 - 25 * (14 / 8 - 1) },
      { metric: "mt3", value: (13 / 15) * 100 },
      { metric: "mt4", value: (6 / 8) * 100 },
      { metric: "mt5", value: 82 },
      { metric: "mt6", value: (80 + 87.5 + 100) / 3 },
    ],
  };
  return state;
}
