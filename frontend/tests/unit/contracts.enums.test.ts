import { describe, expect, expectTypeOf, it } from "vitest";

import type {
  AgentRole,
  ApiMode,
  KanbanColumn,
  RunStatus,
  Severity,
  TicketType,
  UiTheme,
  Verdict,
} from "@/lib/api/contracts";

import { readText } from "../support/files";

/** Enumerations that only the backend uses. A new one has to be put here or in enums.ts. */
const BACKEND_ONLY = [
  "EffectKind",
  "FlowPurpose",
  "GatePurpose",
  "GuardrailOutcome",
  "GuardrailRule",
  "JobKind",
  "JobStatus",
  "MetricInputKind",
  "ReviewOutcomeKind",
  "SandboxImage",
  "SignalKind",
  "TestSuiteKind",
  "TimingMode",
  "TokenPurpose",
  "ToolOutcome",
];

/** Name → literals, from the class diagrams of CD-03. */
const specified = Object.fromEntries(
  [
    ...readText("docs/spec/SDD_04b1a_Enumerations_Core_Types.md").matchAll(
      /class (\w+) \{\s*<<enumeration[^>]*>>\s*([^}]*)\}/g,
    ),
  ].map(([, name = "", body = ""]) => [name, body.trim().split(/\s+/)]),
);

const declared = Object.fromEntries(
  [
    ...readText("src/lib/api/contracts/enums.ts").matchAll(
      /export type (\w+) =([^;]+);/g,
    ),
  ].map(([, name = "", body = ""]) => [
    name,
    [...body.matchAll(/"([^"]+)"/g)].map((match) => match[1]),
  ]),
);

describe("enums.ts against CD-03 (SDD_04b1a)", () => {
  it("reads the whole specification", () => {
    expect(Object.keys(specified)).toHaveLength(59 + 4);
    expect(Object.values(specified).flat()).toHaveLength(278);
  });

  it("accounts for every enumeration", () => {
    expect([...Object.keys(declared), ...BACKEND_ONLY].toSorted()).toEqual(
      Object.keys(specified).toSorted(),
    );
  });

  it.each(Object.keys(declared))("%s has the exact literals", (name) => {
    expect(declared[name]).toEqual(specified[name]);
  });
});

describe("the types that came before P0.5", () => {
  it("are still the same unions", () => {
    expectTypeOf<ApiMode>().toEqualTypeOf<"mock" | "http">();
    expectTypeOf<UiTheme>().toEqualTypeOf<"system" | "light" | "dark">();
    expectTypeOf<Severity>().toEqualTypeOf<"blocking" | "non_blocking">();
    expectTypeOf<TicketType>().toEqualTypeOf<
      "story" | "bug" | "incident" | "buffer"
    >();
    expectTypeOf<Verdict>().toEqualTypeOf<
      "approve" | "request_changes" | "changes_requested_final"
    >();
    expectTypeOf<RunStatus>().extract<"process_limit">().not.toBeNever();
    expectTypeOf<AgentRole>().extract<"technical_mentor">().not.toBeNever();
    expectTypeOf<KanbanColumn>().extract<"to_do">().not.toBeNever();
  });
});
