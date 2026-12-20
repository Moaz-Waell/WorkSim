import { describe, expect, it } from "vitest";

import { createServerMockApi } from "@/lib/api/adapters/mock/server";
import { createShowcase } from "@/lib/api/adapters/mock/fixtures/showcase";
import { readShowcase } from "@/lib/api/showcase";

const state = createShowcase();
const rows = <Row>(table: Record<string, Row>) => Object.values(table);

describe("the records of the public pages (§4.3.4)", () => {
  it("follow one ticket from Backlog to the merge", async () => {
    const { story } = await readShowcase();
    expect(story.ticket).toMatchObject({
      displayKey: "SIM-14",
      kanbanColumn: "done",
    });
    expect(story.file.content).toContain("status_code=404");
    expect(story.run).toMatchObject({ kind: "visible", status: "passed" });
    expect(story.pullRequest).toMatchObject({
      ticketKey: "SIM-14",
      status: "merged",
    });
    expect(
      story.pullRequest.revisions.map(({ round, verdict, comments }) => [
        round?.roundNo,
        verdict,
        comments.length,
      ]),
    ).toEqual([
      [1, "request_changes", 1],
      [2, "approve", 0],
    ]);
    expect(story.mainRevision).toBe(42);
  });

  it("show a hidden suite by names and categories only (NFR-22)", async () => {
    const { qaRun } = (await readShowcase()).story;
    expect(qaRun.kind).toBe("qa");
    for (const result of qaRun.results) {
      expect(Object.keys(result).toSorted()).toEqual([
        "category",
        "name",
        "outcome",
      ]);
      expect(result.category).toBeTruthy();
    }
  });

  it("keep the rules for events: never in Sprint 1, at most two (FR-72)", () => {
    for (const { id, sprintNo } of rows(state.tables.sprints)) {
      const incidents = rows(state.tables.tickets).filter(
        (ticket) => ticket.sprintId === id && ticket.type === "incident",
      );
      expect(incidents.length).toBeLessThanOrEqual(sprintNo === 1 ? 0 : 2);
    }
  });

  it("cannot be changed", async () => {
    const api = createServerMockApi();
    const ticket = rows(state.tables.tickets)[0]!;
    await expect(
      api.kanban.moveTicket(ticket.id, { to: "in_progress" }),
    ).rejects.toMatchObject({ code: "Forbidden" });
  });

  it("are the same on every day: their clock stands still", async () => {
    const { board } = await readShowcase();
    const overdue = board.filter((ticket) => ticket.overdue);
    expect(overdue.map(({ displayKey }) => displayKey).toSorted()).toEqual([
      "SIM-12",
      "SIM-13",
      "SIM-22",
      "SIM-6",
      "SIM-8",
    ]);
  });

  it("have diffs whose line counts are right", () => {
    for (const { unifiedDiff, files } of rows(state.tables.revisions)) {
      const added = unifiedDiff
        .split("\n")
        .filter((line) => /^\+(?!\+\+ )/.test(line));
      expect(added).toHaveLength(
        files.reduce((total, { linesAdded }) => total + linesAdded, 0),
      );
    }
  });
});

describe("the public portfolio", () => {
  const { metrics } = createServerMockApi();

  it("has the scores of the completed simulation and none for the running one", async () => {
    const { enrollments } = await metrics.publicPortfolio("nour-adel");
    expect(
      enrollments.map(({ status, metrics: values }) => [status, values.length]),
    ).toEqual([
      ["active", 0],
      ["completed", 6],
    ]);
    const completed = enrollments[1]!;
    // MT-6 is the mean of the first attempts (Appendix B).
    const scores = completed.knowledgeScores.map(({ scorePct }) => scorePct);
    const mean = scores.reduce((a, b) => a + b) / scores.length;
    expect(
      completed.metrics.find(({ metric }) => metric === "mt6")!.value,
    ).toBe(mean);
    expect(completed.eventsHandled).toBe(3);
  });

  it("is NotFound for an address that nobody has", async () => {
    await expect(metrics.publicPortfolio("nobody")).rejects.toMatchObject({
      code: "NotFound",
    });
  });
});
