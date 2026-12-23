# WorkSim — SDD §1: High-Level System Architecture (Block Diagram)
 
> **Milestone:** Week 7 — Preliminary Design · **Deliverable 1 of 4** · **Status:** Complete (rev. 3, 2026-11-12: arrow directions and labels validated against the caller convention and the Action [Protocol] format; rev. 3.1, 2026-11-15: traceability for FR-36 moved from S3 to PostgreSQL per ADR-024, diagram unchanged; rev. 3.2, 2026-11-15: Background Worker connections highlighted in blue)
> **Baseline:** `WorkSim_SRS_v1.1.md` (rev. c) · `ARCHITECTURE.md` (ADR-001 – ADR-022; ADR-024 for rev. 3.1)
 
## 1. Diagram
 
```mermaid
flowchart LR
    %% ===================== ACTORS =====================
    subgraph USERS["Stakeholders"]
        direction TB
        U1["Learner<br/>Desktop browser"]
        U2["Recruiter<br/>Public visitor"]
        U3["Administrator<br/>Platform operator"]
        U4["Center Proctor<br/>Exam supervisor (optional)"]
    end
 
    %% ===================== SYSTEM BOUNDARY =====================
    subgraph PLATFORM["WorkSim Platform · docker-compose deployment"]
        direction LR
 
        PROXY["Reverse Proxy<br/>Caddy / Nginx · TLS termination & routing"]
 
        subgraph APPS["Application Layer"]
            direction TB
            WEB["Next.js Web Application<br/>React · TypeScript · UI & SSR pages"]
            API["FastAPI Application Server<br/>Python 3.11 · REST API & WebSocket Gateway"]
            WORKER["Background Worker<br/>Python asyncio · Job scheduler & sandbox dispatch"]
            ORCH["Agent Orchestrator<br/>Python state machine · LLM tool calling"]
        end
 
        subgraph DATA["Data Layer"]
            direction TB
            PG[("PostgreSQL 15<br/>System of record & job table")]
            REDIS[("Redis<br/>Cache · Rate limits · Pub/Sub")]
            S3[("S3 Object Storage<br/>Code snapshots · Files")]
        end
 
        subgraph SANDBOX["Execution Sandbox · Security Boundary"]
            direction TB
            DOCKER["Docker Engine<br/>Container runtime"]
            CTR["Ephemeral Test Container<br/>fe-node / be-python · No network"]
        end
    end
 
    %% ===================== EXTERNAL =====================
    subgraph EXT["External Services"]
        direction TB
        GEMINI["Google Gemini API<br/>Primary LLM"]
        GROQ["Groq API<br/>Failover LLM"]
        SMTP["SMTP Provider<br/>Transactional email"]
        OIDC["OAuth / OIDC Provider<br/>Google · LinkedIn sign-in"]
    end
 
    %% ===================== CONNECTIONS =====================
    %% Convention: arrow points from the initiator (caller) to the callee.
    %% Label format: Action [Protocol · Port]. Responses return on the same connection.
    USERS ==>|"Sends page, API & chat requests [HTTPS / WSS · 443]"| PROXY
    PROXY -->|"Forwards page & asset requests [HTTP]"| WEB
    PROXY -->|"Forwards API calls & WebSocket upgrades [HTTP / WS]"| API
    WEB -->|"Fetches data for server-rendered pages [HTTP / JSON]"| API
 
    API -->|"Invokes live chat agent turns [In-process call]"| ORCH
    WORKER -->|"Invokes scheduled agent turns [In-process call]"| ORCH
 
    API -->|"Reads/writes domain state & enqueues jobs [SQL · TCP 5432]"| PG
    API -->|"Caches chat & presence, checks rate limits [RESP · TCP 6379]"| REDIS
    API -->|"Stores snapshots, avatars & exports [HTTPS · S3 API]"| S3
    API -.->|"Subscribes to domain events [Redis Pub/Sub · TCP 6379]"| REDIS
    ORCH -->|"Reads agent context & Decision Log [SQL · TCP 5432]"| PG
    WORKER -->|"Polls due jobs & writes results [SQL · TCP 5432]"| PG
    WORKER -->|"Reads snapshot code for test runs [HTTPS · S3 API]"| S3
    WORKER -.->|"Publishes domain events [Redis Pub/Sub · TCP 6379]"| REDIS
 
    WORKER -->|"Launches test runs & collects results [Docker Engine API · Unix socket]"| DOCKER
    DOCKER -->|"Creates, runs & destroys per run [OCI runtime]"| CTR
 
    ORCH ==>|"Requests completions & tool calls [HTTPS / JSON]"| GEMINI
    ORCH ==>|"Retries requests on failover [HTTPS / JSON]"| GROQ
    API ==>|"Sends transactional email [SMTP · STARTTLS 587]"| SMTP
    API ==>|"Exchanges auth code for ID token [HTTPS · OAuth 2.0 + PKCE]"| OIDC
 
    %% ===================== STYLES =====================
    classDef actor fill:#E3F2FD,stroke:#1565C0,stroke-width:1.5px,color:#0D1B2A
    classDef internal fill:#FFFFFF,stroke:#37474F,stroke-width:1.5px,color:#0D1B2A
    classDef datastore fill:#E0F7FA,stroke:#00838F,stroke-width:1.5px,color:#0D1B2A
    classDef sandboxed fill:#FFEBEE,stroke:#C62828,stroke-width:1.5px,color:#0D1B2A
    classDef external fill:#F5F5F5,stroke:#616161,stroke-width:1.5px,stroke-dasharray:6 4,color:#0D1B2A
 
    class U1,U2,U3,U4 actor
    class PROXY,WEB,API,WORKER,ORCH internal
    class PG,REDIS,S3 datastore
    class DOCKER,CTR sandboxed
    class GEMINI,GROQ,SMTP,OIDC external
 
    style USERS fill:#F8FBFF,stroke:#90A4AE,stroke-width:1px
    style PLATFORM fill:#FAFAFA,stroke:#263238,stroke-width:2px
    style APPS fill:#FFFDF5,stroke:#B0BEC5,stroke-width:1px
    style DATA fill:#F5FDFE,stroke:#B0BEC5,stroke-width:1px
    style SANDBOX fill:#FFF5F5,stroke:#C62828,stroke-width:2px,stroke-dasharray:6 4
    style EXT fill:#FAFAFA,stroke:#616161,stroke-width:1.5px,stroke-dasharray:6 4
 
linkStyle 5,11,12,13,14 stroke:#1565C0,stroke-width:2px;
```
 
### 1.1 Notation
 
| Element | Meaning |
|---|---|
| Solid-border box | Internal component built and deployed by the team |
| Cylinder | Internal data store |
| Dashed-border box | External third-party service (not operated by the team) |
| Dashed red boundary | Execution Sandbox security boundary (untrusted learner code) |
| Solid outer boundary | WorkSim platform: everything inside is deployed by one `docker compose up` |
| Arrow direction | Points from the **initiator (caller)** to the **callee**, i.e. who opens the connection or makes the call. Responses and returned data travel back on the same connection and are not drawn. |
| Solid arrow (`-->`) | Synchronous request / response |
| Dotted arrow (`-.->`) | Asynchronous messaging (Redis Pub/Sub publish or subscribe) |
| Thick arrow (`==>`) | Traffic crossing the platform boundary over the internet (TLS) |
| Arrow label | `Action [Protocol · Port]`: what is done or transmitted, then the technology that carries it |
| Blue arrow | Connection opened by the **Background Worker** (to Orchestrator, PostgreSQL, S3, Redis Pub/Sub, Docker Engine), highlighted to show the asynchronous execution path |
 
No arrow is bidirectional: every connection in the system has exactly one initiator. Requirement traceability is in §3.
 
### 1.2 Arrow Validation (rev. 3)
 
| Connection | Direction rationale |
|---|---|
| Users → Reverse Proxy | Browsers open every HTTPS request and the WSS connection. Server pushes travel back over the browser-initiated WebSocket. |
| Reverse Proxy → Next.js / FastAPI | The proxy forwards requests it receives; neither upstream service calls the proxy. |
| Next.js → FastAPI | SSR code calls the REST API; the API never calls Next.js. |
| FastAPI / Worker → Agent Orchestrator | The orchestrator is a library invoked in-process; it returns a result and never calls back. |
| FastAPI / Orchestrator / Worker → PostgreSQL, Redis, S3 | Datastores are passive servers: they answer queries but never open connections to clients. Reads and writes both go caller → store, so these arrows are one-way even though data flows back. |
| Worker → Redis (publish) **and** FastAPI → Redis (subscribe) | Both processes are Redis clients. The API opens the `SUBSCRIBE` connection and Redis delivers messages over it, so the arrow points API → Redis even though events flow Redis → API. *(Corrected in rev. 3: previously drawn Redis → API.)* |
| Worker → Docker Engine | The worker makes every Docker Engine API call (create, start, wait, logs, remove); results come back as API responses. Docker never calls the worker. *(Corrected in rev. 3: previously drawn as bidirectional.)* |
| Docker Engine → Test Container | The engine creates and controls the container; the container cannot reach anything (no network). |
| Orchestrator → Gemini / Groq | Outbound HTTPS calls; providers never call back (streaming uses the same response). |
| FastAPI → SMTP / OAuth provider | Outbound only. During OAuth sign-in the provider redirects the **browser**, which re-enters through the proxy; the server-to-server step is the API's code-for-token exchange. |
 
 
## 2. Component Walkthrough
 
### 2.1 Users
Four human user classes (SRS §2.2): **Learner** (desktop browser, ≥ 1280×720), **Recruiter** (public, no account), **Administrator**, **Center Proctor** (Could Have). AI agents are not users; they run inside the Agent Orchestrator. All traffic enters through one public endpoint on port 443.
 
### 2.2 Reverse Proxy (Caddy / Nginx)
The only public entry point. It terminates TLS 1.2+ with HSTS, serves HTTPS and WSS on port 443, routes `/api` and `/ws` to the FastAPI server and everything else to Next.js on one origin, and forwards WebSocket upgrades. The single origin keeps `SameSite=Lax` cookies and CSRF protection simple.
 
### 2.3 Next.js Web Application
One Next.js (App Router) application with role-based route groups for the 16 SRS screens:
- **Auth & account:** sign-in, registration, verification, reset, profile and shift-window settings.
- **Learner app:** dashboard, catalog, Genesis onboarding stepper (pre-rendered BPMN SVG), knowledge checks, notifications.
- **Workspace:** 4 panels + status bar. Kanban (`dnd-kit` with keyboard sensor), lazy-loaded Monaco editor + test console, squad chat, PR review view.
- **Admin console** and **Proctor portal** (Could Have).
- **Public SSR pages:** `/portfolio/[slug]` and `/verify/[certId]`, server-rendered for SEO and fast first paint. SSR fetches data from FastAPI over HTTP/JSON.
- **Real-time client:** one WSS connection per session, resync by last message ID after reconnect, optimistic Kanban moves with server rollback.
The client is never authoritative: every Kanban transition, clock value and gate result comes from the server.
 
### 2.4 FastAPI Application Server
A single Python 3.11 / Uvicorn / asyncio process, layered per NFR-24:
- **`api/` interface layer:**
  - **Security middleware:** JWT in HttpOnly cookies, refresh rotation with family revocation, CSRF, role checks on every REST endpoint and WebSocket subscription, Redis-backed rate limits, Pydantic v2 validation of every payload.
  - **REST routers:** JSON, with OpenAPI 3.1 generated automatically.
  - **WebSocket gateway:** cookie auth at handshake, origin check, channels `#general`, `#dev-team`, `#qa-testing`, `#mentor` and DMs. It subscribes to Redis Pub/Sub so events from the worker reach connected clients.
- **`services/` domain layer:** the only layer that changes state.
  - Identity & account
  - Catalog, enrollment & onboarding
  - Kanban state machine & sprints
  - Snapshot versioning (working copies, immutable revisions, `difflib` diffs, merge/sync with `main`)
  - PR, review gate & QA pipeline (FR-47 round cap)
  - Simulation clock
  - Operational events engine
  - Knowledge checks
  - Metrics & portfolio
  - Notifications
  - Administration & content
  - Certification (Could Have)
- **Outbound:** SMTP for transactional email, OAuth 2.0 + PKCE for Google (Should) and LinkedIn (Could) sign-in.
### 2.5 Agent Orchestrator
A shared library (`agents/`, `prompts/`, `schemas/`), called in-process by both the FastAPI server (live chat turns) and the worker (scheduled turns). Each agent turn runs as a strictly linear pipeline, so no LLM output can skip a check:
1. **Message router:** `@mention` goes to that agent, otherwise to the channel's default owner; at most one reply per learner message. Messages to shift-bound agents outside the shift are queued.
2. **Context builder:** active ticket + acceptance criteria, last 15 channel messages, PR diff + comments, and the Decision Log, all read from PostgreSQL (no vector DB).
3. **Persona prompt** for the role: PM, PO, SM, Tech Lead, Peer Developer, QA Automation or Technical Mentor.
4. **LLM provider adapter:** Gemini primary, Groq failover. Backoff of 1/2/4 s with jitter, honouring `Retry-After`. Streams tokens and meters tokens per learner.
5. **Output validator:** Pydantic tool schemas; one repair retry, then a safe in-character fallback.
6. **Mentor guardrail:** rejects code blocks over 3 lines and overlap with the reference solution.
7. **Tool permission enforcer:** checks every call against the agent's allow-list, the enrollment state and ticket ownership. Only approved calls reach `services/`.
### 2.6 Background Worker
A separate asyncio process from the same codebase, and the only process with Docker socket access.
- **Durable job scheduler:** polls the single PostgreSQL job table, runs jobs idempotently, and replays overdue jobs within 60 s of startup.
- **Timed jobs:** peer card progression, Tech Lead review start, queued-reply release, event triggers, deadline nudges, auto-pause.
- **Sandbox dispatch:** visible runs, review-gate runs and hidden-suite QA runs, stored as immediately-due rows in the same job table. Up to 10 containers run in parallel, and the learner's queue position is read from the table.
- **Event publishing:** run results, card moves, released replies and agent tokens go to Redis Pub/Sub for the API to push to clients. Pub/Sub is not durable; clients recover missed events through WebSocket resync.
### 2.7 Execution Sandbox (security boundary)
Docker Engine, reached over a local Unix socket by the worker only. Each run is an ephemeral container from the `fe-node` or `be-python` image, with the snapshot and test suite mounted read-only. Limits:
- no network
- 15 s CPU / 20 s wall clock
- 256 MB RAM, 64 PIDs
- read-only root filesystem, 10 MB `/tmp`
- non-root, all capabilities dropped, seccomp + AppArmor
- 64 KB output cap
Mock third-party services for operational events run inside the container. Results come back as per-test JSON, terminal status, truncated stdout/stderr, duration and peak memory.
 
### 2.8 Data Layer
- **PostgreSQL 15:** the system of record, multi-tenant by `user_id` / `enrollment_id`. It holds the job table, draft working copies (one row per modified file, ADR-024) and the append-only records (PR revisions, reviews, quiz first attempts, metric inputs, audit log). Backed up daily (RPO ≤ 24 h).
- **Redis:** transient data only (chat buffer, presence, rate-limit counters, execution locks) plus Pub/Sub fan-out. Losing Redis loses no durable state.
- **S3-compatible object storage:** immutable snapshot blobs (PR revisions and `main` revisions), avatars, data exports.
### 2.9 External Services
Google Gemini API (primary LLM), Groq API (failover LLM), SMTP provider, and OAuth/OIDC providers. All calls go outbound over TLS; no external service calls into the platform except the OAuth redirect back to the browser.
 
### 2.10 Cross-cutting: Observability
Every service writes structured JSON logs with a correlation ID per request and per WebSocket message. Each LLM call logs provider, model, tokens, latency and outcome; each sandbox run logs status, duration and peak memory. `/health` reports dependency status, and these signals feed the admin dashboard.
 
## 3. Requirement Traceability
 
| Component | SRS requirements | ADRs |
|---|---|---|
| Users | §2.2, A-2, C-2 | ADR-007 |
| Reverse Proxy | CI-01, CI-02, CI-05, NFR-11, NFR-13, NFR-28 | ADR-022 |
| Next.js Web Application | FR-16 – FR-22, FR-34, FR-37, FR-62, FR-63, FR-86; UI-01 – UI-69; SCR-01 – SCR-16; SF-09; NFR-01, NFR-21, NFR-27, NFR-29 | ADR-002, ADR-015 |
| FastAPI Application Server: `api/` | FR-09, FR-51, FR-52; CI-02, CI-03; NFR-13, NFR-15, NFR-17, NFR-22, NFR-24 | ADR-020 (subscriber) |
| FastAPI Application Server: `services/` | FR-01 – FR-50, FR-64 – FR-67, FR-69 – FR-106; SF-05 – SF-08; NFR-18, NFR-19 | ADR-002 – ADR-005, ADR-008, ADR-009, ADR-013, ADR-014, ADR-018, ADR-019 |
| Agent Orchestrator | FR-53 – FR-61, FR-65, FR-66; SF-10, SF-11; NFR-03, NFR-07, NFR-16, NFR-20; SI-01, SI-02 | ADR-010, ADR-011, ADR-016, ADR-017 |
| Background Worker | FR-26, FR-28, FR-39, FR-40, FR-44, FR-45, FR-48, FR-66, FR-68, FR-69, FR-72; NFR-04, NFR-05, NFR-08 | ADR-012, ADR-020 (publisher), ADR-021 |
| Execution Sandbox | FR-35, FR-39, FR-41, FR-73; SF-01 – SF-04; SI-03; NFR-09, NFR-14; HW-02 | ADR-006 |
| PostgreSQL | SI-04; FR-36, FR-37, FR-38, FR-50, FR-68; NFR-08, NFR-10, NFR-19 | ADR-012, ADR-021, ADR-024 |
| Redis | SI-05; FR-40, FR-63; NFR-02, NFR-17 | ADR-020 |
| S3 Object Storage | SI-06; FR-10, FR-11, FR-43 | ADR-005, ADR-024 |
| Gemini / Groq APIs | SI-01, SI-02; DEP-1; NFR-07 | ADR-016 |
| SMTP Provider | SI-07, CI-04; FR-02, FR-05, FR-06, FR-106 | — |
| OAuth / OIDC Provider | SI-08; FR-07 [S], FR-08 [C] | — |
| Observability (cross-cutting) | NFR-26, FR-99 | — |
 
## 4. Key Interaction Paths
 
| Path | Flow |
|---|---|
| Chat turn | Browser → Proxy (WSS) → FastAPI WebSocket gateway → Agent Orchestrator (router → context → LLM → validator → guardrail → tool enforcer) → `services/` → PostgreSQL; tokens stream back over WSS |
| Run Tests | Browser → Proxy → FastAPI (REST) → job row in PostgreSQL → Worker → Docker Engine → test container → results stored in PostgreSQL → Redis Pub/Sub → FastAPI → WSS push |
| PR → Merge | Submit (REST) → snapshot + diff → gate run (Worker) → scheduled review job → Tech Lead turn (Orchestrator) → verdict enforced by `services/` (FR-47) → hidden-suite run (Worker) → merge to `main` or Bug ticket |
| Timed actions | `services/` inserts job rows → Worker scheduler → `services/` / Orchestrator → Redis Pub/Sub → FastAPI → WSS push |
| Public portfolio | Recruiter → Proxy → Next.js SSR → FastAPI (REST, read-only) → PostgreSQL |
 
## 5. Decisions Taken in This Design (approved 2026-11-12)
 
| ADR | Decision | Rationale | SRS impact (rev. c) |
|---|---|---|---|
| ADR-020 | **Worker → API event fan-out via Redis Pub/Sub.** The worker publishes domain events; every API process subscribes and pushes them to connected WebSocket clients. | The worker has no WebSocket connections, and Redis is already in the stack. Durable state stays in PostgreSQL; missed messages are recovered by FR-63 resync. | §2.4, §2.4.5, SI-05 |
| ADR-021 | **Sandbox run requests are rows in the unified PostgreSQL job table** (due immediately), not a separate queue. | One durable mechanism (extends ADR-012); FR-40 queue position becomes an ordered query; runs survive worker restarts. | §2.1.3, §2.4, FR-68 |
| ADR-022 | **TLS-terminating reverse proxy (Caddy or Nginx) in docker-compose.** | Enforces CI-01/CI-02 with HSTS; one origin for `/api`, `/ws` and Next.js keeps `SameSite=Lax` cookies and CSRF simple. | §2.4, CI-05 (new), NFR-28 |