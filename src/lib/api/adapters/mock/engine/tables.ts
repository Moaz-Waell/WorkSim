import type {
  AccountStatus,
  ActivityKind,
  ActorKind,
  AgentRole,
  BusinessDate,
  Difficulty,
  EnrollmentId,
  EnrollmentStatus,
  Instant,
  KanbanColumn,
  SimulationId,
  SprintId,
  SprintStatus,
  TicketId,
  TicketOwner,
  TicketType,
  TrackType,
  TrackView,
  TransitionCode,
  UiTheme,
  UserId,
  UserRole,
  VersionStatus,
} from "../../../contracts";

import type { Pause, ShiftVersion } from "./clock";
import type { PeerStep, TicketFacts } from "./kanban-rules";

/**
 * The tables of SDD_04a that the screens need so far: the same columns, in camelCase. A
 * field that stands for another table, or for one that is not built yet, is marked "not a
 * column"; `tests/unit/sim.tables.test.ts` compares the rest with the schema.
 */
export interface UserRow {
  id: UserId;
  role: UserRole;
  email: string;
  emailVerifiedAt?: Instant;
  fullName: string;
  bio?: string;
  skillTags: string[];
  githubUrl?: string;
  linkedinUrl?: string;
  theme: UiTheme;
  emailDigestEnabled: boolean;
  status: AccountStatus;
  /** Not a column: `shift_window_versions`, oldest first (ADR-030). */
  shiftVersions: ShiftVersion[];
}

export interface SimulationRow {
  id: SimulationId;
  title: string;
  businessDomain: string;
}

export interface VersionRow {
  id: string;
  simulationId: SimulationId;
  versionNo: number;
  status: VersionStatus;
  difficulty: Difficulty;
  estimatedSprints: number;
  baselineCompetencies: string[];
  /** Not a column: SDD_04a has no text for the catalog card (G-UI-4). */
  description: string;
  /** Not a column: `version_tracks`. */
  tracks: TrackView[];
}

export interface EnrollmentRow {
  id: EnrollmentId;
  learnerId: UserId;
  simulationId: SimulationId;
  versionId: string;
  track: TrackType;
  status: EnrollmentStatus;
  currentSprintNo?: number;
  createdAt: Instant;
  /** Not a column: `pause_intervals`. */
  pauses: Pause[];
}

export interface SprintRow {
  id: SprintId;
  enrollmentId: EnrollmentId;
  sprintNo: number;
  goal: string;
  status: SprintStatus;
}

export interface TicketRow {
  id: TicketId;
  enrollmentId: EnrollmentId;
  sprintId: SprintId;
  displayKey: string;
  type: TicketType;
  owner: TicketOwner;
  kanbanColumn: KanbanColumn;
  title: string;
  description: string;
  storyPoints?: number;
  required: boolean;
  parentTicketId?: TicketId;
  blockedReason?: string;
  blockedByTicketId?: TicketId;
  doneAt?: Instant;
  /** Not a column: `acceptance_criteria_versions.items`. */
  acceptanceCriteria: string[];
  /** Not a column: the squad member behind `assignee_member_id`. */
  assignee?: { agentRole: AgentRole; displayName: string };
  /** Not a column: the date of `soft_deadline_b`, until the board computes it (P4.2). */
  dueOn?: BusinessDate;
  /** Not a column: `ticket_templates.peer_plan` and how far the ticket is on it. */
  peerPlan?: { steps: PeerStep[]; done: number; columnSince: Instant };
  /** Not a column: what later tables (runs, PRs) will answer. Set by the seed until then. */
  facts: Pick<
    TicketFacts,
    "planned" | "openPr" | "latestRunPassed" | "approved"
  >;
}

export interface ActivityRow {
  id: string;
  ticketId: TicketId;
  kind: ActivityKind;
  transition?: TransitionCode;
  fromColumn?: KanbanColumn;
  toColumn?: KanbanColumn;
  actor: ActorKind;
  occurredAt: Instant;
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
