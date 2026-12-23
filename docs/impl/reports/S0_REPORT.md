# S0 — Completion Report

| Field | Value |
|---|---|
| Task | S0 (FU-030) — Split the UI strings by area and add the parallel registries |
| Lane · pair | UI A · none (runs alone, before Pair 1) |
| Member | Moaz Wael |
| Agent / model | Claude Code — Opus 5.6 |
| Branch | `feat/FU-030-strings-split` |
| PR | https://github.com/Moaz-Waell/WorkSim/pull/8 |
| Rebased on `origin/dev` at | `60d0927` |
| Overall status | ✅ Done; one flaky spec is open as FU-033 (§6) |

## 1. Summary

- The 231 UI strings now live in 17 area files (landing 41, workspace 12, common 178, the other 14 empty). Same keys, same values.
- `strings/index.ts` merges them into `en` and exports `areas` for the test. `en.ts` is a one-line re-export, so no import site changed.
- Mock scenarios have a registry with 16 empty area files. `SimEngine.reset` and `load` call `createState`, which falls back to `createSeed` for an id that is not registered.
- 10 new unit tests; the 667 existing ones pass unedited.
- First load grows by 4 to 7 bytes per route. No visual baseline changed.
- `frontend/ui-progress/` is ready for the fragments of Pair 1.

## 2. Files created / edited

Paths are under `frontend/` unless stated.

| Path | Action | What changed |
|---|---|---|
| `src/content/strings/{admin,auth,board,catalog,certification,chat,common,dashboard,editor,landing,notifications,onboarding,portfolio,quiz,review,settings,workspace}.ts` | create | One export per area, with the rule about who adds keys |
| `src/content/strings/index.ts` | create | `areas`, `en`, `StringKey`; final |
| `src/content/strings/en.ts` | replace | Re-export of `./index` |
| `src/lib/api/adapters/mock/fixtures/scenarios/<area>.ts` (the same areas without `common`) | create | Empty `Scenarios` stubs |
| `src/lib/api/adapters/mock/fixtures/scenarios/{types,index}.ts` | create | `Scenarios`; `areas`, `createState`; final |
| `src/lib/api/adapters/mock/engine/sim-engine.ts` | edit | The import and the two `createSeed` calls |
| `tests/unit/strings.test.ts`, `tests/unit/scenarios.test.ts` | create | 3 and 7 tests |
| `ui-progress/README.md`, `ui-progress/.gitkeep` | create | Fragment template and three rules |
| `UI_PROGRESS.md` | edit | Header, S0 log entry, FU-030 done, FU-030b. The longer id made Prettier pad the whole §7 table again: read it with `git diff -w` |
| `docs/impl/reports/S0_REPORT.md` (repository root) | create | This report |

### Out-of-scope edits (files not in the scope fence)

| Path | Why it was necessary |
|---|---|
| none | |

## 3. Acceptance criteria

| AC | Status | Evidence |
|---|---|---|
| AC1 same 231 keys and values | ✅ | `zz-compare.test.ts > same strings` passed against `origin/dev`; file deleted, never committed |
| AC2 new tests pass, and catch a key in two areas | ✅ | §4.1, "Duplicate key on purpose" |
| AC3 only paths of §3.1 | ✅ | `git diff --name-only origin/dev...HEAD`: 44 files, all of §2 |
| AC4 the 667 existing unit tests pass, unedited | ✅ | 677 passed = 667 + 10; no existing test file in the diff |
| AC5 no baseline change, browser specs pass | ✅ in runs 1 and 3, ❌ in run 2 | No baseline change: `git diff --stat origin/dev -- tests/visual` prints nothing. Full runs in order: (1) 709 passed; (2) 708 passed, 1 failed (`theme.spec.ts:235`, webkit-paper, FU-033); (3) 709 passed. Isolated repeats: 60 on this branch and 60 on `origin/dev`, all passed (§4.1) |
| AC6 first load at most 0.1 KB above the baseline | ✅ | +4 to +7 bytes, §4.1 |
| AC7 `pnpm verify` and the PR checks are green | ✅ | `pnpm verify`: run 1 exit 0, run 2 exit 1, run 3 exit 0; PR checks in §4.3 |
| AC8 report and `UI_PROGRESS.md` | ✅ | This file; `UI_PROGRESS.md` §3 and §7 |

## 4. Verification — real results

### 4.1 Commands

Baseline before any edit, at `60d0927`:

```text
pnpm test:unit
 Test Files  23 passed (23)
      Tests  667 passed (667)
pnpm check:budgets
First load, KB gzip       http   mock  budget
✔ landing               162.6      –     220  /
✔ dashboard             171.8      –     200  /dashboard
✔ workspace             172.1      –     300  /w/[enrollmentId]
✘ public portfolio          –      –     160  /dev/shells/public for /portfolio/[slug]/[tab]
```

The last row needs a dev-tools build, which did not exist yet (task §0.5). It passes in the full run below.

Tests before the implementation:

```text
Error: Failed to resolve import "@/content/strings" from "tests/unit/strings.test.ts".
(scenarios.test.ts fails the same way on "…/fixtures/scenarios")
 Test Files  2 failed (2)
```

Comparison with the old strings, and the new tests:

```text
 ✓ tests/unit/zz-compare.test.ts > same strings
 Test Files  3 passed (3)
      Tests  11 passed (11)
```

Duplicate key on purpose (`nav.label` also in `admin.ts`, undone afterwards):

```text
 × defines no key in two areas
 +   "\"nav.label\" is in admin and common",
 × puts every key of every area into en
 AssertionError: expected [ 'nav.label', 'app.name', …(229) ] to have a length of 232 but got 231
```

Static checks and full run 1, at the code of `6d78e37`:

```text
pnpm exec prettier --check .   All matched files use Prettier code style!
pnpm typecheck                 exit 0
pnpm lint                      exit 0
pnpm lint:deps                 ✔ no dependency violations found (348 modules, 992 dependencies cruised)
pnpm test:unit                 25 files passed, 677 tests passed
pnpm verify                    exit 0
  3 skipped
  709 passed (8.9m)
First load, KB gzip       http   mock  budget
✔ landing               162.6  162.6     220  /
✔ dashboard             171.9  171.9     200  /dashboard
✔ workspace             172.1  172.2     300  /w/[enrollmentId]
✔ public portfolio      137.5  137.5     160  /dev/shells/public for /portfolio/[slug]/[tab]
```

Full run 2, at `903a699`. Only documentation files differ from run 1. `verify` stops at the first failing step, so the budgets did not run:

```text
pnpm verify                    exit 1
  1) [webkit-paper] › tests\e2e\theme.spec.ts:235:5 › switching with reducedMotion 'reduce' › is instant with the stored setting "off"
    Error: expect(received).toBe(expected) // Object.is equality
    Expected: "dark"
    Received: "light"
    > 248 |       await expect.poll(() => theme.current()).toBe("dark");
  1 failed
  3 skipped
  708 passed (8.7m)
```

The failing test alone, in webkit-paper. The filter also matches its twin for the setting "system", so each run has 60 repeats of both:

```text
playwright test tests/e2e/theme.spec.ts --project=webkit-paper -g "is instant with the stored setting" --repeat-each=60
this branch, 903a699   120 passed (1.8m)
origin/dev, 60d0927    120 passed (2.0m)
```

The failure did not come back, so its cause is likely, not proven: the click came before the theme button could answer. The trace shows the click 128 ms after the first check of the page passed, and no reaction in the 5 s after it. The repeats ran without the load of a full run, so they do not show whether S0 plays a part.

Full run 3, at `0914c36`, the tip that was pushed apart from this result (documentation only):

```text
pnpm verify                    exit 0
 Test Files  25 passed (25)
      Tests  677 passed (677)
  3 skipped
  709 passed (10.1m)
First load, KB gzip       http   mock  budget
✔ landing               162.6  162.6     220  /
✔ dashboard             171.9  171.9     200  /dashboard
✔ workspace             172.1  172.2     300  /w/[enrollmentId]
✔ public portfolio      137.5  137.5     160  /dev/shells/public for /portfolio/[slug]/[tab]
```

The dashboard reads 171.8 before and 171.9 after because of rounding. The same chunks in bytes (gzip, http build of `origin/dev` and of this branch):

| Route | Before | After | Difference |
|---|---|---|---|
| `/` | 166,483 | 166,490 | +7 |
| `/dashboard` | 175,971 | 175,977 | +6 |
| `/w/[enrollmentId]` | 176,257 | 176,261 | +4 |

### 4.2 UI Completion Report

**Result:** Done
**Playwright (runs 1 and 3; run 2 had one failure in webkit-paper, §4.1):** chromium-paper 162/162 · chromium-night 161/161 · firefox-paper 161/161 · webkit-paper 161/161 · visual-paper 32/32 · visual-night 32/32 · axe serious/critical: 0. The 3 skips are the crossfade test, which runs in chromium-paper only
**Unit tests:** 677/677 · **Typecheck / Lint / Boundaries:** pass · **Budgets:** landing 162.6 / 220 · dashboard 171.9 / 200 · workspace 172.1 / 300 · public portfolio 137.5 / 160
**Screens / components delivered:** none (refactor)
**Design review:** N/A, no visual change
**Deviations / decisions needed:** none
**Follow-ups:** FU-030b, FU-033
**Progress fragment:** not used; S0 is not part of a pair and edits `UI_PROGRESS.md` directly (task §3.1)

### 4.3 CI results (after the PR checks finished)

At `fc8a727`, first attempt, no job run again. Only this report changed after it.

| Check | Result |
|---|---|
| agent-docs | pass |
| protected-docs | pass |
| no-ai-attribution | pass |
| ci-gate | pass |
| frontend | pass, 15m14s: 677 unit tests; browser specs 709 passed, 3 skipped; budgets (http) landing 162.7, dashboard 171.9, workspace 172.2, public portfolio 137.5 ([run](https://github.com/Moaz-Waell/WorkSim/actions/runs/51237689209)) |

## 4b. Live checks (low-RAM machines)

Not needed: the browser specs ran on this machine.

## 5. Problems faced and fixes

| # | Problem | Root cause | Fix |
|---|---|---|---|
| 1 | The budget table suggested +0.1 KB on the dashboard, exactly the limit of AC6 | It rounds to one decimal | Built `origin/dev` again and compared bytes: +6 |
| 2 | `theme.spec.ts:235` failed once in WebKit in full run 2 | Likely, not proven: the click came before the button could answer | None here: the spec is outside the fence. FU-033 |
| 3 | In Git Bash, `cd frontend` returns an error on this machine | The fnm hook in the shell profile runs without `fnm env` | Used `builtin cd`; Node 22.24.0 was active all along. Nothing in the repository changed |

## 6. Unresolved issues / known limitations

| # | Issue | Impact | Suggested next step / owning task |
|---|---|---|---|
| 1 | Every page still loads the strings of all areas | First load grows with every screen | FU-030b, P12.2 |
| 2 | `theme.spec.ts:235` can fail in WebKit; cause not proven | A full run or CI can go red. If a real user can lose an early click too, the app has the problem | FU-033 |
| 3 | Untracked leftovers at the repository root, from before the app moved into `frontend/`: `.next/`, `.next-devtools/`, `.next-http/`, `next-env.d.ts`, `playwright-report/`, `test-results/`, `tests/` (only `tests/results/summary.json`), `tsconfig.tsbuildinfo` | None for the code; `git add -A` would commit them. Not staged and not deleted here | Moaz decides whether to delete them |

## 7. Manual human steps needed

- Shahd reviews and squash-merges the PR.

## 8. Contract and architecture checks

- [x] Routes, DTO fields, enum literals and error codes: none touched
- [x] Boundary checks pass (FE-R1 – FE-R8, `no-circular`)
- [x] Stayed inside the fence; no package or lockfile change
- [x] No secrets or PII in code, logs, fixtures, screenshots or commits
- [x] Tokens, themes, reduced motion: nothing visual changed
- [x] No AI attribution in any commit or the PR text

## 9. Proposed design changes and contract gaps (for the Architect)

| Proposal / gap | Reason | Affected docs |
|---|---|---|
| §2.10 (line 398) and the folder tree (line 814): name `src/content/strings/<area>.ts` and the final `index.ts` instead of `en.ts` | They still call `en.ts` the only strings file | `docs/spec/UI_FRONTEND_PLAN.md` |
| §4, point 2: "stubs (same areas)" → "stubs (the same areas without `common`, so 16)" | `common` is no screen, so it has no scenarios; S0 built 16 | `docs/impl/KICKOFF_PLAN.md` |
| FU-033, to be assigned: find out why the click at `theme.spec.ts:235` is lost in WebKit, and state whether a real user can also lose an early click on the theme button. If so, it is an app issue, not only a test issue. No fixed sleeps, no added retries, no skipped test | It failed once in full run 2. The trace and the logs are in `local/S0-fail/` on Moaz's machine | `frontend/UI_PROGRESS.md` §7 |
| Say "the strings files" instead of "en.ts" in the header comments of `src/content/strings/format.ts` and `src/content/landing.ts` | Still true through the re-export, but out of date; both files are outside the S0 fence. P1.2 may take `landing.ts` if its fence allows | none (code comments) |

## 10. Notes for the next task / reviewer

- New text goes in your own `src/content/strings/<area>.ts`; keep importing `en` from `@/content/strings/en`.
- New mock states go in your own `fixtures/scenarios/<area>.ts` as `"<area>.<name>": () => state`. `mock.reset("<area>.<name>")` then starts from it.
- Both `index.ts` files are final.
- `scenarios.test.ts` mocks the `auth` area inside one test only, so real `auth` scenarios will not collide with it.
