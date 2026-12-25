# FU-040 — Completion Report

| Field | Value |
|---|---|
| Task | FU-040 — No jump in the landing story on a slow load |
| Lane · pair | UI A · none (runs alone, before Pair 2) |
| Member | Moaz Wael |
| Agent / model | Claude Code — Opus 5.6 |
| Branch | `fix/FU-040-story-switch` |
| PR | https://github.com/Moaz-Waell/WorkSim/pull/15 |
| Rebased on `origin/dev` at | `58572e8` (PR #14). The long local runs were made before that, on `4f06511` (§4.1) |
| Overall status | ✅ Done |

## 1. Summary

- On a slow load the story no longer changes its form while the reader is in it. The list stays until the reader has left the story and the scroll has ended.
- The text that the reader reads moves by 2 px at most. On the old code it moved by 250 to 769 px.
- CLS on a late load is 0 at each of the six steps, with the switch after leaving. It was up to 1.0.
- A resize, the motion setting and Back still switch at once and keep the step.
- Two side effects of the waiting list were found and fixed: a lost step with Back, and a lost keyboard focus (§5, rows 2 and 3).
- WebKit measurement: in 3 seconds the landing page gets 3 frames (median), a nearly empty page 167 (§4.4). Nothing was changed for it.

## 2. Files created / edited

Paths are under `frontend/` unless stated.

| Path | Action | What changed |
|---|---|---|
| `src/features/landing/motion/first-switch.ts` | create | `whenOutside`: loads the code, looks where the reader is, waits for the end of the scroll. `whenRestored`: waits after Back until the browser has put the reader back |
| `src/features/landing/motion/story-motion.tsx` | edit | Decides whether the first switch waits, and what ends the wait |
| `src/features/landing/motion/scroll-anchor.ts` | edit | `isInStory`, the rule of the task; `lookAtList`, taken out of `followList` |
| `src/features/landing/motion/story-timeline.tsx` | edit | Gives the focus back after GSAP has moved the story into its spacer |
| `src/features/landing/motion/use-landing-motion.ts` | edit | `usePageLoaded`, taken out of `useMotionAllowed`; `useHydrating` |
| `tests/e2e/landing-motion.spec.ts` | edit | 11 late-load cases changed, 9 tests new |
| `tests/unit/landing.first-switch.test.ts` | create | 12 tests, also for browsers without `scrollend` |
| `UI_PROGRESS.md` | edit | FU-040 done, FU-049 new, log entry. Prettier set the columns of the follow-up table again, so every row of it is in the diff; only these two have new text |
| `docs/impl/reports/FU-040_REPORT.md` (repository root) | create | This report |

### Out-of-scope edits (files not in the scope fence)

| Path | Why it was necessary |
|---|---|
| none | |

## 3. Acceptance criteria

Tests are in `tests/e2e/landing-motion.spec.ts`, group `the reader's place`, unless stated.

| Point of the task | Status | Evidence |
|---|---|---|
| 1 Not in the story: pin at once | ✅ | `is kept when the page loads late: the first step not reached yet`, `… the headline above the story`; assertions unchanged |
| 1 In the story: the list stays, and switches after leaving | ✅ | The other 11 cases of `is kept when the page loads late` |
| 1 `scrollend`, fallback without it | ✅ | `landing.first-switch.test.ts::finds the end of a scroll in a browser without scrollend` (150 ms without a scroll event) |
| 2 Code first, then look again | ✅ | `is kept when the reader is back before the code has arrived` |
| 3 Resize, motion setting, Back | ✅ | `is kept when the window changes while the list waits`, the same with "Always reduce", `… when a page that loaded narrow becomes wide`, `is kept with Back when the list was waiting`; all older cases unchanged |
| 4 The waiting list is complete | ✅ | `the list that waits is complete, and "Skip story" / "How it works" / "Metrics" leaves it`. A console error fails every test |
| 5 Text within 2 px, the story pins, right step on return | ✅ | The same 11 cases. Six leave upwards, five downwards |
| 5 CLS at most 0.1 at each step | ✅ | 0 in all 22 Chromium runs of `pnpm verify` (11 cases, two themes) |
| 5 1920×1200 pins | ✅ | `a large window that opens normally pins the story`. It also passes on the old code: it guards the rule |
| 6 WebKit frames | ✅ | §4.4 |
| 7 Hero `h1` | ✅ | FU-049, Low, P12.2 |
| No visual baseline changed | ✅ | `git diff origin/dev -- tests/visual` is empty |

"The next section 190 px below" is in the story by the new rule: its last 13 px are still below the header. So the list stays there too.

## 4. Verification — real results

### 4.1 Commands

**Tests first.** The new browser tests on the old code: 18 of 38 failed in Chromium, 19 in Firefox, 20 in WebKit. 18 of them in each browser are the cases of this task: the list was pinned and the text moved (in WebKit one of them ran into the time limit before that). The other 1 and 2 are `before` cases that ran into the time limit of 30 s in the first seconds, with nine browsers starting at once. They passed in every later run, with fewer browsers.

```text
Playwright Docker image v1.66.1-noble, CI=1, Node 22.23.5, 4 CPUs, 2 workers, xvfb 1920x1200x24   (on 4f06511)
The 13 late-load cases (11 changed) and the 9 new tests,
4 projects, --repeat-each=5                                     exit 0   440 passed (18.7m)

pnpm verify                                                     exit 0   (on 4f06511)
 Test Files  36 passed (36)
      Tests  886 passed (886)
  3 skipped
  1333 passed (22.8m)
First load, KB gzip       http   mock  budget
✔ landing               168.7  168.7     220  /
✔ dashboard             183.3  183.4     200  /dashboard
✔ workspace             183.4  183.5     300  /w/[enrollmentId]
✔ public portfolio      137.5  137.5     160  /dev/shells/public for /portfolio/[slug]/[tab]

After the rebase on 58572e8 (no file changed on both sides)
prettier, typecheck, lint           exit 0
lint:deps                           no dependency violations found (414 modules, 1294 dependencies cruised)
test:unit                           37 files, 904 passed
The browser tests on the rebased code run in CI (§4.3)
```

The Docker client on the computer was stopped once by a low-memory guard. The container was not touched and finished its run without a break.

### 4.2 UI Completion Report

**Result:** Done
**Playwright:** chromium-paper 309/309 · chromium-night 308/308 · firefox-paper 308/308 · webkit-paper 308/308 · visual 100/100 · axe serious/critical: 0 · console errors: 0. The 3 skips are the crossfade test, which runs in chromium-paper only
**Unit tests:** 886/886 · **Typecheck / Lint / Boundaries:** pass · **Budgets:** landing 168.7 / 220 KB (was 168.2)
**Screens / components delivered:** S-01 (`StoryMotion`)
**Design review:** N/A, no visual change
**Deviations / decisions needed:** §6, row 1
**Follow-ups:** FU-040 closed, FU-049 new
**Progress:** `frontend/UI_PROGRESS.md` (no pair is running)

### 4.3 CI results

[Run 51700233975](https://github.com/Moaz-Waell/WorkSim/actions/runs/51700233975) at `955e447`, green at the first try. This is the full browser run of the rebased code; it has the new tests of FU-046 as well.

| Check | Result |
|---|---|
| agent-docs | pass |
| protected-docs | pass |
| no-ai-attribution | pass |
| frontend | pass, 904 unit tests |
| browser (chromium-paper) | pass, 311 passed |
| browser (chromium-night) | pass, 310 passed, 1 skipped |
| browser (firefox-paper) | pass, 310 passed, 1 skipped |
| browser (webkit-paper) | pass, 310 passed, 1 skipped |
| visual | pass, 100 passed; landing 168.7 of 220 KB |
| ci-gate | pass |

The push of this report starts one more run. Its result is on the PR.

### 4.4 Frames in WebKit on the first load (measured only)

Playwright Docker image, 4 CPUs, production build, `webkit-paper` settings, motion on, nothing else running. 10 fresh browser starts for each page, in turn. The nearly empty page is one `h1` from a small local server. The frames of the first 3 seconds after the start of the page were counted with `requestAnimationFrame`.

| Median (lowest to highest) | Landing page | Nearly empty page |
|---|---|---|
| Frames in 3 s | 3 (1 to 4) | 167 (162 to 170) |
| Frames in the first 2 s | 2 (1 to 3) | 107 (102 to 110) |
| Longest gap | 922 ms (721 to 1385) | 230 ms (167 to 284) |
| Second longest gap | 796 ms (up to 905; one run had a single gap) | 23 ms (18 to 41) |
| Median gap | 759 ms (488 to 905) | 17 ms |
| Page loaded after | 1146 ms (922 to 2464) | 26 ms (18 to 53) |

- So the 3 frames of the hero test in P1.2 are normal for the landing page in this image. They do not come from a slow start of the browser: the empty page starts in the same browser and has only one gap above 50 ms.
- The page itself keeps WebKit busy. The likely reason is the 3D scene, drawn without a GPU. That was not tested, because the task only asks for the numbers.
- These numbers say nothing about a computer with a GPU.

## 4b. Live checks (low-RAM machines)

Not needed: every browser check ran on this computer and in Docker.

## 5. Problems faced and fixes

| # | Problem | Root cause | Fix |
|---|---|---|---|
| 1 | CLS was still 1.0 after a jump out of the story, although no text moved | After an instant jump `scrollend` comes in the same frame as the scroll. The story was pinned before that frame was painted, so Chromium counted the jump of the reader as a shift. With the wheel and with a smooth scroll it was 0 | The switch waits for two frames after the end of a scroll |
| 2 | Back to a page left while the list was waiting: "To Do" instead of "Code Review" | The browser restores the old scroll position 10 to 27 ms after the page is there. The story was pinned by then, and the position was one of the list | A page left as a list waits for that scroll, at most 1 s, and pins then |
| 3 | Shift+Tab to "Skip story" lost the focus | It scrolls above the story, so the story is pinned. GSAP then moves the story into its spacer, and the browser takes the focus from an element that moves. The old code had this on a late pin as well | The focus is given back after the pin. If its step is hidden, the story gets it, as before |
| 4 | In Chromium a resize did not end the wait | A first version used a listener in the capture phase; on `window` Chromium calls the listeners in the order in which they were added | The size of the window is compared instead; no order is needed |

No test had a timing weakness that had to be fixed after it was written. One new test was wrong and was corrected: it focused "Skip story" and expected to be still in the list.

## 6. Unresolved issues / known limitations

| # | Issue | Impact | Suggested next step / owning task |
|---|---|---|---|
| 1 | WebKit without a GPU paints 1 to 4 frames in the first 3 seconds of the landing page (§4.4) | Slow tests. Not known for real devices without a GPU | Decide whether it needs a follow-up; none was opened |
| 2 | A resize that does not change whether the story fits does not end the wait | None: nothing would switch in the old code either | None |
| 3 | The hero `h1` wraps when the real font arrives late | CLS 0.08, inside the limit | FU-049, P12.2 |
| 4 | If the code of the story cannot be loaded, the list stays, and the end of the next scroll tries again | None | None |

## 7. Manual human steps needed

- Review and merge the PR.

## 8. Contract and architecture checks

- [x] Routes, DTO fields, enum literals and error codes: none touched
- [x] Boundary checks pass (414 modules, 0 violations)
- [x] Stayed inside the file list of the task; no package or lockfile change
- [x] No secrets or PII in code, logs, fixtures, screenshots or commits
- [x] Tokens only; both themes; reduced motion (nothing changes there: no switch, no code)
- [x] No AI attribution in any commit or the PR text

## 9. Proposed design changes and contract gaps (for the Architect)

| Proposal / gap | Reason | Affected docs |
|---|---|---|
| none | | |

## 10. Notes for the next task / reviewer

- Start with `whenOutside` in `first-switch.ts`; the comment in `story-motion.tsx` says what ends the wait.
- A test that needs the pinned story on a late load has to leave the story first. The helpers `openLate`, `expectListStays`, `leaveList` and `comeBack` do that.
