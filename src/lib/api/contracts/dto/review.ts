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
 * CD-28 names these types but not their fields. The fields are provisional (G-UI-4) and
 * follow the columns of SDD_04a; `README.md` lists the ones that are not a column.
 */
export interface CommentView {
  id: CommentId;
  filePath: string;
  line: number;
  severity: Severity;
  /** The state machine lowered it: outside the changed lines (FR-47 c). */
  downgraded: boolean;
  body: string;
  replies: { body: string; createdAt: Instant }[];
  resolved: boolean;
}

export interface RevisionView {
  revisionNo: number;
  baseRevision: number;
  submittedAt: Instant;
  files: FileChange[];
  unifiedDiff: string;
  /** Against the revision before; absent on the first one. */
  incrementalDiff?: string;
  round?: { roundNo: number; kind: RoundKind };
  verdict?: Verdict;
  comments: CommentView[];
  events: { kind: RevisionEventKind; occurredAt: Instant }[];
  /** Names and categories only, never the test code (NFR-22). */
  failedHiddenTests: { name: string; category?: string }[];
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
