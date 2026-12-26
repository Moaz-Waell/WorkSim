import {
  ApiError,
  type EnrollmentStatus,
  type EnrollmentView,
  type EnrollRequest,
  type SimulationId,
  type UserId,
} from "../../../contracts";
import {
  PEER,
  PEER_STAGES,
  SPRINT_PLANS,
  type StoryTemplate,
} from "../fixtures/catalog";

import type {
  EnrollmentRow,
  SprintRow,
  Tables,
  TicketRow,
  VersionRow,
} from "./tables";

const OPEN: EnrollmentStatus[] = ["onboarding", "active", "paused"];
/** FR-14 */
const MAX_OPEN = 2;

/** What counts for the limits: completed and withdrawn enrollments do not (FR-14, FR-15). */
export const openEnrollments = (
  tables: Tables,
  learnerId: UserId,
): EnrollmentRow[] =>
  Object.values(tables.enrollments).filter(
    (row) => row.learnerId === learnerId && OPEN.includes(row.status),
  );

/** The version that the catalog shows and a new enrollment is pinned to (ADR-018). */
export function publishedVersion(
  tables: Tables,
  simulationId: SimulationId,
): VersionRow | undefined {
  return Object.values(tables.versions)
    .filter(
      (row) => row.simulationId === simulationId && row.status === "published",
    )
    .sort((a, b) => b.versionNo - a.versionNo)[0];
}

interface Enrolling extends EnrollRequest {
  learnerId: UserId;
  /** In ms since 1970. */
  now: number;
  /** A scenario passes its own, so that it is always the same. */
  newId?: () => string;
}

/** The rules of UC-10, step 6. The order decides which refusal the learner reads (R10). */
function eligibleVersion(
  tables: Tables,
  { learnerId, simulationId, track }: Enrolling,
): VersionRow {
  if (!tables.users[learnerId]?.emailVerifiedAt) {
    throw new ApiError("EmailNotVerified");
  }
  const version = publishedVersion(tables, simulationId);
  if (!version?.tracks.some((offer) => offer.track === track)) {
    throw new ApiError("NotFound");
  }
  const open = openEnrollments(tables, learnerId);
  // CD-28 has no list of `rule` values: both are provisional (G-UI-4).
  if (open.some((row) => row.simulationId === simulationId)) {
    throw new ApiError("EnrollmentLimit", { rule: "one_per_simulation" });
  }
  if (open.length >= MAX_OPEN) {
    throw new ApiError("EnrollmentLimit", { rule: "max_two_active" });
  }
  return version;
}

/**
 * Checks the rules, then creates the enrollment with its sprints and the Backlog of Sprint 1
 * (UC-10, steps 6 to 8). Squad, channels and repository have no tables yet. It works on the
 * draft of one `engine.write`, so an error at any point leaves nothing behind (A7).
 */
export function createEnrollment(
  tables: Tables,
  request: Enrolling,
): EnrollmentRow {
  const version = eligibleVersion(tables, request);
  const { learnerId, simulationId, track, now } = request;
  const newId = request.newId ?? (() => crypto.randomUUID());
  const createdAt = new Date(now).toISOString();
  const { title } = tables.simulations[simulationId]!;
  const plan = SPRINT_PLANS[title];
  if (!plan) throw new Error(`"${title}" has no sprint plan`);

  const enrollment: EnrollmentRow = {
    id: newId(),
    learnerId,
    simulationId,
    versionId: version.id,
    track,
    status: "onboarding",
    createdAt,
    mainRevision: 0,
    pauses: [],
  };
  tables.enrollments[enrollment.id] = enrollment;

  const sprints = plan.goals.map((goal, index): SprintRow => {
    const sprint: SprintRow = {
      id: newId(),
      enrollmentId: enrollment.id,
      sprintNo: index + 1,
      goal,
      status: "planned",
    };
    tables.sprints[sprint.id] = sprint;
    return sprint;
  });

  const addTicket = (
    template: StoryTemplate,
    index: number,
    own: Pick<TicketRow, "type" | "owner" | "required">,
  ) => {
    const ticket: TicketRow = {
      ...own,
      id: newId(),
      enrollmentId: enrollment.id,
      sprintId: sprints[0]!.id,
      displayKey: `SIM-${index + 1}`,
      kanbanColumn: "backlog",
      title: template.title,
      description: template.description,
      storyPoints: template.points,
      acceptanceCriteria: [...template.criteria],
      facts: {},
      ...(own.owner === "peer" && {
        assignee: { ...PEER },
        peerPlan: {
          stages: structuredClone(PEER_STAGES),
          columnSince: createdAt,
        },
      }),
    };
    tables.tickets[ticket.id] = ticket;
  };
  plan.stories.forEach((template, index) =>
    addTicket(template, index, {
      type: "story",
      // The peer works on the other track (FR-13).
      owner: template.track === track ? "learner" : "peer",
      required: true,
    }),
  );
  addTicket(plan.buffer, plan.stories.length, {
    type: "buffer",
    owner: "learner",
    required: false,
  });
  return enrollment;
}

export function toEnrollmentView(
  tables: Tables,
  row: EnrollmentRow,
): EnrollmentView {
  const version = tables.versions[row.versionId]!;
  return {
    id: row.id,
    simulationId: row.simulationId,
    simulationTitle: tables.simulations[row.simulationId]!.title,
    versionNo: version.versionNo,
    track: row.track,
    status: row.status,
    ...(row.currentSprintNo && { currentSprintNo: row.currentSprintNo }),
    estimatedSprints: version.estimatedSprints,
    createdAt: row.createdAt,
  };
}
