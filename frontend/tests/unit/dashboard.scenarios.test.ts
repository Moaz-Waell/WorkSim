import { describe, expect, it } from "vitest";

import { createMockApi } from "@/lib/api/adapters/mock/create-api";
import { memoryPersistence } from "@/lib/api/adapters/mock/engine/persistence";
import { SimEngine } from "@/lib/api/adapters/mock/engine/sim-engine";
import { createState } from "@/lib/api/adapters/mock/fixtures/scenarios";
import { dashboard } from "@/lib/api/adapters/mock/fixtures/scenarios/dashboard";

/** Monday 14 December 2026, 10:00 in Cairo. */
const MONDAY = Date.parse("2026-12-14T08:00:00Z");

const open = (seedId: string) =>
  createMockApi(
    new SimEngine({
      persistence: memoryPersistence(createState(seedId)),
      now: () => MONDAY,
    }),
  );

/** What the page asks for, in short. */
async function summary(seedId: string) {
  const api = open(seedId);
  const me = await api.auth.me();
  const cards = await api.enrollment.myEnrollments();
  const inbox = await api.notification.list();
  const rows = await Promise.all(
    cards.map(async ({ id, status, genesisConfirmed, currentSprintNo }) => {
      const sprints =
        status === "onboarding" ? [] : await api.kanban.sprints(id);
      return {
        status,
        genesisConfirmed,
        currentSprintNo,
        sprints: sprints.map(
          ({ sprintNo, status: state, knowledgeCheck }) =>
            `${sprintNo} ${state} ${knowledgeCheck.state}`,
        ),
      };
    }),
  );
  return {
    verified: me.emailVerified,
    shift: me.shiftWindow !== undefined,
    notifications: inbox.items.length,
    rows,
  };
}

describe("the scenarios of the dashboard (R14)", () => {
  it.each(["dashboard.empty", "dashboard.unverified"])(
    "%s has nothing at all",
    async (id) => {
      expect(await summary(id)).toEqual({
        verified: id === "dashboard.empty",
        shift: false,
        notifications: 0,
        rows: [],
      });
    },
  );

  it.each([
    ["dashboard.onboarding", 2],
    ["dashboard.stages-confirmed", 6],
  ])("%s has one enrollment with %i stages", async (id, stages) => {
    const { shift, rows } = await summary(id);
    expect(shift).toBe(false);
    expect(rows).toEqual([
      expect.objectContaining({
        status: "onboarding",
        genesisConfirmed: stages,
      }),
    ]);
  });

  it("two-active: Sprint 2 with a ready check, and one in onboarding", async () => {
    const { shift, rows } = await summary("dashboard.two-active");
    expect(shift).toBe(true);
    expect(rows).toMatchObject([
      {
        status: "active",
        currentSprintNo: 2,
        sprints: ["1 closed available", "2 active not_unlocked"],
      },
      { status: "onboarding", genesisConfirmed: 4 },
    ]);
  });

  it("paused: Sprint 2, with a pause that has not ended", async () => {
    const { rows } = await summary("dashboard.paused");
    expect(rows).toMatchObject([
      {
        status: "paused",
        sprints: ["1 closed submitted", "2 active not_unlocked"],
      },
    ]);
  });

  it("completed: three closed sprints and nothing open", async () => {
    const { rows } = await summary("dashboard.completed");
    expect(rows).toMatchObject([
      {
        status: "completed",
        sprints: [
          "1 closed submitted",
          "2 closed submitted",
          "3 closed submitted",
        ],
      },
    ]);
  });

  it("several-checks: two of them wait", async () => {
    const { rows } = await summary("dashboard.several-checks");
    expect(rows[0]!.sprints).toEqual([
      "1 closed available",
      "2 closed available",
      "3 active not_unlocked",
    ]);
  });

  it("closes each sprint before the next one starts", () => {
    for (const create of Object.values(dashboard)) {
      const sprints = Object.values(create().tables.sprints).toSorted(
        (a, b) => a.sprintNo - b.sprintNo,
      );
      sprints.forEach((sprint, index) => {
        expect(sprint.sprintNo).toBe(index + 1);
        const next = sprints[index + 1];
        if (next && sprint.closedAt) {
          expect(Date.parse(next.startedAt!)).toBeGreaterThanOrEqual(
            Date.parse(sprint.closedAt),
          );
        }
      });
    }
  });
});
