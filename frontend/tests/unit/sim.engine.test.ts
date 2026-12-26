import { afterEach, describe, expect, it, vi } from "vitest";

import { createMockApi } from "@/lib/api/adapters/mock/create-api";
import {
  createPersistence,
  memoryPersistence,
  STORAGE_KEY,
  type KeyValueStore,
} from "@/lib/api/adapters/mock/engine/persistence";
import {
  checkMove,
  COLUMNS,
} from "@/lib/api/adapters/mock/engine/kanban-rules";
import { memorySettings } from "@/lib/api/adapters/mock/engine/settings";
import { LATENCY, SimEngine } from "@/lib/api/adapters/mock/engine/sim-engine";
import type {
  EngineState,
  EnrollmentRow,
  TicketRow,
} from "@/lib/api/adapters/mock/engine/tables";
import { createSeed } from "@/lib/api/adapters/mock/fixtures/seed";
import { factsOf } from "@/lib/api/adapters/mock/kanban";
import { createServerMockApi } from "@/lib/api/adapters/mock/server";
import { createApi, readApiMode } from "@/lib/api/client";
import {
  ApiError,
  NotImplementedError,
  type KanbanColumn,
} from "@/lib/api/contracts";
import type { Api } from "@/lib/api/ports";

/** Monday 14 December 2026, 10:00 in Cairo. */
const NOW = Date.parse("2026-12-14T08:00:00Z");

const failure = async (call: Promise<unknown>): Promise<ApiError> => {
  const reason: unknown = await call.then(
    () => new Error("It did not fail"),
    (error: unknown) => error,
  );
  expect(reason).toBeInstanceOf(ApiError);
  return reason as ApiError;
};

function memoryStore(initial: Record<string, unknown> = {}) {
  const data = new Map(Object.entries(initial));
  const store: KeyValueStore = {
    get: (key) =>
      Promise.resolve(
        structuredClone(data.get(key)) as EngineState | undefined,
      ),
    set: (key, value) => {
      data.set(key, structuredClone(value));
      return Promise.resolve();
    },
    keys: () => Promise.resolve([...data.keys()]),
    delMany: (keys) => {
      for (const key of keys) data.delete(String(key));
      return Promise.resolve();
    },
  };
  return { data, store };
}

async function board(api: Api) {
  const [simulation] = await api.enrollment.catalog({});
  const id = simulation!.enrollment!.id;
  const view = await api.kanban.board(id);
  const ticket = (key: string) =>
    view.tickets.find((entry) => entry.displayKey === key)!;
  return { id, view, ticket };
}

const start = (options: ConstructorParameters<typeof SimEngine>[0] = {}) => {
  const engine = new SimEngine({ now: () => NOW, ...options });
  return { engine, api: createMockApi(engine) };
};

describe("seed", () => {
  it("is the same for the same id, and different for another", () => {
    expect(createSeed("default")).toEqual(createSeed("default"));
    expect(Object.keys(createSeed("a").tables.tickets)).not.toEqual(
      Object.keys(createSeed("b").tables.tickets),
    );
  });

  it("points only to rows that exist", () => {
    const { tables, sessionUserId } = createSeed("default");
    expect(tables.users[sessionUserId!]?.fullName).toBe("Nour Adel");
    for (const row of Object.values(tables.versions))
      expect(tables.simulations).toHaveProperty(row.simulationId);
    for (const row of Object.values(tables.enrollments)) {
      expect(tables.users).toHaveProperty(row.learnerId);
      expect(tables.versions).toHaveProperty(row.versionId);
    }
    for (const row of Object.values(tables.sprints))
      expect(tables.enrollments).toHaveProperty(row.enrollmentId);
    for (const row of Object.values(tables.tickets))
      expect(tables.sprints).toHaveProperty(row.sprintId);
    for (const row of Object.values(tables.genesisConfirmations))
      expect(tables.enrollments).toHaveProperty(row.enrollmentId);
    for (const row of Object.values(tables.notifications)) {
      expect(tables.users).toHaveProperty(row.userId);
      if (row.enrollmentId)
        expect(tables.enrollments).toHaveProperty(row.enrollmentId);
    }
  });

  it("keeps its ids when a table is added", () => {
    const { tables, sessionUserId } = createSeed("default");
    expect({
      user: sessionUserId,
      enrollment: Object.keys(tables.enrollments),
      sprint: Object.keys(tables.sprints),
      users: Object.keys(tables.users).length,
    }).toMatchInlineSnapshot(`
      {
        "enrollment": [
          "5739b18c-069b-4716-8203-a85d6a73d908",
        ],
        "sprint": [
          "93dbf881-58a8-4b5c-8795-2bce918ca98d",
        ],
        "user": "a05da7e2-0bac-4b70-842e-cff7f5477e17",
        "users": 3,
      }
    `);
  });

  it("has a learner and a peer ticket in each column, a blocked one and an incident", () => {
    const tickets = Object.values(createSeed("default").tables.tickets);
    const places = new Set(tickets.map((t) => `${t.kanbanColumn} ${t.owner}`));
    expect(places.size).toBe(6 * 2);
    expect(new Set(tickets.map((t) => t.displayKey)).size).toBe(tickets.length);
    expect(tickets.some((t) => t.blockedReason)).toBe(true);
    expect(new Set(tickets.map((t) => t.type))).toEqual(
      new Set(["story", "bug", "incident", "buffer"]),
    );
  });
});

describe("board through the port", () => {
  it("shows the sprint with the moves that are possible now", async () => {
    const { view, ticket } = await board(start().api);
    expect(view.sprint).toMatchObject({ sprintNo: 1, status: "active" });
    expect(view.allowedMoves[ticket("SIM-14").id]).toEqual(["in_progress"]);
    expect(view.allowedMoves[ticket("SIM-12").id]).toEqual(["to_do"]);
    expect(view.allowedMoves[ticket("SIM-9").id]).toEqual([]);
    expect(view.allowedMoves[ticket("SIM-15").id]).toEqual([]);
    // Rows have fields that the API does not.
    expect(ticket("SIM-14")).not.toHaveProperty("facts");
  });

  it("marks a ticket overdue the day after its business date", async () => {
    const at = async (iso: string) =>
      (await board(start({ now: () => Date.parse(iso) }).api)).ticket("SIM-22")
        .overdue;
    // 14 December ends at 22:00 UTC in Cairo.
    expect(await at("2026-12-14T21:59:00Z")).toBe(false);
    expect(await at("2026-12-14T22:00:00Z")).toBe(true);
  });

  it("moves a ticket, records it, and then hits the limit", async () => {
    const { store, data } = memoryStore();
    const { api } = start({ persistence: createPersistence(store) });
    const { id, ticket } = await board(api);
    const moved = await api.kanban.moveTicket(ticket("SIM-14").id, {
      to: "in_progress",
    });
    expect(moved.kanbanColumn).toBe("in_progress");
    const saved = data.get(STORAGE_KEY) as EngineState;
    expect(Object.values(saved.tables.activity)).toEqual([
      expect.objectContaining({
        ticketId: moved.id,
        kind: "transition",
        transition: "T2",
        fromColumn: "to_do",
        toColumn: "in_progress",
        actor: "learner",
        occurredAt: "2026-12-14T08:00:00.000Z",
      }),
    ]);
    expect(
      (await api.kanban.board(id)).allowedMoves[ticket("SIM-22").id],
    ).toEqual([]);
    expect(
      await failure(
        api.kanban.moveTicket(ticket("SIM-22").id, { to: "in_progress" }),
      ),
    ).toMatchObject({ code: "RuleViolation", status: 409, rule: "FR-23" });
  });

  it.each([
    ["SIM-9", "in_progress", "T2"],
    ["SIM-14", "done", "FR-22"],
    ["SIM-14", "backlog", "Appendix A"],
    ["SIM-15", "in_progress", "FR-22"],
    ["SIM-8", "in_progress", "T5"],
  ] as const)(
    "refuses %s → %s with rule %s and changes nothing",
    async (key, to, rule) => {
      const { api } = start();
      const { id, view, ticket } = await board(api);
      expect(
        await failure(api.kanban.moveTicket(ticket(key).id, { to })),
      ).toMatchObject({ code: "RuleViolation", rule });
      expect(await api.kanban.board(id)).toEqual(view);
    },
  );

  it("sets and clears the Blocked flag", async () => {
    const { api } = start();
    const { ticket } = await board(api);
    const id = ticket("SIM-14").id;
    expect(
      (await failure(api.kanban.flagBlocked(id, { reason: " too few " })))
        .fieldErrors,
    ).toHaveProperty("reason");
    expect(
      (
        await failure(
          api.kanban.flagBlocked(id, {
            reason: "Waiting for SIM-12.",
            blockingTicketId: id,
          }),
        )
      ).fieldErrors,
    ).toHaveProperty("blockingTicketId");
    const flagged = await api.kanban.flagBlocked(id, {
      reason: "Waiting for SIM-12.",
      blockingTicketId: ticket("SIM-12").id,
    });
    expect(flagged.blocked).toEqual({
      reason: "Waiting for SIM-12.",
      byTicketKey: "SIM-12",
    });
    expect((await api.kanban.clearFlag(id)).blocked).toBeUndefined();
    expect(await failure(api.kanban.clearFlag(id))).toMatchObject({
      rule: "F2",
    });
  });

  it("knows how long a peer ticket has been in its column, in business time", async () => {
    const at = (iso: string) => {
      const { engine } = start({ now: () => Date.parse(iso) });
      return engine.read("kanban.board", (context) => {
        const ticket = Object.values(context.tables.tickets).find(
          ({ displayKey }) => displayKey === "SIM-15",
        )!;
        return factsOf(context, ticket);
      });
    };
    // In To Do since Sunday 09:00, with 4 authored business hours before In Progress.
    const early = await at("2026-12-13T10:59:00Z");
    expect(early.minutesInColumn).toBe(239);
    expect(checkMove("system", early, "in_progress").allowed).toBe(false);
    const due = await at("2026-12-13T11:00:00Z");
    expect(checkMove("system", due, "in_progress")).toEqual({
      allowed: true,
      code: "P1",
    });
    expect(checkMove("system", due, "code_review").allowed).toBe(false);
    // The night does not count.
    expect((await at("2026-12-14T07:00:00Z")).minutesInColumn).toBe(480);
  });

  it("moves no peer ticket that is held, paused or not planned yet (SEQ-19)", async () => {
    const decide = (
      key: string,
      to: KanbanColumn,
      change: (ticket: TicketRow, enrollment: EnrollmentRow) => void = () => {},
    ) => {
      // Two weeks later, so every authored duration has passed.
      const now = () => Date.parse("2026-12-27T11:00:00Z");
      return start({ now }).engine.write("kanban.moveTicket", (context) => {
        const { tickets, enrollments } = context.tables;
        const ticket = Object.values(tickets).find(
          ({ displayKey }) => displayKey === key,
        )!;
        change(ticket, enrollments[ticket.enrollmentId]!);
        return checkMove("system", factsOf(context, ticket), to).allowed;
      });
    };
    expect(await decide("SIM-15", "in_progress")).toBe(true);
    expect(
      await decide("SIM-15", "in_progress", (ticket) => {
        ticket.heldByEventId = "event-1";
      }),
    ).toBe(false);
    expect(
      await decide("SIM-15", "in_progress", (_, enrollment) => {
        enrollment.status = "paused";
      }),
    ).toBe(false);
    // In Backlog the schedule has not started: planning (T1) starts it.
    for (const to of COLUMNS) {
      expect(await decide("SIM-25", to), to).toBe(false);
    }
  });

  it("the seed keeps the rules of the schema", () => {
    for (const ticket of Object.values(createSeed("default").tables.tickets)) {
      const { displayKey, type, kanbanColumn } = ticket;
      if (type !== "story") expect(ticket.required, displayKey).toBe(false);
      if (type === "bug") expect(ticket.parentTicketId).toBeDefined();
      expect(Boolean(ticket.doneAt), displayKey).toBe(kanbanColumn === "done");
      expect(Boolean(ticket.assignee)).toBe(ticket.owner === "peer");
      if (ticket.blockedReason) {
        expect(["to_do", "in_progress"]).toContain(kanbanColumn);
      }
    }
  });

  it("answers NotFound for an id that is not the caller's (R-3)", async () => {
    const { api } = start();
    expect(await failure(api.kanban.board("other"))).toMatchObject({
      code: "NotFound",
      status: 404,
    });
    expect(
      (await failure(api.kanban.moveTicket("other", { to: "to_do" }))).code,
    ).toBe("NotFound");
  });
});

describe("catalog filters", () => {
  it.each([
    [{}, 6],
    [{ search: "  COURIER " }, 1],
    [{ search: "bank" }, 0],
    [{ track: "backend" }, 6],
    [{ difficulties: ["beginner"] }, 2],
    [{ difficulties: ["beginner", "advanced"] }, 3],
    [{ difficulties: [], domains: ["Logistics"] }, 1],
    [{ domains: ["Logistics", "Fintech"] }, 2],
    [
      {
        search: "claims",
        track: "frontend",
        difficulties: ["beginner"],
        domains: ["Fintech", "Education"],
      },
      1,
    ],
    [
      { track: "frontend", difficulties: ["intermediate"], domains: ["Bank"] },
      0,
    ],
  ] as const)("%j finds %i", async (filter, count) => {
    const result = await start().api.enrollment.catalog(
      structuredClone(filter) as object,
    );
    expect(result).toHaveLength(count);
  });
});

describe("engine", () => {
  it("never hands out its own objects", async () => {
    const { api } = start();
    const { id, view } = await board(api);
    view.tickets[0]!.title = "changed by a component";
    expect((await api.kanban.board(id)).tickets[0]!.title).not.toBe(
      "changed by a component",
    );
  });

  it("keeps every one of several writes at once", async () => {
    const { api } = start();
    const { ticket } = await board(api);
    const [first, second] = await Promise.allSettled([
      api.kanban.moveTicket(ticket("SIM-14").id, { to: "in_progress" }),
      api.kanban.moveTicket(ticket("SIM-22").id, { to: "in_progress" }),
      api.auth.updateProfile({ bio: "New" }),
    ]);
    // One slot was free, so exactly one of them gets it.
    expect([first.status, second.status].toSorted()).toEqual([
      "fulfilled",
      "rejected",
    ]);
    expect((await api.auth.me()).bio).toBe("New");
  });

  it("saves changes and finds them again; reset goes back to the seed", async () => {
    const { store } = memoryStore();
    const persistence = () => createPersistence(store);
    await start({ persistence: persistence() }).api.auth.updateProfile({
      uiTheme: "dark",
    });
    const second = start({ persistence: persistence() });
    expect((await second.api.auth.me()).uiTheme).toBe("dark");
    await second.engine.reset("default");
    expect((await second.api.auth.me()).uiTheme).toBe("system");
    const third = start({ persistence: persistence() });
    expect((await third.api.auth.me()).uiTheme).toBe("system");
  });

  it("drops the data of another storage version, and nothing else", async () => {
    const { store, data } = memoryStore({
      "worksim-mock-v0": { old: true },
      "worksim-drafts": "mine",
    });
    await start({ persistence: createPersistence(store) }).api.auth.me();
    expect([...data.keys()]).toEqual(["worksim-drafts"]);
  });

  it("works without storage", async () => {
    const broken = () => Promise.reject(new DOMException("blocked"));
    const { api } = start({
      persistence: createPersistence({
        get: broken,
        set: broken,
        keys: broken,
        delMany: broken,
      }),
    });
    await api.auth.updateProfile({ bio: "Still here" });
    expect((await api.auth.me()).bio).toBe("Still here");
  });

  it("answers after 80 to 400 ms, the same times for the same seed", async () => {
    vi.useFakeTimers();
    const waits = vi.spyOn(globalThis, "setTimeout");
    const measure = async () => {
      waits.mockClear();
      const { api } = start({ latency: true });
      for (let call = 0; call < 20; call += 1) {
        const answer = api.auth.me();
        await vi.advanceTimersByTimeAsync(LATENCY.max);
        await answer;
      }
      return waits.mock.calls.map(([, ms]) => ms!);
    };
    const times = await measure();
    expect(times).toHaveLength(20);
    expect(Math.min(...times)).toBeGreaterThanOrEqual(80);
    expect(Math.max(...times)).toBeLessThanOrEqual(400);
    expect(new Set(times).size).toBeGreaterThan(10);
    expect(await measure()).toEqual(times);
    waits.mockRestore();
    vi.useRealTimers();
  });

  it("fails an operation as often as asked, without changing the data", async () => {
    const settings = memorySettings();
    const { api } = start({ settings });
    settings.write({
      clockOffset: 0,
      faults: { "auth.updateProfile": { code: "InternalError", times: 2 } },
    });
    const change = () => api.auth.updateProfile({ bio: "New" });
    const error = await failure(change());
    expect(error).toMatchObject({ code: "InternalError", status: 500 });
    expect(error.reference).toBeTruthy();
    expect((await api.auth.me()).bio).not.toBe("New");
    await failure(change());
    expect((await change()).bio).toBe("New");
  });

  it("reset clears the faults and the latency, and keeps the clock", async () => {
    const settings = memorySettings();
    const { api, engine } = start({ settings });
    settings.write({
      clockOffset: 60_000,
      latency: 5_000,
      faults: {
        "auth.me": { code: "InternalError", times: 3 },
        "enrollment.catalog": { code: "RateLimited", times: 1 },
      },
    });
    await engine.reset("default");
    expect(settings.read()).toEqual({ clockOffset: 60_000, faults: {} });
    expect((await api.auth.me()).fullName).toBe("Nour Adel");
    expect(await api.enrollment.catalog({})).toHaveLength(6);
  });

  it("names the operations that are not built yet", async () => {
    const { api } = start();
    expect(await failure(api.review.submit("copy"))).toBeInstanceOf(
      NotImplementedError,
    );
  });

  it("reads the clock of the enrollment", async () => {
    const { engine } = start();
    const state = await engine.read(
      "kanban.board",
      ({ tables, now, clockOf }) =>
        clockOf(Object.values(tables.enrollments)[0]!).state(now),
    );
    expect(state).toBe("on_shift");
  });
});

/** A store as slow as a real one: without a lock, two writes at once would overlap. */
function slowStore() {
  const { data, store } = memoryStore();
  const slow =
    <A extends unknown[], T>(call: (...args: A) => Promise<T>) =>
    async (...args: A) => {
      await new Promise((resolve) => setTimeout(resolve, 1));
      const answer = await call(...args);
      await new Promise((resolve) => setTimeout(resolve, 1));
      return answer;
    };
  const slowed: KeyValueStore = {
    get: slow(store.get),
    set: slow(store.set),
    keys: slow(store.keys),
    delMany: slow(store.delMany),
  };
  return { data, store: slowed };
}

const NOUR = "nour.adel@example.com";
const savedIn = (data: Map<string, unknown>) =>
  data.get(STORAGE_KEY) as EngineState;

/** What `navigator.locks` does, as far as the engine uses it. */
const fakeLocks = () => {
  let last: Promise<unknown> = Promise.resolve();
  return vi.fn((_name: string, step: () => Promise<unknown>) => {
    const run = last.then(step);
    last = run.catch(() => undefined);
    return run;
  });
};

afterEach(() => {
  Reflect.deleteProperty(navigator, "locks");
});
const installLocks = (request: unknown) =>
  Object.defineProperty(navigator, "locks", {
    configurable: true,
    value: { request },
  });

describe("two tabs on one store (FU-046)", () => {
  function twoTabs() {
    const { data, store } = slowStore();
    const tab = () => start({ persistence: createPersistence(store) });
    return { data, first: tab(), second: tab() };
  }

  it("a write in one is seen by the other", async () => {
    const { first, second } = twoTabs();
    await Promise.all([first.api.auth.me(), second.api.auth.me()]);
    await first.api.auth.updateProfile({ bio: "From the first" });
    expect((await second.api.auth.me()).bio).toBe("From the first");
    await second.api.auth.updateProfile({ uiTheme: "dark" });
    expect(await first.api.auth.me()).toMatchObject({
      bio: "From the first",
      uiTheme: "dark",
    });
  });

  it.each(["the queue of the tab", "navigator.locks"])(
    "writes in both at the same time are all kept, with %s",
    async (means) => {
      const request = fakeLocks();
      if (means === "navigator.locks") installLocks(request);
      const { data, first, second } = twoTabs();
      await Promise.all([first.api.auth.me(), second.api.auth.me()]);
      await Promise.all([
        first.api.auth.updateProfile({ bio: "New" }),
        second.api.auth.updateProfile({ uiTheme: "dark" }),
        first.api.auth.updateProfile({ skillTags: ["sql"] }),
        second.api.auth.updateProfile({ fullName: "Nour A." }),
      ]);
      const all = {
        bio: "New",
        uiTheme: "dark",
        skillTags: ["sql"],
        fullName: "Nour A.",
      };
      expect(await first.api.auth.me()).toMatchObject(all);
      expect(await second.api.auth.me()).toMatchObject(all);
      expect(savedIn(data).tables.users).toEqual(
        expect.objectContaining({
          [savedIn(data).sessionUserId!]: expect.objectContaining({
            bio: "New",
            fullName: "Nour A.",
          }),
        }),
      );
      expect(request.mock.calls.length > 0).toBe(means === "navigator.locks");
    },
  );

  it("works when the browser refuses the lock, and does the work once", async () => {
    const request = vi.fn(() =>
      Promise.reject(new DOMException("denied", "SecurityError")),
    );
    installLocks(request);
    const { data, first, second } = twoTabs();
    await Promise.all([
      failure(first.api.auth.login({ email: NOUR, password: "wrong" })),
      failure(second.api.auth.login({ email: NOUR, password: "wrong" })),
    ]);
    expect(request).toHaveBeenCalled();
    expect(savedIn(data).identity.failedLogins[NOUR]).toHaveLength(2);
  });

  it("a failed login in both counts twice", async () => {
    const { data, first, second } = twoTabs();
    await Promise.all([first.api.auth.me(), second.api.auth.me()]);
    const errors = await Promise.all(
      [first, second].map(({ api }) =>
        failure(api.auth.login({ email: NOUR, password: "wrong" })),
      ),
    );
    expect(errors.map(({ code }) => code)).toEqual([
      "InvalidCredentials",
      "InvalidCredentials",
    ]);
    expect(savedIn(data).identity.failedLogins[NOUR]).toHaveLength(2);
  });

  it("a reset in one is seen by the other", async () => {
    const { first, second } = twoTabs();
    await second.api.auth.updateProfile({ bio: "Old" });
    await first.engine.reset("auth.unverified");
    const me = await second.api.auth.me();
    expect(me.emailVerified).toBe(false);
    expect(me.bio).not.toBe("Old");
  });

  it("the session is shared like a cookie", async () => {
    const { first, second } = twoTabs();
    await Promise.all([first.api.auth.me(), second.api.auth.me()]);
    await first.engine.signInAs("administrator");
    expect((await second.api.auth.me()).role).toBe("administrator");
    await second.api.auth.logout();
    expect((await failure(first.api.auth.me())).code).toBe("SessionExpired");
  });

  it("signing in through the hook keeps what the other tab writes", async () => {
    const { data, first, second } = twoTabs();
    await Promise.all([first.api.auth.me(), second.api.auth.me()]);
    await Promise.all([
      first.api.auth.updateProfile({ bio: "New" }),
      second.engine.signInAs("administrator"),
    ]);
    const { tables, sessionUserId } = savedIn(data);
    expect(tables.users[sessionUserId!]!.role).toBe("administrator");
    expect(Object.values(tables.users).map(({ bio }) => bio)).toContain("New");
  });

  it("an email goes out after the save, and with the change of a rejected write", async () => {
    const { data, first } = twoTabs();
    const lockedAtMail: boolean[] = [];
    first.engine.onMail = () =>
      lockedAtMail.push(NOUR in savedIn(data).identity.lockedUntil);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await failure(first.api.auth.login({ email: NOUR, password: "wrong" }));
    }
    expect(lockedAtMail).toEqual([true]);
  });
});

describe("a tab on its own (FU-046)", () => {
  it("in memory, loading again loses nothing", async () => {
    const initial = createSeed("default");
    const { api, engine } = start({ persistence: memoryPersistence(initial) });
    await api.auth.updateProfile({ bio: "New" });
    await api.auth.updateProfile({ uiTheme: "dark" });
    expect(await api.auth.me()).toMatchObject({ bio: "New", uiTheme: "dark" });
    await engine.signInAs("administrator");
    expect((await api.auth.me()).role).toBe("administrator");
  });

  it("starts from the seed as long as nothing is saved, and saves only writes", async () => {
    const { data, store } = memoryStore();
    const { api } = start({
      persistence: createPersistence(store),
      seedId: "auth.unverified",
    });
    expect((await api.auth.me()).emailVerified).toBe(false);
    expect((await api.auth.me()).emailVerified).toBe(false);
    expect(data.size).toBe(0);
    await api.auth.updateProfile({ bio: "New" });
    expect(savedIn(data).seedId).toBe("auth.unverified");
  });

  /** A tab with a saved change, next to another tab on the same store. */
  async function withSavedBio() {
    const { data, store } = memoryStore();
    const flaky = { ...store };
    const own = start({ persistence: createPersistence(flaky) });
    const other = start({ persistence: createPersistence(store) });
    await own.api.auth.updateProfile({ bio: "Saved" });
    const fail = () => Promise.reject(new DOMException("QuotaExceededError"));
    return { data, store, flaky, own, other, fail };
  }

  it("keeps its own copy once a save has failed, and never goes back", async () => {
    const { data, store, flaky, own, other, fail } = await withSavedBio();
    flaky.set = fail;
    await own.api.auth.updateProfile({ bio: "Only here" });
    expect((await own.api.auth.me()).bio).toBe("Only here");

    // Storage works again, and the other tab goes on. This tab stays with its copy, and
    // does not save it over the work of the other.
    flaky.set = store.set;
    await other.api.auth.updateProfile({ bio: "Of the other" });
    await own.api.auth.updateProfile({ uiTheme: "dark" });
    expect(await own.api.auth.me()).toMatchObject({
      bio: "Only here",
      uiTheme: "dark",
    });
    expect(await other.api.auth.me()).toMatchObject({
      bio: "Of the other",
      uiTheme: "system",
    });
    await own.engine.reset("default");
    expect((await own.api.auth.me()).bio).not.toBe("Only here");
    const { tables, sessionUserId } = savedIn(data);
    expect(tables.users[sessionUserId!]!.bio).toBe("Of the other");
  });

  it("a read that runs into the failed save does not bring the old state back", async () => {
    const { flaky, own, fail } = await withSavedBio();
    flaky.set = fail;
    const [, during] = await Promise.all([
      own.api.auth.updateProfile({ bio: "Only here" }),
      own.api.auth.me(),
    ]);
    expect(during.bio).toBe("Only here");
    expect((await own.api.auth.me()).bio).toBe("Only here");
  });

  it("goes on with what it knew when it can no longer read, and overwrites nothing", async () => {
    const { data, store, flaky, own, fail } = await withSavedBio();
    flaky.get = fail;
    expect((await own.api.auth.me()).bio).toBe("Saved");
    flaky.get = store.get;
    await own.api.auth.updateProfile({ bio: "Only here" });
    expect((await own.api.auth.me()).bio).toBe("Only here");
    const { tables, sessionUserId } = savedIn(data);
    expect(tables.users[sessionUserId!]!.bio).toBe("Saved");
  });

  it("does not save the seed over data that it could not read", async () => {
    const { data, store, fail } = await withSavedBio();
    const late = start({
      persistence: createPersistence({ ...store, get: fail }),
    });
    await late.api.auth.updateProfile({ bio: "Only here" });
    expect((await late.api.auth.me()).bio).toBe("Only here");
    const { tables, sessionUserId } = savedIn(data);
    expect(tables.users[sessionUserId!]!.bio).toBe("Saved");
  });
});

describe("server engine (plan §4.3.4)", () => {
  it("reads the seed and refuses every write", async () => {
    const api = createServerMockApi();
    expect((await api.auth.me()).fullName).toBe("Nour Adel");
    const { ticket } = await board(api);
    for (const write of [
      api.auth.updateProfile({ bio: "New" }),
      api.kanban.moveTicket(ticket("SIM-14").id, { to: "in_progress" }),
    ]) {
      expect((await failure(write)).code).toBe("Forbidden");
    }
  });
});

describe("createApi", () => {
  it("reads the mode, and refuses a typo", () => {
    expect(readApiMode(undefined)).toBe("mock");
    expect(readApiMode("")).toBe("mock");
    expect(readApiMode("mock")).toBe("mock");
    expect(readApiMode("http")).toBe("http");
    expect(() => readApiMode("HTTP")).toThrow(/NEXT_PUBLIC_API_MODE/);
  });

  it("loads only the adapter of its mode, with the first call", async () => {
    const mock = vi.fn(() => Promise.resolve(start().api));
    const http = vi.fn(() => Promise.reject(new Error("not this one")));
    const api = createApi("mock", { mock, http });
    expect(mock).not.toHaveBeenCalled();
    await Promise.all([api.auth.me(), api.enrollment.catalog({})]);
    expect(mock).toHaveBeenCalledOnce();
    expect(http).not.toHaveBeenCalled();
  });

  it("gives typed errors in http mode", async () => {
    expect(await failure(createApi("http").auth.me())).toMatchObject({
      operation: "auth.me",
    });
  });

  it("tries again after the adapter could not be loaded", async () => {
    const mock = vi
      .fn(() => Promise.resolve(start().api))
      .mockRejectedValueOnce(new Error("offline"));
    const api = createApi("mock", { mock, http: mock });
    expect((await failure(api.auth.me())).code).toBe("NetworkError");
    expect((await api.auth.me()).fullName).toBe("Nour Adel");
  });
});

/** Last in the file: what is imported after `resetModules` is a second copy of everything. */
describe("two tabs with their own modules (FU-046)", () => {
  it("only the lock of the browser stands between two real tabs", async () => {
    installLocks(fakeLocks());
    const { data, store } = slowStore();
    /** Each tab loads the module itself, so they have no queue in common. */
    const tab = async () => {
      vi.resetModules();
      const own = await import("@/lib/api/adapters/mock/engine/persistence");
      return start({ persistence: own.createPersistence(store) });
    };
    const tabs = [await tab(), await tab()];
    await Promise.all(
      tabs.flatMap(({ api }, index) => [
        api.auth.updateProfile(index ? { uiTheme: "dark" } : { bio: "New" }),
        failure(api.auth.login({ email: NOUR, password: "wrong" })),
      ]),
    );
    for (const { api } of tabs) {
      expect(await api.auth.me()).toMatchObject({
        bio: "New",
        uiTheme: "dark",
      });
    }
    expect(savedIn(data).identity.failedLogins[NOUR]).toHaveLength(2);
  });
});
