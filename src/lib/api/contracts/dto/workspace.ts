import type {
  ChannelId,
  EnrollmentId,
  Instant,
  SandboxRunId,
  TicketId,
  WorkingCopyId,
} from "../common";
import type {
  ChannelKind,
  EnrollmentStatus,
  FileResolution,
  RunKind,
  RunStatus,
  TestOutcome,
  WorkingCopyStatus,
} from "../enums";
import type { ShiftWindow } from "./auth";

/**
 * CD-28 names these types but not their fields. The fields are provisional (G-UI-4) and
 * follow the columns of SDD_04a; `README.md` lists the ones that are not a column.
 */
export interface WorkspaceView {
  enrollmentId: EnrollmentId;
  status: EnrollmentStatus;
  shiftWindow: ShiftWindow;
  mainRevision: number;
  channels: { id: ChannelId; kind: ChannelKind; name: string }[];
}

export interface FileEntry {
  path: string;
  readOnly: boolean;
  /** Changed in this working copy. */
  modified: boolean;
}

export interface WorkingCopyView {
  id: WorkingCopyId;
  ticketId: TicketId;
  status: WorkingCopyStatus;
  baseRevision: number;
  mainRevision: number;
  files: FileEntry[];
  conflicts: string[];
  latestRun?: { id: SandboxRunId; status: RunStatus; current: boolean };
}

export interface FileView {
  path: string;
  content: string;
  readOnly: boolean;
  /** Sent back on save, so that a newer version elsewhere is noticed (FR-38). */
  revision: number;
}

export interface SaveFileRequest {
  path: string;
  content: string;
  expectedRevision: number;
  /** Saves over a newer version: the "Overwrite" choice. */
  overwrite?: boolean;
}

export interface SaveOutcome {
  path: string;
  revision: number;
  savedAt: Instant;
}

export interface PasteRequest {
  path: string;
  charCount: number;
}

export interface RunTicket {
  runId: SandboxRunId;
  /** Runs left in the rolling 10-minute window (FR-40). */
  remaining: number;
}

export interface TestResult {
  name: string;
  outcome: TestOutcome;
  category?: string;
  durationMs?: number;
  message?: string;
  stackTrace?: string;
}

export interface RunView {
  id: SandboxRunId;
  kind: RunKind;
  status: RunStatus;
  queuePosition?: number;
  startedAt?: Instant;
  durationMs?: number;
  results: TestResult[];
  output?: string;
  outputTruncated: boolean;
}

export interface FileChange {
  path: string;
  linesAdded: number;
  linesRemoved: number;
}

export interface DiffSummary {
  files: FileChange[];
  linesAdded: number;
  linesRemoved: number;
}

export interface ConflictFile {
  path: string;
  resolution?: FileResolution;
  mine: string;
  main: string;
}

export interface ConflictView {
  copyId: WorkingCopyId;
  baseRevision: number;
  files: ConflictFile[];
}

export interface ResolveRequest {
  path: string;
  resolution: FileResolution;
  /** For `edit_manually`. */
  content?: string;
}
