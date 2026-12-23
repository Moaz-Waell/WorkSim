# WorkSim — SDD §4, Step 4B: Class Diagrams — CD-03: Domain Enumerations & Core Types

> Part of `claude/SDD_04_Class_Diagram.md` (index: conventions C-1 – C-13, CD-00, package catalogue, patterns, SOLID gate, UML standards). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-032 · SDD_04a rev. 2 (§15 enum types, locked) · Batches 1 – 3 (locked). Notation: `SDD_04b2` §1. Every diagram is validated with mermaid-cli 11.
> **Status:** **approved and locked 2026-11-18** (P-15 approved, I-33 confirmed). **Amendment 2026-12-21 (I-87, CD-28 Batch A, confirmed; `SDD_04b9` §6):** domain-only enumeration `FlowPurpose` (`oidc_state`, `federated_link`) added to CD-03b, namespace `PkgA_Identity`; 63 enumerations (59 PostgreSQL + 4 domain-only); CD-03b re-drawn (mermaid-cli 11.16.0: OK). *Placement note: the Batch A draft named CD-03c; it is drawn in CD-03b because rule §1 gives every enumeration the namespace of its owning package, and CD-03c holds the shared core types only.* Contents: **CD-03a** Simulation & Workflow enumerations, **CD-03b** Identity, Operations & Platform enumerations, **CD-03c** shared core types (`domain/shared/`).

## 1. Rules (team decision, 2026-11-18)

- **One home for every enumeration.** CD-03 is the single home of all domain enumerations. Package diagrams (CD-10 onward) do not draw enum boxes; their classes name the enum type in attribute and operation signatures (`-status: JobStatus`, `-role: UserRole`). This replaces proposal P-14.
- **Enum tables stay as an index.** The enumeration tables under each package in `SDD_04b2` and `SDD_04b3` stay as a per-package index; the values are the same as here.
- **Grouping.** Each enumeration sits in the namespace of the package that owns it. The 63 enumerations (62 + `FlowPurpose`, I-87) are split into two panels (C-1, P-13).
- **Literals.** A literal is exactly the value stored in PostgreSQL, so `JobStatus.running` is persisted as `'running'`. In code each enumeration is a Python `StrEnum` in `app/domain/<package>/enums.py`. The ORM maps it to the PostgreSQL `ENUM` type of the same name (SDD_04a E-9). A new literal is added in both places in one Alembic migration (`ALTER TYPE … ADD VALUE`).
- **Domain-only enumerations** (purple, «enumeration · domain-only») are used by domain logic but never stored as a PostgreSQL type. They are `GateCondition`, `ReviewOutcomeKind`, `EffectKind` and `FlowPurpose` (I-87: the purpose a signed flow token is issued for). They have no migration.
- **Priority.** A whole enumeration is Must. Individual literals inherit the priority of their feature, for example:
  - `IdpProvider.google` «S», `IdpProvider.linkedin` «C»;
  - `PauseReason.planned_leave` «C»;
  - the three Should event types in `EventType`;
  - `JobKind.sprint_summary` «C», `standup_prompt` «S», `email_digest` «S», `exam_no_show_check` «C»;
  - all of CD-03b's `PkgO_Certification` «C».

  Literals are not coloured individually because Mermaid cannot style one member.

## 2. CD-03a — Simulation & Workflow Enumerations

```mermaid
classDiagram
    direction TB
    namespace PkgB_Content {
        class VersionStatus {
            <<enumeration>>
            draft
            published
        }
        class Difficulty {
            <<enumeration>>
            beginner
            intermediate
            advanced
        }
        class TrackType {
            <<enumeration>>
            frontend
            backend
        }
        class SandboxImage {
            <<enumeration>>
            fe_node
            be_python
        }
        class TicketType {
            <<enumeration>>
            story
            bug
            incident
            buffer
        }
        class TestSuiteKind {
            <<enumeration>>
            visible
            hidden
        }
        class EventType {
            <<enumeration>>
            external_service_outage
            upstream_dependency_delay
            scope_adjustment
            teammate_handoff
            breaking_schema_update
            qa_bug_report
        }
        class AgentRole {
            <<enumeration>>
            project_manager
            product_owner
            scrum_master
            tech_lead
            peer_developer
            qa_automation
            technical_mentor
        }
    }
    namespace PkgC_Enrollment {
        class EnrollmentStatus {
            <<enumeration>>
            onboarding
            active
            paused
            completed
            withdrawn
        }
        class PauseReason {
            <<enumeration>>
            inactivity
            planned_leave
        }
        class DecisionKind {
            <<enumeration>>
            sprint_planned
            scope_change
            event
            approval
            merge
            learner_returned
            sprint_closed
            simulation_completed
            other
        }
    }
    namespace PkgD_Kanban {
        class SprintStatus {
            <<enumeration>>
            planned
            active
            closed
        }
        class KanbanColumn {
            <<enumeration>>
            backlog
            to_do
            in_progress
            code_review
            in_qa
            done
        }
        class TransitionCode {
            <<enumeration>>
            T1
            T2
            T3
            T4
            T5
            T6
            T7
            T8
            F1
            F2
            P1
        }
        class ActivityKind {
            <<enumeration>>
            created
            transition
            flag_set
            flag_cleared
            overdue
            carried_over
        }
        class ActorKind {
            <<enumeration>>
            learner
            agent
            system
        }
        class TicketOwner {
            <<enumeration>>
            learner
            peer
        }
        class GateCondition {
            <<enumeration · domain-only>>
            required_stories_open
            incidents_open
            knowledge_check_not_submitted
        }
    }
    namespace PkgEF_Workspace_Sandbox {
        class MainSource {
            <<enumeration>>
            starter
            merge
            event_patch
        }
        class WorkingCopyStatus {
            <<enumeration>>
            active
            archived
        }
        class FileResolution {
            <<enumeration>>
            keep_mine
            take_main
            edit_manually
        }
        class RunKind {
            <<enumeration>>
            visible
            gate
            qa
        }
        class GatePurpose {
            <<enumeration>>
            submission
            revalidation
        }
        class RunStatus {
            <<enumeration>>
            queued
            running
            passed
            failed
            time_limit_exceeded
            out_of_memory
            process_limit
        }
        class TestOutcome {
            <<enumeration>>
            passed
            failed
            error
            skipped
        }
    }
    namespace PkgG_Review {
        class PrStatus {
            <<enumeration>>
            open
            withdrawn
            merged
        }
        class RevisionEventKind {
            <<enumeration>>
            gate_passed
            gate_failed
            review_scheduled
            approved
            changes_requested
            changes_requested_final
            approval_carried_forward
            needs_update
            revalidated
            withdrawn
            qa_passed
            qa_failed
            qa_superseded
            merged
        }
        class RoundKind {
            <<enumeration>>
            llm
            gate_only
        }
        class Verdict {
            <<enumeration>>
            approve
            request_changes
            changes_requested_final
        }
        class Severity {
            <<enumeration>>
            blocking
            non_blocking
        }
        class ReviewOutcomeKind {
            <<enumeration · domain-only>>
            gate_failed
            changes_requested
            withdrawn
            needs_update
            approved_gate_passed
            approval_carried_forward
            qa_passed_merged
            qa_failed
        }
    }
    namespace PkgJ_Events {
        class EventStatus {
            <<enumeration>>
            scheduled
            deferred
            skipped
            fired
            resolved
        }
        class SignalKind {
            <<enumeration>>
            ack
            action
            comms
        }
        class EffectKind {
            <<enumeration · domain-only>>
            main_patch
            ac_change
            hidden_suite_version
            peer_hold
            bug_insert
        }
    }
    style GateCondition fill:#F3E5F5,stroke:#7B1FA2
    style ReviewOutcomeKind fill:#F3E5F5,stroke:#7B1FA2
    style EffectKind fill:#F3E5F5,stroke:#7B1FA2
```

**Walkthrough.**
- **Content (B).** The authored vocabulary: version status, difficulty, the two tracks and their sandbox images, ticket and suite kinds, the 6 operational event types (FR-71) and the 7 agent roles (§2.2 of `ARCHITECTURE.md`).
- **Enrollment (C) and Kanban (D).** The enrollment lifecycle (`EnrollmentLifecycle`, CD-12a), the 6 Kanban columns (ADR-002), and the 11 Appendix A transition codes used by `KanbanStateMachine` (CD-13b). `GateCondition` names an unmet condition of `SprintGateSpec` (FR-30, CD-13c).
- **Workspace and sandbox (E, F).** `main` revision sources (ADR-005), working-copy and conflict states (FR-38), and run kinds and statuses, including the three resource-limit outcomes of ADR-006 (`time_limit_exceeded`, `out_of_memory`, `process_limit`).
- **Review (G).** The 14 revision event kinds form the PR timeline (I-23, UI-47). `ReviewOutcomeKind` is the outcome ReviewSvc passes to `ReviewOutcomeGuard` for T5 – T8 (I-29, CD-13b).
- **Events (J).** `EffectKind` names the authored effect specs that the `EventEffect` strategies interpret. Its 5 literals were **locked with CD-19** (`SDD_04b5` §2.3, I-39): `handoff_draft` was removed, because a Teammate Handoff is a `main_patch` (the authored draft) plus a `peer_hold`.

## 3. CD-03b — Identity, Operations & Platform Enumerations

```mermaid
classDiagram
    direction TB
    namespace PkgA_Identity {
        class UserRole {
            <<enumeration>>
            learner
            administrator
            proctor
        }
        class AccountStatus {
            <<enumeration>>
            active
            suspended
            pending_deletion
        }
        class UiTheme {
            <<enumeration>>
            system
            light
            dark
        }
        class TokenPurpose {
            <<enumeration>>
            email_verification
            password_reset
        }
        class IdpProvider {
            <<enumeration>>
            google
            linkedin
        }
        class FlowPurpose {
            <<enumeration · domain-only>>
            oidc_state
            federated_link
        }
        class DataRequestKind {
            <<enumeration>>
            export
            deletion
        }
        class RequestStatus {
            <<enumeration>>
            requested
            processing
            completed
            failed
        }
    }
    namespace PkgH_Chat_Agents {
        class ChannelKind {
            <<enumeration>>
            general
            dev_team
            qa_testing
            mentor
            dm
        }
        class MessageStatus {
            <<enumeration>>
            delivered
            queued
            answered
        }
        class GuardrailOutcome {
            <<enumeration>>
            passed
            regenerated
            fallback
        }
        class GuardrailRule {
            <<enumeration>>
            code_length
            solution_overlap
        }
        class ToolOutcome {
            <<enumeration>>
            executed
            rejected
            invalid
        }
    }
    namespace PkgI_Scheduling {
        class JobKind {
            <<enumeration>>
            visible_run
            gate_run
            qa_run
            review_round
            revalidate_open_prs
            peer_progress
            peer_status_post
            sm_acknowledge_blocker
            assign_alternative_work
            sprint_planning
            sprint_gate_check
            sprint_summary
            standup_prompt
            deadline_check
            overdue_nudge
            inactivity_check
            release_queued
            queued_reply
            chat_reply_watchdog
            event_fire
            incident_announcement
            event_hold_release
            metric_recompute
            send_email
            email_digest
            data_export
            account_erasure
            exam_no_show_check
        }
        class JobStatus {
            <<enumeration>>
            pending
            running
            done
            failed
            suspended
            cancelled
        }
        class TimingMode {
            <<enumeration>>
            immediate
            business_offset
            shift_anchored
        }
    }
    namespace PkgKL_Assessment_Portfolio {
        class AttemptStatus {
            <<enumeration>>
            in_progress
            submitted
        }
        class MetricInputKind {
            <<enumeration>>
            gate_result
            review_round
            qa_result
            pr_merged
            ticket_done
            event_resolved
            sprint_closed
            standup_prompted
            standup_answered
        }
        class MetricCode {
            <<enumeration>>
            mt1
            mt2
            mt3
            mt4
            mt5
            mt6
            mt7
        }
        class Visibility {
            <<enumeration>>
            private
            public
        }
    }
    namespace PkgMN_Notify_Admin {
        class NotificationType {
            <<enumeration>>
            review_verdict
            qa_result
            gate_result
            mention
            incident
            overdue_nudge
            queued_replies_released
            sprint_transition
            knowledge_check_ready
            update_from_main
            dependency_done
            simulation_resumed
            account
        }
        class SecurityEventKind {
            <<enumeration>>
            forbidden_request
            rejected_subscription
            csrf_failure
        }
        class LlmProvider {
            <<enumeration>>
            gemini
            groq
        }
        class LlmOutcome {
            <<enumeration>>
            ok
            retried
            failed_over
            failed
        }
    }
    namespace PkgO_Certification {
        class CenterStatus {
            <<enumeration>>
            active
            inactive
        }
        class SlotStatus {
            <<enumeration>>
            open
            cancelled
        }
        class BookingStatus {
            <<enumeration>>
            booked
            cancelled
            checked_in
            completed
            no_show
        }
        class ExamAttemptStatus {
            <<enumeration>>
            in_progress
            submitted
            graded
        }
        class FocusEventKind {
            <<enumeration>>
            focus_loss
            tab_switch
            fullscreen_exit
        }
    }
    style FlowPurpose fill:#F3E5F5,stroke:#7B1FA2
```

**Walkthrough.**
- **Identity (A).** Roles (FR-09), account states, UI theme, token purposes, identity providers and data requests (FR-11). `FlowPurpose` (domain-only, I-87) tells `TokenIssuer.verifyFlow` which signed flow token it expects: `oidc_state` between the two legs of the OIDC flow, `federated_link` for a pending account link (FR-07).
- **Chat and agents (H).** Channels, message states (`ck_msg_queued`), Mentor guardrail outcomes and rules (FR-60, I-6) and tool-call outcomes (FR-58).
- **Scheduling (I).** The 28 job kinds of the handler catalogue (`SDD_04b2` §2.4), the ADR-023 job states and the ADR-028 timing modes.
- **Assessment and portfolio (K, L).** Quiz attempt states, the 9 metric input kinds behind the ADR-029 watermark, the codes MT-1 – MT-7 (Appendix B) and portfolio visibility (FR-85).
- **Notifications and administration (M, N).** Notification types (FR-105), security event kinds (NFR-17), LLM providers and call outcomes (ADR-016, FR-104).
- **Certification (O) «C».** Center, slot, booking, exam-attempt and focus-event states (FR-89 – FR-98).

## 4. CD-03c — Shared Core Types (`domain/shared/`)

```mermaid
classDiagram
    direction TB
    class Entity {
        <<abstract>>
        #id: EntityId
        +sameIdentityAs(other: Entity) bool
    }
    class AggregateRoot {
        <<abstract>>
        -pendingEvents: list~DomainEvent~
        #recordEvent(event: DomainEvent) None
        +pullEvents() list~DomainEvent~
    }
    class DomainEvent {
        <<abstract · value object>>
        +aggregateId: EntityId
        +occurredAt: WallInstant
    }
    class EntityId {
        <<abstract · value object>>
        +value: UUID or int
    }
    class EnrollmentId {
        <<value object>>
        +value: UUID
    }
    class TicketId {
        <<value object>>
        +value: UUID
    }
    class JobId {
        <<value object>>
        +value: int
    }
    class WallInstant {
        <<value object>>
        +utc: datetime
        +plus(d: Duration) WallInstant
        +isBefore(other: WallInstant) bool
    }
    class BusinessInstant {
        <<value object>>
        +seconds: int
        +plus(d: BusinessDuration) BusinessInstant
        +minus(other: BusinessInstant) BusinessDuration
        +isBefore(other: BusinessInstant) bool
    }
    class BusinessDuration {
        <<value object>>
        +seconds: int
        +hours(n: int)$ BusinessDuration
        +days(n: int, shiftLength: Duration)$ BusinessDuration
    }
    class DomainError {
        <<abstract>>
        +code: ErrorCode
        +rule: str
    }

    class IllegalTransition {
        +fromState: str
        +toState: str
    }
    class InvariantViolation {
        +invariant: str
    }

    Entity <|-- AggregateRoot
    Entity "1" *-- "1" EntityId : id {immutable}
    AggregateRoot "1" *-- "0..*" DomainEvent : pendingEvents {cleared by pullEvents}
    EntityId <|-- EnrollmentId
    EntityId <|-- TicketId
    EntityId <|-- JobId
    DomainEvent ..> WallInstant : «use»
    BusinessInstant ..> BusinessDuration : «use»
    DomainError <|-- IllegalTransition
    DomainError <|-- InvariantViolation
```

**Walkthrough.**
- **Entities and aggregates.** Every entity has an immutable typed id, and identity is equality (`sameIdentityAs`). Every aggregate root collects its domain events in `pendingEvents`; `UnitOfWork.commit()` drains them with `pullEvents()` and dispatches them (index §5, B-6). Entity methods never call handlers.
- **Typed ids.** One `EntityId` subclass per aggregate, so a `TicketId` can never be passed where an `EnrollmentId` is expected. Most wrap a UUID (SDD_04a E-2). `JobId` and the other identity-keyed logs (`MessageId`, `MetricInputId`) wrap a `bigint`, because their order matters (FIFO, resync, watermark). The diagram shows three representative subclasses.
- **Time.**
  - `WallInstant` is a timezone-aware UTC instant (`timestamptz`).
  - `BusinessInstant` counts business seconds since the enrollment's clock origin (`*_b` columns, ADR-028).
  - `BusinessDuration` measures authored offsets (`deadline_offset_b`, event windows).

  The two time scales are separate types, so they cannot be mixed by accident. Only `BusinessCalendar` (CD-12b) converts between them.
- **Errors.** `DomainError` carries an error-catalog code and the violated rule's name (NFR-22, UI-23); the API maps it to a response without stack traces. `IllegalTransition` covers the table-driven lifecycles (`IllegalJobTransition`, `IllegalEnrollmentTransition`, Kanban rejections). `InvariantViolation` covers aggregate rules such as `LeaseLost`, `RefreshTokenReuse` and `ShiftChangeTooSoon`.
- **Home moved.** These types were planned for CD-25 (index §4.1). They are drawn here because CD-03 is the domain types layer, which leaves CD-25 for ports and adapters only.

## 5. Implementation Mapping

All enumerations are Python `StrEnum`s mapped by SQLAlchemy to the PostgreSQL `ENUM` of the same name (`infrastructure/orm/enums.py` imports the domain enums; the domain never imports the ORM). Shared core types live in `app/domain/shared/` (`entity.py`, `ids.py`, `time.py`, `errors.py`, `events.py`) and are mapped column by column inside each aggregate's mapper (`uuid` / `bigint` ↔ typed id, `timestamptz` ↔ `WallInstant`, `bigint` `*_b` ↔ `BusinessInstant`).

| Domain enum | PostgreSQL type | Module | Literals | Panel |
|---|---|---|---|---|
| `VersionStatus` | `version_status` | `app/domain/content/enums.py` | 2 | CD-03a |
| `Difficulty` | `difficulty` | `app/domain/content/enums.py` | 3 | CD-03a |
| `TrackType` | `track_type` | `app/domain/content/enums.py` | 2 | CD-03a |
| `SandboxImage` | `sandbox_image` | `app/domain/content/enums.py` | 2 | CD-03a |
| `TicketType` | `ticket_type` | `app/domain/content/enums.py` | 4 | CD-03a |
| `TestSuiteKind` | `test_suite_kind` | `app/domain/content/enums.py` | 2 | CD-03a |
| `EventType` | `event_type` | `app/domain/content/enums.py` | 6 | CD-03a |
| `AgentRole` | `agent_role` | `app/domain/content/enums.py` | 7 | CD-03a |
| `EnrollmentStatus` | `enrollment_status` | `app/domain/enrollment/enums.py` | 5 | CD-03a |
| `PauseReason` | `pause_reason` | `app/domain/enrollment/enums.py` | 2 | CD-03a |
| `DecisionKind` | `decision_kind` | `app/domain/enrollment/enums.py` | 9 | CD-03a |
| `SprintStatus` | `sprint_status` | `app/domain/kanban/enums.py` | 3 | CD-03a |
| `KanbanColumn` | `kanban_column` | `app/domain/kanban/enums.py` | 6 | CD-03a |
| `TransitionCode` | `transition_code` | `app/domain/kanban/enums.py` | 11 | CD-03a |
| `ActivityKind` | `activity_kind` | `app/domain/kanban/enums.py` | 6 | CD-03a |
| `ActorKind` | `actor_kind` | `app/domain/kanban/enums.py` | 3 | CD-03a |
| `TicketOwner` | `ticket_owner` | `app/domain/kanban/enums.py` | 2 | CD-03a |
| `GateCondition` | — (domain-only) | `app/domain/kanban/enums.py` | 3 | CD-03a |
| `MainSource` | `main_source` | `app/domain/workspace/enums.py` | 3 | CD-03a |
| `WorkingCopyStatus` | `wc_status` | `app/domain/workspace/enums.py` | 2 | CD-03a |
| `FileResolution` | `file_resolution` | `app/domain/workspace/enums.py` | 3 | CD-03a |
| `RunKind` | `run_kind` | `app/domain/sandbox/enums.py` | 3 | CD-03a |
| `GatePurpose` | `gate_purpose` | `app/domain/sandbox/enums.py` | 2 | CD-03a |
| `RunStatus` | `run_status` | `app/domain/sandbox/enums.py` | 7 | CD-03a |
| `TestOutcome` | `test_outcome` | `app/domain/sandbox/enums.py` | 4 | CD-03a |
| `PrStatus` | `pr_status` | `app/domain/review/enums.py` | 3 | CD-03a |
| `RevisionEventKind` | `revision_event_kind` | `app/domain/review/enums.py` | 14 | CD-03a |
| `RoundKind` | `round_kind` | `app/domain/review/enums.py` | 2 | CD-03a |
| `Verdict` | `verdict` | `app/domain/review/enums.py` | 3 | CD-03a |
| `Severity` | `severity` | `app/domain/review/enums.py` | 2 | CD-03a |
| `ReviewOutcomeKind` | — (domain-only) | `app/domain/review/enums.py` | 8 | CD-03a |
| `EventStatus` | `event_status` | `app/domain/events/enums.py` | 5 | CD-03a |
| `SignalKind` | `signal_kind` | `app/domain/events/enums.py` | 3 | CD-03a |
| `EffectKind` | — (domain-only) | `app/domain/events/enums.py` | 5 | CD-03a |
| `UserRole` | `user_role` | `app/domain/identity/enums.py` | 3 | CD-03b |
| `AccountStatus` | `account_status` | `app/domain/identity/enums.py` | 3 | CD-03b |
| `UiTheme` | `ui_theme` | `app/domain/identity/enums.py` | 3 | CD-03b |
| `TokenPurpose` | `token_purpose` | `app/domain/identity/enums.py` | 2 | CD-03b |
| `IdpProvider` | `idp_provider` | `app/domain/identity/enums.py` | 2 | CD-03b |
| `FlowPurpose` | — (domain-only, I-87) | `app/domain/identity/enums.py` | 2 | CD-03b |
| `DataRequestKind` | `data_request_kind` | `app/domain/identity/enums.py` | 2 | CD-03b |
| `RequestStatus` | `request_status` | `app/domain/identity/enums.py` | 4 | CD-03b |
| `ChannelKind` | `channel_kind` | `app/domain/chat/enums.py` | 5 | CD-03b |
| `MessageStatus` | `message_status` | `app/domain/chat/enums.py` | 3 | CD-03b |
| `GuardrailOutcome` | `guardrail_outcome` | `app/domain/chat/enums.py` | 3 | CD-03b |
| `GuardrailRule` | `guardrail_rule` | `app/domain/chat/enums.py` | 2 | CD-03b |
| `ToolOutcome` | `tool_outcome` | `app/domain/chat/enums.py` | 3 | CD-03b |
| `JobKind` | `job_kind` | `app/domain/scheduling/enums.py` | 28 | CD-03b |
| `JobStatus` | `job_status` | `app/domain/scheduling/enums.py` | 6 | CD-03b |
| `TimingMode` | `timing_mode` | `app/domain/scheduling/enums.py` | 3 | CD-03b |
| `AttemptStatus` | `attempt_status` | `app/domain/quiz/enums.py` | 2 | CD-03b |
| `MetricInputKind` | `metric_input_kind` | `app/domain/metrics/enums.py` | 9 | CD-03b |
| `MetricCode` | `metric_code` | `app/domain/metrics/enums.py` | 7 | CD-03b |
| `Visibility` | `visibility` | `app/domain/metrics/enums.py` | 2 | CD-03b |
| `NotificationType` | `notification_type` | `app/domain/notify/enums.py` | 13 | CD-03b |
| `SecurityEventKind` | `security_event_kind` | `app/domain/admin/enums.py` | 3 | CD-03b |
| `LlmProvider` | `llm_provider` | `app/domain/admin/enums.py` | 2 | CD-03b |
| `LlmOutcome` | `llm_outcome` | `app/domain/admin/enums.py` | 4 | CD-03b |
| `CenterStatus` | `center_status` | `app/domain/certification/enums.py` | 2 | CD-03b |
| `SlotStatus` | `slot_status` | `app/domain/certification/enums.py` | 2 | CD-03b |
| `BookingStatus` | `booking_status` | `app/domain/certification/enums.py` | 5 | CD-03b |
| `ExamAttemptStatus` | `exam_attempt_status` | `app/domain/certification/enums.py` | 3 | CD-03b |
| `FocusEventKind` | `focus_event_kind` | `app/domain/certification/enums.py` | 3 | CD-03b |

## 6. Traceability, SOLID Gate and Validation

**Traceability.** SDD_04a §15 (59 enum types) and E-9 · Appendix A (transition codes) · Appendix B (metric codes) · FR-09, FR-22, FR-30, FR-58, FR-60, FR-71, FR-104, FR-105 · NFR-22 · ADR-002, ADR-005, ADR-006, ADR-016, ADR-023, ADR-028, ADR-029, ADR-031 · CD-10 – CD-13, CD-18 (attribute types).

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-03a, CD-03b | Each enumeration is one closed vocabulary | A new value is a new literal plus one migration; consumers that branch on literals sit only in table-driven policies (lifecycles, state machine) | No inheritance between enumerations | N/A | Enumerations are standard-library `StrEnum`s; the ORM depends on them, never the reverse | **Pass** |
| CD-03c | Identity, events, time scales and errors are separate types | New aggregates add an `EntityId` subclass; new errors add a `DomainError` subclass | Every id subclass and error subclass is substitutable for its base | N/A (no interfaces) | Standard library only (`uuid`, `datetime`) | **Pass** |

| Check | Result |
|---|---|
| mermaid-cli 11.16.0 render of CD-03a, CD-03b, CD-03c | 3 / 3 OK |
| PostgreSQL enum types covered (SDD_04a §15) | **59 / 59**, no duplicates, names mapped 1:1 |
| Domain-only enumerations | 4 (`GateCondition`, `ReviewOutcomeKind`, `EffectKind`; `FlowPurpose` added by I-87, 2026-12-21) |
| Literals drawn | 278 (276 + 2 `FlowPurpose` literals, I-87; 277 before I-39 removed `handoff_draft`) |
| CD-03c UML checks (C-3, C-9, C-13) | 2 / 2 compositions with multiplicities; 6 generalizations and 2 stereotyped dependencies with none; 13 classes, one home each |

## 7. Points for Review (decided 2026-11-18)

| # | Item | Decision |
|---|---|---|
| P-15 | Home of the shared core types | **Approved:** `domain/shared/` types are drawn in CD-03c instead of CD-25 (index §4.1); CD-25 is dedicated to ports and adapters only. |
| I-33 | Provisional `EffectKind` literals | **Confirmed as provisional:** `main_patch`, `ac_change`, `hidden_suite_version`, `peer_hold`, `bug_insert`, `handoff_draft` «S»; the literals are locked when Package J (CD-19) is designed. Changing them then is not a change to the locked CD-03 structure, only to these literals. **Locked with CD-19 (I-39, Batch 5):** `main_patch`, `ac_change`, `hidden_suite_version`, `peer_hold`, `bug_insert`; `handoff_draft` removed. |
