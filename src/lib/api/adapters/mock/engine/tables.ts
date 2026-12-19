import type {
  ActivityKind,
  AgentRole,
  BusinessDate,
  Difficulty,
  EnrollmentId,
  EnrollmentStatus,
  Instant,
  KanbanColumn,
  ProfileView,
  SimulationId,
  SprintId,
  SprintStatus,
  TicketId,
  TicketOwner,
  TicketType,
  TrackType,
  TrackView,
  TransitionCode,
  UserId,
  VersionStatus,
} from "../../../contracts";

import type { Pause, ShiftVersion } from "./clock";
import type { TicketFacts } from "./kanban-rules";

/**
 * Normalized rows: each fact is stored once and points to others by id. SDD_04a is not in
 * `docs/spec`, so only what the screens need so far is here, under the names of CD-28.
 */
export interface UserRow extends Omit<
  ProfileView,
  "shiftWindow" | "nextShiftWindow"
> {
  /** Oldest first (ADR-030). */
  shiftVersions: ShiftVersion[];
}

export interface SimulationRow {
  id: SimulationId;
  title: string;
  domain: string;
  description: string;
  difficulty: Difficulty;
  sprintCount: number;
  competencies: string[];
}

export interface VersionRow {
  id: string;
  simulationId: SimulationId;
  number: number;
  status: VersionStatus;
  tracks: TrackView[];
}

export interface EnrollmentRow {
  id: EnrollmentId;
  userId: UserId;
  versionId: string;
  track: TrackType;
  status: EnrollmentStatus;
  currentSprint: number;
  startedAt: Instant;
  pauses: Pause[];
}

export interface SprintRow {
  id: SprintId;
  enrollmentId: EnrollmentId;
  number: number;
  goal: string;
  status: SprintStatus;
}

export interface TicketRow {
  id: TicketId;
  sprintId: SprintId;
  key: string;
  type: TicketType;
  title: string;
  description: string;
  acceptanceCriteria: string[];
  points: number;
  column: KanbanColumn;
  owner: TicketOwner;
  assignee?: { role: AgentRole; name: string };
  required: boolean;
  dueOn?: BusinessDate;
  blocked?: { reason: string; byTicketId?: TicketId };
  parentId?: TicketId;
  /** What later tables (runs, PRs, jobs) will answer. Set by the seed until they exist. */
  facts: Pick<
    TicketFacts,
    "planned" | "openPr" | "latestRunPassed" | "approved"
  >;
}

export interface ActivityRow {
  id: string;
  ticketId: TicketId;
  kind: ActivityKind;
  code?: TransitionCode;
  from?: KanbanColumn;
  to?: KanbanColumn;
  at: Instant;
}

type Table<Row> = Record<string, Row>;

export interface Tables {
  users: Table<UserRow>;
  simulations: Table<SimulationRow>;
  versions: Table<VersionRow>;
  enrollments: Table<EnrollmentRow>;
  sprints: Table<SprintRow>;
  tickets: Table<TicketRow>;
  activity: Table<ActivityRow>;
}

export interface EngineState {
  seedId: string;
  /** Who is signed in. The ports never carry it (FE-R5). */
  sessionUserId: UserId | null;
  tables: Tables;
}
