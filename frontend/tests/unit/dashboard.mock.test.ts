import { describe, expect, it } from "vitest";

import { createMockApi } from "@/lib/api/adapters/mock/create-api";
import { memoryPersistence } from "@/lib/api/adapters/mock/engine/persistence";
import { SimEngine } from "@/lib/api/adapters/mock/engine/sim-engine";
import type {
  EngineState,
  EnrollmentRow,
} from "@/lib/api/adapters/mock/engine/tables";
import { createSeed } from "@/lib/api/adapters/mock/fixtures/seed";
import type { ApiErrorCode, EnrollmentStatus } from "@/lib/api/contracts";

/** Monday 14 December 2026, 10:00 in Cairo: on shift until 17:00. */
const MONDAY = Date.parse("2026-12-14T08:00:00Z");
const HOUR = 3_600_000;

/** The default seed with a change, and a clock that the test moves. */
function start(
  change: (state: EngineState, own: EnrollmentRow) => void = () => {},
) {
  const state = createSeed("default");
  const own = Object.values(state.tables.enrollments)[0]!;
  change(state, own);
  const clock = { now: MONDAY };
  const engine = new SimEngine({
    persistence: memoryPersistence(state),
    now: () => clock.now,
  });
  const row = () =>
    engine.read("enrollment.myEnrollments", ({ tables }) =>
      structuredClone(tables.enrollments[own.id]!),
    );
  return { api: createMockApi(engine), clock, id: own.id, row };
}

/** One more enrollment of the same learner, or of someone else. */
function add(
  state: EngineState,
  id: string,
  change: Partial<EnrollmentRow>,
): EnrollmentRow {
  const own = Object.values(state.tables.enrollments)[0]!;
  const row = { ...structuredClone(own), id, ...change };
  state.tables.enrollments[id] = row;
  return row;
}

const code = (call: Promise<unknown>): Promise<ApiErrorCode | "none"> =>
  call.then(
    () => "none" as const,
    (error: { code: ApiErrorCode }) => error.code,
  );

const withStatus =
  (status: EnrollmentStatus) => (_: EngineState, own: EnrollmentRow) => {
    own.status = status;
  };
const paused = (_: EngineState, own: EnrollmentRow) => {
  own.status = "paused";
  own.pauses = [{ from: MONDAY - HOUR }];
};

describe("enrollment.myEnrollments (I-89)", () => {
  it("shows a card with the names and counts of its simulation", async () => {
    const { api, id } = start();
    expect(await api.enrollment.myEnrollments()).toEqual([
      expect.objectContaining({
        id,
        simulationTitle: "Courier Dispatch",
        track: "backend",
        status: "active",
        currentSprintNo: 1,
        sprintCount: 3,
        genesisConfirmed: 6,
        workspaceUnlocked: true,
      }),
    ]);
  });

  it("orders Active, Paused, Onboarding, Completed, newest first inside each", async () => {
    const { api, id } = start((state) => {
      const at = (day: number) => `2026-12-0${day}T07:00:00.000Z`;
      add(state, "done", { status: "completed", createdAt: at(9) });
      add(state, "boarding-old", { status: "onboarding", createdAt: at(1) });
      add(state, "boarding-new", { status: "onboarding", createdAt: at(8) });
      add(state, "gone", { status: "withdrawn", createdAt: at(9) });
      add(state, "paused", { status: "paused", createdAt: at(7) });
      add(state, "active-old", { status: "active", createdAt: at(2) });
    });
    const cards = await api.enrollment.myEnrollments();
    expect(cards.map((card) => card.id)).toEqual([
      id,
      "active-old",
      "paused",
      "boarding-new",
      "boarding-old",
      "done",
    ]);
  });

  it("leaves out what belongs to someone else", async () => {
    const { api } = start((state) => {
      add(state, "theirs", { learnerId: "someone-else" });
    });
    expect(await api.enrollment.myEnrollments()).toHaveLength(1);
  });

  it("counts the confirmed stages, and keeps the workspace locked", async () => {
    const { api } = start((state, own) => {
      own.status = "onboarding";
      delete own.currentSprintNo;
      for (const stage of [3, 4, 5, 6])
        delete state.tables.genesisConfirmations[`${own.id}:${stage}`];
    });
    const [card] = await api.enrollment.myEnrollments();
    expect(card).toMatchObject({
      genesisConfirmed: 2,
      workspaceUnlocked: false,
    });
    expect(card!.currentSprintNo).toBeUndefined();
  });
});

describe("enrollment.shift (I-92)", () => {
  it.each([
    [
      "during a shift",
      "2026-12-14T08:00:00Z",
      true,
      "2026-12-14T15:00:00.000Z",
    ],
    [
      "in the evening",
      "2026-12-14T16:00:00Z",
      false,
      "2026-12-15T07:00:00.000Z",
    ],
    ["on Friday", "2026-12-18T10:00:00Z", false, "2026-12-20T07:00:00.000Z"],
    ["at the start", "2026-12-14T07:00:00Z", true, "2026-12-14T15:00:00.000Z"],
    ["at the end", "2026-12-14T15:00:00Z", false, "2026-12-15T07:00:00.000Z"],
  ])("%s", async (_, now, onShift, nextChangeAt) => {
    const { api, clock, id } = start();
    clock.now = Date.parse(now);
    expect(await api.enrollment.shift(id)).toEqual({
      enrollmentId: id,
      enrollmentStatus: "active",
      onShift,
      timezone: "Africa/Cairo",
      nextChangeAt,
    });
  });

  it("is not on shift while the enrollment is paused", async () => {
    const { api, id } = start(paused);
    expect(await api.enrollment.shift(id)).toMatchObject({
      enrollmentStatus: "paused",
      onShift: false,
    });
  });

  it("has no answer before onboarding is complete", async () => {
    const { api, id } = start(withStatus("onboarding"));
    expect(await code(api.enrollment.shift(id))).toBe("OnboardingIncomplete");
  });
});

describe("enrollment.resume (I-91)", () => {
  it("ends the open pause now, and the clock runs on", async () => {
    const { api, id, row } = start((_, own) => {
      own.status = "paused";
      own.pauses = [{ from: 1, to: 2 }, { from: MONDAY - HOUR }];
    });
    expect(await api.enrollment.resume(id)).toMatchObject({
      id,
      status: "active",
      simulationTitle: "Courier Dispatch",
      versionNo: 1,
      estimatedSprints: 3,
    });
    expect((await row()).pauses).toEqual([
      { from: 1, to: 2 },
      { from: MONDAY - HOUR, to: MONDAY },
    ]);
    expect(await api.enrollment.shift(id)).toMatchObject({ onShift: true });
  });

  it("changes nothing for an active one: another tab was faster", async () => {
    const { api, clock, id, row } = start(paused);
    await api.enrollment.resume(id);
    const before = await row();
    clock.now += HOUR;
    expect(await api.enrollment.resume(id)).toMatchObject({ status: "active" });
    expect(await row()).toEqual(before);
  });

  it.each(["onboarding", "completed", "withdrawn"] as const)(
    "refuses a %s one",
    async (status) => {
      const { api, id, row } = start(withStatus(status));
      expect(await code(api.enrollment.resume(id))).toBe(
        "IllegalEnrollmentTransition",
      );
      expect((await row()).status).toBe(status);
    },
  );
});

describe("enrollment.withdraw (UC-13)", () => {
  it.each(["onboarding", "active", "paused"] as const)(
    "takes a %s one off the list, and the catalog offers it again",
    async (status) => {
      const { api, id, row } = start(withStatus(status));
      await api.enrollment.withdraw(id);
      expect(await row()).toMatchObject({
        status: "withdrawn",
        withdrawnAt: "2026-12-14T08:00:00.000Z",
      });
      expect(await api.enrollment.myEnrollments()).toEqual([]);
      const [offer] = await api.enrollment.catalog({});
      expect(offer!.enrollment).toBeUndefined();
    },
  );

  it("ends an open pause", async () => {
    const { api, id, row } = start(paused);
    await api.enrollment.withdraw(id);
    expect((await row()).pauses).toEqual([{ from: MONDAY - HOUR, to: MONDAY }]);
  });

  it("changes nothing the second time (A4)", async () => {
    const { api, clock, id, row } = start();
    await api.enrollment.withdraw(id);
    const before = await row();
    clock.now += HOUR;
    expect(await code(api.enrollment.withdraw(id))).toBe("none");
    expect(await row()).toEqual(before);
  });

  it("refuses a completed one (A2)", async () => {
    const { api, id, row } = start(withStatus("completed"));
    expect(await code(api.enrollment.withdraw(id))).toBe(
      "IllegalEnrollmentTransition",
    );
    expect((await row()).status).toBe("completed");
  });
});

describe("kanban.sprints (I-90)", () => {
  it("adds up the required tickets of the running sprint", async () => {
    const { api, id } = start();
    // Required: 5 + 3 + 3 + 5 + 3 + 3 + 3 + 1 + 2. Done: SIM-3 and SIM-4.
    expect(await api.kanban.sprints(id)).toEqual([
      {
        sprintNo: 1,
        goal: "Dispatchers can create a delivery and follow its status.",
        status: "active",
        requiredPoints: 28,
        donePoints: 3,
        knowledgeCheck: { state: "not_unlocked" },
      },
    ]);
  });

  const withChecks = (state: EngineState, own: EnrollmentRow) => {
    const { sprints, knowledgeChecks, quizAttempts } = state.tables;
    for (const sprintNo of [4, 3, 2]) {
      const sprintId = `sprint-${sprintNo}`;
      sprints[sprintId] = {
        id: sprintId,
        enrollmentId: own.id,
        sprintNo,
        goal: "Goal",
        status: "closed",
        startedAt: "2026-12-01T07:00:00.000Z",
        closedAt: "2026-12-10T07:00:00.000Z",
        completedPoints: 12,
      };
      knowledgeChecks[`check-${sprintNo}`] = {
        id: `check-${sprintNo}`,
        enrollmentId: own.id,
        sprintId,
        createdAt: "2026-12-10T07:00:00.000Z",
      };
    }
    const attempt = (
      sprintNo: number,
      attemptNo: number,
      submitted?: number,
    ) => {
      const id = `attempt-${sprintNo}-${attemptNo}`;
      quizAttempts[id] = {
        id,
        knowledgeCheckId: `check-${sprintNo}`,
        attemptNo,
        status: submitted === undefined ? "in_progress" : "submitted",
        ...(submitted !== undefined && {
          scorePct: submitted,
          submittedAt: "2026-12-11T07:00:00.000Z",
        }),
      };
    };
    attempt(3, 1);
    // The retake is for practice: the first attempt is the score of record.
    attempt(4, 2, 100);
    attempt(4, 1, 62.5);
  };

  it("is in order, with the state of each check", async () => {
    const { api, id } = start(withChecks);
    const sprints = await api.kanban.sprints(id);
    expect(sprints.map(({ sprintNo }) => sprintNo)).toEqual([1, 2, 3, 4]);
    expect(sprints.map(({ knowledgeCheck }) => knowledgeCheck)).toEqual([
      { state: "not_unlocked" },
      { checkId: "check-2", state: "available" },
      { checkId: "check-3", state: "available" },
      { checkId: "check-4", state: "submitted", scorePct: 62.5 },
    ]);
    expect(sprints[1]).toMatchObject({
      status: "closed",
      startedAt: "2026-12-01T07:00:00.000Z",
      closedAt: "2026-12-10T07:00:00.000Z",
      completedPoints: 12,
    });
  });
});

describe("notification.list (I-83)", () => {
  it("has the four of the default learner, newest first", async () => {
    const { api } = start();
    const { items, unreadCount, nextCursor } = await api.notification.list();
    expect(items.map(({ type }) => type)).toEqual([
      "review_verdict",
      "incident",
      "sprint_transition",
      "account",
    ]);
    expect(unreadCount).toBe(2);
    expect(nextCursor).toBeUndefined();
    expect(items[0]).not.toHaveProperty("userId");
  });

  const many = (state: EngineState) => {
    const { notifications, users } = state.tables;
    const [nour, other] = Object.keys(users);
    for (const id of Object.keys(notifications)) delete notifications[id];
    for (let index = 0; index < 45; index += 1) {
      notifications[`n-${index}`] = {
        id: `n-${index}`,
        userId: nour!,
        type: "mention",
        title: `Mention ${index}`,
        body: "",
        linkPath: "/catalog",
        // Two at a time have the same moment.
        createdAt: new Date(
          MONDAY + Math.floor(index / 2) * HOUR,
        ).toISOString(),
        ...(index < 40 && { readAt: "2026-12-20T00:00:00.000Z" }),
      };
    }
    notifications.theirs = {
      ...notifications["n-44"]!,
      id: "theirs",
      userId: other!,
    };
  };

  it("goes through the pages without a gap, and counts all that are unread", async () => {
    const { api } = start(many);
    const seen: string[] = [];
    const sizes: number[] = [];
    let cursor: string | undefined;
    do {
      const page = await api.notification.list(cursor);
      expect(page.unreadCount).toBe(5);
      seen.push(...page.items.map(({ id }) => id));
      sizes.push(page.items.length);
      cursor = page.nextCursor;
    } while (cursor);
    expect(sizes).toEqual([20, 20, 5]);
    expect(new Set(seen).size).toBe(45);
    expect(seen[0]).toBe("n-44");
    expect(seen).not.toContain("theirs");
  });
});

describe("someone else's enrollment looks like none (R-3)", () => {
  it.each([
    ["shift", "enrollment"],
    ["resume", "enrollment"],
    ["withdraw", "enrollment"],
    ["sprints", "kanban"],
  ] as const)("%s", async (operation, port) => {
    const { api } = start((state) => {
      add(state, "theirs", { learnerId: "someone-else", status: "paused" });
    });
    const call = (id: string): Promise<unknown> =>
      port === "kanban"
        ? api.kanban.sprints(id)
        : api.enrollment[operation as "shift" | "resume" | "withdraw"](id);
    expect(await code(call("theirs"))).toBe("NotFound");
    expect(await code(call("nothing"))).toBe("NotFound");
  });
});
