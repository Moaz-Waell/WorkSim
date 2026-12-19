CREATE EXTENSION IF NOT EXISTS citext;
CREATE TYPE user_role AS ENUM ('learner', 'administrator', 'proctor');
CREATE TYPE account_status AS ENUM ('active', 'suspended', 'pending_deletion');
CREATE TYPE ui_theme AS ENUM ('system', 'light', 'dark');
CREATE TYPE token_purpose AS ENUM ('email_verification', 'password_reset');
CREATE TYPE idp_provider AS ENUM ('google', 'linkedin');
CREATE TYPE data_request_kind AS ENUM ('export', 'deletion');
CREATE TYPE request_status AS ENUM ('requested', 'processing', 'completed', 'failed');
CREATE TYPE security_event_kind AS ENUM ('forbidden_request', 'rejected_subscription', 'csrf_failure');
CREATE TYPE version_status AS ENUM ('draft', 'published');
CREATE TYPE difficulty AS ENUM ('beginner', 'intermediate', 'advanced');
CREATE TYPE track_type AS ENUM ('frontend', 'backend');
CREATE TYPE sandbox_image AS ENUM ('fe_node', 'be_python');
CREATE TYPE ticket_type AS ENUM ('story', 'bug', 'incident', 'buffer');
CREATE TYPE ticket_owner AS ENUM ('learner', 'peer');
CREATE TYPE test_suite_kind AS ENUM ('visible', 'hidden');
CREATE TYPE event_type AS ENUM ('external_service_outage', 'upstream_dependency_delay', 'scope_adjustment', 'teammate_handoff', 'breaking_schema_update', 'qa_bug_report');
CREATE TYPE agent_role AS ENUM ('project_manager', 'product_owner', 'scrum_master', 'tech_lead', 'peer_developer', 'qa_automation', 'technical_mentor');
CREATE TYPE enrollment_status AS ENUM ('onboarding', 'active', 'paused', 'completed', 'withdrawn');
CREATE TYPE pause_reason AS ENUM ('inactivity', 'planned_leave');
CREATE TYPE decision_kind AS ENUM ('sprint_planned', 'scope_change', 'event', 'approval', 'merge', 'learner_returned', 'sprint_closed', 'simulation_completed', 'other');
CREATE TYPE sprint_status AS ENUM ('planned', 'active', 'closed');
CREATE TYPE kanban_column AS ENUM ('backlog', 'to_do', 'in_progress', 'code_review', 'in_qa', 'done');
CREATE TYPE transition_code AS ENUM ('T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'F1', 'F2', 'P1');
CREATE TYPE activity_kind AS ENUM ('created', 'transition', 'flag_set', 'flag_cleared', 'overdue', 'carried_over');
CREATE TYPE actor_kind AS ENUM ('learner', 'agent', 'system');
CREATE TYPE main_source AS ENUM ('starter', 'merge', 'event_patch');
CREATE TYPE wc_status AS ENUM ('active', 'archived');
CREATE TYPE file_resolution AS ENUM ('keep_mine', 'take_main', 'edit_manually');
CREATE TYPE run_kind AS ENUM ('visible', 'gate', 'qa');
CREATE TYPE gate_purpose AS ENUM ('submission', 'revalidation');
CREATE TYPE run_status AS ENUM ('queued', 'running', 'passed', 'failed', 'time_limit_exceeded', 'out_of_memory', 'process_limit');
CREATE TYPE test_outcome AS ENUM ('passed', 'failed', 'error', 'skipped');
CREATE TYPE pr_status AS ENUM ('open', 'withdrawn', 'merged');
CREATE TYPE revision_event_kind AS ENUM ('gate_passed', 'gate_failed', 'review_scheduled', 'approved', 'changes_requested', 'changes_requested_final', 'approval_carried_forward', 'needs_update', 'revalidated', 'withdrawn', 'qa_passed', 'qa_failed', 'qa_superseded', 'merged');
CREATE TYPE round_kind AS ENUM ('llm', 'gate_only');
CREATE TYPE verdict AS ENUM ('approve', 'request_changes', 'changes_requested_final');
CREATE TYPE severity AS ENUM ('blocking', 'non_blocking');
CREATE TYPE channel_kind AS ENUM ('general', 'dev_team', 'qa_testing', 'mentor', 'dm');
CREATE TYPE message_status AS ENUM ('delivered', 'queued', 'answered');
CREATE TYPE guardrail_outcome AS ENUM ('passed', 'regenerated', 'fallback');
CREATE TYPE guardrail_rule AS ENUM ('code_length', 'solution_overlap');
CREATE TYPE tool_outcome AS ENUM ('executed', 'rejected', 'invalid');
CREATE TYPE llm_provider AS ENUM ('gemini', 'groq');
CREATE TYPE llm_outcome AS ENUM ('ok', 'retried', 'failed_over', 'failed');
CREATE TYPE job_kind AS ENUM ('visible_run', 'gate_run', 'qa_run', 'review_round', 'revalidate_open_prs', 'peer_progress', 'peer_status_post', 'sm_acknowledge_blocker', 'assign_alternative_work', 'sprint_planning', 'sprint_gate_check', 'sprint_summary', 'standup_prompt', 'deadline_check', 'overdue_nudge', 'inactivity_check', 'release_queued', 'queued_reply', 'chat_reply_watchdog', 'event_fire', 'incident_announcement', 'event_hold_release', 'metric_recompute', 'send_email', 'email_digest', 'data_export', 'account_erasure', 'exam_no_show_check');
CREATE TYPE job_status AS ENUM ('pending', 'running', 'done', 'failed', 'suspended', 'cancelled');
CREATE TYPE timing_mode AS ENUM ('immediate', 'business_offset', 'shift_anchored');
CREATE TYPE event_status AS ENUM ('scheduled', 'deferred', 'skipped', 'fired', 'resolved');
CREATE TYPE signal_kind AS ENUM ('ack', 'action', 'comms');
CREATE TYPE attempt_status AS ENUM ('in_progress', 'submitted');
CREATE TYPE metric_input_kind AS ENUM ('gate_result', 'review_round', 'qa_result', 'pr_merged', 'ticket_done', 'event_resolved', 'sprint_closed', 'standup_prompted', 'standup_answered');
CREATE TYPE metric_code AS ENUM ('mt1', 'mt2', 'mt3', 'mt4', 'mt5', 'mt6', 'mt7');
CREATE TYPE visibility AS ENUM ('private', 'public');
CREATE TYPE notification_type AS ENUM ('review_verdict', 'qa_result', 'gate_result', 'mention', 'incident', 'overdue_nudge', 'queued_replies_released', 'sprint_transition', 'knowledge_check_ready', 'update_from_main', 'dependency_done', 'simulation_resumed', 'account');
CREATE TYPE center_status AS ENUM ('active', 'inactive');
CREATE TYPE slot_status AS ENUM ('open', 'cancelled');
CREATE TYPE booking_status AS ENUM ('booked', 'cancelled', 'checked_in', 'completed', 'no_show');
CREATE TYPE exam_attempt_status AS ENUM ('in_progress', 'submitted', 'graded');
CREATE TYPE focus_event_kind AS ENUM ('focus_loss', 'tab_switch', 'fullscreen_exit');
CREATE TABLE users (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  role user_role NOT NULL,
  email citext NOT NULL UNIQUE,
  email_verified_at timestamptz,
  password_hash text,
  full_name text NOT NULL,
  bio text,
  skill_tags text[] NOT NULL DEFAULT '{}',
  avatar_key text,
  github_url text,
  linkedin_url text,
  theme ui_theme NOT NULL DEFAULT 'system',
  email_digest_enabled boolean NOT NULL DEFAULT true,
  status account_status NOT NULL DEFAULT 'active',
  center_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  suspended_at timestamptz,
  deletion_requested_at timestamptz,
  PRIMARY KEY (id),
  CONSTRAINT ck_users_proctor_center CHECK ((role = 'proctor') = (center_id IS NOT NULL)),
  CONSTRAINT ck_users_email_lower CHECK (email = lower(email))
);
CREATE TABLE shift_window_versions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  timezone text NOT NULL,
  shift_start time NOT NULL,
  workdays smallint[] NOT NULL,
  effective_from timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT ck_swv_workdays CHECK (cardinality(workdays) BETWEEN 4 AND 7 AND workdays <@ ARRAY[0,1,2,3,4,5,6]::smallint[])
);
CREATE TABLE refresh_tokens (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  family_id uuid NOT NULL,
  parent_id uuid,
  token_hash bytea NOT NULL UNIQUE,
  issued_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  revoked_at timestamptz,
  ip inet,
  user_agent text,
  PRIMARY KEY (id),
  CONSTRAINT ck_rt_expiry CHECK (expires_at > issued_at)
);
CREATE TABLE one_time_tokens (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  purpose token_purpose NOT NULL,
  token_hash bytea NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  PRIMARY KEY (id),
  CONSTRAINT ck_ott_expiry CHECK (expires_at > created_at)
);
CREATE TABLE federated_identities (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  provider idp_provider NOT NULL,
  subject text NOT NULL,
  email_at_link citext NOT NULL,
  linked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id)
);
CREATE TABLE data_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind data_request_kind NOT NULL,
  status request_status NOT NULL DEFAULT 'requested',
  requested_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  export_key text,
  export_expires_at timestamptz,
  PRIMARY KEY (id),
  CONSTRAINT ck_dr_export_key CHECK (kind = 'export' OR export_key IS NULL)
);
CREATE TABLE simulations (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  slug citext NOT NULL UNIQUE,
  title text NOT NULL,
  business_domain text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid,
  PRIMARY KEY (id)
);
CREATE TABLE simulation_versions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  simulation_id uuid NOT NULL,
  version_no integer NOT NULL,
  status version_status NOT NULL DEFAULT 'draft',
  difficulty difficulty NOT NULL,
  estimated_sprints smallint NOT NULL,
  baseline_competencies text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  published_by uuid,
  PRIMARY KEY (id),
  CONSTRAINT ck_sv_published CHECK ((status = 'published') = (published_at IS NOT NULL)),
  CONSTRAINT ck_sv_sprints CHECK (estimated_sprints >= 1)
);
CREATE TABLE version_tracks (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  version_id uuid NOT NULL,
  track track_type NOT NULL,
  languages text[] NOT NULL,
  image sandbox_image NOT NULL,
  starter_manifest jsonb NOT NULL,
  api_contract_key text NOT NULL,
  PRIMARY KEY (id)
);
CREATE TABLE version_documents (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  version_id uuid NOT NULL,
  title text NOT NULL,
  url text NOT NULL,
  PRIMARY KEY (id)
);
CREATE TABLE genesis_artifacts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  version_id uuid NOT NULL,
  stage smallint NOT NULL,
  title text NOT NULL,
  content_key text NOT NULL,
  text_alternative_key text,
  PRIMARY KEY (id),
  CONSTRAINT ck_ga_stage CHECK (stage BETWEEN 1 AND 6)
);
CREATE TABLE sprint_templates (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  version_id uuid NOT NULL,
  sprint_no smallint NOT NULL,
  goal text NOT NULL,
  quiz_question_count smallint NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ck_st_no CHECK (sprint_no >= 1),
  CONSTRAINT ck_st_quiz CHECK (quiz_question_count BETWEEN 5 AND 8)
);
CREATE TABLE ticket_templates (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  sprint_template_id uuid NOT NULL,
  track track_type NOT NULL,
  key text NOT NULL,
  type ticket_type NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  story_points smallint,
  required boolean NOT NULL DEFAULT true,
  deadline_offset_b bigint,
  peer_plan jsonb,
  depends_on_id uuid,
  linked_docs jsonb NOT NULL DEFAULT '[]',
  PRIMARY KEY (id),
  CONSTRAINT ck_tt_type CHECK (type IN ('story', 'buffer')),
  CONSTRAINT ck_tt_required CHECK (type = 'story' OR required = false),
  CONSTRAINT ck_tt_points CHECK (story_points IS NULL OR story_points > 0)
);
CREATE TABLE acceptance_criteria_versions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  ticket_template_id uuid NOT NULL,
  ac_version smallint NOT NULL,
  items jsonb NOT NULL,
  PRIMARY KEY (id)
);
CREATE TABLE test_suites (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  ticket_template_id uuid NOT NULL,
  kind test_suite_kind NOT NULL,
  suite_version smallint NOT NULL,
  files_key text NOT NULL,
  test_index jsonb NOT NULL,
  PRIMARY KEY (id)
);
CREATE TABLE reference_solutions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  ticket_template_id uuid NOT NULL UNIQUE,
  files_key text NOT NULL,
  PRIMARY KEY (id)
);
CREATE TABLE questions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  sprint_template_id uuid NOT NULL,
  stem text NOT NULL,
  concept_tag text NOT NULL,
  explanation text NOT NULL,
  reinforcement text NOT NULL,
  related_ticket_template_id uuid,
  PRIMARY KEY (id)
);
CREATE TABLE answer_options (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL,
  label text NOT NULL,
  is_correct boolean NOT NULL DEFAULT false,
  position smallint NOT NULL,
  PRIMARY KEY (id)
);
CREATE TABLE event_templates (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  sprint_template_id uuid NOT NULL,
  event_type event_type NOT NULL,
  window_start_b bigint NOT NULL,
  window_end_b bigint NOT NULL,
  effects jsonb NOT NULL,
  expected_action jsonb NOT NULL,
  signal_rules jsonb NOT NULL,
  resolve_target_b bigint NOT NULL,
  announcement_text text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ck_et_window CHECK (window_end_b > window_start_b AND window_start_b >= 0),
  CONSTRAINT ck_et_target CHECK (resolve_target_b > 0)
);
CREATE TABLE persona_prompts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  version_id uuid NOT NULL,
  agent_role agent_role NOT NULL,
  prompt_version text NOT NULL,
  body text NOT NULL,
  PRIMARY KEY (id)
);
CREATE TABLE enrollments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  learner_id uuid NOT NULL,
  simulation_id uuid NOT NULL,
  version_id uuid NOT NULL,
  track track_type NOT NULL,
  status enrollment_status NOT NULL DEFAULT 'onboarding',
  current_sprint_no smallint,
  clock_origin_at timestamptz,
  last_activity_b bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  activated_at timestamptz,
  completed_at timestamptz,
  withdrawn_at timestamptz,
  PRIMARY KEY (id),
  CONSTRAINT ck_en_clock CHECK (status = 'onboarding' OR clock_origin_at IS NOT NULL)
);
CREATE TABLE enrollment_status_changes (
  id bigint GENERATED ALWAYS AS IDENTITY,
  enrollment_id uuid NOT NULL,
  from_status enrollment_status,
  to_status enrollment_status NOT NULL,
  reason text NOT NULL,
  paused_business_days numeric(6,2),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id)
);
CREATE TABLE pause_intervals (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL,
  reason pause_reason NOT NULL,
  started_at timestamptz NOT NULL,
  started_b bigint NOT NULL,
  ended_at timestamptz,
  PRIMARY KEY (id),
  CONSTRAINT ck_pi_order CHECK (ended_at IS NULL OR ended_at > started_at)
);
CREATE TABLE genesis_confirmations (
  enrollment_id uuid NOT NULL,
  stage smallint NOT NULL,
  confirmed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (enrollment_id, stage),
  CONSTRAINT ck_gc_stage CHECK (stage BETWEEN 1 AND 6)
);
CREATE TABLE squad_members (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL,
  agent_role agent_role NOT NULL,
  display_name text NOT NULL,
  avatar_key text NOT NULL,
  covered_track track_type,
  persona_prompt_id uuid NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ck_sm_peer_track CHECK ((agent_role = 'peer_developer') = (covered_track IS NOT NULL))
);
CREATE TABLE decision_log_entries (
  id bigint GENERATED ALWAYS AS IDENTITY,
  enrollment_id uuid NOT NULL,
  kind decision_kind NOT NULL,
  summary text NOT NULL,
  ticket_id uuid,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  occurred_b bigint NOT NULL,
  PRIMARY KEY (id)
);
CREATE TABLE sprints (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL,
  sprint_template_id uuid NOT NULL,
  sprint_no smallint NOT NULL,
  goal text NOT NULL,
  status sprint_status NOT NULL DEFAULT 'planned',
  started_at timestamptz,
  started_b bigint,
  closed_at timestamptz,
  closed_b bigint,
  completed_points smallint,
  PRIMARY KEY (id),
  CONSTRAINT ck_sp_closed CHECK ((status = 'closed') = (closed_at IS NOT NULL))
);
CREATE TABLE tickets (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL,
  sprint_id uuid NOT NULL,
  ticket_template_id uuid,
  display_key text NOT NULL,
  type ticket_type NOT NULL,
  owner ticket_owner NOT NULL,
  assignee_member_id uuid,
  kanban_column kanban_column NOT NULL DEFAULT 'backlog',
  position integer NOT NULL DEFAULT 0,
  title text NOT NULL,
  description text NOT NULL,
  story_points smallint,
  required boolean NOT NULL DEFAULT false,
  ac_version smallint,
  hidden_suite_version smallint,
  soft_deadline_b bigint,
  overdue_since_b bigint,
  parent_ticket_id uuid,
  source_test_run_id uuid,
  event_instance_id uuid,
  held_by_event_id uuid,
  blocked_reason text,
  blocked_by_ticket_id uuid,
  blocked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  done_at timestamptz,
  done_b bigint,
  PRIMARY KEY (id),
  CONSTRAINT ck_tk_peer_assignee CHECK ((owner = 'peer') = (assignee_member_id IS NOT NULL)),
  CONSTRAINT ck_tk_required CHECK (type = 'story' OR required = false),
  CONSTRAINT ck_tk_incident CHECK (type <> 'incident' OR event_instance_id IS NOT NULL),
  CONSTRAINT ck_tk_bug_origin CHECK (type <> 'bug' OR parent_ticket_id IS NOT NULL OR event_instance_id IS NOT NULL),
  CONSTRAINT ck_tk_template CHECK (type NOT IN ('story', 'buffer') OR ticket_template_id IS NOT NULL),
  CONSTRAINT ck_tk_blocked_reason CHECK (blocked_reason IS NULL OR char_length(blocked_reason) >= 10),
  CONSTRAINT ck_tk_blocked_column CHECK (blocked_reason IS NULL OR kanban_column IN ('to_do', 'in_progress')),
  CONSTRAINT ck_tk_blocked_link CHECK (blocked_by_ticket_id IS NULL OR blocked_reason IS NOT NULL),
  CONSTRAINT ck_tk_no_self_block CHECK (blocked_by_ticket_id IS NULL OR blocked_by_ticket_id <> id),
  CONSTRAINT ck_tk_done CHECK ((kanban_column = 'done') = (done_at IS NOT NULL))
);
CREATE TABLE ticket_activities (
  id bigint GENERATED ALWAYS AS IDENTITY,
  ticket_id uuid NOT NULL,
  kind activity_kind NOT NULL,
  transition transition_code,
  from_column kanban_column,
  to_column kanban_column,
  actor actor_kind NOT NULL,
  actor_member_id uuid,
  detail jsonb NOT NULL DEFAULT '{}',
  occurred_at timestamptz NOT NULL DEFAULT now(),
  occurred_b bigint NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ck_ta_transition CHECK (kind <> 'transition' OR transition IS NOT NULL)
);
CREATE TABLE standup_prompts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL,
  sprint_id uuid NOT NULL,
  business_date date NOT NULL,
  prompted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id)
);
CREATE TABLE standup_responses (
  prompt_id uuid NOT NULL,
  yesterday text NOT NULL,
  today text NOT NULL,
  blockers text,
  answered_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (prompt_id)
);
CREATE TABLE repositories (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL UNIQUE,
  head_seq integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id)
);
CREATE TABLE main_revisions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  repository_id uuid NOT NULL,
  seq integer NOT NULL,
  parent_id uuid,
  source main_source NOT NULL,
  manifest jsonb NOT NULL,
  changed_paths text[] NOT NULL DEFAULT '{}',
  file_count smallint NOT NULL,
  total_bytes integer NOT NULL,
  source_pr_revision_id uuid,
  source_event_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT ck_mr_limits CHECK (file_count <= 200 AND total_bytes <= 10485760),
  CONSTRAINT ck_mr_parent CHECK ((seq = 0) = (parent_id IS NULL)),
  CONSTRAINT ck_mr_source CHECK ((source = 'merge') = (source_pr_revision_id IS NOT NULL) AND (source = 'event_patch') = (source_event_id IS NOT NULL))
);
CREATE TABLE working_copies (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL UNIQUE,
  enrollment_id uuid NOT NULL,
  base_revision_id uuid NOT NULL,
  state_version integer NOT NULL DEFAULT 0,
  passing_state_version integer,
  status wc_status NOT NULL DEFAULT 'active',
  stale_since timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  PRIMARY KEY (id),
  CONSTRAINT ck_wc_passing CHECK (passing_state_version IS NULL OR passing_state_version <= state_version)
);
CREATE TABLE working_copy_files (
  working_copy_id uuid NOT NULL,
  path text NOT NULL,
  content text NOT NULL,
  is_deleted boolean NOT NULL DEFAULT false,
  revision integer NOT NULL,
  saved_at timestamptz NOT NULL DEFAULT now(),
  saved_session uuid NOT NULL,
  resolution file_resolution,
  PRIMARY KEY (working_copy_id, path),
  CONSTRAINT ck_wcf_size CHECK (octet_length(content) <= 1048576),
  CONSTRAINT ck_wcf_revision CHECK (revision >= 1)
);
CREATE TABLE paste_events (
  id bigint GENERATED ALWAYS AS IDENTITY,
  working_copy_id uuid NOT NULL,
  path text NOT NULL,
  char_count integer NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT ck_pe_size CHECK (char_count > 200)
);
CREATE TABLE test_runs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL,
  kind run_kind NOT NULL,
  gate_purpose gate_purpose,
  working_copy_id uuid,
  state_version integer,
  pr_revision_id uuid,
  candidate_revision_id uuid,
  candidate_manifest jsonb,
  suite_id uuid NOT NULL,
  image sandbox_image NOT NULL,
  status run_status NOT NULL DEFAULT 'queued',
  lint_passed boolean,
  output text,
  output_truncated boolean NOT NULL DEFAULT false,
  first_qa_run boolean NOT NULL DEFAULT false,
  superseded boolean NOT NULL DEFAULT false,
  duration_ms integer,
  peak_memory_bytes bigint,
  requested_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  finished_at timestamptz,
  PRIMARY KEY (id),
  CONSTRAINT ck_tr_visible CHECK (kind <> 'visible' OR (working_copy_id IS NOT NULL AND state_version IS NOT NULL AND pr_revision_id IS NULL)),
  CONSTRAINT ck_tr_gate CHECK (kind <> 'gate' OR (pr_revision_id IS NOT NULL AND gate_purpose IS NOT NULL)),
  CONSTRAINT ck_tr_qa CHECK (kind <> 'qa' OR (pr_revision_id IS NOT NULL AND candidate_revision_id IS NOT NULL)),
  CONSTRAINT ck_tr_purpose CHECK ((kind = 'gate') = (gate_purpose IS NOT NULL)),
  CONSTRAINT ck_tr_output CHECK (output IS NULL OR octet_length(output) <= 65536),
  CONSTRAINT ck_tr_first_qa CHECK (first_qa_run = false OR kind = 'qa')
);
CREATE TABLE test_run_files (
  test_run_id uuid NOT NULL,
  path text NOT NULL,
  content text NOT NULL,
  is_deleted boolean NOT NULL DEFAULT false,
  PRIMARY KEY (test_run_id, path)
);
CREATE TABLE test_case_results (
  id bigint GENERATED ALWAYS AS IDENTITY,
  test_run_id uuid NOT NULL,
  name text NOT NULL,
  category text,
  outcome test_outcome NOT NULL,
  message text,
  stack_trace text,
  duration_ms integer,
  PRIMARY KEY (id)
);
CREATE TABLE pull_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL UNIQUE,
  enrollment_id uuid NOT NULL,
  status pr_status NOT NULL DEFAULT 'open',
  current_revision_no integer NOT NULL DEFAULT 1,
  llm_rounds_used smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  merged_at timestamptz,
  PRIMARY KEY (id),
  CONSTRAINT ck_pr_rounds CHECK (llm_rounds_used BETWEEN 0 AND 3),
  CONSTRAINT ck_pr_merged CHECK ((status = 'merged') = (merged_at IS NOT NULL))
);
CREATE TABLE pr_revisions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  pull_request_id uuid NOT NULL,
  revision_no integer NOT NULL,
  previous_revision_id uuid,
  base_revision_id uuid NOT NULL,
  snapshot_manifest jsonb NOT NULL,
  submitted_state_version integer NOT NULL,
  unified_diff text NOT NULL,
  incremental_diff text,
  files_changed smallint NOT NULL,
  lines_added integer NOT NULL,
  lines_removed integer NOT NULL,
  rebase_only boolean NOT NULL DEFAULT false,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT ck_prr_previous CHECK ((revision_no = 1) = (previous_revision_id IS NULL)),
  CONSTRAINT ck_prr_rebase CHECK (rebase_only = false OR revision_no > 1)
);
CREATE TABLE pr_revision_events (
  id bigint GENERATED ALWAYS AS IDENTITY,
  pr_revision_id uuid NOT NULL,
  kind revision_event_kind NOT NULL,
  test_run_id uuid,
  review_round_id uuid,
  detail jsonb NOT NULL DEFAULT '{}',
  occurred_at timestamptz NOT NULL DEFAULT now(),
  occurred_b bigint NOT NULL,
  PRIMARY KEY (id)
);
CREATE TABLE review_rounds (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  pull_request_id uuid NOT NULL,
  pr_revision_id uuid NOT NULL UNIQUE,
  round_no smallint NOT NULL,
  kind round_kind NOT NULL,
  proposed_verdict verdict,
  recorded_verdict verdict NOT NULL,
  verdict_rule text,
  reviewed_at timestamptz NOT NULL DEFAULT now(),
  reviewed_b bigint NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ck_rr_kind CHECK ((kind = 'llm' AND round_no BETWEEN 1 AND 3 AND proposed_verdict IS NOT NULL) OR (kind = 'gate_only' AND round_no >= 4 AND proposed_verdict IS NULL))
);
CREATE TABLE review_comments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  review_round_id uuid NOT NULL,
  pull_request_id uuid NOT NULL,
  file_path text NOT NULL,
  line integer NOT NULL,
  severity severity NOT NULL,
  proposed_severity severity NOT NULL,
  downgraded boolean GENERATED ALWAYS AS (severity <> proposed_severity) STORED,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT ck_rc_line CHECK (line >= 1)
);
CREATE TABLE comment_replies (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  comment_id uuid NOT NULL,
  author actor_kind NOT NULL,
  author_member_id uuid,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT ck_cr_author CHECK ((author = 'agent') = (author_member_id IS NOT NULL))
);
CREATE TABLE comment_resolutions (
  comment_id uuid NOT NULL,
  resolved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (comment_id)
);
CREATE TABLE channels (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL,
  kind channel_kind NOT NULL,
  dm_member_id uuid,
  default_owner_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT ck_ch_dm CHECK ((kind = 'dm') = (dm_member_id IS NOT NULL))
);
CREATE TABLE messages (
  id bigint GENERATED ALWAYS AS IDENTITY,
  channel_id uuid NOT NULL,
  enrollment_id uuid NOT NULL,
  author actor_kind NOT NULL,
  author_member_id uuid,
  client_msg_id uuid,
  body_md text NOT NULL,
  card jsonb,
  status message_status NOT NULL DEFAULT 'delivered',
  queued_for_member_id uuid,
  routed_member_id uuid,
  is_fallback boolean NOT NULL DEFAULT false,
  guardrail guardrail_outcome,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_b bigint NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ck_msg_agent CHECK ((author = 'agent') = (author_member_id IS NOT NULL)),
  CONSTRAINT ck_msg_learner CHECK ((author = 'learner') = (client_msg_id IS NOT NULL)),
  CONSTRAINT ck_msg_queued CHECK ((status IN ('queued', 'answered')) = (queued_for_member_id IS NOT NULL) AND (status = 'delivered' OR author = 'learner')),
  CONSTRAINT ck_msg_routed CHECK (routed_member_id IS NULL OR author = 'learner'),
  CONSTRAINT ck_msg_body CHECK (char_length(body_md) <= 8000)
);
CREATE TABLE message_replies (
  learner_message_id bigint NOT NULL,
  agent_message_id bigint NOT NULL,
  PRIMARY KEY (learner_message_id)
);
CREATE TABLE agent_tool_calls (
  id bigint GENERATED ALWAYS AS IDENTITY,
  enrollment_id uuid NOT NULL,
  member_id uuid NOT NULL,
  message_id bigint,
  tool_name text NOT NULL,
  arguments jsonb NOT NULL,
  outcome tool_outcome NOT NULL,
  reject_reason text,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT ck_atc_reason CHECK (outcome = 'executed' OR reject_reason IS NOT NULL)
);
CREATE TABLE mentor_guardrail_events (
  id bigint GENERATED ALWAYS AS IDENTITY,
  enrollment_id uuid NOT NULL,
  message_id bigint,
  candidate_no smallint NOT NULL,
  rule guardrail_rule NOT NULL,
  overlap_score numeric(5,4),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT ck_mge_candidate CHECK (candidate_no IN (1, 2))
);
CREATE TABLE mentor_hint_counts (
  enrollment_id uuid NOT NULL,
  sprint_id uuid NOT NULL,
  hints integer NOT NULL DEFAULT 0,
  PRIMARY KEY (enrollment_id, sprint_id),
  CONSTRAINT ck_mhc_hints CHECK (hints >= 0)
);
CREATE TABLE llm_usage (
  id bigint GENERATED ALWAYS AS IDENTITY,
  user_id uuid NOT NULL,
  enrollment_id uuid,
  usage_date date NOT NULL,
  agent_role agent_role NOT NULL,
  provider llm_provider NOT NULL,
  model text NOT NULL,
  prompt_tokens integer NOT NULL,
  completion_tokens integer NOT NULL,
  from_mentor_reserve boolean NOT NULL DEFAULT false,
  latency_ms integer NOT NULL,
  outcome llm_outcome NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id)
);
CREATE TABLE token_budgets (
  user_id uuid NOT NULL,
  daily_tokens integer NOT NULL,
  mentor_reserve_pct smallint NOT NULL DEFAULT 20,
  set_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id),
  CONSTRAINT ck_tb_values CHECK (daily_tokens > 0 AND mentor_reserve_pct BETWEEN 0 AND 100)
);
CREATE TABLE jobs (
  id bigint GENERATED ALWAYS AS IDENTITY,
  kind job_kind NOT NULL,
  status job_status NOT NULL DEFAULT 'pending',
  enrollment_id uuid,
  payload jsonb NOT NULL DEFAULT '{}',
  timing timing_mode NOT NULL,
  business_due bigint,
  due_at timestamptz NOT NULL,
  lease_token uuid,
  lease_expires_at timestamptz,
  attempts smallint NOT NULL DEFAULT 0,
  max_attempts smallint NOT NULL DEFAULT 5,
  dedupe_key text,
  last_error text,
  cancel_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  PRIMARY KEY (id),
  CONSTRAINT ck_job_business CHECK ((timing = 'business_offset') = (business_due IS NOT NULL)),
  CONSTRAINT ck_job_lease CHECK ((status = 'running') = (lease_token IS NOT NULL AND lease_expires_at IS NOT NULL)),
  CONSTRAINT ck_job_attempts CHECK (attempts BETWEEN 0 AND max_attempts)
);
CREATE TABLE event_instances (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL,
  sprint_id uuid NOT NULL,
  event_template_id uuid NOT NULL,
  status event_status NOT NULL DEFAULT 'scheduled',
  business_due bigint NOT NULL,
  window_start_b bigint NOT NULL,
  window_end_b bigint NOT NULL,
  fired_b bigint,
  announced_b bigint,
  resolved_b bigint,
  expected_action jsonb NOT NULL,
  resolve_target_b bigint NOT NULL,
  skip_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT ck_ei_fired CHECK (status NOT IN ('fired', 'resolved') OR fired_b IS NOT NULL),
  CONSTRAINT ck_ei_resolved CHECK ((status = 'resolved') = (resolved_b IS NOT NULL)),
  CONSTRAINT ck_ei_skipped CHECK ((status = 'skipped') = (skip_reason IS NOT NULL)),
  CONSTRAINT ck_ei_window CHECK (business_due BETWEEN window_start_b AND window_end_b)
);
CREATE TABLE event_signals (
  id bigint GENERATED ALWAYS AS IDENTITY,
  event_instance_id uuid NOT NULL,
  kind signal_kind NOT NULL,
  action text NOT NULL,
  source_ref jsonb NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  occurred_b bigint NOT NULL,
  PRIMARY KEY (id)
);
CREATE TABLE knowledge_checks (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL,
  sprint_id uuid NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id)
);
CREATE TABLE quiz_attempts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  knowledge_check_id uuid NOT NULL,
  attempt_no smallint NOT NULL,
  seed bigint NOT NULL,
  status attempt_status NOT NULL DEFAULT 'in_progress',
  score_pct numeric(5,2),
  is_score_of_record boolean GENERATED ALWAYS AS (attempt_no = 1) STORED,
  started_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz,
  PRIMARY KEY (id),
  CONSTRAINT ck_qa_submitted CHECK ((status = 'submitted') = (submitted_at IS NOT NULL AND score_pct IS NOT NULL)),
  CONSTRAINT ck_qa_score CHECK (score_pct IS NULL OR score_pct BETWEEN 0 AND 100)
);
CREATE TABLE attempt_questions (
  attempt_id uuid NOT NULL,
  position smallint NOT NULL,
  question_id uuid NOT NULL,
  option_order uuid[] NOT NULL,
  PRIMARY KEY (attempt_id, position)
);
CREATE TABLE attempt_answers (
  attempt_id uuid NOT NULL,
  question_id uuid NOT NULL,
  option_id uuid NOT NULL,
  is_correct boolean NOT NULL,
  answered_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (attempt_id, question_id)
);
CREATE TABLE metric_inputs (
  id bigint GENERATED ALWAYS AS IDENTITY,
  enrollment_id uuid NOT NULL,
  kind metric_input_kind NOT NULL,
  source_table text NOT NULL,
  source_id text NOT NULL,
  facts jsonb NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id)
);
CREATE TABLE metric_snapshots (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL,
  watermark bigint NOT NULL,
  formula_version text NOT NULL,
  computed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id)
);
CREATE TABLE metric_values (
  snapshot_id uuid NOT NULL,
  metric metric_code NOT NULL,
  value numeric(5,2),
  numerator numeric,
  denominator numeric,
  PRIMARY KEY (snapshot_id, metric),
  CONSTRAINT ck_mv_range CHECK (value IS NULL OR value BETWEEN 0 AND 100),
  CONSTRAINT ck_mv_available CHECK (value IS NOT NULL OR denominator IS NULL OR denominator = 0)
);
CREATE TABLE portfolios (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  slug citext NOT NULL UNIQUE,
  visibility visibility NOT NULL DEFAULT 'private',
  slug_changed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT ck_pf_slug CHECK (slug::text ~ '^[a-z0-9-]{3,30}$')
);
CREATE TABLE portfolio_projections (
  enrollment_id uuid NOT NULL,
  portfolio_id uuid NOT NULL,
  latest_snapshot_id uuid,
  watermark bigint NOT NULL DEFAULT 0,
  simulation_title text NOT NULL,
  track track_type NOT NULL,
  enrollment_status enrollment_status NOT NULL,
  summary jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (enrollment_id),
  CONSTRAINT ck_pp_status CHECK (enrollment_status <> 'withdrawn')
);
CREATE TABLE notifications (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  enrollment_id uuid,
  type notification_type NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  link_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  emailed_at timestamptz,
  PRIMARY KEY (id)
);
CREATE TABLE audit_log_entries (
  id bigint GENERATED ALWAYS AS IDENTITY,
  actor_user_id uuid,
  actor_role user_role,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text NOT NULL,
  ip inet,
  details jsonb NOT NULL DEFAULT '{}',
  occurred_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id)
);
CREATE TABLE security_events (
  id bigint GENERATED ALWAYS AS IDENTITY,
  user_id uuid,
  kind security_event_kind NOT NULL,
  route text NOT NULL,
  ip inet,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id)
);
CREATE TABLE centers (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text NOT NULL,
  city text NOT NULL,
  country text NOT NULL,
  capacity smallint NOT NULL,
  status center_status NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT ck_ce_capacity CHECK (capacity > 0)
);
CREATE TABLE exam_slots (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  center_id uuid NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  capacity smallint NOT NULL,
  status slot_status NOT NULL DEFAULT 'open',
  PRIMARY KEY (id),
  CONSTRAINT ck_es_time CHECK (ends_at > starts_at),
  CONSTRAINT ck_es_capacity CHECK (capacity > 0)
);
CREATE TABLE exam_bookings (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL,
  slot_id uuid NOT NULL,
  status booking_status NOT NULL DEFAULT 'booked',
  booked_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz,
  PRIMARY KEY (id)
);
CREATE TABLE exam_access_codes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL UNIQUE,
  code text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  validated_at timestamptz,
  validated_by uuid,
  identity_checked_at timestamptz,
  invalidated_at timestamptz,
  PRIMARY KEY (id),
  CONSTRAINT ck_eac_format CHECK (code ~ '^TEST-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$'),
  CONSTRAINT ck_eac_id_check CHECK (identity_checked_at IS NULL OR validated_at IS NOT NULL)
);
CREATE TABLE code_validation_attempts (
  id bigint GENERATED ALWAYS AS IDENTITY,
  proctor_id uuid,
  center_id uuid NOT NULL,
  code_entered_hash bytea NOT NULL,
  success boolean NOT NULL,
  ip inet,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id)
);
CREATE TABLE exam_questions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  version_id uuid NOT NULL,
  track track_type NOT NULL,
  stem text NOT NULL,
  concept_tag text NOT NULL,
  PRIMARY KEY (id)
);
CREATE TABLE exam_answer_options (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL,
  label text NOT NULL,
  is_correct boolean NOT NULL DEFAULT false,
  position smallint NOT NULL,
  PRIMARY KEY (id)
);
CREATE TABLE exam_attempts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL UNIQUE,
  enrollment_id uuid NOT NULL,
  attempt_no smallint NOT NULL,
  proctor_id uuid,
  status exam_attempt_status NOT NULL DEFAULT 'in_progress',
  auto_score_pct numeric(5,2),
  proctor_score_pct numeric(5,2),
  total_score_pct numeric(5,2),
  passed boolean GENERATED ALWAYS AS (total_score_pct >= 70) STORED,
  started_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz,
  graded_at timestamptz,
  PRIMARY KEY (id),
  CONSTRAINT ck_ea_attempts CHECK (attempt_no BETWEEN 1 AND 3),
  CONSTRAINT ck_ea_graded CHECK ((status = 'graded') = (total_score_pct IS NOT NULL))
);
CREATE TABLE exam_attempt_answers (
  attempt_id uuid NOT NULL,
  question_id uuid NOT NULL,
  option_id uuid NOT NULL,
  is_correct boolean NOT NULL,
  answered_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (attempt_id, question_id)
);
CREATE TABLE exam_focus_events (
  id bigint GENERATED ALWAYS AS IDENTITY,
  attempt_id uuid NOT NULL,
  kind focus_event_kind NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id)
);
CREATE TABLE signing_keys (
  key_id text NOT NULL,
  public_key bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  retired_at timestamptz,
  PRIMARY KEY (key_id)
);
CREATE TABLE certificates (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  exam_attempt_id uuid,
  payload jsonb,
  signature bytea,
  key_id text NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT ck_cert_signed CHECK ((payload IS NULL) = (signature IS NULL))
);
CREATE TABLE certificate_revocations (
  certificate_id uuid NOT NULL,
  reason text NOT NULL,
  revoked_by uuid,
  revoked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (certificate_id)
);
ALTER TABLE users ADD CONSTRAINT fk_users_center_id FOREIGN KEY (center_id) REFERENCES centers(id) ON DELETE RESTRICT;
ALTER TABLE shift_window_versions ADD CONSTRAINT fk_shift_window_versions_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE refresh_tokens ADD CONSTRAINT fk_refresh_tokens_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE refresh_tokens ADD CONSTRAINT fk_refresh_tokens_parent_id FOREIGN KEY (parent_id) REFERENCES refresh_tokens(id) ON DELETE SET NULL;
ALTER TABLE one_time_tokens ADD CONSTRAINT fk_one_time_tokens_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE federated_identities ADD CONSTRAINT fk_federated_identities_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE data_requests ADD CONSTRAINT fk_data_requests_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE simulations ADD CONSTRAINT fk_simulations_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE simulation_versions ADD CONSTRAINT fk_simulation_versions_simulation_id FOREIGN KEY (simulation_id) REFERENCES simulations(id) ON DELETE CASCADE;
ALTER TABLE simulation_versions ADD CONSTRAINT fk_simulation_versions_published_by FOREIGN KEY (published_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE version_tracks ADD CONSTRAINT fk_version_tracks_version_id FOREIGN KEY (version_id) REFERENCES simulation_versions(id) ON DELETE CASCADE;
ALTER TABLE version_documents ADD CONSTRAINT fk_version_documents_version_id FOREIGN KEY (version_id) REFERENCES simulation_versions(id) ON DELETE CASCADE;
ALTER TABLE genesis_artifacts ADD CONSTRAINT fk_genesis_artifacts_version_id FOREIGN KEY (version_id) REFERENCES simulation_versions(id) ON DELETE CASCADE;
ALTER TABLE sprint_templates ADD CONSTRAINT fk_sprint_templates_version_id FOREIGN KEY (version_id) REFERENCES simulation_versions(id) ON DELETE CASCADE;
ALTER TABLE ticket_templates ADD CONSTRAINT fk_ticket_templates_sprint_template_id FOREIGN KEY (sprint_template_id) REFERENCES sprint_templates(id) ON DELETE CASCADE;
ALTER TABLE ticket_templates ADD CONSTRAINT fk_ticket_templates_depends_on_id FOREIGN KEY (depends_on_id) REFERENCES ticket_templates(id) ON DELETE SET NULL;
ALTER TABLE acceptance_criteria_versions ADD CONSTRAINT fk_acceptance_criteria_versions_ticket_template_id FOREIGN KEY (ticket_template_id) REFERENCES ticket_templates(id) ON DELETE CASCADE;
ALTER TABLE test_suites ADD CONSTRAINT fk_test_suites_ticket_template_id FOREIGN KEY (ticket_template_id) REFERENCES ticket_templates(id) ON DELETE CASCADE;
ALTER TABLE reference_solutions ADD CONSTRAINT fk_reference_solutions_ticket_template_id FOREIGN KEY (ticket_template_id) REFERENCES ticket_templates(id) ON DELETE CASCADE;
ALTER TABLE questions ADD CONSTRAINT fk_questions_sprint_template_id FOREIGN KEY (sprint_template_id) REFERENCES sprint_templates(id) ON DELETE CASCADE;
ALTER TABLE questions ADD CONSTRAINT fk_questions_related_ticket_template_id FOREIGN KEY (related_ticket_template_id) REFERENCES ticket_templates(id) ON DELETE SET NULL;
ALTER TABLE answer_options ADD CONSTRAINT fk_answer_options_question_id FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE;
ALTER TABLE event_templates ADD CONSTRAINT fk_event_templates_sprint_template_id FOREIGN KEY (sprint_template_id) REFERENCES sprint_templates(id) ON DELETE CASCADE;
ALTER TABLE persona_prompts ADD CONSTRAINT fk_persona_prompts_version_id FOREIGN KEY (version_id) REFERENCES simulation_versions(id) ON DELETE CASCADE;
ALTER TABLE enrollments ADD CONSTRAINT fk_enrollments_learner_id FOREIGN KEY (learner_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE enrollments ADD CONSTRAINT fk_enrollments_simulation_id FOREIGN KEY (simulation_id) REFERENCES simulations(id) ON DELETE RESTRICT;
ALTER TABLE enrollments ADD CONSTRAINT fk_enrollments_version_id FOREIGN KEY (version_id) REFERENCES simulation_versions(id) ON DELETE RESTRICT;
ALTER TABLE enrollment_status_changes ADD CONSTRAINT fk_enrollment_status_changes_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE pause_intervals ADD CONSTRAINT fk_pause_intervals_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE genesis_confirmations ADD CONSTRAINT fk_genesis_confirmations_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE squad_members ADD CONSTRAINT fk_squad_members_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE squad_members ADD CONSTRAINT fk_squad_members_persona_prompt_id FOREIGN KEY (persona_prompt_id) REFERENCES persona_prompts(id) ON DELETE RESTRICT;
ALTER TABLE decision_log_entries ADD CONSTRAINT fk_decision_log_entries_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE decision_log_entries ADD CONSTRAINT fk_decision_log_entries_ticket_id FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE;
ALTER TABLE sprints ADD CONSTRAINT fk_sprints_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE sprints ADD CONSTRAINT fk_sprints_sprint_template_id FOREIGN KEY (sprint_template_id) REFERENCES sprint_templates(id) ON DELETE RESTRICT;
ALTER TABLE tickets ADD CONSTRAINT fk_tickets_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE tickets ADD CONSTRAINT fk_tickets_sprint_id FOREIGN KEY (sprint_id) REFERENCES sprints(id) ON DELETE NO ACTION DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE tickets ADD CONSTRAINT fk_tickets_ticket_template_id FOREIGN KEY (ticket_template_id) REFERENCES ticket_templates(id) ON DELETE RESTRICT;
ALTER TABLE tickets ADD CONSTRAINT fk_tickets_assignee_member_id FOREIGN KEY (assignee_member_id) REFERENCES squad_members(id) ON DELETE NO ACTION DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE tickets ADD CONSTRAINT fk_tickets_parent_ticket_id FOREIGN KEY (parent_ticket_id) REFERENCES tickets(id) ON DELETE CASCADE;
ALTER TABLE tickets ADD CONSTRAINT fk_tickets_source_test_run_id FOREIGN KEY (source_test_run_id) REFERENCES test_runs(id) ON DELETE SET NULL;
ALTER TABLE tickets ADD CONSTRAINT fk_tickets_event_instance_id FOREIGN KEY (event_instance_id) REFERENCES event_instances(id) ON DELETE CASCADE;
ALTER TABLE tickets ADD CONSTRAINT fk_tickets_held_by_event_id FOREIGN KEY (held_by_event_id) REFERENCES event_instances(id) ON DELETE SET NULL;
ALTER TABLE tickets ADD CONSTRAINT fk_tickets_blocked_by_ticket_id FOREIGN KEY (blocked_by_ticket_id) REFERENCES tickets(id) ON DELETE SET NULL;
ALTER TABLE ticket_activities ADD CONSTRAINT fk_ticket_activities_ticket_id FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE;
ALTER TABLE ticket_activities ADD CONSTRAINT fk_ticket_activities_actor_member_id FOREIGN KEY (actor_member_id) REFERENCES squad_members(id) ON DELETE CASCADE;
ALTER TABLE standup_prompts ADD CONSTRAINT fk_standup_prompts_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE standup_prompts ADD CONSTRAINT fk_standup_prompts_sprint_id FOREIGN KEY (sprint_id) REFERENCES sprints(id) ON DELETE CASCADE;
ALTER TABLE standup_responses ADD CONSTRAINT fk_standup_responses_prompt_id FOREIGN KEY (prompt_id) REFERENCES standup_prompts(id) ON DELETE CASCADE;
ALTER TABLE repositories ADD CONSTRAINT fk_repositories_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE main_revisions ADD CONSTRAINT fk_main_revisions_repository_id FOREIGN KEY (repository_id) REFERENCES repositories(id) ON DELETE CASCADE;
ALTER TABLE main_revisions ADD CONSTRAINT fk_main_revisions_parent_id FOREIGN KEY (parent_id) REFERENCES main_revisions(id) ON DELETE CASCADE;
ALTER TABLE main_revisions ADD CONSTRAINT fk_main_revisions_source_pr_revision_id FOREIGN KEY (source_pr_revision_id) REFERENCES pr_revisions(id) ON DELETE CASCADE;
ALTER TABLE main_revisions ADD CONSTRAINT fk_main_revisions_source_event_id FOREIGN KEY (source_event_id) REFERENCES event_instances(id) ON DELETE CASCADE;
ALTER TABLE working_copies ADD CONSTRAINT fk_working_copies_ticket_id FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE;
ALTER TABLE working_copies ADD CONSTRAINT fk_working_copies_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE working_copies ADD CONSTRAINT fk_working_copies_base_revision_id FOREIGN KEY (base_revision_id) REFERENCES main_revisions(id) ON DELETE NO ACTION DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE working_copy_files ADD CONSTRAINT fk_working_copy_files_working_copy_id FOREIGN KEY (working_copy_id) REFERENCES working_copies(id) ON DELETE CASCADE;
ALTER TABLE paste_events ADD CONSTRAINT fk_paste_events_working_copy_id FOREIGN KEY (working_copy_id) REFERENCES working_copies(id) ON DELETE CASCADE;
ALTER TABLE test_runs ADD CONSTRAINT fk_test_runs_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE test_runs ADD CONSTRAINT fk_test_runs_working_copy_id FOREIGN KEY (working_copy_id) REFERENCES working_copies(id) ON DELETE CASCADE;
ALTER TABLE test_runs ADD CONSTRAINT fk_test_runs_pr_revision_id FOREIGN KEY (pr_revision_id) REFERENCES pr_revisions(id) ON DELETE CASCADE;
ALTER TABLE test_runs ADD CONSTRAINT fk_test_runs_candidate_revision_id FOREIGN KEY (candidate_revision_id) REFERENCES main_revisions(id) ON DELETE CASCADE;
ALTER TABLE test_runs ADD CONSTRAINT fk_test_runs_suite_id FOREIGN KEY (suite_id) REFERENCES test_suites(id) ON DELETE RESTRICT;
ALTER TABLE test_run_files ADD CONSTRAINT fk_test_run_files_test_run_id FOREIGN KEY (test_run_id) REFERENCES test_runs(id) ON DELETE CASCADE;
ALTER TABLE test_case_results ADD CONSTRAINT fk_test_case_results_test_run_id FOREIGN KEY (test_run_id) REFERENCES test_runs(id) ON DELETE CASCADE;
ALTER TABLE pull_requests ADD CONSTRAINT fk_pull_requests_ticket_id FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE;
ALTER TABLE pull_requests ADD CONSTRAINT fk_pull_requests_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE pr_revisions ADD CONSTRAINT fk_pr_revisions_pull_request_id FOREIGN KEY (pull_request_id) REFERENCES pull_requests(id) ON DELETE CASCADE;
ALTER TABLE pr_revisions ADD CONSTRAINT fk_pr_revisions_previous_revision_id FOREIGN KEY (previous_revision_id) REFERENCES pr_revisions(id) ON DELETE CASCADE;
ALTER TABLE pr_revisions ADD CONSTRAINT fk_pr_revisions_base_revision_id FOREIGN KEY (base_revision_id) REFERENCES main_revisions(id) ON DELETE NO ACTION DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE pr_revision_events ADD CONSTRAINT fk_pr_revision_events_pr_revision_id FOREIGN KEY (pr_revision_id) REFERENCES pr_revisions(id) ON DELETE CASCADE;
ALTER TABLE pr_revision_events ADD CONSTRAINT fk_pr_revision_events_test_run_id FOREIGN KEY (test_run_id) REFERENCES test_runs(id) ON DELETE CASCADE;
ALTER TABLE pr_revision_events ADD CONSTRAINT fk_pr_revision_events_review_round_id FOREIGN KEY (review_round_id) REFERENCES review_rounds(id) ON DELETE CASCADE;
ALTER TABLE review_rounds ADD CONSTRAINT fk_review_rounds_pull_request_id FOREIGN KEY (pull_request_id) REFERENCES pull_requests(id) ON DELETE CASCADE;
ALTER TABLE review_rounds ADD CONSTRAINT fk_review_rounds_pr_revision_id FOREIGN KEY (pr_revision_id) REFERENCES pr_revisions(id) ON DELETE CASCADE;
ALTER TABLE review_comments ADD CONSTRAINT fk_review_comments_review_round_id FOREIGN KEY (review_round_id) REFERENCES review_rounds(id) ON DELETE CASCADE;
ALTER TABLE review_comments ADD CONSTRAINT fk_review_comments_pull_request_id FOREIGN KEY (pull_request_id) REFERENCES pull_requests(id) ON DELETE CASCADE;
ALTER TABLE comment_replies ADD CONSTRAINT fk_comment_replies_comment_id FOREIGN KEY (comment_id) REFERENCES review_comments(id) ON DELETE CASCADE;
ALTER TABLE comment_replies ADD CONSTRAINT fk_comment_replies_author_member_id FOREIGN KEY (author_member_id) REFERENCES squad_members(id) ON DELETE CASCADE;
ALTER TABLE comment_resolutions ADD CONSTRAINT fk_comment_resolutions_comment_id FOREIGN KEY (comment_id) REFERENCES review_comments(id) ON DELETE CASCADE;
ALTER TABLE channels ADD CONSTRAINT fk_channels_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE channels ADD CONSTRAINT fk_channels_dm_member_id FOREIGN KEY (dm_member_id) REFERENCES squad_members(id) ON DELETE CASCADE;
ALTER TABLE channels ADD CONSTRAINT fk_channels_default_owner_id FOREIGN KEY (default_owner_id) REFERENCES squad_members(id) ON DELETE NO ACTION DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE messages ADD CONSTRAINT fk_messages_channel_id FOREIGN KEY (channel_id) REFERENCES channels(id) ON DELETE CASCADE;
ALTER TABLE messages ADD CONSTRAINT fk_messages_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE messages ADD CONSTRAINT fk_messages_author_member_id FOREIGN KEY (author_member_id) REFERENCES squad_members(id) ON DELETE CASCADE;
ALTER TABLE messages ADD CONSTRAINT fk_messages_queued_for_member_id FOREIGN KEY (queued_for_member_id) REFERENCES squad_members(id) ON DELETE CASCADE;
ALTER TABLE messages ADD CONSTRAINT fk_messages_routed_member_id FOREIGN KEY (routed_member_id) REFERENCES squad_members(id) ON DELETE CASCADE;
ALTER TABLE message_replies ADD CONSTRAINT fk_message_replies_learner_message_id FOREIGN KEY (learner_message_id) REFERENCES messages(id) ON DELETE CASCADE;
ALTER TABLE message_replies ADD CONSTRAINT fk_message_replies_agent_message_id FOREIGN KEY (agent_message_id) REFERENCES messages(id) ON DELETE CASCADE;
ALTER TABLE agent_tool_calls ADD CONSTRAINT fk_agent_tool_calls_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE agent_tool_calls ADD CONSTRAINT fk_agent_tool_calls_member_id FOREIGN KEY (member_id) REFERENCES squad_members(id) ON DELETE CASCADE;
ALTER TABLE agent_tool_calls ADD CONSTRAINT fk_agent_tool_calls_message_id FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE;
ALTER TABLE mentor_guardrail_events ADD CONSTRAINT fk_mentor_guardrail_events_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE mentor_guardrail_events ADD CONSTRAINT fk_mentor_guardrail_events_message_id FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE;
ALTER TABLE mentor_hint_counts ADD CONSTRAINT fk_mentor_hint_counts_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE mentor_hint_counts ADD CONSTRAINT fk_mentor_hint_counts_sprint_id FOREIGN KEY (sprint_id) REFERENCES sprints(id) ON DELETE CASCADE;
ALTER TABLE llm_usage ADD CONSTRAINT fk_llm_usage_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE llm_usage ADD CONSTRAINT fk_llm_usage_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE token_budgets ADD CONSTRAINT fk_token_budgets_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE token_budgets ADD CONSTRAINT fk_token_budgets_set_by FOREIGN KEY (set_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE jobs ADD CONSTRAINT fk_jobs_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE event_instances ADD CONSTRAINT fk_event_instances_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE event_instances ADD CONSTRAINT fk_event_instances_sprint_id FOREIGN KEY (sprint_id) REFERENCES sprints(id) ON DELETE CASCADE;
ALTER TABLE event_instances ADD CONSTRAINT fk_event_instances_event_template_id FOREIGN KEY (event_template_id) REFERENCES event_templates(id) ON DELETE RESTRICT;
ALTER TABLE event_signals ADD CONSTRAINT fk_event_signals_event_instance_id FOREIGN KEY (event_instance_id) REFERENCES event_instances(id) ON DELETE CASCADE;
ALTER TABLE knowledge_checks ADD CONSTRAINT fk_knowledge_checks_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE knowledge_checks ADD CONSTRAINT fk_knowledge_checks_sprint_id FOREIGN KEY (sprint_id) REFERENCES sprints(id) ON DELETE CASCADE;
ALTER TABLE quiz_attempts ADD CONSTRAINT fk_quiz_attempts_knowledge_check_id FOREIGN KEY (knowledge_check_id) REFERENCES knowledge_checks(id) ON DELETE CASCADE;
ALTER TABLE attempt_questions ADD CONSTRAINT fk_attempt_questions_attempt_id FOREIGN KEY (attempt_id) REFERENCES quiz_attempts(id) ON DELETE CASCADE;
ALTER TABLE attempt_questions ADD CONSTRAINT fk_attempt_questions_question_id FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE RESTRICT;
ALTER TABLE attempt_answers ADD CONSTRAINT fk_attempt_answers_attempt_id FOREIGN KEY (attempt_id) REFERENCES quiz_attempts(id) ON DELETE CASCADE;
ALTER TABLE attempt_answers ADD CONSTRAINT fk_attempt_answers_question_id FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE RESTRICT;
ALTER TABLE attempt_answers ADD CONSTRAINT fk_attempt_answers_option_id FOREIGN KEY (option_id) REFERENCES answer_options(id) ON DELETE RESTRICT;
ALTER TABLE metric_inputs ADD CONSTRAINT fk_metric_inputs_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE metric_snapshots ADD CONSTRAINT fk_metric_snapshots_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE metric_values ADD CONSTRAINT fk_metric_values_snapshot_id FOREIGN KEY (snapshot_id) REFERENCES metric_snapshots(id) ON DELETE CASCADE;
ALTER TABLE portfolios ADD CONSTRAINT fk_portfolios_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE portfolio_projections ADD CONSTRAINT fk_portfolio_projections_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE portfolio_projections ADD CONSTRAINT fk_portfolio_projections_portfolio_id FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE;
ALTER TABLE portfolio_projections ADD CONSTRAINT fk_portfolio_projections_latest_snapshot_id FOREIGN KEY (latest_snapshot_id) REFERENCES metric_snapshots(id) ON DELETE SET NULL;
ALTER TABLE notifications ADD CONSTRAINT fk_notifications_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE notifications ADD CONSTRAINT fk_notifications_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE exam_slots ADD CONSTRAINT fk_exam_slots_center_id FOREIGN KEY (center_id) REFERENCES centers(id) ON DELETE RESTRICT;
ALTER TABLE exam_bookings ADD CONSTRAINT fk_exam_bookings_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE exam_bookings ADD CONSTRAINT fk_exam_bookings_slot_id FOREIGN KEY (slot_id) REFERENCES exam_slots(id) ON DELETE RESTRICT;
ALTER TABLE exam_access_codes ADD CONSTRAINT fk_exam_access_codes_booking_id FOREIGN KEY (booking_id) REFERENCES exam_bookings(id) ON DELETE CASCADE;
ALTER TABLE exam_access_codes ADD CONSTRAINT fk_exam_access_codes_validated_by FOREIGN KEY (validated_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE code_validation_attempts ADD CONSTRAINT fk_code_validation_attempts_proctor_id FOREIGN KEY (proctor_id) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE code_validation_attempts ADD CONSTRAINT fk_code_validation_attempts_center_id FOREIGN KEY (center_id) REFERENCES centers(id) ON DELETE CASCADE;
ALTER TABLE exam_questions ADD CONSTRAINT fk_exam_questions_version_id FOREIGN KEY (version_id) REFERENCES simulation_versions(id) ON DELETE CASCADE;
ALTER TABLE exam_answer_options ADD CONSTRAINT fk_exam_answer_options_question_id FOREIGN KEY (question_id) REFERENCES exam_questions(id) ON DELETE CASCADE;
ALTER TABLE exam_attempts ADD CONSTRAINT fk_exam_attempts_booking_id FOREIGN KEY (booking_id) REFERENCES exam_bookings(id) ON DELETE CASCADE;
ALTER TABLE exam_attempts ADD CONSTRAINT fk_exam_attempts_enrollment_id FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE;
ALTER TABLE exam_attempts ADD CONSTRAINT fk_exam_attempts_proctor_id FOREIGN KEY (proctor_id) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE exam_attempt_answers ADD CONSTRAINT fk_exam_attempt_answers_attempt_id FOREIGN KEY (attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE;
ALTER TABLE exam_attempt_answers ADD CONSTRAINT fk_exam_attempt_answers_question_id FOREIGN KEY (question_id) REFERENCES exam_questions(id) ON DELETE RESTRICT;
ALTER TABLE exam_attempt_answers ADD CONSTRAINT fk_exam_attempt_answers_option_id FOREIGN KEY (option_id) REFERENCES exam_answer_options(id) ON DELETE RESTRICT;
ALTER TABLE exam_focus_events ADD CONSTRAINT fk_exam_focus_events_attempt_id FOREIGN KEY (attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE;
ALTER TABLE certificates ADD CONSTRAINT fk_certificates_exam_attempt_id FOREIGN KEY (exam_attempt_id) REFERENCES exam_attempts(id) ON DELETE SET NULL;
ALTER TABLE certificates ADD CONSTRAINT fk_certificates_key_id FOREIGN KEY (key_id) REFERENCES signing_keys(key_id) ON DELETE RESTRICT;
ALTER TABLE certificate_revocations ADD CONSTRAINT fk_certificate_revocations_certificate_id FOREIGN KEY (certificate_id) REFERENCES certificates(id) ON DELETE RESTRICT;
CREATE INDEX ix_users_role_status ON users (role, status);
CREATE INDEX ix_users_center_id_fk ON users (center_id);
CREATE UNIQUE INDEX ux_swv_user_effective ON shift_window_versions (user_id, effective_from);
CREATE INDEX ix_rt_family ON refresh_tokens (family_id);
CREATE INDEX ix_rt_user_live ON refresh_tokens (user_id) WHERE revoked_at IS NULL;
CREATE INDEX ix_refresh_tokens_parent_id_fk ON refresh_tokens (parent_id);
CREATE INDEX ix_ott_user_open ON one_time_tokens (user_id, purpose, created_at DESC) WHERE consumed_at IS NULL;
CREATE UNIQUE INDEX ux_fi_provider_subject ON federated_identities (provider, subject);
CREATE UNIQUE INDEX ux_fi_user_provider ON federated_identities (user_id, provider);
CREATE UNIQUE INDEX ux_dr_open ON data_requests (user_id, kind) WHERE status IN ('requested', 'processing');
CREATE INDEX ix_simulations_created_by_fk ON simulations (created_by);
CREATE UNIQUE INDEX ux_sv_number ON simulation_versions (simulation_id, version_no);
CREATE UNIQUE INDEX ux_sv_one_draft ON simulation_versions (simulation_id) WHERE status = 'draft';
CREATE INDEX ix_sv_catalog ON simulation_versions (simulation_id, version_no DESC) WHERE status = 'published';
CREATE INDEX ix_simulation_versions_published_by_fk ON simulation_versions (published_by);
CREATE UNIQUE INDEX ux_vt_track ON version_tracks (version_id, track);
CREATE INDEX ix_vd_version ON version_documents (version_id);
CREATE UNIQUE INDEX ux_ga_stage ON genesis_artifacts (version_id, stage);
CREATE UNIQUE INDEX ux_st_number ON sprint_templates (version_id, sprint_no);
CREATE UNIQUE INDEX ux_tt_key ON ticket_templates (sprint_template_id, key);
CREATE INDEX ix_ticket_templates_depends_on_id_fk ON ticket_templates (depends_on_id);
CREATE UNIQUE INDEX ux_acv_version ON acceptance_criteria_versions (ticket_template_id, ac_version);
CREATE UNIQUE INDEX ux_ts_version ON test_suites (ticket_template_id, kind, suite_version);
CREATE INDEX ix_q_sprint ON questions (sprint_template_id);
CREATE INDEX ix_questions_related_ticket_template_id_fk ON questions (related_ticket_template_id);
CREATE UNIQUE INDEX ux_ao_one_correct ON answer_options (question_id) WHERE is_correct;
CREATE UNIQUE INDEX ux_ao_position ON answer_options (question_id, position);
CREATE INDEX ix_et_sprint ON event_templates (sprint_template_id);
CREATE UNIQUE INDEX ux_pp_role ON persona_prompts (version_id, agent_role);
CREATE UNIQUE INDEX ux_en_one_active_per_sim ON enrollments (learner_id, simulation_id) WHERE status IN ('onboarding', 'active', 'paused');
CREATE INDEX ix_en_learner_status ON enrollments (learner_id, status);
CREATE INDEX ix_enrollments_simulation_id_fk ON enrollments (simulation_id);
CREATE INDEX ix_enrollments_version_id_fk ON enrollments (version_id);
CREATE INDEX ix_esc_enrollment ON enrollment_status_changes (enrollment_id, id);
CREATE UNIQUE INDEX ux_pi_one_open ON pause_intervals (enrollment_id) WHERE ended_at IS NULL;
CREATE INDEX ix_pi_enrollment ON pause_intervals (enrollment_id, started_at);
CREATE UNIQUE INDEX ux_sm_single_roles ON squad_members (enrollment_id, agent_role) WHERE agent_role <> 'peer_developer';
CREATE INDEX ix_sm_enrollment ON squad_members (enrollment_id);
CREATE INDEX ix_squad_members_persona_prompt_id_fk ON squad_members (persona_prompt_id);
CREATE INDEX ix_dle_enrollment ON decision_log_entries (enrollment_id, id);
CREATE INDEX ix_decision_log_entries_ticket_id_fk ON decision_log_entries (ticket_id);
CREATE UNIQUE INDEX ux_sp_number ON sprints (enrollment_id, sprint_no);
CREATE INDEX ix_sprints_sprint_template_id_fk ON sprints (sprint_template_id);
CREATE UNIQUE INDEX ux_tk_key ON tickets (enrollment_id, display_key);
CREATE UNIQUE INDEX ux_tk_one_incident_per_event ON tickets (event_instance_id) WHERE type = 'incident';
CREATE INDEX ix_tk_board ON tickets (enrollment_id, kanban_column, position);
CREATE INDEX ix_tk_wip ON tickets (enrollment_id) WHERE owner = 'learner' AND kanban_column = 'in_progress';
CREATE INDEX ix_tk_blocked_by ON tickets (blocked_by_ticket_id) WHERE blocked_by_ticket_id IS NOT NULL;
CREATE INDEX ix_tk_parent ON tickets (parent_ticket_id) WHERE parent_ticket_id IS NOT NULL;
CREATE INDEX ix_tk_sprint ON tickets (sprint_id);
CREATE INDEX ix_tickets_ticket_template_id_fk ON tickets (ticket_template_id);
CREATE INDEX ix_tickets_assignee_member_id_fk ON tickets (assignee_member_id);
CREATE INDEX ix_tickets_source_test_run_id_fk ON tickets (source_test_run_id);
CREATE INDEX ix_tickets_held_by_event_id_fk ON tickets (held_by_event_id);
CREATE INDEX ix_ta_ticket ON ticket_activities (ticket_id, id);
CREATE INDEX ix_ticket_activities_actor_member_id_fk ON ticket_activities (actor_member_id);
CREATE UNIQUE INDEX ux_stp_day ON standup_prompts (enrollment_id, business_date);
CREATE INDEX ix_standup_prompts_sprint_id_fk ON standup_prompts (sprint_id);
CREATE UNIQUE INDEX ux_mr_seq ON main_revisions (repository_id, seq);
CREATE INDEX ix_main_revisions_parent_id_fk ON main_revisions (parent_id);
CREATE INDEX ix_main_revisions_source_pr_revision_id_fk ON main_revisions (source_pr_revision_id);
CREATE INDEX ix_main_revisions_source_event_id_fk ON main_revisions (source_event_id);
CREATE INDEX ix_wc_enrollment_active ON working_copies (enrollment_id) WHERE status = 'active';
CREATE INDEX ix_working_copies_base_revision_id_fk ON working_copies (base_revision_id);
CREATE INDEX ix_pe_wc ON paste_events (working_copy_id);
CREATE INDEX ix_tr_wc ON test_runs (working_copy_id, requested_at DESC) WHERE kind = 'visible';
CREATE INDEX ix_tr_revision ON test_runs (pr_revision_id, kind);
CREATE UNIQUE INDEX ux_tr_first_qa ON test_runs (pr_revision_id) WHERE first_qa_run;
CREATE INDEX ix_test_runs_enrollment_id_fk ON test_runs (enrollment_id);
CREATE INDEX ix_test_runs_candidate_revision_id_fk ON test_runs (candidate_revision_id);
CREATE INDEX ix_test_runs_suite_id_fk ON test_runs (suite_id);
CREATE UNIQUE INDEX ux_tcr_name ON test_case_results (test_run_id, name);
CREATE INDEX ix_pr_enrollment_open ON pull_requests (enrollment_id) WHERE status = 'open';
CREATE UNIQUE INDEX ux_prr_number ON pr_revisions (pull_request_id, revision_no);
CREATE INDEX ix_pr_revisions_previous_revision_id_fk ON pr_revisions (previous_revision_id);
CREATE INDEX ix_pr_revisions_base_revision_id_fk ON pr_revisions (base_revision_id);
CREATE INDEX ix_pre_revision ON pr_revision_events (pr_revision_id, id);
CREATE INDEX ix_pr_revision_events_test_run_id_fk ON pr_revision_events (test_run_id);
CREATE INDEX ix_pr_revision_events_review_round_id_fk ON pr_revision_events (review_round_id);
CREATE UNIQUE INDEX ux_rr_number ON review_rounds (pull_request_id, round_no);
CREATE INDEX ix_rc_pr_blocking ON review_comments (pull_request_id) WHERE severity = 'blocking';
CREATE INDEX ix_rc_round ON review_comments (review_round_id);
CREATE INDEX ix_cr_comment ON comment_replies (comment_id);
CREATE INDEX ix_comment_replies_author_member_id_fk ON comment_replies (author_member_id);
CREATE UNIQUE INDEX ux_ch_kind ON channels (enrollment_id, kind) WHERE kind <> 'dm';
CREATE UNIQUE INDEX ux_ch_dm ON channels (enrollment_id, dm_member_id) WHERE kind = 'dm';
CREATE INDEX ix_channels_dm_member_id_fk ON channels (dm_member_id);
CREATE INDEX ix_channels_default_owner_id_fk ON channels (default_owner_id);
CREATE UNIQUE INDEX ux_msg_client ON messages (channel_id, client_msg_id) WHERE client_msg_id IS NOT NULL;
CREATE INDEX ix_msg_resync ON messages (channel_id, id);
CREATE INDEX ix_msg_queued ON messages (enrollment_id, queued_for_member_id) WHERE status = 'queued';
CREATE INDEX ix_messages_author_member_id_fk ON messages (author_member_id);
CREATE INDEX ix_messages_queued_for_member_id_fk ON messages (queued_for_member_id);
CREATE INDEX ix_messages_routed_member_id_fk ON messages (routed_member_id);
CREATE INDEX ix_mr_agent ON message_replies (agent_message_id);
CREATE INDEX ix_atc_enrollment ON agent_tool_calls (enrollment_id, occurred_at);
CREATE INDEX ix_agent_tool_calls_member_id_fk ON agent_tool_calls (member_id);
CREATE INDEX ix_agent_tool_calls_message_id_fk ON agent_tool_calls (message_id);
CREATE INDEX ix_mentor_guardrail_events_enrollment_id_fk ON mentor_guardrail_events (enrollment_id);
CREATE INDEX ix_mentor_guardrail_events_message_id_fk ON mentor_guardrail_events (message_id);
CREATE INDEX ix_lu_user_day ON llm_usage (user_id, usage_date);
CREATE INDEX ix_llm_usage_enrollment_id_fk ON llm_usage (enrollment_id);
CREATE INDEX ix_token_budgets_set_by_fk ON token_budgets (set_by);
CREATE INDEX ix_job_claim ON jobs (due_at, id) WHERE status = 'pending';
CREATE INDEX ix_job_sandbox_queue ON jobs (id) WHERE status = 'pending' AND kind IN ('visible_run', 'gate_run', 'qa_run');
CREATE INDEX ix_job_expired_lease ON jobs (lease_expires_at) WHERE status = 'running';
CREATE INDEX ix_job_enrollment_open ON jobs (enrollment_id, status) WHERE status IN ('pending', 'suspended');
CREATE UNIQUE INDEX ux_job_dedupe ON jobs (dedupe_key) WHERE status = 'pending' AND dedupe_key IS NOT NULL;
CREATE UNIQUE INDEX ux_ei_template ON event_instances (sprint_id, event_template_id);
CREATE UNIQUE INDEX ux_ei_one_unresolved ON event_instances (enrollment_id) WHERE status = 'fired';
CREATE INDEX ix_event_instances_event_template_id_fk ON event_instances (event_template_id);
CREATE INDEX ix_es_event ON event_signals (event_instance_id, kind);
CREATE INDEX ix_knowledge_checks_enrollment_id_fk ON knowledge_checks (enrollment_id);
CREATE UNIQUE INDEX ux_qa_number ON quiz_attempts (knowledge_check_id, attempt_no);
CREATE UNIQUE INDEX ux_qa_one_open ON quiz_attempts (knowledge_check_id) WHERE status = 'in_progress';
CREATE UNIQUE INDEX ux_aq_question ON attempt_questions (attempt_id, question_id);
CREATE INDEX ix_attempt_questions_question_id_fk ON attempt_questions (question_id);
CREATE INDEX ix_attempt_answers_option_id_fk ON attempt_answers (option_id);
CREATE INDEX ix_mi_enrollment ON metric_inputs (enrollment_id, id);
CREATE UNIQUE INDEX ux_mi_source ON metric_inputs (kind, source_table, source_id);
CREATE UNIQUE INDEX ux_ms_watermark ON metric_snapshots (enrollment_id, watermark);
CREATE INDEX ix_pp_portfolio ON portfolio_projections (portfolio_id);
CREATE INDEX ix_portfolio_projections_latest_snapshot_id_fk ON portfolio_projections (latest_snapshot_id);
CREATE INDEX ix_nt_unread ON notifications (user_id, created_at DESC) WHERE read_at IS NULL;
CREATE INDEX ix_nt_user ON notifications (user_id, created_at DESC);
CREATE INDEX ix_notifications_enrollment_id_fk ON notifications (enrollment_id);
CREATE INDEX ix_al_time ON audit_log_entries (occurred_at);
CREATE INDEX ix_al_actor ON audit_log_entries (actor_user_id, occurred_at);
CREATE INDEX ix_al_target ON audit_log_entries (target_type, target_id);
CREATE INDEX ix_se_time ON security_events (occurred_at);
CREATE INDEX ix_se_user ON security_events (user_id, occurred_at);
CREATE INDEX ix_es_center_time ON exam_slots (center_id, starts_at);
CREATE UNIQUE INDEX ux_eb_active ON exam_bookings (enrollment_id) WHERE status IN ('booked', 'checked_in');
CREATE INDEX ix_eb_slot ON exam_bookings (slot_id) WHERE status IN ('booked', 'checked_in');
CREATE INDEX ix_exam_access_codes_validated_by_fk ON exam_access_codes (validated_by);
CREATE INDEX ix_cva_proctor ON code_validation_attempts (proctor_id, occurred_at);
CREATE INDEX ix_code_validation_attempts_center_id_fk ON code_validation_attempts (center_id);
CREATE INDEX ix_eq_version ON exam_questions (version_id, track);
CREATE UNIQUE INDEX ux_eao_one_correct ON exam_answer_options (question_id) WHERE is_correct;
CREATE UNIQUE INDEX ux_ea_number ON exam_attempts (enrollment_id, attempt_no);
CREATE INDEX ix_exam_attempts_proctor_id_fk ON exam_attempts (proctor_id);
CREATE INDEX ix_exam_attempt_answers_option_id_fk ON exam_attempt_answers (option_id);
CREATE INDEX ix_efe_attempt ON exam_focus_events (attempt_id);
CREATE UNIQUE INDEX ux_cert_attempt ON certificates (exam_attempt_id) WHERE exam_attempt_id IS NOT NULL;
CREATE INDEX ix_certificates_key_id_fk ON certificates (key_id);

CREATE FUNCTION forbid_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('worksim.erasure', true) = 'on' THEN
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  END IF;
  RAISE EXCEPTION 'append-only table %: % not allowed', TG_TABLE_NAME, TG_OP USING ERRCODE = 'P0001';
END $$;
CREATE FUNCTION freeze_when_terminal() RETURNS trigger LANGUAGE plpgsql AS $$
-- TG_ARGV[0] = status column, TG_ARGV[1] = comma-separated one-way flags ('' = none),
-- TG_ARGV[2..] = terminal values. Once terminal, a row is frozen except that a listed
-- boolean flag may go false -> true (e.g. test_runs.superseded, SEQ-30).
DECLARE
  flags text[] := CASE WHEN TG_ARGV[1] = '' THEN '{}'::text[] ELSE string_to_array(TG_ARGV[1], ',') END;
  f text;
BEGIN
  IF current_setting('worksim.erasure', true) = 'on' THEN
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  END IF;
  IF NOT (to_jsonb(OLD) ->> TG_ARGV[0] = ANY (TG_ARGV[2:])) THEN
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  END IF;
  IF TG_OP = 'UPDATE' AND (to_jsonb(NEW) - flags) = (to_jsonb(OLD) - flags) THEN
    FOREACH f IN ARRAY flags LOOP
      IF (to_jsonb(OLD) ->> f)::boolean AND NOT (to_jsonb(NEW) ->> f)::boolean THEN
        RAISE EXCEPTION '% row is frozen: flag % cannot be cleared', TG_TABLE_NAME, f USING ERRCODE = 'P0001';
      END IF;
    END LOOP;
    RETURN NEW;
  END IF;
  RAISE EXCEPTION '% row is frozen in state %', TG_TABLE_NAME, to_jsonb(OLD) ->> TG_ARGV[0] USING ERRCODE = 'P0001';
END $$;
CREATE TRIGGER trg_shift_window_versions_append_only BEFORE UPDATE OR DELETE ON shift_window_versions FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_enrollment_status_changes_append_only BEFORE UPDATE OR DELETE ON enrollment_status_changes FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_genesis_confirmations_append_only BEFORE UPDATE OR DELETE ON genesis_confirmations FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_decision_log_entries_append_only BEFORE UPDATE OR DELETE ON decision_log_entries FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_ticket_activities_append_only BEFORE UPDATE OR DELETE ON ticket_activities FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_standup_prompts_append_only BEFORE UPDATE OR DELETE ON standup_prompts FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_standup_responses_append_only BEFORE UPDATE OR DELETE ON standup_responses FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_main_revisions_append_only BEFORE UPDATE OR DELETE ON main_revisions FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_paste_events_append_only BEFORE UPDATE OR DELETE ON paste_events FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_test_run_files_append_only BEFORE UPDATE OR DELETE ON test_run_files FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_test_case_results_append_only BEFORE UPDATE OR DELETE ON test_case_results FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_pr_revisions_append_only BEFORE UPDATE OR DELETE ON pr_revisions FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_pr_revision_events_append_only BEFORE UPDATE OR DELETE ON pr_revision_events FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_review_rounds_append_only BEFORE UPDATE OR DELETE ON review_rounds FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_review_comments_append_only BEFORE UPDATE OR DELETE ON review_comments FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_comment_replies_append_only BEFORE UPDATE OR DELETE ON comment_replies FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_comment_resolutions_append_only BEFORE UPDATE OR DELETE ON comment_resolutions FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_message_replies_append_only BEFORE UPDATE OR DELETE ON message_replies FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_agent_tool_calls_append_only BEFORE UPDATE OR DELETE ON agent_tool_calls FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_mentor_guardrail_events_append_only BEFORE UPDATE OR DELETE ON mentor_guardrail_events FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_llm_usage_append_only BEFORE UPDATE OR DELETE ON llm_usage FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_event_signals_append_only BEFORE UPDATE OR DELETE ON event_signals FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_knowledge_checks_append_only BEFORE UPDATE OR DELETE ON knowledge_checks FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_attempt_questions_append_only BEFORE UPDATE OR DELETE ON attempt_questions FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_attempt_answers_append_only BEFORE UPDATE OR DELETE ON attempt_answers FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_metric_inputs_append_only BEFORE UPDATE OR DELETE ON metric_inputs FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_metric_snapshots_append_only BEFORE UPDATE OR DELETE ON metric_snapshots FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_metric_values_append_only BEFORE UPDATE OR DELETE ON metric_values FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_audit_log_entries_append_only BEFORE UPDATE OR DELETE ON audit_log_entries FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_security_events_append_only BEFORE UPDATE OR DELETE ON security_events FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_code_validation_attempts_append_only BEFORE UPDATE OR DELETE ON code_validation_attempts FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_exam_attempt_answers_append_only BEFORE UPDATE OR DELETE ON exam_attempt_answers FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_exam_focus_events_append_only BEFORE UPDATE OR DELETE ON exam_focus_events FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_signing_keys_append_only BEFORE UPDATE OR DELETE ON signing_keys FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_certificates_append_only BEFORE UPDATE OR DELETE ON certificates FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_certificate_revocations_append_only BEFORE UPDATE OR DELETE ON certificate_revocations FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER trg_test_runs_frozen BEFORE UPDATE OR DELETE ON test_runs FOR EACH ROW EXECUTE FUNCTION freeze_when_terminal('status', 'superseded,first_qa_run', 'passed', 'failed', 'time_limit_exceeded', 'out_of_memory', 'process_limit');
CREATE TRIGGER trg_event_instances_frozen BEFORE UPDATE OR DELETE ON event_instances FOR EACH ROW EXECUTE FUNCTION freeze_when_terminal('status', '', 'resolved', 'skipped');
CREATE TRIGGER trg_quiz_attempts_frozen BEFORE UPDATE OR DELETE ON quiz_attempts FOR EACH ROW EXECUTE FUNCTION freeze_when_terminal('status', '', 'submitted');
CREATE TRIGGER trg_exam_attempts_frozen BEFORE UPDATE OR DELETE ON exam_attempts FOR EACH ROW EXECUTE FUNCTION freeze_when_terminal('status', '', 'graded');
CREATE TRIGGER trg_simulation_versions_frozen BEFORE UPDATE OR DELETE ON simulation_versions FOR EACH ROW EXECUTE FUNCTION freeze_when_terminal('status', '', 'published');
