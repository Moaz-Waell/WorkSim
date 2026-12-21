# WorkSim — SDD §4, Step 4A: Database ERD — ERD-05 – ERD-08

> Part of `claude/SDD_04a_Database_ERD.md` (index: conventions E-1 – E-11, ERD-00 overview, enums, storage placement, integrity rules, validation, decisions). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-031. Every diagram is rendered with mermaid-cli 11.17.1. **rev. 2 (2026-11-18):** schema validation pass, see index §18.1.

## 7. ERD-05 — Workspace, Versioning & Sandbox Runs

`main` revisions and PR snapshots are manifests in PostgreSQL pointing at content-addressed blobs in S3; draft working copies live entirely in PostgreSQL (ADR-024). `test_runs` stores every sandbox run.

```mermaid
erDiagram
    enrollments ||--o| repositories : "enrollment_id"
    repositories ||--o{ main_revisions : "repository_id"
    main_revisions o|--o{ main_revisions : "parent_id"
    pr_revisions o|--o{ main_revisions : "source_pr_revision_id"
    event_instances o|--o{ main_revisions : "source_event_id"
    tickets ||--o| working_copies : "ticket_id"
    enrollments ||--o{ working_copies : "enrollment_id"
    main_revisions ||--o{ working_copies : "base_revision_id"
    working_copies ||--o{ working_copy_files : "working_copy_id"
    working_copies ||--o{ paste_events : "working_copy_id"
    enrollments ||--o{ test_runs : "enrollment_id"
    working_copies o|--o{ test_runs : "working_copy_id"
    pr_revisions o|--o{ test_runs : "pr_revision_id"
    main_revisions o|--o{ test_runs : "candidate_revision_id"
    test_suites ||--o{ test_runs : "suite_id"
    test_runs ||--o{ test_run_files : "test_run_id"
    test_runs ||--o{ test_case_results : "test_run_id"
    repositories {
        uuid id PK
        uuid enrollment_id FK, UK
        integer head_seq
        timestamptz updated_at
    }
    main_revisions {
        uuid id PK
        uuid repository_id FK
        integer seq
        uuid parent_id FK "NULL"
        main_source source
        jsonb manifest "path → sha256, size"
        text[] changed_paths "vs parent (SEQ-31)"
        smallint file_count
        integer total_bytes
        uuid source_pr_revision_id FK "NULL"
        uuid source_event_id FK "NULL"
        timestamptz created_at
    }
    working_copies {
        uuid id PK
        uuid ticket_id FK, UK
        uuid enrollment_id FK
        uuid base_revision_id FK
        integer state_version
        integer passing_state_version "NULL; Submit PR enabled when = state_version"
        wc_status status
        timestamptz stale_since "NULL; base behind main (FR-42)"
        timestamptz created_at
        timestamptz archived_at "NULL"
    }
    working_copy_files {
        uuid working_copy_id PK, FK
        text path PK
        text content
        boolean is_deleted
        integer revision
        timestamptz saved_at
        uuid saved_session "refresh-token family"
        file_resolution resolution "NULL; FR-42"
    }
    paste_events {
        bigint id PK "identity"
        uuid working_copy_id FK
        text path
        integer char_count
        timestamptz occurred_at
    }
    test_runs {
        uuid id PK
        uuid enrollment_id FK
        run_kind kind "discriminator"
        gate_purpose gate_purpose "NULL"
        uuid working_copy_id FK "NULL"
        integer state_version "NULL"
        uuid pr_revision_id FK "NULL"
        uuid candidate_revision_id FK "NULL; main M of the candidate"
        jsonb candidate_manifest "NULL"
        uuid suite_id FK
        sandbox_image image
        run_status status
        boolean lint_passed "NULL"
        text output "NULL; ≤ 64 KB"
        boolean output_truncated
        boolean first_qa_run "MT-1"
        boolean superseded
        integer duration_ms "NULL"
        bigint peak_memory_bytes "NULL"
        timestamptz requested_at
        timestamptz started_at "NULL"
        timestamptz finished_at "NULL"
    }
    test_run_files {
        uuid test_run_id PK, FK
        text path PK
        text content
        boolean is_deleted
    }
    test_case_results {
        bigint id PK "identity"
        uuid test_run_id FK
        text name
        text category "NULL"
        test_outcome outcome
        text message "NULL; visible / gate only"
        text stack_trace "NULL; visible / gate only"
        integer duration_ms "NULL"
    }
```

### 7.1 Table Definitions

#### `repositories`

One repository per enrollment; `head_seq` is the protected `main` pointer locked by merges (FR-36, SEQ-30).

- **Mutability:** Mutable (head pointer)
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `head_seq` = `0` · `updated_at` = `now()`
- **Unique columns:** `enrollment_id`

#### `main_revisions`

Immutable `main` revisions r0, r1 …; blobs are content-addressed in S3 (ADR-005, ADR-024).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `repository_id` → `repositories` **CASCADE** · `parent_id` → `main_revisions` **CASCADE** · `source_pr_revision_id` → `pr_revisions` **CASCADE** · `source_event_id` → `event_instances` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `changed_paths` = `'{}'` · `created_at` = `now()`
- **CHECK:**
  - `ck_mr_limits`: `file_count <= 200 AND total_bytes <= 10485760`
  - `ck_mr_parent`: `(seq = 0) = (parent_id IS NULL)`
  - `ck_mr_source`: `(source = 'merge') = (source_pr_revision_id IS NOT NULL) AND (source = 'event_patch') = (source_event_id IS NOT NULL)`
- **Indexes:**
  - `ux_mr_seq` unique: `(repository_id, seq)`

#### `working_copies`

Draft working copy of one learner ticket (FR-36 – FR-38, ADR-024).

- **Mutability:** Mutable
- **PK:** `(id)`
- **FK (ON DELETE):** `ticket_id` → `tickets` **CASCADE** · `enrollment_id` → `enrollments` **CASCADE** · `base_revision_id` → `main_revisions` **NO ACTION DEFERRABLE INITIALLY DEFERRED**
- **Defaults:** `id` = `gen_random_uuid()` · `state_version` = `0` · `status` = `'active'` · `created_at` = `now()`
- **Unique columns:** `ticket_id`
- **CHECK:**
  - `ck_wc_passing`: `passing_state_version IS NULL OR passing_state_version <= state_version`
- **Indexes:**
  - `ix_wc_enrollment_active` partial: `(enrollment_id) WHERE status = 'active'`

#### `working_copy_files`

One row per modified file; per-file revision for stale-save detection (ADR-024, FR-38).

- **Mutability:** Mutable (autosave)
- **PK:** `(working_copy_id, path)`
- **FK (ON DELETE):** `working_copy_id` → `working_copies` **CASCADE**
- **Defaults:** `is_deleted` = `false` · `saved_at` = `now()`
- **CHECK:**
  - `ck_wcf_size`: `octet_length(content) <= 1048576`
  - `ck_wcf_revision`: `revision >= 1`

#### `paste_events`

Paste telemetry over 200 characters [C] (FR-88).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `working_copy_id` → `working_copies` **CASCADE**
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Defaults:** `occurred_at` = `now()`
- **CHECK:**
  - `ck_pe_size`: `char_count > 200`
- **Indexes:**
  - `ix_pe_wc` b-tree: `(working_copy_id)`

#### `test_runs`

Every sandbox run: visible, gate or QA (FR-39 – FR-41, FR-44, FR-48, ADR-021). UML generalization SandboxRun mapped to one table by `kind`.

- **Mutability:** Frozen once terminal, except the one-way flags `superseded` and `first_qa_run` (false → true), which `ReviewSvc` sets in the result transaction after the worker records the terminal status (SEQ-02, SEQ-30)
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE** · `working_copy_id` → `working_copies` **CASCADE** · `pr_revision_id` → `pr_revisions` **CASCADE** · `candidate_revision_id` → `main_revisions` **CASCADE** · `suite_id` → `test_suites` **RESTRICT**
- **Defaults:** `id` = `gen_random_uuid()` · `status` = `'queued'` · `output_truncated` = `false` · `first_qa_run` = `false` · `superseded` = `false` · `requested_at` = `now()`
- **CHECK:**
  - `ck_tr_visible`: `kind <> 'visible' OR (working_copy_id IS NOT NULL AND state_version IS NOT NULL AND pr_revision_id IS NULL)`
  - `ck_tr_gate`: `kind <> 'gate' OR (pr_revision_id IS NOT NULL AND gate_purpose IS NOT NULL)`
  - `ck_tr_qa`: `kind <> 'qa' OR (pr_revision_id IS NOT NULL AND candidate_revision_id IS NOT NULL)`
  - `ck_tr_purpose`: `(kind = 'gate') = (gate_purpose IS NOT NULL)`
  - `ck_tr_output`: `output IS NULL OR octet_length(output) <= 65536`
  - `ck_tr_first_qa`: `first_qa_run = false OR kind = 'qa'`
- **Indexes:**
  - `ix_tr_wc` partial: `(working_copy_id, requested_at DESC) WHERE kind = 'visible'`
  - `ix_tr_revision` b-tree: `(pr_revision_id, kind)`
  - `ux_tr_first_qa` unique, partial: `(pr_revision_id) WHERE first_qa_run`

#### `test_run_files`

Frozen copy of a working copy's changed files at run request (SEQ-23).

- **Mutability:** Append-only
- **PK:** `(test_run_id, path)`
- **FK (ON DELETE):** `test_run_id` → `test_runs` **CASCADE**
- **Defaults:** `is_deleted` = `false`

#### `test_case_results`

Per-test result. Hidden-suite rows hold name and category only (FR-48, NFR-22).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `test_run_id` → `test_runs` **CASCADE**
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Indexes:**
  - `ux_tcr_name` unique: `(test_run_id, name)`

## 8. ERD-06 — Pull Requests, Review & QA

A PR is one row per ticket; everything that happens to it is appended: revisions, revision events, rounds, comments, replies and resolutions (FR-50).

```mermaid
erDiagram
    tickets ||--o| pull_requests : "ticket_id"
    enrollments ||--o{ pull_requests : "enrollment_id"
    pull_requests ||--o{ pr_revisions : "pull_request_id"
    pr_revisions o|--o{ pr_revisions : "previous_revision_id"
    main_revisions ||--o{ pr_revisions : "base_revision_id"
    pr_revisions ||--o{ pr_revision_events : "pr_revision_id"
    test_runs o|--o{ pr_revision_events : "test_run_id"
    review_rounds o|--o{ pr_revision_events : "review_round_id"
    pull_requests ||--o{ review_rounds : "pull_request_id"
    pr_revisions ||--o| review_rounds : "pr_revision_id"
    review_rounds ||--o{ review_comments : "review_round_id"
    pull_requests ||--o{ review_comments : "pull_request_id"
    review_comments ||--o{ comment_replies : "comment_id"
    squad_members o|--o{ comment_replies : "author_member_id"
    review_comments ||--o| comment_resolutions : "comment_id"
    pull_requests {
        uuid id PK
        uuid ticket_id FK, UK
        uuid enrollment_id FK
        pr_status status
        integer current_revision_no
        smallint llm_rounds_used
        timestamptz created_at
        timestamptz merged_at "NULL"
    }
    pr_revisions {
        uuid id PK
        uuid pull_request_id FK
        integer revision_no
        uuid previous_revision_id FK "NULL"
        uuid base_revision_id FK
        jsonb snapshot_manifest "path → sha256 (S3 blobs)"
        integer submitted_state_version
        text unified_diff "vs base main"
        text incremental_diff "NULL; vs previous revision"
        smallint files_changed
        integer lines_added
        integer lines_removed
        boolean rebase_only
        timestamptz submitted_at
    }
    pr_revision_events {
        bigint id PK "identity"
        uuid pr_revision_id FK
        revision_event_kind kind
        uuid test_run_id FK "NULL"
        uuid review_round_id FK "NULL"
        jsonb detail "e.g. review window"
        timestamptz occurred_at
        bigint occurred_b
    }
    review_rounds {
        uuid id PK
        uuid pull_request_id FK
        uuid pr_revision_id FK, UK
        smallint round_no
        round_kind kind
        verdict proposed_verdict "NULL; LLM proposal"
        verdict recorded_verdict
        text verdict_rule "NULL; e.g. adr025, fr47e"
        timestamptz reviewed_at
        bigint reviewed_b
    }
    review_comments {
        uuid id PK
        uuid review_round_id FK
        uuid pull_request_id FK
        text file_path
        integer line
        severity severity
        severity proposed_severity
        boolean downgraded "generated"
        text body
        timestamptz created_at
    }
    comment_replies {
        uuid id PK
        uuid comment_id FK
        actor_kind author
        uuid author_member_id FK "NULL"
        text body
        timestamptz created_at
    }
    comment_resolutions {
        uuid comment_id PK, FK
        timestamptz resolved_at
    }
```

### 8.1 Table Definitions

#### `pull_requests`

At most one PR per ticket; its revisions are the history (FR-43, FR-46).

- **Mutability:** Mutable (status, counters)
- **PK:** `(id)`
- **FK (ON DELETE):** `ticket_id` → `tickets` **CASCADE** · `enrollment_id` → `enrollments` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `status` = `'open'` · `current_revision_no` = `1` · `llm_rounds_used` = `0` · `created_at` = `now()`
- **Unique columns:** `ticket_id`
- **CHECK:**
  - `ck_pr_rounds`: `llm_rounds_used BETWEEN 0 AND 3`
  - `ck_pr_merged`: `(status = 'merged') = (merged_at IS NOT NULL)`
- **Indexes:**
  - `ix_pr_enrollment_open` partial: `(enrollment_id) WHERE status = 'open'`

#### `pr_revisions`

Immutable revision n: snapshot manifest, diffs, rebase-only flag (FR-43, FR-47(i), FR-50, ADR-026).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `pull_request_id` → `pull_requests` **CASCADE** · `previous_revision_id` → `pr_revisions` **CASCADE** · `base_revision_id` → `main_revisions` **NO ACTION DEFERRABLE INITIALLY DEFERRED**
- **Defaults:** `id` = `gen_random_uuid()` · `rebase_only` = `false` · `submitted_at` = `now()`
- **CHECK:**
  - `ck_prr_previous`: `(revision_no = 1) = (previous_revision_id IS NULL)`
  - `ck_prr_rebase`: `rebase_only = false OR revision_no > 1`
- **Indexes:**
  - `ux_prr_number` unique: `(pull_request_id, revision_no)`

#### `pr_revision_events`

Lifecycle of a revision as events: gate result, verdict, Needs Update, carried-forward approval, QA, merge (UI-47, FR-49, FR-50).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `pr_revision_id` → `pr_revisions` **CASCADE** · `test_run_id` → `test_runs` **CASCADE** · `review_round_id` → `review_rounds` **CASCADE**
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Defaults:** `detail` = `'{}'` · `occurred_at` = `now()`
- **Indexes:**
  - `ix_pre_revision` b-tree: `(pr_revision_id, id)`

#### `review_rounds`

One counted review: LLM rounds 1–3, gate-only rounds 4+ (FR-47, ADR-019, ADR-025).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `pull_request_id` → `pull_requests` **CASCADE** · `pr_revision_id` → `pr_revisions` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `reviewed_at` = `now()`
- **Unique columns:** `pr_revision_id`
- **CHECK:**
  - `ck_rr_kind`: `(kind = 'llm' AND round_no BETWEEN 1 AND 3 AND proposed_verdict IS NOT NULL) OR (kind = 'gate_only' AND round_no >= 4 AND proposed_verdict IS NULL)`
- **Indexes:**
  - `ux_rr_number` unique: `(pull_request_id, round_no)`

#### `review_comments`

Line-anchored comment with recorded severity and the LLM's proposed severity (FR-45, FR-47(c)).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `review_round_id` → `review_rounds` **CASCADE** · `pull_request_id` → `pull_requests` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `created_at` = `now()`
- **Generated (stored):** `downgraded` = `(severity <> proposed_severity)`
- **CHECK:**
  - `ck_rc_line`: `line >= 1`
- **Indexes:**
  - `ix_rc_pr_blocking` partial: `(pull_request_id) WHERE severity = 'blocking'`
  - `ix_rc_round` b-tree: `(review_round_id)`

#### `comment_replies`

Replies on a review comment (FR-46).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `comment_id` → `review_comments` **CASCADE** · `author_member_id` → `squad_members` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `created_at` = `now()`
- **CHECK:**
  - `ck_cr_author`: `(author = 'agent') = (author_member_id IS NOT NULL)`
- **Indexes:**
  - `ix_cr_comment` b-tree: `(comment_id)`

#### `comment_resolutions`

Resolution of a comment; addressed ⇔ reply ∧ resolution (FR-47(d)).

- **Mutability:** Append-only
- **PK:** `(comment_id)`
- **FK (ON DELETE):** `comment_id` → `review_comments` **CASCADE**
- **Defaults:** `resolved_at` = `now()`

## 9. ERD-07 — Squad Chat & Agent Operations

Channels and messages, the reply link that enforces one reply per learner message (ADR-027), tool-call and guardrail logs, LLM metering and budgets.

```mermaid
erDiagram
    enrollments ||--o{ channels : "enrollment_id"
    squad_members o|--o{ channels : "dm_member_id"
    squad_members ||--o{ channels : "default_owner_id"
    channels ||--o{ messages : "channel_id"
    enrollments ||--o{ messages : "enrollment_id"
    squad_members o|--o{ messages : "author_member_id"
    squad_members o|--o{ messages : "queued_for_member_id"
    squad_members o|--o{ messages : "routed_member_id"
    messages ||--o| message_replies : "learner_message_id"
    messages ||--o{ message_replies : "agent_message_id"
    enrollments ||--o{ agent_tool_calls : "enrollment_id"
    squad_members ||--o{ agent_tool_calls : "member_id"
    messages o|--o{ agent_tool_calls : "message_id"
    enrollments ||--o{ mentor_guardrail_events : "enrollment_id"
    messages o|--o{ mentor_guardrail_events : "message_id"
    enrollments ||--o{ mentor_hint_counts : "enrollment_id"
    sprints ||--o{ mentor_hint_counts : "sprint_id"
    users ||--o{ llm_usage : "user_id"
    enrollments o|--o{ llm_usage : "enrollment_id"
    users ||--o| token_budgets : "user_id"
    users o|--o{ token_budgets : "set_by"
    channels {
        uuid id PK
        uuid enrollment_id FK
        channel_kind kind
        uuid dm_member_id FK "NULL"
        uuid default_owner_id FK "FR-55 routing"
        timestamptz created_at
    }
    messages {
        bigint id PK "identity"
        uuid channel_id FK
        uuid enrollment_id FK
        actor_kind author "discriminator"
        uuid author_member_id FK "NULL"
        uuid client_msg_id "NULL; learner resend dedupe"
        text body_md "Markdown, never HTML"
        jsonb card "NULL; incident / redirect card"
        message_status status
        uuid queued_for_member_id FK "NULL"
        uuid routed_member_id FK "NULL"
        boolean is_fallback
        guardrail_outcome guardrail "NULL; Mentor only"
        timestamptz created_at
        bigint created_b
    }
    message_replies {
        bigint learner_message_id PK, FK
        bigint agent_message_id FK
    }
    agent_tool_calls {
        bigint id PK "identity"
        uuid enrollment_id FK
        uuid member_id FK
        bigint message_id FK "NULL"
        text tool_name
        jsonb arguments
        tool_outcome outcome
        text reject_reason "NULL"
        timestamptz occurred_at
    }
    mentor_guardrail_events {
        bigint id PK "identity"
        uuid enrollment_id FK
        bigint message_id FK "NULL"
        smallint candidate_no
        guardrail_rule rule
        numeric(5,4) overlap_score "NULL"
        timestamptz occurred_at
    }
    mentor_hint_counts {
        uuid enrollment_id PK, FK
        uuid sprint_id PK, FK
        integer hints
    }
    llm_usage {
        bigint id PK "identity"
        uuid user_id FK
        uuid enrollment_id FK "NULL"
        date usage_date "learner-local day"
        agent_role agent_role
        llm_provider provider
        text model
        integer prompt_tokens
        integer completion_tokens
        boolean from_mentor_reserve
        integer latency_ms
        llm_outcome outcome
        timestamptz occurred_at
    }
    token_budgets {
        uuid user_id PK, FK
        integer daily_tokens
        smallint mentor_reserve_pct
        uuid set_by FK "NULL"
        timestamptz updated_at
    }
```

### 9.1 Table Definitions

#### `channels`

#general, #dev-team, #qa-testing, #mentor and DM threads (FR-51, FR-52).

- **Mutability:** Mutable
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE** · `dm_member_id` → `squad_members` **CASCADE** · `default_owner_id` → `squad_members` **NO ACTION DEFERRABLE INITIALLY DEFERRED**
- **Defaults:** `id` = `gen_random_uuid()` · `created_at` = `now()`
- **CHECK:**
  - `ck_ch_dm`: `(kind = 'dm') = (dm_member_id IS NOT NULL)`
- **Indexes:**
  - `ux_ch_kind` unique, partial: `(enrollment_id, kind) WHERE kind <> 'dm'`
  - `ux_ch_dm` unique, partial: `(enrollment_id, dm_member_id) WHERE kind = 'dm'`

#### `messages`

Chat message. UML generalization Message → Learner / Agent / System mapped to one table by `author`. bigint id gives the resync order (FR-63).

- **Mutability:** Body immutable; status lifecycle
- **PK:** `(id)`
- **FK (ON DELETE):** `channel_id` → `channels` **CASCADE** · `enrollment_id` → `enrollments` **CASCADE** · `author_member_id` → `squad_members` **CASCADE** · `queued_for_member_id` → `squad_members` **CASCADE** · `routed_member_id` → `squad_members` **CASCADE**
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Defaults:** `status` = `'delivered'` · `is_fallback` = `false` · `created_at` = `now()`
- **CHECK:**
  - `ck_msg_agent`: `(author = 'agent') = (author_member_id IS NOT NULL)`
  - `ck_msg_learner`: `(author = 'learner') = (client_msg_id IS NOT NULL)`
  - `ck_msg_queued`: `(status IN ('queued', 'answered')) = (queued_for_member_id IS NOT NULL) AND (status = 'delivered' OR author = 'learner')`
  - `ck_msg_routed`: `routed_member_id IS NULL OR author = 'learner'`
  - `ck_msg_body`: `char_length(body_md) <= 8000`
- **Indexes:**
  - `ux_msg_client` unique, partial: `(channel_id, client_msg_id) WHERE client_msg_id IS NOT NULL`
  - `ix_msg_resync` b-tree: `(channel_id, id)`
  - `ix_msg_queued` partial: `(enrollment_id, queued_for_member_id) WHERE status = 'queued'`

#### `message_replies`

Links a learner message to the agent message that answered it; PK on the learner message = at most one reply (FR-55, FR-66, ADR-027).

- **Mutability:** Append-only
- **PK:** `(learner_message_id)`
- **FK (ON DELETE):** `learner_message_id` → `messages` **CASCADE** · `agent_message_id` → `messages` **CASCADE**
- **Indexes:**
  - `ix_mr_agent` b-tree: `(agent_message_id)`

#### `agent_tool_calls`

Every proposed tool call and the enforcer's decision (FR-58, FR-59).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE** · `member_id` → `squad_members` **CASCADE** · `message_id` → `messages` **CASCADE**
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Defaults:** `occurred_at` = `now()`
- **CHECK:**
  - `ck_atc_reason`: `outcome = 'executed' OR reject_reason IS NOT NULL`
- **Indexes:**
  - `ix_atc_enrollment` b-tree: `(enrollment_id, occurred_at)`

#### `mentor_guardrail_events`

Logged FR-60 violations: rule and scores, never shown to the learner (NFR-16).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE** · `message_id` → `messages` **CASCADE**
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Defaults:** `occurred_at` = `now()`
- **CHECK:**
  - `ck_mge_candidate`: `candidate_no IN (1, 2)`

#### `mentor_hint_counts`

Private hint counter per sprint (FR-60, UI-37, I-7).

- **Mutability:** Mutable counter
- **PK:** `(enrollment_id, sprint_id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE** · `sprint_id` → `sprints` **CASCADE**
- **Defaults:** `hints` = `0`
- **CHECK:**
  - `ck_mhc_hints`: `hints >= 0`

#### `llm_usage`

Metered LLM call: provider, model, tokens, latency, outcome (FR-104, NFR-20, NFR-26).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `user_id` → `users` **CASCADE** · `enrollment_id` → `enrollments` **CASCADE**
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Defaults:** `from_mentor_reserve` = `false` · `occurred_at` = `now()`
- **Indexes:**
  - `ix_lu_user_day` b-tree: `(user_id, usage_date)`

#### `token_budgets`

Per-learner budget override set by an administrator; default from config (FR-104, NFR-20).

- **Mutability:** Mutable
- **PK:** `(user_id)`
- **FK (ON DELETE):** `user_id` → `users` **CASCADE** · `set_by` → `users` **SET NULL**
- **Defaults:** `mentor_reserve_pct` = `20` · `updated_at` = `now()`
- **CHECK:**
  - `ck_tb_values`: `daily_tokens > 0 AND mentor_reserve_pct BETWEEN 0 AND 100`

## 10. ERD-08 — Scheduling & Operational Events

The unified job table (ADR-012, ADR-021, ADR-023) and the runtime operational events with their raw MT-5 signals.

```mermaid
erDiagram
    enrollments o|--o{ jobs : "enrollment_id"
    enrollments ||--o{ event_instances : "enrollment_id"
    sprints ||--o{ event_instances : "sprint_id"
    event_templates ||--o{ event_instances : "event_template_id"
    event_instances ||--o{ event_signals : "event_instance_id"
    jobs {
        bigint id PK "identity"
        job_kind kind
        job_status status
        uuid enrollment_id FK "NULL"
        jsonb payload
        timing_mode timing
        bigint business_due "NULL; ADR-028"
        timestamptz due_at "derived wall clock"
        uuid lease_token "NULL"
        timestamptz lease_expires_at "NULL"
        smallint attempts
        smallint max_attempts
        text dedupe_key "NULL; coalescing"
        text last_error "NULL"
        text cancel_reason "NULL"
        timestamptz created_at
        timestamptz finished_at "NULL"
    }
    event_instances {
        uuid id PK
        uuid enrollment_id FK
        uuid sprint_id FK
        uuid event_template_id FK
        event_status status
        bigint business_due
        bigint window_start_b
        bigint window_end_b
        bigint fired_b "NULL"
        bigint announced_b "NULL; Ack / Resolve timers start"
        bigint resolved_b "NULL"
        jsonb expected_action
        bigint resolve_target_b
        text skip_reason "NULL"
        timestamptz created_at
    }
    event_signals {
        bigint id PK "identity"
        uuid event_instance_id FK
        signal_kind kind
        text action "e.g. open_incident_ticket"
        jsonb source_ref "ticket / message id"
        timestamptz occurred_at
        bigint occurred_b
    }
```

### 10.1 Table Definitions

#### `jobs`

Unified durable job table: timed actions and sandbox runs (FR-68, ADR-012, ADR-021, ADR-023, ADR-028, ADR-029).

- **Mutability:** Mutable (lifecycle); purged 30 days after done/cancelled
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE**
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Defaults:** `status` = `'pending'` · `payload` = `'{}'` · `attempts` = `0` · `max_attempts` = `5` · `created_at` = `now()`
- **CHECK:**
  - `ck_job_business`: `(timing = 'business_offset') = (business_due IS NOT NULL)`
  - `ck_job_lease`: `(status = 'running') = (lease_token IS NOT NULL AND lease_expires_at IS NOT NULL)`
  - `ck_job_attempts`: `attempts BETWEEN 0 AND max_attempts`
- **Indexes:**
  - `ix_job_claim` partial: `(due_at, id) WHERE status = 'pending'`
  - `ix_job_sandbox_queue` partial: `(id) WHERE status = 'pending' AND kind IN ('visible_run', 'gate_run', 'qa_run')`
  - `ix_job_expired_lease` partial: `(lease_expires_at) WHERE status = 'running'`
  - `ix_job_enrollment_open` partial: `(enrollment_id, status) WHERE status IN ('pending', 'suspended')`
  - `ux_job_dedupe` unique, partial: `(dedupe_key) WHERE status = 'pending' AND dedupe_key IS NOT NULL`

#### `event_instances`

Runtime operational event: schedule, guards, application, MT-5 timing inputs (FR-71 – FR-77, ADR-013, ADR-028).

- **Mutability:** Frozen once resolved or skipped
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE** · `sprint_id` → `sprints` **CASCADE** · `event_template_id` → `event_templates` **RESTRICT**
- **Defaults:** `id` = `gen_random_uuid()` · `status` = `'scheduled'` · `created_at` = `now()`
- **CHECK:**
  - `ck_ei_fired`: `status NOT IN ('fired', 'resolved') OR fired_b IS NOT NULL`
  - `ck_ei_resolved`: `(status = 'resolved') = (resolved_b IS NOT NULL)`
  - `ck_ei_skipped`: `(status = 'skipped') = (skip_reason IS NOT NULL)`
  - `ck_ei_window`: `business_due BETWEEN window_start_b AND window_end_b`
- **Indexes:**
  - `ux_ei_template` unique: `(sprint_id, event_template_id)`
  - `ux_ei_one_unresolved` unique, partial: `(enrollment_id) WHERE status = 'fired'`

#### `event_signals`

Raw MT-5 inputs matched from learner actions: Ack, Action, Comms (FR-77, I-12).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `event_instance_id` → `event_instances` **CASCADE**
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Defaults:** `occurred_at` = `now()`
- **Indexes:**
  - `ix_es_event` b-tree: `(event_instance_id, kind)`

