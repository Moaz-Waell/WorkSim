# WorkSim — SDD §4, Step 4A: Database ERD — ERD-01 – ERD-04

> Part of `claude/SDD_04a_Database_ERD.md` (index: conventions E-1 – E-11, ERD-00 overview, enums, storage placement, integrity rules, validation, decisions). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-031. Every diagram is rendered with mermaid-cli 11.17.1. **rev. 2 (2026-11-18):** schema validation pass, see index §18.1.

## 3. ERD-01 — Identity & Access

Accounts, sessions, single-use tokens, federated links, effective-dated shift windows (ADR-030) and data-subject requests. Lockout counters and rate limits are not tables: they live in Redis (SEQ-08).

```mermaid
erDiagram
    centers o|--o{ users : "center_id"
    users ||--o{ shift_window_versions : "user_id"
    users ||--o{ refresh_tokens : "user_id"
    refresh_tokens o|--o{ refresh_tokens : "parent_id"
    users ||--o{ one_time_tokens : "user_id"
    users ||--o{ federated_identities : "user_id"
    users ||--o{ data_requests : "user_id"
    users {
        uuid id PK
        user_role role "discriminator"
        citext email UK
        timestamptz email_verified_at "NULL"
        text password_hash "NULL; Argon2id; NULL for federated-only"
        text full_name
        text bio "NULL"
        text[] skill_tags
        text avatar_key "NULL; S3 key"
        text github_url "NULL"
        text linkedin_url "NULL"
        ui_theme theme
        boolean email_digest_enabled
        account_status status
        uuid center_id FK "NULL; proctors only"
        timestamptz created_at
        timestamptz updated_at
        timestamptz suspended_at "NULL"
        timestamptz deletion_requested_at "NULL"
    }
    shift_window_versions {
        uuid id PK
        uuid user_id FK
        text timezone "IANA name"
        time shift_start "8-hour window"
        smallint[] workdays "0=Sun … 6=Sat"
        timestamptz effective_from
        timestamptz created_at
    }
    refresh_tokens {
        uuid id PK
        uuid user_id FK
        uuid family_id
        uuid parent_id FK "NULL; rotated from"
        bytea token_hash UK "SHA-256 of the token"
        timestamptz issued_at
        timestamptz expires_at "7 days"
        timestamptz used_at "NULL"
        timestamptz revoked_at "NULL"
        inet ip "NULL"
        text user_agent "NULL"
    }
    one_time_tokens {
        uuid id PK
        uuid user_id FK
        token_purpose purpose "discriminator"
        bytea token_hash UK
        timestamptz created_at
        timestamptz expires_at
        timestamptz consumed_at "NULL"
    }
    federated_identities {
        uuid id PK
        uuid user_id FK
        idp_provider provider
        text subject "OIDC sub"
        citext email_at_link
        timestamptz linked_at
    }
    data_requests {
        uuid id PK
        uuid user_id FK
        data_request_kind kind
        request_status status
        timestamptz requested_at
        timestamptz completed_at "NULL"
        text export_key "NULL; S3 key, export only"
        timestamptz export_expires_at "NULL"
    }
```

### 3.1 Table Definitions

#### `users`

Every account. UML generalization User → Learner / Administrator / CenterProctor mapped to one table; `role` is the discriminator (FR-09).

- **Mutability:** Mutable
- **PK:** `(id)`
- **FK (ON DELETE):** `center_id` → `centers` **RESTRICT**
- **Defaults:** `id` = `gen_random_uuid()` · `skill_tags` = `'{}'` · `theme` = `'system'` · `email_digest_enabled` = `true` · `status` = `'active'` · `created_at` = `now()` · `updated_at` = `now()`
- **Unique columns:** `email`
- **CHECK:**
  - `ck_users_proctor_center`: `(role = 'proctor') = (center_id IS NOT NULL)`
  - `ck_users_email_lower`: `email = lower(email)`
- **Indexes:**
  - `ix_users_role_status` b-tree: `(role, status)`

#### `shift_window_versions`

Effective-dated shift window history (ADR-030, FR-19). The version in force at wall time t is the latest row with effective_from ≤ t.

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `user_id` → `users` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `created_at` = `now()`
- **CHECK:**
  - `ck_swv_workdays`: `cardinality(workdays) BETWEEN 4 AND 7 AND workdays <@ ARRAY[0,1,2,3,4,5,6]::smallint[]`
- **Indexes:**
  - `ux_swv_user_effective` unique: `(user_id, effective_from)`

#### `refresh_tokens`

Refresh-token rotation with family revocation (NFR-13, SEQ-08).

- **Mutability:** Mutable (used_at / revoked_at set once)
- **PK:** `(id)`
- **FK (ON DELETE):** `user_id` → `users` **CASCADE** · `parent_id` → `refresh_tokens` **SET NULL**
- **Defaults:** `id` = `gen_random_uuid()` · `issued_at` = `now()`
- **Unique columns:** `token_hash`
- **CHECK:**
  - `ck_rt_expiry`: `expires_at > issued_at`
- **Indexes:**
  - `ix_rt_family` b-tree: `(family_id)`
  - `ix_rt_user_live` partial: `(user_id) WHERE revoked_at IS NULL`

#### `one_time_tokens`

Single-use email-verification (24 h) and password-reset (15 min) tokens; generalization mapped to one table by `purpose` (FR-02, FR-06).

- **Mutability:** Mutable (consumed_at set once)
- **PK:** `(id)`
- **FK (ON DELETE):** `user_id` → `users` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `created_at` = `now()`
- **Unique columns:** `token_hash`
- **CHECK:**
  - `ck_ott_expiry`: `expires_at > created_at`
- **Indexes:**
  - `ix_ott_user_open` partial: `(user_id, purpose, created_at DESC) WHERE consumed_at IS NULL`

#### `federated_identities`

Google [S] / LinkedIn [C] OIDC links (FR-07, FR-08).

- **Mutability:** Mutable
- **PK:** `(id)`
- **FK (ON DELETE):** `user_id` → `users` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `linked_at` = `now()`
- **Indexes:**
  - `ux_fi_provider_subject` unique: `(provider, subject)`
  - `ux_fi_user_provider` unique: `(user_id, provider)`

#### `data_requests`

Self-service export and deletion requests (FR-11, NFR-18); executed by `data_export` / `account_erasure` jobs.

- **Mutability:** Mutable (status lifecycle)
- **PK:** `(id)`
- **FK (ON DELETE):** `user_id` → `users` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `status` = `'requested'` · `requested_at` = `now()`
- **CHECK:**
  - `ck_dr_export_key`: `kind = 'export' OR export_key IS NULL`
- **Indexes:**
  - `ux_dr_open` unique, partial: `(user_id, kind) WHERE status IN ('requested', 'processing')`

## 4. ERD-02 — Simulation Content (versioned)

Authored content. Every row belongs to one `simulation_versions` row and is frozen once that version is published (ADR-018). Runtime tables copy what they need or reference it with `RESTRICT`.

```mermaid
erDiagram
    users o|--o{ simulations : "created_by"
    simulations ||--o{ simulation_versions : "simulation_id"
    users o|--o{ simulation_versions : "published_by"
    simulation_versions ||--o{ version_tracks : "version_id"
    simulation_versions ||--o{ version_documents : "version_id"
    simulation_versions ||--o{ genesis_artifacts : "version_id"
    simulation_versions ||--o{ sprint_templates : "version_id"
    sprint_templates ||--o{ ticket_templates : "sprint_template_id"
    ticket_templates o|--o{ ticket_templates : "depends_on_id"
    ticket_templates ||--o{ acceptance_criteria_versions : "ticket_template_id"
    ticket_templates ||--o{ test_suites : "ticket_template_id"
    ticket_templates ||--o| reference_solutions : "ticket_template_id"
    sprint_templates ||--o{ questions : "sprint_template_id"
    ticket_templates o|--o{ questions : "related_ticket_template_id"
    questions ||--o{ answer_options : "question_id"
    sprint_templates ||--o{ event_templates : "sprint_template_id"
    simulation_versions ||--o{ persona_prompts : "version_id"
    simulations {
        uuid id PK
        citext slug UK
        text title
        text business_domain
        timestamptz created_at
        uuid created_by FK "NULL"
    }
    simulation_versions {
        uuid id PK
        uuid simulation_id FK
        integer version_no
        version_status status
        difficulty difficulty
        smallint estimated_sprints
        text[] baseline_competencies
        timestamptz created_at
        timestamptz published_at "NULL"
        uuid published_by FK "NULL"
    }
    version_tracks {
        uuid id PK
        uuid version_id FK
        track_type track
        text[] languages
        sandbox_image image
        jsonb starter_manifest "path → sha256, size"
        text api_contract_key "S3 key"
    }
    version_documents {
        uuid id PK
        uuid version_id FK
        text title
        text url
    }
    genesis_artifacts {
        uuid id PK
        uuid version_id FK
        smallint stage "1–6"
        text title
        text content_key "S3 key (stage 2: BPMN SVG)"
        text text_alternative_key "NULL; BPMN text, NFR-21"
    }
    sprint_templates {
        uuid id PK
        uuid version_id FK
        smallint sprint_no
        text goal
        smallint quiz_question_count "5–8 (FR-78)"
    }
    ticket_templates {
        uuid id PK
        uuid sprint_template_id FK
        track_type track
        text key "e.g. BE-3"
        ticket_type type "story or buffer"
        text title
        text description
        smallint story_points "NULL"
        boolean required
        bigint deadline_offset_b "NULL; business s after sprint start"
        jsonb peer_plan "NULL; column durations, milestones (FR-26, FR-61)"
        uuid depends_on_id FK "NULL"
        jsonb linked_docs
    }
    acceptance_criteria_versions {
        uuid id PK
        uuid ticket_template_id FK
        smallint ac_version
        jsonb items "ordered checklist"
    }
    test_suites {
        uuid id PK
        uuid ticket_template_id FK
        test_suite_kind kind
        smallint suite_version
        text files_key "S3 prefix"
        jsonb test_index "test names + categories"
    }
    reference_solutions {
        uuid id PK
        uuid ticket_template_id FK, UK
        text files_key "S3 prefix"
    }
    questions {
        uuid id PK
        uuid sprint_template_id FK
        text stem
        text concept_tag
        text explanation "shown when wrong"
        text reinforcement "shown when right"
        uuid related_ticket_template_id FK "NULL"
    }
    answer_options {
        uuid id PK
        uuid question_id FK
        text label
        boolean is_correct
        smallint position
    }
    event_templates {
        uuid id PK
        uuid sprint_template_id FK
        event_type event_type
        bigint window_start_b "business s after sprint start"
        bigint window_end_b
        jsonb effects "patch key, AC / suite version, hold, bug spec"
        jsonb expected_action
        jsonb signal_rules
        bigint resolve_target_b "MT-5 Resolve target"
        text announcement_text "LLM fallback"
    }
    persona_prompts {
        uuid id PK
        uuid version_id FK
        agent_role agent_role
        text prompt_version
        text body
    }
```

### 4.1 Table Definitions

#### `simulations`

Catalog identity of a simulation (FR-12).

- **Mutability:** Mutable
- **PK:** `(id)`
- **FK (ON DELETE):** `created_by` → `users` **SET NULL**
- **Defaults:** `id` = `gen_random_uuid()` · `created_at` = `now()`
- **Unique columns:** `slug`

#### `simulation_versions`

Immutable published content version; every enrollment pins one (FR-101, ADR-018).

- **Mutability:** Frozen once published
- **PK:** `(id)`
- **FK (ON DELETE):** `simulation_id` → `simulations` **CASCADE** · `published_by` → `users` **SET NULL**
- **Defaults:** `id` = `gen_random_uuid()` · `status` = `'draft'` · `baseline_competencies` = `'{}'` · `created_at` = `now()`
- **CHECK:**
  - `ck_sv_published`: `(status = 'published') = (published_at IS NOT NULL)`
  - `ck_sv_sprints`: `estimated_sprints >= 1`
- **Indexes:**
  - `ux_sv_number` unique: `(simulation_id, version_no)`
  - `ux_sv_one_draft` unique, partial: `(simulation_id) WHERE status = 'draft'`
  - `ix_sv_catalog` partial: `(simulation_id, version_no DESC) WHERE status = 'published'`

#### `version_tracks`

Tracks offered by a version, with image, starter code and API contract (FR-35, §2.1.2).

- **Mutability:** Frozen with version
- **PK:** `(id)`
- **FK (ON DELETE):** `version_id` → `simulation_versions` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()`
- **Indexes:**
  - `ux_vt_track` unique: `(version_id, track)`

#### `version_documents`

Documentation the Mentor may link with `share_doc_link` (FR-58, SEQ-35).

- **Mutability:** Frozen with version
- **PK:** `(id)`
- **FK (ON DELETE):** `version_id` → `simulation_versions` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()`
- **Indexes:**
  - `ix_vd_version` b-tree: `(version_id)`

#### `genesis_artifacts`

Six read-only onboarding stages (FR-16).

- **Mutability:** Frozen with version
- **PK:** `(id)`
- **FK (ON DELETE):** `version_id` → `simulation_versions` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()`
- **CHECK:**
  - `ck_ga_stage`: `stage BETWEEN 1 AND 6`
- **Indexes:**
  - `ux_ga_stage` unique: `(version_id, stage)`

#### `sprint_templates`

Authored sprint of a version.

- **Mutability:** Frozen with version
- **PK:** `(id)`
- **FK (ON DELETE):** `version_id` → `simulation_versions` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()`
- **CHECK:**
  - `ck_st_no`: `sprint_no >= 1`
  - `ck_st_quiz`: `quiz_question_count BETWEEN 5 AND 8`
- **Indexes:**
  - `ux_st_number` unique: `(version_id, sprint_no)`

#### `ticket_templates`

Authored Story or Buffer item per track. Copied as learner tickets for the enrollment's track and as peer tickets for the complementary track (FR-13).

- **Mutability:** Frozen with version
- **PK:** `(id)`
- **FK (ON DELETE):** `sprint_template_id` → `sprint_templates` **CASCADE** · `depends_on_id` → `ticket_templates` **SET NULL**
- **Defaults:** `id` = `gen_random_uuid()` · `required` = `true` · `linked_docs` = `'[]'`
- **CHECK:**
  - `ck_tt_type`: `type IN ('story', 'buffer')`
  - `ck_tt_required`: `type = 'story' OR required = false`
  - `ck_tt_points`: `story_points IS NULL OR story_points > 0`
- **Indexes:**
  - `ux_tt_key` unique: `(sprint_template_id, key)`

#### `acceptance_criteria_versions`

Versioned acceptance-criteria checklist; Scope Adjustment events raise the version (FR-21, FR-71).

- **Mutability:** Frozen with version
- **PK:** `(id)`
- **FK (ON DELETE):** `ticket_template_id` → `ticket_templates` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()`
- **Indexes:**
  - `ux_acv_version` unique: `(ticket_template_id, ac_version)`

#### `test_suites`

Visible and hidden suites, versioned (FR-39, FR-48, FR-74). Hidden source never leaves the runner.

- **Mutability:** Frozen with version
- **PK:** `(id)`
- **FK (ON DELETE):** `ticket_template_id` → `ticket_templates` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()`
- **Indexes:**
  - `ux_ts_version` unique: `(ticket_template_id, kind, suite_version)`

#### `reference_solutions`

Read only by the Mentor validator, never placed in a prompt (FR-60).

- **Mutability:** Frozen with version
- **PK:** `(id)`
- **FK (ON DELETE):** `ticket_template_id` → `ticket_templates` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()`
- **Unique columns:** `ticket_template_id`

#### `questions`

Knowledge-check bank per sprint (FR-78, FR-80).

- **Mutability:** Frozen with version
- **PK:** `(id)`
- **FK (ON DELETE):** `sprint_template_id` → `sprint_templates` **CASCADE** · `related_ticket_template_id` → `ticket_templates` **SET NULL**
- **Defaults:** `id` = `gen_random_uuid()`
- **Indexes:**
  - `ix_q_sprint` b-tree: `(sprint_template_id)`

#### `answer_options`

MCQ options; exactly one correct per question.

- **Mutability:** Frozen with version
- **PK:** `(id)`
- **FK (ON DELETE):** `question_id` → `questions` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `is_correct` = `false`
- **Indexes:**
  - `ux_ao_one_correct` unique, partial: `(question_id) WHERE is_correct`
  - `ux_ao_position` unique: `(question_id, position)`

#### `event_templates`

Pre-authored operational event (FR-71, FR-72, FR-77, ADR-013).

- **Mutability:** Frozen with version
- **PK:** `(id)`
- **FK (ON DELETE):** `sprint_template_id` → `sprint_templates` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()`
- **CHECK:**
  - `ck_et_window`: `window_end_b > window_start_b AND window_start_b >= 0`
  - `ck_et_target`: `resolve_target_b > 0`
- **Indexes:**
  - `ix_et_sprint` b-tree: `(sprint_template_id)`

#### `persona_prompts`

Versioned persona prompt per agent role (FR-101, NFR-24).

- **Mutability:** Frozen with version
- **PK:** `(id)`
- **FK (ON DELETE):** `version_id` → `simulation_versions` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()`
- **Indexes:**
  - `ux_pp_role` unique: `(version_id, agent_role)`

## 5. ERD-03 — Enrollment, Squad & Clock

The enrollment aggregate and its business clock: `clock_origin_at`, `pause_intervals` and the learner's `shift_window_versions` (ERD-01) together give B(t) (ADR-028, ADR-030).

```mermaid
erDiagram
    users ||--o{ enrollments : "learner_id"
    simulations ||--o{ enrollments : "simulation_id"
    simulation_versions ||--o{ enrollments : "version_id"
    enrollments ||--o{ enrollment_status_changes : "enrollment_id"
    enrollments ||--o{ pause_intervals : "enrollment_id"
    enrollments ||--o{ genesis_confirmations : "enrollment_id"
    enrollments ||--o{ squad_members : "enrollment_id"
    persona_prompts ||--o{ squad_members : "persona_prompt_id"
    enrollments ||--o{ decision_log_entries : "enrollment_id"
    tickets o|--o{ decision_log_entries : "ticket_id"
    enrollments {
        uuid id PK
        uuid learner_id FK
        uuid simulation_id FK "denormalized for FR-14"
        uuid version_id FK
        track_type track "immutable"
        enrollment_status status
        smallint current_sprint_no "NULL"
        timestamptz clock_origin_at "NULL; business time 0"
        bigint last_activity_b
        timestamptz created_at
        timestamptz activated_at "NULL"
        timestamptz completed_at "NULL"
        timestamptz withdrawn_at "NULL"
    }
    enrollment_status_changes {
        bigint id PK "identity"
        uuid enrollment_id FK
        enrollment_status from_status "NULL"
        enrollment_status to_status
        text reason
        numeric(6,2) paused_business_days "NULL"
        timestamptz occurred_at
    }
    pause_intervals {
        uuid id PK
        uuid enrollment_id FK
        pause_reason reason
        timestamptz started_at
        bigint started_b
        timestamptz ended_at "NULL"
    }
    genesis_confirmations {
        uuid enrollment_id PK, FK
        smallint stage PK
        timestamptz confirmed_at
    }
    squad_members {
        uuid id PK
        uuid enrollment_id FK
        agent_role agent_role
        text display_name
        text avatar_key
        track_type covered_track "NULL; peers only"
        uuid persona_prompt_id FK
    }
    decision_log_entries {
        bigint id PK "identity"
        uuid enrollment_id FK
        decision_kind kind
        text summary
        uuid ticket_id FK "NULL"
        timestamptz occurred_at
        bigint occurred_b
    }
```

### 5.1 Table Definitions

#### `enrollments`

A learner's instance of one simulation version and track; anchor of the business clock (FR-13, FR-14, FR-64, ADR-028).

- **Mutability:** Mutable
- **PK:** `(id)`
- **FK (ON DELETE):** `learner_id` → `users` **CASCADE** · `simulation_id` → `simulations` **RESTRICT** · `version_id` → `simulation_versions` **RESTRICT**
- **Defaults:** `id` = `gen_random_uuid()` · `status` = `'onboarding'` · `last_activity_b` = `0` · `created_at` = `now()`
- **CHECK:**
  - `ck_en_clock`: `status = 'onboarding' OR clock_origin_at IS NOT NULL`
- **Indexes:**
  - `ux_en_one_active_per_sim` unique, partial: `(learner_id, simulation_id) WHERE status IN ('onboarding', 'active', 'paused')`
  - `ix_en_learner_status` b-tree: `(learner_id, status)`

#### `enrollment_status_changes`

Status history; resume rows carry the paused business days N (SEQ-37, SEQ-38).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE**
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Defaults:** `occurred_at` = `now()`
- **Indexes:**
  - `ix_esc_enrollment` b-tree: `(enrollment_id, id)`

#### `pause_intervals`

Intervals during which the business clock is stopped (FR-69, FR-70 [C], ADR-028).

- **Mutability:** Write-once end
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()`
- **CHECK:**
  - `ck_pi_order`: `ended_at IS NULL OR ended_at > started_at`
- **Indexes:**
  - `ux_pi_one_open` unique, partial: `(enrollment_id) WHERE ended_at IS NULL`
  - `ix_pi_enrollment` b-tree: `(enrollment_id, started_at)`

#### `genesis_confirmations`

Stage confirmations, strictly in order (FR-16, FR-17).

- **Mutability:** Append-only
- **PK:** `(enrollment_id, stage)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE**
- **Defaults:** `confirmed_at` = `now()`
- **CHECK:**
  - `ck_gc_stage`: `stage BETWEEN 1 AND 6`

#### `squad_members`

AI agent instances of an enrollment's squad (FR-13, FR-53, §2.1.2).

- **Mutability:** Mutable
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE** · `persona_prompt_id` → `persona_prompts` **RESTRICT**
- **Defaults:** `id` = `gen_random_uuid()`
- **CHECK:**
  - `ck_sm_peer_track`: `(agent_role = 'peer_developer') = (covered_track IS NOT NULL)`
- **Indexes:**
  - `ux_sm_single_roles` unique, partial: `(enrollment_id, agent_role) WHERE agent_role <> 'peer_developer'`
  - `ix_sm_enrollment` b-tree: `(enrollment_id)`

#### `decision_log_entries`

Per-enrollment Sprint Decision Log injected into every agent turn (FR-56, ADR-011).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE** · `ticket_id` → `tickets` **CASCADE**
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Defaults:** `occurred_at` = `now()`
- **Indexes:**
  - `ix_dle_enrollment` b-tree: `(enrollment_id, id)`

## 6. ERD-04 — Sprint & Kanban

Sprints, the Kanban card (single-table generalization by `type`) and its append-only activity trail carrying the Appendix A transition code. The Blocked flag is an embedded value object (three columns), not a table.

```mermaid
erDiagram
    enrollments ||--o{ sprints : "enrollment_id"
    sprint_templates ||--o{ sprints : "sprint_template_id"
    enrollments ||--o{ tickets : "enrollment_id"
    sprints ||--o{ tickets : "sprint_id"
    ticket_templates o|--o{ tickets : "ticket_template_id"
    squad_members o|--o{ tickets : "assignee_member_id"
    tickets o|--o{ tickets : "parent_ticket_id"
    test_runs o|--o{ tickets : "source_test_run_id"
    event_instances o|--o{ tickets : "event_instance_id"
    event_instances o|--o{ tickets : "held_by_event_id"
    tickets o|--o{ tickets : "blocked_by_ticket_id"
    tickets ||--o{ ticket_activities : "ticket_id"
    squad_members o|--o{ ticket_activities : "actor_member_id"
    enrollments ||--o{ standup_prompts : "enrollment_id"
    sprints ||--o{ standup_prompts : "sprint_id"
    standup_prompts ||--o| standup_responses : "prompt_id"
    sprints {
        uuid id PK
        uuid enrollment_id FK
        uuid sprint_template_id FK
        smallint sprint_no
        text goal
        sprint_status status
        timestamptz started_at "NULL"
        bigint started_b "NULL"
        timestamptz closed_at "NULL"
        bigint closed_b "NULL"
        smallint completed_points "NULL; velocity input (FR-32)"
    }
    tickets {
        uuid id PK
        uuid enrollment_id FK
        uuid sprint_id FK "carry-over moves it (I-13)"
        uuid ticket_template_id FK "NULL"
        text display_key
        ticket_type type "discriminator"
        ticket_owner owner
        uuid assignee_member_id FK "NULL; peer tickets"
        kanban_column kanban_column
        integer position
        text title
        text description
        smallint story_points "NULL"
        boolean required
        smallint ac_version "NULL"
        smallint hidden_suite_version "NULL"
        bigint soft_deadline_b "NULL"
        bigint overdue_since_b "NULL"
        uuid parent_ticket_id FK "NULL; QA bugs"
        uuid source_test_run_id FK "NULL; failing QA run"
        uuid event_instance_id FK "NULL; incident or event bug"
        uuid held_by_event_id FK "NULL; peer hold"
        text blocked_reason "NULL"
        uuid blocked_by_ticket_id FK "NULL"
        timestamptz blocked_at "NULL"
        timestamptz created_at
        timestamptz done_at "NULL"
        bigint done_b "NULL"
    }
    ticket_activities {
        bigint id PK "identity"
        uuid ticket_id FK
        activity_kind kind
        transition_code transition "NULL"
        kanban_column from_column "NULL"
        kanban_column to_column "NULL"
        actor_kind actor
        uuid actor_member_id FK "NULL"
        jsonb detail
        timestamptz occurred_at
        bigint occurred_b
    }
    standup_prompts {
        uuid id PK
        uuid enrollment_id FK
        uuid sprint_id FK
        date business_date
        timestamptz prompted_at
    }
    standup_responses {
        uuid prompt_id PK, FK
        text yesterday
        text today
        text blockers "NULL"
        timestamptz answered_at
    }
```

### 6.1 Table Definitions

#### `sprints`

Runtime sprint, created for every sprint template at enrollment (FR-29, FR-30).

- **Mutability:** Closing fields write-once
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE** · `sprint_template_id` → `sprint_templates` **RESTRICT**
- **Defaults:** `id` = `gen_random_uuid()` · `status` = `'planned'`
- **CHECK:**
  - `ck_sp_closed`: `(status = 'closed') = (closed_at IS NOT NULL)`
- **Indexes:**
  - `ux_sp_number` unique: `(enrollment_id, sprint_no)`

#### `tickets`

Kanban card. UML generalization Ticket → Story / Bug / Incident / Buffer mapped to one table; `type` is the discriminator (FR-20 – FR-28, Appendix A).

- **Mutability:** Mutable
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE** · `sprint_id` → `sprints` **NO ACTION DEFERRABLE INITIALLY DEFERRED** · `ticket_template_id` → `ticket_templates` **RESTRICT** · `assignee_member_id` → `squad_members` **NO ACTION DEFERRABLE INITIALLY DEFERRED** · `parent_ticket_id` → `tickets` **CASCADE** · `source_test_run_id` → `test_runs` **SET NULL** · `event_instance_id` → `event_instances` **CASCADE** · `held_by_event_id` → `event_instances` **SET NULL** · `blocked_by_ticket_id` → `tickets` **SET NULL**
- **Defaults:** `id` = `gen_random_uuid()` · `kanban_column` = `'backlog'` · `position` = `0` · `required` = `false` · `created_at` = `now()`
- **CHECK:**
  - `ck_tk_peer_assignee`: `(owner = 'peer') = (assignee_member_id IS NOT NULL)`
  - `ck_tk_required`: `type = 'story' OR required = false`
  - `ck_tk_incident`: `type <> 'incident' OR event_instance_id IS NOT NULL`
  - `ck_tk_bug_origin`: `type <> 'bug' OR parent_ticket_id IS NOT NULL OR event_instance_id IS NOT NULL`
  - `ck_tk_template`: `type NOT IN ('story', 'buffer') OR ticket_template_id IS NOT NULL`
  - `ck_tk_blocked_reason`: `blocked_reason IS NULL OR char_length(blocked_reason) >= 10`
  - `ck_tk_blocked_column`: `blocked_reason IS NULL OR kanban_column IN ('to_do', 'in_progress')`
  - `ck_tk_blocked_link`: `blocked_by_ticket_id IS NULL OR blocked_reason IS NOT NULL`
  - `ck_tk_no_self_block`: `blocked_by_ticket_id IS NULL OR blocked_by_ticket_id <> id`
  - `ck_tk_done`: `(kanban_column = 'done') = (done_at IS NOT NULL)`
- **Indexes:**
  - `ux_tk_key` unique: `(enrollment_id, display_key)`
  - `ux_tk_one_incident_per_event` unique, partial: `(event_instance_id) WHERE type = 'incident'`
  - `ix_tk_board` b-tree: `(enrollment_id, kanban_column, position)`
  - `ix_tk_wip` partial: `(enrollment_id) WHERE owner = 'learner' AND kanban_column = 'in_progress'`
  - `ix_tk_blocked_by` partial: `(blocked_by_ticket_id) WHERE blocked_by_ticket_id IS NOT NULL`
  - `ix_tk_parent` partial: `(parent_ticket_id) WHERE parent_ticket_id IS NOT NULL`
  - `ix_tk_sprint` b-tree: `(sprint_id)`

#### `ticket_activities`

Every transition (with its Appendix A code), flag change and creation (FR-27, FR-50).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `ticket_id` → `tickets` **CASCADE** · `actor_member_id` → `squad_members` **CASCADE**
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Defaults:** `detail` = `'{}'` · `occurred_at` = `now()`
- **CHECK:**
  - `ck_ta_transition`: `kind <> 'transition' OR transition IS NOT NULL`
- **Indexes:**
  - `ix_ta_ticket` b-tree: `(ticket_id, id)`

#### `standup_prompts`

Daily asynchronous standup prompts [S] (FR-31, MT-7).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE** · `sprint_id` → `sprints` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `prompted_at` = `now()`
- **Indexes:**
  - `ux_stp_day` unique: `(enrollment_id, business_date)`

#### `standup_responses`

Learner's optional answer to a prompt [S].

- **Mutability:** Append-only
- **PK:** `(prompt_id)`
- **FK (ON DELETE):** `prompt_id` → `standup_prompts` **CASCADE**
- **Defaults:** `answered_at` = `now()`

