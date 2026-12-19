import type { BusinessDate, EnrollmentId, SprintId, TicketId } from "../common";
import type {
  AgentRole,
  KanbanColumn,
  SprintStatus,
  TicketOwner,
  TicketType,
} from "../enums";

/**
 * CD-28 names these types but not their fields, so the fields are proposed from the SRS and
 * the screens (gap G-UI-4).
 */
export interface TicketView {
  id: TicketId;
  /** The number people use, such as "SIM-14". */
  key: string;
  type: TicketType;
  title: string;
  description: string;
  acceptanceCriteria: string[];
  points: number;
  column: KanbanColumn;
  owner: TicketOwner;
  /** Set for a peer ticket. */
  assignee?: { role: AgentRole; name: string };
  /** Whether the sprint needs it to close (FR-30). */
  required: boolean;
  dueOn?: BusinessDate;
  overdue: boolean;
  blocked?: { reason: string; byTicketKey?: string };
  parentKey?: string;
}

export interface SprintView {
  id: SprintId;
  number: number;
  goal: string;
  status: SprintStatus;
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
  blockers: string;
}
