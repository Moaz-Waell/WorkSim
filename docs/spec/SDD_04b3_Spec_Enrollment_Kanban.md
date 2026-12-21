# WorkSim — SDD §4, Step 4B: Class Diagrams — Batch 3: Specification Level (Packages C, D)

> Part of `claude/SDD_04_Class_Diagram.md` (index: conventions C-1 – C-13, CD-00, package catalogue, patterns, SOLID gate, UML standards). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-032 · SDD_03 (locked) · SDD_04a rev. 2 (locked) · Batch 1 (locked) · Batch 2 (`SDD_04b2_Spec_Scheduling_Identity_Content.md`, locked) · CD-03 (`SDD_04b1a_Enumerations_Core_Types.md`). Notation: `SDD_04b2` §1. Every diagram is validated with mermaid-cli 11.
> **Status:** **approved and locked 2026-11-18** (I-27 – I-32 approved). **Amendment 2026-12-21 (CD-28 Batch A, confirmed; `SDD_04b9` §6):** CD-12a `EnrollmentRepository.forLearner` (I-89) and CD-13c `SprintRepository.forEnrollment` (I-90), both unlocked reads; CD-12a and CD-13c re-drawn (mermaid-cli 11.16.0: OK). Contents: **CD-12a/b** Package C (Enrollment, Squad & Clock), **CD-13a/b/c** Package D (Sprint & Kanban).

---

## 1. Package C — Enrollment, Squad & Clock (CD-12)

### 1.1 CD-12a — `Enrollment` aggregate, decision log and ports

```mermaid
classDiagram
    direction TB
    class Learner {
        <<stub · CD-10a>>
    }
    class SimulationVersion {
        <<stub · CD-11a>>
    }
    class PersonaPrompt {
        <<stub · CD-11a>>
    }
    class Ticket {
        <<stub · CD-13a>>
    }
    class Enrollment {
        <<aggregate root>>
        -id: EnrollmentId
        -learnerId: UserId
        -simulationId: SimulationId
        -versionId: VersionId
        -track: TrackType
        -status: EnrollmentStatus
        -currentSprintNo: int [0..1]
        -clockOrigin: WallInstant [0..1]
        -lastActivity: BusinessInstant
        -createdAt: WallInstant
        -activatedAt: WallInstant [0..1]
        -completedAt: WallInstant [0..1]
        -withdrawnAt: WallInstant [0..1]
        +confirmGenesisStage(stage: GenesisStage, now: WallInstant) None
        +isGenesisComplete() bool
        +activate(now: WallInstant) None
        +isWorkspaceUnlocked() bool
        +recordActivity(b: BusinessInstant) None
        +pause(reason: PauseReason, now: WallInstant, b: BusinessInstant) PauseInterval
        +resume(now: WallInstant, pausedBusinessDays: Decimal) None
        +openPause() PauseInterval [0..1]
        +advanceSprint(no: int) None
        +complete(now: WallInstant) None
        +withdraw(now: WallInstant) None
        +peers() list~SquadMember~
    }
    class EnrollmentStatusChange {
        <<entity · append-only>>
        -fromStatus: EnrollmentStatus [0..1]
        -toStatus: EnrollmentStatus
        -reason: str
        -pausedBusinessDays: Decimal [0..1]
        -occurredAt: WallInstant
    }
    class PauseInterval {
        <<entity>>
        -reason: PauseReason
        -startedAt: WallInstant
        -startedB: BusinessInstant
        -endedAt: WallInstant [0..1]
        +isOpen() bool
        +close(at: WallInstant) None
        +interval() Interval
    }
    class GenesisConfirmation {
        <<entity · append-only>>
        -stage: GenesisStage
        -confirmedAt: WallInstant
    }
    class SquadMember {
        <<entity>>
        -id: SquadMemberId
        -agentRole: AgentRole
        -displayName: str
        -avatarKey: ObjectKey
        -coveredTrack: TrackType [0..1]
        -personaPromptId: PersonaPromptId
        +isPeer() bool
        +isShiftBound() bool
    }
    class EnrollmentLifecycle {
        <<policy>>
        +check(from: EnrollmentStatus, to: EnrollmentStatus) None
    }
    class DecisionLogEntry {
        <<entity · append-only>>
        -enrollmentId: EnrollmentId
        -kind: DecisionKind
        -summary: str
        -ticketId: TicketId [0..1]
        -occurredAt: WallInstant
        -occurredB: BusinessInstant
    }
    class EnrollmentRepository {
        <<interface>>
        +get(id: EnrollmentId) Enrollment
        +getForUpdate(id: EnrollmentId) Enrollment
        +activeForLearner(learnerId: UserId) list~Enrollment~
        +forLearner(learnerId: UserId) list~Enrollment~
        +add(enrollment: Enrollment) None
        +save(enrollment: Enrollment) None
    }
    class DecisionLog {
        <<interface>>
        +append(entry: DecisionLogEntry) None
        +recent(enrollmentId: EnrollmentId, limit: int) list~DecisionLogEntry~
        +forTicket(ticketId: TicketId) list~DecisionLogEntry~
    }

    Enrollment "0..*" --> "1" Learner : learnerId {≤ 2 active · ≤ 1 active per simulation}
    Enrollment "0..*" --> "1" SimulationVersion : versionId {frozen}
    Enrollment "1" *-- "1..*" EnrollmentStatusChange : statusHistory {ordered}
    Enrollment "1" *-- "0..*" PauseInterval : pauses {≤ 1 open}
    Enrollment "1" *-- "0..6" GenesisConfirmation : genesis {one per stage}
    Enrollment "1" *-- "7..8" SquadMember : squad {peers cover the complementary track}
    SquadMember "0..*" --> "1" PersonaPrompt : personaPromptId
    Enrollment ..> EnrollmentLifecycle : «use»
    DecisionLogEntry "0..*" --> "1" Enrollment : enrollmentId {ordered}
    DecisionLogEntry "0..*" --> "0..1" Ticket : ticketId
    EnrollmentRepository ..> Enrollment : «use»
    DecisionLog ..> DecisionLogEntry : «use»

    style Learner fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SimulationVersion fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style PersonaPrompt fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Ticket fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Aggregate.** `Enrollment` composes its status history, pause intervals, Genesis confirmations and the 7..8 squad members. These are small, bounded collections that change together under the enrollment row lock (SEQ-13, SEQ-14, SEQ-37, SEQ-38).
- **Lifecycle.** Every status change passes `EnrollmentLifecycle` and appends one `EnrollmentStatusChange`:
  - `onboarding → active` through `activate()`, allowed only when all 6 Genesis stages are confirmed (FR-17). It sets `clockOrigin` (`ck_en_clock`). The shift window is confirmed through ClockSvc in the same transaction (SEQ-14).
  - `active ⇄ paused` through `pause()` / `resume()` (FR-69). `pause()` opens one `PauseInterval` (`ux_pi_one_open`); `resume()` closes it and records the paused business days.
  - `active → completed` through `complete()`, after the final sprint gate (FR-30).
  - `onboarding | active | paused → withdrawn` through `withdraw()` «S» (FR-15).
  - Anything else raises `IllegalEnrollmentTransition`.
- **Activity.** `recordActivity(b)` moves `lastActivity` forward only. Each meaningful action (FR-69) calls it through EnrollSvc. A Paused enrollment with an open session resumes first (I-10).
- **Squad.** A squad member never changes after enrollment. `isShiftBound()` is true for every role except Technical Mentor and QA Automation (ADR-017); it decides whether messages to that agent are queued (CD-17).
- **Decision log.** `DecisionLogEntry` is its own append-only log, not part of the aggregate, because it grows without bound and is read in slices (the last N entries for agent context, ADR-011; entries per ticket for FR-27). Its port `DecisionLog` offers `append` and reads only.

### 1.2 CD-12b — Business clock and creation policies

```mermaid
classDiagram
    direction TB
    class Enrollment {
        <<stub · CD-12a>>
    }
    class PauseInterval {
        <<stub · CD-12a>>
    }
    class SquadMember {
        <<stub · CD-12a>>
    }
    class ShiftWindowVersion {
        <<stub · CD-10a>>
    }
    class Learner {
        <<stub · CD-10a>>
    }
    class SimulationVersion {
        <<stub · CD-11a>>
    }
    class BusinessCalendar {
        <<policy>>
        -origin: WallInstant
        +b(t: WallInstant) BusinessInstant
        +toWall(b: BusinessInstant) WallInstant
        +add(t: WallInstant, d: BusinessDuration) WallInstant
        +isOnShift(t: WallInstant) bool
        +nextShiftStart(t: WallInstant) WallInstant
        +pausedBusinessDays(p: PauseInterval) Decimal
    }
    class InactivityRule {
        <<policy>>
        +threshold: BusinessDuration = 24 business h
        +isInactive(lastActivity: BusinessInstant, now: BusinessInstant) bool
        +checkDue(lastActivity: BusinessInstant) BusinessInstant
    }
    class EnrollmentEligibility {
        <<policy>>
        +maxActive: int = 2
        +check(learner: Learner, simulationId: SimulationId, active: list~Enrollment~) None
    }
    class SquadComposition {
        <<policy>>
        +compose(track: TrackType, version: SimulationVersion, secondPeer: bool) list~SquadMember~
    }
    class EnrollmentFactory {
        <<factory>>
        +create(learner: Learner, version: SimulationVersion, track: TrackType, active: list~Enrollment~, now: WallInstant) Enrollment
    }

    BusinessCalendar "0..*" --> "1..*" ShiftWindowVersion : versions {ordered by effectiveFrom}
    BusinessCalendar "0..*" --> "0..*" PauseInterval : pauses {ordered · closed or open}
    BusinessCalendar ..> Enrollment : «use» clockOrigin
    InactivityRule ..> Enrollment : «use» lastActivity
    EnrollmentFactory ..> EnrollmentEligibility : «use»
    EnrollmentFactory ..> SquadComposition : «use»
    EnrollmentFactory ..> Enrollment : «create»
    EnrollmentEligibility ..> Learner : «use»
    SquadComposition ..> SimulationVersion : «use» personas
    SquadComposition ..> SquadMember : «create»

    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style PauseInterval fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SquadMember fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style ShiftWindowVersion fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Learner fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SimulationVersion fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **`BusinessCalendar` (pure; ADR-028, ADR-030).** Built by ClockSvc from three inputs:
  - the learner's `ShiftWindowVersion`s (CD-10a);
  - the enrollment's `PauseInterval`s;
  - the enrollment's `clockOrigin`.

  `b(t)` counts the business seconds between `clockOrigin` and t. It walks t piecewise: at each instant the version in force is the latest with `effectiveFrom ≤ t`; only instants inside that version's shift bounds on its workdays count, and instants inside a pause never count. `toWall(b)` inverts this for scheduling (`Job.dueAt`). A later shift change or pause therefore never changes an earlier `b` value (ADR-030). The calendar performs no I/O; `ClockSvc` reads the current time through the `WallClock` port and passes it in, so the calendar is unit-tested with fixed instants (NFR-25).
- **`InactivityRule` (I-9).** The threshold is 3 × the 8-hour shift = 24 business hours since `lastActivity`. `checkDue()` gives the business instant at which the `inactivity_check` job must run. The handler re-checks, because activity may have happened since (SEQ-37).
- **`EnrollmentEligibility` (FR-14, FR-02).** The learner must be verified, with at most 2 active enrollments and at most 1 active per simulation. It runs under the user-row lock (SEQ-13); `ux_en_one_active_per_sim` is the database backstop.
- **`SquadComposition` (FR-13, FR-53).** Builds the 6 single roles plus 1 peer developer, or 2 when the second peer «S» is enabled. Each member is bound to its persona prompt of the pinned version, and the peers cover `VersionTrack.complementary()`.
- **`EnrollmentFactory`.** Creates the enrollment in `onboarding` with its squad and its first status change, and records `EnrollmentCreated`. Within the same Unit of Work (B-6, ADR-032), handlers of the L3 services complete SEQ-13 initialization (I-27):
  - SnapshotSvc creates the codebase with `main` r0 → starter blobs;
  - KanbanSvc creates the sprints and copies the Sprint 1 backlog tickets;
  - ChatSvc creates the channels.

### 1.3 Enumerations (Package C · drawn in CD-03a)

| Enum | Values |
|---|---|
| `EnrollmentStatus` | `onboarding`, `active`, `paused`, `completed`, `withdrawn` |
| `PauseReason` | `inactivity`, `planned_leave` «C» |
| `DecisionKind` | `sprint_planned`, `scope_change`, `event`, `approval`, `merge`, `learner_returned`, `sprint_closed`, `simulation_completed`, `other` |

`GenesisStage` is a value object (integer 1..6, `ck_gc_stage`), not an enum.

### 1.4 Domain events (Package C)

| Event | Handlers (same Unit of Work) |
|---|---|
| `EnrollmentCreated` | SnapshotSvc (codebase + `main` r0), KanbanSvc (sprints + backlog), ChatSvc (channels) — I-27 |
| `EnrollmentActivated` | None. EnrollSvc itself inserts the `sprint_planning` and `inactivity_check` jobs through `JobScheduling` (SEQ-14). |
| `EnrollmentPaused` / `EnrollmentResumed` | None. EnrollSvc suspends or resumes the enrollment's timed jobs through `JobScheduling` (SEQ-37, SEQ-38); NotifySvc is called directly (L0). |
| `EnrollmentCompleted` | MetricsSvc (projection status); CertSvc reads eligibility on demand |
| `EnrollmentWithdrawn` «S» | MetricsSvc (projection removed, `ck_pp_status`) |

### 1.5 Implementation mapping (CD-12)

| Domain class | Module | SQL table(s) | Mapper | Repository (realizes) |
|---|---|---|---|---|
| `Enrollment`, `EnrollmentLifecycle` | `app/domain/enrollment/enrollment.py`, `lifecycle.py` | `enrollments` | `EnrollmentMapper` (whole aggregate) | `SqlAlchemyEnrollmentRepository` (`EnrollmentRepository`): `getForUpdate` = `SELECT … FOR UPDATE`; `activeForLearner` and `forLearner` (I-89: every non-withdrawn enrollment of the learner, unlocked) use `ix_en_learner_status` |
| `EnrollmentStatusChange` | `app/domain/enrollment/enrollment.py` | `enrollment_status_changes` (append-only) | `EnrollmentMapper` (insert only) | same |
| `PauseInterval` | same | `pause_intervals` | same | same |
| `GenesisConfirmation` | same | `genesis_confirmations` (append-only, PK `(enrollment_id, stage)`) | same (insert only) | same |
| `SquadMember` | `app/domain/enrollment/squad.py` | `squad_members` (`covered_track` only for peers, `ck_sm_peer_track`) | same | same |
| `DecisionLogEntry` | `app/domain/enrollment/decision_log.py` | `decision_log_entries` (append-only) | `DecisionLogMapper` | `SqlAlchemyDecisionLog` (`DecisionLog`): insert and read only (`ix_dle_enrollment`) |
| `BusinessCalendar`, `InactivityRule`, `EnrollmentEligibility`, `SquadComposition`, `EnrollmentFactory` | `app/domain/enrollment/{calendar,policies,factory}.py` | — (pure) | — | — |

### 1.6 Traceability and SOLID gate

**Traceability.** FR-13 – FR-17, FR-19, FR-27, FR-30, FR-53, FR-56, FR-64, FR-67, FR-69, FR-70 · ADR-004, ADR-011, ADR-017, ADR-018, ADR-028, ADR-030, ADR-032 · SEQ-13, SEQ-14, SEQ-37, SEQ-38 · ERD-03 (6 tables) · I-9, I-10, I-21.

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-12a | Enrollment holds its state rules; the transition table is `EnrollmentLifecycle`; the unbounded log is a separate class with its own port | A new status is a table row in `EnrollmentLifecycle` | No subtypes | `EnrollmentRepository` (6 operations after I-89, all used by EnrollSvc; above the 1 – 4 guideline like the other aggregate repositories) and append-only `DecisionLog` (3) are separate | No ORM or framework imports | **Pass** |
| CD-12b | One rule per class: time mapping, inactivity, eligibility, squad composition, creation | Second peer is a parameter; new eligibility rules extend `EnrollmentEligibility` | No subtypes | N/A (no interfaces) | `BusinessCalendar` receives instants and versions; the current time comes through the `WallClock` port in ClockSvc | **Pass** |

---

## 2. Package D — Sprint & Kanban (CD-13)

### 2.1 CD-13a — `Ticket` aggregate and board ports

```mermaid
classDiagram
    direction TB
    class Sprint {
        <<stub · CD-13c>>
    }
    class Enrollment {
        <<stub · CD-12a>>
    }
    class SquadMember {
        <<stub · CD-12a>>
    }
    class TicketTemplate {
        <<stub · CD-11b>>
    }
    class EventInstance {
        <<stub · CD-19>>
    }
    class QaRun {
        <<stub · CD-15a>>
    }
    class Ticket {
        <<abstract · aggregate root>>
        -id: TicketId
        -enrollmentId: EnrollmentId
        -sprintId: SprintId
        -templateId: TicketTemplateId [0..1]
        -displayKey: DisplayKey
        -owner: TicketOwner
        -assigneeId: SquadMemberId [0..1]
        -column: KanbanColumn
        -position: int
        -title: str
        -description: str
        -softDeadline: SoftDeadline [0..1]
        -blocked: BlockedFlag [0..1]
        -heldByEventId: EventInstanceId [0..1]
        -doneAt: WallInstant [0..1]
        -doneB: BusinessInstant [0..1]
        +type()* TicketType
        +isRequired() bool
        +isLearnerOwned() bool
        +isDone() bool
        ~applyTransition(rule: TransitionRule, ctx: TransitionContext) TicketActivity
        +flag(reason: BlockedReason, blockedBy: TicketId [0..1], now: WallInstant, b: BusinessInstant) TicketActivity
        +clearFlag(now: WallInstant, b: BusinessInstant) TicketActivity
        +markOverdue(b: BusinessInstant) TicketActivity
        +carryOver(to: SprintId, b: BusinessInstant) TicketActivity
        +hold(eventId: EventInstanceId) None
        +release() None
    }
    class StoryTicket {
        <<entity>>
        -storyPoints: int [0..1]
        -required: bool
        -acVersion: int
        -hiddenSuiteVersion: int
        +isRequired() bool
        +applyScopeChange(acVersion: int, hiddenSuiteVersion: int) None
    }
    class BugTicket {
        <<entity>>
        -parentTicketId: TicketId [0..1]
        -sourceTestRunId: SandboxRunId [0..1]
        -originEventId: EventInstanceId [0..1]
        +hasOwnWorkingCopy() bool
    }
    class IncidentTicket {
        <<entity>>
        -eventInstanceId: EventInstanceId
    }
    class BufferTask {
        <<entity>>
    }
    class BlockedFlag {
        <<value object>>
        +reason: BlockedReason
        +blockedBy: TicketId [0..1]
        +blockedAt: WallInstant
        +clearsWhenDone(ticket: TicketId) bool
    }
    class SoftDeadline {
        <<value object>>
        +due: BusinessInstant
        +overdueSince: BusinessInstant [0..1]
        +isMissed(b: BusinessInstant) bool
    }
    class TicketActivity {
        <<entity · append-only>>
        -kind: ActivityKind
        -transition: TransitionCode [0..1]
        -fromColumn: KanbanColumn [0..1]
        -toColumn: KanbanColumn [0..1]
        -actor: ActorKind
        -actorMemberId: SquadMemberId [0..1]
        -detail: ActivityDetail
        -occurredAt: WallInstant
        -occurredB: BusinessInstant
    }
    class TicketRepository {
        <<interface>>
        +get(id: TicketId) Ticket
        +getForUpdate(id: TicketId) Ticket
        +add(ticket: Ticket) None
        +save(ticket: Ticket) None
        +forSprint(sprintId: SprintId) list~Ticket~
        +blockedBy(id: TicketId) list~Ticket~
        +learnerInProgressCount(enrollmentId: EnrollmentId) int
        +nextDisplayKey(enrollmentId: EnrollmentId, prefix: str) DisplayKey
    }
    class BoardQuery {
        <<interface>>
        +board(enrollmentId: EnrollmentId) BoardView
        +ticketDetail(id: TicketId) TicketDetailView
    }

    Ticket <|-- StoryTicket
    Ticket <|-- BugTicket
    Ticket <|-- IncidentTicket
    Ticket <|-- BufferTask
    Sprint "1" o-- "0..*" Ticket : sprintId {unfinished non-required items carry over}
    Ticket "0..*" --> "1" Enrollment : enrollmentId
    Ticket "0..*" --> "0..1" TicketTemplate : templateId {story and buffer only}
    Ticket "0..*" --> "0..1" SquadMember : assigneeId {peer tickets only}
    Ticket "0..*" --> "0..1" EventInstance : heldByEventId
    Ticket "1" *-- "0..1" BlockedFlag : blocked {column ∈ To Do, In Progress}
    BlockedFlag "0..*" --> "0..1" Ticket : blockedBy {not itself}
    Ticket "1" *-- "0..1" SoftDeadline : softDeadline
    Ticket "1" *-- "1..*" TicketActivity : history {ordered}
    BugTicket "0..*" --> "0..1" Ticket : parentTicketId
    BugTicket "0..*" --> "0..1" EventInstance : originEventId {parent or originEvent required}
    BugTicket "0..*" --> "0..1" QaRun : sourceTestRunId
    IncidentTicket "0..1" --> "1" EventInstance : eventInstanceId {exactly 1 once fired}
    TicketRepository ..> Ticket : «use»
    BoardQuery ..> Ticket : «use»

    style Sprint fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SquadMember fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style TicketTemplate fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style EventInstance fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style QaRun fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Ticket hierarchy.** `Ticket` is abstract; its four subtypes map to one table by `type` (Q6). Each subtype adds only its own links and invariants:
  - `StoryTicket` carries points, `required`, and the AC and hidden-suite versions that a scope adjustment changes (FR-71);
  - `BugTicket` has a parent or an origin event (I-20, `ck_tk_bug_origin`), and `hasOwnWorkingCopy()` is false when it has a parent (SDD_04a §17, SEQ-30);
  - `IncidentTicket` belongs to exactly one fired event (`ux_tk_one_incident_per_event`).
- **Moves.** `applyTransition` is package-internal (`~`). Only `KanbanStateMachine` (CD-13b) can move a ticket, so no caller can skip Appendix A, and no subtype overrides a move (LSP).
- **Blocked flag.** Setting and clearing it are F1 / F2. `flag()` validates the `BlockedFlag` value object: column To Do or In Progress, reason ≥ 10 characters, not blocked by itself (FR-24).
- **Activity record.** Every mutator returns the `TicketActivity` it appended: `transition`, `flag_set`, `flag_cleared`, `overdue`, `carried_over` (FR-27, FR-50).
- **Peer holds and deadlines.** `hold()` / `release()` implement the Upstream Dependency Delay effect on peer tickets (`held_by_event_id`, FR-71). `SoftDeadline` keeps the business-time due instant and the first missed instant (FR-28, MT-4).
- **`TicketRepository`.** `learnerInProgressCount` backs the WIP limit (`ix_tk_wip`). `blockedBy` returns the dependents to auto-clear when a ticket is Done (FR-24). `nextDisplayKey` allocates `display_key` (`ux_tk_key`).
- **`BoardQuery`.** A read-only port for the board and the ticket detail view (FR-20, FR-27, UI-21 – UI-26). The board is read without loading aggregates.

### 2.2 CD-13b — `KanbanStateMachine`, transition rules and guards

```mermaid
classDiagram
    direction TB
    class Ticket {
        <<stub · CD-13a>>
    }
    class TicketActivity {
        <<stub · CD-13a>>
    }
    class KanbanStateMachine {
        <<policy>>
        +appendixA(wipLimit: int)$ KanbanStateMachine
        +decide(ticket: Ticket, to: KanbanColumn, ctx: TransitionContext) TransitionDecision
        +apply(ticket: Ticket, to: KanbanColumn, ctx: TransitionContext) TicketActivity
        +ruleFor(code: TransitionCode) TransitionRule
    }
    class TransitionRule {
        <<value object>>
        +code: TransitionCode
        +fromColumn: KanbanColumn [0..1]
        +toColumn: KanbanColumn [0..1]
        +actors: frozenset~ActorKind~
        +trigger: str
    }
    class TransitionContext {
        <<value object>>
        +actor: Actor
        +now: WallInstant
        +b: BusinessInstant
        +learnerWip: int
        +hasOpenPr: bool
        +latestVisibleRunPassed: bool
        +reviewOutcome: ReviewOutcome [0..1]
        +sprintPlan: SprintPlanInfo
    }
    class TransitionDecision {
        <<value object>>
        +allowed: bool
        +rule: TransitionRule [0..1]
        +violation: RuleViolation [0..1]
    }
    class TransitionGuard {
        <<interface>>
        +check(ticket: Ticket, ctx: TransitionContext) GuardResult
        +name() str
    }
    class AllOf {
        <<policy>>
        +check(ticket: Ticket, ctx: TransitionContext) GuardResult
        +name() str
    }
    class SprintPlanGuard {
        <<policy>>
    }
    class OwnershipGuard {
        <<policy>>
    }
    class WipLimitGuard {
        <<policy>>
        -limit: int = 2
    }
    class NotBlockedGuard {
        <<policy>>
    }
    class NoOpenPrGuard {
        <<policy>>
    }
    class LatestRunPassedGuard {
        <<policy>>
    }
    class ReviewOutcomeGuard {
        <<policy>>
        -accepted: frozenset~ReviewOutcomeKind~
    }
    class PeerScheduleGuard {
        <<policy>>
    }

    KanbanStateMachine "1" *-- "11" TransitionRule : rules {Appendix A · all other transitions rejected}
    TransitionRule "0..*" --> "1" TransitionGuard : guard
    TransitionGuard <|.. AllOf
    TransitionGuard <|.. SprintPlanGuard
    TransitionGuard <|.. OwnershipGuard
    TransitionGuard <|.. WipLimitGuard
    TransitionGuard <|.. NotBlockedGuard
    TransitionGuard <|.. NoOpenPrGuard
    TransitionGuard <|.. LatestRunPassedGuard
    TransitionGuard <|.. ReviewOutcomeGuard
    TransitionGuard <|.. PeerScheduleGuard
    AllOf "0..*" o-- "2..*" TransitionGuard : parts {composite specification}
    KanbanStateMachine ..> TransitionContext : «use»
    KanbanStateMachine ..> TransitionDecision : «create»
    KanbanStateMachine ..> Ticket : «use»
    KanbanStateMachine ..> TicketActivity : «create» via Ticket
    TransitionGuard ..> TransitionContext : «use»

    style Ticket fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style TicketActivity fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style WipLimitGuard fill:#FFF8E1,stroke:#F9A825
```

**Walkthrough.**
- **Table-driven state machine.** `KanbanStateMachine.appendixA()` builds the 11 `TransitionRule`s of SRS Appendix A as data. `decide()` looks up the rule for (from, to, actor); none found → rejected, so "all other transitions shall be rejected" is the default (FR-22). Otherwise it evaluates the rule's guard against a `TransitionContext`.
- **Context.** KanbanSvc builds the `TransitionContext` from repositories and read ports before calling `decide()`: WIP count, open PR, latest visible run, the review outcome supplied by ReviewSvc, and the sprint plan. Guards are therefore pure and I/O-free (I-29).
- **Decision.** `TransitionDecision` names the violated rule (`RuleViolation`). The API turns it into the explanatory rollback message (SF-09, UI-23, NFR-22), and the rejection is logged in the activity `detail` (`rejected_rule`).
- **Guards.** Specification pattern: every guard realizes `TransitionGuard`, and `AllOf` composes them. The table below is the authored configuration.

| Rule | From → To | Actors | Guard | Source |
|---|---|---|---|---|
| T1 | Backlog → To Do | agent (SM), system | `SprintPlanGuard`: planned for the current sprint, or a Buffer task / unblocked Backlog item chosen under FR-25 | FR-25, FR-29 |
| T2 | To Do → In Progress | learner | `AllOf(OwnershipGuard, WipLimitGuard «S», NotBlockedGuard)` | FR-22, FR-23 |
| T3 | In Progress → To Do | learner | `AllOf(OwnershipGuard, NoOpenPrGuard)` | FR-22 |
| T4 | In Progress → Code Review | system | `LatestRunPassedGuard` (latest visible run passed) | FR-43 |
| T5 | Code Review → In Progress | system, agent (Tech Lead), learner | `ReviewOutcomeGuard{gate_failed, changes_requested, withdrawn, needs_update}` | FR-44, FR-46, FR-49 |
| T6 | Code Review → In QA | system | `ReviewOutcomeGuard{approved_gate_passed, approval_carried_forward}` | FR-47, ADR-026 |
| T7 | In QA → Done | system | `ReviewOutcomeGuard{qa_passed_merged}` | FR-48 |
| T8 | In QA → In Progress | system | `ReviewOutcomeGuard{qa_failed, needs_update}` | FR-48, FR-49 |
| F1 | Blocked flag: set | learner, system | `Ticket.flag()` + `BlockedFlag` invariants | FR-24 |
| F2 | Blocked flag: clear | learner, system | `Ticket.clearFlag()` (system clear when the blocker is Done) | FR-24 |
| P1 | Any peer transition | system | `PeerScheduleGuard`: peer-owned, authored business-time duration elapsed | FR-26 |

- **Actors.** The learner never appears for T4 – T8 or P1, so the learner can never move a ticket into In QA or Done, nor move a peer ticket (FR-22). `OwnershipGuard` also rejects learner moves of peer tickets in T2 / T3.
- **WIP limit.** `WipLimitGuard` is «S» (FR-23). The limit (default 2) comes from configuration through `appendixA(wipLimit)`.

### 2.3 CD-13c — Sprint, completion gate, carry-over and standups

```mermaid
classDiagram
    direction TB
    class Enrollment {
        <<stub · CD-12a>>
    }
    class SprintTemplate {
        <<stub · CD-11a>>
    }
    class KnowledgeCheck {
        <<stub · CD-20>>
    }
    class Ticket {
        <<stub · CD-13a>>
    }
    class Sprint {
        <<aggregate root>>
        -id: SprintId
        -enrollmentId: EnrollmentId
        -sprintTemplateId: SprintTemplateId
        -sprintNo: int
        -goal: str
        -status: SprintStatus
        -startedAt: WallInstant [0..1]
        -startedB: BusinessInstant [0..1]
        -closedAt: WallInstant [0..1]
        -closedB: BusinessInstant [0..1]
        -completedPoints: int [0..1]
        +start(now: WallInstant, b: BusinessInstant) None
        +close(result: SprintGateResult, points: int, now: WallInstant, b: BusinessInstant) None
        +isActive() bool
    }
    class SprintGateSpec {
        <<policy>>
        +evaluate(inputs: SprintGateInputs) SprintGateResult
    }
    class SprintGateInputs {
        <<value object>>
        +requiredStoriesOpen: int
        +incidentsOpen: int
        +knowledgeCheckSubmitted: bool
        +isFinalSprint: bool
    }
    class SprintGateResult {
        <<value object>>
        +passed: bool
        +unmet: list~GateCondition~
        +completesEnrollment: bool
    }
    class CarryOverPolicy {
        <<policy>>
        +itemsToCarry(tickets: list~Ticket~) list~Ticket~
    }
    class SprintRepository {
        <<interface>>
        +current(enrollmentId: EnrollmentId) Sprint
        +getForUpdate(id: SprintId) Sprint
        +byNumber(enrollmentId: EnrollmentId, no: int) Sprint [0..1]
        +forEnrollment(enrollmentId: EnrollmentId) list~Sprint~
        +add(sprint: Sprint) None
        +save(sprint: Sprint) None
    }
    class StandupPrompt {
        <<aggregate root · append-only>>
        -enrollmentId: EnrollmentId
        -sprintId: SprintId
        -businessDate: Date
        -promptedAt: WallInstant
        +answer(yesterday: str, today: str, blockers: str [0..1], now: WallInstant) StandupResponse
        +isAnswered() bool
    }
    class StandupResponse {
        <<entity · append-only>>
        -yesterday: str
        -today: str
        -blockers: str [0..1]
        -answeredAt: WallInstant
    }
    class StandupRepository {
        <<interface>>
        +forDay(enrollmentId: EnrollmentId, date: Date) StandupPrompt [0..1]
        +add(prompt: StandupPrompt) None
        +addResponse(prompt: StandupPrompt) None
    }

    Sprint "1..*" --> "1" Enrollment : enrollmentId {ordered by sprintNo}
    Sprint "0..*" --> "1" SprintTemplate : sprintTemplateId
    KnowledgeCheck "0..1" --> "1" Sprint : sprintId
    SprintGateSpec ..> SprintGateInputs : «use»
    SprintGateSpec ..> SprintGateResult : «create»
    Sprint ..> SprintGateResult : «use»
    CarryOverPolicy ..> Ticket : «use»
    SprintRepository ..> Sprint : «use»
    StandupPrompt "0..*" --> "1" Enrollment : enrollmentId {one per business date}
    StandupPrompt "0..*" --> "1" Sprint : sprintId
    StandupPrompt "1" *-- "0..1" StandupResponse : response
    StandupRepository ..> StandupPrompt : «use»

    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SprintTemplate fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style KnowledgeCheck fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Ticket fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style StandupPrompt fill:#FFF8E1,stroke:#F9A825
    style StandupResponse fill:#FFF8E1,stroke:#F9A825
    style StandupRepository fill:#FFF8E1,stroke:#F9A825
```

**Walkthrough.**
- **`SprintGateSpec` (FR-30).** Evaluates `SprintGateInputs`: required stories still open, incidents still open, first knowledge-check attempt submitted (I-15). It returns a `SprintGateResult` listing the unmet conditions, shown to the learner, and whether this was the final sprint. `Sprint.close()` accepts only a passed result.
- **Who closes the sprint.** The `sprint_gate_check` handler calls KanbanSvc, which:
  1. closes the sprint;
  2. carries over unfinished non-required items with `CarryOverPolicy` (I-13);
  3. starts sprint N + 1, or calls `EnrollSvc.complete` after the final sprint (SEQ-43).
- **Standups «S» (FR-31).** One prompt per enrollment and business date (`ux_stp_day`), with at most one response. Prompts and responses are append-only and feed MT-7 (`standup_prompted`, `standup_answered` metric inputs).
- **Knowledge check.** `KnowledgeCheck` (CD-20) references its sprint (`knowledge_checks.sprint_id`, unique). KanbanSvc never calls QuizSvc (same level, ADR-032): the gate reads the check's state through QuizSvc's read port `KnowledgeCheckStatusReader` (CD-20). When every required story and incident is Done and no check exists yet, KanbanSvc raises `KnowledgeCheckUnlocked`, and QuizSvc creates the check in the same Unit of Work (I-43). QuizSvc announces attempt 1's submission with `QuizAttemptSubmitted`.

### 2.4 Enumerations (Package D · drawn in CD-03a)

| Enum | Values |
|---|---|
| `SprintStatus` | `planned`, `active`, `closed` |
| `KanbanColumn` | `backlog`, `to_do`, `in_progress`, `code_review`, `in_qa`, `done` |
| `TransitionCode` | `T1` – `T8`, `F1`, `F2`, `P1` |
| `ActivityKind` | `created`, `transition`, `flag_set`, `flag_cleared`, `overdue`, `carried_over` |
| `ActorKind` | `learner`, `agent`, `system` |
| `TicketOwner` | `learner`, `peer` |

### 2.5 Domain events (Package D)

| Event | Handlers (same Unit of Work) |
|---|---|
| `TicketMoved` | EventSvc (Ack / Action signal while an event is open, I-40); otherwise the activity row is the record |
| `TicketDone` | KanbanSvc (clear dependent flags, insert `sprint_gate_check`), EventSvc (resolution signal), MetricsSvc (input) — index §3.2 |
| `TicketBlocked` | EventSvc (Ack / Action signal while an event is open, I-40); KanbanSvc inserts `sm_acknowledge_blocker`, and `assign_alternative_work` when every available ticket is blocked (FR-25) |
| `TicketOverdue` | None; KanbanSvc inserts `overdue_nudge` (FR-28). MT-4 is computed from the `ticket_done` input (`done_b` vs the soft deadline). |
| `SprintStarted` | None; KanbanSvc appends the `sprint_planned` Decision Log entry |
| `KnowledgeCheckUnlocked` | QuizSvc creates the sprint's knowledge check and notifies the learner (I-43, CD-20) |
| `SprintClosed` | MetricsSvc (`sprint_closed` input with attempt 1's percentage, I-45); KanbanSvc appends the `sprint_closed` Decision Log entry |
| `StandupPrompted` / `StandupAnswered` «S» | MetricsSvc (MT-7 inputs) |

### 2.6 Implementation mapping (CD-13)

| Domain class | Module | SQL table(s) | Mapper | Repository (realizes) |
|---|---|---|---|---|
| `Ticket`, `StoryTicket`, `BugTicket`, `IncidentTicket`, `BufferTask` | `app/domain/kanban/ticket.py` | `tickets` (discriminator `type`; `owner`, `assignee_member_id`) | `TicketMapper`: `type` selects the subclass | `SqlAlchemyTicketRepository` (`TicketRepository`): `learnerInProgressCount` uses `ix_tk_wip`; `blockedBy` uses `ix_tk_blocked_by`; `getForUpdate` = row lock |
| `BlockedFlag`, `SoftDeadline` | `app/domain/kanban/values.py` | `tickets.blocked_reason`, `blocked_by_ticket_id`, `blocked_at`; `soft_deadline_b`, `overdue_since_b` | `TicketMapper` | — |
| `TicketActivity` | `app/domain/kanban/ticket.py` | `ticket_activities` (append-only) | `TicketMapper` (insert only) | same |
| `Sprint`, `SprintGateSpec`, `SprintGateInputs`, `SprintGateResult`, `CarryOverPolicy` | `app/domain/kanban/sprint.py`, `gate.py` | `sprints` (gate classes are pure) | `SprintMapper` | `SqlAlchemySprintRepository` (`SprintRepository`): `forEnrollment` (I-90) is an unlocked read ordered by `sprint_no` |
| `StandupPrompt`, `StandupResponse` «S» | `app/domain/kanban/standup.py` | `standup_prompts`, `standup_responses` (both append-only) | `StandupMapper` | `SqlAlchemyStandupRepository` (`StandupRepository`) |
| `KanbanStateMachine`, `TransitionRule`, `TransitionGuard` + 9 realizations, `TransitionContext`, `TransitionDecision` | `app/domain/kanban/state_machine.py`, `guards.py` | — (pure; the applied rule code is stored in `ticket_activities.transition`) | — | — |
| (read model) | `app/repositories/queries.py` | `tickets` via `ix_tk_board`, `ticket_activities`, `decision_log_entries` | — | `SqlAlchemyBoardQuery` (`BoardQuery`) |

### 2.7 Traceability and SOLID gate

**Traceability.** FR-20 – FR-31, FR-43 – FR-49, FR-50, FR-71, FR-75, Appendix A · SF-09, UI-21 – UI-26, NFR-22 · ADR-002, ADR-003, ADR-013, ADR-026, ADR-032 · SEQ-16, SEQ-17, SEQ-19, SEQ-30, SEQ-40, SEQ-42, SEQ-43 · ERD-04 (5 tables) · I-13, I-15, I-20.

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-13a | The ticket holds its data and invariants; movement rules are outside it; reads go through `BoardQuery` | Ticket kinds are subtypes | Subtypes add links only; `applyTransition` is not overridable from outside the package; every subtype keeps the `Ticket` contract | `TicketRepository` (write, 8 operations, all used by KanbanSvc) and `BoardQuery` (read, 2) are separate | No persistence types | **Pass** |
| CD-13b | The state machine maps (from, to, actor) to rules; each guard checks one condition | A new transition or guard is a table row or a new `TransitionGuard`; `AllOf` composes without edits | All 9 guards are substitutable behind `TransitionGuard` | `TransitionGuard` has 2 operations | Guards depend on the immutable `TransitionContext`, not on repositories | **Pass** |
| CD-13c | Sprint state, gate rule, carry-over rule and standups are separate classes | A new gate condition extends `SprintGateInputs` and the spec | No subtypes | `SprintRepository` (6 after I-90) and `StandupRepository` (3) are separate | Quiz state arrives as a boolean input, not a QuizSvc call | **Pass** |

`TicketRepository` has 8 operations, above the guideline of 1 – 4. They form one cohesive write port used only by KanbanSvc; the read side is already split out into `BoardQuery`.

---

## 3. Batch 3 Validation

| Check | Result |
|---|---|
| mermaid-cli 11.16.0 render: CD-12a, CD-12b, CD-13a, CD-13b, CD-13c | 5 / 5 OK |
| Associations, aggregations and compositions with two valid multiplicities and a role name (C-3) | 33 / 33 |
| Generalizations, realizations and dependencies with no multiplicity (C-13); every dependency stereotyped | 4 + 9 + 24 / 37 |
| Compositions with whole `1` and a part that is not an aggregate root (C-9) | 9 / 9 (plus 2 aggregations: Sprint ◇ Ticket, AllOf ◇ TransitionGuard) |
| One home per class across Batches 2 and 3 | 47 classes, 0 duplicates (113 in total) |
| ERD coverage at the specification level | ERD-03 (6) + ERD-04 (5) = **11 tables** mapped; running total with Batch 2: **32 / 82** |
| SOLID gate | 5 / 5 panels pass |

## 4. Points for Review (Batches 2 and 3; decided 2026-11-18)

| # | Item | Decision |
|---|---|---|
| P-14 | Enumerations in specification diagrams | **Superseded:** enumerations are drawn once in CD-03a/b; package diagrams name them in signatures; the package tables stay as an index. |
| I-27 | Enrollment initialization under ADR-032 | SEQ-13 draws EnrollSvc creating `main` r0, the backlog and the channels. EnrollSvc (L2) may not call L3 services, so `EnrollmentCreated` is handled in the same Unit of Work by SnapshotSvc, KanbanSvc and ChatSvc. It is still one transaction; SEQ-13 is unchanged. |
| I-28 | Shift-window changes | Go through `ClockSvc.changeShiftWindow()` (L0), called by IdentitySvc (profile) and EnrollSvc (onboarding). This matches SDD_04a §17. |
| I-29 | Pure guards | KanbanSvc assembles `TransitionContext` (WIP count, open PR, latest run, review outcome, sprint plan) before calling the state machine. System transitions T5 – T8 receive the `ReviewOutcome` from ReviewSvc (L4 → L3 call). |
| I-30 | Job ports | `JobScheduling` (services) and `JobQueue` (worker) are two Protocols realized by one adapter (ISP, B-4). |
| I-31 | Multiplicities fixed at the specification level | `Enrollment ◆ EnrollmentStatusChange 1..*` (creation is recorded); `Enrollment ◆ GenesisConfirmation 0..6`; `FederatedIdentity 0..2` per user; `KanbanStateMachine ◆ TransitionRule 11`. |
| I-32 | Refresh-token family | A virtual aggregate over the `refresh_tokens` rows sharing a `family_id`; no new table. |
