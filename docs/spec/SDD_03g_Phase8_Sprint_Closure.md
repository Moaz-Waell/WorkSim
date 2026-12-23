# WorkSim — SDD §3: Detailed Sequence Diagrams — Phase 8: Sprint Closure

> Part of `claude/SDD_03_Sequence_Diagrams.md` (index: scope, catalogue, conventions D-1 – D-12, design decisions, SRS impact). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-033 · SDD_04 (locked 2026-11-19) + CD-28 (locked 2026-11-20) + I-57 – I-74 (confirmed 2026-11-20). Every diagram is validated with mermaid-cli 11.16.0 and the D-10 activation check.
> **Status:** **approved and locked 2026-11-21.** Phase 8 was released by the team and refactored to UML 2.5 notation (D-8 – D-12) on 2026-11-21: **SEQ-42 rev. 2 and SEQ-43 rev. 2 supersede rev. 1** (locked 2026-11-15). Behaviour (ADR-003, ADR-014, FR-30, FR-78 – FR-81, I-13 – I-15) is unchanged unless a revision note says otherwise; the team confirmed the SEQ-43 rev. 2 pause behaviour (`sprint_gate_check` is not suspended, as the locked CD-18b row says). Amendments **I-75 – I-78** (§10.3) **confirmed 2026-11-21**; CD-28b re-rendered with `QuizRouter` (I-75). **Walkthrough sync 2026-11-21 (Phase 9 lock):** the SEQ-43 walkthrough (steps 62–68) states that `EnrollmentCompleted` makes MetricsSvc ensure the recompute that updates the projection status (**I-80**, confirmed 2026-11-21 with `SDD_03h`); no diagram, step or lock rank changed.

**Notation used in this part (index §2.2).** Lifelines are `instanceName : ClassName` with the SDD_04 or CD-28 class; lifelines outside WorkSim's code are marked *external*. Permanent objects (routers, services, ports, repositories, job handlers, the dispatcher) sit in the header with dashed lifelines and no X. A Unit of Work opened for one API call (`openUow`, `answerUow`, `retakeUow`) is ephemeral: «create» `open()` … «destroy» `close()` with the UML X (D-11). A job's Unit of Work (`jobUow`) is opened by `JobScheduler` before the handler runs (SEQ-01), so it is a permanent lifeline, as in SEQ-37 and SEQ-40. Every synchronous call has one activation bar; domain operations on an aggregate the service holds are self-calls (D-10). Event handlers run inside the committing Unit of Work (I-55); row locks are taken through `UnitOfWork.lock(LockSet)` or the repository `getForUpdate` (CD-25c lock guard), never by a stacked call.

**Who runs the gate (CD-13c, CD-18b).** Rev. 1 drew `EnrollSvc` evaluating the gate and calling `QuizSvc` and `EventSvc`. Under ADR-032 that cannot be: EnrollSvc is L2 and may not call L3 or L4 services. The locked class design gives the gate to **KanbanSvc** (`checkSprintGate`, called by `SprintGateCheckHandler`), which owns `Sprint`, `SprintGateSpec` and `CarryOverPolicy`. Every reaction that belongs to another service is a same-transaction domain event (index §3.2): `KnowledgeCheckUnlocked` → QuizSvc (I-43), `SprintStarted` → EventSvc (I-72), `SprintClosed` → MetricsSvc (I-45), `QuizAttemptSubmitted` → KanbanSvc. EnrollSvc is called downward only, for the enrollment's own state (`complete`, `advanceSprint`).

**Lock order (ADR-033).** Enrollment 40 → Sprint 50 (ascending id) → Ticket 60 (ascending) → KnowledgeCheck 89 → Job 100 (ascending, F-7). Gate: 40 → 50 → 60 → 100 (CD-26 §2.7 row 41). Unlock: 40 → 50 → (check insert) → 100 (row 39). Answer: 40 → 89 → 100 (row 40, F-4). Open and retake: 89.

---

## 10. Phase 8 — Sprint Closure (Package C)

Both diagrams follow ADR-003 and FR-30:
- A sprint is **progress-gated**. It closes only when (a) every required story is Done, (b) every incident is Done, and (c) the sprint's knowledge check has been submitted (attempt 1 fully answered, I-15).
- Soft deadlines never block anything: missing one only lowers MT-4 and triggers a PM nudge (FR-28).
- Knowledge checks are untimed, the first attempt is the score of record, and wrong answers never block progression (FR-78 – FR-81, ADR-014).

**One job, three outcomes.** A single job kind, `sprint_gate_check(enrollment, sprint N)`, drives both diagrams. It is inserted by KanbanSvc's `TicketDone` handler whenever a story or incident reaches Done (SEQ-30, SEQ-40) and by its `QuizAttemptSubmitted` handler when attempt 1 is submitted (SEQ-42 ②). `KanbanSvc.checkSprintGate` evaluates `SprintGateSpec` under one `LockSet`:
- (a) or (b) fails → nothing happens;
- only (c) fails and no check exists → `KnowledgeCheckUnlocked` (SEQ-42 ①);
- only (c) fails and attempt 1 is not yet submitted → nothing happens;
- all pass → the sprint closes (SEQ-43).

Every run re-reads the current state under the lock, so duplicate runs are harmless (ADR-023).

### SEQ-42: Sprint Knowledge Check

**Scope:** unlocking the sprint's check once every required story and incident is Done, taking it one question at a time with immediate feedback, storing the first attempt as the score of record, and optional practice retakes.

> **rev. 2 (2026-11-21, UML 2.5 refactor; approved and locked 2026-11-21):** the unlock is drawn with the locked class design: `SprintGateCheckHandler` → `KanbanSvc.checkSprintGate` (CD-13c, CD-18b) reads `KnowledgeCheckStatusReader` and records `KnowledgeCheckUnlocked` on the sprint, which QuizSvc handles in the same Unit of Work (I-43); the attempt flows are `QuizSvc.currentAttempt` / `answer` / `startRetake` (CD-26c) behind the new `QuizRouter` (I-75) on the `KnowledgeCheck` aggregate (CD-20). **Changed from rev. 1:** (1) rev. 1 drew `EnrollSvc` → `QuizSvc`, an upward call that ADR-032 forbids; the gate is KanbanSvc's and the creation is QuizSvc's reaction to `KnowledgeCheckUnlocked` (I-43, already confirmed); (2) the draw is stored **per attempt**, not at check creation (CD-20): attempt 1 is drawn on first open with `QuizSeed.forFirstAttempt(enrollment, sprint)`, a seed derived from the two ids, so it always shows the same questions, exactly as I-14 requires; (3) the lock boundary is the `KnowledgeCheck` row (I-46), not the attempt, and the answer transaction takes the enrollment first (40 → 89, F-4); (4) the gate job after attempt 1 is inserted by KanbanSvc's `QuizAttemptSubmitted` handler (index §3.2), not by QuizSvc; (5) ownership is checked with `EnrollSvc.access` before any lock (CD-28 R-3). Behaviour unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor learner as Learner
    participant web as web : WebApp
    participant quizRouter as quizRouter : QuizRouter
    participant gateHandler as gateHandler : SprintGateCheckHandler
    participant dispatcher as dispatcher : DomainEventDispatcher
    participant kanbanSvc as kanbanSvc : KanbanSvc
    participant checkStatus as checkStatus : KnowledgeCheckStatusReader
    participant quizSvc as quizSvc : QuizSvc
    participant checks as checks : KnowledgeCheckRepository
    participant catalog as catalog : ContentCatalog
    participant random as random : SecureRandom
    participant enrollSvc as enrollSvc : EnrollSvc
    participant notifySvc as notifySvc : NotifySvc
    participant jobs as jobs : JobScheduling
    participant jobUow as jobUow : UnitOfWork
    participant publisher as publisher : EventPublisher

    Note over learner,publisher: ① Unlock (FR-78, I-43) · ref SEQ-01 · sprint_gate_check(sprint N) became due · inserted by KanbanSvc's TicketDone handler when a story or incident reaches Done (ref SEQ-30 ③, SEQ-40 ⑤) · the job's Unit of Work
    gateHandler->>+kanbanSvc: checkSprintGate(enrollmentId, sprintNo)
    Note over kanbanSvc: ref SEQ-43 steps 2–11 · LockSet Enrollment 40 → Sprint N (and N + 1) 50 · Sprint N re-read under the lock · tickets.forSprint
    kanbanSvc->>+checkStatus: status(sprintId)
    checkStatus-->>-kanbanSvc: KnowledgeCheckStatus · exists, firstAttemptSubmitted, scoreOfRecord
    kanbanSvc->>kanbanSvc: result = SprintGateSpec.evaluate(SprintGateInputs) · unmet conditions (FR-30, I-15)
    alt only the knowledge check is unmet and no check exists · every required story and incident Done (FR-78)
        kanbanSvc->>kanbanSvc: sprint.unlockKnowledgeCheck(now) (I-77) · raises KnowledgeCheckUnlocked (I-43)
    else any other result
        Note over kanbanSvc: no unlock · a required story or incident still open, or the check exists with attempt 1 open → gate closed<br/>gate passes → Sprint N closes (ref SEQ-43) · Done is final and no event fires once every required story is Done (FR-72), so an unlock never reverts
    end
    kanbanSvc-->>-gateHandler: SprintGateResult · passed, unmet, completesEnrollment
    gateHandler->>+jobUow: commit() · after job.complete(leaseToken, now) (ref SEQ-01)
    jobUow->>+dispatcher: dispatch([KnowledgeCheckUnlocked], uow)
    dispatcher->>+quizSvc: handle(KnowledgeCheckUnlocked, uow) · registered handler (I-43)
    quizSvc->>+checks: bySprint(sprintId)
    checks-->>-quizSvc: KnowledgeCheck [0..1] · unique sprint_id, so a duplicate job creates nothing
    opt no check for this sprint
        quizSvc->>quizSvc: check = KnowledgeCheck(enrollmentId, sprintId, now) · raises KnowledgeCheckCreated
        quizSvc->>+checks: add(check)
        checks-->>-quizSvc: ok · no draw yet: attempt 1's draw is derived from the ids when it starts (I-14)
        quizSvc->>+notifySvc: notify(learnerId, knowledge_check_ready, facts, enrollmentId)
        notifySvc-->>-quizSvc: NotificationId (FR-105)
    end
    quizSvc-->>-dispatcher: done
    dispatcher-->>-jobUow: KnowledgeCheckCreated has no handler
    jobUow-)publisher: publish(quiz.available, notification.created → enrollment:{id}) · post-commit (ADR-020)
    jobUow-->>-gateHandler: committed | LeaseLost → rollback, the job is retried

    Note over learner,publisher: ② Take the check · untimed, available at any hour, no agent involved (FR-79, UI-49)
    learner->>+web: open the knowledge check
    web->>+quizRouter: currentAttempt(checkId) · GET /api/knowledge-checks/{id}/attempts/current [HTTPS · 443]
    quizRouter->>+quizSvc: currentAttempt(claims.userId, checkId)
    create participant openUow as openUow : UnitOfWork
    quizSvc--)openUow: «create» open()
    quizSvc->>+checks: get(checkId)
    checks-->>-quizSvc: KnowledgeCheck · read without a lock
    quizSvc->>+enrollSvc: access(learnerId, check.enrollmentId)
    enrollSvc-->>-quizSvc: EnrollmentAccess · NotFound for another learner's check (CD-28 R-3)
    quizSvc->>+checks: getForUpdate(checkId) · rank 89
    checks-->>-quizSvc: KnowledgeCheck · numbered attempts, at most one open (I-46)
    alt an attempt is open
        Note over quizSvc: openAttempt().nextQuestion() · resume at the next unanswered question (UI-49)
    else no attempt yet
        quizSvc->>+catalog: version(versionId)
        catalog-->>-quizSvc: pinned SimulationVersion · sprint question bank, quizQuestionCount 5–8 (ADR-018)
        quizSvc->>quizSvc: seed = QuizSeed.forFirstAttempt(enrollmentId, sprintId) · draw = QuestionDrawer.draw(bank, count, seed)
        quizSvc->>quizSvc: check.startAttempt(seed, draw) · attempt 1 in progress · the same questions whenever it starts (I-14)
    else attempt 1 submitted and none open
        Note over quizSvc: results: score of record labelled as such, attempt history, Retake for practice (UI-51)
    end
    quizSvc->>+openUow: commit()
    openUow-->>-quizSvc: committed · new attempt rows written at commit (Identity Map, I-70)
    destroy openUow
    quizSvc-xopenUow: «destroy» close()
    quizSvc-->>-quizRouter: AttemptView · stem and shuffled options, Question k of n, no answer key · or the results
    quizRouter-->>-web: 200
    web-->>-learner: one question at a time, progress indicator, no timer (FR-79, UI-49)

    loop each drawn question
        learner->>+web: choose an option
        web->>+quizRouter: answer(attemptId, body) · POST /api/attempts/{id}/answers + X-CSRF-Token
        quizRouter->>+quizSvc: answer(claims.userId, attemptId, questionId, optionId)
        create participant answerUow as answerUow : UnitOfWork
        quizSvc--)answerUow: «create» open()
        quizSvc->>+checks: forAttempt(attemptId) (I-76)
        checks-->>-quizSvc: KnowledgeCheck · read without a lock
        quizSvc->>+enrollSvc: access(learnerId, check.enrollmentId)
        enrollSvc-->>-quizSvc: EnrollmentAccess · NotFound for another learner's attempt
        quizSvc->>+answerUow: lock(Enrollment ∪ KnowledgeCheck) · 40 → 89 (F-4)
        answerUow-->>-quizSvc: locked
        quizSvc->>+checks: getForUpdate(checkId)
        checks-->>-quizSvc: KnowledgeCheck · already locked (re-lock is a no-op)
        quizSvc->>+catalog: version(versionId)
        catalog-->>-quizSvc: the drawn Question · authored key, explanation, related ticket
        quizSvc->>quizSvc: feedback = check.answer(attemptNo, question, optionId, now)
        Note over quizSvc: QuizAttempt.record · only a drawn, still unanswered question, else rejected (answers are final)<br/>Question.isCorrect · AttemptAnswer appended · raises QuizAnswerRecorded<br/>last drawn question → submitted, scorePct = correct ÷ drawn × 100, frozen · attempt 1 raises QuizAttemptSubmitted (I-15)
        quizSvc->>+enrollSvc: recordActivity(enrollmentId) · meaningful action (FR-69)
        enrollSvc-->>-quizSvc: ok · a Paused enrollment resumes first (ref SEQ-38 ②)
        quizSvc->>+answerUow: commit()
        answerUow->>+dispatcher: dispatch([QuizAnswerRecorded, QuizAttemptSubmitted], uow)
        opt QuizAttemptSubmitted · attempt 1 only (isScoreOfRecord)
            dispatcher->>+kanbanSvc: handle(QuizAttemptSubmitted, uow) · registered handler
            kanbanSvc->>+jobs: add(Job.schedule(sprint_gate_check, immediate))
            jobs-->>-kanbanSvc: ok · rank 100 last · ref SEQ-43
            kanbanSvc-->>-dispatcher: done
        end
        dispatcher-->>-answerUow: QuizAnswerRecorded has no handler
        answerUow-->>-quizSvc: committed
        destroy answerUow
        quizSvc-xanswerUow: «destroy» close()
        quizSvc-->>-quizRouter: AnswerFeedback · correct, explanation, relatedTicketId, attemptSubmitted, scorePct
        quizRouter-->>-web: 200
        web-->>-learner: feedback panel: icon and text, explanation, ticket link (FR-80, UI-50)
    end
    Note over learner,publisher: leaving before the last question keeps the attempt in progress · ② resumes it at the next unanswered question (UI-49)<br/>after the last answer the client re-reads currentAttempt, which returns the results (UI-51)

    opt Retake for practice (UI-51)
        learner->>+web: Retake for practice
        web->>+quizRouter: startRetake(checkId) · POST /api/knowledge-checks/{id}/attempts + X-CSRF-Token
        quizRouter->>+quizSvc: startRetake(claims.userId, checkId)
        create participant retakeUow as retakeUow : UnitOfWork
        quizSvc--)retakeUow: «create» open()
        quizSvc->>+checks: get(checkId)
        checks-->>-quizSvc: KnowledgeCheck · read without a lock
        quizSvc->>+enrollSvc: access(learnerId, check.enrollmentId)
        enrollSvc-->>-quizSvc: EnrollmentAccess
        quizSvc->>+checks: getForUpdate(checkId) · rank 89
        checks-->>-quizSvc: KnowledgeCheck · attempt 1 submitted and none open, else rejected (I-46)
        quizSvc->>+random: seed() · inside QuizSeed.fresh(rng)
        random-->>-quizSvc: int
        quizSvc->>+catalog: version(versionId)
        catalog-->>-quizSvc: the same sprint question bank
        quizSvc->>quizSvc: check.startAttempt(QuizSeed.fresh(rng), QuestionDrawer.draw(bank, count, seed)) · attempt k + 1
        quizSvc->>+retakeUow: commit()
        retakeUow-->>-quizSvc: committed
        destroy retakeUow
        quizSvc-xretakeUow: «destroy» close()
        quizSvc-->>-quizRouter: QuizAttemptId
        quizRouter-->>-web: 201
        web-->>-learner: the new attempt opens through ② · same question loop · score of record unchanged, never blocking (FR-81)
    end
```

**Participant mapping (D-12)**

| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `Learner` (actor) | Learner (human actor, SDD_02) | — | — |
| `web : WebApp` | *external*: Next.js web application | — | `frontend/` |
| `quizRouter : QuizRouter` | `QuizRouter` «boundary» (**I-75**, confirmed 2026-11-21; drawn in CD-28b) | CD-28b | `app/api/routers/quiz.py` |
| `gateHandler : SprintGateCheckHandler` | `SprintGateCheckHandler` (`JobHandler`, row `sprint_gate_check`, does not suspend on pause) | CD-18b | `app/workers/handlers/` |
| `dispatcher : DomainEventDispatcher` | `DomainEventDispatcher` «service» | CD-25c | `app/services/events/dispatcher.py` |
| `kanbanSvc : KanbanSvc` | `KanbanSvc` «service» (L3); also the registered `QuizAttemptSubmitted` handler | CD-26c | `app/services/kanban.py`, `app/services/handlers/kanban.py` |
| `checkStatus : KnowledgeCheckStatusReader` | `KnowledgeCheckStatusReader` «interface», read port | CD-20 | `app/repositories/` |
| `quizSvc : QuizSvc` | `QuizSvc` «service» (L3); also the registered `KnowledgeCheckUnlocked` handler (I-43) | CD-26c | `app/services/quiz.py`, `app/services/handlers/quiz.py` |
| `checks : KnowledgeCheckRepository` | `KnowledgeCheckRepository` «interface» (`QuizUnitOfWork.checks`); `forAttempt` added by **I-76** (confirmed 2026-11-21) | CD-20 | `app/repositories/` |
| `catalog : ContentCatalog` | `ContentCatalog` «interface», read port of published versions | CD-11a | `app/repositories/` |
| `random : SecureRandom` | `SecureRandom` «interface» (realized by `OsSecureRandom`) | CD-25b | `app/services/ports/random.py` |
| `enrollSvc : EnrollSvc` | `EnrollSvc` «service» (L2) | CD-26c | `app/services/enroll.py` |
| `notifySvc : NotifySvc` | `NotifySvc` «service» (L0) | CD-22 | `app/services/notify/service.py` |
| `jobs : JobScheduling` | `JobScheduling` «interface» (`KanbanUnitOfWork.jobs`) | CD-18a | `app/repositories/` |
| `jobUow : UnitOfWork` | `UnitOfWork` «interface», the gate job's transaction opened by `JobScheduler` (SEQ-01), seen as `KanbanUnitOfWork`; QuizSvc's handler joins it (I-55) | CD-25c, CD-26c | `app/repositories/uow.py` |
| `publisher : EventPublisher` | `EventPublisher` «interface» (realized by `RedisEventPublisher`) | CD-25c | `app/services/ports/events.py` |
| `openUow : UnitOfWork` *(ephemeral, open)* | `UnitOfWork` «interface», the `currentAttempt` transaction, seen as `QuizUnitOfWork` | CD-25c, CD-26c | `app/repositories/uow.py` |
| `answerUow : UnitOfWork` *(ephemeral, answer)* | `UnitOfWork` «interface», the `answer` transaction, seen as `QuizUnitOfWork`; EnrollSvc and KanbanSvc's handler join it (I-55) | CD-25c, CD-26c | `app/repositories/uow.py` |
| `retakeUow : UnitOfWork` *(ephemeral, retake)* | `UnitOfWork` «interface», the `startRetake` transaction, seen as `QuizUnitOfWork` | CD-25c, CD-26c | `app/repositories/uow.py` |

Operations used: `KanbanSvc.checkSprintGate`; `KnowledgeCheckStatusReader.status`; `EventHandler.handle`; `DomainEventDispatcher.dispatch`; `KnowledgeCheckRepository.bySprint` / `add` / `get` / `getForUpdate` / `forAttempt` (I-76); `NotifySvc.notify`; `QuizRouter.currentAttempt` / `answer` / `startRetake` (I-75); `QuizSvc.currentAttempt` / `answer` / `startRetake`; `EnrollSvc.access` (I-58) / `recordActivity`; `ContentCatalog.version`; `SecureRandom.seed`; `JobScheduling.add`; `UnitOfWork.lock` / `commit`; `EventPublisher.publish`. Self-calls: `SprintGateSpec.evaluate`, `Sprint.unlockKnowledgeCheck` (I-77), `KnowledgeCheck.openAttempt` (in a note) / `startAttempt` / `answer`, `QuizAttempt.record` + `Question.isCorrect` (in a note), `QuizSeed.forFirstAttempt` / `fresh`, `QuestionDrawer.draw`, `Job.schedule`. Not SDD_04 operations: `open()` / `close()`, `KnowledgeCheck(…)` (aggregate construction), `job.complete` inside `commit` (ref SEQ-01), the HTTP request and status code.

**Walkthrough**

- **Steps 1–6 (gate, ①, FR-78):** the gate job calls `checkSprintGate`. KanbanSvc takes Enrollment 40 → Sprint 50 and reads the sprint's tickets exactly as SEQ-43 steps 2–11 draw it, then reads the check state through QuizSvc's read port (KanbanSvc never calls QuizSvc: same level, ADR-032) and evaluates `SprintGateSpec`. When **only** the knowledge check is unmet and no check exists, `Sprint.unlockKnowledgeCheck` records `KnowledgeCheckUnlocked` (I-43, I-77). Any other result unlocks nothing; a passing gate closes the sprint (SEQ-43).
- **Steps 7–20 (create, I-43):** the handler completes the job under its lease and commits. The dispatcher calls QuizSvc's `KnowledgeCheckUnlocked` handler in the same transaction. `bySprint` plus the unique `sprint_id` make creation idempotent. The check is created with **no draw yet**; the learner is notified (`knowledge_check_ready`, FR-105). After commit `quiz.available` is published to open tabs.
- **Steps 21–40 (open, ②, FR-79):** `currentAttempt` reads the check without a lock, checks ownership with `EnrollSvc.access` (another learner's check is `NotFound`, CD-28 R-3) and then locks the check (89). Three cases:
  - an attempt is open → resume at its next unanswered question (UI-49);
  - no attempt yet → attempt 1 is drawn from the sprint's bank of the **pinned** version (ADR-018): the authored count (5–8), spread across the sprint's tickets, options shuffled, with `QuizSeed.forFirstAttempt`, so it is identical whenever it starts (I-14);
  - attempt 1 submitted and none open → the results (UI-51).
  The client receives one question at a time with "Question k of n"; **the answer key never leaves the server**; there is no timer (FR-79, UI-49).
- **Steps 41–55 (answer, FR-80):** each answer is keyed by the attempt; `forAttempt` (I-76) finds its check without a lock, ownership is checked, then one `LockSet` takes Enrollment 40 → KnowledgeCheck 89 (F-4: the activity record below locks the enrollment). `KnowledgeCheck.answer` passes it to the open attempt: only a drawn, still unanswered question is accepted (**answers are final**), graded with `Question.isCorrect` against the authored key, and appended. The last drawn question submits the attempt (no Submit button, I-15): `scorePct` = correct ÷ drawn × 100, then frozen.
- **Steps 56–57 (activity, FR-69):** an answer is a meaningful action; `recordActivity` runs in the same transaction and resumes a Paused enrollment first (SEQ-38 ②).
- **Steps 58–66 (commit, FR-81):** `QuizAnswerRecorded` has no handler. Attempt 1's `QuizAttemptSubmitted` (`isScoreOfRecord`) makes KanbanSvc insert `sprint_gate_check`, the last write at rank 100 (SEQ-43). Later attempts raise no gate job.
- **Steps 67–69 (feedback, UI-50):** the panel shows correct or incorrect with an icon and text, then the explanation: reinforcing context when correct; the concept explanation and a link to the sprint ticket where it applied when incorrect. The explanations are pre-authored, not written by an LLM. The learner can leave at any point and resume at the next unanswered question.
- **Steps 70–90 (retake, UI-51):** a retake is allowed only when attempt 1 is submitted and no attempt is open (I-46). It is attempt k + 1 with a **fresh** seed from `SecureRandom` and a new draw from the same bank, answered through the same loop. It never changes the score of record (`/isScoreOfRecord` is derived from `attempt_no = 1`, a generated column) and never blocks progression (FR-81).

**Design notes**

- **Deterministic content.** Questions, answer keys and explanations are authored content of the pinned version, and grading is a key comparison. No LLM is involved, so MT-6 is fully deterministic (ADR-014).
- **Stable unlock condition.** Once unlocked, the condition cannot become false again: Done is a final column, and no event fires once every required story is Done (FR-72). The enrollment lock (40) serializes the gate with event fires (SEQ-40 ②).
- **Availability.** The check involves no agent, so it is available at any hour, including off shift.
- **Lock order as acquired:** unlock: 40 → 50 → (check and notification inserts) → 100 (CD-26 §2.7 row 39 lists 40 → 100; the sprint lock comes from the gate's single `LockSet` and keeps the order monotone); open and retake: 89; answer: 40 → 89 → 100 (row 40).

**Traceability**

| Element | Requirements | ADRs / design |
|---|---|---|
| Unlock when required stories and incidents are Done | FR-78, FR-30 | ADR-003, ADR-032, I-43, I-77, CD-13c `SprintGateSpec` |
| 5–8 MCQs from the sprint bank, tagged to tickets; seeded per attempt | FR-78 | ADR-018, I-14, CD-20 `QuestionDrawer`, `QuizSeed` |
| Untimed, one question at a time, resume later | FR-79, UI-49 | I-75 |
| Immediate feedback with explanation and ticket link | FR-80, UI-50 | CD-20 `AnswerFeedback` |
| First attempt = score of record, retakes logged, never blocking | FR-81, UI-51, NFR-19 | ADR-014, I-15, I-46 |
| Answer = meaningful action | FR-69 | ADR-028, SEQ-38 ② |
| Notification | FR-105 | CD-22 |
| Ownership, routes | FR-09, NFR-22 | CD-28 R-3, I-75, I-76 |
| Classes and lock order | — | ADR-031 – ADR-033 (CD-11a, CD-13c, CD-18a/b, CD-20, CD-22, CD-25b/c, CD-26c, CD-28) |

---

### SEQ-43: Sprint Completion Gate & Transition

**Scope:** the atomic gate evaluation after the last open condition is met. It then either advances to Sprint N + 1 (carry-over, sprint start, planning job and, through `SprintStarted`, event scheduling) or marks the enrollment Completed after the final sprint. It also triggers metric recomputation and the optional Scrum Master summary in #general.

> **rev. 2 (2026-11-21, UML 2.5 refactor; approved and locked 2026-11-21):** the gate is `SprintGateCheckHandler` → `KanbanSvc.checkSprintGate` (CD-13c, CD-18b) with `SprintGateSpec`, `CarryOverPolicy`, `Sprint.close` / `start` and `Ticket.carryOver`; the enrollment's own transitions are the downward calls `EnrollSvc.complete` (CD-26c) and `EnrollSvc.advanceSprint` (**I-78**). **Event scheduling for Sprint 2 and later uses the confirmed `SprintStarted` domain event (I-72):** `Sprint.start()` raises it and EventSvc's handler calls `EventSvc.scheduleEvents(enrollmentId, sprintId)` in the gate transaction. **Changed from rev. 1:** (1) KanbanSvc, not EnrollSvc, runs the gate (see the Phase 8 introduction); (2) rev. 1 drew `EnrollSvc` → `EventSvc.schedule_events`, which ADR-032 forbids; it is the `SprintStarted` reaction (I-72); (3) metric recomputation is MetricsSvc's `SprintClosed` handler, which appends the `sprint_closed` input with attempt 1's percentage and ensures one pending `metric_recompute` (I-45, ADR-029), instead of the gate inserting the job; (4) idempotency is checked on the sprint's own status (`Sprint.isActive`) under the lock, instead of the enrollment's current sprint number; (5) rev. 1 said a Paused enrollment suspends the gate job, but the locked handler catalogue (CD-18b row `sprint_gate_check`) does **not** suspend it; rev. 2 follows CD-18b: every job the gate inserts (`sprint_planning`, `event_fire`, `sprint_summary`) is shift- or business-timed and suspends itself when it runs (SEQ-01), so nothing advances on a stopped clock; (6) Sprint N + 1 is started in the gate transaction, so its `startedB` is the origin of its event windows; (7) the summary facts are read by the turn's `ContextBuilder` (SEQ-03), not by the worker. Behaviour otherwise unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    participant gateHandler as gateHandler : SprintGateCheckHandler
    participant summaryHandler as summaryHandler : SprintSummaryHandler
    participant kanbanSvc as kanbanSvc : KanbanSvc
    participant sprints as sprints : SprintRepository
    participant tickets as tickets : TicketRepository
    participant checkStatus as checkStatus : KnowledgeCheckStatusReader
    participant clockSvc as clockSvc : ClockSvc
    participant enrollSvc as enrollSvc : EnrollSvc
    participant enrollments as enrollments : EnrollmentRepository
    participant decisionLog as decisionLog : DecisionLog
    participant jobs as jobs : JobScheduling
    participant notifySvc as notifySvc : NotifySvc
    participant jobUow as jobUow : UnitOfWork
    participant dispatcher as dispatcher : DomainEventDispatcher
    participant eventSvc as eventSvc : EventSvc
    participant metricsSvc as metricsSvc : MetricsSvc
    participant orch as orch : AgentOrchestrator
    participant publisher as publisher : EventPublisher

    Note over gateHandler,publisher: ① Gate (FR-30) · ref SEQ-01 · sprint_gate_check(enrollment, sprint N) became due · inserted on TicketDone (ref SEQ-30 ③, SEQ-40 ⑤) or on attempt 1's submission (ref SEQ-42 ②)<br/>this kind does not suspend on pause (CD-18b): every job it inserts is shift- or business-timed and suspends itself (SEQ-01) · the job's Unit of Work
    gateHandler->>+kanbanSvc: checkSprintGate(enrollmentId, sprintNo)
    kanbanSvc->>+sprints: byNumber(enrollmentId, N)
    sprints-->>-kanbanSvc: Sprint N · read without a lock
    kanbanSvc->>+sprints: byNumber(enrollmentId, N + 1)
    sprints-->>-kanbanSvc: Sprint [0..1] · none → N is the final sprint
    kanbanSvc->>+jobUow: lock(Enrollment ∪ Sprint N ∪ Sprint N + 1) · 40 → 50 ascending id (ADR-033)
    jobUow-->>-kanbanSvc: locked · serializes the gate with event fires (ref SEQ-40 ②) and with a duplicate gate job
    kanbanSvc->>+sprints: getForUpdate(sprintId)
    sprints-->>-kanbanSvc: Sprint N · re-read under the lock
    alt Sprint N not active · already closed by an earlier gate job
        Note over kanbanSvc: no change · the job completes (idempotent, ADR-023)
    else evaluate the gate
        kanbanSvc->>+tickets: forSprint(sprintId)
        tickets-->>-kanbanSvc: list of Ticket · required stories, incidents, Buffer tasks, Bug tickets
        kanbanSvc->>+checkStatus: status(sprintId)
        checkStatus-->>-kanbanSvc: KnowledgeCheckStatus · exists, firstAttemptSubmitted (I-15)
        kanbanSvc->>kanbanSvc: result = SprintGateSpec.evaluate(SprintGateInputs(requiredStoriesOpen, incidentsOpen, knowledgeCheckSubmitted, isFinalSprint))
        Note over kanbanSvc: time is never an input: soft deadlines and Overdue tickets never block the gate (ADR-003, FR-28)
        alt result.passed = false
            Note over kanbanSvc: gate stays closed · the result names the unmet conditions (UI)<br/>only the knowledge check unmet and none exists → sprint.unlockKnowledgeCheck (ref SEQ-42 ①)
        else result.passed · close Sprint N
            kanbanSvc->>+clockSvc: businessNow(enrollmentId)
            clockSvc-->>-kanbanSvc: BusinessInstant B(now)
            kanbanSvc->>kanbanSvc: sprint.close(result, completedPoints, now, B(now)) · closedAt, closedB, velocity input (FR-32) · raises SprintClosed
            kanbanSvc->>+sprints: save(sprint)
            sprints-->>-kanbanSvc: ok · append-only closing record
            kanbanSvc->>+decisionLog: append(DecisionLogEntry(sprint_closed, Sprint N closed))
            decisionLog-->>-kanbanSvc: ok
            alt result.completesEnrollment · N is the final sprint
                kanbanSvc->>+enrollSvc: complete(enrollmentId)
                enrollSvc->>+enrollments: getForUpdate(enrollmentId)
                enrollments-->>-enrollSvc: Enrollment · already locked (re-lock is a no-op)
                enrollSvc->>enrollSvc: enrollment.complete(now) · EnrollmentLifecycle active → completed · status change appended · raises EnrollmentCompleted
                enrollSvc->>+enrollments: save(enrollment)
                enrollments-->>-enrollSvc: ok
                loop each timed kind still pending · inactivity_check, deadline_check, overdue_nudge, peer_progress, peer_status_post, standup_prompt «S»
                    enrollSvc->>+jobs: cancelPending(enrollmentId, kind, simulation_completed)
                    jobs-->>-enrollSvc: int · ascending ids (F-7)
                end
                enrollSvc->>+decisionLog: append(DecisionLogEntry(simulation_completed))
                decisionLog-->>-enrollSvc: ok
                enrollSvc-->>-kanbanSvc: done · unfinished non-required items stay as they are in the record (I-13)
            else Sprint N + 1 exists
                kanbanSvc->>kanbanSvc: carried = CarryOverPolicy.itemsToCarry(tickets) · unfinished Buffer tasks and Bug tickets (I-13)
                kanbanSvc->>+jobUow: lock(carried tickets) · 60 ascending id, after 50
                jobUow-->>-kanbanSvc: locked
                loop each carried ticket
                    kanbanSvc->>kanbanSvc: ticket.carryOver(nextSprintId, B(now)) · same column · carried_over activity
                    kanbanSvc->>+tickets: save(ticket)
                    tickets-->>-kanbanSvc: ok
                end
                kanbanSvc->>+enrollSvc: advanceSprint(enrollmentId, N + 1) (I-78)
                enrollSvc-->>-kanbanSvc: ok · enrollment.advanceSprint(N + 1) under the held lock 40
                kanbanSvc->>+sprints: getForUpdate(nextSprintId)
                sprints-->>-kanbanSvc: Sprint N + 1 · planned · already locked
                kanbanSvc->>kanbanSvc: next.start(now, B(now)) · active, startedB = event-window origin · raises SprintStarted
                kanbanSvc->>+sprints: save(next)
                sprints-->>-kanbanSvc: ok
                kanbanSvc->>+clockSvc: shiftState(enrollmentId)
                clockSvc-->>-kanbanSvc: ShiftState
                opt off shift
                    kanbanSvc->>+clockSvc: nextShiftStart(enrollmentId)
                    clockSvc-->>-kanbanSvc: WallInstant
                end
                kanbanSvc->>+jobs: add(Job.schedule(sprint_planning, shift_anchored, dueAt = now or next shift start))
                jobs-->>-kanbanSvc: ok · the Scrum Master is shift-bound (FR-29, ref SEQ-18 deferred)
            end
            opt sprint summary enabled «C» (FR-33)
                kanbanSvc->>+jobs: add(Job.schedule(sprint_summary, shift_anchored, next business instant))
                jobs-->>-kanbanSvc: ok
            end
            kanbanSvc->>+notifySvc: notify(learnerId, sprint_transition, facts, enrollmentId)
            notifySvc-->>-kanbanSvc: NotificationId · Sprint N complete, or simulation completed (FR-105)
        end
    end
    kanbanSvc-->>-gateHandler: SprintGateResult · passed, unmet, completesEnrollment
    gateHandler->>+jobUow: commit() · after job.complete(leaseToken, now) (ref SEQ-01)
    jobUow->>+dispatcher: dispatch([SprintClosed, SprintStarted or EnrollmentCompleted], uow)
    opt Sprint N + 1 started · SprintStarted (I-72)
        dispatcher->>+eventSvc: handle(SprintStarted, uow) · sprint no ≥ 2
        eventSvc->>eventSvc: scheduleEvents(enrollmentId, nextSprintId)
        Note over eventSvc: ref SEQ-40 ① steps 2–14 · authored EventTemplates of the pinned version · EventScheduler.plan ≤ 2 instances<br/>random businessDue inside each window after startedB · one event_fire job each (business_offset) · Sprint 1 never reaches this (FR-72)
        eventSvc-->>-dispatcher: done
    end
    dispatcher->>+metricsSvc: handle(SprintClosed, uow)
    metricsSvc->>+checkStatus: status(sprintId)
    checkStatus-->>-metricsSvc: KnowledgeCheckStatus · attempt 1's percentage
    metricsSvc->>metricsSvc: recordInput(SprintClosed) · MetricInputLog.append(sprint_closed · sprint_no, first_attempt_pct) (I-45)
    metricsSvc->>+jobs: ensurePending(Job.schedule(metric_recompute, immediate))
    jobs-->>-metricsSvc: Job · one pending per enrollment (ADR-029) · MT-6 changes here (ref SEQ-44)
    metricsSvc-->>-dispatcher: done · final sprint: EnrollmentCompleted → onEnrollmentStatus(completed) in the same round
    dispatcher-->>-jobUow: no further events
    jobUow-)publisher: publish(sprint.closed, sprint.started or enrollment.completed, notification.created → enrollment:{id}) · post-commit (ADR-020)
    jobUow-->>-gateHandler: committed | LeaseLost → rollback, the job is retried

    Note over gateHandler,publisher: ② Sprint summary «C» (FR-33) · ref SEQ-01 · sprint_summary(N) became due at the next business instant · suspends on pause (CD-18b)
    summaryHandler->>+orch: runTurn(TurnTrigger(scheduled, SM, sprint_summary, sprintId))
    Note over orch: ref SEQ-03 · ContextBuilder reads the deterministic facts of Sprint N: completed points, events handled, review rounds<br/>the LLM writes only the prose around the numbers · ChatSvc.persistTurn posts it in #35;general with an invitation to an optional retrospective note
    orch-->>-summaryHandler: TurnResult
    summaryHandler->>+jobUow: commit() · after job.complete(leaseToken, now) (ref SEQ-01)
    jobUow-)publisher: publish(message.created → enrollment:{id}) · post-commit
    jobUow-->>-summaryHandler: committed
```

**Participant mapping (D-12)**

| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `gateHandler : SprintGateCheckHandler` | `SprintGateCheckHandler` (`JobHandler`, row `sprint_gate_check`, does not suspend on pause) | CD-18b | `app/workers/handlers/` |
| `summaryHandler : SprintSummaryHandler` | `SprintSummaryHandler` «C» (`JobHandler`, row `sprint_summary`, suspends on pause) | CD-18b | `app/workers/handlers/` |
| `kanbanSvc : KanbanSvc` | `KanbanSvc` «service» (L3) | CD-26c | `app/services/kanban.py` |
| `sprints : SprintRepository` | `SprintRepository` «interface» (`KanbanUnitOfWork.sprints`) | CD-13c | `app/repositories/` |
| `tickets : TicketRepository` | `TicketRepository` «interface» (`KanbanUnitOfWork.tickets`) | CD-13a | `app/repositories/` |
| `checkStatus : KnowledgeCheckStatusReader` | `KnowledgeCheckStatusReader` «interface», read port (KanbanSvc and MetricsSvc) | CD-20 | `app/repositories/` |
| `clockSvc : ClockSvc` | `ClockSvc` «service» (L0) | CD-26b | `app/services/clock.py` |
| `enrollSvc : EnrollSvc` | `EnrollSvc` «service» (L2); `advanceSprint` added by **I-78** (confirmed 2026-11-21) | CD-26c | `app/services/enroll.py` |
| `enrollments : EnrollmentRepository` | `EnrollmentRepository` «interface» (`EnrollUnitOfWork.enrollments`) | CD-12a | `app/repositories/` |
| `decisionLog : DecisionLog` | `DecisionLog` «interface» (`KanbanUnitOfWork.decisionLog`, `EnrollUnitOfWork.decisionLog`) | CD-12a | `app/repositories/` |
| `jobs : JobScheduling` | `JobScheduling` «interface» (the `jobs` member of each joined narrow Unit of Work) | CD-18a | `app/repositories/` |
| `notifySvc : NotifySvc` | `NotifySvc` «service» (L0) | CD-22 | `app/services/notify/service.py` |
| `jobUow : UnitOfWork` | `UnitOfWork` «interface», the running job's transaction (SEQ-01), seen as `KanbanUnitOfWork`; EnrollSvc, EventSvc and MetricsSvc join it (I-55) | CD-25c, CD-26c | `app/repositories/uow.py` |
| `dispatcher : DomainEventDispatcher` | `DomainEventDispatcher` «service» | CD-25c | `app/services/events/dispatcher.py` |
| `eventSvc : EventSvc` | `EventSvc` «service» (L4); registered `SprintStarted` handler (I-72) | CD-26d | `app/services/events.py`, `app/services/handlers/events.py` |
| `metricsSvc : MetricsSvc` | `MetricsSvc` «service» (L5); registered `SprintClosed` and `EnrollmentCompleted` handler | CD-21c | `app/services/metrics.py` |
| `orch : AgentOrchestrator` | `AgentOrchestrator` «service · facade» (Scrum Master turn) | CD-17b | `app/agents/orchestrator.py` |
| `publisher : EventPublisher` | `EventPublisher` «interface» | CD-25c | `app/services/ports/events.py` |

Operations used: `KanbanSvc.checkSprintGate`; `SprintRepository.byNumber` / `getForUpdate` / `save`; `TicketRepository.forSprint` / `save`; `KnowledgeCheckStatusReader.status`; `ClockSvc.businessNow` / `shiftState` / `nextShiftStart`; `DecisionLog.append`; `EnrollSvc.complete` / `advanceSprint` (I-78); `EnrollmentRepository.getForUpdate` / `save`; `JobScheduling.add` / `cancelPending` (I-69 signature) / `ensurePending`; `NotifySvc.notify`; `UnitOfWork.lock` / `commit`; `DomainEventDispatcher.dispatch`; `EventHandler.handle`; `EventSvc.scheduleEvents` (from the `SprintStarted` handler, I-72); `MetricsSvc.recordInput` (from the `SprintClosed` handler); `AgentOrchestrator.runTurn`; `EventPublisher.publish`. Self-calls: `Sprint.isActive` (in a guard) / `close` / `start`, `SprintGateSpec.evaluate`, `CarryOverPolicy.itemsToCarry`, `Ticket.carryOver`, `Enrollment.complete` (with `EnrollmentLifecycle.check`), `Job.schedule`. Not SDD_04 operations: `job.complete` inside `commit` (ref SEQ-01), `TurnTrigger(…)` (value construction).

**Walkthrough**

- **Steps 1–9 (lock and idempotency):** the gate job calls `checkSprintGate`. KanbanSvc reads Sprint N and N + 1 without locks (none → N is the final sprint), then takes one `LockSet`: Enrollment 40 → both sprints 50 in ascending id (ADR-033). The enrollment lock serializes the gate with event fires (SEQ-40 ②) and with a duplicate gate job. Sprint N is re-read under the lock; if it is no longer active, an earlier job already closed it and nothing changes (ADR-023).
- **Steps 10–14 (evaluate, FR-30):** the sprint's tickets and the check's state (`KnowledgeCheckStatusReader`, I-15) build `SprintGateInputs`; `SprintGateSpec.evaluate` returns the result with every unmet condition, shown to the learner.
  - **Time is never an input.** Overdue tickets and missed soft deadlines never block the gate (ADR-003, FR-28).
  - Not passed → the gate stays closed. When only the knowledge check is unmet and none exists, the sprint records `KnowledgeCheckUnlocked` (SEQ-42 ①).
- **Steps 15–21 (close Sprint N):** `Sprint.close` stores the close time in wall-clock and business time and the completed points (the FR-32 velocity input) and raises `SprintClosed`; the Decision Log records "Sprint N closed" (FR-56 agent context).
- **Steps 22–32 (final sprint):** `EnrollSvc.complete` re-uses the held enrollment lock, passes `EnrollmentLifecycle` (active → completed, §2.1.3 state diagram), appends the status change and raises `EnrollmentCompleted`. The remaining timed jobs are cancelled kind by kind in ascending id order (F-7), and the Decision Log records the end of the simulation. Unfinished non-required items stay as they are in the record (I-13).
- **Steps 33–38 (carry-over, I-13):** `CarryOverPolicy` selects the unfinished **non-required** items (Buffer tasks, Bug tickets). They are locked at rank 60 after the sprints, and `Ticket.carryOver` tags each with Sprint N + 1 in its current column, with a `carried_over` activity (FR-27).
- **Steps 39–45 (advance and start, I-78):** `EnrollSvc.advanceSprint` moves `currentSprintNo` to N + 1 under the held lock 40. Sprint N + 1 is re-read under its lock and started: `startedB` is the origin of its event windows. `Sprint.start` raises **`SprintStarted`**.
- **Steps 46–51 (planning job):** sprint planning for N + 1 is scheduled now if the learner is on shift, otherwise at the next shift start, because the Scrum Master is shift-bound (FR-29; SEQ-18, deferred).
- **Steps 52–56 (summary job, notice):** if the FR-33 summary «C» is enabled, a `sprint_summary` job is inserted at the next business instant. The learner is notified that Sprint N is complete, or that the simulation is completed (`sprint_transition`, FR-105).
- **Steps 57–61 (`SprintStarted` → event scheduling, I-72):** the handler completes the job under its lease and commits. The dispatcher calls EventSvc's `SprintStarted` handler in the same transaction, which calls `EventSvc.scheduleEvents(enrollmentId, sprintId)` for the new sprint (sprint no ≥ 2): the authored templates of the pinned version, at most 2 instances, each with a random `businessDue` inside its window and one `event_fire` job, exactly as SEQ-40 ① steps 2–14 draw it. Sprint 1 is started by onboarding, never here, so it never gets events (FR-72).
- **Steps 62–68 (metrics, I-45):** MetricsSvc's `SprintClosed` handler reads attempt 1's percentage through the read port, appends the `sprint_closed` input and ensures one pending `metric_recompute` (ADR-029). MT-6 is the mean of first-attempt percentages over **closed** sprints, so it changes exactly here (SEQ-44, Appendix B). On the final sprint, `EnrollmentCompleted` makes MetricsSvc ensure the recompute that updates the projection status (**I-80**, confirmed 2026-11-21): no projection row is written in this transaction, because it already holds job rows at rank 100 and the projection is rank 90 (ADR-033); the recompute job applies the Completed status (SEQ-44 ②).
- **Steps 69–71 (publish):** after commit, `sprint.closed`, `sprint.started` or `enrollment.completed`, and `notification.created` are published. A lost lease rolls everything back and the job is retried.
- **Steps 72–76 (summary, ② «C»):** the Scrum Master's turn reads the deterministic numbers (completed points, events handled, review rounds) through its context and writes only the prose around them, with an invitation to an optional retrospective note in #general (FR-33).

**Design notes**

- **Pause.** The gate job itself is not suspended (CD-18b); a Paused enrollment can still close a sprint whose last condition was met by a job that runs regardless (a QA run). Everything it schedules is business- or shift-timed and suspends itself until resume (SEQ-37, SEQ-38), so no planning, event or summary runs on a stopped clock.
- **Completed enrollments.** A Completed enrollment keeps its records read-only. The portfolio is built from them in SEQ-44.
- **No upward calls.** KanbanSvc calls only EnrollSvc (L2), ClockSvc and NotifySvc (L0); EventSvc (L4) and MetricsSvc (L5) react to `SprintStarted` and `SprintClosed` in the same transaction (ADR-032 rule 4).
- **Lock order as acquired:** gate: 40 → 50 (ascending) → 60 (ascending) → 100; the event-instance and metric-input rows are inserts (unranked); summary turn: (message insert) → 100 (CD-26 §2.7 row 41).

**Traceability**

| Element | Requirements | ADRs / design |
|---|---|---|
| Gate: stories, incidents, knowledge check submitted | FR-30, FR-76, FR-78 | ADR-003, CD-13c `SprintGateSpec`, I-15 |
| Soft deadlines never block | FR-28 | ADR-003 |
| Carry-over of non-required items | FR-27, FR-30 | I-13, CD-13c `CarryOverPolicy` |
| Sprint N + 1 planning by the SM, in shift | FR-29, FR-65 | ADR-017 |
| Events scheduled for the new sprint through `SprintStarted` | FR-71, FR-72 | ADR-013, ADR-028, ADR-032, I-72 |
| Final sprint → Completed | FR-30, §2.1.3 | CD-12a `EnrollmentLifecycle` |
| Sprint advance on the enrollment | FR-30 | I-78 |
| MT-6 recomputation; projection status through the recompute job | App. B MT-6, FR-81, FR-83 | ADR-014, ADR-029, ADR-033, I-45, I-80 |
| Sprint summary and retrospective «C» | FR-33 | ADR-010 |
| Notification | FR-105 | CD-22 |
| Idempotent gate job, pause behaviour | FR-68, FR-69 | ADR-023, CD-18b |
| Classes and lock order | — | ADR-031 – ADR-033 (CD-12a, CD-13a/c, CD-17b, CD-18a/b, CD-20, CD-21c, CD-22, CD-25c, CD-26b – d) |

---

## 10.3 Amendments Raised by Phase 8 (I-75 – I-78, confirmed 2026-11-21)

As with I-57 – I-74, the amendments are stated here, in the SDD_04 index §11 and in CD-28 §6. **Confirmed by the team 2026-11-21 with the Phase 8 lock.** I-75 is drawn in CD-28b (re-rendered 2026-11-21; 441 classes); I-76 – I-78 are recorded in the index §11, and the locked CD-20, CD-13c and CD-26c text stays as is (as I-53).

| # | Amendment | Why | SDD_04 signature / text sync |
|---|---|---|---|
| I-75 | **`QuizRouter` «boundary».** New `api/` class (`ApiRouter` subclass) with `currentAttempt(checkId) AttemptView` (GET `/api/knowledge-checks/{id}/attempts/current`), `answer(attemptId, body: AnswerRequest) AnswerFeedback` (POST `/api/attempts/{id}/answers`), `startRetake(checkId) QuizAttemptId` (POST `/api/knowledge-checks/{id}/attempts`); guard A, C (writes), R, T; «call» `QuizSvc` `currentAttempt` · `answer` · `startRetake`, each with `claims.userId` (R-3: QuizSvc checks ownership with `EnrollSvc.access`). `AttemptView` returns the next unanswered question, or, with no open attempt and attempt 1 submitted, the results (score of record, attempt history), so no extra query operation is needed. | D-9 needs an SDD_04 class for the quiz entry points; CD-28 §Scope already reserves a quiz router for the SEQ-42 refactor. | CD-28b (+1 class, **re-rendered 2026-11-21**; 440 → **441** classes); CD-28 §4 route rows; §8 traceability. |
| I-76 | **`KnowledgeCheckRepository.forAttempt(attemptId) KnowledgeCheck`** (unlocked read; 4 → 5 operations). | The answer route is keyed by the attempt id, and the repository could only find a check by its own id or its sprint; the service needs the check (and its enrollment) before it locks. Same pattern as I-66 `PullRequestRepository.forComment`. | CD-20 `KnowledgeCheckRepository`; mapping table (`quiz_attempts.id` → `knowledge_check_id`). No schema change. |
| I-77 | **`Sprint.unlockKnowledgeCheck(at: WallInstant) None`** records `KnowledgeCheckUnlocked`. | I-43 says KanbanSvc raises the event, but domain events are recorded only by an aggregate's own operation (`AggregateRoot.recordEvent` is protected, CD-03c); `Sprint` had none for it. | CD-13c `Sprint` (+1 operation). |
| I-78 | **`EnrollSvc.advanceSprint(enrollmentId, sprintNo) None`**: under the held enrollment lock (40), `Enrollment.advanceSprint(no)` and save. Called by KanbanSvc in the gate transaction (L3 → L2, ADR-032 rule 1). | `Enrollment.advanceSprint` exists (CD-12a) but no service operation reached it; KanbanSvc may not write the enrollment aggregate itself (narrow Unit of Work, I-55). | CD-26c `EnrollSvc` (+1 operation); «call» label KanbanSvc → EnrollSvc `recordActivity · complete · advanceSprint`; CD-26 §2.5 matrix unchanged (edge exists). |

## 10.4 Validation (Phase 8, rev. 2)

| Check | SEQ-42 | SEQ-43 |
|---|---|---|
| mermaid-cli 11.16.0 render | OK | OK |
| Messages (`autonumber` steps, read from the rendered SVG) | 90 | 76 |
| D-10: activation bars, all at nesting level 0 | 38 / 38 | 33 / 33 |
| D-11: ephemerals with «create» and X (`fix_destroy.py`) | 3 (`openUow`, `answerUow`, `retakeUow`; `jobUow` permanent) | — (`jobUow` permanent) |
| D-9: SDD_04 / CD-28 lifelines + external | 14 + 1 (+ 3 ephemeral; `QuizRouter` by I-75) | 18 + 0 |
| Every operation exists in SDD_04, CD-28 or I-57 – I-78 | yes | yes |
| `#` written as `#35;` in message text | — | yes |
| Lock order as acquired (ADR-033, CD-26 §2.7) | 40 → 50 → 100 · 89 · 40 → 89 → 100 | 40 → 50 → 60 → 100 · (insert) → 100 |
