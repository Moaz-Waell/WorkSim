import type {
  BusinessDate,
  EnrollmentId,
  Instant,
  KnowledgeCheckId,
  SprintId,
  TicketId,
} from "../common";
import type {
  AgentRole,
  KanbanColumn,
  SprintStatus,
  TicketOwner,
  TicketType,
} from "../enums";

/**
 * CD-28 names these types but not their fields. The fields are provisional (G-UI-4) and
 * follow the columns of SDD_04a; `README.md` lists the ones that are not a column.
 */
export interface TicketView {
  id: TicketId;
  /** The number people use, such as "SIM-14". */
  displayKey: string;
  type: TicketType;
  title: string;
  description: string;
  acceptanceCriteria: string[];
  /** Absent for a ticket without an estimate. */
  storyPoints?: number;
  kanbanColumn: KanbanColumn;
  owner: TicketOwner;
  /** Set for a peer ticket. */
  assignee?: { agentRole: AgentRole; displayName: string };
  /** Whether the sprint needs it to close (FR-30). */
  required: boolean;
  dueOn?: BusinessDate;
  overdue: boolean;
  blocked?: { reason: string; byTicketKey?: string };
  parentKey?: string;
}

export interface SprintView {
  id: SprintId;
  sprintNo: number;
  goal: string;
  status: SprintStatus;
}

/** A closed sprint is a seal on the dashboard (I-90). */
export interface SprintSummary {
  sprintNo: number;
  goal: string;
  status: SprintStatus;
  startedAt?: Instant;
  closedAt?: Instant;
  /** Set when the sprint closes. */
  completedPoints?: number;
  requiredPoints: number;
  /** Progress of the current sprint. */
  donePoints: number;
  knowledgeCheck: {
    /** Absent until the check is unlocked. */
    checkId?: KnowledgeCheckId;
    /** Worked out from the check and its first attempt; not an enumeration of CD-03. */
    state: "not_unlocked" | "available" | "submitted";
    scorePct?: number;
  };
}

export interface BoardView {
  enrollmentId: EnrollmentId;
  sprint: SprintView;
  tickets: TicketView[];
  wipLimit: number;
  /**
   * The columns each ticket may move to now, for the drop preview. Not in CD-28 yet
   * (G-UI-2): the mock works it out from Appendix A.
   */
  allowedMoves: Record<TicketId, KanbanColumn[]>;
}

export interface MoveRequest {
  to: KanbanColumn;
}

export interface BlockRequest {
  /** At least 10 characters (FR-24). */
  reason: string;
  blockingTicketId?: TicketId;
}

export interface StandupRequest {
  yesterday: string;
  today: string;
  blockers?: string;
}
