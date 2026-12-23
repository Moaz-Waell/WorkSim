# WorkSim — SDD §4, Step 4A: Database ERD (PostgreSQL)

> **Milestone:** Week 7 — Preliminary Design · **Deliverable 4, Step 4A of 2** (4A ERD → 4B class diagrams) · **Status:** Step 4A approved and locked 2026-11-17; **rev. 2 (2026-11-18): schema validation pass** (§18.1), **approved by the team 2026-11-18 — Step 4A (ERD, SQL DDL, Data Dictionary) officially locked.**
> **Baseline:** `WorkSim_SRS_v1.1.md` (rev. g) · `ARCHITECTURE.md` (ADR-001 – ADR-031) · SDD_01 rev. 3.1 · SDD_02 rev. 5 · SDD_03 (28 Core diagrams, locked).
> **Layer:** this is the persistence model in `infrastructure/orm/` (ADR-031). It is designed for PostgreSQL and contains no business behaviour. The pure domain model (`domain/`) is Step 4B; repositories in `infrastructure/repositories/` translate between the two.
> **Validation:** every diagram renders with mermaid-cli 11.17.1. The full DDL (`SDD_04a_schema.sql`, delivered with this review and generated from the same source as these diagrams) was applied to PostgreSQL 16 with `ON_ERROR_STOP`, followed by a constraint smoke test (§18) and, in rev. 2, a full validation pass: every CHECK, every trigger and a fully populated account-erasure cascade (§18.1).

> **Files:** this index (conventions, overview, enums, storage, integrity rules, validation, decisions) plus three part files, as in SDD_03 (D-7): `claude/SDD_04a1_ERD_Identity_Content_Enrollment_Kanban.md` (§3–§6), `claude/SDD_04a2_ERD_Workspace_Review_Chat_Scheduling.md` (§7–§10), `claude/SDD_04a3_ERD_Quiz_Metrics_Admin_Certification.md` (§11–§14). Section numbers are continuous across the files.

**Size:** 82 tables · 642 columns · 144 foreign keys · 59 enum types · 36 append-only tables · 5 lifecycle-frozen tables.

## 1. Conventions

| # | Rule |
|---|---|
| E-1 | **Names:** `snake_case`, plural table names, singular column names. FK columns end in `_id`; constraint names `pk_`, `fk_<table>_<column>`, `ux_` (unique index), `ix_` (index), `ck_` (CHECK). |
| E-2 | **Primary keys:** `uuid` (`gen_random_uuid()`) for entities, so URLs and API ids are not guessable. `bigint GENERATED ALWAYS AS IDENTITY` where the order itself matters: `jobs` (FIFO and queue position, FR-40), `messages` (resync `id > last_message_id`, FR-63), `metric_inputs` (ADR-029 watermark) and other high-volume logs. Pure link tables use composite PKs. |
| E-3 | **Time:** wall-clock instants are `timestamptz` (`*_at`). **Business-time instants** (ADR-028) are `bigint` business seconds since the enrollment's `clock_origin_at`, suffixed `_b` (`soft_deadline_b`, `business_due`, `announced_b`, …). Durations in authored content use the same unit (`deadline_offset_b`, `window_start_b`, `resolve_target_b`). |
| E-4 | **Generalization → single table** (approved Q3, Q6): `users` (by `role`), `tickets` (by `type`), and also `one_time_tokens` (`purpose`), `test_runs` (`kind`) and `messages` (`author`). Subtype-only columns are nullable and guarded by CHECK constraints such as `(owner = 'peer') = (assignee_member_id IS NOT NULL)`. |
| E-5 | **Multi-tenancy (SI-04):** every enrollment-scoped table carries `enrollment_id` directly or through a composed parent, and every repository query filters by it. |
| E-6 | **ON DELETE policy:** `CASCADE` = UML composition (the part dies with its whole; this is also the NFR-18 purge path). `RESTRICT` = reference to authored content (or certification data) that must outlive the referrer. `NO ACTION DEFERRABLE INITIALLY DEFERRED` = protective reference **inside one enrollment** whose both ends die in the same erasure cascade (`tickets.sprint_id`, `tickets.assignee_member_id`, `channels.default_owner_id`, `working_copies.base_revision_id`, `pr_revisions.base_revision_id`): a stray delete is still rejected at commit, but the cascade never depends on PostgreSQL's internal trigger order (§18.1). `SET NULL` = optional, non-owning reference (author of content, rotated-from token, proctor). Nothing in the runtime cascades into authored content. |
| E-7 | **Append-only (FR-50, NFR-19):** enforced twice. Repositories expose no update or delete for these tables, and a `BEFORE UPDATE OR DELETE` trigger (`forbid_mutation()`) raises an error. The only bypass is the erasure job, which runs `SET LOCAL worksim.erasure = 'on'` inside its transaction (NFR-18). |
| E-8 | **Lifecycle-frozen rows:** `test_runs`, `event_instances`, `quiz_attempts`, `exam_attempts` and `simulation_versions` change while in progress and freeze once terminal. Trigger `freeze_when_terminal(status, one-way flags, terminal…)` rejects any later update or delete (same erasure bypass), except that a listed boolean flag may go false → true: `test_runs.superseded` and `test_runs.first_qa_run`, which `ReviewSvc` sets after the worker has recorded the terminal status (SEQ-02, SEQ-30). |
| E-9 | **Enums** are PostgreSQL `ENUM` types (§15). New values are added with `ALTER TYPE … ADD VALUE` in an Alembic migration. |
| E-10 | **FK indexes:** every FK column is indexed, either by a listed index whose first column is the FK, or by an automatic `ix_<table>_<column>_fk` index in the DDL. |
| E-11 | **Diagram notation:** the ERDs use crow's foot. Column comments show `NULL` for nullable columns (everything else is `NOT NULL`), `identity`, `generated` and short notes. Boxes without attributes are tables defined in another sub-diagram. The relationship label is the FK column. |

## 2. ERD-00 — Backbone Overview

Ownership paths between the main tables only (no attributes, no secondary FKs). Each domain sub-diagram below shows every column and every FK.

```mermaid
erDiagram
    users ||--o{ shift_window_versions : "has history"
    users ||--o{ enrollments : "enrolls in"
    users ||--o| portfolios : "owns"
    simulations ||--o{ simulation_versions : "publishes"
    simulation_versions ||--o{ enrollments : "pinned by"
    simulation_versions ||--o{ sprint_templates : "authors"
    enrollments ||--|{ squad_members : "staffs"
    enrollments ||--|{ sprints : "runs"
    enrollments ||--|{ channels : "opens"
    enrollments ||--|o repositories : "owns"
    enrollments ||--o{ jobs : "schedules"
    enrollments ||--o{ metric_inputs : "records"
    enrollments ||--o| portfolio_projections : "projected as"
    sprints ||--o{ tickets : "contains"
    sprints ||--o{ event_instances : "injects"
    sprints ||--o| knowledge_checks : "closes with"
    event_instances ||--o| tickets : "raises incident"
    repositories ||--|{ main_revisions : "versions main"
    tickets ||--o| working_copies : "edited in"
    tickets ||--o| pull_requests : "submitted as"
    working_copies ||--o{ test_runs : "visible runs"
    pull_requests ||--|{ pr_revisions : "revisions"
    pr_revisions ||--o{ test_runs : "gate and QA runs"
    pr_revisions ||--o| review_rounds : "reviewed in"
    review_rounds ||--o{ review_comments : "comments"
    channels ||--o{ messages : "carries"
    knowledge_checks ||--o{ quiz_attempts : "attempts"
    metric_inputs }o--o{ metric_snapshots : "folded into"
    portfolios ||--o{ portfolio_projections : "shows"
    enrollments ||--o{ exam_bookings : "books [C]"
    exam_bookings ||--o| exam_attempts : "sits [C]"
    exam_attempts |o--o| certificates : "earns [C]"
```

## 15. Enum Types

| Type | Values |
|---|---|
| `user_role` | `learner`, `administrator`, `proctor` |
| `account_status` | `active`, `suspended`, `pending_deletion` |
| `ui_theme` | `system`, `light`, `dark` |
| `token_purpose` | `email_verification`, `password_reset` |
| `idp_provider` | `google`, `linkedin` |
| `data_request_kind` | `export`, `deletion` |
| `request_status` | `requested`, `processing`, `completed`, `failed` |
| `security_event_kind` | `forbidden_request`, `rejected_subscription`, `csrf_failure` |
| `version_status` | `draft`, `published` |
| `difficulty` | `beginner`, `intermediate`, `advanced` |
| `track_type` | `frontend`, `backend` |
| `sandbox_image` | `fe_node`, `be_python` |
| `ticket_type` | `story`, `bug`, `incident`, `buffer` |
| `ticket_owner` | `learner`, `peer` |
| `test_suite_kind` | `visible`, `hidden` |
| `event_type` | `external_service_outage`, `upstream_dependency_delay`, `scope_adjustment`, `teammate_handoff`, `breaking_schema_update`, `qa_bug_report` |
| `agent_role` | `project_manager`, `product_owner`, `scrum_master`, `tech_lead`, `peer_developer`, `qa_automation`, `technical_mentor` |
| `enrollment_status` | `onboarding`, `active`, `paused`, `completed`, `withdrawn` |
| `pause_reason` | `inactivity`, `planned_leave` |
| `decision_kind` | `sprint_planned`, `scope_change`, `event`, `approval`, `merge`, `learner_returned`, `sprint_closed`, `simulation_completed`, `other` |
| `sprint_status` | `planned`, `active`, `closed` |
| `kanban_column` | `backlog`, `to_do`, `in_progress`, `code_review`, `in_qa`, `done` |
| `transition_code` | `T1`, `T2`, `T3`, `T4`, `T5`, `T6`, `T7`, `T8`, `F1`, `F2`, `P1` |
| `activity_kind` | `created`, `transition`, `flag_set`, `flag_cleared`, `overdue`, `carried_over` |
| `actor_kind` | `learner`, `agent`, `system` |
| `main_source` | `starter`, `merge`, `event_patch` |
| `wc_status` | `active`, `archived` |
| `file_resolution` | `keep_mine`, `take_main`, `edit_manually` |
| `run_kind` | `visible`, `gate`, `qa` |
| `gate_purpose` | `submission`, `revalidation` |
| `run_status` | `queued`, `running`, `passed`, `failed`, `time_limit_exceeded`, `out_of_memory`, `process_limit` |
| `test_outcome` | `passed`, `failed`, `error`, `skipped` |
| `pr_status` | `open`, `withdrawn`, `merged` |
| `revision_event_kind` | `gate_passed`, `gate_failed`, `review_scheduled`, `approved`, `changes_requested`, `changes_requested_final`, `approval_carried_forward`, `needs_update`, `revalidated`, `withdrawn`, `qa_passed`, `qa_failed`, `qa_superseded`, `merged` |
| `round_kind` | `llm`, `gate_only` |
| `verdict` | `approve`, `request_changes`, `changes_requested_final` |
| `severity` | `blocking`, `non_blocking` |
| `channel_kind` | `general`, `dev_team`, `qa_testing`, `mentor`, `dm` |
| `message_status` | `delivered`, `queued`, `answered` |
| `guardrail_outcome` | `passed`, `regenerated`, `fallback` |
| `guardrail_rule` | `code_length`, `solution_overlap` |
| `tool_outcome` | `executed`, `rejected`, `invalid` |
| `llm_provider` | `gemini`, `groq` |
| `llm_outcome` | `ok`, `retried`, `failed_over`, `failed` |
| `job_kind` | `visible_run`, `gate_run`, `qa_run`, `review_round`, `revalidate_open_prs`, `peer_progress`, `peer_status_post`, `sm_acknowledge_blocker`, `assign_alternative_work`, `sprint_planning`, `sprint_gate_check`, `sprint_summary`, `standup_prompt`, `deadline_check`, `overdue_nudge`, `inactivity_check`, `release_queued`, `queued_reply`, `chat_reply_watchdog`, `event_fire`, `incident_announcement`, `event_hold_release`, `metric_recompute`, `send_email`, `email_digest`, `data_export`, `account_erasure`, `exam_no_show_check` |
| `job_status` | `pending`, `running`, `done`, `failed`, `suspended`, `cancelled` |
| `timing_mode` | `immediate`, `business_offset`, `shift_anchored` |
| `event_status` | `scheduled`, `deferred`, `skipped`, `fired`, `resolved` |
| `signal_kind` | `ack`, `action`, `comms` |
| `attempt_status` | `in_progress`, `submitted` |
| `metric_input_kind` | `gate_result`, `review_round`, `qa_result`, `pr_merged`, `ticket_done`, `event_resolved`, `sprint_closed`, `standup_prompted`, `standup_answered` |
| `metric_code` | `mt1`, `mt2`, `mt3`, `mt4`, `mt5`, `mt6`, `mt7` |
| `visibility` | `private`, `public` |
| `notification_type` | `review_verdict`, `qa_result`, `gate_result`, `mention`, `incident`, `overdue_nudge`, `queued_replies_released`, `sprint_transition`, `knowledge_check_ready`, `update_from_main`, `dependency_done`, `simulation_resumed`, `account` |
| `center_status` | `active`, `inactive` |
| `slot_status` | `open`, `cancelled` |
| `booking_status` | `booked`, `cancelled`, `checked_in`, `completed`, `no_show` |
| `exam_attempt_status` | `in_progress`, `submitted`, `graded` |
| `focus_event_kind` | `focus_loss`, `tab_switch`, `fullscreen_exit` |

## 16. Storage Placement (PostgreSQL vs S3 vs Redis)

### 16.1 PostgreSQL (system of record)

Everything in this document. Notable placements:
- **Draft code** (`working_copy_files`, `test_run_files`) is in PostgreSQL so each 2 s autosave is one small transactional row update (ADR-024).
- **Manifests, diffs and metadata** of `main` revisions and PR revisions are in PostgreSQL (`manifest`, `snapshot_manifest`, `unified_diff`, `incremental_diff`). The queries in SEQ-22, SEQ-26 and SEQ-31 ("files changed on main since the base", diff summaries) and the portfolio's Code Deliverables tab (SEQ-46) read them without touching S3.
- **Retention:** `jobs` rows that are `done` or `cancelled` are purged after 30 days; `failed` jobs are kept for the dashboard (FR-99). `audit_log_entries` and `security_events` are kept for 1 year (NFR-19). Everything else lives as long as its owner.

### 16.2 S3-compatible object storage (immutable or large objects)

| Key prefix | Content | Written by | Referenced from |
|---|---|---|---|
| `content/{version_id}/…` | starter code, test suites (visible and hidden), reference solutions, Genesis artifacts (BPMN SVG + text), event patch files, API contract | content publication (FR-101) | `version_tracks`, `test_suites`, `reference_solutions`, `genesis_artifacts`, `event_templates.effects` |
| `repos/{enrollment_id}/blobs/{sha256}` | content-addressed file blobs of `main` revisions, PR snapshots, QA/re-validation candidates | SEQ-26, SEQ-30, SEQ-31, SEQ-40 | `main_revisions.manifest`, `pr_revisions.snapshot_manifest`, `test_runs.candidate_manifest` |
| `avatars/{user_id}/{uuid}` | profile images (PNG/JPG/WebP ≤ 2 MB, FR-10) | IdentitySvc | `users.avatar_key` |
| `exports/{user_id}/{request_id}.json` | personal data export, expires after 7 days (FR-11) | `data_export` job | `data_requests.export_key` |

- Blobs are written **before** the referencing transaction commits. An aborted transaction leaves only unreferenced blobs, which a weekly sweep removes (SEQ-26 design note).
- Per-enrollment blob prefixes make erasure a prefix delete (NFR-18). `main` r0 points to the version's starter blobs instead of copying them (SEQ-13).
- Objects are never overwritten: a new content hash is a new key.

### 16.3 Redis (transient only; losing Redis loses no durable state)

| Key / channel | Purpose | TTL | Source |
|---|---|---|---|
| `rl:login:ip:{ip}` | 20 login attempts / min per IP | 60 s | NFR-17, SEQ-08 |
| `rl:user:{user_id}` | 100 requests / min per user (REST + WS frames) | 60 s | NFR-17, SEQ-32 |
| `auth:fail:{user_id}`, `auth:lock:{user_id}` | 5 failures / 15 min, 15-min lockout | 15 min | FR-05, SEQ-08 |
| `runs:{user_id}` (sorted set) | 20 visible runs per rolling 10 min | 10 min | FR-40, SEQ-23 |
| `presence:{enrollment_id}:{user_id}` | socket presence | 60 s, refreshed every 25 s | UI-39, SEQ-05 |
| `enrollment:{id}`, `user:{id}` (Pub/Sub) | worker → API events, session revocation | — | ADR-020, SEQ-05 |
| `chat:buf:{channel_id}` | recent-message cache for context assembly | 1 h | §2.4.5 |

## 17. Integrity Rules Enforced in Services

PostgreSQL cannot express these as declarative constraints. The owning service enforces each one inside the transaction listed, under the row lock shown in SDD_03.

| Rule | Source | Enforced by |
|---|---|---|
| At most 2 active enrollments per learner (the "1 per simulation" part is `ux_en_one_active_per_sim`) | FR-14 | `EnrollSvc.enroll`, `users` row lock (SEQ-13) |
| `enrollments.learner_id` and `portfolios.user_id` refer to a `learner`; `exam_access_codes.validated_by` to a `proctor` | FR-09 | services + RBAC |
| Tables of a published version are never modified; edits create a new version | FR-101, ADR-018 | AdminSvc (the version row itself is frozen by trigger) |
| An event fires only from Sprint 2, at most 2 per sprint (one unresolved at a time is `ux_ei_one_unresolved`) | FR-72 | `EventSvc` guards (SEQ-40) |
| WIP ≤ 2 learner tickets In Progress | FR-23 | `KanbanSvc.move_ticket` (ticket lock, `ix_tk_wip`) |
| Only Appendix A transitions | FR-22 | `KanbanStateMachine` (Step 4B) |
| Shift window: one change per 7 days, effective next business day | FR-19, ADR-030 | `ClockSvc` (latest `shift_window_versions.created_at`) |
| Slug changes at most once per 30 days | FR-84 | `portfolios.slug_changed_at` check in MetricsSvc/IdentitySvc |
| A comment can be resolved only after a reply exists | FR-47(d) | `ReviewSvc.resolve` (SEQ-28) |
| Peer squad covers the complementary track | FR-13 | `EnrollmentFactory` |
| Exam: booking only for a Completed enrollment; retake ≥ 14 days after a fail; ≤ 3 attempts (the 3 is also `ck_ea_attempts`) | FR-90, FR-95 | `CertSvc` |
| A QA Bug ticket (with a parent) has no working copy or PR of its own | SEQ-30 note | `SnapshotSvc.open_working_copy` |
| A message's `body_md`, `author` and `card` never change after insert; only `status` moves (`delivered`, or `queued` → `answered`) | FR-50, FR-63 | `ChatSvc` (repository exposes a status update only) |
| Every question / exam question has at least one correct option (at most one is `ux_ao_one_correct` / `ux_eao_one_correct`) | FR-78, FR-94 | `AdminSvc.publish_version` |
| **Account erasure sequence (NFR-18)**, one transaction with `SET LOCAL worksim.erasure = 'on'`: (1) for each certificate of the learner insert `certificate_revocations` ("Revoked – holder record removed") and set `payload` and `signature` to NULL; (2) set `ip` to NULL in `audit_log_entries` / `security_events` / `code_validation_attempts` rows of the user (I-24); (3) `DELETE FROM users` — CASCADE removes everything the account composes; then (4) delete the S3 prefix `repos/{enrollment_id}/` and the user's avatar and exports | NFR-18, FR-11, FR-100, I-24 | `account_erasure` job |
| Administrator and proctor accounts are removed only through the same erasure job: their `SET NULL` references sit in append-only or frozen rows (`code_validation_attempts`, `exam_attempts`), which only the erasure bypass may update | FR-100, FR-102 | `account_erasure` job |

## 18. Validation Record

| Check | Result |
|---|---|
| mermaid-cli 11.17.1 render of ERD-00 – ERD-12 | 13 / 13 OK |
| `psql -v ON_ERROR_STOP=1 -f SDD_04a_schema.sql` on PostgreSQL 16 | OK: 82 tables, 144 FKs, 83 CHECKs, 242 indexes, 41 triggers (rev. 2) |
| Smoke test: proctor without center | rejected by `ck_users_proctor_center` |
| Smoke test: update a published version | rejected by `freeze_when_terminal` |
| Smoke test: second active enrollment in the same simulation | rejected by `ux_en_one_active_per_sim` |
| Smoke test: update an audit entry | rejected by `forbid_mutation` |
| Smoke test: delete with `worksim.erasure = on` | allowed |
| Smoke test: second pending `metric_recompute` with the same dedupe key | rejected by `ux_job_dedupe` |
| Smoke test: slug `Bad Slug` | rejected by `ck_pf_slug` |
| Smoke test: Bug ticket with neither parent nor origin event | rejected by `ck_tk_bug_origin` |
| Smoke test: erase a learner holding an enrollment, squad member, sprint, peer ticket and channel (`worksim.erasure = on`) | full cascade succeeds (no `RESTRICT` blocks it); the audit entry survives |

### 18.1 Validation Pass (rev. 2, 2026-11-18)

Run on PostgreSQL 16 against the regenerated `SDD_04a_schema.sql` (82 tables, 642 columns, 144 FKs, 83 CHECK constraints, 242 indexes, 41 triggers), after Data Dictionary Parts 1 – 3, the Part 2 correction, SRS rev. g and I-20 – I-24. **Reviewed and approved by the team on 2026-11-18, together with all four fixes below.**

| Check | Result |
|---|---|
| Documentation sync: Dictionary Parts 1 – 3 vs DDL | 82 / 82 tables, 642 / 642 columns, same order. The Part 2 correction (`review_comments.downgraded` is generated) already matched the DDL. SRS rev. g (NFR-24 folder layout) and I-20 – I-24 need no DDL change; all five are reflected (`ck_tk_bug_origin`, `shift_window_versions.user_id`, single `test_runs`, append-only `pr_revisions` + `pr_revision_events`, FK-less logs). |
| **Defect 1 — `ck_pf_slug` was case-insensitive.** `slug` is `citext`, so `slug ~ '…'` matched case-insensitively and accepted `Upper-Slug` (FR-84 allows lowercase only). | **Fixed:** `slug::text ~ '^[a-z0-9-]{3,30}$'`. `Upper-Slug` and `ab` now rejected. |
| **Defect 2 — `ck_msg_queued` left `answered` unconstrained.** Any message, including agent messages, could be `answered`, with or without `queued_for_member_id`. | **Fixed:** `(status IN ('queued','answered')) = (queued_for_member_id IS NOT NULL) AND (status = 'delivered' OR author = 'learner')`: only learner messages are queued or answered, and an answered message keeps the agent that answered it. New `ck_msg_routed`: `routed_member_id` only on learner messages. |
| **Defect 3 — freeze trigger blocked SEQ-30.** SEQ-02 records the terminal `test_runs` status first; `ReviewSvc` then sets `superseded` / `first_qa_run` in the same transaction, which `freeze_when_terminal` rejected (`test_runs row is frozen in state failed`). | **Fixed:** `freeze_when_terminal` takes a list of one-way flags; for `test_runs`, `superseded` and `first_qa_run` may go false → true after the terminal state. Any other change, a flag change combined with another column, clearing a flag, or a delete is still rejected. |
| **Defect 4 — erasure relied on trigger order.** With `RESTRICT`, PostgreSQL checks a deleted parent in the next round of cascade triggers; a cascade succeeds only if every referencing row is deleted in an earlier or the same round. A minimal schema (A cascades to B and C, C cascades to D, D `RESTRICT`s B) fails `DELETE FROM a` on PostgreSQL 16 with `RESTRICT` and with plain `NO ACTION`. WorkSim's erasure passed only because every intra-enrollment referrer happened to be one level up from its target. | **Fixed:** the five intra-enrollment FKs are `NO ACTION DEFERRABLE INITIALLY DEFERRED` (E-6); the toy case and the WorkSim cascade both succeed, and orphaning deletes are still rejected at commit. |
| Account erasure, fully populated learner (73 tables with rows: enrollment, 3 squad members, peer ticket, held peer ticket, QA bug, incident, 2 working copies on different `main` revisions, PR revision, gate + QA runs, review round/comment/replies/resolution, `main` r0 → event patch → merge, 2 channels, queued → answered message, quiz attempt, metrics, portfolio, notifications, completed exam with signed certificate) | Erasure job (§17 sequence) commits. Remaining rows: authored content, centers/slots/exam bank, the certificate as id + revocation only (`payload`, `signature`, `exam_attempt_id` NULL), and the audit/security entries with bare uuid and NULL `ip`. 0 enrollment-scoped rows left. |
| Proctor removal | Without `worksim.erasure` rejected (`code_validation_attempts` is append-only); with it, `exam_attempts.proctor_id`, `code_validation_attempts.proctor_id` and `exam_access_codes.validated_by` become NULL. |
| CHECK constraints | 89 negative cases covering all 83 CHECKs: each rejected by exactly the expected constraint; the seed exercises the valid side of every CHECK. |
| Append-only triggers (36 tables) | UPDATE and DELETE rejected on all 36; both allowed under `worksim.erasure = 'on'` (deletes of `certificates` / `signing_keys` remain blocked by their `RESTRICT` FKs, as intended). |
| Lifecycle-frozen triggers (5 tables) | Terminal rows reject UPDATE and DELETE; open rows update normally (`queued → running → passed`, `fired`, `in_progress → submitted`); one-way flags as above; erasure bypass works. |
| Generated columns | `quiz_attempts.is_score_of_record`, `exam_attempts.passed`, `review_comments.downgraded` computed correctly. |
| Deferred FKs still protect | Deleting a sprint with tickets, a squad member that owns a channel or a peer ticket, outside erasure: rejected at commit by the respective FK. |
| Legacy smoke test (§18) | Unchanged: 6 / 6 expected rejections. |

## 19. Decisions Raised by Step 4A

| # | Item | Proposal |
|---|---|---|
| I-20 | **Event-created Bug tickets.** The Intermittent QA Bug Report event (FR-71) creates a Bug for an edge case of work that is already Done, so it has no open parent to be fixed through (SEQ-30 assumes a parent). | A Bug ticket has a parent (QA failure) **or** an origin event (`ck_tk_bug_origin`). An event Bug without a parent follows the normal working-copy → PR → QA path like a Story. |
| I-21 | **Where the shift window lives.** FR-10 puts it in the learner's profile, but the clock is per enrollment (ADR-028), and a learner can hold 2 enrollments. | The shift window belongs to the **learner** (`shift_window_versions.user_id`) and drives the clocks of all their enrollments. Confirming unchanged values in a second onboarding creates no new version (ADR-030). |
| I-22 | **SandboxRun mapping.** The plan suggested class-table inheritance for SandboxRun. | One `test_runs` table with `kind` and per-kind CHECKs, because SEQ-02 records every run kind through one insert path and the per-kind columns are few. Step 4B keeps the UML generalization. |
| I-23 | **Revision status as events.** FR-50 makes revisions immutable, but a revision's status changes (gate → review → QA → merged). | `pr_revisions` stays strictly append-only. Its lifecycle is the ordered `pr_revision_events` trail, and the current status is derived from the latest event (UI-47 timeline). |
| I-24 | **Pseudonymous logs.** `audit_log_entries` and `security_events` must outlive account erasure (1-year retention) but hold a user id. | No FK to `users`. On erasure the job nulls `ip` and keeps the bare uuid, which no longer resolves to a person. |
