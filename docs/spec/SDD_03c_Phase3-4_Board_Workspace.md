# WorkSim — SDD §3: Detailed Sequence Diagrams — Phase 3–4: Sprint Board & Code Workspace
 
> Part of `claude/SDD_03_Sequence_Diagrams.md` (index: scope, catalogue, conventions D-1 – D-12, design decisions, SRS impact). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-033 · SDD_04 (locked 2026-11-19) + CD-28 (`SDD_04b9_Spec_API_Layer.md`, locked 2026-11-20). Every diagram is validated with mermaid-cli 11.16.0 and the D-10 activation check.
> **Status (2026-11-20):** Phase 3–4 refactored to UML 2.5 notation (D-8 – D-12) and delivered complete for team review: **SEQ-16 rev. 2, SEQ-17 rev. 2, SEQ-19 rev. 2, SEQ-22 rev. 2, SEQ-23 rev. 2**. The rev. 1 diagrams (locked 2026-11-15) stay the record until these are approved. Behaviour is unchanged unless a revision note says otherwise. Gap **G-5 is resolved** by I-63 (§6.6); this part also raises amendments **I-61, I-62 and I-64** (§6.6), which change no locked diagram.
 
**Notation used in this part (index §2.2).** Lifelines are `instanceName : ClassName` with the SDD_04 or CD-28 class; lifelines outside WorkSim's code are marked *external* in the mapping tables. Permanent objects (routers, services, ports, repositories, job handlers) sit in the header with dashed lifelines and no X. A Unit of Work opened by a service for one API call is ephemeral: it appears at its «create» `open()` and ends with the UML X at its «destroy» `close()` (D-11). In job-driven diagrams (SEQ-19) the handler receives the Unit of Work from the scheduler (SEQ-01), so it is drawn as a permanent lifeline, as in SEQ-02. Every synchronous call has one activation bar and every return is labelled; domain operations on an aggregate the service holds are self-calls (plain arrows, D-10). `-)` is an asynchronous message (post-commit publication, push). Numbered sections ① – ④ are separate interactions.
 
**Common entry (CD-28 R-2).** Every protected route passes `RequestGuard` (`authenticate`, `requireCsrf`, `authorize`, `throttle`) before its own work; SEQ-08 ② draws it once and this part refers to it.
 
**Ownership on ticket-, working-copy- and run-scoped routes (I-63, closes G-5).** These routes carry a ticket, working-copy or run id, not an enrollment id, so the router passes `claims.userId` and the **service** checks ownership: it reads the resource without a lock, calls `EnrollSvc.access(learnerId, resource.enrollmentId)` (a downward L3 → L2 call) and answers `NotFound` for another learner's resource; SnapshotSvc also answers `WorkspaceLocked` while onboarding is incomplete (FR-17). Only then does it open its Unit of Work and lock.
 
---
 
## 6. Phase 3–4 — Sprint Board & Code Workspace
 
### SEQ-16: Pull / Return Ticket (Optimistic Move & Working-Copy Initialization)
 
**Scope:** the learner's two own transitions, T2 (To Do → In Progress) and T3 (In Progress → To Do), by drag-and-drop or the keyboard "Move to…" menu, with working-copy creation on the first pull.
 
> **rev. 2 (2026-11-20, UML 2.5 refactor; for team review):** the REST API is `kanbanRouter : KanbanRouter` (CD-28b) and the move is `KanbanSvc.moveTicket(actor, ticketId, to)` with the guards evaluated by `KanbanStateMachine` (CD-13b, I-29). Ownership is checked in the service (I-63). Locks follow ADR-033: enrollment (40) → ticket (60) up front (F-4), so "record learner activity" is `EnrollSvc.recordActivity` under a lock already held. **Changed from rev. 1:** rev. 1 drew `KanbanSvc` calling `SnapshotSvc.open_working_copy`; KanbanSvc and SnapshotSvc are both L3, and ADR-032 forbids same-level calls, so the working copy is opened by SnapshotSvc's handler of `TicketMoved` in the same Unit of Work (**I-61**). The transaction, its result and the lock ranks (CD-26 §2.7 row 10: 40 → 60 → 82 → 88) are unchanged. The response is the `TicketView`; the editor finds the working copy by ticket (SEQ-22 ①, I-62), so rev. 1's `working_copy_id` in the response is no longer needed. The open-PR check for T3 reads `BoardQuery.ticketDetail` (KanbanSvc's read port), which carries the ticket's PR status.
 
```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor learner as Learner
    participant web as web : WebApp
    participant kanbanRouter as kanbanRouter : KanbanRouter
    participant kanbanSvc as kanbanSvc : KanbanSvc
    participant tickets as tickets : TicketRepository
    participant enrollSvc as enrollSvc : EnrollSvc
    participant board as board : BoardQuery
    participant clockSvc as clockSvc : ClockSvc
    participant dispatcher as dispatcher : DomainEventDispatcher
    participant snapshotSvc as snapshotSvc : SnapshotSvc
    participant workingCopies as workingCopies : WorkingCopyRepository
    participant codebases as codebases : CodebaseRepository
    participant eventSvc as eventSvc : EventSvc
    participant publisher as publisher : EventPublisher
 
    Note over learner,publisher: ① Pull ticket · T2 To Do → In Progress · every route passes RequestGuard first (ref SEQ-08 ②)
    learner->>+web: drag card to In Progress · or keyboard "Move to…" menu
    web->>web: highlight the columns Appendix A allows · render the drop optimistically within 16 ms
    web->>+kanbanRouter: moveTicket(ticketId, body = to In Progress) · POST /api/tickets/{id}/move + X-CSRF-Token [HTTPS]
    kanbanRouter->>+kanbanSvc: moveTicket(Actor.learner(claims.userId), ticketId, in_progress)
    kanbanSvc->>+tickets: get(ticketId)
    tickets-->>-kanbanSvc: Ticket · read without a lock
    kanbanSvc->>+enrollSvc: access(learnerId, ticket.enrollmentId)
    enrollSvc-->>-kanbanSvc: EnrollmentAccess(status) | NotFound
    alt NotFound · ticket of another learner (I-63)
        Note over kanbanSvc: result = NotFound
    else owner
        create participant uow as uow : UnitOfWork
        kanbanSvc--)uow: «create» open()
        kanbanSvc->>+uow: lock(LockSet.of([Enrollment(id), Ticket(id)])) · ranks 40 → 60
        uow-->>-kanbanSvc: locked · a second tab waits here
        kanbanSvc->>+tickets: getForUpdate(ticketId)
        tickets-->>-kanbanSvc: Ticket · column, owner, Blocked flag
        kanbanSvc->>+tickets: learnerInProgressCount(enrollmentId)
        tickets-->>-kanbanSvc: wip
        kanbanSvc->>+clockSvc: businessNow(enrollmentId)
        clockSvc-->>-kanbanSvc: b
        kanbanSvc->>kanbanSvc: machine.decide(ticket, in_progress, TransitionContext(actor, now, b, wip, …))
        alt rejected · peer ticket, not in To Do, Blocked, WIP limit reached, or enrollment not Active
            kanbanSvc->>+uow: rollback()
            uow-->>-kanbanSvc: rolled back
            Note over kanbanSvc: result = RuleViolation(rule)
        else T2 allowed
            kanbanSvc->>kanbanSvc: machine.apply(ticket, in_progress, ctx) · appends TicketActivity, raises TicketMoved
            kanbanSvc->>+tickets: save(ticket)
            tickets-->>-kanbanSvc: ok
            kanbanSvc->>+enrollSvc: recordActivity(enrollmentId)
            enrollSvc-->>-kanbanSvc: ok · lastActivity moved forward (FR-69)
            kanbanSvc->>+uow: commit()
            uow->>+dispatcher: dispatch([TicketMoved], uow)
            dispatcher->>+snapshotSvc: handle(TicketMoved, uow) · T2 of a learner ticket (I-61)
            snapshotSvc->>+workingCopies: forTicket(ticketId)
            workingCopies-->>-snapshotSvc: WorkingCopy [0..1]
            alt none yet · first pull
                snapshotSvc->>+codebases: forEnrollment(enrollmentId)
                codebases-->>-snapshotSvc: Codebase · head = current main revision
                snapshotSvc->>snapshotSvc: WorkingCopy.open(ticketId, enrollmentId, head.id, now) · no files, stateVersion 0
                snapshotSvc->>+workingCopies: add(copy)
                workingCopies-->>-snapshotSvc: ok
            else exists · pulled before
                Note over snapshotSvc: resumed unchanged (FR-36)
            end
            snapshotSvc-->>-dispatcher: done
            dispatcher->>+eventSvc: handle(TicketMoved, uow)
            eventSvc-->>-dispatcher: Ack / Action signal only while an event is open (I-40)
            dispatcher-->>-uow: no further events
            uow-)publisher: publish(card.moved → enrollment:{id}) · post-commit, other tabs update (ref SEQ-05)
            uow-->>-kanbanSvc: committed
            Note over kanbanSvc: result = TicketActivity
        end
        destroy uow
        kanbanSvc-xuow: «destroy» close()
    end
    kanbanSvc-->>-kanbanRouter: TicketActivity | RuleViolation | NotFound
    kanbanRouter-->>-web: 200 TicketView | 409 + violated rule | 404
    alt 409 or 404
        web->>web: return the card to its origin column
        web-->>learner: toast naming the violated rule (UI-23)
    else 200
        web-->>learner: card stays in In Progress · editor can open the working copy (ref SEQ-22)
    end
    deactivate web
 
    Note over learner,publisher: ② Return ticket · T3 In Progress → To Do
    learner->>+web: drag card back to To Do
    web->>web: render the drop optimistically
    web->>+kanbanRouter: moveTicket(ticketId, body = to To Do) · POST /api/tickets/{id}/move + X-CSRF-Token [HTTPS]
    kanbanRouter->>+kanbanSvc: moveTicket(Actor.learner(claims.userId), ticketId, to_do)
    kanbanSvc->>+tickets: get(ticketId)
    tickets-->>-kanbanSvc: Ticket
    kanbanSvc->>+enrollSvc: access(learnerId, ticket.enrollmentId)
    enrollSvc-->>-kanbanSvc: EnrollmentAccess | NotFound
    create participant uow2 as uow : UnitOfWork
    kanbanSvc--)uow2: «create» open()
    kanbanSvc->>+uow2: lock(LockSet.of([Enrollment(id), Ticket(id)])) · ranks 40 → 60
    uow2-->>-kanbanSvc: locked
    kanbanSvc->>+tickets: getForUpdate(ticketId)
    tickets-->>-kanbanSvc: Ticket
    kanbanSvc->>+board: ticketDetail(ticketId)
    board-->>-kanbanSvc: TicketDetailView · open PR = revision not merged or withdrawn
    kanbanSvc->>kanbanSvc: machine.decide(ticket, to_do, TransitionContext(…, hasOpenPr))
    alt rejected · open PR (NoOpenPrGuard) or not the learner's ticket
        kanbanSvc->>+uow2: rollback()
        uow2-->>-kanbanSvc: rolled back
    else T3 allowed
        kanbanSvc->>kanbanSvc: machine.apply(ticket, to_do, ctx) · TicketActivity, TicketMoved
        kanbanSvc->>+tickets: save(ticket)
        tickets-->>-kanbanSvc: ok
        kanbanSvc->>+enrollSvc: recordActivity(enrollmentId)
        enrollSvc-->>-kanbanSvc: ok
        kanbanSvc->>+uow2: commit()
        uow2->>+dispatcher: dispatch([TicketMoved], uow)
        dispatcher-->>-uow2: handled · SnapshotSvc ignores T3, the working copy is kept · EventSvc as in ①
        uow2-)publisher: publish(card.moved → enrollment:{id}) · post-commit
        uow2-->>-kanbanSvc: committed
    end
    destroy uow2
    kanbanSvc-xuow2: «destroy» close()
    kanbanSvc-->>-kanbanRouter: TicketActivity | RuleViolation | NotFound
    kanbanRouter-->>-web: 200 TicketView | 409 + rule | 404
    web-->>-learner: card in To Do | card back in In Progress + toast
```
 
**Participant mapping (D-12)**
 
| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `Learner` (actor) | Learner (human actor, SDD_02) | — | — |
| `web : WebApp` | *external*: Next.js web application (SDD_01) | — | `frontend/` |
| `kanbanRouter : KanbanRouter` | `KanbanRouter` «boundary» | CD-28b | `app/api/routers/kanban.py` |
| `kanbanSvc : KanbanSvc` | `KanbanSvc` «service» (L3) | CD-26c | `app/services/kanban.py` |
| `tickets : TicketRepository` | `TicketRepository` «interface» (`KanbanUnitOfWork.tickets`) | CD-13a | `app/repositories/` |
| `enrollSvc : EnrollSvc` | `EnrollSvc` «service» (L2) | CD-26c | `app/services/enroll.py` |
| `board : BoardQuery` | `BoardQuery` «interface», read port of KanbanSvc | CD-13a | `app/repositories/queries.py` |
| `clockSvc : ClockSvc` | `ClockSvc` «service» (L0) | CD-26b | `app/services/clock.py` |
| `dispatcher : DomainEventDispatcher` | `DomainEventDispatcher` «service» | CD-25c | `app/services/events/dispatcher.py` |
| `snapshotSvc : SnapshotSvc` | `SnapshotSvc` «service» (L3), as the `TicketMoved` handler (I-61) | CD-26c | `app/services/handlers/snapshot.py` |
| `workingCopies : WorkingCopyRepository` | `WorkingCopyRepository` «interface» (`SnapshotUnitOfWork.workingCopies`) | CD-14b | `app/repositories/` |
| `codebases : CodebaseRepository` | `CodebaseRepository` «interface» (`SnapshotUnitOfWork.codebases`) | CD-14a | `app/repositories/` |
| `eventSvc : EventSvc` | `EventSvc` «service» (L4), as the `TicketMoved` handler (I-40) | CD-26d | `app/services/handlers/events.py` |
| `publisher : EventPublisher` | `EventPublisher` «interface» (used by `PostCommitPublisher`) | CD-25c | `app/services/ports/events.py` |
| `uow : UnitOfWork` (two instances: pull, return) | `UnitOfWork` «interface», seen as `KanbanUnitOfWork`; EnrollSvc and the handlers join it (I-55) | CD-25c, CD-26c | `app/repositories/uow.py` |
 
Operations used: `KanbanRouter.moveTicket`; `KanbanSvc.moveTicket`; `TicketRepository.get` / `getForUpdate` / `learnerInProgressCount` / `save`; `EnrollSvc.access` (I-58) / `recordActivity`; `BoardQuery.ticketDetail`; `ClockSvc.businessNow`; `UnitOfWork.lock` / `rollback` / `commit`; `LockSet.of`; `DomainEventDispatcher.dispatch`; `EventHandler.handle`; `WorkingCopyRepository.forTicket` / `add`; `CodebaseRepository.forEnrollment`; `EventPublisher.publish`. Domain operations drawn as self-calls: `KanbanStateMachine.decide` / `apply` (which calls `Ticket.applyTransition`), `TransitionContext`, `WorkingCopy.open`, `Codebase.head`. Not SDD_04 operations: `open()` / `close()`, `Actor.learner(…)` (constructor of the actor value), the client's own drag handling, HTTP status codes.
 
**Walkthrough**
 
- **Steps 1–4 (optimistic move):** while dragging, only the columns Appendix A allows are highlighted; the drop renders immediately (SF-09). The keyboard "Move to…" menu sends the same request (UI-24). The router passes the learner from the access token as the actor.
- **Steps 5–8 (ownership, I-63):** the ticket is read without a lock and `EnrollSvc.access` confirms that its enrollment belongs to the learner; otherwise `NotFound` (404), so ticket ids of other learners cannot be probed.
- **Steps 9–17 (lock and context):** the Unit of Work opens and takes enrollment (40) and ticket (60) in rank order, so a second tab moving the same card waits and then re-checks. The ticket is re-read under the lock; the WIP count and the business time complete the `TransitionContext`.
- **Steps 18–20 (guards):** `KanbanStateMachine.decide` finds rule T2 and evaluates `AllOf(OwnershipGuard, WipLimitGuard «S», NotBlockedGuard)` plus the enrollment status: a peer ticket (FR-22), a ticket no longer in To Do, a Blocked ticket, a full WIP limit (FR-23, default 2) or an enrollment that is not Active rolls back with the `RuleViolation`.
- **Steps 21–25 (move):** `apply` moves the card, appends the `TicketActivity` and raises `TicketMoved`; the ticket is saved and the move counts as learner activity (FR-69).
- **Steps 26–41 (commit and working copy, I-61):** at commit, `TicketMoved` is dispatched in the same transaction. SnapshotSvc's handler looks up the ticket's working copy; on the first pull it creates one on the current `main` head with no files and `stateVersion` 0 (ADR-024), otherwise the copy is resumed unchanged (FR-36). EventSvc records an Ack / Action signal only while an operational event is open (I-40). After commit, `card.moved` is published so other open tabs update (ADR-020).
- **Steps 42–47 (result):** the Unit of Work is closed (X). 200 with the `TicketView`, or 409 with the violated rule and 404 for a foreign ticket; on an error the client returns the card to its origin column and shows a toast naming the rule (UI-23).
- **Steps 48–79 (return, T3, ②):** the same pattern; the guard is `AllOf(OwnershipGuard, NoOpenPrGuard)`, fed by the ticket's PR status from `BoardQuery.ticketDetail`. With an open PR (a revision not merged or withdrawn) the move is refused. SnapshotSvc's handler ignores T3, so the working copy is kept and the next pull resumes the same code.
 
**Design notes**
 
- The client's highlighting is a convenience only. The server re-checks every Appendix A guard inside the transaction (FR-22).
- Creating a working copy writes one small row and copies no files: it records the base revision; files are added as the learner changes them (ADR-024).
- Lock order (ADR-033, CD-26 §2.7 rows 10–11): enrollment 40 → ticket 60 → working copy 82 (handler insert) → event instance 88 (EventSvc signal, only while an event is open).
 
**Traceability**
 
| Element | Requirements | ADRs / design |
|---|---|---|
| Transitions T2 / T3 and their guards | FR-22, App. A T2/T3 | ADR-002, CD-13b, I-29 |
| Optimistic render and rollback with toast | SF-09, UI-23 | CD-28 §5 (`RuleViolation` → 409) |
| Keyboard alternative | UI-24, NFR-21 | — |
| WIP limit | FR-23 [S] | — |
| Working copy created or resumed | FR-36 | ADR-005, ADR-024, I-61 |
| Activity for auto-pause | FR-69 | ADR-004 |
| Ownership by the service | FR-09 | CD-28 R-3, I-63 |
| Classes, Unit of Work, events, lock order | — | ADR-031 – ADR-033 (CD-13a/b, CD-14a/b, CD-25c, CD-26b – d, CD-28b) |
 
---
 
### SEQ-17: Flag Blocked & Alternative-Work Guarantee (SM Buffer Task Assignment)
 
**Scope:** setting and clearing the Blocked flag, the Scrum Master's acknowledgement, and the FR-25 guarantee that the learner always gets unblocked work within one business hour.
 
> **rev. 2 (2026-11-20, UML 2.5 refactor; for team review):** the REST API is `kanbanRouter : KanbanRouter`; flag and clear are `KanbanSvc.flagBlocked` / `clearFlag` with the F1 / F2 invariants in `Ticket.flag()` / `clearFlag()` and `BlockedFlag` (CD-13a). The two jobs are inserted by KanbanSvc through `JobScheduling`; `assign_alternative_work` uses `ensurePending` (one pending per enrollment, as rev. 1). The acknowledgement and the guarantee are the CD-18b handlers `SmAcknowledgeBlockerHandler` and `AssignAlternativeWorkHandler`. **Changed from rev. 1:** rev. 1 drew KanbanSvc calling the orchestrator; services never call `agents/` (ADR-032), so the handler sequences the steps: it asks `KanbanSvc.alternativeWorkCandidates` (re-check + candidate list), runs the SM turn, whose `assign_buffer_task` tool executes `KanbanSvc.moveTicket` as the agent (T1, App. A rev. e), and then calls `KanbanSvc.assignAlternativeWork` as the deterministic guarantee, which returns the ticket it assigned, if any; a deterministic assignment is announced with `ChatSvc.postSystemCard` (**I-64**). Status codes follow the CD-28 `ErrorMapper`: a reason under 10 characters is 422 (value object `BlockedReason`, R-4), a rule violation 409, a foreign ticket 404 (rev. 1 drew 422 for every refusal).
 
```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor learner as Learner
    participant web as web : WebApp
    participant kanbanRouter as kanbanRouter : KanbanRouter
    participant kanbanSvc as kanbanSvc : KanbanSvc
    participant tickets as tickets : TicketRepository
    participant enrollSvc as enrollSvc : EnrollSvc
    participant clockSvc as clockSvc : ClockSvc
    participant jobs as jobs : JobScheduling
    participant dispatcher as dispatcher : DomainEventDispatcher
    participant eventSvc as eventSvc : EventSvc
    participant publisher as publisher : EventPublisher
    participant ackHandler as ackHandler : SmAcknowledgeBlockerHandler
    participant altHandler as altHandler : AssignAlternativeWorkHandler
    participant job as job : Job
    participant orch as orch : AgentOrchestrator
    participant tool as tool : AgentTool
    participant chatSvc as chatSvc : ChatSvc
 
    Note over learner,chatSvc: ① Flag as Blocked · F1 · every route passes RequestGuard first (ref SEQ-08 ②)
    learner->>+web: Flag as Blocked · reason with live count (min 10 chars) + optional blocking ticket
    web->>+kanbanRouter: flagBlocked(ticketId, body) · POST /api/tickets/{id}/flag + X-CSRF-Token [HTTPS]
    kanbanRouter->>kanbanRouter: BlockedReason(body.reason) · fewer than 10 characters → 422 before any service (R-4)
    kanbanRouter->>+kanbanSvc: flagBlocked(claims.userId, ticketId, reason, blockedBy)
    kanbanSvc->>+tickets: get(ticketId)
    tickets-->>-kanbanSvc: Ticket · read without a lock
    kanbanSvc->>+enrollSvc: access(learnerId, ticket.enrollmentId)
    enrollSvc-->>-kanbanSvc: EnrollmentAccess | NotFound (I-63)
    create participant uow as uow : UnitOfWork
    kanbanSvc--)uow: «create» open()
    kanbanSvc->>+uow: lock(LockSet.of([Enrollment(id), Ticket(id)])) · ranks 40 → 60
    uow-->>-kanbanSvc: locked
    kanbanSvc->>+tickets: getForUpdate(ticketId)
    tickets-->>-kanbanSvc: Ticket
    opt blockedBy given
        kanbanSvc->>+tickets: get(blockedBy)
        tickets-->>-kanbanSvc: Ticket · must belong to the same enrollment
    end
    kanbanSvc->>+clockSvc: businessNow(enrollmentId)
    clockSvc-->>-kanbanSvc: b
    kanbanSvc->>kanbanSvc: ticket.flag(reason, blockedBy, now, b) · own ticket, column To Do or In Progress, not itself
    alt RuleViolation · not the learner's ticket, wrong column, or blocker outside this enrollment
        kanbanSvc->>+uow: rollback()
        uow-->>-kanbanSvc: rolled back
    else flagged · card keeps its column with a Blocked badge (ADR-002)
        kanbanSvc->>+tickets: save(ticket)
        tickets-->>-kanbanSvc: ok · activity flag_set, raises TicketBlocked
        kanbanSvc->>+enrollSvc: recordActivity(enrollmentId)
        enrollSvc-->>-kanbanSvc: ok
        kanbanSvc->>+clockSvc: shiftState(enrollmentId)
        clockSvc-->>-kanbanSvc: ShiftState
        kanbanSvc->>+clockSvc: nextShiftStart(enrollmentId)
        clockSvc-->>-kanbanSvc: WallInstant
        kanbanSvc->>+jobs: add(Job.schedule(sm_acknowledge_blocker, now if on shift else next shift start))
        jobs-->>-kanbanSvc: ok
        kanbanSvc->>+tickets: forSprint(sprintId)
        tickets-->>-kanbanSvc: list of Ticket
        opt every learner ticket in To Do or In Progress is Blocked
            kanbanSvc->>+jobs: ensurePending(Job.schedule(assign_alternative_work, same due instant) · dedupe per enrollment)
            jobs-->>-kanbanSvc: Job · at most one pending
        end
        kanbanSvc->>+uow: commit()
        uow->>+dispatcher: dispatch([TicketBlocked], uow)
        dispatcher->>+eventSvc: handle(TicketBlocked, uow)
        eventSvc-->>-dispatcher: Ack / Action signal only while an event is open (I-40)
        dispatcher-->>-uow: no further events
        uow-)publisher: publish(ticket.flagged → enrollment:{id}) · post-commit
        uow-->>-kanbanSvc: committed
    end
    destroy uow
    kanbanSvc-xuow: «destroy» close()
    kanbanSvc-->>-kanbanRouter: None | RuleViolation | NotFound
    kanbanRouter-->>-web: 200 TicketView | 422 | 409 + rule | 404
    web-->>-learner: Blocked badge | inline error naming the rule (UI-25)
 
    Note over learner,chatSvc: ② Scrum Master acknowledges · job sm_acknowledge_blocker claimed (ref SEQ-01)
    ackHandler->>+orch: runTurn(scheduled · Scrum Master · blocker raised)
    Note over orch,chatSvc: ref SEQ-03 · tool acknowledge_blocker → ChatSvc · in-character reply in #35;general (FR-24)
    orch-->>-ackHandler: TurnResult · message.created published after the job commits (ref SEQ-01)
 
    Note over learner,chatSvc: ③ Alternative-work guarantee · FR-25 · job assign_alternative_work claimed (ref SEQ-01), due within 1 business hour
    altHandler->>+kanbanSvc: alternativeWorkCandidates(enrollmentId) (I-64)
    kanbanSvc-->>-altHandler: list of TicketId · Buffer tasks of the current sprint first, then unblocked Backlog items · empty if not all Blocked
    alt empty · a flag was cleared meanwhile
        altHandler->>+job: cancel(no longer all blocked)
        job-->>-altHandler: cancelled · nothing to assign
    else candidates
        altHandler->>+orch: runTurn(scheduled · Scrum Master · alternative work · candidates)
        Note over orch: ref SEQ-03 · stage 6 · ToolPermissionPolicy accepts only an id from the candidate list (FR-58)
        opt valid tool call assign_buffer_task(ticketId)
            orch->>+tool: execute(assign_buffer_task(ticketId), toolCtx)
            tool->>+kanbanSvc: moveTicket(Actor.agent(scrum_master), ticketId, to_do)
            kanbanSvc-->>-tool: TicketActivity · T1 under SprintPlanGuard (App. A rev. e) | RuleViolation
            tool-->>-orch: ToolEffect
        end
        orch-->>-altHandler: TurnResult · SM message explaining the new work, persisted by ChatSvc (ref SEQ-03)
        altHandler->>+kanbanSvc: assignAlternativeWork(enrollmentId)
        kanbanSvc-->>-altHandler: TicketId [0..1] · none when the turn already assigned work · else first candidate moved by T1
        opt assigned deterministically · LLM failed, fell back, or proposed an invalid id
            altHandler->>+chatSvc: postSystemCard(#35;general, SM fallback card naming the ticket)
            chatSvc-->>-altHandler: MessageId
        end
        altHandler->>+job: complete(leaseToken, now)
        job-->>-altHandler: done · commit and post-commit card.moved + message.created (ref SEQ-01)
    end
 
    Note over learner,chatSvc: ④ Clear the flag · F2 by the learner
    learner->>+web: Clear the Blocked flag
    web->>+kanbanRouter: clearFlag(ticketId) · DELETE /api/tickets/{id}/flag + X-CSRF-Token [HTTPS]
    kanbanRouter->>+kanbanSvc: clearFlag(claims.userId, ticketId)
    kanbanSvc->>+tickets: get(ticketId)
    tickets-->>-kanbanSvc: Ticket
    kanbanSvc->>+enrollSvc: access(learnerId, ticket.enrollmentId)
    enrollSvc-->>-kanbanSvc: EnrollmentAccess | NotFound
    create participant uow2 as uow : UnitOfWork
    kanbanSvc--)uow2: «create» open()
    kanbanSvc->>+uow2: lock(LockSet.of([Enrollment(id), Ticket(id)])) · ranks 40 → 60
    uow2-->>-kanbanSvc: locked
    kanbanSvc->>+tickets: getForUpdate(ticketId)
    tickets-->>-kanbanSvc: Ticket
    kanbanSvc->>+clockSvc: businessNow(enrollmentId)
    clockSvc-->>-kanbanSvc: b
    kanbanSvc->>kanbanSvc: ticket.clearFlag(now, b) · activity flag_cleared
    kanbanSvc->>+tickets: save(ticket)
    tickets-->>-kanbanSvc: ok
    kanbanSvc->>+enrollSvc: recordActivity(enrollmentId)
    enrollSvc-->>-kanbanSvc: ok
    kanbanSvc->>+uow2: commit()
    uow2-)publisher: publish(ticket.unblocked → enrollment:{id}) · post-commit
    uow2-->>-kanbanSvc: committed
    destroy uow2
    kanbanSvc-xuow2: «destroy» close()
    kanbanSvc-->>-kanbanRouter: None | NotFound
    kanbanRouter-->>-web: 200 TicketView | 404
    web-->>-learner: badge removed
    Note over kanbanSvc,tickets: Automatic clearing when the blocking ticket reaches Done · SEQ-19 (peer) and SEQ-30 (learner)
```
 
**Participant mapping (D-12)**
 
| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `Learner` (actor) | Learner (human actor, SDD_02) | — | — |
| `web : WebApp` | *external*: Next.js web application | — | `frontend/` |
| `kanbanRouter : KanbanRouter` | `KanbanRouter` «boundary» | CD-28b | `app/api/routers/kanban.py` |
| `kanbanSvc : KanbanSvc` | `KanbanSvc` «service» (L3) | CD-26c | `app/services/kanban.py` |
| `tickets : TicketRepository` | `TicketRepository` «interface» | CD-13a | `app/repositories/` |
| `enrollSvc : EnrollSvc` | `EnrollSvc` «service» (L2) | CD-26c | `app/services/enroll.py` |
| `clockSvc : ClockSvc` | `ClockSvc` «service» (L0) | CD-26b | `app/services/clock.py` |
| `jobs : JobScheduling` | `JobScheduling` «interface» (`KanbanUnitOfWork.jobs`) | CD-18a | `app/repositories/` |
| `dispatcher : DomainEventDispatcher` | `DomainEventDispatcher` «service» | CD-25c | `app/services/events/dispatcher.py` |
| `eventSvc : EventSvc` | `EventSvc` «service» (L4), as the `TicketBlocked` handler (I-40) | CD-26d | `app/services/handlers/events.py` |
| `publisher : EventPublisher` | `EventPublisher` «interface» | CD-25c | `app/services/ports/events.py` |
| `ackHandler : SmAcknowledgeBlockerHandler` | `SmAcknowledgeBlockerHandler` (subclass of `JobHandler`, catalogue row `sm_acknowledge_blocker`) | CD-18b | `app/workers/handlers/` |
| `altHandler : AssignAlternativeWorkHandler` | `AssignAlternativeWorkHandler` (subclass of `JobHandler`, row `assign_alternative_work`) | CD-18b | `app/workers/handlers/` |
| `job : Job` | `Job` «aggregate root» (the claimed `assign_alternative_work` job) | CD-18a | `app/domain/scheduling/job.py` |
| `orch : AgentOrchestrator` | `AgentOrchestrator` «service · facade» | CD-17b | `app/agents/orchestrator.py` |
| `tool : AgentTool` | `AgentTool` «interface», realized by `AssignBufferTaskTool` | CD-17c | `app/agents/tools/` |
| `chatSvc : ChatSvc` | `ChatSvc` «service» (L3) | CD-26c | `app/services/chat.py` |
| `uow : UnitOfWork` (two instances: flag, clear) | `UnitOfWork` «interface», seen as `KanbanUnitOfWork` | CD-25c, CD-26c | `app/repositories/uow.py` |
 
Operations used: `KanbanRouter.flagBlocked` / `clearFlag`; `KanbanSvc.flagBlocked` / `clearFlag` / `moveTicket` / `alternativeWorkCandidates` (I-64) / `assignAlternativeWork` (I-64 return type); `TicketRepository.get` / `getForUpdate` / `save` / `forSprint`; `EnrollSvc.access` / `recordActivity`; `ClockSvc.businessNow` / `shiftState` / `nextShiftStart`; `JobScheduling.add` / `ensurePending`; `UnitOfWork.lock` / `rollback` / `commit`; `DomainEventDispatcher.dispatch`; `EventHandler.handle`; `EventPublisher.publish`; `AgentOrchestrator.runTurn`; `AgentTool.execute`; `ChatSvc.postSystemCard`; `Job.cancel` / `complete`. Domain operations as self-calls or in labels: `BlockedReason` construction (router, R-4), `Ticket.flag` / `clearFlag`, `Job.schedule`, `Actor.agent(…)`. Not SDD_04 operations: `open()` / `close()`, HTTP status codes. The tool `acknowledge_blocker` and the turn internals are SEQ-03.
 
**Walkthrough**
 
- **Steps 1–3 (request):** the dialog shows a live character count; the router builds `BlockedReason`, so a reason under 10 characters is a 422 before any service runs (UI-25, R-4).
- **Steps 4–8 (ownership):** as in SEQ-16, the service reads the ticket and checks it with `EnrollSvc.access` (I-63).
- **Steps 9–20 (lock and validate):** enrollment (40) → ticket (60). An optional blocking ticket is read and must belong to the same enrollment. `Ticket.flag` enforces F1: the learner's own ticket, in To Do or In Progress, not blocked by itself (FR-24). A violation rolls back (409).
- **Steps 21–34 (flag and jobs):** the card keeps its column and gets a badge (ADR-002); the save appends `flag_set` and raises `TicketBlocked`; the action is learner activity (FR-69). The SM acknowledgement job is due now when the learner is on shift, otherwise at the next shift start, because the SM is shift-bound (FR-65). If every learner ticket in To Do and In Progress is now Blocked, `ensurePending` inserts `assign_alternative_work` with the same due instant; at most one is pending per enrollment, so repeated flags create no duplicates. Jobs are the last writes (rank 100).
- **Steps 35–45 (commit and response):** `TicketBlocked` is dispatched to EventSvc (signal only while an event is open, I-40); `ticket.flagged` is published after commit; 200, or 422 / 409 / 404 with the rule (UI-25).
- **Steps 46–47 (acknowledge, ②):** the claimed job's handler runs a scheduled SM turn (ref SEQ-03) whose tool `acknowledge_blocker` replies in #general (FR-24); `message.created` is published after the job commits (ref SEQ-01).
- **Steps 48–49 (re-check, ③):** `alternativeWorkCandidates` returns an empty list when a flag was cleared in the meantime (steps 50–51: the job is cancelled, nothing to assign). Otherwise it returns the candidates built deterministically: Buffer tasks of the current sprint first, then unblocked Backlog items.
- **Steps 52–57 (LLM proposes):** the SM turn may call `assign_buffer_task(ticketId)`; the `ToolPermissionPolicy` accepts only an id from the candidate list (FR-58). The tool executes `KanbanSvc.moveTicket` with the agent as actor: T1 under `SprintPlanGuard` (App. A T1 rev. e, FR-25). The turn's SM message is persisted by ChatSvc (ref SEQ-03).
- **Steps 58–61 (deterministic guarantee):** `assignAlternativeWork` re-checks under the ticket locks. If the turn already assigned work it returns none; if the LLM failed, fell back or proposed an invalid id, it moves the first candidate by T1 and returns it, and the handler posts the SM fallback card in #general. FR-25 is a Must, so it never depends on the LLM.
- **Steps 62–63 (done):** the job completes; the handler's commit publishes `card.moved` and `message.created` (ref SEQ-01). The job is due now (on shift) or at the next shift start, which meets "within the next business hour".
- **Steps 64–89 (clear, ④):** the learner can clear the flag at any time (F2): same ownership and lock pattern, `Ticket.clearFlag` appends `flag_cleared`, the action counts as activity, and `ticket.unblocked` is published after commit. Automatic clearing when the blocking ticket reaches Done happens in SEQ-19 (peer ticket) and SEQ-30 (learner ticket).
 
**Design notes**
 
- Buffer tasks come first because pulling a future-sprint story early would change the sprint's scope. Every authored sprint contains at least one Buffer task (FR-25, `PublicationPolicy`), so the candidate list is never empty while all work is Blocked.
- One Unit of Work covers the whole `assign_alternative_work` job (SEQ-01): the LLM call runs before any lock is taken; the tool's move and the deterministic assignment then lock tickets (60) and the job row last (100), CD-26 §2.7 row 13.
- Lock order of the flag transaction (row 12): enrollment 40 → ticket 60 → event instance 88 (signal) → jobs 100.
 
**Traceability**
 
| Element | Requirements | ADRs / design |
|---|---|---|
| Blocked flag set / clear, reason ≥ 10 chars, SM notified | FR-24, UI-25, App. A F1/F2 | ADR-002, CD-13a |
| SM acknowledgement in shift | FR-24, FR-65 | ADR-017 |
| Alternative work within 1 business hour, Buffer task per sprint | FR-25 | I-64 |
| LLM proposes, enforcer validates, deterministic fallback | FR-58, FR-59, SF-10 | ADR-010 |
| Backlog → To Do outside planning | App. A T1 (rev. e) | P-6 |
| Jobs, idempotent re-check, coalescing | FR-68 | ADR-012, ADR-023 |
| Classes, handlers, lock order | — | ADR-031 – ADR-033 (CD-13a, CD-17b/c, CD-18a/b, CD-25c, CD-26b – d, CD-28b) |
 
---
 
### SEQ-19: Peer Ticket Progression (Scheduler-driven, Done Auto-unblock)
 
**Scope:** one step of a peer developer's ticket along its authored path, including the follow-up job, the peer's status post, and the automatic clearing of learner flags when the peer ticket reaches Done.
 
> **rev. 2 (2026-11-20, UML 2.5 refactor; for team review):** the worker is drawn as `PeerProgressHandler` (CD-18b) calling `KanbanSvc.progressPeer`; P1 runs through `KanbanStateMachine` with `PeerScheduleGuard`. The tickets the step may change (the peer ticket and the learner tickets Blocked by it) are locked up front through `KanbanSvc.lockScope` in ascending id order (I-56, F-6). The auto-unblock is KanbanSvc's own `TicketDone` handler (index §3.2), which runs at the handler's commit and notifies through `NotifySvc.notify`. **Changed from rev. 1:** rev. 1 drew KanbanSvc setting the job to suspended; the job is the handler's, so `progressPeer` returns a `PeerStepResult` (`moved` · `unchanged` · `held`) and the handler calls `job.suspend()` or `job.complete()` (**I-64**). Behaviour is unchanged.
 
```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    participant progressHandler as progressHandler : PeerProgressHandler
    participant uow as uow : UnitOfWork
    participant kanbanSvc as kanbanSvc : KanbanSvc
    participant tickets as tickets : TicketRepository
    participant clockSvc as clockSvc : ClockSvc
    participant jobs as jobs : JobScheduling
    participant job as job : Job
    participant dispatcher as dispatcher : DomainEventDispatcher
    participant notifySvc as notifySvc : NotifySvc
    participant publisher as publisher : EventPublisher
    participant statusHandler as statusHandler : PeerStatusPostHandler
    participant orch as orch : AgentOrchestrator
 
    Note over progressHandler,orch: ref SEQ-01 · job peer_progress(ticket, from) became due · its due time was computed in business time,<br/>so it falls inside the learner's shift · a Paused enrollment suspends it before handle() runs
    progressHandler->>+kanbanSvc: progressPeer(ticketId, from)
    kanbanSvc->>kanbanSvc: lockScope(ticketId) · the peer ticket + learner tickets Blocked by it (I-56)
    kanbanSvc->>+uow: lock(LockSet) · rank 60, ascending ids (F-6)
    uow-->>-kanbanSvc: locked
    kanbanSvc->>+tickets: getForUpdate(ticketId)
    tickets-->>-kanbanSvc: Ticket · column, heldByEventId
    alt column ≠ from · step already applied
        Note over kanbanSvc: no change (idempotent, ADR-023) · result = unchanged
    else held by an active event · e.g. Upstream Dependency Delay
        Note over kanbanSvc: no change · result = held (ref SEQ-40 releases it)
    else normal
        kanbanSvc->>+clockSvc: businessNow(enrollmentId)
        clockSvc-->>-kanbanSvc: b
        kanbanSvc->>kanbanSvc: machine.apply(ticket, next authored column, ctx) · P1 under PeerScheduleGuard
        kanbanSvc->>+tickets: save(ticket)
        tickets-->>-kanbanSvc: ok · TicketMoved · TicketDone when the next column is Done
        alt next column is not Done
            kanbanSvc->>+clockSvc: dueAfter(enrollmentId, authored business duration of the next stage)
            clockSvc-->>-kanbanSvc: DueTime(businessDue, dueAt) · skips off-shift hours, non-workdays and pauses
            kanbanSvc->>+jobs: add(Job.schedule(peer_progress, business_offset, DueTime))
            jobs-->>-kanbanSvc: ok
        end
        opt authored milestone at this stage · FR-61 «S»
            kanbanSvc->>+jobs: add(Job.schedule(peer_status_post, immediate))
            jobs-->>-kanbanSvc: ok
        end
        Note over kanbanSvc: result = moved
    end
    kanbanSvc-->>-progressHandler: PeerStepResult · moved | unchanged | held (I-64)
    alt held
        progressHandler->>+job: suspend()
        job-->>-progressHandler: suspended until the event releases the ticket
    else moved or unchanged
        progressHandler->>+job: complete(leaseToken, now)
        job-->>-progressHandler: done
    end
 
    progressHandler->>+uow: commit()
    uow->>+dispatcher: dispatch([TicketMoved, TicketDone], uow)
    opt peer ticket reached Done
        dispatcher->>+kanbanSvc: handle(TicketDone, uow)
        kanbanSvc->>+tickets: blockedBy(ticketId)
        tickets-->>-kanbanSvc: list of Ticket · already locked by lockScope
        loop each dependent learner ticket
            kanbanSvc->>kanbanSvc: dependent.clearFlag(now, b) · F2 by the system, activity "dependency done"
            kanbanSvc->>+tickets: save(dependent)
            tickets-->>-kanbanSvc: ok
            kanbanSvc->>+notifySvc: notify(learnerId, dependency_done, facts, enrollmentId)
            notifySvc-->>-kanbanSvc: NotificationId
        end
        kanbanSvc-->>-dispatcher: done · also ensures the sprint_gate_check job (index §3.2, ref SEQ-43)
    end
    dispatcher-->>-uow: done · EventSvc (incident tickets only) and MetricsSvc handlers run here too
    Note over uow,job: job row saved WHERE lease_token = mine in the same commit (ref SEQ-01)
    uow-)publisher: publish(card.moved, ticket.unblocked, notification.created → enrollment:{id}) · post-commit
    uow-->>-progressHandler: committed | LeaseLost → rollback
 
    opt peer_status_post job claimed later (ref SEQ-01)
        statusHandler->>+orch: runTurn(scheduled · Peer Developer · milestone)
        Note over orch: ref SEQ-03 · tool post_status → ChatSvc · message in #35;dev-team · the tool cannot move cards
        orch-->>-statusHandler: TurnResult · message.created published after commit
    end
    Note over progressHandler,orch: Peer cards move only through this job, never from LLM output (FR-26).
```
 
**Participant mapping (D-12)**
 
| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `progressHandler : PeerProgressHandler` | `PeerProgressHandler` (subclass of `JobHandler`, row `peer_progress`) | CD-18b | `app/workers/handlers/` |
| `uow : UnitOfWork` | `UnitOfWork` «interface», opened by `JobScheduler` for this job (ref SEQ-01); seen by KanbanSvc as `KanbanUnitOfWork` | CD-25c, CD-26c | `app/repositories/uow.py` |
| `kanbanSvc : KanbanSvc` | `KanbanSvc` «service» (L3), also as its own `TicketDone` handler | CD-26c | `app/services/kanban.py`, `app/services/handlers/kanban.py` |
| `tickets : TicketRepository` | `TicketRepository` «interface» | CD-13a | `app/repositories/` |
| `clockSvc : ClockSvc` | `ClockSvc` «service» (L0) | CD-26b | `app/services/clock.py` |
| `jobs : JobScheduling` | `JobScheduling` «interface» | CD-18a | `app/repositories/` |
| `job : Job` | `Job` «aggregate root» (the claimed `peer_progress` job) | CD-18a | `app/domain/scheduling/job.py` |
| `dispatcher : DomainEventDispatcher` | `DomainEventDispatcher` «service» | CD-25c | `app/services/events/dispatcher.py` |
| `notifySvc : NotifySvc` | `NotifySvc` «service» (L0) | CD-22 | `app/services/notify/service.py` |
| `publisher : EventPublisher` | `EventPublisher` «interface» | CD-25c | `app/services/ports/events.py` |
| `statusHandler : PeerStatusPostHandler` | `PeerStatusPostHandler` (subclass of `JobHandler`, row `peer_status_post`) | CD-18b | `app/workers/handlers/` |
| `orch : AgentOrchestrator` | `AgentOrchestrator` «service · facade» | CD-17b | `app/agents/orchestrator.py` |
 
Operations used: `KanbanSvc.progressPeer` (I-64 return type) / `lockScope` (self-call); `UnitOfWork.lock` / `commit`; `TicketRepository.getForUpdate` / `save` / `blockedBy`; `ClockSvc.businessNow` / `dueAfter`; `JobScheduling.add`; `Job.suspend` / `complete`; `DomainEventDispatcher.dispatch`; `EventHandler.handle`; `NotifySvc.notify`; `EventPublisher.publish`; `AgentOrchestrator.runTurn`. Domain operations as self-calls or in labels: `KanbanStateMachine.apply` (P1), `Ticket.clearFlag`, `Job.schedule`. Not drawn as messages: the conditional job save at commit (ref SEQ-01) and the turn internals (ref SEQ-03).
 
**Walkthrough**
 
- **Steps 1–6 (lock scope):** each `peer_progress` job names the column the peer ticket should leave. KanbanSvc computes the lock scope (the peer ticket plus the learner tickets Blocked by it) and locks it in ascending id order (rank 60), then re-reads the peer ticket.
- **Guards (no step):** a ticket already elsewhere means the step was applied: no change (idempotent, ADR-023). A ticket held by an active event (Upstream Dependency Delay) is not moved; SEQ-40 releases it. A Paused enrollment suspends the job before `handle()` runs (SEQ-01).
- **Steps 7–11 (advance):** the peer card moves one authored column (P1, `PeerScheduleGuard`), which appends the activity and raises `TicketMoved`, and `TicketDone` when the new column is Done.
- **Steps 12–15 (next step):** if the column is not Done, `ClockSvc.dueAfter` converts the next stage's authored business duration into `DueTime(businessDue, dueAt)`, skipping off-shift hours, non-workdays and pauses (FR-26, FR-64, ADR-028), and the next `peer_progress` job is inserted.
- **Steps 16–17 (milestone «S»):** a stage with an authored milestone inserts a `peer_status_post` job, so the progression transaction never waits on an LLM call (FR-61).
- **Steps 18–22 (job state):** the handler suspends the job when the ticket is held, otherwise completes it with its lease token.
- **Steps 23–34 (auto-unblock):** at commit, `TicketDone` reaches KanbanSvc's handler: every learner ticket Blocked by this ticket is cleared by the system (F2, activity "dependency done") and the learner is notified (FR-24, FR-105). The handler also ensures the `sprint_gate_check` job (index §3.2, ref SEQ-43); EventSvc (incident tickets only) and MetricsSvc handlers run in the same round.
- **Steps 35–36 (commit):** the job row is saved on its lease token in the same commit (ref SEQ-01); `card.moved`, `ticket.unblocked` and `notification.created` are published after commit; a lost lease rolls everything back.
- **Steps 37–38 (status post «S»):** a separate scheduled Peer Developer turn posts in #dev-team through `post_status` (ref SEQ-03). The tool can only post text: peer cards move only through this job, never from LLM output (FR-26).
 
**Design notes**
 
- Clearing a flag here can make a pending `assign_alternative_work` job unnecessary; that job cancels itself when its re-check finds unblocked work (SEQ-17 ③).
- Lock order (CD-26 §2.7 row 14): tickets 60 (ascending ids, F-6) → notification insert → job 100.
 
**Traceability**
 
| Element | Requirements | ADRs / design |
|---|---|---|
| Scheduler-only peer movement in business time | FR-26, App. A P1, FR-64 | ADR-012, ADR-028 |
| Peer status messages | FR-61 [S] | — |
| Auto-clear of dependent flags, notification | FR-24, FR-105, App. A F2 | ADR-002, index §3.2 |
| Event hold and pause | FR-69, FR-72 | ADR-004, ADR-013 |
| Idempotent, leased jobs | FR-68, NFR-08 | ADR-023, I-64 |
| Lock scope | — | ADR-033, I-56 (CD-13a/b, CD-18a/b, CD-22, CD-25c, CD-26b/c) |
 
---
 
### SEQ-22: Edit Code (Autosave to PostgreSQL, Restore & Stale-Save Detection)
 
**Scope:** opening and restoring a working copy, autosaving each file to PostgreSQL, and resolving a save from an older tab. *Promoted from the Extended set to Core on 2026-11-15.*
 
> **rev. 2 (2026-11-20, UML 2.5 refactor; for team review):** the REST API is `workspaceRouter : WorkspaceRouter` (CD-28b). The save is `SnapshotSvc.saveFile(SaveFile)` → `WorkingCopy.saveFile(…)` with `RepoLimits` and `StaleSaveCheck` (CD-14b); in SQL it stays the conditional `UPDATE … WHERE revision = expected` (optimistic offline lock). Ownership and the workspace gate are checked by the service (I-63; the `SaveFile` command carries the learner id). **Added operations (I-62):** opening by ticket (`WorkspaceRouter.openWorkingCopy` → `SnapshotSvc.workingCopyView`), "Reload latest" (`file` → `fileView`) and paste telemetry «C» (`recordPaste`), which rev. 1 drew as plain REST calls with no service operation in SDD_04. The read-only and size refusals map to 403 and 413 through `ErrorMapper` (I-62). Behaviour is unchanged.
 
```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor learner as Learner
    participant web as web : WebApp
    participant workspaceRouter as workspaceRouter : WorkspaceRouter
    participant snapshotSvc as snapshotSvc : SnapshotSvc
    participant workingCopies as workingCopies : WorkingCopyRepository
    participant enrollSvc as enrollSvc : EnrollSvc
    participant codebases as codebases : CodebaseRepository
    participant objects as objects : ObjectStore
    participant pastes as pastes : PasteLog
 
    Note over learner,pastes: ① Open or restore · every route passes RequestGuard first (ref SEQ-08 ②)
    learner->>+web: open the ticket in the editor · or reload the page
    web->>+workspaceRouter: openWorkingCopy(ticketId) · GET /api/tickets/{id}/working-copy [HTTPS]
    workspaceRouter->>+snapshotSvc: workingCopyView(claims.userId, ticketId) (I-62)
    snapshotSvc->>+workingCopies: forTicket(ticketId)
    workingCopies-->>-snapshotSvc: WorkingCopy · base revision, changed files with per-file revisions, stateVersion
    snapshotSvc->>+enrollSvc: access(learnerId, copy.enrollmentId)
    enrollSvc-->>-snapshotSvc: EnrollmentAccess(workspaceUnlocked) | NotFound (I-63)
    alt NotFound or workspace locked
        Note over snapshotSvc: result = NotFound | WorkspaceLocked
    else owner
        snapshotSvc->>+codebases: revision(copy.baseRevisionId)
        codebases-->>-snapshotSvc: MainRevision · SnapshotManifest (immutable)
        loop each BlobRef of a file the learner has not changed · cached per revision
            snapshotSvc->>+objects: get(blobRef.objectKey())
            objects-->>-snapshotSvc: bytes
        end
        snapshotSvc->>snapshotSvc: changed files over base files · read-only flags of the pinned track
        Note over snapshotSvc: result = WorkingCopyView
    end
    snapshotSvc-->>-workspaceRouter: WorkingCopyView | NotFound | WorkspaceLocked
    workspaceRouter-->>-web: 200 file tree, contents, per-file revisions, read-only flags | 404 | 403
    web-->>-learner: editor restored at the last saved state · indicator "Saved" · read-only files locked (UI-30)
 
    Note over learner,pastes: ② Autosave · 2 s after the last change or when the editor loses focus
    learner->>+web: type in a file
    web->>web: indicator "Unsaved" · debounce 2 s or blur · then "Saving"
    web->>+workspaceRouter: saveFile(copyId, body = path, content, baseRevision) · PUT /api/working-copies/{id}/files + X-CSRF-Token [HTTPS]
    workspaceRouter->>+snapshotSvc: saveFile(SaveFile(claims.userId, copyId, path, content, expected = baseRevision, session))
    snapshotSvc->>+workingCopies: get(copyId)
    workingCopies-->>-snapshotSvc: WorkingCopy · read without a lock
    snapshotSvc->>+enrollSvc: access(learnerId, copy.enrollmentId)
    enrollSvc-->>-snapshotSvc: EnrollmentAccess | NotFound
    create participant uow as uow : UnitOfWork
    snapshotSvc--)uow: «create» open()
    snapshotSvc->>+uow: lock(LockSet.of([Enrollment(id), WorkingCopy(id)])) · ranks 40 → 82
    uow-->>-snapshotSvc: locked
    snapshotSvc->>+workingCopies: getForUpdate(copyId)
    workingCopies-->>-snapshotSvc: WorkingCopy
    snapshotSvc->>snapshotSvc: reject paths on the read-only list of the pinned track
    snapshotSvc->>snapshotSvc: copy.saveFile(path, content, expected, session, RepoLimits, now) · StaleSaveCheck
    alt ReadOnlyFile or RepoLimitExceeded · file over 1 MB, more than 200 files, repository over 10 MB (SF-08)
        snapshotSvc->>+uow: rollback()
        uow-->>-snapshotSvc: rolled back
    else SaveOutcome rejected · expected ≠ current revision · newer save from another tab
        snapshotSvc->>+uow: rollback()
        uow-->>-snapshotSvc: rolled back
        Note over snapshotSvc: result = StaleSave(current revision, savedAt, session)
    else SaveOutcome accepted · revision + 1, stateVersion + 1
        snapshotSvc->>+workingCopies: save(copy) · UPDATE … WHERE revision = expected (optimistic lock)
        workingCopies-->>-snapshotSvc: 1 row · the earlier passing run no longer enables Submit PR (FR-43)
        snapshotSvc->>+enrollSvc: recordActivity(enrollmentId)
        enrollSvc-->>-snapshotSvc: ok (FR-69)
        snapshotSvc->>+uow: commit()
        uow-->>-snapshotSvc: committed
        Note over snapshotSvc: result = Saved(new revision)
    end
    destroy uow
    snapshotSvc-xuow: «destroy» close()
    snapshotSvc-->>-workspaceRouter: SaveOutcome | StaleSave | ReadOnlyFile | RepoLimitExceeded | NotFound
    workspaceRouter-->>-web: 200 revision | 409 StaleSave | 403 | 413 | 404
    alt 200
        web-->>learner: indicator "Saved"
    else 409 StaleSave
        web-->>learner: dialog "Reload latest" or "Overwrite" · when and from which session the newer save came (UI-33)
        alt Reload latest
            web->>+workspaceRouter: file(copyId, path) · GET /api/working-copies/{id}/files?path [HTTPS]
            workspaceRouter->>+snapshotSvc: fileView(claims.userId, copyId, path) (I-62)
            snapshotSvc-->>-workspaceRouter: FileView · latest content and revision
            workspaceRouter-->>-web: 200
        else Overwrite
            web->>web: resend the same content with baseRevision = current revision · same transaction as above
        end
    else 403 or 413
        web-->>learner: error-catalog message (NFR-22)
    end
    deactivate web
 
    Note over learner,pastes: ③ Paste telemetry «C» · paste of more than 200 characters (FR-88)
    opt paste over 200 characters
        web->>+workspaceRouter: recordPaste(copyId, body = path, charCount) · POST /api/working-copies/{id}/pastes [HTTPS]
        workspaceRouter->>+snapshotSvc: recordPaste(claims.userId, copyId, path, charCount) (I-62) · ownership checked as in ② (I-63)
        create participant uow2 as uow : UnitOfWork
        snapshotSvc--)uow2: «create» open()
        snapshotSvc->>+pastes: append(PasteEvent(copyId, path, charCount, now))
        pastes-->>-snapshotSvc: ok · insert only, no lock
        snapshotSvc->>+uow2: commit()
        uow2-->>-snapshotSvc: committed
        destroy uow2
        snapshotSvc-xuow2: «destroy» close()
        snapshotSvc-->>-workspaceRouter: None
        workspaceRouter-->>-web: 204
    end
```
 
**Participant mapping (D-12)**
 
| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `Learner` (actor) | Learner (human actor, SDD_02) | — | — |
| `web : WebApp` | *external*: Next.js web application with the Monaco editor | — | `frontend/` |
| `workspaceRouter : WorkspaceRouter` | `WorkspaceRouter` «boundary» | CD-28b | `app/api/routers/workspace.py` |
| `snapshotSvc : SnapshotSvc` | `SnapshotSvc` «service» (L3) | CD-26c | `app/services/snapshot.py` |
| `workingCopies : WorkingCopyRepository` | `WorkingCopyRepository` «interface» (`SnapshotUnitOfWork.workingCopies`) | CD-14b | `app/repositories/` |
| `enrollSvc : EnrollSvc` | `EnrollSvc` «service» (L2) | CD-26c | `app/services/enroll.py` |
| `codebases : CodebaseRepository` | `CodebaseRepository` «interface» | CD-14a | `app/repositories/` |
| `objects : ObjectStore` | `ObjectStore` «interface» (realized by `S3ObjectStore`) | CD-25a | `app/services/ports/object_store.py` |
| `pastes : PasteLog` «C» | `PasteLog` «interface» (`SnapshotUnitOfWork.pastes`) | CD-14b | `app/repositories/` |
| `uow : UnitOfWork` (two instances: save, paste) | `UnitOfWork` «interface», seen as `SnapshotUnitOfWork` | CD-25c, CD-26c | `app/repositories/uow.py` |
 
Operations used: `WorkspaceRouter.openWorkingCopy` / `saveFile` / `file` / `recordPaste` (I-62); `SnapshotSvc.workingCopyView` / `fileView` / `recordPaste` (I-62) / `saveFile`; `WorkingCopyRepository.forTicket` / `get` / `getForUpdate` / `save`; `EnrollSvc.access` / `recordActivity`; `CodebaseRepository.revision`; `ObjectStore.get`; `BlobRef.objectKey`; `PasteLog.append`; `UnitOfWork.lock` / `rollback` / `commit`. Domain operations as self-calls: `WorkingCopy.saveFile` (with `RepoLimits.checkFile` and `StaleSaveCheck.check`), the overlay of changed files on the base manifest. Not SDD_04 operations: `open()` / `close()`, the client's debounce and dialog, HTTP status codes.
 
**Walkthrough**
 
- **Steps 1–15 (open or restore, ①):** the editor opens a ticket's working copy by ticket id (one copy per ticket). After the ownership and workspace check (I-63), the base `main` revision's manifest is read and the files the learner has not changed are read from S3; they are immutable and cached per revision. Changed files override base files, so a reload restores the last saved state (FR-37). Read-only files are flagged so the editor locks them (UI-30).
- **Steps 16–23 (save request, ②):** the client saves 2 s after the last keystroke or when the editor loses focus and shows Unsaved → Saving → Saved (FR-37, UI-09). The command carries the file revision the client edited from. Ownership is checked before any lock.
- **Steps 24–32 (lock and rules):** enrollment (40) → working copy (82). Paths on the pinned track's read-only list are refused; `RepoLimits` refuses a file over 1 MB, more than 200 files or a repository over 10 MB (SF-08); both roll back (403, 413).
- **Steps 33–40 (optimistic locking):** `StaleSaveCheck` accepts the save only if the stored file revision still equals the expected one (FR-38). On success the file revision and `stateVersion` increase (so an earlier passing run no longer enables Submit PR, FR-43), the save is written with the conditional update and counts as learner activity (FR-69). Otherwise a newer save from another tab exists: rollback with `StaleSave` carrying its time and session.
- **Steps 41–44 (response):** close (X); 200 with the new revision, 409 `StaleSave`, 403, 413 or 404.
- **Steps 45–51 (stale dialog):** the dialog offers "Reload latest" or "Overwrite" and shows when and from which session the newer version was saved (UI-33). Reload reads the current file through `fileView`; Overwrite resends the content against the current revision through the same transaction.
- **Steps 52–61 (paste telemetry «C», ③):** pastes over 200 characters are appended to the paste log per working copy (FR-88); insert only, no lock.
 
**Design notes**
 
- A file the learner has never changed has no row; its first save creates the row (revision 1) under the same rule (`expected` absent = revision 0).
- **Storage layout (ADR-024):** one row per modified file in `working_copy_files`; each autosave updates one small row.
- Lock order (CD-26 §2.7 row 15): enrollment 40 → working copy 82.
 
**Traceability**
 
| Element | Requirements | ADRs / design |
|---|---|---|
| Editor, read-only files | FR-34, UI-30 | I-62 |
| Autosave 2 s / blur, indicator, restore on reload | FR-37, UI-09 | ADR-024 |
| Per-file revision, stale-save dialog | FR-38 [S], UI-33 | ADR-024, CD-14b |
| Repository size limits | SF-08 | CD-14a `RepoLimits` |
| New state invalidates the last passing run | FR-43, UI-36 | — |
| Ownership and workspace gate in the service | FR-09, FR-17 | CD-28 R-3, I-63 |
| Activity for auto-pause | FR-69 | ADR-004 |
| Paste telemetry | FR-88 [C] | I-62 |
| Classes and lock order | — | ADR-031 – ADR-033 (CD-14a/b, CD-25a/c, CD-26c, CD-28b) |
 
---
 
### SEQ-23: Run Visible Tests (Rate Limit, PostgreSQL Job Queue, Sandbox Execution)
 
**Scope:** from the Run Tests click to the console result, including the rolling rate limit, the queue position and the rule that decides whether Submit PR becomes available.
 
> **rev. 2 (2026-11-20, UML 2.5 refactor; for team review):** the REST API is `workspaceRouter : WorkspaceRouter`; the rate limit is `RateLimiter.hit(visible_runs, …)` (CD-25a; the Redis Lua script is inside `RedisRateLimiter`); the run is a `VisibleTestRun` with frozen `RunFile`s (CD-15a) and the job a `visible_run` row (ADR-021). Polling uses the I-58 query `SnapshotSvc.runStatus`; the result is `SnapshotSvc.recordRun` called by `SandboxRunHandler` (SEQ-02), with the Submit PR rule as `WorkingCopy.recordPassingRun` (CD-14b). **Changed from rev. 1:** rev. 1 published `run.started` from the worker before anything was committed; ADR-020 and CD-25c publish only after a commit, so the "Running" state is read by the existing 2 s poll from the committed claim of the job (SEQ-01) instead of a push. The learner still sees Queued → Running → result. The final result is still pushed (`test_run.completed`).
 
```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor learner as Learner
    participant web as web : WebApp
    participant workspaceRouter as workspaceRouter : WorkspaceRouter
    participant snapshotSvc as snapshotSvc : SnapshotSvc
    participant workingCopies as workingCopies : WorkingCopyRepository
    participant enrollSvc as enrollSvc : EnrollSvc
    participant limiter as limiter : RateLimiter
    participant runs as runs : SandboxRunRepository
    participant jobs as jobs : JobScheduling
    participant sandboxHandler as sandboxHandler : SandboxRunHandler
    participant publisher as publisher : EventPublisher
    participant redis as redis : RedisPubSub
    participant gateway as gateway : WebSocketGateway
 
    Note over learner,gateway: ① Request a run · every route passes RequestGuard first (ref SEQ-08 ②)
    learner->>+web: Run Tests · button or Ctrl / ⌘ + Enter
    web->>web: flush any pending autosave first (ref SEQ-22 ②)
    web->>+workspaceRouter: runVisibleTests(copyId) · POST /api/working-copies/{id}/runs + X-CSRF-Token [HTTPS]
    workspaceRouter->>+snapshotSvc: requestVisibleRun(claims.userId, copyId)
    snapshotSvc->>+workingCopies: get(copyId)
    workingCopies-->>-snapshotSvc: WorkingCopy · read without a lock
    snapshotSvc->>+enrollSvc: access(learnerId, copy.enrollmentId)
    enrollSvc-->>-snapshotSvc: EnrollmentAccess | NotFound (I-63)
    snapshotSvc->>+limiter: hit(visible_runs, learnerId, now) · 20 per rolling 10 min
    limiter-->>-snapshotSvc: RateDecision(allowed, remaining, retryAfter)
    alt not allowed · 20 runs already in the last 10 min
        Note over snapshotSvc: result = RateLimited(retryAfter)
    else allowed
        create participant uow as uow : UnitOfWork
        snapshotSvc--)uow: «create» open()
        snapshotSvc->>+uow: lock(LockSet.of([Enrollment(id), WorkingCopy(id)])) · ranks 40 → 82
        uow-->>-snapshotSvc: locked
        snapshotSvc->>+workingCopies: getForUpdate(copyId)
        workingCopies-->>-snapshotSvc: WorkingCopy · stateVersion, changed files
        snapshotSvc->>snapshotSvc: run = VisibleTestRun(queued, copy.stateVersion, frozen RunFiles = copy's changed files)
        snapshotSvc->>+runs: add(run)
        runs-->>-snapshotSvc: ok
        snapshotSvc->>+enrollSvc: recordActivity(enrollmentId)
        enrollSvc-->>-snapshotSvc: ok (FR-69)
        snapshotSvc->>+jobs: add(Job.schedule(visible_run, immediate)) · ADR-021
        jobs-->>-snapshotSvc: ok
        snapshotSvc->>+jobs: queuePosition(job.id)
        jobs-->>-snapshotSvc: n · pending sandbox jobs due before this one
        snapshotSvc->>+uow: commit()
        uow-->>-snapshotSvc: committed
        destroy uow
        snapshotSvc-xuow: «destroy» close()
        Note over snapshotSvc: result = RunTicket(runId, position, remaining)
    end
    snapshotSvc-->>-workspaceRouter: RunTicket | RateLimited | NotFound
    workspaceRouter-->>-web: 202 Accepted | 429 + Retry-After | 404
    alt 429
        web-->>learner: Run Tests disabled with a countdown (UI-34)
    else 202
        web-->>learner: "Queued #35;n" and runs left in the window
 
        Note over learner,gateway: ② Waiting · poll every 2 s while Queued or Running
        loop every 2 s until the run is terminal or test_run.completed arrives
            web->>+workspaceRouter: runStatus(runId) · GET /api/runs/{id} [HTTPS]
            workspaceRouter->>+snapshotSvc: runStatus(claims.userId, runId) (I-58)
            snapshotSvc->>+runs: get(runId)
            runs-->>-snapshotSvc: SandboxRun
            snapshotSvc->>snapshotSvc: position from QueuePositionQuery · Running once the visible_run job is claimed
            snapshotSvc-->>-workspaceRouter: RunView(status, position)
            workspaceRouter-->>-web: 200
            web-->>learner: "Queued #35;n" | "Running" with elapsed time
        end
 
        Note over learner,gateway: ③ Execution and result · ref SEQ-01 claim (≤ 10 containers) and SEQ-02 container run
        sandboxHandler->>+snapshotSvc: recordRun(runId, envelope) · inside the SEQ-02 result transaction
        snapshotSvc->>+runs: get(runId)
        runs-->>-snapshotSvc: VisibleTestRun · workingCopyId · read without a lock
        snapshotSvc->>+workingCopies: getForUpdate(copyId)
        workingCopies-->>-snapshotSvc: WorkingCopy · current stateVersion · rank 82
        snapshotSvc->>+runs: getForUpdate(runId)
        runs-->>-snapshotSvc: VisibleTestRun · stateVersion at request time · rank 84
        snapshotSvc->>snapshotSvc: run.complete(outcome, results, now)
        alt passed and run.stateVersion = copy.stateVersion
            snapshotSvc->>snapshotSvc: copy.recordPassingRun(run.stateVersion) · Submit PR enabled (FR-43)
        else passed but the code changed after the request
            Note over snapshotSvc: Submit PR stays disabled · reason "run again on the current code"
        else failed or a limit status
            Note over snapshotSvc: Submit PR stays disabled
        end
        snapshotSvc->>+runs: save(run)
        runs-->>-snapshotSvc: ok
        snapshotSvc->>+workingCopies: save(copy)
        workingCopies-->>-snapshotSvc: ok
        snapshotSvc-->>-sandboxHandler: recorded · the handler commits (ref SEQ-02)
        publisher-)redis: publish(test_run.completed → enrollment:{id}) · post-commit (ADR-020)
        redis-)gateway: deliver event
        gateway-)web: per-test results, stack traces, duration, terminal status, Submit PR state [WSS]
        web-->>learner: console with pass / fail icons and labels, truncation notice at 64 KB, Submit PR state (UI-35, UI-36)
    end
    deactivate web
```
 
**Participant mapping (D-12)**
 
| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `Learner` (actor) | Learner (human actor, SDD_02) | — | — |
| `web : WebApp` | *external*: Next.js web application | — | `frontend/` |
| `workspaceRouter : WorkspaceRouter` | `WorkspaceRouter` «boundary» | CD-28b | `app/api/routers/workspace.py` |
| `snapshotSvc : SnapshotSvc` | `SnapshotSvc` «service» (L3) | CD-26c | `app/services/snapshot.py` |
| `workingCopies : WorkingCopyRepository` | `WorkingCopyRepository` «interface» | CD-14b | `app/repositories/` |
| `enrollSvc : EnrollSvc` | `EnrollSvc` «service» (L2) | CD-26c | `app/services/enroll.py` |
| `limiter : RateLimiter` | `RateLimiter` «interface» (realized by `RedisRateLimiter`), rule `visible_runs` | CD-25a | `app/services/ports/rate_limit.py` |
| `runs : SandboxRunRepository` | `SandboxRunRepository` «interface» (`SnapshotUnitOfWork.runs`) | CD-15a | `app/repositories/` |
| `jobs : JobScheduling` | `JobScheduling` «interface» | CD-18a | `app/repositories/` |
| `sandboxHandler : SandboxRunHandler` | `SandboxRunHandler` (subclass of `JobHandler`, row `visible_run`) | CD-18b | `app/workers/handlers/` |
| `publisher : EventPublisher` | `EventPublisher` «interface» | CD-25c | `app/services/ports/events.py` |
| `redis : RedisPubSub` | *external* runtime: Redis 7 Pub/Sub | — | RESP · TCP 6379 |
| `gateway : WebSocketGateway` | `WebSocketGateway` «boundary» (`onEvent`) | CD-28a | `app/api/ws/gateway.py` |
| `uow : UnitOfWork` (enqueue) | `UnitOfWork` «interface», seen as `SnapshotUnitOfWork` | CD-25c, CD-26c | `app/repositories/uow.py` |
 
Operations used: `WorkspaceRouter.runVisibleTests` / `runStatus`; `SnapshotSvc.requestVisibleRun` / `runStatus` (I-58) / `recordRun`; `WorkingCopyRepository.get` / `getForUpdate` / `save`; `EnrollSvc.access` / `recordActivity`; `RateLimiter.hit`; `SandboxRunRepository.add` / `get` / `getForUpdate` / `save`; `JobScheduling.add` / `queuePosition`; `UnitOfWork.lock` / `commit`; `EventPublisher.publish`. Domain operations as self-calls: `VisibleTestRun` construction, `SandboxRun.complete`, `WorkingCopy.recordPassingRun`; the queue position read through `QueuePositionQuery` (CD-18a) is inside `runStatus`. Not SDD_04 operations: `open()` / `close()`, the Redis delivery and WSS frame (`WebSocketGateway.onEvent`, SEQ-05), HTTP status codes.
 
**Walkthrough**
 
- **Steps 1–3 (flush first):** any pending autosave is flushed first, so the run tests exactly what the learner sees.
- **Steps 4–10 (ownership and rate limit):** after the ownership check (I-63), `RateLimiter.hit(visible_runs)` applies 20 runs per learner per rolling 10 minutes in one atomic step (FR-40). At the limit the result is `RateLimited` with the retry time.
- **Steps 11–27 (enqueue):** enrollment (40) → working copy (82). The `VisibleTestRun` is created as Queued with the copy's current `stateVersion` and a frozen copy of the changed files, so edits made while the run waits cannot change what is tested. The action is learner activity (FR-69); the `visible_run` job is due now in the unified table (ADR-021) and its queue position is an ordered count over the same table (FR-68). Commit, close (X).
- **Steps 28–31 (response):** 202 with the run id, the position and the runs left; 429 with `Retry-After` disables the button with a countdown (UI-34); 404 for a foreign copy.
- **Steps 32–39 (waiting, ②):** the client polls the run every 2 s: "Queued #n" while waiting, "Running" with elapsed time once the worker has claimed the job (its committed `running` status). One indexed query per poll is cheaper than broadcasting position changes to every waiting learner.
- **Steps 40–53 (result, ③):** the worker claims the job when one of the 10 container slots is free (NFR-05) and runs SEQ-02. In the result transaction `recordRun` reads the run, then locks the working copy (82) before the run (84), completes the run and applies the Submit PR rule: Submit PR is enabled only if the run passed **and** its `stateVersion` still equals the copy's current one (FR-43); a pass on code changed since the request does not count.
- **Steps 54–57 (push):** after the handler's commit, `test_run.completed` goes through Redis and the gateway to the browser (ADR-020): per-test results, stack traces, duration and the terminal status (FR-41, UI-35), with icons plus text labels and the truncation notice when output was cut at 64 KB; the Submit PR state is updated (UI-36).
 
**Design notes**
 
- The rate-limit hit happens before the transaction; a request that then fails still counts toward the window, which errs on the safe side for NFR-05.
- Lock order: enqueue enrollment 40 → working copy 82 → job insert (row 16); result working copy 82 → run 84 → job 100 (row 3, SEQ-02).
 
**Traceability**
 
| Element | Requirements | ADRs / design |
|---|---|---|
| Run Tests on the current working copy | FR-39, UI-34 | ADR-024 |
| 20 runs per rolling 10 min, queue position | FR-40, UI-34 | ADR-021, CD-25a |
| Job row, ≤ 10 parallel containers, queue wait ≤ 10 s p95 | FR-68, NFR-04, NFR-05 | ADR-021, ADR-023 |
| Sandbox execution | FR-35, SF-01 – SF-04 | ADR-006 (SEQ-02) |
| Console statuses and truncation | FR-41, UI-35 | — |
| Submit PR only after a pass on the current state | FR-43, UI-36 | CD-14b |
| Post-commit live push only | FR-62, NFR-02 | ADR-020, CD-25c |
| Activity for auto-pause | FR-69 | ADR-004 |
| Classes and lock order | — | ADR-031 – ADR-033 (CD-14b, CD-15a, CD-18a/b, CD-25a/c, CD-26c, CD-28a/b) |
 
---
 
## 6.6 Amendments Raised by Phase 3–4 (I-61 – I-64, for team confirmation)
 
As with I-53 and I-57 – I-60, the amendments are stated here, in CD-28 §6 and in the SDD_04 index §11; the locked SDD_04b3, SDD_04b4 and SDD_04b8 text is left as is.
 
| # | Amendment | Why | SDD_04 signature / text sync |
|---|---|---|---|
| I-61 | **Working copy opened by an event.** SnapshotSvc registers a `TicketMoved` handler: on T2 of a learner-owned ticket it calls `openWorkingCopy(ticketId)` in the move's Unit of Work (create on the first pull, otherwise resume); it ignores every other move. | SEQ-16 rev. 1 drew KanbanSvc → SnapshotSvc, a same-level call that ADR-032 forbids; CD-26c gave `openWorkingCopy` no caller. One transaction and the lock ranks of CD-26 §2.7 row 10 are kept. | Index §3.2: new row `TicketMoved` (KanbanSvc, L3) → SnapshotSvc (L3); CD-26 §2.5 SnapshotSvc handlers: + `TicketMoved` → open working copy. |
| I-62 | **Workspace reads and paste telemetry.** Query operations (no lock, I-58 style): `SnapshotSvc.workingCopyView(learnerId, ticketId) WorkingCopyView` and `fileView(learnerId, copyId, path) FileView`; command `recordPaste(learnerId, copyId, path, charCount) None` «C». Routes: `WorkspaceRouter.openWorkingCopy(ticketId)` GET `/api/tickets/{id}/working-copy`, `file(copyId, path)` GET `/api/working-copies/{id}/files?path=`, `recordPaste(copyId, body)` «C» POST `/api/working-copies/{id}/pastes`. `ErrorMapper` gains `ReadOnlyFile` → 403 and `RepoLimitExceeded` → 413. | SEQ-22 rev. 1 restored, reloaded and logged pastes through REST calls with no service operation in CD-26c or route in CD-28. | CD-26c SnapshotSvc operation list (+3); CD-28b `WorkspaceRouter` (+3 operations), CD-28 §4 route catalogue (+3 rows), §5 error table (+2 codes). |
| I-63 | **Ownership in the service for resource-scoped commands (closes G-5).** Every learner-facing operation of KanbanSvc and SnapshotSvc takes the learner id (in `Actor`, as a parameter or in the command), reads its ticket, working copy or run without a lock and calls `EnrollSvc.access(learnerId, enrollmentId)` before it locks: `NotFound` for another learner's resource, and for SnapshotSvc `WorkspaceLocked` while onboarding is incomplete. | CD-28 R-3 requires the check, but these routes carry no enrollment id and `diffSummary` / `updateFromMain` had no learner parameter. A downward L3 → L2 call already exists in the CD-26c matrix. | CD-26c: `SnapshotSvc.diffSummary(learnerId, copyId)`, `updateFromMain(learnerId, copyId)`; `SaveFile` command adds `learnerId`. CD-28 R-3 gains the sentence "resource-scoped routes pass `claims.userId`; the service checks"; the CD-28b dependency `WorkspaceRouter ..> EnrollSvc access` applies to `workspace(enrollmentId)` only; the CD-28 §4 open-gap paragraph is closed. |
| I-64 | **Alternative-work and peer-step results.** `KanbanSvc.alternativeWorkCandidates(enrollmentId) list~TicketId~` (query: the FR-25 candidates, empty when not every available learner ticket is Blocked); `assignAlternativeWork(enrollmentId) TicketId [0..1]` (returns the ticket assigned deterministically, none when the guarantee is already met); `progressPeer(ticketId, from) PeerStepResult` (`moved` · `unchanged` · `held`). The `assign_buffer_task` tool executes `KanbanSvc.moveTicket(Actor.agent(scrum_master), ticketId, to_do)` (T1). | Services never call `agents/` (ADR-032), so `AssignAlternativeWorkHandler` sequences re-check → SM turn → guarantee and needs the results; the `peer_progress` job is the handler's to suspend or complete. | CD-26c KanbanSvc (+1 operation, 2 return types); CD-17c tool table row `assign_buffer_task` "KanbanSvc (T1, FR-25)" made precise. |
 
## 6.7 Validation (Phase 3–4, rev. 2)
 
| Check | SEQ-16 | SEQ-17 | SEQ-19 | SEQ-22 | SEQ-23 |
|---|---|---|---|---|---|
| mermaid-cli 11.16.0 render | OK | OK | OK | OK | OK |
| Messages (`autonumber` steps, read from the rendered SVG) | 79 | 89 | 38 | 61 | 57 |
| D-10: activation bars at nesting level 0 in the rendered SVG | 32 / 32 | 40 / 40 | 17 / 17 | 25 / 25 | 22 / 22 |
| D-11: ephemeral objects with «create» and «destroy» X (`fix_destroy.py`) | 2 × `uow` | 2 × `uow` | — (uow from SEQ-01) | 2 × `uow` | 1 × `uow` |
| D-9: lifelines that are SDD_04 / CD-28 classes + external | 14 + 1 | 18 + 1 | 12 + 0 | 9 + 1 | 12 + 2 |
| Every operation in a message exists in SDD_04, CD-28, I-57 – I-60 or I-61 – I-64 | yes | yes | yes | yes | yes |
| Lock order monotone (ADR-033, CD-26 §2.7 rows 10 – 16) | 40 → 60 → 82 → 88 | 40 → 60 → 88 → 100 | 60 → 100 | 40 → 82 | 40 → 82 → 100 |
 