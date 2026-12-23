# WorkSim — SDD §3: Detailed Sequence Diagrams

> **Milestone:** Week 7 — Preliminary Design · **Deliverable 3 of 4** · **Status:** ✅ **Complete and locked** 2026-11-15; ✅ **re-locked 2026-11-21 in UML 2.5 notation** (all 28 Core diagrams redrawn to D-8 – D-12 and approved). Summary: §6.
> **UML 2.5 notation refactor (2026-11-20 – 2026-11-21, complete):** after the supervisor's formal UML review (Dr. Mostafa), the 28 Core diagrams were redrawn to conventions **D-8 – D-12** (§2.2), **one phase part file at a time** (team decision 2026-11-20, after the SEQ-02 pilot and SEQ-01). Model content is unchanged unless a diagram's revision note says otherwise. Progress: §7. **SEQ-02 rev. 3 locked 2026-11-20 (pilot).** **Phase 0 (`SDD_03a`) approved 2026-11-20** (SEQ-01, SEQ-03 rev. 2; SEQ-02 rev. 3; SEQ-05 rev. 3). **P-23 approved (option b) 2026-11-20; CD-28 (`SDD_04b9_Spec_API_Layer.md`) approved and locked 2026-11-20** with I-57 – I-60 confirmed. **Phase 1–2 (`SDD_03b`) approved and locked 2026-11-20:** SEQ-08, SEQ-13, SEQ-14 rev. 2. **Phase 3–4 (`SDD_03c`) approved and locked 2026-11-20:** SEQ-16, 17, 19, 22, 23 rev. 2; I-61 – I-64 confirmed; G-5 closed (I-63). **Phase 5 (`SDD_03d`) approved and locked 2026-11-20:** SEQ-25, 26, 27, 28, 30, 31 rev. 3; I-65 – I-67 confirmed. **Phase 6 (`SDD_03e`) approved and locked 2026-11-20:** SEQ-32, 34, 35 rev. 2; I-68 – I-71 confirmed. **Phase 7 (`SDD_03f`) approved and locked 2026-11-20:** SEQ-37, 38, 40 rev. 2; I-72 – I-74 confirmed. **Phase 8 (`SDD_03g`) approved and locked 2026-11-21:** SEQ-42, SEQ-43 rev. 2; I-75 – I-78 confirmed (CD-28b re-rendered with `QuizRouter`). **Phase 9 (`SDD_03h`) approved and locked 2026-11-21:** SEQ-44, SEQ-46 rev. 2; I-79 – I-82 confirmed (CD-28a/b and CD-00b re-rendered; SEQ-43 walkthrough reworded for I-80). **The refactor is complete: all 28 Core diagrams are locked in UML 2.5 notation, and Deliverable 3 and the Week 7 milestone are locked (2026-11-21).**
> **Baseline:** `WorkSim_SRS_v1.1.md` (rev. g) · `ARCHITECTURE.md` (ADR-001 – ADR-033) · `SDD_01_System_Architecture.md` (rev. 3.1) · `SDD_02_Master_Use_Case.md` (rev. 5) · `SDD_04_Class_Diagram.md` (locked 2026-11-19, + CD-28 locked 2026-11-20; amendments I-57 – I-82 confirmed; lifeline classes, D-9)
> **Validation:** every diagram in the part files is parsed and rendered with mermaid-cli 11 (`mmdc`) before it is added. Refactored diagrams also pass the D-10 activation check (every activation bar at nesting level 0 in the rendered SVG).

## 1. Scope (approved 2026-11-15)

Deliverable 3 contains the **28 ★ Core sequence diagrams**: the 27 from the reviewed catalogue plus SEQ-22, promoted from the Extended set on 2026-11-15. The Extended set (19) and the Tier-2 set (3) are deferred to Detailed Design (Weeks 11–12). Two approved merges widen the Core scope:

- **SEQ-28** also covers former SEQ-29: the full review cycle (rounds 1–3 and gate-only resubmissions) in one sequence. SEQ-27 stays as the single Tech Lead review turn that SEQ-28 references once per LLM round.
- **SEQ-40** also covers former SEQ-41: the complete event lifecycle (injection, incident resolution and adaptability data capture).

IDs are kept from the reviewed catalogue so references stay stable. Gaps in the numbering are deferred or merged diagrams.

### 1.1 Core Catalogue

| ID | Title | Phase | Use cases | Status |
|---|---|---|---|---|
| SEQ-01 | Durable Job Execution & Restart Replay | 0 Foundations | Scheduler (all timed UCs) | **Approved rev. 2** (UML 2.5, 2026-11-20) |
| SEQ-02 | Sandbox Run Execution | 0 Foundations | UC-26, UC-30, UC-33 | **Locked** (rev. 3, UML 2.5, 2026-11-20) |
| SEQ-03 | Agent Turn Pipeline | 0 Foundations | All agent-supported UCs | **Approved rev. 2** (UML 2.5, 2026-11-20) |
| SEQ-05 | WebSocket Session, Live Push & Reconnect Resync | 0 Foundations | UC-36 (transport) | **Approved rev. 3** (UML 2.5 + CD-28 lifelines, 2026-11-20) |
| SEQ-08 | Login, Session Refresh & Logout | 1 Identity | UC-02 | **Locked rev. 2** (UML 2.5, 2026-11-20) |
| SEQ-13 | Enroll & Initialize Workspace | 2 Enrollment | UC-09, UC-10 | **Locked rev. 2** (UML 2.5, 2026-11-20) |
| SEQ-14 | Genesis Onboarding & Workspace Unlock | 2 Enrollment | UC-11, UC-06 | **Locked rev. 2** (UML 2.5, 2026-11-20) |
| SEQ-16 | Pull / Return Ticket (Optimistic Move) | 3 Sprint Board | UC-15 | **Locked rev. 2** (UML 2.5, 2026-11-20) |
| SEQ-17 | Flag Blocked & Alternative-Work Guarantee | 3 Sprint Board | UC-16, UC-17 | **Locked rev. 2** (UML 2.5, 2026-11-20) |
| SEQ-19 | Peer Ticket Progression | 3 Sprint Board | UC-20 | **Locked rev. 2** (UML 2.5, 2026-11-20) |
| SEQ-22 | Edit Code: Autosave, Restore & Stale-Save Detection *(promoted to Core)* | 4 Workspace | UC-25 | **Locked rev. 2** (UML 2.5, 2026-11-20) |
| SEQ-23 | Run Visible Tests | 4 Workspace | UC-26 | **Locked rev. 2** (UML 2.5, 2026-11-20) |
| SEQ-25 | PR Lifecycle Overview | 5 PR, Review & QA | UC-29 – UC-35 | **Locked rev. 3** (UML 2.5, 2026-11-20) |
| SEQ-26 | Submit PR & Deterministic Review Gate | 5 PR, Review & QA | UC-29, UC-30 | **Locked rev. 3** (UML 2.5, 2026-11-20) |
| SEQ-27 | Tech Lead Review — Round 1 (mechanics reused by rounds 2–3) | 5 PR, Review & QA | UC-31 | **Locked rev. 3** (UML 2.5, 2026-11-20) |
| SEQ-28 | Review Cycle: Rounds 1–3 & Gate-Only Resubmissions *(absorbs SEQ-29)* | 5 PR, Review & QA | UC-31, UC-32, UC-29 | **Locked rev. 3** (UML 2.5, 2026-11-20) |
| SEQ-30 | QA Verification, Merge to `main` / Bug Ticket | 5 PR, Review & QA | UC-33, UC-34 | **Locked rev. 3** (UML 2.5, 2026-11-20) |
| SEQ-31 | Re-validate Open PRs after `main` Advances | 5 PR, Review & QA | UC-35 | **Locked rev. 3** (UML 2.5, 2026-11-20) |
| SEQ-32 | Chat Message → Live Agent Reply | 6 Collaboration | UC-36 | **Locked rev. 2** (UML 2.5, 2026-11-20) |
| SEQ-34 | Release Queued Messages at Shift Start | 6 Collaboration | UC-38 | **Locked rev. 2** (UML 2.5, 2026-11-20) |
| SEQ-35 | Ask Mentor for a Hint (Solution Guardrail) | 6 Collaboration | UC-37 | **Locked rev. 2** (UML 2.5, 2026-11-20) |
| SEQ-37 | Auto-Pause on Inactivity | 7 Clock & Events | UC-39 | **Locked rev. 2** (UML 2.5, 2026-11-20) |
| SEQ-38 | Resume Paused Enrollment on Login / First Action | 7 Clock & Events | UC-40 | **Locked rev. 2** (UML 2.5, 2026-11-20) |
| SEQ-40 | Operational Event Lifecycle: Injection, Resolution & Adaptability *(absorbs SEQ-41)* | 7 Clock & Events | UC-42, UC-23 | **Locked rev. 2** (UML 2.5, 2026-11-20) |
| SEQ-42 | Sprint Knowledge Check | 8 Sprint Closure | UC-22 | **Locked rev. 2** (UML 2.5, 2026-11-21) |
| SEQ-43 | Sprint Completion Gate & Transition | 8 Sprint Closure | UC-23, UC-24 | **Locked rev. 2** (UML 2.5, 2026-11-21; walkthrough wording for I-80 synced 2026-11-21) |
| SEQ-44 | Metric Recomputation & Portfolio Aggregation | 9 Portfolio | feeds UC-44 | **Locked rev. 2** (UML 2.5, 2026-11-21) |
| SEQ-46 | Recruiter Views Public Portfolio | 9 Portfolio | UC-44 | **Locked rev. 2** (UML 2.5, 2026-11-21) |

**Deferred to Detailed Design:** Extended: SEQ-04, 06, 07, 09, 10, 11, 12, 15, 18, 20, 21, 24, 33, 36, 39, 45, 47, 48, 49. Tier-2: SEQ-50, 51, 52. A Core diagram that touches a deferred flow marks it as `ref SEQ-nn (deferred)`.

## 2. Conventions (approved 2026-11-15; UML 2.5 conventions D-8 – D-12 approved 2026-11-20)

| # | Convention |
|---|---|
| D-1 | `services/` is drawn as named domain services (`IdentitySvc`, `EnrollSvc`, `KanbanSvc`, `SnapshotSvc`, `ReviewSvc`, `ClockSvc`, `EventSvc`, `QuizSvc`, `MetricsSvc`, `NotifySvc`, `AdminSvc`, `CertSvc`). *In refactored diagrams these become `instanceName : ClassName` lifelines (D-9), e.g. `reviewSvc : ReviewSvc`; `chatSvc : ChatSvc` (B-3) appears from Phase 0 and Phase 6 on.* |
| D-2 | AI agents appear as the Agent Orchestrator lifeline labelled with the persona, e.g. `ORCH «Tech Lead»`. Agents are not components (SDD_02 M-4). SEQ-03 alone expands the orchestrator into its pipeline stages inside a `box`. *In refactored diagrams the lifeline is named after its SDD_04 class (CD-17b/c) per D-9; the persona stays in the instance name or a note. Stages whose behaviour a diagram depends on are drawn as their `TurnStage` classes (SEQ-03, SEQ-32, SEQ-34, SEQ-35); the others are `ref SEQ-03` notes.* |
| D-3 | The reverse proxy is drawn only where TLS, the WebSocket upgrade, cookies or SSR matter (SEQ-05, 08, 46). Elsewhere, all browser traffic passes through it implicitly. |
| D-4 | Reuse is shown with `Note … ref SEQ-nn`, because Mermaid has no UML interaction-use fragment. |
| D-5 | `->>` synchronous call · `-->>` return · `-)` asynchronous (job insert, Pub/Sub publish, token stream). `autonumber` is on. Fragments: `alt`, `opt`, `loop`, `par`, `break`; `critical` marks one database transaction. Human actors use Mermaid's native `actor` stick figure. *Extended by D-10 and D-11 for refactored diagrams.* |
| D-6 | Inter-process messages are labelled `Action [Protocol · Port]` (the port appears on the first message to a component). In-process calls use `service.method()` style names. REST paths are provisional until the API specification exists. *In refactored diagrams, messages between WorkSim objects are the SDD_04 operations (`recordRun(runId, envelope)`); the `[Protocol · Port]` label stays only on messages to external lifelines and is moved to the participant mapping where it would clutter the arrow.* |
| D-7a | Mermaid cuts a message off at a raw `#` followed by a word, so channel names in message text are written as `#35;general` (renders as #general). Applied to SEQ-13 on 2026-11-15 as a rendering fix only. |
| D-7 | ~~One file~~ **Amended 2026-11-15:** this index file plus one part file per phase group (below), because a single file exceeds what one document read can handle and would reach ~100k tokens by Phase 9. Each diagram still has a walkthrough, design notes and a traceability table, and is locked individually. For the final merged document, the parts are concatenated in order. |

### 2.1 Lifelines Used in Phase 0 (rev. 1 notation)

Diagrams not yet refactored use SDD_01 components as lifelines. Refactored diagrams replace this table with their own participant mapping (D-12). *Since 2026-11-21 every Core diagram is refactored; this table documents the superseded rev. 1 notation only.*

| Lifeline | SDD_01 component |
|---|---|
| Background Worker (Job Scheduler / Sandbox Dispatch) | Background Worker |
| Domain Service «job handler» / Owning Service | FastAPI `services/` (runs inside the worker process for scheduled jobs) |
| Caller (WSG / WKR) | WebSocket Gateway (`api/`) or Background Worker |
| Message Router, Context Builder, LLM Provider Adapter, Output Validator, Tool Permission Enforcer | Agent Orchestrator (pipeline stages, SDD_01 §2.5) |
| Next.js Web App, Reverse Proxy, WebSocket Gateway, REST API | Next.js Web Application, Reverse Proxy, FastAPI `api/` |
| PostgreSQL, Redis, S3 Object Storage | Data Layer |
| Docker Engine, Ephemeral Test Container | Execution Sandbox |
| Google Gemini API, Groq API | External Services |

### 2.2 UML 2.5 Notation Conventions (approved 2026-11-20, supervisor review; piloted on SEQ-02 rev. 3)

| # | Convention |
|---|---|
| D-8 | **Theme header.** Every sequence diagram starts with this line, before `sequenceDiagram`:<br/>`%%{init: {'theme': 'base', 'themeVariables': { 'actorLineColor': '#78909C', 'activationBorderColor': '#1565C0', 'activationBkgColor': '#E3F2FD' }, 'themeCSS': '.actor-line { stroke: #78909C !important; stroke-dasharray: 6,4 !important; } rect.actor-bottom, rect.actor-bottom + text { display: none; }'}}%%`<br/>The dashed lifeline comes from `themeCSS` on `.actor-line` (Mermaid 11 has no `actorLineDash` theme variable; it would be ignored). `rect.actor-bottom` hides the repeated footer heads, which UML does not draw; `+ text` also hides their labels in every renderer, not only where the shrunken canvas crops them. |
| D-9 | **Lifeline naming.** Every lifeline header is `instanceName : ClassName` (UML 2.5, not underlined). The class name is the exact SDD_04 class (CD-10 – CD-28); a lifeline may be typed by an interface or abstract class (`runner : SandboxRunner`, `handler : JobHandler`), with the realizing class named in the mapping. Runtime entities outside WorkSim's code (Docker Engine, the test container, PostgreSQL, Redis, browsers, LLM APIs) keep a plain type name and are marked "external" in the mapping. Human actors stay `actor`. The `api/` entry points (routers, `RequestGuard`, `WebSocketGateway`) are the «boundary» classes of CD-28 (P-23, approved and locked 2026-11-20); they call services, never repositories (CD-28 R-1). |
| D-10 | **Activation bars.** One activation per incoming synchronous call: `->>+` opens it, the matching return `-->>-` closes it, and every return carries a label. Never stack activations: self-calls are plain `->>` arrows with no `+`; a Template Method step or private helper is a self-call or a note, never a second bar. Asynchronous messages use `-)` and open a bar only on an object that then runs on its own (an ephemeral container, or the WebSocket gateway handling an incoming frame), closed by an explicit `deactivate`. Guards are written without brackets (Mermaid adds them) and never contain `;` (it ends a statement). Check: every `activation` element in the rendered SVG is `activation0`. |
| D-11 | **Ephemeral objects.** An object that lives only for part of the interaction (test container, Unit of Work, `TurnContext`) is introduced with `create participant x as x : Class` followed immediately by a dashed `«create»` message (`--)`), and ends with `destroy x` followed immediately by a `-x` `«destroy»` message. The rendered destruction X is placed on the end of the lifeline by `fix_destroy.py` (§2.3), because Mermaid 11 stops the `-x` arrow at a repeated header box. |
| D-12 | **Participant mapping.** Under each refactored diagram, a table maps every lifeline to its SDD_04 class, home diagram and module (or "external"), followed by the list of SDD_04 operations the messages use. A message that is not an SDD_04 operation is identified there as an adapter call, a private step or an external API call. |

### 2.3 Render Pipeline for Refactored Diagrams

Mermaid source stays the single source of truth; images for the SDD are produced by:

```
mmdc -i seqNN.mmd -o seqNN_raw.svg                          # mermaid-cli 11
python3 claude/tools/fix_destroy.py seqNN_raw.svg seqNN.svg     # D-11: X on the lifeline end
node claude/tools/svg2png.js seqNN.svg seqNN.png 2400           # PNG for the Word / PDF copy
```

Both scripts are stored in the Project under `claude/tools/`. `fix_destroy.py` changes only destroyed lifelines and is a no-op for diagrams without `destroy`. Pasted into GitHub or mermaid.live without the script, a diagram renders correctly except that the X sits about 100 px left of the lifeline end.

**Team rule (2026-11-20): no image files from Claude.** Claude validates the Mermaid source silently (mermaid-cli parse and render check, D-10 activation check) and delivers Mermaid code inside the `.md` part files only; it does not generate, save or attach PNG or SVG files. The team renders the diagrams directly from the Markdown files; the pipeline above is the team's own tool chain for the Word / PDF copy.

## 3. Design Decisions Raised by This Deliverable

### P-4: Job Lifecycle, Lease and Failure Policy → **ADR-023** (approved 2026-11-15)

Closes gap G-1. FR-68 and NFR-08 require durable, idempotent, replayed jobs but do not say how a crashed or failing job is handled. Proposed rules (drawn in SEQ-01):

| Rule | Proposal |
|---|---|
| States | `pending` → `running` → `done` \| `failed` \| `suspended` \| `cancelled` |
| Claim | One transaction: select due `pending` rows with `FOR UPDATE SKIP LOCKED`, then set `running` with a fresh `lease_token` and `lease_expires_at`. Several asyncio tasks or worker processes never claim the same row. |
| Lease | Default 120 s, longer than the slowest handler (20 s sandbox wall time; LLM retries plus failover). On startup, expired leases go back to `pending`. |
| Idempotent completion | The handler's domain writes and `status = done WHERE lease_token = mine` commit together. If 0 rows match, another executor took over, and the whole transaction rolls back. Handlers also re-check current state (e.g. a peer card is only moved if it is still in the expected column). |
| Retry | On an exception: `attempts < max` → back to `pending` with backoff 10 s × 2^(attempt − 1), capped at 10 min. Max attempts is set per job kind (default 5; sandbox runs 3). |
| Terminal failure | `failed`, structured error log (NFR-26), counted on the admin dashboard (FR-99). Learner-facing jobs show an error-catalog message (NFR-22), e.g. "The test run could not be completed. Please run it again." |
| Pause | The handler sets `suspended` when the enrollment is Paused. SEQ-38 restores these jobs with shifted due times. |

**SRS impact:** none. This refines FR-68 and NFR-08 without changing their text. Recorded as ADR-023 in `ARCHITECTURE.md`.

### P-5: Mentor Responses Are Not Streamed → **applied as SRS rev. d** (approved 2026-11-15)

SEQ-03 exposes a conflict. FR-62 [S] requires agent text to stream token by token, but FR-60 [M] requires every Mentor response to pass the validator **before delivery**. A streamed response would be shown before it is checked.

- **Location:** Section 3.1, Module 6, FR-62.
- **Old text:** "Agent text responses shall stream token-by-token over WSS with a typing indicator."
- **New text:** "Agent text responses shall stream token-by-token over WSS with a typing indicator. Technical Mentor responses are an exception: they are delivered complete after passing the FR-60 validator, and the typing indicator is shown while they are generated."
- **Rationale:** a Must-have guardrail that validates before delivery cannot coexist with streaming of the same text, so the Should-have streaming requirement yields for the Mentor only.

*Applied to `WorkSim_SRS_v1.1.md` (FR-62 and the Revision History row for rev. d). **Team action:** sync the Word copy and regenerate `SRS v1.1.pdf`.*

### G-3: Working-Copy Storage → **ADR-024** (team decision 2026-11-15)

Draft working copies (autosaved every 2 s) live in PostgreSQL (`working_copies` plus `working_copy_files`). Only immutable PR snapshots (created on submission) and `main` revisions are stored in S3. A working copy records its base `main` revision and the files changed relative to it, each with a revision number. Untouched files are read from the immutable base revision. Storage layout (approved 2026-11-15): a working copy stores only its modified files, **one row per modified file in `working_copy_files`**. Applied in SEQ-02 rev. 2, SEQ-16, SEQ-22, SEQ-23 and SEQ-26. **SRS impact:** none (§2.4.5). **SDD_01:** rev. 3.1 moves FR-36 traceability from S3 to PostgreSQL (done 2026-11-15).

### P-6: Alternative-Work Assignment in Appendix A → **applied as SRS rev. e** (approved 2026-11-15)

SEQ-17 exposes a gap. FR-25 requires the Scrum Master to move an unblocked Backlog item or a Buffer task into the learner's work outside Sprint Planning. Appendix A allows Backlog → To Do only through T1 ("Sprint planning") and rejects all other transitions.

- **Location:** Appendix A, Kanban State Transition Table, row T1.
- **Old text:** `| T1  | Backlog             | To Do       | Sprint planning                                              | SM agent (system)            | Item is planned for the current sprint            |`
- **New text:** `| T1  | Backlog             | To Do       | Sprint planning, or alternative-work assignment (FR-25)      | SM agent (system)            | Item is planned for the current sprint, or is a Buffer task or unblocked Backlog item selected under FR-25 |`
- **Rationale:** FR-25 requires a Backlog → To Do move outside Sprint Planning, which T1 as written does not allow, so the two requirements contradict each other.

*Applied to the `WorkSim_SRS_v1.1.md` master (T1 row, the Appendix A state-diagram label `T1 Sprint planning / FR-25 assignment (SM)`, and a Revision History row). **Team action:** upload the updated `.md` to the Project, sync the Word copy and regenerate the PDF.*

### P-7: Verdict Consistency Rule → **ADR-025** (approved 2026-11-15)

Raised by SEQ-27 / SEQ-28. In rounds 1–2 the Tech Lead's verdict is the LLM's, with one deterministic correction: **Approve is recorded as Request Changes while any Blocking comment is open** (new in-scope Blocking comments of the round, or earlier Blocking comments not addressed). A "must fix" comment and an approval contradict each other, so the state machine resolves it the strict way. Round 3 and gate-only approvals are unchanged (FR-47e, f). Recorded as ADR-025. **SRS impact:** none.

### P-8: Needs Update from In QA → **applied as SRS rev. f** (approved 2026-11-15)

Raised by SEQ-31. FR-49 returns **every** open PR that no longer applies cleanly or fails the gate to In Progress, including a PR whose ticket is In QA when `main` advances (another merge or an event patch). Appendix A allows In QA → In Progress only when the hidden suite fails (T8).

- **Location:** Appendix A, Kanban State Transition Table, row T8.
- **Old text:** `| T8  | In QA               | In Progress | Hidden suite fails                                           | System                       | Linked Bug ticket created                         |`
- **New text:** `| T8  | In QA               | In Progress | Hidden suite fails, or Needs Update after `main` advances (FR-49) | System                       | Linked Bug ticket created (hidden suite fails only) |`
- **Also:** the Appendix A state-diagram label `InQA --> InProgress: T8 Hidden suite fail + Bug ticket` becomes `T8 Hidden suite fail + Bug ticket / Needs Update`.
- **Rationale:** FR-49 requires returning a PR in In QA to In Progress when it no longer applies cleanly, which T8 as written does not allow.

*Applied to `WorkSim_SRS_v1.1.md` (T8 row, state-diagram label, Revision History row for rev. f).*

### G-4: Rebase-Only Resubmissions → **ADR-026** + SRS rev. f (approved 2026-11-15)

An approved PR returned by Needs Update keeps its approval when the resubmission only moves its base to the current `main` (same modified files, identical content). The gate still runs; there is no LLM review and no MT-2 round, also after round 3. Drawn in SEQ-25, 26, 28, 31.

FR-47(f) counts **every** resubmission after round 3 as an MT-2 round, which contradicts the approved rule, so two SRS edits were applied with P-8 in rev. f:

- **Location:** Section 3.1, Module 5, FR-47 (new item after (h)).
- **Old Text:** *(none: item (h) was the last item)*
- **New Text:** "- **(i) Rebase-only resubmissions.** If a PR whose latest verdict is Approve is returned to In Progress by Needs Update (FR-49), and the learner's resubmission keeps the same modified files with identical content as the approved revision and only moves its base to the current `main` revision, the approval is preserved once the gate passes. No LLM review takes place, and the resubmission is not counted as a review round for MT-2, also after round 3."
- **Rationale:** ADR-026 must override FR-47(f) for rebase-only resubmissions, or a `main` advance the learner did not cause would still cost an MT-2 round after round 3.

- **Location:** Appendix B, MT-2 row.
- **Old Text:** "gate failures excluded, gate-only resubmissions included"
- **New Text:** "gate failures excluded, gate-only resubmissions included, rebase-only resubmissions (FR-47(i)) excluded"
- **Rationale:** the metric's counting note must list the new exclusion so MT-2 matches FR-47(i).

### P-9: Chat Reply Guarantee → **ADR-027** (approved 2026-11-15)

Raised by SEQ-32. A live agent turn runs in the API process that holds the socket (NFR-03 first-token budget). If that process dies mid-turn, the learner message is never answered. Proposal: the message transaction also inserts a `chat_reply_watchdog` job due in 5 minutes. The live turn cancels it when it persists the reply. If the watchdog runs, it does nothing when a reply exists or the message was queued; otherwise it runs the same turn as a scheduled turn (SEQ-03). A unique `reply_to` constraint prevents a double reply. Recorded as ADR-027. **SRS impact:** none.

### Phase 6 Interpretations (confirmed 2026-11-15)

| # | Interpretation | Diagram |
|---|---|---|
| I-5 | A message with several `@mentions` is routed to the first mention that names a roster agent (FR-55: at most one reply). | SEQ-32 |
| I-6 | FR-60 "substantial overlap": share of the reply's normalized token 5-grams found in the reference solution ≥ 50%, checked only when the reply's code has ≥ 10 tokens. All values are configuration. | SEQ-35 |
| I-7 | One hint = one delivered Mentor reply, including the Socratic fallback. The canned reserve-exhausted message does not count. | SEQ-35 |
| I-8 | When the daily budget is exhausted at release time, the queued group stays Queued and is released at the next shift start after the canned "out of office" message. | SEQ-34 |

### P-10: Business-Time Axis for All Timed Values → **ADR-028** (approved 2026-11-15)

Raised by SEQ-37 / SEQ-38 / SEQ-40. Every timed value is stored as a business-time instant `b` on the enrollment's own clock: job due times (`business_due`), soft deadlines, event windows, review delays and MT-5 timestamps. `B(now)` advances only inside the shift window and stops while the enrollment is Paused. `ClockSvc` maps `b` ↔ wall-clock time with the IANA rules, and stores a derived wall-clock `due_at` on each job for the scheduler.
- **Pause:** the clock stops and pending timed jobs are suspended. No deadline or window is rewritten.
- **Resume:** suspended jobs get a new `due_at` from their unchanged `business_due`. Remaining durations are preserved exactly, and displayed deadlines move by the paused business days (FR-69).
- **Exception:** shift-anchored jobs (queued-reply release) are due at the next shift start.

Recorded as ADR-028. **SRS impact:** none. It also fixes these columns for the class diagram (Deliverable 4).

### Phase 7 Interpretations (confirmed 2026-11-15)

| # | Interpretation | Diagram |
|---|---|---|
| I-9 | "3 consecutive business days" with no meaningful action = 3 × the shift length (24 business hours) of business time since the last meaningful action. | SEQ-37 |
| I-10 | Resume happens on login (FR-69) **or** on the first meaningful action in a session that stayed open (UI-59: "activity resumes timers"). A login alone is not a meaningful action, but it does resume. | SEQ-38, SEQ-32 |
| I-11 | An event whose guards fail at fire time is **deferred** inside its window (off shift → next shift start; another event unresolved → re-check after 1 business hour). It is **skipped**, with no MT-5 entry, when the window ends, 2 events have fired this sprint, or all required stories are Done. | SEQ-40 |
| I-12 | `EventSvc` records only raw MT-5 inputs (`announced_at`, signals, `resolved_at`). `MetricsSvc` computes the Ack, Action, Resolve and Comms scores (SEQ-44). | SEQ-40, SEQ-44 |

### Phase 8 Interpretations (confirmed 2026-11-15)

| # | Interpretation | Diagram |
|---|---|---|
| I-13 | When a sprint closes, unfinished **non-required** items (Buffer tasks, Bug tickets) carry over to Sprint N + 1 in their current column. They never block the gate. After the final sprint they stay as they are, unfinished, in the record. | SEQ-43 |
| I-14 | Each check draws the authored number of questions (5–8) with a seed per enrollment and sprint, spread across the sprint's tickets, so a resumed attempt shows the same questions. A retake draws a fresh selection from the same bank. An answer is final once its feedback is shown. | SEQ-42 |
| I-15 | The first attempt counts as "submitted" (FR-30(c)) when its last question is answered; there is no separate Submit button. A first attempt left unfinished keeps the gate closed. | SEQ-42, SEQ-43 |

### P-11: Coalesced Metric Recomputation and Portfolio Projection → **ADR-029** (approved 2026-11-15)

Raised by SEQ-44 / SEQ-46.
- **Coalesced job:** every transaction that appends a metric input also ensures exactly one *pending* `metric_recompute(enrollment)` job (partial unique index on pending jobs), so bursts of inputs coalesce into one run.
- **Snapshot:** `MetricsSvc` reads all inputs up to a watermark W in one REPEATABLE READ snapshot. It stores an append-only `metric_snapshot` (values, formula version, W) and upserts a per-enrollment **portfolio projection** (read model).
- **Reads:** public pages read only the projection and the immutable records it points to, so a visitor never triggers a computation.
- **Idempotency:** a run whose watermark already equals the latest input id changes nothing.

Recorded as ADR-029. **SRS impact:** none.

### Phase 9 Interpretations (confirmed 2026-11-15)

| # | Interpretation | Diagram |
|---|---|---|
| I-16 | A metric whose denominator is empty (e.g. no PR has reached QA yet) is shown as "Not yet available", never as 0 or 100. MT-1 counts per PR, using its first non-superseded QA run. | SEQ-44 |
| I-17 | The public Collaboration Logs show squad channels, DMs and review threads, but **exclude the private #mentor channel**: Mentor usage is visible to the learner only (FR-60, UI-37). | SEQ-46 |
| I-18 | After a slug change (FR-84), the old slug returns the same 404 as an unknown slug. There is no redirect, so old links cannot be used to track a learner. | SEQ-46 |

### P-23: `api/` Boundary Lifelines → **CD-28** (raised 2026-11-20, approved option (b) 2026-11-20; CD-28 locked 2026-11-20)

Raised by SEQ-05 rev. 2: D-9 requires each lifeline to be an SDD_04 class, but SDD_04 modelled the `api/` layer only as a package in CD-00a. **Decision (team, 2026-11-20): option (b).** SDD_04 gains CD-28 "API Layer & Routers" (`claude/SDD_04b9_Spec_API_Layer.md`): `WebSocketGateway`, `AuthRouter`, `EnrollmentRouter`, `KanbanRouter`, `WorkspaceRouter`, `ReviewRouter`, `MetricsRouter`, plus the supporting `ApiRouter`, `RequestGuard` and `ErrorMapper`, a route catalogue and rules R-1 – R-5. Amendments I-57 – I-60 come with it (lockout rules on `RateLimiter`, query operations for the routers, first standup job, eligibility input type). **CD-28 approved and locked, I-57 – I-60 confirmed (2026-11-20).** **Ripple:** SEQ-05 rev. 3 renames four lifelines (`restApi` → `authRouter`, `kanbanRouter`; `enrollments` → `enrollSvc.access`; `messages` → `chatSvc.history`), steps and behaviour unchanged (approved 2026-11-20); SEQ-08, SEQ-13 and SEQ-14 rev. 2 use the CD-28 classes (locked 2026-11-20).

### Phase 3–4 Amendments (raised 2026-11-20 with `SDD_03c` rev. 2; **confirmed 2026-11-20**)

Full text in `SDD_03c` §6.6; recorded in the SDD_04 index §11 and CD-28 §6. No locked SDD_04 diagram is redrawn except CD-28b (re-rendered with the I-62 operations).

| # | Amendment | Diagram |
|---|---|---|
| I-61 | SnapshotSvc opens the working copy in its `TicketMoved` handler (T2 of a learner ticket), replacing rev. 1's same-level KanbanSvc → SnapshotSvc call (ADR-032); same transaction and lock ranks | SEQ-16 |
| I-62 | Workspace query operations `SnapshotSvc.workingCopyView` / `fileView`, command `recordPaste` «C», three `WorkspaceRouter` routes, `ErrorMapper` codes `ReadOnlyFile` → 403 and `RepoLimitExceeded` → 413 | SEQ-22 |
| I-63 | **Closes G-5:** learner-facing KanbanSvc / SnapshotSvc operations carry the learner id and check ownership (and the workspace gate) with `EnrollSvc.access` before locking; `diffSummary(learnerId, copyId)`, `updateFromMain(learnerId, copyId)`, `SaveFile.learnerId` | SEQ-16, 17, 22, 23, 26, 31 |
| I-64 | `KanbanSvc.alternativeWorkCandidates` (query), `assignAlternativeWork` returns `TicketId [0..1]`, `progressPeer` returns `PeerStepResult`; tool `assign_buffer_task` → `KanbanSvc.moveTicket(agent SM, …, to_do)` | SEQ-17, SEQ-19 |

### Phase 5 Amendments (raised 2026-11-20 with `SDD_03d` rev. 3; **confirmed 2026-11-20**)

Full text in `SDD_03d` §7.7; recorded in the SDD_04 index §11 and CD-28 §6. No locked SDD_04 diagram is redrawn; the CD-00b edge ReviewSvc → EnrollSvc is now part of the DAG (index §3.2 note).

| # | Amendment | Diagram |
|---|---|---|
| I-65 | ReviewSvc → EnrollSvc «call» `access` · `recordActivity` (L4 → L2, ADR-032 rule 1); I-63 applied to ReviewSvc's learner-facing operations; `SnapshotSvc.buildSnapshot(learnerId, copyId)` checks ownership, workspace gate, `canSubmitPr()` and base = current `main` before any S3 write | SEQ-26, SEQ-28 |
| I-66 | `ReviewSvc.reviewContext(revisionId) ReviewTurnContext [0..1]`; `PullRequestRepository.forComment(commentId)`; gate-only acknowledgement as a tool-less `review_round` job; T4 = `KanbanSvc.moveTicket(Actor.system(), …, code_review)`; off-shift review job moved with `Job.suspend()` → `resume(dueAt)` | SEQ-26, SEQ-27, SEQ-28 |
| I-67 | SnapshotSvc's `TicketMoved` handler also archives the working copy on T7; QA announcement turn run by `SandboxRunHandler` in the `qa_run` job after `recordQa`; `prepareQa` in the approval transaction (plain `qa_run` job) | SEQ-30 |

### Phase 6 Amendments (raised 2026-11-20 with `SDD_03e` rev. 2; **confirmed 2026-11-20**)

Full text in `SDD_03e` §8.4; recorded in the SDD_04 index §11 and CD-28 §6. No locked SDD_04 diagram is redrawn.

| # | Amendment | Diagram |
|---|---|---|
| I-68 | Live-turn Unit of Work opened by `AgentOrchestrator` (through `UnitOfWorkFactory`) after the LLM stages, for the persist step only; scheduled turns join the handler's `jobUow`; no transaction spans an LLM call | SEQ-32, SEQ-35 |
| I-69 | `JobScheduling.cancelPending(…, key: DedupeKey [0..1])`; the watchdog of one learner message is cancelled by its dedupe key `chat_reply_watchdog:{messageId}` | SEQ-32, SEQ-35 |
| I-70 | `LearnerMessage.markAnswered(reply)` creates the one reply link of any learner message (status `answered` only for a queued one); a queued-group `persistTurn` locks the messages ascending (86) and notifies `queued_replies_released` through NotifySvc; a canned turn answers none and ensures the next `release_queued` | SEQ-32, SEQ-34, SEQ-35 |
| I-71 | `ChatSvc.pendingTrigger(messageIds) TurnTrigger [0..1]` and `MessageRepository.byIds(ids)` (unlocked read, 7 operations), used by `ChatReplyWatchdogHandler` and `QueuedReplyHandler` before the LLM call | SEQ-32, SEQ-34 |

### Phase 7 Amendments (raised 2026-11-20 with `SDD_03f` rev. 2; **confirmed 2026-11-20**)

Full text in `SDD_03f` §9.4; recorded in the SDD_04 index §11 and CD-28 §6. No locked SDD_04 diagram is redrawn.

| # | Amendment | Diagram |
|---|---|---|
| I-72 | EventSvc handles `SprintStarted` (KanbanSvc L3 → EventSvc L4, same-UoW domain event) and calls `scheduleEvents(enrollmentId, sprintId)` for Sprint 2 and later; replaces the rev. 1 sprint-gate → EventSvc call, which ADR-032 forbids | SEQ-40, SEQ-43 |
| I-73 | `SnapshotSvc.applyEventPatch(enrollmentId, patch, eventId) MainRevisionId`: overlays the version's immutable authored patch blobs on the head under the codebase lock, then `Codebase.advance(event_patch)`; no S3 write, because the patch files are already in S3 under `content/{version_id}/…` from content publication (SDD_04a §16.2) | SEQ-40 |
| I-74 | `EventSvc.markAnnounced(eventId, cardPosted)`: posts the authored announcement through `ChatSvc.postSystemCard` when the PM's turn posted no valid card | SEQ-40 |

### Phase 8 Amendments (raised 2026-11-21 with `SDD_03g` rev. 2; **confirmed 2026-11-21**)

Full text in `SDD_03g` §10.3; recorded in the SDD_04 index §11 and CD-28 §6. CD-28b was re-rendered with `QuizRouter` on confirmation (2026-11-21, 441 classes); no other locked SDD_04 diagram is redrawn.

| # | Amendment | Diagram |
|---|---|---|
| I-75 | `QuizRouter` «boundary» (CD-28): `currentAttempt(checkId)`, `answer(attemptId, body)`, `startRetake(checkId)` with three routes; `AttemptView` returns the next question or, after attempt 1, the results; 440 → 441 classes | SEQ-42 |
| I-76 | `KnowledgeCheckRepository.forAttempt(attemptId) KnowledgeCheck` (unlocked read, 4 → 5 operations), as I-66 `forComment` | SEQ-42 |
| I-77 | `Sprint.unlockKnowledgeCheck(at)` records `KnowledgeCheckUnlocked` (I-43 needs an aggregate operation; `recordEvent` is protected) | SEQ-42, SEQ-43 |
| I-78 | `EnrollSvc.advanceSprint(enrollmentId, sprintNo)`, called by KanbanSvc in the gate transaction (L3 → L2) | SEQ-43 |

### Phase 9 Amendments (raised 2026-11-21 with `SDD_03h` rev. 2; **confirmed 2026-11-21**)

Full text in `SDD_03h` §11.3; recorded in the SDD_04 index §11 and CD-28 §6. On confirmation CD-28a/b (I-82, I-79) and CD-00b (I-81) were re-rendered (2026-11-21, mermaid-cli 11.16.0; class count unchanged at 441); no other locked SDD_04 diagram is redrawn.

| # | Amendment | Diagram |
|---|---|---|
| I-79 | `MetricsRouter.publicDeliverables` / `publicCollaboration` → `MetricsSvc.publicDeliverables` / `publicCollaboration` → `PortfolioReader`; the public routes take the slug as text and MetricsSvc parses it, so a malformed slug gets the same 404 (not 422) | SEQ-46 |
| I-80 | `MetricsSvc.onEnrollmentStatus` ensures a pending `metric_recompute` instead of writing the projection in the producer's transaction (a rank-90 write after SEQ-43's rank-100 job locks would break ADR-033); `recompute` removes a Withdrawn projection or upserts the status | SEQ-44 (SEQ-43 walkthrough wording updated 2026-11-21) |
| I-81 | `EnrollSvc.summary(enrollmentId) EnrollmentSummary` (query) and the downward edge MetricsSvc → EnrollSvc (L5 → L2) | SEQ-44 |
| I-82 | `RequestGuard.throttleClient(client)` with the `RateRule` `public_per_ip` for the public portfolio routes | SEQ-46 |

### Open Gaps (to settle when the affected diagram is drafted)

| # | Gap | Affects |
|---|---|---|
| G-5 | ~~Ownership (CD-28 R-3) for `SnapshotSvc.diffSummary` and `updateFromMain`, whose locked signatures carry no learner id~~ **Resolved by I-63, confirmed 2026-11-20** (ownership in the service; signatures gain `learnerId`); applied in SEQ-26 and SEQ-31 rev. 3 | SEQ-22, SEQ-26, SEQ-31 |
| G-2 | Should pending shift-derived jobs (review start, queued-reply release, nudges) be recomputed when the learner changes the shift window? | SEQ-11 (deferred); SEQ-27 and SEQ-34 re-check the shift when the job runs and move the job to the next shift start (`Job.suspend()` → `resume(dueAt)`, I-66) |

---

## 4. Diagram Files

| Part | File | Diagrams | Status |
|---|---|---|---|
| 0 | `SDD_03a_Phase0_Foundations.md` | SEQ-01, SEQ-02, SEQ-03, SEQ-05 | **Refactored to UML 2.5 and approved (2026-11-20):** SEQ-01 rev. 2, SEQ-02 rev. 3, SEQ-03 rev. 2, SEQ-05 rev. 3 |
| 1–2 | `claude/SDD_03b_Phase1-2_Identity_Enrollment.md` | SEQ-08, SEQ-13, SEQ-14 | **Refactored to UML 2.5, approved and locked (2026-11-20):** rev. 2 of all three |
| 3–4 | `SDD_03c_Phase3-4_Board_Workspace.md` (Project root, uploaded by the team) | SEQ-16, SEQ-17, SEQ-19, SEQ-22, SEQ-23 | **Refactored to UML 2.5, approved and locked (2026-11-20):** rev. 2 of all five |
| 5 | `SDD_03d_Phase5_PR_Review_QA.md` (Project root, uploaded by the team) | SEQ-25, 26, 27, 28, 30, 31 | **Refactored to UML 2.5, approved and locked (2026-11-20):** rev. 3 of all six |
| 6 | `SDD_03e_Phase6_Squad_Chat.md` (Project root, uploaded by the team) | SEQ-32, 34, 35 | **Refactored to UML 2.5, approved and locked (2026-11-20):** rev. 2 of all three |
| 7 | `SDD_03f_Phase7_Clock_Events.md` (Project root, uploaded by the team) | SEQ-37, 38, 40 | **Refactored to UML 2.5, approved and locked (2026-11-20):** rev. 2 of all three |
| 8 | `claude/SDD_03g_Phase8_Sprint_Closure.md` | SEQ-42, 43 | **Refactored to UML 2.5, approved and locked (2026-11-21):** rev. 2 of both (SEQ-43 walkthrough synced for I-80, 2026-11-21) |
| 9 | `claude/SDD_03h_Phase9_Portfolio.md` | SEQ-44, 46 | **Refactored to UML 2.5, approved and locked (2026-11-21):** rev. 2 of both |

## 5. SRS Impact

- **ADR-023 (from P-4):** no SRS change.
- **P-5:** FR-62 amended. Applied as SRS v1.1 rev. d (2026-11-15).
- **Phase 1–2:** no requirement changes.
- **ADR-024:** no SRS change.
- **P-6:** Appendix A T1 amended. Applied to the master as SRS v1.1 rev. e (2026-11-15).
- **Phase 3–4:** no other requirement changes.
- **P-7 → ADR-025:** no SRS change.
- **P-8:** Appendix A T8 amended. Applied as SRS v1.1 rev. f (2026-11-15).
- **G-4 → ADR-026:** FR-47(i) added and the MT-2 note aligned, in SRS v1.1 rev. f (2026-11-15).
- **Phase 6:** no requirement changes. P-9 → ADR-027: no SRS change.
- **Phase 7:** no requirement changes. P-10 → ADR-028: no SRS change.
- **Phase 8:** no requirement changes.
- **Phase 9:** no requirement changes. P-11 → ADR-029: no SRS change.
- **UML 2.5 notation refactor (D-8 – D-12, 2026-11-20 – 2026-11-21):** notation only, no SRS change. CD-28, I-57 – I-60, the Phase 3–4 amendments I-61 – I-64, the Phase 5 amendments I-65 – I-67, the Phase 6 amendments I-68 – I-71, the Phase 7 amendments I-72 – I-74, the Phase 8 amendments I-75 – I-78 and the Phase 9 amendments I-79 – I-82 are design decisions: no SRS change, no Document Diff.

## 6. Deliverable 3 Summary (locked 2026-11-15; re-locked in UML 2.5 notation 2026-11-21)

**Coverage.** All **28 Core sequence diagrams** are drafted in 8 part files. All phases are approved and locked. All 28 were re-validated together with mermaid-cli 11, with no `#` rendering defects. Every diagram has a walkthrough, design notes and a traceability table to FRs, NFRs, UIs and ADRs.

**UML 2.5 re-lock (2026-11-21).** After the supervisor's review, all 28 diagrams were redrawn to D-8 – D-12 (instance : class lifelines from SDD_04 and CD-28, unstacked activation bars, «create» / X for ephemerals, participant mappings) and locked phase by phase between 2026-11-20 and 2026-11-21 (§7). The refactor added CD-28 (`api/` layer, P-23) and amendments I-57 – I-82, all confirmed; none changes the SRS.

| Phase | Package | Diagrams | Part file |
|---|---|---|---|
| 0 Foundations | cross-cutting | SEQ-01 jobs, SEQ-02 sandbox, SEQ-03 agent turn, SEQ-05 WebSocket | 03a |
| 1–2 Identity & Enrollment | A, B | SEQ-08 login, SEQ-13 enroll, SEQ-14 onboarding | 03b |
| 3–4 Board & Workspace | C, D | SEQ-16 pull/return, SEQ-17 blocked + alternative work, SEQ-19 peer progression, SEQ-22 autosave, SEQ-23 visible tests | 03c |
| 5 PR, Review & QA | E | SEQ-25 overview, SEQ-26 submit + gate, SEQ-27 review round 1, SEQ-28 rounds 2–3 + gate-only, SEQ-30 QA + merge, SEQ-31 re-validation | 03d |
| 6 Squad Collaboration | F | SEQ-32 chat, SEQ-34 queued release, SEQ-35 Mentor guardrail | 03e |
| 7 Clock & Events | G | SEQ-37 auto-pause, SEQ-38 resume, SEQ-40 event lifecycle | 03f |
| 8 Sprint Closure | C | SEQ-42 knowledge check, SEQ-43 sprint gate | 03g |
| 9 Metrics & Portfolio | H | SEQ-44 metrics + projection, SEQ-46 public portfolio | 03h |

**Decisions produced by this deliverable.**
- **ADRs:**
  - ADR-023: job lease, retry and failure policy.
  - ADR-024: working copies in PostgreSQL, one row per modified file.
  - ADR-025: review verdict consistency.
  - ADR-026: rebase-only resubmissions keep their approval.
  - ADR-027: chat reply watchdog.
  - ADR-028: business-time clock as the temporal axis.
  - ADR-029: coalesced metric recomputation and portfolio projection.
- **SRS revisions:**
  - rev. d: FR-62, Mentor replies are not streamed.
  - rev. e: Appendix A T1 covers FR-25 alternative work.
  - rev. f: Appendix A T8 covers Needs Update; FR-47(i) and the MT-2 counting note.
- **Interpretations:** I-1 – I-18 all confirmed.

**Design rules established across the set.**
- **The state machine decides; the LLM proposes.** Every state change goes through the Tool Permission Enforcer or a domain service. Verdicts, guardrails, fallbacks and announcements all work without the LLM.
- **One durable job table.** Everything timed or asynchronous is an idempotent, leased, coalescible row (ADR-012, ADR-021, ADR-023). This includes peer progress, reviews, QA, events, pause, the sprint gate, metrics and the chat watchdog.
- **Immutable records.** Revisions, review rounds, QA results, quiz attempts, event inputs and metric snapshots are append-only (FR-50, NFR-19). Metrics and the portfolio derive from them.
- **Business time.** All durations and deadlines live on the per-enrollment business clock, so pause and resume are clock operations (ADR-028).
- **Real-time is a projection.** Redis Pub/Sub pushes events, but PostgreSQL is authoritative, and clients recover through SEQ-05 resync (ADR-020).

**Still open.**
- G-2: recomputing shift-derived jobs when the learner changes the shift window. This belongs to SEQ-11, which is deferred.
- The Extended (19) and Tier-2 (3) diagrams are deferred to Detailed Design (Weeks 11–12).

**Next.** Deliverable 4, the class diagram and data model. It will formalize the entities and columns these diagrams rely on: the job table with lease fields and `business_due`, `working_copy_files`, PR revisions and rounds, `event_instance` and its signals, the knowledge-check attempts, `metric_snapshot` and the portfolio projection. *(Done: Deliverable 4 locked 2026-11-19.)*

## 7. UML 2.5 Refactor Tracker (2026-11-20 – 2026-11-21, complete)

Piloted one diagram at a time (SEQ-02, SEQ-01); from 2026-11-20 the team refactored **one phase part file at a time**. Each part file was delivered complete, every diagram drafted to D-8 – D-12, rendered with mermaid-cli 11, checked for unstacked activations and given a participant mapping, walkthrough and traceability table. **All 28 / 28 diagrams locked 2026-11-21.**

| # | ID | Part | Status |
|---|---|---|---|
| 1 | SEQ-02 | 03a | **Locked rev. 3** (pilot, 2026-11-20) |
| 2 – 4 | SEQ-01, SEQ-03, SEQ-05 | 03a | **Approved** rev. 2, rev. 2, rev. 3 (2026-11-20) |
| 5 – 7 | SEQ-08, 13, 14 | 03b | **Locked rev. 2** (2026-11-20) |
| 8 – 12 | SEQ-16, 17, 19, 22, 23 | 03c | **Locked rev. 2** (2026-11-20); 79 / 89 / 38 / 61 / 57 steps; I-61 – I-64 confirmed |
| 13 – 18 | SEQ-25, 26, 27, 28, 30, 31 | 03d | **Locked rev. 3** (2026-11-20); 36 / 70 / 47 / 63 / 54 / 37 steps; 135 activation bars, all level 0; 2 ephemeral `uow` with X; I-65 – I-67 confirmed |
| 19 – 21 | SEQ-32, 34, 35 | 03e | **Locked rev. 2** (2026-11-20); 94 / 60 / 74 steps; 88 activation bars, all level 0; 6 ephemerals with X (`uow`, 3 × `ctx`, 2 × `turnUow`); I-68 – I-71 confirmed |
| 22 – 24 | SEQ-37, 38, 40 | 03f | **Locked rev. 2** (2026-11-20); 21 / 53 / 123 steps; 90 activation bars, all level 0; 2 ephemeral `uow` with X; I-72 – I-74 confirmed |
| 25 – 26 | SEQ-42, 43 | 03g | **Locked rev. 2** (2026-11-21); 90 / 76 steps; 71 activation bars, all level 0; 3 ephemeral Units of Work with X (`openUow`, `answerUow`, `retakeUow`); I-75 – I-78 confirmed |
| 27 – 28 | SEQ-44, 46 | 03h | **Locked rev. 2** (2026-11-21); 39 / 38 steps; 35 activation bars, all level 0; no ephemerals (`jobUow`, `producerUow` permanent; SEQ-46 read-only); I-79 – I-82 confirmed |
