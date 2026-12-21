# WorkSim — SDD §4, Step 4A: Database ERD — ERD-09 – ERD-12

> Part of `claude/SDD_04a_Database_ERD.md` (index: conventions E-1 – E-11, ERD-00 overview, enums, storage placement, integrity rules, validation, decisions). Baseline: SRS v1.1 rev. g · ADR-001 – ADR-031. Every diagram is rendered with mermaid-cli 11.17.1. **rev. 2 (2026-11-18):** schema validation pass, see index §18.1.

## 11. ERD-09 — Knowledge Checks

Knowledge checks: the seeded draw per attempt, final graded answers, and attempt 1 as the score of record (generated column).

```mermaid
erDiagram
    enrollments ||--o{ knowledge_checks : "enrollment_id"
    sprints ||--o| knowledge_checks : "sprint_id"
    knowledge_checks ||--o{ quiz_attempts : "knowledge_check_id"
    quiz_attempts ||--o{ attempt_questions : "attempt_id"
    questions ||--o{ attempt_questions : "question_id"
    quiz_attempts ||--o{ attempt_answers : "attempt_id"
    questions ||--o{ attempt_answers : "question_id"
    answer_options ||--o{ attempt_answers : "option_id"
    knowledge_checks {
        uuid id PK
        uuid enrollment_id FK
        uuid sprint_id FK, UK
        timestamptz created_at
    }
    quiz_attempts {
        uuid id PK
        uuid knowledge_check_id FK
        smallint attempt_no
        bigint seed
        attempt_status status
        numeric(5,2) score_pct "NULL"
        boolean is_score_of_record "generated"
        timestamptz started_at
        timestamptz submitted_at "NULL"
    }
    attempt_questions {
        uuid attempt_id PK, FK
        smallint position PK
        uuid question_id FK
        uuid[] option_order
    }
    attempt_answers {
        uuid attempt_id PK, FK
        uuid question_id PK, FK
        uuid option_id FK
        boolean is_correct
        timestamptz answered_at
    }
```

### 11.1 Table Definitions

#### `knowledge_checks`

The sprint's check, created when its gate unlocks (FR-78, SEQ-42).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE** · `sprint_id` → `sprints` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `created_at` = `now()`
- **Unique columns:** `sprint_id`

#### `quiz_attempts`

Attempt k; attempt 1 is the score of record (FR-81, I-14, I-15).

- **Mutability:** Frozen once submitted
- **PK:** `(id)`
- **FK (ON DELETE):** `knowledge_check_id` → `knowledge_checks` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `status` = `'in_progress'` · `started_at` = `now()`
- **Generated (stored):** `is_score_of_record` = `(attempt_no = 1)`
- **CHECK:**
  - `ck_qa_submitted`: `(status = 'submitted') = (submitted_at IS NOT NULL AND score_pct IS NOT NULL)`
  - `ck_qa_score`: `score_pct IS NULL OR score_pct BETWEEN 0 AND 100`
- **Indexes:**
  - `ux_qa_number` unique: `(knowledge_check_id, attempt_no)`
  - `ux_qa_one_open` unique, partial: `(knowledge_check_id) WHERE status = 'in_progress'`

#### `attempt_questions`

The seeded draw of an attempt, in order, with shuffled option order.

- **Mutability:** Append-only
- **PK:** `(attempt_id, position)`
- **FK (ON DELETE):** `attempt_id` → `quiz_attempts` **CASCADE** · `question_id` → `questions` **RESTRICT**
- **Indexes:**
  - `ux_aq_question` unique: `(attempt_id, question_id)`

#### `attempt_answers`

Final answer per question, graded on the server (FR-80).

- **Mutability:** Append-only
- **PK:** `(attempt_id, question_id)`
- **FK (ON DELETE):** `attempt_id` → `quiz_attempts` **CASCADE** · `question_id` → `questions` **RESTRICT** · `option_id` → `answer_options` **RESTRICT**
- **Defaults:** `answered_at` = `now()`

## 12. ERD-10 — Metrics & Portfolio

Metric inputs as one append-only sequence (watermark, I-19), immutable snapshots and values, the portfolio and its read-model projection (ADR-029).

```mermaid
erDiagram
    enrollments ||--o{ metric_inputs : "enrollment_id"
    enrollments ||--o{ metric_snapshots : "enrollment_id"
    metric_snapshots ||--o{ metric_values : "snapshot_id"
    users ||--o| portfolios : "user_id"
    enrollments ||--o| portfolio_projections : "enrollment_id"
    portfolios ||--o{ portfolio_projections : "portfolio_id"
    metric_snapshots o|--o{ portfolio_projections : "latest_snapshot_id"
    metric_inputs {
        bigint id PK "identity"
        uuid enrollment_id FK
        metric_input_kind kind
        text source_table
        text source_id
        jsonb facts "e.g. on_time, rounds, passed"
        timestamptz recorded_at
    }
    metric_snapshots {
        uuid id PK
        uuid enrollment_id FK
        bigint watermark
        text formula_version
        timestamptz computed_at
    }
    metric_values {
        uuid snapshot_id PK, FK
        metric_code metric PK
        numeric(5,2) value "NULL"
        numeric numerator "NULL"
        numeric denominator "NULL"
    }
    portfolios {
        uuid id PK
        uuid user_id FK, UK
        citext slug UK
        visibility visibility
        timestamptz slug_changed_at "NULL; ≤ 1 change / 30 days"
        timestamptz created_at
    }
    portfolio_projections {
        uuid enrollment_id PK, FK
        uuid portfolio_id FK
        uuid latest_snapshot_id FK "NULL"
        bigint watermark
        text simulation_title
        track_type track
        enrollment_status enrollment_status
        jsonb summary "merged PRs, events, scores of record"
        timestamptz updated_at
    }
```

### 12.1 Table Definitions

#### `metric_inputs`

Single append-only input sequence; `id` is the ADR-029 watermark (I-19).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE**
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Defaults:** `recorded_at` = `now()`
- **Indexes:**
  - `ix_mi_enrollment` b-tree: `(enrollment_id, id)`
  - `ux_mi_source` unique: `(kind, source_table, source_id)`

#### `metric_snapshots`

One recomputation at watermark W with its formula version (FR-82, ADR-014).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `computed_at` = `now()`
- **Indexes:**
  - `ux_ms_watermark` unique: `(enrollment_id, watermark)`

#### `metric_values`

MT-1 … MT-7 of a snapshot; NULL value = "Not yet available" (I-16).

- **Mutability:** Append-only
- **PK:** `(snapshot_id, metric)`
- **FK (ON DELETE):** `snapshot_id` → `metric_snapshots` **CASCADE**
- **CHECK:**
  - `ck_mv_range`: `value IS NULL OR value BETWEEN 0 AND 100`
  - `ck_mv_available`: `value IS NOT NULL OR denominator IS NULL OR denominator = 0`

#### `portfolios`

Learner's public portfolio: slug and whole-portfolio visibility (FR-84, FR-85).

- **Mutability:** Mutable
- **PK:** `(id)`
- **FK (ON DELETE):** `user_id` → `users` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `visibility` = `'private'` · `created_at` = `now()`
- **Unique columns:** `user_id`, `slug`
- **CHECK:**
  - `ck_pf_slug`: `slug::text ~ '^[a-z0-9-]{3,30}$'`

#### `portfolio_projections`

Read model per non-withdrawn enrollment; public pages read only this (FR-83, ADR-029).

- **Mutability:** Read model (upserted by metric_recompute)
- **PK:** `(enrollment_id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE** · `portfolio_id` → `portfolios` **CASCADE** · `latest_snapshot_id` → `metric_snapshots` **SET NULL**
- **Defaults:** `watermark` = `0` · `updated_at` = `now()`
- **CHECK:**
  - `ck_pp_status`: `enrollment_status <> 'withdrawn'`
- **Indexes:**
  - `ix_pp_portfolio` b-tree: `(portfolio_id)`

## 13. ERD-11 — Notifications & Administration

Notifications, the admin audit log and security events. The two logs carry no FK to `users`, so their entries survive account erasure as pseudonymous rows.

```mermaid
erDiagram
    users ||--o{ notifications : "user_id"
    enrollments o|--o{ notifications : "enrollment_id"
    notifications {
        uuid id PK
        uuid user_id FK
        uuid enrollment_id FK "NULL"
        notification_type type
        text title
        text body
        text link_path "deep link"
        timestamptz created_at
        timestamptz read_at "NULL"
        timestamptz emailed_at "NULL"
    }
    audit_log_entries {
        bigint id PK "identity"
        uuid actor_user_id "NULL; no FK"
        user_role actor_role "NULL"
        text action
        text target_type
        text target_id
        inet ip "NULL"
        jsonb details
        timestamptz occurred_at
    }
    security_events {
        bigint id PK "identity"
        uuid user_id "NULL; no FK"
        security_event_kind kind
        text route
        inet ip "NULL"
        timestamptz occurred_at
    }
```

### 13.1 Table Definitions

#### `notifications`

In-app notifications with deep links; digest marker (FR-105, FR-106, UI-11).

- **Mutability:** Mutable (read_at, emailed_at)
- **PK:** `(id)`
- **FK (ON DELETE):** `user_id` → `users` **CASCADE** · `enrollment_id` → `enrollments` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `created_at` = `now()`
- **Indexes:**
  - `ix_nt_unread` partial: `(user_id, created_at DESC) WHERE read_at IS NULL`
  - `ix_nt_user` b-tree: `(user_id, created_at DESC)`

#### `audit_log_entries`

Admin actions, role changes, deletions, publications, Tier-2 code and certificate actions; kept 1 year (FR-103, NFR-19). No FK to users so entries survive erasure.

- **Mutability:** Append-only
- **PK:** `(id)`
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Defaults:** `details` = `'{}'` · `occurred_at` = `now()`
- **Indexes:**
  - `ix_al_time` b-tree: `(occurred_at)`
  - `ix_al_actor` b-tree: `(actor_user_id, occurred_at)`
  - `ix_al_target` b-tree: `(target_type, target_id)`

#### `security_events`

Rejected requests and subscriptions (FR-09, SEQ-05, SEQ-08); kept 1 year.

- **Mutability:** Append-only
- **PK:** `(id)`
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Defaults:** `occurred_at` = `now()`
- **Indexes:**
  - `ix_se_time` b-tree: `(occurred_at)`
  - `ix_se_user` b-tree: `(user_id, occurred_at)`

## 14. ERD-12 — Certification [C]

Tier-2 certification [C], designed to the same depth as the Must modules: centers, slots, bookings, single-use codes, proctored attempts, focus events, signing keys, certificates and revocations.

```mermaid
erDiagram
    centers ||--o{ exam_slots : "center_id"
    enrollments ||--o{ exam_bookings : "enrollment_id"
    exam_slots ||--o{ exam_bookings : "slot_id"
    exam_bookings ||--o| exam_access_codes : "booking_id"
    users o|--o{ exam_access_codes : "validated_by"
    users o|--o{ code_validation_attempts : "proctor_id"
    centers ||--o{ code_validation_attempts : "center_id"
    simulation_versions ||--o{ exam_questions : "version_id"
    exam_questions ||--o{ exam_answer_options : "question_id"
    exam_bookings ||--o| exam_attempts : "booking_id"
    enrollments ||--o{ exam_attempts : "enrollment_id"
    users o|--o{ exam_attempts : "proctor_id"
    exam_attempts ||--o{ exam_attempt_answers : "attempt_id"
    exam_questions ||--o{ exam_attempt_answers : "question_id"
    exam_answer_options ||--o{ exam_attempt_answers : "option_id"
    exam_attempts ||--o{ exam_focus_events : "attempt_id"
    exam_attempts o|--o{ certificates : "exam_attempt_id"
    signing_keys ||--o{ certificates : "key_id"
    certificates ||--o| certificate_revocations : "certificate_id"
    centers {
        uuid id PK
        text name
        text address
        text city
        text country
        smallint capacity
        center_status status
        timestamptz created_at
    }
    exam_slots {
        uuid id PK
        uuid center_id FK
        timestamptz starts_at
        timestamptz ends_at
        smallint capacity
        slot_status status
    }
    exam_bookings {
        uuid id PK
        uuid enrollment_id FK
        uuid slot_id FK
        booking_status status
        timestamptz booked_at
        timestamptz cancelled_at "NULL"
    }
    exam_access_codes {
        uuid id PK
        uuid booking_id FK, UK
        text code UK "Crockford Base32"
        timestamptz expires_at "slot end"
        timestamptz validated_at "NULL"
        uuid validated_by FK "NULL"
        timestamptz identity_checked_at "NULL"
        timestamptz invalidated_at "NULL; no-show / cancel"
    }
    code_validation_attempts {
        bigint id PK "identity"
        uuid proctor_id FK "NULL"
        uuid center_id FK
        bytea code_entered_hash
        boolean success
        inet ip "NULL"
        timestamptz occurred_at
    }
    exam_questions {
        uuid id PK
        uuid version_id FK
        track_type track
        text stem
        text concept_tag
    }
    exam_answer_options {
        uuid id PK
        uuid question_id FK
        text label
        boolean is_correct
        smallint position
    }
    exam_attempts {
        uuid id PK
        uuid booking_id FK, UK
        uuid enrollment_id FK
        smallint attempt_no
        uuid proctor_id FK "NULL"
        exam_attempt_status status
        numeric(5,2) auto_score_pct "NULL"
        numeric(5,2) proctor_score_pct "NULL"
        numeric(5,2) total_score_pct "NULL"
        boolean passed "generated"
        timestamptz started_at
        timestamptz submitted_at "NULL"
        timestamptz graded_at "NULL"
    }
    exam_attempt_answers {
        uuid attempt_id PK, FK
        uuid question_id PK, FK
        uuid option_id FK
        boolean is_correct
        timestamptz answered_at
    }
    exam_focus_events {
        bigint id PK "identity"
        uuid attempt_id FK
        focus_event_kind kind
        timestamptz occurred_at
    }
    signing_keys {
        text key_id PK
        bytea public_key
        timestamptz created_at
        timestamptz retired_at "NULL"
    }
    certificates {
        uuid id PK
        uuid exam_attempt_id FK "NULL; NULL after erasure"
        jsonb payload "NULL; canonical JSON; NULL after erasure"
        bytea signature "NULL"
        text key_id FK
        timestamptz issued_at
    }
    certificate_revocations {
        uuid certificate_id PK, FK
        text reason
        uuid revoked_by "NULL; no FK"
        timestamptz revoked_at
    }
```

### 14.1 Table Definitions

#### `centers`

Authorized testing center [C] (FR-89, FR-102).

- **Mutability:** Mutable
- **PK:** `(id)`
- **Defaults:** `id` = `gen_random_uuid()` · `status` = `'active'` · `created_at` = `now()`
- **CHECK:**
  - `ck_ce_capacity`: `capacity > 0`

#### `exam_slots`

Bookable exam slot at a center [C] (FR-89).

- **Mutability:** Mutable
- **PK:** `(id)`
- **FK (ON DELETE):** `center_id` → `centers` **RESTRICT**
- **Defaults:** `id` = `gen_random_uuid()` · `status` = `'open'`
- **CHECK:**
  - `ck_es_time`: `ends_at > starts_at`
  - `ck_es_capacity`: `capacity > 0`
- **Indexes:**
  - `ix_es_center_time` b-tree: `(center_id, starts_at)`

#### `exam_bookings`

One active booking per Completed enrollment [C] (FR-90, FR-98).

- **Mutability:** Mutable (status lifecycle)
- **PK:** `(id)`
- **FK (ON DELETE):** `enrollment_id` → `enrollments` **CASCADE** · `slot_id` → `exam_slots` **RESTRICT**
- **Defaults:** `id` = `gen_random_uuid()` · `status` = `'booked'` · `booked_at` = `now()`
- **Indexes:**
  - `ux_eb_active` unique, partial: `(enrollment_id) WHERE status IN ('booked', 'checked_in')`
  - `ix_eb_slot` partial: `(slot_id) WHERE status IN ('booked', 'checked_in')`

#### `exam_access_codes`

Single-use TEST-XXXX-XXXX code bound to learner, enrollment, center and slot [C] (FR-91, FR-92).

- **Mutability:** Write-once use
- **PK:** `(id)`
- **FK (ON DELETE):** `booking_id` → `exam_bookings` **CASCADE** · `validated_by` → `users` **SET NULL**
- **Defaults:** `id` = `gen_random_uuid()`
- **Unique columns:** `booking_id`, `code`
- **CHECK:**
  - `ck_eac_format`: `code ~ '^TEST-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$'`
  - `ck_eac_id_check`: `identity_checked_at IS NULL OR validated_at IS NOT NULL`

#### `code_validation_attempts`

Every proctor code entry, for rate limiting and audit [C] (FR-92).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `proctor_id` → `users` **SET NULL** · `center_id` → `centers` **CASCADE**
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Defaults:** `occurred_at` = `now()`
- **Indexes:**
  - `ix_cva_proctor` b-tree: `(proctor_id, occurred_at)`

#### `exam_questions`

Per-version exam bank [C] (FR-94).

- **Mutability:** Frozen with version
- **PK:** `(id)`
- **FK (ON DELETE):** `version_id` → `simulation_versions` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()`
- **Indexes:**
  - `ix_eq_version` b-tree: `(version_id, track)`

#### `exam_answer_options`

Options of an exam question; exactly one correct [C].

- **Mutability:** Frozen with version
- **PK:** `(id)`
- **FK (ON DELETE):** `question_id` → `exam_questions` **CASCADE**
- **Defaults:** `id` = `gen_random_uuid()` · `is_correct` = `false`
- **Indexes:**
  - `ux_eao_one_correct` unique, partial: `(question_id) WHERE is_correct`

#### `exam_attempts`

Proctored attempt: auto-graded part + proctor-scored code explanation; pass ≥ 70% (FR-93 – FR-95) [C].

- **Mutability:** Frozen once graded
- **PK:** `(id)`
- **FK (ON DELETE):** `booking_id` → `exam_bookings` **CASCADE** · `enrollment_id` → `enrollments` **CASCADE** · `proctor_id` → `users` **SET NULL**
- **Defaults:** `id` = `gen_random_uuid()` · `status` = `'in_progress'` · `started_at` = `now()`
- **Generated (stored):** `passed` = `(total_score_pct >= 70)`
- **Unique columns:** `booking_id`
- **CHECK:**
  - `ck_ea_attempts`: `attempt_no BETWEEN 1 AND 3`
  - `ck_ea_graded`: `(status = 'graded') = (total_score_pct IS NOT NULL)`
- **Indexes:**
  - `ux_ea_number` unique: `(enrollment_id, attempt_no)`

#### `exam_attempt_answers`

Auto-graded answers of an exam attempt [C].

- **Mutability:** Append-only
- **PK:** `(attempt_id, question_id)`
- **FK (ON DELETE):** `attempt_id` → `exam_attempts` **CASCADE** · `question_id` → `exam_questions` **RESTRICT** · `option_id` → `exam_answer_options` **RESTRICT**
- **Defaults:** `answered_at` = `now()`

#### `exam_focus_events`

Focus-loss and tab-switch log for proctor review [C] (FR-93).

- **Mutability:** Append-only
- **PK:** `(id)`
- **FK (ON DELETE):** `attempt_id` → `exam_attempts` **CASCADE**
- **Identity:** `id` (`GENERATED ALWAYS AS IDENTITY`)
- **Defaults:** `occurred_at` = `now()`
- **Indexes:**
  - `ix_efe_attempt` b-tree: `(attempt_id)`

#### `signing_keys`

Public halves of Ed25519 signing keys; private keys stay in the secret store [C] (FR-96).

- **Mutability:** Append-only (retired_at set once)
- **PK:** `(key_id)`
- **Defaults:** `created_at` = `now()`

#### `certificates`

Signed certificate; `id` is the public certId. Survives account erasure as ID + status only (FR-96, NFR-18) [C].

- **Mutability:** Append-only (erasure exception)
- **PK:** `(id)`
- **FK (ON DELETE):** `exam_attempt_id` → `exam_attempts` **SET NULL** · `key_id` → `signing_keys` **RESTRICT**
- **Defaults:** `id` = `gen_random_uuid()` · `issued_at` = `now()`
- **CHECK:**
  - `ck_cert_signed`: `(payload IS NULL) = (signature IS NULL)`
- **Indexes:**
  - `ux_cert_attempt` unique, partial: `(exam_attempt_id) WHERE exam_attempt_id IS NOT NULL`

#### `certificate_revocations`

Revocation by an administrator, or "holder record removed" on erasure [C] (FR-97, NFR-18).

- **Mutability:** Append-only
- **PK:** `(certificate_id)`
- **FK (ON DELETE):** `certificate_id` → `certificates` **RESTRICT**
- **Defaults:** `revoked_at` = `now()`

