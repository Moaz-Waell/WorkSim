import type {
  BlockRequest,
  BoardView,
  EnrollmentId,
  MoveRequest,
  SprintSummary,
  StandupPromptId,
  StandupRequest,
  TicketId,
  TicketView,
} from "../contracts";

/** CD-28b `KanbanRouter`. */
export interface KanbanApi {
  board(enrollmentId: EnrollmentId): Promise<BoardView>;
  sprints(enrollmentId: EnrollmentId): Promise<SprintSummary[]>;
  moveTicket(ticketId: TicketId, body: MoveRequest): Promise<TicketView>;
  flagBlocked(ticketId: TicketId, body: BlockRequest): Promise<TicketView>;
  clearFlag(ticketId: TicketId): Promise<TicketView>;
  answerStandup(promptId: StandupPromptId, body: StandupRequest): Promise<void>;
}
