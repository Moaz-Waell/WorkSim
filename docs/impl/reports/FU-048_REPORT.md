# FU-048 — Completion Report

| Field | Value |
|---|---|
| Task | FU-048 — Split the CI browser tests into parallel jobs; FU-039 — focus check in the tabs tests |
| Lane · pair | UI A · none (runs alone, before Pair 2) |
| Member | Moaz Wael |
| Agent / model | Claude Code — Opus 5.6 |
| Branch | `chore/FU-048-ci-split`; CI results below are for `7c9a187` |
| PR | https://github.com/Moaz-Waell/WorkSim/pull/13 |
| Rebased on `origin/dev` at | `3ea7f9e` (branch point, the merge of PR #12) |
| Overall status | ✅ Done |

## 1. Summary

- The CI run took 9 min 43 s from start to end. The last run before the split (PR #12) had one `frontend` job of 25 min 0 s.
- The same tests run as before: 1297 passed, 3 skipped, added up over the five jobs with browser tests.
- `frontend` keeps the checks without a browser. `browser` has one matrix entry for each of the four host projects. `visual` compares the baselines and checks the budgets.
- `ci-gate` needs all of them.
- FU-039: the tabs tests check the focus between End and ArrowRight. They passed 40 of 40 locally.
- `pnpm verify` is unchanged. No retries, skips, longer timeouts or more workers.

## 2. Files created / edited

| Path | Action | What changed |
|---|---|---|
| `.github/workflows/ci.yml` | edit | New jobs `browser` (matrix) and `visual`, `ci-gate.needs`, one artifact name for each report, comments |
| `frontend/tests/e2e/primitives.spec.ts` | edit | One line: "Focus", the last enabled tab, must have the focus before ArrowRight. The loop covers both kinds of tabs |
| `frontend/UI_PROGRESS.md` | edit | FU-039 and FU-048 done; owners of FU-038, FU-044, FU-046 and FU-047; five decisions approved |
| `docs/impl/reports/FU-048_REPORT.md` | create | This report |

### Out-of-scope edits (files not in the scope fence)

| Path | Why it was necessary |
|---|---|
| none | |

## 3. Acceptance criteria

| AC | Status | Evidence |
|---|---|---|
| `frontend` keeps prettier, typecheck, lint, lint:deps, unit tests and audit | ✅ | `ci.yml`; job green in 1 min 5 s |
| `browser`: four entries, `fail-fast: false`, own browser only, `xvfb-run` for Firefox only with the same screen | ✅ | `ci.yml`; four green jobs |
| `visual`: `test:visual`, then `check:budgets` | ✅ | 100 passed, four budgets met. No browser is installed: the browsers are in the Docker image |
| `browser` and `visual` depend only on `changes`, same condition as `frontend` | ✅ | `ci.yml` |
| `ci-gate` needs all; a failed or cancelled entry turns it red | ✅, not seen in a real red run | §4.1: the script of the gate exits with 1 for `failure` and for `cancelled`. That GitHub gives a matrix job one of these results when an entry ends that way is GitHub's rule; no entry was broken on purpose to see it |
| Own artifact names, same action SHAs, same audit rule | ✅ | Five artifacts, `playwright-report-<project>` and `playwright-report-visual`. The SHAs and the audit step did not change |
| FU-039, 5 times in all four projects | ✅ | §4.1: 40 passed |
| Test counts add up to 1297 passed, 3 skipped | ✅ | §4.3 |

## 4. Verification — real results

### 4.1 Commands

```text
pnpm exec prettier --check .   All matched files use Prettier code style! (ci.yml checked as well)
pnpm typecheck                 exit 0
pnpm lint                      exit 0
pnpm lint:deps                 no dependency violations found (412 modules, 1291 dependencies cruised)
pnpm test:unit                 35 files, 874 passed

pnpm test:e2e tests/e2e/primitives.spec.ts -g "Tabs, " --repeat-each=5
                               Running 40 tests using 4 workers: 40 passed (2.2m)

The script of ci-gate, run locally with made-up results:
success success success success     exit 0
success skipped skipped skipped     exit 0
success success failure success     exit 1
success success cancelled success   exit 1
```

A full local `pnpm verify` was not run; the task says it is not needed.

### 4.2 UI Completion Report

N/A: no change of the UI. Visual baselines added or updated: 0.

### 4.3 CI results

[Run 51685700503](https://github.com/Moaz-Waell/WorkSim/actions/runs/51685700503) at `7c9a187`, first try.

**Test counts**, from `summary.json` in the artifact of each job:

| Job | Passed | Skipped | Failed |
|---|---|---|---|
| browser (chromium-paper) | 300 | 0 | 0 |
| browser (chromium-night) | 299 | 1 | 0 |
| browser (firefox-paper) | 299 | 1 | 0 |
| browser (webkit-paper) | 299 | 1 | 0 |
| visual (visual-paper 50, visual-night 50) | 100 | 0 | 0 |
| **Total** | **1297** | **3** | **0** |
| Last full run (PR #12, run 51680265385) | 1297 | 3 | 0 |

**Length of each job:**

| Job | Before (run 51680265385) | Now |
|---|---|---|
| changes | 0:05 | 0:05 |
| frontend | 25:00 | 1:05 |
| browser (chromium-paper) | – | 5:47 |
| browser (chromium-night) | – | 7:30 |
| browser (firefox-paper) | – | 9:30 |
| browser (webkit-paper) | – | 8:10 |
| visual | – | 3:36 |
| ci-gate | 0:02 | 0:02 |
| **All jobs added up** | **25:07** | **35:45** |

**Budgets** (KB, http build): landing 168.2 / 220 · dashboard 183.4 / 200 · workspace 183.5 / 300 · public portfolio 137.5 / 160.

| Check | Result |
|---|---|
| agent-docs | pass |
| protected-docs | pass |
| no-ai-attribution | pass |
| ci-gate (frontend, browser, visual) | pass |

The push of this report starts one more run. Its result is on the PR.

## 4b. Live checks (low-RAM machines)

Not needed.

## 5. Problems faced and fixes

None.

## 6. Unresolved issues / known limitations

| # | Issue | Impact | Suggested next step / owning task |
|---|---|---|---|
| 1 | The jobs add up to about 11 minutes more machine time, because each browser job makes its own two builds | None for the waiting time | None |
| 2 | A new host project in `playwright.config.ts` does not run in CI until it has an entry in the matrix | A project could be forgotten | A comment above the job says so |
| 3 | The audit step still reports 1 high and 1 moderate finding | Informational | FU-009 |

## 7. Manual human steps needed

- Review and merge PR #13.

## 8. Contract and architecture checks

- [x] No route, DTO, enum or error code touched
- [x] Boundary checks pass
- [x] Stayed inside the four files of the task; no package or lockfile change
- [x] No secrets or PII
- [x] No change of tokens, themes or motion
- [x] No AI attribution in any commit or the PR text

## 9. Proposed design changes and contract gaps (for the Architect)

| Proposal / gap | Reason | Affected docs |
|---|---|---|
| none | | |

## 10. Notes for the next task / reviewer

- `UI_PROGRESS.md` has only the edits that the task lists. It has no log entry in §3 for this task, and its "Last updated" line still says 2026-12-24.
- To run one CI entry locally: `pnpm test:e2e --project=firefox-paper`.
