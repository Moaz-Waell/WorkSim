import type { CommentId, Instant, PullRequestId, TicketId } from "../common";
import type {
  PrStatus,
  RevisionEventKind,
  RoundKind,
  Severity,
  Verdict,
} from "../enums";
import type { FileChange } from "./workspace";

/**
 * CD-28 names these types but not their fields, so the fields are proposed from the SRS and
 * the screens (gap G-UI-4).
 */
export interface CommentView {
  id: CommentId;
  path: string;
  line: number;
  severity: Severity;
  /** The state machine lowered it: outside the changed lines (FR-47 c). */
  downgraded: boolean;
  body: string;
  replies: { body: string; sentAt: Instant }[];
  resolved: boolean;
}

export interface RevisionView {
  number: number;
  baseRevision: number;
  submittedAt: Instant;
  files: FileChange[];
  diff: string;
  round?: { number: number; kind: RoundKind };
  verdict?: Verdict;
  comments: CommentView[];
  events: { kind: RevisionEventKind; at: Instant }[];
  /** Names and categories only, never the test code (NFR-22). */
  failedHiddenTests: { name: string; category: string }[];
}

export interface PrView {
  id: PullRequestId;
  ticketId: TicketId;
  ticketKey: string;
  title: string;
  status: PrStatus;
  revisions: RevisionView[];
  /** When the Tech Lead will probably answer. */
  reviewWindow?: { from: Instant; to: Instant };
}

export interface ReplyRequest {
  body: string;
}
