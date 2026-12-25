import type {
  AccountStatus,
  ActivityKind,
  ActorKind,
  AgentRole,
  AttemptStatus,
  BusinessDate,
  CommentId,
  CommentView,
  Difficulty,
  EnrollmentId,
  EnrollmentStatus,
  FileChange,
  GenesisStage,
  IdpProvider,
  Instant,
  KanbanColumn,
  KnowledgeCheckId,
  MetricValue,
  NotificationId,
  NotificationType,
  PortfolioEnrollment,
  PrStatus,
  PullRequestId,
  QuizAttemptId,
  RoundKind,
  RunKind,
  RunStatus,
  SandboxRunId,
  Severity,
  SimulationId,
  SprintId,
  SprintStatus,
  TestResult,
  TicketId,
  TicketOwner,
  TicketType,
  TrackType,
  TrackView,
  TransitionCode,
  UiTheme,
  UserId,
  UserRole,
  Verdict,
  VersionStatus,
  Visibility,
  WorkingCopyId,
  WorkingCopyStatus,
} from "../../../contracts";

import type { Pause, ShiftVersion } from "./clock";
import type { TicketFacts } from "./kanban-rules";

/**
 * One stage of the authored path in `ticket_templates.peer_plan`. The column is untyped
 * `jsonb`; UC-20 and SEQ-19 give what it holds: a business-time duration for each stage and,
 * where one is written, a milestone.
 */
export interface PeerStage {
  column: KanbanColumn;
  /** How long the ticket stays here. Absent for the last stage. */
  businessMinutes?: number;
  /** What the peer posts in #dev-team on arrival (FR-61). */
  milestone?: string;
}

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
  /** Salted (`hashPassword`). It never leaves the engine. */
  passwordHash?: string;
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

/** A link in an email. Only the hash of its token is kept, as in the real table. */
export interface OneTimeTokenRow {
  id: string;
  userId: UserId;
  purpose: "email_verification" | "password_reset";
  tokenHash: string;
  createdAt: Instant;
  expiresAt: Instant;
  consumedAt?: Instant;
}

export interface FederatedIdentityRow {
  id: string;
  userId: UserId;
  provider: IdpProvider;
  subject: string;
  emailAtLink: string;
  linkedAt: Instant;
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
  activatedAt?: Instant;
  completedAt?: Instant;
  withdrawnAt?: Instant;
  /** Not a column: the newest `main_revisions.seq` of its repository. */
  mainRevision: number;
  /** Not a column: `pause_intervals`. */
  pauses: Pause[];
}

export interface SprintRow {
  id: SprintId;
  enrollmentId: EnrollmentId;
  sprintNo: number;
  goal: string;
  status: SprintStatus;
  startedAt?: Instant;
  closedAt?: Instant;
  completedPoints?: number;
}

/** Its key in the table is `{enrollmentId}:{stage}`. */
export interface GenesisConfirmationRow {
  enrollmentId: EnrollmentId;
  stage: GenesisStage;
  confirmedAt: Instant;
}

/** Unlocked when its sprint closes (FR-78). */
export interface KnowledgeCheckRow {
  id: KnowledgeCheckId;
  enrollmentId: EnrollmentId;
  sprintId: SprintId;
  createdAt: Instant;
}

export interface QuizAttemptRow {
  id: QuizAttemptId;
  knowledgeCheckId: KnowledgeCheckId;
  attemptNo: number;
  status: AttemptStatus;
  scorePct?: number;
  submittedAt?: Instant;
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
  /** An active event, such as a late dependency, stops the peer's schedule (SEQ-19). */
  heldByEventId?: string;
  blockedReason?: string;
  blockedByTicketId?: TicketId;
  doneAt?: Instant;
  /** Not a column: `acceptance_criteria_versions.items`. */
  acceptanceCriteria: string[];
  /** Not a column: the squad member behind `assignee_member_id`. */
  assignee?: { agentRole: AgentRole; displayName: string };
  /** Not a column: the date of `soft_deadline_b`, until the board computes it (P4.2). */
  dueOn?: BusinessDate;
  /** Not a column: `ticket_templates.peer_plan`, and since when the ticket is in its column. */
  peerPlan?: { stages: PeerStage[]; columnSince: Instant };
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

export interface WorkingCopyRow {
  id: WorkingCopyId;
  ticketId: TicketId;
  enrollmentId: EnrollmentId;
  status: WorkingCopyStatus;
}

/** Its key in the table is `{workingCopyId}:{path}`. */
export interface FileRow {
  workingCopyId: WorkingCopyId;
  path: string;
  content: string;
  revision: number;
}

export interface RunRow {
  id: SandboxRunId;
  enrollmentId: EnrollmentId;
  kind: RunKind;
  workingCopyId?: WorkingCopyId;
  prRevisionId?: string;
  status: RunStatus;
  outputTruncated: boolean;
  durationMs?: number;
  startedAt?: Instant;
  /** Not a column: `test_case_results`. */
  results: TestResult[];
}

export interface PullRequestRow {
  id: PullRequestId;
  ticketId: TicketId;
  enrollmentId: EnrollmentId;
  status: PrStatus;
  currentRevisionNo: number;
  mergedAt?: Instant;
}

export interface RevisionRow {
  id: string;
  pullRequestId: PullRequestId;
  revisionNo: number;
  submittedAt: Instant;
  unifiedDiff: string;
  incrementalDiff?: string;
  /** Not a column: the `seq` behind `base_revision_id`. */
  baseRevision: number;
  /** Not a column: the paths of `snapshot_manifest`, with their line counts. */
  files: FileChange[];
}

export interface RoundRow {
  id: string;
  pullRequestId: PullRequestId;
  prRevisionId: string;
  roundNo: number;
  kind: RoundKind;
  recordedVerdict: Verdict;
  reviewedAt: Instant;
}

export interface CommentRow {
  id: CommentId;
  reviewRoundId: string;
  pullRequestId: PullRequestId;
  filePath: string;
  line: number;
  severity: Severity;
  downgraded: boolean;
  body: string;
  createdAt: Instant;
  /** Not a column: `comment_resolutions`. */
  resolved: boolean;
  /** Not a column: `comment_replies`. */
  replies: CommentView["replies"];
}

export interface PortfolioRow {
  id: string;
  userId: UserId;
  slug: string;
  visibility: Visibility;
}

/**
 * The scores of one enrollment: `metric_snapshots`, `metric_values` and the parts of
 * `portfolio_projections` that go with them. Its key is the enrollment.
 */
export interface MetricsRow {
  enrollmentId: EnrollmentId;
  computedAt: Instant;
  values: MetricValue[];
  eventsHandled: number;
  knowledgeScores: PortfolioEnrollment["knowledgeScores"];
}

export interface NotificationRow {
  id: NotificationId;
  userId: UserId;
  enrollmentId?: EnrollmentId;
  type: NotificationType;
  title: string;
  body: string;
  linkPath: string;
  createdAt: Instant;
  readAt?: Instant;
}

type Table<Row> = Record<string, Row>;

export interface Tables {
  users: Table<UserRow>;
  oneTimeTokens: Table<OneTimeTokenRow>;
  federatedIdentities: Table<FederatedIdentityRow>;
  simulations: Table<SimulationRow>;
  versions: Table<VersionRow>;
  enrollments: Table<EnrollmentRow>;
  genesisConfirmations: Table<GenesisConfirmationRow>;
  sprints: Table<SprintRow>;
  knowledgeChecks: Table<KnowledgeCheckRow>;
  quizAttempts: Table<QuizAttemptRow>;
  tickets: Table<TicketRow>;
  activity: Table<ActivityRow>;
  workingCopies: Table<WorkingCopyRow>;
  files: Table<FileRow>;
  runs: Table<RunRow>;
  pullRequests: Table<PullRequestRow>;
  revisions: Table<RevisionRow>;
  rounds: Table<RoundRow>;
  comments: Table<CommentRow>;
  portfolios: Table<PortfolioRow>;
  metrics: Table<MetricsRow>;
  notifications: Table<NotificationRow>;
}

/**
 * Not columns: the counters that the real system keeps in Redis (`login_failures`,
 * `account_lock`, `verify_resend`) and the cookie of a sign-in that waits for a password.
 * Times are in ms since 1970, and emails are in lower case.
 */
export interface IdentityState {
  /** The failures that still count, by email, also for an email without an account. */
  failedLogins: Record<string, number[]>;
  /** The end of a lockout, by email. */
  lockedUntil: Record<string, number>;
  /** When the last verification link was sent, by user. */
  verificationSentAt: Record<UserId, number>;
  /** `ws_link` (I-88). */
  pendingLink: {
    provider: IdpProvider;
    subject: string;
    email: string;
    expiresAt: number;
  } | null;
}

export interface EngineState {
  seedId: string;
  /** Who is signed in. The ports never carry it (FE-R5). */
  sessionUserId: UserId | null;
  identity: IdentityState;
  tables: Tables;
}
