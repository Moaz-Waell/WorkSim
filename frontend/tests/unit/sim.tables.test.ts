import { describe, expect, it } from "vitest";

import { readText } from "../support/files";

/** Table → column names and their definitions, from SDD_04a. */
const schema = Object.fromEntries(
  [
    ...readText("docs/spec/SDD_04a_schema.sql").matchAll(
      /CREATE TABLE (\w+) \(([\s\S]*?)\n\);/g,
    ),
  ].map(([, table = "", body = ""]) => [
    table,
    Object.fromEntries(
      [...body.matchAll(/^ {2}([a-z]\w*) (.+?),?$/gm)].map(
        ([, name = "", definition = ""]) => [name, definition],
      ),
    ),
  ]),
);

const TABLES = {
  UserRow: "users",
  OneTimeTokenRow: "one_time_tokens",
  FederatedIdentityRow: "federated_identities",
  SimulationRow: "simulations",
  VersionRow: "simulation_versions",
  EnrollmentRow: "enrollments",
  GenesisConfirmationRow: "genesis_confirmations",
  SprintRow: "sprints",
  KnowledgeCheckRow: "knowledge_checks",
  QuizAttemptRow: "quiz_attempts",
  TicketRow: "tickets",
  ActivityRow: "ticket_activities",
  WorkingCopyRow: "working_copies",
  FileRow: "working_copy_files",
  RunRow: "test_runs",
  PullRequestRow: "pull_requests",
  RevisionRow: "pr_revisions",
  RoundRow: "review_rounds",
  CommentRow: "review_comments",
  PortfolioRow: "portfolios",
  NotificationRow: "notifications",
} as const;

const snake = (name: string) =>
  name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

/** The fields of a row type, without the ones marked "Not a column". */
function columnsOf(row: string) {
  const source = readText("src/lib/api/adapters/mock/engine/tables.ts");
  const body = new RegExp(`export interface ${row} \\{\\n([\\s\\S]*?)\\n\\}`)
    .exec(source)![1]!
    .concat("\n");
  return [
    ...body
      .replace(/ {2}\/\*\* Not a column[^\n]*\*\/\n[^\n]*\n/g, "")
      .matchAll(/^ {2}(\w+)(\??): /gm),
  ].map(([, name = "", optional]) => ({
    name: snake(name),
    nullable: optional === "?",
  }));
}

describe("the mock tables against SDD_04a", () => {
  it.each(Object.entries(TABLES))("%s has the columns of %s", (row, table) => {
    const columns = columnsOf(row);
    expect(columns.length).toBeGreaterThan(2);
    for (const { name, nullable } of columns) {
      const definition = schema[table]![name];
      expect(definition, `${table}.${name}`).toBeDefined();
      // An identity column is never null either.
      const required = /NOT NULL|GENERATED/.test(definition!);
      expect(nullable, `${table}.${name} may be empty`).toBe(!required);
    }
  });
});
