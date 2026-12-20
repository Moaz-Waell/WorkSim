import { describe, expect, it } from "vitest";

import {
  allowedMoves,
  checkClearFlag,
  checkFlag,
  checkMove,
  COLUMNS,
  TRANSITIONS,
  type Actor,
  type TicketFacts,
} from "@/lib/api/adapters/mock/engine/kanban-rules";
import type { KanbanColumn } from "@/lib/api/contracts";

import { readText } from "../support/files";

const ACTORS: Actor[] = ["learner", "scrum_master", "tech_lead", "system"];

/** A learner ticket with nothing in its favour. */
const ticket = (facts: Partial<TicketFacts> = {}): TicketFacts => ({
  column: "to_do",
  owner: "learner",
  blocked: false,
  inProgress: 0,
  wipLimit: 2,
  ...facts,
});

/** Every guard of every transition is met. */
const READY: Partial<TicketFacts> = {
  planned: true,
  latestRunPassed: true,
  returned: true,
  approved: true,
  merged: true,
  failedQa: true,
};

const COLUMN_NAMES: Record<string, KanbanColumn> = {
  Backlog: "backlog",
  "To Do": "to_do",
  "In Progress": "in_progress",
  "Code Review": "code_review",
  "In QA": "in_qa",
  Done: "done",
};

describe("the transition table against Appendix A", () => {
  it("has T1 to T8 with the same columns", () => {
    const rows = readText("docs/spec/WorkSim_SRS_v1.1.md")
      .split("# Appendix A: Kanban State Transition Table")[1]!
      .split("\n")
      .filter((line) => /^\| T\d/.test(line))
      .map((line) => line.split("|").map((cell) => cell.trim()))
      .map(([, code, from, to]) => ({
        code,
        from: COLUMN_NAMES[from!],
        to: COLUMN_NAMES[to!],
      }));
    expect(rows).toHaveLength(8);
    expect(
      TRANSITIONS.map(({ code, from, to }) => ({ code, from, to })),
    ).toEqual(rows);
  });
});

describe("allowed transitions", () => {
  const CASES: [
    string,
    Actor,
    KanbanColumn,
    KanbanColumn,
    Partial<TicketFacts>,
  ][] = [
    ["T1", "scrum_master", "backlog", "to_do", { planned: true }],
    ["T2", "learner", "to_do", "in_progress", { inProgress: 1 }],
    ["T3", "learner", "in_progress", "to_do", {}],
    ["T4", "system", "in_progress", "code_review", { latestRunPassed: true }],
    ["T5", "system", "code_review", "in_progress", { returned: true }],
    ["T5", "tech_lead", "code_review", "in_progress", { returned: true }],
    ["T5", "learner", "code_review", "in_progress", { returned: true }],
    ["T6", "system", "code_review", "in_qa", { approved: true }],
    ["T7", "system", "in_qa", "done", { merged: true }],
    ["T8", "system", "in_qa", "in_progress", { failedQa: true }],
  ];

  it("cover the whole table", () => {
    expect(new Set(CASES.map(([code]) => code))).toEqual(
      new Set(TRANSITIONS.map(({ code }) => code)),
    );
  });

  it.each(CASES)("%s by the %s: %s → %s", (code, actor, column, to, facts) => {
    expect(checkMove(actor, ticket({ column, ...facts }), to)).toEqual({
      allowed: true,
      code,
    });
  });
});

describe("P1: peer tickets (PeerScheduleGuard)", () => {
  const AFTER = 240;
  /** Waiting in a column for the authored move to `next`, with every other fact in favour. */
  const peer = (
    column: KanbanColumn,
    next: KanbanColumn | undefined,
    minutesInColumn = AFTER,
  ) =>
    ticket({
      ...READY,
      column,
      owner: "peer",
      minutesInColumn,
      ...(next && { peerStep: { to: next, afterBusinessMinutes: AFTER } }),
    });
  const PAIRS = COLUMNS.flatMap((from) =>
    COLUMNS.filter((to) => to !== from).map((to) => ({ from, to })),
  );
  const ALLOWED = { allowed: true, code: "P1" };
  const REJECTED = { allowed: false, rule: "P1" };

  it.each(PAIRS)(
    "the scheduler moves $from → $to when that is the next authored column",
    ({ from, to }) => {
      expect(checkMove("system", peer(from, to), to)).toEqual(ALLOWED);
      expect(checkMove("system", peer(from, to, AFTER + 600), to)).toEqual(
        ALLOWED,
      );
    },
  );

  it.each(PAIRS)(
    "with $to next after $from, every other target is rejected",
    ({ from, to: next }) => {
      const others = COLUMNS.filter((to) => to !== next);
      expect(others).toHaveLength(5);
      for (const to of others) {
        expect(checkMove("system", peer(from, next), to), to).toEqual(REJECTED);
      }
    },
  );

  it.each([0, 1, AFTER - 1])("%i of 240 minutes is too early", (minutes) => {
    for (const { from, to } of PAIRS) {
      expect(checkMove("system", peer(from, to, minutes), to)).toEqual(
        REJECTED,
      );
    }
  });

  it("no one else moves a peer ticket along its path", () => {
    for (const { from, to } of PAIRS) {
      expect(checkMove("tech_lead", peer(from, to), to)).toEqual(REJECTED);
      if (from === "backlog" && to === "to_do") continue;
      expect(checkMove("scrum_master", peer(from, to), to)).toEqual(REJECTED);
    }
  });

  it("a learner's request is refused as ownership (UC-15 A4, SEQ-16)", () => {
    for (const { from, to } of PAIRS) {
      expect(checkMove("learner", peer(from, to), to)).toEqual({
        allowed: false,
        rule: "FR-22",
      });
    }
  });

  it("sprint planning brings it from Backlog to To Do by T1 (UC-19)", () => {
    const waiting = ticket({ column: "backlog", owner: "peer" });
    expect(
      checkMove("scrum_master", { ...waiting, planned: true }, "to_do"),
    ).toEqual({ allowed: true, code: "T1" });
    expect(checkMove("scrum_master", waiting, "to_do")).toEqual({
      allowed: false,
      rule: "T1",
    });
  });

  it("a ticket at the end of its path stays there", () => {
    for (const to of COLUMNS) {
      expect(checkMove("system", peer("done", undefined), to)).toEqual(
        REJECTED,
      );
    }
  });
});

describe("rejected transitions name their rule", () => {
  it.each<
    [string, string, Actor, KanbanColumn, KanbanColumn, Partial<TicketFacts>]
  >([
    ["not planned", "T1", "scrum_master", "backlog", "to_do", {}],
    ["the learner plans", "T1", "learner", "backlog", "to_do", READY],
    ["blocked", "T2", "learner", "to_do", "in_progress", { blocked: true }],
    [
      "at the WIP limit",
      "FR-23",
      "learner",
      "to_do",
      "in_progress",
      { inProgress: 2 },
    ],
    [
      "blocked comes before the limit",
      "T2",
      "learner",
      "to_do",
      "in_progress",
      { blocked: true, inProgress: 2 },
    ],
    ["the system pulls", "T2", "system", "to_do", "in_progress", READY],
    [
      "with an open PR",
      "T3",
      "learner",
      "in_progress",
      "to_do",
      { openPr: true },
    ],
    ["no passing run", "T4", "system", "in_progress", "code_review", {}],
    [
      "the learner drags into review",
      "T4",
      "learner",
      "in_progress",
      "code_review",
      READY,
    ],
    ["nothing sent it back", "T5", "learner", "code_review", "in_progress", {}],
    ["no approval", "T6", "system", "code_review", "in_qa", {}],
    ["not merged", "T7", "system", "in_qa", "done", {}],
    ["no QA failure", "T8", "system", "in_qa", "in_progress", {}],
    [
      "the learner moves into In QA",
      "FR-22",
      "learner",
      "code_review",
      "in_qa",
      READY,
    ],
    ["the learner moves into Done", "FR-22", "learner", "in_qa", "done", READY],
    ["the learner skips to Done", "FR-22", "learner", "to_do", "done", READY],
    [
      "a column is skipped",
      "Appendix A",
      "system",
      "backlog",
      "in_progress",
      READY,
    ],
    ["back out of Done", "Appendix A", "system", "done", "in_qa", READY],
    ["no move at all", "Appendix A", "learner", "to_do", "to_do", READY],
  ])("%s → %s", (_, rule, actor, column, to, facts) => {
    expect(checkMove(actor, ticket({ column, ...facts }), to)).toEqual({
      allowed: false,
      rule,
    });
  });

  it("every pair outside the table is rejected for a learner ticket", () => {
    const known = new Set(TRANSITIONS.map(({ from, to }) => `${from}>${to}`));
    let checked = 0;
    for (const column of COLUMNS) {
      for (const to of COLUMNS) {
        if (known.has(`${column}>${to}`)) continue;
        for (const actor of ACTORS) {
          checked += 1;
          expect(
            checkMove(actor, ticket({ column, ...READY }), to).allowed,
            `${actor} ${column} → ${to}`,
          ).toBe(false);
        }
      }
    }
    expect(checked).toBe((36 - 8) * 4);
  });
});

describe("Blocked flag (F1, F2)", () => {
  it.each<[KanbanColumn, boolean]>([
    ["backlog", false],
    ["to_do", true],
    ["in_progress", true],
    ["code_review", false],
    ["in_qa", false],
    ["done", false],
  ])("can be set in %s: %s", (column, allowed) => {
    for (const actor of ["learner", "system"] as const) {
      expect(checkFlag(actor, ticket({ column }))).toEqual(
        allowed ? { allowed, code: "F1" } : { allowed, rule: "F1" },
      );
    }
  });

  it("is cleared only when it is set", () => {
    expect(checkClearFlag("learner", ticket({ blocked: true }))).toEqual({
      allowed: true,
      code: "F2",
    });
    expect(checkClearFlag("learner", ticket())).toEqual({
      allowed: false,
      rule: "F2",
    });
  });

  it("is not for the learner on a peer ticket, nor for an agent", () => {
    const peer = ticket({ owner: "peer", blocked: true });
    expect(checkFlag("learner", peer)).toEqual({
      allowed: false,
      rule: "FR-22",
    });
    expect(checkClearFlag("learner", peer)).toEqual({
      allowed: false,
      rule: "FR-22",
    });
    expect(checkFlag("tech_lead", ticket())).toEqual({
      allowed: false,
      rule: "F1",
    });
  });
});

describe("allowedMoves (G-UI-2)", () => {
  it.each<[string, Partial<TicketFacts>, KanbanColumn[]]>([
    ["To Do", { column: "to_do" }, ["in_progress"]],
    ["To Do, blocked", { column: "to_do", blocked: true }, []],
    ["To Do at the limit", { column: "to_do", inProgress: 2 }, []],
    ["In Progress", { column: "in_progress" }, ["to_do"]],
    ["In Progress with a PR", { column: "in_progress", openPr: true }, []],
    ["Code Review", { column: "code_review" }, []],
    ["In QA", { column: "in_qa" }, []],
    ["Done", { column: "done" }, []],
    ["Backlog", { column: "backlog", planned: true }, []],
    [
      "a peer ticket that is due",
      {
        owner: "peer",
        peerStep: { to: "in_progress", afterBusinessMinutes: 60 },
        minutesInColumn: 60,
      },
      [],
    ],
  ])("%s", (_, facts, expected) => {
    expect(allowedMoves(ticket(facts))).toEqual(expected);
  });
});
