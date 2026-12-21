# Task File Template

> **Repo path:** `docs/templates/TASK_PROMPT_TEMPLATE.md`
> The Architect writes one task file per task in this shape and delivers it as a download. During a UI pair it lives in the gitignored `local/<ID>.md`; it is committed to `docs/impl/tasks/<ID>.md` in the next `docs/*` wrap-up PR. The member starts the agent **at the repository root** with a launcher prompt (`LAUNCHER_PROMPTS.md`).

---

```markdown
# <ID> — <Short imperative title>

| Field | Value |
|---|---|
| **Task ID** | <P1.3 / B0.1 / I0.1 / FU-0xx> |
| **Lane · pair** | <UI lane A (Moaz) / UI lane B (Shahd) / Platform> · pair <n> |
| **Assigned member** | <Name> (`<github-username>`) |
| **Layer(s)** | <web / api / worker / db / sandbox / infra / tests / docs> |
| **Requirements covered** | <FR-…, UI-…, NFR-…, SCR-…; plan §5 row; Appendix A / B items> |
| **Git branch** | `feat/<ID>-<slug>` — create from `origin/dev` |
| **Depends on (merged in `dev`)** | <IDs> |
| **Runs in parallel with** | <ID> (lane <A/B>) — **you must NOT touch:** <paths> |
| **You own in this pair** | <paths from KICKOFF_PLAN §3 row, standing owners, moved hotspots> |
| **Merge order** | first green and approved PR merges; the other rebases and re-verifies |
| **Recommended agent** | Claude Code · skills: <Impeccable, verification-before-completion, …> · MCP: <playwright, next-devtools, motion, context7> |
| **Time box** | <e.g. 4 – 6 h> |

## 0. Before you start
1. `git fetch origin && git switch -c feat/<ID>-<slug> origin/dev`
2. `cd frontend && fnm use && pnpm install --frozen-lockfile` (UI tasks)
3. Read `CLAUDE.md` fully (especially §1, §7, §8, §10), then the docs in §1.
4. **Reply with your plan (≤ 10 bullets) and the exact list of files you will create or edit.** Wait for approval.

## 1. Referenced docs (read these)
- `CLAUDE.md` §<n>
- `docs/spec/UI_FRONTEND_PLAN.md` §<screens, §2 design sections, §4 rules, §5 row>
- `docs/spec/SDD_04b9_Spec_API_Layer.md` §4 rows <…>, §5 error codes <…>
- `docs/spec/WorkSim_SRS_v1.1.md` <FR / UI ids>
- `frontend/UI_PROGRESS.md` §7 follow-ups <FU-…>, §9 contract gaps <G-UI-…>
- Earlier reports: `docs/impl/reports/<ID>_REPORT.md` §10
- Existing code to read first: <paths>

## 2. Context
<2–5 sentences: the user flow, what earlier tasks provided, what later tasks need from this one.>

## 3. Exact requirements

### 3.1 Scope fence
| Path (under `frontend/` unless stated) | Action | Purpose |
|---|---|---|
| … | create / edit | … |

Always allowed: your specs under `tests/e2e/` and `tests/unit/`, your visual baselines, your strings area file, your scenario module, `ui-progress/<ID>.md`, `docs/impl/reports/<ID>_REPORT.md`.
Never in a pair: `package.json`, `pnpm-lock.yaml`, `src/content/strings/index.ts`, `src/lib/api/adapters/mock/fixtures/scenarios/index.ts`, `src/styles/tokens.css`, `UI_PROGRESS.md`.

### 3.2 Behaviour
- **R1** … (routes, DTO fields, enum literals, error codes, copy keys — copied from the docs, not paraphrased; numbers for limits and timings)

### 3.3 Out of scope (do NOT do)
- …

## 4. Acceptance criteria (each checkable)
- [ ] AC1 …
- [ ] ACn `pnpm verify` green; PR checks `agent-docs`, `protected-docs`, `no-ai-attribution`, `ci-gate` green; report and `ui-progress/<ID>.md` written.

## 5. Verification commands (run all; paste real results)
```bash
cd frontend
pnpm exec prettier --check . && pnpm typecheck && pnpm lint && pnpm lint:deps
pnpm test:unit
pnpm test:browser            # Docker Desktop running
pnpm check:budgets
pnpm verify 2>&1 | tee ../local/<ID>-verify.log
```

## 6. Deliverables
- `docs/impl/reports/<ID>_REPORT.md` from `docs/templates/AGENT_REPORT_TEMPLATE.md` (UI Completion Report in §4).
- `frontend/ui-progress/<ID>.md` from `frontend/ui-progress/README.md`.
- Commits: `feat(web): <summary> [<ID>]`, `test(web): <summary> [<ID>]`, `docs(docs): add <ID> report [<ID>]`.
- Rebase on `origin/dev`, re-run verification, push, open the PR to `dev` with the template, `gh pr checks --watch`, add the results to report §4, push again.
- **No AI attribution in any commit or PR text. Never merge — <reviewer> reviews and merges.**
```
