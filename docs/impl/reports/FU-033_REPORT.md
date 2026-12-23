# FU-033 — Completion Report

| Field | Value |
|---|---|
| Task | FU-033 — Find and fix the lost theme click; FU-034 — limit the CI browser install |
| Lane · pair | UI A · none (runs alone, before Pair 1) |
| Member | Moaz Wael |
| Agent / model | Claude Code — Opus 5.6 |
| Branch | `fix/FU-033-theme-click` |
| PR | https://github.com/Moaz-Waell/WorkSim/pull/9 |
| Rebased on `origin/dev` at | `69aeaf9` (branch point; `dev` has not moved) |
| Overall status | ✅ Done |

## 1. Summary

- A click on the theme button can have no effect for two reasons, and both exist in WebKit and Chromium. **A:** it comes before React has hydrated the button, so the handler never runs. **B:** the button is hydrated but still holds the server value "system"; the handler runs, sets "light" again, and nothing changes.
- The saved trace of the original failure does not show for certain which one it was. It fits B better (§4.1).
- **B is fixed in the app:** the click now reads the stored theme (scope extended on 2026-12-23). **A is accepted** as a known limitation (§9).
- `theme.spec.ts` now waits for proof that the button works before its first click. That wait covers A and B.
- Real users could hit both. A lasts about 0.1 to 0.2 s on a fast connection, up to 1.5 s on a slow one and about 5.5 s on a very slow one. B lasted at most 63 ms.
- The browser install step in CI stops after 10 minutes (FU-034). On a local computer Playwright now uses a quarter of the cores.
- New follow-ups: FU-035 (specs without explicit proof of hydration) and FU-036 (tooltip specs in Firefox).

## 2. Files created / edited

| Path | Action | What changed |
|---|---|---|
| `frontend/tests/e2e/theme.spec.ts` | edit | `lightToggleReady` before four clicks, `systemToggleReady` before the fifth. The second is the wait that the tooltip test already had, now shared |
| `.github/workflows/ci.yml` | edit | One line: `timeout-minutes: 10` on the `playwright install` step |
| `frontend/src/components/patterns/theme-toggle-button.tsx` | edit | `onClick` works out the next theme from `themeStore.get()`, not from the rendered value |
| `frontend/tests/unit/theme-toggle.test.tsx` | create | One test: a click right after hydration goes on from the stored theme |
| `frontend/playwright.config.ts` | edit | `workers`: 25% of the cores locally, the default of Playwright in CI |
| `frontend/UI_PROGRESS.md` | edit | Header, log entry, FU-033 to FU-036, decisions in §8 |
| `docs/impl/reports/FU-033_REPORT.md` | create | This report |

The scope fence was extended on 2026-12-23 by `playwright.config.ts`, `theme-toggle-button.tsx` and one unit test. The temporary spec `zz-fu033.spec.ts` was deleted before the full runs and never committed.

### Out-of-scope edits (files not in the scope fence)

| Path | Why it was necessary |
|---|---|
| none | |

## 3. Acceptance criteria

| AC | Status | Evidence |
|---|---|---|
| AC1 the lost click is reproduced with delayed JavaScript | ✅, with one difference from the task | Lost in WebKit and Chromium when the click does not wait for the `load` event. With `page.goto("/")` exactly as in line 235 it is **not** lost, because `load` waits for the delayed files as well (§4.1, R1) |
| AC2 with the same delay, the fixed steps pass in WebKit | ✅ | §4.1, R3 |
| AC3 `theme.spec.ts` passes with `--repeat-each=20` | ✅ with 4 workers, ❌ with the default 8 | Four runs, all listed in §4.1 |
| AC4 one full `pnpm verify` is green | ✅ in run 2, ❌ in run 1 | §4.1; run 2 was approved after run 1 failed |
| AC5 no visual baseline and no file outside the fence changes | ✅ | `git diff --name-only origin/dev...HEAD` lists the files of §2 only |
| AC6 measurements of R4 and a recommendation | ✅ | §9 |
| AC7 all PR checks green, none re-run silently | ✅ at `440c300`, first attempt, no job run again | §4.3 |

## 4. Verification — real results

### 4.1 Commands

**R1 — old steps, JavaScript files 2 s late.** Times are `performance.now()` in the page.

```text
webkit-paper, goto waits for "commit"                     → theme stays light, test fails
  767 ms  click (trusted)            label="Theme: System" hydrated=false
 2222 ms  React listeners attached
 2465 ms  button hydrated            label="Theme: System"
 2472 ms  label="Theme: Light"
chromium-paper, the same                                  → theme stays light, test fails
  765 ms  click    2215 ms  listeners    2248 ms  hydrated    2252 ms  "Theme: Light"
webkit-paper, goto as in line 235 (waits for "load")      → theme goes dark, test passes
 2430 ms  hydrated    2437 ms  "Theme: Light"    2472 ms  click
```

So late files alone do not explain the original failure. There, `load` had ended about 420 ms before the button was last seen with its server label, which means that React hydrated after `load`.

**A and B apart.** A scripted hover, press and click at a chosen moment, 10 runs for each line. The handler always calls `preventDefault`, so the event shows whether it ran. The tooltip code loads on the first hover that React handles.

| Browser | Moment of the click | Handler ran | Theme after | Tooltip code requested |
|---|---|---|---|---|
| WebKit | A: before hydration | no, 10 of 10 | light | 189 to 225 ms after the click |
| Chromium | A: before hydration | no, 10 of 10 | light | 49 to 83 ms after the click |
| WebKit | B: hydrated, still "Theme: System" | yes, 10 of 10 | light | 0 to 1 ms before the click |
| Chromium | B: hydrated, still "Theme: System" | yes, 10 of 10 | light | 1 to 2 ms before the click |

These events come from a script. No real pointer click hit window B in these tests. In an earlier probe with a lone scripted click, WebKit switched to dark in window B, so B depends on the exact order of events.

**Which one was the original failure?** It cannot be proven from the saved trace:

```text
440232  goto done ("load")
440652  snapshot before the click: "Theme: System"
440668  "performing click action"
440675  tooltip code requested
440760  "click action done"
440772  snapshot after the click: "Theme: Light"
```

React handled the hover 7 ms after the click action began. That is the pattern of B. A would need the hydration to end within those few milliseconds, just after the click. The trace does not record when the click itself arrived, so A is unlikely but not excluded.

The unchanged steps did not fail again by themselves: 60 of 60 passed in WebKit with 16 busy threads. A run with 40 busy threads crashed pages and workers and was thrown away.

**R3 — the new wait, in WebKit and Chromium:** passes with files 2 s late and with React's scheduler held back for 2 s. In the same run the old steps still failed.

```text
✘ [webkit-paper]   R1 old steps, scripts 2 s late
✓ [webkit-paper]   R3 new wait, scripts 2 s late
✓ [webkit-paper]   H new wait, hydration 2 s late
```

**AC3 — `playwright test tests/e2e/theme.spec.ts --repeat-each=20`, every run:**

| # | Workers | Result | Note |
|---|---|---|---|
| 1 | 8 (default) | stopped at 876 of 880 | My own limit of 580 s ended it. No test had failed until then |
| 2 | 8 | 807 passed, 13 failed | Not valid: the computer went to standby from 14:59:09 to 17:28:34. The first failure is from 14:59:16, the others from the two minutes after it woke up |
| 3 | 8 | 818 passed, **2 failed**, 60 skipped (10.6 min) | "the toggle cycles…" in Firefox and in WebKit, both at the 30 s test limit. No assertion failed; every step was slow (one `goto` took 5.6 s) |
| 4 | 4 | **820 passed**, 60 skipped (7.9 min) | Exit code 0 |

The new wait is not the reason for run 3. The same test, old and new version side by side, 10 runs each with 4 workers: Firefox 5.9 s before and 5.7 s now, WebKit 4.3 s before and 4.6 s now. With 8 workers it takes 8 to 10 s. The 60 skips are the crossfade test, which runs in chromium-paper only.

**Cause B — the unit test before and after the fix.** The test hydrates the real server HTML with "light" stored, and clicks in a layout effect, which runs before React compares the store with the rendered value.

```text
before  × a click right after hydration goes on from the stored theme
          AssertionError: expected 'light' to be 'dark'
after   Test Files 2 passed (2), Tests 27 passed (27)      theme-toggle.test.tsx, theme.test.ts
```

**AC4 — every full `pnpm verify`:**

| # | Commit | Workers | Result |
|---|---|---|---|
| 1 | `f788cb0` | 8 (default) | ❌ exit 1. Unit 677 passed. Browser: 707 passed, **2 failed**, 3 skipped (9.1 min). Budgets did not run |
| 2 | `ec4c15b` | 4 (25%, committed) | ✅ exit 0. Unit 678 passed. Browser: 709 passed, 3 skipped (10.7 min). Budgets pass |

Run 1 failed in `primitives.spec.ts:334` and `:355`, both in firefox-paper: no tooltip within 5 s after the hover. Their traces are read in §9, FU-036.

```text
run 2, at ec4c15b
typecheck, lint, lint:deps   passed
test:unit                    Test Files 26 passed (26), Tests 678 passed (678)
test:browser                 Running 712 tests using 4 workers; 709 passed, 3 skipped (10.7m)
check:budgets
First load, KB gzip       http   mock  budget
✔ landing               162.6  162.6     220  /
✔ dashboard             171.9  171.9     200  /dashboard
✔ workspace             172.1  172.2     300  /w/[enrollmentId]
✔ public portfolio      137.5  137.5     160  /dev/shells/public for /portfolio/[slug]/[tab]
verify exit 0
```

### 4.2 UI Completion Report

**Result:** Done
**Playwright (run 2):** chromium-paper 162/162 · chromium-night 161/161 · firefox-paper 161/161 · webkit-paper 161/161 · visual-paper 32/32 · visual-night 32/32 · axe serious/critical: 0. The 3 skips are the crossfade test, which runs in chromium-paper only
**Unit tests:** 678/678 · **Typecheck / Lint / Boundaries:** pass · **Budgets:** landing 162.6 / 220 · dashboard 171.9 / 200 · workspace 172.1 / 300 · public portfolio 137.5 / 160
**Screens / components delivered:** none new; one fix in `ThemeToggleButton`
**Design review:** N/A, no visual change
**Deviations / decisions needed:** none open; decisions in §9
**Follow-ups:** FU-034 (done), FU-035 and FU-036 (new)
**Progress fragment:** not used; this task is not part of a pair and edits `UI_PROGRESS.md` directly (task §3)

### 4.3 CI results (after the PR checks finished)

At `440c300`, first attempt, no job run again. Only this report and `UI_PROGRESS.md` changed after it; the result of the run for that last commit is a comment on the PR.

| Check | Result |
|---|---|
| agent-docs | pass |
| protected-docs | pass |
| no-ai-attribution | pass |
| ci-gate | pass |
| frontend | pass, 17m31s: 678 unit tests; browser specs 709 passed, 3 skipped, with 2 workers; browser install 80 s; budgets (http) landing 162.7, dashboard 171.9, workspace 172.2, public portfolio 137.5 ([run](https://github.com/Moaz-Waell/WorkSim/actions/runs/51437405900)) |

## 4b. Live checks (low-RAM machines)

Not needed.

## 5. Problems faced and fixes

| # | Problem | Root cause | Fix |
|---|---|---|---|
| 1 | R1 did not lose the click with the exact steps of line 235 | `load` waits for the async scripts | Tested both forms, and the time between `load` and hydration separately |
| 2 | Standby during AC3 run 2 | The computer slept | A helper process kept it awake for the later runs; no setting was changed |
| 3 | I first took run 2 for a pass | The shell printed the exit code of `echo`, not of Playwright | Later runs return Playwright's own exit code |

## 6. Unresolved issues / known limitations

| # | Issue | Impact | Suggested next step / owning task |
|---|---|---|---|
| 1 | A click on the theme button before React has loaded does nothing (A) | Up to about 1.5 s on a slow network | Accepted, §9 |
| 2 | The two tooltip specs of run 1 can fail in Firefox when it is very slow | A full run can go red | FU-036 |
| 3 | "the toggle cycles…" reached the 30 s limit with 8 workers | A full local run could go red | The limit of 25% of the cores |

## 7. Manual human steps needed

- Shahd reviews and squash-merges the PR.

## 8. Contract and architecture checks

- [x] Routes, DTO fields, enum literals and error codes match CD-28 / CD-03 exactly (none touched)
- [x] Boundary checks pass (FE-R1 – FE-R8)
- [x] Stayed inside the fence; no package or lockfile change
- [x] No secrets or PII in code, logs, fixtures, screenshots or commits
- [x] Tokens only; both themes; reduced motion (no visual change)
- [x] No AI attribution in any commit or the PR text

## 9. Proposed design changes and contract gaps (for the Architect)

| # | Proposal / gap | Reason | Affected docs |
|---|---|---|---|
| 1 | **B: fixed here.** `onClick` of `ThemeToggleButton` works out the next theme from `themeStore.get()` | Decided 2026-12-23. The handler could hold "system" while "light" was stored | none |
| 2 | **A: accepted as a known limitation**, no app change | Decided 2026-12-23. The button works only after React has loaded, like every control that the server draws. A cure means more inline script or a button that looks disabled at first, for a setting that people change rarely | none |
| 3 | FU-035 (list below), priority Low, owner P12.2. Any earlier task that makes the server draw one of these shells must fix the affected specs itself | No line was found that can lose a click today | `frontend/UI_PROGRESS.md` §7 |
| 4 | FU-036 (findings below), priority Low, owner P12.2. Reopen as Medium if it fails with 4 workers or fewer, or in CI | The two failures of run 1; perhaps related to FU-031 | `frontend/UI_PROGRESS.md` §7 |

**R4 — measurements, before the fix of B.** Production http build, stored theme "light", 10 page loads per row, milliseconds as median (min–max). A = button visible until hydrated. B = hydrated until the label is "Theme: Light". A local proxy made the slow networks, the same for both browsers.

`/sign-in`, where the button is at the top of the page:

| Browser | Condition | A | B |
|---|---|---|---|
| WebKit | no throttling | 167 (147–199) | 31 (30–63) |
| WebKit | 150 ms, 1.6 Mbit/s | 180 (163–231) | 60 (30–63) |
| WebKit | 400 ms, 400 kbit/s | 134 (131–148) | 31 (30–32) |
| Chromium | no throttling | 55 (22–57) | 4 (4–5) |
| Chromium | 150 ms, 1.6 Mbit/s | 1278 (1253–1288) | 8 (4–8) |
| Chromium | 400 ms, 400 kbit/s | 5263 (5244–5277) | 9 (4–14) |
| Chromium | CPU 4× slower | 136 (126–155) | 54 (50–63) |
| Chromium | 150 ms, 1.6 Mbit/s, CPU 4× slower | 1517 (1487–1537) | 56 (51–57) |

`/`, where the button is in the footer, so a visitor has to scroll to it first:

| Browser | Condition | A | B |
|---|---|---|---|
| WebKit | no throttling | 173 (124–263) | 31 (30–32) |
| WebKit | 150 ms, 1.6 Mbit/s | 1465 (1449–1542) | 31 (30–31) |
| WebKit | 400 ms, 400 kbit/s | 5376 (5269–5447) | 31 (30–32) |
| Chromium | no throttling | 82 (67–85) | 6 (4–8) |
| Chromium | 150 ms, 1.6 Mbit/s | 1342 (1319–1351) | 4 (4–5) |
| Chromium | 400 ms, 400 kbit/s | 5468 (5459–5485) | 4 (4–4) |
| Chromium | CPU 4× slower | 377 (308–527) | 35 (30–42) |
| Chromium | 150 ms, 1.6 Mbit/s, CPU 4× slower | 1070 (1023–1136) | 30 (25–36) |

- On `/sign-in` with a slow network, WebKit paints the page late (after 2.0 s and 7.3 s), when most of the scripts are there. That is why its A is short.
- Playwright cannot slow down the CPU in WebKit, so those rows are Chromium only.
- "Hydrated" is the moment React attaches its data to the button. The script that watches for it runs all the time and adds a little load.

**FU-035 — specs that click, focus or press a key right after `page.goto` or a reload without explicit proof of hydration.** Found by reading. The HTML that the server sends for `/dashboard`, `/admin`, `/settings`, `/proctor` and `/w/enr-1` has no buttons at all (checked with `curl`). React draws those shells in the browser once the profile is there, with their handlers. So a visible button there is a hidden proof that React runs, and none of these clicks can be lost before hydration. They would become unsafe if a shell were drawn on the server.

| File and line | Action | Why it works today |
|---|---|---|
| `tests/e2e/session.spec.ts:110` | click on the theme button | Drawn in the browser; see below |
| `tests/e2e/bundles.spec.ts:48` | click on Help | Drawn in the browser |
| `tests/e2e/guards.spec.ts:135` | click on Try again | The error page is drawn in the browser |
| `tests/e2e/shells.spec.ts:51`, `:68`, `:92`, `:111`, `:151`, `:191` | focus, click, Tab | Drawn in the browser |
| `tests/e2e/shells.spec.ts:255`, called after the `goto` in line 270 | click on Account | Drawn in the browser |
| `tests/visual/shells.spec.ts:43`, `:75` | click, Enter | Drawn in the browser |
| `tests/e2e/system-pages.spec.ts:50` | click on Try again | The error page is drawn in the browser |
| `tests/e2e/api.spec.ts:60` | focus and Enter on Try again | Appears only after a request in the browser |
| `tests/e2e/landing.spec.ts:141` | mouse wheel | The header reads the scroll position when it hydrates |

Left out: plain links (also `landing.spec.ts:81` and `smoke.spec.ts:17`), and specs that already wait for proof (`openGallery`, the skeletons in `visual/design-system.spec.ts`, the catalog in `api.spec.ts` and `session.spec.ts`).

**`session.spec.ts:110` and the account theme.** The account theme always arrives before the click, because the shell is not drawn until the profile is there. In the seed it is "system", the same as on the device, so the click still gives "Theme: Light" and the test passes. Two cases would break it:

- An account that says "light": the button would show "Theme: Light", the click would give "Theme: Dark", and line 111 would fail.
- A click between the drawing of the button and the first run of the effect in `AccountThemeSync`: nobody listens for the choice yet, and the effect then puts the account value "system" back. This comes from reading the code; it was not reproduced or measured.

**FU-036 — the Firefox tooltip failures, read from the traces of run 1.** Nothing was changed for them. Times are from the end of the hover.

| Question | `primitives.spec.ts:355` | `primitives.spec.ts:334` |
|---|---|---|
| Did `pointerenter` reach the button? | Yes: its handler asked for the tooltip code during the hover | Yes, because the tooltip opened in the end while the focus was on another button. When it arrived: cannot tell. The hover colour was on the button after 0.1 s |
| Did the tooltip code load? | Yes, in 24 ms | Yes, already at the focus step before |
| Did a scroll follow the hover? | The scroll position is the same in every snapshot. An event without movement: cannot tell | The same |
| Did a `pointerleave` follow? | Cannot tell, the trace does not record it | Cannot tell |
| Did the tooltip open and close again? | No. It is in the screenshots from 1.3 s on and stays until the end | Cannot tell for sure. No screenshot shows it before 10.0 s; from then on it stays |

- In `:355` the tooltip was on the screen, but the assertion with its limit of 5 s still said "element(s) not found" when it ended, 10 s after the hover.
- In `:334` the tooltip came 0.1 s after the assertion had ended.
- In both, Firefox drew only about four pictures per second from about 0.7 s after the hover until the assertion ended, and then went back to its normal speed. Why it was so slow: cannot tell. Eight browsers ran at the same time.
- So the tooltip was late, or present but not seen by the test. It was not missing. FU-031 is also a tooltip in Firefox that a test did not find within 5 s; whether it has the same cause is not known.

## 10. Notes for the next task / reviewer

- Before the first click on the theme button after a `goto`, wait for the label "Theme: Light" or "Theme: Dark" if one is stored. With "system" the label proves nothing; use the focus and tooltip wait.
- The attributes on `<html>` (`data-reduce-motion`, `data-theme-source`) come from the inline script and never prove hydration.
- P1.3 puts forms on `/sign-in` and `/register`, which the server does draw. Input there before hydration has the same problem as window A.
- The raw logs, the temporary spec and the measuring script are in `local/` on Moaz's machine (`FU-033-*.log`, `zz-fu033.spec.ts.txt`, `fu033-r4.mjs`), the traces of the tooltip failures in `local/FU-036/`.
