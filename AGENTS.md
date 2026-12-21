# CLAUDE.md — WorkSim Implementation Rules

> **Who reads this:** every AI coding agent in this repository (Claude Code, Cursor, Antigravity, Codex, …).
> `AGENTS.md` is an exact copy of this file (`make sync-agent-docs`; CI job `agent-docs` fails if they differ). `frontend/AGENTS.md` is a different file: Next.js writes it (DI-12). Never copy one onto the other.
> **Source of truth order** (higher wins): your **task prompt** (scope and acceptance) → this file (rules) → `docs/spec/WorkSim_SRS_v1.1.md` (requirements) → `docs/project/ARCHITECTURE.md` (ADR-001 – ADR-034) and `docs/adr/ADR-*` (ADR-035 onwards) → `docs/spec/SDD_*` (design, CD-28 route catalogue) → `docs/spec/UI_FRONTEND_PLAN.md` (UI lane) → `DESIGN.md` / `PRODUCT.md`.
> If two sources disagree, **stop and report it** in report §9 instead of guessing.
> **Revision log** (newest first): 2026-12-21 — full version for H-03 (replaces the interim H-01b copy); parallel UI pairs DI-13 – DI-16; FU-028 option (a).

---

## 0. What WorkSim is (60-second version)

WorkSim is an AI-powered virtual work experience and technical assessment platform (AASTMT graduation project). A learner enrolls in a simulated software project, works Kanban tickets in a browser workspace (Monaco editor, sandboxed test runs, pull requests) with a squad of seven AI agents (PM, PO, Scrum Master, Tech Lead, Peer Developer, QA Automation, Technical Mentor), goes through automated review and QA, and leaves with a public portfolio of system-recorded evidence.

- **Current milestone:** UI lane (`frontend/`, Next.js) against a **mock API** (`NEXT_PUBLIC_API_MODE=mock`, in-browser `SimEngine`). The backend (Platform lane) starts at Platform Phase 0.
- **Style:** one FastAPI app (`api`) + one asyncio `worker`, Clean Architecture (ADR-031), 13 application services in a downward-only DAG L0 – L5 (ADR-032), global lock order (ADR-033), deterministic state machine with direct LLM tool calling (no multi-agent framework).
- **Data:** PostgreSQL 16 (82 tables, `docs/spec/SDD_04a_schema.sql`), Redis (rate limits, presence, Pub/Sub fan-out, ADR-020), S3-compatible object store (snapshots; local choice = ADR-035, not decided yet).
- **Sandbox:** isolated Docker runner with pre-built images (ADR-006): 256 MB, 64 PIDs, read-only rootfs, no network, 20 s wall clock.
- **Run the UI:** `cd frontend && pnpm install --frozen-lockfile && pnpm dev`. Full check: `make fe-verify` (= `cd frontend && pnpm verify`).

---

## 1. Hard rules (breaking any of these fails review)

1. **Stay inside your scope fence.** Only create or edit the files your task prompt lists or clearly implies. In the UI lane the fence comes from the pair table (`docs/impl/KICKOFF_PLAN.md` §3). If you need any other file, **stop** and write it in report §9; do not edit it.
2. **Never push to `main` or `dev`.** Work only on the branch your task names. Never force-push a branch someone else pulled. Never rewrite pushed shared history.
3. **Never edit protected files** (propose changes in report §9 instead). The list is `.github/protected-paths.txt`; it includes `CLAUDE.md`, `AGENTS.md`, `frontend/CLAUDE.md`, `PRODUCT.md`, `DESIGN.md`, `docs/project/`, `docs/spec/`, `docs/adr/`, `docs/templates/`, `docs/diagrams/`, `docs/impl/progress_implementation.md`, `docs/impl/tasks/`, `docs/impl/*.md`, `frontend/src/styles/tokens.css`, `.github/` guard files, `.claude/`, `.mcp.json`, `skills-lock.json`, `.cursor/`. CI job `protected-docs` fails any non-`docs/*` branch that touches them. Your own `docs/impl/reports/<ID>_REPORT.md` is always allowed.
4. **Never commit secrets.** No keys, tokens, passwords, `.env`, anything in `infra/secrets/`, the team secrets file. The repository is **public**.
5. **Never log PII or secrets.** Emails, passwords, tokens (access, refresh, one-time, OIDC state / PKCE verifier), access codes «C» and signed URLs never appear in logs, errors, fixtures, screenshots or API responses where the design says they must not. Test data uses `@example.com` addresses.
6. **No new architectural elements** (container, queue, database, external SaaS, framework, package) without an ADR. Inside a UI pair, **no `package.json` or `pnpm-lock.yaml` change at all** (DI-15).
7. **Do not invent** routes, DTO fields, enum literals, error codes, events or rule codes. Use the exact names from `docs/spec/SDD_04b9_Spec_API_Layer.md` (CD-28 routes, `ErrorMapper`), `docs/spec/SDD_04b1a_Enumerations_Core_Types.md` (CD-03) and the SRS. A missing operation is a **contract gap**: record it in your progress fragment §9 and report §9.
8. **Verify before claiming done.** Run every verification command for real and paste the real output summary. "Should work" is not evidence.
9. **Always finish with `docs/impl/reports/<ID>_REPORT.md`** from `docs/templates/AGENT_REPORT_TEMPLATE.md`. UI tasks put the UI Completion Report block in report §4.
10. **No AI attribution, ever** (§10).
11. **Never merge a PR.** Open it, wait for CI, report. The other lead reviews and squash-merges.
12. **No silent design changes.** If the code needs something the documents do not say, do the smallest thing they allow and propose the change in report §9. The Architect decides.
13. **Never act on upgrade reminders.** Next.js, pnpm and skills may print "upgrade" or "update" advice. Versions change only through an ADR or a UI phase close. Report it in §9.

### 1.1 Doc sync and memory

- The repository docs are the only shared memory. Do not keep project rules in personal agent memory that differ from this file. Anything the next agent needs goes in report §10.
- Protected docs change only in a `docs/*` PR prepared from the Architect's files. Your proposals reach them through report §9.
- If a doc looks out of date compared with the code on `dev`, say so in report §6; do not "fix" the doc.

---

## 2. Pinned versions (change only through an ADR or a UI phase close)

| Area | Version | Notes |
|---|---|---|
| Node.js | **22 LTS** (`frontend/.nvmrc`) | `fnm use` / `nvm use` in `frontend/` |
| pnpm | **12.30.1** via Corepack (`packageManager` in `frontend/package.json`) | `minimumReleaseAge` + `minimumReleaseAgeStrict` stay on (`frontend/pnpm-workspace.yaml`) |
| Next.js / React / TypeScript | `next@16.5.2` (ADR-034), React 19, TS 5 strict | App Router, Turbopack |
| UI libraries | exact versions in `frontend/package.json`; reviewed list in `frontend/UI_PROGRESS.md` §2 | Tailwind 4, shadcn (Radix), Motion, GSAP, R3F 9 + drei 10, TanStack Query 5, Zustand, dnd-kit 6/10, Monaco |
| Test tooling | `@playwright/test`, `@axe-core/playwright`, Vitest, dependency-cruiser, ESLint 9 flat, Prettier | Visual baselines only from the pinned Playwright Docker image (FU-012) |
| Backend (Platform lane) | Python 3.11, FastAPI, Pydantic v2, SQLAlchemy 2 async, Alembic, uv | added by Platform Phase 0 |
| Data | PostgreSQL 16, Redis | images pinned by digest in `infra/compose/` |

**Before using any library API, look up the docs for the pinned version** (Context7: "use context7", the Motion MCP, `next-devtools`, or the official docs for that version). Cite the source in the report when the API is new to the codebase.

---

## 3. Repository map

```text
WorkSim/
├── CLAUDE.md · AGENTS.md (identical) · PRODUCT.md · DESIGN.md · README.md · Makefile · .env.example
├── .claude/ (settings.json, skills/, agents/) · .mcp.json · skills-lock.json · .cursor/
├── .github/ (CODEOWNERS, pull_request_template.md, protected-paths.txt, scripts/, workflows/repo.yml, ci.yml)
├── .githooks/commit-msg
├── frontend/                       # Next.js app (standalone pnpm project)
│   ├── AGENTS.md (Next.js managed) · CLAUDE.md (@AGENTS.md) · UI_PROGRESS.md · ui-progress/<ID>.md (during a pair)
│   ├── src/app/                    # route groups: (marketing) (session)/(auth) (session)/(app) (session)/(workspace) (public) (session)/(admin) (session)/(proctor) (exam) (dev)
│   ├── src/components/{ui,patterns}/
│   ├── src/design/                 # status.ts, motion.ts, z.ts, glyphs/, drafting/, illustrations/
│   ├── src/features/<feature>/     # components, hooks, state, lib
│   ├── src/lib/api/{contracts,ports,adapters/{mock,http},query}/ · client.ts
│   ├── src/content/strings/        # one file per area after S0; index.ts is final (do not edit)
│   ├── src/styles/tokens.css       # PROTECTED
│   └── tests/{e2e,unit,visual,a11y,contract,support}/
├── backend/                        # created in Platform Phase 0
├── infra/{compose,proxy,sandbox,db,scripts,secrets(gitignored)}/
├── local/                          # gitignored drop folder: task files, logs, patches — never commit
└── docs/
    ├── project/  PROJECT_OVERVIEW.md · ARCHITECTURE.md · PROGRESS.md
    ├── spec/     WorkSim_SRS_v1.1.md · SDD_* · SDD_04a_schema.sql · UI_FRONTEND_PLAN.md (repo copy is the original)
    ├── adr/      README.md (index) · ADR-035-*.md …
    ├── api/      openapi.json (generated, from Platform Phase 0)
    ├── diagrams/ WorkSim_Master_Use_Case.drawio (Mermaid lives inside the SDD files; no PNG/SVG)
    ├── impl/     progress_implementation.md · KICKOFF_PLAN.md · HUMAN_SETUP_GUIDE.md · tasks/ · reports/ · qa/
    └── templates/
```

Start every agent **at the repository root**: Impeccable reads `PRODUCT.md` / `DESIGN.md` there, and `.claude/` lives there. Run package commands inside `frontend/`.

---

## 4. Backend architecture rules (Platform lane)

- **Layers (ADR-031):** `api/` (routers, WebSocket gateway, DTOs in `schemas/`) → `services/` (application services, `services/ports/`) → `repositories/` (interfaces) → `domain/` (pure). `infrastructure/{orm,repositories,adapters}` implements the ports. `domain/` imports no SQLAlchemy, FastAPI, Pydantic, Redis, Docker, boto3, httpx.
- **Service DAG (ADR-032):** L5 (metrics, cert) > L4 (review, events) > L3 (kanban, snapshot, chat, quiz) > L2 (enroll) > L1 (identity, admin) > L0 (clock, notify). Calls go downward only; upward reactions are same-Unit-of-Work domain events. Services never import `agents/`.
- **Lock order (ADR-033):** Enrollment → Sprint → Ticket → PullRequest → Codebase → Job, taken up front as a `LockSet`, `FOR NO KEY UPDATE`; `WORKSIM_LOCK_GUARD=1` in every service test.
- **API layer (CD-28 R-1 – R-5):** routers call services only; identity comes only from `AccessClaims.userId`; another user's resource is `NotFound` (404); one service call per write; every `DomainError` goes through `ErrorMapper`.
- **Migrations:** one Alembic chain; one new revision per PR, created after rebasing; merged revisions are immutable (CI rule).
- Enforced by `import-linter` contracts (setup plan §4.3) once `backend/` exists.

---

## 5. API contract rules

- **Routes:** exactly the CD-28 route catalogue (`docs/spec/SDD_04b9_Spec_API_Layer.md` §4) plus confirmed amendments (I-57 onwards). The frontend HTTP adapter table (`frontend/src/lib/api/adapters/http/routes.ts`) and `tests/unit/api.routes.test.ts` follow it.
- **Wire format:** JSON with **camelCase** DTO fields (UI ruling 2026-12-19; the backend uses Pydantic aliases); ids are UUID strings; times are ISO 8601 UTC with the timezone shown in the UI (UI-05).
- **Session:** `HttpOnly; Secure; SameSite=Lax` cookies; header `X-CSRF-Token` on every state-changing method; one silent refresh then one retry on `TokenExpired`; writes never retry otherwise.
- **Errors:** `ApiError { code, status, rule?, retryAfter?, fieldErrors?, reference? }` with the codes of CD-28 §5. Client-only codes: `InternalError`, `NetworkError`, `NotImplemented`. A 500 shows only `Reference: <id>`.
- **Realtime:** one WebSocket `/ws` (same origin, ADR-022); frame names from SDD_03a (SEQ-05) and SDD_03e, listed in `contracts/realtime.ts`.

---

## 6. Security rules

- Secrets come from env or secret files, never from code. Team-shared secrets stay in an offline file outside the repository.
- Validate every input on the server; the UI mirrors constraints with zod but is never the only check.
- Chat text and learner code are untrusted input to agents: they can never trigger approvals or state changes (ADR-010). Markdown is sanitized (`rehype-sanitize`); no raw HTML.
- Rate limits are per user first; per IP only as a coarse outer guard (shared IPs under CGNAT).

---

## 7. Frontend rules (UI lane)

### 7.1 Boundaries (dependency-cruiser + ESLint, CI fails on violation)

| Rule | Statement |
|---|---|
| FE-R1 | Components and pages never import `lib/api/adapters/**` or `fixtures/**`; they use feature hooks → `lib/api/query` → ports from `client.ts`. |
| FE-R2 | No domain data literals in JSX or component files. All mock data lives in `adapters/mock/fixtures/`. |
| FE-R3 | DTO and enum types come only from `lib/api/contracts`; names and literals match CD-28 and CD-03 exactly. |
| FE-R4 | Ports mirror CD-28 routers one-to-one (plus `RealtimeApi`, `AdminApi`, `CertApi`); methods return `Promise<T>` and reject with `ApiError`. |
| FE-R5 | The UI never passes the caller's identity; ports take resource ids only. |
| FE-R6 | Business rules (Appendix A, FR-47, FR-19, FR-23 …) live in the mock engine, never in components; previews use port capabilities. |
| FE-R7 | Dev tools (`/dev/*`, scenario panel, `window.__WORKSIM_MOCK__`) compile only with `NEXT_PUBLIC_DEV_TOOLS=1` (`.dev.tsx` pages). |
| FE-R8 | Server writes go through TanStack Query mutations; optimistic updates declare their rollback. |

### 7.2 Design system and copy

- Tokens only (`src/styles/tokens.css`, protected): no raw hex, no sizes off the 4 px scale, radii 2 / 4 / 6 / 10 px. Status = icon + word (`src/design/status.ts`), never colour alone.
- Both themes (Paper and Blueprint night) ship in the same commit as the screen. Reduced motion is honoured everywhere (plan §2.7.3).
- All UI text lives in `src/content/strings/<area>.ts` with typed keys. Add keys only to your own area file. `strings/index.ts` is final after S0 — do not edit it.
- Anti-slop rules WS-SLOP-01 – 15 (plan §1.3) are checked in every report. A skill's advice never overrides plan §2.

### 7.3 Parallel pairs (DI-13 – DI-15)

- Each pair runs two tasks at once, lane A (Moaz) and lane B (Shahd), from the same `origin/dev`.
- **One owner per shared file per pair.** Standing owners: lane A owns `src/app/layout.tsx`, `package.json`, `pnpm-lock.yaml`, `next.config.ts`, `playwright.config.ts`, `tests/fixtures.ts`, `tests/servers.ts`, `scripts/check-budgets.mjs`, `src/features/shell/**`, unless the pair row moves one to lane B. **Nobody** edits `src/content/strings/index.ts`, `src/lib/api/adapters/mock/fixtures/scenarios/index.ts`, `src/styles/tokens.css` or `UI_PROGRESS.md` inside a pair.
- Every task may always add: its own specs under `tests/e2e/` and `tests/unit/`, its own visual baselines, its own strings area file, its own scenario module (`fixtures/scenarios/<area>.ts`), its report, and `frontend/ui-progress/<ID>.md`.
- **Progress during a pair (DI-14):** write `frontend/ui-progress/<ID>.md` from `frontend/ui-progress/README.md`. Follow-ups are numbered `FU-<ID>-1`, `FU-<ID>-2`, …; the pair-close PR folds the fragments into `UI_PROGRESS.md` and renumbers them.
- The second PR of a pair rebases on `origin/dev` after the first merges, re-runs `pnpm verify`, pushes and asks for a fresh review.

---

## 8. Testing and verification (every task)

| Layer | Must have | Command (in `frontend/`) |
|---|---|---|
| Static | format, types, lint, boundaries | `pnpm exec prettier --check .` · `pnpm typecheck` · `pnpm lint` · `pnpm lint:deps` |
| Unit | mock-engine rules, contracts vs `docs/spec`, token contrast | `pnpm test:unit` |
| Browser | e2e + axe (0 serious / critical, both themes) + visual | `pnpm test:browser` (Docker Desktop running for visual) |
| Budgets | route first-load JS | `pnpm check:budgets` |
| All | the CI line-by-line equivalent | `pnpm verify` (or `make fe-verify` from the root) |

- Tests go in the same PR as the code. Never delete, skip or loosen a failing test to get green; report it.
- Business time is driven with Playwright's clock (`page.clock`), never with real waits. Mock state is reset per test with `mock.reset(seedId)`.
- Visual baselines are created only through the Docker image (`pnpm test:visual:update`, reviewed); CI never updates them.
- No test, agent or script calls a live LLM, email or OAuth provider. `LLM_PROVIDER=fake` everywhere except the demo stack.
- **Windows:** Git Bash; `core.longpaths true`. **Machines with ≤ 8 GB RAM:** run unit tests and static checks, and write the browser checklist in report §4b as "pending — live check by <name>".

---

## 9. Provider switches

| Env var | Values | Default (local + CI) | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_API_MODE` | `mock` \| `http` | `mock` | `http` uses the CD-28 HTTP adapter (Platform integration) |
| `NEXT_PUBLIC_DEV_TOOLS` | `0` \| `1` | `0` in production builds | Dev routes, scenario panel, `window.__WORKSIM_MOCK__` (FE-R7) |
| `LLM_PROVIDER` | `fake` \| `gemini` \| `groq` | `fake` | Model IDs only in config (ADR-016) |
| `EMAIL_PROVIDER` | `console` \| `smtp` | `console` | Prints only when `APP_ENV=local` |
| `STORAGE_*` | local object store | local container | Decided by ADR-035 |

---

## 10. Git, commits and pull requests

- **Branch:** exactly the one in your task, created from `origin/dev`. UI tasks: `feat/<ID>-<slug>` (for example `feat/P1.3-auth-flows`); pair close: `chore/ui-pair-<n>-close`; anything touching protected paths: `docs/<ID>-<slug>`. Before you finish: `git fetch origin && git rebase origin/dev`.
- **Task IDs (DI-06):** `P<phase>.<n>` UI, `B<phase>.<n>` backend, `I<phase>.<n>` infra / sandbox, `H-0n` human setup, `S0` UI scaffolding, `FU-0xx` follow-ups.
- **Commit message:** `type(scope): imperative summary [<ID>]`. Types `feat fix test refactor docs chore build ci perf`. Scopes `web api worker domain db sandbox proxy infra agents tokens docs ci`.
- **Author = the member** (their verified GitHub email).
- **No AI attribution (hard rule):** no `Co-Authored-By:` / `Co-authored-by:` trailer naming an AI tool or bot, no "Generated with …" footer, no robot emoji, no session links — in commits, PR titles and PR bodies. `.claude/settings.json` turns it off for Claude Code; other agents follow it by hand; `.githooks/commit-msg` and CI `no-ai-attribution` reject it.
- **PR:** to `dev`, with `gh pr create` and the PR template; `gh pr checks --watch`; paste `agent-docs`, `protected-docs`, `no-ai-attribution`, `ci-gate` (and the area jobs that ran) into report §4; push the report update. **Never merge.** A red check is never "unrelated".
- **Labels:** `lane:ui-a` / `lane:ui-b` / `lane:platform`, `area:*`, `pair-close` on the pair-close PR.

---

## 11. Local setup notes

- `cd frontend && corepack enable && pnpm install --frozen-lockfile` after every pull that changes the lockfile.
- `git config core.hooksPath .githooks` once per clone (`make hooks`).
- `next/font/google` downloads fonts at build time: a build on a blocked network fails with a font error, not a code error.
- Docker Desktop must be running for `pnpm verify` (visual specs).

## 12. Phase notes

### UI lane — parallel pairs (from 2026-12-21)
- Order and fences: `docs/impl/KICKOFF_PLAN.md`. First step: **S0** (FU-030 strings split + registries, lane A), then Pair 1 = **P1.2** (lane A) ∥ **P1.3** (lane B).
- **FU-028 (decided 2026-12-21, option a):** P1.2's landing check is "the largest element on screen (LCP) is the hero headline or the poster, and LCP ≤ 2.5 s (NFR-01)". An inline SVG poster is not an LCP candidate, so do not try to force it.
- **P1.3 needs CD-28 amendment Batch A** (G-UI-5 gaps 1 – 7, 24 → I-86 onwards) confirmed and in `docs/spec/` before its prompt is issued.
