# WorkSim — SDD §3: Detailed Sequence Diagrams — Phase 7: Simulation Clock & Operational Events

> Part of `claude/SDD_03_Sequence_Diagrams.md` (index: scope, catalogue, conventions D-1 – D-12, design decisions, SRS impact). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-033 · SDD_04 (locked 2026-11-19) + CD-28 (locked 2026-11-20) + I-57 – I-71 (confirmed 2026-11-20). Every diagram is validated with mermaid-cli 11.16.0 and the D-10 activation check.
> **Status (2026-11-20):** Phase 7 refactored to UML 2.5 notation (D-8 – D-12) and delivered complete for team review: **SEQ-37 rev. 2, SEQ-38 rev. 2, SEQ-40 rev. 2**. The rev. 1 diagrams (locked 2026-11-15) stay the record until these are approved. Behaviour (ADR-004, ADR-013, ADR-028, FR-64, FR-67 – FR-77, I-9 – I-12) is unchanged unless a revision note says otherwise. This part raises amendments **I-72 – I-74** (§9.4), which change no locked diagram.

**Notation used in this part (index §2.2).** Lifelines are `instanceName : ClassName` with the SDD_04 or CD-28 class; lifelines outside WorkSim's code are marked *external*. Permanent objects (routers, services, ports, repositories, job handlers, the dispatcher) sit in the header with dashed lifelines and no X. A Unit of Work opened for one API call or one login (`uow`) is ephemeral: «create» `open()` … «destroy» `close()` with the UML X (D-11). A job's Unit of Work (`jobUow`) is opened by `JobScheduler` before the handler runs (SEQ-01), so it is a permanent lifeline, as in SEQ-02, SEQ-27 and SEQ-30. Every synchronous call has one activation bar; domain operations on an aggregate the service holds are self-calls (D-10). A section that runs inside a transaction drawn elsewhere (an event handler during a commit, a call nested in another service operation) opens its bar with `activate` and names the entry in its section note. Inside a dispatch, row locks are taken by the repository `getForUpdate` (the Unit of Work's lock guard, CD-25c), never by a second call on the committing Unit of Work, so no bar is stacked.

**Business-time axis (ADR-028).** Every timed value is a business instant `b` on the enrollment's own clock: job `businessDue`, soft deadlines, event windows, review delays and MT-5 timestamps. `B(now)` advances only inside the shift window and stops while the enrollment is Paused (FR-64). `ClockSvc` maps `b` ↔ wall time with the IANA rules (CD-26b `businessNow`, `toWall`, `dueAfter`, `shiftState`, `nextShiftStart`, `pausedBusinessDays`). Pausing therefore rewrites no deadline; resuming keeps every remaining duration exactly and moves displayed deadlines by the paused business days (FR-69).

**Who owns pause and resume (CD-26b note, SDD_04b8 §5).** Rev. 1 drew ClockSvc driving the pause and the resume. ClockSvc is L0 and may call no service (ADR-032 rule a), so in rev. 2 the lifecycle is `EnrollSvc` (L2, Package C) and ClockSvc only supplies business time. This is the locked class design (CD-18b `inactivity_check` → `EnrollSvc`, index §3.2 `UserLoggedIn` → EnrollSvc); the observable behaviour is unchanged.

**Lock order (ADR-033).** Enrollment 40 → Sprint 50 → Ticket 60 (ascending) → PullRequest 70 → Codebase 80 → WorkingCopy 82 → SandboxRun 84 → Message 86 → EventInstance 88 → Job 100 (ascending, F-7). Pause and resume: 40 → 100 (CD-26 §2.7 rows 32 – 33). Event application: 40 → 60 → 80 → 88 → 100 with the plan computed before any lock (row 35, finding F-3).

---

## 9. Phase 7 — Simulation Clock & Operational Events (Package G)

### SEQ-37: Auto-Pause on Inactivity

**Scope:** the scheduled check that pauses an enrollment after 3 business days (24 business hours, I-9) without a meaningful action, and freezes everything timed.

> **rev. 2 (2026-11-20, UML 2.5 refactor; for team review):** the worker is `InactivityCheckHandler` (CD-18b, row `inactivity_check`, which does not suspend on pause because it *is* the pause) calling `EnrollSvc.checkInactivity` (CD-26c). The rule is `InactivityRule` (CD-12b); the status change is `Enrollment.pause()` with `EnrollmentLifecycle`, which opens the `PauseInterval` and appends the `EnrollmentStatusChange` (CD-12a); business time comes from `ClockSvc.businessNow` / `toWall`; the timed jobs are suspended with `JobScheduling.suspendTimed` (CD-18a, ascending ids, F-7). **Changed from rev. 1:** (1) EnrollSvc, not ClockSvc, drives the pause (see the Phase 7 introduction); (2) a check that finds newer activity completes and ensures the next `inactivity_check` with `ensurePending` (dedupe key per enrollment) instead of rescheduling its own row, because `Job.resume(dueAt)` keeps `businessDue` (CD-18a) and the re-check needs a new `businessDue`. Behaviour unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    participant inactivityHandler as inactivityHandler : InactivityCheckHandler
    participant job as job : Job
    participant enrollSvc as enrollSvc : EnrollSvc
    participant enrollments as enrollments : EnrollmentRepository
    participant clockSvc as clockSvc : ClockSvc
    participant jobs as jobs : JobScheduling
    participant jobUow as jobUow : UnitOfWork
    participant publisher as publisher : EventPublisher

    Note over inactivityHandler,publisher: ref SEQ-01 · inactivity_check(enrollment) became due · due = lastActivity + 24 business h (I-9, ADR-028) · this kind does not suspend on pause: it is the pause (CD-18b)
    inactivityHandler->>+enrollSvc: checkInactivity(enrollmentId)
    enrollSvc->>+enrollments: getForUpdate(enrollmentId) · rank 40
    enrollments-->>-enrollSvc: Enrollment · status, lastActivity, pause intervals
    enrollSvc->>+clockSvc: businessNow(enrollmentId)
    clockSvc-->>-enrollSvc: BusinessInstant B(now)
    alt status not active · already Paused, Completed or Withdrawn
        Note over enrollSvc: no change · the job completes (idempotent, FR-68)
    else InactivityRule.isInactive(lastActivity, B(now)) = false · newer activity was recorded
        enrollSvc->>enrollSvc: b = InactivityRule.checkDue(lastActivity) · lastActivity + 24 business h
        enrollSvc->>+clockSvc: toWall(enrollmentId, b)
        clockSvc-->>-enrollSvc: WallInstant
        enrollSvc->>+jobs: ensurePending(Job.schedule(inactivity_check, business_offset, b, dueAt))
        jobs-->>-enrollSvc: Job · next check, dedupe inactivity_check per enrollment · the running job completes
    else 24 business h without a meaningful action (FR-69)
        enrollSvc->>enrollSvc: pause(enrollmentId, inactivity) · enrollment.pause(inactivity, now, B(now))
        Note over enrollSvc: EnrollmentLifecycle Active → Paused · PauseInterval opened at B(now)<br/>EnrollmentStatusChange appended · raises EnrollmentPaused
        enrollSvc->>+enrollments: save(enrollment)
        enrollments-->>-enrollSvc: ok · the business clock stops at B(now)
        enrollSvc->>+jobs: suspendTimed(enrollmentId)
        jobs-->>-enrollSvc: list of Job · every pending timed job suspended, ascending ids (F-7) · businessDue kept
        Note over enrollSvc,jobs: peer progress, review rounds, deadline checks, nudges, event fires, hold releases, queued-reply release<br/>soft deadlines and event windows are business-time values: they freeze with the clock, no row is rewritten
    end
    enrollSvc-->>-inactivityHandler: done
    inactivityHandler->>+job: complete(leaseToken, now)
    job-->>-inactivityHandler: done
    inactivityHandler->>+jobUow: commit()
    Note over jobUow: EnrollmentPaused has no handler (CD-12 §1.4) · jobs 100 last (ADR-033)
    jobUow-)publisher: publish(enrollment.paused → enrollment:{id}) · post-commit (ADR-020)
    jobUow-->>-inactivityHandler: committed | LeaseLost → rollback, the job is retried
    Note over inactivityHandler,publisher: an open tab shows the pause banner (UI-59), Paused in the status bar (UI-09) and shift-bound agents Offline (UI-39) · resume: SEQ-38
```

**Participant mapping (D-12)**

| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `inactivityHandler : InactivityCheckHandler` | `InactivityCheckHandler` (`JobHandler`, row `inactivity_check`; uses `InactivityRule` through EnrollSvc) | CD-18b | `app/workers/handlers/` |
| `job : Job` | `Job` «aggregate root» (the claimed `inactivity_check` job) | CD-18a | `app/domain/scheduling/job.py` |
| `enrollSvc : EnrollSvc` | `EnrollSvc` «service» (L2) | CD-26c | `app/services/enroll.py` |
| `enrollments : EnrollmentRepository` | `EnrollmentRepository` «interface» (`EnrollUnitOfWork.enrollments`) | CD-12a | `app/repositories/` |
| `clockSvc : ClockSvc` | `ClockSvc` «service» (L0) | CD-26b | `app/services/clock.py` |
| `jobs : JobScheduling` | `JobScheduling` «interface» (`EnrollUnitOfWork.jobs`) | CD-18a | `app/repositories/` |
| `jobUow : UnitOfWork` | `UnitOfWork` «interface», the job's transaction opened by `JobScheduler` (SEQ-01), seen as `EnrollUnitOfWork` | CD-25c, CD-26c | `app/repositories/uow.py` |
| `publisher : EventPublisher` | `EventPublisher` «interface» (realized by `RedisEventPublisher`) | CD-25c | `app/services/ports/events.py` |

Operations used: `EnrollSvc.checkInactivity` (calls its own `pause(enrollmentId, inactivity)`); `EnrollmentRepository.getForUpdate` / `save`; `ClockSvc.businessNow` / `toWall`; `JobScheduling.ensurePending` / `suspendTimed`; `Job.complete`; `UnitOfWork.commit`; `EventPublisher.publish`. Self-calls: `InactivityRule.isInactive` (in a guard) / `checkDue`, `Enrollment.pause` (with `EnrollmentLifecycle.check`), `Job.schedule`. No ephemeral object: `jobUow` is permanent (SEQ-01).

**Walkthrough**

- **Steps 1–5 (guard):** the handler calls `checkInactivity`. EnrollSvc locks the enrollment (rank 40) and asks ClockSvc for `B(now)`. An enrollment that is no longer Active (already Paused, Completed or Withdrawn) is left unchanged and the job simply completes (FR-68).
- **Steps 6–10 (lazy re-check):** meaningful actions (editor save, test run, ticket move, chat message, quiz answer, PR submission) only move `lastActivity` forward through `EnrollSvc.recordActivity` (SEQ-16, 17, 22, 23, 26, 32, 42). The job is **not** moved on every action, because autosave alone runs every 2 s. When the check finds newer activity, `InactivityRule.checkDue` gives `lastActivity` + 24 business hours, ClockSvc maps it to wall time and `ensurePending` inserts the next check (one pending check per enrollment); the running job completes.
- **Steps 11–15 (pause, FR-69):** `Enrollment.pause(inactivity, now, B(now))` passes `EnrollmentLifecycle` (Active → Paused), opens the `PauseInterval` at `B(now)` (the business clock stops there) and appends the status change. `suspendTimed` moves every pending timed job of the enrollment to `suspended`, in ascending id order (F-7); each keeps its `businessDue`, so its remaining business time is kept exactly (ADR-023, ADR-028). Soft deadlines and event windows are business-time values and freeze with the clock: no row is rewritten.
- **Steps 16–21 (commit):** the handler completes the job under its lease token and commits (SEQ-01). `EnrollmentPaused` has no handler (CD-12 §1.4). After commit `enrollment.paused` is published; an open tab shows the pause banner (UI-59), "Paused" in the status bar (UI-09) and the shift-bound agents Offline (UI-39). A lost lease rolls everything back and the job is retried.

**Design notes**

- **Jobs that run while the pause commits.** A job already running may insert a follow-up job after `suspendTimed` has run. That job is suspended by its own handler when it fires, because the `execute()` template checks for Paused first (SEQ-01). The pause therefore needs no lock on jobs it does not suspend.
- **Open events.** An event that is unresolved during a pause loses no MT-5 points: Ack and Resolve are measured in business time, which excludes paused periods (Appendix B). Its `event_fire`, `event_hold_release` and `incident_announcement` jobs are suspended with the rest.
- **Planned leave «C».** Planned leave (FR-70, SEQ-39 deferred) reuses `EnrollSvc.pause(enrollmentId, planned_leave)` with the same steps 11–15.
- **Lock order:** 40 → 100 ascending (CD-26 §2.7 row 32; ADR-033).

**Traceability**

| Element | Requirements | ADRs / design |
|---|---|---|
| 3 inactive business days → Paused | FR-69, §2.1.3 state diagram | ADR-004, I-9, CD-12b `InactivityRule` |
| Meaningful actions recorded, lazy re-check | FR-69 | CD-26c `recordActivity` |
| Timers, deadlines, event windows, review delays freeze | FR-64, FR-69, FR-72 | ADR-004, ADR-028 |
| Suspended jobs keep their business due time | FR-68, NFR-08 | ADR-012, ADR-023, CD-18a `suspendTimed` |
| Pause banner, status bar, presence | UI-09, UI-39, UI-59 | ADR-020 |
| Classes and lock order | — | ADR-031 – ADR-033 (CD-12a/b, CD-18a/b, CD-25c, CD-26b/c) |

---

### SEQ-38: Resume Paused Enrollment on Login / First Action

**Scope:** resuming a Paused enrollment when the learner logs in (UC-40 extends UC-02) or on the first meaningful action in a session that stayed open (I-10), with the deadline shift, the restored jobs, the agents' context and the notification.

> **rev. 2 (2026-11-20, UML 2.5 refactor; for team review):** the login trigger is the `UserLoggedIn` event dispatched in the login transaction and handled by EnrollSvc (index §3.2; SEQ-08 rev. 2 step 31 refers here). The open-session trigger is `EnrollSvc.recordActivity`, which every L3/L4 service already calls in its own transaction with the enrollment locked first (F-4); SEQ-32 ① is drawn as the example. Both call `EnrollSvc.resume(enrollmentId, trigger)` (CD-26c), drawn once in ③: `ClockSvc.pausedBusinessDays`, `Enrollment.resume(now, N)`, `JobScheduling.suspendedFor` with `Job.resume(dueAt)` per job, `ensurePending(inactivity_check)`, `DecisionLog.append(learner_returned)` and `NotifySvc.notify`. **Changed from rev. 1:** (1) EnrollSvc, not ClockSvc, drives the resume (Phase 7 introduction); (2) rev. 1 resumed "before the action itself is processed" as a separate call from the API; in rev. 2 the resume runs inside the action's own transaction (through `recordActivity`), so the action and the resume commit together, which satisfies I-10 atomically and needs no API-layer call (CD-28 R-5). Behaviour unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor learner as Learner
    participant web as web : WebApp
    participant authRouter as authRouter : AuthRouter
    participant identitySvc as identitySvc : IdentitySvc
    participant dispatcher as dispatcher : DomainEventDispatcher
    participant chatSvc as chatSvc : ChatSvc
    participant enrollSvc as enrollSvc : EnrollSvc
    participant enrollments as enrollments : EnrollmentRepository
    participant clockSvc as clockSvc : ClockSvc
    participant jobs as jobs : JobScheduling
    participant decisionLog as decisionLog : DecisionLog
    participant notifySvc as notifySvc : NotifySvc
    participant publisher as publisher : EventPublisher

    Note over learner,publisher: ① Trigger: login (UC-40 extends UC-02) · every step before the commit is SEQ-08 ①
    learner->>+web: sign in
    web->>+authRouter: login(body, client) · POST /api/auth/login [HTTPS · 443]
    authRouter->>+identitySvc: login(Credentials(email, password), client)
    create participant uow as uow : UnitOfWork
    identitySvc--)uow: «create» open()
    Note over identitySvc: ref SEQ-08 ① steps 5–31 · rate limits, password check, new refresh-token family, access JWT
    identitySvc->>+uow: commit()
    uow->>+dispatcher: dispatch([UserLoggedIn], uow)
    dispatcher->>+enrollSvc: handle(UserLoggedIn, uow) · registered handler (index §3.2)
    enrollSvc->>+enrollments: activeForLearner(learnerId)
    enrollments-->>-enrollSvc: list of Enrollment · onboarding, active or paused
    loop each Paused enrollment of this learner
        enrollSvc->>enrollSvc: resume(enrollmentId, login) · ③
    end
    enrollSvc-->>-dispatcher: done · EnrollmentResumed has no handler
    dispatcher-->>-uow: no further events
    uow-)publisher: publish(enrollment.resumed → enrollment:{id}) · post-commit
    uow-->>-identitySvc: committed
    destroy uow
    identitySvc-xuow: «destroy» close()
    identitySvc-->>-authRouter: SessionTokens
    authRouter-->>-web: 200 + session cookies (ref SEQ-08)
    web-->>-learner: dashboard · enrollment Active · notification Simulation resumed

    Note over learner,publisher: ② Trigger: first meaningful action in a session that stayed open (UI-59, I-10) · example SEQ-32 ① · the same call from KanbanSvc, SnapshotSvc, QuizSvc and ReviewSvc
    activate chatSvc
    Note over chatSvc: inside postLearnerMessage · the caller's Unit of Work already holds the enrollment (rank 40, F-4)
    chatSvc->>+enrollSvc: recordActivity(enrollmentId)
    enrollSvc->>+enrollments: getForUpdate(enrollmentId)
    enrollments-->>-enrollSvc: Enrollment · already locked by the caller (re-lock is a no-op)
    opt status paused
        enrollSvc->>enrollSvc: resume(enrollmentId, action) · ③ · in the action's transaction, so both commit together
    end
    enrollSvc->>+clockSvc: businessNow(enrollmentId)
    clockSvc-->>-enrollSvc: BusinessInstant B(now)
    enrollSvc->>enrollSvc: enrollment.recordActivity(B(now)) · lastActivity moves forward only
    enrollSvc->>+enrollments: save(enrollment)
    enrollments-->>-enrollSvc: ok
    enrollSvc-->>-chatSvc: ok
    Note over chatSvc,publisher: the caller commits (ref SEQ-32) · post-commit enrollment.resumed with message.created
    deactivate chatSvc

    Note over learner,publisher: ③ resume(enrollmentId, trigger) · runs inside the caller's Unit of Work (① login, ② the action) · lock order 40 → 100 (CD-26 §2.7 row 33)
    activate enrollSvc
    enrollSvc->>+enrollments: getForUpdate(enrollmentId) · rank 40
    enrollments-->>-enrollSvc: Enrollment · status, open PauseInterval
    alt not paused · another tab or request resumed it already
        Note over enrollSvc: no change (idempotent)
    else paused
        enrollSvc->>+clockSvc: pausedBusinessDays(enrollmentId, enrollment.openPause())
        clockSvc-->>-enrollSvc: N · business days the shift calendar would have counted from the pause start to now (IANA rules, FR-64)
        enrollSvc->>enrollSvc: enrollment.resume(now, N) · Paused → Active
        Note over enrollSvc: EnrollmentLifecycle check · PauseInterval closed<br/>EnrollmentStatusChange with N appended · raises EnrollmentResumed
        enrollSvc->>+clockSvc: businessNow(enrollmentId)
        clockSvc-->>-enrollSvc: BusinessInstant B(now) · the clock runs again
        enrollSvc->>enrollSvc: enrollment.recordActivity(B(now)) · the inactivity counter restarts (I-9)
        enrollSvc->>+enrollments: save(enrollment)
        enrollments-->>-enrollSvc: ok
        enrollSvc->>+jobs: suspendedFor(enrollmentId)
        jobs-->>-enrollSvc: list of Job · locked in ascending id order (F-7)
        loop each suspended job
            alt timing business_offset · peer progress, review round, deadline check, nudge, event fire, hold release
                enrollSvc->>+clockSvc: toWall(enrollmentId, job.businessDue)
                clockSvc-->>-enrollSvc: WallInstant · same remaining business time as before the pause
            else timing shift_anchored · queued-reply release, standup prompt
                enrollSvc->>+clockSvc: nextShiftStart(enrollmentId)
                clockSvc-->>-enrollSvc: WallInstant
            end
            enrollSvc->>enrollSvc: job.resume(dueAt) · suspended → pending · businessDue unchanged
            Note over enrollSvc: written at commit (Identity Map, I-70)
        end
        Note over enrollSvc,jobs: soft deadlines and event windows are business-time values: their displayed dates move by N business days with no row update (FR-69, ADR-028)
        enrollSvc->>+clockSvc: dueAfter(enrollmentId, 24 business h)
        clockSvc-->>-enrollSvc: DueTime(businessDue, dueAt)
        enrollSvc->>+jobs: ensurePending(Job.schedule(inactivity_check, business_offset, DueTime))
        jobs-->>-enrollSvc: Job · without it the next check would pause the learner again at once
        enrollSvc->>+decisionLog: append(DecisionLogEntry(learner_returned, deadlines moved by N business days))
        decisionLog-->>-enrollSvc: ok · agent context (FR-56): the PM does not treat shifted deadlines as late
        enrollSvc->>+notifySvc: notify(learnerId, simulation_resumed, N, enrollmentId)
        notifySvc-->>-enrollSvc: NotificationId · Simulation resumed, deadlines moved by N business days (FR-105)
    end
    deactivate enrollSvc
    Note over learner,publisher: open tabs receive enrollment.resumed (ref SEQ-05): pause banner removed, status bar On Shift or Off Shift, board with the shifted soft deadlines (UI-09, UI-59)
```

**Participant mapping (D-12)**

| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `Learner` (actor) | Learner (human actor, SDD_02) | — | — |
| `web : WebApp` | *external*: Next.js web application | — | `frontend/` |
| `authRouter : AuthRouter` | `AuthRouter` «boundary» | CD-28a | `app/api/routers/auth.py` |
| `identitySvc : IdentitySvc` | `IdentitySvc` «service» (L1) | CD-26b | `app/services/identity.py` |
| `dispatcher : DomainEventDispatcher` | `DomainEventDispatcher` «service» | CD-25c | `app/services/events/dispatcher.py` |
| `chatSvc : ChatSvc` | `ChatSvc` «service» (L3), example caller of `recordActivity` (SEQ-32 ①) | CD-26c | `app/services/chat.py` |
| `enrollSvc : EnrollSvc` | `EnrollSvc` «service» (L2); also the registered `UserLoggedIn` handler | CD-26c | `app/services/enroll.py`, `app/services/handlers/enroll.py` |
| `enrollments : EnrollmentRepository` | `EnrollmentRepository` «interface» (`EnrollUnitOfWork.enrollments`) | CD-12a | `app/repositories/` |
| `clockSvc : ClockSvc` | `ClockSvc` «service» (L0) | CD-26b | `app/services/clock.py` |
| `jobs : JobScheduling` | `JobScheduling` «interface» (`EnrollUnitOfWork.jobs`) | CD-18a | `app/repositories/` |
| `decisionLog : DecisionLog` | `DecisionLog` «interface» (`EnrollUnitOfWork.decisionLog`) | CD-12a | `app/repositories/` |
| `notifySvc : NotifySvc` | `NotifySvc` «service» (L0) | CD-22 | `app/services/notify/service.py` |
| `publisher : EventPublisher` | `EventPublisher` «interface» | CD-25c | `app/services/ports/events.py` |
| `uow : UnitOfWork` *(ephemeral, login)* | `UnitOfWork` «interface», the login transaction of SEQ-08 ①, seen as `IdentityUnitOfWork`; EnrollSvc's handler joins it (I-55) | CD-25c, CD-26b | `app/repositories/uow.py` |

Operations used: `AuthRouter.login`; `IdentitySvc.login`; `UnitOfWork.commit`; `DomainEventDispatcher.dispatch`; `EventHandler.handle`; `EnrollSvc.recordActivity` / `resume` (self-call, drawn in ③); `EnrollmentRepository.activeForLearner` / `getForUpdate` / `save`; `ClockSvc.businessNow` / `pausedBusinessDays` / `toWall` / `nextShiftStart` / `dueAfter`; `JobScheduling.suspendedFor` / `ensurePending`; `DecisionLog.append`; `NotifySvc.notify`; `EventPublisher.publish`. Self-calls: `Enrollment.openPause` (in a label) / `resume` / `recordActivity`, `Job.resume`, `Job.schedule`. Not SDD_04 operations: `open()` / `close()`, the HTTP request and status code.

**Walkthrough**

- **Steps 1–4 (login, ①):** the login runs as in SEQ-08 ① in its own Unit of Work.
- **Steps 5–12 (UserLoggedIn):** at commit the dispatcher calls EnrollSvc's `UserLoggedIn` handler in the same transaction. It reads the learner's enrollments and resumes each Paused one (③). A login alone is not a meaningful action, but it does resume (I-10). `EnrollmentResumed` has no handler.
- **Steps 13–18:** after commit `enrollment.resumed` is published; the Unit of Work is closed (X); the login response is SEQ-08's and the dashboard shows the enrollment Active with the "Simulation resumed" notification.
- **Steps 19–28 (open session, ②):** the first meaningful action in a tab that stayed open (UI-59: "activity resumes timers") reaches `recordActivity` inside the action's own transaction, with the enrollment already locked first (F-4). A Paused enrollment is resumed (③) before the activity is recorded; the action and the resume then commit together, so no action is ever stored against a paused clock.
- **Steps 29–30 (③, idempotency):** the enrollment row is locked (rank 40). If it is no longer Paused (two tabs, a double login), nothing changes.
- **Steps 31–38 (close the pause):** N is the business time the shift calendar would have counted between the pause start and now (IANA rules, FR-64). `Enrollment.resume(now, N)` closes the interval and appends the status change with N (Paused → Active). The clock runs again; `recordActivity(B(now))` restarts the inactivity counter.
- **Steps 39–45 (restore jobs):** the suspended jobs are loaded and locked in ascending id order (F-7). **Business-offset jobs** (peer progress, review rounds, deadline checks, nudges, event fires, hold releases) keep their `businessDue` and get a new wall-clock `dueAt` from it, so every remaining duration is exactly what it was. **Shift-anchored jobs** (queued-reply release, standup prompt «S») are due at the next shift start. `Job.resume(dueAt)` moves each to pending; they are written at commit (Identity Map, I-70). Soft deadlines and event windows need no update: their displayed dates move by N business days because the clock excluded the pause (FR-69).
- **Steps 46–49 (inactivity):** the next `inactivity_check` is ensured 24 business hours ahead; without it the learner could be paused again at once.
- **Steps 50–53 (context and notice):** a `learner_returned` Decision Log entry tells the agents the learner was away, so the PM does not treat the shifted deadlines as late (FR-56); the learner is notified how far the deadlines moved (FR-105). After the caller's commit, open tabs drop the pause banner and show the shifted deadlines (UI-09, UI-59).

**Design notes**

- **Resuming off shift.** Resume works the same outside the shift: the clock does not advance until the next shift start, and shift-bound agents stay Offline until then (UI-39).
- **Overdue tickets.** Tickets already Overdue before the pause stay Overdue; only deadlines still in the future move.
- **Jobs that fired while Paused** were suspended by their handlers (SEQ-01) and are restored here like the others.
- **Lock order:** login: (family insert) → 40 → 100 ascending (CD-26 §2.7 row 6 / 33); open session: the caller's set with 40 first (F-4), resume's job locks at 100 last.

**Traceability**

| Element | Requirements | ADRs / design |
|---|---|---|
| Resume on next login | FR-69, UC-40, SDD_02 R-03 | ADR-004, index §3.2 `UserLoggedIn` |
| Resume on activity in an open session | UI-59 | I-10, CD-26c `recordActivity` |
| Remaining durations preserved, deadlines shifted | FR-28, FR-64, FR-69 | ADR-023, ADR-028, CD-26b `pausedBusinessDays` |
| Jobs restored to pending | FR-68, NFR-08 | ADR-012, ADR-023, CD-18a `suspendedFor` |
| Agent context, notification | FR-56, FR-105 | ADR-011, CD-22 |
| Status bar and banner | UI-09, UI-59 | ADR-020 |
| Classes and lock order | — | ADR-031 – ADR-033 (CD-12a, CD-18a, CD-22, CD-25c, CD-26b/c, CD-28a) |

---

### SEQ-40: Operational Event Lifecycle — Injection, Disruption Handling & Adaptability Capture

**Scope:** one pre-authored event from scheduling to resolution (absorbs former SEQ-41): the randomized firing time, the fire-time guards, the atomic application including the patch to `main`, the Decision Log entry, the Incident ticket, the #general announcement, the capture of the MT-5 inputs (Ack, Action, Comms) and the resolution (Resolve).

> **rev. 2 (2026-11-20, UML 2.5 refactor; for team review):** the event engine is drawn with its CD-19 classes: `EventScheduler` (①), `EventEffectFactory` / `EventEffect` / `EffectPlan` and `FireGuards` with its five `EventGuard`s (②), `SignalMatcher` and `EventInstance.record` (④), `EventInstance.resolve` (⑤); the workers are `EventFireHandler` and `IncidentAnnouncementHandler` (CD-18b); the effects run through `KanbanSvc.applyEventEffects` and SnapshotSvc (L4 → L3). **Changed from rev. 1:** (1) the effect plan is computed purely and the target tickets are locked **before** the codebase (40 → 60 → 80 → 88), which removes the real deadlock F-3 between a scope adjustment and a QA merge (CD-26 §2.7 row 35); (2) scheduling is EventSvc's `SprintStarted` handler, because KanbanSvc (L3) may not call EventSvc (L4) (**I-72**); (3) the patch to `main` is `SnapshotSvc.applyEventPatch`, which overlays the version's authored patch blobs on the current head under the codebase lock; rev. 1's S3 write before the transaction is dropped because the authored files are already immutable content-addressed blobs of the pinned version, as `main` r0 references the starter blobs (SEQ-13) (**I-73**); (4) `revalidate_open_prs` is ensured by ReviewSvc's `MainAdvanced` handler (I-34), not inserted by EventSvc; metric recomputation and the sprint gate check after resolution are ensured by MetricsSvc's `EventResolved` and KanbanSvc's `TicketDone` handlers (index §3.2); (5) the announcement fallback is posted by EventSvc through `ChatSvc.postSystemCard`, told by the handler whether the PM's card was posted (**I-74**); (6) the announcement job re-checks the shift at run time like SEQ-27 / SEQ-34. Behaviour unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor learner as Learner
    participant web as web : WebApp
    participant kanbanRouter as kanbanRouter : KanbanRouter
    participant fireHandler as fireHandler : EventFireHandler
    participant announceHandler as announceHandler : IncidentAnnouncementHandler
    participant dispatcher as dispatcher : DomainEventDispatcher
    participant eventSvc as eventSvc : EventSvc
    participant catalog as catalog : ContentCatalog
    participant random as random : SecureRandom
    participant board as board : BoardQuery
    participant events as events : EventInstanceRepository
    participant clockSvc as clockSvc : ClockSvc
    participant kanbanSvc as kanbanSvc : KanbanSvc
    participant snapshotSvc as snapshotSvc : SnapshotSvc
    participant decisionLog as decisionLog : DecisionLog
    participant jobs as jobs : JobScheduling
    participant notifySvc as notifySvc : NotifySvc
    participant orch as orch : AgentOrchestrator
    participant chatSvc as chatSvc : ChatSvc
    participant jobUow as jobUow : UnitOfWork
    participant publisher as publisher : EventPublisher

    Note over learner,publisher: ① Schedule · Sprint N + 1 ≥ 2 starts in the sprint_gate_check job (ref SEQ-43) · KanbanSvc raises SprintStarted · dispatched in that job's Unit of Work (I-72)
    activate dispatcher
    dispatcher->>+eventSvc: handle(SprintStarted, uow) → scheduleEvents(enrollmentId, sprintId) (I-72)
    eventSvc->>+catalog: version(versionId)
    catalog-->>-eventSvc: pinned SimulationVersion · the sprint template's EventTemplates (ADR-018)
    eventSvc->>+random: seed()
    random-->>-eventSvc: int
    eventSvc->>+clockSvc: businessNow(enrollmentId)
    clockSvc-->>-eventSvc: BusinessInstant · sprint start
    eventSvc->>eventSvc: EventScheduler.plan(templates, sprintStart, seed)
    Note over eventSvc: at most 2, never Sprint 1 · businessDue random inside each BusinessWindow<br/>ResolvedExpectedAction copied (FR-71, FR-72)
    loop each planned EventInstance
        eventSvc->>+events: add(event) · status scheduled
        events-->>-eventSvc: ok
        eventSvc->>+clockSvc: toWall(enrollmentId, event.businessDue)
        clockSvc-->>-eventSvc: WallInstant · business time exists only inside the shift
        eventSvc->>+jobs: add(Job.schedule(event_fire, business_offset, businessDue, dueAt))
        jobs-->>-eventSvc: ok
    end
    eventSvc-->>-dispatcher: done
    deactivate dispatcher

    Note over learner,publisher: ② Fire, guards and atomic application (FR-72, FR-74) · ref SEQ-01 · event_fire became due · a Paused enrollment suspended it (SEQ-37) · the job's Unit of Work
    fireHandler->>+eventSvc: fire(eventId)
    eventSvc->>+events: get(eventId)
    events-->>-eventSvc: EventInstance · read without a lock
    eventSvc->>+catalog: version(versionId)
    catalog-->>-eventSvc: the EventTemplate · EffectSpecs, authored patch, announcement text
    eventSvc->>+board: board(enrollmentId)
    board-->>-eventSvc: BoardView · ticket ids for the EffectContext
    eventSvc->>eventSvc: plan = merge of EventEffect.plan(spec, ctx) per EffectSpec
    Note over eventSvc: EventEffectFactory.forKind(spec.kind) · pure, before any lock (F-3)
    loop each ticket the plan changes · scope change, hold
        eventSvc->>+kanbanSvc: lockScope(ticketId)
        kanbanSvc-->>-eventSvc: LockSet · the ticket and the tickets it may also change (I-56)
    end
    eventSvc->>+jobUow: lock(Enrollment ∪ ticket scopes ∪ Codebase if plan.advancesMain() ∪ EventInstance) · 40 → 60 ascending → 80 → 88 (F-3)
    jobUow-->>-eventSvc: locked · one fire at a time per enrollment
    eventSvc->>+events: getForUpdate(eventId)
    events-->>-eventSvc: EventInstance · still scheduled or deferred, else no change (idempotent)
    eventSvc->>+clockSvc: businessNow(enrollmentId)
    clockSvc-->>-eventSvc: BusinessInstant B(now)
    eventSvc->>+clockSvc: shiftState(enrollmentId)
    clockSvc-->>-eventSvc: ShiftState
    eventSvc->>+events: firedInSprint(sprintId)
    events-->>-eventSvc: int
    eventSvc->>+events: openFor(enrollmentId)
    events-->>-eventSvc: EventInstance [0..1] · another fired, unresolved event
    eventSvc->>+board: board(enrollmentId)
    board-->>-eventSvc: BoardView · required stories still open, re-read under the lock
    eventSvc->>eventSvc: FireGuards.evaluate(event, GuardContext) · skip guards first, then defer guards (I-41)
    alt skip · window over, 2 events already fired this sprint, or every required story Done
        eventSvc->>eventSvc: event.skip(reason) · no MT-5 entry
        eventSvc->>+events: save(event)
        events-->>-eventSvc: ok · frozen
    else defer · learner off shift, or another event unresolved (I-11)
        eventSvc->>eventSvc: event.defer(until) · next shift start, or B(now) + 1 business h · still inside the window
        eventSvc->>+clockSvc: toWall(enrollmentId, until)
        clockSvc-->>-eventSvc: WallInstant
        eventSvc->>+events: save(event)
        events-->>-eventSvc: ok
        eventSvc->>+jobs: ensurePending(Job.schedule(event_fire, business_offset, until, dueAt))
        jobs-->>-eventSvc: Job · the running job completes
    else proceed · every guard passes
        opt plan.advancesMain() · Outage mock-service mode (FR-73), Breaking Schema Update, Teammate Handoff draft
            eventSvc->>+snapshotSvc: applyEventPatch(enrollmentId, plan.mainPatch, eventId) (I-73)
            snapshotSvc-->>-eventSvc: MainRevisionId M′ · head.manifest.overlay(authored patch blobs) · Codebase.advance(source = event_patch) · raises MainAdvanced
        end
        eventSvc->>+kanbanSvc: applyEventEffects(plan, eventId)
        kanbanSvc-->>-eventSvc: TicketId · scope changes (AC and hidden-suite versions), peer holds, Bug tickets · Incident ticket in To Do, the learner's (FR-75)
        eventSvc->>eventSvc: event.fire(B(now)) · status fired, firedB · at most one unresolved per enrollment
        eventSvc->>+events: save(event)
        events-->>-eventSvc: ok · raises EventFired
        eventSvc->>+decisionLog: append(event · effects · Incident ticket link) (FR-74)
        decisionLog-->>-eventSvc: ok
        eventSvc->>+jobs: add(Job.schedule(incident_announcement, immediate))
        jobs-->>-eventSvc: ok
        opt plan.holds · Upstream Dependency Delay, Teammate Handoff
            eventSvc->>+clockSvc: dueAfter(enrollmentId, authored release delay)
            clockSvc-->>-eventSvc: DueTime
            eventSvc->>+jobs: add(Job.schedule(event_hold_release, business_offset, DueTime))
            jobs-->>-eventSvc: ok
        end
        eventSvc->>+notifySvc: notify(learnerId, incident, eventType, enrollmentId)
        notifySvc-->>-eventSvc: NotificationId (FR-105)
    end
    eventSvc-->>-fireHandler: FireOutcome · fired, deferred or skipped
    fireHandler->>+jobUow: commit() · after job.complete(leaseToken, now) (ref SEQ-01)
    jobUow->>+dispatcher: dispatch([MainAdvanced, EventFired], uow)
    dispatcher-->>-jobUow: MainAdvanced → ReviewSvc ensures one pending revalidate_open_prs (I-34) · EventFired has no handler
    jobUow-)publisher: publish(event.fired, card.created, main.advanced → enrollment:{id}) · post-commit
    jobUow-->>-fireHandler: committed | LeaseLost → rollback · nothing of the event applies

    Note over learner,publisher: ③ Announce (FR-75) · ref SEQ-01 · incident_announcement due now · the PM is shift-bound (ADR-017)
    announceHandler->>+clockSvc: shiftState(enrollmentId)
    clockSvc-->>-announceHandler: ShiftState
    alt off shift · the shift ended after the event fired
        Note over announceHandler: job.suspend() → job.resume(dueAt = next shift start), as SEQ-27 (I-66) · the MT-5 timers start when the card is posted
    else on shift
        announceHandler->>+orch: runTurn(TurnTrigger(scheduled, PM, incident_announcement, authored brief))
        Note over orch: ref SEQ-03 · tool post_announcement → ChatSvc · incident card in #35;general linked to the Incident ticket (UI-43) · the tool joins jobUow (I-55)
        orch-->>-announceHandler: TurnResult · card posted, or no valid tool call (both providers down, or invalid after the repair retry)
        announceHandler->>+eventSvc: markAnnounced(eventId, cardPosted) (I-74)
        eventSvc->>+events: getForUpdate(eventId) · rank 88
        events-->>-eventSvc: EventInstance
        opt cardPosted = false
            eventSvc->>+chatSvc: postSystemCard(#35;general, the event's authored announcement card)
            chatSvc-->>-eventSvc: MessageId · the announcement never depends on the LLM
        end
        eventSvc->>+clockSvc: businessNow(enrollmentId)
        clockSvc-->>-eventSvc: BusinessInstant B(now)
        eventSvc->>eventSvc: event.markAnnounced(B(now)) · start of the Ack and Resolve timers (MT-5)
        eventSvc->>+events: save(event)
        events-->>-eventSvc: ok
        eventSvc-->>-announceHandler: done
    end
    announceHandler->>+jobUow: commit() · after job.complete or job.resume (ref SEQ-01)
    jobUow-)publisher: publish(message.created → enrollment:{id}) · post-commit
    jobUow-->>-announceHandler: committed

    Note over learner,publisher: ④ Capture the learner's response (FR-77, I-40) · example: the learner pulls the Incident ticket (T2)
    learner->>+web: drag the Incident card to In Progress
    web->>+kanbanRouter: moveTicket(ticketId, body) · POST /api/tickets/{id}/move + X-CSRF-Token [HTTPS]
    kanbanRouter->>+kanbanSvc: moveTicket(Actor.learner(claims.userId), ticketId, in_progress)
    create participant uow as uow : UnitOfWork
    kanbanSvc--)uow: «create» open()
    Note over kanbanSvc: ref SEQ-16 · ownership, LockSet 40 → 60 → 82, T2 guards, working copy, learner activity · raises TicketMoved
    kanbanSvc->>+uow: commit()
    uow->>+dispatcher: dispatch([TicketMoved], uow)
    dispatcher->>+eventSvc: handle(TicketMoved, uow) → recordSignal(enrollmentId, LearnerAction(pull, ticketId, B(now)))
    eventSvc->>+events: openFor(enrollmentId)
    events-->>-eventSvc: EventInstance [0..1] · none → no signal
    opt an event is fired and unresolved
        eventSvc->>+events: getForUpdate(eventId) · rank 88, after the caller's 40 → 60 → 82
        events-->>-eventSvc: EventInstance
        eventSvc->>eventSvc: SignalMatcher.match(action, signal rules, event) · event.record(kind, action)
        Note over eventSvc: first related action → Ack · authored expected action → Action<br/>message in the incident channel or thread → Comms
        eventSvc->>+events: save(event)
        events-->>-eventSvc: ok · EventSignals appended with business time (append-only)
    end
    eventSvc-->>-dispatcher: done
    dispatcher-->>-uow: no further events
    uow-->>-kanbanSvc: committed
    destroy uow
    kanbanSvc-xuow: «destroy» close()
    kanbanSvc-->>-kanbanRouter: TicketActivity
    kanbanRouter-->>-web: 200
    web-->>-learner: card In Progress
    Note over learner,publisher: same handler for TicketBlocked (flag Blocked, SEQ-17) and LearnerMessagePosted (#35;general or the incident thread before resolution → Comms, SEQ-32)<br/>read-only actions (opening the Incident ticket) reach recordSignal from the API (I-40)

    Note over learner,publisher: ⑤ Resolve · the Incident ticket passes QA and reaches Done (FR-76) · TicketDone dispatched in the qa_run job's transaction (ref SEQ-30 ③)
    activate dispatcher
    dispatcher->>+eventSvc: handle(TicketDone(incident ticket), uow)
    eventSvc->>+events: openFor(enrollmentId)
    events-->>-eventSvc: EventInstance · its Incident ticket is the Done ticket
    eventSvc->>+events: getForUpdate(eventId) · rank 88, after SEQ-30's 60 → 70 → 80 → 82 → 84
    events-->>-eventSvc: EventInstance
    eventSvc->>+clockSvc: businessNow(enrollmentId)
    clockSvc-->>-eventSvc: BusinessInstant B(now)
    eventSvc->>eventSvc: event.resolve(B(now)) · resolvedB · signals frozen (FR-77) · raises EventResolved
    eventSvc->>+events: save(event)
    events-->>-eventSvc: ok · frozen
    eventSvc-->>-dispatcher: done · next round: EventResolved → MetricsSvc appends the MT-5 input and ensures one metric_recompute (ADR-029)
    deactivate dispatcher
    Note over learner,publisher: KanbanSvc's own TicketDone handler ensures sprint_gate_check (ref SEQ-43) · the next authored event may now fire (FR-72)<br/>event_hold_release: EventHoldReleaseHandler → EventSvc.releaseHold(eventId) → KanbanSvc.releaseHold(eventId) · held peer tickets resume (ref SEQ-19) · 60 → 100
```

**Participant mapping (D-12)**

| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `Learner` (actor) | Learner (human actor, SDD_02) | — | — |
| `web : WebApp` | *external*: Next.js web application | — | `frontend/` |
| `kanbanRouter : KanbanRouter` | `KanbanRouter` «boundary» | CD-28b | `app/api/routers/kanban.py` |
| `fireHandler : EventFireHandler` | `EventFireHandler` (`JobHandler`, row `event_fire`) | CD-18b | `app/workers/handlers/` |
| `announceHandler : IncidentAnnouncementHandler` | `IncidentAnnouncementHandler` (`JobHandler`, row `incident_announcement`) | CD-18b | `app/workers/handlers/` |
| `dispatcher : DomainEventDispatcher` | `DomainEventDispatcher` «service» | CD-25c | `app/services/events/dispatcher.py` |
| `eventSvc : EventSvc` | `EventSvc` «service» (L4); also the registered `SprintStarted` (I-72), `TicketMoved`, `TicketBlocked`, `LearnerMessagePosted` and `TicketDone` handler | CD-26d | `app/services/events.py`, `app/services/handlers/events.py` |
| `catalog : ContentCatalog` | `ContentCatalog` «interface», read port of published versions | CD-11a | `app/repositories/` |
| `random : SecureRandom` | `SecureRandom` «interface» (realized by `OsSecureRandom`) | CD-25b | `app/services/ports/random.py` |
| `board : BoardQuery` | `BoardQuery` «interface», read port | CD-13a | `app/repositories/queries.py` |
| `events : EventInstanceRepository` | `EventInstanceRepository` «interface» (`EventUnitOfWork.events`) | CD-19a | `app/repositories/` |
| `clockSvc : ClockSvc` | `ClockSvc` «service» (L0) | CD-26b | `app/services/clock.py` |
| `kanbanSvc : KanbanSvc` | `KanbanSvc` «service» (L3) | CD-26c | `app/services/kanban.py` |
| `snapshotSvc : SnapshotSvc` | `SnapshotSvc` «service» (L3); `applyEventPatch` added by I-73 | CD-26c | `app/services/snapshot.py` |
| `decisionLog : DecisionLog` | `DecisionLog` «interface» (`EventUnitOfWork.decisionLog`) | CD-12a | `app/repositories/` |
| `jobs : JobScheduling` | `JobScheduling` «interface» (`EventUnitOfWork.jobs`) | CD-18a | `app/repositories/` |
| `notifySvc : NotifySvc` | `NotifySvc` «service» (L0) | CD-22 | `app/services/notify/service.py` |
| `orch : AgentOrchestrator` | `AgentOrchestrator` «service · facade» (Project Manager turn) | CD-17b | `app/agents/orchestrator.py` |
| `chatSvc : ChatSvc` | `ChatSvc` «service» (L3) | CD-26c | `app/services/chat.py` |
| `jobUow : UnitOfWork` | `UnitOfWork` «interface», the running job's transaction (SEQ-01), seen as `EventUnitOfWork` | CD-25c, CD-26d | `app/repositories/uow.py` |
| `publisher : EventPublisher` | `EventPublisher` «interface» | CD-25c | `app/services/ports/events.py` |
| `uow : UnitOfWork` *(ephemeral, ticket move)* | `UnitOfWork` «interface», KanbanSvc's transaction of SEQ-16, seen as `KanbanUnitOfWork`; EventSvc's handler joins it (I-55) | CD-25c, CD-26c | `app/repositories/uow.py` |

Operations used: `EventSvc.scheduleEvents` (from the `SprintStarted` handler, I-72) / `fire` / `markAnnounced` (I-74) / `recordSignal` (from the `TicketMoved` handler) / `releaseHold` (in a note); `EventHandler.handle`; `ContentCatalog.version`; `SecureRandom.seed`; `BoardQuery.board`; `EventInstanceRepository.get` / `getForUpdate` / `add` / `save` / `firedInSprint` / `openFor`; `ClockSvc.businessNow` / `toWall` / `shiftState` / `dueAfter`; `KanbanSvc.lockScope` / `applyEventEffects` / `moveTicket` / `releaseHold` (in a note); `SnapshotSvc.applyEventPatch` (I-73); `DecisionLog.append`; `JobScheduling.add` / `ensurePending`; `NotifySvc.notify`; `AgentOrchestrator.runTurn`; `ChatSvc.postSystemCard`; `UnitOfWork.lock` / `commit`; `DomainEventDispatcher.dispatch`; `EventPublisher.publish`; `KanbanRouter.moveTicket`. Self-calls: `EventScheduler.plan`, `EventEffectFactory.forKind` + `EventEffect.plan` + `EffectPlan.merge`, `FireGuards.evaluate`, `EventInstance.skip` / `defer` / `fire` / `markAnnounced` / `record` / `resolve`, `SignalMatcher.match`, `Job.schedule`. Not SDD_04 operations: `open()` / `close()`, `TurnTrigger(…)` (value construction), the HTTP request and status code.

**Walkthrough**

- **Steps 1–15 (schedule, ①, I-72):** when Sprint N + 1 ≥ 2 starts in the `sprint_gate_check` job (SEQ-43), KanbanSvc raises `SprintStarted`; EventSvc handles it in the same transaction. It reads the sprint's authored event templates from the enrollment's pinned version (ADR-018), takes a seed and the sprint-start business instant, and `EventScheduler.plan` creates at most 2 instances, never in Sprint 1, each with a random `businessDue` inside its authored `BusinessWindow` and its expected action resolved to this enrollment's tickets (FR-71, FR-72, ADR-013). Each instance is added as `scheduled` with an `event_fire` job; business time exists only inside the shift, so the due time is always on shift.
- **Steps 16–23 (plan before locks, ②):** the fire job reads the event and its template without locks and builds the merged `EffectPlan` with the `EventEffect` strategies (pure, F-3).
- **Steps 24–29 (locks):** `KanbanSvc.lockScope` returns, for each ticket the plan changes, the ticket and the tickets it may also change (I-56). One `LockSet` is taken: enrollment 40 → tickets 60 ascending → codebase 80 (only when the plan patches `main`) → the event 88. The enrollment lock serializes every fire of the enrollment. The event is re-read under the lock; one that is no longer scheduled or deferred is left unchanged (idempotent).
- **Steps 30–40 (guards, FR-72, I-11, I-41):** `GuardContext` is built under the lock: `B(now)`, the shift state, the events fired this sprint, another unresolved event, the required stories still open. `FireGuards` checks the skip guards first (window, sprint limit, required stories), then the defer guards (shift, concurrent event).
- **Steps 41–43 (skip):** the event is frozen as `skipped` with its reason and no MT-5 entry.
- **Steps 44–50 (defer):** the event moves inside its window to the next shift start, or one business hour later when another event is unresolved; the next `event_fire` is ensured and the running job completes.
- **Steps 51–67 (apply, FR-74):** in one transaction: `applyEventPatch` advances `main` for an Outage (mock-service failure mode inside the sandbox, FR-73, SF-02), a Breaking Schema Update or a Teammate Handoff draft (I-73); `applyEventEffects` raises acceptance-criteria and hidden-suite versions (Scope Adjustment), holds peer tickets (Dependency Delay, SEQ-19), inserts Bug tickets (QA Bug Report) and always inserts the linked Incident ticket in To Do for the learner (FR-75); `event.fire(B(now))` records the fire (at most one unresolved event per enrollment); the Decision Log records the event, its effects and the Incident link; the `incident_announcement` job and, for holds, the `event_hold_release` job are inserted; the learner is notified (FR-105). Either everything applies or nothing does.
- **Steps 68–73 (commit):** the handler completes the job and commits. `MainAdvanced` makes ReviewSvc ensure one pending `revalidate_open_prs` (I-34), which re-validates open PRs and flags stale working copies (SEQ-31, FR-49). After commit `event.fired`, `card.created` and `main.advanced` are published.
- **Steps 74–91 (announce, ③, FR-75):** the PM is shift-bound; if the shift ended after the fire, the job is moved to the next shift start (as SEQ-27). Otherwise the PM's turn posts the incident card in #general with `post_announcement` (UI-43), joining the job's Unit of Work. `markAnnounced` locks the event (88); if the turn produced no valid card (LLM down or invalid after repair), EventSvc posts the event's authored announcement as a system card, so the announcement never depends on the LLM (I-74). `announcedB` starts the Ack and Resolve timers (MT-5).
- **Steps 92–112 (capture, ④, FR-77, I-40):** learner actions arrive through their normal flows. Example: pulling the Incident ticket (T2, SEQ-16). At its commit, `TicketMoved` reaches EventSvc, which looks for the open event, locks it (88, after the move's 40 → 60 → 82) and lets `SignalMatcher` classify the action with no LLM: the first related action → **Ack**, the authored expected action → **Action**, a message in #general or the incident thread before resolution → **Comms**. Each signal is appended with its business time. `TicketBlocked` (SEQ-17) and `LearnerMessagePosted` (SEQ-32) take the same path; read-only actions (opening the Incident ticket) are reported by the API through `recordSignal` (I-40).
- **Steps 113–123 (resolve, ⑤, FR-76):** when the Incident ticket passes QA and reaches Done in SEQ-30, EventSvc's `TicketDone` handler locks the event (88, after SEQ-30's 60 → 70 → 80 → 82 → 84), stores `resolvedB` in business time and freezes the signals. `EventResolved` makes MetricsSvc append the MT-5 input and ensure one `metric_recompute` (ADR-029, SEQ-44); KanbanSvc's own `TicketDone` handler ensures the sprint gate check (SEQ-43). The next authored event may now fire (no concurrent events, FR-72). Holds end with the `event_hold_release` job: `EventSvc.releaseHold` → `KanbanSvc.releaseHold`, and the held peer tickets resume (SEQ-19).

**Design notes**

- **Where MT-5 is computed.** EventSvc records only raw inputs (`announcedB`, signals, `resolvedB`); MetricsSvc computes the Ack, Action, Resolve and Comms scores from those immutable rows (I-12, ADR-014), so the formula lives in one place.
- **Events and open PRs.** A patch to `main` reaches open PRs only through SEQ-31. An approved PR with no overlap keeps its approval when rebased (ADR-026). A Scope Adjustment on a ticket in QA is tested against the raised hidden-suite version (SEQ-30, FR-74).
- **Pauses during an event.** All event jobs are suspended (SEQ-37) and MT-5 timings exclude paused periods, because they are business-time values.
- **Deadlock freedom (F-3).** Rev. 1 wrote `main` before the ticket effects; a scope adjustment on ticket T (`main` → T) against T's QA merge (T → PR → `main`) could deadlock. Locking the plan's tickets before the codebase makes every transaction monotone in ADR-033.
- **Lock order as acquired:** schedule: inside SEQ-43's set (inserts only, then jobs 100); fire: 40 → 60 → 80 → 88 → 100 (row 34 – 35); announce: (message insert) → 88 → 100 (row 36); signal: caller's set → 88 (row 37); resolve: inside SEQ-30's set → 88 → 100 (row 38); hold release: 60 → 100.

**Traceability**

| Element | Requirements | ADRs / design |
|---|---|---|
| Authored catalog, pinned version, scheduling at sprint start | FR-71 | ADR-013, ADR-018, I-72, CD-19a `EventScheduler` |
| Randomized window; guards: Active, on shift, not Sprint 1, ≤ 2, not concurrent, not after required stories Done | FR-72 | ADR-004, ADR-013, I-11, I-41, CD-19b |
| In-sandbox mock services via the `main` patch | FR-73, SF-02 | ADR-006, ADR-013, I-73 |
| Atomic effects, Decision Log, PR re-validation | FR-74, FR-49 | ADR-011, ADR-023, I-34, CD-19c |
| #general announcement, Incident ticket in To Do | FR-75, UI-43, FR-105 | ADR-010, ADR-017, I-74 |
| Incident must pass QA before sprint close | FR-76, FR-30 | SEQ-30, SEQ-43 |
| Adaptability inputs (Ack, Action, Resolve, Comms) | FR-77, App. B MT-5 | ADR-014, I-12, I-40 |
| Event jobs, idempotent, suspended on pause | FR-68, FR-69 | ADR-012, ADR-023, ADR-028 |
| Classes and lock order | — | ADR-031 – ADR-033, F-3 (CD-11a, CD-12a, CD-13a, CD-17b, CD-18, CD-19a – c, CD-22, CD-25b/c, CD-26b – d, CD-28b) |

---

## 9.4 Amendments Raised by Phase 7 (I-72 – I-74, for team confirmation)

As with I-57 – I-71, the amendments are stated here, in the SDD_04 index §11 and in CD-28 §6; the locked SDD_04b text is left as is.

| # | Amendment | Why | SDD_04 signature / text sync |
|---|---|---|---|
| I-72 | **Event scheduling on `SprintStarted`.** EventSvc registers a handler for `SprintStarted` (KanbanSvc, L3 → EventSvc, L4, an upward reaction through a same-UoW domain event); for sprint numbers ≥ 2 it calls `EventSvc.scheduleEvents(enrollmentId, sprintId)` in the sprint-gate transaction. | Rev. 1 and SEQ-43 rev. 1 drew the sprint gate asking EventSvc to schedule; KanbanSvc may not call EventSvc (ADR-032 rule 1), and the locked CD-13 §2.5 row says `SprintStarted` has no handler, so nothing called `scheduleEvents`. | Index §3.2 upward-event table (+1 row); CD-13 §2.5 `SprintStarted` row; CD-26 §2.5 EventSvc handlers + `SprintStarted`. No class or table change. |
| I-73 | **Event patch to `main`.** `SnapshotSvc.applyEventPatch(enrollmentId, patch: PatchRef, eventId) MainRevisionId`: under the codebase lock (80) it builds `head.manifest.overlay(patch files)` from the authored patch, whose files are immutable content-addressed blobs of the pinned version, then `Codebase.advance(source = event_patch)` (RepoLimits, `MainAdvanced`). No S3 write. | `advanceMain(enrollmentId, manifest, source)` needs the full manifest of the new head, which EventSvc cannot read (no Codebase read port in `EventUnitOfWork`, I-55); the overlay must use the head read under the lock. | CD-26c SnapshotSvc (+1 operation); CD-26d «call» label EventSvc → SnapshotSvc `advanceMain` → `applyEventPatch`; CD-19c table "Applied by" row `main_patch`. |
| I-74 | **Announcement fallback.** `EventSvc.markAnnounced(eventId, cardPosted: bool)`: when the PM's turn posted no valid incident card, EventSvc first posts the event's authored announcement through `ChatSvc.postSystemCard` (the existing CD-26d edge), then records `announcedB`. | Rev. 1 drew the worker posting the fallback card; the CD-18b handler calls only the orchestrator and EventSvc, and `markAnnounced(eventId)` could not know whether a card exists. | CD-26d `markAnnounced` signature (+1 parameter). |

## 9.5 Validation (Phase 7, rev. 2)

| Check | SEQ-37 | SEQ-38 | SEQ-40 |
|---|---|---|---|
| mermaid-cli 11.16.0 render | OK | OK | OK |
| Messages (`autonumber` steps, read from the rendered SVG) | 21 | 53 | 123 |
| D-10: activation bars, all at nesting level 0 | 9 / 9 | 24 / 24 | 57 / 57 |
| D-11: ephemerals with «create» and X (`fix_destroy.py`) | — (`jobUow` permanent) | 1 (`uow`, login) | 1 (`uow`, ticket move; `jobUow` permanent) |
| D-9: SDD_04 / CD-28 lifelines + external | 8 + 0 | 11 + 1 (+ 1 ephemeral) | 19 + 1 (+ 1 ephemeral) |
| Every operation exists in SDD_04, CD-28 or I-57 – I-74 | yes | yes | yes |
| `#` written as `#35;` in message text | — | — | yes |
| Lock order as acquired (ADR-033, CD-26 §2.7) | 40 → 100 | (insert) → 40 → 100 · caller's 40 … → 100 | 40 → 60 → 80 → 88 → 100 · (insert) → 88 → 100 · … 82 → 88 · … 84 → 88 → 100 · 60 → 100 |
