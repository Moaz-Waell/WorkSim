## Task
- Task ID: `<ID>` — <title>   <!-- UI P1.2 · backend B0.1 · infra I0.1 · human H-03 · follow-up FU-030 -->
- Lane / pair: ⬜ UI lane A (Moaz) · ⬜ UI lane B (Shahd) · ⬜ Platform · ⬜ setup — pair `<N>` (see UI_PARALLEL_PLAN)
- Prompt: `docs/impl/tasks/<ID>.md` (or the prompt pasted from the Project)
- Report: `docs/impl/reports/<ID>_REPORT.md` — UI tasks: the Completion Report (plan §6.3) is report §4
- Architect verification: ⬜ pending / ✅ verified
- Live check: ⬜ self / ⬜ by <NAME> (report §4b) / ⬜ not needed

## What changed (3–6 bullets)
-

## Scope fence (parallel pairs)
- Files outside my fence: ⬜ none / listed under "Out-of-scope edits" in the report
- Shared hotspots touched (`layout.tsx`, `content/strings/*`, mock `seed`, `tests/fixtures.ts`, `check-budgets.mjs`, `package.json`/lockfile): ⬜ none / ⬜ only those my pair row assigns to me
- UI progress: ⬜ fragment `frontend/ui-progress/<ID>.md` added (no direct edit of `UI_PROGRESS.md` during a pair)

## Checks
- [ ] Rebased on (or merged) the latest `origin/dev`; `pnpm verify` re-run after the rebase
- [ ] All verification commands from the task pass locally (real output in report §4)
- [ ] No protected path changed (unless this is a `docs/*` PR)
- [ ] No secrets / PII / `.env` / credential files in the diff
- [ ] Generated files refreshed if their source changed (visual baselines via `pnpm test:visual:update` in Docker, API spec, tokens)
- [ ] Screenshots attached for UI changes (paths under `frontend/tests/visual/__screenshots__/`)
- [ ] No AI attribution in commits, the PR title or this body
- [ ] CI results pasted into report §4 after checks finished

## Reviewer (the other lead — code owner, not the last pusher)
- [ ] Report verified by the architect
- [ ] Diff reviewed; scope fence respected
- [ ] All checks green (`agent-docs`, `protected-docs`, `no-ai-attribution`, `ci-gate`) → **squash and merge** (release PRs `dev` → `main`: **merge commit**)
