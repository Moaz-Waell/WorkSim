# WorkSim — SDD §3: Detailed Sequence Diagrams — Phase 9: Performance Metrics & Public Portfolio

> Part of `claude/SDD_03_Sequence_Diagrams.md` (index: scope, catalogue, conventions D-1 – D-12, design decisions, SRS impact). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-033 · SDD_04 (locked 2026-11-19) + CD-28 (locked 2026-11-20; `QuizRouter` added 2026-11-21; I-79 / I-82 operations added 2026-11-21) + I-57 – I-82 (confirmed). Every diagram is validated with mermaid-cli 11.16.0 and the D-10 activation check.
> **Status:** **approved and locked 2026-11-21.** Phase 9 was released by the team and refactored to UML 2.5 notation (D-8 – D-12) on 2026-11-21: **SEQ-44 rev. 2 and SEQ-46 rev. 2 supersede rev. 1** (locked 2026-11-15). Behaviour (ADR-014, ADR-029, FR-82 – FR-87, I-16 – I-18) is unchanged unless a revision note says otherwise. Amendments **I-79 – I-82** (§11.3) **confirmed 2026-11-21**: CD-28a/b re-rendered with `RequestGuard.throttleClient` and the public `MetricsRouter` operations (I-79, I-82), CD-00b with the edge MetricsSvc → EnrollSvc (I-81), and the SEQ-43 walkthrough (steps 62–68) reworded for I-80. **With Phase 9, all 28 Core sequence diagrams are locked in UML 2.5 notation (Deliverable 3, Week 7).**

**Notation used in this part (index §2.2).** Lifelines are `instanceName : ClassName` with the SDD_04 or CD-28 class; lifelines outside WorkSim's code are marked *external*. Permanent objects (routers, services, ports, repositories, job handlers, the dispatcher) sit in the header with dashed lifelines and no X. A job's Unit of Work (`jobUow`) is opened by `JobScheduler` before the handler runs (SEQ-01), so it is a permanent lifeline, as in SEQ-37, SEQ-40 and SEQ-43. The producing transaction of SEQ-44 ① (`producerUow`) is opened and committed in the diagram that produces the event; its activation bar is that `commit()`. SEQ-46 is read-only and opens no Unit of Work. Every synchronous call has one activation bar; domain operations and operations of the same service are self-calls (D-10). Neither diagram has an ephemeral object, so `fix_destroy.py` is a no-op for this part.

**Who does what (CD-21, ADR-032).** MetricsSvc (L5) owns Package L. Producers never write metric rows: every input is appended by a MetricsSvc handler of the producer's domain event, in the producer's transaction (index §3.2). Enrollment facts reach MetricsSvc only through a downward query, `EnrollSvc.summary` (I-81), because `MetricsUnitOfWork` exposes no enrollment repository (I-55). The public page reads only through `PortfolioReader` (CQRS-lite, ADR-029); a visitor never triggers a computation.

**Lock order (ADR-033).** Producer transactions keep their own ranks; the input is an insert (unranked) and `ensurePending` is the last write at Job rank 100. Recompute: Portfolio 90 → (snapshot and value inserts) → projection upsert (rank 90, only under the learner's portfolio lock) → Job 100 (CD-26 §2.7 row 42). Public reads: no locks (row 43).

---

## 11. Phase 9 — Performance Metrics & Public Portfolio (Package L)

Both diagrams follow ADR-014 and Appendix B:
- Metrics are computed **only from recorded system events**, with the published formulas. No LLM ever scores anything.
- Business-time values exclude paused periods (ADR-028).
- The portfolio is read from a **projection**: a read model in PostgreSQL that is rebuilt from immutable records, so a visitor never triggers a computation (ADR-029).

### SEQ-44: Metric Recomputation & Portfolio Aggregation

**Scope:** what happens when a metric input changes: MetricsSvc's handlers append the input in the producer's transaction and ensure one coalesced `metric_recompute` job; the job applies the Appendix B formulas (MT-1 – MT-7), stores an append-only snapshot and updates the versioned portfolio projection.

> **rev. 2 (2026-11-21, UML 2.5 refactor; approved and locked 2026-11-21):** drawn with the locked class design: `MetricsSvc.recordInput` with `MetricInputFactory` and `MetricInputLog` (CD-21a), `MetricRecomputeHandler` → `MetricsSvc.recompute` (CD-18b, CD-21c) with `MetricSuite` (CD-21b), `MetricSnapshotRepository`, `PortfolioRepository` and `PortfolioProjectionRepository`. **Changed from rev. 1:** (1) rev. 1 drew each producing service appending the input row and inserting the job; under ADR-032 those writes belong to MetricsSvc, whose registered handlers do both in the producer's transaction (index §3.2, I-45); (2) rev. 1 read the enrollment status straight from PostgreSQL; the status, learner, simulation title and track now come from the downward query `EnrollSvc.summary` (**I-81**), because `MetricsUnitOfWork` has no enrollment repository (I-55); (3) **the recompute is serialized by the learner's portfolio lock (rank 90)**: rev. 1 took no lock, and because a new pending job can be claimed while another runs (design note below), two recomputes of one enrollment could run at once and an older watermark could overwrite a newer projection; (4) a completion or withdrawal reaches the projection through the recompute job (**I-80**) instead of a projection write in the producer's transaction, which would lock rank 90 after the jobs SEQ-43 already holds at rank 100; (5) "mark job done" is `job.complete` inside `commit()` (SEQ-01) and the worker's `PUBLISH` is the post-commit `EventPublisher` (ADR-020); (6) `metrics.updated` comes from the `MetricsRecomputed` event of the new snapshot (CD-21 §2.4). Behaviour otherwise unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    participant producerUow as producerUow : UnitOfWork
    participant dispatcher as dispatcher : DomainEventDispatcher
    participant recomputeHandler as recomputeHandler : MetricRecomputeHandler
    participant metricsSvc as metricsSvc : MetricsSvc
    participant enrollSvc as enrollSvc : EnrollSvc
    participant portfolios as portfolios : PortfolioRepository
    participant projections as projections : PortfolioProjectionRepository
    participant inputs as inputs : MetricInputLog
    participant snapshots as snapshots : MetricSnapshotRepository
    participant jobs as jobs : JobScheduling
    participant jobUow as jobUow : UnitOfWork
    participant publisher as publisher : EventPublisher

    Note over producerUow,publisher: ① Producers (ADR-029, I-19) · every transaction whose aggregates raise a metric-input event · the producing service calls commit() in its own diagram<br/>ref SEQ-26 GatePassed / GateFailed · SEQ-27, 28 ReviewRecorded · SEQ-30 QaPassed / QaFailed, PrMerged, TicketDone · SEQ-40 EventResolved · SEQ-43 SprintClosed · FR-31 «S» StandupPrompted / Answered (deferred)
    activate producerUow
    producerUow->>+dispatcher: dispatch(events, uow) · inside commit(), same transaction (index §5)
    loop each metric-input event · registered MetricsSvc handler (index §3.2)
        dispatcher->>+metricsSvc: handle(event, uow)
        metricsSvc->>metricsSvc: recordInput(event) · input = MetricInputFactory.create(event, extra) · kind, SourceRef, MetricFacts copied (FR-50)
        Note over metricsSvc: SprintClosed carries attempt 1's percentage, read through KnowledgeCheckStatusReader (ref SEQ-43, I-45)<br/>learner tickets only for ticket_done · counted rounds only for review_round (I-36) · superseded QA runs raise no QaFailed (SEQ-30)
        metricsSvc->>+inputs: append(input)
        inputs-->>-metricsSvc: bool · false when this source fact is already recorded (ux_mi_source), so a replayed event never counts twice
        opt appended
            metricsSvc->>+jobs: ensurePending(Job.schedule(metric_recompute, immediate))
            jobs-->>-metricsSvc: Job · one pending per enrollment (dedupe key, ux_job_dedupe) · last write, Job rank 100
        end
        metricsSvc-->>-dispatcher: done
    end
    opt EnrollmentCompleted or EnrollmentWithdrawn «S» · same round
        dispatcher->>+metricsSvc: handle(event, uow)
        metricsSvc->>metricsSvc: onEnrollmentStatus(enrollmentId, status) (I-80) · no projection row is written in the producer's transaction
        metricsSvc->>+jobs: ensurePending(Job.schedule(metric_recompute, immediate))
        jobs-->>-metricsSvc: Job · the recompute applies the status (②)
        metricsSvc-->>-dispatcher: done
    end
    dispatcher-->>-producerUow: no further metric events
    deactivate producerUow

    Note over producerUow,publisher: ② Recompute (FR-82, ADR-014) · ref SEQ-01 · metric_recompute(enrollment) became due · does not suspend on pause (CD-18b MetricRecomputeHandler)<br/>the job's Unit of Work runs at REPEATABLE READ (CD-26 §2.6), so every read below sees one snapshot
    recomputeHandler->>+metricsSvc: recompute(enrollmentId)
    metricsSvc->>+enrollSvc: summary(enrollmentId) (I-81)
    enrollSvc-->>-metricsSvc: EnrollmentSummary · learnerId, status, simulation title, track · read without a lock
    metricsSvc->>+portfolios: getForUpdate(learnerId) · rank 90 (ADR-033)
    portfolios-->>-metricsSvc: Portfolio · serializes every recompute of this learner, so an older watermark never overwrites a newer one
    alt summary.status = withdrawn «S»
        metricsSvc->>+projections: remove(enrollmentId)
        projections-->>-metricsSvc: ok · a withdrawn enrollment is never on the portfolio (FR-15, FR-83, ck_pp_status)
    else active, paused or completed
        metricsSvc->>+projections: watermark(enrollmentId)
        projections-->>-metricsSvc: MetricInputId [0..1] · none before the first projection
        metricsSvc->>+inputs: latestId(enrollmentId)
        inputs-->>-metricsSvc: W · MetricInputId [0..1]
        alt stored watermark = W
            Note over metricsSvc: nothing new · the job completes (idempotent, ADR-029)<br/>a completion always arrives with the final sprint's sprint_closed input, so the status is current too (I-80)
        else new inputs up to W
            metricsSvc->>+inputs: upTo(enrollmentId, W)
            inputs-->>-metricsSvc: list of MetricInput · ordered by id · same snapshot
            metricsSvc->>metricsSvc: snapshot = MetricSuite.compute(enrollmentId, InputSet(W, inputs)) · formulaVersion appB@rev-f · raises MetricsRecomputed
            Note over metricsSvc: one MetricCalculator per MetricCode, each returns a MetricResult (CD-21b)<br/>MT-1 first-pass QA · MT-2 max(0, 100 − 25 × (avg counted rounds − 1)) · MT-3 gate pass on submission · MT-4 on time in business time<br/>MT-5 mean of 0.25·Ack + 0.25·Action + 0.35·Resolve + 0.15·Comms · MT-6 mean of first-attempt % over closed sprints · MT-7 «S» answered ÷ prompted<br/>empty denominator → MetricResult.notAvailable(), shown as Not yet available, never 0 or 100 (I-16)
            metricsSvc->>+snapshots: add(snapshot)
            snapshots-->>-metricsSvc: ok · 7 MetricValues · append-only, one per watermark (ux_ms_watermark)
            metricsSvc->>metricsSvc: projection = PortfolioProjection(enrollmentId, portfolio.id, snapshot.id, W, title, track, status, ProjectionSummary from the InputSet)
            metricsSvc->>+projections: upsert(projection)
            projections-->>-metricsSvc: ok · rank 90, written only under the learner's portfolio lock
        end
    end
    metricsSvc-->>-recomputeHandler: done
    recomputeHandler->>+jobUow: commit() · after job.complete(leaseToken, now) (ref SEQ-01)
    jobUow->>+dispatcher: dispatch([MetricsRecomputed], uow)
    dispatcher-->>-jobUow: no domain handler · integration event only (CD-21 §2.4)
    jobUow-)publisher: publish(metrics.updated → enrollment:{id}) · post-commit (ADR-020)
    jobUow-->>-recomputeHandler: committed | LeaseLost or serialization failure → rollback, the job is retried (ADR-023)
    Note over producerUow,publisher: an input appended while this job runs inserts a new pending job (the running one is no longer pending), so the next run picks it up
```

**Participant mapping (D-12)**

| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `producerUow : UnitOfWork` | `UnitOfWork` «interface», the producing transaction (SEQ-26 – SEQ-43), seen as the producer's narrow Unit of Work; MetricsSvc's handlers join it (I-55). Its `commit()` is called in the producing diagram, so its activation bar is that commit | CD-25c, CD-26 | `app/repositories/uow.py` |
| `dispatcher : DomainEventDispatcher` | `DomainEventDispatcher` «service» | CD-25c | `app/services/events/dispatcher.py` |
| `recomputeHandler : MetricRecomputeHandler` | `MetricRecomputeHandler` (`JobHandler`, row `metric_recompute`, `suspendsWhenPaused()` = false) | CD-18b | `app/workers/handlers/` |
| `metricsSvc : MetricsSvc` | `MetricsSvc` «service» (L5); registered handler of the metric-input events, `EnrollmentCompleted` and `EnrollmentWithdrawn` (index §3.2) | CD-21c | `app/services/metrics.py`, `app/services/handlers/metrics.py` |
| `enrollSvc : EnrollSvc` | `EnrollSvc` «service» (L2); `summary` added by **I-81** (confirmed 2026-11-21) | CD-26c | `app/services/enroll.py` |
| `portfolios : PortfolioRepository` | `PortfolioRepository` «interface» (`MetricsUnitOfWork.portfolios`) | CD-21c | `app/repositories/` |
| `projections : PortfolioProjectionRepository` | `PortfolioProjectionRepository` «interface» (`MetricsUnitOfWork.projections`) | CD-21c | `app/repositories/` |
| `inputs : MetricInputLog` | `MetricInputLog` «interface» (`MetricsUnitOfWork.inputs`) | CD-21a | `app/repositories/` |
| `snapshots : MetricSnapshotRepository` | `MetricSnapshotRepository` «interface» (`MetricsUnitOfWork.snapshots`) | CD-21a | `app/repositories/` |
| `jobs : JobScheduling` | `JobScheduling` «interface» (`MetricsUnitOfWork.jobs`) | CD-18a | `app/repositories/` |
| `jobUow : UnitOfWork` | `UnitOfWork` «interface», the recompute job's transaction opened by `JobScheduler` (SEQ-01) at REPEATABLE READ, seen as `MetricsUnitOfWork`; EnrollSvc's query runs in it (I-55) | CD-25c, CD-26d | `app/repositories/uow.py` |
| `publisher : EventPublisher` | `EventPublisher` «interface» (realized by `RedisEventPublisher`) | CD-25c | `app/services/ports/events.py` |

Operations used: `DomainEventDispatcher.dispatch`; `EventHandler.handle`; `MetricsSvc.recompute`; `MetricInputLog.append` / `latestId` / `upTo`; `JobScheduling.ensurePending`; `EnrollSvc.summary` (I-81); `PortfolioRepository.getForUpdate`; `PortfolioProjectionRepository.remove` / `watermark` / `upsert`; `MetricSnapshotRepository.add`; `UnitOfWork.commit`; `EventPublisher.publish`. Self-calls: `MetricsSvc.recordInput` and `onEnrollmentStatus` (I-80) (operations of the same object, called from its handlers), `MetricInputFactory.create`, `MetricSuite.compute` (with the seven `MetricCalculator.compute` and `MetricResult.notAvailable`, in a note), `Job.schedule`. Not SDD_04 operations: `InputSet(…)`, `PortfolioProjection(…)` and `ProjectionSummary(…)` (value and read-model construction), `job.complete` inside `commit` (ref SEQ-01), the explicit activation of `producerUow`.

**Walkthrough**

- **Steps 1–8 (record an input, ①, ADR-029):** a producing transaction commits (SEQ-26 – SEQ-43). Its Unit of Work gives the domain events to the dispatcher, which calls MetricsSvc's registered handler once per metric-input event, in the same transaction:
  - `recordInput` maps the event with `MetricInputFactory` to its kind, its source (`SourceRef`) and the facts the formula needs. The facts are copied (FR-50), so the metrics can be computed from `metric_inputs` alone. `SprintClosed` carries attempt 1's percentage, read through `KnowledgeCheckStatusReader` (SEQ-43, I-45).
  - `MetricInputLog.append` returns `false` when this source fact is already recorded (`ux_mi_source`), so a replayed event never counts twice.
  - A new input ensures **one** pending `metric_recompute(enrollment)` through the job's dedupe key. Ten inputs in one minute produce one recompute, not ten. It is the last write, at Job rank 100 (ADR-033).

  | Event (producer) | Input kind | Feeds |
  |---|---|---|
  | `GatePassed`, `GateFailed` (SEQ-26, SEQ-28) | `gate_result` | MT-3 |
  | `ReviewRecorded`, counted rounds only (SEQ-27, SEQ-28, I-36) | `review_round` | MT-2 |
  | `QaPassed`, `QaFailed`; superseded runs raise none (SEQ-30) | `qa_result` | MT-1 |
  | `PrMerged` (SEQ-30) | `pr_merged` | MT-2 |
  | `TicketDone`, learner tickets (SEQ-30) | `ticket_done` | MT-4 |
  | `EventResolved` (SEQ-40) | `event_resolved` | MT-5 |
  | `SprintClosed` (SEQ-43) | `sprint_closed` | MT-6 |
  | `StandupPrompted`, `StandupAnswered` «S» (FR-31, deferred diagram) | `standup_prompted`, `standup_answered` | MT-7 |

- **Steps 9–14 (status events, I-80):** `EnrollmentCompleted` and `EnrollmentWithdrawn` «S» call `onEnrollmentStatus`, which writes **no** projection row in the producer's transaction; it only ensures the pending recompute, which applies the status in ②. A completion always closes the final sprint in the same transaction (SEQ-43), so a `sprint_closed` input and a recompute arrive with it.
- **Steps 15–19 (enrollment and serialization):** the recompute job calls `MetricsSvc.recompute`. Its Unit of Work runs at REPEATABLE READ, so every read below sees one snapshot. `EnrollSvc.summary` (I-81) returns the learner, status, simulation title and track without a lock. The learner's `Portfolio` row is then locked (rank 90): every recompute of this learner runs one at a time, so an older watermark can never overwrite a newer projection.
- **Steps 20–21 (withdrawn, FR-15, FR-83):** a Withdrawn enrollment's projection is removed (`ck_pp_status` forbids a withdrawn projection), whatever the watermark.
- **Steps 22–25 (idempotency):** the projection's stored watermark is compared with the latest input id W. If they are equal, nothing is new and the job completes (ADR-029). The status is current too, because a completion always comes with a new input (I-80).
- **Steps 26–28 (consistent read and formulas, Appendix B):** all inputs up to W are read in the same snapshot and given to `MetricSuite`, which runs one `MetricCalculator` per `MetricCode` on the same `InputSet` (CD-21b):
  - **MT-1 First-Pass QA Rate:** PRs whose first counted QA run passed ÷ PRs that reached QA × 100. Runs superseded because `main` moved (SEQ-30) produce no input.
  - **MT-2 Review Efficiency:** max(0, 100 − 25 × (average counted review rounds per merged PR − 1)). Rounds follow FR-47(a), (f) and (i): gate failures and rebase-only resubmissions are excluded; gate-only resubmissions are included.
  - **MT-3 Gate Pass Rate:** PR revisions passing the gate on submission ÷ revisions submitted × 100. Re-validation gate runs (SEQ-31) are not submissions.
  - **MT-4 On-Time Delivery:** learner tickets Done by their soft deadline ÷ learner tickets Done × 100. Deadlines are business-time values, so pauses never count against the learner.
  - **MT-5 Agile Adaptability:** per resolved event, 0.25·Ack + 0.25·Action + 0.35·Resolve + 0.15·Comms, from the raw inputs frozen in SEQ-40 (I-12). Ack falls linearly to 0 at 8 business hours, Resolve to 0 at 3 × the target. Skipped events have no input. Then the mean.
  - **MT-6 Knowledge Score:** mean of first-attempt percentages over closed sprints (SEQ-43).
  - **MT-7 Participation** «S»: standup prompts answered ÷ issued × 100; with standups disabled there are no prompts, so it is Not yet available.
  - A metric with an empty denominator returns `MetricResult.notAvailable()` and is shown as "Not yet available", never 0 or 100 (**I-16**).
  The new `MetricSnapshot` records its formula version (`appB@rev-f`) and raises `MetricsRecomputed`.
- **Steps 29–30 (snapshot):** the snapshot and its 7 `MetricValue`s are appended; one per enrollment and watermark (`ux_ms_watermark`), never changed.
- **Steps 31–33 (projection, FR-83):** the projection is built from the summary (simulation, track, status) and the input set: merged PRs, events handled, the scores of record per sprint, and the latest snapshot. It is upserted at rank 90, only ever under the learner's portfolio lock. The paste count of `ProjectionSummary` stays empty until FR-88 «C» is built.
- **Steps 34–39 (commit and publish):** the handler completes the job under its lease and commits. `MetricsRecomputed` has no domain handler; after commit `metrics.updated` is published to the learner's own dashboard (ADR-020). A lost lease or a REPEATABLE READ serialization failure rolls everything back and the job is retried (ADR-023).

**Design notes**

- **Concurrent inputs.** An input appended while the job runs creates a new *pending* job, because the running one no longer counts as pending. Nothing is ever missed. The new job may be claimed by another executor while the first still runs; the portfolio lock makes it wait, and it then sees the newer watermark.
- **Pause.** `MetricRecomputeHandler` does not suspend on pause (CD-18b): metrics are recomputed for a Paused enrollment too, because inputs can still arrive (a QA run that finishes during the pause).
- **Formula versions.** A snapshot records its formula version. If Appendix B changes (as MT-2 did in rev. f), the portfolio can always say which formula produced a value.
- **Not scored.** Mentor hints (SEQ-35) and paste telemetry (FR-88 «C») are not part of any metric.
- **Lock order as acquired:** producer: its own ranks → (input insert) → 100; recompute: 90 → (snapshot inserts) → 90 (projection, same rank, under the portfolio lock) → 100 (CD-26 §2.7 row 42).

**Traceability**

| Element | Requirements | ADRs / design |
|---|---|---|
| Deterministic metrics from recorded events, recomputed on input change | FR-82, App. B | ADR-014, CD-21a/b |
| Inputs appended by MetricsSvc in the producer's transaction | FR-50, NFR-19 | ADR-029, ADR-032, I-19, I-45, index §3.2 |
| MT-1 – MT-7 formulas, round counting | App. B, FR-47(a)(f)(i) | ADR-019, ADR-026, CD-21b `MetricCalculator` |
| Not yet available | App. B, UI-53 | I-16, `MetricResult.notAvailable()` |
| Business time excludes pauses | App. B, FR-64 | ADR-028 |
| Portfolio aggregation, withdrawn excluded | FR-83, FR-15 | I-80, I-81, CD-21c `PortfolioProjection` |
| Immutable inputs, append-only snapshots | FR-50, NFR-19 | ADR-005 |
| Coalesced, idempotent, serialized job | FR-68 | ADR-012, ADR-023, ADR-029, ADR-033 |
| Live dashboard update | §2.4.5 | ADR-020 |
| Classes and lock order | — | ADR-031 – ADR-033 (CD-18a/b, CD-21a – c, CD-25c, CD-26c/d) |

---

### SEQ-46: Recruiter Views Public Portfolio (SSR)

**Scope:** an unauthenticated visitor opening `/portfolio/[slug]`. It covers server-side rendering through the reverse proxy, the single 404 for every unavailable portfolio, and the Overview, Competency Metrics, Code Deliverables and Collaboration Logs tabs.

> **rev. 2 (2026-11-21, UML 2.5 refactor; approved and locked 2026-11-21):** drawn with the CD-28 boundary classes (`MetricsRouter`, `RequestGuard`) and the CD-21c read side (`MetricsSvc` → `PortfolioReader`), with the avatar presigned through `ObjectStore` (CD-25a). **Changed from rev. 1:** (1) the `REST` lifeline is `MetricsRouter` with its guard (P-23); (2) the slug format check moved from the router into `MetricsSvc.publicPortfolio` (`PortfolioSlug.parse`, as the CD-21c operation table says), and a malformed slug now gets **the same 404** as every other unavailable case (**I-79**; rev. 1 checked the format in the router but did not say what a malformed slug returns, and R-4 would have made it a 422); (3) MetricsSvc reads through `PortfolioReader` instead of SQL (CD-21c); (4) the Code Deliverables and Collaboration Logs tabs call the new public operations `publicDeliverables` and `publicCollaboration` on `MetricsRouter` and `MetricsSvc` (**I-79**): rev. 1 named them on MetricsSvc, but CD-21c gives MetricsSvc only `publicPortfolio`; (5) the public routes are throttled per client (**I-82**): CD-28 §4 listed "T (per IP)", but `RequestGuard.throttle` needs access claims and no `RateRule` covered an anonymous caller. Behaviour otherwise unchanged.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%
sequenceDiagram
    autonumber
    actor recruiter as Recruiter
    participant proxy as proxy : ReverseProxy
    participant web as web : WebApp
    participant metricsRouter as metricsRouter : MetricsRouter
    participant guard as guard : RequestGuard
    participant metricsSvc as metricsSvc : MetricsSvc
    participant reader as reader : PortfolioReader
    participant objects as objects : ObjectStore

    Note over recruiter,objects: ① Public page, server-rendered (FR-84, FR-85, NFR-01) · unauthenticated · the proxy is drawn because TLS and SSR routing matter here (D-3)
    recruiter->>+proxy: GET /portfolio/{slug} [HTTPS · 443]
    proxy->>+web: forward · path is not /api or /ws (ADR-022) [HTTP · compose network]
    web->>+metricsRouter: publicPortfolio(slug) · GET /api/public/portfolios/{slug} · server-side, no cookies [HTTP · compose network]
    metricsRouter->>+guard: throttleClient(client) (I-82)
    guard-->>-metricsRouter: ok · public_per_ip · 429 + Retry-After when exceeded · no authenticate, CSRF or role on a public route (R-2)
    metricsRouter->>+metricsSvc: publicPortfolio(slug)
    metricsSvc->>metricsSvc: PortfolioSlug.parse(slug) · 3–30 lowercase letters, digits or hyphens (FR-84) · rejected → NotFound (I-79)
    metricsSvc->>+reader: publicBySlug(slug)
    reader-->>-metricsSvc: PublicPortfolioView [0..1] · reads the projection and the latest snapshots only, never computes (ADR-029)
    Note over metricsSvc: none for every unavailable case, one answer: unknown slug, a slug changed since (no redirect, I-18), Private (FR-85), suspended or deleted account (FR-100)<br/>withdrawn enrollments are never in the projection (FR-15, ref SEQ-44)
    opt view present and an avatar is set
        metricsSvc->>+objects: presignGet(avatarKey, short TTL)
        objects-->>-metricsSvc: Url · signed GET, expires within minutes [HTTPS · S3 API]
    end
    metricsSvc-->>-metricsRouter: PublicPortfolioView · or NotFound
    metricsRouter-->>-web: 200 JSON · or 404 through ErrorMapper (NotFound)
    alt 404
        Note over web: “Portfolio not found” page · noindex · the same page for every unavailable case
    else 200
        web->>web: server-render the header, enrollments with status, tabs, Overview and Competency Metrics (UI-52)
        Note over web: per metric: SVG chart, numeric value or Not yet available (I-16), text equivalent, “How this is calculated” from the snapshot's formula version (UI-53)<br/>responsive down to 360 px · server rendering keeps LCP within 2.5 s (NFR-01)
    end
    web-->>-proxy: 200 HTML or 404 page · Cache-Control no-store · CSP
    proxy-->>-recruiter: 200 or 404 [HTTPS]

    Note over recruiter,objects: ② Code Deliverables tab · loaded by the browser through the proxy · every tab request checks visibility again
    recruiter->>+web: open the Code Deliverables tab · choose an enrollment
    web->>+metricsRouter: publicDeliverables(slug, enrollmentId) (I-79) · GET /api/public/portfolios/{slug}/deliverables?enrollment [HTTPS · 443]
    metricsRouter->>+guard: throttleClient(client)
    guard-->>-metricsRouter: ok
    metricsRouter->>+metricsSvc: publicDeliverables(slug, enrollmentId) (I-79)
    metricsSvc->>metricsSvc: PortfolioSlug.parse(slug)
    metricsSvc->>+reader: deliverables(slug, enrollmentId)
    reader-->>-metricsSvc: DeliverablesPage [0..1] · merged PRs, revision history, unified diffs, review threads, system timestamps · none when unavailable
    Note over metricsSvc: immutable records only (FR-50) · QA results as test names and categories, exactly as the learner saw them · hidden tests never exposed (FR-48, NFR-22)
    metricsSvc-->>-metricsRouter: DeliverablesPage · or NotFound
    metricsRouter-->>-web: 200 · or 404 (made Private since the page loaded)
    web-->>-recruiter: read-only syntax-highlighted diffs and revision history · System-recorded marker per artifact (FR-86, FR-87 «S», UI-54)

    Note over recruiter,objects: ③ Collaboration Logs tab · paged by cursor · visibility checked on every page
    loop each page the recruiter opens
        recruiter->>+web: open Collaboration Logs · or load more
        web->>+metricsRouter: publicCollaboration(slug, enrollmentId, cursor) (I-79) · GET /api/public/portfolios/{slug}/collaboration?enrollment&cursor [HTTPS · 443]
        metricsRouter->>+guard: throttleClient(client)
        guard-->>-metricsRouter: ok
        metricsRouter->>+metricsSvc: publicCollaboration(slug, enrollmentId, cursor) (I-79)
        metricsSvc->>metricsSvc: PortfolioSlug.parse(slug)
        metricsSvc->>+reader: collaboration(slug, enrollmentId, cursor)
        reader-->>-metricsSvc: CollaborationPage [0..1] · squad channels, DMs, review threads, events handled · the private #35;mentor channel excluded (I-17)
        metricsSvc-->>-metricsRouter: CollaborationPage · or NotFound
        metricsRouter-->>-web: 200 · or 404
        web-->>-recruiter: transcripts with an AI badge on every agent message (FR-54) · sanitized Markdown, raw HTML disabled (NFR-15)
    end
```

**Participant mapping (D-12)**

| Lifeline | SDD_04 class | Home | Layer / module |
|---|---|---|---|
| `Recruiter` (actor) | Recruiter (SDD_02 actor, UC-44); the same view is open to any visitor | — | — |
| `proxy : ReverseProxy` | *external*: Caddy / Nginx reverse proxy, single TLS ingress (ADR-022) | — | deployment |
| `web : WebApp` | *external*: Next.js web application, SSR server and browser bundle | — | `frontend/` route `/portfolio/[slug]` |
| `metricsRouter : MetricsRouter` | `MetricsRouter` «boundary»; `publicDeliverables`, `publicCollaboration` added by **I-79** (confirmed 2026-11-21; drawn in CD-28b) | CD-28b | `app/api/routers/metrics.py` |
| `guard : RequestGuard` | `RequestGuard` «boundary»; `throttleClient` added by **I-82** (confirmed 2026-11-21; drawn in CD-28a) | CD-28a | `app/api/security.py` |
| `metricsSvc : MetricsSvc` | `MetricsSvc` «service» (L5); `publicDeliverables`, `publicCollaboration` added by **I-79** (confirmed 2026-11-21) | CD-21c | `app/services/metrics.py` |
| `reader : PortfolioReader` | `PortfolioReader` «interface», read port (realized by `SqlAlchemyPortfolioReader`, read-only session) | CD-21c | `app/repositories/` |
| `objects : ObjectStore` | `ObjectStore` «interface» (realized by `S3ObjectStore`) | CD-25a | `app/services/ports/object_store.py` |

Operations used: `MetricsRouter.publicPortfolio` / `publicDeliverables` / `publicCollaboration` (I-79); `RequestGuard.throttleClient` (I-82); `MetricsSvc.publicPortfolio` / `publicDeliverables` / `publicCollaboration` (I-79); `PortfolioReader.publicBySlug` / `deliverables` / `collaboration`; `ObjectStore.presignGet`. Self-calls: `PortfolioSlug.parse`. Not SDD_04 operations: the HTTP requests, status codes and the proxy forward (labelled with protocol and port, D-6), the server rendering in the external web application, `ErrorMapper.toResponse` (the 404 inside the router's return).

**Walkthrough**

- **Steps 1–5 (ingress, ①):**
  - The proxy terminates TLS and routes the page path to Next.js (ADR-022, D-3).
  - The Next.js server calls the API on the internal compose network with **no cookies**, so the response can never depend on a viewer's session.
  - The route is public (R-2): no authentication, no CSRF (GET) and no role check. `RequestGuard.throttleClient` applies the `public_per_ip` rule to the client address (I-82); an exceeded limit is 429 with `Retry-After`.
- **Steps 6–9 (lookup, FR-84, FR-85):** MetricsSvc parses the slug (3 – 30 lowercase letters, digits or hyphens). `PortfolioReader.publicBySlug` reads only the projection and the latest snapshots (SEQ-44); it never computes. One answer, HTTP 404 "Portfolio not found", covers every unavailable case, so a visitor cannot tell which one applies or test which slugs exist:
  - a malformed slug (I-79);
  - an unknown slug;
  - a slug the learner has since changed (no redirect, I-18);
  - a Private portfolio;
  - a suspended or deleted account (FR-100).
  Withdrawn enrollments are never in the projection (FR-15, SEQ-44).
- **Steps 10–13 (avatar, response):** for a Public portfolio with an avatar, MetricsSvc presigns a short-lived GET URL (CD-25a). The router returns the view as JSON, or the 404 through `ErrorMapper`.
- **Steps 14–16 (render, UI-52, UI-53):**
  - Next.js server-renders the header (name, avatar, bio, skill tags, links), the enrollments with their status (In Progress / Completed), the tabs, the Overview and the Competency Metrics. Each chart has the numeric value or "Not yet available" (I-16), an accessible text equivalent and an expandable "How this is calculated" description for the snapshot's formula version.
  - The 404 page is `noindex` and identical for every case.
  - Server rendering keeps LCP within 2.5 s (NFR-01), and the page renders responsively down to 360 px. `Cache-Control: no-store` means switching to Private takes effect on the very next request.
- **Steps 17–27 (Code Deliverables, ②):**
  - The tab loads from the browser through the proxy, and **every tab request checks visibility again**: a portfolio made Private after the page loaded answers 404.
  - Merged PRs are shown as read-only, syntax-highlighted diffs with their revision history and review threads (FR-86). The diff viewer is a lightweight read-only renderer, not Monaco.
  - Every artifact shows its system timestamp and a "System-recorded" marker (FR-87 «S», UI-54). All of it comes from immutable records (FR-50).
  - QA results show only test names and categories, exactly as the learner saw them; hidden-test details never leave the server (FR-48, NFR-22).
- **Steps 28–38 (Collaboration Logs, ③):**
  - Squad channel and DM transcripts, review threads and handled events are paged by cursor; each page checks visibility again.
  - Every agent message carries the AI badge (FR-54). Content is rendered as sanitized Markdown with raw HTML disabled (NFR-15).
  - The private **#mentor** channel is excluded (**I-17**).

**Design notes**

- **No selective hiding.** The whole portfolio is either Public or Private (FR-85), so the reader filters only by enrollment status (withdrawn enrollments are not in the projection) and by the #mentor rule. It never filters by individual artifact.
- **Read-only path.** No Unit of Work, no row lock and no write port is reached (CD-21c SOLID row D; CD-26 §2.7 row 43). The reader uses a read-only session at READ COMMITTED.
- **Recruiter actor.** The Recruiter is the SDD_02 actor for UC-44. The same view is available to learners and administrators.

**Traceability**

| Element | Requirements | ADRs / design |
|---|---|---|
| Public URL, slug rules, one 404 | FR-84, FR-85, UI-55, FR-100 | I-18, I-79, CD-21c `PortfolioSlug` |
| SSR through the single ingress, performance | §2.4 (Next.js), NFR-01 | ADR-022 |
| Public-route throttle | NFR-17 | I-82, CD-25a `RateLimiter` |
| Tabs: Overview, Code Deliverables, Collaboration Logs, Competency Metrics | FR-86, UI-52 | I-79, CD-21c `PortfolioReader` |
| Charts with formula descriptions | UI-53, App. B | ADR-014, I-16 |
| Integrity markers, immutable sources | FR-87 «S», UI-54, FR-50 | — |
| AI badge, sanitized rendering, #mentor excluded | FR-54, NFR-15, FR-60 | I-17 |
| Avatar URL | FR-84 | ADR-005, CD-25a `ObjectStore.presignGet` |
| Withdrawn enrollments excluded | FR-15, FR-83 | SEQ-44, I-80 |
| Classes | — | ADR-029, ADR-031, ADR-032 (CD-21c, CD-25a, CD-28a/b) |

---

## 11.3 Amendments Raised by Phase 9 (I-79 – I-82, confirmed 2026-11-21)

As with I-57 – I-78, the amendments are stated here, in the SDD_04 index §11 and in CD-28 §6. **Confirmed by the team 2026-11-21 with the Phase 9 lock.** I-79 and I-82 are drawn in CD-28b and CD-28a, and I-81's edge in CD-00b (all re-rendered 2026-11-21 with mermaid-cli 11.16.0); I-80 is applied to the SEQ-43 walkthrough wording. The locked CD-21c, CD-25a and CD-26c text stays as is (as I-53).

| # | Amendment | Why | SDD_04 signature / text sync |
|---|---|---|---|
| I-79 | **Public tab operations and one 404 for a malformed slug.** `MetricsRouter.publicDeliverables(slug, enrollmentId) DeliverablesPage` (GET `/api/public/portfolios/{slug}/deliverables?enrollment`) and `publicCollaboration(slug, enrollmentId, cursor: Cursor [0..1]) CollaborationPage` (GET `/api/public/portfolios/{slug}/collaboration?enrollment&cursor`), guard T per client (I-82); «call» `MetricsSvc.publicDeliverables(slug: str, enrollmentId) DeliverablesPage [0..1]` and `publicCollaboration(slug: str, enrollmentId, cursor) CollaborationPage [0..1]`, which parse the slug and call `PortfolioReader.deliverables` / `collaboration`. The three public `MetricsRouter` operations take the slug as path text (`slug: str`); MetricsSvc parses it, and a slug `PortfolioSlug.parse` rejects is `NotFound` (404), not 422: an exception to R-4 for public slug routes, so the format check reveals nothing (FR-85, I-18). | `PortfolioReader` already has `deliverables` and `collaboration`, but no service or router operation reached them (R-1: routers never call a read port) | CD-21c `MetricsSvc` (+2 operations, index §11); CD-28b `MetricsRouter` (+2 operations, `publicPortfolio(slug: str)`; re-rendered 2026-11-21); CD-28 §4 two route rows; R-4 exception |
| I-80 | **Projection status through the recompute job.** `MetricsSvc.onEnrollmentStatus(enrollmentId, status)` writes no projection row in the producer's transaction; it ensures one pending `metric_recompute`, and `recompute` applies the status: Withdrawn → `remove`; otherwise the upserted projection carries the status from `EnrollSvc.summary` (I-81). | SEQ-43's final-sprint transaction already holds job rows at rank 100 (`cancelPending`) when the `EnrollmentCompleted` handler runs; an upsert of the projection there would lock rank 90 after 100 and fail the CD-26a guard (`LockOrderViolation`, ADR-033). A completion always comes with the final sprint's `sprint_closed` input, so the projection shows Completed after that recompute | CD-21c operation table row `onEnrollmentStatus` (index §11); index §3.2 row `EnrollmentCompleted`, `EnrollmentWithdrawn` → MetricsSvc; SEQ-43 walkthrough sentence (steps 62–68) reworded 2026-11-21: "ensure the recompute that updates the projection status (I-80)"; no diagram change |
| I-81 | **`EnrollSvc.summary(enrollmentId) EnrollmentSummary`** (query, no lock: learner id, status, simulation title, track) and the downward edge **MetricsSvc → EnrollSvc** «call» `summary` (L5 → L2, ADR-032 rule 1). | The projection needs the enrollment's status, learner, simulation and track; `MetricsUnitOfWork` exposes no enrollment repository (I-55), and `EnrollSvc.access` needs a learner id the job does not have | CD-26c `EnrollSvc` (+1 query, index §11); CD-26 §2.5 MetricsSvc row "Calls" + EnrollSvc; CD-00b edge MetricsSvc → EnrollSvc (drawn and re-rendered 2026-11-21) |
| I-82 | **Public-route throttle.** `RequestGuard.throttleClient(client: ClientInfo) None` applies the new `RateRule` `public_per_ip` (subject = client IP; limit configurable, default the `api_per_user` value, 100 / 1 min) to the public `MetricsRouter` routes. | CD-28 §4 listed "T (per IP)" for `publicPortfolio`, but `throttle(claims)` needs access claims and no rule covered an anonymous caller (NFR-17) | CD-28a `RequestGuard` (4 → 5 operations; re-rendered 2026-11-21); CD-25a rule table (+1 row, index §11); CD-28 §4 guard column |

## 11.4 Validation (Phase 9, rev. 2)

| Check | SEQ-44 | SEQ-46 |
|---|---|---|
| mermaid-cli 11.16.0 render | OK | OK |
| Messages (`autonumber` steps, read from the rendered SVG) | 39 | 38 |
| D-10: activation bars, all at nesting level 0 | 18 / 18 | 17 / 17 |
| D-11: ephemerals with «create» and X | — (`jobUow`, `producerUow` permanent) | — (read-only, no Unit of Work) |
| D-9: SDD_04 / CD-28 lifelines + external | 12 + 0 | 6 + 2 (+ actor) |
| Every operation exists in SDD_04, CD-28 or I-57 – I-82 | yes | yes |
| `#` written as `#35;` in message text | — | yes |
| Lock order as acquired (ADR-033, CD-26 §2.7) | producer ranks → 100 · 90 → 90 → 100 | no locks |
