/**
 * The CD-03 enumerations that the UI uses (SDD_04b1a), as string unions with the exact
 * literals. `tests/unit/contracts.enums.test.ts` reads the specification and fails on any
 * difference, and lists the backend-only enumerations that are left out.
 */

export type VersionStatus = "draft" | "published";

export type Difficulty = "beginner" | "intermediate" | "advanced";

export type TrackType = "frontend" | "backend";

export type TicketType = "story" | "bug" | "incident" | "buffer";

export type EventType =
  | "external_service_outage"
  | "upstream_dependency_delay"
  | "scope_adjustment"
  | "teammate_handoff"
  | "breaking_schema_update"
  | "qa_bug_report";

export type AgentRole =
  | "project_manager"
  | "product_owner"
  | "scrum_master"
  | "tech_lead"
  | "peer_developer"
  | "qa_automation"
  | "technical_mentor";

export type EnrollmentStatus =
  "onboarding" | "active" | "paused" | "completed" | "withdrawn";

export type PauseReason = "inactivity" | "planned_leave";

export type DecisionKind =
  | "sprint_planned"
  | "scope_change"
  | "event"
  | "approval"
  | "merge"
  | "learner_returned"
  | "sprint_closed"
  | "simulation_completed"
  | "other";

export type SprintStatus = "planned" | "active" | "closed";

export type KanbanColumn =
  "backlog" | "to_do" | "in_progress" | "code_review" | "in_qa" | "done";

export type TransitionCode =
  "T1" | "T2" | "T3" | "T4" | "T5" | "T6" | "T7" | "T8" | "F1" | "F2" | "P1";

export type ActivityKind =
  | "created"
  | "transition"
  | "flag_set"
  | "flag_cleared"
  | "overdue"
  | "carried_over";

export type ActorKind = "learner" | "agent" | "system";

export type TicketOwner = "learner" | "peer";

export type GateCondition =
  "required_stories_open" | "incidents_open" | "knowledge_check_not_submitted";

export type MainSource = "starter" | "merge" | "event_patch";

export type WorkingCopyStatus = "active" | "archived";

export type FileResolution = "keep_mine" | "take_main" | "edit_manually";

export type RunKind = "visible" | "gate" | "qa";

export type RunStatus =
  | "queued"
  | "running"
  | "passed"
  | "failed"
  | "time_limit_exceeded"
  | "out_of_memory"
  | "process_limit";

export type TestOutcome = "passed" | "failed" | "error" | "skipped";

export type PrStatus = "open" | "withdrawn" | "merged";

export type RevisionEventKind =
  | "gate_passed"
  | "gate_failed"
  | "review_scheduled"
  | "approved"
  | "changes_requested"
  | "changes_requested_final"
  | "approval_carried_forward"
  | "needs_update"
  | "revalidated"
  | "withdrawn"
  | "qa_passed"
  | "qa_failed"
  | "qa_superseded"
  | "merged";

export type RoundKind = "llm" | "gate_only";

export type Verdict = "approve" | "request_changes" | "changes_requested_final";

export type Severity = "blocking" | "non_blocking";

export type EventStatus =
  "scheduled" | "deferred" | "skipped" | "fired" | "resolved";

export type UserRole = "learner" | "administrator" | "proctor";

export type AccountStatus = "active" | "suspended" | "pending_deletion";

export type UiTheme = "system" | "light" | "dark";

export type IdpProvider = "google" | "linkedin";

export type DataRequestKind = "export" | "deletion";

export type RequestStatus = "requested" | "processing" | "completed" | "failed";

export type ChannelKind =
  "general" | "dev_team" | "qa_testing" | "mentor" | "dm";

export type MessageStatus = "delivered" | "queued" | "answered";

export type AttemptStatus = "in_progress" | "submitted";

export type MetricCode = "mt1" | "mt2" | "mt3" | "mt4" | "mt5" | "mt6" | "mt7";

export type Visibility = "private" | "public";

export type NotificationType =
  | "review_verdict"
  | "qa_result"
  | "gate_result"
  | "mention"
  | "incident"
  | "overdue_nudge"
  | "queued_replies_released"
  | "sprint_transition"
  | "knowledge_check_ready"
  | "update_from_main"
  | "dependency_done"
  | "simulation_resumed"
  | "account";

export type SecurityEventKind =
  "forbidden_request" | "rejected_subscription" | "csrf_failure";

export type LlmProvider = "gemini" | "groq";

export type LlmOutcome = "ok" | "retried" | "failed_over" | "failed";

export type CenterStatus = "active" | "inactive";

export type SlotStatus = "open" | "cancelled";

export type BookingStatus =
  "booked" | "cancelled" | "checked_in" | "completed" | "no_show";

export type ExamAttemptStatus = "in_progress" | "submitted" | "graded";

export type FocusEventKind = "focus_loss" | "tab_switch" | "fullscreen_exit";
