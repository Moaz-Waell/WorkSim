import { afterEach, describe, expect, it, vi } from "vitest";

import { createMockApi } from "@/lib/api/adapters/mock/create-api";
import {
  createPersistence,
  STORAGE_KEY,
  type KeyValueStore,
} from "@/lib/api/adapters/mock/engine/persistence";
import { SimEngine } from "@/lib/api/adapters/mock/engine/sim-engine";
import type {
  EngineState,
  EnrollmentRow,
} from "@/lib/api/adapters/mock/engine/tables";
import { createState } from "@/lib/api/adapters/mock/fixtures/scenarios";
import { createSeed } from "@/lib/api/adapters/mock/fixtures/seed";
import { ApiError, type TrackType } from "@/lib/api/contracts";

const NOW = Date.parse("2026-12-14T08:00:00Z");
const TITLES = [
  "Courier Dispatch",
  "Food Delivery Platform",
  "Clinic Appointments",
  "Expense Claims",
  "Campus Library",
  "Event Ticketing",
];

/** Read from the seed of `origin/dev` at 37f15a9. Other tests and saved links rely on them. */
const IDS_BEFORE = {
  user: "a05da7e2-0bac-4b70-842e-cff7f5477e17",
  courier: "1f868131-9bba-4da6-8520-7ddbddc39e64",
  version: "397db0a5-d979-4f1d-8ca6-3f1e48dd9faf",
  enrollment: "5739b18c-069b-4716-8203-a85d6a73d908",
  ticket: "4622cb8f-6b45-4892-8803-b0def8580f79",
};

/** One saved state, and as many tabs as a test needs. */
function open(seedId: string, change: (state: EngineState) => void = () => {}) {
  const initial = createState(seedId);
  change(initial);
  const data = new Map<string, EngineState>([[STORAGE_KEY, initial]]);
  const store: KeyValueStore = {
    get: async (key) => structuredClone(data.get(key)),
    set: async (key, value) => void data.set(key, structuredClone(value)),
    keys: async () => [...data.keys()],
    delMany: async () => {},
  };
  const tab = () =>
    createMockApi(
      new SimEngine({
        persistence: createPersistence(store),
        seedId,
        now: () => NOW,
      }),
    );
  return { api: tab(), tab, saved: () => data.get(STORAGE_KEY)! };
}

const idOf = ({ tables }: EngineState, title: string) =>
  Object.values(tables.simulations).find((row) => row.title === title)!.id;

const refused = async (call: Promise<unknown>) => {
  const error: unknown = await call.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(ApiError);
  const { code, rule } = error as ApiError;
  return rule ? { code, rule } : { code };
};

const newRows = (
  before: EngineState,
  after: EngineState,
  table: keyof EngineState["tables"],
) =>
  Object.entries(after.tables[table])
    .filter(([id]) => !(id in before.tables[table]))
    .map(([, row]) => row as never);

afterEach(() => vi.restoreAllMocks());

describe("the six simulations (R12)", () => {
  it("come in this order, with everything that a card and the detail page show", async () => {
    const entries = await open("default").api.enrollment.catalog({});
    expect(entries.map(({ title }) => title)).toEqual(TITLES);
    expect(
      entries.map(({ businessDomain, difficulty }) => [
        businessDomain,
        difficulty,
      ]),
    ).toEqual([
      ["Logistics", "intermediate"],
      ["Food & Retail", "intermediate"],
      ["Healthcare", "intermediate"],
      ["Fintech", "beginner"],
      ["Education", "beginner"],
      ["Entertainment", "advanced"],
    ]);
    for (const entry of entries) {
      expect([4, 5]).toContain(entry.baselineCompetencies.length);
      expect(entry.estimatedSprints).toBe(3);
      expect(entry.versionNo).toBe(1);
      expect(
        entry.tracks.map(({ track, testTools }) => [track, testTools]),
      ).toEqual([
        ["frontend", ["Vitest", "React Testing Library", "jsdom", "ESLint"]],
        ["backend", ["pytest", "httpx", "SQLite in-memory", "ruff"]],
      ]);
      expect(new Set(entry.tracks.map(({ summary }) => summary)).size).toBe(2);
    }
  });

  it("hides the draft, which belongs to a published simulation", async () => {
    const { api, saved } = open("default");
    const drafts = Object.values(saved().tables.versions).filter(
      ({ status }) => status === "draft",
    );
    expect(drafts).toHaveLength(1);
    const [draft] = drafts;
    const shown = (await api.enrollment.catalog({})).find(
      ({ id }) => id === draft!.simulationId,
    )!;
    expect(shown.title).not.toBe("Courier Dispatch");
    expect(shown.versionNo).toBeLessThan(draft!.versionNo);
    expect(shown.description).not.toBe(draft!.description);
  });

  it("shows only the latest published version", async () => {
    const { api } = open("default", (state) => {
      for (const row of Object.values(state.tables.versions)) {
        row.status = "published";
      }
    });
    const entries = await api.enrollment.catalog({});
    expect(entries.map(({ title }) => title)).toEqual(TITLES);
    expect(entries.map(({ versionNo }) => versionNo)).toContain(2);
  });
});

describe("enroll creates exactly the rows of UC-10 (R11, AC6)", () => {
  const cases = TITLES.flatMap((title) =>
    (["frontend", "backend"] as const).map((track) => ({ title, track })),
  );

  it.each(cases)("$title, $track", async ({ title, track }) => {
    const { api, saved } = open("catalog.withdrawn");
    const before = structuredClone(saved());
    const simulationId = idOf(before, title);
    const view = await api.enrollment.enroll({ simulationId, track });
    const after = saved();

    const created = newRows(before, after, "enrollments") as EnrollmentRow[];
    expect(created).toEqual([
      {
        id: view.id,
        learnerId: before.sessionUserId,
        simulationId,
        versionId: expect.any(String),
        track,
        status: "onboarding",
        createdAt: new Date(NOW).toISOString(),
        mainRevision: 0,
        pauses: [],
      },
    ]);
    const version = after.tables.versions[created[0]!.versionId]!;
    expect(version).toMatchObject({ simulationId, status: "published" });
    expect(view).toEqual({
      id: view.id,
      simulationId,
      simulationTitle: title,
      versionNo: version.versionNo,
      track,
      status: "onboarding",
      estimatedSprints: 3,
      createdAt: new Date(NOW).toISOString(),
    });

    const sprints = Object.values(after.tables.sprints).filter(
      ({ enrollmentId }) => enrollmentId === view.id,
    );
    expect(newRows(before, after, "sprints")).toHaveLength(3);
    expect(sprints.map(({ sprintNo, status }) => [sprintNo, status])).toEqual([
      [1, "planned"],
      [2, "planned"],
      [3, "planned"],
    ]);
    expect(new Set(sprints.map(({ goal }) => goal)).size).toBe(3);

    const tickets = Object.values(after.tables.tickets).filter(
      ({ enrollmentId }) => enrollmentId === view.id,
    );
    expect(newRows(before, after, "tickets")).toHaveLength(7);
    expect(new Set(tickets.map(({ displayKey }) => displayKey)).size).toBe(7);
    const kinds = tickets.map(({ type, owner }) => `${type} ${owner}`).sort();
    expect(kinds).toEqual([
      "buffer learner",
      ...Array(3).fill("story learner"),
      ...Array(3).fill("story peer"),
    ]);
    for (const ticket of tickets) {
      const peer = ticket.owner === "peer";
      expect(ticket.kanbanColumn).toBe("backlog");
      expect(ticket.sprintId).toBe(sprints[0]!.id);
      expect(ticket.acceptanceCriteria.length).toBeGreaterThan(0);
      expect(Boolean(ticket.peerPlan)).toBe(peer);
      expect(ticket.assignee?.agentRole).toBe(
        peer ? "peer_developer" : undefined,
      );
      if (ticket.type !== "story") expect(ticket.required).toBe(false);
    }
    // Nothing else changed.
    for (const table of Object.keys(after.tables) as never[]) {
      if (!["enrollments", "sprints", "tickets"].includes(table)) {
        expect(after.tables[table]).toEqual(before.tables[table]);
      }
    }
  });

  it("gives the peer the stories of the other track", async () => {
    const ownersOn = async (track: TrackType) => {
      const { api, saved } = open("default");
      const { id } = await api.enrollment.enroll({
        simulationId: idOf(saved(), "Campus Library"),
        track,
      });
      const stories = Object.values(saved().tables.tickets).filter(
        (row) => row.enrollmentId === id && row.type === "story",
      );
      const titles = (owner: string) =>
        stories.filter((row) => row.owner === owner).map(({ title }) => title);
      return { learner: titles("learner"), peer: titles("peer") };
    };
    const frontend = await ownersOn("frontend");
    const backend = await ownersOn("backend");
    expect(frontend.learner).toEqual(backend.peer);
    expect(frontend.peer).toEqual(backend.learner);
  });

  it("opens an empty board and shows in the catalog", async () => {
    const { api, saved } = open("default");
    const simulationId = idOf(saved(), "Expense Claims");
    const { id } = await api.enrollment.enroll({
      simulationId,
      track: "frontend",
    });
    const entry = (await api.enrollment.catalog({})).find(
      (row) => row.id === simulationId,
    );
    expect(entry?.enrollment).toEqual({
      id,
      track: "frontend",
      status: "onboarding",
    });
  });
});

describe("enroll refuses, in this order, and writes nothing (R10)", () => {
  const unverify = (state: EngineState) => {
    delete state.tables.users[state.sessionUserId!]!.emailVerifiedAt;
  };
  const dropTrack = (state: EngineState) => {
    for (const row of Object.values(state.tables.versions)) {
      row.tracks = row.tracks.filter(({ track }) => track === "frontend");
    }
  };

  it.each([
    [
      "unverified, before anything else",
      "catalog.limit",
      unverify,
      "?",
      { code: "EmailNotVerified" },
    ],
    ["unknown simulation", "default", undefined, "?", { code: "NotFound" }],
    [
      "unknown, before the limit",
      "catalog.limit",
      undefined,
      "?",
      { code: "NotFound" },
    ],
    [
      "nothing published",
      "catalog.none-published",
      undefined,
      "Campus Library",
      { code: "NotFound" },
    ],
    [
      "a track that is not offered",
      "default",
      dropTrack,
      "Campus Library",
      { code: "NotFound" },
    ],
    [
      "already in this simulation",
      "default",
      undefined,
      "Courier Dispatch",
      { code: "EnrollmentLimit", rule: "one_per_simulation" },
    ],
    [
      "in this one and in a second",
      "catalog.limit",
      undefined,
      "Courier Dispatch",
      { code: "EnrollmentLimit", rule: "one_per_simulation" },
    ],
    [
      "two open ones",
      "catalog.limit",
      undefined,
      "Campus Library",
      { code: "EnrollmentLimit", rule: "max_two_active" },
    ],
  ] as const)("%s", async (_, seedId, change, title, error) => {
    const { api, saved } = open(seedId, change);
    const before = structuredClone(saved());
    expect(
      await refused(
        api.enrollment.enroll({
          simulationId: title === "?" ? "unknown" : idOf(before, title),
          track: "backend",
        }),
      ),
    ).toEqual(error);
    expect(saved()).toEqual(before);
  });

  it.each([
    ["onboarding", true],
    ["active", true],
    ["paused", true],
    ["completed", false],
    ["withdrawn", false],
  ] as const)("an enrollment that is %s counts: %s", async (status, counts) => {
    const { api, saved } = open("default", ({ tables }) => {
      for (const row of Object.values(tables.enrollments)) row.status = status;
    });
    const call = api.enrollment.enroll({
      simulationId: idOf(saved(), "Courier Dispatch"),
      track: "backend",
    });
    if (counts) {
      expect((await refused(call)).code).toBe("EnrollmentLimit");
    } else {
      expect((await call).status).toBe("onboarding");
    }
  });

  it("does not count the enrollments of someone else", async () => {
    const { api, saved } = open("catalog.limit", ({ tables }) => {
      for (const row of Object.values(tables.enrollments)) {
        row.learnerId = "someone-else";
      }
    });
    const view = await api.enrollment.enroll({
      simulationId: idOf(saved(), "Courier Dispatch"),
      track: "frontend",
    });
    expect(view.status).toBe("onboarding");
  });
});

describe("one write (UC-10 A5, A7)", () => {
  it("an error in the middle leaves no row behind (A7)", async () => {
    const { api, saved } = open("default");
    const before = structuredClone(saved());
    const real = crypto.randomUUID.bind(crypto);
    let made = 0;
    // The enrollment, its sprints and some tickets exist by then.
    vi.spyOn(crypto, "randomUUID").mockImplementation(() => {
      made += 1;
      if (made === 7) throw new Error("The storage is full");
      return real();
    });
    await expect(
      api.enrollment.enroll({
        simulationId: idOf(before, "Campus Library"),
        track: "backend",
      }),
    ).rejects.toThrow("The storage is full");
    expect(made).toBe(7);
    expect(saved()).toEqual(before);
  });

  it("of two tabs at the same time, one gets the limit (A5, AC5)", async () => {
    const { tab, saved } = open("default");
    const simulationId = idOf(saved(), "Campus Library");
    const results = await Promise.allSettled(
      [tab(), tab()].map((api) =>
        api.enrollment.enroll({ simulationId, track: "backend" }),
      ),
    );
    expect(results.map(({ status }) => status).sort()).toEqual([
      "fulfilled",
      "rejected",
    ]);
    const lost = results.find((one) => one.status === "rejected");
    expect(lost?.reason).toMatchObject({
      code: "EnrollmentLimit",
      rule: "one_per_simulation",
    });
    expect(Object.keys(saved().tables.enrollments)).toHaveLength(2);
  });
});

it("shows on the dashboard, and can start again after a withdrawal there", async () => {
  const { api, saved } = open("default");
  const request = {
    simulationId: idOf(saved(), "Expense Claims"),
    track: "backend",
  } as const;
  const { id } = await api.enrollment.enroll(request);
  const card = (await api.enrollment.myEnrollments()).find(
    (row) => row.id === id,
  );
  expect(card).toMatchObject({
    simulationTitle: "Expense Claims",
    status: "onboarding",
    genesisConfirmed: 0,
    sprintCount: 3,
  });
  await api.enrollment.withdraw(id);
  const again = await api.enrollment.enroll(request);
  expect(again.id).not.toBe(id);
});

describe("the scenarios (R13)", () => {
  const openRows = ({ tables }: EngineState) =>
    Object.values(tables.enrollments).filter(({ status }) =>
      ["onboarding", "active", "paused"].includes(status),
    );

  it("catalog.none-published shows an empty catalog", async () => {
    const { api } = open("catalog.none-published");
    expect(await api.enrollment.catalog({})).toEqual([]);
  });

  it("catalog.limit has two open enrollments", () => {
    expect(openRows(createState("catalog.limit"))).toHaveLength(2);
  });

  it("catalog.withdrawn has none, and Courier Dispatch can start again (A6)", async () => {
    const { api, saved } = open("catalog.withdrawn");
    expect(openRows(saved())).toEqual([]);
    expect(Object.values(saved().tables.enrollments)).toHaveLength(1);
    const view = await api.enrollment.enroll({
      simulationId: idOf(saved(), "Courier Dispatch"),
      track: "frontend",
    });
    expect(view.simulationTitle).toBe("Courier Dispatch");
  });

  it("catalog.unverified can look, but not enroll (UC-09 A3)", async () => {
    const { api } = open("catalog.unverified");
    expect((await api.auth.me()).emailVerified).toBe(false);
    expect(await api.enrollment.catalog({})).toHaveLength(6);
  });

  it("are the same each time", () => {
    for (const id of ["none-published", "limit", "withdrawn", "unverified"]) {
      expect(createState(`catalog.${id}`)).toEqual(
        createState(`catalog.${id}`),
      );
    }
  });
});

it("the ids of the default seed are the ones from before this task", () => {
  const { tables, sessionUserId } = createSeed("default");
  const courier = Object.values(tables.simulations)[0]!;
  expect({
    user: sessionUserId,
    courier: courier.id,
    version: Object.keys(tables.versions)[0],
    enrollment: Object.keys(tables.enrollments)[0],
    ticket: Object.keys(tables.tickets)[0],
  }).toEqual(IDS_BEFORE);
});
