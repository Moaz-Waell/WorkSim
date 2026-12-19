import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { StatusChip } from "@/components/patterns/status-chip";
import { en } from "@/content/strings/en";
import { STATUS, type StatusKey } from "@/design/status";

import { readText } from "../support/files";

afterEach(cleanup);

/** Plan §2.2.5, row by row: key, label, token, icon. */
const PLANNED: [StatusKey, string, string, string][] = [
  ["run.queued", "Queued", "primary", "HourglassMedium"],
  ["run.running", "Running", "primary", "CircleNotch"],
  ["run.passed", "Passed", "success", "CheckCircle"],
  ["run.failed", "Failed", "danger", "XCircle"],
  ["run.time_limit_exceeded", "Time Limit Exceeded", "danger", "Timer"],
  ["run.out_of_memory", "Out of Memory", "danger", "Memory"],
  ["run.process_limit", "Process Limit", "danger", "TreeStructure"],
  ["run.output_truncated", "Output Truncated", "warning", "Scissors"],
  ["verdict.approve", "Approved", "success", "SealCheck"],
  [
    "verdict.request_changes",
    "Changes Requested",
    "danger",
    "PencilSimpleLine",
  ],
  [
    "verdict.changes_requested_final",
    "Changes Requested (Final)",
    "danger",
    "PencilSimpleLine",
  ],
  ["severity.blocking", "Blocking", "danger", "WarningOctagon"],
  ["severity.non_blocking", "Non-blocking", "neutral", "ChatCircleText"],
  ["ticket.blocked", "Blocked", "warning", "Prohibit"],
  ["ticket.overdue", "Overdue", "warning", "CalendarX"],
  ["ticket.incident", "Incident", "danger", "Siren"],
  ["enrollment.paused", "Paused", "dusk", "PauseCircle"],
  ["shift.off", "Off Shift", "dusk", "MoonStars"],
  ["message.queued", "Queued", "warning", "ClockCountdown"],
  ["pr.merged", "Merged", "success", "GitMerge"],
  ["revision.needs_update", "Needs Update", "warning", "ArrowsClockwise"],
];

const KEYS = Object.keys(STATUS) as StatusKey[];

describe("status.ts (plan §2.2.5)", () => {
  it("has exactly the planned values", () => {
    expect(KEYS.toSorted()).toEqual(PLANNED.map(([key]) => key).toSorted());
  });

  it.each(PLANNED)("%s is %s, %s, %s", (key, label, tone, icon) => {
    const status = STATUS[key];
    expect(en[status.label]).toBe(label);
    expect(status.tone).toBe(tone);
    expect(status.icon.displayName).toBe(`${icon}Icon`);
  });

  it("covers every icon and label of the plan table", () => {
    const table = readText("docs/spec/UI_FRONTEND_PLAN.md")
      .split("#### 2.2.5")[1]!
      .split("#### 2.2.6")[0]!
      .split("\n")
      .filter((line) => line.startsWith("| ") && !line.startsWith("| Domain"));
    expect(table).toHaveLength(15);
    const icons = table.flatMap((row) =>
      [...row.split("|")[4]!.matchAll(/`(\w+)`/g)].map((match) => match[1]),
    );
    const labels = table.flatMap((row) =>
      row
        .split("|")[2]!
        .split(" / ")
        .map((label) => label.replace(/ \(#n\)| · missed .*$/, "").trim()),
    );
    expect(new Set(icons)).toEqual(new Set(PLANNED.map((row) => row[3])));
    expect(new Set(labels)).toEqual(new Set(PLANNED.map((row) => row[1])));
  });
});

describe("StatusChip", () => {
  it.each(KEYS)("%s shows an icon and a word", (key) => {
    const { container } = render(<StatusChip status={key} />);
    expect(container.querySelector("svg")).not.toBeNull();
    expect(container.textContent?.trim()).toBe(en[STATUS[key].label]);
  });

  it("adds the queue position and the missed date", () => {
    const text = (chip: ReactNode) => render(chip).container.textContent;
    expect(text(<StatusChip status="run.queued" position={3} />)).toBe(
      "Queued (#3)",
    );
    expect(text(<StatusChip status="ticket.overdue" missed="14 Dec" />)).toBe(
      "Overdue · missed 14 Dec",
    );
  });

  it.each(KEYS)(
    "%s spins only while running, and never under reduced motion",
    (key) => {
      const { container } = render(<StatusChip status={key} />);
      expect(container.innerHTML.includes("motion-safe:animate-spin")).toBe(
        key === "run.running",
      );
      expect(container.innerHTML).not.toMatch(/[\s"]animate-/);
    },
  );
});
