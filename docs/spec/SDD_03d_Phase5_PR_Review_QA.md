# WorkSim — SDD §3: Detailed Sequence Diagrams — Phase 5: Pull Request, Review & QA

> Part of `claude/SDD_03_Sequence_Diagrams.md` (index: scope, catalogue, conventions D-1 – D-12, design decisions, SRS impact). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-033 · SDD_04 (locked 2026-11-19) + CD-28 (locked 2026-11-20) + I-57 – I-64 (confirmed 2026-11-20). Every diagram is validated with mermaid-cli 11.16.0 and the D-10 activation check.
> **Status (2026-11-20):** Phase 5 refactored to UML 2.5 notation (D-8 – D-12) and delivered complete for team review: **SEQ-25, SEQ-26, SEQ-27, SEQ-28, SEQ-30, SEQ-31 rev. 3**. The rev. 2 diagrams (locked 2026-11-15) stay the record until these are approved. Behaviour (ADR-019, ADR-025, ADR-026, FR-47(a) – (i), SRS rev. f T8) is unchanged unless a revision note says otherwise. This part raises amendments **I-65 – I-67** (§7.7), which change no locked diagram.

**Notation used in this part (index §2.2).** Lifelines are `instanceName : ClassName` with the SDD_04 or CD-28 class; lifelines outside WorkSim's code are marked *external*. Permanent objects (routers, services, ports, repositories, job handlers) sit in the header with dashed lifelines and no X. A Unit of Work opened by a service for one API call (`uow`) is ephemeral: «create» `open()` … «destroy» `close()` with the UML X (D-11). A job's Unit of Work (`jobUow`) is opened by `JobScheduler` before the handler runs and committed by the handler (SEQ-01, SEQ-02), so it is a permanent lifeline here, as in SEQ-02 and SEQ-19. Every synchronous call has one activation bar; domain operations on the `PullRequest` aggregate and the CD-16b policies are self-calls (D-10). Where a section starts inside a transaction drawn elsewhere, the activation is opened with `activate` and the entry is named in the section note.

**Rules every diagram follows (ADR-019 / FR-47).** A review round is one Tech Lead review of a gate-passed revision; gate failures are not rounds. Round 1 reviews the full diff; rounds 2–3 the incremental diff under the scope rule. "Addressed" is deterministic: a learner reply plus a resolution. Round 3 has a state-machine verdict; after round 3 only gate-only resubmissions exist; no LLM output can extend review past round 3 (`ReviewPolicySelector` reads only `llmRoundsUsed`). In rounds 1–2 an Approve with an open Blocking comment is recorded as Request Changes (ADR-025). A rebase-only resubmission of an approved PR keeps its approval with no review and no MT-2 round (ADR-026, FR-47(i)).

**Lock order (ADR-033).** Every transaction takes its rows up front as one `LockSet`, in rank order Enrollment 40 → Sprint 50 → Ticket 60 → PullRequest 70 → Codebase 80 → WorkingCopy 82 → SandboxRun 84 → Job 100. ReviewSvc reads the PR and the run without a lock first, asks `KanbanSvc.lockScope(ticketId)` for the tickets the step may change (I-56), then locks ticket → PR → … in one call (findings F-1, F-2, F-6 of CD-26 §2.7).

---

## 7. Phase 5 — Pull Request, Review & QA

### SEQ-25: PR Lifecycle Overview

**Scope:** one index diagram that ties the stages together; each stage is detailed in SEQ-26 – SEQ-31. It has no transaction of its own (CD-26 §2.7).

> **rev. 3 (2026-11-20, UML 2.5 refactor; for team review):** stages are the CD-26d `ReviewSvc` operations called by the CD-28b `ReviewRouter` and the CD-18b handlers (`SandboxRunHandler` for gate and QA runs, `ReviewRoundHandler` for review turns); card moves are `KanbanSvc.moveTicket` (T4) and `applyReviewOutcome` (T5 – T8); `main` advances through `SnapshotSvc.advanceMain`. Behaviour unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor learner as Learner
    participant web as web : WebApp
    participant reviewRouter as reviewRouter : ReviewRouter
    participant reviewSvc as reviewSvc : ReviewSvc
    participant snapshotSvc as snapshotSvc : SnapshotSvc
    participant kanbanSvc as kanbanSvc : KanbanSvc
    participant sandboxHandler as sandboxHandler : SandboxRunHandler
    participant reviewHandler as reviewHandler : ReviewRoundHandler
    participant orch as orch : AgentOrchestrator

    Note over learner,orch: Index of the PR pipeline · every stage is detailed in SEQ-26 – SEQ-31 · no transaction of its own
    learner->>+web: Submit PR · enabled only after a passing visible run on the current code (UI-36)
    web->>+reviewRouter: submit(copyId) · POST /api/working-copies/{id}/pull-request [HTTPS]
    reviewRouter->>+reviewSvc: submit(claims.userId, copyId)
    reviewSvc->>+snapshotSvc: buildSnapshot(learnerId, copyId) (I-65)
    snapshotSvc-->>-reviewSvc: PreparedRevision · immutable S3 snapshot + unified diff
    reviewSvc->>+kanbanSvc: moveTicket(Actor.system(), ticketId, code_review) · T4
    kanbanSvc-->>-reviewSvc: TicketActivity
    Note over reviewSvc: revision n appended · gate_run job inserted (ref SEQ-26)
    reviewSvc-->>-reviewRouter: PrRevisionId
    reviewRouter-->>-web: 202 · timeline "Gate running" (UI-47)
    web-->>-learner: PR view

    sandboxHandler->>+reviewSvc: recordGate(runId, envelope) · linter + visible suite (ref SEQ-02, SEQ-26)
    alt gate failed · not a review round (FR-47a, MT-3)
        reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, gate_failed) · T5
        kanbanSvc-->>-reviewSvc: card → In Progress
    else gate passed
        reviewSvc->>reviewSvc: ReviewPolicySelector.select(ctx)
        Note over reviewSvc: RebaseOnly → approval carried forward (ADR-026) · GateOnly after round 3 · else a review_round job 15–90 business min ahead (ref SEQ-28)
    end
    reviewSvc-->>-sandboxHandler: recorded

    reviewHandler->>+orch: runTurn(scheduled · Tech Lead · round r) (ref SEQ-03)
    orch-->>-reviewHandler: TurnResult · LlmReviewProposal [0..1]
    reviewHandler->>+reviewSvc: recordReview(revisionId, proposal) · round 1 ref SEQ-27 · rounds 2–3 ref SEQ-28
    alt approved
        reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, approved_gate_passed) · T6
        kanbanSvc-->>-reviewSvc: card → In QA
        reviewSvc->>reviewSvc: prepareQa(revisionId) · merge candidate + qa_run job (ref SEQ-30)
    else changes requested
        reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, changes_requested) · T5
        kanbanSvc-->>-reviewSvc: card → In Progress
    end
    reviewSvc-->>-reviewHandler: recorded

    sandboxHandler->>+reviewSvc: recordQa(runId, envelope) · hidden suite on the merge candidate, any hour (ref SEQ-30)
    alt hidden suite passed
        reviewSvc->>+snapshotSvc: advanceMain(enrollmentId, candidate, merge source)
        snapshotSvc-->>-reviewSvc: MainRevisionId · MainAdvanced → revalidate_open_prs (ref SEQ-31)
        reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, qa_passed_merged) · T7
        kanbanSvc-->>-reviewSvc: card → Done
    else hidden suite failed
        reviewSvc->>+kanbanSvc: addBugTicket(bug) · names and categories only
        kanbanSvc-->>-reviewSvc: TicketId
        reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, qa_failed) · T8
        kanbanSvc-->>-reviewSvc: card → In Progress
    end
    reviewSvc-->>-sandboxHandler: recorded · QA agent announces in #35;qa-testing (ref SEQ-30)

    opt card back in In Progress
        learner->>+web: reply to and resolve comments, fix, run tests, resubmit
        web-->>-learner: revision n + 1 starts again at step 1 (ref SEQ-28)
    end
```

**Participant mapping (D-12)**

| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `Learner` (actor) | Learner (human actor, SDD_02) | — | — |
| `web : WebApp` | *external*: Next.js web application | — | `frontend/` |
| `reviewRouter : ReviewRouter` | `ReviewRouter` «boundary» | CD-28b | `app/api/routers/review.py` |
| `reviewSvc : ReviewSvc` | `ReviewSvc` «service» (L4) | CD-26d | `app/services/review.py` |
| `snapshotSvc : SnapshotSvc` | `SnapshotSvc` «service» (L3) | CD-26c | `app/services/snapshot.py` |
| `kanbanSvc : KanbanSvc` | `KanbanSvc` «service» (L3) | CD-26c | `app/services/kanban.py` |
| `sandboxHandler : SandboxRunHandler` | `SandboxRunHandler` (`JobHandler`, rows `gate_run`, `qa_run`) | CD-18b | `app/workers/handlers/` |
| `reviewHandler : ReviewRoundHandler` | `ReviewRoundHandler` (`JobHandler`, row `review_round`) | CD-18b | `app/workers/handlers/` |
| `orch : AgentOrchestrator` | `AgentOrchestrator` «service · facade» (Tech Lead and QA Automation turns) | CD-17b | `app/agents/orchestrator.py` |

Operations used: `ReviewRouter.submit`; `ReviewSvc.submit` / `recordGate` / `recordReview` / `recordQa`; `SnapshotSvc.buildSnapshot` (I-65) / `advanceMain`; `KanbanSvc.moveTicket` / `applyReviewOutcome` / `addBugTicket`; `AgentOrchestrator.runTurn`. Self-calls: `ReviewPolicySelector.select`, `ReviewSvc.prepareQa`.

**Walkthrough**

- **Steps 1–10 (submit):** submission builds the immutable snapshot, appends revision n and moves the card to Code Review (T4); a `gate_run` job is inserted (SEQ-26).
- **Steps 11–15 (gate):** a failed gate returns the card (T5); it counts for MT-3 and is not a review round (FR-47a). A passed gate selects the review policy: carried-forward approval (ADR-026), a review round 15–90 business minutes later, or a gate-only decision after round 3 (SEQ-26 ③, SEQ-28 ③).
- **Steps 16–24 (review):** the Tech Lead turn produces an `LlmReviewProposal`; `recordReview` applies the round policy. Approve moves the card to In QA (T6) and prepares QA; Request Changes returns it (T5) (SEQ-27, SEQ-28).
- **Steps 25–34 (QA):** the hidden suite runs on the merge candidate at any hour. A pass advances `main` and moves the card to Done (T7); `MainAdvanced` triggers re-validation of the other open PRs (SEQ-31). A failure creates the linked Bug ticket and returns the card (T8) (SEQ-30).
- **Steps 35–36 (iterate):** the learner addresses comments, fixes and resubmits as revision n + 1.

**Traceability**

| Element | Requirements | ADRs / design |
|---|---|---|
| End-to-end PR pipeline | FR-43 – FR-50, App. A T4 – T8 (rev. f) | ADR-005, ADR-008, ADR-009, ADR-019, ADR-025, ADR-026 |
| Shift-bound review, 24/7 QA | FR-45, FR-48, FR-65 | ADR-017 |
| Timeline shown to the learner | UI-47 | CD-16a `RevisionEvent` |
| Classes | — | ADR-031, ADR-032 (CD-16, CD-17b, CD-18b, CD-26c/d, CD-28b) |

---

### SEQ-26: Submit PR & Deterministic Review Gate

**Scope:** the confirmation dialog, the learner's submission (preconditions, immutable snapshot, unified and incremental diffs) and the gate run that decides whether the revision reaches a Tech Lead review.

> **rev. 3 (2026-11-20, UML 2.5 refactor; for team review):** the dialog uses `WorkspaceRouter.diffSummary` → `SnapshotSvc.diffSummary(learnerId, copyId)` (I-63). The snapshot is `SnapshotSvc.buildSnapshot(learnerId, copyId)`, which checks ownership, the workspace gate, `WorkingCopy.canSubmitPr()` and base = current `main` **before** writing to S3 (**I-65**; rev. 2 drew the precondition read inside ReviewSvc). T4 is `KanbanSvc.moveTicket(Actor.system(), …)`, whose `LatestRunPassedGuard` re-checks the passing `stateVersion` under the lock (**I-66**). ReviewSvc records learner activity through `EnrollSvc.recordActivity` (**I-65**). The gate result is `ReviewSvc.recordGate` with ticket → PR → run locks (F-2) and `ReviewPolicySelector`. Status codes follow `ErrorMapper` (409 for rule violations, 404 for a foreign copy). Behaviour unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor learner as Learner
    participant web as web : WebApp
    participant workspaceRouter as workspaceRouter : WorkspaceRouter
    participant reviewRouter as reviewRouter : ReviewRouter
    participant reviewSvc as reviewSvc : ReviewSvc
    participant snapshotSvc as snapshotSvc : SnapshotSvc
    participant enrollSvc as enrollSvc : EnrollSvc
    participant kanbanSvc as kanbanSvc : KanbanSvc
    participant pullRequests as pullRequests : PullRequestRepository
    participant runs as runs : SandboxRunRepository
    participant clockSvc as clockSvc : ClockSvc
    participant jobs as jobs : JobScheduling
    participant notifySvc as notifySvc : NotifySvc
    participant sandboxHandler as sandboxHandler : SandboxRunHandler
    participant jobUow as jobUow : UnitOfWork
    participant publisher as publisher : EventPublisher

    Note over learner,publisher: ① Confirmation dialog · every route passes RequestGuard first (ref SEQ-08 ②)
    learner->>+web: click Submit PR · enabled only when the current code has a passing run (UI-36)
    web->>+workspaceRouter: diffSummary(copyId) · GET /api/working-copies/{id}/diff [HTTPS]
    workspaceRouter->>+snapshotSvc: diffSummary(claims.userId, copyId) (I-63)
    snapshotSvc->>+enrollSvc: access(learnerId, copy.enrollmentId)
    enrollSvc-->>-snapshotSvc: EnrollmentAccess | NotFound
    snapshotSvc->>snapshotSvc: diff.unified(base files from ObjectStore, modified files) · DiffEngine (difflib)
    snapshotSvc-->>-workspaceRouter: DiffSummary · files changed, lines added and removed
    workspaceRouter-->>-web: 200
    web-->>-learner: confirmation dialog with the diff summary (UI-60)

    Note over learner,publisher: ② Submit · snapshot before the transaction, then one transaction
    learner->>+web: Confirm
    web->>+reviewRouter: submit(copyId) · POST /api/working-copies/{id}/pull-request + X-CSRF-Token [HTTPS]
    reviewRouter->>+reviewSvc: submit(claims.userId, copyId)
    reviewSvc->>+snapshotSvc: buildSnapshot(learnerId, copyId) (I-65)
    snapshotSvc->>snapshotSvc: ownership and workspace gate (EnrollSvc.access) · copy.canSubmitPr() · base = current main
    alt NotFound · NotPassing · BaseBehindMain
        snapshotSvc-->>reviewSvc: refusal naming the rule · nothing written
    else preconditions hold
        snapshotSvc->>snapshotSvc: put modified files as content-addressed blobs + manifest (ObjectStore) · unified and incremental diffs
        snapshotSvc-->>reviewSvc: PreparedRevision(ticketId, enrollmentId, base, stateVersion, manifest, diffs)
    end
    deactivate snapshotSvc
    opt preconditions hold
        create participant uow as uow : UnitOfWork
        reviewSvc--)uow: «create» open()
        reviewSvc->>+uow: lock(LockSet.of([Enrollment, Ticket, PullRequest, WorkingCopy])) · ranks 40 → 60 → 70 → 82
        uow-->>-reviewSvc: locked
        reviewSvc->>+pullRequests: forTicket(ticketId)
        pullRequests-->>-reviewSvc: PullRequest [0..1] · existing rows locked by the LockSet
        reviewSvc->>+kanbanSvc: moveTicket(Actor.system(), ticketId, code_review) · T4 (I-66)
        kanbanSvc-->>-reviewSvc: TicketActivity · LatestRunPassedGuard re-checks the passing stateVersion under lock | RuleViolation
        alt RuleViolation · ticket not In Progress, or code saved after the last passing run
            reviewSvc->>+uow: rollback()
            uow-->>-reviewSvc: rolled back
        else T4 done
            reviewSvc->>reviewSvc: PullRequest.open(…) or pr.resubmit(draft, rebaseOnly = latest verdict Approve and sameFilesAs(previous))
            reviewSvc->>+pullRequests: add(pr) | save(pr)
            pullRequests-->>-reviewSvc: ok · revision n, PrSubmitted
            reviewSvc->>+runs: add(GateRun(revision n, purpose submission))
            runs-->>-reviewSvc: ok
            reviewSvc->>+enrollSvc: recordActivity(enrollmentId) (I-65)
            enrollSvc-->>-reviewSvc: ok (FR-69)
            reviewSvc->>+jobs: add(Job.schedule(gate_run, immediate)) · ADR-021
            jobs-->>-reviewSvc: ok
            reviewSvc->>+uow: commit()
            uow-)publisher: publish(card.moved, pr.revision.created → enrollment:{id}) · post-commit
            uow-->>-reviewSvc: committed
        end
        destroy uow
        reviewSvc-xuow: «destroy» close()
    end
    reviewSvc-->>-reviewRouter: PrRevisionId | refusal naming the rule
    reviewRouter-->>-web: 202 · timeline "Gate running" (UI-47) | 409 "run the tests on your latest code" / "update from main first" | 404
    web-->>-learner: PR view | inline reason

    Note over learner,publisher: ③ Deterministic review gate (FR-44) · ref SEQ-01 claim · ref SEQ-02 linter + visible suite on the snapshot in one container
    sandboxHandler->>+reviewSvc: recordGate(runId, envelope) · in the job's Unit of Work
    reviewSvc->>+runs: get(runId)
    runs-->>-reviewSvc: GateRun · prRevisionId · read without a lock
    reviewSvc->>+pullRequests: get(prId)
    pullRequests-->>-reviewSvc: PullRequest · ticketId
    reviewSvc->>+kanbanSvc: lockScope(ticketId)
    kanbanSvc-->>-reviewSvc: LockSet · the ticket
    reviewSvc->>+jobUow: lock(scope ∪ PullRequest ∪ SandboxRun) · ranks 60 → 70 → 84 (F-2)
    jobUow-->>-reviewSvc: locked
    reviewSvc->>+pullRequests: getForUpdate(prId)
    pullRequests-->>-reviewSvc: PullRequest
    reviewSvc->>+runs: getForUpdate(runId)
    runs-->>-reviewSvc: GateRun
    reviewSvc->>reviewSvc: run.complete(outcome, results, now) · pr.recordGate(runId, passed = tests and lint passed, at)
    alt lint errors, failing tests or a limit status
        reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, gate_failed) · T5
        kanbanSvc-->>-reviewSvc: card → In Progress · not a review round (FR-47a)
        reviewSvc->>+notifySvc: notify(learnerId, gate_failed, results, enrollmentId)
        notifySvc-->>-reviewSvc: NotificationId
    else gate passed
        reviewSvc->>reviewSvc: ReviewPolicySelector.select(ReviewContext(llmRoundsUsed, latestVerdict, rebaseOnly, …))
        alt FullReviewPolicy · no LLM round yet
            reviewSvc->>+clockSvc: dueAfter(enrollmentId, random 15–90 business min)
            clockSvc-->>-reviewSvc: DueTime · inside the learner's shift
            reviewSvc->>+jobs: add(Job.schedule(review_round, business_offset, DueTime) · round 1)
            jobs-->>-reviewSvc: ok · review window shown on the timeline (UI-47)
        else RebaseOnly · Incremental · Final · GateOnly
            Note over reviewSvc: ref SEQ-28 ③ · carried-forward approval (ADR-026), rounds 2–3, or gate-only decision after round 3
        end
    end
    reviewSvc->>+runs: save(run)
    runs-->>-reviewSvc: ok
    reviewSvc->>+pullRequests: save(pr)
    pullRequests-->>-reviewSvc: ok · GatePassed or GateFailed → MetricsSvc (MT-3)
    reviewSvc-->>-sandboxHandler: recorded
    Note over sandboxHandler,publisher: the handler completes the job and commits (ref SEQ-02) · post-commit pr.gate.completed, card.moved
```

**Participant mapping (D-12)**

| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `Learner` (actor) | Learner (human actor) | — | — |
| `web : WebApp` | *external*: Next.js web application | — | `frontend/` |
| `workspaceRouter : WorkspaceRouter` | `WorkspaceRouter` «boundary» | CD-28b | `app/api/routers/workspace.py` |
| `reviewRouter : ReviewRouter` | `ReviewRouter` «boundary» | CD-28b | `app/api/routers/review.py` |
| `reviewSvc : ReviewSvc` | `ReviewSvc` «service» (L4) | CD-26d | `app/services/review.py` |
| `snapshotSvc : SnapshotSvc` | `SnapshotSvc` «service» (L3); uses `ObjectStore` and `DiffEngine` | CD-26c | `app/services/snapshot.py` |
| `enrollSvc : EnrollSvc` | `EnrollSvc` «service» (L2) | CD-26c | `app/services/enroll.py` |
| `kanbanSvc : KanbanSvc` | `KanbanSvc` «service» (L3) | CD-26c | `app/services/kanban.py` |
| `pullRequests : PullRequestRepository` | `PullRequestRepository` «interface» (`ReviewUnitOfWork.pullRequests`) | CD-16a | `app/repositories/` |
| `runs : SandboxRunRepository` | `SandboxRunRepository` «interface» (`ReviewUnitOfWork.runs`) | CD-15a | `app/repositories/` |
| `clockSvc : ClockSvc` | `ClockSvc` «service» (L0) | CD-26b | `app/services/clock.py` |
| `jobs : JobScheduling` | `JobScheduling` «interface» (`ReviewUnitOfWork.jobs`) | CD-18a | `app/repositories/` |
| `notifySvc : NotifySvc` | `NotifySvc` «service» (L0) | CD-22 | `app/services/notify/service.py` |
| `sandboxHandler : SandboxRunHandler` | `SandboxRunHandler` (row `gate_run`) | CD-18b | `app/workers/handlers/` |
| `jobUow : UnitOfWork` | `UnitOfWork` «interface», the gate job's transaction (SEQ-02), seen as `ReviewUnitOfWork` | CD-25c, CD-26d | `app/repositories/uow.py` |
| `publisher : EventPublisher` | `EventPublisher` «interface» | CD-25c | `app/services/ports/events.py` |
| `uow : UnitOfWork` (submission) | `UnitOfWork` «interface», seen as `ReviewUnitOfWork`; KanbanSvc and EnrollSvc join it (I-55) | CD-25c, CD-26d | `app/repositories/uow.py` |

Operations used: `WorkspaceRouter.diffSummary`; `ReviewRouter.submit`; `SnapshotSvc.diffSummary` (I-63) / `buildSnapshot` (I-65); `EnrollSvc.access` / `recordActivity` (I-65); `ReviewSvc.submit` / `recordGate`; `KanbanSvc.moveTicket` / `lockScope` / `applyReviewOutcome`; `PullRequestRepository.forTicket` / `add` / `save` / `get` / `getForUpdate`; `SandboxRunRepository.add` / `get` / `getForUpdate` / `save`; `ClockSvc.dueAfter`; `JobScheduling.add`; `NotifySvc.notify`; `UnitOfWork.lock` / `rollback` / `commit`; `EventPublisher.publish`. Self-calls: `DiffEngine.unified`, `ObjectStore.put` (inside `buildSnapshot`), `PullRequest.open` / `resubmit` / `recordGate`, `GateRun` construction, `SandboxRun.complete`, `ReviewPolicySelector.select`. Not SDD_04 operations: `open()` / `close()`, HTTP status codes.

**Walkthrough**

- **Steps 1–9 (confirmation):** after the ownership check, `diffSummary` computes files changed and lines added and removed with `DiffEngine` over the modified files and their base versions (UI-36, UI-60, ADR-024).
- **Steps 10–17 (snapshot before the transaction):** `buildSnapshot` refuses, before anything is written, a foreign copy (404), a copy without a passing run on the current `stateVersion` (FR-43) and a copy whose base is not the current `main` ("update from main first", FR-42). Otherwise it writes the modified files as content-addressed blobs plus a manifest that reuses the base files, and computes the unified diff (FR-43) and, from revision 2, the incremental diff (FR-47c, UI-45). Unreferenced blobs from a later rollback are harmless.
- **Steps 18–26 (lock and T4):** the Unit of Work takes enrollment → ticket → PR → working copy (40 → 60 → 70 → 82, CD-26 §2.7 row 17). T4 is a system move; `LatestRunPassedGuard` re-checks the passing state under the lock, in case the learner saved between the click and the commit, and a ticket not In Progress is refused by the state machine.
- **Steps 27–39 (revision n):** `PullRequest.open` (first submission) or `resubmit` appends immutable revision n; `rebaseOnly` is set when the latest verdict is Approve and `sameFilesAs(previous)` holds (ADR-026). A `GateRun` with purpose submission and an immediately due `gate_run` job are inserted (ADR-021); the submission is learner activity (FR-69). After commit `card.moved` and `pr.revision.created` are published.
- **Steps 40–42 (response):** 202 with the timeline showing "Gate running" (UI-47), or 409 / 404 naming the rule (NFR-22).
- **Steps 43–56 (gate result):** SEQ-02 runs the track linter and the visible suite in one container (FR-44). `recordGate` reads the run and the PR, locks ticket → PR → run (60 → 70 → 84, row 18) and records the gate on the revision.
- **Steps 57–60 (gate fails):** lint errors, a failing test or a limit status return the card (T5) and notify the learner; this is an MT-3 input and not a review round (FR-47a).
- **Steps 61–65 (gate passes):** `ReviewPolicySelector` picks the policy. With no LLM round yet, a round-1 `review_round` job is scheduled 15–90 business minutes ahead inside the shift (FR-45, FR-64), and the timeline shows the review window (UI-47). The other policies continue in SEQ-28 ③.
- **Steps 66–70 (save):** run and PR are saved; `GatePassed` / `GateFailed` feed MT-3 (MetricsSvc). The handler completes the job and commits (SEQ-02).

**Design notes**

- Requiring base = current `main` keeps every revision diffable against `main` and avoids a gate run that SEQ-31 would immediately flag as Needs Update.
- Lock order: submission 40 → 60 → 70 → 82 → 100; gate result 60 → 70 → 84 → 100 (ADR-033).

**Traceability**

| Element | Requirements | ADRs / design |
|---|---|---|
| Submit only after a passing run on the current state | FR-43, UI-36 | CD-14b `canSubmitPr`, CD-13b `LatestRunPassedGuard` |
| Immutable revision, unified and incremental diffs | FR-43, FR-46, FR-50, UI-45, UI-60 | ADR-005, ADR-024, CD-14a `DiffEngine` |
| Card to Code Review / back to In Progress | App. A T4, T5 | ADR-002, I-66 |
| Gate = linter + visible tests, blocks approval | FR-44, FR-35 | ADR-008 |
| Gate failures are not rounds, MT-3 input | FR-47(a), App. B MT-3 | ADR-019 |
| Review delay 15–90 business minutes, inside the shift | FR-45, FR-64, UI-47 | ADR-004, ADR-028 |
| Gate run as a job row | FR-68 | ADR-021, ADR-023 |
| Rebase-only flag | FR-47(i) | ADR-026 |
| Ownership, learner activity | FR-09, FR-69 | CD-28 R-3, I-63, I-65 |
| Classes and lock order | — | ADR-031 – ADR-033 (CD-14, CD-15a, CD-16a/b, CD-18, CD-25c, CD-26b – d, CD-28b) |

---

### SEQ-27: Tech Lead Review — Round 1

**Scope:** the scheduled first review of a PR. Rounds 2 and 3 use the same mechanics with the policies shown in SEQ-28 ④.

> **rev. 3 (2026-11-20, UML 2.5 refactor; for team review):** the worker is `ReviewRoundHandler` (CD-18b); it asks `ReviewSvc.reviewContext(revisionId)` (**I-66**) to cancel a job whose revision is no longer current, and moves an off-shift job to the next shift start with `job.suspend()` → `job.resume(dueAt)` (ADR-023 lifecycle, no new operation). The Tech Lead turn's validated tool calls are collected as the `LlmReviewProposal` (CD-17c, CD-26d); `ReviewSvc.recordReview` applies `FullReviewPolicy` with `VerdictNormalizer` (ADR-025) and moves the card through `applyReviewOutcome`. On Approve, `prepareQa` builds the merge candidate and the `qa_run` job (SEQ-30 ①). Behaviour unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    participant reviewHandler as reviewHandler : ReviewRoundHandler
    participant job as job : Job
    participant clockSvc as clockSvc : ClockSvc
    participant reviewSvc as reviewSvc : ReviewSvc
    participant orch as orch : AgentOrchestrator
    participant pullRequests as pullRequests : PullRequestRepository
    participant kanbanSvc as kanbanSvc : KanbanSvc
    participant jobUow as jobUow : UnitOfWork
    participant decisionLog as decisionLog : DecisionLog
    participant notifySvc as notifySvc : NotifySvc
    participant dispatcher as dispatcher : DomainEventDispatcher
    participant publisher as publisher : EventPublisher

    Note over reviewHandler,publisher: ref SEQ-01 · job review_round(PR, revision n, round 1) became due · a Paused enrollment suspended it before this point
    reviewHandler->>+reviewSvc: reviewContext(revisionId) (I-66)
    reviewSvc->>+pullRequests: get(prId)
    pullRequests-->>-reviewSvc: PullRequest
    reviewSvc-->>-reviewHandler: ReviewTurnContext [0..1] · none when the revision is superseded, withdrawn or Needs Update
    alt none · revision no longer current
        reviewHandler->>+job: cancel(revision no longer current)
        job-->>-reviewHandler: cancelled
    else context
        reviewHandler->>+clockSvc: shiftState(enrollmentId)
        clockSvc-->>-reviewHandler: ShiftState
        alt learner off shift now · shift window changed after scheduling
            reviewHandler->>+clockSvc: nextShiftStart(enrollmentId)
            clockSvc-->>-reviewHandler: WallInstant
            reviewHandler->>+job: suspend()
            job-->>-reviewHandler: suspended
            reviewHandler->>+job: resume(dueAt = next shift start)
            job-->>-reviewHandler: pending · Tech Lead is shift-bound (FR-45, FR-65)
        else on shift · review proceeds
            reviewHandler->>+orch: runTurn(scheduled · Tech Lead · round 1 · full unified diff vs base main, ticket + AC, Decision Log)
            Note over orch: ref SEQ-03 · tools offered: post_review_comments, submit_review_verdict · the enforcer validates them<br/>and they are collected as the LlmReviewProposal · the summary text is persisted in #35;dev-team
            orch-->>-reviewHandler: TurnResult · LlmReviewProposal [0..1]
            alt no valid proposal · both providers down, or still invalid after the repair retry
                Note over reviewHandler: handle() raises · job retried per ADR-023 · no round recorded, so a technical failure never consumes a round
            else proposal
                reviewHandler->>+reviewSvc: recordReview(revisionId, proposal)
                reviewSvc->>+pullRequests: get(prId)
                pullRequests-->>-reviewSvc: PullRequest · ticketId · read without a lock
                reviewSvc->>+kanbanSvc: lockScope(ticketId)
                kanbanSvc-->>-reviewSvc: LockSet
                reviewSvc->>+jobUow: lock(scope ∪ PullRequest) · ranks 60 → 70 (F-2)
                jobUow-->>-reviewSvc: locked
                reviewSvc->>+pullRequests: getForUpdate(prId)
                pullRequests-->>-reviewSvc: PullRequest · re-checked under the lock
                reviewSvc->>reviewSvc: ReviewPolicySelector.select(ctx) → FullReviewPolicy (llmRoundsUsed = 0)
                reviewSvc->>reviewSvc: policy.decide(ctx, proposal) · drops comments on lines that do not exist (logged) · VerdictNormalizer: Approve + open Blocking → Request Changes (ADR-025)
                reviewSvc->>reviewSvc: pr.recordReview(decision, at) · round 1, comments with severity, verdict (append-only, FR-50)
                alt Approve
                    reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, approved_gate_passed) · T6
                    kanbanSvc-->>-reviewSvc: card → In QA
                    reviewSvc->>+decisionLog: append(approval · "PR approved")
                    decisionLog-->>-reviewSvc: ok
                    reviewSvc->>reviewSvc: prepareQa(revisionId) · merge candidate, QaRun, qa_run job due now (ref SEQ-30 ①)
                else Request Changes
                    reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, changes_requested) · T5
                    kanbanSvc-->>-reviewSvc: card → In Progress
                end
                reviewSvc->>+notifySvc: notify(learnerId, review_verdict, facts, enrollmentId)
                notifySvc-->>-reviewSvc: NotificationId (FR-105)
                reviewSvc->>+pullRequests: save(pr)
                pullRequests-->>-reviewSvc: ok · ReviewRecorded
                reviewSvc-->>-reviewHandler: recorded
                reviewHandler->>+job: complete(leaseToken, now)
                job-->>-reviewHandler: done
                reviewHandler->>+jobUow: commit()
                jobUow->>+dispatcher: dispatch([ReviewRecorded, TicketMoved], uow)
                dispatcher-->>-jobUow: MetricsSvc (MT-2 input) · EventSvc signal while an event is open
                jobUow-)publisher: publish(pr.reviewed, card.moved → enrollment:{id}) · post-commit
                jobUow-->>-reviewHandler: committed | LeaseLost → rollback
            end
        end
    end
```

**Participant mapping (D-12)**

| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `reviewHandler : ReviewRoundHandler` | `ReviewRoundHandler` (`JobHandler`, row `review_round`) | CD-18b | `app/workers/handlers/` |
| `job : Job` | `Job` «aggregate root» (the claimed `review_round` job) | CD-18a | `app/domain/scheduling/job.py` |
| `clockSvc : ClockSvc` | `ClockSvc` «service» (L0) | CD-26b | `app/services/clock.py` |
| `reviewSvc : ReviewSvc` | `ReviewSvc` «service» (L4) | CD-26d | `app/services/review.py` |
| `orch : AgentOrchestrator` | `AgentOrchestrator` «service · facade» (Tech Lead turn) | CD-17b | `app/agents/orchestrator.py` |
| `pullRequests : PullRequestRepository` | `PullRequestRepository` «interface» | CD-16a | `app/repositories/` |
| `kanbanSvc : KanbanSvc` | `KanbanSvc` «service» (L3) | CD-26c | `app/services/kanban.py` |
| `jobUow : UnitOfWork` | `UnitOfWork` «interface», opened by `JobScheduler` (SEQ-01) | CD-25c | `app/repositories/uow.py` |
| `decisionLog : DecisionLog` | `DecisionLog` «interface» (`ReviewUnitOfWork.decisionLog`) | CD-12a | `app/repositories/` |
| `notifySvc : NotifySvc` | `NotifySvc` «service» (L0) | CD-22 | `app/services/notify/service.py` |
| `dispatcher : DomainEventDispatcher` | `DomainEventDispatcher` «service» | CD-25c | `app/services/events/dispatcher.py` |
| `publisher : EventPublisher` | `EventPublisher` «interface» | CD-25c | `app/services/ports/events.py` |

Operations used: `ReviewSvc.reviewContext` (I-66) / `recordReview`; `Job.cancel` / `suspend` / `resume` / `complete`; `ClockSvc.shiftState` / `nextShiftStart`; `AgentOrchestrator.runTurn`; `PullRequestRepository.get` / `getForUpdate` / `save`; `KanbanSvc.lockScope` / `applyReviewOutcome`; `UnitOfWork.lock` / `commit`; `DecisionLog.append`; `NotifySvc.notify`; `DomainEventDispatcher.dispatch`; `EventPublisher.publish`. Self-calls: `ReviewPolicySelector.select`, `ReviewRoundPolicy.decide`, `VerdictNormalizer.normalize`, `PullRequest.recordReview`, `ReviewSvc.prepareQa`. The tools `post_review_comments` and `submit_review_verdict` run inside SEQ-03.

**Walkthrough**

- **Steps 1–6 (current revision?):** `reviewContext` returns nothing when the revision was superseded, withdrawn or flagged Needs Update (SEQ-31); the job is cancelled.
- **Steps 7–14 (shift):** the Tech Lead is shift-bound (FR-45, FR-65). If the learner is off shift at run time (for example after a shift-window change), the job is suspended and resumed with the next shift start as its due time.
- **Steps 15–16 (review turn):** the turn (SEQ-03) receives the full unified diff against the base `main` revision, the ticket and its acceptance criteria and the Decision Log (FR-47b, FR-56). Only `post_review_comments` (each comment Blocking or Non-blocking) and `submit_review_verdict` are offered (FR-45); the enforcer validates them and they become the `LlmReviewProposal`. The Tech Lead's summary text is persisted in #dev-team in the same turn.
- **No proposal:** if both providers fail or the output is still invalid after the repair retry, `handle()` raises; the job is retried (ADR-023) and **no round is recorded**, so a technical failure never consumes one of the three rounds.
- **Steps 17–25 (lock):** the PR is read, `lockScope` returns the ticket, and ticket → PR are locked (60 → 70, F-2, row 19); the PR is re-read under the lock.
- **Steps 26–28 (decision):** `FullReviewPolicy` drops comments anchored to lines that do not exist (logged) and passes the verdict through `VerdictNormalizer`: Approve with an open Blocking comment is recorded as Request Changes (**ADR-025**). `pr.recordReview` appends round 1 with its comments, severities and verdict (FR-50, FR-47h).
- **Steps 29–35 (outcome):** Approve → T6 In QA, a Decision Log entry and `prepareQa` (merge candidate, `QaRun`, `qa_run` job due now, SEQ-30 ①). Request Changes → T5 In Progress.
- **Steps 36–47 (notify and commit):** the learner is notified (FR-105); the PR is saved (`ReviewRecorded` → MT-2 input); the job completes and the handler commits; `pr.reviewed` and `card.moved` are published after commit.

**Traceability**

| Element | Requirements | ADRs / design |
|---|---|---|
| Delayed, shift-bound review | FR-45, FR-65 | ADR-004, ADR-017, ADR-028 |
| Round 1 = full diff | FR-47(b) | ADR-019, CD-16b `FullReviewPolicy` |
| Line comments with severity, validated verdict tool call | FR-45, FR-58, FR-59, UI-46 | ADR-008, ADR-010 |
| Approve with Blocking → Request Changes | FR-45, FR-47(d) | ADR-025 |
| No round consumed by LLM failure | FR-47(a), NFR-07 | ADR-023 |
| Immutable round record, Decision Log | FR-50, FR-47(h), FR-56 | ADR-011 |
| T5 / T6 | App. A T5, T6 | ADR-002 |
| Classes and lock order | — | ADR-031 – ADR-033, I-66 (CD-12a, CD-16a/b, CD-17b, CD-18, CD-22, CD-25c, CD-26) |

---

### SEQ-28: Address Comments, Review Rounds 2–3 & Gate-Only Convergence

**Scope:** everything after a Request Changes verdict: addressing comments, the resubmission, the policy chosen when its gate passes (carried-forward approval, rounds 2 and 3, gate-only decision after round 3), and the round-2/3 review job. Absorbs the former SEQ-29.

> **rev. 3 (2026-11-20, UML 2.5 refactor; for team review):** reply and resolve are `ReviewRouter.reply` / `resolve` → `ReviewSvc.reply` / `resolve` with `PullRequest.reply` / `resolve` (CD-16a; resolve without a learner reply raises `ReplyRequired`). The comment's PR is found with `PullRequestRepository.forComment` and ownership is `EnrollSvc.access` (**I-65, I-66**). The four outcomes after a passed gate are the CD-16b strategies `RebaseOnlyPolicy`, `IncrementalReviewPolicy`, `FinalReviewPolicy` and `GateOnlyPolicy`, chosen by `ReviewPolicySelector`. **Changed from rev. 2:** rev. 2 drew ReviewSvc calling the orchestrator for the gate-only acknowledgement; services never call `agents/` (ADR-032), so the acknowledgement is a `review_round` job whose context is acknowledgement-only and offers no tools (**I-66**). The gate-only decision itself is still recorded in the gate transaction, as before.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor learner as Learner
    participant web as web : WebApp
    participant reviewRouter as reviewRouter : ReviewRouter
    participant reviewSvc as reviewSvc : ReviewSvc
    participant pullRequests as pullRequests : PullRequestRepository
    participant enrollSvc as enrollSvc : EnrollSvc
    participant kanbanSvc as kanbanSvc : KanbanSvc
    participant clockSvc as clockSvc : ClockSvc
    participant jobs as jobs : JobScheduling
    participant decisionLog as decisionLog : DecisionLog
    participant sandboxHandler as sandboxHandler : SandboxRunHandler
    participant reviewHandler as reviewHandler : ReviewRoundHandler
    participant orch as orch : AgentOrchestrator
    participant publisher as publisher : EventPublisher

    Note over learner,publisher: ① Address comments (FR-46, FR-47d) · every route passes RequestGuard first (ref SEQ-08 ②)
    loop each review comment
        learner->>+web: reply to the comment, then Mark Resolved
        web->>+reviewRouter: reply(commentId, body) · POST /api/comments/{id}/replies + X-CSRF-Token [HTTPS]
        reviewRouter->>+reviewSvc: reply(claims.userId, commentId, body)
        reviewSvc->>+pullRequests: forComment(commentId) (I-66)
        pullRequests-->>-reviewSvc: PullRequest · read without a lock
        reviewSvc->>+enrollSvc: access(learnerId, pr.enrollmentId) (I-65)
        enrollSvc-->>-reviewSvc: EnrollmentAccess | NotFound
        create participant uow as uow : UnitOfWork
        reviewSvc--)uow: «create» open()
        reviewSvc->>+uow: lock(LockSet.of([PullRequest(id)])) · rank 70
        uow-->>-reviewSvc: locked
        reviewSvc->>+pullRequests: getForUpdate(prId)
        pullRequests-->>-reviewSvc: PullRequest
        reviewSvc->>reviewSvc: pr.reply(commentId, learner, body, now) · CommentReply appended (FR-50)
        reviewSvc->>+pullRequests: save(pr)
        pullRequests-->>-reviewSvc: ok
        reviewSvc->>+uow: commit()
        uow-->>-reviewSvc: committed
        destroy uow
        reviewSvc-xuow: «destroy» close()
        reviewSvc-->>-reviewRouter: None | NotFound
        reviewRouter-->>-web: 204 | 404
        web->>+reviewRouter: resolve(commentId) · POST /api/comments/{id}/resolve + X-CSRF-Token [HTTPS]
        reviewRouter->>+reviewSvc: resolve(claims.userId, commentId)
        Note over reviewSvc,pullRequests: same ownership check and PR lock (70) as reply · pr.resolve(commentId, now)
        reviewSvc-->>-reviewRouter: CommentResolution | ReplyRequired (no reply from the learner yet)
        reviewRouter-->>-web: 200 · open Blocking count updated (UI-46) | 409 "reply first"
        web-->>-learner: comment addressed = reply + resolution
    end
    Note over learner,publisher: ② Fix the code and run tests (ref SEQ-22, SEQ-23) · Submit PR again (ref SEQ-26 ②) · revision n + 1 linked to n, incremental diff

    Note over learner,publisher: ③ Gate passed on revision n + 1 · inside recordGate (ref SEQ-26 ③), k = LLM rounds already used
    sandboxHandler->>+reviewSvc: recordGate(runId, envelope) · locks ticket → PR → run as in SEQ-26 (60 → 70 → 84)
    reviewSvc->>reviewSvc: ReviewPolicySelector.select(ReviewContext(k, latestVerdict, rebaseOnly, changedLines, openEarlierBlocking))
    alt RebaseOnlyPolicy · rebase-only resubmission of an approved PR (ADR-026)
        reviewSvc->>reviewSvc: decide → ReviewDecision(recordsRound = false, approval_carried_forward) · pr.recordReview · no round, no MT-2 (FR-47i)
        reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, approval_carried_forward) · T6
        kanbanSvc-->>-reviewSvc: card → In QA
        reviewSvc->>+decisionLog: append(approval · "PR approved (rebase only)")
        decisionLog-->>-reviewSvc: ok
        reviewSvc->>reviewSvc: prepareQa(revisionId) (ref SEQ-30 ①)
    else IncrementalReviewPolicy or FinalReviewPolicy · k = 1 or 2, next round r = k + 1
        reviewSvc->>+clockSvc: dueAfter(enrollmentId, random 15–90 business min)
        clockSvc-->>-reviewSvc: DueTime · inside the shift
        reviewSvc->>+jobs: add(Job.schedule(review_round, business_offset, DueTime) · round r)
        jobs-->>-reviewSvc: ok
    else GateOnlyPolicy · k = 3 (FR-47f)
        reviewSvc->>reviewSvc: decide(ctx, none) · AddressedSpec.openBlocking(pr) · pr.recordReview → gate_only round (+1 for MT-2)
        alt every Blocking comment addressed
            reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, approved_gate_passed) · T6
            kanbanSvc-->>-reviewSvc: card → In QA
            reviewSvc->>+decisionLog: append(approval · "PR approved (gate-only)")
            decisionLog-->>-reviewSvc: ok
            reviewSvc->>reviewSvc: prepareQa(revisionId) (ref SEQ-30 ①)
        else Blocking comments still open
            reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, changes_requested) · T5
            kanbanSvc-->>-reviewSvc: card → In Progress · Changes Requested (Final) lists the open comments
        end
        reviewSvc->>+jobs: add(Job.schedule(review_round, immediate) · acknowledgement only) (I-66)
        jobs-->>-reviewSvc: ok
    end
    reviewSvc-->>-sandboxHandler: recorded · committed by the job (ref SEQ-02)

    Note over learner,publisher: ④ review_round job for round 2 or 3 · guards as in SEQ-27 (cancel if not current, move to the next shift start if off shift)
    reviewHandler->>+reviewSvc: reviewContext(revisionId) (I-66)
    reviewSvc-->>-reviewHandler: ReviewTurnContext · incremental diff since revision n, earlier comments with their addressed state · or acknowledgement only
    reviewHandler->>+orch: runTurn(scheduled · Tech Lead · context) (ref SEQ-03)
    orch-->>-reviewHandler: TurnResult · LlmReviewProposal [0..1] · acknowledgement turns get no tools, so no proposal (FR-47g)
    opt LLM round r with a proposal
        reviewHandler->>+reviewSvc: recordReview(revisionId, proposal) · locks ticket → PR (60 → 70) as in SEQ-27
        reviewSvc->>reviewSvc: select → IncrementalReviewPolicy (r = 2) or FinalReviewPolicy (r = 3) · scope rule: a new Blocking comment outside revision n + 1's LineScope is recorded Non-blocking (FR-47c, h)
        alt round 2
            reviewSvc->>reviewSvc: verdict = LLM verdict through VerdictNormalizer · Approve only with no open Blocking (ADR-025)
        else round 3 · final LLM round (FR-47e)
            reviewSvc->>reviewSvc: every earlier Blocking addressed → Approve whatever the LLM proposed, round-3 remarks Non-blocking · else Changes Requested (Final)
        end
        reviewSvc->>reviewSvc: pr.recordReview(decision, at) · round r, comments, downgrades, verdict (append-only)
        alt Approve
            reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, approved_gate_passed) · T6
            kanbanSvc-->>-reviewSvc: card → In QA
            reviewSvc->>reviewSvc: prepareQa(revisionId) (ref SEQ-30 ①)
        else changes requested
            reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, changes_requested) · T5
            kanbanSvc-->>-reviewSvc: card → In Progress
        end
        reviewSvc-->>-reviewHandler: recorded
    end
    Note over reviewHandler,publisher: job.complete and commit (ref SEQ-01) · post-commit pr.reviewed, card.moved · ReviewRecorded → MetricsSvc (MT-2)
```

**Participant mapping (D-12)**

| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `Learner` (actor) | Learner (human actor) | — | — |
| `web : WebApp` | *external*: Next.js web application | — | `frontend/` |
| `reviewRouter : ReviewRouter` | `ReviewRouter` «boundary» | CD-28b | `app/api/routers/review.py` |
| `reviewSvc : ReviewSvc` | `ReviewSvc` «service» (L4) | CD-26d | `app/services/review.py` |
| `pullRequests : PullRequestRepository` | `PullRequestRepository` «interface»; `forComment` added by I-66 | CD-16a | `app/repositories/` |
| `enrollSvc : EnrollSvc` | `EnrollSvc` «service» (L2), called by ReviewSvc (I-65) | CD-26c | `app/services/enroll.py` |
| `kanbanSvc : KanbanSvc` | `KanbanSvc` «service» (L3) | CD-26c | `app/services/kanban.py` |
| `clockSvc : ClockSvc` | `ClockSvc` «service» (L0) | CD-26b | `app/services/clock.py` |
| `jobs : JobScheduling` | `JobScheduling` «interface» | CD-18a | `app/repositories/` |
| `decisionLog : DecisionLog` | `DecisionLog` «interface» | CD-12a | `app/repositories/` |
| `sandboxHandler : SandboxRunHandler` | `SandboxRunHandler` (row `gate_run`) | CD-18b | `app/workers/handlers/` |
| `reviewHandler : ReviewRoundHandler` | `ReviewRoundHandler` (row `review_round`) | CD-18b | `app/workers/handlers/` |
| `orch : AgentOrchestrator` | `AgentOrchestrator` «service · facade» | CD-17b | `app/agents/orchestrator.py` |
| `publisher : EventPublisher` | `EventPublisher` «interface» (post-commit, named in notes) | CD-25c | `app/services/ports/events.py` |
| `uow : UnitOfWork` (reply) | `UnitOfWork` «interface», seen as `ReviewUnitOfWork` | CD-25c, CD-26d | `app/repositories/uow.py` |

Operations used: `ReviewRouter.reply` / `resolve`; `ReviewSvc.reply` / `resolve` / `recordGate` / `reviewContext` (I-66) / `recordReview`; `PullRequestRepository.forComment` (I-66) / `getForUpdate` / `save`; `EnrollSvc.access` (I-65); `KanbanSvc.applyReviewOutcome`; `ClockSvc.dueAfter`; `JobScheduling.add`; `DecisionLog.append`; `AgentOrchestrator.runTurn`; `UnitOfWork.lock` / `commit`. Self-calls: `PullRequest.reply` / `resolve` / `recordReview`, `ReviewPolicySelector.select`, the four `ReviewRoundPolicy.decide` strategies, `AddressedSpec.openBlocking`, `VerdictNormalizer.normalize`, `ReviewSvc.prepareQa`. Not SDD_04 operations: `open()` / `close()`, HTTP status codes.

**Walkthrough**

- **Steps 1–20 (reply, ①):** the comment's PR is found and checked for ownership (404 for another learner). The PR is locked (70, row 20) and the reply is appended (FR-50).
- **Steps 21–25 (resolve):** the same check and lock; `pr.resolve` appends the resolution only when a learner reply exists, otherwise 409 "reply first". A comment is **addressed** exactly when it has a reply and a resolution (FR-47d); the PR view shows the open Blocking count (UI-46).
- **② (no steps):** code fixes, test runs and the resubmission are SEQ-22, SEQ-23 and SEQ-26 ②: revision n + 1, linked to n, with its incremental diff.
- **Steps 26–27 (policy, ③):** inside the gate-result transaction of SEQ-26 ③ (locks 60 → 70 → 84), `ReviewPolicySelector` reads `llmRoundsUsed` (k), the latest verdict and the rebase-only flag.
- **Steps 28–33 (rebase-only, ADR-026):** an approved PR returned only by Needs Update and resubmitted with the same files keeps its approval: `approval_carried_forward`, no round and no MT-2 round, also after round 3 (FR-47i). Card → In QA (T6), Decision Log, `prepareQa`.
- **Steps 34–37 (k = 1 or 2):** the next LLM round r = k + 1 is scheduled 15–90 business minutes ahead inside the shift.
- **Steps 38–47 (k = 3, gate-only, FR-47f):** no LLM review. `GateOnlyPolicy` records a `gate_only` round (+1 for MT-2): Approve when every Blocking comment is addressed (T6, Decision Log, `prepareQa`), otherwise Changes Requested (Final) listing the open comments (T5). An immediately due `review_round` job carries the acknowledgement-only turn, which is offered no tools and cannot change state (FR-47g).
- **Steps 48 (end of ③):** the gate job commits (SEQ-02).
- **Steps 49–52 (review job, ④):** guards as in SEQ-27. `reviewContext` gives the incremental diff since revision n and the earlier comments with their addressed state (FR-47c), or acknowledgement-only. The Tech Lead's view on whether an earlier comment was fixed is advisory; the deterministic "addressed" check decides.
- **Steps 53–57 (rounds 2–3):** `recordReview` locks ticket → PR (60 → 70, row 22). Scope rule: a new Blocking comment anchored outside the lines changed in revision n + 1 is recorded as Non-blocking with its proposed severity kept (FR-47c, h). **Round 2:** the LLM verdict through `VerdictNormalizer` (ADR-025). **Round 3 (FR-47e):** if every Blocking comment of rounds 1–2 is addressed, Approve whatever the LLM proposed, with all round-3 remarks Non-blocking; otherwise Changes Requested (Final), with in-scope round-3 Blocking comments kept Blocking.
- **Steps 58–63 (outcome):** Approve → T6 and `prepareQa`; otherwise T5. The job commits; `ReviewRecorded` feeds MT-2.

**Design notes (interpretations confirmed 2026-11-15, unchanged)**

- Round 3 "every Blocking comment" means the Blocking comments of rounds 1–2; counting round-3 comments would contradict "whatever verdict the LLM proposes" (FR-47e).
- Only gate-passed gate-only resubmissions count for MT-2; gate failures are excluded (FR-47a).
- A resubmission after a QA failure (T8) takes the normal path: with fewer than 3 LLM rounds it gets the next round.

**Traceability**

| Element | Requirements | ADRs / design |
|---|---|---|
| Reply, resolve, deterministic "addressed" | FR-46, FR-47(d), UI-46 | ADR-019, CD-16a, CD-16b `AddressedSpec` |
| Revision n + 1 linked, incremental diff | FR-46, FR-47(c), UI-45 | ADR-005 |
| Scope rule with recorded downgrades | FR-47(c), FR-47(h) | ADR-019, CD-16b `LineScope` |
| Round-3 enforced verdict | FR-47(e) | ADR-019, `FinalReviewPolicy` |
| Gate-only resubmissions, +1 round each | FR-47(f), App. B MT-2 | ADR-019, `GateOnlyPolicy` |
| Termination guarantee, acknowledgement without tools | FR-47(g) | ADR-019, I-66 |
| Verdict consistency | FR-45, FR-47(d) | ADR-025 |
| Rebase-only carry-forward, no MT-2 round | FR-47(i), App. B MT-2 | ADR-026, `RebaseOnlyPolicy` |
| Round display ("Round 2 of 3", "Gate-only resubmission") | UI-47 | — |
| Ownership and lock order | FR-09 | CD-28 R-3, I-65, ADR-033 |

---

### SEQ-30: QA Verification, Merge to `main` / Bug Ticket

**Scope:** the merge candidate prepared on approval, the hidden-suite result, and then either the merge to `main` or the linked Bug ticket, with the QA agent's announcement.

> **rev. 3 (2026-11-20, UML 2.5 refactor; for team review):** ① is `ReviewSvc.prepareQa` inside the approval transaction (SEQ-26 ③, SEQ-27, SEQ-28) with `SnapshotSvc.mergeCandidate` (`MergeCandidatePolicy`, CD-14a) and a `QaRun` (CD-15a); the job is a plain `qa_run` for `SandboxRunHandler` (CD-18b). **Changed from rev. 2:** rev. 2 drew the worker calling `prepare_qa` when the job started; the candidate is now built when the approval commits, so the `qa_run` job is the ordinary sandbox job of SEQ-02 (the same candidate, the same rule). ③ is `ReviewSvc.recordQa` with the full lock set 60 → 70 → 80 → 82 → 84 (F-1, F-6), `HiddenResultRedactor` before storage (I-37), `SnapshotSvc.advanceMain` (merge), `BugTicketFactory` + `KanbanSvc.addBugTicket` (I-38). The QA announcement turn runs in the same `qa_run` job after `recordQa`, and the working copy is archived by SnapshotSvc's `TicketMoved` handler on T7 (**I-67**).

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    participant reviewSvc as reviewSvc : ReviewSvc
    participant snapshotSvc as snapshotSvc : SnapshotSvc
    participant runs as runs : SandboxRunRepository
    participant jobs as jobs : JobScheduling
    participant sandboxHandler as sandboxHandler : SandboxRunHandler
    participant pullRequests as pullRequests : PullRequestRepository
    participant kanbanSvc as kanbanSvc : KanbanSvc
    participant jobUow as jobUow : UnitOfWork
    participant decisionLog as decisionLog : DecisionLog
    participant notifySvc as notifySvc : NotifySvc
    participant dispatcher as dispatcher : DomainEventDispatcher
    participant orch as orch : AgentOrchestrator
    participant publisher as publisher : EventPublisher

    Note over reviewSvc,publisher: ① prepareQa(revisionId) · inside the approval transaction of SEQ-26 ③ / SEQ-27 / SEQ-28, or after a superseded QA run (③)
    activate reviewSvc
    reviewSvc->>+snapshotSvc: mergeCandidate(revisionId, head)
    snapshotSvc-->>-reviewSvc: MergeCandidate · current main M + the PR's modified files | conflicts (MergeCandidatePolicy)
    alt conflicts · a modified file was also changed on main since the PR base
        reviewSvc->>reviewSvc: pr.markNeedsUpdate(at) · no QA run
        reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, needs_update) · T8 (ref SEQ-31)
        kanbanSvc-->>-reviewSvc: card → In Progress
    else candidate built · equals the PR snapshot when M is its base (FR-48)
        reviewSvc->>+runs: add(QaRun(revision, candidateRevisionId = M, candidateManifest, hidden suite of the ticket's current version))
        runs-->>-reviewSvc: ok
        reviewSvc->>+jobs: add(Job.schedule(qa_run, immediate)) · QA is not shift-bound (FR-48, FR-65)
        jobs-->>-reviewSvc: ok
    end
    deactivate reviewSvc

    Note over reviewSvc,publisher: ② ref SEQ-01 claim and SEQ-02 · hidden suite on the candidate · hidden test source never leaves the runner

    Note over reviewSvc,publisher: ③ QA result transaction · the job's Unit of Work
    sandboxHandler->>+reviewSvc: recordQa(runId, envelope)
    reviewSvc->>+runs: get(runId)
    runs-->>-reviewSvc: QaRun · prRevisionId, candidateRevisionId M · read without a lock
    reviewSvc->>+pullRequests: get(prId)
    pullRequests-->>-reviewSvc: PullRequest · ticketId
    reviewSvc->>+kanbanSvc: lockScope(ticketId)
    kanbanSvc-->>-reviewSvc: LockSet · the ticket, tickets Blocked by it, its Bug children (I-56)
    reviewSvc->>+jobUow: lock(scope ∪ PullRequest ∪ Codebase ∪ WorkingCopy ∪ SandboxRun) · 60 → 70 → 80 → 82 → 84 (F-1, F-6)
    jobUow-->>-reviewSvc: locked · two QA runs cannot merge at the same time
    reviewSvc->>+pullRequests: getForUpdate(prId)
    pullRequests-->>-reviewSvc: PullRequest
    reviewSvc->>+runs: getForUpdate(runId)
    runs-->>-reviewSvc: QaRun
    reviewSvc->>reviewSvc: HiddenResultRedactor.redact(results, hidden) · run.complete(outcome, redacted, now) · markFirstQaRun() for the first QA run of this revision (MT-1)
    reviewSvc->>+snapshotSvc: mergeCandidate(revisionId, head)
    snapshotSvc-->>-reviewSvc: MergeCandidate · headSeq of main now
    alt main moved past M while QA ran
        reviewSvc->>reviewSvc: run.markSuperseded() · prepareQa(revisionId) on the new candidate (①)
    else hidden suite passed
        reviewSvc->>+snapshotSvc: advanceMain(enrollmentId, candidate.manifest, SourceRef(merge, revisionId))
        snapshotSvc-->>-reviewSvc: MainRevisionId · Codebase.advance appends the new main revision, raises MainAdvanced
        reviewSvc->>reviewSvc: pr.recordQa(runId, passed, at) · pr.merge(mainRevisionId, at)
        reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, qa_passed_merged) · T7
        kanbanSvc-->>-reviewSvc: card → Done · doneB vs soft deadline (MT-4), raises TicketDone
        reviewSvc->>+decisionLog: append(merge · "merged")
        decisionLog-->>-reviewSvc: ok
        reviewSvc->>+notifySvc: notify(learnerId, pr_merged, facts, enrollmentId)
        notifySvc-->>-reviewSvc: NotificationId
    else hidden suite failed · failing tests or a limit status
        reviewSvc->>reviewSvc: pr.recordQa(runId, failed, at) · bug = BugTicketFactory.create(pr, run, redactor.failingSummary(results), key, at) · names and categories only
        reviewSvc->>+kanbanSvc: addBugTicket(bug) (I-38)
        kanbanSvc-->>-reviewSvc: TicketId · linked to the parent, To Do, the learner's ticket
        reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, qa_failed) · T8
        kanbanSvc-->>-reviewSvc: card → In Progress
        reviewSvc->>+notifySvc: notify(learnerId, qa_failed, facts, enrollmentId)
        notifySvc-->>-reviewSvc: NotificationId
    end
    reviewSvc->>+runs: save(run)
    runs-->>-reviewSvc: ok
    reviewSvc->>+pullRequests: save(pr)
    pullRequests-->>-reviewSvc: ok · QaPassed / QaFailed / PrMerged
    reviewSvc-->>-sandboxHandler: QaOutcome
    sandboxHandler->>+orch: runTurn(scheduled · QA Automation · announce the outcome) (I-67)
    Note over orch: ref SEQ-03 · context holds only test names and categories (NFR-22) · sign-off or Bug ticket link in #35;qa-testing
    orch-->>-sandboxHandler: TurnResult
    sandboxHandler->>+jobUow: commit() · after job.complete (ref SEQ-02)
    jobUow->>+dispatcher: dispatch([MainAdvanced, TicketDone, QaPassed, PrMerged …], uow)
    Note over dispatcher: MainAdvanced → SnapshotSvc flags stale copies, ReviewSvc ensures revalidate_open_prs (ref SEQ-31, I-34)<br/>TicketDone → KanbanSvc clears dependent flags (F2), closes Bug children, sprint_gate_check (ref SEQ-43) · EventSvc · MetricsSvc<br/>TicketMoved T7 → SnapshotSvc archives the ticket's working copy (I-67)
    dispatcher-->>-jobUow: done
    jobUow-)publisher: publish(qa.completed, card.moved, main.advanced → enrollment:{id}) · post-commit
    jobUow-->>-sandboxHandler: committed
```

**Participant mapping (D-12)**

| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `reviewSvc : ReviewSvc` | `ReviewSvc` «service» (L4) | CD-26d | `app/services/review.py` |
| `snapshotSvc : SnapshotSvc` | `SnapshotSvc` «service» (L3) | CD-26c | `app/services/snapshot.py` |
| `runs : SandboxRunRepository` | `SandboxRunRepository` «interface» | CD-15a | `app/repositories/` |
| `jobs : JobScheduling` | `JobScheduling` «interface» | CD-18a | `app/repositories/` |
| `sandboxHandler : SandboxRunHandler` | `SandboxRunHandler` (row `qa_run`) | CD-18b | `app/workers/handlers/` |
| `pullRequests : PullRequestRepository` | `PullRequestRepository` «interface» | CD-16a | `app/repositories/` |
| `kanbanSvc : KanbanSvc` | `KanbanSvc` «service» (L3) | CD-26c | `app/services/kanban.py` |
| `jobUow : UnitOfWork` | `UnitOfWork` «interface», the `qa_run` job's transaction | CD-25c | `app/repositories/uow.py` |
| `decisionLog : DecisionLog` | `DecisionLog` «interface» | CD-12a | `app/repositories/` |
| `notifySvc : NotifySvc` | `NotifySvc` «service» (L0) | CD-22 | `app/services/notify/service.py` |
| `dispatcher : DomainEventDispatcher` | `DomainEventDispatcher` «service» | CD-25c | `app/services/events/dispatcher.py` |
| `orch : AgentOrchestrator` | `AgentOrchestrator` «service · facade» (QA Automation turn) | CD-17b | `app/agents/orchestrator.py` |
| `publisher : EventPublisher` | `EventPublisher` «interface» | CD-25c | `app/services/ports/events.py` |

Operations used: `ReviewSvc.prepareQa` / `recordQa`; `SnapshotSvc.mergeCandidate` / `advanceMain`; `SandboxRunRepository.add` / `get` / `getForUpdate` / `save`; `JobScheduling.add`; `PullRequestRepository.get` / `getForUpdate` / `save`; `KanbanSvc.lockScope` / `applyReviewOutcome` / `addBugTicket`; `UnitOfWork.lock` / `commit`; `DecisionLog.append`; `NotifySvc.notify`; `DomainEventDispatcher.dispatch`; `AgentOrchestrator.runTurn`; `EventPublisher.publish`. Self-calls: `PullRequest.markNeedsUpdate` / `recordQa` / `merge`, `QaRun` construction, `HiddenResultRedactor.redact` / `failingSummary`, `SandboxRun.complete`, `QaRun.markFirstQaRun`, `SandboxRun.markSuperseded`, `BugTicketFactory.create`.

**Walkthrough**

- **Steps 1–9 (merge candidate, ①):** QA tests exactly what would be merged: the current `main` revision M plus the PR's modified files. When M is still the PR's base this is the PR snapshot itself (FR-48); when `main` advanced cleanly in other files it is the real merge result, so nothing untested reaches `main`. A per-file conflict means Needs Update (T8, SEQ-31). Otherwise a `QaRun` with the candidate and the ticket's current hidden-suite version (FR-74) and an immediately due `qa_run` job are inserted; QA is not shift-bound (FR-48, FR-65).
- **② (no steps):** SEQ-01 claims the job and SEQ-02 runs the hidden suite on the candidate; hidden test source never leaves the runner (ADR-009).
- **Steps 10–22 (lock and record):** `recordQa` reads the run and the PR, takes the lock scope (the ticket, tickets Blocked by it, its Bug children) and locks ticket → PR → `main` pointer → working copy → run in one set (row 24). Two QA runs therefore cannot merge at the same time. Results are redacted before they are stored (I-37); the first QA run of the revision is the MT-1 input.
- **Steps 24–26 (superseded):** if `main` moved past M while QA ran, the run is marked superseded and a new candidate and run are prepared (①).
- **Steps 27–35 (pass):** `advanceMain` appends the new `main` revision (`MainAdvanced`); the PR is merged; the card moves to Done (T7), which records on-time delivery against the soft deadline (MT-4) and raises `TicketDone`; Decision Log "merged"; the learner is notified.
- **Steps 36–42 (fail):** a `BugTicket` linked to the parent is created **from the structured result**: failing test names and categories only (FR-48, NFR-22, UI-48); its content is not written by the LLM. Card → In Progress (T8).
- **Steps 43–49 (save and announce):** run and PR are saved. The QA Automation turn announces the sign-off or the Bug ticket link in #qa-testing; its context holds only test names and categories (I-67).
- **Steps 50–54 (commit):** at commit the handlers run in the same transaction: `MainAdvanced` → SnapshotSvc flags stale working copies and ReviewSvc ensures `revalidate_open_prs` (SEQ-31, I-34); `TicketDone` → KanbanSvc clears dependent flags (F2), closes the ticket's Bug children and ensures the sprint gate check (SEQ-43), EventSvc and MetricsSvc; T7 → SnapshotSvc archives the working copy (I-67). Events are published after commit.

**Design notes**

- `file_bug_ticket` (QA allow-list) is executed deterministically on the QA agent's behalf; the LLM only writes the announcement.
- A Bug ticket closes when its parent reaches Done; the learner fixes the defect through the parent's working copy and PR.
- Lock order (row 24): 60 (ticket, dependents, Bug children, ascending ids) → 70 → 80 → 82 → 84 → 88 (event signal) → 100.

**Traceability**

| Element | Requirements | ADRs / design |
|---|---|---|
| Hidden suite after approval, independent of shift | FR-48, FR-65 | ADR-009, ADR-017 |
| Merge candidate, merge into `main`, card Done | FR-48, App. A T7 | ADR-005, CD-14a `MergeCandidatePolicy` |
| Linked Bug ticket, names and categories only | FR-48, NFR-22, UI-48, App. A T8 | ADR-009, I-37, I-38 |
| Hidden-suite version after events | FR-74 | ADR-013 |
| Immutable QA results, MT-1, MT-4 | FR-50, App. B MT-1, MT-4 | ADR-014 |
| Auto-clear of dependent flags | FR-24, App. A F2 | ADR-002, index §3.2 |
| Follow-ups: re-validation, sprint gate, metrics | FR-49, FR-30, FR-78, FR-82 | I-34, ADR-029 |
| Lock order | — | ADR-033 (F-1, F-6), I-56, I-67 |

---

### SEQ-31: Re-validate Open PRs after `main` Advances

**Scope:** what happens to every open PR and working copy when `main` gets a new revision, from a merge (SEQ-30) or an event patch (SEQ-40).

> **rev. 3 (2026-11-20, UML 2.5 refactor; for team review):** the worker is `RevalidateOpenPrsHandler` calling `ReviewSvc.revalidateOpenPrs(enrollmentId, head)` (CD-26d). "Applies cleanly" is `SnapshotSvc.mergeCandidate` (`MergeCandidatePolicy`); stale working copies are `SnapshotSvc.flagStaleCopies`; a re-validation gate result is `ReviewSvc.recordGate` with `RevalidationPolicy` (CD-16c). **Changed from rev. 2:** rev. 2 changed conflicting PRs after marking working copies, which would lock tickets (60) after working copies (82); the candidates are now computed first without locks, then tickets, PRs and working copies are locked in one ascending set (60 → 70 → 82), so the transaction follows ADR-033. Behaviour unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    participant revalidateHandler as revalidateHandler : RevalidateOpenPrsHandler
    participant reviewSvc as reviewSvc : ReviewSvc
    participant pullRequests as pullRequests : PullRequestRepository
    participant snapshotSvc as snapshotSvc : SnapshotSvc
    participant kanbanSvc as kanbanSvc : KanbanSvc
    participant jobUow as jobUow : UnitOfWork
    participant runs as runs : SandboxRunRepository
    participant jobs as jobs : JobScheduling
    participant notifySvc as notifySvc : NotifySvc
    participant sandboxHandler as sandboxHandler : SandboxRunHandler
    participant publisher as publisher : EventPublisher

    Note over revalidateHandler,publisher: ref SEQ-01 · revalidate_open_prs was ensured in the transaction that advanced main (merge SEQ-30, event patch SEQ-40 · I-34)
    revalidateHandler->>+reviewSvc: revalidateOpenPrs(enrollmentId, head M′)
    reviewSvc->>+pullRequests: openFor(enrollmentId)
    pullRequests-->>-reviewSvc: list of PullRequest · latest revision in Code Review or In QA · read without locks
    loop each open PR · pure reads first
        reviewSvc->>+snapshotSvc: mergeCandidate(revisionId, M′)
        snapshotSvc-->>-reviewSvc: MergeCandidate · clean, or conflicts = files changed on main since the PR base and by the PR
    end
    reviewSvc->>+kanbanSvc: lockScope(ticketId) · for each conflicting PR
    kanbanSvc-->>-reviewSvc: LockSet
    reviewSvc->>+jobUow: lock(scopes ∪ conflicting PullRequests ∪ stale WorkingCopies) · 60 → 70 → 82, ascending ids
    jobUow-->>-reviewSvc: locked
    reviewSvc->>+snapshotSvc: flagStaleCopies(enrollmentId, M′)
    snapshotSvc-->>-reviewSvc: count · copies whose base ≠ M′ marked stale + "Update from main" notification (FR-42, UI-31)
    loop each open PR
        alt conflicts · does not apply cleanly
            reviewSvc->>reviewSvc: pr.markNeedsUpdate(at) · no gate run (see ③)
        else applies cleanly
            reviewSvc->>+runs: add(GateRun(revision, purpose revalidation, candidate M′))
            runs-->>-reviewSvc: ok · not a new revision, excluded from MT-3
            reviewSvc->>+jobs: add(Job.schedule(gate_run, immediate))
            jobs-->>-reviewSvc: ok
        end
    end
    Note over reviewSvc: conflicting PRs continue at ③ in this same transaction
    reviewSvc-->>-revalidateHandler: done · the handler completes the job and commits (ref SEQ-01)

    Note over revalidateHandler,publisher: ② each re-validation gate result · ref SEQ-02 · the job's Unit of Work
    sandboxHandler->>+reviewSvc: recordGate(runId, envelope) · purpose revalidation
    reviewSvc->>+kanbanSvc: lockScope(ticketId)
    kanbanSvc-->>-reviewSvc: LockSet
    reviewSvc->>+jobUow: lock(scope ∪ PullRequest ∪ SandboxRun) · 60 → 70 → 84
    jobUow-->>-reviewSvc: locked
    reviewSvc->>reviewSvc: run.complete(…) · RevalidationPolicy.evaluate(pr, candidate, gate) → RevalidationResult
    alt stillValid · gate passed
        reviewSvc->>reviewSvc: pr.recordGate(runId, passed, at) · event "revalidated against M′" · PR keeps its column
        Note over reviewSvc: in Code Review the review continues · in QA, SEQ-30 tests the candidate on the current main
    else gate failed
        reviewSvc->>reviewSvc: pr.markNeedsUpdate(at)
    end
    reviewSvc-->>-sandboxHandler: recorded

    Note over revalidateHandler,publisher: ③ Needs Update (FR-49) · conflict in ① or failed re-validation gate in ② · same transaction as its trigger
    activate reviewSvc
    reviewSvc->>+jobs: cancelPending(enrollmentId, review_round · qa_run, needs update) · jobs of this revision
    jobs-->>-reviewSvc: cancelled count
    alt ticket in Code Review
        reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, needs_update) · T5
        kanbanSvc-->>-reviewSvc: card → In Progress
    else ticket in In QA
        reviewSvc->>+kanbanSvc: applyReviewOutcome(ticketId, needs_update) · T8 (SRS rev. f, P-8)
        kanbanSvc-->>-reviewSvc: card → In Progress
    end
    reviewSvc->>+notifySvc: notify(learnerId, needs_update, "Update from main, then resubmit", enrollmentId)
    notifySvc-->>-reviewSvc: NotificationId
    reviewSvc->>+pullRequests: save(pr)
    pullRequests-->>-reviewSvc: ok · PrNeedsUpdate
    deactivate reviewSvc
    jobUow-)publisher: publish(pr.needs_update, card.moved → enrollment:{id}) · post-commit
    Note over revalidateHandler,publisher: the learner updates from main with per-file conflict resolution (updateFromMain, ref SEQ-24 deferred) and resubmits (SEQ-26)<br/>an approved PR resubmitted with the same files keeps its approval (ADR-026, SEQ-28 ③)
```

**Participant mapping (D-12)**

| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `revalidateHandler : RevalidateOpenPrsHandler` | `RevalidateOpenPrsHandler` (`JobHandler`, row `revalidate_open_prs`) | CD-18b | `app/workers/handlers/` |
| `reviewSvc : ReviewSvc` | `ReviewSvc` «service» (L4) | CD-26d | `app/services/review.py` |
| `pullRequests : PullRequestRepository` | `PullRequestRepository` «interface» | CD-16a | `app/repositories/` |
| `snapshotSvc : SnapshotSvc` | `SnapshotSvc` «service» (L3) | CD-26c | `app/services/snapshot.py` |
| `kanbanSvc : KanbanSvc` | `KanbanSvc` «service» (L3) | CD-26c | `app/services/kanban.py` |
| `jobUow : UnitOfWork` | `UnitOfWork` «interface», the job's transaction | CD-25c | `app/repositories/uow.py` |
| `runs : SandboxRunRepository` | `SandboxRunRepository` «interface» | CD-15a | `app/repositories/` |
| `jobs : JobScheduling` | `JobScheduling` «interface» | CD-18a | `app/repositories/` |
| `notifySvc : NotifySvc` | `NotifySvc` «service» (L0) | CD-22 | `app/services/notify/service.py` |
| `sandboxHandler : SandboxRunHandler` | `SandboxRunHandler` (row `gate_run`, purpose revalidation) | CD-18b | `app/workers/handlers/` |
| `publisher : EventPublisher` | `EventPublisher` «interface» | CD-25c | `app/services/ports/events.py` |

Operations used: `ReviewSvc.revalidateOpenPrs` / `recordGate`; `PullRequestRepository.openFor` / `save`; `SnapshotSvc.mergeCandidate` / `flagStaleCopies`; `KanbanSvc.lockScope` / `applyReviewOutcome`; `UnitOfWork.lock`; `SandboxRunRepository.add`; `JobScheduling.add` / `cancelPending`; `NotifySvc.notify`; `EventPublisher.publish`. Self-calls: `PullRequest.markNeedsUpdate` / `recordGate`, `GateRun` construction, `SandboxRun.complete`, `RevalidationPolicy.evaluate`.

**Walkthrough**

- **Steps 1–5 (reads first):** the job was ensured in the transaction that advanced `main`, so a crash cannot lose it (ADR-023, I-34). The open PRs (latest revision in Code Review or In QA) are read and each gets its merge candidate against M′, without locks.
- **Steps 6–9 (one lock set):** the tickets and PRs of conflicting PRs and every working copy behind M′ are locked together in ascending (rank, id) order (60 → 70 → 82, CD-26 §2.7 row 25).
- **Steps 10–11 (stale copies):** every working copy whose base is behind M′ is marked stale and its learner gets the "Update from main" notice (FR-42, UI-31).
- **Steps 12–16 (per PR):** a PR that modified a file `main` also changed does not apply cleanly: Needs Update without a gate run (③). Otherwise a re-validation `GateRun` on the candidate and an immediately due `gate_run` job are inserted (FR-49); this is not a learner submission, creates no revision and is excluded from MT-3.
- **Step 17:** the handler completes the job and commits (SEQ-01).
- **Steps 18–26 (gate result, ②):** ticket → PR → run are locked (60 → 70 → 84, row 26). `RevalidationPolicy` keeps a PR whose candidate is clean and whose gate passed: the timeline gets "revalidated against M′" and the PR keeps its column (in Code Review the review continues; in QA, SEQ-30 tests against the current `main`). A failed gate means Needs Update.
- **Steps 27–37 (Needs Update, ③, FR-49):** pending `review_round` and `qa_run` jobs of the revision are cancelled; the card returns to In Progress, by T5 from Code Review or T8 from In QA (SRS rev. f, P-8); the learner is told to update from `main` and resubmit; `PrNeedsUpdate` is saved and `pr.needs_update`, `card.moved` are published after commit.
- **After:** the learner updates from `main` with per-file conflict resolution (`SnapshotSvc.updateFromMain(learnerId, copyId)`, I-63; SEQ-24 deferred) and resubmits (SEQ-26). An approved PR resubmitted with the same files keeps its approval (ADR-026, SEQ-28 ③).

**Traceability**

| Element | Requirements | ADRs / design |
|---|---|---|
| Notify and flag working copies | FR-42, UI-31 | ADR-024 |
| Re-validate every open PR through the gate | FR-49 | ADR-008, CD-16c `RevalidationPolicy` |
| "Applies cleanly" = no per-file overlap | FR-42, FR-49 | ADR-005, CD-14a `MergeCandidatePolicy` |
| Needs Update → In Progress | FR-49, App. A T5, T8 (rev. f) | P-8 |
| Approval kept after a rebase-only resubmission | FR-47(i) | ADR-026 |
| Triggered by merges and event patches | FR-48, FR-74 | ADR-013, ADR-023, I-34 |
| Lock order | — | ADR-033, I-56 |

---

## 7.7 Amendments Raised by Phase 5 (I-65 – I-67, for team confirmation)

As with I-53 and I-57 – I-64, the amendments are stated here, in CD-28 §6 and in the SDD_04 index §11; the locked SDD_04b text is left as is.

| # | Amendment | Why | SDD_04 signature / text sync |
|---|---|---|---|
| I-65 | **ReviewSvc ownership and activity.** ReviewSvc gains the downward call `EnrollSvc.access` · `recordActivity` (L4 → L2, allowed by ADR-032 rule 1), and applies I-63 to its learner-facing operations (`submit`, `reply`, `resolve`, `withdraw`, `pullRequest`). `SnapshotSvc.buildSnapshot(learnerId, copyId)` checks ownership, the workspace gate, `canSubmitPr()` and base = current `main` before writing any blob. | CD-28 R-3 and the activity record of SEQ-26 (CD-26 §2.7 row 17 locks the enrollment) need EnrollSvc; ReviewSvc had no such edge, and `buildSnapshot(copyId)` would have written S3 objects before any ownership check. | CD-00b: new edge ReviewSvc → EnrollSvc; CD-26 §2.5 ReviewSvc row "Calls" + EnrollSvc; CD-26c `buildSnapshot(learnerId, copyId)`. |
| I-66 | **Review job context, comment lookup, T4.** `ReviewSvc.reviewContext(revisionId) ReviewTurnContext [0..1]` (query: none when the revision is no longer current; full diff for round 1, incremental diff + earlier comments for rounds 2–3, acknowledgement-only after a gate-only decision). `PullRequestRepository.forComment(commentId) PullRequest` (7 operations, accepted like the other aggregate repositories). The gate-only acknowledgement runs as an immediately due `review_round` job without tools. T4 is `KanbanSvc.moveTicket(Actor.system(), ticketId, code_review)`; an off-shift review job is moved with `Job.suspend()` → `resume(dueAt)`. | The handler must decide cancel / move / run before the LLM call; comment routes carry only the comment id; services never call `agents/` (ADR-032). | CD-26d ReviewSvc (+1 query); CD-16a `PullRequestRepository` (+1); CD-26c `applyReviewOutcome` note: T5 – T8 (T4 through `moveTicket`). |
| I-67 | **Post-merge housekeeping.** SnapshotSvc's `TicketMoved` handler (I-61) also archives the ticket's working copy on T7 (Done). The QA Automation announcement turn runs in the `qa_run` job after `recordQa`, before the commit. `prepareQa` runs in the approval transaction, so the `qa_run` job is a plain sandbox job. | Rev. 2 drew ReviewSvc archiving the working copy (a SnapshotSvc aggregate) and calling the QA agent; neither is allowed under ADR-032. | Index §3.2 row `TicketMoved` → SnapshotSvc extended (T2 open, T7 archive); CD-18b handler catalogue note for `qa_run`. |

## 7.8 Validation (Phase 5, rev. 3)

| Check | SEQ-25 | SEQ-26 | SEQ-27 | SEQ-28 | SEQ-30 | SEQ-31 |
|---|---|---|---|---|---|---|
| mermaid-cli 11.16.0 render | OK | OK | OK | OK | OK | OK |
| Messages (`autonumber` steps, read from the rendered SVG) | 36 | 70 | 47 | 63 | 54 | 37 |
| D-10: activation bars, all at nesting level 0 | 17 / 17 | 30 / 30 | 21 / 21 | 25 / 25 | 25 / 25 | 17 / 17 |
| D-11: ephemeral `uow` with «create» and X (`fix_destroy.py`) | — | 1 | — (`jobUow`) | 1 | — (`jobUow`) | — (`jobUow`) |
| D-9: SDD_04 / CD-28 lifelines + external | 8 + 1 | 16 + 1 | 12 + 0 | 14 + 1 | 13 + 0 | 11 + 0 |
| Every operation exists in SDD_04, CD-28 or I-57 – I-67 | yes | yes | yes | yes | yes | yes |
| Lock order as acquired (ADR-033, CD-26 §2.7) | — | 40 → 60 → 70 → 82 → 100 · 60 → 70 → 84 → 100 | 60 → 70 → 100 | 70 · 60 → 70 → 84 → 100 · 60 → 70 → 100 | 60 → 70 → 80 → 82 → 84 → 100 | 60 → 70 → 82 → 100 · 60 → 70 → 84 → 100 |
