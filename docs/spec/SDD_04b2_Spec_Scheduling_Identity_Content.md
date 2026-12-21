# WorkSim — SDD §4, Step 4B: Class Diagrams — Batch 2: Specification Level (Packages I, A, B)

> Part of `claude/SDD_04_Class_Diagram.md` (index: conventions C-1 – C-13, CD-00, package catalogue, patterns, SOLID gate, UML standards). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-032 · SDD_03 (locked) · SDD_04a rev. 2 (locked) · Batch 1 (`SDD_04b1_Conceptual.md`, locked). Every diagram is validated with mermaid-cli 11.
> **Status:** **approved and locked 2026-11-18.** Contents: **CD-18a/b** Package I (Scheduling & Workers), **CD-10a/b** Package A (Identity & Access), **CD-11a/b** Package B (Versioned Content). Package I comes first because every timed flow in later packages inserts a `Job`.

## 1. Reading the Specification Diagrams

| Notation | Meaning |
|---|---|
| `-name: Type` | Private attribute in a domain type (C-11). `[0..1]` = optional. |
| `+op(param: Type) Result` | Public operation (the class contract). Repository and port operations are `async` in code; UML omits it. |
| `~op(…)` | Package-internal operation: callable only inside its `domain/` package (e.g. `Ticket.applyTransition` is called only by `KanbanStateMachine`). |
| underlined | Static operation (`$`): a factory such as `Job.schedule(…)`. |
| italic | Abstract operation (`*`), implemented by every subclass. |
| `list~T~`, `Map~K, V~` | Generic types, rendered as `list<T>`. |
| «interface» | A `Protocol` in `repositories/` (persistence ports) or `services/ports/` (other ports). Its implementation is named in the mapping table and drawn in CD-25. |
| «policy» / «factory» | Pure domain classes holding one rule or one creation procedure (no I/O). |
| «service» (workers only) | Runtime process objects in `workers/`; not domain classes. |
| Grey dotted box | Stub: the class's home is the named diagram (C-1). |
| Amber / grey dashed | Should / Could (C-4). |

**Enumerations (team decision, 2026-11-18; supersedes P-14).** Package diagrams name enum types only in attribute and operation signatures. Every enumeration is drawn once, as a UML «enumeration» box with all its literals, in **CD-03a/b** (`SDD_04b1a_Enumerations_Core_Types.md`). The tables under each package below remain as a per-package index of the same values (SDD_04a §15).

**Ids.** Cross-aggregate links are typed ids (`enrollmentId: EnrollmentId`), drawn as directed associations whose role name is that id (C-9). Typed ids, `WallInstant`, `BusinessInstant`, `BusinessDuration` and `DomainError` live in `domain/shared/` (drawn in CD-03c).

---

## 2. Package I — Scheduling & Workers (CD-18)

### 2.1 CD-18a — `Job` aggregate and its ports

```mermaid
classDiagram
    direction TB
    class Enrollment {
        <<stub · CD-12a>>
    }
    class Job {
        <<aggregate root>>
        -id: JobId
        -kind: JobKind
        -status: JobStatus
        -enrollmentId: EnrollmentId [0..1]
        -payload: JobPayload
        -timing: TimingMode
        -businessDue: BusinessInstant [0..1]
        -dueAt: WallInstant
        -attempts: int
        -maxAttempts: int
        -dedupeKey: DedupeKey [0..1]
        -lastError: str [0..1]
        -cancelReason: str [0..1]
        +schedule(kind: JobKind, payload: JobPayload, timing: TimingMode, businessDue: BusinessInstant, dueAt: WallInstant)$ Job
        +claim(lease: Lease) None
        +complete(token: LeaseToken, now: WallInstant) None
        +fail(error: str, policy: RetryPolicy, now: WallInstant) None
        +suspend() None
        +resume(dueAt: WallInstant) None
        +cancel(reason: str) None
        +isLeaseExpired(now: WallInstant) bool
    }
    class Lease {
        <<value object>>
        +token: LeaseToken
        +expiresAt: WallInstant
        +isExpired(now: WallInstant) bool
    }
    class RetryPolicy {
        <<value object>>
        +baseDelay: Duration = 10 s
        +cap: Duration = 10 min
        +maxAttempts: int
        +nextDelay(attempt: int) Duration
        +forKind(kind: JobKind)$ RetryPolicy
    }
    class JobLifecycle {
        <<policy>>
        +check(from: JobStatus, to: JobStatus) None
    }
    class JobScheduling {
        <<interface>>
        +add(job: Job) None
        +ensurePending(job: Job) Job
        +cancelPending(enrollmentId: EnrollmentId, kind: JobKind, reason: str) int
        +suspendTimed(enrollmentId: EnrollmentId) list~Job~
        +suspendedFor(enrollmentId: EnrollmentId) list~Job~
        +queuePosition(id: JobId) int
    }
    class JobQueue {
        <<interface>>
        +claimDue(now: WallInstant, limit: int, leaseFor: Duration) list~Job~
        +getForUpdate(id: JobId) Job
        +releaseExpiredLeases(now: WallInstant) int
        +save(job: Job) None
    }

    Job "0..*" --> "0..1" Enrollment : enrollmentId {NULL for account-level jobs}
    Job "1" *-- "0..1" Lease : lease {present exactly while running}
    Job ..> JobLifecycle : «use»
    Job ..> RetryPolicy : «use»
    JobScheduling ..> Job : «use»
    JobQueue ..> Job : «use»
    JobQueue ..> Lease : «create»

    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **One aggregate per row of `jobs`.** A job is a persisted command (ADR-012, ADR-021). The aggregate enforces the ADR-023 lifecycle through `JobLifecycle`: `pending → running → done | failed | suspended | cancelled`, plus `suspended → pending` on resume and `running → pending` on retry or lease expiry. Any other change raises `IllegalJobTransition`.
- **Lease.** A `Lease` exists exactly while the job is running (`ck_job_lease`). `complete(token, now)` succeeds only with the token the job was claimed with. That is the domain side of "`status = done WHERE lease_token = mine`". A stale executor gets `LeaseLost`, and its whole Unit of Work rolls back.
- **Retry.** `fail()` asks `RetryPolicy` for the next delay: 10 s × 2^(attempt − 1), capped at 10 min. It moves the job back to `pending`, or to `failed` once `maxAttempts` is reached (default 5, sandbox runs 3).
- **Business time.** `timing = business_offset` requires `businessDue` (`ck_job_business`). `dueAt` is always the wall-clock instant the scheduler polls on, derived by ClockSvc (ADR-028). `resume(dueAt)` receives the recomputed `dueAt`; `businessDue` never changes.
- **Two narrow ports (ISP, B-4).** Services see `JobScheduling`: add, coalesce, cancel, suspend. The worker sees `JobQueue`: claim, lease recovery, save. One adapter, `SqlAlchemyJobRepository`, realizes both.
- **Coalescing.** `ensurePending` inserts or returns the existing pending job with the same `dedupeKey` (`ux_job_dedupe`). This is how one pending `metric_recompute` per enrollment is guaranteed (ADR-029).

### 2.2 CD-18b — Worker runtime and handlers (Template Method)

```mermaid
classDiagram
    direction TB
    class Job {
        <<stub · CD-18a>>
    }
    class JobQueue {
        <<stub · CD-18a>>
    }
    class UnitOfWork {
        <<stub · CD-25>>
    }
    class SandboxRunner {
        <<stub · CD-15b>>
    }
    class InactivityRule {
        <<stub · CD-12b>>
    }
    class WorkerRuntime {
        <<service>>
        +start() None
        +stop(graceful: bool) None
    }
    class JobScheduler {
        <<service>>
        -pollInterval: Duration
        -leaseFor: Duration = 120 s
        +pollOnce(now: WallInstant) int
        -dispatch(job: Job) None
    }
    class LeaseReaper {
        <<service>>
        +reapOnStartup(now: WallInstant) int
    }
    class SandboxDispatcher {
        <<service>>
        -maxParallel: int = 10
        +submit(job: Job) None
        +inFlight() int
    }
    class JobHandlerRegistry {
        <<service>>
        +register(kind: JobKind, handler: JobHandler) None
        +handlerFor(kind: JobKind) JobHandler
    }
    class JobHandler {
        <<abstract>>
        +execute(job: Job, uow: UnitOfWork) None
        #handle(job: Job, uow: UnitOfWork)* None
        #suspendsWhenPaused() bool
    }
    class SandboxRunHandler {
        #handle(job: Job, uow: UnitOfWork) None
    }
    class InactivityCheckHandler {
        #handle(job: Job, uow: UnitOfWork) None
    }
    class MetricRecomputeHandler {
        #handle(job: Job, uow: UnitOfWork) None
        #suspendsWhenPaused() bool
    }

    WorkerRuntime "1" *-- "1" JobScheduler : scheduler
    WorkerRuntime "1" *-- "1" LeaseReaper : reaper
    WorkerRuntime "1" *-- "1" SandboxDispatcher : sandbox
    JobScheduler "1" --> "1" JobHandlerRegistry : registry
    JobScheduler "1" --> "1" SandboxDispatcher : sandboxDispatch {visible · gate · qa runs}
    JobHandlerRegistry "1" --> "1..*" JobHandler : handlers {one registration per JobKind · 28 kinds}
    JobHandler <|-- SandboxRunHandler
    JobHandler <|-- InactivityCheckHandler
    JobHandler <|-- MetricRecomputeHandler
    JobScheduler ..> JobQueue : «use»
    JobScheduler ..> UnitOfWork : «create»
    LeaseReaper ..> JobQueue : «use»
    JobHandler ..> Job : «use»
    SandboxRunHandler ..> SandboxRunner : «use»
    InactivityCheckHandler ..> InactivityRule : «use»

    style Job fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style JobQueue fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style UnitOfWork fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SandboxRunner fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style InactivityRule fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Runtime.** `WorkerRuntime` owns three loops. `LeaseReaper` returns expired leases to `pending` on startup (ADR-023). `JobScheduler` claims due jobs with `FOR UPDATE SKIP LOCKED` through `JobQueue`. `SandboxDispatcher` runs at most 10 containers in parallel (ADR-021).
- **Template Method.** `JobHandler.execute(job, uow)` is written once:
  1. load the enrollment status; if it is Paused and `suspendsWhenPaused()`, call `job.suspend()`;
  2. call `handle(job, uow)` (the only abstract step);
  3. call `job.complete(lease token)`;
  4. commit the Unit of Work, so the handler's domain writes and the completion commit together.
  On an exception, the scheduler rolls back and records `job.fail()` in a fresh Unit of Work. `MetricRecomputeHandler` overrides `suspendsWhenPaused()` to `False`, because metrics are recomputed even for a Paused enrollment.
- **Registry (OCP).** A new job kind is a new `JobHandler` subclass registered once in `workers/bootstrap.py`. The scheduler has no switch over `JobKind`.
- **Dependency direction (ADR-032).** Handlers call application services and, for agent turns, `AgentOrchestrator`. Services never import `workers/`.

### 2.3 Enumerations (Package I · drawn in CD-03b)

| Enum | Values |
|---|---|
| `JobKind` | `visible_run`, `gate_run`, `qa_run`, `review_round`, `revalidate_open_prs`, `peer_progress`, `peer_status_post`, `sm_acknowledge_blocker`, `assign_alternative_work`, `sprint_planning`, `sprint_gate_check`, `sprint_summary`, `standup_prompt`, `deadline_check`, `overdue_nudge`, `inactivity_check`, `release_queued`, `queued_reply`, `chat_reply_watchdog`, `event_fire`, `incident_announcement`, `event_hold_release`, `metric_recompute`, `send_email`, `email_digest`, `data_export`, `account_erasure`, `exam_no_show_check` (28) |
| `JobStatus` | `pending`, `running`, `done`, `failed`, `suspended`, `cancelled` |
| `TimingMode` | `immediate`, `business_offset`, `shift_anchored` |

### 2.4 Handler catalogue (28 job kinds)

| Job kind | Handler | Calls | Suspends when Paused | Source |
|---|---|---|---|---|
| `visible_run` | SandboxRunHandler | SandboxRunner port → SnapshotSvc.recordRun | No (learner-initiated) | SEQ-02, SEQ-23 |
| `gate_run` | SandboxRunHandler | SandboxRunner port → ReviewSvc.recordGate | No | SEQ-02, SEQ-26 |
| `qa_run` | SandboxRunHandler | SandboxRunner port → ReviewSvc.recordQa | No | SEQ-02, SEQ-30 |
| `review_round` | ReviewRoundHandler | AgentOrchestrator «Tech Lead» → ReviewSvc | Yes | SEQ-27, SEQ-28 |
| `revalidate_open_prs` | RevalidateOpenPrsHandler | ReviewSvc | No | SEQ-31 |
| `peer_progress` | PeerProgressHandler | KanbanSvc (P1) | Yes | SEQ-19 |
| `peer_status_post` | PeerStatusPostHandler | AgentOrchestrator «Peer» | Yes | SEQ-19 |
| `sm_acknowledge_blocker` | SmAcknowledgeBlockerHandler | AgentOrchestrator «SM» | Yes | SEQ-17 |
| `assign_alternative_work` | AssignAlternativeWorkHandler | KanbanSvc (T1, FR-25) + AgentOrchestrator «SM» | Yes | SEQ-17 |
| `sprint_planning` | SprintPlanningHandler | KanbanSvc (T1) + AgentOrchestrator «SM» | Yes | SEQ-14, SEQ-43 |
| `sprint_gate_check` | SprintGateCheckHandler | KanbanSvc | No | SEQ-43 |
| `sprint_summary` «C» | SprintSummaryHandler | AgentOrchestrator «SM» | Yes | FR-33 |
| `standup_prompt` «S» | StandupPromptHandler | KanbanSvc + AgentOrchestrator «SM» | Yes | FR-31 |
| `deadline_check` | DeadlineCheckHandler | KanbanSvc | Yes | FR-28 |
| `overdue_nudge` | OverdueNudgeHandler | AgentOrchestrator «PM» | Yes | FR-28 |
| `inactivity_check` | InactivityCheckHandler | InactivityRule → EnrollSvc.pause | No (is the pause) | SEQ-37 |
| `release_queued` | ReleaseQueuedHandler | ChatSvc | Yes | SEQ-34 |
| `queued_reply` | QueuedReplyHandler | AgentOrchestrator (addressed agent) | Yes | SEQ-34 |
| `chat_reply_watchdog` | ChatReplyWatchdogHandler | ChatSvc + AgentOrchestrator | No | SEQ-32, ADR-027 |
| `event_fire` | EventFireHandler | EventSvc | Yes | SEQ-40 |
| `incident_announcement` | IncidentAnnouncementHandler | AgentOrchestrator «PM» / EventSvc | Yes | SEQ-40 |
| `event_hold_release` | EventHoldReleaseHandler | EventSvc | Yes | SEQ-40 |
| `metric_recompute` | MetricRecomputeHandler | MetricsSvc | No | SEQ-44, ADR-029 |
| `send_email` | SendEmailHandler | NotifySvc → Mailer port | No | FR-02, FR-06 |
| `email_digest` «S» | EmailDigestHandler | NotifySvc | No | FR-106 |
| `data_export` | DataExportHandler | IdentitySvc → ObjectStore port | No | FR-11 |
| `account_erasure` | AccountErasureHandler | IdentitySvc (erasure sequence, SDD_04a §17) | No | NFR-18 |
| `exam_no_show_check` «C» | ExamNoShowCheckHandler | CertSvc | No | FR-98 |

"Suspends when Paused" covers enrollment-scoped timed jobs only (ADR-023, ADR-028); account-level jobs have no enrollment.

### 2.5 Implementation mapping (CD-18)

| Domain class | Module | SQL table(s) | Mapper | Repository (realizes) |
|---|---|---|---|---|
| `Job`, `Lease`, `RetryPolicy`, `JobLifecycle` | `app/domain/scheduling/{job,values,lifecycle}.py` | `jobs` (`lease_token` + `lease_expires_at` → `Lease`; `timing`, `business_due`, `due_at`; `dedupe_key`) | `JobMapper` (`app/infrastructure/repositories/scheduling.py`) | `SqlAlchemyJobRepository` (`JobScheduling`, `JobQueue`): `claimDue` = `SELECT … WHERE status='pending' AND due_at <= now ORDER BY due_at, id FOR UPDATE SKIP LOCKED LIMIT n` (`ix_job_claim`); `ensurePending` = `INSERT … ON CONFLICT DO NOTHING` on `ux_job_dedupe`; `queuePosition` from `ix_job_sandbox_queue`; `releaseExpiredLeases` uses `ix_job_expired_lease` |
| `WorkerRuntime`, `JobScheduler`, `LeaseReaper`, `SandboxDispatcher`, `JobHandlerRegistry`, `JobHandler` + 28 handlers | `app/workers/{runtime,scheduler,reaper,sandbox_dispatch,registry}.py`, `app/workers/handlers/*.py` | — (process objects; persist through `JobQueue` and service UoWs) | — | — |

### 2.6 Traceability and SOLID gate

**Traceability.** FR-40, FR-68, NFR-08, NFR-22, NFR-26, FR-99 · ADR-012, ADR-021, ADR-023, ADR-027 – ADR-029, ADR-032 · SEQ-01, SEQ-02, plus every SEQ named in §2.4 · ERD-08 (`jobs`).

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-18a | Job = lifecycle only; retry math in `RetryPolicy`, transition table in `JobLifecycle` | New kinds need no change to `Job` | No subtypes | `JobScheduling` (services) and `JobQueue` (worker) split; each port has ≤ 6 operations used together | `Job` imports nothing outside `domain/` | **Pass** |
| CD-18b | Reaper, scheduler and dispatcher are separate loops | New kind = new handler + registration | Every handler is substitutable in `execute()`; overrides only `handle` / `suspendsWhenPaused` | Handlers receive the job and a UoW only | Workers depend on `JobQueue`, `UnitOfWork`, `SandboxRunner` Protocols (`SandboxRunner` drawn in CD-15b, P-16) | **Pass** |

`JobScheduling` has 6 operations, above the guideline of 1 – 4 in §7.1. They are used together by every service that schedules work (add, coalesce, cancel, suspend, list suspended, queue position), so splitting them further would only scatter one responsibility.

---

## 3. Package A — Identity & Access (CD-10)

### 3.1 CD-10a — Users, profile and shift schedule

```mermaid
classDiagram
    direction TB
    class Center {
        <<stub · CD-24>>
    }
    class User {
        <<abstract · aggregate root>>
        -id: UserId
        -email: Email
        -passwordHash: PasswordHash [0..1]
        -profile: UserProfile
        -theme: UiTheme
        -emailDigestEnabled: bool
        -status: AccountStatus
        -emailVerifiedAt: WallInstant [0..1]
        -suspendedAt: WallInstant [0..1]
        -deletionRequestedAt: WallInstant [0..1]
        +role()* UserRole
        +verifyEmail(at: WallInstant) None
        +changePassword(hash: PasswordHash) None
        +updateProfile(profile: UserProfile) None
        +suspend(at: WallInstant) None
        +reactivate() None
        +requestDeletion(at: WallInstant) None
        +canLogIn() bool
    }
    class Learner {
        <<entity>>
        +role() UserRole
        +canEnroll() bool
    }
    class Administrator {
        <<entity>>
        +role() UserRole
    }
    class Proctor {
        <<entity>>
        -centerId: CenterId
        +role() UserRole
    }
    class Email {
        <<value object>>
        +value: str
        +parse(raw: str)$ Email
    }
    class PasswordHash {
        <<value object>>
        +encoded: str
    }
    class UserProfile {
        <<value object>>
        +fullName: str
        +bio: str [0..1]
        +skillTags: list~str~
        +avatarKey: ObjectKey [0..1]
        +githubUrl: Url [0..1]
        +linkedinUrl: Url [0..1]
    }
    class ShiftSchedule {
        <<aggregate root>>
        -learnerId: UserId
        +start(learnerId: UserId, window: ShiftWindow, now: WallInstant)$ ShiftSchedule
        +windowAt(t: WallInstant) ShiftWindow
        +latest() ShiftWindowVersion
        +confirm(window: ShiftWindow, now: WallInstant) ShiftWindowVersion [0..1]
        +change(window: ShiftWindow, now: WallInstant, policy: ShiftChangePolicy) ShiftWindowVersion
        +versions() list~ShiftWindowVersion~
    }
    class ShiftWindowVersion {
        <<entity · append-only>>
        -window: ShiftWindow
        -effectiveFrom: WallInstant
        -createdAt: WallInstant
    }
    class ShiftWindow {
        <<value object>>
        +timezone: IanaZone
        +shiftStart: LocalTime
        +workdays: frozenset~Weekday~
        +shiftLength: Duration = 8 h
        +isWorkday(day: Date) bool
        +shiftBounds(day: Date) Interval
        +nextShiftStart(after: WallInstant) WallInstant
    }
    class ShiftChangePolicy {
        <<policy>>
        +minInterval: Duration = 7 days
        +check(latest: ShiftWindowVersion, now: WallInstant) None
        +effectiveFrom(current: ShiftWindow, now: WallInstant) WallInstant
    }
    class UserRepository {
        <<interface>>
        +get(id: UserId) User
        +getForUpdate(id: UserId) User
        +byEmail(email: Email) User [0..1]
        +add(user: User) None
        +save(user: User) None
        +search(query: UserQuery, page: PageRequest) Page~User~
    }
    class ShiftScheduleRepository {
        <<interface>>
        +forLearner(id: UserId) ShiftSchedule [0..1]
        +append(version: ShiftWindowVersion) None
    }

    User <|-- Learner
    User <|-- Administrator
    User <|-- Proctor
    User "1" *-- "1" Email : email {unique · lower-case}
    User "1" *-- "0..1" PasswordHash : passwordHash {NULL for OIDC-only accounts}
    User "1" *-- "1" UserProfile : profile
    Proctor "0..*" --> "1" Center : centerId
    ShiftSchedule "0..1" --> "1" Learner : learnerId
    ShiftSchedule "1" *-- "1..*" ShiftWindowVersion : versions {ordered by effectiveFrom}
    ShiftWindowVersion "1" *-- "1" ShiftWindow : window
    ShiftSchedule ..> ShiftChangePolicy : «use»
    UserRepository ..> User : «use»
    ShiftScheduleRepository ..> ShiftSchedule : «use»

    style Center fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Proctor fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
```

**Walkthrough.**
- **Users.** `User` is abstract with exactly one role per account (FR-09); the role is the subclass (Q3, one table). `Learner.canEnroll()` requires a verified email and an active account (FR-02, UI-13). `Proctor` «C» holds its center (`ck_users_proctor_center`). Credentials are value objects: hashing is a port (`PasswordHasher`, CD-25), so the domain never sees a plain password. `passwordHash` is optional for accounts created through OIDC «S».
- **Shift schedule (ADR-030, I-21).** One per learner, holding the append-only `ShiftWindowVersion`s ordered by `effectiveFrom`.
  - `start()` creates it with the first window, effective immediately (SEQ-14).
  - `confirm()` returns no version when the values are unchanged.
  - `change()` asks `ShiftChangePolicy` for the 7-day limit (against the latest version's `createdAt`) and for the start of the next business day under the current window (FR-19).
  - `windowAt(t)` answers "which window was in force at t", which `BusinessCalendar` (CD-12b) needs for history.
- **Who calls it.** ClockSvc (L0) owns business-time rules (SDD_04a §17), so both IdentitySvc (profile, FR-10) and EnrollSvc (onboarding, SEQ-14) change the window through `ClockSvc.changeShiftWindow()` (I-28).

### 3.2 CD-10b — Sessions, one-time tokens, federation, data requests

```mermaid
classDiagram
    direction TB
    class User {
        <<stub · CD-10a>>
    }
    class RefreshTokenFamily {
        <<aggregate root>>
        -familyId: FamilyId
        -userId: UserId
        +start(userId: UserId, hash: TokenHash, now: WallInstant, ttl: Duration, client: ClientInfo)$ RefreshTokenFamily
        +rotate(presented: TokenHash, next: TokenHash, now: WallInstant, ttl: Duration) RefreshToken
        +revokeAll(now: WallInstant) None
        +isRevoked() bool
    }
    class RefreshToken {
        <<entity>>
        -tokenHash: TokenHash
        -issuedAt: WallInstant
        -expiresAt: WallInstant
        -usedAt: WallInstant [0..1]
        -revokedAt: WallInstant [0..1]
        -client: ClientInfo
        +isActive(now: WallInstant) bool
        +wasUsed() bool
    }
    class OneTimeToken {
        <<abstract · aggregate root>>
        -userId: UserId
        -tokenHash: TokenHash
        -createdAt: WallInstant
        -expiresAt: WallInstant
        -consumedAt: WallInstant [0..1]
        +purpose()* TokenPurpose
        +isValid(now: WallInstant) bool
        +consume(presented: TokenHash, now: WallInstant) None
    }
    class EmailVerificationToken {
        <<entity>>
        +ttl()$ Duration
        +purpose() TokenPurpose
    }
    class PasswordResetToken {
        <<entity>>
        +ttl()$ Duration
        +purpose() TokenPurpose
    }
    class TokenHash {
        <<value object>>
        +digest: bytes
        +of(secret: SecretToken)$ TokenHash
    }
    class FederatedIdentity {
        <<aggregate root>>
        -userId: UserId
        -provider: IdpProvider
        -subject: str
        -emailAtLink: Email
        -linkedAt: WallInstant
        +matches(provider: IdpProvider, subject: str) bool
    }
    class DataRequest {
        <<abstract · aggregate root>>
        -userId: UserId
        -status: RequestStatus
        -requestedAt: WallInstant
        -completedAt: WallInstant [0..1]
        +kind()* DataRequestKind
        +start() None
        +complete(now: WallInstant) None
        +fail() None
    }
    class ExportRequest {
        <<entity>>
        -exportKey: ObjectKey [0..1]
        -exportExpiresAt: WallInstant [0..1]
        +attach(key: ObjectKey, expiresAt: WallInstant) None
        +isDownloadable(now: WallInstant) bool
    }
    class DeletionRequest {
        <<entity>>
        +kind() DataRequestKind
    }
    class RefreshTokenRepository {
        <<interface>>
        +familyOf(hash: TokenHash) RefreshTokenFamily [0..1]
        +save(family: RefreshTokenFamily) None
        +revokeAllFor(userId: UserId, now: WallInstant) int
    }
    class OneTimeTokenRepository {
        <<interface>>
        +byHash(hash: TokenHash) OneTimeToken [0..1]
        +latestOpen(userId: UserId, purpose: TokenPurpose) OneTimeToken [0..1]
        +add(token: OneTimeToken) None
        +save(token: OneTimeToken) None
    }
    class FederatedIdentityRepository {
        <<interface>>
        +bySubject(provider: IdpProvider, subject: str) FederatedIdentity [0..1]
        +add(identity: FederatedIdentity) None
    }
    class DataRequestRepository {
        <<interface>>
        +get(id: DataRequestId) DataRequest
        +openFor(userId: UserId, kind: DataRequestKind) DataRequest [0..1]
        +add(request: DataRequest) None
        +save(request: DataRequest) None
    }

    RefreshTokenFamily "0..*" --> "1" User : userId
    RefreshTokenFamily "1" *-- "1..*" RefreshToken : tokens {rotation chain}
    RefreshToken "0..1" --> "0..1" RefreshToken : parentId
    RefreshToken "1" *-- "1" TokenHash : tokenHash {unique}
    OneTimeToken <|-- EmailVerificationToken
    OneTimeToken <|-- PasswordResetToken
    OneTimeToken "0..*" --> "1" User : userId
    OneTimeToken "1" *-- "1" TokenHash : tokenHash {unique}
    FederatedIdentity "0..2" --> "1" User : userId {≤ 1 per provider}
    DataRequest <|-- ExportRequest
    DataRequest <|-- DeletionRequest
    DataRequest "0..*" --> "1" User : userId {≤ 1 open per kind}
    RefreshTokenRepository ..> RefreshTokenFamily : «use»
    OneTimeTokenRepository ..> OneTimeToken : «use»
    FederatedIdentityRepository ..> FederatedIdentity : «use»
    DataRequestRepository ..> DataRequest : «use»

    style User fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style FederatedIdentity fill:#FFF8E1,stroke:#F9A825
    style FederatedIdentityRepository fill:#FFF8E1,stroke:#F9A825
```

**Walkthrough.**
- **Refresh-token family.** A virtual aggregate: there is no family table; the rows of `refresh_tokens` sharing a `family_id` form it (I-32).
  - `rotate()` marks the presented token used and issues a child token (`parentId`).
  - Presenting a token that was already used revokes the whole family and raises `RefreshTokenReuse` (SEQ-08).
  - Logout and password reset call `revokeAll` (FR-04, FR-06).
- **One-time tokens.** Email verification lasts 24 h, password reset 15 min (FR-02, FR-06). Both are single use (`consume()`). Only the SHA-256 `TokenHash` is stored, never the secret.
- **Federated identity «S».** At most one link per provider per user (`ux_fi_user_provider`), so 0..2 links. Linking to an existing account requires its password (FR-07); IdentitySvc enforces that.
- **Data requests.** Export and deletion requests (FR-11), at most one open per kind (`ux_dr_open`). An export file key exists only on exports (`ck_dr_export_key`) and expires after 7 days.

### 3.3 Enumerations (Package A · drawn in CD-03b)

| Enum | Values |
|---|---|
| `UserRole` | `learner`, `administrator`, `proctor` |
| `AccountStatus` | `active`, `suspended`, `pending_deletion` |
| `UiTheme` | `system`, `light`, `dark` |
| `TokenPurpose` | `email_verification`, `password_reset` |
| `IdpProvider` | `google` «S», `linkedin` «C» |
| `DataRequestKind` | `export`, `deletion` |
| `RequestStatus` | `requested`, `processing`, `completed`, `failed` |

### 3.4 Domain events (Package A)

`UserRegistered`, `EmailVerified`, `UserLoggedIn` (→ EnrollSvc resumes a Paused enrollment, FR-69), `PasswordChanged`, `AccountSuspended`, `ErasureRequested` (→ `account_erasure` job), `ShiftWindowChanged`.

### 3.5 Implementation mapping (CD-10)

| Domain class | Module | SQL table(s) | Mapper | Repository (realizes) |
|---|---|---|---|---|
| `User`, `Learner`, `Administrator`, `Proctor` | `app/domain/identity/user.py` | `users` (discriminator `role`; `center_id` only for proctors) | `UserMapper`: `role` selects the subclass | `SqlAlchemyUserRepository` (`UserRepository`) |
| `Email`, `PasswordHash`, `UserProfile` | `app/domain/identity/values.py` | `users.email` (`citext`, lower-case), `password_hash`, `full_name`, `bio`, `skill_tags`, `avatar_key`, `github_url`, `linkedin_url` | `UserMapper` | — |
| `ShiftSchedule`, `ShiftWindowVersion`, `ShiftWindow`, `ShiftChangePolicy` | `app/domain/identity/shift.py` | `shift_window_versions` (rows grouped by `user_id`; no schedule table) | `ShiftScheduleMapper` | `SqlAlchemyShiftScheduleRepository` (`ShiftScheduleRepository`): insert only (append-only trigger) |
| `RefreshTokenFamily`, `RefreshToken` | `app/domain/identity/sessions.py` | `refresh_tokens` (grouped by `family_id`; `parent_id` chain; `ip` + `user_agent` → `ClientInfo`) | `RefreshTokenFamilyMapper` | `SqlAlchemyRefreshTokenRepository` (`RefreshTokenRepository`) |
| `OneTimeToken`, `EmailVerificationToken`, `PasswordResetToken`, `TokenHash` | `app/domain/identity/tokens.py` | `one_time_tokens` (discriminator `purpose`; `token_hash` bytea) | `OneTimeTokenMapper` | `SqlAlchemyOneTimeTokenRepository` (`OneTimeTokenRepository`) |
| `FederatedIdentity` «S» | `app/domain/identity/federation.py` | `federated_identities` | `FederatedIdentityMapper` | `SqlAlchemyFederatedIdentityRepository` |
| `DataRequest`, `ExportRequest`, `DeletionRequest` | `app/domain/identity/data_requests.py` | `data_requests` (discriminator `kind`) | `DataRequestMapper` | `SqlAlchemyDataRequestRepository` |

### 3.6 Traceability and SOLID gate

**Traceability.** FR-01 – FR-11, FR-19, FR-64, NFR-17, NFR-18 · ADR-030 · SEQ-08, SEQ-14 · ERD-01 (6 tables) · I-21.

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-10a | Identity data (User) and working-hours history (ShiftSchedule) are separate aggregates; the 7-day rule is in `ShiftChangePolicy` | Roles are subclasses; a new role is a subclass, not a branch on `role` | Every subclass implements `role()`; no subclass narrows a `User` operation | Two repositories with ≤ 6 operations each | Hashing behind `PasswordHasher`; no framework imports | **Pass** |
| CD-10b | Sessions, one-time tokens, federation and data requests are four aggregates | Token purposes and request kinds are subclasses | Both token subclasses keep `consume()` / `isValid()` unchanged; only the TTL differs | Four repositories, ≤ 4 operations each | SHA-256 from the standard library only; OIDC behind `IdentityProvider` (CD-25) | **Pass** |

`UserRepository` has 6 operations, above the guideline of 1 – 4. `search` serves the admin console (FR-100) and is kept with the user aggregate because a separate read port would wrap the same table for one caller.

---

## 4. Package B — Versioned Simulation Content (CD-11)

### 4.1 CD-11a — Simulation, version, tracks, Genesis and personas

```mermaid
classDiagram
    direction TB
    class User {
        <<stub · CD-10a>>
    }
    class Simulation {
        <<aggregate root>>
        -id: SimulationId
        -slug: Slug
        -title: str
        -businessDomain: str
        -createdBy: UserId [0..1]
        +rename(title: str) None
    }
    class SimulationVersion {
        <<aggregate root · frozen>>
        -id: VersionId
        -simulationId: SimulationId
        -versionNo: int
        -status: VersionStatus
        -difficulty: Difficulty
        -estimatedSprints: int
        -baselineCompetencies: list~str~
        -publishedAt: WallInstant [0..1]
        -publishedBy: UserId [0..1]
        +isPublished() bool
        +assertEditable() None
        +publish(by: UserId, now: WallInstant, policy: PublicationPolicy) None
        +cloneAsDraft(versionNo: int) SimulationVersion
        +track(t: TrackType) VersionTrack
        +persona(role: AgentRole) PersonaPrompt
        +sprintTemplate(no: int) SprintTemplate
    }
    class VersionTrack {
        <<entity>>
        -track: TrackType
        -languages: list~str~
        -image: SandboxImage
        -starter: StarterManifest
        -apiContractKey: ObjectKey
        +complementary() TrackType
    }
    class StarterManifest {
        <<value object>>
        +files: Map~FilePath, ContentHash~
    }
    class VersionDocument {
        <<entity>>
        -title: str
        -url: Url
    }
    class GenesisArtifact {
        <<entity>>
        -stage: GenesisStage
        -title: str
        -contentKey: ObjectKey
        -textAlternativeKey: ObjectKey [0..1]
    }
    class PersonaPrompt {
        <<entity>>
        -agentRole: AgentRole
        -promptVersion: str
        -body: str
    }
    class SprintTemplate {
        <<entity>>
        -sprintNo: int
        -goal: str
        -quizQuestionCount: int
        +requiredStories() list~TicketTemplate~
        +bufferTasks() list~TicketTemplate~
    }
    class PublicationPolicy {
        <<policy>>
        +validate(version: SimulationVersion) list~PublicationError~
    }
    class SimulationRepository {
        <<interface>>
        +get(id: SimulationId) Simulation
        +bySlug(slug: Slug) Simulation [0..1]
        +add(simulation: Simulation) None
    }
    class SimulationVersionRepository {
        <<interface>>
        +getForUpdate(id: VersionId) SimulationVersion
        +draftOf(simulationId: SimulationId) SimulationVersion [0..1]
        +add(version: SimulationVersion) None
        +save(version: SimulationVersion) None
    }
    class ContentCatalog {
        <<interface>>
        +catalog(filter: CatalogFilter) list~CatalogEntry~
        +currentPublished(simulationId: SimulationId) SimulationVersion
        +version(id: VersionId) SimulationVersion
    }

    SimulationVersion "1..*" --> "1" Simulation : simulationId {≤ 1 draft}
    SimulationVersion "0..*" --> "0..1" User : publishedBy
    SimulationVersion "1" *-- "1..2" VersionTrack : tracks {one per track}
    VersionTrack "1" *-- "1" StarterManifest : starter
    SimulationVersion "1" *-- "0..*" VersionDocument : documents
    SimulationVersion "1" *-- "1..6" GenesisArtifact : genesis {one per stage · 6 to publish}
    SimulationVersion "1" *-- "7" PersonaPrompt : personas {one per agent role}
    SimulationVersion "1" *-- "1..*" SprintTemplate : sprints {ordered}
    SimulationVersion ..> PublicationPolicy : «use»
    SimulationRepository ..> Simulation : «use»
    SimulationVersionRepository ..> SimulationVersion : «use»
    ContentCatalog ..> SimulationVersion : «use»

    style User fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Versions.** `SimulationVersion` is an aggregate root frozen once published (ADR-018; `freeze_when_terminal` on `simulation_versions`).
  - Every mutator calls `assertEditable()`.
  - Editing published content is `cloneAsDraft()`, which creates version n + 1.
  - At most one draft exists per simulation (`ux_sv_one_draft`).
- **Publication.** `publish()` runs `PublicationPolicy.validate()`, which returns every violation, not just the first:
  - 6 Genesis stages present (FR-16);
  - 7 persona prompts, one per role;
  - every sprint has ≥ 1 Buffer task (FR-25);
  - every story has acceptance criteria and visible + hidden suites (I-26);
  - 5..8 quiz questions per sprint, each with exactly one correct option (FR-78);
  - no event template in Sprint 1 (FR-72).
- **Read path.** The runtime never reads a draft. `ContentCatalog` is a read-only port returning published versions (FR-12, SEQ-13). Published versions are immutable, so the adapter may cache them by version id.
- **Tracks.** `VersionTrack.complementary()` gives the peer track that `SquadComposition` (CD-12b) needs (FR-13).

### 4.2 CD-11b — Sprint template contents

```mermaid
classDiagram
    direction TB
    class SprintTemplate {
        <<stub · CD-11a>>
    }
    class TicketTemplate {
        <<entity>>
        -track: TrackType
        -key: str
        -type: TicketType
        -title: str
        -description: str
        -storyPoints: int [0..1]
        -required: bool
        -deadlineOffset: BusinessDuration [0..1]
        -peerPlan: PeerPlan [0..1]
        -linkedDocs: list~DocLink~
        +isStory() bool
        +latestAc() AcceptanceCriteriaVersion
        +suite(kind: TestSuiteKind, version: int) TestSuite
    }
    class AcceptanceCriteriaVersion {
        <<entity>>
        -acVersion: int
        -items: list~AcItem~
    }
    class TestSuite {
        <<entity>>
        -kind: TestSuiteKind
        -suiteVersion: int
        -filesKey: ObjectKey
        -index: TestIndex
    }
    class TestIndex {
        <<value object>>
        +entries: Map~TestName, Category~
        +categoryOf(name: TestName) Category [0..1]
    }
    class ReferenceSolution {
        <<entity>>
        -filesKey: ObjectKey
    }
    class Question {
        <<entity>>
        -stem: str
        -conceptTag: str
        -explanation: str
        -reinforcement: str
        +correctOption() AnswerOption
        +isCorrect(optionId: OptionId) bool
    }
    class AnswerOption {
        <<entity>>
        -label: str
        -isCorrect: bool
        -position: int
    }
    class EventTemplate {
        <<entity>>
        -eventType: EventType
        -window: EventWindow
        -resolveTarget: BusinessDuration
        -announcementText: str
    }
    class EventWindow {
        <<value object>>
        +start: BusinessDuration
        +end: BusinessDuration
        +contains(offset: BusinessDuration) bool
        +randomOffset(seed: int) BusinessDuration
    }
    class EffectSpec {
        <<value object>>
        +kind: EffectKind
        +params: Map~str, Any~
    }
    class ExpectedAction {
        <<value object>>
        +description: str
        +ticketKey: str [0..1]
    }
    class SignalRule {
        <<value object>>
        +kind: SignalKind
        +matchAction: str
    }

    SprintTemplate "1" *-- "1..*" TicketTemplate : tickets
    TicketTemplate "0..*" --> "0..1" TicketTemplate : dependsOn
    TicketTemplate "1" *-- "0..*" AcceptanceCriteriaVersion : acVersions {versioned · ≥ 1 for a story}
    TicketTemplate "1" *-- "0..*" TestSuite : suites {versioned · visible + hidden for a story}
    TestSuite "1" *-- "1" TestIndex : index
    TicketTemplate "1" *-- "0..1" ReferenceSolution : solution
    SprintTemplate "1" *-- "0..*" Question : questionBank
    Question "1" *-- "1..*" AnswerOption : options {exactly 1 correct}
    Question "0..*" --> "0..1" TicketTemplate : relatedTicket
    SprintTemplate "1" *-- "0..*" EventTemplate : events {none in Sprint 1}
    EventTemplate "1" *-- "1" EventWindow : window
    EventTemplate "1" *-- "1..*" EffectSpec : effects
    EventTemplate "1" *-- "1" ExpectedAction : expectedAction
    EventTemplate "1" *-- "1..*" SignalRule : signalRules

    style SprintTemplate fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Ticket templates.** Story or Buffer only (`ck_tt_type`); only stories may be required (`ck_tt_required`). Each has versioned acceptance criteria and versioned test suites, so scope-adjustment events can switch a ticket to a newer AC and hidden-suite version (FR-71). `TestIndex` holds each test's name and category, which is all a hidden-suite failure may reveal (ADR-009). `ReferenceSolution` is read only by the Mentor guardrail (FR-60, I-6).
- **Question bank.** Feeds the seeded draw (I-14), with exactly one correct option per question (`ux_ao_one_correct` + PublicationPolicy).
- **Event templates.** Authored content: the business-time window, the effects (interpreted by the `EventEffect` strategies in CD-19), the expected action and the signal rules for MT-5 (I-12).

### 4.3 Enumerations (Package B · drawn in CD-03a)

| Enum | Values |
|---|---|
| `VersionStatus` | `draft`, `published` |
| `Difficulty` | `beginner`, `intermediate`, `advanced` |
| `TrackType` | `frontend`, `backend` |
| `SandboxImage` | `fe_node`, `be_python` |
| `TicketType` | `story`, `bug`, `incident`, `buffer` |
| `TestSuiteKind` | `visible`, `hidden` |
| `EventType` | `external_service_outage`, `upstream_dependency_delay`, `scope_adjustment`, `teammate_handoff` «S», `breaking_schema_update` «S», `qa_bug_report` «S» |
| `AgentRole` | `project_manager`, `product_owner`, `scrum_master`, `tech_lead`, `peer_developer`, `qa_automation`, `technical_mentor` |

**Domain events:** `VersionPublished` (audited by AdminSvc, FR-103).

### 4.4 Implementation mapping (CD-11)

| Domain class | Module | SQL table(s) | Mapper | Repository (realizes) |
|---|---|---|---|---|
| `Simulation` | `app/domain/content/simulation.py` | `simulations` | `SimulationMapper` | `SqlAlchemySimulationRepository` |
| `SimulationVersion`, `PublicationPolicy` | `app/domain/content/version.py`, `policies.py` | `simulation_versions` | `SimulationVersionMapper` (whole aggregate) | `SqlAlchemySimulationVersionRepository` (authoring); `SqlAlchemyContentCatalog` (`ContentCatalog`, published only, `ix_sv_catalog`) |
| `VersionTrack`, `StarterManifest` | `app/domain/content/version.py` | `version_tracks` (`starter_manifest` jsonb → `StarterManifest`) | same | same |
| `VersionDocument`, `GenesisArtifact`, `PersonaPrompt` | `app/domain/content/version.py` | `version_documents`, `genesis_artifacts`, `persona_prompts` | same | same |
| `SprintTemplate`, `TicketTemplate` | `app/domain/content/sprint_template.py` | `sprint_templates`, `ticket_templates` (`peer_plan`, `linked_docs` jsonb → `PeerPlan`, `DocLink`) | same | same |
| `AcceptanceCriteriaVersion`, `TestSuite`, `TestIndex`, `ReferenceSolution` | `app/domain/content/sprint_template.py` | `acceptance_criteria_versions` (`items` jsonb), `test_suites` (`test_index` jsonb), `reference_solutions` | same | same |
| `Question`, `AnswerOption` | `app/domain/content/questions.py` | `questions`, `answer_options` | same | same |
| `EventTemplate`, `EventWindow`, `EffectSpec`, `ExpectedAction`, `SignalRule` | `app/domain/content/events.py` | `event_templates` (`window_start_b`/`window_end_b` → `EventWindow`; `effects`, `expected_action`, `signal_rules` jsonb) | same | same |

### 4.5 Traceability and SOLID gate

**Traceability.** FR-12, FR-13, FR-16, FR-25, FR-60, FR-71, FR-72, FR-78, FR-101 · ADR-009, ADR-015, ADR-018 · SEQ-13, SEQ-14 · ERD-02 (14 tables) · I-6, I-14, I-26.

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-11a | Validation rules live in `PublicationPolicy`, not in the version | A new publication rule is added to the policy only | No subtypes | Authoring (`SimulationVersionRepository`) and runtime reads (`ContentCatalog`) are separate ports | S3 content is referenced by `ObjectKey` values only | **Pass** |
| CD-11b | Authored data only; event effects are interpreted elsewhere (CD-19) | New event types are data (`EffectSpec`) plus a strategy in CD-19 | No subtypes | N/A (no interfaces in this panel) | No persistence types; `jsonb` columns become value objects | **Pass** |

---

## 5. Batch 2 Validation

| Check | Result |
|---|---|
| mermaid-cli 11.16.0 render: CD-18a, CD-18b, CD-10a, CD-10b, CD-11a, CD-11b | 6 / 6 OK |
| Associations, aggregations and compositions with two valid multiplicities and a role name (C-3) | 45 / 45 |
| Generalizations, realizations and dependencies with no multiplicity (C-13); every dependency stereotyped | 10 + 0 + 22 / 32 |
| Compositions with whole `1` and a part that is not an aggregate root (C-9) | 30 / 30 |
| One home per class across Batches 2 and 3 | 66 classes, 0 duplicates |
| ERD coverage at the specification level | ERD-01 (6) + ERD-02 (14) + `jobs` (1) = **21 tables** mapped |
| SOLID gate | 6 / 6 panels pass |
