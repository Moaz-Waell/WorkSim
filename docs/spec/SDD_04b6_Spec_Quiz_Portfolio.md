# WorkSim — SDD §4, Step 4B: Class Diagrams — Batch 6: Specification Level (Packages K, L)

> Part of `claude/SDD_04_Class_Diagram.md` (index: conventions C-1 – C-13, CD-00, package catalogue, patterns, SOLID gate, UML standards). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-032 · SDD_03 (locked) · SDD_04a rev. 2 (locked) · Batches 1 – 5 and CD-03 (locked). Notation: `SDD_04b2` §1. Enumerations: CD-03b (`AttemptStatus`, `MetricInputKind`, `MetricCode`, `Visibility`). Shared core types: CD-03c. Every diagram is validated with mermaid-cli 11.
> **Status:** **approved and locked 2026-11-18** (P-18 approved; I-43 – I-46 and the `PortfolioSlug` type name confirmed). **Amendment 2026-12-21 (I-90, CD-28 Batch A, confirmed; `SDD_04b9` §6):** `KnowledgeCheckStatus` gains `checkId: KnowledgeCheckId [0..1]`, so the dashboard can open the sprint's check; CD-20 re-drawn (mermaid-cli 11.16.0: OK). Contents: **CD-20** Package K (Knowledge Checks), **CD-21a – c** Package L (Performance Metrics & Public Portfolio).

**Layers in this batch.** All classes are `domain/` classes except the repository and read-port Protocols (`repositories/`) and `MetricsSvc` (`services/`). `MetricsSvc` is drawn with its package at the team's request (P-18); CD-26 will show it as a stub.

---

## 1. Package K — Knowledge Checks (CD-20)

### 1.1 CD-20 — `KnowledgeCheck` aggregate, attempts, seeded draw and grading

```mermaid
classDiagram
    direction TB
    class Enrollment {
        <<stub · CD-12a>>
    }
    class Sprint {
        <<stub · CD-13c>>
    }
    class Question {
        <<stub · CD-11b>>
    }
    class AnswerOption {
        <<stub · CD-11b>>
    }
    class KnowledgeCheck {
        <<aggregate root · append-only>>
        -id: KnowledgeCheckId
        -enrollmentId: EnrollmentId
        -sprintId: SprintId
        -createdAt: WallInstant
        +openAttempt() QuizAttempt [0..1]
        +startAttempt(seed: QuizSeed, draw: list~AttemptQuestion~) QuizAttempt
        +answer(attemptNo: int, question: Question, optionId: OptionId, at: WallInstant) AnswerFeedback
        +scoreOfRecord() Percent [0..1]
        +status() KnowledgeCheckStatus
    }
    class QuizAttempt {
        <<entity · frozen>>
        -attemptNo: int
        -seed: QuizSeed
        -status: AttemptStatus
        -scorePct: Percent [0..1]
        +/isScoreOfRecord: bool
        -startedAt: WallInstant
        -submittedAt: WallInstant [0..1]
        +nextQuestion() AttemptQuestion [0..1]
        +record(question: Question, optionId: OptionId, at: WallInstant) AnswerFeedback
        +isSubmitted() bool
    }
    class AttemptQuestion {
        <<entity · append-only>>
        -position: int
        -questionId: QuestionId
        -optionOrder: list~OptionId~
    }
    class AttemptAnswer {
        <<entity · append-only>>
        -questionId: QuestionId
        -optionId: OptionId
        -isCorrect: bool
        -answeredAt: WallInstant
    }
    class QuizSeed {
        <<value object>>
        +value: int
        +forFirstAttempt(enrollmentId: EnrollmentId, sprintId: SprintId)$ QuizSeed
        +fresh(rng: SecureRandom)$ QuizSeed
    }
    class QuestionDrawer {
        <<policy>>
        +draw(bank: list~Question~, count: int, seed: QuizSeed) list~AttemptQuestion~
    }
    class AnswerFeedback {
        <<value object>>
        +correct: bool
        +explanation: str
        +relatedTicketId: TicketId [0..1]
        +attemptSubmitted: bool
        +scorePct: Percent [0..1]
    }
    class KnowledgeCheckStatus {
        <<value object>>
        +exists: bool
        +checkId: KnowledgeCheckId [0..1]
        +firstAttemptSubmitted: bool
        +scoreOfRecord: Percent [0..1]
    }
    class KnowledgeCheckRepository {
        <<interface>>
        +get(id: KnowledgeCheckId) KnowledgeCheck
        +getForUpdate(id: KnowledgeCheckId) KnowledgeCheck
        +bySprint(sprintId: SprintId) KnowledgeCheck [0..1]
        +add(check: KnowledgeCheck) None
    }
    class KnowledgeCheckStatusReader {
        <<interface>>
        +status(sprintId: SprintId) KnowledgeCheckStatus
    }

    KnowledgeCheck "0..*" --> "1" Enrollment : enrollmentId
    KnowledgeCheck "0..1" --> "1" Sprint : sprintId {one per sprint · created when the gate unlocks}
    KnowledgeCheck "1" *-- "0..*" QuizAttempt : attempts {numbered from 1 · at most 1 in progress}
    QuizAttempt "1" *-- "1" QuizSeed : seed {derived for attempt 1 · random for retakes}
    QuizAttempt "1" *-- "5..8" AttemptQuestion : draw {ordered by position · count from the sprint template}
    QuizAttempt "1" *-- "0..8" AttemptAnswer : answers {final once given · one per drawn question}
    AttemptQuestion "0..*" --> "1" Question : questionId
    AttemptAnswer "0..*" --> "1" Question : questionId {drawn in this attempt}
    AttemptAnswer "0..*" --> "1" AnswerOption : optionId
    QuestionDrawer ..> Question : «use»
    QuestionDrawer ..> QuizSeed : «use»
    QuestionDrawer ..> AttemptQuestion : «create»
    QuizAttempt ..> AnswerFeedback : «create»
    KnowledgeCheckRepository ..> KnowledgeCheck : «use»
    KnowledgeCheckStatusReader ..> KnowledgeCheckStatus : «create»

    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Sprint fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Question fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style AnswerOption fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Aggregate and lock (I-46).** `KnowledgeCheck` is the aggregate root: one per sprint (`knowledge_checks.sprint_id` unique), its row append-only. Its attempts are parts. QuizSvc locks the check (`getForUpdate`) before it starts an attempt or records an answer, so the check enforces both attempt rules itself:
  - attempts are numbered 1, 2, 3, … with no gaps (`ux_qa_number`);
  - at most one attempt is in progress (`ux_qa_one_open`).
- **Creation (FR-78, I-43).** The check is created when the sprint gate unlocks: every required story and every incident Done, and no check yet. KanbanSvc's gate job raises `KnowledgeCheckUnlocked`; QuizSvc handles it in the same Unit of Work, creates the check and notifies the learner (`knowledge_check_ready`, FR-105).
- **Seeded draw (I-14).** The draw is stored per attempt, not per check:
  - `QuestionDrawer.draw()` takes the sprint's question bank from the pinned version (`ContentCatalog`, CD-11a), the authored count (5 – 8, `SprintTemplate.quizQuestionCount`) and a `QuizSeed`. It spreads the questions across the sprint's tickets and shuffles each question's options.
  - The result is a list of `AttemptQuestion`s: position, question and option order.
  - Attempt 1 uses `QuizSeed.forFirstAttempt(enrollment, sprint)`, a value derived from the two ids, so attempt 1 has the same questions whenever it starts. A retake uses `QuizSeed.fresh(rng)` from the `SecureRandom` port.
  - The drawer is deterministic for a given seed, so a draw can be reproduced in tests.
- **Answering (FR-79, FR-80).** `KnowledgeCheck.answer()` passes the answer to the open attempt. `QuizAttempt.record()` accepts only a drawn, still-unanswered question, grades it with `Question.isCorrect()` (CD-11b) and appends an `AttemptAnswer`. Answers are final. It returns `AnswerFeedback`: correct or not, the authored explanation, and the related sprint ticket. The answer key never leaves the domain before the answer.
- **Submission and score of record (FR-81, I-15).** When the last drawn question is answered, the attempt submits itself (no Submit button): `scorePct` = correct ÷ drawn × 100, `submittedAt` set, then frozen. `/isScoreOfRecord` is derived (`attempt_no = 1`, a generated column), so no code path can move the score of record to a retake. Attempt 1's submission raises `QuizAttemptSubmitted`, which inserts the `sprint_gate_check` job (index §3.2).
- **Read port.** `KnowledgeCheckStatusReader.status(sprint)` returns whether the check exists, its id when it does (`checkId`, I-90), whether attempt 1 is submitted, and its score. `KanbanSvc.sprints` (I-90) reads it per sprint for the dashboard's "Take Sprint n knowledge check" action. KanbanSvc's gate reads it (CD-13c); MetricsSvc reads it for the MT-6 input (I-45). Neither caller depends on QuizSvc (ADR-032 rule 3).

### 1.2 Domain events (Package K)

| Event | Handlers (same Unit of Work) |
|---|---|
| `KnowledgeCheckCreated` | None; QuizSvc calls NotifySvc (`knowledge_check_ready`); the post-commit publisher sends `quiz.available` |
| `QuizAnswerRecorded` | None; QuizSvc calls EnrollSvc (L2, downward) to record learner activity (FR-69) |
| `QuizAttemptSubmitted` (`isScoreOfRecord`) | KanbanSvc inserts `sprint_gate_check`, attempt 1 only (index §3.2) |

Handled by QuizSvc: `KnowledgeCheckUnlocked` (KanbanSvc, L3, I-43).

### 1.3 Implementation mapping (CD-20)

| Domain class | Module | SQL table(s) | Mapper | Repository (realizes) |
|---|---|---|---|---|
| `KnowledgeCheck` | `app/domain/quiz/check.py` | `knowledge_checks` (append-only) | `KnowledgeCheckMapper` (whole aggregate) | `SqlAlchemyKnowledgeCheckRepository` (`KnowledgeCheckRepository`): `getForUpdate` = `SELECT … FOR UPDATE` on the check row; `bySprint` uses the unique `sprint_id` |
| `QuizAttempt`, `QuizSeed` | `app/domain/quiz/check.py` | `quiz_attempts` (frozen once submitted; `seed` → `QuizSeed`; `is_score_of_record` generated, never written by the mapper) | same | same |
| `AttemptQuestion` | `app/domain/quiz/check.py` | `attempt_questions` (append-only; `option_order` `uuid[]` → `list~OptionId~`) | same (insert only) | same |
| `AttemptAnswer` | `app/domain/quiz/check.py` | `attempt_answers` (append-only) | same (insert only) | same |
| `QuestionDrawer`, `AnswerFeedback` | `app/domain/quiz/draw.py`, `feedback.py` | — (pure; the draw is stored as `attempt_questions`) | — | — |
| `KnowledgeCheckStatus` | `app/domain/quiz/status.py` | read: `knowledge_checks` + `quiz_attempts` (`attempt_no = 1`) | — | `SqlAlchemyKnowledgeCheckStatusReader` (`KnowledgeCheckStatusReader`) |

### 1.4 Traceability and SOLID gate

**Traceability.** FR-30, FR-69, FR-78 – FR-81, FR-105, NFR-19, UI-49 – UI-51, App. B MT-6 · ADR-003, ADR-014, ADR-018, ADR-032 · SEQ-42, SEQ-43 · ERD-09 (`knowledge_checks`, `quiz_attempts`, `attempt_questions`, `attempt_answers`) · I-14, I-15.

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-20 | The check owns attempt numbering and the one-open rule; the attempt owns grading and submission; the drawer owns the draw; feedback is a value | Questions, explanations and counts are authored data; the draw rule is one policy behind one operation | No subtypes | `KnowledgeCheckRepository` (4) for QuizSvc; `KnowledgeCheckStatusReader` (1) for KanbanSvc and MetricsSvc, which never see the write port | Pure domain; randomness enters only as a `QuizSeed` built by the service from the `SecureRandom` port | **Pass** |

---

## 2. Package L — Performance Metrics & Public Portfolio (CD-21)

### 2.1 CD-21a — Metric inputs (watermark sequence) and snapshots

```mermaid
classDiagram
    direction TB
    class Enrollment {
        <<stub · CD-12a>>
    }
    class MetricInput {
        <<entity · append-only>>
        -id: MetricInputId
        -enrollmentId: EnrollmentId
        -kind: MetricInputKind
        -source: SourceRef
        -facts: MetricFacts
        -recordedAt: WallInstant
    }
    class MetricFacts {
        <<value object>>
        +values: Map~str, Any~
        +flag(name: str) bool
        +number(name: str) Decimal [0..1]
    }
    class MetricInputFactory {
        <<factory>>
        +create(event: DomainEvent, extra: MetricFacts) MetricInput [0..1]
    }
    class MetricInputLog {
        <<interface>>
        +append(input: MetricInput) bool
        +upTo(enrollmentId: EnrollmentId, watermark: MetricInputId) list~MetricInput~
        +latestId(enrollmentId: EnrollmentId) MetricInputId [0..1]
    }
    class MetricSnapshot {
        <<aggregate root · append-only>>
        -id: MetricSnapshotId
        -enrollmentId: EnrollmentId
        -watermark: MetricInputId
        -formulaVersion: str
        -computedAt: WallInstant
        +value(code: MetricCode) MetricValue
    }
    class MetricValue {
        <<entity · append-only>>
        -metric: MetricCode
        -value: Percent [0..1]
        -numerator: Decimal [0..1]
        -denominator: Decimal [0..1]
        +isAvailable() bool
    }
    class MetricSnapshotRepository {
        <<interface>>
        +add(snapshot: MetricSnapshot) None
        +latest(enrollmentId: EnrollmentId) MetricSnapshot [0..1]
    }

    MetricInput "0..*" --> "1" Enrollment : enrollmentId {ordered by id · one per source fact}
    MetricInput "1" *-- "1" MetricFacts : facts
    MetricSnapshot "0..*" --> "1" Enrollment : enrollmentId {one per watermark}
    MetricSnapshot "0..1" --> "1" MetricInput : watermark {highest input included}
    MetricSnapshot "1" *-- "7" MetricValue : values {one per MetricCode}
    MetricInputFactory ..> MetricInput : «create»
    MetricInputLog ..> MetricInput : «use»
    MetricSnapshotRepository ..> MetricSnapshot : «use»

    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **One input sequence (ADR-029, I-19).** Every fact a metric needs is a `MetricInput`, appended in the same transaction as the fact itself. Its identity `id` is a global running number, so the highest id included in a computation is the **watermark**.
- **Inputs from events.** Producers never write inputs themselves. MetricsSvc handles their domain events (index §3.2) and `MetricInputFactory.create()` maps each to its kind, its source (`SourceRef` = table and id) and the `MetricFacts` the formula needs (FR-50: copied, so metrics can be computed from this table alone):

| `MetricInputKind` | From event (publisher) | Facts (examples) | Feeds |
|---|---|---|---|
| `gate_result` | `GatePassed`, `GateFailed` (ReviewSvc) | `passed`, `purpose` | MT-3 |
| `review_round` | `ReviewRecorded` (ReviewSvc; counted rounds only, I-36) | `pr_id`, `round_no` | MT-2 |
| `qa_result` | `QaPassed`, `QaFailed` (ReviewSvc) | `pr_id`, `passed`, `first` | MT-1 |
| `pr_merged` | `PrMerged` (ReviewSvc) | `pr_id` | MT-2 |
| `ticket_done` | `TicketDone` (KanbanSvc; learner tickets) | `on_time` | MT-4 |
| `event_resolved` | `EventResolved` (EventSvc) | `ack_b`, `action`, `resolve_b`, `target_b`, `comms` | MT-5 |
| `sprint_closed` | `SprintClosed` (KanbanSvc) | `sprint_no`, `first_attempt_pct` (I-45) | MT-6 |
| `standup_prompted`, `standup_answered` «S» | `StandupPrompted`, `StandupAnswered` (KanbanSvc) | `business_date` | MT-7 |

- **Idempotent append.** `MetricInputLog.append()` returns `false` when the same fact is already recorded (`ux_mi_source` on kind, table and id), so a replayed event never counts twice. In the same transaction MetricsSvc ensures one pending `metric_recompute(enrollment)` job (coalesced, ADR-029).
- **Snapshots (FR-82, ADR-014).** A `MetricSnapshot` is one computation at watermark W with its formula version (`appB@rev-f`). It holds exactly 7 `MetricValue`s, one per `MetricCode`, and is never changed (`ux_ms_watermark`: one per enrollment and watermark).
- **Not yet available (I-16).** A `MetricValue` with no value is shown as "Not yet available", never 0 or 100. The value may be empty only when the denominator is empty or 0 (`ck_mv_available`).

### 2.2 CD-21b — Metric calculators (Strategy)

```mermaid
classDiagram
    direction TB
    class MetricInput {
        <<stub · CD-21a>>
    }
    class MetricSnapshot {
        <<stub · CD-21a>>
    }
    class MetricSuite {
        <<policy>>
        +formulaVersion: str = appB@rev-f
        +compute(enrollmentId: EnrollmentId, inputs: InputSet) MetricSnapshot
    }
    class MetricCalculator {
        <<interface>>
        +code() MetricCode
        +compute(inputs: InputSet) MetricResult
    }
    class InputSet {
        <<value object>>
        +watermark: MetricInputId
        +ofKind(kind: MetricInputKind) list~MetricInput~
    }
    class MetricResult {
        <<value object>>
        +value: Percent [0..1]
        +numerator: Decimal [0..1]
        +denominator: Decimal [0..1]
        +ratio(numerator: Decimal, denominator: Decimal)$ MetricResult
        +ofItems(value: Decimal, count: int)$ MetricResult
        +notAvailable()$ MetricResult
        +isAvailable() bool
    }
    class Mt1FirstPassQa {
        <<policy>>
    }
    class Mt2ReviewEfficiency {
        <<policy>>
        -penaltyPerRound: int = 25
    }
    class Mt3GatePass {
        <<policy>>
    }
    class Mt4OnTimeDelivery {
        <<policy>>
    }
    class Mt5AgileAdaptability {
        <<policy>>
        -weights: Mt5Weights = 0.25 · 0.25 · 0.35 · 0.15
        -ackZeroAt: BusinessDuration = 8 business h
        -resolveZeroFactor: int = 3
    }
    class Mt6KnowledgeScore {
        <<policy>>
    }
    class Mt7Participation {
        <<policy>>
    }

    MetricCalculator <|.. Mt1FirstPassQa
    MetricCalculator <|.. Mt2ReviewEfficiency
    MetricCalculator <|.. Mt3GatePass
    MetricCalculator <|.. Mt4OnTimeDelivery
    MetricCalculator <|.. Mt5AgileAdaptability
    MetricCalculator <|.. Mt6KnowledgeScore
    MetricCalculator <|.. Mt7Participation
    MetricSuite "1" *-- "7" MetricCalculator : calculators {one per MetricCode}
    InputSet "0..*" o-- "0..*" MetricInput : inputs {one enrollment · id up to the watermark}
    MetricSuite ..> InputSet : «use»
    MetricSuite ..> MetricSnapshot : «create»
    MetricCalculator ..> InputSet : «use»
    MetricCalculator ..> MetricResult : «create»

    style MetricInput fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style MetricSnapshot fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Mt7Participation fill:#FFF8E1,stroke:#F9A825
```

**Walkthrough.**
- **Strategy and registry.** `MetricSuite` holds one `MetricCalculator` per `MetricCode`, registered in the composition root. `compute()` gives each calculator the same `InputSet`: every input of the enrollment up to the watermark, read in one REPEATABLE READ snapshot (SEQ-44). It assembles the 7 results into a new `MetricSnapshot`. MetricsSvc never branches on the metric code.
- **Special Case (I-16).** Every calculator returns a `MetricResult`, never an exception, for an empty input. `ratio(n, 0)` and `ofItems(v, 0)` return `notAvailable()`, stored as an empty value. The seven formulas (Appendix B):

| Code | Strategy | Computation | Result |
|---|---|---|---|
| MT-1 | `Mt1FirstPassQa` | `qa_result` with `first`: passed ÷ PRs that reached QA × 100; superseded runs never produce an input (SEQ-30) | `ratio` |
| MT-2 | `Mt2ReviewEfficiency` | max(0, 100 − 25 × (average counted rounds per merged PR − 1)); rounds per FR-47(a), (f), (i) | `ofItems` (merged PRs) |
| MT-3 | `Mt3GatePass` | `gate_result` with `purpose = submission`: passed ÷ submitted × 100; revalidation runs excluded (SEQ-31) | `ratio` |
| MT-4 | `Mt4OnTimeDelivery` | learner `ticket_done`: on time ÷ Done × 100; deadlines in business time, pauses excluded | `ratio` |
| MT-5 | `Mt5AgileAdaptability` | per resolved event 0.25·Ack + 0.25·Action + 0.35·Resolve + 0.15·Comms; Ack falls linearly to 0 at 8 business hours, Resolve to 0 at 3 × the target; then the mean; skipped events have no input | `ofItems` (resolved events) |
| MT-6 | `Mt6KnowledgeScore` | mean of `first_attempt_pct` over closed sprints | `ofItems` (closed sprints) |
| MT-7 «S» | `Mt7Participation` | answered ÷ prompted × 100; with standups disabled there are no prompts, so it is Not yet available | `ratio` |

- **Stored form (I-45).** Ratio metrics store numerator and denominator (shown under "How this is calculated", UI-53). For MT-2, MT-5 and MT-6 the numerator stays empty and the denominator stores the number of items averaged, so `ck_mv_available` reads the same way for all seven.
- **Formula version.** `MetricSuite.formulaVersion` is stored on every snapshot, so a value can always be traced to the Appendix B revision that produced it.

### 2.3 CD-21c — Portfolio, projection (read model), public reader and `MetricsSvc`

```mermaid
classDiagram
    direction TB
    class User {
        <<stub · CD-10a>>
    }
    class Enrollment {
        <<stub · CD-12a>>
    }
    class MetricSnapshot {
        <<stub · CD-21a>>
    }
    class Portfolio {
        <<aggregate root>>
        -id: PortfolioId
        -userId: UserId
        -slug: PortfolioSlug
        -visibility: Visibility
        -slugChangedAt: WallInstant [0..1]
        -createdAt: WallInstant
        +changeSlug(slug: PortfolioSlug, now: WallInstant, policy: SlugChangePolicy) None
        +setVisibility(visibility: Visibility) None
        +isPublic() bool
    }
    class PortfolioSlug {
        <<value object>>
        +value: str
        +parse(text: str)$ PortfolioSlug
        +random(rng: SecureRandom)$ PortfolioSlug
    }
    class SlugChangePolicy {
        <<policy>>
        +minInterval: Duration = 30 days
        +check(lastChange: WallInstant [0..1], now: WallInstant) None
    }
    class PortfolioProjection {
        <<read model>>
        -enrollmentId: EnrollmentId
        -portfolioId: PortfolioId
        -latestSnapshotId: MetricSnapshotId [0..1]
        -watermark: MetricInputId
        -simulationTitle: str
        -track: TrackType
        -enrollmentStatus: EnrollmentStatus
        -summary: ProjectionSummary
        -updatedAt: WallInstant
        +isCurrent(latest: MetricInputId) bool
    }
    class ProjectionSummary {
        <<value object>>
        +mergedPrs: int
        +eventsHandled: int
        +scoresOfRecord: list~SprintScore~
        +pasteEvents: int [0..1]
    }
    class PortfolioRepository {
        <<interface>>
        +getForUpdate(userId: UserId) Portfolio
        +slugTaken(slug: PortfolioSlug) bool
        +add(portfolio: Portfolio) None
        +save(portfolio: Portfolio) None
    }
    class PortfolioProjectionRepository {
        <<interface>>
        +watermark(enrollmentId: EnrollmentId) MetricInputId [0..1]
        +upsert(projection: PortfolioProjection) None
        +remove(enrollmentId: EnrollmentId) None
    }
    class PortfolioReader {
        <<interface>>
        +publicBySlug(slug: PortfolioSlug) PublicPortfolioView [0..1]
        +deliverables(slug: PortfolioSlug, enrollmentId: EnrollmentId) DeliverablesPage [0..1]
        +collaboration(slug: PortfolioSlug, enrollmentId: EnrollmentId, cursor: Cursor [0..1]) CollaborationPage [0..1]
    }
    class PublicPortfolioView {
        <<value object>>
        +header: ProfileHeader
        +enrollments: list~PortfolioProjection~
        +metrics: Map~EnrollmentId, MetricSnapshot~
    }
    class MetricsSvc {
        <<service>>
        +recordInput(event: DomainEvent) None
        +recompute(enrollmentId: EnrollmentId) None
        +onEnrollmentStatus(enrollmentId: EnrollmentId, status: EnrollmentStatus) None
        +createPortfolio(userId: UserId) PortfolioId
        +changeSlug(userId: UserId, text: str) None
        +setVisibility(userId: UserId, visibility: Visibility) None
        +publicPortfolio(slug: str) PublicPortfolioView [0..1]
    }

    Portfolio "0..1" --> "1" User : userId {learners only}
    Portfolio "1" *-- "1" PortfolioSlug : slug {unique · old slugs are not kept}
    PortfolioProjection "0..1" --> "1" Enrollment : enrollmentId {never a withdrawn enrollment}
    PortfolioProjection "0..*" --> "1" Portfolio : portfolioId
    PortfolioProjection "0..*" --> "0..1" MetricSnapshot : latestSnapshotId
    PortfolioProjection "1" *-- "1" ProjectionSummary : summary
    Portfolio ..> SlugChangePolicy : «use»
    PortfolioRepository ..> Portfolio : «use»
    PortfolioProjectionRepository ..> PortfolioProjection : «use»
    PortfolioReader ..> PublicPortfolioView : «create»
    MetricsSvc ..> PortfolioRepository : «use»
    MetricsSvc ..> PortfolioProjectionRepository : «use»
    MetricsSvc ..> PortfolioReader : «use»

    style User fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style Enrollment fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
    style MetricSnapshot fill:#ECEFF1,stroke:#90A4AE,stroke-dasharray:3 3
```

**Walkthrough.**
- **Portfolio (FR-84, FR-85, I-44).** One per learner, created by MetricsSvc on `UserRegistered` in the registration transaction: Private, with a random `PortfolioSlug`. `setVisibility()` switches the whole portfolio between Private and Public; nothing is hidden selectively.
- **Slug rules.**
  - `PortfolioSlug.parse()` accepts 3 – 30 lowercase letters, digits or hyphens (`ck_pf_slug`).
  - Uniqueness is case-insensitive (`citext` unique); MetricsSvc checks `slugTaken()` and the unique index backs it.
  - `Portfolio.changeSlug()` asks `SlugChangePolicy` first: at most one change per 30 days of wall time, otherwise `SlugChangeTooSoon` (a `DomainError`, NFR-22). `slugChangedAt` empty means never changed.
  - The old slug is not kept, so it returns 404 (I-18).
- **Projection (ADR-029, FR-83).** `PortfolioProjection` is the read model of one non-withdrawn enrollment: simulation, track, status, summary (merged PRs, events handled, scores of record, «C» paste count shown as information only) and the latest snapshot. MetricsSvc upserts it in the recompute transaction. A withdrawn enrollment's projection is removed (`ck_pp_status`, FR-15). `isCurrent(latest)` compares the stored watermark with the latest input id, so an unchanged enrollment is not recomputed.
- **Public reads (SEQ-46).** `PortfolioReader` is the only port the recruiter path uses. It never computes, it only reads the projection and the immutable records it points to:
  - `publicBySlug()` returns nothing in every unavailable case: unknown or old slug, Private, suspended or deleted account (FR-100). One 404, so a visitor cannot tell the cases apart.
  - `deliverables()` and `collaboration()` check visibility again on every call. Collaboration logs exclude #mentor (I-17); QA results show only test names and categories (FR-48).
- **`MetricsSvc` (L5, P-18).**

| Operation | Called by | Does |
|---|---|---|
| `recordInput(event)` | Event handlers (index §3.2) | `MetricInputFactory` → `MetricInputLog.append()`; ensures one pending `metric_recompute` |
| `recompute(enrollment)` | `metric_recompute` job (SEQ-44) | Withdrawn → remove the projection; current watermark → nothing to do; otherwise `MetricSuite.compute()` over `upTo(W)`, add the snapshot, upsert the projection, all in one transaction under the job lease (ADR-023) |
| `onEnrollmentStatus(enrollment, status)` | `EnrollmentCompleted`, `EnrollmentWithdrawn` | Update the projection's status, or remove it |
| `createPortfolio(user)` | `UserRegistered` (I-44) | Private portfolio with a random slug |
| `changeSlug(user, text)`, `setVisibility(user, v)` | API (UI-55) | Lock the portfolio (`getForUpdate`), apply the rule, save |
| `publicPortfolio(slug)` | API (SEQ-46) | `PortfolioSlug.parse()`, then `PortfolioReader` |

### 2.4 Domain events (Package L)

| Event | Handlers (same Unit of Work) |
|---|---|
| `MetricsRecomputed` | None in the domain; `PostCommitPublisher` sends `metrics.updated` to `enrollment:{id}` (ADR-020) |
| `PortfolioSlugChanged`, `PortfolioVisibilityChanged` | None; the next public request reads the new state (`no-store`) |

Handled by MetricsSvc: every row of the index §3.2 table with handler MetricsSvc, plus `UserRegistered` (IdentitySvc, L1, I-44).

### 2.5 Implementation mapping (CD-21)

| Domain class | Module | SQL table(s) | Mapper | Repository (realizes) |
|---|---|---|---|---|
| `MetricInput`, `MetricFacts`, `MetricInputFactory` | `app/domain/metrics/inputs.py` | `metric_inputs` (append-only; `source_table` + `source_id` → `SourceRef`; `facts` jsonb → `MetricFacts`) | `MetricInputMapper` | `SqlAlchemyMetricInputLog` (`MetricInputLog`): `append` = `INSERT … ON CONFLICT (kind, source_table, source_id) DO NOTHING`; `upTo` and `latestId` use `ix_mi_enrollment` |
| `MetricSnapshot`, `MetricValue` | `app/domain/metrics/snapshot.py` | `metric_snapshots`, `metric_values` (both append-only) | `MetricSnapshotMapper` (whole aggregate) | `SqlAlchemyMetricSnapshotRepository` (`MetricSnapshotRepository`): `latest` uses `ux_ms_watermark` |
| `MetricSuite`, `MetricCalculator` + 7 calculators, `InputSet`, `MetricResult` | `app/domain/metrics/suite.py`, `calculators/mt1.py` … `mt7.py` | — (pure; results stored as `metric_values`) | — | — |
| `Portfolio`, `PortfolioSlug`, `SlugChangePolicy` | `app/domain/metrics/portfolio.py` | `portfolios` (`slug` citext → `PortfolioSlug`) | `PortfolioMapper` | `SqlAlchemyPortfolioRepository` (`PortfolioRepository`): `slugTaken` uses the unique `slug` index |
| `PortfolioProjection`, `ProjectionSummary` | `app/domain/metrics/projection.py` | `portfolio_projections` (read model; `summary` jsonb → `ProjectionSummary`) | `PortfolioProjectionMapper` | `SqlAlchemyPortfolioProjectionRepository` (`PortfolioProjectionRepository`): `upsert` = `INSERT … ON CONFLICT (enrollment_id) DO UPDATE` |
| `PublicPortfolioView` (+ `DeliverablesPage`, `CollaborationPage`) | `app/repositories/queries.py` | reads `portfolios`, `users`, `portfolio_projections`, `metric_snapshots`, `metric_values`, PR and chat tables; `ix_pp_portfolio` | — | `SqlAlchemyPortfolioReader` (`PortfolioReader`) |
| `MetricsSvc` | `app/services/metrics.py` | through its narrow UoW (B-4) | — | — |

### 2.6 Traceability and SOLID gate

**Traceability.** FR-15, FR-50, FR-54, FR-82 – FR-88, FR-100, NFR-01, NFR-15, NFR-18, NFR-19, NFR-22, UI-52 – UI-55, App. B (MT-1 – MT-7) · ADR-014, ADR-019, ADR-020, ADR-022, ADR-023, ADR-026, ADR-028, ADR-029, ADR-032 · SEQ-44, SEQ-46 · ERD-10 (`metric_inputs`, `metric_snapshots`, `metric_values`, `portfolios`, `portfolio_projections`) · I-16 – I-19.

| Panel | S | O | L | I | D | Result |
|---|---|---|---|---|---|---|
| CD-21a | Inputs record facts, snapshots record results, the factory only maps events to inputs | A new input is a `MetricInputKind` literal plus one factory mapping | No subtypes | `MetricInputLog` (3) and `MetricSnapshotRepository` (2) are separate | No persistence or clock types | **Pass** |
| CD-21b | One formula per calculator; the suite only assembles | A new metric is a `MetricCode` literal, a calculator and a registration | All 7 calculators are substitutable; each returns a `MetricResult` and never raises on empty input | `MetricCalculator` has 2 operations | Calculators read only `InputSet`: no repository, no clock, no LLM (ADR-014) | **Pass** |
| CD-21c | Portfolio settings, slug rule, read model, public query and orchestration are separate classes | New summary fields extend `ProjectionSummary`; new public tabs add reader operations | No subtypes | Write ports (`PortfolioRepository` 4, `PortfolioProjectionRepository` 3) and the read port (`PortfolioReader` 3) are separate (CQRS-lite) | `MetricsSvc` depends only on Protocols; the public path never reaches a write port | **Pass** |

---

## 3. Batch 6 Validation

| Check | Result |
|---|---|
| mermaid-cli 11.16.0 render: CD-20, CD-21a, CD-21b, CD-21c | 4 / 4 OK |
| Associations, aggregations and compositions with two valid multiplicities and a role name (C-3) | 22 / 22 |
| Generalizations, realizations and dependencies with no multiplicity (C-13); every dependency stereotyped | 0 + 7 + 20 / 27 |
| Compositions with whole `1` and a part that is not an aggregate root or stub (C-9) | 9 / 9 (plus 1 aggregation: `InputSet` ◇ `MetricInput`) |
| One home per class (C-1) | 38 classes in Batch 6; 298 across CD-03c and Batches 2 – 6, 0 duplicates (`Slug`, a type of CD-11a, is not reused: the portfolio type is `PortfolioSlug`, confirmed by the team) |
| Stub labels point to the class's real home diagram | All correct (CD-10a, CD-11b, CD-12a, CD-13c, CD-21a) |
| Exact-range multiplicities (B-5) | `AttemptQuestion` `5..8`, `AttemptAnswer` `0..8`, `MetricValue` `7`, `MetricCalculator` `7` |
| ERD coverage at the specification level | ERD-09 (4) + ERD-10 (5) = **9 tables** mapped; running total: **64 / 82** |
| SOLID gate | 4 / 4 panels pass |

## 4. Points for Review (decided 2026-11-18)

| # | Item | Decision |
|---|---|---|
| P-18 | Homes of `MetricsSvc` and the package read ports | **Approved:** `MetricsSvc` is drawn with its operations in CD-21c (as requested); CD-26 will show it as a stub and draw only its Unit of Work and DAG position. As P-16 does for single-package ports, `KnowledgeCheckStatusReader` is drawn in CD-20 and `PortfolioReader` in CD-21c; CD-25 lists them as references. |
| I-43 | Who creates the knowledge check | **Confirmed:** KanbanSvc runs the gate job (CD-13c) and may not call QuizSvc (both L3, ADR-032). It reads `KnowledgeCheckStatusReader`; when every required story and incident is Done and no check exists, it raises `KnowledgeCheckUnlocked`. QuizSvc handles it in the same Unit of Work: creates the check (idempotent: `bySprint` + unique `sprint_id`) and notifies the learner. SEQ-42 (drawn with EnrollSvc → QuizSvc) stays as locked, like I-27. |
| I-44 | Who creates the portfolio | **Confirmed:** Package L belongs to MetricsSvc (L5), which IdentitySvc (L1) may not call. MetricsSvc handles `UserRegistered` (learner role) in the registration transaction and creates a Private portfolio with a random slug. Data Dictionary Part 3 `portfolios.user_id` source cell updated. |
| I-45 | MT-6 input and stored form of averaged metrics | **Confirmed:** On `SprintClosed`, MetricsSvc copies attempt 1's percentage from `KnowledgeCheckStatusReader` into the `sprint_closed` facts (`{"sprint_no": 2, "first_attempt_pct": 83.33}`). For MT-2, MT-5 and MT-6 the numerator stays empty and the denominator stores the number of items averaged. Data Dictionary Part 3 `metric_inputs.facts` examples extended. |
| I-46 | Lock boundary of attempts | **Confirmed:** `KnowledgeCheck` is the lock boundary: QuizSvc locks the check row before an answer or a new attempt (stronger than SEQ-42's attempt lock, same effect). Attempt numbering and "at most one in progress" are domain rules, backed by `ux_qa_number` and `ux_qa_one_open`. |
