/** Ids are opaque to the UI: show `key` ("SIM-14") and never an id. */
export type UserId = string;
export type SimulationId = string;
export type EnrollmentId = string;
export type SprintId = string;
export type TicketId = string;
export type WorkingCopyId = string;
export type SandboxRunId = string;
export type PullRequestId = string;
export type CommentId = string;
export type KnowledgeCheckId = string;
export type QuizAttemptId = string;
export type QuestionId = string;
export type OptionId = string;
export type NotificationId = string;
export type StandupPromptId = string;
export type ChannelId = string;
/** Message ids grow, because resync replays everything after the last one (FR-63). */
export type MessageId = number;

/** An ISO 8601 instant in UTC, such as "2026-12-14T08:00:00.000Z". */
export type Instant = string;
/** A date of the learner's business calendar, such as "2026-12-14". */
export type BusinessDate = string;
/** An IANA name, such as "Africa/Cairo". */
export type TimeZone = string;
export type Cursor = string;

export interface Page<T> {
  items: T[];
  /** Absent on the last page. */
  nextCursor?: Cursor;
}
