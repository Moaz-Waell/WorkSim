# WorkSim — SDD §4, Step 4B: Class Diagrams — Batch 8: Ports & Adapters, Application Services, Persistence Exemplar

> Part of `claude/SDD_04_Class_Diagram.md` (index: conventions C-1 – C-13, CD-00, package catalogue, patterns, SOLID gate, UML standards). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-033 · SDD_03 (locked) · SDD_04a rev. 2 (locked) · Batches 1 – 7 and CD-03 (locked). Notation: `SDD_04b2` §1. Enumerations: CD-03a/b. Shared core types: CD-03c. Every diagram is validated with mermaid-cli 11.
> **Status:** **approved and locked 2026-11-19** (P-21 approved → **ADR-033**; P-22 approved; I-52 – I-56 confirmed). Final batch of Step 4B: with it **Step 4B and Deliverable 4 are complete and locked**. Contents: **CD-25a – c** cross-cutting ports and adapters, Unit of Work and event dispatch; **CD-26a – d** lock order, application services and their narrow Units of Work, with the lock-order verification over SDD_03; **CD-27a/b** the ADR-031 persistence exemplar for `PullRequest` (implementation level).
> **Amendment 2026-12-21 (CD-28 Batch A, I-86 – I-93, confirmed; `SDD_04b9` §6):** CD-25a rule table gains `verify_resend` (and lists the earlier confirmed rules `login_failures`, `account_lock`, `public_per_ip`); CD-25b re-drawn with `TokenIssuer.issueFlow` / `verifyFlow` and the value object `FlowClaims`; CD-26b re-drawn with `IdentitySvc.resendVerification`, `beginFederated`, `pendingLink`, `linkFederated`, the changed `loginFederated` and the value object `FederatedOutcome`; CD-26c re-drawn with `EnrollSvc.enrollments`, `resumeByLearner`, `shiftStatus` and `KanbanSvc.sprints`. The re-drawn panels show the Batch A operations; earlier query and command amendments (I-57 – I-85) stay recorded in `SDD_04b9` §6 and the index §11, as I-53. Class total **444**.

**Panels (P-22).** CD-25, CD-26 and CD-27 each hold more than about 15 classes, so they are split into lettered panels (C-1, P-13): CD-25 into 3, CD-26 into 4, CD-27 into 2.

**Layers in this batch.** CD-25 shows `domain/shared/`, `services/ports/`, `repositories/` and `infrastructure/` as Mermaid namespaces, so the dependency rule of CD-00a is visible inside one diagram. CD-26 shows `services/`. CD-27 is the only implementation-level diagram: it is the only place where SQL types appear (C-11) and uses the «mapper» and «orm row» stereotypes (C-10).

---

## 1. Cross-Cutting Ports & Adapters (CD-25)

### 1.1 CD-25a — Time, object storage, rate limits and presence

```mermaid
classDiagram
    direction TB
    namespace domain_shared {
        class WallInstant {
            <<stub · CD-03c>>
        }
    }
    namespace services_ports {
        class WallClock {
            <<interface>>
            +now() WallInstant
        }
        class ObjectStore {
            <<interface>>
            +put(key: ObjectKey, data: bytes, contentType: str) None
            +get(key: ObjectKey) bytes
            +presignGet(key: ObjectKey, ttl: Duration) Url
            +deletePrefix(prefix: ObjectKey) int
        }
        class RateLimiter {
            <<interface>>
            +hit(rule: RateRule, subject: str, now: WallInstant) RateDecision
            +peek(rule: RateRule, subject: str, now: WallInstant) RateDecision
        }
        class RateRule {
            <<value object>>
            +name: str
            +limit: int
            +window: Duration
        }
        class RateDecision {
            <<value object>>
            +allowed: bool
            +remaining: int
            +retryAfter: Duration [0..1]
        }
        class PresenceStore {
            <<interface>>
            +touch(userId: UserId, enrollmentId: EnrollmentId, ttl: Duration) None
            +isOnline(enrollmentId: EnrollmentId) bool
            +clear(userId: UserId) None
        }
    }
    namespace infrastructure_adapters {
        class SystemWallClock {
            <<adapter>>
        }
        class S3ObjectStore {
            <<adapter>>
            -bucket: str
        }
        class RedisRateLimiter {
            <<adapter>>
        }
        class RedisPresenceStore {
            <<adapter>>
        }
    }

    WallClock <|.. SystemWallClock
    ObjectStore <|.. S3ObjectStore
    RateLimiter <|.. RedisRateLimiter
    PresenceStore <|.. RedisPresenceStore
    WallClock ..> WallInstant : «create»
    RateLimiter ..> RateRule : «use»
    RateLimiter ..> RateDecision : «create»
    RateLimiter ..> WallInstant : «use»

    style WallInstant fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Direction of the arrows.** Ports in `services/ports/` depend only on `domain/shared/` types (`WallInstant`, typed ids). Adapters in `infrastructure/adapters/` realize the ports. Nothing in `domain/` or `services/` refers to an adapter; only the composition roots (`api/deps.py`, `workers/bootstrap.py`) construct them (CD-00a).
- **`WallClock`.** The only source of the current time. `BusinessCalendar` (CD-12b) and all policies receive instants as parameters, so unit tests use a fixed clock (NFR-25). `SystemWallClock` returns a timezone-aware UTC instant.
- **`ObjectStore` (ADR-005, ADR-024).** Immutable blobs (`main` revisions, PR snapshots, starter code, hidden suites), avatars and data exports. `presignGet` serves avatars on the public portfolio with a short TTL (SEQ-46). `deletePrefix` serves the erasure sequence (SDD_04a §17). `S3ObjectStore` wraps `boto3` against any S3-compatible endpoint. The workspace reads blobs by `BlobRef.objectKey()` (CD-14a).
- **`RateLimiter` (NFR-17, FR-40).** One port for every rolling-window limit, each a `RateRule`:

| Rule | Limit | Caller | Source |
|---|---|---|---|
| `api_per_user` | 100 / 1 min | API middleware, WebSocket gateway | NFR-17, SEQ-08, SEQ-32 |
| `login_per_ip` | 20 / 1 min | IdentitySvc | NFR-17, SEQ-08 |
| `visible_runs` | 20 / 10 min | SnapshotSvc | FR-40, SEQ-23 |
| `code_validation_failures` | configuration (FR-92 sets none) | CertSvc (`CodeValidityPolicy.isRateLimited`) | FR-92 |
| `login_failures` | 5 / 15 min, subject = account email | IdentitySvc (`login`, `linkFederated`) | FR-05, I-57 |
| `account_lock` | 1 / 15 min, subject = account email | IdentitySvc | FR-05, I-57 |
| `public_per_ip` | 100 / 1 min (configurable), subject = client IP | `RequestGuard.throttleClient` (public portfolio and federated routes) | NFR-17, I-82, I-87 |
| `verify_resend` | 1 / 60 s, subject = user id | IdentitySvc (`resendVerification`) | FR-02, UI-13, I-86 |

  `RedisRateLimiter` keeps one sorted set per (rule, subject) and runs "drop entries older than the window, count, add if under the limit" as one atomic Lua script (SEQ-23). Login failure counters and lock keys live in Redis with TTLs (SEQ-08 design note).
- **`PresenceStore` (UI-39, SEQ-05).** A Redis key with a TTL per open socket, refreshed by the 25 s heartbeat. Agent presence comes from the shift window, not from this store (SEQ-34).

### 1.2 CD-25b — Credentials, access tokens, identity providers and randomness

```mermaid
classDiagram
    direction TB
    namespace domain_shared {
        class RandomSource {
            <<interface>>
            +choose(alphabet: str, length: int) str
        }
    }
    namespace domain_packages {
        class PasswordHash {
            <<stub · CD-10a>>
        }
        class AccessCodeIssuer {
            <<stub · CD-24a>>
        }
        class FlowPurpose {
            <<stub · CD-03b>>
        }
    }
    namespace services_ports {
        class PasswordHasher {
            <<interface>>
            +hash(plain: SecretStr) PasswordHash
            +verify(plain: SecretStr, hash: PasswordHash) bool
            +needsRehash(hash: PasswordHash) bool
        }
        class TokenIssuer {
            <<interface>>
            +issueAccess(claims: AccessClaims, ttl: Duration) AccessToken
            +verifyAccess(token: AccessToken, now: WallInstant) AccessClaims
            +issueFlow(claims: FlowClaims, ttl: Duration) FlowToken
            +verifyFlow(token: FlowToken, purpose: FlowPurpose, now: WallInstant) FlowClaims
        }
        class AccessClaims {
            <<value object>>
            +userId: UserId
            +role: UserRole
            +familyId: FamilyId
            +expiresAt: WallInstant
        }
        class FlowClaims {
            <<value object>>
            +purpose: FlowPurpose
            +provider: IdpProvider
            +state: OAuthState [0..1]
            +nonce: str [0..1]
            +verifier: PkceVerifier [0..1]
            +subject: str [0..1]
            +email: Email [0..1]
            +returnTo: str [0..1]
            +expiresAt: WallInstant
        }
        class IdentityProvider {
            <<interface>>
            +authorizationUrl(provider: IdpProvider, state: OAuthState, nonce: str, verifier: PkceVerifier) Url
            +exchange(provider: IdpProvider, code: str, verifier: PkceVerifier, nonce: str) IdpClaims
        }
        class IdpClaims {
            <<value object>>
            +provider: IdpProvider
            +subject: str
            +email: Email
            +emailVerified: bool
        }
        class SecureRandom {
            <<interface>>
            +secretToken(nbytes: int) SecretToken
            +seed() int
        }
    }
    namespace infrastructure_adapters {
        class Argon2idPasswordHasher {
            <<adapter>>
        }
        class JwtTokenIssuer {
            <<adapter>>
            -signingKey: SecretRef
        }
        class OidcIdentityProvider {
            <<adapter>>
        }
        class OsSecureRandom {
            <<adapter>>
        }
    }

    RandomSource <|-- SecureRandom
    PasswordHasher <|.. Argon2idPasswordHasher
    TokenIssuer <|.. JwtTokenIssuer
    IdentityProvider <|.. OidcIdentityProvider
    SecureRandom <|.. OsSecureRandom
    PasswordHasher ..> PasswordHash : «create»
    TokenIssuer ..> AccessClaims : «use»
    TokenIssuer ..> FlowClaims : «create» verifyFlow
    FlowClaims ..> FlowPurpose : «use»
    IdentityProvider ..> IdpClaims : «create»
    AccessCodeIssuer ..> RandomSource : «use»

    style PasswordHash fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style AccessCodeIssuer fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style FlowPurpose fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style IdentityProvider fill:#FFF8E1,stroke:#F9A825
    style IdpClaims fill:#FFF8E1,stroke:#F9A825
    style OidcIdentityProvider fill:#FFF8E1,stroke:#F9A825
    style FlowClaims fill:#FFF8E1,stroke:#F9A825
```

> **Re-drawn 2026-12-21 (I-87, confirmed):** `TokenIssuer` 2 → 4 operations; `FlowClaims` «value object» «S» added (its home); `FlowPurpose` shown as a stub of CD-03b. mermaid-cli 11.16.0: OK.

**Walkthrough.**
- **`PasswordHasher` (NFR-12, FR-01, FR-05).** `Argon2idPasswordHasher` hashes and verifies with Argon2id (SEQ-08). `needsRehash` upgrades old parameters at the next successful login. When an email does not exist, IdentitySvc still verifies a dummy hash, so response time does not reveal registered emails (SEQ-08). The domain only ever holds a `PasswordHash` value (CD-10a).
- **`TokenIssuer` (NFR-13).** Signs and verifies the stateless 15-minute access JWT carrying user, role and refresh-token family. `JwtTokenIssuer` reads its key from the secret store. Refresh tokens are not JWTs: they are random secrets from `SecureRandom`, stored only as a SHA-256 `TokenHash` (CD-10b), with 7-day expiry and family rotation (SEQ-08). **Flow tokens (I-87, I-88, confirmed 2026-12-21):** `issueFlow` signs a `FlowClaims` value with the same key for 10 minutes; `verifyFlow` checks signature, expiry and the expected `FlowPurpose` (`oidc_state` between the two legs of the OIDC flow, `federated_link` for the pending account link) and fails with `FederatedFlowInvalid`. They travel only in the `ws_oidc` / `ws_link` cookies (`HttpOnly; Secure; SameSite=Lax; Path=/api/auth/oidc`), so the OIDC flow needs no table and no Redis key.
- **`IdentityProvider` «S» (FR-07).** OIDC authorization-code flow with PKCE, state and nonce. `OidcIdentityProvider` serves Google «S»; LinkedIn «C» is configuration of the same adapter (`IdpProvider` literal, CD-03b).
- **`SecureRandom`.** `OsSecureRandom` wraps the Python `secrets` module. It gives one-time-token and refresh secrets (`secretToken`), the quiz and event seeds (`seed`, I-14, CD-19a) and, through the domain-owned `RandomSource`, the access-code characters.
- **Domain-owned capability (I-54).** `AccessCodeIssuer.issue()` (CD-24a) needs randomness inside `domain/`. A `domain/` class may not import `services/ports/` (B-7 contract 2), so `domain/shared/` declares the one-operation Protocol `RandomSource` and `SecureRandom` extends it. CertSvc passes its `SecureRandom` to the issuer; the domain sees only `RandomSource` (DIP: the domain owns the abstraction it needs). The CD-24a signature label is updated accordingly (§5, I-54).

### 1.3 CD-25c — Unit of Work, domain-event dispatch and post-commit publication

```mermaid
classDiagram
    direction TB
    namespace domain_shared {
        class AggregateRoot {
            <<stub · CD-03c>>
        }
        class DomainEvent {
            <<stub · CD-03c>>
        }
    }
    namespace repositories {
        class UnitOfWork {
            <<interface>>
            +lock(keys: LockSet) None
            +track(aggregate: AggregateRoot) None
            +commit() None
            +rollback() None
        }
        class UnitOfWorkFactory {
            <<interface>>
            +open() UnitOfWork
        }
    }
    namespace services {
        class DomainEventDispatcher {
            <<service>>
            -maxRounds: int = 5
            +register(eventType: EventType, handler: EventHandler) None
            +dispatch(events: list~DomainEvent~, uow: UnitOfWork) list~DomainEvent~
        }
        class EventHandler {
            <<interface>>
            +handle(event: DomainEvent, uow: UnitOfWork) None
        }
        class AuditRecorder {
            <<stub · CD-23a>>
        }
        class PostCommitPublisher {
            <<service>>
            +collect(events: list~DomainEvent~) None
            +flush() None
        }
    }
    namespace services_ports {
        class EventPublisher {
            <<interface>>
            +publish(event: IntegrationEvent) None
        }
        class IntegrationEvent {
            <<value object>>
            +name: str
            +channel: PubSubChannel
            +payload: JsonObject
        }
    }
    namespace infrastructure {
        class SqlAlchemyUnitOfWork {
            <<adapter>>
            -session: AsyncSession
            -depth: int
            -highestRankHeld: int
        }
        class SqlAlchemyUnitOfWorkFactory {
            <<adapter>>
        }
        class RedisEventPublisher {
            <<adapter>>
        }
    }

    UnitOfWork <|.. SqlAlchemyUnitOfWork
    UnitOfWorkFactory <|.. SqlAlchemyUnitOfWorkFactory
    EventHandler <|.. AuditRecorder
    EventPublisher <|.. RedisEventPublisher
    SqlAlchemyUnitOfWork "0..*" --> "1" DomainEventDispatcher : dispatcher {same transaction}
    SqlAlchemyUnitOfWork "1" --> "1" PostCommitPublisher : publisher {after commit only}
    DomainEventDispatcher "1" o-- "0..*" EventHandler : handlers {registered in the composition root}
    SqlAlchemyUnitOfWork "0..1" --> "0..*" AggregateRoot : tracked {loaded or added in this transaction}
    SqlAlchemyUnitOfWorkFactory ..> SqlAlchemyUnitOfWork : «create» or join
    DomainEventDispatcher ..> DomainEvent : «use»
    PostCommitPublisher ..> IntegrationEvent : «create»
    PostCommitPublisher ..> EventPublisher : «use»

    style AggregateRoot fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style DomainEvent fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style AuditRecorder fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **One concrete Unit of Work, thirteen narrow views (B-4, I-55).** `SqlAlchemyUnitOfWork` owns one `AsyncSession` (one PostgreSQL transaction) and realizes `UnitOfWork` and all 13 narrow per-service Protocols of CD-26b – d. Each service sees only its own Protocol. An event handler receives the same instance and uses it through its own service's Protocol (for example `AuditRecorder` through `AdminUnitOfWork`), so a reaction always writes in the transaction of the action.
- **Joined transactions (I-55).** `SqlAlchemyUnitOfWorkFactory.open()` returns a new Unit of Work, or joins the one already open in the current call chain (context-local). Only the outermost `commit()` commits; inner calls only increase and decrease `depth`. This is how a downward service call (ReviewSvc → KanbanSvc) and an event handler stay inside one SDD_03 `critical` block.
- **`lock(keys: LockSet)` (I-52, I-53).** Acquires row locks in the global lock order of CD-26a, sorted by rank and then by id, with `SELECT … FOR NO KEY UPDATE`. `highestRankHeld` lets the Unit of Work reject a later lock of a lower rank (`LockOrderViolation`). Every repository `getForUpdate` goes through the same guard.
- **`track()`.** Repositories register every aggregate they load or add. `commit()` pulls their events with `pullEvents()` (CD-03c).
- **Commit sequence (index §5, B-6):**
  1. pull the pending events of every tracked aggregate;
  2. `DomainEventDispatcher.dispatch()` calls the registered handlers synchronously in the same transaction; events raised by handlers are dispatched in the next round; after 5 rounds with new events the commit fails with `EventCascadeTooDeep`;
  3. flush and commit;
  4. `PostCommitPublisher.flush()` maps the committed domain events to `IntegrationEvent`s (`card.moved`, `pr.reviewed`, `notification.created`, …) and publishes them through `EventPublisher` to Redis Pub/Sub (ADR-020). A rollback discards the collected events, so nothing uncommitted is ever published.
- **`EventPublisher` is fire-and-forget.** A lost publish loses nothing durable; clients recover through the SEQ-05 resync. It is the only Redis write that carries domain state, and it never runs inside a transaction.

### 1.4 Realization catalogue (all ports → adapters)

Every port of the backend, its home diagram and its realization. Package-specific ports are drawn with their package (P-16 – P-20); this table is the single list.

**Non-persistence ports (`services/ports/`, 15) and the Unit-of-Work ports.**

| Port | Home | Adapter (`app/infrastructure/adapters/` unless noted) | Technology |
|---|---|---|---|
| `WallClock` | CD-25a | `SystemWallClock` (`clock.py`) | Python `datetime`, UTC |
| `ObjectStore` | CD-25a | `S3ObjectStore` (`s3.py`) | `boto3`, S3 API |
| `RateLimiter` | CD-25a | `RedisRateLimiter` (`redis_rate.py`) | Redis sorted sets + Lua |
| `PresenceStore` | CD-25a | `RedisPresenceStore` (`redis_presence.py`) | Redis keys with TTL |
| `PasswordHasher` | CD-25b | `Argon2idPasswordHasher` (`argon2.py`) | Argon2id |
| `TokenIssuer` | CD-25b | `JwtTokenIssuer` (`jwt.py`) | JWT |
| `IdentityProvider` «S» | CD-25b | `OidcIdentityProvider` (`oidc.py`) | OIDC + PKCE |
| `SecureRandom` (extends `RandomSource`) | CD-25b | `OsSecureRandom` (`random.py`) | Python `secrets` |
| `EventPublisher` | CD-25c | `RedisEventPublisher` (`redis_pubsub.py`) | Redis Pub/Sub |
| `DiffEngine` | CD-14a | `DifflibDiffEngine` (`difflib_diff.py`) | Python `difflib` |
| `SandboxRunner` | CD-15b | `DockerSandboxRunner` (`docker_runner.py`) | Docker Engine API |
| `LLMProvider` | CD-17d | `GeminiProvider`, `GroqProvider` (`gemini.py`, `groq.py`) | HTTPS / JSON |
| `Mailer` | CD-22 | `SmtpMailer` (`smtp.py`) | SMTP |
| `Signer` | CD-24c | `Ed25519Signer` (`ed25519.py`) | `cryptography` |
| `LlmUsageLog` | CD-23b | `SqlAlchemyLlmUsageLog` (`app/infrastructure/repositories/admin.py`) | PostgreSQL |
| `UnitOfWork`, 13 narrow UoW Protocols | CD-25c, CD-26b – d | `SqlAlchemyUnitOfWork` (`app/infrastructure/repositories/uow.py`) | SQLAlchemy 2.x async |
| `UnitOfWorkFactory` | CD-25c | `SqlAlchemyUnitOfWorkFactory` (same module) | — |

**Persistence ports (`repositories/`) and the tables each adapter writes.** Every adapter is a `SqlAlchemy…` class in `app/infrastructure/repositories/<package>.py` with its `…Mapper`. Read ports never write.

| Pkg | Port (home) | Adapter | Writes table(s) |
|---|---|---|---|
| A | `UserRepository` (CD-10a) | `SqlAlchemyUserRepository` | `users` |
| A | `ShiftScheduleRepository` (CD-10a) | `SqlAlchemyShiftScheduleRepository` | `shift_window_versions` |
| A | `RefreshTokenRepository` (CD-10b) | `SqlAlchemyRefreshTokenRepository` | `refresh_tokens` |
| A | `OneTimeTokenRepository` (CD-10b) | `SqlAlchemyOneTimeTokenRepository` | `one_time_tokens` |
| A | `FederatedIdentityRepository` «S» (CD-10b) | `SqlAlchemyFederatedIdentityRepository` | `federated_identities` |
| A | `DataRequestRepository` (CD-10b) | `SqlAlchemyDataRequestRepository` | `data_requests` |
| B | `SimulationRepository` (CD-11a) | `SqlAlchemySimulationRepository` | `simulations` |
| B | `SimulationVersionRepository` (CD-11a) | `SqlAlchemySimulationVersionRepository` | `simulation_versions`, `version_tracks`, `version_documents`, `genesis_artifacts`, `persona_prompts`, `sprint_templates`, `ticket_templates`, `acceptance_criteria_versions`, `test_suites`, `reference_solutions`, `questions`, `answer_options`, `event_templates` |
| B | `ContentCatalog` (CD-11a, read) | `SqlAlchemyContentCatalog` | — |
| C | `EnrollmentRepository` (CD-12a) | `SqlAlchemyEnrollmentRepository` | `enrollments`, `enrollment_status_changes`, `pause_intervals`, `genesis_confirmations`, `squad_members` |
| C | `DecisionLog` (CD-12a) | `SqlAlchemyDecisionLog` | `decision_log_entries` |
| D | `TicketRepository` (CD-13a) | `SqlAlchemyTicketRepository` | `tickets`, `ticket_activities` |
| D | `SprintRepository` (CD-13c) | `SqlAlchemySprintRepository` | `sprints` |
| D | `StandupRepository` «S» (CD-13c) | `SqlAlchemyStandupRepository` | `standup_prompts`, `standup_responses` |
| D | `BoardQuery` (CD-13a, read) | `SqlAlchemyBoardQuery` | — |
| E | `CodebaseRepository` (CD-14a) | `SqlAlchemyCodebaseRepository` | `repositories`, `main_revisions` |
| E | `WorkingCopyRepository` (CD-14b) | `SqlAlchemyWorkingCopyRepository` | `working_copies`, `working_copy_files` |
| E | `PasteLog` «C» (CD-14b) | `SqlAlchemyPasteLog` | `paste_events` |
| F | `SandboxRunRepository` (CD-15a) | `SqlAlchemySandboxRunRepository` | `test_runs`, `test_run_files`, `test_case_results` |
| G | `PullRequestRepository` (CD-16a) | `SqlAlchemyPullRequestRepository` (CD-27a) | `pull_requests`, `pr_revisions`, `pr_revision_events`, `review_rounds`, `review_comments`, `comment_replies`, `comment_resolutions` |
| H | `ChannelRepository` (CD-17a) | `SqlAlchemyChannelRepository` | `channels` |
| H | `MessageRepository` (CD-17a) | `SqlAlchemyMessageRepository` | `messages`, `message_replies` |
| H | `HintCounterRepository` (CD-17a) | `SqlAlchemyHintCounterRepository` | `mentor_hint_counts` |
| H | `ToolCallLog` (CD-17c) | `SqlAlchemyToolCallLog` | `agent_tool_calls` |
| H | `GuardrailLog` (CD-17c) | `SqlAlchemyGuardrailLog` | `mentor_guardrail_events` |
| I | `JobScheduling`, `JobQueue`, `QueuePositionQuery` (CD-18a) | `SqlAlchemyJobRepository` | `jobs` |
| J | `EventInstanceRepository` (CD-19a) | `SqlAlchemyEventInstanceRepository` | `event_instances`, `event_signals` |
| K | `KnowledgeCheckRepository` (CD-20) | `SqlAlchemyKnowledgeCheckRepository` | `knowledge_checks`, `quiz_attempts`, `attempt_questions`, `attempt_answers` |
| K | `KnowledgeCheckStatusReader` (CD-20, read) | `SqlAlchemyKnowledgeCheckStatusReader` | — |
| L | `MetricInputLog` (CD-21a) | `SqlAlchemyMetricInputLog` | `metric_inputs` |
| L | `MetricSnapshotRepository` (CD-21a) | `SqlAlchemyMetricSnapshotRepository` | `metric_snapshots`, `metric_values` |
| L | `PortfolioRepository` (CD-21c) | `SqlAlchemyPortfolioRepository` | `portfolios` |
| L | `PortfolioProjectionRepository` (CD-21c) | `SqlAlchemyPortfolioProjectionRepository` | `portfolio_projections` |
| L | `PortfolioReader` (CD-21c, read) | `SqlAlchemyPortfolioReader` | — |
| M | `NotificationRepository` (CD-22) | `SqlAlchemyNotificationRepository` | `notifications` |
| M | `NotificationInbox` (CD-22, read) | `SqlAlchemyNotificationInbox` | — |
| N | `AuditLog` (CD-23a) | `SqlAlchemyAuditLog` | `audit_log_entries` |
| N | `SecurityEventLog` (CD-23a) | `SqlAlchemySecurityEventLog` | `security_events` |
| N | `TokenBudgetRepository` (CD-23b) | `SqlAlchemyTokenBudgetRepository` | `token_budgets` |
| N | `LlmUsageLog` (CD-23b, `services/ports/`) | `SqlAlchemyLlmUsageLog` | `llm_usage` |
| O | `CenterRepository` «C» (CD-24a) | `SqlAlchemyCenterRepository` | `centers`, `exam_slots` |
| O | `ExamBookingRepository` «C» (CD-24a) | `SqlAlchemyExamBookingRepository` | `exam_bookings`, `exam_access_codes` |
| O | `CodeValidationLog` «C» (CD-24a) | `SqlAlchemyCodeValidationLog` | `code_validation_attempts` |
| O | `ExamQuestionRepository` «C» (CD-24b) | `SqlAlchemyExamQuestionRepository` | `exam_questions`, `exam_answer_options` |
| O | `ExamAttemptRepository` «C» (CD-24b) | `SqlAlchemyExamAttemptRepository` | `exam_attempts`, `exam_attempt_answers`, `exam_focus_events` |
| O | `SigningKeyRepository` «C» (CD-24c) | `SqlAlchemySigningKeyRepository` | `signing_keys` |
| O | `CertificateRepository` «C» (CD-24c) | `SqlAlchemyCertificateRepository` | `certificates`, `certificate_revocations` |
| O | `CertificateReader` «C» (CD-24c, read) | `SqlAlchemyCertificateReader` | — |

Each of the 82 tables is written by exactly one adapter (scripted check, §4).

### 1.5 Implementation mapping (CD-25)

| Class | Module | Notes |
|---|---|---|
| `RandomSource` | `app/domain/shared/capabilities.py` | Standard-library `Protocol`; no import outside `domain/` |
| `WallClock`, `ObjectStore`, `RateLimiter`, `RateRule`, `RateDecision`, `PresenceStore` | `app/services/ports/{clock,object_store,rate_limit,presence}.py` | Protocols and their value types |
| `PasswordHasher`, `TokenIssuer`, `AccessClaims`, `FlowClaims` (I-87), `IdentityProvider`, `IdpClaims`, `SecureRandom` | `app/services/ports/{passwords,tokens,idp,random}.py` | `SecureRandom` extends `RandomSource`; `FlowClaims` lives with `TokenIssuer` in `tokens.py` |
| `EventPublisher`, `IntegrationEvent` | `app/services/ports/events.py` | Integration events only; domain events never leave the process |
| `UnitOfWork`, `UnitOfWorkFactory` | `app/repositories/uow.py` | With the narrow Protocols of CD-26 in `app/repositories/uow_views.py` |
| `DomainEventDispatcher`, `EventHandler`, `PostCommitPublisher` | `app/services/events/{dispatcher,publisher}.py` | Handlers in `app/services/handlers/*.py` |
| Adapters | `app/infrastructure/adapters/*.py`, `app/infrastructure/repositories/uow.py` | Constructed only in `api/deps.py` and `workers/bootstrap.py` |

### 1.6 Traceability and SOLID gate

**Traceability.** NFR-12, NFR-13, NFR-17, NFR-24, NFR-25, FR-01, FR-05, FR-07, FR-11, FR-40, FR-68, UI-39, SF-11 · ADR-005, ADR-020, ADR-022, ADR-024, ADR-031, ADR-032 · SEQ-01, SEQ-05, SEQ-08, SEQ-23, SEQ-46 · SDD_04a §17.

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-25a | One port per capability: time, blobs, rolling limits, presence | A new limit is a `RateRule` value, not a new method | Each adapter honours its port's contract | `WallClock` 1, `ObjectStore` 4, `RateLimiter` 2, `PresenceStore` 3 | Ports depend on `domain/shared/` types only; adapters appear only as realizations | **Pass** |
| CD-25b | Hashing, access tokens, federation and randomness are separate ports | A new IdP is configuration; a new hash scheme is an adapter | `SecureRandom` is substitutable for `RandomSource` | `PasswordHasher` 3, `TokenIssuer` 4 (after I-87: access and flow tokens, issued and verified with one key), `IdentityProvider` 2, `SecureRandom` 2, `RandomSource` 1 | The domain owns `RandomSource`; no `domain/` class imports `services/ports/` (I-54) | **Pass** |
| CD-25c | Transaction control, in-process dispatch and out-of-process publication are three classes | A new reaction is a new `EventHandler` plus registration | Every handler honours `EventHandler` | `UnitOfWork` 4, `UnitOfWorkFactory` 1, `EventHandler` 1, `EventPublisher` 1 | Services see Protocols only; the infrastructure realizes them and may import `services/` (outer → inner) | **Pass** |

---

## 2. Application Services, Narrow Units of Work & Lock Order (CD-26)

### 2.1 CD-26a — Lock keys, lock sets and the global lock order

```mermaid
classDiagram
    direction TB
    class UnitOfWork {
        <<stub · CD-25c>>
    }
    class InvariantViolation {
        <<stub · CD-03c>>
    }
    class LockOrder {
        <<policy>>
        +ranks: Map~AggregateType, int~
        +standard()$ LockOrder
        +rankOf(aggregate: AggregateType) int
        +check(highestHeld: int, requested: LockKey) None
    }
    class LockKey {
        <<value object>>
        +aggregate: AggregateType
        +id: EntityId
        +rank: int
        +of(aggregate: AggregateType, id: EntityId, order: LockOrder)$ LockKey
    }
    class LockSet {
        <<value object>>
        +of(keys: list~LockKey~)$ LockSet
        +union(other: LockSet) LockSet
        +ordered() list~LockKey~
    }
    class LockOrderViolation {
        +heldRank: int
        +requested: LockKey
    }

    LockSet "1" *-- "1..*" LockKey : keys {sorted by rank then id · no duplicates}
    LockKey ..> LockOrder : «use» rank
    UnitOfWork ..> LockSet : «use» lock
    UnitOfWork ..> LockOrder : «use» check
    LockOrder ..> LockOrderViolation : «create»
    InvariantViolation <|-- LockOrderViolation

    style UnitOfWork fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style InvariantViolation fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **The convention as code (I-52, ADR-033).** `LockOrder.standard()` holds the rank table of §2.6. The core chain is the team's convention **Enrollment → Sprint → Ticket → PullRequest → Codebase → Job**; the other lockable aggregates are slotted into it so that every SDD_03 transaction is monotone.
- **Acquire up front.** An entry operation computes the `LockSet` of everything it will modify (plain reads first, no locks), calls `uow.lock(set)` once, then re-validates under the locks. `LockSet.ordered()` sorts by rank, then by id, so equal-rank rows (several tickets, several jobs) are also taken in one global order.
- **Guard.** After the first lock, any `getForUpdate` or `lock()` of a lower rank than the highest rank already held raises `LockOrderViolation`. Re-locking a row already held is a no-op. In CI the guard runs on every service test, so an out-of-order code path fails a test instead of deadlocking in production.
- **Row-lock mode (I-53).** Locks are `SELECT … FOR NO KEY UPDATE`. Primary keys never change, so the weaker mode is enough, and it does not conflict with the `FOR KEY SHARE` locks PostgreSQL takes for foreign-key checks when other transactions insert child rows. Inserts therefore never wait on a locked parent, and no hidden lock edge appears outside the order.
- **Where it lives.** `app/repositories/locking.py`: pure Python, used by the Unit of Work Protocol and its adapter. `LockOrderViolation` is an `InvariantViolation` (CD-03c) and is never shown to a learner: it is a design error logged under NFR-26.

### 2.2 CD-26b — L0 and L1: ClockSvc, NotifySvc, IdentitySvc, AdminSvc

```mermaid
classDiagram
    direction TB
    class UnitOfWork {
        <<stub · CD-25c>>
    }
    class DomainEventDispatcher {
        <<stub · CD-25c>>
    }
    class NotifySvc {
        <<stub · CD-22>>
    }
    class AdminSvc {
        <<stub · CD-23b>>
    }
    class ClockSvc {
        <<service>>
        -clock: WallClock
        +businessNow(enrollmentId: EnrollmentId) BusinessInstant
        +toWall(enrollmentId: EnrollmentId, b: BusinessInstant) WallInstant
        +dueAfter(enrollmentId: EnrollmentId, d: BusinessDuration) DueTime
        +shiftState(enrollmentId: EnrollmentId) ShiftState
        +nextShiftStart(enrollmentId: EnrollmentId) WallInstant
        +pausedBusinessDays(enrollmentId: EnrollmentId, pause: PauseInterval) Decimal
        +changeShiftWindow(learnerId: UserId, window: ShiftWindow) ShiftWindowVersion [0..1]
    }
    class ClockUnitOfWork {
        <<interface>>
        +shiftSchedules: ShiftScheduleRepository
        +enrollments: EnrollmentRepository
    }
    class NotifyUnitOfWork {
        <<interface>>
        +notifications: NotificationRepository
        +users: UserRepository
        +jobs: JobScheduling
    }
    class IdentitySvc {
        <<service>>
        -hasher: PasswordHasher
        -tokens: TokenIssuer
        -idp: IdentityProvider
        -random: SecureRandom
        -limiter: RateLimiter
        -objects: ObjectStore
        +register(cmd: Registration) UserId
        +verifyEmail(secret: SecretToken) None
        +resendVerification(userId: UserId) None
        +login(cmd: Credentials, client: ClientInfo) SessionTokens
        +beginFederated(provider: IdpProvider, returnTo: str [0..1]) FederatedStart
        +loginFederated(provider: IdpProvider, code: str, state: OAuthState, flow: FlowToken, client: ClientInfo) FederatedOutcome
        +pendingLink(flow: FlowToken) PendingLinkView
        +linkFederated(flow: FlowToken, password: SecretStr, client: ClientInfo) SessionTokens
        +refresh(secret: SecretToken) SessionTokens
        +logout(secret: SecretToken) None
        +requestPasswordReset(email: Email) None
        +resetPassword(secret: SecretToken, password: SecretStr) None
        +updateProfile(userId: UserId, profile: UserProfile) None
        +learnerStatus(userId: UserId) LearnerStatus
        +requestDataExport(userId: UserId) DataRequestId
        +requestDeletion(userId: UserId) None
        +setAccountStatus(actor: ActorContext, userId: UserId, status: AccountStatus) None
        +runExport(requestId: DataRequestId) None
        +eraseAccount(userId: UserId) None
    }
    class FederatedOutcome {
        <<value object>>
        +session: SessionTokens [0..1]
        +linkToken: FlowToken [0..1]
        +returnTo: str [0..1]
    }
    class IdentityUnitOfWork {
        <<interface>>
        +users: UserRepository
        +refreshTokens: RefreshTokenRepository
        +oneTimeTokens: OneTimeTokenRepository
        +federatedIdentities: FederatedIdentityRepository
        +dataRequests: DataRequestRepository
        +jobs: JobScheduling
    }
    class AdminUnitOfWork {
        <<interface>>
        +tokenBudgets: TokenBudgetRepository
        +llmUsage: LlmUsageLog
        +auditLog: AuditLog
        +securityEvents: SecurityEventLog
        +simulations: SimulationRepository
        +versions: SimulationVersionRepository
    }

    UnitOfWork <|-- ClockUnitOfWork
    UnitOfWork <|-- NotifyUnitOfWork
    UnitOfWork <|-- IdentityUnitOfWork
    UnitOfWork <|-- AdminUnitOfWork
    ClockSvc ..> ClockUnitOfWork : «use»
    NotifySvc ..> NotifyUnitOfWork : «use»
    IdentitySvc ..> IdentityUnitOfWork : «use»
    AdminSvc ..> AdminUnitOfWork : «use»
    IdentitySvc ..> ClockSvc : «call» changeShiftWindow
    IdentitySvc ..> NotifySvc : «call» notify
    IdentitySvc ..> FederatedOutcome : «create» loginFederated
    AdminSvc ..> DomainEventDispatcher : «use» subscribes AuditRecorder

    style UnitOfWork fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style DomainEventDispatcher fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style NotifySvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style AdminSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style FederatedOutcome fill:#FFF8E1,stroke:#F9A825
```

> **Re-drawn 2026-12-21 (I-86 – I-88, confirmed):** `IdentitySvc` gains `resendVerification`, `beginFederated`, `pendingLink`, `linkFederated`; `loginFederated` changes to `(provider, code, state, flow, client) FederatedOutcome`; `FederatedOutcome` «value object» «S» added (its home): exactly one of `session` or `linkToken` is set. IdentitySvc never calls AdminSvc (both L1): the security event of a rejected callback is recorded by `AuthRouter` (I-93). mermaid-cli 11.16.0: OK.

**Walkthrough.**
- **`ClockSvc` (L0, ADR-028, ADR-030).** Builds `BusinessCalendar` (CD-12b) from the learner's shift-window versions, the enrollment's pause intervals and clock origin, and the current time from `WallClock`. Every service converts business time through it: `dueAfter()` returns the `business_due` and wall-clock `due_at` pair that `Job.schedule()` needs (CD-18a). `changeShiftWindow()` is the single path for shift changes (I-28): it locks the learner's user row (rank 20) for the 7-day rule and appends a version.
- **ClockSvc is a calculator, not a lifecycle owner.** SEQ-37 and SEQ-38 draw ClockSvc driving the pause and the resume. In code, the lifecycle belongs to EnrollSvc (L2), which owns Package C and calls ClockSvc for the business-time values. ClockSvc is L0 and may not call EnrollSvc (ADR-032 rule a). This matches the CD-18b handler catalogue (`inactivity_check` → `EnrollSvc.pause`) and the index §3.2 row `UserLoggedIn` → EnrollSvc; SDD_03 stays unchanged, as with B-3.
- **L0 reads.** ClockSvc and NotifySvc are called from every level, so they may not call any service. They read other packages' rows through repositories in their narrow Unit of Work (ADR-032 rule c): `ClockUnitOfWork.enrollments` (clock origin and pauses) and `NotifyUnitOfWork.users` (email, digest flag) are read-only by contract; neither service writes those aggregates.
- **`IdentitySvc` (L1, Package A).** Registration, verification, login with lockout, rotation and logout (SEQ-08), password reset, profile, data export and deletion (FR-11), and the account-status changes of FR-100 (each raises an auditable event, I-47). `learnerStatus()` answers EnrollSvc's eligibility read (verified, active) without exposing `UserRepository` to EnrollSvc. `runExport` and `eraseAccount` are called by the `data_export` and `account_erasure` job handlers (CD-18b).
- **`NotifySvc`, `AdminSvc`.** Operations are drawn in CD-22 and CD-23b (P-20). AdminSvc subscribes `AuditRecorder` to every `AuditableEvent` (I-47).

### 2.3 CD-26c — L2 and L3: EnrollSvc, KanbanSvc, SnapshotSvc, ChatSvc, QuizSvc

```mermaid
classDiagram
    direction TB
    class UnitOfWork {
        <<stub · CD-25c>>
    }
    class DomainEventDispatcher {
        <<stub · CD-25c>>
    }
    class EnrollSvc {
        <<service>>
        -catalog: ContentCatalog
        -identity: IdentitySvc
        +enroll(learnerId: UserId, simulationId: SimulationId, track: TrackType) EnrollmentId
        +enrollments(learnerId: UserId) list~EnrollmentCard~
        +confirmGenesisStage(enrollmentId: EnrollmentId, stage: GenesisStage) None
        +completeOnboarding(enrollmentId: EnrollmentId, window: ShiftWindow) None
        +recordActivity(enrollmentId: EnrollmentId) None
        +pause(enrollmentId: EnrollmentId, reason: PauseReason) None
        +resume(enrollmentId: EnrollmentId, trigger: ResumeTrigger) None
        +resumeByLearner(learnerId: UserId, enrollmentId: EnrollmentId) EnrollmentView
        +shiftStatus(learnerId: UserId, enrollmentId: EnrollmentId) ShiftStatusView
        +checkInactivity(enrollmentId: EnrollmentId) None
        +complete(enrollmentId: EnrollmentId) None
        +withdraw(learnerId: UserId, enrollmentId: EnrollmentId) None
    }
    class EnrollUnitOfWork {
        <<interface>>
        +enrollments: EnrollmentRepository
        +decisionLog: DecisionLog
        +jobs: JobScheduling
    }
    class KanbanSvc {
        <<service>>
        -board: BoardQuery
        -checks: KnowledgeCheckStatusReader
        -enroll: EnrollSvc
        +moveTicket(actor: Actor, ticketId: TicketId, to: KanbanColumn) TicketActivity
        +flagBlocked(learnerId: UserId, ticketId: TicketId, reason: BlockedReason, blockedBy: TicketId [0..1]) None
        +clearFlag(learnerId: UserId, ticketId: TicketId) None
        +applyReviewOutcome(ticketId: TicketId, outcome: ReviewOutcome) None
        +addBugTicket(bug: BugTicket) TicketId
        +applyEventEffects(plan: EffectPlan, eventId: EventInstanceId) TicketId
        +releaseHold(eventId: EventInstanceId) None
        +lockScope(ticketId: TicketId) LockSet
        +planSprint(enrollmentId: EnrollmentId, sprintNo: int) None
        +assignAlternativeWork(enrollmentId: EnrollmentId) None
        +progressPeer(ticketId: TicketId, from: KanbanColumn) None
        +checkDeadlines(enrollmentId: EnrollmentId) None
        +checkSprintGate(enrollmentId: EnrollmentId, sprintNo: int) SprintGateResult
        +answerStandup(learnerId: UserId, promptId: StandupPromptId, answer: StandupAnswer) None
        +sprints(learnerId: UserId, enrollmentId: EnrollmentId) list~SprintSummary~
    }
    class KanbanUnitOfWork {
        <<interface>>
        +tickets: TicketRepository
        +sprints: SprintRepository
        +standups: StandupRepository
        +decisionLog: DecisionLog
        +jobs: JobScheduling
    }
    class SnapshotSvc {
        <<service>>
        -objects: ObjectStore
        -diff: DiffEngine
        -limiter: RateLimiter
        -enroll: EnrollSvc
        +openWorkingCopy(ticketId: TicketId) WorkingCopyId
        +saveFile(cmd: SaveFile) SaveOutcome
        +requestVisibleRun(learnerId: UserId, copyId: WorkingCopyId) RunTicket
        +recordRun(runId: SandboxRunId, envelope: RunEnvelope) None
        +diffSummary(copyId: WorkingCopyId) DiffSummary
        +buildSnapshot(copyId: WorkingCopyId) PreparedRevision
        +mergeCandidate(revisionId: PrRevisionId, head: MainRevisionId) MergeCandidate
        +advanceMain(enrollmentId: EnrollmentId, manifest: SnapshotManifest, source: SourceRef) MainRevisionId
        +flagStaleCopies(enrollmentId: EnrollmentId, head: MainRevisionId) int
        +updateFromMain(copyId: WorkingCopyId) ConflictSet
    }
    class SnapshotUnitOfWork {
        <<interface>>
        +codebases: CodebaseRepository
        +workingCopies: WorkingCopyRepository
        +runs: SandboxRunRepository
        +pastes: PasteLog
        +jobs: JobScheduling
    }
    class ChatSvc {
        <<service>>
        -limiter: RateLimiter
        -presence: PresenceStore
        -enroll: EnrollSvc
        +postLearnerMessage(learnerId: UserId, cmd: PostMessage) MessageId
        +markQueued(messageId: MessageId, memberId: SquadMemberId) None
        +persistTurn(turn: TurnRecord) MessageId
        +postSystemCard(channelId: ChannelId, card: MessageCard) MessageId
        +fanOutQueued(enrollmentId: EnrollmentId) int
        +history(channelId: ChannelId, after: MessageId [0..1]) list~Message~
    }
    class ChatUnitOfWork {
        <<interface>>
        +channels: ChannelRepository
        +messages: MessageRepository
        +hintCounters: HintCounterRepository
        +toolCalls: ToolCallLog
        +guardrailLog: GuardrailLog
        +jobs: JobScheduling
    }
    class QuizSvc {
        <<service>>
        -catalog: ContentCatalog
        -random: SecureRandom
        -enroll: EnrollSvc
        +currentAttempt(learnerId: UserId, checkId: KnowledgeCheckId) AttemptView
        +answer(learnerId: UserId, attemptId: QuizAttemptId, questionId: QuestionId, optionId: OptionId) AnswerFeedback
        +startRetake(learnerId: UserId, checkId: KnowledgeCheckId) QuizAttemptId
    }
    class QuizUnitOfWork {
        <<interface>>
        +checks: KnowledgeCheckRepository
        +jobs: JobScheduling
    }

    UnitOfWork <|-- EnrollUnitOfWork
    UnitOfWork <|-- KanbanUnitOfWork
    UnitOfWork <|-- SnapshotUnitOfWork
    UnitOfWork <|-- ChatUnitOfWork
    UnitOfWork <|-- QuizUnitOfWork
    EnrollSvc ..> EnrollUnitOfWork : «use»
    KanbanSvc ..> KanbanUnitOfWork : «use»
    SnapshotSvc ..> SnapshotUnitOfWork : «use»
    ChatSvc ..> ChatUnitOfWork : «use»
    QuizSvc ..> QuizUnitOfWork : «use»
    KanbanSvc ..> EnrollSvc : «call» recordActivity · complete · advanceSprint · access
    SnapshotSvc ..> EnrollSvc : «call» recordActivity
    ChatSvc ..> EnrollSvc : «call» recordActivity
    QuizSvc ..> EnrollSvc : «call» recordActivity
    EnrollSvc ..> DomainEventDispatcher : «use» subscribes UserLoggedIn
    KanbanSvc ..> DomainEventDispatcher : «use» subscribes EnrollmentCreated · TicketDone · QuizAttemptSubmitted
    SnapshotSvc ..> DomainEventDispatcher : «use» subscribes EnrollmentCreated · MainAdvanced
    ChatSvc ..> DomainEventDispatcher : «use» subscribes EnrollmentCreated
    QuizSvc ..> DomainEventDispatcher : «use» subscribes KnowledgeCheckUnlocked

    style UnitOfWork fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style DomainEventDispatcher fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

> **Re-drawn 2026-12-21 (I-89 – I-92, confirmed):** `EnrollSvc` gains the queries `enrollments` (over `EnrollmentRepository.forLearner`) and `shiftStatus` (reads `ClockSvc.shiftState` / `nextShiftStart`, L2 → L0) and the command `resumeByLearner` (lock 40 → jobs 100; Active is a no-op); `KanbanSvc` gains the query `sprints` (over `SprintRepository.forEnrollment` and `KnowledgeCheckStatusReader`); the «call» label KanbanSvc → EnrollSvc names `advanceSprint` (I-78) and `access` (I-63, I-90). No new service edge (ADR-032). mermaid-cli 11.16.0: OK.

**Walkthrough.**
- **`EnrollSvc` (L2, Package C).** Catalog and enrollment (SEQ-13), Genesis and onboarding (SEQ-14), the activity record behind auto-pause (FR-69), pause and resume (SEQ-37, SEQ-38; business values from ClockSvc), completion and withdrawal «S». `recordActivity` is called by every L3 service on a meaningful action; it locks the enrollment row (rank 40), so callers put the enrollment first in their `LockSet` (§2.7, finding F-4).
- **`KanbanSvc` (L3, Package D).** All moves go through `KanbanStateMachine` (CD-13b) with a `TransitionContext` the service assembles (I-29). `applyReviewOutcome` serves T4 – T8 for ReviewSvc; `addBugTicket` (I-38) and `applyEventEffects` (holds, scope changes, Bug and Incident tickets; returns the Incident ticket id) serve the L4 callers. `lockScope(ticketId)` returns the ticket plus every ticket the operation may also modify (tickets blocked by it, its Bug children), so an L4 caller can lock them in order before anything else (I-56). The job-driven operations are called by the CD-18b handlers.
- **`SnapshotSvc` (L3, Packages E and F visible runs).** Working copies and autosave (SEQ-16, SEQ-22), visible runs (SEQ-23; `RateLimiter` before the transaction), and the `main` operations used by ReviewSvc and EventSvc: `buildSnapshot` writes the immutable S3 objects **before** the transaction (SEQ-26 design note), `mergeCandidate` applies `MergeCandidatePolicy`, `advanceMain` is the only way `main` moves and raises `MainAdvanced`.
- **`ChatSvc` (L3, Package H; B-3).** Stores learner messages with the watchdog job (ADR-027), marks queued messages, and persists a whole agent turn for the orchestrator in one Unit of Work: agent message, reply link, tool-call log, guardrail log, hint count, watchdog cancel (I-42). `fanOutQueued` serves the `release_queued` job (SEQ-34). It raises `LearnerMessagePosted` for EventSvc (I-40).
- **`QuizSvc` (L3, Package K).** Creates the check on `KnowledgeCheckUnlocked` (I-43), serves attempts and answers under the `KnowledgeCheck` lock (I-46), and raises `QuizAttemptSubmitted`.
- **Same-level rule.** No arrow joins two L3 services. Kanban ↔ Quiz and Snapshot ↔ Chat interactions go through domain events or read ports (`KnowledgeCheckStatusReader`), as ADR-032 requires.

### 2.4 CD-26d — L4 and L5: ReviewSvc, EventSvc, MetricsSvc, CertSvc

```mermaid
classDiagram
    direction TB
    class UnitOfWork {
        <<stub · CD-25c>>
    }
    class DomainEventDispatcher {
        <<stub · CD-25c>>
    }
    class KanbanSvc {
        <<stub · CD-26c>>
    }
    class SnapshotSvc {
        <<stub · CD-26c>>
    }
    class ChatSvc {
        <<stub · CD-26c>>
    }
    class MetricsSvc {
        <<stub · CD-21c>>
    }
    class CertSvc {
        <<stub · CD-24c>>
    }
    class ReviewSvc {
        <<service>>
        -snapshot: SnapshotSvc
        -kanban: KanbanSvc
        -catalog: ContentCatalog
        +submit(learnerId: UserId, copyId: WorkingCopyId) PrRevisionId
        +recordGate(runId: SandboxRunId, envelope: RunEnvelope) None
        +recordReview(revisionId: PrRevisionId, proposal: LlmReviewProposal [0..1]) None
        +reply(learnerId: UserId, commentId: CommentId, body: str) None
        +resolve(learnerId: UserId, commentId: CommentId) None
        +withdraw(learnerId: UserId, prId: PullRequestId) None
        +prepareQa(revisionId: PrRevisionId) None
        +recordQa(runId: SandboxRunId, envelope: RunEnvelope) None
        +revalidateOpenPrs(enrollmentId: EnrollmentId, head: MainRevisionId) None
    }
    class ReviewUnitOfWork {
        <<interface>>
        +pullRequests: PullRequestRepository
        +runs: SandboxRunRepository
        +decisionLog: DecisionLog
        +jobs: JobScheduling
    }
    class EventSvc {
        <<service>>
        -snapshot: SnapshotSvc
        -kanban: KanbanSvc
        -chat: ChatSvc
        -catalog: ContentCatalog
        -random: SecureRandom
        +scheduleEvents(enrollmentId: EnrollmentId, sprintId: SprintId) None
        +fire(eventId: EventInstanceId) FireOutcome
        +markAnnounced(eventId: EventInstanceId) None
        +recordSignal(enrollmentId: EnrollmentId, action: LearnerAction) None
        +releaseHold(eventId: EventInstanceId) None
    }
    class EventUnitOfWork {
        <<interface>>
        +events: EventInstanceRepository
        +decisionLog: DecisionLog
        +jobs: JobScheduling
    }
    class MetricsUnitOfWork {
        <<interface>>
        +inputs: MetricInputLog
        +snapshots: MetricSnapshotRepository
        +portfolios: PortfolioRepository
        +projections: PortfolioProjectionRepository
        +jobs: JobScheduling
    }
    class CertUnitOfWork {
        <<interface>>
        +centers: CenterRepository
        +bookings: ExamBookingRepository
        +codeLog: CodeValidationLog
        +questions: ExamQuestionRepository
        +attempts: ExamAttemptRepository
        +certificates: CertificateRepository
        +signingKeys: SigningKeyRepository
        +jobs: JobScheduling
    }

    UnitOfWork <|-- ReviewUnitOfWork
    UnitOfWork <|-- EventUnitOfWork
    UnitOfWork <|-- MetricsUnitOfWork
    UnitOfWork <|-- CertUnitOfWork
    ReviewSvc ..> ReviewUnitOfWork : «use»
    EventSvc ..> EventUnitOfWork : «use»
    MetricsSvc ..> MetricsUnitOfWork : «use»
    CertSvc ..> CertUnitOfWork : «use»
    ReviewSvc ..> SnapshotSvc : «call» snapshot · candidate · advanceMain
    ReviewSvc ..> KanbanSvc : «call» applyReviewOutcome · addBugTicket · lockScope
    EventSvc ..> SnapshotSvc : «call» advanceMain
    EventSvc ..> KanbanSvc : «call» applyEventEffects · releaseHold · lockScope
    EventSvc ..> ChatSvc : «call» postSystemCard
    ReviewSvc ..> DomainEventDispatcher : «use» subscribes MainAdvanced
    EventSvc ..> DomainEventDispatcher : «use» subscribes LearnerMessagePosted · TicketMoved · TicketBlocked · TicketDone
    MetricsSvc ..> DomainEventDispatcher : «use» subscribes metric-input events

    style UnitOfWork fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style DomainEventDispatcher fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style KanbanSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SnapshotSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style ChatSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style MetricsSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style CertSvc fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style CertUnitOfWork fill:#FAFAFA,stroke:#9E9E9E,stroke-dasharray:4 3
```

**Walkthrough.**
- **`ReviewSvc` (L4, Packages G and F gate/QA runs).** The whole Phase 5 pipeline (SEQ-26 – SEQ-31): submission, gate results, review rounds through the CD-16b policies (`recordReview` receives the validated `LlmReviewProposal` from the `review_round` handler, which ran the Tech Lead turn), replies and resolutions, withdrawal, QA preparation and results, and revalidation after `MainAdvanced` (I-34). It never writes tickets or `main` itself: it calls KanbanSvc and SnapshotSvc (L4 → L3).
- **`EventSvc` (L4, Package J).** Schedules a sprint's events, fires them under the CD-19b guards and applies the merged `EffectPlan` in one transaction (FR-74), records announcement and signals (I-40), and releases holds. It resolves an event in its `TicketDone` handler.
- **`MetricsSvc`, `CertSvc` (L5).** Operations are drawn in CD-21c and CD-24c (P-18, P-20). MetricsSvc subscribes to the metric-input events of the index §3.2 table; CertSvc subscribes to none (it reads the enrollment status on demand).
- **Narrow Units of Work.** No L4 or L5 Protocol exposes a repository of a lower service's aggregates. A foreign aggregate is **read** through a read port or a downward query and **locked** through `lock(LockSet)` (I-55), so ReviewSvc can hold a ticket lock without being able to save a ticket.

### 2.5 Service dependency matrix (CD-26b – d)

| Lvl | Service | Narrow UoW (writes) | Ports (`services/ports/`) | Read ports | Calls (downward) | Handlers it registers |
|---|---|---|---|---|---|---|
| L0 | ClockSvc | `ClockUnitOfWork`: shiftSchedules; enrollments (read) | `WallClock` | — | — | — |
| L0 | NotifySvc | `NotifyUnitOfWork`: notifications, jobs; users (read) | `Mailer`, `WallClock` | `NotificationInbox` | — | — |
| L1 | IdentitySvc | `IdentityUnitOfWork`: users, refreshTokens, oneTimeTokens, federatedIdentities, dataRequests, jobs | `PasswordHasher`, `TokenIssuer`, `IdentityProvider` «S», `SecureRandom`, `RateLimiter`, `ObjectStore` | — | ClockSvc, NotifySvc | — |
| L1 | AdminSvc | `AdminUnitOfWork`: tokenBudgets, llmUsage, auditLog, securityEvents, simulations, versions | — | `ContentCatalog` | ClockSvc | `AuditRecorder` ← every `AuditableEvent` |
| L2 | EnrollSvc | `EnrollUnitOfWork`: enrollments, decisionLog, jobs | — | `ContentCatalog` | IdentitySvc, ClockSvc, NotifySvc | `UserLoggedIn` → resume |
| L3 | KanbanSvc | `KanbanUnitOfWork`: tickets, sprints, standups, decisionLog, jobs | — | `BoardQuery`, `KnowledgeCheckStatusReader` | EnrollSvc, ClockSvc, NotifySvc | `EnrollmentCreated` → sprints + backlog; `TicketDone` → clear flags + gate job; `QuizAttemptSubmitted` → gate job |
| L3 | SnapshotSvc | `SnapshotUnitOfWork`: codebases, workingCopies, runs (visible), pastes, jobs | `ObjectStore`, `DiffEngine`, `RateLimiter` | `ContentCatalog`, `QueuePositionQuery` | EnrollSvc, ClockSvc, NotifySvc | `EnrollmentCreated` → codebase + r0; `MainAdvanced` → stale copies |
| L3 | ChatSvc | `ChatUnitOfWork`: channels, messages, hintCounters, toolCalls, guardrailLog, jobs | `RateLimiter`, `PresenceStore` | — | EnrollSvc, ClockSvc, NotifySvc | `EnrollmentCreated` → channels |
| L3 | QuizSvc | `QuizUnitOfWork`: checks, jobs | `SecureRandom` | `ContentCatalog` | EnrollSvc, NotifySvc | `KnowledgeCheckUnlocked` → create check |
| L4 | ReviewSvc | `ReviewUnitOfWork`: pullRequests, runs (gate, QA), decisionLog, jobs | — | `ContentCatalog` | SnapshotSvc, KanbanSvc, ClockSvc, NotifySvc | `MainAdvanced` → revalidation job |
| L4 | EventSvc | `EventUnitOfWork`: events, decisionLog, jobs | `SecureRandom` | `ContentCatalog`, `BoardQuery` | SnapshotSvc, KanbanSvc, ChatSvc, ClockSvc, NotifySvc | `LearnerMessagePosted`, `TicketMoved`, `TicketBlocked` → signals; `TicketDone` → resolution |
| L5 | MetricsSvc | `MetricsUnitOfWork`: inputs, snapshots, portfolios, projections, jobs | `ObjectStore` (avatar presign) | `KnowledgeCheckStatusReader`, `PortfolioReader` | — | `UserRegistered`, `TicketDone`, `GatePassed`, `GateFailed`, `ReviewRecorded`, `QaPassed`, `QaFailed`, `PrMerged`, `EventResolved`, `SprintClosed`, `StandupPrompted`/`Answered` «S», `EnrollmentCompleted`, `EnrollmentWithdrawn` |
| L5 | CertSvc «C» | `CertUnitOfWork`: centers, bookings, codeLog, questions, attempts, certificates, signingKeys, jobs | `Signer`, `SecureRandom` | `CertificateReader` | ClockSvc, NotifySvc | — |

All calls point to a lower level or to L0, and no row joins two services of the same level (ADR-032 rules a, b; scripted check, §4). The `agents/` tools and the `workers/` handlers call these operations from above (CD-17c, CD-18b).

### 2.6 Global lock order (I-52, ADR-033)

Ranks are spaced so a new aggregate can be slotted in without renumbering. **Bold** rows are the team's core chain.

| Rank | Lock key | Row(s) locked | Taken by |
|---|---|---|---|
| 10 | `SimulationVersion` | `simulation_versions` (draft) | AdminSvc (publish), CertSvc (exam-bank edits on a draft) |
| 20 | `User` | `users` | IdentitySvc, ClockSvc (7-day shift rule), EnrollSvc (eligibility, via `LockSet`) |
| 30 | Session aggregates: `RefreshTokenFamily`, `OneTimeToken`, `DataRequest`, `FederatedIdentity` | their rows | IdentitySvc |
| **40** | **`Enrollment`** | `enrollments` | EnrollSvc (lifecycle, `recordActivity`) |
| **50** | **`Sprint`** | `sprints` | KanbanSvc |
| **60** | **`Ticket`** (ascending id) | `tickets` | KanbanSvc; ReviewSvc and EventSvc through `lockScope` |
| **70** | **`PullRequest`** | `pull_requests` | ReviewSvc |
| **80** | **`Codebase`** | `repositories` (the `main` pointer) | SnapshotSvc |
| 82 | `WorkingCopy` | `working_copies` (file rows by conditional update) | SnapshotSvc |
| 84 | `SandboxRun` | `test_runs` | SnapshotSvc (visible), ReviewSvc (gate, QA) |
| 86 | `Message` (learner message, ascending id) | `messages` | ChatSvc |
| 87 | `MentorHintCounter` | `mentor_hint_counts` | ChatSvc |
| 88 | `EventInstance` | `event_instances` | EventSvc |
| 89 | `KnowledgeCheck` | `knowledge_checks` | QuizSvc |
| 90 | `Portfolio`, `PortfolioProjection` | `portfolios`, `portfolio_projections` | MetricsSvc |
| 91 | `TokenBudget` | `token_budgets` | AdminSvc |
| 92 | `Notification` (ascending id) | `notifications` | NotifySvc |
| 93 – 97 | `Center` → `ExamBooking` → `ExamAttempt` → `Certificate` → `SigningKey` «C» | Package O roots | CertSvc |
| **100** | **`Job`** (ascending id) | `jobs` | every service, always last |

**Not ranked.** Inserts of new rows (append-only logs, new aggregates, new child rows) take no row lock that another transaction waits for, except a unique-index wait on a duplicate key. Duplicates of `ux_job_dedupe` resolve at the Job rank (`ensurePending` is always the last write); the other unique keys (`ux_msg_client`, `ux_mi_source`, `ux_mr_seq`, …) are serialized by the row locks above or by job leases, so two transactions never insert the same key concurrently. Reads take no locks (READ COMMITTED; MetricsSvc reads in REPEATABLE READ, SEQ-44). The job claim uses `FOR UPDATE SKIP LOCKED` and never waits (SEQ-01).

### 2.7 Lock-order verification over the SDD_03 `critical` blocks

Method: for every transaction of the 28 Core diagrams, the rows each step modifies are mapped to their lock key, in the order the diagram draws the writes ("as drawn"), and in the order the CD-26 operation acquires them ("as acquired": one `LockSet` at the start, then the writes). A transaction is monotone when its ranks never decrease. SEQ-02, SEQ-05, SEQ-13, SEQ-16, SEQ-17, SEQ-19, SEQ-23, SEQ-26 – SEQ-28, SEQ-30, SEQ-31, SEQ-32, SEQ-34, SEQ-35, SEQ-37, SEQ-38, SEQ-40, SEQ-43, SEQ-44 and SEQ-46 were checked against their full diagram text. SEQ-08, SEQ-14, SEQ-22 and SEQ-42 were checked against their locked walkthroughs and excerpts, because their full text was not re-read in this session. SEQ-25 is an overview with no transaction of its own.

| # | SEQ · transaction | Entry operation | As drawn (ranks) | As acquired (ranks) | Monotone |
|---|---|---|---|---|---|
| 1 | SEQ-01 claim | `JobQueue.claimDue` | Job (`SKIP LOCKED`) | 100 | ✓ |
| 2 | SEQ-01 handler | any handler | domain rows → job done | handler's set → 100 | ✓ |
| 3 | SEQ-02 result, visible run | `SnapshotSvc.recordRun` | run → working copy → job | 82 → 84 → 100 | ✓ (reordered) |
| 4 | SEQ-03 persist turn | `ChatSvc.persistTurn` | tool writes → message → job | (tool ranks ≤ 70) → 86 → 87 → 100 | ✓ |
| 5 | SEQ-05 rejected subscription | `AdminSvc.recordSecurityEvent` | insert only | — | ✓ |
| 6 | SEQ-08 login (+ resume) | `IdentitySvc.login` | family insert → enrollment (resume) → jobs | 20 → 40 → 100 | ✓ |
| 7 | SEQ-08 rotate / reuse | `IdentitySvc.refresh` | family | 30 | ✓ |
| 8 | SEQ-13 enrollment | `EnrollSvc.enroll` | user → inserts (enrollment, codebase, sprints, tickets, channels) | 20 | ✓ |
| 9 | SEQ-14 onboarding | `EnrollSvc.completeOnboarding` | enrollment → shift version (user) → jobs | 20 → 40 → 100 | ✓ (F-8) |
| 10 | SEQ-16 pull (T2) | `KanbanSvc.moveTicket` | ticket → working copy → activity (enrollment) | 40 → 60 → 82 → 88 → 100 | ✓ (F-4) |
| 11 | SEQ-16 return (T3) | `KanbanSvc.moveTicket` | ticket → activity (enrollment) | 40 → 60 → 88 | ✓ (F-4) |
| 12 | SEQ-17 flag | `KanbanSvc.flagBlocked` | ticket → activity (enrollment) → job | 40 → 60 → 88 → 100 | ✓ (F-4) |
| 13 | SEQ-17 alternative work | `KanbanSvc.assignAlternativeWork` | ticket (T1) → job | 60 → 100 | ✓ |
| 14 | SEQ-19 progression | `KanbanSvc.progressPeer` | peer ticket → dependent tickets → notification → job | 60 (ascending ids) → 100 | ✓ (F-6) |
| 15 | SEQ-22 autosave | `SnapshotSvc.saveFile` | file row → activity (enrollment) | 40 → 82 | ✓ (F-4) |
| 16 | SEQ-23 enqueue | `SnapshotSvc.requestVisibleRun` | run insert → job → activity (enrollment) | 40 → 82 → 100 | ✓ (F-4) |
| 17 | SEQ-26 submission | `ReviewSvc.submit` | ticket, PR → T4 → job → activity (enrollment) | 40 → 60 → 70 → 82 → 100 | ✓ (F-4) |
| 18 | SEQ-26 gate result | `ReviewSvc.recordGate` | run → revision → T5 (ticket) | 60 → 70 → 84 → 100 | ✓ (F-2) |
| 19 | SEQ-27 round 1 | `ReviewSvc.recordReview` | PR (load) → round → T5/T6 (ticket) → job | 60 → 70 → 100 | ✓ (F-2) |
| 20 | SEQ-28 reply / resolve | `ReviewSvc.reply`, `resolve` | PR | 70 | ✓ |
| 21 | SEQ-28 carry-forward | `ReviewSvc.recordGate` | revision → T6 → job | 60 → 70 → 100 | ✓ (F-2) |
| 22 | SEQ-28 round 2 – 3 | `ReviewSvc.recordReview` | round → T5/T6 → job | 60 → 70 → 100 | ✓ (F-2) |
| 23 | SEQ-28 gate-only | `ReviewSvc.recordGate` | round → T5/T6 → job | 60 → 70 → 100 | ✓ (F-2) |
| 24 | SEQ-30 QA result | `ReviewSvc.recordQa` | PR → ticket → `main` → T7 → dependents, Bugs → working copy → jobs | 60 (ticket, dependents, Bugs) → 70 → 80 → 82 → 84 → 88 → 100 | ✓ (F-1, F-6) |
| 25 | SEQ-31 revalidation gate | `ReviewSvc.revalidateOpenPrs` | stale copies → run inserts → jobs | 82 (ascending) → 100 | ✓ |
| 26 | SEQ-31 needs update | `ReviewSvc.recordGate` (revalidation) | jobs → revision → T5/T8 | 60 → 70 → 100 | ✓ (reordered) |
| 27 | SEQ-32 message | `ChatSvc.postLearnerMessage` | message → activity (enrollment) → job | 40 → 88 → 100 | ✓ (F-4) |
| 28 | SEQ-32 persist turn | `ChatSvc.persistTurn` | message → watchdog cancel | 86 → 100 | ✓ |
| 29 | SEQ-34 fan-out | `ChatSvc.fanOutQueued` | job inserts → job done | 100 | ✓ |
| 30 | SEQ-34 release | `ChatSvc.persistTurn` | message → queued messages → notification → job | 86 (ascending) → 100 | ✓ |
| 31 | SEQ-35 persist | `ChatSvc.persistTurn` | message → hint counter | 86 → 87 → 100 | ✓ |
| 32 | SEQ-37 pause | `EnrollSvc.pause` | enrollment → jobs | 40 → 100 (ascending) | ✓ |
| 33 | SEQ-38 resume | `EnrollSvc.resume` | enrollment → jobs | 40 → 100 (ascending) | ✓ |
| 34 | SEQ-40 skip / defer | `EventSvc.fire` | enrollment → event → job | 40 → 88 → 100 | ✓ |
| 35 | SEQ-40 application | `EventSvc.fire` | enrollment → `main` → tickets → event → jobs | 40 → 60 (targets, ascending) → 80 → 88 → 100 | ✓ (F-3) |
| 36 | SEQ-40 announce | `EventSvc.markAnnounced` | message insert → event | 88 → 100 | ✓ |
| 37 | SEQ-40 signal (API) | `EventSvc.recordSignal` | event | 88 | ✓ |
| 38 | SEQ-40 resolution | `TicketDone` handler in row 24 | event → jobs | inside row 24 | ✓ |
| 39 | SEQ-42 unlock | `KanbanSvc.checkSprintGate` | enrollment → check insert → job | 40 → 100 | ✓ |
| 40 | SEQ-42 answer / submit | `QuizSvc.answer` | attempt (check) → activity (enrollment) | 40 → 89 → 100 | ✓ (F-4) |
| 41 | SEQ-43 gate | `KanbanSvc.checkSprintGate` | enrollment → sprint → tickets → events, jobs | 40 → 50 → 60 (ascending) → 100 | ✓ |
| 42 | SEQ-44 projection | `MetricsSvc.recompute` | snapshot insert → projection → job | 90 → 100 | ✓ |
| 43 | SEQ-46 public read | `MetricsSvc.publicPortfolio` | read only | — | ✓ |

**Findings.** Each finding is a place where the order **as drawn** in a locked SDD_03 diagram would be non-monotone. In every case the diagram's steps stay valid, because a `critical` block shows the writes of one transaction, not the order in which its locks are taken; the CD-26 operation acquires its `LockSet` first. SDD_03 stays unchanged (as with B-3).

| # | Where | As drawn | Risk | Resolution in CD-26 |
|---|---|---|---|---|
| F-1 | SEQ-30 step 8 | "Lock PR, ticket and the repository's main pointer" lists PR before ticket | QA result (PR → ticket) against a review round on the same PR (ticket → PR) | `recordQa` locks `lockScope(ticket)` → PR → codebase |
| F-2 | SEQ-26 (gate), SEQ-27, SEQ-28, SEQ-31 | ReviewSvc loads or changes the PR, then KanbanSvc moves the ticket | PR → ticket against SEQ-26 submission (ticket → PR) | Read the PR without a lock, then lock ticket → PR, re-check, write |
| F-3 | SEQ-40 steps 11 – 15 | `main` patch written before the ticket effects | **Real deadlock:** a scope adjustment on ticket T (enrollment → `main` → T) against T's QA merge (T → PR → `main`) | `fire` locks the plan's target tickets (ascending) before the codebase; the plan is computed purely before the transaction |
| F-4 | SEQ-16, 17, 22, 23, 26, 32, 42 | "Record learner activity" updates the enrollment row last | Ticket → enrollment against SEQ-43 (enrollment → sprint → ticket) for a carried-over ticket | Operations that record activity put the enrollment first in their `LockSet` |
| F-5 | All inserts of child rows | Implicit `FOR KEY SHARE` on the parent row from the FK check | A parent locked `FOR UPDATE` blocks inserts, creating edges outside the order | Row locks are `FOR NO KEY UPDATE` (I-53), which never conflicts with `FOR KEY SHARE` |
| F-6 | SEQ-19, SEQ-30 | Dependent tickets (blocked-by, Bug children) changed after the main ticket and after PR / `main` | Two tickets locked in different orders by two transactions | `KanbanSvc.lockScope()` returns the full ticket set; equal-rank keys are taken by ascending id (I-56) |
| F-7 | SEQ-31, SEQ-37, SEQ-38 | Many job rows updated in one statement | Two multi-row updates locking jobs in different physical orders | Multi-row job changes lock with `ORDER BY id` (ascending within the rank) |
| F-8 | SEQ-14 | Enrollment activated, then the first shift version appended | The 7-day rule's serialization point (user row) taken after the enrollment | `completeOnboarding` locks user (20) → enrollment (40) |

**Result.** With the CD-26 acquisition order, all 43 transactions of the 28 Core diagrams are monotone in the global order (scripted check, §4). Because every transaction takes its row locks in ascending (rank, id) order, a wait can only point from a lower key to a higher key, so no wait-for cycle, and therefore no deadlock between these transactions, can form.

**Outside the guarantee.** Two cases are bounded instead of excluded:
- **Account erasure** (SDD_04a §17): `DELETE FROM users` locks child rows in cascade order. The `account_erasure` job first revokes the user's sessions and cancels the user's pending jobs, so no learner action or job runs concurrently.
- **Unforeseen code paths.** PostgreSQL detects any remaining deadlock within `deadlock_timeout` and aborts one transaction. A job is retried by ADR-023; an API call returns a retryable error from the error catalog (NFR-22). The `LockOrderViolation` guard in CI makes such a path a failing test first.

### 2.8 Implementation mapping (CD-26)

| Class | Module |
|---|---|
| `LockOrder`, `LockKey`, `LockSet`, `LockOrderViolation` | `app/repositories/locking.py` |
| 13 narrow UoW Protocols | `app/repositories/uow_views.py` |
| `ClockSvc`, `IdentitySvc`, `EnrollSvc`, `KanbanSvc`, `SnapshotSvc`, `ChatSvc`, `QuizSvc`, `ReviewSvc`, `EventSvc` | `app/services/{clock,identity,enroll,kanban,snapshot,chat,quiz,review,events}.py` |
| Event handlers registered by each service | `app/services/handlers/<service>.py`, registered in `api/deps.py` and `workers/bootstrap.py` |

Every service receives its `UnitOfWorkFactory`, ports and lower services through its constructor (dependency injection in the two composition roots; no singletons).

### 2.9 Traceability and SOLID gate

**Traceability.** FR-01 – FR-11, FR-13 – FR-31, FR-34 – FR-50, FR-51 – FR-70, FR-71 – FR-81, FR-100, NFR-08, NFR-17, NFR-18, NFR-22, NFR-24 – NFR-26 · ADR-012, ADR-020, ADR-023, ADR-027, ADR-028, ADR-031, ADR-032 · all 28 SDD_03 Core diagrams (§2.7) · index §3.2 (event handlers) · I-27 – I-29, I-34, I-38, I-40, I-42, I-43, I-47.

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-26a | Ranking, key identity, set ordering and the violation are separate | A new lockable aggregate is one rank entry | `LockOrderViolation` is a proper `InvariantViolation` | `LockSet` 3 public operations | Pure Python; no SQL in the policy | **Pass** |
| CD-26b | One use-case family per service: business time, notification, identity, administration | New identity flows are new operations on the Package A aggregates; reactions are handlers | All four UoW Protocols are substitutable for `UnitOfWork` | Each service sees only its narrow UoW (2 – 6 repositories) | Services depend on Protocols and lower services only | **Pass** |
| CD-26c | Each L2/L3 service owns one package (Snapshot: E plus visible runs) | Reactions are registered handlers, not branches in other services | Five UoW Protocols substitutable for `UnitOfWork` | Narrow UoWs (2 – 6 members); foreign data through read ports | No arrow between same-level services; only downward calls | **Pass** |
| CD-26d | Review pipeline, event engine, metrics and certification are separate services | A new review rule or effect kind changes a policy or strategy, not the service | Four UoW Protocols substitutable | Foreign aggregates locked through `LockSet`, never exposed as repositories | Downward calls only; L5 calls no service except L0 | **Pass** |

`IdentitySvc` and `KanbanSvc` have more than 10 operations each. Each is the single application boundary of one package with one lifecycle (accounts; the board), and the operations change together; ISP applies to their callers, which see them through narrow uses (job handlers and tools call one operation each).

---

## 3. Persistence Exemplar: `PullRequest` (CD-27, implementation level)

### 3.1 CD-27a — Domain aggregate ↔ repository adapter ↔ mapper

```mermaid
classDiagram
    direction LR
    namespace domain_review {
        class PullRequest {
            <<stub · CD-16a>>
        }
        class PrRevision {
            <<stub · CD-16a>>
        }
        class RevisionEvent {
            <<stub · CD-16a>>
        }
        class ReviewRound {
            <<stub · CD-16a>>
        }
        class ReviewComment {
            <<stub · CD-16a>>
        }
        class CommentReply {
            <<stub · CD-16a>>
        }
        class CommentResolution {
            <<stub · CD-16a>>
        }
    }
    namespace repositories {
        class PullRequestRepository {
            <<stub · CD-16a>>
        }
    }
    namespace infrastructure_repositories {
        class SqlAlchemyUnitOfWork {
            <<stub · CD-25c>>
        }
        class SqlAlchemyPullRequestRepository {
            <<adapter>>
            -session: AsyncSession
            +get(id: PullRequestId) PullRequest
            +getForUpdate(id: PullRequestId) PullRequest
            +forTicket(ticketId: TicketId) PullRequest [0..1]
            +openFor(enrollmentId: EnrollmentId) list~PullRequest~
            +add(pr: PullRequest) None
            +save(pr: PullRequest) None
            -loadRows(ids: list~PullRequestId~, lock: bool) list~PullRequestRows~
        }
        class PullRequestMapper {
            <<mapper>>
            +toDomain(rows: PullRequestRows) PullRequest
            +toRows(pr: PullRequest, loaded: LoadedPullRequest [0..1]) PullRequestRows
            +loadedState(rows: PullRequestRows) LoadedPullRequest
        }
        class PullRequestRows {
            <<value object>>
            +root: PullRequestRow
            +revisions: list~PrRevisionRow~
            +events: list~PrRevisionEventRow~
            +rounds: list~ReviewRoundRow~
            +comments: list~ReviewCommentRow~
            +replies: list~CommentReplyRow~
            +resolutions: list~CommentResolutionRow~
        }
        class LoadedPullRequest {
            <<value object>>
            +id: PullRequestId
            +revisionCount: int
            +eventCounts: Map~PrRevisionId, int~
            +roundCount: int
            +commentIds: frozenset~CommentId~
            +replyCounts: Map~CommentId, int~
            +resolved: frozenset~CommentId~
        }
    }

    PullRequestRepository <|.. SqlAlchemyPullRequestRepository
    SqlAlchemyPullRequestRepository "0..*" --> "1" SqlAlchemyUnitOfWork : uow {shared session · lock guard · track}
    SqlAlchemyPullRequestRepository "1" --> "1" PullRequestMapper : mapper
    SqlAlchemyPullRequestRepository "1" *-- "0..*" LoadedPullRequest : loaded {identity map · one per PR in this transaction}
    SqlAlchemyPullRequestRepository ..> PullRequestRows : «create» load
    PullRequestMapper ..> PullRequestRows : «use»
    PullRequestMapper ..> LoadedPullRequest : «create»
    PullRequestMapper ..> PullRequest : «create» toDomain
    PullRequestMapper ..> PrRevision : «create»
    PullRequestMapper ..> RevisionEvent : «create»
    PullRequestMapper ..> ReviewRound : «create»
    PullRequestMapper ..> ReviewComment : «create»
    PullRequestMapper ..> CommentReply : «create»
    PullRequestMapper ..> CommentResolution : «create»

    style PullRequest fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style PrRevision fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style RevisionEvent fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style ReviewRound fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style ReviewComment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style CommentReply fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style CommentResolution fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style PullRequestRepository fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style SqlAlchemyUnitOfWork fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Three worlds, one direction.** The pure `PullRequest` aggregate and its six append-only parts (CD-16a) import nothing from SQLAlchemy. `PullRequestRepository` (a `repositories/` Protocol) speaks only domain types. `SqlAlchemyPullRequestRepository` and `PullRequestMapper` in `infrastructure/repositories/review.py` are the only classes that see both the domain and the ORM rows of CD-27b (ADR-031). This is the pattern every one of the 82 tables follows (realization catalogue, §1.4).
- **Load (`get`, `getForUpdate`, `forTicket`, `openFor`).** `loadRows` reads the root rows (with `FOR NO KEY UPDATE` and the lock-order guard when `lock = true`, rank 70), then the six child tables in one query each with `IN (…)` over the loaded ids, ordered by `revision_no`, event id (`ix_pre_revision`), `round_no`, comment id, reply `created_at`. Seven queries for any number of PRs: no N + 1 (`openFor` uses `ix_pr_enrollment_open`). `toDomain` builds the aggregate; the repository stores `loadedState()` in its identity map and registers the aggregate with `uow.track()`.
- **Save.** `toRows(pr, loaded)` returns the root row with its four mutable columns (`status`, `current_revision_no`, `llm_rounds_used`, `merged_at`) and only the child rows that did not exist at load time. The parts are append-only and ordered, so "new" is decided by counting: revisions beyond `revisionCount`, events beyond `eventCounts[revision]`, rounds beyond `roundCount`, comments not in `commentIds`, replies beyond `replyCounts[comment]`, resolutions not in `resolved`. The adapter issues one `UPDATE pull_requests … WHERE id = :id` and the inserts in foreign-key order: revisions → rounds → comments → replies → resolutions → events. It never issues `UPDATE` or `DELETE` on a child row; the append-only triggers are the backstop (SDD_04a E-8).
- **`add`.** A new PR is all rows: root, revision 1 and its first event.
- **Ids.** Domain ids (`PullRequestId`, `PrRevisionId`, `ReviewRoundId`, `CommentId`) are UUIDs created in the domain, so the mapper can insert parents and children in one flush. `RevisionEvent` uses the `bigint` identity of `pr_revision_events`; `CommentReply` gets a UUID from the mapper (nothing references it).
- **Events.** `PullRequest` records `PrSubmitted`, `GatePassed`, `ReviewRecorded`, `QaPassed`, `PrMerged`, … (CD-16a §3.4). The Unit of Work pulls and dispatches them at commit (CD-25c); the repository never publishes anything.

### 3.2 CD-27b — The 7 SQLAlchemy row classes (`infrastructure/orm/`)

```mermaid
classDiagram
    direction TB
    class PullRequestRows {
        <<stub · CD-27a>>
    }
    class OrmBase {
        <<abstract · orm row>>
        +metadata: MetaData
    }
    class PullRequestRow {
        <<orm row>>
        +id: uuid PK
        +ticket_id: uuid FK UK
        +enrollment_id: uuid FK
        +status: pr_status
        +current_revision_no: integer
        +llm_rounds_used: smallint
        +created_at: timestamptz
        +merged_at: timestamptz NULL
    }
    class PrRevisionRow {
        <<orm row>>
        +id: uuid PK
        +pull_request_id: uuid FK
        +revision_no: integer
        +previous_revision_id: uuid FK NULL
        +base_revision_id: uuid FK DEFERRABLE
        +snapshot_manifest: jsonb
        +submitted_state_version: integer
        +unified_diff: text
        +incremental_diff: text NULL
        +files_changed: smallint
        +lines_added: integer
        +lines_removed: integer
        +rebase_only: boolean
        +submitted_at: timestamptz
    }
    class PrRevisionEventRow {
        <<orm row>>
        +id: bigint IDENTITY PK
        +pr_revision_id: uuid FK
        +kind: revision_event_kind
        +test_run_id: uuid FK NULL
        +review_round_id: uuid FK NULL
        +detail: jsonb
        +occurred_at: timestamptz
        +occurred_b: bigint
    }
    class ReviewRoundRow {
        <<orm row>>
        +id: uuid PK
        +pull_request_id: uuid FK
        +pr_revision_id: uuid FK UK
        +round_no: smallint
        +kind: round_kind
        +proposed_verdict: verdict NULL
        +recorded_verdict: verdict
        +verdict_rule: text NULL
        +reviewed_at: timestamptz
        +reviewed_b: bigint
    }
    class ReviewCommentRow {
        <<orm row>>
        +id: uuid PK
        +review_round_id: uuid FK
        +pull_request_id: uuid FK
        +file_path: text
        +line: integer
        +severity: severity
        +proposed_severity: severity
        +/downgraded: boolean GENERATED
        +body: text
        +created_at: timestamptz
    }
    class CommentReplyRow {
        <<orm row>>
        +id: uuid PK
        +comment_id: uuid FK
        +author: actor_kind
        +author_member_id: uuid FK NULL
        +body: text
        +created_at: timestamptz
    }
    class CommentResolutionRow {
        <<orm row>>
        +comment_id: uuid PK FK
        +resolved_at: timestamptz
    }

    OrmBase <|-- PullRequestRow
    OrmBase <|-- PrRevisionRow
    OrmBase <|-- PrRevisionEventRow
    OrmBase <|-- ReviewRoundRow
    OrmBase <|-- ReviewCommentRow
    OrmBase <|-- CommentReplyRow
    OrmBase <|-- CommentResolutionRow
    PullRequestRow "1" *-- "1..*" PrRevisionRow : pull_request_id {ON DELETE CASCADE · ux_prr_number}
    PrRevisionRow "0..1" --> "0..1" PrRevisionRow : previous_revision_id {NULL only for revision 1}
    PrRevisionRow "1" *-- "0..*" PrRevisionEventRow : pr_revision_id {ON DELETE CASCADE · ix_pre_revision}
    PullRequestRow "1" *-- "0..*" ReviewRoundRow : pull_request_id {ON DELETE CASCADE · ux_rr_number}
    ReviewRoundRow "0..1" --> "1" PrRevisionRow : pr_revision_id {UNIQUE}
    PrRevisionEventRow "0..*" --> "0..1" ReviewRoundRow : review_round_id
    ReviewRoundRow "1" *-- "0..*" ReviewCommentRow : review_round_id {ON DELETE CASCADE · ix_rc_round}
    ReviewCommentRow "0..*" --> "1" PullRequestRow : pull_request_id {denormalized · ix_rc_pr_blocking}
    ReviewCommentRow "1" *-- "0..*" CommentReplyRow : comment_id {ON DELETE CASCADE · ix_cr_comment}
    ReviewCommentRow "1" *-- "0..1" CommentResolutionRow : comment_id {PK = FK}
    PullRequestRows ..> PullRequestRow : «use» root and children

    style PullRequestRows fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Rows are tables, nothing more.** Each `*Row` is a SQLAlchemy 2.x declarative class (`Mapped[...]`, `mapped_column(...)`) in `app/infrastructure/orm/review.py`, matching `SDD_04a_schema.sql` column for column: types, `NULL`, keys, the `pr_status`, `revision_event_kind`, `round_kind`, `verdict`, `severity` and `actor_kind` enum types (mapped from the domain `StrEnum`s, CD-03 §5), and the constraints `ck_pr_rounds`, `ck_pr_merged`, `ck_prr_previous`, `ck_prr_rebase`, `ck_rr_kind`, `ck_rc_line`, `ck_cr_author`. Rows have no methods and no business logic (ADR-031).
- **Relationships.** The row model mirrors the foreign keys only. The composition diamonds are the `NOT NULL` + `ON DELETE CASCADE` keys (index §8). `relationship()` objects are declared `lazy="raise"`, so an accidental lazy load fails a test instead of issuing a hidden query; the repository loads children explicitly (CD-27a).
- **Generated column.** `/downgraded` is `Computed("severity <> proposed_severity", persisted=True)`; the mapper never writes it and reads it into `ReviewComment./downgraded`.
- **Foreign tables.** `ticket_id`, `enrollment_id`, `base_revision_id`, `test_run_id` and `author_member_id` point to `tickets`, `enrollments`, `main_revisions`, `test_runs` and `squad_members`, whose rows belong to other packages and are not drawn. `base_revision_id` is `DEFERRABLE INITIALLY DEFERRED` (SDD_04a rev. 2).
- **`OrmBase`.** The single `DeclarativeBase` with the naming convention that gives the `ck_` / `fk_` / `ix_` / `ux_` names of SDD_04a; Alembic autogenerate compares against it, so the DDL and the ORM cannot drift silently.

### 3.3 Field-level translation (ADR-031)

| Domain (CD-16a) | Row column(s) (CD-27b) | Conversion in `PullRequestMapper` |
|---|---|---|
| `PullRequest.id`, `ticketId`, `enrollmentId` | `pull_requests.id`, `ticket_id`, `enrollment_id` | UUID ↔ typed ids (`PullRequestId`, `TicketId`, `EnrollmentId`) |
| `PullRequest.status`, `currentRevisionNo`, `llmRoundsUsed` | `status`, `current_revision_no`, `llm_rounds_used` | `PrStatus` ↔ `pr_status`; int ↔ integer / smallint |
| `PullRequest.createdAt`, `mergedAt` | `created_at`, `merged_at` | `WallInstant` ↔ `timestamptz` (UTC) |
| `PrRevision.revisionNo`, `previousRevisionId`, `baseRevisionId` | `pr_revisions.revision_no`, `previous_revision_id`, `base_revision_id` | typed ids; `baseRevisionId` → `MainRevisionId` |
| `PrRevision.snapshot` | `snapshot_manifest` | `jsonb` ↔ `SnapshotManifest` (path → `BlobRef`) |
| `PrRevision.unifiedDiff` | `unified_diff`, `files_changed`, `lines_added`, `lines_removed` | four columns ↔ one `UnifiedDiff` value |
| `PrRevision.incrementalDiff` | `incremental_diff` | text ↔ `UnifiedDiff [0..1]` (counts parsed from the text) |
| `PrRevision.submittedStateVersion`, `rebaseOnly`, `submittedAt` | `submitted_state_version`, `rebase_only`, `submitted_at` | `StateVersion` ↔ integer; bool; `WallInstant` |
| `RevisionEvent.kind`, `testRunId`, `reviewRoundId`, `detail` | `pr_revision_events.kind`, `test_run_id`, `review_round_id`, `detail` | `RevisionEventKind`; `SandboxRunId`, `ReviewRoundId`; `jsonb` ↔ `EventDetail` |
| `RevisionEvent.occurredAt`, `occurredB` | `occurred_at`, `occurred_b` | `WallInstant`; `bigint` ↔ `BusinessInstant` (ADR-028) |
| `ReviewRound.roundNo`, `kind`, `proposedVerdict`, `recordedVerdict`, `verdictRule` | `review_rounds.round_no`, `kind`, `proposed_verdict`, `recorded_verdict`, `verdict_rule` | `RoundKind`, `Verdict` enums; `prRevisionId` from `pr_revision_id` |
| `ReviewRound.reviewedAt`, `reviewedB` | `reviewed_at`, `reviewed_b` | `WallInstant`, `BusinessInstant` |
| `ReviewComment.filePath`, `line`, `severity`, `proposedSeverity`, `body`, `createdAt` | `review_comments.file_path`, `line`, `severity`, `proposed_severity`, `body`, `created_at` | `FilePath`; `Severity` enum; `pull_request_id` filled from the aggregate root |
| `ReviewComment./downgraded` | `downgraded` (generated) | read only |
| `CommentReply.author`, `authorMemberId`, `body`, `createdAt` | `comment_replies.author`, `author_member_id`, `body`, `created_at` | `ActorKind`; `SquadMemberId [0..1]` |
| `CommentResolution.resolvedAt` | `comment_resolutions.resolved_at` (key `comment_id`) | `WallInstant` |

### 3.4 Implementation mapping, traceability and SOLID gate (CD-27)

| Class | Module |
|---|---|
| `SqlAlchemyPullRequestRepository`, `PullRequestMapper`, `PullRequestRows`, `LoadedPullRequest` | `app/infrastructure/repositories/review.py` |
| `OrmBase` | `app/infrastructure/orm/base.py` |
| `PullRequestRow`, `PrRevisionRow`, `PrRevisionEventRow`, `ReviewRoundRow`, `ReviewCommentRow`, `CommentReplyRow`, `CommentResolutionRow` | `app/infrastructure/orm/review.py` |

**Traceability.** ADR-005, ADR-019, ADR-024 – ADR-026, ADR-031 · FR-43 – FR-50, NFR-19, NFR-24, NFR-25 · ERD-06 (`pull_requests`, `pr_revisions`, `pr_revision_events`, `review_rounds`, `review_comments`, `comment_replies`, `comment_resolutions`) · SDD_04a E-2, E-6, E-8 · SEQ-26 – SEQ-31.

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-27a | Querying (adapter), translation (mapper), row bundling and load state are four classes | A new append-only part is one row type, one list in `PullRequestRows` and one count in `LoadedPullRequest` | The adapter honours `PullRequestRepository` exactly; no operation is unsupported | `PullRequestRepository` (6, accepted in CD-16a) unchanged | The domain imports nothing from here; only the adapter knows SQLAlchemy | **Pass** |
| CD-27b | Rows only map columns; no behaviour | New columns arrive by Alembic migration and one mapper line | Every row is a plain `OrmBase` subclass | N/A (no interfaces) | Rows depend on SQLAlchemy only; nothing in `domain/` or `services/` imports them | **Pass** |

---

## 4. Batch 8 Validation

The checks were re-implemented from the rules in index §10 and C-1 – C-13 (`extract.py`, `check.py`, `coverage.py`, `gates.py`, kept with the team's tooling). The checker was first run against a deliberately broken diagram and reported every seeded multiplicity, role, composition, generalization and stereotype violation (6 of 6) and the unresolved stub.

| Check | Result |
|---|---|
| mermaid-cli 11.16.0 render: CD-25a – c, CD-26a – d, CD-27a/b | **9 / 9 OK** |
| Associations, aggregations and compositions with two valid multiplicities and a role name (C-3) | 18 / 18 (9 associations, 8 compositions, 1 aggregation) |
| Generalizations, realizations and dependencies with no multiplicity (C-13); every dependency stereotyped | 22 + 13 + 60 / 95 |
| Compositions with whole `1` and a part that is not an aggregate root or stub (C-9) | 8 / 8 |
| Every relationship line parsed; every endpoint declared | 113 / 113 |
| One home per class (C-1) | 69 classes in Batch 8; **430** across CD-03c and Batches 2 – 8, 0 duplicates |
| Stub labels point to the class's real home diagram | 31 / 31; the forward references in locked diagrams resolve: `ChatSvc «stub · CD-26»` (CD-17b) → CD-26c, `UnitOfWork «stub · CD-25»` (CD-18b) → CD-25c, `ObjectStore «stub · CD-25»` (CD-14a) → CD-25a |
| SQL types only in CD-27 (C-11) | 0 outside CD-27 |
| Classes per panel (C-1, about 15) | 6 – 13 |
| Interfaces with more than 4 operations (§7.1 I) | 0 new; the accepted exceptions (`JobScheduling`, `UserRepository`, `TicketRepository`, `MessageRepository`, `EventInstanceRepository`, `PullRequestRepository`, …) are unchanged |
| ERD coverage, package level: SQL-table column of the CD-10 – CD-24 mapping tables vs `CREATE TABLE` of `SDD_04a_schema.sql` | **82 / 82**, each table in exactly one package (21 + 11 + 15 + 8 + 9 + 18), 0 missing, 0 unknown |
| ERD coverage, adapter level: realization catalogue §1.4 vs the schema | **82 / 82** tables written by exactly one of 48 persistence adapters, 0 missing, 0 duplicates |
| CD-27b row classes vs the DDL | 7 / 7 tables, 58 / 58 columns in DDL order, 0 mismatches |
| ADR-032 DAG over the dependency matrix and the CD-26 «call» edges | 13 services, 28 call edges, 0 upward or same-level calls |
| Lock order over SDD_03 (§2.7) | 43 transactions over 27 of the 28 Core diagrams (SEQ-25 has none), **43 / 43 monotone** as acquired; 8 findings in the order as drawn (F-1 – F-8), all resolved by CD-26 without changing SDD_03 |
| SOLID gate | 9 / 9 panels pass |

**Scope notes.**
- The locked part files are not on the validation workspace's disk, so the coverage script reads their mapping-table entries and the schema's table and column names as transcribed lists taken from the locked files in this session; the Batch 8 file itself is parsed directly.
- The prior-class registry (`registry.py`) lists 354 class names; the 7 calculators `Mt1FirstPassQa` – `Mt7Participation` of CD-21b were not transcribed by name, which gives the 361 already recorded. No Batch 8 class name starts with `Mt`.
- `RandomSource` (I-54) changes the CD-24a signature label only. CD-24a is re-rendered with the Batch 7 file (§5).

## 5. Decisions

All points below were approved or confirmed by the team on **2026-11-19**: P-21 approved and recorded as **ADR-033** in `ARCHITECTURE.md`; P-22 approved; I-52 – I-56 confirmed as stated.

| # | Item | Decision |
|---|---|---|
| P-21 | Record the lock order as an ADR | Add **ADR-033 "Global lock order"** to `ARCHITECTURE.md`: the core chain Enrollment → Sprint → Ticket → PullRequest → Codebase → Job with the extended ranks of §2.6; locks taken up front as one `LockSet`, ascending (rank, id); `FOR NO KEY UPDATE`; the `LockOrderViolation` guard in CI. Text in §2.6 – §2.7. **Approved 2026-11-19; recorded as ADR-033.** |
| P-22 | Panels | CD-25 → CD-25a – c, CD-26 → CD-26a – d, CD-27 → CD-27a/b (C-1, as P-13). CD-27's domain classes are stubs of CD-16a, because every class has one home (C-1); the end-to-end view is CD-27a + CD-27b + the field table §3.3. |
| I-52 | Extended lock ranks and up-front acquisition | The ranks of §2.6 for the aggregates outside the core chain, and the rule that an entry operation acquires its whole `LockSet` before its first write. Resolves findings F-1 – F-4, F-6 – F-8 without changing SDD_03. |
| I-53 | Row-lock mode | Every `getForUpdate` and `lock()` issues `SELECT … FOR NO KEY UPDATE` (not `FOR UPDATE`), and multi-row locks use `ORDER BY id`. The mapping tables of CD-12, CD-14 and CD-20 say "`SELECT … FOR UPDATE`"; under this rule they mean the no-key mode (finding F-5). Their text is left as locked; the rule is stated once in the index (§5). |
| I-54 | Domain-owned randomness | `domain/shared/` declares `RandomSource` (one operation); `SecureRandom` extends it. CD-24a `AccessCodeIssuer.issue(rng: SecureRandom, …)` becomes `issue(rng: RandomSource, …)`: label only, model unchanged, re-rendered. Found by this batch's D check: as drawn, a `domain/` class depended on `services/ports/`, which B-7 contract 2 forbids. |
| I-55 | One Unit of Work, narrow views, joined calls | One `SqlAlchemyUnitOfWork` per transaction realizes all 13 narrow Protocols; nested service calls and handlers join the outermost Unit of Work, which alone commits. A narrow Protocol exposes only the repositories its service writes (plus `jobs` and `decisionLog` appends); L0 services read foreign rows through repositories in their UoW (ADR-032 rule c); others read through read ports or downward queries and lock foreign rows only through `LockSet`. EnrollSvc therefore reads eligibility through `IdentitySvc.learnerStatus()`; this downward edge EnrollSvc → IdentitySvc is added to CD-00b (re-rendered; it was allowed by ADR-032 but not drawn). |
| I-56 | `KanbanSvc.lockScope()` | KanbanSvc tells its L4 callers which tickets an operation may modify (the ticket, tickets blocked by it, its Bug children), so ReviewSvc and EventSvc can take them in order without knowing Kanban rules. |
| — | ClockSvc in SEQ-37 / SEQ-38 | SEQ-37 and SEQ-38 draw ClockSvc driving pause and resume; in code EnrollSvc owns the lifecycle and ClockSvc supplies business time (ADR-032 rule a, CD-18b, index §3.2). Already implied by locked decisions; recorded here, SDD_03 unchanged (as B-3). |
