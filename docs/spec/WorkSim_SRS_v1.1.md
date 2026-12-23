# WorkSim: AI-Powered Virtual Internship

## Software Requirements Specification (SRS), Version 1.1

|                      |                                                                                                                                        |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Institution**      | Arab Academy for Science, Technology & Maritime Transport (AASTMT), College of Computing and Information Technology, Heliopolis Campus |
| **Course**           | Graduation Project 1, Fall 2026 – 2027                                                                                                 |
| **Supervisor**       | Dr. Mostafa Abd ElAzim                                                                                                                 |
| **Document Version** | 1.1                                                                                                                                    |
| **Date**             | 10 November 2026                                                                                                                       |
| **Status**           | Baseline for Preliminary Design (Week 7)                                                                                               |

**Team Members**

| Name                  | ID        |
| --------------------- | --------- |
| Moaz Wael (SE)        | 231005898 |
| Shahd Osama (SE)      | 231005756 |
| Youstina Mamdouh (SE) | 231014763 |
| Yassin Tamer (SE)     | 231006879 |
| Ziad Ehab (SE)        | 231014691 |

### Revision History

| Version      | Date        | Description                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1.0          | Oct 2026    | Initial draft of Parts 1–3 (46 FRs, 16 NFRs).                                                                                                                                                                                                                                                                                                                                                    |
| 1.1          | 10 Nov 2026 | Full audit applied (D-1 – D-8, F-1 – F-11, NFR review). Name unified as WorkSim. Locked decisions ADR-001 – ADR-018 incorporated. Requirements renumbered (106 FRs, 29 NFRs, 11 design constraints). Realistic MoSCoW tiering. Appendices A–E added.                                                                                                                                             |
| 1.1 (rev. a) | 11 Nov 2026 | §3.2.1 User Interfaces completed: 69 textual UI requirements (UI-01 – UI-69) and a 16-screen inventory (SCR-01 – SCR-16). No placeholders remain.                                                                                                                                                                                                                                                |
| 1.1 (rev. b) | 11 Nov 2026 | FR-47 rewritten as "Review Round Cap and Convergence Rules": round definition, later-round scope rule, deterministic "addressed" definition, state-machine-enforced round-3 approval, gate-only resubmissions after round 3, termination guarantee. MT-2 counting note and UI-47 aligned.                                                                                                        |
| 1.1 (rev. c) | 12 Nov 2026 | ADR-020 – ADR-022 incorporated from Preliminary Design (SDD §1): worker-to-API event fan-out via Redis Pub/Sub (§2.4.5, SI-05); sandbox run requests persisted in the unified PostgreSQL job table (§2.1.3, §2.4, FR-68); TLS-terminating reverse proxy in the deployment (§2.4, CI-05, NFR-28).                                                                                                 |
| 1.1 (rev. d) | 15 Nov 2026 | FR-62 amended from Preliminary Design (SDD §3, SEQ-03, proposal P-5): Technical Mentor responses are delivered complete after passing the FR-60 validator instead of being streamed, resolving the conflict between FR-60 and FR-62. Requirement counts unchanged.                                                                                                                               |
| 1.1 (rev. e) | 15 Nov 2026 | Appendix A T1 extended (SDD §3, SEQ-17, proposal P-6): Backlog → To Do also covers the Scrum Master's alternative-work assignment under FR-25, which T1 previously did not allow. Requirement counts unchanged.                                                                                                                                                                                  |
| 1.1 (rev. f) | 15 Nov 2026 | From Preliminary Design (SDD §3, Phase 5): Appendix A T8 also covers Needs Update for a PR in In QA (FR-49, proposal P-8), and the state-diagram label is updated. FR-47(i) added and the MT-2 counting note aligned: a rebase-only resubmission of an approved PR keeps its approval without an LLM review and without counting as a review round (ADR-026). Requirement counts unchanged.      |
| 1.1 (rev. g) | 17 Nov 2026 | NFR-24 amended from Preliminary Design (SDD §4, ADR-031): the backend directory list now separates `domain/` (pure entities), `repositories/` (interfaces) and `infrastructure/` (SQLAlchemy ORM in `infrastructure/orm/`, repository implementations, adapters), replacing `models/`; the provider-change rule names `api/`, `domain/` and `infrastructure/orm/`. Requirement counts unchanged. |

---

## Table of Contents

1. Introduction
   - 1.1 Purpose
   - 1.2 Intended Audience
   - 1.3 Intended Use
   - 1.4 Scope (1.4.1 Problem Statement · 1.4.2 Project Objectives · 1.4.3 System Goals)
   - 1.5 System Definitions, Features, and Risk Management (1.5.1 Definitions · 1.5.2 Core System Features · 1.5.3 Challenges, Risks, and Mitigations)
   - 1.6 Applicable Standards
   - 1.7 Realistic System Constraints
2. System Description
   - 2.1 Methodology (2.1.1 System Approach · 2.1.2 Multi-Agent Squad Architecture · 2.1.3 Simulation Clock & Scheduling Engine · 2.1.4 Model Selection & Inference Strategy · 2.1.5 Code Versioning Model · 2.1.6 Review & QA Pipeline)
   - 2.2 User Requirements and System Privileges
   - 2.3 Assumptions, Constraints, Limitations, and Dependencies
   - 2.4 Intended Technologies
3. System Requirements
   - 3.1 Functional Requirements (Modules 1–13)
   - 3.2 External Interface Requirements (3.2.1 User Interfaces · 3.2.2 Hardware · 3.2.3 Software · 3.2.4 Communications)
   - 3.3 System Features & Design Constraints
   - 3.4 Non-Functional Requirements

- Appendix A: Kanban State Transition Table
- Appendix B: Performance Metric Definitions
- Appendix C: Traceability Matrix (v1.0 → v1.1)
- Appendix D: Audit Resolution Log
- Appendix E: Revised Abstract (for Final Merged Document)

---

# 1. Introduction

## 1.1 Purpose

This document specifies the functional and non-functional requirements of **WorkSim**, an AI-powered virtual work-experience and technical-assessment platform. It defines the system's scope, user classes, core capabilities, external interfaces, design constraints, and quality attributes, and it is the contractual baseline for the design (SDD), implementation, and testing phases of the Graduation Project.

WorkSim is a browser-based simulation that gives aspiring software engineers practical, workplace-fidelity experience. The learner joins a simulated engineering squad whose teammates are AI agents with defined professional roles. They complete track-specific tickets inside agile sprints, handle realistic operational disruptions, and build a verifiable record of their practical ability.

## 1.2 Intended Audience

| Audience                                         | Use of this document                                                                                                                                  |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Software Engineers & System Architects           | Implementing the frontend client, unified backend, agent state machine, scheduler, data model, and execution sandbox.                                 |
| Quality Assurance Engineers                      | Deriving test plans and acceptance tests from uniquely numbered, measurable requirements.                                                             |
| Content Designers                                | Authoring simulations: onboarding artifacts, tickets, starter code, visible/hidden test suites, quiz banks, event scripts, and agent persona prompts. |
| Academic Supervisor & Examiners                  | Evaluating completeness, feasibility, and alignment with the course requirements.                                                                     |
| Technical Recruiters & Hiring Managers           | Understanding what portfolio data is generated and how it is verified.                                                                                |
| Authorized Center Operators (Tier-2, Could Have) | Understanding the proctored-exam and code-validation workflow.                                                                                        |

## 1.3 Intended Use

1. **Practical Work Simulation.** Learners use a desktop web browser to join a simulated squad as a **Frontend Developer** or **Backend Developer**. They pull tickets from a Kanban board, write and test code in an integrated editor, communicate with AI teammates during a configurable working shift, and resolve injected operational events.
2. **Skill Demonstration & Portfolio Review.** Learners share a public portfolio link. Recruiters can inspect immutable work history: code diffs, review exchanges, test results, and deterministic performance metrics.
3. **Optional Certification (Tier-2, Could Have).** Learners who complete a simulation may book a supervised, in-person exam at an authorized center to earn a cryptographically signed, simulation-specific certificate.

## 1.4 Scope

### 1.4.1 Problem Statement

- **The Experience Paradox.** Entry-level postings demand prior hands-on experience, which fresh graduates cannot obtain without a first role.
- **Limited Internship Availability.** Traditional internships are capped by company capacity, geography, and mentoring resources.
- **The Workplace Context Gap.** Academic programs build strong theoretical foundations but rarely expose students to shared codebases, cross-functional communication, dependencies, production disruptions, code review, and agile release cycles.
- **Unverifiable Portfolio Claims.** Resumes and static repositories show only final output. They do not show how a candidate responds to review feedback, diagnoses bugs, or communicates within a team.

### 1.4.2 Project Objectives

1. **Accessible Practical Experience:** a scalable online simulation with no physical seat limits.
2. **End-to-End Workflow Exposure:** from business requirements and process models (onboarding) through sprint execution, code review, and QA.
3. **Realistic Team Collaboration:** role-bounded AI teammates working within the learner's configured shift and with realistic task durations.
4. **Authentic Problem Solving:** pre-authored operational events (outages, dependency delays, scope changes, handoffs) injected at randomized times.
5. **Verifiable Evidence:** an immutable public portfolio, deterministic metrics, sprint knowledge checks, and an optional proctored certificate.

### 1.4.3 System Goals

- **G-1** Provide a desktop-optimized workspace mirroring standard industry tools (Kanban board, team chat, code editor, PR review).
- **G-2** Deliver real-time messaging over WebSockets with p95 server-side broadcast latency ≤ 100 ms (NFR-02).
- **G-3** Execute all learner code in isolated, network-less containers with enforced resource limits (SF-01 – SF-04).
- **G-4** Enforce role boundaries and tool permissions for every AI agent through a deterministic state machine (FR-57, FR-58).
- **G-5** Produce portfolio metrics from deterministic, reproducible formulas (Appendix B).

## 1.5 System Definitions, Features, and Risk Management

### 1.5.1 Definitions

| Term                             | Definition                                                                                                                                                 |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Agent**                        | An AI teammate with a defined role, persona prompt, channel set, availability schedule, and tool allow-list.                                               |
| **Blocked Flag**                 | A visual flag on a To Do or In Progress ticket with a mandatory reason, indicating a dependency prevents progress. It is not a Kanban column.              |
| **BPMN 2.0**                     | Business Process Model and Notation (ISO/IEC 19510), shown as pre-rendered, read-only diagrams during onboarding.                                          |
| **Business Time**                | Time elapsed only within the learner's shift window on workweek days, excluding paused periods. All durations and deadlines are measured in business time. |
| **Decision Log**                 | A per-enrollment, append-only record of scope changes, events, approvals, and other facts that is injected into every agent's context.                     |
| **Deterministic Review Gate**    | Automated checks (visible tests + lint/static analysis) that must pass before the Tech Lead agent can approve a PR.                                        |
| **Enrollment**                   | A learner's instance of one simulation in one track, pinned to a specific simulation content version.                                                      |
| **Hidden Test Suite**            | Pre-authored tests executed only at the In QA stage, whose source and expected values are never shown to the learner.                                      |
| **Kanban Board**                 | A 6-column board: Backlog, To Do, In Progress, Code Review, In QA, Done.                                                                                   |
| **`main`**                       | The protected, authoritative code revision of an enrollment's repository. It changes only through QA-passed merges or authored event patches.              |
| **Monaco Editor**                | The browser-based code editor component (VS Code engine).                                                                                                  |
| **Operational Event**            | A pre-authored workplace disruption injected at a randomized time within an authored window.                                                               |
| **Pull Request (PR) / Revision** | A submission of a ticket's working copy. Each submission creates an immutable revision snapshot with a diff against its base `main` revision.              |
| **Sandbox**                      | An ephemeral Docker container built from a pre-built track image that executes learner code with no network and strict resource limits.                    |
| **Score of Record**              | The first-attempt score of a sprint knowledge check, used in metrics and the portfolio.                                                                    |
| **Shift Window**                 | A learner-configured 8-hour daily working window (timezone, start time, workweek) that shift-bound agents follow.                                          |
| **Simulation Clock**             | The server-authoritative per-enrollment clock that computes business time and drives all scheduled actions.                                                |
| **Soft Deadline**                | A ticket due date (business date) whose violation affects metrics and triggers nudges but never blocks progress.                                           |
| **Sprint**                       | A progress-gated iteration. It closes when its required stories are Done, its incidents are resolved, and its knowledge check is submitted.                |
| **Visible Test Suite**           | Tests the learner can run at any time through "Run Tests".                                                                                                 |

### 1.5.2 Core System Features

1. **Project Genesis Onboarding:** a read-only stepper showing how the project originated (stakeholder → BA → requirements → PM → PO → SM).
2. **Track-Focused Workspaces:** a Frontend track (TypeScript/React) or a Backend track (Python/FastAPI).
3. **Multi-Agent Agile Squad:** PM, PO, Scrum Master, Senior Tech Lead, Peer Developer(s), QA Automation, and Technical Mentor agents (§2.1.2).
4. **6-Column Kanban with Blocked Flag:** a server-authoritative state machine (Appendix A).
5. **In-Browser IDE with Snapshot Versioning:** Monaco editor, autosave, per-ticket working copies, immutable PR snapshots and diffs.
6. **Review & QA Pipeline:** deterministic gate, AI line-level review, hidden-test QA, merge to `main`.
7. **Shift-Based Real-Time Pacing:** a learner-configurable shift window, queued after-hours messages, auto-pause, no fast-forward.
8. **Operational Events Engine:** pre-authored disruptions with randomized timing.
9. **Sprint Knowledge Checks:** untimed MCQs with immediate educational feedback.
10. **Verified Public Portfolio:** immutable artifacts and deterministic metrics.
11. **Authorized Center Certification (Could Have):** a proctored exam and a signed certificate.

### 1.5.3 Challenges, Risks, and Mitigations

| Risk                                                        | Impact                                                  | Mitigation                                                                                                                                                                     |
| ----------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| LLM behavioural inconsistency / role drift                  | Wrong advice; agent breaks character                    | Role-specific persona prompts; Pydantic-validated structured outputs; tool allow-lists enforced by the state machine; adversarial evaluation set before each release (NFR-16). |
| Prompt injection by the learner                             | Agent approves a PR or leaks a solution                 | Chat cannot trigger state changes; the approval gate is deterministic (FR-44); the Mentor output validator (FR-60).                                                            |
| Arbitrary code execution                                    | Host compromise, DoS                                    | Network-less, non-root, capability-dropped containers with CPU/RAM/PID/disk/output limits (SF-01 – SF-04, NFR-14).                                                             |
| LLM latency / quota exhaustion (free tiers)                 | Degraded immersion; outages                             | Streaming; retry with backoff; provider failover; per-learner token budgets (NFR-07, NFR-20).                                                                                  |
| Non-deterministic AI grading                                | Unreproducible metrics; unfair scores                   | All portfolio metrics computed by deterministic formulas (Appendix B). LLM output never decides approval or scores.                                                            |
| Learner availability vs. squad hours                        | Learners who work evenings never overlap with the squad | Learner-configurable shift window (FR-19); Mentor and QA are available 24/7.                                                                                                   |
| Learner inactivity                                          | Timers and events fire while the learner is away        | Auto-pause after 3 inactive business days (FR-69).                                                                                                                             |
| Unearned progress (AI-generated code without understanding) | Candidate cannot explain their work                     | Knowledge checks with score of record; review rounds and QA metrics; optional proctored exam (Could).                                                                          |
| Lost scheduled actions on restart                           | Simulation state corruption                             | Durable PostgreSQL job table; idempotent replay (FR-68, NFR-08).                                                                                                               |
| Scope overrun (5-person team, two semesters)                | Incomplete delivery                                     | Realistic MoSCoW tiering; Tier-2 certification set to Could Have.                                                                                                              |

## 1.6 Applicable Standards

| Standard                                                             | Application                                          |
| -------------------------------------------------------------------- | ---------------------------------------------------- |
| ISO/IEC/IEEE 29148:2018 (supersedes IEEE 830-1998)                   | Structure and quality attributes of this SRS.        |
| ISO/IEC 25010:2011                                                   | Quality model used to categorize NFRs.               |
| ISO/IEC 19510:2013 (BPMN 2.0)                                        | Notation of onboarding process diagrams.             |
| The Scrum Guide (2020)                                               | Roles, events, and artifacts simulated by the squad. |
| W3C WCAG 2.1 Level AA                                                | Accessibility of core user flows.                    |
| OWASP ASVS 4.0 (Level 1)                                             | Baseline web application security verification.      |
| RFC 6749 (OAuth 2.0) & OpenID Connect Core 1.0                       | Federated sign-in (authorization + authentication).  |
| RFC 7519 (JWT)                                                       | Access-token format.                                 |
| RFC 6455 (WebSocket)                                                 | Real-time chat transport.                            |
| RFC 8259 (JSON) & OpenAPI 3.1                                        | Data interchange and API documentation.              |
| RFC 8032 (EdDSA / Ed25519)                                           | Certificate signing (Tier-2, Could Have).            |
| Egyptian Personal Data Protection Law No. 151/2020 & GDPR principles | Personal data handling and right to erasure.         |

## 1.7 Realistic System Constraints

### 1.7.1 Cost and Economic Constraints

- **Low operational overhead:** the full system runs on a single reference host (8 vCPU / 16 GB RAM) plus managed or free-tier services.
- **Efficient AI usage:** hosted inference APIs with generous operational tiers instead of dedicated GPUs. Per-learner token budgets keep usage inside provider quotas (NFR-20).
- **No vector database:** structured context comes from PostgreSQL, keeping storage costs and complexity minimal.
- **No payment processing:** Tier-2 exam fees, if any, are handled outside the platform.

### 1.7.2 Environmental Constraints

- **Compute efficiency:** shared hosted inference avoids idle self-hosted GPU capacity.
- **Ephemeral sandboxes:** containers exist only for the duration of a test run (≤ 20 s wall time) and are destroyed immediately afterwards.

### 1.7.3 Ethics and Transparency

- **Clear AI identification:** every agent is labelled as AI in the UI. The system never implies a human teammate.
- **Educational guardrails:** the Mentor agent cannot output full solutions; this is enforced by a post-generation validator (FR-60).
- **Fair, explainable evaluation:** all portfolio metrics use published, deterministic formulas (Appendix B). No hidden AI judgement affects a learner's public record.
- **Professional conduct:** persona prompts enforce workplace-appropriate communication.

### 1.7.4 Social and Political Impact

- **Accessible opportunity:** practical experience for anyone with a browser, independent of location or connections.
- **Trustworthy verification:** immutable records and optional proctored certification help employers judge demonstrated ability rather than claims.

### 1.7.5 Health, Safety, and Usability

- **Low-stress learning:** knowledge checks are untimed and never block progression.
- **Sustainable pacing:** squad activity follows the learner's chosen 8-hour shift, which discourages unhealthy round-the-clock work patterns.
- **Visual ergonomics:** light/dark themes, legible typography, and a clear visual hierarchy.

### 1.7.6 Sustainability and Maintainability

- **Layered backend** (NFR-24) and a **provider adapter** for LLMs (ADR-016) allow individual components to be replaced independently.
- **Versioned simulation content** (FR-101) allows content updates without disrupting in-flight learners.
- **Standard PostgreSQL schema** with Alembic migrations for long-term integrity and portability.

---

# 2. System Description

## 2.1 Methodology

### 2.1.1 System Approach

WorkSim uses an **experiential, simulation-driven** method instead of passive content delivery. The platform models the operational flow of a software company across three connected phases:

```mermaid
flowchart LR
    subgraph P1["Phase 1 - Project Genesis"]
        A1[Stakeholder Vision] --> A2[BA: BPMN 2.0]
        A2 --> A3[Requirements: SRS snippet]
        A3 --> A4[PM: tasks, milestones, time/cost]
        A4 --> A5[PO: Product Backlog Flat File]
        A5 --> A6[SM: Sprint 1 backlog]
        A6 --> A7[Learner: track + shift window]
    end
    subgraph P2["Phase 2 - Agile Sprint Execution"]
        B1[6-column Kanban + Blocked flag]
        B2[Monaco IDE + snapshots]
        B3[Review and QA pipeline]
        B4[AI squad chat]
        B5[Operational events]
    end
    subgraph P3["Phase 3 - Verification"]
        C1[Sprint knowledge checks]
        C2[Public portfolio + metrics]
        C3[Proctored certificate - Could Have]
    end
    P1 --> P2 --> P3
```

**Phase 1: Project Genesis.** Before writing code, the learner reviews read-only artifacts that show how the project was born. The BPMN diagram is pre-rendered from a BPMN tool with a text alternative. The phase continues with the SRS snippet, PM estimates, the PO's backlog flat file, and the SM's Sprint 1 backlog. The learner then chooses a track and confirms their shift window.

**Phase 2: Agile Sprint Execution.** The learner pulls tickets, codes in the integrated editor, runs the visible tests, submits PRs, addresses Tech Lead comments, and passes hidden-test QA. Peer agents progress their own tickets in business time, and pre-authored events disrupt the sprint.

**Phase 3: Verification.** Each sprint ends with an untimed knowledge check. Completed work flows continuously into an immutable public portfolio with deterministic metrics. Optionally (Could Have), the learner sits a proctored, simulation-specific exam.

### 2.1.2 Multi-Agent Squad Architecture

The squad is orchestrated by a **lightweight, deterministic Python state machine** with direct LLM tool calling. No multi-agent framework is used. The LLM generates language and proposes tool calls. The state machine alone decides whether a tool call is allowed and executes it.

| Agent                    | Responsibility                                                                     | Availability     | Channels                | Tool allow-list                                                                          |
| ------------------------ | ---------------------------------------------------------------------------------- | ---------------- | ----------------------- | ---------------------------------------------------------------------------------------- |
| **Project Manager (PM)** | Milestones, delivery dates, time/cost, overdue nudges, incident announcements      | Shift-bound      | #general, DM            | `post_announcement`, `nudge_overdue`, `redirect`                                         |
| **Product Owner (PO)**   | Backlog ownership, user-story and business-rule clarification, acceptance criteria | Shift-bound      | #general, #dev-team, DM | `get_ticket_context`, `redirect` (AC changes occur only through authored events)         |
| **Scrum Master (SM)**    | Sprint planning, standups, blocker handling, alternative-work assignment           | Shift-bound      | #general, DM            | `plan_sprint`, `assign_buffer_task`, `prompt_standup`, `acknowledge_blocker`, `redirect` |
| **Senior Tech Lead**     | Line-level PR review, design guidance, review verdicts                             | Shift-bound      | #dev-team, PR view      | `post_review_comments`, `submit_review_verdict` (gate-guarded), `redirect`               |
| **Peer Developer(s)**    | Parallel work on the complementary track, status updates, dependency coordination  | Shift-bound      | #dev-team               | `post_status`, `redirect` (card movement is scheduler-driven)                            |
| **QA Automation**        | Hidden-suite execution, bug filing, verification sign-off                          | 24/7 (automated) | #qa-testing             | `run_hidden_suite` (system-triggered only), `file_bug_ticket`                            |
| **Technical Mentor**     | Socratic hints, debugging questions, documentation links; never full solutions     | 24/7             | #mentor (private)       | `share_doc_link`, `redirect`                                                             |

**Track complementarity:** the peer-developer roster always covers the track the learner did not choose. A Backend learner works with a Frontend peer, and vice versa. The API contract between the tracks is a pre-authored artifact of each simulation.

### 2.1.3 Simulation Clock & Scheduling Engine

- **Shift window.** Each learner configures an IANA timezone, an 8-hour shift start time (default 09:00–17:00), and a workweek (default Sunday–Thursday). Shift-bound agents respond only within this window.
- **Business time.** Peer task durations (e.g., "4 business hours", "1 business day"), soft deadlines, review delays, and event windows are all measured in business time on the enrollment's simulation clock.
- **After-hours queuing.** Messages to shift-bound agents outside the window show an offline indicator and are queued. At the next shift start, each agent sends one consolidated reply per channel.
- **No fast-forward.** No control exists to skip or accelerate time.
- **Auto-pause.** After 3 consecutive business days without learner activity, the enrollment is paused. Peer timers, deadlines, and event triggers freeze, and remaining durations are preserved on resume.
- **Durable jobs.** Every timed action and every sandbox run request is a row in one unified PostgreSQL job table, executed idempotently by an asyncio worker process and replayed after restarts (ADR-021).

```mermaid
stateDiagram-v2
    [*] --> Onboarding
    Onboarding --> Active: All Genesis stages confirmed
    Active --> Paused: 3 consecutive inactive business days
    Paused --> Active: Learner returns (timers resume)
    Active --> Completed: Final sprint closed
    Active --> Withdrawn: Learner withdraws (Should Have)
    Paused --> Withdrawn: Learner withdraws (Should Have)
    Completed --> [*]
    Withdrawn --> [*]
```

### 2.1.4 Model Selection & Inference Strategy

- **Hosted foundation models behind a provider adapter.** Primary: a Google Gemini Flash-tier model. Secondary/failover: Llama 3.3 70B via Groq. Exact model identifiers live in configuration, not in this specification, so retired models can be replaced without changing requirements.
- **Structured context injection.** Instead of a vector database, the orchestrator queries PostgreSQL for the active ticket, acceptance criteria, recent channel messages, the relevant PR diff, and the Decision Log, and injects them into the prompt.
- **Structured tool calling.** Agents act only through Pydantic-validated JSON tool schemas. Invalid outputs are repaired once or replaced by a safe fallback, and they never change state.
- **Streaming.** Conversational text streams to the client over WSS. Tool-call responses are processed as complete, validated objects.

### 2.1.5 Code Versioning Model

WorkSim uses lightweight in-house snapshot versioning, not real git.

1. Each enrollment owns one repository whose authoritative revision is `main`, initialized from the simulation's starter code.
2. When the learner starts a ticket, a **working copy** is branched from the current `main` revision.
3. Edits autosave to the working copy.
4. Submitting a PR creates an **immutable revision snapshot** and a unified text diff against its base `main` revision.
5. When QA passes, the snapshot is merged into `main`. When `main` advances (through a merge or an authored event patch), open working copies and PRs are flagged and re-validated.
6. If a learner's working copy and the new `main` changed the same file, the learner resolves it per file (keep mine / take `main` / edit manually). Line-level automatic merge-conflict resolution is out of scope.

### 2.1.6 Review & QA Pipeline

```mermaid
sequenceDiagram
    actor L as Learner
    participant API as FastAPI
    participant SB as Sandbox Runner
    participant TL as Tech Lead Agent
    participant QA as QA Agent
    L->>API: Submit PR (ticket working copy)
    API->>API: Verify latest visible run passed
    API->>API: Create immutable snapshot + diff
    API->>SB: Deterministic gate (lint + visible tests)
    SB-->>API: Gate result
    alt Gate fails
        API-->>L: Card back to In Progress + failure details
    else Gate passes
        API->>TL: Schedule review (15-90 business-minutes, within shift)
        TL-->>API: Line comments + verdict (validated tool call)
        alt Changes requested (round below 3)
            API-->>L: Card back to In Progress, comments to resolve
        else Approved
            API->>QA: Card to In QA, trigger hidden suite (24/7)
            QA->>SB: Run hidden suite
            SB-->>QA: Results
            alt Pass
                QA-->>API: Merge snapshot into main, card Done
            else Fail
                QA-->>API: Linked Bug ticket (test names only), card to In Progress
            end
        end
    end
```

## 2.2 User Requirements and System Privileges

WorkSim defines four human user classes. The AI agents are system-internal components, not user classes.

### User Privileges Matrix

| Capability                                               | Learner | Recruiter (public) | Administrator | Center Proctor _(Could)_ |
| -------------------------------------------------------- | :-----: | :----------------: | :-----------: | :----------------------: |
| Register / log in / manage profile & shift window        |    ✓    |         –          |       ✓       |            ✓             |
| Browse catalog, enroll, onboarding                       |    ✓    |         –          |       –       |            –             |
| Kanban, IDE, PRs, squad chat                             |    ✓    |         –          |       –       |            –             |
| Knowledge checks                                         |    ✓    |         –          |       –       |            –             |
| Manage portfolio visibility & slug                       |    ✓    |         –          |       –       |            –             |
| View public portfolios & verify certificates             |    ✓    |         ✓          |       ✓       |            –             |
| Book center exam _(Could)_                               |    ✓    |         –          |       –       |            –             |
| Manage users, content versions, quotas, audit logs       |    –    |         –          |       ✓       |            –             |
| Manage centers & proctor accounts _(Could)_              |    –    |         –          |       ✓       |            –             |
| Validate exam codes, record ID check & results _(Could)_ |    –    |         –          |       –       |            ✓             |

### 2.2.1 Learner (Candidate)

**Profile:** computer-science students, recent graduates, and self-taught developers with foundational programming knowledge.
**Privileges:** register and verify email; manage profile, timezone, and shift window; enroll in a Frontend or Backend track; complete onboarding; pull and work tickets; flag blockers; edit, run, and submit code; respond to reviews; chat with the squad; take knowledge checks; control portfolio visibility; export or delete their own data; book a center exam (Could).

### 2.2.2 Technical Recruiter / Hiring Manager

**Profile:** recruiters and engineering managers evaluating entry-level candidates.
**Privileges:** no account required. View public portfolios at `/portfolio/[slug]`, inspect diffs, review exchanges, collaboration logs, and metrics, and verify certificates at `/verify/[certId]` (Could).

### 2.2.3 Platform Administrator

**Profile:** operations staff responsible for stability, accounts, and content.
**Privileges:** view the operational dashboard; search, suspend, reactivate, and delete accounts; publish versioned simulation content; configure LLM quotas; inspect audit logs; manage centers and proctor accounts (Could); revoke certificates (Could).

### 2.2.4 Authorized Center Proctor _(Could Have)_

**Profile:** staff at a partner testing center who supervise exams on site.
**Privileges:** log in to the proctor portal; validate a learner's single-use exam code; record the identity-document check; launch the secure exam mode; enter the proctor-assessed score component.

## 2.3 Assumptions, Constraints, Limitations, and Dependencies

### 2.3.1 Assumptions

- **A-1** Learners have foundational programming knowledge (TypeScript/JavaScript for the Frontend track, Python for the Backend track). WorkSim teaches workplace workflow, not introductory syntax.
- **A-2** Learners use a desktop or laptop with a current browser (Chrome, Firefox, Safari, Edge) at a viewport of at least 1280×720.
- **A-3** Learners have a stable connection that supports WebSockets (≥ 10 Mbps recommended).
- **A-4** Learners can dedicate part of their configured shift on most workweek days. Otherwise the enrollment auto-pauses.
- **A-5** Hosted LLM providers stay available within their published operational tiers.

### 2.3.2 Constraints

- **C-1** Sandbox limits are fixed by SF-01 – SF-04 (15 s CPU, 20 s wall, 256 MB RAM, 64 PIDs, no network).
- **C-2** Desktop-first: interactive workspaces need a desktop-class viewport. Mobile is limited to read-only views such as public portfolios.
- **C-3** Shift-bound agents respond only within the learner's shift window.
- **C-4** No fast-forward: all simulated durations progress in real business time.
- **C-5** Orchestration must use the deterministic state machine. Multi-agent frameworks (CrewAI, AutoGen, heavy LangChain) are excluded.

### 2.3.3 Limitations

- **L-1** Simulations are pre-authored. There is no user-generated content marketplace.
- **L-2** Each enrollment is a single-learner squad. Multi-human squads are out of scope.
- **L-3** Versioning is snapshot-based. There are no git branches, rebases, or line-level automatic conflict merges (per-file resolution only).
- **L-4** The Frontend track is evaluated by tests. A live UI preview is out of scope for Project I.
- **L-5** Learners view diagrams; they do not author them.
- **L-6** The UI is English-only in version 1.
- **L-7** Official certification requires an in-person exam (Tier-2, Could Have). Completing the simulation alone populates the portfolio only.

### 2.3.4 Dependencies

- **DEP-1** Hosted LLM APIs (Google Gemini API; Groq API) for agent dialogue and tool routing.
- **DEP-2** Docker Engine on the runner host with pre-built `fe-node` and `be-python` images.
- **DEP-3** PostgreSQL 15+ and Redis.
- **DEP-4** S3-compatible object storage.
- **DEP-5** An SMTP transactional email provider (verification, password reset, notifications).
- **DEP-6** Google Identity (OIDC) (Should); LinkedIn OIDC (Could).

## 2.4 Intended Technologies

| Layer                         | Technology                                                                                                                                                                                            |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend client               | Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, `@monaco-editor/react` (lazy-loaded), `dnd-kit` (with keyboard sensor), pre-rendered SVG for BPMN, Mermaid.js for non-BPMN diagrams |
| Unified backend               | FastAPI (Python 3.11+), Uvicorn, native asyncio, WebSockets, Pydantic v2, SQLAlchemy 2.x (async), Alembic                                                                                             |
| Background worker             | Separate asyncio process: durable job scheduler and sandbox dispatch, both driven by one unified PostgreSQL job table (ADR-021); domain events published to the API via Redis Pub/Sub (ADR-020)       |
| AI & agents                   | Deterministic Python state machine; provider adapter; Gemini Flash-tier (primary), Groq Llama 3.3 70B (secondary)                                                                                     |
| Code sandbox                  | Docker Engine runner; images `fe-node` (Node LTS, TypeScript, React, Vitest, React Testing Library, jsdom, ESLint) and `be-python` (Python 3.11, FastAPI, pytest, httpx, SQLite in-memory, ruff)      |
| Diffing                       | Python `difflib` (unified diff)                                                                                                                                                                       |
| Data & cache                  | PostgreSQL 15+, Redis                                                                                                                                                                                 |
| Object storage                | S3-compatible (AWS S3 or equivalent)                                                                                                                                                                  |
| Auth & security               | Argon2id password hashing, JWT in HTTP-only cookies, refresh-token rotation, CSRF tokens, OIDC                                                                                                        |
| Certificate signing _(Could)_ | Ed25519 via the Python `cryptography` library                                                                                                                                                         |
| Deployment                    | Docker, docker-compose, TLS-terminating reverse proxy (Caddy or Nginx) as the single ingress (ADR-022)                                                                                                |

### 2.4.1 Frontend Layer

The Next.js App Router provides nested workspace layouts and server-side rendering for public portfolio and verification pages (SEO and fast first paint). Tailwind and shadcn/ui provide accessible components with light/dark themes. Monaco is lazy-loaded on the workspace route only. `dnd-kit` provides drag-and-drop with keyboard alternatives.

### 2.4.2 Backend Layer

A single FastAPI application serves REST endpoints and WSS channels. Pydantic v2 validates every request payload and every LLM tool-call output. A separate worker process, built from the same codebase, executes scheduled jobs and dispatches sandbox runs, so the API process never needs Docker socket access.

### 2.4.3 AI & Multi-Agent Orchestration

The state machine owns all business state: tickets, PRs, the clock, and events. For each agent turn it assembles context, calls the LLM through the provider adapter, validates the structured output, checks every proposed tool call against the agent's allow-list and the current state, and then executes or rejects it.

### 2.4.4 Code Sandbox & Execution

For each run, the worker starts an ephemeral container from the track image. It mounts the snapshot files read-only along with the visible or hidden test suite, executes the suite under the SF-01 – SF-04 limits, collects structured results (status, per-test pass/fail, stdout/stderr truncated to 64 KB, duration, peak memory), and destroys the container.

### 2.4.5 Data Persistence & Storage

PostgreSQL stores users, enrollments, simulation versions, tickets, snapshots metadata, PRs and reviews, chat, the Decision Log, jobs, metrics inputs, quiz attempts, and audit logs. Large snapshot blobs and exports go to object storage. Redis holds transient chat buffers, WebSocket presence, rate-limit counters, and execution locks. Redis Pub/Sub also carries domain events (test-run results, card moves, queued-reply releases, streamed agent tokens) from the worker to every API process, which pushes them to connected WebSocket clients (ADR-020). Pub/Sub is not durable: authoritative state stays in PostgreSQL, and a client that misses an event recovers it through reconnection resynchronization (FR-63).

---

# 3. System Requirements

## 3.1 Functional Requirements

Requirements use MoSCoW priorities: **[M]** Must Have · **[S]** Should Have · **[C]** Could Have.

### Functional Modules Breakdown

| #   | Module                                      | FR range        |
| --- | ------------------------------------------- | --------------- |
| 1   | Account, Authentication & Access Control    | FR-01 – FR-11   |
| 2   | Catalog, Enrollment & Onboarding            | FR-12 – FR-19   |
| 3   | Kanban Board & Sprint Management            | FR-20 – FR-33   |
| 4   | Workspace, Versioning & Sandboxed Execution | FR-34 – FR-42   |
| 5   | Pull Requests, Code Review & QA             | FR-43 – FR-50   |
| 6   | Squad Chat & Agent Orchestration            | FR-51 – FR-63   |
| 7   | Simulation Clock & Scheduling               | FR-64 – FR-70   |
| 8   | Operational Events Engine                   | FR-71 – FR-77   |
| 9   | Sprint Knowledge Checks                     | FR-78 – FR-81   |
| 10  | Performance Metrics & Public Portfolio      | FR-82 – FR-88   |
| 11  | Authorized Center Certification _(Tier-2)_  | FR-89 – FR-98   |
| 12  | Administration & Content Management         | FR-99 – FR-104  |
| 13  | Notifications                               | FR-105 – FR-106 |

**Priority summary:** 77 Must · 14 Should · 15 Could (106 total).

---

### Module 1: Account, Authentication & Access Control

**FR-01: Account Registration [M]**
The system shall allow a new learner to register with full name, a unique email address, and a password of at least 8 characters containing at least one uppercase letter, one digit, and one special character.

**FR-02: Email Verification [M]**
The system shall send a single-use verification link valid for 24 hours. Unverified accounts shall be able to log in but not enroll in simulations. The learner may request a new link at most once every 60 seconds.

**FR-03: Login and Logout [M]**
The system shall authenticate users by email and password. Logout shall revoke the current refresh token server-side and clear the session cookies.

**FR-04: Session Persistence [M]**
The system shall keep the user authenticated across page reloads and browser tabs, using HTTP-only cookies, until logout or refresh-token expiry (NFR-13).

**FR-05: Login Throttling [M]**
After 5 failed login attempts for one account within 15 minutes, the system shall lock login for that account for 15 minutes and notify the account email. Login attempts shall also be rate-limited per IP address (NFR-17).

**FR-06: Password Reset [M]**
The system shall issue a cryptographically random, single-use reset token valid for 15 minutes, delivered to the registered email. A successful reset shall revoke all of the user's active sessions. The response to a reset request shall be identical whether or not the email exists.

**FR-07: Google Sign-In via OpenID Connect [S]**
The system shall support registration and login with Google using the OAuth 2.0 authorization-code flow with PKCE and OIDC. If the verified Google email matches an existing account, the system shall link the accounts only after the user confirms their existing password.

**FR-08: LinkedIn Sign-In via OpenID Connect [C]**
The system shall support LinkedIn OIDC sign-in with the same linking rules as FR-07.

**FR-09: Role-Based Access Control [M]**
The system shall assign each account exactly one role (Learner, Administrator, or Proctor [C]) and enforce role permissions server-side on every REST endpoint and WebSocket subscription. Requests outside a role's permissions shall be rejected with HTTP 403 and logged.

**FR-10: Profile and Work Settings [M]**
The system shall allow users to view and update their name, bio, skill tags, avatar (PNG/JPG/WebP, ≤ 2 MB), external profile links (GitHub, LinkedIn), IANA timezone, and shift window (FR-19).

**FR-11: Self-Service Data Export and Account Deletion [M]**
The system shall allow a learner to (a) download a machine-readable (JSON) export of their personal data and work records, and (b) request permanent account deletion after re-authentication. Deletion is processed according to NFR-18.

---

### Module 2: Catalog, Enrollment & Onboarding

**FR-12: Simulation Catalog [M]**
The system shall display a searchable and filterable catalog of published simulations showing title, business domain, available tracks, difficulty, estimated sprint count, required baseline competencies, and track languages.

**FR-13: Enrollment and Workspace Initialization [M]**
When a verified learner enrolls in the Frontend or Backend track of a simulation, the system shall create an enrollment pinned to the current published simulation version, initialize the repository `main` from the starter code, seed the Sprint 1 backlog, create the default chat channels, and instantiate the squad roster with a peer developer covering the complementary track.

**FR-14: Enrollment Rules [M]**
A learner shall have at most one active enrollment per simulation and at most two active enrollments in total. The track of an enrollment cannot be changed after creation.

**FR-15: Withdraw and Restart [S]**
The system shall allow a learner to withdraw from an enrollment. Withdrawn enrollments are archived and excluded from the public portfolio. A learner may then start a new enrollment in the same simulation.

**FR-16: Project Genesis Stepper [M]**
Before development begins, the system shall present a read-only, sequential onboarding stepper with these stages: (1) Stakeholder Vision, (2) Business Analyst BPMN 2.0 diagram (pre-rendered SVG with a text alternative), (3) Requirements Engineer SRS snippet, (4) Project Manager tasks, milestones, and time/cost estimates, (5) Product Owner Product Backlog Flat File (user stories, functional goals, acceptance criteria, calculation rules), (6) Scrum Master Sprint 1 backlog.

**FR-17: Onboarding Completion Gate [M]**
The system shall keep the workspace (Kanban, editor, chat) locked until the learner has confirmed every Genesis stage and the shift window (FR-19).

**FR-18: Onboarding Reference Access [S]**
After onboarding, the system shall keep all Genesis artifacts accessible read-only from the workspace for the life of the enrollment.

**FR-19: Shift Window Configuration [M]**
At the end of onboarding, the system shall require the learner to confirm their IANA timezone, an 8-hour shift start time (default 09:00), and a workweek (default Sunday–Thursday, at least 4 days). Changes take effect from the next business day and are limited to one change per 7 calendar days.

---

### Module 3: Kanban Board & Sprint Management

**FR-20: 6-Column Kanban Board [M]**
The system shall display enrollment tickets in six columns: **Backlog, To Do, In Progress, Code Review, In QA, Done**, visually distinguishing the learner's tickets from peer tickets.

**FR-21: Ticket Data Model [M]**
Each ticket shall have an ID, type (Story, Bug, Incident, Buffer), title, description, acceptance-criteria checklist, story points, assignee, soft deadline (business date), linked documentation, optional parent ticket, and Blocked flag with reason.

**FR-22: Enforced State Transitions [M]**
The system shall permit only the transitions in Appendix A, validated server-side. Drag-and-drop shall render optimistically and roll back with an explanatory message when the server rejects a transition (SF-09). The learner shall never move a ticket into In QA or Done, and shall never move a peer's ticket.

**FR-23: Work-In-Progress Limit [S]**
The system shall limit the learner to a configurable number of tickets In Progress at once (default 2).

**FR-24: Blocked Flag [M]**
The learner (or the system, during an event) shall be able to flag a To Do or In Progress ticket as Blocked with a mandatory reason of at least 10 characters and an optional link to the blocking ticket. The card keeps its column and shows a blocker badge, and the SM agent is notified. The flag is cleared by the learner, or automatically when the linked blocking ticket reaches Done.

**FR-25: Alternative Work Guarantee [M]**
When every ticket available to the learner is Blocked, the SM agent shall, within the next business hour, assign an unblocked Backlog item or a pre-authored Buffer task. Each authored sprint shall contain at least one Buffer task.

**FR-26: Autonomous Peer Ticket Progression [M]**
The scheduler shall advance peer-developer tickets through the board according to their authored business-time durations (e.g., 4 business hours, 1 business day). Peer card movement is never driven directly by LLM output.

**FR-27: Ticket Detail View [M]**
Selecting a ticket shall open a detail view showing all fields of FR-21, linked PR revisions, review comments, test history, and the ticket's Decision Log entries.

**FR-28: Soft Deadlines [M]**
When a learner ticket passes its soft deadline without reaching Done, the system shall mark it Overdue, have the PM agent post a nudge within the next business hour, and record the miss for the On-Time Delivery metric (Appendix B). Overdue status never blocks any action.

**FR-29: Sprint Planning [M]**
At the start of each sprint, the SM agent shall move the sprint's planned items from Backlog to To Do and post the sprint goal and backlog summary in #general.

**FR-30: Sprint Completion Gate [M]**
The system shall advance the enrollment from Sprint N to Sprint N+1 only when (a) all required stories of Sprint N are Done, (b) all incident tickets of Sprint N are Done, and (c) the Sprint N knowledge check has been submitted. Completing the final sprint shall mark the enrollment Completed.

**FR-31: Daily Asynchronous Standup [S]**
At the start of each business day, the SM agent shall prompt the learner for a standup update (yesterday / today / blockers). Responses are optional, stored, and counted toward the Participation metric.

**FR-32: Burndown and Velocity [S]**
The system shall display a sprint burndown chart (remaining story points per business day) and per-sprint velocity.

**FR-33: Sprint Summary and Retrospective [C]**
At sprint close, the SM agent shall post a summary (completed points, events handled, review rounds) and invite an optional learner retrospective note.

---

### Module 4: Workspace, Versioning & Sandboxed Execution

**FR-34: Integrated Code Editor [M]**
The system shall provide a Monaco-based editor with a file tree, tabs, syntax highlighting, bracket matching, line numbers, and on-demand formatting for the track languages (TypeScript/JavaScript; Python).

**FR-35: Track Technology Profiles [M]**
Each track shall use a fixed, pre-built execution profile. **Frontend:** TypeScript + React, tested with Vitest, React Testing Library, and jsdom, linted with ESLint. **Backend:** Python 3.11 + FastAPI, tested with pytest and httpx against SQLite in-memory, linted with ruff.

**FR-36: Repository and Working Copies [M]**
Each enrollment shall have one repository with a protected `main` revision. When the learner moves a ticket to In Progress, the system shall create a working copy for that ticket from the current `main` revision, or resume the existing one.

**FR-37: Autosave and Restore [M]**
The editor shall autosave the working copy 2 seconds after the last change and when the editor loses focus, show a saved/unsaved indicator, and restore the latest saved state on reload.

**FR-38: Multi-Tab Write Safety [S]**
Each file save shall carry the file's revision number. A save based on a stale revision shall be rejected, and the user offered: reload the latest version, or overwrite.

**FR-39: Run Visible Tests [M]**
A "Run Tests" action shall execute the ticket's visible test suite against the current working copy in the sandbox and return per-test results.

**FR-40: Test Run Rate Limit [M]**
The system shall allow at most 20 test runs per learner per rolling 10-minute window and show the learner's queue position while a run waits.

**FR-41: Test Output Console [M]**
The console shall show passed tests in green and failed assertions in red, stack traces, per-run duration, terminal statuses (Passed, Failed, Time Limit Exceeded, Out of Memory, Process Limit, Output Truncated), and a notice when output exceeds 64 KB.

**FR-42: Synchronize with `main` [M]**
When `main` advances, the system shall notify the learner and flag affected working copies. An "Update from main" action shall rebase the working copy onto the new `main`. Files changed in both shall be presented per file for resolution (keep mine / take `main` / edit manually).

---

### Module 5: Pull Requests, Code Review & QA

**FR-43: PR Submission [M]**
The learner may submit a ticket's working copy as a PR only if the latest visible test run on the current working-copy state passed. Submission shall create an immutable revision snapshot (revision n), compute a unified diff against its base `main` revision, and move the ticket to Code Review.

**FR-44: Deterministic Review Gate [M]**
Before Tech Lead review, the system shall re-run the visible tests and the track linter on the snapshot. If the gate fails, the ticket returns to In Progress with the gate results, and the Tech Lead agent cannot issue an approval.

**FR-45: Tech Lead Review [M]**
For a PR that passed the gate, the Tech Lead agent shall begin its review after a configurable business-time delay (default 15–90 business-minutes, randomized) and only within the learner's shift. It produces line-anchored comments, each with a severity (Blocking / Non-blocking), and a verdict (Approve / Request Changes) through a validated tool call.

**FR-46: Addressing Review Comments [M]**
On Request Changes, the ticket shall return to In Progress. The learner shall be able to reply to each comment and mark it resolved. Resubmission creates revision n+1 linked to the previous revision.

**FR-47: Review Round Cap and Convergence Rules [M]**
The review process for every PR shall terminate within a bounded number of LLM reviews, according to the following rules:

- **(a) Round definition.** A review round is one Tech Lead review of a revision that passed the deterministic gate (FR-44). Gate failures are not review rounds; they are measured by MT-3.
- **(b) Round 1: full review.** The Tech Lead reviews the complete diff between the revision and its base `main` revision.
- **(c) Rounds 2 and 3: scope rule.** The Tech Lead receives its previous comments and the incremental diff since the previous revision, and verifies whether the earlier Blocking comments were fixed. New Blocking comments may target only lines changed in the latest revision. The state machine shall automatically downgrade to Non-blocking any Blocking comment anchored outside those lines.
- **(d) "Addressed" definition.** A Blocking comment counts as addressed when the learner has posted a reply to it and marked it resolved. This check is deterministic and does not depend on LLM judgement.
- **(e) Round 3: final LLM review.** If the gate passes and every Blocking comment is addressed, the state machine shall record the verdict as Approve, whatever verdict the LLM proposes, and any remaining remarks are posted as Non-blocking. Otherwise the verdict is "Changes Requested (Final)" and the ticket returns to In Progress.
- **(f) Gate-only resubmissions after round 3.** No further LLM review rounds occur after round 3. Each later resubmission passes through the gate only, and is approved automatically once the gate passes and every Blocking comment is addressed. The Tech Lead agent posts only an in-character acknowledgement. Each gate-only resubmission counts as one additional review round for MT-2.
- **(g) Termination guarantee.** No LLM output can extend the LLM review beyond 3 rounds or block an approval that satisfies (e) or (f).
- **(h) Recording.** Round numbers, comment severities, downgrades, and resolution timestamps are recorded immutably (FR-50) for the Review Efficiency metric (MT-2) and the public portfolio.
- **(i) Rebase-only resubmissions.** If a PR whose latest verdict is Approve is returned to In Progress by Needs Update (FR-49), and the learner's resubmission keeps the same modified files with identical content as the approved revision and only moves its base to the current `main` revision, the approval is preserved once the gate passes. No LLM review takes place, and the resubmission is not counted as a review round for MT-2, also after round 3.
  **FR-48: QA Verification and Merge [M]**
  On approval, the ticket shall move to In QA, and the QA agent shall run the hidden test suite on the snapshot, independent of shift hours. On pass, the system shall merge the snapshot into `main` and move the ticket to Done. On failure, the ticket shall return to In Progress and the system shall create a linked Bug ticket listing the failing test names and categories, without hidden test source or expected values.

**FR-49: Re-validation after `main` Changes [M]**
When `main` advances, every open PR shall be re-validated through the deterministic gate against the new `main`. PRs that no longer apply cleanly or fail the gate shall be flagged "Needs Update" and returned to In Progress.

**FR-50: Immutable PR Records [M]**
PR revisions, diffs, review comments, verdicts, and test results shall be append-only and never modified after creation.

---

### Module 6: Squad Chat & Agent Orchestration

**FR-51: Chat Channels [M]**
The system shall provide real-time WSS channels: **#general** (sprint announcements, incidents), **#dev-team** (technical discussion), **#qa-testing** (test notifications, bug reports), and **#mentor** (private learner–Mentor channel).

**FR-52: Direct Messages with Agents [S]**
The system shall allow the learner to open direct-message threads with the PM, PO, SM, and Tech Lead agents.

**FR-53: Agent Roster [M]**
Each enrollment shall include the PM, PO, SM, Senior Tech Lead, QA Automation, and Technical Mentor agents and at least one Peer Developer agent, with the responsibilities, channels, and tool allow-lists defined in §2.1.2. A second Peer Developer is [S].

**FR-54: AI Identification [M]**
Every agent message and profile shall carry a visible "AI" badge.

**FR-55: Message Routing [M]**
A learner message containing an `@mention` shall be routed to the mentioned agent. Messages without a mention shall be routed to the channel's default owner (#general → SM; #dev-team → Tech Lead; #qa-testing → QA; #mentor → Mentor; DM → that agent). At most one agent shall reply to a given learner message, unless the state machine schedules an explicit follow-up.

**FR-56: Structured Context Injection [M]**
Before each agent turn, the orchestrator shall inject the active ticket and its acceptance criteria, the last 15 messages of the channel, the relevant PR diff and review comments (if any), and the enrollment's Decision Log.

**FR-57: Departmental Redirection [M]**
When a learner asks an agent something outside its role, the agent shall call the `redirect` tool, which posts a polite in-character pointer to the correct squad role.

**FR-58: Tool Permission Enforcement [M]**
The state machine shall validate every agent tool call against the agent's allow-list, the current enrollment state, and ticket ownership before execution. Rejected calls shall be logged and shall not change state. No learner message can directly cause a state transition other than those in Appendix A.

**FR-59: Invalid Output Handling [M]**
If an LLM response fails Pydantic schema validation, the orchestrator shall retry once with a repair instruction. If the retry also fails, it posts a safe in-character fallback message and makes no state change.

**FR-60: Mentor Solution Guardrail [M]**
Before delivery, every Mentor response shall pass a validator that rejects responses containing a code block longer than 3 lines or substantial overlap with the ticket's reference solution. A rejected response is regenerated once, then replaced with a generic Socratic hint. Mentor usage counts are visible to the learner only.

**FR-61: Peer Developer Activity [S]**
Peer Developer agents shall post status messages in #dev-team at authored milestones (e.g., sharing a mock endpoint, asking for feedback, confirming completion).

**FR-62: Streaming and Typing Indicators [S]**
Agent text responses shall stream token-by-token over WSS with a typing indicator. Technical Mentor responses are an exception: they are delivered complete after passing the FR-60 validator, and the typing indicator is shown while they are generated.

**FR-63: Reconnection Resynchronization [S]**
After a WebSocket reconnect, the client shall send its last received message ID per channel, and the server shall replay all messages after that ID.

---

### Module 7: Simulation Clock & Scheduling

**FR-64: Simulation Clock [M]**
Each enrollment shall have a server-authoritative simulation clock that computes business time from the learner's timezone, shift window, and workweek, excluding paused periods. Daylight-saving transitions shall follow the IANA timezone rules.

**FR-65: Agent Availability [M]**
The PM, PO, SM, Tech Lead, and Peer Developer agents shall be available only within the learner's shift window. The Technical Mentor and QA Automation shall be available at all times.

**FR-66: After-Hours Message Queuing [M]**
Messages sent to shift-bound agents outside the shift window shall be stored, and the agent shown as offline. At the next shift start, each addressed agent shall post one consolidated reply per channel covering all queued messages.

**FR-67: No Fast-Forward [M]**
The system shall provide no mechanism to skip, accelerate, or instantly complete simulated time.

**FR-68: Durable Scheduled Jobs [M]**
Every timed action (peer progression, review start, queued-reply release, event triggers, deadline checks, nudges, auto-pause) and every sandbox run request (visible test run, review-gate run, hidden-suite QA run) shall be persisted as a job in one unified PostgreSQL job table and executed idempotently by the worker. On startup, the worker shall execute all overdue jobs. The queue position shown for a waiting test run (FR-40) shall be derived from this table.

**FR-69: Auto-Pause on Inactivity [M]**
If the learner performs no meaningful action (editor save, test run, ticket move, chat message, quiz answer) for 3 consecutive business days, the enrollment shall become Paused: peer timers, soft deadlines, event windows, and review delays freeze. On the learner's next login, the enrollment resumes with all remaining durations preserved and deadlines shifted by the paused business days.

**FR-70: Planned Leave [C]**
The learner may declare planned leave of up to 5 business days per sprint, pausing the enrollment immediately.

---

### Module 8: Operational Events Engine

**FR-71: Pre-Authored Event Catalog [M]**
Each simulation version shall define its events from the following types. The engine shall support at least the three Must types:

| Event type                  | Priority | Learner impact                                                                                 |
| --------------------------- | -------- | ---------------------------------------------------------------------------------------------- |
| External Service Outage     | [M]      | A mock third-party service returns 503/504; the learner implements timeout and retry handling. |
| Upstream Dependency Delay   | [M]      | A peer ticket is blocked; the learner flags the dependent ticket Blocked and pivots.           |
| Mid-Sprint Scope Adjustment | [M]      | The PO updates a ticket's acceptance criteria (and hidden tests) before submission.            |
| Teammate Code Handoff       | [S]      | A peer "rolls off"; the learner completes an authored unfinished draft.                        |
| Breaking Schema Update      | [S]      | An authored migration patch renames or restructures a field on `main`; the learner adapts.     |
| Intermittent QA Bug Report  | [S]      | QA files a bug for an edge case (e.g., null or duplicate payload); the learner patches it.     |

**FR-72: Event Triggering Rules [M]**
Events shall fire at a randomized time inside their authored business-time window and only while the enrollment is Active and within the shift. Events shall never fire in Sprint 1, more than 2 times per sprint, concurrently with another unresolved event, or after all required stories of the sprint are Done.

**FR-73: In-Sandbox Mock Services [M]**
Mock third-party services used by events shall run as in-process stubs or fixtures inside the sandbox image, consistent with network isolation (SF-02).

**FR-74: Event Application [M]**
On firing, the system shall apply the event's authored effects atomically (a patch to `main`, acceptance-criteria and hidden-test version changes, ticket state changes), record the event in the Decision Log, and trigger re-validation of open PRs (FR-49).

**FR-75: Incident Notification [M]**
On firing, the PM or SM agent shall post an announcement in #general, and the system shall insert a linked Incident ticket into To Do.

**FR-76: Incident Resolution Gate [M]**
The sprint shall not close until every Incident ticket has passed QA and reached Done (FR-30).

**FR-77: Adaptability Data Capture [M]**
For each event, the system shall record the event time, the first learner action related to it, the expected response action and whether it was taken, the resolution time in business time, and any related learner chat message, as inputs to the Agile Adaptability metric (Appendix B).

---

### Module 9: Sprint Knowledge Checks

**FR-78: Knowledge Check Delivery [M]**
When all required stories and incidents of a sprint are Done, the system shall present an untimed check of 5–8 multiple-choice questions drawn from the sprint's pre-authored question bank. Each question is tagged to the sprint's tickets and concepts.

**FR-79: Untimed Interface [M]**
Knowledge checks shall show no countdown timers or time limits.

**FR-80: Immediate Feedback [M]**
After each answer, the system shall show whether it was correct. Correct answers get reinforcing context. Incorrect answers get an explanation of the concept and a reference to the sprint ticket where it applied.

**FR-81: Score of Record and Learning Log [M]**
The first-attempt score shall be the score of record used in metrics and the portfolio. The learner may retake the check without limit for learning. All attempts shall be logged and shown to the learner as a progress history. Wrong answers never block progression.

---

### Module 10: Performance Metrics & Public Portfolio

**FR-82: Deterministic Metric Computation [M]**
The system shall compute the metrics defined in Appendix B exclusively from recorded system events, using the published formulas, and recompute them whenever their inputs change.

**FR-83: Portfolio Aggregation [M]**
The system shall continuously aggregate each non-withdrawn enrollment into the learner's portfolio: simulation and track, status (In Progress / Completed), merged PR diffs, review exchanges, collaboration transcripts, events handled, knowledge-check scores of record, and metrics.

**FR-84: Portfolio Slug and Public URL [M]**
Each learner shall have a portfolio URL `/portfolio/[slug]`. The slug is unique, 3–30 characters (lowercase letters, digits, hyphens), randomly generated by default, and changeable by the learner at most once per 30 days.

**FR-85: Portfolio Visibility [M]**
The learner shall be able to set the entire portfolio Public or Private (default Private). Individual artifacts cannot be hidden selectively. Private portfolios return HTTP 404 to unauthenticated visitors.

**FR-86: Public Artifact Inspection [M]**
Public portfolios shall be viewable without authentication and provide tabs for: **Overview** (simulations, tracks, statuses); **Code Deliverables** (read-only syntax-highlighted diffs and revision history); **Collaboration Logs** (transcripts with the squad and review threads); **Competency Metrics** (Appendix B charts with formula descriptions).

**FR-87: Integrity Markers [S]**
Every portfolio artifact shall display its system-generated timestamp and a "System-recorded" marker, and shall be sourced from immutable records (FR-50, NFR-19).

**FR-88: Paste Telemetry [C]**
The editor shall record paste events larger than 200 characters per working copy. Counts are shown on the portfolio as an informational signal.

---

### Module 11: Authorized Center Certification _(Tier-2 — all Could Have)_

**FR-89: Center and Slot Catalog [C]**
The system shall list authorized centers with location, capacity, and bookable exam slots.

**FR-90: Exam Booking [C]**
A learner with a Completed enrollment shall be able to book one exam slot per enrollment, and cancel or reschedule up to 24 hours before the slot. Payment is out of scope.

**FR-91: One-Time Exam Access Code [C]**
On booking, the system shall generate a single-use code in the format `TEST-XXXX-XXXX` (Crockford Base32), bound to the learner, enrollment, center, and slot, and expiring at the slot's end.

**FR-92: Proctor Code Validation and Identity Check [C]**
The proctor portal shall validate the code and display the learner's name and photo. The proctor shall confirm the identity-document check before the exam can start. Failed validation attempts shall be rate-limited.

**FR-93: Secure Exam Mode [C]**
The exam UI shall run full-screen, disable copy/paste inside the exam, and log focus-loss and tab-switch events for proctor review. On-site proctor supervision is the primary integrity control.

**FR-94: Simulation-Specific Exam [C]**
The exam shall combine auto-graded questions drawn from a per-simulation exam bank with a proctor-scored code-explanation component referencing the learner's own merged code. The pass mark is 70%.

**FR-95: Retake Policy [C]**
A failed exam may be retaken after 14 days, with at most 3 attempts per enrollment.

**FR-96: Signed Certificate and Verification [C]**
On a pass, the system shall issue a certificate whose canonical JSON payload (certificate ID, learner name, simulation, track, completion date, center ID, issue date) is signed with Ed25519. A public page `/verify/[certId]` shall show the payload and signature validity.

**FR-97: Certificate Revocation [C]**
Administrators shall be able to revoke a certificate with a recorded reason. The verification page shall then display "Revoked".

**FR-98: No-Show Handling [C]**
If a code is not validated by the slot's end, the booking shall be marked No-Show and the code invalidated.

---

### Module 12: Administration & Content Management

**FR-99: Operational Dashboard [S]**
The system shall provide administrators with a dashboard of active sessions, active enrollments by status, sandbox queue depth and run outcomes, LLM latency, error rates, and token consumption.

**FR-100: User Lifecycle Administration [M]**
Administrators shall be able to search, view, suspend, reactivate, and delete user accounts (deletion per NFR-18). Suspended users cannot log in, and their public portfolios return 404.

**FR-101: Versioned Simulation Content Management [M]**
Administrators shall be able to create and edit draft simulation content: tracks, tickets and durations, starter code, visible and hidden test suites, reference solutions, onboarding artifacts, quiz banks, event scripts, and agent persona prompts. Publishing shall create a new immutable version. Existing enrollments remain on their pinned version.

**FR-102: Center and Proctor Management [C]**
Administrators shall be able to create, edit, and deactivate centers and proctor accounts.

**FR-103: Audit Logging [M]**
The system shall record an append-only audit entry (actor, action, target, timestamp, IP address) for all administrator actions, role changes, account deletions, content publications, and, when Tier-2 is enabled, code validations and certificate actions.

**FR-104: LLM Usage Quotas [M]**
The system shall meter LLM tokens per learner per day, enforce the configured budget (NFR-20), and let administrators view usage and adjust budgets.

---

### Module 13: Notifications

**FR-105: In-App Notification Center [M]**
The system shall deliver in-app notifications, with unread counts, for review verdicts, QA results, `@mentions`, incidents, overdue nudges, queued replies released at shift start, and sprint transitions.

**FR-106: Email Notifications [S]**
The system shall send email for account events (verification, password reset, lockout) and an optional daily digest of unread notifications. Learners can opt out of the digest.

---

## 3.2 External Interface Requirements

### 3.2.1 User Interfaces

#### 3.2.1.1 General Interface Principles

**UI-01: Consistent Application Shell [M]**
All authenticated views shall share one application shell: a top bar (product logo, current enrollment and sprint, notification bell, user menu), a collapsible left navigation rail, and a main content area. Public pages (`/portfolio/[slug]`, `/verify/[certId]`) shall use a minimal shell without workspace navigation.

**UI-02: Design System Consistency [M]**
All screens shall be built from one shared component library (buttons, inputs, dialogs, toasts, tabs, badges, tables) with consistent sizing, states (default, hover, focus, active, disabled, loading), and terminology. The same action shall carry the same label everywhere (e.g., "Submit PR", "Run Tests", "Flag as Blocked").

**UI-03: Light and Dark Themes [M]**
The interface shall support light and dark themes, defaulting to the operating-system preference, switchable from the user menu, and persisted per account. The Monaco editor theme shall follow the application theme.

**UI-04: Typography and Readability [M]**
Body text shall be at least 14 px, code text at least 13 px in a monospaced font, and line length in prose areas no more than 90 characters. Text and interactive elements shall meet the contrast ratios in NFR-21.

**UI-05: Language and Tone [M]**
All interface text shall be in English (NFR-29), written in plain, professional language, and externalized into resource files. Dates and times shall display in the learner's configured timezone with an explicit timezone label wherever simulation time matters (deadlines, shift window, queued replies).

**UI-06: AI Transparency [M]**
Every AI agent shall display its name, role title, a role-specific avatar, and a persistent "AI" badge wherever it appears (chat, PR review, ticket activity, notifications), satisfying FR-54. No agent element shall imitate a human-only presence indicator.

#### 3.2.1.2 Screen Inventory

| ID     | Screen                                                                                 | Primary user        | Priority        | Related FRs                       |
| ------ | -------------------------------------------------------------------------------------- | ------------------- | --------------- | --------------------------------- |
| SCR-01 | Sign In / Register / Verify Email / Reset Password                                     | All                 | M               | FR-01 – FR-08                     |
| SCR-02 | Learner Dashboard (enrollments, progress, notifications)                               | Learner             | M               | FR-13, FR-30, FR-105              |
| SCR-03 | Simulation Catalog & Simulation Detail                                                 | Learner             | M               | FR-12 – FR-14                     |
| SCR-04 | Project Genesis Onboarding Stepper                                                     | Learner             | M               | FR-16 – FR-19                     |
| SCR-05 | Workspace: Kanban Board                                                                | Learner             | M               | FR-20 – FR-33                     |
| SCR-06 | Workspace: Code Editor & Test Console                                                  | Learner             | M               | FR-34 – FR-42                     |
| SCR-07 | Workspace: Squad Chat                                                                  | Learner             | M               | FR-51 – FR-66                     |
| SCR-08 | Ticket Detail Dialog                                                                   | Learner             | M               | FR-21, FR-24, FR-27               |
| SCR-09 | Pull Request Review View                                                               | Learner             | M               | FR-43 – FR-50                     |
| SCR-10 | Sprint Knowledge Check                                                                 | Learner             | M               | FR-78 – FR-81                     |
| SCR-11 | Profile & Work Settings (incl. shift window, portfolio settings, data export/deletion) | Learner             | M               | FR-10, FR-11, FR-19, FR-84, FR-85 |
| SCR-12 | Public Portfolio                                                                       | Recruiter           | M               | FR-83 – FR-87                     |
| SCR-13 | Notification Center                                                                    | Learner             | M               | FR-105                            |
| SCR-14 | Admin Console (users, content versions, quotas, audit log, dashboard)                  | Administrator       | M (dashboard S) | FR-99 – FR-104                    |
| SCR-15 | Exam Booking & Certificate Verification                                                | Learner / Recruiter | C               | FR-89 – FR-91, FR-96, FR-97       |
| SCR-16 | Proctor Portal & Secure Exam Mode                                                      | Proctor             | C               | FR-92 – FR-95, FR-98              |

#### 3.2.1.3 Navigation and Layout

**UI-07: Role-Based Navigation [M]**
The navigation rail shall show only destinations permitted for the user's role (FR-09). Learners: Dashboard, Catalog, Workspace, Portfolio, Settings. Administrators: Admin Console sections. Proctors (C): Proctor Portal.

**UI-08: Workspace Layout [M]**
At a viewport of 1280×720 or larger, the workspace shall present the Kanban board, code editor, test console, and squad chat as panels within one view, switchable by tabs or split panes. Panel sizes shall be user-resizable and persisted per learner. All four panels shall stay reachable within one click or one keyboard shortcut.

**UI-09: Workspace Status Bar [M]**
The workspace shall display a persistent status bar showing: current sprint number and goal, simulation clock (business date/time in the learner's timezone), shift state (On Shift / Off Shift / Paused), autosave state (Saved / Saving / Unsaved), and connection state (Connected / Reconnecting).

**UI-10: Minimum Viewport Handling [M]**
Below 1280×720, workspace routes shall show a notice explaining the desktop requirement with a link to read-only views. They shall not render a broken layout. Public portfolio and verification pages shall render responsively down to 360 px width (NFR-27).

**UI-11: Deep Linking [S]**
Every ticket, PR, chat message, and portfolio tab shall have a stable URL so that notifications and shared links open the exact item.

#### 3.2.1.4 Authentication and Account Screens (SCR-01, SCR-11)

**UI-12: Registration Form Feedback [M]**
The registration form shall validate fields inline as the user types and show the password policy (FR-01) as a live checklist that marks each rule satisfied or unsatisfied.

**UI-13: Unverified Account Banner [M]**
Until email verification (FR-02), a persistent banner shall show the verification status, a "Resend link" action (disabled with a countdown during the 60-second cooldown), and an explanation that enrollment is locked.

**UI-14: Lockout and Reset Messaging [M]**
After a lockout (FR-05), the sign-in screen shall show the remaining lockout time. Password-reset requests shall always show the same neutral confirmation, whether or not the account exists (FR-06).

**UI-15: Shift Window Editor [M]**
The work-settings screen shall provide a timezone selector (searchable IANA list), a shift start-time picker that previews the resulting 8-hour window, and workweek day toggles enforcing a minimum of 4 days. It shall state the next date a change becomes effective and the date the next change is allowed (FR-19).

**UI-16: Destructive Account Actions [M]**
Account deletion (FR-11) shall require re-authentication and a confirmation dialog that lists exactly what will be erased and when (NFR-18), with the confirm button disabled until the user types the word DELETE.

#### 3.2.1.5 Catalog and Onboarding Screens (SCR-03, SCR-04)

**UI-17: Catalog Cards and Filters [M]**
Each catalog card shall show the title, domain, available tracks, difficulty, estimated sprint count, and track languages. Filters for track, difficulty, and domain, plus a text search, shall update results without a full page reload.

**UI-18: Enrollment Confirmation [M]**
Before an enrollment is created, a dialog shall summarize the chosen track, its languages and test tools (FR-35), the enrollment rules (FR-14), and that the track cannot be changed later.

**UI-19: Genesis Stepper [M]**
The onboarding stepper shall show all six stages with their completion state. A stage's "Confirm & Continue" action shall be enabled only after the learner has scrolled through its content. The final step shall collect the shift-window confirmation (FR-17, FR-19).

**UI-20: BPMN Viewer [M]**
BPMN diagrams shall render as zoomable, pannable read-only SVGs with fit-to-screen and full-screen controls, and a "View as text" toggle that shows the equivalent textual process description (NFR-21).

**UI-21: Reference Library [S]**
After onboarding, the workspace shall offer a "Project Docs" entry that opens all Genesis artifacts read-only in a side panel without leaving the workspace (FR-18).

#### 3.2.1.6 Kanban Board (SCR-05, SCR-08)

**UI-22: Board Columns and Cards [M]**
The board shall show the six columns of FR-20 with item counts and story-point totals per column. Each card shall show the ticket ID, type icon, title, story points, assignee avatar (with "AI" badge for peers), and due date. Learner tickets and peer tickets shall be visually distinguishable without relying on colour alone.

**UI-23: Drag-and-Drop Feedback [M]**
While dragging, columns that are valid targets under Appendix A shall be highlighted and invalid targets visibly disabled. Drops render optimistically (SF-09). A server rejection shall return the card to its origin and show a toast stating the rule that was violated.

**UI-24: Keyboard Card Movement [M]**
Every card shall be focusable and offer a "Move to…" menu that lists only valid target columns, as a keyboard alternative to drag-and-drop (NFR-21).

**UI-25: Blocked Flag Display [M]**
A Blocked ticket shall display a blocker badge with an icon and the label "Blocked" on the card, with the reason shown on hover or focus. Setting the flag shall open a dialog requiring a reason of at least 10 characters (live character count) and an optional blocking-ticket selector (FR-24).

**UI-26: Overdue and Incident Indicators [M]**
Overdue tickets (FR-28) shall show an "Overdue" label with the missed date. Incident tickets (FR-75) shall show an "Incident" label and stay pinned to the top of their column until resolved.

**UI-27: Peer Card Read-Only State [M]**
Peer tickets shall not be draggable, and their detail dialog shall open read-only with the peer's progress status (FR-22, FR-26).

**UI-28: Ticket Detail Dialog [M]**
The ticket dialog shall contain tabs or sections for: Description, Acceptance Criteria (checklist), Linked Docs, Pull Requests (revisions and verdicts), Test History, and Activity (including Decision Log entries), plus primary actions valid for the ticket's current state (FR-27).

**UI-29: Sprint Progress Widgets [S]**
The board header shall show the sprint goal and a progress indicator of Done versus total required story points. When FR-32 is enabled, it shall offer a burndown chart in a collapsible panel.

#### 3.2.1.7 Code Editor and Test Console (SCR-06)

**UI-30: Editor Layout [M]**
The editor area shall contain a file tree, tabbed open files with unsaved-change markers, and the Monaco editor with syntax highlighting, line numbers, bracket matching, and a Format action (FR-34). Read-only files (e.g., protected configuration) shall be marked with a lock icon and shall not accept edits.

**UI-31: Working Copy Context [M]**
The editor header shall display the ticket the working copy belongs to and its base `main` revision. When `main` has advanced (FR-42), a banner shall offer "Update from main".

**UI-32: Per-File Conflict Resolution [M]**
When an update from `main` touches files the learner also changed, a resolution view shall list each conflicting file with a side-by-side comparison and three actions: Keep Mine, Take main, Edit Manually (FR-42).

**UI-33: Stale Save Prompt [S]**
When a save is rejected as stale (FR-38), a dialog shall offer "Reload latest" or "Overwrite" and show when and from which session the newer version was saved.

**UI-34: Run Tests Control [M]**
The "Run Tests" button shall show progress states (Queued with position, Running with elapsed time, Finished). It shall display the remaining runs in the current rate-limit window and be disabled with a countdown when the limit is reached (FR-40).

**UI-35: Test Console Output [M]**
The console shall list each test with a pass/fail icon and text label (not colour alone), collapsible failure details with stack traces, total duration, and the terminal status (FR-41). Truncated output shall be marked with a visible notice.

**UI-36: Submit PR Action [M]**
"Submit PR" shall be enabled only when the latest visible run on the current state passed (FR-43). When disabled, its tooltip shall state why. Submission shall open a confirmation showing the diff summary (files changed, lines added and removed).

**UI-37: Mentor Usage Visibility [S]**
The learner's own workspace shall show the private count of Mentor hints used in the current sprint, labelled as not affecting any score (FR-60).

#### 3.2.1.8 Squad Chat (SCR-07)

**UI-38: Channel List and Unread State [M]**
The chat panel shall list the channels of FR-51 (and DMs when FR-52 is enabled) with unread counts and mention markers, and shall preserve each channel's scroll position when switching.

**UI-39: Agent Presence [M]**
Each shift-bound agent shall show an Online or Offline indicator derived from the learner's shift window and pause state (FR-65). Mentor and QA shall show "Available 24/7".

**UI-40: Off-Shift Composer Notice [M]**
When the learner writes to a shift-bound agent outside the shift, the composer shall show a notice that the message will be queued and answered at the next shift start, displaying that date and time (FR-66). Queued messages shall carry a "Queued" marker until answered.

**UI-41: Mentions and Message Formatting [M]**
The composer shall offer `@mention` autocompletion for squad members (FR-55) and support Markdown formatting with fenced code blocks rendered with syntax highlighting. All rendered content shall be sanitized (NFR-15).

**UI-42: Streaming and Typing Indicators [S]**
While an agent is responding, the channel shall show "[Agent name] is typing…" and render the streamed text progressively (FR-62).

**UI-43: Incident and System Messages [M]**
Incident announcements (FR-75) shall render as highlighted system cards with a link to the incident ticket. Agent redirections (FR-57) shall render with a clickable link to the suggested agent or channel.

**UI-44: Connection Recovery [M]**
On WebSocket disconnection, the chat shall show a "Reconnecting…" banner, disable sending, and restore missed messages after reconnection without duplicates (FR-63).

#### 3.2.1.9 Pull Request Review View (SCR-09)

**UI-45: Diff Viewer [M]**
The PR view shall show a unified or side-by-side diff (user-selectable) between the revision and its base `main` revision, a revision selector (rev 1, rev 2, …), and an incremental "changes since previous revision" mode.

**UI-46: Line-Anchored Review Comments [M]**
Review comments shall appear inline at their anchored lines with a severity label (Blocking / Non-blocking). Each comment shall offer Reply and Mark Resolved actions, and a summary shall count unresolved Blocking comments (FR-45, FR-46).

**UI-47: Review Status Timeline [M]**
The PR view shall show a timeline of stages (Gate → Tech Lead Review → QA → Merged) with each step's status and timestamps, the current review round out of the cap (e.g., "Round 2 of 3"; after the cap, "Gate-only resubmission"), the count of unresolved Blocking comments, and the scheduled review window when review is pending (FR-44 – FR-48).

**UI-48: QA Failure Disclosure [M]**
QA failures shall display only the failing test names and categories with a link to the auto-created Bug ticket. No hidden test source or expected values shall appear (FR-48, NFR-22).

#### 3.2.1.10 Knowledge Check (SCR-10)

**UI-49: Untimed Question Flow [M]**
The knowledge check shall show one question at a time with a progress indicator (e.g., "Question 3 of 6"), no timer of any kind (FR-79), and the ability to leave and resume later.

**UI-50: Answer Feedback Panel [M]**
After each answer, a feedback panel shall state correct or incorrect with an icon and text, show the explanation, and link to the related sprint ticket (FR-80).

**UI-51: Attempt History [M]**
The results screen shall show the score of record (first attempt) clearly labelled as such, a "Retake for practice" action, and a history of all attempts (FR-81).

#### 3.2.1.11 Public Portfolio (SCR-12)

**UI-52: Portfolio Structure [M]**
The public portfolio shall present a header (name, avatar, bio, skill tags, external links) and tabs for Overview, Code Deliverables, Collaboration Logs, and Competency Metrics (FR-86). Each enrollment shall show its status (In Progress / Completed).

**UI-53: Metric Presentation [M]**
Competency metrics (Appendix B) shall be shown as charts with the numeric value, an accessible text equivalent, and an expandable "How this is calculated" description of each formula.

**UI-54: Integrity Markers [S]**
Each artifact shall display its system-recorded timestamp and a "System-recorded" marker (FR-87).

**UI-55: Visibility and Sharing Controls [M]**
In the learner's own settings, a single Public/Private switch and the portfolio URL with a copy button shall be shown. The current state shall be stated in words (e.g., "Your portfolio is private; visitors see 'Not found'") (FR-84, FR-85).

#### 3.2.1.12 Notifications and Feedback

**UI-56: Notification Center [M]**
The notification bell shall show the unread count. Its panel shall list notifications newest first, grouped by day, each linking to its source item, with "Mark all as read" (FR-105).

**UI-57: Toast Messages [M]**
Transient confirmations and errors shall use toasts that do not cover the editor's active line or the chat composer. Error toasts shall stay until dismissed; success toasts auto-dismiss after 5 seconds. All toasts shall be announced to screen readers.

**UI-58: Error Message Standard [M]**
Every error shown to users shall state the cause and a corrective action in plain language (NFR-22), appear next to the relevant field or component where applicable, and never show stack traces, internal identifiers, or raw provider errors. LLM unavailability shall be shown through the agent's in-character status message (NFR-07).

**UI-59: Loading, Empty, and Paused States [M]**
Every data view shall define a loading state (skeleton or spinner after 300 ms), an empty state with a short explanation and next action, and an error state with a retry action. When the enrollment is Paused (FR-69), the workspace shall show a banner explaining the pause and that activity resumes timers.

**UI-60: Confirmation of Consequential Actions [M]**
Actions that cannot be undone or that change the simulation state significantly (Submit PR, withdraw from enrollment, delete account, publish content version, revoke certificate) shall require an explicit confirmation dialog describing the consequence.

#### 3.2.1.13 Administration Console (SCR-14)

**UI-61: Admin Data Tables [M]**
User, content-version, and audit-log lists shall be paginated, sortable, and filterable tables with search, showing at most 50 rows per page.

**UI-62: Content Version Workflow [M]**
The content editor shall show each simulation's versions with status (Draft / Published), clearly separate editing a draft from viewing a published (read-only) version, and show the number of enrollments pinned to each version before publishing (FR-101).

**UI-63: Quota and Usage Views [M]**
The console shall show per-learner daily token usage against budget, with the ability to adjust budgets (FR-104). When FR-99 is enabled, operational metrics shall be shown as charts refreshing at least every 30 seconds.

#### 3.2.1.14 Certification Screens (SCR-15, SCR-16) _(Could Have)_

**UI-64: Exam Booking Flow [C]**
Booking shall proceed through center selection, slot selection, and confirmation, then display the access code (FR-91) with its expiry and booking details, with cancel/reschedule actions available until 24 hours before the slot.

**UI-65: Proctor Validation Screen [C]**
The proctor portal shall provide a code-entry field, show the matched learner's name and photo, and require an identity-check confirmation before "Start Exam" becomes available (FR-92).

**UI-66: Secure Exam Mode [C]**
The exam UI shall run full-screen without application navigation, show no clipboard actions, and display a visible notice that focus loss and tab switches are logged (FR-93).

**UI-67: Certificate Verification Page [C]**
The verification page shall show the certificate payload fields, a clear Valid / Revoked / Not Found status in text and icon, and the signature check result (FR-96, FR-97).

#### 3.2.1.15 Input Devices and Keyboard Shortcuts

**UI-68: Full Keyboard Operability [M]**
Every function in the core flows shall be operable by keyboard alone, with a visible focus indicator and a logical tab order (NFR-21). Shortcuts shall not override the browser's or screen reader's reserved keys, and shall be suspended while focus is in a text input other than the code editor.

**UI-69: Workspace Shortcuts [S]**
The workspace shall provide the following default shortcuts, listed in a help dialog opened with `?`:

| Action                                 | Windows / Linux     | macOS             |
| -------------------------------------- | ------------------- | ----------------- |
| Run visible tests                      | Ctrl + Enter        | ⌘ + Enter         |
| Save file now                          | Ctrl + S            | ⌘ + S             |
| Format document                        | Shift + Alt + F     | ⇧ + ⌥ + F         |
| Focus Kanban / Editor / Console / Chat | Alt + 1 / 2 / 3 / 4 | ⌥ + 1 / 2 / 3 / 4 |
| Open command palette                   | Ctrl + K            | ⌘ + K             |
| Show shortcut help                     | ?                   | ?                 |

#### 3.2.1.16 Verification of User Interface Requirements

UI requirements shall be verified as follows: **inspection** of the SDD UI design and the prototype against UI-01 – UI-69; **automated tests** (end-to-end scenarios for UI-12 – UI-60, axe-core scans for accessibility-related items); and the **usability test** defined in NFR-23.

### 3.2.2 Hardware Interfaces

**HW-01: Client Workstation**

- Processor: dual-core 2.0 GHz x86-64 or ARM64 or better.
- Memory: 4 GB RAM minimum (8 GB recommended).
- Display: minimum 1280×720 for workspace views.
- Input: keyboard and pointing device.
  **HW-02: Server Host (Reference Deployment)**

- Linux x86-64 host with at least 8 vCPU, 16 GB RAM, and SSD storage, running Docker Engine with cgroups v2.
- The sandbox runner may share the host or run on a dedicated host. The API container has no access to the Docker socket.

### 3.2.3 Software Interfaces

| ID    | External system                                  | Protocol                                                 | Purpose                                                                          |
| ----- | ------------------------------------------------ | -------------------------------------------------------- | -------------------------------------------------------------------------------- |
| SI-01 | Google Gemini API (primary LLM)                  | HTTPS/REST via official SDK                              | Agent dialogue, structured tool calls                                            |
| SI-02 | Groq API (secondary LLM)                         | HTTPS/REST via official SDK                              | Failover inference, low-latency chat                                             |
| SI-03 | Docker Engine (sandbox runner)                   | Docker Engine API over a local Unix socket (worker only) | Ephemeral test containers                                                        |
| SI-04 | PostgreSQL 15+                                   | TCP/TLS via SQLAlchemy async + Alembic                   | Relational persistence, job table                                                |
| SI-05 | Redis                                            | TCP via redis-py (asyncio)                               | Chat buffer, presence, rate limits, locks, worker-to-API event fan-out (Pub/Sub) |
| SI-06 | S3-compatible object storage                     | HTTPS/S3 API                                             | Snapshot blobs, avatars, exports                                                 |
| SI-07 | SMTP email provider                              | SMTP over TLS (port 587)                                 | Verification, reset, notifications                                               |
| SI-08 | Google Identity (OIDC) [S] / LinkedIn (OIDC) [C] | HTTPS, OAuth 2.0 authorization code + PKCE               | Federated sign-in                                                                |

- **SI-01/02 detail:** all LLM requests go through a provider adapter. Responses are validated against Pydantic schemas. Model identifiers are configuration values.
- **SI-03 detail:** the worker creates each container from `fe-node` or `be-python` with the SF-01 – SF-04 flags, mounts snapshot files and tests read-only, and collects exit status, per-test JSON results, stdout/stderr (≤ 64 KB), duration, and peak memory.
- **SI-04 detail:** the multi-tenant schema is scoped by `user_id` and `enrollment_id` and enforced in the service layer on every query.

### 3.2.4 Communications Interfaces

- **CI-01 HTTPS:** all client–server REST traffic over TLS 1.2+ (TLS 1.3 preferred) on port 443, with HSTS.
- **CI-02 Secure WebSockets:** chat and token streaming over `wss://` on port 443, authenticated at handshake from the session cookie. The origin is checked.
- **CI-03 Data format:** JSON (RFC 8259), UTF-8. REST endpoints documented with OpenAPI 3.1 (auto-generated by FastAPI).
- **CI-04 Email:** SMTP with STARTTLS.
- **CI-05 Ingress:** a single TLS-terminating reverse proxy (Caddy or Nginx) is the only public entry point. It enforces CI-01/CI-02 (TLS, HSTS), routes `/api` and `/ws` to the FastAPI service and all other paths to the Next.js service on one origin, and forwards WebSocket upgrade requests (ADR-022).

## 3.3 System Features & Design Constraints

### 3.3.1 Code Sandbox Constraints

**SF-01: Execution Limits.** Each run is limited to 15 s CPU time and 20 s wall-clock time, 256 MB RAM (no swap), and 64 processes/threads. Exceeding a limit terminates the container with status TLE, OOM, or Process Limit respectively.

**SF-02: Network Isolation.** Containers run with `--network none`. No outbound or loopback-to-host network access is possible.

**SF-03: Filesystem Restrictions.** Read-only root filesystem; code and tests mounted read-only; a writable `/tmp` tmpfs capped at 10 MB; everything destroyed on exit.

**SF-04: Privilege & Output Restrictions.** Containers run as a non-root user with all Linux capabilities dropped, `no-new-privileges`, and seccomp and AppArmor profiles (NFR-14). Combined stdout/stderr is truncated at 64 KB.

### 3.3.2 Temporal Pacing Constraints

**SF-05: Simulation Clock.** Business time is computed per enrollment from the learner's shift window, timezone, and workweek (default Sunday–Thursday). The server clock is authoritative; client clocks are never trusted.

**SF-06: Prohibition of Fast-Forward.** No time-skip, acceleration, or instant-completion mechanics exist in any role's UI or API.

**SF-07: After-Hours Queuing.** Messages to shift-bound agents outside the shift are queued in PostgreSQL and released only at the next shift start (FR-66).

### 3.3.3 Frontend & Editor Constraints

**SF-08: Repository Size Limits.** Single files ≤ 1 MB; repository ≤ 200 files and ≤ 10 MB per enrollment.

**SF-09: Optimistic Kanban Updates.** Drag-and-drop renders within one frame (≤ 16 ms) on the client and rolls back with a toast if the server rejects the transition.

### 3.3.4 Architectural Constraints

**SF-10: Deterministic Orchestration.** Agent coordination is implemented as a Python state machine with direct LLM tool calling. Multi-agent frameworks are excluded. LLM output never directly mutates state.

**SF-11: Provider Abstraction.** All LLM access goes through a single adapter interface. Model identifiers and provider priority are configuration values.

## 3.4 Non-Functional Requirements

NFRs are categorized by ISO/IEC 25010. Each states a measurable acceptance criterion.

### 3.4.1 Performance Efficiency

**NFR-01: Page Load Performance**
Public and dashboard pages shall achieve Largest Contentful Paint ≤ 2.5 s, Interaction to Next Paint ≤ 200 ms, and Cumulative Layout Shift ≤ 0.1 at the 75th percentile, measured with Lighthouse (desktop profile, 10 Mbps). The workspace route (lazy-loaded Monaco) shall achieve LCP ≤ 3.5 s.

**NFR-02: Real-Time Messaging Latency**
At 200 concurrent WebSocket connections, server-side message broadcast latency shall be ≤ 100 ms at p95. End-to-end delivery shall be ≤ 300 ms at p95 for clients in the hosting region.

**NFR-03: AI Response Time**
For conversational turns, the first streamed token shall arrive ≤ 1.5 s after dispatch at p90. Complete structured tool-call responses shall finish ≤ 5 s at p90. Intentional delays (FR-45), queued after-hours messages (FR-66), and provider outages are excluded.

**NFR-04: Sandbox Turnaround**
At the capacity target (NFR-05), test-run queue wait shall be ≤ 10 s at p95 and the full Run Tests round trip ≤ 25 s at p95.

**NFR-05: Capacity**
On the reference host (HW-02), the system shall support 100 concurrently active learners, 200 WebSocket connections, and 10 parallel sandbox containers while meeting NFR-01 – NFR-04, verified by a load test.

### 3.4.2 Reliability & Availability

**NFR-06: Availability**
Core services (frontend, API, worker, database) shall achieve ≥ 99.0% monthly availability during the evaluation period, excluding announced maintenance and third-party LLM outages, measured by an external health-check monitor at 1-minute intervals.

**NFR-07: LLM Failure Degradation**
On HTTP 429/5xx or timeout from an LLM provider, the system shall retry with exponential backoff (1 s, 2 s, 4 s, ±20% jitter, honoring `Retry-After`), up to 3 attempts. It shall then fail over to the secondary provider. If both fail, it shall post an in-character status message. No unhandled error is ever shown to the user.

**NFR-08: Scheduler Durability**
Across worker or host restarts, zero scheduled jobs shall be lost. Overdue jobs shall execute within 60 s of worker startup, and re-execution of a job shall have no duplicate effects (idempotency).

**NFR-09: Sandbox Fault Isolation**
Under a fault-injection suite (infinite loop, fork bomb, memory bomb, disk fill, output flood), every faulty run shall terminate within its limits with the correct status, the host shall remain healthy, and the p95 run time of concurrent normal runs shall degrade by less than 10%.

**NFR-10: Backup & Recovery**
The database shall be backed up automatically at least daily with 7-day retention (RPO ≤ 24 h). Full service restoration shall be achievable within 4 hours (RTO ≤ 4 h), verified by at least one restore drill before final evaluation.

### 3.4.3 Security

**NFR-11: Encryption in Transit and at Rest**
All external traffic shall use TLS 1.2+ (1.3 preferred) with HSTS. Database volumes and object storage shall use storage-level AES-256 encryption provided by the host or provider.

**NFR-12: Password Storage**
Passwords shall be hashed with Argon2id (minimum 19 MiB memory, 2 iterations, parallelism 1) or bcrypt (cost ≥ 12). Passwords and tokens shall never be logged.

**NFR-13: Token and Session Security**
Access JWTs shall expire within 15 minutes and be signed with HS256 (secret ≥ 256 bits) or RS256 (key ≥ 2048 bits). Refresh tokens shall expire within 7 days, rotate on every use, and revoke the whole token family on reuse. Tokens are stored in `HttpOnly; Secure; SameSite=Lax` cookies. State-changing requests require a CSRF token.

**NFR-14: Sandbox Hardening**
Sandbox containers shall run non-root with all capabilities dropped, `no-new-privileges`, and the Docker default seccomp profile extended to deny `ptrace`, `mount`, `reboot`, `kexec_load`, and raw socket creation, plus an AppArmor profile. Verified by an automated escape-attempt test suite.

**NFR-15: Input Validation and Output Encoding**
All API inputs shall be validated by Pydantic schemas. All database access shall use parameterized queries via the ORM. All user- and LLM-generated content rendered in the UI shall be sanitized (no raw HTML execution). Verified by OWASP ASVS Level 1 checks.

**NFR-16: AI Behavioural Safety**
Before each release, each agent shall be evaluated against a fixed set of at least 50 adversarial prompts (off-domain questions, solution-extraction attempts, prompt injection) with these thresholds: ≥ 90% correct redirections for off-domain questions; 0 Mentor responses passing the validator while containing a solution; 0 unauthorized state changes.

**NFR-17: Rate Limiting**
The API shall limit each authenticated user to 100 requests/minute and each IP to 20 login attempts/minute, returning HTTP 429 with `Retry-After`.

**NFR-18: Privacy and Right to Erasure**
The system shall follow the Egyptian Personal Data Protection Law No. 151/2020 and GDPR principles. On a deletion request, all PII, code snapshots, chat logs, and portfolio data shall be purged from active storage within 48 hours and from backups within 30 days through rotation. Issued certificates (Tier-2) retain only the certificate ID and a "Revoked – holder record removed" status.

**NFR-19: Data Integrity and Auditability**
PR snapshots, merges, review records, metric inputs, quiz first attempts, and audit logs shall be append-only at the service layer. Audit logs shall be retained for 1 year.

**NFR-20: LLM Cost Governance**
Each learner shall have a configurable daily token budget (default 200,000 tokens). When the budget is exhausted, shift-bound agents respond with an in-character "out of office" message until the next business day, while a reserved Mentor allowance (default 20% of the budget) stays available. Aggregate usage shall stay within the configured provider quotas.

### 3.4.4 Usability & Accessibility

**NFR-21: Accessibility**
Core flows (authentication, catalog, onboarding, Kanban, chat, editor, knowledge checks, portfolio) shall conform to WCAG 2.1 AA, verified by 0 critical or serious axe-core violations and a manual keyboard checklist. Kanban moves shall be keyboard-operable (keyboard drag plus a "Move to…" menu), and BPMN diagrams shall have text alternatives.

**NFR-22: Error Messaging**
Every defined API error code shall map to an error-catalog entry stating the cause and a corrective action (100% catalog coverage). Hidden-test failures shall be described only by test name and category.

**NFR-23: Learnability**
In a usability test with at least 5 first-time participants, at least 80% shall complete onboarding and open their first ticket's code within 30 minutes without assistance.

### 3.4.5 Maintainability

**NFR-24: Layered Architectural Modularity**
The backend shall be organized into `api/` (REST and WebSocket routes), `services/` (application services, state machine, scheduler), `domain/` (pure entities, value objects and domain events, with no persistence or framework imports), `repositories/` (repository and Unit-of-Work interfaces), `infrastructure/` (SQLAlchemy ORM tables in `infrastructure/orm/`, repository implementations, and adapters for storage, sandbox, messaging and email), `agents/` (provider adapter, tool definitions, context builder), `prompts/` (versioned persona prompts), `schemas/` (Pydantic DTOs and tool schemas), and `workers/` (job and sandbox workers). Changing the LLM provider or a prompt shall require no changes in `api/`, `domain/` or `infrastructure/orm/`.

**NFR-25: Automated Test Coverage**
Backend line coverage shall be ≥ 80% across `services/` and `api/`, measured with pytest-cov, with LLM and sandbox calls mocked. A critical-path end-to-end suite shall cover registration → onboarding → ticket → PR → review → QA → merge → knowledge check.

**NFR-26: Observability**
All services shall emit structured JSON logs with a correlation ID per request and per WebSocket message. Every LLM call shall log provider, model, token counts, latency, and outcome. Every sandbox run shall log status, duration, and peak memory. A `/health` endpoint shall report dependency status.

### 3.4.6 Portability & Compatibility

**NFR-27: Browser Compatibility**
The core end-to-end suite shall pass on the latest two stable versions of Chrome, Firefox, Safari, and Edge. Workspace views require a 1280×720 minimum viewport, and public portfolio pages shall render responsively down to 360 px width.

**NFR-28: Containerized Deployment**
The system (reverse proxy, frontend, API, worker, PostgreSQL, Redis, sandbox runner and images) shall be deployable with a single `docker compose up` command, configured entirely through environment variables, on any Linux host meeting HW-02.

**NFR-29: Localization Readiness**
Version 1 is English-only. All content shall be stored in UTF-8, and UI strings shall be externalized to allow future localization (e.g., Arabic, RTL).

---

# Appendix A: Kanban State Transition Table

| #   | From                | To          | Trigger                                                           | Actor                        | Guard conditions                                                                                           |
| --- | ------------------- | ----------- | ----------------------------------------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------- |
| T1  | Backlog             | To Do       | Sprint planning, or alternative-work assignment (FR-25)           | SM agent (system)            | Item is planned for the current sprint, or is a Buffer task or unblocked Backlog item selected under FR-25 |
| T2  | To Do               | In Progress | Learner pulls ticket                                              | Learner                      | Assigned to learner; WIP < limit; not Blocked                                                              |
| T3  | In Progress         | To Do       | Learner un-pulls                                                  | Learner                      | No open PR                                                                                                 |
| T4  | In Progress         | Code Review | PR submitted                                                      | System                       | Latest visible run passed (FR-43)                                                                          |
| T5  | Code Review         | In Progress | Gate fails / changes requested / PR withdrawn / Needs Update      | System / Tech Lead / Learner | FR-44, FR-46, FR-49                                                                                        |
| T6  | Code Review         | In QA       | Approval                                                          | System                       | Gate passed; verdict Approve                                                                               |
| T7  | In QA               | Done        | Hidden suite passes                                               | System                       | Snapshot merged into `main`                                                                                |
| T8  | In QA               | In Progress | Hidden suite fails, or Needs Update after `main` advances (FR-49) | System                       | Linked Bug ticket created (hidden suite fails only)                                                        |
| F1  | Blocked flag: set   | –           | Learner or event                                                  | Learner / System             | Ticket in To Do or In Progress; reason ≥ 10 chars                                                          |
| F2  | Blocked flag: clear | –           | Learner or blocking ticket Done                                   | Learner / System             | –                                                                                                          |
| P1  | Any peer transition | –           | Scheduler                                                         | System                       | Authored duration elapsed in business time                                                                 |

All other transitions shall be rejected.

```mermaid
stateDiagram-v2
    [*] --> Backlog
    Backlog --> ToDo: T1 Sprint planning / FR-25 assignment (SM)
    ToDo --> InProgress: T2 Learner pulls
    InProgress --> ToDo: T3 Learner un-pulls
    InProgress --> CodeReview: T4 PR submitted
    CodeReview --> InProgress: T5 Gate fail / changes requested
    CodeReview --> InQA: T6 Approved
    InQA --> Done: T7 Hidden suite pass + merge
    InQA --> InProgress: T8 Hidden suite fail + Bug ticket / Needs Update
    Done --> [*]
    note right of InProgress
        Blocked is a flag (F1/F2) on
        To Do or In Progress tickets,
        not a column
    end note
```

---

# Appendix B: Performance Metric Definitions

All metrics are computed per enrollment, on a 0–100 scale, from recorded system events only. Business-time measurements exclude paused periods.

| ID   | Metric                 | Formula                                                                                                                                                                                                         | Priority |
| ---- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| MT-1 | **First-Pass QA Rate** | (PRs passing the hidden suite on their first QA run ÷ PRs reaching QA) × 100                                                                                                                                    | M        |
| MT-2 | **Review Efficiency**  | max(0, 100 − 25 × (average review rounds per merged PR − 1)), with rounds counted per FR-47(a) and (f): gate failures excluded, gate-only resubmissions included, rebase-only resubmissions (FR-47(i)) excluded | M        |
| MT-3 | **Gate Pass Rate**     | (PR revisions passing the deterministic gate on submission ÷ total PR revisions submitted) × 100                                                                                                                | M        |
| MT-4 | **On-Time Delivery**   | (learner tickets reaching Done by their soft deadline ÷ learner tickets reaching Done) × 100                                                                                                                    | M        |
| MT-5 | **Agile Adaptability** | Mean over events of: 0.25·Ack + 0.25·Action + 0.35·Resolve + 0.15·Comms (below)                                                                                                                                 | M        |
| MT-6 | **Knowledge Score**    | Mean of first-attempt knowledge-check percentages across completed sprints                                                                                                                                      | M        |
| MT-7 | **Participation**      | (standup prompts answered ÷ standup prompts issued) × 100                                                                                                                                                       | S        |

**MT-5 components (per event):**

- **Ack (acknowledgement):** business time from the event announcement to the learner's first related action (opening the incident ticket, replying in the incident thread, or setting a Blocked flag). 100 if ≤ 1 business hour, decreasing linearly to 0 at 8 business hours.
- **Action (expected response):** 100 if the learner performed the event's authored expected action (e.g., flagging the dependent ticket Blocked for a Dependency Delay; pulling the incident ticket for an Outage), otherwise 0.
- **Resolve (resolution time):** business time from the announcement until the incident ticket reaches Done. 100 if ≤ the authored target, decreasing linearly to 0 at 3 × the target.
- **Comms (communication):** 100 if the learner posted at least one message in the incident's channel or thread before resolution, otherwise 0.
  The portfolio displays MT-1 – MT-6 (and MT-7 when enabled) with a published description of each formula. Mentor usage and paste telemetry (FR-88, Could) are not part of any score.

---

# Appendix C: Traceability Matrix (v1.0 → v1.1)

| v1.0   | Title                                      | v1.1                                 |
| ------ | ------------------------------------------ | ------------------------------------ |
| FR-01  | User Account Registration                  | FR-01, FR-02                         |
| FR-02  | OAuth 2.0 Social Sign-In                   | FR-07 [S], FR-08 [C]                 |
| FR-03  | User Session Persistence                   | FR-03, FR-04                         |
| FR-04  | Password Reset Workflow                    | FR-06                                |
| FR-05  | Learner Profile Management                 | FR-10                                |
| FR-06  | Simulation Catalog Browsing                | FR-12                                |
| FR-07  | Track Selection & Workspace Initialization | FR-13, FR-14                         |
| FR-08  | Project Genesis Stepper                    | FR-16                                |
| FR-09  | Onboarding Completion Verification         | FR-17                                |
| FR-10  | 7-Stage Kanban Display                     | FR-20 (6 columns + flag)             |
| FR-11  | Drag-and-Drop State Transitions            | FR-22, Appendix A                    |
| FR-12  | Task Detail & AC Inspection                | FR-27                                |
| FR-13  | Dependency Blocked State                   | FR-24                                |
| FR-14  | Autonomous Teammate Card Movement          | FR-26                                |
| FR-15  | Sprint Cadence & Transition                | FR-30                                |
| FR-16  | Integrated Monaco Editor                   | FR-34                                |
| FR-17  | Starter Code Hydration                     | FR-13, FR-36                         |
| FR-18  | In-Editor Code Testing                     | FR-39                                |
| FR-19  | Hidden Automated Test Evaluation           | FR-48                                |
| FR-20  | Terminal & Test Output Console             | FR-41                                |
| FR-21  | Task Submission for Review & QA            | FR-43 – FR-48                        |
| FR-22  | Multi-Channel WebSocket Chat               | FR-51                                |
| FR-23  | Role-Bounded Personas                      | FR-53, §2.1.2                        |
| FR-24  | Structured Context Injection               | FR-56                                |
| FR-25  | Departmental Redirection                   | FR-57                                |
| FR-26  | Business Hours Enforcement                 | FR-64 – FR-66                        |
| FR-27  | Realistic PR Review Delay                  | FR-45 (business-time delay)          |
| FR-28  | Peer Developer Chat Activity               | FR-61                                |
| FR-29  | Unscripted Disruption Triggering           | FR-71, FR-72 (renamed: pre-authored) |
| FR-30  | Real-Time Incident Notification            | FR-75                                |
| FR-31  | Adaptability Metric Computation            | FR-77, Appendix B MT-5               |
| FR-32  | Incident Resolution Verification           | FR-76                                |
| FR-33  | Knowledge Check Delivery                   | FR-78                                |
| FR-34  | Untimed Question Interface                 | FR-79                                |
| FR-35  | Immediate Feedback                         | FR-80                                |
| FR-36  | Learning Log                               | FR-81                                |
| FR-37  | Automated Portfolio Aggregation            | FR-83                                |
| FR-38  | Public Portfolio URL                       | FR-84, FR-85                         |
| FR-39  | Public Artifact Inspection                 | FR-86                                |
| FR-40  | In-Person Exam Scheduling                  | FR-89, FR-90 [C]                     |
| FR-41  | One-Time Exam Code Issuance                | FR-91 [C]                            |
| FR-42  | Certificate Verification                   | FR-96, FR-97 [C]                     |
| FR-43  | Administrative Metrics Dashboard           | FR-99 [S]                            |
| FR-44  | User Account Lifecycle                     | FR-100                               |
| FR-45  | Simulation Track Management                | FR-101 (versioned)                   |
| FR-46  | Center Access Code Validation              | FR-92 [C]                            |
| NFR-01 | Page Load                                  | NFR-01 (LCP/INP/CLS)                 |
| NFR-02 | Chat Latency                               | NFR-02                               |
| NFR-03 | AI First-Token                             | NFR-03                               |
| NFR-04 | Uptime                                     | NFR-06                               |
| NFR-05 | LLM Rate-Limit Degradation                 | NFR-07                               |
| NFR-06 | Sandbox Fault Isolation                    | NFR-09, SF-01 – SF-04                |
| NFR-07 | Encryption                                 | NFR-11, NFR-12                       |
| NFR-08 | Token Integrity                            | NFR-13                               |
| NFR-09 | Seccomp & Kernel Hardening                 | NFR-14                               |
| NFR-10 | Privacy & Erasure                          | NFR-18                               |
| NFR-11 | WCAG 2.1 AA                                | NFR-21                               |
| NFR-12 | Error Messaging                            | NFR-22                               |
| NFR-13 | Layered Modularity                         | NFR-24                               |
| NFR-14 | Test Coverage                              | NFR-25                               |
| NFR-15 | Cross-Browser                              | NFR-27                               |
| NFR-16 | Containerized Deployment                   | NFR-28                               |

**New in v1.1:** FR-05, FR-09, FR-11, FR-15, FR-18, FR-19, FR-21, FR-23, FR-25, FR-28, FR-29, FR-31 – FR-33, FR-35, FR-37, FR-38, FR-40, FR-42, FR-44, FR-46, FR-47, FR-49, FR-50, FR-52, FR-54, FR-55, FR-58 – FR-60, FR-62, FR-63, FR-67 – FR-70, FR-73, FR-74, FR-82, FR-85, FR-87, FR-88, FR-92 – FR-95, FR-97, FR-98, FR-102 – FR-106; NFR-04, NFR-05, NFR-08, NFR-10, NFR-12, NFR-15 – NFR-17, NFR-19, NFR-20, NFR-23, NFR-26, NFR-29; SF-04 (PID/output/privileges), SF-08 (repository limits), SF-10, SF-11.

---

# Appendix D: Audit Resolution Log

| Finding                               | Resolution in v1.1                                                                                                                                                                                          |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-1 Name conflict                     | "WorkSim" used throughout (ADR-001).                                                                                                                                                                        |
| D-2 Missing §3.2.1                    | Completed: UI-01 – UI-69 textual requirements and SCR-01 – SCR-16 screen inventory (§3.2.1).                                                                                                                |
| D-3 Abstract length                   | Revised 150–200-word abstract in Appendix E.                                                                                                                                                                |
| D-4 MoSCoW not prioritizing           | Re-tiered: 77 M / 14 S / 15 C (v1.0: 44 M / 2 S / 0 C); Tier-2 = Could (ADR-007).                                                                                                                           |
| D-5 TOC / title mismatches            | TOC rebuilt; module titles unified.                                                                                                                                                                         |
| D-6 Unsupported <300 ms claims        | Removed from §2.1.4 / §2.4 / §3.2.3; replaced by NFR-03.                                                                                                                                                    |
| D-7 Mermaid cannot render BPMN        | BPMN as pre-rendered SVG with text alternative (FR-16, ADR-015).                                                                                                                                            |
| D-8 Pinned Gemini versions            | Provider adapter; model IDs in config (§2.1.4, SF-11).                                                                                                                                                      |
| F-1 No version-control model          | Snapshot versioning (§2.1.5, FR-36 – FR-38, FR-43, FR-50).                                                                                                                                                  |
| F-2 Non-cumulative codebase           | Single repository per enrollment; `main` sync and event patches (FR-42, FR-49, FR-74).                                                                                                                      |
| F-3 Missing Kanban loops              | Appendix A; 6 columns + Blocked flag (FR-20 – FR-24).                                                                                                                                                       |
| F-4 Timebox vs progress gating        | Progress-gated sprints with soft deadlines (FR-28, FR-30).                                                                                                                                                  |
| F-5 Learner availability              | Configurable shift window (FR-19, FR-64 – FR-66).                                                                                                                                                           |
| F-6 Inactivity                        | Auto-pause (FR-69); planned leave (FR-70, C).                                                                                                                                                               |
| F-7 Non-deterministic approval        | Deterministic gate, severity comments, round cap (FR-44 – FR-47). Rev. b: FR-47 convergence rules (later-round scope rule, deterministic "addressed" check, gate-only resubmissions) guarantee termination. |
| F-8 Message routing                   | `@mention` and default-owner routing (FR-55); tool enforcement (FR-58).                                                                                                                                     |
| F-9 Track interaction                 | Complementary peer track (FR-13, §2.1.2).                                                                                                                                                                   |
| F-10 Frontend execution               | Docker runner with pre-built track images (FR-35, §2.4.4, ADR-006).                                                                                                                                         |
| F-11 Mock outage vs isolation         | In-sandbox stubs (FR-73).                                                                                                                                                                                   |
| NFR-01 TTI deprecated                 | LCP/INP/CLS at p75 (NFR-01).                                                                                                                                                                                |
| NFR-02 Uncontrollable network latency | Server broadcast p95 + in-region end-to-end (NFR-02).                                                                                                                                                       |
| NFR-03 Unrealistic first-token target | p90 ≤ 1.5 s with exclusions (NFR-03).                                                                                                                                                                       |
| NFR-04 99.5% uptime                   | 99.0% core services, external monitor (NFR-06).                                                                                                                                                             |
| NFR-05 No failover                    | Jitter, Retry-After, provider failover (NFR-07).                                                                                                                                                            |
| NFR-06 "Zero impact" untestable       | Fault-injection acceptance test (NFR-09); PID/output limits (SF-01, SF-04).                                                                                                                                 |
| NFR-07 Password hashing missing       | Argon2id/bcrypt (NFR-12); TLS 1.2+ (NFR-11).                                                                                                                                                                |
| NFR-08 JWT errors / no CSRF           | Corrected algorithms, rotation, CSRF (NFR-13).                                                                                                                                                              |
| NFR-09 Runner mismatch                | Hardening defined for the Docker runner (NFR-14).                                                                                                                                                           |
| NFR-10 Privacy law                    | Egypt PDPL 151/2020; backup purge; certificate handling (NFR-18).                                                                                                                                           |
| NFR-11 AA scope                       | Core flows, axe-core + keyboard checklist (NFR-21).                                                                                                                                                         |
| NFR-12 Hidden-test leakage            | Error catalog; name/category-only disclosure (NFR-22).                                                                                                                                                      |
| NFR-13 Missing tiers                  | `agents/`, `schemas/`, `workers/` added (NFR-24).                                                                                                                                                           |
| NFR-14 Coverage scope                 | Mocks + E2E critical path (NFR-25).                                                                                                                                                                         |
| NFR-15 "Identical fidelity"           | E2E suite on latest two versions (NFR-27).                                                                                                                                                                  |
| NFR-16 Sandbox not in compose         | Runner and images included (NFR-28).                                                                                                                                                                        |
| Missing NFR categories                | Capacity (NFR-05), scheduler (NFR-08), backup (NFR-10), AI safety (NFR-16), rate limits (NFR-17), integrity (NFR-19), cost (NFR-20), learnability (NFR-23), observability (NFR-26), localization (NFR-29).  |

---

# Appendix E: Revised Abstract (for Final Merged Document)

Fresh software graduates face an "experience paradox": entry-level roles demand practical workplace experience that traditional internships, limited by capacity and geography, cannot supply at scale. Resumes and static repositories also fail to show how candidates collaborate, respond to feedback, or handle unexpected problems. WorkSim is a browser-based simulation platform that gives learners realistic engineering experience inside an AI-powered agile squad. After reviewing how a project originated, from business process models to a prioritized backlog, the learner joins a Frontend or Backend track. They pull tickets on a Kanban board, write and test code in an embedded editor, and submit pull requests that pass automated review gates and hidden QA tests in isolated containers. Role-bounded AI agents act as Project Manager, Product Owner, Scrum Master, Tech Lead, peer developers, QA, and a Socratic mentor, working within the learner's chosen shift with realistic task durations, while pre-authored disruptions such as service outages and scope changes test adaptability. Sprint knowledge checks reinforce concepts, and all work feeds an immutable public portfolio with deterministic performance metrics, giving recruiters verifiable evidence of job readiness.

_(≈ 180 words)_
