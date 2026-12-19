import { createIds, createRandom } from "../engine/random";
import type { EngineState, TicketRow, VersionRow } from "../engine/tables";

export const DEFAULT_SEED = "default";

/** Sunday 13 December 2026, 09:00 in Cairo: the first morning of the sprint. */
const START = "2026-12-13T07:00:00.000Z";

type TicketSource = Omit<
  TicketRow,
  "id" | "sprintId" | "key" | "acceptanceCriteria" | "facts"
> & {
  number: number;
  criteria: string[];
  facts?: TicketRow["facts"];
};

const PEER = { role: "peer_developer", name: "Salma Farouk" } as const;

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
    points: 2,
    column: "backlog",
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
    points: 3,
    column: "backlog",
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
    points: 3,
    column: "backlog",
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
    points: 5,
    column: "to_do",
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
    points: 3,
    column: "to_do",
    owner: "learner",
    required: true,
    dueOn: "2026-12-17",
    blocked: { reason: "Waiting for the API key of the message provider." },
    facts: { planned: true },
  },
  {
    number: 22,
    type: "incident",
    title: "Map service does not answer",
    description:
      "Route planning fails because the external map service is down.",
    criteria: ["Planning falls back to the last known route."],
    points: 3,
    column: "to_do",
    owner: "learner",
    required: true,
    dueOn: "2026-12-14",
    facts: { planned: true },
  },
  {
    number: 15,
    type: "story",
    title: "Delivery detail screen",
    description: "Show one delivery with its history.",
    criteria: ["The history is in order of time."],
    points: 3,
    column: "to_do",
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
    points: 5,
    column: "in_progress",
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
    points: 3,
    column: "in_progress",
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
    criteria: ["Times show in the time zone of the depot."],
    points: 2,
    column: "code_review",
    owner: "learner",
    required: true,
    dueOn: "2026-12-14",
    facts: { openPr: true, latestRunPassed: true },
  },
  {
    number: 10,
    type: "story",
    title: "Depot switcher",
    description: "Choose the depot in the header.",
    criteria: ["The choice is kept over a reload."],
    points: 2,
    column: "code_review",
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
    points: 3,
    column: "in_qa",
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
    points: 3,
    column: "in_qa",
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
    points: 1,
    column: "done",
    owner: "learner",
    required: true,
  },
  {
    number: 4,
    type: "story",
    title: "Application shell",
    description: "Header, navigation and an empty start screen.",
    criteria: ["The shell works at 1280 × 720."],
    points: 2,
    column: "done",
    owner: "peer",
    assignee: PEER,
    required: true,
  },
];

const TRACKS: VersionRow["tracks"] = [
  {
    type: "frontend",
    languages: ["TypeScript", "React"],
    testTools: ["Vitest", "React Testing Library", "ESLint"],
    summary: "Build the dispatcher screens on top of the deliveries API.",
  },
  {
    type: "backend",
    languages: ["Python", "FastAPI"],
    testTools: ["pytest", "httpx", "ruff"],
    summary: "Build the deliveries API that the dispatcher screens use.",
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

  const tickets = TICKETS.map(
    ({ number, criteria, facts = {}, ...ticket }): TicketRow => ({
      id: id(),
      sprintId,
      key: `SIM-${number}`,
      acceptanceCriteria: criteria,
      facts,
      ...ticket,
    }),
  );

  // Cloned, so that two engines never share an object of this module.
  return structuredClone<EngineState>({
    seedId,
    sessionUserId: userId,
    tables: {
      users: {
        [userId]: {
          id: userId,
          displayName: "Nour Adel",
          email: "nour.adel@example.com",
          emailVerified: true,
          role: "learner",
          status: "active",
          bio: "Backend developer in training, with a soft spot for clear APIs.",
          skills: ["Python", "FastAPI", "SQL"],
          uiTheme: "system",
          emailDigestEnabled: false,
          shiftVersions: [
            {
              timeZone: "Africa/Cairo",
              start: "09:00",
              workdays: [0, 1, 2, 3, 4],
              effectiveFrom: Date.parse(START),
            },
          ],
        },
      },
      simulations: {
        [simulationId]: {
          id: simulationId,
          title: "Courier Dispatch",
          domain: "Logistics",
          description:
            "A small courier company replaces its paper schedule with a dispatch system.",
          difficulty: "intermediate",
          sprintCount: 3,
          competencies: ["REST APIs", "Git basics", "Automated tests", "SQL"],
        },
      },
      versions: {
        [versionId]: {
          id: versionId,
          simulationId,
          number: 1,
          status: "published",
          tracks: TRACKS,
        },
      },
      enrollments: {
        [enrollmentId]: {
          id: enrollmentId,
          userId,
          versionId,
          track: "backend",
          status: "active",
          currentSprint: 1,
          startedAt: START,
          pauses: [],
        },
      },
      sprints: {
        [sprintId]: {
          id: sprintId,
          enrollmentId,
          number: 1,
          goal: "Dispatchers can create a delivery and follow its status.",
          status: "active",
        },
      },
      tickets: Object.fromEntries(tickets.map((ticket) => [ticket.id, ticket])),
      activity: {},
    },
  });
}
