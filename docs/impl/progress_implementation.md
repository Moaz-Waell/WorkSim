# WorkSim — Implementation Tracker

> **Repo path:** `docs/impl/progress_implementation.md` · Separate from `docs/project/PROGRESS.md` (whole project: milestones, documents, change log) and `frontend/UI_PROGRESS.md` (UI lane detail: screens, requirements, mock rules, follow-ups).
> **Single writer:** updated only by the orchestrator (Moaz, after the Architect verifies reports), only in a `docs/*` PR. Never by coding agents.
> **Last update:** 2026-12-23 — S0b and H-05 done; next: release `ws-gh`, then S0.

## Status legend
`⬜ Not started` · `🟦 Task file issued` · `🟨 In progress` · `🟪 Report submitted` · `🟥 Changes requested` · `✅ Verified & merged to dev` · `⛔ Blocked` · `⏭ Deferred (decision DI-xx)`

## Team, reviewers and hardware

PR review and merge: Moaz and Shahd (CODEOWNERS `@Moaz-Waell @shahd-soud`). The author never merges; the reviewer is never the last pusher.

| Member | Role | GitHub user | Email verified | Machine | Active from |
|---|---|---|---|---|---|
| Moaz Wael | lead, UI lane A, releases + tags | `Moaz-Waell` | ✅ | Node 22.24.0, Corepack 0.37.0 | now |
| Shahd Osama | co-lead, UI lane B | `shahd-soud` | ✅ | Node 22.24.0, Corepack 0.37.0 | now |
| Youstina Mamdouh | member | `<YOUSTINA_GH>` | ⬜ | | Platform lane |
| Yassin Tamer | member | `<YASSIN_GH>` | ⬜ | | Platform lane |
| Ziad Ehab | member | `<ZIAD_GH>` | ⬜ | | Platform lane |

## Gates

| Gate | Condition | Status |
|---|---|---|
| **GH** | H-01, H-03, H-05 verified (H-02 deferred, H-04 for the two active leads; DI-16); `dev` CI green; release `dev` → `main` + tag `ws-gh` | 🟨 H-01 ✅ · H-03 ✅ · H-05 ✅ · release and tag ⬜ |
| **UI-1** | UI Phase 1 (P1.2, P1.3) merged; pair-close merged; tag `ws-ui-phase-1` | ⬜ |
| **G0** | Platform lane kickoff confirmed; H-02 done; H-04 for Youstina, Yassin, Ziad | ⬜ |

## Human setup tasks (no AI agent)

| ID | Task | Owner → merger | Status | Evidence / still missing |
|---|---|---|---|---|
| H-01 | History scrub, `main` / `dev`, archive tags, `frontend/` move (H-01a), guards + CI (H-01b), rulesets, labels | Moaz → Shahd | ✅ 2026-12-21 | Only `main` + `dev`; 7 `archive/*` tags + `ws-ui-phase-0`; 0 AI trailers; rulesets `protect-dev`, `protect-main`, `protect-tags` active; PR #2 6/6 checks green; Shahd's direct push to `dev` rejected (GH013). Carry-over: the post-merge `dev` run failed in `test:browser` (FU-032, axe colour-contrast measured mid fade-in in WebKit on Linux); fix PR `fix/FU-032-axe-settle` must be merged and `dev` green before the `ws-gh` release |
| H-02 | Accounts, offline secrets, provider reality tests | Moaz | ⏭ DI-16 | Deferred to before Platform Phase 0; the UI lane uses fakes only |
| H-03 | Project docs, full spec set, implementation kit, full `CLAUDE.md` / `AGENTS.md` | Shahd → Moaz | ✅ 2026-12-21 | PR #4 merged into `dev`, checks green. It carried `SDD_04b9` and `SDD_04b1a` without Batch A; S0b brings them level with the other spec files |
| H-04 | Toolchain, Git identity, Docker, `check_env` | Moaz ✅ · Shahd ✅ · others when they join | 🟨 | Youstina, Yassin, Ziad at G0 |
| H-05 | Project-scope pinned skills + MCP (`.claude/settings.json` already in H-01b) | Moaz → Shahd | ✅ 2026-12-23 | Three process skills from `obra/superpowers` v7.1.0 (`522986da`), Context7 MCP without a key, Cursor rule. Backend skills wait for Platform Phase 0 |

## UI lane (parallel pairs, `docs/impl/KICKOFF_PLAN.md`)

| Step | Lane A — Moaz | Status | Lane B — Shahd | Status | Pair close |
|---|---|---|---|---|---|
| S0 | FU-030 strings split + registries | ⬜ | (review) | — | — |
| S0b | CD-28 Batch A: spec rows and frontend contracts (DI-17; run from Moaz's account, Shahd reviews) | ✅ 2026-12-23 (PR #5) | (review) | — | — |
| 1 | P1.2 Landing motion & 3D | ⬜ | P1.3 Auth flows (needs CD-28 Batch A) | ⬜ | ⬜ |
| 2 | P2.2 Catalog & enrollment | ⬜ | P2.1 Dashboard | ⬜ | ⬜ |
| 3 | P4.1 Workspace shell | ⬜ | P3.1 Genesis stepper | ⬜ | ⬜ |
| 4 | P4.2 Kanban board | ⬜ | P3.2 Shift step & completion | ⬜ | ⬜ |
| 5 | P5.1 Editor | ⬜ | P4.3 Ticket detail & sprint drawer | ⬜ | ⬜ |
| 6 | P5.2 Console & runs | ⬜ | P6.1 Chat core | ⬜ | ⬜ |
| 7 | P5.3 Sync, conflicts, Submit PR | ⬜ | P6.2 Agent behaviour | ⬜ | ⬜ |
| 8 | P7.1 Diff inspector | ⬜ | P9.1 Settings | ⬜ | ⬜ |
| 9 | P7.2 Review loop | ⬜ | P8.1 Events, pause, notifications | ⬜ | ⬜ |
| 10 | P8.2 Knowledge check & closure | ⬜ | P10.1 Admin dashboard, users, audit | ⬜ | ⬜ |
| 11 | P9.2 Public portfolio | ⬜ | P10.2 Content & quotas | ⬜ | ⬜ |
| 12 | P9.3 Owner preview | ⬜ | P11.1 Booking & verification «C» | ⬜ | ⬜ |
| 13 | P11.2 Proctor & secure exam «C» | ⬜ | FU sweep | ⬜ | ⬜ |
| 14 | P12.2 Cross-browser, visual, performance | ⬜ | P12.1 Accessibility & keyboard | ⬜ | ⬜ |
| 15 | (review) | — | P12.3 Critical path & handover | ⬜ | — |

Done before gate GH (one task at a time, DI-10): UI Phase 0 P0.1 – P0.6 (closed 2026-12-19, tag `ws-ui-phase-0`), P1.1 landing structure (2026-12-20).

## Platform lane

Not started. Kickoff at G0 (Platform Phase 0: compose stack, backend skeleton, sandbox spike, ADR-035 object store).

## Decisions

| ID | Decision | Date | Status |
|---|---|---|---|
| DI-01 | Repository visibility: **public** | 2026-12-21 | Approved |
| DI-02 | AI trailers removed from the 31 pre-playbook commits before `main` existed | 2026-12-21 | Approved, done |
| DI-03 | `main` = `dev` = cleaned `ui/p1-1-landing`; archive tags; `ws-ui-phase-0`; `ui/*` branches deleted | 2026-12-21 | Approved, done |
| DI-04 | Monorepo layout; no root package or workspace; root `Makefile` and later root `compose.yaml` | 2026-12-21 | Approved, done (H-01a) |
| DI-05 | `.claude/`, `.mcp.json`, `skills-lock.json`, `PRODUCT.md`, `DESIGN.md`, `docs/spec/` at the root; agents start at the root | 2026-12-21 | Approved |
| DI-06 | IDs `P` / `B` / `I` / `H` / `FU`; branches `feat/<ID>-<slug>`; commit scopes `web api worker domain db sandbox proxy infra agents tokens docs ci` | 2026-12-21 | Approved |
| DI-07 | One report format: playbook template, UI Completion Report as its §4 | 2026-12-21 | Approved |
| DI-08 | Trackers: Project `PROGRESS.md` / this file / `frontend/UI_PROGRESS.md`. Amended by DI-14 for parallel pairs | 2026-12-21 | Approved |
| DI-09 | ADR-001 – 034 stay in `ARCHITECTURE.md`; ADR-035 onwards one file each | 2026-12-21 | Approved |
| DI-10 | Two lanes (UI, Platform) with joint integration gates. Amended by DI-13 for the UI lane | 2026-12-21 | Approved |
| DI-11 | `ci.yml` with required `ci-gate`; setup PRs that touch protected paths use `docs/` branches | 2026-12-21 | Approved |
| DI-12 | `frontend/AGENTS.md` = Next.js managed file, unprotected; `frontend/CLAUDE.md` = `@AGENTS.md`; upgrade reminders are reported, never acted on | 2026-12-21 | Approved |
| DI-13 | UI lane runs as **parallel pairs** (lane A Moaz, lane B Shahd) in the order of `KICKOFF_PLAN.md` §1, starting with S0, each pair closed by a short pair-close PR | 2026-12-21 | Approved |
| DI-14 | During a pair, agents write `frontend/ui-progress/<ID>.md`; the pair-close PR folds them into `UI_PROGRESS.md` and renumbers `FU-<ID>-n` | 2026-12-21 | Approved |
| DI-15 | Exactly one owner per shared file per pair; registries pre-built in S0 and P4.1; no package added or upgraded inside a pair | 2026-12-21 | Approved |
| DI-16 | Gate GH for this phase: H-03 Shahd (Moaz merges), H-05 Moaz (Shahd merges), H-04 for the other three when they join, **H-02 deferred** to before Platform Phase 0 | 2026-12-21 | Approved |
| FU-028 | P1.2 landing check: LCP element is the hero headline or the poster, LCP ≤ 2.5 s (option a) | 2026-12-21 | Approved |
| DI-17 | CD-28 Batch A lands as task **S0b** on `docs/S0b-cd28-batch-a`: spec rows and matching frontend contracts in one PR. In force because `api.routes.test.ts` compares the catalogue and `routes.ts` in both directions | 2026-12-23 | Approved 2026-12-21 on condition; condition met |

## Design-change log

| Date | Change | Reason | Reference | Status |
|---|---|---|---|---|
| 2026-12-21 | CD-28 amendment Batch A (I-86 – I-93): 9 routes for G-UI-5 gaps 1 – 7, 24 | Missing routes for auth, dashboard and enrollment screens | `docs/spec/SDD_04b9_Spec_API_Layer.md` §6; record in `SDD_04b9a_CD28_BatchA_Draft.md` | Confirmed 2026-12-21; landed with S0b (PR #5) |

## Blockers and risks

| # | Item | Owner | Mitigation | Status |
|---|---|---|---|---|
| 1 | `dev` CI red after H-01b (FU-032) | Moaz | `fix/FU-032-axe-settle` (axe waits for finite animations), PR #3 | Closed 2026-12-21; `dev` CI green |
| 2 | P1.3 waits for CD-28 Batch A | Team | Confirmed 2026-12-21; landed with S0b (PR #5) | Closed 2026-12-23 |

## Doc sync protocol

1. Coding agents never edit protected docs (`CLAUDE.md` rule 3); proposals go in report §9.
2. The Architect updates the Claude Project copies at once; the repository copies under `docs/` change only through a `docs/*` PR built from the Architect's files.
3. `docs/spec/UI_FRONTEND_PLAN.md` in the repository is the original; Moaz uploads it to the Project at each UI phase close.
4. UI lane task files stay in the gitignored `local/` folder during a pair; they are committed to `docs/impl/tasks/` in the next `docs/*` wrap-up PR.
