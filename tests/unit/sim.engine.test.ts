import { describe, expect, it, vi } from "vitest";

import { createMockApi } from "@/lib/api/adapters/mock/create-api";
import {
  createPersistence,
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
    [{}, 1],
    [{ search: "  COURIER " }, 1],
    [{ search: "bank" }, 0],
    [{ track: "backend" }, 1],
    [{ difficulties: ["beginner"] }, 0],
    [{ difficulties: [], domains: ["Logistics"] }, 1],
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
    expect(await api.enrollment.catalog({})).toHaveLength(1);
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
