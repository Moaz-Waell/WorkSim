import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { BoardColumn } from "@/components/patterns/board-column";
import { IncidentCard } from "@/components/patterns/incident-card";
import { MetricList } from "@/components/patterns/metric-list";
import { ShiftWeek, shiftBands } from "@/components/patterns/shift-week";
import { TestResults } from "@/components/patterns/test-results";
import { TicketCard } from "@/components/patterns/ticket-card";
import type { TicketView } from "@/lib/api/contracts";
import { formatBusinessDate, formatRecordedAt } from "@/lib/dates";

afterEach(cleanup);

const ticket = (facts: Partial<TicketView> = {}): TicketView => ({
  id: "1",
  displayKey: "SIM-14",
  type: "story",
  title: "Validate the delivery status",
  description: "Never back.",
  acceptanceCriteria: [],
  storyPoints: 5,
  kanbanColumn: "to_do",
  owner: "learner",
  required: true,
  dueOn: "2026-12-16",
  overdue: false,
  ...facts,
});

describe("dates", () => {
  it("shows a business date without a time zone", () => {
    expect(formatBusinessDate("2026-12-16")).toBe("Wed 16 Dec");
  });
  it("shows a record in UTC and says so (UI-05)", () => {
    expect(formatRecordedAt("2026-12-14T00:05:00.000Z")).toBe(
      "14 Dec 2026, 00:05 UTC",
    );
  });
});

describe("TicketCard", () => {
  it("shows the id, the title, the points, the assignee and the due date", () => {
    render(<TicketCard ticket={ticket()} learner="Nour Adel" />);
    const card = within(screen.getByRole("article"));
    for (const text of [
      "Story",
      "SIM-14",
      "Validate the delivery status",
      "5 pts",
      "Nour Adel",
      "Due Wed 16 Dec",
    ]) {
      expect(card.getByText(text)).toBeTruthy();
    }
    expect(card.queryByText("AI")).toBeNull();
  });

  it("marks a peer's ticket as AI and as locked", () => {
    render(
      <TicketCard
        learner="Nour Adel"
        ticket={ticket({
          owner: "peer",
          assignee: { agentRole: "peer_developer", displayName: "Salma" },
        })}
      />,
    );
    const card = within(screen.getByRole("article"));
    expect(card.getByText("Salma")).toBeTruthy();
    expect(card.getByText("AI")).toBeTruthy();
    expect(
      card.getByText("A teammate's ticket. You can't move it."),
    ).toBeTruthy();
  });

  it("stacks Incident, Blocked, Overdue in this order, and says which date was missed", () => {
    const { container } = render(
      <TicketCard
        learner="Nour Adel"
        ticket={ticket({
          type: "incident",
          overdue: true,
          blocked: { reason: "Waiting for a key." },
        })}
      />,
    );
    const text = container.textContent!;
    const places = ["Blocked", "Overdue", "Missed Wed 16 Dec"].map((label) =>
      text.indexOf(label),
    );
    expect(text.lastIndexOf("Incident")).toBeLessThan(places[0]!);
    expect(places[0]).toBeGreaterThan(0);
    expect(places).toEqual(places.toSorted((a, b) => a - b));
    expect(text).not.toContain("Due Wed");
  });

  it("leaves out what a ticket does not have", () => {
    render(
      <TicketCard
        learner="Nour Adel"
        ticket={ticket({ storyPoints: undefined, dueOn: undefined })}
      />,
    );
    expect(screen.queryByText(/pts|Due/)).toBeNull();
  });
});

describe("BoardColumn", () => {
  it("counts the tickets and their points", () => {
    render(
      <BoardColumn
        column="to_do"
        learner="Nour Adel"
        tickets={[
          ticket(),
          ticket({ id: "2", storyPoints: 3 }),
          ticket({ id: "3", storyPoints: undefined }),
        ]}
      />,
    );
    expect(screen.getByText("3 · 8 pts")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });
});

describe("TestResults", () => {
  it("gives each outcome a word and counts an error as failed", () => {
    render(
      <TestResults
        run={{
          id: "1",
          kind: "qa",
          status: "failed",
          durationMs: 3400,
          outputTruncated: false,
          results: [
            { name: "test_a", outcome: "passed" },
            { name: "test_b", outcome: "failed", category: "Edge cases" },
            { name: "test_c", outcome: "error" },
            { name: "test_d", outcome: "skipped" },
          ],
        }}
      />,
    );
    expect(screen.getByText("1 passed · 2 failed · 3.4 s")).toBeTruthy();
    const rows = screen.getAllByRole("listitem").map((row) => row.textContent);
    expect(rows).toEqual([
      "Passedtest_a",
      "Failedtest_bEdge cases",
      "Errortest_c",
      "Skippedtest_d",
    ]);
  });
});

describe("IncidentCard", () => {
  it("names the event and its ticket", () => {
    render(
      <IncidentCard
        eventType="external_service_outage"
        ticket={ticket({ type: "incident", displayKey: "SIM-22" })}
      />,
    );
    expect(screen.getByText("External service outage")).toBeTruthy();
    expect(screen.getByText("SIM-22")).toBeTruthy();
  });
});

describe("MetricList", () => {
  it("rounds to one decimal, and says when there is nothing to measure", () => {
    render(
      <MetricList
        metrics={[
          { metric: "mt1", value: 87.5 },
          { metric: "mt3", value: 86.6667 },
          { metric: "mt4", value: 75 },
          { metric: "mt7" },
        ]}
      />,
    );
    const values = screen
      .getAllByRole("definition")
      .map((value) => value.querySelector(".sr-only")?.textContent);
    expect(values).toEqual([
      "87.5 out of 100",
      "86.7 out of 100",
      "75 out of 100",
      undefined,
    ]);
    expect(screen.getByText("Not yet available")).toBeTruthy();
  });
});

describe("ShiftWeek", () => {
  const shift = {
    timezone: "Africa/Cairo",
    shiftStart: "09:00",
    workdays: [0, 1, 2, 3, 4] as (0 | 1 | 2 | 3 | 4)[],
  };

  it("has a band of 8 hours on each workday", () => {
    const day = [{ from: 540, to: 1020 }];
    expect(shiftBands(shift)).toEqual([day, day, day, day, day, [], []]);
  });

  it("carries a late shift over midnight, also from Saturday to Sunday", () => {
    const bands = shiftBands({ ...shift, shiftStart: "20:00", workdays: [6] });
    expect(bands[6]).toEqual([{ from: 1200, to: 1440 }]);
    expect(bands[0]).toEqual([{ from: 0, to: 240 }]);
    expect(bands.slice(1, 6).flat()).toEqual([]);
  });

  it("says the same in words, with the time zone", () => {
    render(<ShiftWeek shift={shift} />);
    expect(
      screen.getByText(
        "Sunday, Monday, Tuesday, Wednesday, Thursday · 09:00–17:00 Africa/Cairo",
      ),
    ).toBeTruthy();
  });
});
