# CLAUDE.md — WorkSim Implementation Rules (interim, H-01b)

> **Who reads this:** every AI coding agent in this repo (Claude Code, Cursor, Antigravity, Codex, …). Start every agent **at the repository root**.
> `AGENTS.md` is a byte-identical copy of this file (`make sync-agent-docs`; CI job `agent-docs` fails if they differ). `frontend/AGENTS.md` is a **different** file: Next.js's managed block, rewritten by `next dev` (DI-12). Never copy one onto the other.
> **Source of truth order** (higher wins): your task prompt → this file → `docs/spec/WorkSim_SRS_v1.1.md` → `docs/spec/ARCHITECTURE.md` (ADR-001 – ADR-034; moves to `docs/project/` in H-03) → `docs/spec/UI_FRONTEND_PLAN.md` (UI lane) → the `SDD_*` files in `docs/spec/`.
> If two sources disagree, **stop and report it** in your report instead of guessing.
> **Status:** interim version for gate GH. The full version (backend rules, provider switches, phase notes) arrives in the H-03 `docs/*` PR.
> **Revision log** (newest first): 2026-12-21 — interim rules for H-01b (DI-01 – DI-12 approved; DI-13 – DI-16 parallel UI pairs proposed).

---

## 0. What WorkSim is

WorkSim is an AI-powered virtual work-experience and technical-assessment platform (AASTMT graduation project). A learner enrolls in a simulated software project, works Kanban tickets in a browser IDE, runs tests in an isolated Docker sandbox, gets code review and QA from a squad of AI agents, and leaves with a verifiable portfolio.

- **Now:** the UI lane builds the Next.js frontend against a mock `SimEngine` behind typed ports (ADR-034), one plan task (`P<phase>.<n>`) per prompt, two leads in parallel pairs (§6).
- **Later:** Platform lane — one FastAPI app + asyncio worker (Clean Architecture, ADR-031/032), PostgreSQL 16, Redis, Docker sandbox runner with pre-built images (ADR-006).
- **Run it:** `make fe-dev` (or `cd frontend && pnpm dev`). Check it: `make fe-verify`.

---

## 1. Hard rules (breaking any of these fails review)

1. **Stay inside your task scope and your pair's scope fence** (§6). Anything else goes under "Out-of-scope edits" in your report, with the reason.
2. **Never push to `main` or `dev`.** Work only on the branch named in your task prompt (`feat/<ID>-<slug>`, `fix/…`, `chore/…`, `docs/…`). Never force-push a shared branch or rewrite pushed shared history.
3. **Never edit protected paths** (list: `.github/protected-paths.txt`): `CLAUDE.md`, `AGENTS.md`, `frontend/CLAUDE.md`, `PRODUCT.md`, `DESIGN.md`, `docs/spec/`, `docs/project/`, `docs/adr/`, `docs/templates/`, `docs/diagrams/`, `docs/impl/tasks/`, `docs/impl/progress_implementation.md`, `frontend/src/styles/tokens.css`, `.github/workflows/repo.yml`, `.github/scripts/`, `.github/CODEOWNERS`, `.claude/`, `skills-lock.json`, `.mcp.json`, `.cursor/`. Propose changes in report §9. CI job `protected-docs` fails any non-`docs/*` branch that touches them. Impeccable must not rewrite `PRODUCT.md` / `DESIGN.md` either.
4. **Never commit secrets.** No keys, tokens, passwords, `.env`, service-account files, the team secrets file, or anything in `infra/secrets/`. The repository is **public**.
5. **No new architectural elements** (container, database, queue, external SaaS, framework, multi-agent library such as CrewAI / AutoGen / LangChain agents) without an ADR. Stop and report instead.
6. **No new or upgraded packages** unless your task prompt names them. Next.js "upgrade reminders" (`experimental.agentUpgrade`) are **reported in report §9, never acted on** — versions change only by ADR or at a UI phase close.
7. **Do not invent** routes, DTO fields, enum literals, error codes or states. Use the exact names in SRS v1.1, SDD_04b9 (CD-28 routes, `ErrorMapper`), SDD_04b1a (CD-03 enums) and SDD_04a (schema).
8. **Verify before claiming done.** Run every verification command in the task prompt (UI lane: `pnpm verify` in `frontend/`) and paste the real summary in your report. "Should work" is not evidence.
9. **Always finish with a report** (`docs/impl/reports/<ID>_REPORT.md`; until H-03 lands the template, return the UI plan §6.3 Completion Report).
10. **No AI attribution, ever:** no `Co-Authored-By` trailer naming an AI tool or bot, no "Generated with …" line, no robot-emoji footer, no session link — in commits, PR titles or PR bodies. CI job `no-ai-attribution` and the `commit-msg` hook (`make hooks`) enforce it.
11. **Never merge a PR.** Open it, wait for CI, report. The other lead reviews and merges.
12. **No silent design changes.** Do the smallest thing the documents allow; put the change in report §9 as a proposal.

---

## 2. Pinned technology (do not change without an ADR)

| Area | Version | Notes |
|---|---|---|
| Node.js | 22 LTS (`frontend/.nvmrc`) | engines `>=22 <25` |
| pnpm | 12.30.1 (`packageManager`, Corepack) | `minimumReleaseAgeStrict: true` stays on |
| Next.js / React | 16.5.2 / 19.3.1 | App Router, Turbopack (ADR-034) |
| TypeScript | 5.9.3 strict | |
| Tests | Vitest 5.1.2, Playwright 1.66.1 + axe-core 4.14.1 | visual baselines only from the Playwright Docker image (FU-012) |
| Boundaries | dependency-cruiser 18.9.1 (FE-R1 – FE-R7), ESLint 9 flat | |
| Backend (Platform lane) | Python 3.11+, FastAPI, Pydantic v2, PostgreSQL 16, Redis | arrives in Platform Phase 0 |

Before using a library API, check current docs for the pinned version (Context7 or the package's docs). Pinned versions are newer than most model training data.

---

## 3. Repository map

```
WorkSim/
├── CLAUDE.md · AGENTS.md (identical) · README.md · Makefile · .env.example
├── PRODUCT.md · DESIGN.md          # Impeccable context, read from the repo root
├── .claude/ (settings, skills, agents) · .mcp.json · skills-lock.json
├── .github/ (CODEOWNERS, PR template, protected-paths.txt, scripts/, workflows/repo.yml + ci.yml)
├── .githooks/commit-msg
├── frontend/                       # the Next.js app (standalone pnpm project)
│   ├── AGENTS.md (Next.js managed) · CLAUDE.md (@AGENTS.md) · UI_PROGRESS.md · ui-progress/
│   ├── src/ · tests/{e2e,unit,visual,a11y,contract,support} · scripts/
├── infra/ (scripts/, secrets/ — gitignored)   # compose, proxy, sandbox images from Platform Phase 0
├── local/                          # gitignored drop folder — never commit
└── docs/
    ├── spec/                       # SRS, SDD_*, schema, UI plan (tests read these)
    ├── project/ · adr/ · impl/{tasks,reports,qa} · templates/ · diagrams/   # from H-03
```

---

## 4. Frontend rules (UI lane)

- Follow `docs/spec/UI_FRONTEND_PLAN.md`: tokens and type scale only (no raw colours or ad-hoc sizes), status = icon + word, WS-SLOP-01 – 15, reduced motion, both themes from the first commit.
- Boundaries FE-R1 – FE-R8: components use feature hooks → `lib/api/query` → ports; mock data lives only in `lib/api/adapters/mock/**`; business rules live in the mock engine, never in components; dev tools only behind `NEXT_PUBLIC_DEV_TOOLS=1`.
- All UI strings through `src/content/strings/`. All DTOs and enums from `lib/api/contracts`.
- Visual baselines: `pnpm test:visual:update` (Docker) and look at every changed image before committing.

---

## 5. Testing & verification

| Check | Command (from `frontend/`) |
|---|---|
| Everything before a push | `pnpm verify` (typecheck, lint, lint:deps, test:unit, test:browser, check:budgets) |
| Format | `pnpm exec prettier --check .` |
| Repo guards (from the root) | `make preflight` |

Write tests in the same PR as the code. Never delete or skip a failing test to get green; report it. Never call a live LLM or email provider from tests (`LLM_PROVIDER=fake`, ADR-016).
**Windows:** use Git Bash; `git config --global core.longpaths true`.

---

## 6. Parallel UI pairs (Moaz = lane A, Shahd = lane B)

The two leads run one task each, at the same time, on separate branches. The pair table in the task prompt (from the Project's `UI_PARALLEL_PLAN`) is binding.

1. **Scope fence.** Edit only the folders your task prompt lists for your lane. Never edit a folder that the other lane's task owns in the same pair.
2. **Shared hotspots have exactly one owner per pair** (named in the prompt): `frontend/src/app/layout.tsx` and route-group `layout.tsx` files, `frontend/src/content/strings/index.ts`, the mock engine core and `fixtures/seed.ts`, `frontend/tests/fixtures.ts` and `tests/servers.ts`, `frontend/scripts/check-budgets.mjs`, `frontend/package.json` + `pnpm-lock.yaml`, `frontend/next.config.ts`, `frontend/playwright.config.ts`. If you need a change in a hotspot you do not own, stop and write it in report §9.
3. **Add, don't edit, shared registries:** new strings go in your area file `src/content/strings/<area>.ts` (from FU-030 on; before it, `en.ts` has one owner per pair); new fixtures in your own fixture module; new specs in their own files.
4. **`UI_PROGRESS.md` is not edited during a pair.** Write your task log entry and the rows for §4 – §9 in `frontend/ui-progress/<ID>.md`. New follow-ups are named `FU-<ID>-<n>`; the pair-close PR folds the fragments into `UI_PROGRESS.md` and gives them `FU-0xx` numbers.
5. **Merge order:** the first PR that is green and approved merges. The second rebases on `origin/dev`, re-runs `pnpm verify`, and asks for a fresh review.

---

## 7. Git, commits & pull requests

- **Branch** from `origin/dev`. Before you finish: `git fetch origin && git rebase origin/dev` (if the branch is already shared, `git merge origin/dev`).
- **Commit message:** `type(scope): imperative summary [ID]` — types `feat fix test refactor docs chore build ci perf`; scopes `web api worker domain db sandbox proxy infra agents tokens docs ci repo`.
- **Author = the member** (their own `user.name` / verified `user.email`).
- **PR** to `dev` with `gh pr create` and the PR template; wait for CI; paste the results of `agent-docs`, `protected-docs`, `no-ai-attribution` and `ci-gate` into report §4. **Never merge.** A red check is never "unrelated".
- **Lockfile conflict:** take `dev`'s version and re-run `pnpm install`; only the pair's lockfile owner adds packages.
