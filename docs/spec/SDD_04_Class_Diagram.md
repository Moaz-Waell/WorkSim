# WorkSim — SDD §4, Step 4B: Class Diagrams (Index)

> **Milestone:** Week 7 — Preliminary Design · **Deliverable 4, Step 4B of 2** (4A ERD, locked → 4B class diagrams) · **Status:** **Batch 1 approved and locked 2026-11-18** (this index with CD-00, and conceptual CD-01 / CD-02 in `SDD_04b1_Conceptual.md`; P-13, I-25, I-26 approved). **Batch 2** (CD-18a/b, CD-10a/b, CD-11a/b) and **Batch 3** (CD-12a/b, CD-13a/b/c) **approved and locked 2026-11-18** (I-27 – I-32 approved; P-14 superseded by the enumeration decision). **CD-03a/b/c** (domain enumerations and core types) **approved and locked 2026-11-18** (P-15 approved; I-33 confirmed, `EffectKind` literals locked with CD-19). **Batch 4** (CD-14a/b, CD-15a/b, CD-16a/b/c) **approved and locked 2026-11-18** (P-16 approved; I-34 – I-38 confirmed). **Batch 5** (CD-17a – d, CD-19a – c) **approved and locked 2026-11-18** (P-17 approved; I-39 – I-42 confirmed; 6-operation `MessageRepository` and `EventInstanceRepository` accepted). **Batch 6** (CD-20, CD-21a – c) **approved and locked 2026-11-18** (P-18 approved; I-43 – I-46 and the `PortfolioSlug` name confirmed). **Batch 7** (CD-22, CD-23a/b, CD-24a – c) **approved and locked 2026-11-18** (P-19, P-20 approved; I-47 – I-51 confirmed); with it all 15 domain packages and **82 / 82 tables** are designed at the specification level. **Batch 8, the final batch** (CD-25a – c, CD-26a – d, CD-27a/b) **approved and locked 2026-11-19** (P-21 approved → ADR-033; P-22 approved; I-52 – I-56 confirmed). **Step 4B and Deliverable 4 are complete and locked 2026-11-19.** **Addendum 2026-11-20: CD-28a/b "API Layer & Routers"** (`SDD_04b9_Spec_API_Layer.md`) added after the team approved P-23 option (b) during the SDD_03 UML 2.5 refactor; **approved and locked 2026-11-20 with I-57 – I-60 confirmed** (§11). **Amendments I-61 – I-64** (Phase 3–4 refactor, `SDD_03c` §6.6) **confirmed 2026-11-20**; CD-28b re-rendered with the I-62 operations. **Amendments I-65 – I-67** (Phase 5 refactor, `SDD_03d` §7.7) **confirmed 2026-11-20 with the Phase 5 lock**; CD-00b re-rendered with the I-65 edge ReviewSvc → EnrollSvc. **Amendments I-68 – I-71** (Phase 6 refactor, `SDD_03e` §8.4) **confirmed 2026-11-20 with the Phase 6 lock**. **Amendments I-72 – I-74** (Phase 7 refactor, `SDD_03f` §9.4) **confirmed 2026-11-20 with the Phase 7 lock**. **Amendments I-75 – I-78** (Phase 8 refactor, `SDD_03g` §10.3) **confirmed 2026-11-21 with the Phase 8 lock** (`QuizRouter`, `KnowledgeCheckRepository.forAttempt`, `Sprint.unlockKnowledgeCheck`, `EnrollSvc.advanceSprint`); CD-28b re-rendered with `QuizRouter` (441 classes). **Amendments I-79 – I-82** (Phase 9 refactor, `SDD_03h` §11.3) **confirmed 2026-11-21 with the Phase 9 lock** (public deliverables and collaboration operations; projection status through the recompute job; `EnrollSvc.summary` with the edge MetricsSvc → EnrollSvc; per-client throttle); CD-28a/b re-rendered with `RequestGuard.throttleClient` and the public `MetricsRouter` operations, CD-00b re-rendered with the edge MetricsSvc → EnrollSvc (operations and one edge only; 441 classes). No other locked diagram is redrawn. **With the Phase 9 lock the SDD_03 UML 2.5 refactor is complete, and Deliverables 3 and 4 and the Week 7 milestone are locked (2026-11-21).** **Amendments I-83 – I-85** (Detailed Design, `SDD_02c` Part 1 §8.1 DN-1 / DN-6 / DN-8 / DN-11) **confirmed 2026-11-22 with the Part 1 lock**: `NotificationRouter` (CD-28a, +1 class, **442 classes**), `WorkspaceRouter.resolveConflict` (CD-28b), error codes `EmailTaken`, `AlreadyAnswered`, `UnresolvedConflicts`; CD-28a/b re-rendered. No other locked diagram is redrawn. **Amendments I-86 – I-93** (CD-28 amendment **Batch A**, UI phase G-UI-5 gaps 1 – 7 and 24; draft `claude/SDD_04b9a_CD28_BatchA_Draft.md`) **confirmed 2026-12-21** (Q-A1 – Q-A4): nine routes (`AuthRouter` +5, `EnrollmentRouter` +3, `KanbanRouter` +1), the changed `IdentitySvc.loginFederated`, value objects `FlowClaims` (CD-25b) and `FederatedOutcome` (CD-26b) (**444 classes**), domain-only enumeration `FlowPurpose` (CD-03b), rate rule `verify_resend`, error codes `FederatedFlowInvalid`, `IdpUnavailable`, `ProviderAlreadyLinked`, `IllegalEnrollmentTransition`; CD-28a/b, CD-25b, CD-26b, CD-26c, CD-12a, CD-13c, CD-20 and CD-03b re-drawn. No SRS, ADR or schema change.
> **Baseline:** `WorkSim_SRS_v1.1.md` (rev. h) · `ARCHITECTURE.md` (ADR-001 – ADR-033) · SDD_01 rev. 3.1 · SDD_02 rev. 5 · SDD_03 (28 Core diagrams, re-locked in UML 2.5 notation 2026-11-21) · SDD_04a rev. 2 (82 tables, `SDD_04a_schema.sql`, locked).
> **Plan:** Step 4B Design Plan v2, approved 2026-11-18 with decisions B-1 – B-8 and conventions C-9 – C-13.
> **Validation:** every diagram renders with mermaid-cli 11 (11.16.0) and passes the scripted UML checks in §10.

> **Files:** this index (scope, conventions, CD-00, package catalogue, service DAG, patterns, SOLID gate, UML standards, register, validation) plus part files, as in SDD_03 and SDD_04a: `claude/SDD_04b1_Conceptual.md` (CD-01, CD-02), `claude/SDD_04b1a_Enumerations_Core_Types.md` (CD-03), `claude/SDD_04b2_Spec_Scheduling_Identity_Content.md` (CD-18, CD-10, CD-11), `claude/SDD_04b3_Spec_Enrollment_Kanban.md` (CD-12, CD-13), `claude/SDD_04b4_Spec_Workspace_Sandbox_Review.md` (CD-14, CD-15, CD-16), `claude/SDD_04b5_Spec_Chat_Events.md` (CD-17, CD-19), `claude/SDD_04b6_Spec_Quiz_Portfolio.md` (CD-20, CD-21), `claude/SDD_04b7_Spec_Notify_Admin_Cert.md` (CD-22, CD-23, CD-24), `SDD_04b8_Ports_Services_Exemplar.md` (CD-25, CD-26, CD-27; stored in the Project root, uploaded by the team), `claude/SDD_04b9_Spec_API_Layer.md` (CD-28, added and locked 2026-11-20).

## 1. Scope and Levels (B-1)

| Level | Diagrams | Shows | Source of truth for |
|---|---|---|---|
| Conceptual | CD-01 (panels a, b), CD-02 (panels a – d) | Business classes, key attributes, associations with multiplicities on both ends, generalizations, constraints | What exists and how it relates |
| Domain types | CD-03 (panels a – c) | All 63 enumerations with their literals (`FlowPurpose` added by I-87); shared core types of `domain/shared/` | The single home of every enumeration and core type; package diagrams reference them by type name |
| Specification (primary) | CD-10 – CD-24 (domain packages A – O), CD-25 (panels a – c: ports, adapters, Unit of Work, event dispatch), CD-26 (panels a – d: lock order, application services, narrow Units of Work), CD-28 (panels a, b: `api/` routers, request guard, WebSocket gateway) | Typed attributes in domain types, public operations, «interface» ports, realizations, dependencies, patterns | The class design of `domain/`, `repositories/`, `services/`, `agents/`, `workers/`, `api/` |
| Implementation | CD-27 (panels a, b: persistence exemplar, `PullRequest` aggregate ↔ repository adapter + mapper ↔ 7 `*Row` classes) + a class → module → table → mapper → repository table under each of CD-10 – CD-24 + the realization catalogue (CD-25 §1.4) | ORM translation (ADR-031) | The physical model stays SDD_04a (ERD + DDL); it is not redrawn |

**Rules.** Domain diagrams use no SQL types. `jsonb` columns appear as value objects, link tables as associations or parts, generated columns as derived attributes (`/name`). One aggregate can span several tables; the mapping table states the split.

## 2. Conventions (C-1 – C-13, approved)

| # | Convention |
|---|---|
| C-1 | One `classDiagram` per package, about 15 classes at most; a larger subject is split into lettered panels (CD-01a, CD-01b). Classes owned by another diagram appear as name-only stubs (grey, dotted, «stub · CD-nn»). Every class has exactly one home diagram. |
| C-2 | Stereotypes via `<<…>>`: «aggregate root», «entity», «value object», «enumeration», «interface», «service», «domain event», «policy», «read model», «append-only», «frozen». Several apply as `<<entity · append-only>>`. |
| C-3 | Multiplicities quoted on both ends of every association, aggregation and composition. Constraints in `{…}` in the relationship label. Mermaid ends a statement at `;`, so separate constraints with ` · `. |
| C-4 | Should = amber (`fill:#FFF8E1, stroke:#F9A825`); Could = grey dashed (`fill:#FAFAFA, stroke:#9E9E9E, stroke-dasharray:4 3`), the SDD_02 colours. |
| C-5 | Operations only at the specification level; visibility `+ - #`; abstract `*`; static `$`. |
| C-6 | Mermaid gaps: no association classes (reified as normal classes), no qualifiers, no n-ary associations, no package-to-package arrows (so CD-00 is a `flowchart`). Self-associations render as a loop with the role name on it. |
| C-7 | Every diagram has a walkthrough, a traceability table (FR / NFR / ADR / SEQ / ERD) and a SOLID checklist row (§7). |
| C-8 | Every diagram is validated with mermaid-cli 11 before it is added. |
| C-9 | Composition never crosses an aggregate boundary: the part of a composition is never an aggregate root. Links between aggregates are associations (or aggregation where a part is shared or reassigned). At the specification level their role name is the id attribute (`ticketId`); at the conceptual level, which has no ids, it is the business role (`assignee`, `parent`). |
| C-10 | Stereotype set as in C-2, plus «repository», «adapter», «mapper» and «orm row» (CD-27 only) at the specification and implementation levels, and «boundary» (CD-28 only) for `api/` entry points. |
| C-11 | Domain types only (`BusinessInstant`, `EnrollmentId`, `Email`, `SnapshotManifest`). SQL types appear only in CD-27. Conceptual diagrams may leave simple attributes untyped. |
| C-12 | Derived attributes are written `/name` (generated or computed values, read-only); append-only classes expose no mutators. Optional attributes are marked `[0..1]`. |
| C-13 | Multiplicities appear only on associations, aggregations and compositions. Generalization, realization and dependency carry none (UML 2.5); dependencies carry a stereotype label («use», «create», «call», «import», «realize», «publish»). |

## 3. CD-00 — Layer, Package and Service Overview

### 3.1 CD-00a — Clean Architecture layers and the dependency rule

```mermaid
flowchart TB
    subgraph ENTRY["Entry points · composition roots"]
        API["api/<br/>REST routers · WebSocket gateway · DI wiring"]
        WKR["workers/<br/>JobScheduler · LeaseReaper · 28 JobHandlers"]
    end

    subgraph APP["Application layer"]
        AGT["agents/<br/>AgentOrchestrator · TurnStage pipeline · AgentTools"]
        SVC["services/<br/>13 application services · event handlers · DomainEventDispatcher"]
        SCH["schemas/<br/>Pydantic v2 DTOs · LLM tool schemas"]
    end

    subgraph PORTS["Ports (Protocols)"]
        REPO["repositories/<br/>Repository · UnitOfWork · read ports"]
        SPORT["services/ports/<br/>WallClock · ObjectStore · SandboxRunner · LLMProvider · Signer · …"]
    end

    subgraph DOM["Domain layer · stdlib only"]
        DOMAIN["domain/<br/>15 packages A–O · entities · value objects · domain events · policies"]
    end

    subgraph INF["Infrastructure layer"]
        IREPO["infrastructure/repositories/<br/>SqlAlchemy repositories · Mappers · SqlAlchemyUnitOfWork"]
        ORM["infrastructure/orm/<br/>82 Row classes · SQLAlchemy 2.x"]
        ADP["infrastructure/adapters/<br/>S3 · Docker · Redis · SMTP · Gemini · Groq · OIDC · Ed25519"]
    end

    API -->|«import»| AGT
    API -->|«import»| SVC
    API -->|«import»| SCH
    WKR -->|«import»| AGT
    WKR -->|«import»| SVC
    AGT -->|«import»| SVC
    AGT -->|«import»| SPORT
    SVC -->|«import»| REPO
    SVC -->|«import»| SPORT
    SVC -->|«import»| DOMAIN
    SCH -->|«import»| DOMAIN
    REPO -->|«import»| DOMAIN
    SPORT -->|«import»| DOMAIN
    IREPO -.->|«realize»| REPO
    ADP -.->|«realize»| SPORT
    IREPO -->|«import»| ORM
    IREPO -->|«import»| DOMAIN
    ENTRY -.->|«wire» composition root only| INF

    classDef layer fill:#FFFFFF,stroke:#37474F,stroke-width:1.5px,color:#0D1B2A
    classDef domain fill:#E8F5E9,stroke:#2E7D32,stroke-width:2px,color:#0D1B2A
    classDef infra fill:#F5F5F5,stroke:#616161,stroke-width:1.5px,color:#0D1B2A
    class API,WKR,AGT,SVC,SCH,REPO,SPORT layer
    class DOMAIN domain
    class IREPO,ORM,ADP infra
```

**Walkthrough.**
- **Dependency rule.** Every «import» arrow points inward or downward. `domain/` imports nothing but the Python standard library. `services/` depend on `repositories/` and `services/ports/` Protocols, never on an implementation.
- **Realization.** `infrastructure/repositories/` and `infrastructure/adapters/` realize the ports (dashed «realize» arrows). They are the only code that imports SQLAlchemy, boto3, Docker, Redis, SMTP or LLM SDKs.
- **Composition roots.** `api/` (`api/deps.py`) and `workers/` (`workers/bootstrap.py`) are the only modules that construct infrastructure objects and pass them in («wire»).
- **Agents and workers sit above services.** Services never import `agents/`. A service that needs an agent turn inserts a job; the WebSocket gateway starts live turns; a job handler runs the turn and then calls its service (I-64, I-66, I-67). A live turn's persist step runs in a Unit of Work the orchestrator opens after the LLM stages (I-68, confirmed 2026-11-20).
- **`api/` classes (CD-28, locked 2026-11-20).** The routers, `RequestGuard` and `WebSocketGateway` call services (and `AgentOrchestrator` for live turns) only, never `repositories/` (CD-28 rule R-1); reads they need are service query operations (I-58, I-62, I-79, I-83). Routes keyed by a ticket, working-copy, run, pull-request, comment or notification id pass the caller's id and the service checks ownership (I-63, I-65, I-83, confirmed).
- **Enforcement (B-7).** These arrows are the `import-linter` contracts run in CI (§7.2).

### 3.2 CD-00b — Service dependency DAG (ADR-032)

```mermaid
flowchart TB
    subgraph L5["L5"]
        MET["MetricsSvc"]
        CERT["CertSvc «C»"]
    end
    subgraph L4["L4"]
        REV["ReviewSvc"]
        EVT["EventSvc"]
    end
    subgraph L3["L3"]
        KAN["KanbanSvc"]
        SNAP["SnapshotSvc"]
        CHAT["ChatSvc"]
        QUIZ["QuizSvc"]
    end
    subgraph L2["L2"]
        ENR["EnrollSvc"]
    end
    subgraph L1["L1"]
        IDN["IdentitySvc"]
        ADM["AdminSvc"]
    end
    subgraph L0["L0 · callable from every level (edges omitted)"]
        CLK["ClockSvc"]
        NTF["NotifySvc"]
    end

    REV -->|«call»| SNAP
    REV -->|«call»| KAN
    EVT -->|«call»| SNAP
    EVT -->|«call»| KAN
    EVT -->|«call»| CHAT
    KAN -->|«call»| ENR
    SNAP -->|«call»| ENR
    CHAT -->|«call»| ENR
    QUIZ -->|«call»| ENR
    ENR -->|«call»| IDN
    REV -->|«call» access · recordActivity| ENR
    MET -->|«call» summary| ENR

    L5 ~~~ L4
    L4 ~~~ L3
    L3 ~~~ L2
    L2 ~~~ L1
    L1 ~~~ L0

    classDef svc fill:#FFFFFF,stroke:#37474F,stroke-width:1.5px,color:#0D1B2A
    classDef could fill:#FAFAFA,stroke:#9E9E9E,stroke-width:1.5px,stroke-dasharray:4 3,color:#424242
    class MET,REV,EVT,KAN,SNAP,CHAT,QUIZ,ENR,IDN,ADM,CLK,NTF svc
    class CERT could
```

**Rules (ADR-032).**
1. A service may call only services on a lower level. ClockSvc and NotifySvc (L0) may be called from any level; those edges are omitted.
2. Services on the same level never call each other.
3. Any service may read any repository or read port (reads create no service dependency).
4. Upward and sideways reactions go only through domain events, dispatched in the same Unit of Work (§5).

The edge EnrollSvc → IdentitySvc (`learnerStatus`, the eligibility read of SEQ-13) was added with Batch 8 (I-55); the full call matrix, including the omitted L0 edges, is CD-26 §2.5 in `SDD_04b8`. **Added 2026-11-20 (I-65, confirmed with the Phase 5 lock):** the downward edge ReviewSvc → EnrollSvc («call» `access` · `recordActivity`, L4 → L2, allowed by rule 1), used by SEQ-26 and SEQ-28 rev. 3. CD-00b re-rendered with mermaid-cli 11.16.0 (level order unchanged); the CD-26 §2.5 matrix row ReviewSvc "Calls" gains EnrollSvc by this amendment (locked `SDD_04b8` text left as is, as I-53). **Added 2026-11-21 (I-81, confirmed with the Phase 9 lock):** the downward edge MetricsSvc → EnrollSvc («call» `summary`, L5 → L2, allowed by rule 1), used by SEQ-44 rev. 2 to read the enrollment's learner, status, simulation title and track without a lock. CD-00b re-rendered with mermaid-cli 11.16.0 (level order unchanged); the CD-26 §2.5 matrix row MetricsSvc "Calls" gains EnrollSvc and CD-26c `EnrollSvc` gains the query `summary` by this amendment (locked `SDD_04b8` text left as is, as I-53).

**Upward reactions (domain events), not drawn in CD-00b** because an upward edge would invert the level ordering of the layout:

| Event (publisher, level) | Handler (service, level) | Effect | Source |
|---|---|---|---|
| `UserLoggedIn` (IdentitySvc, L1) | EnrollSvc (L2) | Resume a Paused enrollment | FR-69, SEQ-38 |
| `UserRegistered` (IdentitySvc, L1) | MetricsSvc (L5) | Create the learner's Private portfolio with a random slug, in the registration transaction (I-44) | FR-84, FR-85 |
| Any `AuditableEvent` (IdentitySvc, AdminSvc, CertSvc, …) | AdminSvc (L1) | `AuditRecorder` appends the audit entry in the same transaction as the action (I-47); a sideways or downward reaction | FR-103 |
| `EnrollmentCreated` (EnrollSvc, L2) | SnapshotSvc, KanbanSvc, ChatSvc (L3) | Create the codebase with `main` r0, the sprints and Sprint 1 backlog, and the channels, in the enrollment transaction (I-27) | FR-13, SEQ-13 |
| `MainAdvanced` (SnapshotSvc, L3) | ReviewSvc (L4) | Ensure one pending `revalidate_open_prs` job, for merges and event patches alike (I-34) | FR-42, FR-49, SEQ-31 |
| `TicketMoved` (KanbanSvc, L3) | SnapshotSvc (L3) | On T2 of a learner-owned ticket, open the ticket's working copy (create on the first pull, otherwise resume) in the move transaction (I-61, confirmed 2026-11-20); on T7 (Done), archive the ticket's working copy (I-67, confirmed 2026-11-20) | FR-36, SEQ-16, SEQ-30 |
| `LearnerMessagePosted` (ChatSvc, L3); `TicketBlocked`, `TicketMoved` (KanbanSvc, L3) | EventSvc (L4) | Match the action against the open event's signal rules and append Ack / Action / Comms signals (I-40) | FR-77, SEQ-32, SEQ-40 |
| `KnowledgeCheckUnlocked` (KanbanSvc, L3) | QuizSvc (L3) | Create the sprint's knowledge check and notify the learner, in the gate-job transaction (I-43) | FR-78, SEQ-42 |
| `SprintStarted` (KanbanSvc, L3) | EventSvc (L4) | For Sprint 2 and later, schedule the sprint's authored events (`scheduleEvents`) in the sprint-gate transaction (I-72, confirmed 2026-11-20) | FR-71, FR-72, SEQ-40, SEQ-43 |
| `QuizAttemptSubmitted` (QuizSvc, L3) | KanbanSvc (L3) | Insert `sprint_gate_check` job (attempt 1 only) | SEQ-42, SEQ-43 |
| `TicketDone` (KanbanSvc, L3) | KanbanSvc (L3) | Clear dependent Blocked flags, insert `sprint_gate_check` | FR-24, SEQ-43 |
| `TicketDone` (KanbanSvc, L3) | EventSvc (L4) | Record a resolution signal for an incident ticket | SEQ-40 |
| `TicketDone` (KanbanSvc, L3) | MetricsSvc (L5) | Append metric input, ensure one pending `metric_recompute` | ADR-029, SEQ-44 |
| `GatePassed`, `GateFailed`, `ReviewRecorded`, `QaPassed`, `QaFailed`, `PrMerged` (ReviewSvc, L4) | MetricsSvc (L5) | Append metric inputs | ADR-029, SEQ-44 |
| `EventResolved` (EventSvc, L4) | MetricsSvc (L5) | Append metric input | SEQ-40, SEQ-44 |
| `SprintClosed` (KanbanSvc, L3) | MetricsSvc (L5) | Append metric input with attempt 1's percentage, read through `KnowledgeCheckStatusReader` (I-45) | SEQ-43 |
| `StandupPrompted`, `StandupAnswered` «S» (KanbanSvc, L3) | MetricsSvc (L5) | Append MT-7 metric inputs | FR-31 |
| `EnrollmentCompleted`, `EnrollmentWithdrawn` (EnrollSvc, L2) | MetricsSvc (L5) | Update or remove the portfolio projection (`ck_pp_status`) through one pending `metric_recompute`, not a projection write in the producer's transaction (I-80, confirmed 2026-11-21) | FR-15, FR-30, ADR-029, SEQ-44 |
| `EnrollmentCompleted` (EnrollSvc, L2) | CertSvc (L5) | None stored; booking eligibility reads the enrollment status | FR-90 |

The full event catalogue is fixed in CD-10 – CD-24 (each package lists the events it publishes) and CD-26 (handler registrations, §2.5 of `SDD_04b8`).

**Traceability (CD-00).** NFR-24 (rev. g), NFR-25, SF-11, ADR-012, ADR-016, ADR-020, ADR-031, ADR-032, ADR-033; SDD_01 (components); SDD_03 D-1 (service names; ChatSvc added by B-3, see §4.3); I-55, I-65, I-81.

## 4. Package Catalogue

### 4.1 `domain/` — 15 bounded-context packages

| Pkg | Package | Aggregate roots | ERD tables | Spec diagram |
|---|---|---|---|---|
| A | `domain/identity` | User, ShiftSchedule, RefreshTokenFamily, OneTimeToken, FederatedIdentity «S», DataRequest | ERD-01 (6) | CD-10a/b |
| B | `domain/content` | Simulation, SimulationVersion | ERD-02 (14) | CD-11a/b |
| C | `domain/enrollment` | Enrollment, DecisionLogEntry (log) | ERD-03 (6) | CD-12a/b |
| D | `domain/kanban` | Sprint, Ticket, StandupPrompt «S» | ERD-04 (5) | CD-13a/b/c |
| E | `domain/workspace` | Codebase (table `repositories`), WorkingCopy, PasteEvent (log) «C» | ERD-05 part (5) | CD-14a/b |
| F | `domain/sandbox` | SandboxRun | ERD-05 part (3) | CD-15a/b |
| G | `domain/review` | PullRequest | ERD-06 (7) | CD-16a/b/c (persistence exemplar CD-27a/b) |
| H | `domain/chat` | Channel, Message, AgentToolCall (log), MentorGuardrailEvent (log), MentorHintCounter | ERD-07 part (6) | CD-17a – d |
| I | `domain/scheduling` | Job | ERD-08 part (1) | CD-18a/b |
| J | `domain/events` | EventInstance | ERD-08 part (2) | CD-19a – c |
| K | `domain/quiz` | KnowledgeCheck | ERD-09 (4) | CD-20 |
| L | `domain/metrics` | MetricInput (log), MetricSnapshot, Portfolio, PortfolioProjection «read model» | ERD-10 (5) | CD-21a – c |
| M | `domain/notify` | Notification | ERD-11 part (1) | CD-22 |
| N | `domain/admin` | AuditLogEntry (log), SecurityEvent (log), TokenBudget, LlmUsage (log) | ERD-11 part + ERD-07 part (4) | CD-23a/b |
| O | `domain/certification` «C» | Center, ExamBooking, CodeValidationAttempt (log), ExamQuestion, ExamAttempt, SigningKey, Certificate | ERD-12 (13) | CD-24a – c |
| | | | **82** | |

`domain/shared/` holds `Entity`, `AggregateRoot` (`record_event()`, `pull_events()`), `DomainEvent`, typed ids, `BusinessInstant` / `BusinessDuration`, and `DomainError` with error-catalog codes (NFR-22). It is drawn in CD-03c (moved from CD-25, P-15). Enumerations of every package are drawn in CD-03a/b. The audit contract (`ActorContext`, `AuditTarget`, `AuditableEvent`) also lives in `domain/shared/`; it is drawn in CD-23a with the audit log it feeds (I-47). The domain-owned capability `RandomSource` (I-54) lives in `domain/shared/` and is drawn in CD-25b.

### 4.2 Other layers

| Layer | Content | Diagram |
|---|---|---|
| `repositories/` | One Protocol per aggregate root with explicit `get` / `get_for_update`; append-only logs with `append()` only; read ports `ContentCatalog`, `PortfolioReader`, `CertificateReader`, `BoardQuery`, `QueuePositionQuery`, `KnowledgeCheckStatusReader`, `NotificationInbox`; base `UnitOfWork`, `UnitOfWorkFactory`, the lock order (`LockOrder`, `LockKey`, `LockSet`) and one narrow UoW Protocol per service (B-4) | `UnitOfWork` CD-25c; lock order CD-26a; narrow UoWs CD-26b – d; every repository and read port is drawn with its package and listed with its adapter in the realization catalogue (CD-25 §1.4) |
| `services/ports/` (B-2) | `WallClock`, `ObjectStore`, `SandboxRunner`, `DiffEngine`, `EventPublisher`, `Mailer`, `PasswordHasher`, `TokenIssuer`, `IdentityProvider`, `LLMProvider`, `LlmUsageLog`, `Signer`, `SecureRandom`, `RateLimiter`, `PresenceStore` | Cross-cutting ports CD-25a (`WallClock`, `ObjectStore`, `RateLimiter`, `PresenceStore`), CD-25b (`PasswordHasher`, `TokenIssuer`, `IdentityProvider`, `SecureRandom`), CD-25c (`EventPublisher`); package-specific ports drawn with their package: `DiffEngine` CD-14a, `SandboxRunner` CD-15b (P-16), `LLMProvider` with its adapters and decorators CD-17d (P-17), `Mailer` + `SmtpMailer` CD-22, `LlmUsageLog` CD-23b (I-49), `Signer` + `Ed25519Signer` CD-24c (P-20) |
| `services/` | 13 application services (§4.3), `DomainEventDispatcher`, `PostCommitPublisher`, handlers in `services/handlers/` (incl. `AuditRecorder`, CD-23a) | Dispatcher and publisher CD-25c; services CD-26b – d; operations of `MetricsSvc` (CD-21c, P-18), `NotifySvc` (CD-22), `AdminSvc` (CD-23b) and `CertSvc` (CD-24c, P-20) are drawn with their package and shown as stubs in CD-26 |
| `agents/` | `AgentOrchestrator` «facade», `TurnStage` pipeline (`MessageRouter`, `ContextBuilder`, `LlmCallStage`, `OutputValidator`, `MentorGuardrail`, `ToolPermissionEnforcer`), `PersonaRegistry`, `ToolRegistry`, 14 `AgentTool`s, LLM provider decorators | CD-17b – d |
| `workers/` | `WorkerRuntime`, `JobScheduler`, `LeaseReaper`, `SandboxDispatcher`, `JobHandlerRegistry`, `JobHandler` «abstract» + 28 handlers (one per `job_kind`) | CD-18 |
| `infrastructure/` | `orm/` (82 `*Row` classes; the 7 of Package G drawn in CD-27b), `repositories/` (`SqlAlchemy*Repository`, `*Mapper`, `SqlAlchemyUnitOfWork`, `SqlAlchemyUnitOfWorkFactory`), `adapters/` | CD-25a – c (adapters, Unit of Work), CD-27a/b (exemplar), realization catalogue CD-25 §1.4 |
| `api/` | «boundary» classes: `ApiRouter` «abstract», `RequestGuard` (with `throttleClient`, I-82), `ErrorMapper`, `AuthRouter`, `EnrollmentRouter`, `NotificationRouter` (I-83), `KanbanRouter`, `WorkspaceRouter` (with `resolveConflict`, I-84), `ReviewRouter`, `QuizRouter` (I-75), `MetricsRouter` (with the public tab operations, I-79), `WebSocketGateway`; route catalogue and rules R-1 – R-5 (P-23); Batch A (I-86 – I-93, 2026-12-21): `AuthRouter` resend and four federated routes, `EnrollmentRouter.myEnrollments` / `resume` / `shift`, `KanbanRouter.sprints` | CD-28a/b (`SDD_04b9_Spec_API_Layer.md`, locked 2026-11-20; `QuizRouter` added 2026-11-21; I-79 / I-82 operations added 2026-11-21; `NotificationRouter`, `resolveConflict` and three error codes added 2026-11-22, I-83 – I-85; nine Batch A routes and four error codes added 2026-12-21, I-86 – I-93) |
| `schemas/` | Pydantic v2 DTOs and LLM tool schemas. Boundary only, shown as callers | CD-00 |

### 4.3 Application services (D-1 + ChatSvc, B-3)

| Level | Service | Owns (packages) |
|---|---|---|
| L0 | ClockSvc | Business clock over `domain/enrollment` + `domain/identity` shift data (ADR-028, ADR-030) |
| L0 | NotifySvc | M |
| L1 | IdentitySvc | A |
| L1 | AdminSvc | B (authoring), N |
| L2 | EnrollSvc | C |
| L3 | KanbanSvc | D |
| L3 | SnapshotSvc | E, F (visible runs) |
| L3 | ChatSvc | H |
| L3 | QuizSvc | K |
| L4 | ReviewSvc | G, F (gate and QA runs) |
| L4 | EventSvc | J |
| L5 | MetricsSvc | L |
| L5 | CertSvc «C» | O (including center and slot management, FR-102, and exam-bank authoring, I-50) |

**B-3 note.** The rev. 1 SDD_03 diagrams had no `ChatSvc` lifeline: SEQ-32, SEQ-34 and SEQ-35 showed its writes as WebSocket gateway / orchestrator → PostgreSQL. In code those writes go through `ChatSvc`. Likewise SEQ-37 and SEQ-38 draw ClockSvc driving pause and resume; in code EnrollSvc owns the lifecycle and ClockSvc supplies business time (CD-26b). The UML 2.5 refactor of SDD_03 (2026-11-20 – 2026-11-21, complete) draws these lifelines with their SDD_04 classes: `chatSvc : ChatSvc` in SEQ-03 / SEQ-05 rev. 2 – 3 and in SEQ-32, SEQ-34, SEQ-35 rev. 2 (`SDD_03e`, locked 2026-11-20); SEQ-37 and SEQ-38 rev. 2 (`SDD_03f`, locked 2026-11-20) draw EnrollSvc driving pause and resume, with ClockSvc supplying business time.

## 5. Domain Event Dispatch and Transactions (B-6, ADR-031)

1. Aggregates record events with `record_event()`; no handler runs inside an entity method.
2. `UnitOfWork.commit()` pulls the events of every aggregate it tracks and gives them to `DomainEventDispatcher`, which calls the registered handlers synchronously **in the same transaction**.
3. Handlers may only change aggregates through the same UoW, append to logs and insert jobs. External I/O (S3, Docker, LLM, SMTP, Redis) becomes a job row (Transactional Outbox via the job table).
4. Events raised by handlers are dispatched in the next round. After **5 rounds** with new events the commit fails with `EventCascadeTooDeep` (a design error, logged under NFR-26).
5. Flush and commit. After the commit, `PostCommitPublisher` sends integration events to Redis Pub/Sub (ADR-020). A rolled-back transaction publishes nothing.
6. **One transaction per call chain (I-55).** One `SqlAlchemyUnitOfWork` realizes all 13 narrow UoW Protocols. A downward service call or an event handler joins the Unit of Work already open; only the outermost `commit()` commits. A live agent turn opens its Unit of Work in the orchestrator after the LLM stages (I-68, confirmed 2026-11-20); a scheduled turn joins the job's Unit of Work.
7. **Lock order (I-52, I-53, ADR-033).** A transaction takes its row locks up front as one `LockSet`, in ascending (rank, id) order of the global lock order (CD-26 §2.6; core chain Enrollment → Sprint → Ticket → PullRequest → Codebase → Job). Row locks are `SELECT … FOR NO KEY UPDATE`; where a CD-12, CD-14 or CD-20 mapping table says `SELECT … FOR UPDATE`, this no-key mode is meant. A later lock of a lower rank raises `LockOrderViolation`.

This keeps every `critical` block of SDD_03 one transaction, with no wait-for cycle between them (verified over all 28 Core diagrams in CD-26 §2.7).

## 6. Design Pattern Catalogue

| Pattern | Classes | Problem solved | Diagram |
|---|---|---|---|
| Hexagonal Ports & Adapters | `repositories/*`, `services/ports/*` ← `infrastructure/*`; domain-owned `RandomSource` | Vendor or database change does not reach `domain/` or `services/` (NFR-24, SF-11) | CD-00, CD-25a – c |
| Repository + Data Mapper | `*Repository` Protocols, `SqlAlchemy*Repository`, `*Mapper` | Aggregate persistence without ORM leakage (ADR-031) | CD-25 §1.4, CD-27a/b |
| Unit of Work | `UnitOfWork`, `UnitOfWorkFactory`, per-service UoW Protocols, `SqlAlchemyUnitOfWork` | One SDD_03 `critical` block = one commit | CD-25c, CD-26b – d |
| Ordered locking (resource ordering) | `LockOrder`, `LockKey`, `LockSet`, `LockOrderViolation` | Deadlock freedom between concurrent transactions (I-52, ADR-033) | CD-26a |
| Aggregate / Domain Model | Aggregate roots in §4.1 | Invariants and lock boundaries in one place | CD-01, CD-02, CD-10 – CD-24 |
| Domain Events + Observer | `AggregateRoot`, `DomainEventDispatcher`, `EventHandler`, `services/handlers/*`, `AuditableEvent` + `AuditRecorder` | Upward reactions without service cycles (ADR-032); every audited action recorded in its own transaction | CD-00b, CD-23a, CD-25c, CD-26 |
| Transactional Outbox (job table) + post-commit publish | Handlers insert `Job`s; `PostCommitPublisher` + `EventPublisher` | External side effects survive crashes; Pub/Sub never carries uncommitted state | CD-18, CD-25c |
| Table-driven State Machine | `KanbanStateMachine` + `TransitionRule`, `EnrollmentLifecycle`, `JobLifecycle` | Appendix A mirrored 1:1; unlisted transitions rejected by default | CD-12, CD-13, CD-18 |
| Specification | `TransitionGuard`s, `SprintGateSpec`, `EventGuard`s, `BookingEligibilityPolicy`, `CodeValidityPolicy`, `ExamAttemptLimit` | Composable rules that name the violated rule (UI-23, NFR-22) | CD-13, CD-19, CD-24a/b |
| Strategy | `ReviewRoundPolicy` (5), `MetricCalculator` (7), `EventEffect` (5), `TrackProfile` (2), `NotificationChannel` (2) | Replaces type branching in ReviewSvc, MetricsSvc, EventSvc, NotifySvc | CD-15, CD-16, CD-19, CD-21b, CD-22 |
| Factory | `EnrollmentFactory`, `BugTicketFactory`, `EventEffectFactory`, `MetricInputFactory`, `ReviewPolicySelector`, `AccessCodeIssuer`, `UnitOfWorkFactory` | Creation with invariants | CD-12, CD-16, CD-19, CD-21a, CD-24a, CD-25c |
| Template Method | `JobHandler.execute()` | ADR-023 pause, lease and completion rules written once | CD-18 |
| Command | `AgentTool` + `ToolCall`; `Job` | Validate, reject, log, replay (FR-58, ADR-012) | CD-17c, CD-18 |
| Chain of Responsibility | `TurnStage` pipeline | No stage skipped; any stage can return the safe fallback (FR-59) | CD-17b |
| Facade | `AgentOrchestrator` | One entry point for API and worker | CD-17b |
| Builder | `ContextBuilder`, `CertificatePayloadBuilder` | Stepwise assembly; canonical JSON for signing | CD-17b, CD-24c |
| Decorator | `RetryingProvider` → `MeteringProvider` → `FailoverProvider` | NFR-07 retry, FR-104 metering, ADR-016 failover around any provider | CD-17d |
| Adapter | `infrastructure/adapters/*` | Third-party APIs mapped to port contracts | CD-17d, CD-22, CD-24c, CD-25a – c |
| Registry | `JobHandlerRegistry`, `ToolRegistry`, `PersonaRegistry`, `MetricSuite`, event-handler map (`DomainEventDispatcher`) | New kinds are registered, not added to a switch | CD-17b, CD-17c, CD-18, CD-21b, CD-25c |
| Value Object + Special Case | `BusinessInstant`, `SnapshotManifest`, `AccessCode`, `PortfolioSlug`, `QuizSeed`, `RateRule`, `LockKey`; `MetricResult.notAvailable()` | Immutability; I-16 as a type rule | CD-03c, CD-10 – CD-26 |
| Optimistic / Pessimistic Offline Lock | `FileRevision`, `StateVersion`; `get_for_update` / `LockSet` | FR-38 stale saves; SDD_03 row locks | CD-14, CD-25c, CD-26a |
| Identity Map | `LoadedPullRequest` per loaded aggregate; aggregates loaded with `getForUpdate` are written at commit (I-70) | Insert only new append-only rows; never update a child | CD-27a |
| CQRS-lite Read Model | `PortfolioProjection`, `PortfolioReader`, `KnowledgeCheckStatusReader`, `NotificationInbox`, `CertificateReader` | Public reads never compute (ADR-029) | CD-20, CD-21c, CD-22, CD-24c |
| Intercepting Filter | `RequestGuard` (authenticate → CSRF → authorize → throttle; `throttleClient` on public routes, I-82) as a FastAPI dependency on every route | One security pipeline no route can skip (FR-09, NFR-13, NFR-17) | CD-28a |

**Rejected:** GoF State class per Kanban column (scatters Appendix A), Singleton (dependency injection instead), Event Sourcing (append-only tables are an audit trail, not the source of state), Active Record (contradicts ADR-031), generic `Repository[T]` (interface too wide), Visitor and Abstract Factory (no matching problem).

## 7. SOLID Verification Gate

### 7.1 Per-diagram checklist

A diagram is locked only when every row passes. A failure blocks the lock and is fixed in the diagram, not waived.

| Principle | Check at the specification level | Check at the conceptual level |
|---|---|---|
| **S** | Each class has one reason to change: entities hold invariants, policies one rule, services one use-case family, mappers translation only | Each class is one business concept; no class mixes two lifecycles |
| **O** | Variation points are subtypes or strategies plus registration; no type switches over a discriminator | Variation is modelled by generalization, not by a type attribute that other classes branch on |
| **L** | Subtypes only add associations or constraints; no override weakens a contract or throws "not supported" | Every association of a supertype is valid for each subtype |
| **I** | Every «interface» has 1 – 4 operations used together; services see only their narrow UoW | N/A (no operations or interfaces at this level) |
| **D** | `domain/` depends on nothing; services depend only on Protocols; adapters appear only as realizations | No persistence or framework artifacts (ids, foreign keys, SQL types) |

### 7.2 Mechanical enforcement (B-7)

`import-linter` contracts in CI, one per CD-00a rule:
1. **Layers:** `api | workers` → `agents` → `services` → `repositories | services.ports` → `domain`.
2. **Forbidden:** `domain` must not import `sqlalchemy`, `pydantic`, `fastapi`, `redis`, `boto3`, `docker`, or any `app.*` package outside `domain`.
3. **Forbidden:** `services` and `agents` must not import `infrastructure`.
4. **Independence (ADR-032):** a generated contract per level forbids imports between services on the same level and from lower to higher levels.
5. **Forbidden (CD-28 R-1, 2026-11-20):** `api` must not import `repositories` (routers read through service query operations, I-58).

In addition, the `LockOrderViolation` guard of the Unit of Work (CD-26a) is active in every service test, so a transaction that takes a lock out of order fails CI.

`import-linter` is a development-only dependency; it adds nothing to the runtime stack.

## 8. UML Relationship and Multiplicity Standards (UML 2.5)

| Relationship | Decision test | Mermaid | Multiplicities | DB meaning |
|---|---|---|---|---|
| Composition ◆ | The part has exactly one whole, is deleted with it, and is not an aggregate root (C-9) | `A "1" *-- "0..*" B : role` | Both ends; the whole is `1` | FK NOT NULL + CASCADE |
| Aggregation ◇ | The part is shared or reassigned between wholes | `A "1" o-- "0..*" B : role` | Both ends | FK, deferred, no cascade from the whole |
| Association | Structural link, including links between aggregates | `A "0..*" -- "1" B : role` (conceptual) · `A "0..*" --> "1" B : roleId` (specification, navigable) | Both ends + role name | FK |
| Generalization | A real "is-a" with different invariants or associations | `Parent <\|-- Child` | None | Single table + discriminator (Q3, Q6, I-22) |
| Realization | Port or strategy → implementation | `Port <\|.. Impl` | None | Python `Protocol` / ABC |
| Dependency | Transient use | `A ..> B : «use»` | None | No stored reference |

**Multiplicity set (B-5).** The standard set is `1`, `0..1`, `1..*`, `0..*`. Exact UML ranges are used where the SRS or the ERD fixes a bound: SquadMember `7..8`, GenesisArtifact `1..6`, VersionTrack `1..2`, PersonaPrompt `7`, AttemptQuestion `5..8`, AttemptAnswer `0..8`, MetricValue `7`, ExamAttempt per enrollment `0..3`, Channel per enrollment `4..*`. Conditional limits go in `{…}`.

## 9. Diagram Register

| ID | Diagram | Level | File | Status |
|---|---|---|---|---|
| CD-00a, CD-00b | Layers and dependency rule; service DAG | Overview | this file | **Locked 2026-11-18** (CD-00b re-rendered 2026-11-20 with the edge ReviewSvc → EnrollSvc, I-65 confirmed; re-rendered 2026-11-21 with the edge MetricsSvc → EnrollSvc, I-81 confirmed) |
| CD-01a, CD-01b | Core simulation loop: enrollment, sprint, ticket, events; code, PR, review, QA, `main` | Conceptual | `SDD_04b1_Conceptual.md` | **Locked 2026-11-18** |
| CD-02a – CD-02d | People and collaboration; versioned content; knowledge, metrics and portfolio; Tier-2 certification | Conceptual | `SDD_04b1_Conceptual.md` | **Locked 2026-11-18** |
| CD-03a, CD-03b, CD-03c | Domain enumerations (Simulation & Workflow; Identity, Operations & Platform) and shared core types | Domain types | `SDD_04b1a_Enumerations_Core_Types.md` | **Locked 2026-11-18** (`EffectKind` literals locked with CD-19: 5 literals, I-39 confirmed; CD-03b re-drawn 2026-12-21 with the domain-only `FlowPurpose`, I-87 confirmed) |
| CD-18a, CD-18b | Package I: `Job` aggregate and ports; worker runtime and handlers | Specification | `SDD_04b2_Spec_Scheduling_Identity_Content.md` | **Locked 2026-11-18** (`qa_run` handler also runs the QA announcement turn: I-67, confirmed 2026-11-20; `JobScheduling.cancelPending` dedupe-key filter: I-69, confirmed 2026-11-20) |
| CD-10a, CD-10b | Package A: users and shift schedule; sessions, tokens, federation, data requests | Specification | `SDD_04b2_Spec_Scheduling_Identity_Content.md` | **Locked 2026-11-18** (`IdentitySvc.setDigestPreference` added by I-83, confirmed 2026-11-22) |
| CD-11a, CD-11b | Package B: simulation versions; sprint-template contents | Specification | `SDD_04b2_Spec_Scheduling_Identity_Content.md` | **Locked 2026-11-18** |
| CD-12a, CD-12b | Package C: `Enrollment` aggregate and decision log; business clock and creation policies | Specification | `SDD_04b3_Spec_Enrollment_Kanban.md` | **Locked 2026-11-18** (I-59, I-60 confirmed 2026-11-20; `EnrollmentLifecycle` already allows onboarding → withdrawn, matching SRS rev. h, no change; CD-12a re-drawn 2026-12-21 with `EnrollmentRepository.forLearner`, I-89 confirmed) |
| CD-13a, CD-13b, CD-13c | Package D: `Ticket` aggregate; Kanban state machine and guards; sprint, gate and standups | Specification | `SDD_04b3_Spec_Enrollment_Kanban.md` | **Locked 2026-11-18** (`SprintStarted` now handled by EventSvc: I-72, confirmed 2026-11-20; `Sprint.unlockKnowledgeCheck` added by I-77, confirmed 2026-11-21; CD-13c re-drawn 2026-12-21 with `SprintRepository.forEnrollment`, I-90 confirmed) |
| CD-14a, CD-14b | Package E: `Codebase` aggregate, `main` revisions and diffs; `WorkingCopy` and stale-save detection | Specification | `SDD_04b4_Spec_Workspace_Sandbox_Review.md` | **Locked 2026-11-18** (`canSubmitPr()` false while a conflict is unresolved, I-84, confirmed 2026-11-22) |
| CD-15a, CD-15b | Package F: `SandboxRun` hierarchy and results; run spec, runner port, track profiles, redaction | Specification | `SDD_04b4_Spec_Workspace_Sandbox_Review.md` | **Locked 2026-11-18** |
| CD-16a, CD-16b, CD-16c | Package G: `PullRequest` aggregate; review convergence strategies; QA failure, revalidation and outcomes | Specification | `SDD_04b4_Spec_Workspace_Sandbox_Review.md` | **Locked 2026-11-18** (`PullRequestRepository.forComment` added by I-66, confirmed 2026-11-20) |
| CD-17a – CD-17d | Package H: channels and messages; orchestrator and `TurnStage` pipeline; tools, permission policy and guardrail; LLM provider chain | Specification | `SDD_04b5_Spec_Chat_Events.md` | **Locked 2026-11-18** (tool row `assign_buffer_task` made precise by I-64, confirmed 2026-11-20; live-turn Unit of Work I-68, `markAnswered` scope I-70, `MessageRepository.byIds` I-71: confirmed 2026-11-20) |
| CD-19a – CD-19c | Package J: `EventInstance` and signals; fire-time guards; effect strategies | Specification | `SDD_04b5_Spec_Chat_Events.md` | **Locked 2026-11-18** (`main_patch` applied through `SnapshotSvc.applyEventPatch`, I-73; EventSvc `SprintStarted` handler, I-72: confirmed 2026-11-20) |
| CD-20 | Package K: `KnowledgeCheck` aggregate, attempts, seeded draw, grading, status read port | Specification | `SDD_04b6_Spec_Quiz_Portfolio.md` | **Locked 2026-11-18** (`KnowledgeCheckRepository.forAttempt` added by I-76, confirmed 2026-11-21; CD-20 re-drawn 2026-12-21 with `KnowledgeCheckStatus.checkId`, I-90 confirmed) |
| CD-21a – CD-21c | Package L: metric inputs and snapshots; metric calculators (Strategy); portfolio, projection, public reader and `MetricsSvc` | Specification | `SDD_04b6_Spec_Quiz_Portfolio.md` | **Locked 2026-11-18** (`MetricsSvc.publicDeliverables` / `publicCollaboration` added by I-79; `onEnrollmentStatus` through the recompute job, I-80: confirmed 2026-11-21) |
| CD-22 | Package M: `Notification`, channel strategies, `Mailer` port and `NotifySvc` | Specification | `SDD_04b7_Spec_Notify_Admin_Cert.md` | **Locked 2026-11-18** (`NotifySvc.inbox` query and `NotificationInbox.list` added by I-83, confirmed 2026-11-22) |
| CD-23a, CD-23b | Package N: audit log and security events; token budgets, quota policy, LLM usage and `AdminSvc` | Specification | `SDD_04b7_Spec_Notify_Admin_Cert.md` | **Locked 2026-11-18** |
| CD-24a – CD-24c | Package O «C»: centers, slots, bookings and access codes; exam bank, attempts and grading; signing, certificates, verification and `CertSvc` | Specification | `SDD_04b7_Spec_Notify_Admin_Cert.md` | **Locked 2026-11-18** (CD-24a signature label `rng: RandomSource` updated with Batch 8, I-54 confirmed 2026-11-19) |
| CD-25a – CD-25c | Ports and adapters: time, storage, rate limits, presence; credentials, tokens, identity providers, randomness; Unit of Work, event dispatch, post-commit publication; realization catalogue | Specification | `SDD_04b8_Ports_Services_Exemplar.md` | **Locked 2026-11-19** (CD-25a: 2 rate rules and `RateLimiter.reset` added by I-57, confirmed 2026-11-20; rule `public_per_ip` added by I-82, confirmed 2026-11-21; rule `verify_resend` (I-86) and, re-drawn in CD-25b, `TokenIssuer.issueFlow` / `verifyFlow` with `FlowClaims` (I-87): confirmed 2026-12-21) |
| CD-26a – CD-26d | Lock order; application services L0 – L1, L2 – L3, L4 – L5 with narrow UoWs; dependency matrix; lock-order verification over SDD_03 | Specification | `SDD_04b8_Ports_Services_Exemplar.md` | **Locked 2026-11-19** (query operations added by I-58, confirmed 2026-11-20; SnapshotSvc / KanbanSvc signatures and handler amended by I-61 – I-64, **confirmed 2026-11-20**; ReviewSvc / SnapshotSvc operations and the ReviewSvc → EnrollSvc edge amended by I-65 – I-67, **confirmed 2026-11-20**; `ChatSvc.pendingTrigger` and the `persistTurn` notes of I-70 / I-71, confirmed 2026-11-20; `SnapshotSvc.applyEventPatch` (I-73), `EventSvc.markAnnounced(eventId, cardPosted)` (I-74) and the EventSvc `SprintStarted` handler (I-72): confirmed 2026-11-20; `EnrollSvc.advanceSprint` (I-78), confirmed 2026-11-21; `EnrollSvc.summary` and the MetricsSvc → EnrollSvc edge (I-81), **confirmed 2026-11-21**; `SnapshotSvc.resolveConflict` signature (I-84), **confirmed 2026-11-22**; CD-26b re-drawn with the Batch A `IdentitySvc` operations and `FederatedOutcome` (I-86 – I-88) and CD-26c with `EnrollSvc.enrollments` / `resumeByLearner` / `shiftStatus` and `KanbanSvc.sprints` (I-89 – I-92), **confirmed 2026-12-21**) |
| CD-27a, CD-27b | Persistence exemplar (`PullRequest`): repository adapter and mapper; the 7 ORM row classes | Implementation | `SDD_04b8_Ports_Services_Exemplar.md` | **Locked 2026-11-19** |
| CD-28a, CD-28b | `api/` layer: request pipeline (`ApiRouter`, `RequestGuard`, `ErrorMapper`), `AuthRouter`, `EnrollmentRouter`, `NotificationRouter`, `WebSocketGateway`; `KanbanRouter`, `WorkspaceRouter`, `ReviewRouter`, `QuizRouter`, `MetricsRouter`; route catalogue and error mapping | Specification | `SDD_04b9_Spec_API_Layer.md` | **Locked 2026-11-20** (P-23 approved option (b); I-57 – I-60 confirmed; `WorkspaceRouter` operations and routes, R-3 wording and two error codes amended by I-62 / I-63, **confirmed 2026-11-20**, CD-28b re-rendered; ReviewRouter service signatures of I-65, **confirmed 2026-11-20**; no CD-28 class changed by I-68 – I-74; `QuizRouter` added by I-75, **confirmed 2026-11-21**, CD-28b re-rendered, 441 classes; `MetricsRouter.publicDeliverables` / `publicCollaboration` (I-79) and `RequestGuard.throttleClient` (I-82), **confirmed 2026-11-21**, CD-28a/b re-rendered, class count unchanged; `NotificationRouter` (I-83), `WorkspaceRouter.resolveConflict` (I-84) and error codes `EmailTaken`, `AlreadyAnswered`, `UnresolvedConflicts` (I-85), **confirmed 2026-11-22**, CD-28a/b re-rendered, **442 classes**; Batch A I-86 – I-93 (nine routes, `AuthRouter → AdminSvc` «call» for the rejected federated callback, four error codes), **confirmed 2026-12-21**, CD-28a/b re-rendered, **444 classes**) |

## 10. Validation Record (Batch 1)

| Check | Result |
|---|---|
| mermaid-cli 11.16.0 render of CD-00a, CD-00b, CD-01a, CD-01b, CD-02a – CD-02d | 8 / 8 OK (CD-00b re-rendered 2026-11-20 after I-65 and 2026-11-21 after I-81: OK, level order unchanged) |
| Every association, aggregation and composition has two valid multiplicities (C-3) | 101 / 101 |
| No multiplicity on any generalization (C-13) | 13 / 13 |
| Every composition has whole `1` and a part that is not an aggregate root or stub (C-9) | 36 / 36 (plus 1 aggregation: Sprint ◇ Ticket) |
| Every association has a role name | 101 / 101 |
| Each class has exactly one home diagram (C-1) | 77 classes, 0 duplicates |
| Conceptual coverage of the ERD | 63 / 82 tables shown; the other 19 (tokens, logs, quotas, jobs, standups, paste events, run files) are modelled at the specification level |
| SOLID gate (§7.1), conceptual rows | Pass for CD-01a – CD-02d (details per panel in `SDD_04b1_Conceptual.md`) |

Batches 2 – 8 have their own validation records in their part files. With Batch 7 the specification level maps **82 / 82** tables (21 + 11 + 15 + 8 + 9 + 18). Batch 8 adds the adapter-level check: each of the 82 tables is written by exactly one of the 48 persistence adapters of the realization catalogue (CD-25 §1.4), and the 7 row classes of CD-27b match the DDL column for column. Across CD-03c and Batches 2 – 8 there are **430** classes, each with one home; CD-28 adds 12 (10 + `QuizRouter`, I-75, + `NotificationRouter`, I-83) (**442**); Batch A adds `FlowClaims` (CD-25b) and `FederatedOutcome` (CD-26b) (I-87, **444**, 0 duplicates; `SDD_04b9` §9). I-61 – I-93 add operations, parameters, return types, handler registrations, one rate rule, three error codes and two DAG edges only, no table; I-75 and I-83 add one class each. While validating Batch 2, the checker was corrected: its relationship pattern had no `-->` alternative, so directed associations were not checked and dependencies were counted as generalizations. It now parses all seven relationship forms and fails if any relationship line goes unparsed. Batch 1 was re-run with the corrected checker with no change, because Batch 1 uses no directed associations or dependencies.

The checks are run by `check.py` and `coverage.py` (kept with the team's tooling, not part of the deliverable); Batch 8 adds `gates.py` (ADR-032 call matrix, lock-order monotonicity, SOLID rows). Layout note: the upward event edges were moved from CD-00b into the table in §3.2, because Mermaid ranks nodes by edge direction and the mixed directions broke the level order.

## 11. Decisions

| # | Decision | Status |
|---|---|---|
| B-1 | Specification-primary hybrid; CD-27 exemplar; mapping tables; scripted coverage check | Approved 2026-11-18 |
| B-2 | Non-persistence ports in `services/ports/` | Approved 2026-11-18 |
| B-3 | ChatSvc added to the service list; SDD_03 diagrams unchanged | Approved 2026-11-18 |
| B-4 | Narrow per-service Unit of Work Protocols | Approved 2026-11-18 |
| B-5 | Exact-range multiplicities where fixed by the SRS or the ERD | Approved 2026-11-18 |
| B-6 | Synchronous in-process dispatch, same transaction, depth cap 5 | Approved 2026-11-18 |
| B-7 | `import-linter` layer contracts in CI | Approved 2026-11-18 |
| B-8 | Service dependency DAG recorded as ADR-032 | Approved 2026-11-18 → `ARCHITECTURE.md` |
| P-13 | CD-01 and CD-02 delivered as lettered panels (2 + 4) to respect C-1 (about 15 classes per diagram); also applied to CD-10, CD-11, CD-12, CD-13, CD-18 | Approved 2026-11-18 |
| I-25 | Learner — Portfolio `1 — 0..1` (ERD-00) | Approved 2026-11-18 |
| I-26 | Ticket template — AC versions / test suites `0..*` {≥ 1 for a story}; enforced by PublicationPolicy (CD-11a) | Approved 2026-11-18 |
| P-14 | Enumerations listed in a table per package instead of drawn | **Superseded 2026-11-18** by the team decision: package diagrams name enum types in signatures only; all enumerations are drawn as «enumeration» boxes in CD-03a/b; the per-package tables stay as an index |
| I-27 – I-32 | Enrollment initialization through `EnrollmentCreated`; shift changes via ClockSvc; pure guards with `TransitionContext`; split job ports; multiplicities fixed at the specification level; virtual refresh-token family | Approved 2026-11-18 (with Batches 2 – 3) |
| P-15 | Shared core types (`domain/shared/`) drawn in CD-03c instead of CD-25; CD-25 dedicated to ports and adapters | Approved 2026-11-18 |
| I-33 | `EffectKind` literals provisional; locked when Package J (CD-19) is designed | Confirmed 2026-11-18; closed by I-39 |
| P-16 | Package-specific ports drawn with their package (`DiffEngine` CD-14a, `SandboxRunner` CD-15b); cross-cutting ports and all adapters stay in CD-25 | Approved 2026-11-18 |
| I-34 – I-38 | `MainAdvanced` → ReviewSvc revalidation; partial loading of `Codebase`; rounds recorded per policy (`recordsRound`); redaction before storage; `BugTicketFactory` in Package G | Confirmed 2026-11-18 (`SDD_04b4` §5) |
| P-17 | LLM adapters (`GeminiProvider`, `GroqProvider`) drawn in CD-17d with the `LLMProvider` port and decorators | Approved 2026-11-18 |
| I-39 – I-42 | `EffectKind` locked at 5 literals (`handoff_draft` removed, CD-03a updated); learner actions reach `SignalMatcher` through domain events or the API; skip guards before defer guards; turn persisted through ChatSvc | Confirmed 2026-11-18 (`SDD_04b5` §4); 6-operation `MessageRepository` and `EventInstanceRepository` accepted |
| P-18 | `MetricsSvc` drawn with its operations in CD-21c (stub in CD-26); package-owned read ports `KnowledgeCheckStatusReader` (CD-20) and `PortfolioReader` (CD-21c) drawn with their package | Approved 2026-11-18 |
| I-43 – I-46 | Knowledge check created through `KnowledgeCheckUnlocked` (KanbanSvc → QuizSvc); portfolio created by MetricsSvc on `UserRegistered`; MT-6 input carries attempt 1's percentage and averaged metrics store their item count as denominator; `KnowledgeCheck` is the lock boundary of its attempts | Confirmed 2026-11-18 (`SDD_04b6` §4), with the `PortfolioSlug` type name |
| P-19 | Registered diagram IDs kept for Packages M – O: CD-22 = M, CD-23a/b = N, CD-24a – c = O (locked stubs already point there) | Approved 2026-11-18 |
| P-20 | `NotifySvc`, `AdminSvc`, `CertSvc` drawn with their package; single-owner ports `Mailer` (CD-22), `Signer` and `CertificateReader` (CD-24c) drawn with their package | Approved 2026-11-18 |
| I-47 – I-51 | Audit entries written by AdminSvc's `AuditRecorder` from `AuditableEvent`s; quota rule (main allowance, then Mentor reserve); per-turn `UsageTag` and `LlmUsageLog` in `services/ports/`; exam-bank authoring through CertSvc; reschedule = cancel + new booking with a new code | Confirmed 2026-11-18 (`SDD_04b7` §5) |
| P-21 | Record the global lock order as **ADR-033** (core chain Enrollment → Sprint → Ticket → PullRequest → Codebase → Job; extended ranks; up-front `LockSet`; `FOR NO KEY UPDATE`; CI guard) | **Approved 2026-11-19** → `ARCHITECTURE.md` ADR-033 |
| P-22 | CD-25, CD-26, CD-27 delivered as panels CD-25a – c, CD-26a – d, CD-27a/b | **Approved 2026-11-19** |
| I-52 – I-56 | Extended lock ranks and up-front acquisition; `FOR NO KEY UPDATE` and ascending-id locking; domain-owned `RandomSource` (CD-24a label); one Unit of Work with narrow views and joined calls; `KanbanSvc.lockScope()` | **Confirmed 2026-11-19** (`SDD_04b8` §5) |
| P-23 | `api/` entry points become SDD_04 classes: CD-28a/b "API Layer & Routers" (`WebSocketGateway`, `AuthRouter`, `EnrollmentRouter`, `KanbanRouter`, `WorkspaceRouter`, `ReviewRouter`, `MetricsRouter` + `ApiRouter`, `RequestGuard`, `ErrorMapper`); raised by the SDD_03 UML 2.5 refactor (D-9) | **Approved option (b) 2026-11-20; CD-28 approved and locked 2026-11-20** (`SDD_04b9`) |
| I-57 – I-60 | Lockout as `RateLimiter` rules `login_failures` and `account_lock` + `RateLimiter.reset`; service query operations for the routers (`IdentitySvc.profile`, `EnrollSvc.catalog` / `access` / `onboarding` / `genesisArtifact` with port `ObjectStore`, `KanbanSvc.board`, `SnapshotSvc.runStatus`, `ReviewSvc.pullRequest`, `MetricsSvc.learnerMetrics`); first `standup_prompt` job inserted by `completeOnboarding`; `LearnerStatus` as the eligibility input of `EnrollmentEligibility` / `EnrollmentFactory` | **Confirmed 2026-11-20** (`SDD_04b9` §6; locked diagrams keep their text, as I-53) |
| I-61 | `TicketMoved` (T2, learner ticket) handled by SnapshotSvc, which opens the working copy in the move transaction; replaces the same-level call drawn in SEQ-16 rev. 1 (ADR-032). CD-26 §2.5 SnapshotSvc handlers + `TicketMoved`; §3.2 row added | **Confirmed 2026-11-20** (`SDD_03c` §6.6) |
| I-62 | `SnapshotSvc.workingCopyView(learnerId, ticketId)`, `fileView(learnerId, copyId, path)` (queries), `recordPaste(learnerId, copyId, path, charCount)` «C»; `WorkspaceRouter.openWorkingCopy` / `file` / `recordPaste` «C» with routes GET `/api/tickets/{id}/working-copy`, GET `/api/working-copies/{id}/files?path=`, POST `/api/working-copies/{id}/pastes`; `ErrorMapper`: `ReadOnlyFile` → 403, `RepoLimitExceeded` → 413 | **Confirmed 2026-11-20** (`SDD_03c` §6.6; CD-28b re-rendered) |
| I-63 | **Closes SDD_03 gap G-5.** Learner-facing KanbanSvc / SnapshotSvc operations carry the learner id and check ownership (and, for SnapshotSvc, the workspace gate) with `EnrollSvc.access` before locking. Signature sync: `SnapshotSvc.diffSummary(learnerId, copyId)`, `updateFromMain(learnerId, copyId)`; `SaveFile` command gains `learnerId`; CD-28 R-3: resource-scoped routes pass `claims.userId` and the service checks; the CD-28b «call» `WorkspaceRouter → EnrollSvc.access` applies to `workspace(enrollmentId)` only | **Confirmed 2026-11-20** (`SDD_03c` §6.6; CD-28 R-3 and §4 updated) |
| I-64 | `KanbanSvc.alternativeWorkCandidates(enrollmentId) list~TicketId~` (query); `assignAlternativeWork(enrollmentId) TicketId [0..1]`; `progressPeer(ticketId, from) PeerStepResult` (`moved` · `unchanged` · `held`); tool `assign_buffer_task` executes `KanbanSvc.moveTicket(Actor.agent(scrum_master), ticketId, to_do)` (T1) | **Confirmed 2026-11-20** (`SDD_03c` §6.6) |
| I-65 | **ReviewSvc ownership and activity.** New downward edge ReviewSvc → EnrollSvc («call» `access` · `recordActivity`, L4 → L2, ADR-032 rule 1); I-63 applied to `ReviewSvc.submit` / `reply` / `resolve` / `withdraw` / `pullRequest` (learner id first); `SnapshotSvc.buildSnapshot(learnerId, copyId) PreparedRevision` checks ownership, workspace gate, `canSubmitPr()` and base = current `main` before any S3 write. Sync: CD-00b edge (drawn, re-rendered 2026-11-20), CD-26 §2.5 ReviewSvc "Calls" + EnrollSvc, CD-26c `buildSnapshot` signature | **Confirmed 2026-11-20** (`SDD_03d` §7.7, Phase 5 lock) |
| I-66 | `ReviewSvc.reviewContext(revisionId) ReviewTurnContext [0..1]` (query: none when the revision is no longer current; full diff, incremental diff + earlier comments, or acknowledgement-only); `PullRequestRepository.forComment(commentId) PullRequest` (6 → 7 operations, accepted like the other aggregate repositories); the gate-only acknowledgement runs as an immediately due `review_round` job without tools; T4 = `KanbanSvc.moveTicket(Actor.system(), ticketId, code_review)` (`applyReviewOutcome` covers T5 – T8); an off-shift review job is moved with `Job.suspend()` → `resume(dueAt)` | **Confirmed 2026-11-20** (`SDD_03d` §7.7, Phase 5 lock) |
| I-67 | SnapshotSvc's `TicketMoved` handler (I-61) also archives the ticket's working copy on T7 (Done); the QA Automation announcement turn runs in the `qa_run` job (`SandboxRunHandler`) after `recordQa`, before the commit; `ReviewSvc.prepareQa` runs in the approval transaction, so the `qa_run` job is a plain sandbox job. Sync: §3.2 `TicketMoved` row, CD-18b `qa_run` handler note | **Confirmed 2026-11-20** (`SDD_03d` §7.7, Phase 5 lock) |
| I-68 | **Live-turn Unit of Work.** For a live turn, `AgentOrchestrator` opens one Unit of Work through `UnitOfWorkFactory` after the LLM stages, for the persist step only (`ChatSvc.markQueued`, the authorized tools, `ChatSvc.persistTurn`), and commits it; a scheduled turn joins the handler's `jobUow` (I-55). No transaction or row lock spans an LLM call; `WebSocketGateway` never opens a Unit of Work. Sync: CD-17b walkthrough "Persistence" (+ `AgentOrchestrator ..> UnitOfWorkFactory «use»`, live turns only); §5 rule 6 | **Confirmed 2026-11-20** (`SDD_03e` §8.4, Phase 6 lock) |
| I-69 | **Watchdog cancel per message.** `JobScheduling.cancelPending(enrollmentId, kind, reason, key: DedupeKey [0..1]) int`; the `chat_reply_watchdog` dedupe key is `chat_reply_watchdog:{learnerMessageId}`; `ChatSvc.persistTurn` cancels only the watchdog of the message it answers. Sync: CD-18a signature (`jobs.dedupe_key` exists, no schema change) | **Confirmed 2026-11-20** (`SDD_03e` §8.4, Phase 6 lock) |
| I-70 | **Reply link and queued release.** `LearnerMessage.markAnswered(reply)` creates the one `MessageReply` of any learner message (routed or queued) and sets status `answered` only for a queued message (`ck_msg_queued`); a `persistTurn` answering a queued group locks the messages in ascending id order (86), marks each one and notifies `queued_replies_released` through NotifySvc (FR-105); a canned turn for a queued group answers none and ensures the next `release_queued` job (I-8); aggregates loaded with `getForUpdate` are written at commit (Identity Map), so `MessageRepository` needs no `save`. Sync: CD-17a walkthrough, CD-26c ChatSvc note | **Confirmed 2026-11-20** (`SDD_03e` §8.4, Phase 6 lock) |
| I-71 | **Pending-reply query.** `ChatSvc.pendingTrigger(messageIds) TurnTrigger [0..1]` (query; none when every message has a reply or, for the watchdog, is queued) and `MessageRepository.byIds(ids) list~LearnerMessage~` (unlocked read; 6 → 7 operations, accepted like I-66), called by `ChatReplyWatchdogHandler` and `QueuedReplyHandler` before the LLM call. Sync: CD-26c ChatSvc (+1 query), CD-17a `MessageRepository` (+1) | **Confirmed 2026-11-20** (`SDD_03e` §8.4, Phase 6 lock) |
| I-72 | **Event scheduling on `SprintStarted`.** EventSvc registers a `SprintStarted` handler (KanbanSvc L3 → EventSvc L4, same-UoW domain event) that calls `scheduleEvents(enrollmentId, sprintId)` for sprint numbers ≥ 2. Sync: §3.2 row; CD-13 §2.5 `SprintStarted` row; CD-26 §2.5 EventSvc handlers | **Confirmed 2026-11-20** (`SDD_03f` §9.4, Phase 7 lock) |
| I-73 | **Event patch to `main`.** `SnapshotSvc.applyEventPatch(enrollmentId, patch: PatchRef, eventId) MainRevisionId` builds `head.manifest.overlay(patch files)` under the codebase lock (80) from the version's immutable content-addressed patch blobs and calls `Codebase.advance(source = event_patch)`; no S3 write, because the authored patch files are already stored in S3 under `content/{version_id}/…` at content publication (FR-101, SDD_04a §16.2). Sync: CD-26c SnapshotSvc (+1 operation), CD-26d «call» label EventSvc → SnapshotSvc, CD-19c `main_patch` row | **Confirmed 2026-11-20** (`SDD_03f` §9.4, Phase 7 lock) |
| I-74 | **Announcement fallback.** `EventSvc.markAnnounced(eventId, cardPosted: bool)`; when no valid PM card was posted, EventSvc posts the authored announcement through `ChatSvc.postSystemCard` before recording `announcedB`. Sync: CD-26d signature | **Confirmed 2026-11-20** (`SDD_03f` §9.4, Phase 7 lock) |
| I-75 | **`QuizRouter` «boundary» (CD-28).** `currentAttempt(checkId) AttemptView`, `answer(attemptId, body: AnswerRequest) AnswerFeedback`, `startRetake(checkId) QuizAttemptId`; routes GET `/api/knowledge-checks/{id}/attempts/current`, POST `/api/attempts/{id}/answers`, POST `/api/knowledge-checks/{id}/attempts` (guard A, C on writes, R, T); «call» QuizSvc with `claims.userId` (R-3). `AttemptView` returns the next unanswered question or, with no open attempt and attempt 1 submitted, the results. Sync: CD-28b (+1 class, re-rendered 2026-11-21; 440 → 441), CD-28 §4 route rows (added) | **Confirmed 2026-11-21** (`SDD_03g` §10.3, Phase 8 lock) |
| I-76 | **`KnowledgeCheckRepository.forAttempt(attemptId) KnowledgeCheck`** (unlocked read; 4 → 5 operations, accepted like I-66 `forComment`), so QuizSvc finds the check and its enrollment before locking. Sync: CD-20 `KnowledgeCheckRepository`; no schema change | **Confirmed 2026-11-21** (`SDD_03g` §10.3, Phase 8 lock) |
| I-77 | **`Sprint.unlockKnowledgeCheck(at: WallInstant)`** records `KnowledgeCheckUnlocked` (I-43), because `AggregateRoot.recordEvent` is protected (CD-03c). Sync: CD-13c `Sprint` (+1 operation) | **Confirmed 2026-11-21** (`SDD_03g` §10.3, Phase 8 lock) |
| I-78 | **`EnrollSvc.advanceSprint(enrollmentId, sprintNo)`**: `Enrollment.advanceSprint(no)` under the held lock 40, called by KanbanSvc in the gate transaction (L3 → L2, ADR-032 rule 1; existing edge). Sync: CD-26c EnrollSvc (+1 operation), «call» label KanbanSvc → EnrollSvc `recordActivity · complete · advanceSprint` | **Confirmed 2026-11-21** (`SDD_03g` §10.3, Phase 8 lock) |
| I-79 | **Public tab operations; one 404 for a malformed slug.** `MetricsRouter.publicDeliverables(slug, enrollmentId) DeliverablesPage`, `publicCollaboration(slug, enrollmentId, cursor) CollaborationPage` (GET `/api/public/portfolios/{slug}/deliverables?enrollment`, `/collaboration?enrollment&cursor`) → `MetricsSvc.publicDeliverables` / `publicCollaboration` → `PortfolioReader.deliverables` / `collaboration`. The public `MetricsRouter` operations take the slug as path text; MetricsSvc parses it and a rejected slug is `NotFound` (404), not 422 (exception to CD-28 R-4). Sync: CD-21c `MetricsSvc` (+2), CD-28b `MetricsRouter` (+2, `publicPortfolio(slug: str)`, re-rendered 2026-11-21), CD-28 §4 two route rows, R-4 exception | **Confirmed 2026-11-21** (`SDD_03h` §11.3, Phase 9 lock) |
| I-80 | **Projection status through the recompute job.** `MetricsSvc.onEnrollmentStatus` writes no projection row in the producer's transaction; it ensures one pending `metric_recompute`, and `recompute` removes a Withdrawn projection or upserts the status from `EnrollSvc.summary`. Reason: SEQ-43's final-sprint transaction holds job rows at rank 100 when `EnrollmentCompleted` is dispatched, so an in-transaction projection upsert (rank 90) would raise `LockOrderViolation` (ADR-033). Sync: CD-21c operation table; §3.2 row; SEQ-43 walkthrough sentence (updated 2026-11-21) | **Confirmed 2026-11-21** (`SDD_03h` §11.3, Phase 9 lock) |
| I-81 | **`EnrollSvc.summary(enrollmentId) EnrollmentSummary`** (query, no lock: learner id, status, simulation title, track) and the downward edge MetricsSvc → EnrollSvc «call» `summary` (L5 → L2, ADR-032 rule 1). Sync: CD-26c `EnrollSvc` (+1), CD-26 §2.5 MetricsSvc "Calls", CD-00b edge (drawn and re-rendered 2026-11-21) | **Confirmed 2026-11-21** (`SDD_03h` §11.3, Phase 9 lock) |
| I-82 | **Public-route throttle.** `RequestGuard.throttleClient(client: ClientInfo) None` with the new `RateRule` `public_per_ip` (subject = client IP; default 100 / 1 min, configurable), applied to the public `MetricsRouter` routes. Sync: CD-28a `RequestGuard` (4 → 5, re-rendered 2026-11-21), CD-25a rule table (+1 row), CD-28 §4 guard column | **Confirmed 2026-11-21** (`SDD_03h` §11.3, Phase 9 lock) |
| I-83 | **`NotificationRouter` «boundary» (CD-28a; closes SDD_02c DN-6, notification part).** `list(cursor [0..1]) NotificationPage`, `markRead(id)`, `markAllRead()`, `setDigest(body: DigestRequest)`; routes GET `/api/notifications?cursor`, POST `/api/notifications/{id}/read`, POST `/api/notifications/read-all`, PUT `/api/notifications/digest`; «call» `NotifySvc.inbox` · `markRead` · `markAllRead` and `IdentitySvc.setDigestPreference(userId, enabled)` (writes `users.email_digest_enabled`). New query `NotifySvc.inbox(userId, cursor) NotificationPage`; `NotificationInbox.list(userId, page)` (2 → 3 operations, uses `ix_nt_user`). Sync: CD-28a (+1 class, re-rendered 2026-11-22; 441 → 442), CD-22 `NotifySvc` (+1 query), CD-10 `IdentitySvc` (+1); no schema change | **Confirmed 2026-11-22** (`SDD_02c` §8.1 DN-6, Part 1 lock) |
| I-84 | **Per-file conflict resolution (closes DN-6, resolution part; DN-11).** `WorkspaceRouter.resolveConflict(copyId, body: ResolveRequest) ConflictView`; route POST `/api/working-copies/{id}/conflicts/resolve` → `SnapshotSvc.resolveConflict(learnerId, copyId, path, resolution, content [0..1])` → `WorkingCopy.resolve` with `RepoLimits`; `WorkingCopy.canSubmitPr()` is false while any conflict is unresolved. Sync: CD-28b `WorkspaceRouter` (+1 operation, re-rendered 2026-11-22), CD-26c `SnapshotSvc` signature; `working_copy_files.resolution` exists, no schema change | **Confirmed 2026-11-22** (`SDD_02c` §8.1 DN-6 / DN-11, Part 1 lock) |
| I-85 | **Three 409 error codes.** `EmailTaken` (registration with an existing email, DN-1), `AlreadyAnswered` (second standup answer to one prompt, DN-8), `UnresolvedConflicts` (Submit PR with an unresolved conflicting file, DN-11); each has an error-catalog entry with cause and corrective action (NFR-22). Sync: CD-28 §5 `ErrorMapper` table | **Confirmed 2026-11-22** (`SDD_02c` §8.1, Part 1 lock) |
| I-86 – I-93 | **CD-28 amendment Batch A (G-UI-5 rows 1 – 7 and 24).** I-86 `AuthRouter.resendVerification` → `IdentitySvc.resendVerification` with rate rule `verify_resend` (1 / 60 s per user); I-87 `federatedStart` / `federatedCallback` «S» with the signed 10-minute flow cookie `ws_oidc` (`TokenIssuer.issueFlow` / `verifyFlow`, `FlowClaims`, domain-only `FlowPurpose`), `IdentitySvc.beginFederated`, changed `loginFederated(…, flow, client) FederatedOutcome`; I-88 `pendingLink` / `linkFederated` (password before linking, `ProviderAlreadyLinked` 409); I-89 `EnrollmentRouter.myEnrollments` → `EnrollSvc.enrollments` → `EnrollmentRepository.forLearner` (Withdrawn left out); I-90 `KanbanRouter.sprints` → `KanbanSvc.sprints` → `SprintRepository.forEnrollment` + `KnowledgeCheckStatus.checkId`; I-91 `EnrollmentRouter.resume` → `EnrollSvc.resumeByLearner` (Active = no-op, else 409 `IllegalEnrollmentTransition`); I-92 `EnrollmentRouter.shift` → `EnrollSvc.shiftStatus` (via ClockSvc); I-93 error codes `FederatedFlowInvalid` 401, `IdpUnavailable` 503, `ProviderAlreadyLinked` 409, `IllegalEnrollmentTransition` 409, redirect keys for the two browser routes, and the rejected-callback security event recorded by `AuthRouter` (kind `csrf_failure`). Q-A1 signed cookies (no table), Q-A2 resume semantics, Q-A3 Withdrawn excluded, Q-A4 repository landing after the H-03 step 7 check. Sync: CD-28a/b, CD-25a rule table, CD-25b, CD-26b, CD-26c, CD-12a, CD-13c, CD-20, CD-03b (re-drawn); no schema, SRS or ADR change; 442 → **444** classes | **Confirmed 2026-12-21** (`SDD_04b9` §6) |
