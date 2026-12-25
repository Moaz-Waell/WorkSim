import type { Difficulty, TrackType, TrackView } from "../../../contracts";
import { createIds, createRandom } from "../engine/random";
import type {
  PeerStage,
  SimulationRow,
  TicketRow,
  VersionRow,
} from "../engine/tables";

/** One story of `ticket_templates`. Who works on it depends on the track of the enrollment. */
export interface StoryTemplate {
  /** The buffer task has none: it is always the learner's (FR-25). */
  track?: TrackType;
  title: string;
  description: string;
  criteria: string[];
  points: number;
}

/** What an enrollment starts with (UC-10): a goal for each sprint and the work of Sprint 1. */
export interface SprintPlan {
  goals: [string, string, string];
  stories: StoryTemplate[];
  buffer: StoryTemplate;
}

/** FR-35: the profile of a track is the same in every simulation. */
export const trackOffers = (frontend: string, backend: string): TrackView[] => [
  {
    track: "frontend",
    languages: ["TypeScript", "React"],
    testTools: ["Vitest", "React Testing Library", "jsdom", "ESLint"],
    summary: frontend,
  },
  {
    track: "backend",
    languages: ["Python", "FastAPI"],
    testTools: ["pytest", "httpx", "SQLite in-memory", "ruff"],
    summary: backend,
  },
];

export const PEER: NonNullable<TicketRow["assignee"]> = {
  agentRole: "peer_developer",
  displayName: "Salma Farouk",
};

/** The authored path of a peer story (FR-26). It starts with sprint planning. */
export const PEER_STAGES: PeerStage[] = [
  { column: "to_do", businessMinutes: 240 },
  { column: "in_progress", businessMinutes: 480 },
  { column: "code_review", businessMinutes: 120 },
  { column: "in_qa", businessMinutes: 60 },
  { column: "done" },
];

type Story = [
  title: string,
  description: string,
  points: number,
  ...criteria: string[],
];

const story =
  (track?: TrackType) =>
  ([title, description, points, ...criteria]: Story): StoryTemplate => ({
    ...(track && { track }),
    title,
    description,
    points,
    criteria,
  });

const plan = (
  goals: SprintPlan["goals"],
  frontend: [Story, Story, Story],
  backend: [Story, Story, Story],
  buffer: Story,
): SprintPlan => ({
  goals,
  stories: [
    ...backend.map(story("backend")),
    ...frontend.map(story("frontend")),
  ],
  buffer: story()(buffer),
});

interface Source {
  title: string;
  businessDomain: string;
  difficulty: Difficulty;
  description: string;
  baselineCompetencies: string[];
  frontend: string;
  backend: string;
}

/** The five simulations next to Courier Dispatch, which `seed.ts` holds (R12). */
const SOURCES: Source[] = [
  {
    title: "Food Delivery Platform",
    businessDomain: "Food & Retail",
    difficulty: "intermediate",
    description:
      "A group of neighbourhood restaurants wants one place to take orders, instead of a phone in every kitchen.",
    baselineCompetencies: [
      "REST APIs",
      "Git basics",
      "Automated tests",
      "Form validation",
    ],
    frontend: "Build the menu, the cart and the order status for customers.",
    backend: "Build the API for menus, orders and the status of each order.",
  },
  {
    title: "Clinic Appointments",
    businessDomain: "Healthcare",
    difficulty: "intermediate",
    description:
      "A clinic with six doctors moves its appointment book online, so that patients can book without calling.",
    baselineCompetencies: [
      "REST APIs",
      "Git basics",
      "Dates and time zones",
      "Automated tests",
      "SQL",
    ],
    frontend: "Build the calendar and the booking form for patients.",
    backend:
      "Build the API for free slots and bookings, without double bookings.",
  },
  {
    title: "Expense Claims",
    businessDomain: "Fintech",
    difficulty: "beginner",
    description:
      "A company of 80 people replaces its expense spreadsheet with claims that a manager can approve.",
    baselineCompetencies: [
      "Git basics",
      "Functions and data types",
      "HTTP basics",
      "Reading test results",
    ],
    frontend: "Build the claim form and the list that a manager works through.",
    backend: "Build the API that stores claims and applies the approval rules.",
  },
  {
    title: "Campus Library",
    businessDomain: "Education",
    difficulty: "beginner",
    description:
      "A university library lets students search its books, reserve a copy and see when a loan ends.",
    baselineCompetencies: [
      "Git basics",
      "Lists and filters",
      "HTTP basics",
      "Reading test results",
    ],
    frontend: "Build the search, the book page and the list of loans.",
    backend: "Build the API for books, copies, reservations and loans.",
  },
  {
    title: "Event Ticketing",
    businessDomain: "Entertainment",
    difficulty: "advanced",
    description:
      "A concert hall sells its own tickets. Hundreds of people want the same seats in the first minute.",
    baselineCompetencies: [
      "REST APIs",
      "Automated tests",
      "Concurrency",
      "Database transactions",
      "Git branches",
    ],
    frontend: "Build the seat map, the checkout and the ticket page.",
    backend:
      "Build the API that holds seats, sells them once and issues tickets.",
  },
];

/** Not published yet, so no learner may see it (ADR-018). */
const DRAFT: Omit<VersionRow, "id" | "simulationId"> = {
  versionNo: 2,
  status: "draft",
  difficulty: "advanced",
  estimatedSprints: 4,
  baselineCompetencies: ["REST APIs", "Concurrency", "Message queues"],
  description: "Draft: the concert hall also resells returned tickets.",
  tracks: trackOffers(
    "Draft: build the resale screens.",
    "Draft: build the resale API.",
  ),
};
const DRAFT_OF = "Event Ticketing";

/** Ids from a generator of its own, so that the ids of the default seed stay as they are. */
export function catalogRows(seedId: string): {
  simulations: Record<string, SimulationRow>;
  versions: Record<string, VersionRow>;
} {
  const id = createIds(createRandom(`catalog:${seedId}`));
  const simulations: SimulationRow[] = [];
  const versions: VersionRow[] = [];
  for (const source of SOURCES) {
    const { title, businessDomain, frontend, backend, ...version } = source;
    const simulationId = id();
    simulations.push({ id: simulationId, title, businessDomain });
    versions.push({
      ...version,
      id: id(),
      simulationId,
      versionNo: 1,
      status: "published",
      estimatedSprints: 3,
      tracks: trackOffers(frontend, backend),
    });
    if (title === DRAFT_OF) versions.push({ ...DRAFT, id: id(), simulationId });
  }
  const byId = <Row extends { id: string }>(rows: Row[]) =>
    Object.fromEntries(rows.map((row) => [row.id, row]));
  return { simulations: byId(simulations), versions: byId(versions) };
}

/**
 * The templates of each simulation, by title. They stand for `sprint_templates` and
 * `ticket_templates`, which have no table in the mock: no screen reads them.
 */
export const SPRINT_PLANS: Record<string, SprintPlan> = {
  "Courier Dispatch": plan(
    [
      "Dispatchers can create a delivery and follow its status.",
      "Every delivery has a courier and a planned route.",
      "Customers can follow their parcel on their own.",
    ],
    [
      [
        "Delivery list screen",
        "The start screen of the dispatcher shows the deliveries of today.",
        3,
        "The list shows address, time window and status.",
        "An empty day shows a short message.",
      ],
      [
        "Create delivery form",
        "A dispatcher enters an address and a time window.",
        5,
        "Errors show next to their field.",
        "The new delivery appears in the list.",
      ],
      [
        "Delivery detail screen",
        "Show one delivery with the history of its status.",
        3,
        "The history is in order of time.",
      ],
    ],
    [
      [
        "List the deliveries of today",
        "The dispatcher screen needs the deliveries of one day.",
        3,
        "Only the deliveries of today are listed.",
        "They are in order of their time window.",
      ],
      [
        "Create a delivery",
        "A delivery has an address and a time window.",
        5,
        "A time window that ends before it starts is refused with 422.",
        "The new delivery is returned with 201.",
      ],
      [
        "Validate the delivery status",
        "A delivery can only move to the next status, never back.",
        5,
        "A status that goes back is refused with 409.",
        "An unknown delivery gives 404.",
      ],
    ],
    [
      "Tidy up the error messages",
      "Every message says what happened and what to do.",
      2,
      "No message shows a technical term only.",
    ],
  ),
  "Food Delivery Platform": plan(
    [
      "Customers can read a menu and place an order.",
      "The kitchen can accept an order and update its status.",
      "Customers can follow an order and repeat an old one.",
    ],
    [
      [
        "Menu screen",
        "Show the dishes of one restaurant by category.",
        3,
        "Each dish shows its name, price and category.",
        "A dish that is sold out can't be added.",
      ],
      [
        "Cart",
        "Customers collect dishes before they order.",
        5,
        "The total follows every change.",
        "A quantity of zero removes the dish.",
      ],
      [
        "Checkout form",
        "Ask for the delivery address and a phone number.",
        3,
        "Errors show next to their field.",
      ],
    ],
    [
      [
        "Read a menu",
        "Return the dishes of one restaurant.",
        3,
        "The dishes are grouped by category.",
        "An unknown restaurant gives 404.",
      ],
      [
        "Place an order",
        "Store an order with its dishes and quantities.",
        5,
        "An order without a dish is refused with 422.",
        "The new order is returned with 201.",
      ],
      [
        "Calculate the total",
        "The server decides the price, not the browser.",
        3,
        "A price that the client sends is ignored.",
      ],
    ],
    [
      "Format all prices the same way",
      "Prices show with two decimals and the currency.",
      1,
      "Every price has two decimals.",
    ],
  ),
  "Clinic Appointments": plan(
    [
      "Patients can see free slots and book one.",
      "Patients can move and cancel an appointment.",
      "The front desk sees the day of every doctor.",
    ],
    [
      [
        "Week calendar",
        "Show the free slots of one doctor for a week.",
        5,
        "Slots in the past are not offered.",
        "Times show in the time zone of the clinic.",
      ],
      [
        "Booking form",
        "Ask for the name and the reason of the visit.",
        3,
        "Errors show next to their field.",
      ],
      [
        "Booking confirmation",
        "Show the doctor, the date and the time after a booking.",
        2,
        "The page can be opened again with its address.",
      ],
    ],
    [
      [
        "List the free slots",
        "Return the free slots of a doctor between two dates.",
        5,
        "A booked slot is not listed.",
        "An unknown doctor gives 404.",
      ],
      [
        "Book a slot",
        "Store an appointment for a patient.",
        5,
        "A slot that is taken is refused with 409.",
        "The appointment is returned with 201.",
      ],
      [
        "Opening hours",
        "Slots exist only while the clinic is open.",
        3,
        "A slot outside the opening hours is refused with 422.",
      ],
    ],
    [
      "Name the time zone in every answer",
      "A time without a time zone is easy to misread.",
      2,
      "Every time has its time zone.",
    ],
  ),
  "Expense Claims": plan(
    [
      "Employees can submit a claim and see its status.",
      "Managers can approve or refuse a claim.",
      "Accounting can export the approved claims of a month.",
    ],
    [
      [
        "Claim form",
        "Employees enter the amount, the date and the reason.",
        3,
        "An amount of zero or less shows an error.",
        "A date in the future shows an error.",
      ],
      [
        "My claims",
        "List the claims of the signed-in employee.",
        3,
        "The newest claim comes first.",
      ],
      [
        "Claim status label",
        "Show the status of a claim as an icon and a word.",
        1,
        "The status can be read without colour.",
      ],
    ],
    [
      [
        "Submit a claim",
        "Store a claim with an amount, a date and a reason.",
        3,
        "An amount of zero or less is refused with 422.",
        "The new claim is returned with 201.",
      ],
      [
        "List my claims",
        "Return the claims of one employee.",
        2,
        "The claims of other people are not listed.",
      ],
      [
        "Limit for a single claim",
        "A claim above 500 needs a longer reason.",
        3,
        "A short reason above the limit is refused with 422.",
      ],
    ],
    [
      "Add sample claims for the demo",
      "The team wants to show the list with real-looking data.",
      1,
      "There is one claim in each status.",
    ],
  ),
  "Campus Library": plan(
    [
      "Students can search for a book and see its copies.",
      "Students can reserve a copy.",
      "Students can see their loans and extend one.",
    ],
    [
      [
        "Book search",
        "Search by title or author.",
        3,
        "The results follow the text.",
        "No result shows a short message.",
      ],
      [
        "Book page",
        "Show one book with its copies.",
        3,
        "Each copy shows whether it is free.",
      ],
      [
        "Filter by subject",
        "Narrow the results to one subject.",
        2,
        "The filter works together with the search.",
      ],
    ],
    [
      [
        "Search books",
        "Return the books that match a title or an author.",
        3,
        "Upper and lower case make no difference.",
        "An empty search returns the first page.",
      ],
      [
        "Show the copies of a book",
        "Return where each copy is and whether it is free.",
        2,
        "An unknown book gives 404.",
      ],
      [
        "Results in pages",
        "Return 20 books at a time.",
        3,
        "The answer says how many books there are in total.",
      ],
    ],
    [
      "Write the start guide",
      "A new teammate should be able to run the project.",
      1,
      "The guide has every command in order.",
    ],
  ),
  "Event Ticketing": plan(
    [
      "Visitors can choose seats and hold them for a few minutes.",
      "Visitors can pay, and no seat is sold twice.",
      "Staff can check tickets at the door.",
    ],
    [
      [
        "Seat map",
        "Show every seat of the hall and whether it is free.",
        8,
        "A seat can be chosen with the keyboard.",
        "A seat that is taken can't be chosen.",
      ],
      [
        "Hold timer",
        "Show how long the chosen seats are held.",
        3,
        "The seats are released when the time is over.",
      ],
      [
        "Seat summary",
        "List the chosen seats with their price.",
        2,
        "The total follows every change.",
      ],
    ],
    [
      [
        "Read the seat map",
        "Return every seat of an event with its status.",
        3,
        "An unknown event gives 404.",
      ],
      [
        "Hold seats",
        "Hold up to six seats for ten minutes.",
        8,
        "Two requests for the same seat: one gets it, the other gets 409.",
        "More than six seats are refused with 422.",
      ],
      [
        "Release expired holds",
        "A seat is free again when its hold is over.",
        5,
        "A hold that is over does not block a new one.",
      ],
    ],
    [
      "Measure the seat map",
      "The team wants to know how fast the seat map answers.",
      2,
      "The answer time is written to the log.",
    ],
  ),
};
