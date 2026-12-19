/** Which adapter serves the API ports. Selected by NEXT_PUBLIC_API_MODE (ADR-034). */
export type ApiMode = "mock" | "http";

/** CD-03 `ui_theme`. */
export type UiTheme = "system" | "light" | "dark";

/** CD-03 `agent_role`. */
export type AgentRole =
  | "project_manager"
  | "product_owner"
  | "scrum_master"
  | "tech_lead"
  | "peer_developer"
  | "qa_automation"
  | "technical_mentor";

/** CD-03 `ticket_type`. */
export type TicketType = "story" | "bug" | "incident" | "buffer";

/** CD-03 `kanban_column`. */
export type KanbanColumn =
  "backlog" | "to_do" | "in_progress" | "code_review" | "in_qa" | "done";

/** CD-03 `run_status`. */
export type RunStatus =
  | "queued"
  | "running"
  | "passed"
  | "failed"
  | "time_limit_exceeded"
  | "out_of_memory"
  | "process_limit";

/** CD-03 `verdict`. */
export type Verdict = "approve" | "request_changes" | "changes_requested_final";

/** CD-03 `severity`. */
export type Severity = "blocking" | "non_blocking";

// The other enums, DTOs and errors (CD-03, CD-28) are added here in P0.5.
