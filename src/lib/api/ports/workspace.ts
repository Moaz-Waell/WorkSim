import type {
  ConflictView,
  DiffSummary,
  EnrollmentId,
  FileView,
  PasteRequest,
  ResolveRequest,
  RunTicket,
  RunView,
  SandboxRunId,
  SaveFileRequest,
  SaveOutcome,
  TicketId,
  WorkingCopyId,
  WorkingCopyView,
  WorkspaceView,
} from "../contracts";

/** CD-28b `WorkspaceRouter`. */
export interface WorkspaceApi {
  workspace(enrollmentId: EnrollmentId): Promise<WorkspaceView>;
  openWorkingCopy(ticketId: TicketId): Promise<WorkingCopyView>;
  file(copyId: WorkingCopyId, path: string): Promise<FileView>;
  saveFile(copyId: WorkingCopyId, body: SaveFileRequest): Promise<SaveOutcome>;
  recordPaste(copyId: WorkingCopyId, body: PasteRequest): Promise<void>;
  runVisibleTests(copyId: WorkingCopyId): Promise<RunTicket>;
  runStatus(runId: SandboxRunId): Promise<RunView>;
  diffSummary(copyId: WorkingCopyId): Promise<DiffSummary>;
  updateFromMain(copyId: WorkingCopyId): Promise<ConflictView>;
  resolveConflict(
    copyId: WorkingCopyId,
    body: ResolveRequest,
  ): Promise<ConflictView>;
}
