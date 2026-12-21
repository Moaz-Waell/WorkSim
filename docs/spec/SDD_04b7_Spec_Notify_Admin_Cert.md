# WorkSim — SDD §4, Step 4B: Class Diagrams — Batch 7: Specification Level (Packages M, N, O)

> Part of `claude/SDD_04_Class_Diagram.md` (index: conventions C-1 – C-13, CD-00, package catalogue, patterns, SOLID gate, UML standards). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-032 · SDD_03 (locked) · SDD_04a rev. 2 (locked) · Batches 1 – 6 and CD-03 (locked). Notation: `SDD_04b2` §1. Enumerations: CD-03b (`NotificationType`, `SecurityEventKind`, `LlmProvider`, `LlmOutcome`, `CenterStatus`, `SlotStatus`, `BookingStatus`, `ExamAttemptStatus`, `FocusEventKind`). Shared core types: CD-03c. Every diagram is validated with mermaid-cli 11.
> **Status:** **approved and locked 2026-11-18** (P-19 and P-20 approved; I-47 – I-51 confirmed). Contents: **CD-22** Package M (Notifications), **CD-23a/b** Package N (Administration, Audit & LLM Quotas), **CD-24a – c** Package O (Tier-2 Certification «C», full depth). **Label update 2026-11-18 (Batch 8, I-54, under team review):** CD-24a `AccessCodeIssuer.issue(rng: SecureRandom, …)` reads `rng: RandomSource`, the domain-owned Protocol of CD-25b; model unchanged, re-rendered.

**Diagram IDs (P-19).** The IDs follow the locked register (index §9): CD-22 = M, CD-23 = N, CD-24 = O. The locked diagrams already point there (`Center «stub · CD-24»` in CD-10a, `LlmUsageLog «stub · CD-23»` in CD-17d), so no locked diagram needs a new label. Package N is split into two panels to stay near 15 classes (C-1).

**Layers in this batch.** Mostly `domain/` classes. The repository and read-port Protocols are in `repositories/`; `Mailer`, `Signer` and `LlmUsageLog` are in `services/ports/`. `NotifySvc`, `AdminSvc` and `CertSvc` are in `services/`, drawn with their package (P-20). `SmtpMailer` and `Ed25519Signer` are «adapter»s. All of Package O is Could Have (grey dashed, C-4); `EmailDigestChannel` is Should Have (amber, FR-106).

---

## 1. Package M — Notifications (CD-22)

### 1.1 CD-22 — `Notification`, channel strategies, `Mailer` port and `NotifySvc`

```mermaid
classDiagram
    direction TB
    class User {
        <<stub · CD-10a>>
    }
    class Enrollment {
        <<stub · CD-12a>>
    }
    class Notification {
        <<aggregate root>>
        -id: NotificationId
        -userId: UserId
        -enrollmentId: EnrollmentId [0..1]
        -type: NotificationType
        -title: str
        -body: str
        -link: DeepLink
        -createdAt: WallInstant
        -readAt: WallInstant [0..1]
        -emailedAt: WallInstant [0..1]
        +markRead(at: WallInstant) None
        +markEmailed(at: WallInstant) None
        +isUnread() bool
    }
    class NotificationTemplates {
        <<policy>>
        +render(type: NotificationType, facts: NoticeFacts) RenderedNotice
    }
    class NotificationChannel {
        <<interface>>
        +accepts(recipient: Recipient) bool
        +deliver(notices: list~Notification~, recipient: Recipient, now: WallInstant) None
    }
    class InAppChannel {
        <<service>>
    }
    class EmailDigestChannel {
        <<service>>
    }
    class Recipient {
        <<value object>>
        +userId: UserId
        +email: Email
        +digestEnabled: bool
        +timezone: IanaZone
    }
    class EmailMessage {
        <<value object>>
        +to: Email
        +subject: str
        +textBody: str
    }
    class Mailer {
        <<interface>>
        +send(message: EmailMessage) None
    }
    class SmtpMailer {
        <<adapter>>
    }
    class NotificationRepository {
        <<interface>>
        +add(notice: Notification) None
        +digestBatch(userId: UserId) list~Notification~
        +saveAll(notices: list~Notification~) None
    }
    class NotificationInbox {
        <<interface>>
        +unread(userId: UserId, page: PageRequest) Page~Notification~
        +unreadCount(userId: UserId) int
    }
    class NotifySvc {
        <<service>>
        +notify(userId: UserId, type: NotificationType, facts: NoticeFacts, enrollmentId: EnrollmentId [0..1]) NotificationId
        +markRead(userId: UserId, ids: list~NotificationId~) None
        +markAllRead(userId: UserId) None
        +sendDigest(userId: UserId) None
        +sendAccountEmail(message: EmailMessage) None
    }

    NotificationChannel <|.. InAppChannel
    NotificationChannel <|.. EmailDigestChannel
    Mailer <|.. SmtpMailer
    Notification "0..*" --> "1" User : userId {recipient}
    Notification "0..*" --> "0..1" Enrollment : enrollmentId {NULL for account notices}
    NotifySvc "1" o-- "1..*" NotificationChannel : channels {in-app always · digest when enabled}
    NotifySvc ..> NotificationTemplates : «use»
    NotifySvc ..> NotificationInbox : «use»
    NotifySvc ..> Mailer : «use» account email
    InAppChannel ..> NotificationRepository : «use» add
    EmailDigestChannel ..> NotificationRepository : «use» digestBatch
    EmailDigestChannel ..> Mailer : «use»
    EmailDigestChannel ..> EmailMessage : «create»
    NotificationRepository ..> Notification : «use»

    style User fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style EmailDigestChannel fill:#FFF8E1,stroke:#F9A825
```

**Walkthrough.**
- **Notification (FR-105, UI-11, UI-56).** One row per notice, for one user and optionally one enrollment. `NotificationTemplates` renders the fixed title and body of each `NotificationType` from a few facts; the link is an in-app deep link. Only `readAt` and `emailedAt` ever change, each once.
- **Channels (Strategy).** `NotifySvc` holds its channels and gives a notice to every channel that `accepts()` the recipient:
  - `InAppChannel` adds the row in the caller's transaction. `NotifySvc` is L0, so any service calls it inside its own Unit of Work, as the SDD_03 `critical` blocks show. After the commit, `notification.created` reaches the bell through Redis (ADR-020).
  - `EmailDigestChannel` «S» (FR-106) runs from the daily `email_digest` job (CD-18b), not at notify time. It accepts only recipients with `digestEnabled`, takes `digestBatch()` (unread and never emailed), sends one digest through `Mailer` and marks each notice emailed, so nothing is sent twice.
  - A new channel is a new `NotificationChannel` plus one registration.
- **Account email (FR-106).** Verification, password reset and lockout emails are not notifications. IdentitySvc inserts a `send_email` job, whose handler calls `NotifySvc.sendAccountEmail()` (CD-18b). All outbound mail therefore goes through NotifySvc, the only user of `Mailer` (P-20).
- **Recipient.** Built from `users` (email, `email_digest_enabled`) and the current shift-window time zone, which NotifySvc reads without depending on another service (ADR-032 rule 3).
- **Reads.** `NotificationInbox` serves the bell count and the list (UI-11, UI-56); the write port stays separate (ISP).

### 1.2 Domain events (Package M)

| Event | Handlers (same Unit of Work) |
|---|---|
| `NotificationCreated` | None in the domain; `PostCommitPublisher` sends `notification.created` to `user:{id}` (ADR-020) |

### 1.3 Implementation mapping (CD-22)

| Domain class | Module | SQL table(s) | Mapper | Repository (realizes) |
|---|---|---|---|---|
| `Notification` | `app/domain/notify/notification.py` | `notifications` (mutable `read_at`, `emailed_at`; `link_path` → `DeepLink`) | `NotificationMapper` | `SqlAlchemyNotificationRepository` (`NotificationRepository`): `digestBatch` = unread and `emailed_at IS NULL`, `ix_nt_unread`; `SqlAlchemyNotificationInbox` (`NotificationInbox`): `ix_nt_unread`, `ix_nt_user` |
| `NotificationTemplates`, `Recipient`, `EmailMessage` | `app/domain/notify/{templates,values}.py` | — (pure) | — | — |
| `NotificationChannel`, `InAppChannel`, `EmailDigestChannel` | `app/services/notify/channels.py` | `notifications` through the repository | — | — |
| `Mailer` | `app/services/ports/mailer.py` | — | — | — |
| `SmtpMailer` | `app/infrastructure/adapters/smtp.py` | — | — | realizes `Mailer` |
| `NotifySvc` | `app/services/notify/service.py` | through its narrow UoW (B-4) | — | — |

### 1.4 Traceability and SOLID gate

**Traceability.** FR-02, FR-06, FR-105, FR-106, UI-11, UI-56, NFR-12 · ADR-012, ADR-020, ADR-032 · SEQ-27 – SEQ-30, SEQ-34, SEQ-38, SEQ-40, SEQ-42, SEQ-43 (notification steps) · ERD-11 (`notifications`).

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-22 | The notice holds its read and emailed state; templates, channels and mail transport are separate | A new delivery channel is a new `NotificationChannel` plus registration; a new notice type is an enum literal plus a template | Both channels honour the `NotificationChannel` contract | `NotificationChannel` 2, `Mailer` 1, `NotificationRepository` 3, `NotificationInbox` 2 | `NotifySvc` and the channels depend on the `Mailer` port; only `SmtpMailer` knows SMTP | **Pass** |

---

## 2. Package N — Administration, Audit & LLM Quotas (CD-23)

### 2.1 CD-23a — Audit log and security events

```mermaid
classDiagram
    direction TB
    class AdminSvc {
        <<stub · CD-23b>>
    }
    class AuditLogEntry {
        <<entity · append-only>>
        -id: AuditEntryId
        -actor: ActorContext
        -action: AuditAction
        -target: AuditTarget
        -details: AuditDetails
        -occurredAt: WallInstant
    }
    class ActorContext {
        <<value object>>
        +userId: UserId [0..1]
        +role: UserRole [0..1]
        +ip: IpAddress [0..1]
        +system()$ ActorContext
    }
    class AuditTarget {
        <<value object>>
        +type: str
        +id: str
    }
    class AuditableEvent {
        <<interface>>
        +actor() ActorContext
        +auditAction() AuditAction
        +auditTarget() AuditTarget
        +auditDetails() AuditDetails
    }
    class AuditRecorder {
        <<service>>
        +on(event: AuditableEvent) None
    }
    class AuditLog {
        <<interface>>
        +append(entry: AuditLogEntry) None
        +search(filter: AuditFilter, page: PageRequest) Page~AuditLogEntry~
    }
    class SecurityEvent {
        <<entity · append-only>>
        -id: SecurityEventId
        -userId: UserId [0..1]
        -kind: SecurityEventKind
        -route: str
        -ip: IpAddress [0..1]
        -occurredAt: WallInstant
    }
    class SecurityEventLog {
        <<interface>>
        +append(event: SecurityEvent) None
        +search(filter: SecurityFilter, page: PageRequest) Page~SecurityEvent~
    }

    AuditLogEntry "1" *-- "1" ActorContext : actor {pseudonymous · no FK to users}
    AuditLogEntry "1" *-- "1" AuditTarget : target {plain type and id}
    AuditableEvent ..> ActorContext : «use»
    AuditRecorder ..> AuditLogEntry : «create»
    AuditRecorder ..> AuditableEvent : «use»
    AuditRecorder ..> AuditLog : «use» append
    AuditLog ..> AuditLogEntry : «use»
    SecurityEventLog ..> SecurityEvent : «use»
    AdminSvc ..> AuditLog : «use» search
    AdminSvc ..> SecurityEventLog : «use»

    style AdminSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Audit log (FR-103, NFR-19).** Append-only, kept 1 year. The actor is stored as plain values in `ActorContext` (user id, role at that moment, IP), with no foreign key to `users`, so entries survive account erasure as pseudonymous rows (I-24). Erasure only empties the IP (SDD_04a §17).
- **How entries are written (I-47).** A service performing an auditable action raises a domain event that realizes `AuditableEvent`: the actor, the action name (`user.suspend`, `content.publish`, `token_budget.update`, `exam_code.validate`, `certificate.revoke`, …), the target and the details. `AuditRecorder`, AdminSvc's handler, builds the `AuditLogEntry` and appends it in the same Unit of Work (B-6), so an action and its audit entry commit or roll back together. This works from every level: IdentitySvc (L1, sideways), CertSvc (L5, downward) and AdminSvc itself.
- **Actor context.** The API builds `ActorContext` from the session (user, role) and the client IP forwarded by the proxy, and passes it to the service command. Jobs use `ActorContext.system()`.
- **Shared contract.** `ActorContext`, `AuditTarget` and `AuditableEvent` live in `domain/shared/`, so any package can raise an auditable event without importing `domain/admin`.
- **Security events (FR-09, NFR-17, SEQ-05).** Rejected requests and subscriptions are recorded by the API's authorization and CSRF middleware through `AdminSvc.recordSecurityEvent()`. They are append-only, kept 1 year, with no foreign key to users.

### 2.2 CD-23b — Token budgets, quota policy, LLM usage and `AdminSvc`

```mermaid
classDiagram
    direction TB
    class User {
        <<stub · CD-10a>>
    }
    class Enrollment {
        <<stub · CD-12a>>
    }
    class MessageRouter {
        <<stub · CD-17b>>
    }
    class MeteringProvider {
        <<stub · CD-17d>>
    }
    class TokenBudget {
        <<aggregate root>>
        -userId: UserId
        -dailyTokens: int
        -mentorReservePct: int
        -setBy: UserId [0..1]
        -updatedAt: WallInstant
        +defaults(userId: UserId)$ TokenBudget
        +adjust(dailyTokens: int, mentorReservePct: int, by: UserId, at: WallInstant) None
        +mainAllowance() int
        +reserveAllowance() int
    }
    class TokenQuotaPolicy {
        <<policy>>
        +decide(budget: TokenBudget, usage: DailyUsage, role: AgentRole) QuotaDecision
    }
    class DailyUsage {
        <<value object>>
        +mainTokens: int
        +reserveTokens: int
    }
    class QuotaDecision {
        <<value object>>
        +allowed: bool
        +fromMentorReserve: bool
    }
    class LlmUsage {
        <<entity · append-only>>
        -id: LlmUsageId
        -userId: UserId
        -enrollmentId: EnrollmentId [0..1]
        -usageDate: Date
        -agentRole: AgentRole
        -provider: LlmProvider
        -model: str
        -promptTokens: int
        -completionTokens: int
        -fromMentorReserve: bool
        -latencyMs: int
        -outcome: LlmOutcome
        -occurredAt: WallInstant
        +/totalTokens: int
    }
    class UsageTag {
        <<value object>>
        +userId: UserId
        +enrollmentId: EnrollmentId [0..1]
        +usageDate: Date
        +role: AgentRole
        +fromMentorReserve: bool
    }
    class LlmUsageLog {
        <<interface>>
        +append(usage: LlmUsage) None
        +dailyUsage(userId: UserId, date: Date) DailyUsage
    }
    class TokenBudgetRepository {
        <<interface>>
        +forUser(userId: UserId) TokenBudget [0..1]
        +save(budget: TokenBudget) None
    }
    class AdminSvc {
        <<service>>
        +checkQuota(userId: UserId, role: AgentRole, date: Date) QuotaDecision
        +setTokenBudget(actor: ActorContext, userId: UserId, dailyTokens: int, mentorReservePct: int) None
        +usageReport(userId: UserId, from: Date, to: Date) UsageReport
        +searchAudit(actor: ActorContext, filter: AuditFilter, page: PageRequest) Page~AuditLogEntry~
        +recordSecurityEvent(event: SecurityEvent) None
        +publishVersion(actor: ActorContext, versionId: VersionId) None
    }

    TokenBudget "0..1" --> "1" User : userId {learner · defaults when absent}
    TokenBudget "0..*" --> "0..1" User : setBy {administrator}
    LlmUsage "0..*" --> "1" User : userId {charged learner}
    LlmUsage "0..*" --> "0..1" Enrollment : enrollmentId
    TokenQuotaPolicy ..> TokenBudget : «use»
    TokenQuotaPolicy ..> DailyUsage : «use»
    TokenQuotaPolicy ..> QuotaDecision : «create»
    LlmUsageLog ..> LlmUsage : «use»
    TokenBudgetRepository ..> TokenBudget : «use»
    AdminSvc ..> TokenQuotaPolicy : «use»
    AdminSvc ..> TokenBudgetRepository : «use»
    AdminSvc ..> LlmUsageLog : «use» dailyUsage
    MessageRouter ..> AdminSvc : «call» checkQuota
    MeteringProvider ..> LlmUsageLog : «use» append
    MeteringProvider ..> UsageTag : «use»

    style User fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style MessageRouter fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style MeteringProvider fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Budget (FR-104, NFR-20).** A `TokenBudget` row exists only when an administrator overrides the default (UI-63). Without one, `TokenBudget.defaults()` gives 200,000 tokens with a 20 % Mentor reserve (`ck_tb_values`). `mainAllowance()` = daily tokens × (100 − reserve %) / 100; `reserveAllowance()` is the rest.
- **Quota decision (I-48).** `MessageRouter` (stage 1 of the turn pipeline, CD-17b) calls `AdminSvc.checkQuota()` before any LLM call. AdminSvc reads today's `DailyUsage` for the learner-local date and asks `TokenQuotaPolicy`:

| Agent | Allowed while | `fromMentorReserve` |
|---|---|---|
| Any role except Technical Mentor | main usage < main allowance | `false` |
| Technical Mentor | main usage < main allowance | `false` |
| Technical Mentor, main allowance used up | reserve usage < reserve allowance | `true` |

  When the answer is "not allowed", `MessageRouter` posts the canned in-character "out of office" message with no LLM call (SEQ-03, SEQ-34).
- **Usage rows.** `MeteringProvider` (CD-17d) appends one `LlmUsage` per provider call, successful or not (FR-104, NFR-26). `/totalTokens` = prompt + completion tokens. `LlmUsageLog.dailyUsage()` sums the rows of one learner and day, split by the reserve flag (`ix_lu_user_day`).
- **Usage tag (I-49).** `LlmCallStage` sets a `UsageTag` for the turn: learner, enrollment, learner-local date, role and the reserve flag from the `QuotaDecision`. `MeteringProvider` reads it when it writes the row, so `LlmRequest` (CD-17d) stays unchanged. `LlmUsageLog` is a `services/ports/` Protocol because `agents/` may not import `repositories/` (CD-00a).
- **`AdminSvc` (L1, P-20).** It owns Packages B (authoring) and N (§4.3):

| Operation | Requirement | Does |
|---|---|---|
| `checkQuota` | NFR-20 | `TokenQuotaPolicy` over `TokenBudget` and `DailyUsage` |
| `setTokenBudget` | FR-104, UI-63 | `TokenBudget.adjust()`; raises an auditable `TokenBudgetChanged` |
| `usageReport` | FR-99 «S», FR-104 | Per-learner usage over a date range |
| `searchAudit` | FR-103 | `AuditLog.search()` |
| `recordSecurityEvent` | FR-09 | `SecurityEventLog.append()` |
| `publishVersion` | FR-101 | `SimulationVersion.publish()` with `PublicationPolicy` (CD-11a); raises an auditable `VersionPublished` |

  User suspension, reactivation and deletion (FR-100) stay in IdentitySvc, which owns Package A. Their events (`AccountSuspended`, `ErasureRequested`, …) are audited through `AuditRecorder` (I-47).

### 2.3 Domain events (Package N)

| Event | Handlers (same Unit of Work) |
|---|---|
| Any `AuditableEvent` (IdentitySvc, AdminSvc, CertSvc, …) | AdminSvc `AuditRecorder` appends the audit entry (I-47) |
| `TokenBudgetChanged`, `VersionPublished` | `AuditRecorder` (both are auditable) |

### 2.4 Implementation mapping (CD-23)

| Domain class | Module | SQL table(s) | Mapper | Repository (realizes) |
|---|---|---|---|---|
| `AuditLogEntry` | `app/domain/admin/audit.py` | `audit_log_entries` (append-only; `actor_user_id`, `actor_role`, `ip` → `ActorContext`; `target_type`, `target_id` → `AuditTarget`; `details` jsonb → `AuditDetails`) | `AuditEntryMapper` | `SqlAlchemyAuditLog` (`AuditLog`): `ix_al_time`, `ix_al_actor`, `ix_al_target` |
| `ActorContext`, `AuditTarget`, `AuditableEvent` | `app/domain/shared/audit.py` | — | — | — |
| `AuditRecorder` | `app/services/handlers/audit.py` | through AdminSvc's UoW | — | — |
| `SecurityEvent` | `app/domain/admin/security.py` | `security_events` (append-only) | `SecurityEventMapper` | `SqlAlchemySecurityEventLog` (`SecurityEventLog`): `ix_se_time`, `ix_se_user` |
| `TokenBudget`, `TokenQuotaPolicy`, `DailyUsage`, `QuotaDecision` | `app/domain/admin/quota.py` | `token_budgets` (mutable; the policy is pure) | `TokenBudgetMapper` | `SqlAlchemyTokenBudgetRepository` (`TokenBudgetRepository`) |
| `LlmUsage`, `UsageTag` | `app/domain/admin/usage.py` | `llm_usage` (append-only) | `LlmUsageMapper` | — |
| `LlmUsageLog` | `app/services/ports/llm_usage.py` | `llm_usage` | — | `SqlAlchemyLlmUsageLog` realizes it: `dailyUsage` = sum by `from_mentor_reserve` over `ix_lu_user_day` |
| `AdminSvc` | `app/services/admin.py` | through its narrow UoW (B-4) | — | — |

### 2.5 Traceability and SOLID gate

**Traceability.** FR-09, FR-99 «S», FR-100, FR-101, FR-103, FR-104, NFR-17 – NFR-20, NFR-26, UI-59 – UI-63 · ADR-016, ADR-031, ADR-032 · SEQ-03, SEQ-05, SEQ-34 · ERD-11 (`audit_log_entries`, `security_events`), ERD-07 part (`llm_usage`, `token_budgets`) · I-24.

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-23a | Entry, actor, target, recorder and the two logs are separate; the recorder only translates events into entries | A new auditable action is a new event realizing `AuditableEvent`; no switch in the recorder | Every auditable event honours the `AuditableEvent` contract | `AuditableEvent` 4 (read together by one handler), `AuditLog` 2, `SecurityEventLog` 2 | Shared contract in `domain/shared/`; no package imports `domain/admin` to be audited | **Pass** |
| CD-23b | Budget values, quota rule, usage record and service orchestration are separate | Quota rules change in `TokenQuotaPolicy` only; defaults come from configuration | No subtypes | `LlmUsageLog` 2, `TokenBudgetRepository` 2 | The policy is pure; agents reach the budget only through `AdminSvc` and the usage log only through a port | **Pass** |

---

## 3. Package O — Tier-2 Certification «C» (CD-24)

### 3.1 CD-24a — Centers, slots, bookings and access codes

```mermaid
classDiagram
    direction TB
    class Enrollment {
        <<stub · CD-12a>>
    }
    class Proctor {
        <<stub · CD-10a>>
    }
    class ExamAttemptLimit {
        <<stub · CD-24b>>
    }
    class Center {
        <<aggregate root>>
        -id: CenterId
        -name: str
        -address: PostalAddress
        -capacity: int
        -status: CenterStatus
        -createdAt: WallInstant
        +scheduleSlot(start: WallInstant, end: WallInstant, capacity: int) ExamSlot
        +cancelSlot(slotId: SlotId) None
        +deactivate() None
        +slot(slotId: SlotId) ExamSlot
    }
    class ExamSlot {
        <<entity>>
        -id: SlotId
        -startsAt: WallInstant
        -endsAt: WallInstant
        -capacity: int
        -status: SlotStatus
        +isBookable(now: WallInstant, seatsTaken: int) bool
    }
    class ExamBooking {
        <<aggregate root>>
        -id: BookingId
        -enrollmentId: EnrollmentId
        -slotId: SlotId
        -status: BookingStatus
        -bookedAt: WallInstant
        -cancelledAt: WallInstant [0..1]
        +cancel(at: WallInstant) None
        +checkIn(proctorId: UserId, at: WallInstant) None
        +confirmIdentity(at: WallInstant) None
        +complete() None
        +markNoShow(at: WallInstant) None
        +isActive() bool
    }
    class ExamAccessCode {
        <<entity>>
        -code: AccessCode
        -expiresAt: WallInstant
        -validatedAt: WallInstant [0..1]
        -validatedBy: UserId [0..1]
        -identityCheckedAt: WallInstant [0..1]
        -invalidatedAt: WallInstant [0..1]
        +validate(proctorId: UserId, at: WallInstant) None
        +confirmIdentity(at: WallInstant) None
        +invalidate(at: WallInstant) None
        +isUsable(at: WallInstant) bool
    }
    class AccessCode {
        <<value object>>
        +value: str
        +parse(raw: str)$ AccessCode
        +fingerprint() CodeHash
    }
    class AccessCodeIssuer {
        <<factory>>
        +issue(rng: RandomSource, expiresAt: WallInstant) ExamAccessCode
    }
    class BookingEligibilityPolicy {
        <<policy>>
        +changeCutoff: Duration = 24 h
        +checkBooking(status: EnrollmentStatus, active: ExamBooking [0..1], slot: ExamSlot, seatsTaken: int, history: list~ExamAttemptSummary~, now: WallInstant) None
        +checkChange(slot: ExamSlot, now: WallInstant) None
    }
    class CodeValidityPolicy {
        <<policy>>
        -failureLimit: RateWindow
        +check(code: ExamAccessCode, booking: ExamBooking, slot: ExamSlot, proctorCenter: CenterId, now: WallInstant) CodeCheck
        +isRateLimited(recentFailures: int) bool
    }
    class CodeValidationAttempt {
        <<entity · append-only>>
        -id: CodeAttemptId
        -proctorId: UserId [0..1]
        -centerId: CenterId
        -enteredHash: CodeHash
        -success: bool
        -ip: IpAddress [0..1]
        -occurredAt: WallInstant
    }
    class CodeValidationLog {
        <<interface>>
        +append(attempt: CodeValidationAttempt) None
        +recentFailures(proctorId: UserId, since: WallInstant) int
    }
    class ExamBookingRepository {
        <<interface>>
        +getForUpdate(id: BookingId) ExamBooking
        +activeFor(enrollmentId: EnrollmentId) ExamBooking [0..1]
        +byCode(code: AccessCode) ExamBooking [0..1]
        +save(booking: ExamBooking) None
    }
    class CenterRepository {
        <<interface>>
        +get(id: CenterId) Center
        +getForUpdate(id: CenterId) Center
        +seatsTaken(slotId: SlotId) int
        +save(center: Center) None
    }

    Center "1" *-- "0..*" ExamSlot : slots {ordered by start}
    ExamBooking "0..*" --> "1" ExamSlot : slotId {seats taken ≤ slot capacity}
    ExamBooking "0..*" --> "1" Enrollment : enrollmentId {Completed · ≤ 1 active}
    ExamBooking "1" *-- "0..1" ExamAccessCode : code {single use · expires at slot end}
    ExamAccessCode "1" *-- "1" AccessCode : value {TEST-XXXX-XXXX · Crockford Base32}
    ExamAccessCode "0..*" --> "0..1" Proctor : validatedBy
    CodeValidationAttempt "0..*" --> "0..1" Proctor : proctorId
    CodeValidationAttempt "0..*" --> "1" Center : centerId
    AccessCodeIssuer ..> ExamAccessCode : «create»
    BookingEligibilityPolicy ..> ExamAttemptLimit : «use»
    CodeValidityPolicy ..> ExamAccessCode : «use»
    CodeValidationLog ..> CodeValidationAttempt : «use»
    ExamBookingRepository ..> ExamBooking : «use»
    CenterRepository ..> Center : «use»

    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Proctor fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style ExamAttemptLimit fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Center fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamSlot fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamBooking fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamAccessCode fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style AccessCode fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style AccessCodeIssuer fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style BookingEligibilityPolicy fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style CodeValidityPolicy fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style CodeValidationAttempt fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style CodeValidationLog fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamBookingRepository fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style CenterRepository fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
```

**Walkthrough.**
- **Centers and slots (FR-89, FR-102).** A `Center` composes its `ExamSlot`s. CertSvc manages both (§4.3): create, edit, deactivate a center, and schedule or cancel a slot. A deactivated center keeps its history.
- **Booking (FR-90).** `BookingEligibilityPolicy.checkBooking()` checks, under the slot's lock:
  - the enrollment is Completed;
  - it has no active booking (`ux_eb_active`);
  - the slot is open, in the future and has a free seat;
  - `ExamAttemptLimit` (CD-24b) allows another attempt.

  `checkChange()` allows cancelling or rescheduling only up to 24 hours before the slot.
- **Access code (FR-91).** On booking, `AccessCodeIssuer` draws a `TEST-XXXX-XXXX` Crockford Base32 code from a `RandomSource` (`ck_eac_format`; a collision with the unique index is retried). `RandomSource` is the one-operation Protocol of `domain/shared/`; CertSvc passes its `SecureRandom` port, which extends it (CD-25b, I-54). The code expires at slot end. CertSvc also inserts the `exam_no_show_check` job at slot end (CD-18b).
- **Reschedule (I-51).** One booking has exactly one code (`exam_access_codes.booking_id` unique), and an invalidated code is never reused. A reschedule therefore cancels the booking (code invalidated) and creates a new booking with a new code in the same transaction; `ux_eb_active` holds because the old one is cancelled first.
- **Proctor validation (FR-92).**
  - `CodeValidityPolicy.check()` passes only for a usable code (not used, not invalidated, before expiry) of a booking at the proctor's own center, during the slot.
  - Every entry is logged as a `CodeValidationAttempt` with a SHA-256 fingerprint of what was typed, never the text itself, and is audited (I-47).
  - `isRateLimited()` counts the proctor's recent failures from `CodeValidationLog`; the window and limit are configuration (FR-92 sets none).
  - On success the code is validated and the booking checked in. The proctor then confirms the identity-document check (`ck_eac_id_check`); only after that can the exam start.
- **No-show (FR-98).** If the code is not validated by slot end, the `exam_no_show_check` job marks the booking No-Show and invalidates the code.

### 3.2 CD-24b — Exam bank, proctored attempts, focus events, grading and attempt limit

```mermaid
classDiagram
    direction TB
    class SimulationVersion {
        <<stub · CD-11a>>
    }
    class ExamBooking {
        <<stub · CD-24a>>
    }
    class Enrollment {
        <<stub · CD-12a>>
    }
    class Proctor {
        <<stub · CD-10a>>
    }
    class ExamQuestion {
        <<aggregate root · frozen>>
        -id: ExamQuestionId
        -versionId: VersionId
        -track: TrackType
        -stem: str
        -conceptTag: str
        +isCorrect(optionId: ExamOptionId) bool
    }
    class ExamAnswerOption {
        <<entity>>
        -label: str
        -isCorrect: bool
        -position: int
    }
    class ExamAttempt {
        <<aggregate root · frozen>>
        -id: ExamAttemptId
        -bookingId: BookingId
        -enrollmentId: EnrollmentId
        -attemptNo: int
        -proctorId: UserId [0..1]
        -status: ExamAttemptStatus
        -autoScorePct: Percent [0..1]
        -proctorScorePct: Percent [0..1]
        -totalScorePct: Percent [0..1]
        +/passed: bool
        -startedAt: WallInstant
        -submittedAt: WallInstant [0..1]
        -gradedAt: WallInstant [0..1]
        +answer(question: ExamQuestion, optionId: ExamOptionId, at: WallInstant) None
        +recordFocus(kind: FocusEventKind, at: WallInstant) ExamFocusEvent
        +submit(at: WallInstant) None
        +grade(proctorScore: Percent, policy: GradingPolicy, at: WallInstant) None
        +summary() ExamAttemptSummary
    }
    class ExamAttemptAnswer {
        <<entity · append-only>>
        -questionId: ExamQuestionId
        -optionId: ExamOptionId
        -isCorrect: bool
        -answeredAt: WallInstant
    }
    class ExamFocusEvent {
        <<entity · append-only>>
        -kind: FocusEventKind
        -occurredAt: WallInstant
    }
    class GradingPolicy {
        <<policy>>
        +autoWeight: Decimal
        +proctorWeight: Decimal
        +passMark: Percent = 70
        +total(auto: Percent, proctor: Percent) Percent
        +passed(total: Percent) bool
    }
    class ExamAttemptLimit {
        <<policy>>
        +maxAttempts: int = 3
        +retakeWait: Duration = 14 days
        +check(history: list~ExamAttemptSummary~, now: WallInstant) None
        +nextAttemptNo(history: list~ExamAttemptSummary~) int
    }
    class ExamQuestionRepository {
        <<interface>>
        +forVersion(versionId: VersionId, track: TrackType) list~ExamQuestion~
        +get(id: ExamQuestionId) ExamQuestion
    }
    class ExamAttemptRepository {
        <<interface>>
        +getForUpdate(id: ExamAttemptId) ExamAttempt
        +history(enrollmentId: EnrollmentId) list~ExamAttemptSummary~
        +add(attempt: ExamAttempt) None
        +save(attempt: ExamAttempt) None
    }

    ExamQuestion "0..*" --> "1" SimulationVersion : versionId {frozen with the version}
    ExamQuestion "1" *-- "1..*" ExamAnswerOption : options {exactly 1 correct}
    ExamAttempt "0..1" --> "1" ExamBooking : bookingId {one attempt per booking}
    ExamAttempt "0..3" --> "1" Enrollment : enrollmentId {retake ≥ 14 days after a fail}
    ExamAttempt "0..*" --> "0..1" Proctor : proctorId
    ExamAttempt "1" *-- "0..*" ExamAttemptAnswer : answers {final once given}
    ExamAttemptAnswer "0..*" --> "1" ExamQuestion : questionId
    ExamAttemptAnswer "0..*" --> "1" ExamAnswerOption : optionId
    ExamAttempt "1" *-- "0..*" ExamFocusEvent : focusEvents {for proctor review}
    ExamAttempt ..> GradingPolicy : «use»
    ExamAttemptLimit ..> ExamAttempt : «use» history
    ExamQuestionRepository ..> ExamQuestion : «use»
    ExamAttemptRepository ..> ExamAttempt : «use»

    style SimulationVersion fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style ExamBooking fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Proctor fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style ExamQuestion fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamAnswerOption fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamAttempt fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamAttemptAnswer fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamFocusEvent fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style GradingPolicy fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamAttemptLimit fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamQuestionRepository fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style ExamAttemptRepository fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
```

**Walkthrough.**
- **Exam bank (FR-94, I-50).** Questions per simulation version and track, frozen with the version, each with exactly one correct option (`ux_eao_one_correct` for "at most one"; `PublicationPolicy` for "at least one", SDD_04a §17). Exam banks are edited on a draft version through CertSvc, which owns Package O; `AdminSvc.publishVersion()` checks them through a read.
- **Attempt (FR-93 – FR-95).** `CertSvc.startExam()` creates the attempt only after the identity check. It is one attempt per booking (unique `booking_id`), numbered by `ExamAttemptLimit.nextAttemptNo()` (`ck_ea_attempts` 1..3, `ux_ea_number`).
  - `answer()` grades on the server and appends a final `ExamAttemptAnswer`.
  - `recordFocus()` appends an `ExamFocusEvent` reported by secure exam mode (focus loss, tab switch, full-screen exit) for proctor review; on-site supervision stays the primary control (FR-93).
  - `submit()` sets the auto-graded score.
  - `grade()` takes the proctor's code-explanation score and asks `GradingPolicy` for the total (configured weighting). `/passed` = total ≥ 70 is a generated column, and the attempt is frozen once graded (trigger).
- **Attempt limit (FR-95).** `ExamAttemptLimit` allows at most 3 attempts per enrollment and a retake only 14 days after the previous failed attempt was graded. Booking (CD-24a) and `startExam` both check it.

### 3.3 CD-24c — Ed25519 signing, certificates, verification and `CertSvc`

```mermaid
classDiagram
    direction TB
    class ExamAttempt {
        <<stub · CD-24b>>
    }
    class SigningKey {
        <<aggregate root · append-only>>
        -keyId: KeyId
        -publicKey: PublicKey
        -createdAt: WallInstant
        -retiredAt: WallInstant [0..1]
        +retire(at: WallInstant) None
        +isCurrent() bool
    }
    class Certificate {
        <<aggregate root · append-only>>
        -id: CertificateId
        -examAttemptId: ExamAttemptId [0..1]
        -payload: CertificatePayload [0..1]
        -signature: Signature [0..1]
        -keyId: KeyId
        -issuedAt: WallInstant
        +revoke(reason: str, by: UserId [0..1], at: WallInstant) CertificateRevocation
        +isRevoked() bool
        +erasePersonalData() None
    }
    class CertificateRevocation {
        <<entity · append-only>>
        -reason: str
        -revokedBy: UserId [0..1]
        -revokedAt: WallInstant
    }
    class CertificatePayload {
        <<value object>>
        +certId: CertificateId
        +learnerName: str
        +simulation: str
        +track: TrackType
        +completedOn: Date
        +centerId: CenterId
        +issuedOn: Date
        +canonicalJson() bytes
    }
    class CertificatePayloadBuilder {
        <<builder>>
        +forAttempt(attempt: ExamAttemptSummary) CertificatePayloadBuilder
        +withLearner(name: str) CertificatePayloadBuilder
        +withEnrollment(simulation: str, track: TrackType, completedOn: Date) CertificatePayloadBuilder
        +build(certId: CertificateId, issuedOn: Date) CertificatePayload
    }
    class Signer {
        <<interface>>
        +currentKeyId() KeyId
        +sign(data: bytes) Signature
        +verify(publicKey: PublicKey, data: bytes, signature: Signature) bool
    }
    class Ed25519Signer {
        <<adapter>>
    }
    class CertificateVerifier {
        <<policy>>
        +decide(cert: Certificate [0..1], signatureValid: bool) VerificationResult
    }
    class VerificationResult {
        <<value object>>
        +found: bool
        +signatureValid: bool
        +revoked: bool
        +revocationReason: str [0..1]
        +payload: CertificatePayload [0..1]
        +label() str
    }
    class CertificateReader {
        <<interface>>
        +byId(certId: CertificateId) Certificate [0..1]
        +publicKey(keyId: KeyId) PublicKey
    }
    class CertificateRepository {
        <<interface>>
        +add(cert: Certificate) None
        +getForUpdate(id: CertificateId) Certificate
        +forAttempt(attemptId: ExamAttemptId) Certificate [0..1]
    }
    class SigningKeyRepository {
        <<interface>>
        +current() SigningKey
        +add(key: SigningKey) None
        +save(key: SigningKey) None
    }
    class CertSvc {
        <<service>>
        +scheduleSlot(actor: ActorContext, centerId: CenterId, start: WallInstant, end: WallInstant, capacity: int) SlotId
        +book(learner: ActorContext, enrollmentId: EnrollmentId, slotId: SlotId) BookingId
        +changeBooking(learner: ActorContext, bookingId: BookingId, slotId: SlotId [0..1]) None
        +validateCode(proctor: ActorContext, raw: str) CodeCheck
        +startExam(proctor: ActorContext, bookingId: BookingId) ExamAttemptId
        +answer(attemptId: ExamAttemptId, questionId: ExamQuestionId, optionId: ExamOptionId) None
        +recordFocus(attemptId: ExamAttemptId, kind: FocusEventKind) None
        +submit(attemptId: ExamAttemptId) None
        +grade(proctor: ActorContext, attemptId: ExamAttemptId, score: Percent) None
        +revoke(actor: ActorContext, certId: CertificateId, reason: str) None
        +verify(certId: CertificateId) VerificationResult
        +markNoShow(bookingId: BookingId) None
    }

    Signer <|.. Ed25519Signer
    Certificate "0..1" --> "0..1" ExamAttempt : examAttemptId {passed only · emptied on erasure}
    Certificate "0..*" --> "1" SigningKey : keyId {Ed25519 · retired keys still verify}
    Certificate "1" *-- "0..1" CertificateRevocation : revocation {at most one}
    Certificate "1" *-- "0..1" CertificatePayload : payload {canonical JSON · NULL after erasure}
    CertificatePayloadBuilder ..> CertificatePayload : «create»
    CertificateVerifier ..> Certificate : «use»
    CertificateVerifier ..> VerificationResult : «create»
    CertificateReader ..> Certificate : «use»
    CertificateRepository ..> Certificate : «use»
    SigningKeyRepository ..> SigningKey : «use»
    CertSvc ..> Signer : «use»
    CertSvc ..> CertificatePayloadBuilder : «use»
    CertSvc ..> CertificateVerifier : «use»
    CertSvc ..> CertificateReader : «use»
    CertSvc ..> CertificateRepository : «use»

    style ExamAttempt fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SigningKey fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style Certificate fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style CertificateRevocation fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style CertificatePayload fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style CertificatePayloadBuilder fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style Signer fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style Ed25519Signer fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style CertificateVerifier fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style VerificationResult fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style CertificateReader fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style CertificateRepository fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style SigningKeyRepository fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
    style CertSvc fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
```

**Walkthrough.**
- **Issue (FR-96).** When `grade()` passes, CertSvc, in the same transaction:
  1. builds the payload with `CertificatePayloadBuilder` (certificate id, learner name, simulation, track, completion date, center id, issue date);
  2. signs `canonicalJson()` (sorted keys, UTF-8, no insignificant whitespace) through the `Signer` port with the current key;
  3. adds the `Certificate` with its `keyId` (one per attempt, `ux_cert_attempt`) and completes the booking.

  `Ed25519Signer` uses the Python `cryptography` library. The private key stays in the secret store; `signing_keys` holds only public keys.
- **Verify (FR-96, `/verify/[certId]`).** `CertSvc.verify()` reads the certificate and its key's public key through `CertificateReader` and calls `Signer.verify()`. `CertificateVerifier.decide()` then returns the result: Valid, Revoked (with reason), Invalid signature, or Not Found. The page needs no session.
- **Revoke (FR-97).** An administrator revokes with a reason; `Certificate.revoke()` appends the one `CertificateRevocation` (its key is the certificate) and raises an auditable `CertificateRevoked`.
- **Key rotation.** `SigningKey.retire()` sets `retiredAt` once. Retired keys stay, so older certificates still verify.
- **Erasure (NFR-18).** Through the erasure bypass only, `erasePersonalData()` revokes with "holder record removed" and empties the payload, signature and attempt link, leaving the id and its status (SDD_04a §17).
- **`CertSvc` (L5 «C», P-20).** The operations cover FR-89 – FR-98 and FR-102. Center and slot management, code validation, grading and revocation take an `ActorContext` and are audited (I-47).

### 3.4 Domain events (Package O)

| Event | Handlers (same Unit of Work) |
|---|---|
| `ExamBooked`, `BookingCancelled` | None; CertSvc inserts or cancels the `exam_no_show_check` job itself |
| `CenterChanged`, `CodeValidated`, `ExamGraded`, `CertificateIssued`, `CertificateRevoked` | AdminSvc `AuditRecorder` (auditable, FR-103, I-47) |

### 3.5 Implementation mapping (CD-24)

| Domain class | Module | SQL table(s) | Mapper | Repository (realizes) |
|---|---|---|---|---|
| `Center`, `ExamSlot` | `app/domain/certification/center.py` | `centers`, `exam_slots` | `CenterMapper` (whole aggregate) | `SqlAlchemyCenterRepository` (`CenterRepository`): `seatsTaken` uses `ix_eb_slot` |
| `ExamBooking`, `ExamAccessCode`, `AccessCode` | `app/domain/certification/booking.py` | `exam_bookings`, `exam_access_codes` (`code` → `AccessCode`; use fields written once) | `ExamBookingMapper` (whole aggregate) | `SqlAlchemyExamBookingRepository` (`ExamBookingRepository`): `activeFor` uses `ux_eb_active`; `byCode` uses the unique `code` |
| `AccessCodeIssuer`, `BookingEligibilityPolicy`, `CodeValidityPolicy` | `app/domain/certification/{codes,policies}.py` | — (pure) | — | — |
| `CodeValidationAttempt` | `app/domain/certification/validation_log.py` | `code_validation_attempts` (append-only; `code_entered_hash` → `CodeHash`) | `CodeValidationMapper` | `SqlAlchemyCodeValidationLog` (`CodeValidationLog`): `recentFailures` uses `ix_cva_proctor` |
| `ExamQuestion`, `ExamAnswerOption` | `app/domain/certification/exam_bank.py` | `exam_questions`, `exam_answer_options` (frozen with the version) | `ExamQuestionMapper` | `SqlAlchemyExamQuestionRepository` (`ExamQuestionRepository`): `ix_eq_version` |
| `ExamAttempt`, `ExamAttemptAnswer`, `ExamFocusEvent` | `app/domain/certification/attempt.py` | `exam_attempts` (frozen once graded; `passed` generated, never written by the mapper), `exam_attempt_answers`, `exam_focus_events` (append-only) | `ExamAttemptMapper` (whole aggregate) | `SqlAlchemyExamAttemptRepository` (`ExamAttemptRepository`): `history` uses `ux_ea_number` |
| `GradingPolicy`, `ExamAttemptLimit` | `app/domain/certification/policies.py` | — (pure) | — | — |
| `SigningKey` | `app/domain/certification/keys.py` | `signing_keys` (append-only; `retired_at` set once) | `SigningKeyMapper` | `SqlAlchemySigningKeyRepository` (`SigningKeyRepository`): `current` = `retired_at IS NULL` |
| `Certificate`, `CertificateRevocation`, `CertificatePayload` | `app/domain/certification/certificate.py` | `certificates` (`payload` jsonb → `CertificatePayload`; `signature` bytea → `Signature`), `certificate_revocations` | `CertificateMapper` | `SqlAlchemyCertificateRepository` (`CertificateRepository`); `SqlAlchemyCertificateReader` (`CertificateReader`, public reads) |
| `CertificatePayloadBuilder`, `CertificateVerifier`, `VerificationResult` | `app/domain/certification/{payload,verify}.py` | — (pure) | — | — |
| `Signer` | `app/services/ports/signer.py` | — | — | — |
| `Ed25519Signer` | `app/infrastructure/adapters/ed25519.py` | `signing_keys` (public keys only) | — | realizes `Signer` |
| `CertSvc` | `app/services/cert.py` | through its narrow UoW (B-4) | — | — |

### 3.6 Traceability and SOLID gate

**Traceability.** FR-89 – FR-98, FR-100, FR-102, FR-103, NFR-18, NFR-22, UI-60, UI-64 – UI-66 · ADR-007, ADR-012, ADR-023, ADR-031, ADR-032 · ERD-12 (13 tables) · SDD_04a §17 (booking rules, erasure sequence) · SEQ-50 – SEQ-52 deferred to Detailed Design.

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-24a | Scheduling (center), admission (booking and code), eligibility, validity and the attempt log are separate classes | New booking or validity rules change one policy | No subtypes | `CenterRepository` 4, `ExamBookingRepository` 4, `CodeValidationLog` 2 | Policies are pure; randomness enters through the domain-owned `RandomSource` passed by the issuer's caller (I-54, CD-25b) | **Pass** |
| CD-24b | The attempt holds answers, focus log and grading state; scoring weights and the attempt limit are policies | New grading weights are configuration of `GradingPolicy` | No subtypes | `ExamQuestionRepository` 2, `ExamAttemptRepository` 4 | No persistence types; `/passed` is derived | **Pass** |
| CD-24c | Payload assembly, signing, verification decision, key lifecycle and the service are separate | A new signature scheme is a new `Signer` adapter | `Ed25519Signer` honours the `Signer` contract | `Signer` 3, `CertificateReader` 2, `CertificateRepository` 3, `SigningKeyRepository` 3 | The domain never imports a crypto library; only `Ed25519Signer` does | **Pass** |

---

## 4. Batch 7 Validation

| Check | Result |
|---|---|
| mermaid-cli 11.16.0 render: CD-22, CD-23a, CD-23b, CD-24a, CD-24b, CD-24c | 6 / 6 OK; re-run 2026-11-18 after the I-54 label update, 6 / 6 OK |
| Associations, aggregations and compositions with two valid multiplicities and a role name (C-3) | 30 / 30 |
| Generalizations, realizations and dependencies with no multiplicity (C-13); every dependency stereotyped | 0 + 4 + 48 / 52 |
| Compositions with whole `1` and a part that is not an aggregate root or stub (C-9) | 10 / 10 (plus 1 aggregation: `NotifySvc` ◇ `NotificationChannel`) |
| One home per class (C-1) | 63 classes in Batch 7; 361 across CD-03c and Batches 2 – 7, 0 duplicates |
| Stub labels point to the class's real home diagram | All correct (CD-10a, CD-11a, CD-12a, CD-17b, CD-17d, CD-23b, CD-24a, CD-24b); the locked stubs `Center «stub · CD-24»` and `LlmUsageLog «stub · CD-23»` now resolve to CD-24a and CD-23b |
| Exact-range multiplicities (B-5) | `ExamAttempt` per enrollment `0..3` |
| ERD coverage at the specification level | ERD-11 (3) + ERD-07 part (2) + ERD-12 (13) = **18 tables** mapped; running total **82 / 82** (21 + 11 + 15 + 8 + 9 + 18) |
| SOLID gate | 6 / 6 panels pass |

## 5. Points for Review (decided 2026-11-18)

| # | Item | Decision |
|---|---|---|
| P-19 | Diagram IDs | **Approved.** The registered IDs are kept: CD-22 = M, CD-23a/b = N, CD-24a – c = O, instead of CD-22 = M + N and CD-23 = O. The locked stubs in CD-10a and CD-17d already point to CD-24 and CD-23, so no locked diagram changes. N has two panels (C-1). |
| P-20 | Homes of services and single-owner ports | **Approved.** Extends P-16 – P-18. `NotifySvc` (CD-22), `AdminSvc` (CD-23b) and `CertSvc` (CD-24c) are drawn with their package; CD-26 shows them as stubs. `Mailer` + `SmtpMailer` (CD-22, only NotifySvc uses them, CD-18b) and `Signer` + `Ed25519Signer` + `CertificateReader` (CD-24c, CertSvc only) are drawn with their package; CD-25 lists them as references. |
| I-47 | How audit entries are written | **Confirmed.** The acting service raises an `AuditableEvent` carrying an `ActorContext` from the API; AdminSvc's `AuditRecorder` appends the entry in the same Unit of Work. User lifecycle actions (FR-100) stay in IdentitySvc, owner of Package A. Security events come from the API middleware through `AdminSvc.recordSecurityEvent()`. Data Dictionary Part 3 `audit_log_entries.actor_user_id` and `action` source cells updated. |
| I-48 | Quota rule | **Confirmed.** Main allowance = daily × (100 − reserve %); agents other than the Mentor stop at the main allowance; the Mentor then continues on the reserve (`from_mentor_reserve = true`). `MessageRouter` gets the decision from `AdminSvc.checkQuota()`. Default 200,000 tokens / 20 % when no `token_budgets` row exists. |
| I-49 | Metering context | **Confirmed.** `LlmCallStage` sets a per-turn `UsageTag` that `MeteringProvider` reads, so `LlmRequest` (CD-17d) is unchanged. `LlmUsageLog` is a `services/ports/` Protocol because `agents/` may not import `repositories/`. |
| I-50 | Exam bank authoring | **Confirmed.** Exam questions are edited on a draft version through CertSvc (owner of Package O); `AdminSvc.publishVersion()` checks "one correct option" through a read. Data Dictionary Part 3 `exam_questions.version_id` source cell updated. |
| I-51 | Reschedule | **Confirmed.** A reschedule cancels the booking (its code invalidated) and creates a new booking with a new code in one transaction, because a booking has exactly one code. This resolves a contradiction in Data Dictionary Part 3: `exam_bookings.slot_id` said "changed on reschedule"; the cell now says a reschedule creates a new booking. |
