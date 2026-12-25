import type { EnrollmentId, GenesisStage, UserRole } from "../../../contracts";
import { createIds, createRandom } from "../engine/random";
import type {
  EngineState,
  GenesisConfirmationRow,
  NotificationRow,
  PeerStage,
  TicketRow,
  VersionRow,
} from "../engine/tables";

export const DEFAULT_SEED = "default";

/** The password of every seeded user. Demo data: it opens nothing but this mock. */
export const DEMO_PASSWORD = "Demo-Pass1";
/** Written out, because a seed is made without waiting and always the same. */
const DEMO_PASSWORD_HASH =
  "pbkdf2-sha256$100000$d29ya3NpbS1kZW1vLTIwMjY=$0/j1LLg2yqnL0zw2aKUZ/ft4tIs2vWzfSLWqNCw+Jmk=";

/** Sunday 13 December 2026, 09:00 in Cairo: the first morning of the sprint. */
const START = "2026-12-13T07:00:00.000Z";

type TicketSource = Omit<
  TicketRow,
  | "id"
  | "enrollmentId"
  | "sprintId"
  | "displayKey"
  | "acceptanceCriteria"
  | "facts"
  | "parentTicketId"
  | "peerPlan"
> & {
  /** The number of the parent ticket. */
  parent?: number;
  number: number;
  criteria: string[];
  facts?: TicketRow["facts"];
};

const PEER = {
  agentRole: "peer_developer",
  displayName: "Salma Farouk",
} as const;

/** The path that every peer ticket of this seed was written for (FR-26). */
const PEER_STAGES: PeerStage[] = [
  { column: "to_do", businessMinutes: 240 },
  { column: "in_progress", businessMinutes: 480 },
  { column: "code_review", businessMinutes: 120 },
  { column: "in_qa", businessMinutes: 60 },
  { column: "done" },
];

/**
 * A learner and a peer ticket in every column, one blocked ticket, one incident and one
 * buffer task. One learner ticket is In Progress, so one more fits under the limit of 2.
 */
const TICKETS: TicketSource[] = [
  {
    number: 30,
    type: "buffer",
    title: "Tidy up the error messages",
    description:
      "Give every error response of the deliveries API the same shape.",
    criteria: ["Every 4xx response has a code and a message."],
    storyPoints: 2,
    kanbanColumn: "backlog",
    owner: "learner",
    required: false,
  },
  {
    number: 24,
    type: "story",
    title: "Filter deliveries by courier",
    description: "Dispatchers want to see the deliveries of one courier.",
    criteria: [
      "The list accepts a courier id.",
      "An unknown courier gives an empty list.",
    ],
    storyPoints: 3,
    kanbanColumn: "backlog",
    owner: "learner",
    required: false,
    facts: { planned: true },
  },
  {
    number: 25,
    type: "story",
    title: "Courier list screen",
    description: "Show all couriers with their current load.",
    criteria: ["The list shows name and open deliveries."],
    storyPoints: 3,
    kanbanColumn: "backlog",
    owner: "peer",
    assignee: PEER,
    required: false,
  },
  {
    number: 14,
    type: "story",
    title: "Validate the delivery status",
    description: "A delivery can only move to the next status, never back.",
    criteria: [
      "A status that goes back is refused with 409.",
      "An unknown delivery gives 404.",
    ],
    storyPoints: 5,
    kanbanColumn: "to_do",
    owner: "learner",
    required: true,
    dueOn: "2026-12-16",
    facts: { planned: true },
  },
  {
    number: 9,
    type: "story",
    title: "Send a message on delivery",
    description: "The customer gets a text message when the parcel arrives.",
    criteria: ["One message is sent for each delivery."],
    storyPoints: 3,
    kanbanColumn: "to_do",
    owner: "learner",
    required: true,
    dueOn: "2026-12-17",
    blockedReason: "Waiting for the API key of the message provider.",
    facts: { planned: true },
  },
  {
    number: 22,
    type: "incident",
    title: "Map service does not answer",
    description:
      "Route planning fails because the external map service is down.",
    criteria: ["Planning falls back to the last known route."],
    storyPoints: 3,
    kanbanColumn: "to_do",
    owner: "learner",
    required: false,
    dueOn: "2026-12-14",
    facts: { planned: true },
  },
  {
    number: 15,
    type: "story",
    title: "Delivery detail screen",
    description: "Show one delivery with its history.",
    criteria: ["The history is in order of time."],
    storyPoints: 3,
    kanbanColumn: "to_do",
    owner: "peer",
    assignee: PEER,
    required: true,
    dueOn: "2026-12-16",
  },
  {
    number: 12,
    type: "story",
    title: "Create a delivery",
    description:
      "A dispatcher creates a delivery with an address and a time window.",
    criteria: [
      "The time window is checked.",
      "The new delivery is returned with 201.",
    ],
    storyPoints: 5,
    kanbanColumn: "in_progress",
    owner: "learner",
    required: true,
    dueOn: "2026-12-15",
  },
  {
    number: 13,
    type: "story",
    title: "Create delivery form",
    description: "The form that uses the new endpoint.",
    criteria: ["Errors show next to their field."],
    storyPoints: 3,
    kanbanColumn: "in_progress",
    owner: "peer",
    assignee: PEER,
    required: true,
    dueOn: "2026-12-15",
  },
  {
    number: 8,
    type: "bug",
    title: "Wrong time zone in the delivery list",
    description: "Times show in UTC instead of the time zone of the depot.",
    parent: 6,
    criteria: ["Times show in the time zone of the depot."],
    storyPoints: 2,
    kanbanColumn: "code_review",
    owner: "learner",
    required: false,
    dueOn: "2026-12-14",
    facts: { openPr: true, latestRunPassed: true },
  },
  {
    number: 10,
    type: "story",
    title: "Depot switcher",
    description: "Choose the depot in the header.",
    criteria: ["The choice is kept over a reload."],
    storyPoints: 2,
    kanbanColumn: "code_review",
    owner: "peer",
    assignee: PEER,
    required: false,
  },
  {
    number: 6,
    type: "story",
    title: "List the deliveries of today",
    description: "The start screen of the dispatcher.",
    criteria: ["Only the deliveries of today are listed."],
    storyPoints: 3,
    kanbanColumn: "in_qa",
    owner: "learner",
    required: true,
    dueOn: "2026-12-14",
    facts: { openPr: true, latestRunPassed: true, approved: true },
  },
  {
    number: 7,
    type: "story",
    title: "Delivery list table",
    description: "The table for the new endpoint.",
    criteria: ["The table sorts by time."],
    storyPoints: 3,
    kanbanColumn: "in_qa",
    owner: "peer",
    assignee: PEER,
    required: true,
  },
  {
    number: 3,
    type: "story",
    title: "Health check endpoint",
    description: "Operations can see whether the service runs.",
    criteria: ["The endpoint answers 200 with the version."],
    storyPoints: 1,
    kanbanColumn: "done",
    owner: "learner",
    required: true,
  },
  {
    number: 4,
    type: "story",
    title: "Application shell",
    description: "Header, navigation and an empty start screen.",
    criteria: ["The shell works at 1280 × 720."],
    storyPoints: 2,
    kanbanColumn: "done",
    owner: "peer",
    assignee: PEER,
    required: true,
  },
];

const TRACKS: VersionRow["tracks"] = [
  {
    track: "frontend",
    languages: ["TypeScript", "React"],
    testTools: ["Vitest", "React Testing Library", "ESLint"],
    summary: "Build the dispatcher screens on top of the deliveries API.",
  },
  {
    track: "backend",
    languages: ["Python", "FastAPI"],
    testTools: ["pytest", "httpx", "ruff"],
    summary: "Build the deliveries API that the dispatcher screens use.",
  },
];

export const GENESIS_STAGES: GenesisStage[] = [1, 2, 3, 4, 5, 6];

/** The rows for the first stages of an enrollment, under their keys. */
export const confirmedStages = (
  enrollmentId: EnrollmentId,
  count: number,
  confirmedAt: string,
): Record<string, GenesisConfirmationRow> =>
  Object.fromEntries(
    GENESIS_STAGES.slice(0, count).map((stage) => [
      `${enrollmentId}:${stage}`,
      { enrollmentId, stage, confirmedAt },
    ]),
  );

/** What the first day of the sprint left in the inbox. Every link leads to a page that exists. */
const notificationsFor = (
  enrollmentId: EnrollmentId,
): Omit<NotificationRow, "id" | "userId">[] => [
  {
    enrollmentId,
    type: "review_verdict",
    title: "SIM-6 was approved",
    body: "The Tech Lead approved your pull request. It is with QA now.",
    linkPath: `/w/${enrollmentId}`,
    createdAt: "2026-12-13T12:40:00.000Z",
  },
  {
    enrollmentId,
    type: "incident",
    title: "SIM-22: the map service does not answer",
    body: "Route planning fails. The ticket is in To Do.",
    linkPath: `/w/${enrollmentId}`,
    createdAt: "2026-12-13T10:15:00.000Z",
  },
  {
    enrollmentId,
    type: "sprint_transition",
    title: "Sprint 1 has started",
    body: "The Scrum Master planned your first tickets.",
    linkPath: `/w/${enrollmentId}`,
    createdAt: "2026-12-13T07:05:00.000Z",
    readAt: "2026-12-13T07:20:00.000Z",
  },
  {
    type: "account",
    title: "Welcome to WorkSim",
    body: "Add a short bio and your skills to your profile.",
    linkPath: "/settings/profile",
    createdAt: "2026-12-13T07:00:00.000Z",
    readAt: "2026-12-13T07:02:00.000Z",
  },
];

/** The same seed id always gives the same data, ids included. */
export function createSeed(seedId: string): EngineState {
  const id = createIds(createRandom(`ids:${seedId}`));
  const userId = id();
  const simulationId = id();
  const versionId = id();
  const enrollmentId = id();
  const sprintId = id();

  const ticketIds = new Map(TICKETS.map(({ number }) => [number, id()]));
  const tickets = TICKETS.map(
    ({ number, parent, criteria, facts = {}, ...ticket }): TicketRow => ({
      id: ticketIds.get(number)!,
      enrollmentId,
      sprintId,
      displayKey: `SIM-${number}`,
      acceptanceCriteria: criteria,
      facts,
      ...(parent && { parentTicketId: ticketIds.get(parent) }),
      ...(ticket.kanbanColumn === "done" && { doneAt: START }),
      ...(ticket.owner === "peer" && {
        peerPlan: { stages: PEER_STAGES, columnSince: START },
      }),
      ...ticket,
    }),
  );

  /** For the other shells. They own no data yet (P10.1, P11.1). */
  const staff = [
    { role: "administrator", fullName: "Mariam Hassan", at: "admin" },
    { role: "proctor", fullName: "Karim Samir", at: "proctor" },
  ].map(({ role, fullName, at }) => ({
    id: id(),
    role: role as UserRole,
    fullName,
    email: `${at}@example.com`,
    emailVerifiedAt: START,
    passwordHash: DEMO_PASSWORD_HASH,
    skillTags: [],
    theme: "system" as const,
    emailDigestEnabled: false,
    status: "active" as const,
    shiftVersions: [],
  }));

  // From a generator of their own, so that the ids above stay as they are.
  const notificationId = createIds(createRandom(`notifications:${seedId}`));
  const notifications = notificationsFor(enrollmentId).map(
    (row): NotificationRow => ({ id: notificationId(), userId, ...row }),
  );

  // Cloned, so that two engines never share an object of this module.
  return structuredClone<EngineState>({
    seedId,
    sessionUserId: userId,
    identity: {
      failedLogins: {},
      lockedUntil: {},
      verificationSentAt: {},
      pendingLink: null,
    },
    tables: {
      users: {
        [userId]: {
          id: userId,
          fullName: "Nour Adel",
          email: "nour.adel@example.com",
          emailVerifiedAt: START,
          passwordHash: DEMO_PASSWORD_HASH,
          role: "learner",
          status: "active",
          bio: "Backend developer in training, with a soft spot for clear APIs.",
          skillTags: ["Python", "FastAPI", "SQL"],
          theme: "system",
          emailDigestEnabled: false,
          shiftVersions: [
            {
              timezone: "Africa/Cairo",
              shiftStart: "09:00",
              workdays: [0, 1, 2, 3, 4],
              effectiveFrom: Date.parse(START),
            },
          ],
        },
        ...Object.fromEntries(staff.map((user) => [user.id, user])),
      },
      oneTimeTokens: {},
      federatedIdentities: {},
      simulations: {
        [simulationId]: {
          id: simulationId,
          title: "Courier Dispatch",
          businessDomain: "Logistics",
        },
      },
      versions: {
        [versionId]: {
          id: versionId,
          simulationId,
          versionNo: 1,
          status: "published",
          difficulty: "intermediate",
          estimatedSprints: 3,
          baselineCompetencies: [
            "REST APIs",
            "Git basics",
            "Automated tests",
            "SQL",
          ],
          description:
            "A small courier company replaces its paper schedule with a dispatch system.",
          tracks: TRACKS,
        },
      },
      enrollments: {
        [enrollmentId]: {
          id: enrollmentId,
          learnerId: userId,
          simulationId,
          versionId,
          track: "backend",
          status: "active",
          currentSprintNo: 1,
          createdAt: START,
          mainRevision: 41,
          pauses: [],
        },
      },
      genesisConfirmations: confirmedStages(enrollmentId, 6, START),
      sprints: {
        [sprintId]: {
          id: sprintId,
          enrollmentId,
          sprintNo: 1,
          goal: "Dispatchers can create a delivery and follow its status.",
          status: "active",
        },
      },
      knowledgeChecks: {},
      quizAttempts: {},
      tickets: Object.fromEntries(tickets.map((ticket) => [ticket.id, ticket])),
      activity: {},
      workingCopies: {},
      files: {},
      runs: {},
      pullRequests: {},
      revisions: {},
      rounds: {},
      comments: {},
      portfolios: {},
      metrics: {},
      notifications: Object.fromEntries(
        notifications.map((row) => [row.id, row]),
      ),
    },
  });
}
