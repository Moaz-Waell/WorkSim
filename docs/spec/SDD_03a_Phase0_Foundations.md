# WorkSim — SDD §3: Detailed Sequence Diagrams — Phase 0: Foundations

> Part of `claude/SDD_03_Sequence_Diagrams.md` (index: scope, catalogue, conventions D-1 – D-12, design decisions, SRS impact). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-033 · SDD_04 (locked 2026-11-19). Every diagram is validated with mermaid-cli 11.16.0 and the D-10 activation check (all activation bars at nesting level 0).
> **Status (2026-11-20):** Phase 0 fully refactored to UML 2.5 notation (conventions D-8 – D-12, supervisor review). SEQ-02 rev. 3 approved and locked 2026-11-20; SEQ-01 rev. 2, SEQ-03 rev. 2 and SEQ-05 rev. 3 approved 2026-11-20

**Notation used in this part (index §2.2).** Lifelines are `instanceName : ClassName` with the SDD_04 class; lifelines outside WorkSim's code are marked _external_ in each mapping table. Permanent objects sit in the header row with a dashed lifeline and no X. Ephemeral objects (`uow : UnitOfWork` in SEQ-01, `ctr : EphemeralTestContainer` in SEQ-02, `ctx : TurnContext` in SEQ-03) appear at their `«create»` message and end with the UML destruction X. Every synchronous call opens one activation bar that its return closes; self-calls are plain arrows. `-)` is an asynchronous message; `critical` marks one database transaction; `Note … ref SEQ-nn` stands for an interaction use.

## 4. Phase 0 — Foundations

### SEQ-01: Durable Job Execution & Restart Replay

**Scope:** the generic life of every job row in the unified job table: timed actions and sandbox runs alike. Every Scheduler-initiated use case in SDD_02 runs through this sequence.

> **rev. 2 (2026-11-20, UML 2.5 refactor; under review):** lifelines are the CD-18 worker runtime, the `Job` aggregate and its `JobQueue` port; the Unit of Work is an ephemeral object created per job and destroyed after it (D-11). The retry after a handler error is drawn in a fresh Unit of Work (`getForUpdate` → `fail` → `save`), as CD-18b specifies; rev. 1 drew it as two SQL updates. Behaviour (ADR-021, ADR-023) is unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    participant runtime as runtime : WorkerRuntime
    participant reaper as reaper : LeaseReaper
    participant scheduler as scheduler : JobScheduler
    participant queue as queue : JobQueue
    participant dispatcher as dispatcher : SandboxDispatcher
    participant registry as registry : JobHandlerRegistry
    participant handler as handler : JobHandler
    participant job as job : Job
    participant publisher as publisher : EventPublisher

    Note over runtime,queue: Startup replay — WorkerRuntime.start() on worker start or restart

    runtime->>+reaper: reapOnStartup(now)
    reaper->>+queue: releaseExpiredLeases(now)
    Note over queue: running jobs past lease expiry → pending (ADR-023)
    queue-->>-reaper: releasedCount
    reaper-->>-runtime: releasedCount
    Note over runtime,queue: Overdue jobs are now ordinary pending rows with dueAt ≤ now.<br/>The first poll ticks pick them up, well within 60 s (NFR-08).

    loop every poll tick (pollInterval ≤ 1 s)
        runtime->>+scheduler: pollOnce(now)
        scheduler->>+queue: claimDue(now, limit, leaseFor = 120 s)
        Note over queue: one transaction · FOR UPDATE SKIP LOCKED · oldest dueAt first<br/>job.claim(lease) → running · attempts + 1<br/>sandbox kinds only while SandboxDispatcher.inFlight() < 10 (ADR-021)
        queue-->>-scheduler: jobs : list<Job>

        loop each claimed job (own asyncio task · one job drawn)
            alt job.kind ∈ visible_run · gate_run · qa_run
                scheduler->>+dispatcher: submit(job)
                dispatcher-->>-scheduler: accepted
                Note over dispatcher: ref SEQ-02 — the dispatcher runs SandboxRunHandler.execute()<br/>with the same template steps as the branch below
            else every other JobKind (25 kinds)
                scheduler->>+registry: handlerFor(job.kind)
                registry-->>-scheduler: handler : JobHandler
                create participant uow as uow : UnitOfWork
                scheduler--)uow: «create» open()
                scheduler->>+handler: execute(job, uow)
                handler->>handler: loadEnrollmentStatus(job.enrollmentId)

                alt enrollment Paused and suspendsWhenPaused()
                    handler->>+job: suspend()
                    job-->>-handler: suspended (remaining business time kept, ADR-028)
                else enrollment Withdrawn, or precondition no longer holds
                    handler->>+job: cancel(reason)
                    job-->>-handler: cancelled
                else normal execution
                    handler->>handler: handle(job, uow)
                    Note over handler: concrete handler calls its application service (CD-18b §2.4):<br/>domain writes, append-only records, follow-up jobs via JobScheduling.add()<br/>may run an agent turn (ref SEQ-03) · guards re-check state (idempotent)
                    handler->>+job: complete(leaseToken, now)
                    job-->>-handler: done
                end

                handler->>+uow: commit()
                uow->>+queue: save(job) — UPDATE … WHERE lease_token = mine
                queue-->>-uow: rowsUpdated
                alt rowsUpdated = 0 (lease lost to another executor)
                    Note over uow: LeaseLost → rollback: no domain write survives
                else committed
                    uow-)publisher: publish(IntegrationEvent → enrollment:{id})
                    Note over publisher: post-commit only, through PostCommitPublisher (ADR-020, CD-25c)
                end
                uow-->>-handler: committed | LeaseLost
                handler-->>-scheduler: outcome (or raised error)

                opt handler raised an error
                    Note over scheduler: the UnitOfWork rolled back · job.fail() runs in a fresh UnitOfWork
                    scheduler->>+queue: getForUpdate(job.id)
                    queue-->>-scheduler: job
                    scheduler->>+job: fail(error, RetryPolicy.forKind(job.kind), now)
                    job-->>-scheduler: pending, dueAt = now + 10 s × 2^(attempts − 1) ≤ 10 min | failed at maxAttempts
                    scheduler->>+queue: save(job)
                    queue-->>-scheduler: saved
                end

                destroy uow
                scheduler-xuow: «destroy» close()
            end
        end
        scheduler-->>-runtime: claimedCount
    end
```

**Participant mapping (D-12)**

| Lifeline                         | SDD_04 class                                                              | Home   | Layer / module                    |
| -------------------------------- | ------------------------------------------------------------------------- | ------ | --------------------------------- |
| `runtime : WorkerRuntime`        | `WorkerRuntime` «service»                                                 | CD-18b | `app/workers/runtime.py`          |
| `reaper : LeaseReaper`           | `LeaseReaper` «service»                                                   | CD-18b | `app/workers/reaper.py`           |
| `scheduler : JobScheduler`       | `JobScheduler` «service»                                                  | CD-18b | `app/workers/scheduler.py`        |
| `queue : JobQueue`               | `JobQueue` «interface» (realized by `SqlAlchemyJobRepository`)            | CD-18a | `app/repositories/`               |
| `dispatcher : SandboxDispatcher` | `SandboxDispatcher` «service»                                             | CD-18b | `app/workers/sandbox_dispatch.py` |
| `registry : JobHandlerRegistry`  | `JobHandlerRegistry` «service»                                            | CD-18b | `app/workers/registry.py`         |
| `handler : JobHandler`           | `JobHandler` «abstract» (one of the 25 non-sandbox subclasses at runtime) | CD-18b | `app/workers/handlers/`           |
| `job : Job`                      | `Job` «aggregate root»                                                    | CD-18a | `app/domain/scheduling/job.py`    |
| `publisher : EventPublisher`     | `EventPublisher` «interface» (realized by `RedisEventPublisher`)          | CD-25c | `app/services/ports/events.py`    |
| `uow : UnitOfWork` _(ephemeral)_ | `UnitOfWork` «interface» (realized by `SqlAlchemyUnitOfWork`)             | CD-25c | `app/repositories/uow.py`         |

Operations used: `LeaseReaper.reapOnStartup`, `JobQueue.releaseExpiredLeases` / `claimDue` / `getForUpdate` / `save`, `JobScheduler.pollOnce`, `SandboxDispatcher.submit`, `JobHandlerRegistry.handlerFor`, `JobHandler.execute` / `handle`, `Job.claim` (in a note) / `suspend` / `cancel` / `complete` / `fail`, `RetryPolicy.forKind`, `UnitOfWork.commit`, `EventPublisher.publish`. Not SDD_04 operations: `loadEnrollmentStatus` is the private first step of the `execute()` template (CD-18b); `open()` and `close()` are the Unit of Work's creation and disposal by `UnitOfWorkFactory` (CD-25c).

**Walkthrough**

- **Steps 1–4 (startup replay):** on start or restart, `WorkerRuntime` asks `LeaseReaper` to release every `running` job whose lease has expired, which covers jobs that were executing when the previous process died. Overdue `pending` jobs need no special handling: the first poll ticks pick them up, well inside the 60 s limit of NFR-08.
- **Steps 5–7 (claim):** each tick, `pollOnce` claims due jobs through `JobQueue.claimDue` in one transaction with `FOR UPDATE SKIP LOCKED`, so concurrent asyncio tasks or a second worker process never take the same row. Claiming gives each job a fresh 120 s lease and increments `attempts`. Sandbox kinds are claimed only while fewer than 10 containers run, which enforces NFR-05 and makes the FR-40 queue position an ordered count over the same table (ADR-021).
- **Steps 8–9 (sandbox kinds):** `visible_run`, `gate_run` and `qa_run` are handed to `SandboxDispatcher`, which runs `SandboxRunHandler.execute()` with the same template steps (ref SEQ-02).
- **Steps 10–14 (handler setup):** for every other kind, the registry returns the registered handler (no switch over `JobKind`, OCP), the scheduler opens a Unit of Work (`uow` is created here) and calls `execute(job, uow)`. The template first loads the enrollment status.
- **Steps 15–21 (decide):** a Paused enrollment suspends the job when the handler suspends on pause (FR-69; remaining business time is kept, ADR-028). A withdrawn enrollment or a precondition that no longer holds cancels it. Otherwise `handle()` runs the concrete handler's application-service call: domain writes, append-only records and follow-up jobs; guards re-check current state, so a repeated job changes nothing (FR-68). `job.complete(leaseToken, now)` marks it done.
- **Steps 22–26 (commit):** `commit()` saves the job conditionally on the lease token. If 0 rows match, another executor took the job over after a lease expiry: `LeaseLost`, and the whole transaction rolls back. Only after a successful commit are integration events published to Redis Pub/Sub (ADR-020); a lost publish loses nothing durable because clients resync (SEQ-05).
- **Steps 27–33 (failure path):** if the handler raised an error, its Unit of Work has rolled back; `job.fail()` runs in a fresh one and moves the job back to `pending` with backoff 10 s × 2^(attempts − 1), capped at 10 min, or to `failed` at `maxAttempts` (default 5, sandbox runs 3; ADR-023). Failed jobs appear on the admin dashboard (FR-99).
- **Steps 34–35 (close):** the Unit of Work is closed (destroyed, UML X) and `pollOnce` returns the number of claimed jobs.

**Design notes**

- External calls made inside a handler (LLM, Docker) happen before commit. A crash before commit repeats the call on retry but changes no state, because nothing was committed.
- Business-time due dates are computed by `ClockSvc` when a follow-up job is inserted (FR-64, ADR-028). The scheduler compares only the wall-clock `dueAt` with now.
- Each claimed job runs as its own asyncio task; the diagram draws one job of the batch.
- Lock order: the claim never waits (`SKIP LOCKED`); a handler transaction takes its domain `LockSet` first and the job (rank 100) last (ADR-033, CD-26 §2.7 rows 1–2).

**Traceability**

| Element                                                 | Requirements          | ADRs                                                |
| ------------------------------------------------------- | --------------------- | --------------------------------------------------- |
| Unified job table, idempotent execution, startup replay | FR-68, NFR-08         | ADR-012, ADR-021                                    |
| Sandbox concurrency cap, queue position                 | FR-40, NFR-04, NFR-05 | ADR-021                                             |
| Suspend on pause, business-time due dates               | FR-64, FR-69          | ADR-004, ADR-028                                    |
| Post-commit publish                                     | §2.4.5, SI-05, FR-63  | ADR-020                                             |
| Lease, retry, terminal failure                          | FR-99, NFR-22, NFR-26 | ADR-023                                             |
| Classes, ports, Unit of Work, lock order                | —                     | ADR-031, ADR-032, ADR-033 (CD-18a/b, CD-25c, CD-26) |

---

### SEQ-02: Sandbox Run Execution

**Scope:** one sandbox job, from claim to result. It is shared by visible runs (SEQ-23), review-gate runs (SEQ-26) and hidden-suite QA runs (SEQ-30).

> **rev. 3 (2026-11-20, UML 2.5 refactor after the supervisor's notation review; approved and locked):** lifelines are SDD_04 instances (`instanceName : ClassName`, D-9); every synchronous call has one activation bar and self-calls are plain arrows (D-10); the test container is created and destroyed with the UML X (D-11). Behaviour is unchanged from rev. 2 (ADR-024): the worker is now drawn as the job handler (Template Method, CD-18b) and the `SandboxRunner` port; the former "Owning Service" is the three service operations chosen by run kind; the post-commit publish goes through `UnitOfWork.commit()` (CD-25c). The timeout path is drawn as `wait()` returning `timedOut` followed by `kill()`, as the Docker API behaves. A separate CPU-limit branch (`SIGXCPU`) is shown; it maps to Time Limit Exceeded as before.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    participant dispatcher as dispatcher : SandboxDispatcher
    participant handler as handler : SandboxRunHandler
    participant uow as uow : UnitOfWork
    participant runs as runs : SandboxRunRepository
    participant objects as objects : ObjectStore
    participant builder as builder : RunSpecBuilder
    participant snapshotSvc as snapshotSvc : SnapshotSvc
    participant reviewSvc as reviewSvc : ReviewSvc
    participant publisher as publisher : EventPublisher
    participant runner as runner : SandboxRunner
    participant docker as docker : DockerEngine

    Note over dispatcher,handler: ref SEQ-01 — JobScheduler claimed a visible_run, gate_run or qa_run job<br/>and SandboxDispatcher admitted it (fewer than 10 containers in flight, ADR-021)

    dispatcher->>+handler: execute(job, uow)
    Note over handler: Template Method: execute() runs handle(job, uow), then job.complete(), then commit (CD-18b)
    handler->>+runs: getForUpdate(job.runId)
    runs-->>-handler: run : SandboxRun
    Note over handler: run.start(now) → status = running<br/>VisibleTestRun carries its frozen RunFiles (ADR-024)

    alt run.kind() = visible
        loop each BlobRef of the base main revision
            handler->>+objects: get(blobRef.objectKey())
            objects-->>-handler: bytes
        end
        Note over handler: frozen RunFiles laid over the base files → StagedFiles
    else run.kind() = gate or qa
        loop each BlobRef of the PR snapshot or merge candidate
            handler->>+objects: get(blobRef.objectKey())
            objects-->>-handler: bytes
        end
    end
    handler->>+objects: get(suite.objectKey())
    objects-->>-handler: suite bytes (visible suite, or hidden suite for qa)

    handler->>+builder: build(run, profile, files, suite, limits)
    builder-->>-handler: spec : RunSpec

    handler->>+runner: execute(spec)
    runner->>runner: stageFiles(spec.files, spec.suiteKey)

    critical Container lifecycle — remove() runs on every path (try/finally)
        runner->>+docker: createContainer(spec.image, stagingDir, spec.limits)
        create participant ctr as ctr : EphemeralTestContainer
        docker--)ctr: «create» network none · read-only rootfs · tmpfs /tmp 10 MB · 256 MB · pids 64 · cap-drop ALL
        docker-->>-runner: containerId

        runner->>+docker: start(containerId)
        docker-)+ctr: runEntrypoint(spec.testCommand)
        docker-->>-runner: started

        runner->>+docker: wait(containerId, timeout = 20 s)
        alt exited within limits
            ctr--)docker: exit(code) + stdout envelope (≤ 64 KB)
        else CPU ulimit 15 s hit
            ctr--)docker: exit(SIGXCPU)
        else memory limit hit
            docker-)ctr: OOM kill (cgroup memory.max)
        else PID limit hit
            ctr--)docker: exit(code) · pids.events max > 0
        else 20 s wall clock reached
            Note over docker,ctr: wait() returns timedOut — container still running
        end
        docker-->>-runner: waitResult(exitCode, oomKilled, timedOut)

        opt waitResult.timedOut
            runner->>+docker: kill(containerId)
            docker-)ctr: SIGKILL
            docker-->>-runner: killed
        end
        deactivate ctr

        runner->>+docker: logs(containerId, stdout)
        docker-->>-runner: envelope text (empty after a kill)
        runner->>+docker: stats(containerId)
        docker-->>-runner: memory.peak, duration, pids.events

        runner->>+docker: remove(containerId, force = true)
        destroy ctr
        docker-xctr: «destroy» delete container + cgroup
        docker-->>-runner: removed
    end
    runner->>runner: deleteStaging(stagingDir)
    runner->>runner: toEnvelope(waitResult, stats, stdout)
    Note over runner: status ∈ Passed · Failed · Time Limit Exceeded · Out of Memory · Process Limit
    runner-->>-handler: envelope : RunEnvelope

    critical Result transaction — one UnitOfWork, all-or-nothing
        alt run.kind() = visible
            handler->>+snapshotSvc: recordRun(runId, envelope)
            snapshotSvc->>+runs: save(run)
            runs-->>-snapshotSvc: saved
            snapshotSvc-->>-handler: recorded
        else run.kind() = gate
            handler->>+reviewSvc: recordGate(runId, envelope)
            reviewSvc->>+runs: save(run)
            runs-->>-reviewSvc: saved
            reviewSvc-->>-handler: recorded
        else run.kind() = qa
            handler->>+reviewSvc: recordQa(runId, envelope)
            Note over reviewSvc: HiddenResultRedactor.redact() before the results are stored (I-37)
            reviewSvc->>+runs: save(run)
            runs-->>-reviewSvc: saved
            reviewSvc-->>-handler: recorded
        end
        Note over handler: job.complete(leaseToken) — ref SEQ-01
        handler->>+uow: commit()
        uow-)publisher: publish(test_run.completed → enrollment:{id})
        uow-->>-handler: committed
    end
    handler-->>-dispatcher: done

    opt infrastructure error: Docker API, S3 or staging
        Note over handler,docker: No test_run result is recorded. The container is still removed (critical above),<br/>the UnitOfWork rolls back, and SEQ-01 retries the job with backoff (ADR-023).
    end
```

**Participant mapping (D-12)**

| Lifeline                                     | SDD_04 class                                                     | Home   | Layer / module                               |
| -------------------------------------------- | ---------------------------------------------------------------- | ------ | -------------------------------------------- |
| `dispatcher : SandboxDispatcher`             | `SandboxDispatcher` «service»                                    | CD-18b | `app/workers/sandbox_dispatch.py`            |
| `handler : SandboxRunHandler`                | `SandboxRunHandler` (subclass of `JobHandler`)                   | CD-18b | `app/workers/handlers/`                      |
| `uow : UnitOfWork`                           | `UnitOfWork` «interface» (realized by `SqlAlchemyUnitOfWork`)    | CD-25c | `app/repositories/uow.py`                    |
| `runs : SandboxRunRepository`                | `SandboxRunRepository` «interface»                               | CD-15a | `app/repositories/`                          |
| `objects : ObjectStore`                      | `ObjectStore` «interface» (realized by `S3ObjectStore`)          | CD-25a | `app/services/ports/object_store.py`         |
| `builder : RunSpecBuilder`                   | `RunSpecBuilder` «factory»                                       | CD-15b | `app/domain/sandbox/spec.py`                 |
| `snapshotSvc : SnapshotSvc`                  | `SnapshotSvc` «service» (L3)                                     | CD-26c | `app/services/snapshot.py`                   |
| `reviewSvc : ReviewSvc`                      | `ReviewSvc` «service» (L4)                                       | CD-26d | `app/services/review.py`                     |
| `publisher : EventPublisher`                 | `EventPublisher` «interface» (realized by `RedisEventPublisher`) | CD-25c | `app/services/ports/events.py`               |
| `runner : SandboxRunner`                     | `SandboxRunner` «interface» (realized by `DockerSandboxRunner`)  | CD-15b | `app/services/ports/sandbox_runner.py`       |
| `docker : DockerEngine`                      | _external_ runtime (not a WorkSim class)                         | —      | Docker Engine API (Unix socket)              |
| `ctr : EphemeralTestContainer` _(ephemeral)_ | _external_ runtime (not a WorkSim class)                         | —      | OCI container, `fe-node` / `be-python` image |

Operations used: `JobHandler.execute`, `SandboxRunRepository.getForUpdate` / `save`, `ObjectStore.get`, `BlobRef.objectKey`, `RunSpecBuilder.build`, `SandboxRunner.execute`, `SnapshotSvc.recordRun`, `ReviewSvc.recordGate` / `recordQa`, `UnitOfWork.commit`, `EventPublisher.publish`, `SandboxRun.start` / `kind` (in notes), `HiddenResultRedactor.redact` (in a note). The Docker messages (`createContainer`, `start`, `wait`, `kill`, `logs`, `stats`, `remove`) are Docker Engine API calls made by the `DockerSandboxRunner` adapter; `stageFiles`, `deleteStaging` and `toEnvelope` are its private steps.

**Walkthrough**

- **Steps 1–11 (prepare):** `SandboxDispatcher` hands the claimed job to `SandboxRunHandler.execute()` (ref SEQ-01). The handler locks the run, which starts it. A visible run's frozen `RunFile`s are laid over the base `main` revision's blobs (ADR-024); gate and QA runs read the immutable PR snapshot or merge candidate. The suite pinned to the enrollment's content version is read (FR-101), and `RunSpecBuilder` produces the immutable `RunSpec` with the track image and `ResourceLimits`.
- **Steps 12–16 (stage and create):** the runner stages files on the runner host, because the container gets them only through a read-only mount. `createContainer` applies every SF-01 – SF-04 and NFR-14 limit at creation time, so the container never exists without them; `ctr` appears at its creation message (step 15). Only the worker holds the Docker socket (SDD_01 §2.6).
- **Steps 17–28 (run and outcome):** `ctr` is active from `runEntrypoint` until it stops. `wait(timeout = 20 s)` returns on a normal exit, a CPU-limit exit (`SIGXCPU`), an OOM kill or a PID-limit exit; on the wall-clock deadline it returns `timedOut` and the runner kills the container (steps 26–28). Mock third-party services run inside the container (FR-73), which keeps `--network none` intact.
- **Steps 29–35 (collect and destroy):** output and cgroup statistics (peak memory, duration, `pids.events`) are read, then `remove(force = true)` destroys `ctr` (step 34, UML X). The removal sits in the `critical` block, so it runs on every path (§1.7.2 ephemeral sandboxes).
- **Steps 36–38 (envelope):** the staging directory is deleted and `toEnvelope` maps the outcome to a terminal status of FR-41: Passed, Failed, Time Limit Exceeded, Out of Memory or Process Limit.
- **Steps 39–53 (record):** in one Unit of Work the owning service records the result: `SnapshotSvc.recordRun` for visible runs (enables or blocks Submit PR), `ReviewSvc.recordGate` for gate runs and `ReviewSvc.recordQa` for QA runs, which redacts hidden-suite results before storing them (I-37, FR-48). `job.complete(leaseToken)` and the commit follow (ref SEQ-01); only after commit is `test_run.completed` published (ADR-020). For QA runs the event carries failing test names and categories only (NFR-22).
- **Step 54 and the `opt` (errors):** on a Docker API, S3 or staging error no result is recorded, the container is still removed, the Unit of Work rolls back and SEQ-01 retries the job with backoff (ADR-023).

**Design notes**

- **Result envelope:** the image entrypoint runs the suite with a JSON reporter writing to `/tmp`, captures learner output there, then prints one envelope on stdout: per-test results plus learner output truncated at 64 KB. This keeps structured results separate from untrusted output, and fits SF-03 (read-only rootfs, writable 10 MB `/tmp` only). The envelope format is fixed when the images are built.
- **Staging directory:** the worker container and the Docker host share one staging volume, so bind-mount paths resolve on the host. The directory is deleted after each run.
- **Lock order:** the result transaction locks the run (rank 84) and, for visible runs, the working copy (82) through the CD-26 `LockSet`, in ascending order (ADR-033, CD-26 §2.7 row 3).

**Traceability**

| Element                                       | Requirements                         | ADRs                                                    |
| --------------------------------------------- | ------------------------------------ | ------------------------------------------------------- |
| Track images and toolchains                   | FR-35, DEP-2                         | ADR-006                                                 |
| Limits, isolation, hardening                  | SF-01 – SF-04, NFR-09, NFR-14, SI-03 | ADR-006                                                 |
| Terminal statuses, 64 KB cap                  | FR-41, UI-35                         | —                                                       |
| In-sandbox mock services                      | FR-73                                | ADR-013                                                 |
| Immutable results                             | FR-50, NFR-19                        | ADR-005                                                 |
| Code source per run kind                      | FR-39, FR-44, FR-48                  | ADR-024                                                 |
| Hidden-test confidentiality                   | FR-48, NFR-22, UI-48                 | ADR-009                                                 |
| Run as a job row, ≤ 10 parallel               | FR-68, NFR-05                        | ADR-021                                                 |
| Observability (status, duration, peak memory) | NFR-26                               | —                                                       |
| Classes and ports                             | —                                    | ADR-031, ADR-032, ADR-033 (CD-15, CD-18b, CD-25, CD-26) |

---

### SEQ-03: Agent Turn Pipeline

**Scope:** one agent turn, live (learner message through the WebSocket gateway) or scheduled (a job in the worker). Every agent-supported diagram refers to it. Persona-specific steps (Mentor guardrail, review verdict rules) live in their own diagrams.

> **rev. 2 (2026-11-20, UML 2.5 refactor; under review):** the former `box` of pipeline stages is drawn as the CD-17b classes: the `AgentOrchestrator` facade calls each `TurnStage` (`MessageRouter`, `ContextBuilder`, `LlmCallStage`, `OutputValidator`, `MentorGuardrail`, `ToolPermissionEnforcer`) with `process(ctx)`. The transient `TurnContext` is an ephemeral object created at the start and destroyed at the end of the turn (D-11). A stage ends the chain early with `ctx.stop(result)`; the orchestrator then persists the short-circuit result through `ChatSvc`. The quota check is drawn as `AdminSvc.checkQuota` (I-48) and persistence as `ChatSvc.persistTurn` (I-42), as locked in SDD_04. The rev. 1 `break` fragment is replaced by an `alt` on the stopped context. Behaviour is unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    participant caller as caller : JobHandler
    participant orch as orch : AgentOrchestrator
    participant router as router : MessageRouter
    participant adminSvc as adminSvc : AdminSvc
    participant builder as builder : ContextBuilder
    participant llmStage as llmStage : LlmCallStage
    participant llm as llm : LLMProvider
    participant gemini as gemini : GeminiAPI
    participant groq as groq : GroqAPI
    participant validator as validator : OutputValidator
    participant guardrail as guardrail : MentorGuardrail
    participant enforcer as enforcer : ToolPermissionEnforcer
    participant tool as tool : AgentTool
    participant chatSvc as chatSvc : ChatSvc

    Note over caller,orch: Scheduled turn drawn (review start, nudge, sprint planning, queued-reply release).<br/>A live turn is the same call from the WebSocket gateway (ref SEQ-32).

    caller->>+orch: runTurn(trigger)
    create participant ctx as ctx : TurnContext
    orch--)ctx: «create» TurnContext(trigger)

    orch->>+router: process(ctx)
    router->>router: resolve agent: first @mention naming a roster agent, else channel default owner (FR-55, I-5)
    router->>+adminSvc: checkQuota(userId, role, today)
    adminSvc-->>-router: QuotaDecision (main allowance · Mentor reserve, NFR-20)
    alt shift-bound agent off shift (live trigger, ClockSvc.shiftState)
        router->>+ctx: stop(queued, releaseAt = next shift start)
        ctx-->>-router: stopped
    else daily budget exhausted and not covered by the Mentor reserve
        router->>+ctx: stop(canned)
        ctx-->>-router: stopped
    else agent available
        router->>+ctx: setAgent(member)
        ctx-->>-router: routed
    end
    router-->>-orch: done

    alt ctx stopped · queued
        orch->>+chatSvc: markQueued(messageId, memberId)
        chatSvc-->>-orch: queued · one pending release_queued job (ref SEQ-34)
    else ctx stopped · canned
        orch->>+chatSvc: persistTurn(canned in-character "out of office" message)
        chatSvc-->>-orch: messageId (no LLM call)
    else turn proceeds
        orch->>+builder: process(ctx)
        builder->>builder: FR-56 context: active ticket + AC, last 15 channel messages, PR diff + comments, Decision Log
        builder->>builder: versioned persona + tool schemas of the role's allow-list (PersonaRegistry, NFR-24)
        builder-->>-orch: prompt bundle set

        orch->>+llmStage: process(ctx)
        llmStage->>+llm: stream(request) — complete(request) for the Mentor
        llm->>+gemini: generateContent, streamed [HTTPS / JSON]
        gemini-->>-llm: text chunks + tool calls + usage | HTTP 429 / 5xx / timeout
        Note over llm: RetryingProvider: up to 3 retries, 1 s · 2 s · 4 s ± 20 %, honours Retry-After<br/>MeteringProvider: one llm_usage row per provider call (FR-104)
        opt Gemini still failing after retries (FailoverProvider)
            llm->>+groq: chatCompletion [HTTPS / JSON]
            groq-->>-llm: completion | error
        end
        llm-->>-llmStage: LlmCompletion | ProviderUnavailable
        loop each text chunk (not for the Mentor, FR-62 rev. d)
            llmStage-)caller: token chunk (worker publishes to Redis · gateway pushes over WSS, ref SEQ-05)
        end
        opt both providers failed
            llmStage->>+ctx: stop(provider_unavailable)
            ctx-->>-llmStage: stopped
        end
        llmStage-->>-orch: done

        alt ctx stopped · provider_unavailable
            orch->>+chatSvc: persistTurn(in-character status message)
            chatSvc-->>-orch: messageId · no state change (NFR-07)
        else completion received
            orch->>+validator: process(ctx)
            validator->>validator: validate proposed tool calls against Pydantic schemas
            opt invalid tool calls
                validator->>+llm: complete(repair request)
                llm-->>-validator: repaired output
                validator->>validator: still invalid → drop tool calls, safe in-character fallback text (FR-59)
            end
            validator-->>-orch: validated text + tool calls

            opt persona = Technical Mentor
                orch->>+guardrail: process(ctx)
                guardrail-->>-orch: passed · regenerated · Socratic fallback (ref SEQ-35)
            end

            critical Persist turn — one UnitOfWork (I-42)
                orch->>+enforcer: process(ctx)
                loop each proposed tool call
                    enforcer->>enforcer: ToolPermissionPolicy.check(call, role, ctx): allow-list, enrollment Active, ownership, Appendix A
                    alt authorized
                        enforcer->>+tool: execute(args, toolCtx)
                        Note over tool: the tool calls its owning service, e.g. KanbanSvc.assignAlternativeWork()
                        tool-->>-enforcer: ToolEffect
                    else rejected
                        enforcer->>enforcer: record rejected call (agent, tool, reason) — no state change
                    end
                end
                enforcer-->>-orch: tool outcomes
                orch->>+chatSvc: persistTurn(turn)
                Note over chatSvc: agent message (AI-labelled, FR-54) · reply link · tool-call log<br/>hint count (Mentor) · cancel chat_reply_watchdog (ADR-027)
                chatSvc-->>-orch: messageId
            end
        end
    end

    destroy ctx
    orch-xctx: «destroy» turn finished
    orch-->>-caller: TurnResult(messageId, state events to announce)
```

**Participant mapping (D-12)**

| Lifeline                            | SDD_04 class                                                                                                                                                                    | Home   | Layer / module                                 |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------------------------------------- |
| `caller : JobHandler`               | `JobHandler` «abstract» (scheduled turns: e.g. `ReviewRoundHandler`, `QueuedReplyHandler`); live turns come from the WebSocket gateway (SEQ-32)                                 | CD-18b | `app/workers/handlers/`                        |
| `orch : AgentOrchestrator`          | `AgentOrchestrator` «service · facade»                                                                                                                                          | CD-17b | `app/agents/orchestrator.py`                   |
| `ctx : TurnContext` _(ephemeral)_   | `TurnContext` «entity · transient»                                                                                                                                              | CD-17b | `app/agents/turn.py`                           |
| `router : MessageRouter`            | `MessageRouter` (realizes `TurnStage`, stage 1)                                                                                                                                 | CD-17b | `app/agents/stages/`                           |
| `adminSvc : AdminSvc`               | `AdminSvc` «service» (L1)                                                                                                                                                       | CD-23b | `app/services/admin.py`                        |
| `builder : ContextBuilder`          | `ContextBuilder` (realizes `TurnStage`, stage 2)                                                                                                                                | CD-17b | `app/agents/stages/`                           |
| `llmStage : LlmCallStage`           | `LlmCallStage` (realizes `TurnStage`, stage 3)                                                                                                                                  | CD-17b | `app/agents/stages/`                           |
| `llm : LLMProvider`                 | `LLMProvider` «interface»; at runtime the `FailoverProvider` over `MeteringProvider` → `RetryingProvider` → `GeminiProvider` / `GroqProvider` (built by `ProviderChainFactory`) | CD-17d | `app/services/ports/llm.py`, `app/agents/llm/` |
| `gemini : GeminiAPI`                | _external_ service (Google Gemini API)                                                                                                                                          | —      | HTTPS / JSON                                   |
| `groq : GroqAPI`                    | _external_ service (Groq API)                                                                                                                                                   | —      | HTTPS / JSON                                   |
| `validator : OutputValidator`       | `OutputValidator` (realizes `TurnStage`, stage 4)                                                                                                                               | CD-17b | `app/agents/stages/`                           |
| `guardrail : MentorGuardrail`       | `MentorGuardrail` (realizes `TurnStage`, stage 5)                                                                                                                               | CD-17b | `app/agents/stages/`                           |
| `enforcer : ToolPermissionEnforcer` | `ToolPermissionEnforcer` (realizes `TurnStage`, stage 6)                                                                                                                        | CD-17b | `app/agents/stages/`                           |
| `tool : AgentTool`                  | `AgentTool` «interface» (one of the 14 tools, e.g. `AssignBufferTaskTool`)                                                                                                      | CD-17c | `app/agents/tools/`                            |
| `chatSvc : ChatSvc`                 | `ChatSvc` «service» (L3)                                                                                                                                                        | CD-26c | `app/services/chat.py`                         |

Operations used: `AgentOrchestrator.runTurn`, `TurnStage.process` (six stages), `TurnContext.stop`, `AdminSvc.checkQuota`, `LLMProvider.stream` / `complete`, `ToolPermissionPolicy.check` (self-call), `AgentTool.execute`, `ChatSvc.markQueued` / `persistTurn`. Not SDD_04 operations: `TurnContext(trigger)` is its constructor, `setAgent` stands for the router writing `ctx.agent`, and the self-calls of the router, builder and validator are the stage internals listed in the CD-17b stage table. `generateContent` and `chatCompletion` are the vendor API calls of the two adapters.

**Walkthrough**

- **Steps 1–2 (start):** the caller (a job handler for scheduled turns, the WebSocket gateway for live turns) calls `runTurn(trigger)`; the orchestrator creates the turn's `TurnContext`.
- **Steps 3–13 (route, stage 1):** `MessageRouter` picks exactly one agent: the first `@mention` naming a roster agent, otherwise the channel's default owner (FR-55, I-5). It asks `AdminSvc.checkQuota` for today's allowance (NFR-20). A shift-bound agent off shift stops the chain as `queued` (FR-66, ADR-017); an exhausted budget not covered by the Mentor reserve stops it as `canned`; otherwise the agent is set.
- **Steps 14–17 (short-circuits):** a queued turn marks the message Queued and ensures one pending `release_queued` job (ref SEQ-34); a canned turn persists the in-character "out of office" message. Neither calls the LLM.
- **Steps 18–21 (context, stage 2):** `ContextBuilder` reads only PostgreSQL through its ports: active ticket and acceptance criteria, last 15 channel messages, PR diff and comments, and the Decision Log (FR-56, ADR-011). The persona comes from versioned prompts and only the tools on the role's allow-list are offered (NFR-24).
- **Steps 22–32 (generate, stage 3):** `LlmCallStage` calls the provider chain. Gemini is tried first; `RetryingProvider` retries HTTP 429, 5xx and timeouts with 1 s, 2 s, 4 s ± 20 % jitter, honouring `Retry-After`, and `FailoverProvider` switches to Groq if Gemini still fails (NFR-07, ADR-016). `MeteringProvider` records every call (FR-104). Text chunks stream back to the caller as they arrive, except for the Mentor (FR-62 rev. d). If both providers fail, the chain stops as `provider_unavailable`.
- **Steps 33–34 (provider down):** the orchestrator persists an in-character status message; no state changes (NFR-07).
- **Steps 35–40 (validate, stage 4):** proposed tool calls are checked against their Pydantic schemas. One repair request is allowed; after that the tool calls are dropped and a safe fallback text is used (FR-59).
- **Steps 41–42 (Mentor guardrail, stage 5):** Mentor turns only; the solution guardrail runs before delivery (ref SEQ-35).
- **Steps 43–50 (enforce and persist, stage 6):** inside one Unit of Work, each tool call passes `ToolPermissionPolicy` (allow-list, enrollment Active, ticket ownership, Appendix A transition, FR-58). Only authorized calls reach their `AgentTool`, which calls its owning service; rejected calls are logged and change nothing. This is where a prompt-injection attempt ("approve my PR") stops. `ChatSvc.persistTurn` then stores the AI-labelled agent message (FR-54), the reply link, the tool-call log and the hint count, and cancels the chat watchdog (ADR-027, I-42).
- **Steps 51–52 (end):** the `TurnContext` is destroyed (UML X) and the `TurnResult` returns to the caller, which announces the state changes: the worker publishes them post-commit (ref SEQ-01), the gateway pushes them (ref SEQ-05).

**Design notes**

- Schema validation applies to tool calls. Streamed text is a plain string field, so a failed tool-call validation never retracts text the learner has already seen.
- The LLM never mutates state directly. Every change goes through `ToolPermissionEnforcer` → `AgentTool` → application service, the single path required by SF-10.
- The detailed provider retry/failover timing and budget accounting are SEQ-04 (deferred); this diagram shows their outcomes.
- Lock order: the persist transaction takes the tool's locks (ranks ≤ 70), then the message (86), the hint counter (87) and the job (100) (ADR-033, CD-26 §2.7 row 4).

**Traceability**

| Element                                              | Requirements                        | ADRs                                                   |
| ---------------------------------------------------- | ----------------------------------- | ------------------------------------------------------ |
| Routing, one reply per message                       | FR-55                               | ADR-010                                                |
| Shift check, queuing                                 | FR-65, FR-66, SF-07                 | ADR-004, ADR-017                                       |
| Token budget, Mentor reserve, metering               | FR-104, NFR-20, NFR-26              | — (I-48)                                               |
| Context injection                                    | FR-56                               | ADR-011                                                |
| Provider chain, backoff, failover                    | NFR-03, NFR-07, SF-11, SI-01, SI-02 | ADR-016                                                |
| Streaming (Mentor delivered whole)                   | FR-62 [S] (rev. d)                  | P-5                                                    |
| Schema validation, repair, fallback                  | FR-59, NFR-15                       | —                                                      |
| Mentor guardrail hook                                | FR-60                               | —                                                      |
| Tool enforcement, no chat-driven transitions         | FR-57, FR-58, SF-10, NFR-16         | ADR-010                                                |
| AI identification, turn persistence, watchdog cancel | FR-54, UI-06                        | ADR-027 (I-42)                                         |
| Classes and pipeline                                 | —                                   | ADR-031, ADR-032, ADR-033 (CD-17b – d, CD-23b, CD-26c) |

---

### SEQ-05: WebSocket Session, Live Push & Reconnect Resync

**Scope:** the real-time transport every live update uses: handshake, subscription, live push of worker events, session revocation and recovery after a network drop. Sending a chat message is SEQ-32.

> **rev. 2 (2026-11-20, UML 2.5 refactor; under review):** lifelines are SDD_04 ports and services (`TokenIssuer`, `EnrollmentRepository`, `AdminSvc`, `PresenceStore`, `MessageRepository`, `EventPublisher`). The `api/` entry points are drawn as boundary lifelines `gateway : WebSocketGateway` and `restApi : RestApi`; SDD_04 shows them only as the `api/` package in CD-00a (see **P-23** in the index). The browser, the reverse proxy and Redis Pub/Sub are external lifelines. The worker and the session revocation now publish through `EventPublisher` (post-commit, ADR-020) instead of a generic worker lifeline. Behaviour is unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor learner as Learner
    participant web as web : WebApp
    participant proxy as proxy : ReverseProxy
    participant gateway as gateway : WebSocketGateway
    participant tokens as tokens : TokenIssuer
    participant enrollments as enrollments : EnrollmentRepository
    participant adminSvc as adminSvc : AdminSvc
    participant presence as presence : PresenceStore
    participant messages as messages : MessageRepository
    participant restApi as restApi : RestApi
    participant redis as redis : RedisPubSub
    participant publisher as publisher : EventPublisher

    learner->>+web: open workspace
    web->>+proxy: GET /ws · Upgrade: websocket · session cookie · Origin [WSS · 443]
    proxy->>+gateway: forward upgrade request [WS]
    gateway->>gateway: check Origin against the allow-list
    gateway->>+tokens: verifyAccess(accessToken from HttpOnly cookie, now)
    tokens-->>-gateway: AccessClaims | invalid or expired
    gateway-->>-proxy: 101 Switching Protocols | 401 / 403
    proxy-->>-web: handshake result
    opt handshake rejected (bad Origin, missing or expired token)
        web->>+restApi: POST /auth/refresh (ref SEQ-08) [HTTPS]
        restApi-->>-web: new session cookies | 401
        Note over web: retry the handshake once · if the refresh fails, go to sign-in
    end

    web->>+gateway: subscribe(enrollmentId, channels, lastMessageId per channel) [WSS]
    gateway->>+enrollments: get(enrollmentId)
    enrollments-->>-gateway: enrollment
    alt enrollment does not belong to claims.userId (RBAC, FR-09)
        gateway->>+adminSvc: recordSecurityEvent(subscription_refused)
        adminSvc-->>-gateway: recorded
    else owner
        gateway->>+presence: touch(userId, enrollmentId, ttl)
        presence-->>-gateway: ok
        gateway->>+redis: SUBSCRIBE enrollment:{id} — once per API process [RESP · TCP 6379]
        redis-->>-gateway: subscribed
        opt reconnect (lastMessageId values sent)
            loop each subscribed channel
                gateway->>+messages: since(channelId, lastMessageId)
                messages-->>-gateway: missed messages, in order
            end
            gateway-)web: replay batch [WSS]
            web->>web: drop duplicates by message id, render in order
            web->>+restApi: GET board, test-run and PR state [HTTPS]
            restApi-->>-web: current authoritative state
        end
    end
    gateway-->>-web: subscribed | error frame 403

    par heartbeat
        loop every 25 s
            web->>+gateway: ping [WSS]
            gateway->>+presence: touch(userId, enrollmentId, ttl)
            presence-->>-gateway: ok
            gateway-->>-web: pong
        end
    and live push
        publisher-)redis: publish(card.moved · test_run.completed · … → enrollment:{id})
        Note over publisher,redis: post-commit only, from the worker (ref SEQ-01, SEQ-02) or an API process (ADR-020)
        redis-)gateway: deliver event on this process's subscription
        gateway-)web: event frame to every socket of the enrollment [WSS]
        web->>web: apply event — the server state is authoritative
    end

    opt session revoked (logout, suspension, deletion)
        publisher-)redis: publish(session.revoked → user:{id})
        Note over publisher,redis: after IdentitySvc.logout / setAccountStatus / eraseAccount commits (ref SEQ-08)
        redis-)gateway: deliver control event
        gateway-)web: close socket (code 4401)
    end

    Note over web,gateway: network drop
    web-)learner: show "Reconnecting…" banner · disable sending
    loop backoff 1 s · 2 s · 4 s … max 30 s, until connected
        web->>web: repeat the handshake (steps 2–8), then subscribe with lastMessageId per channel
    end
    Note over web,messages: Pub/Sub events sent while offline are not stored in Redis.<br/>Replay from PostgreSQL and the REST re-fetch restore everything (FR-63).
    web-)learner: hide banner · re-enable sending
    web-->>-learner: workspace live
```

**Participant mapping (D-12)**

| Lifeline                             | SDD_04 class                                                                                                     | Home   | Layer / module                   |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ------ | -------------------------------- |
| `Learner` (actor)                    | Learner (human actor, SDD_02)                                                                                    | —      | —                                |
| `web : WebApp`                       | _external_ to the backend class model: Next.js web application (SDD_01)                                          | —      | `frontend/` (Next.js App Router) |
| `proxy : ReverseProxy`               | _external_ runtime: TLS reverse proxy (ADR-022)                                                                  | —      | Caddy / Nginx                    |
| `gateway : WebSocketGateway`         | «boundary» `api/` entry point; package in CD-00a, no class box yet (**P-23**)                                    | CD-00a | `app/api/ws/`                    |
| `tokens : TokenIssuer`               | `TokenIssuer` «interface» (realized by `JwtTokenIssuer`)                                                         | CD-25b | `app/services/ports/tokens.py`   |
| `enrollments : EnrollmentRepository` | `EnrollmentRepository` «interface»                                                                               | CD-12a | `app/repositories/`              |
| `adminSvc : AdminSvc`                | `AdminSvc` «service» (L1)                                                                                        | CD-23b | `app/services/admin.py`          |
| `presence : PresenceStore`           | `PresenceStore` «interface» (realized by `RedisPresenceStore`)                                                   | CD-25a | `app/services/ports/presence.py` |
| `messages : MessageRepository`       | `MessageRepository` «interface»                                                                                  | CD-17a | `app/repositories/`              |
| `restApi : RestApi`                  | «boundary» `api/` REST routers; package in CD-00a, no class box yet (**P-23**)                                   | CD-00a | `app/api/routers/`               |
| `redis : RedisPubSub`                | _external_ runtime: Redis 7 Pub/Sub                                                                              | —      | RESP · TCP 6379                  |
| `publisher : EventPublisher`         | `EventPublisher` «interface» (realized by `RedisEventPublisher`; used by `PostCommitPublisher` in every process) | CD-25c | `app/services/ports/events.py`   |

Operations used: `TokenIssuer.verifyAccess`, `EnrollmentRepository.get`, `AdminSvc.recordSecurityEvent`, `PresenceStore.touch`, `MessageRepository.since`, `EventPublisher.publish`. Not SDD_04 operations: the WebSocket frames (`subscribe`, `ping`, event frames, close code 4401), the HTTP calls to `restApi` (refresh, state re-fetch) and the Redis `SUBSCRIBE` are protocol messages at the `api/` boundary; the Origin check and the browser's own steps are self-calls.

**Walkthrough**

- **Steps 1–10 (handshake):** the browser opens `wss://…/ws` on the single origin. The reverse proxy terminates TLS and forwards the upgrade (CI-05, ADR-022). The gateway checks the `Origin` header and verifies the access JWT from the HttpOnly cookie with `TokenIssuer.verifyAccess` (CI-02, NFR-13). On rejection the browser refreshes its session once through the REST API (ref SEQ-08) and retries.
- **Steps 11–15 (subscribe and RBAC):** the client subscribes to its enrollment's channels. The gateway loads the enrollment and checks that it belongs to the token's user; a refused subscription is recorded as a security event through `AdminSvc` (FR-09).
- **Steps 16–19 (presence and fan-out):** presence is a Redis key with a TTL (`PresenceStore.touch`, UI-39). Each API process holds one Redis `SUBSCRIBE` per active enrollment and fans events out to its local sockets.
- **Steps 20–26 (resync on reconnect):** with the last received message id per channel, the gateway replays everything newer through `MessageRepository.since` (FR-63, `ix_msg_resync`). The client drops duplicates by message id (UI-44). Because FR-63 replays messages only, the client also re-fetches the board, test-run and PR state over REST, so a card move missed while offline is not lost. Step 26 confirms the subscription or returns the 403 error frame.
- **Steps 27–34 (heartbeat and live push):** a 25 s ping refreshes the presence TTL. Events published post-commit by the worker (ref SEQ-01, SEQ-02) or an API process reach the browser through Redis → gateway → WSS (ADR-020). The client applies them; the server stays authoritative.
- **Steps 35–37 (revocation):** logout, suspension or deletion publishes `session.revoked` on `user:{id}` after the identity change commits (ref SEQ-08); every gateway holding a socket for that user closes it with code 4401 (FR-03, FR-100, NFR-13).
- **Steps 38–41 (drop and recover):** the client shows "Reconnecting…", disables sending, retries with backoff up to 30 s, repeats the handshake and resync, then re-enables sending.

**Design notes**

- The socket is authenticated at handshake. Later token expiry does not close it; revocation does, through the `user:{id}` control channel. This keeps NFR-02 latency free of per-message token checks.
- Redis Pub/Sub is non-durable by design. Every event that matters is also a PostgreSQL row, so the replay and re-fetch always restore a correct view.
- The `par` fragment shows the heartbeat and the live push running concurrently on the same socket.

**Traceability**

| Element                                            | Requirements                | ADRs                                                                         |
| -------------------------------------------------- | --------------------------- | ---------------------------------------------------------------------------- |
| WSS through the single ingress                     | CI-01, CI-02, CI-05, NFR-11 | ADR-022                                                                      |
| Cookie auth at handshake, origin check, revocation | FR-03, FR-100, NFR-13       | —                                                                            |
| RBAC on subscriptions, security event              | FR-09                       | —                                                                            |
| Presence                                           | UI-39, FR-65                | —                                                                            |
| Worker → API fan-out                               | §2.4.5, SI-05, NFR-02       | ADR-020                                                                      |
| Resync after reconnect                             | FR-63 [S], UI-44            | ADR-020                                                                      |
| Streamed tokens delivered over this channel        | FR-62 [S], UI-42            | —                                                                            |
| Classes and ports                                  | —                           | ADR-031, ADR-032 (CD-12a, CD-17a, CD-23b, CD-25a – c; `api/` boundary, P-23) |
