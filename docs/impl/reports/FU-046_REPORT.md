# FU-046 — Completion Report

| Field | Value |
|---|---|
| Task | FU-046 — The mock engine shares its data between tabs |
| Lane · pair | UI B · none (follow-up of Pair 1) |
| Member | Shahd Osama |
| Agent / model | Claude Code — Opus 5.6 |
| Branch | `fix/FU-046-mock-tabs` |
| PR | https://github.com/Moaz-Waell/WorkSim/pull/14 |
| Rebased on `origin/dev` at | `4f06511` |
| Overall status | ✅ Done; the PR waits for its review |

## 1. Summary

- The saved state in IndexedDB is now the one truth. Every operation, and `reset`, `signInAs` and `signOut` of the dev hook, runs "load the latest, work, save" as one step that no other tab can interrupt (`navigator.locks`, with a queue inside the tab where it is missing or refused).
- Answer time, faults and the hashing of `prepare` stay outside the lock. Emails go out after the save.
- When the storage fails once, that tab goes on with its own copy in memory. It never loads or saves again, so it neither goes back to an older state nor undoes the work of the other tabs.
- The session is shared like a cookie. After a sign-out in one tab, the next request of the other opens M-14.
- `useMe` asks again each time the tab becomes visible while the email is not verified. No other query changed.
- One existing browser test needed one line, approved by Moaz Wael (§2, §5).

## 2. Files created / edited

| Path | Action | What changed |
|---|---|---|
| `frontend/src/lib/api/adapters/mock/engine/persistence.ts` | Edited | `load` and `save` report a failure instead of hiding it. New optional `exclusive`, which marks a storage that tabs share. Old versions are dropped once per page, not with each load |
| `frontend/src/lib/api/adapters/mock/engine/sim-engine.ts` | Edited | Each use of the state is one step in `exclusive`; `latest` and `keep` hold the rule for a storage that failed |
| `frontend/src/lib/api/query/use-me.ts` | Edited | `refetchOnWindowFocus` is `"always"` while the email is not verified |
| `frontend/tests/unit/sim.engine.test.ts` | Edited | 16 new cases; no existing case changed |
| `frontend/tests/unit/api.use-me.test.tsx` | New | 2 cases |
| `frontend/tests/e2e/mock-tabs.spec.ts` | New | 2 tests with two tabs |
| `frontend/ui-progress/FU-046.md`, this report | New | |

`mock/index.ts` and `dev-hook.ts` did not need a change.

### Out-of-scope edits (files not in the scope fence)

| Path | Why it was necessary |
|---|---|
| `frontend/tests/e2e/api.spec.ts` | One line, `await page.clock.resume();`, after `runFor(2_000)` in "shows nothing, then the skeleton after 300 ms, then the data", with a one-line comment. **Cause:** the test pauses the clock of the page. The engine now reads the saved state from storage after the answer time, which needs real time; TanStack Query then delivers the answer with `setTimeout(0)`, which never fires on a paused clock. **Approved by Moaz Wael on 2026-12-25.** No assertion, timeout or number changed; the line has its own commit |

## 3. Acceptance criteria

| AC | Status | Evidence |
|---|---|---|
| 1. The saved state is the one truth; a write is one step for all tabs, dev hook included | ✅ | `sim.engine.test.ts::two tabs on one store`, `::two tabs with their own modules` |
| 2. Latency, faults and `prepare` outside the lock; nothing asynchronous between the state and the end of the work; `SaveThenReject` saves; emails after the save | ✅ | `sim-engine.ts` (`run`); `::an email goes out after the save…`, `::a failed login in both counts twice` |
| 3. The three traps | ✅ | `::a tab on its own` (6 cases) |
| 4. The session is shared; M-14 in the other tab | ✅ | `mock-tabs.spec.ts::signing out in one tab…`; `::the session is shared like a cookie` |
| 5. `me` again when the tab becomes visible, only while not verified | ✅ | `api.use-me.test.tsx` |
| 6. Dev settings per tab, `STORAGE_VERSION` 5, no new package, contract, port or string | ✅ | Not in the diff |
| 7. Tests first, failing on the old code | ✅, five cases are guards | §4.1 |

## 4. Verification — real results

### 4.1 Commands

**New tests on the old code.** Red: 12 unit cases, and both browser tests in all four projects (8 of 8). Five unit cases were green already, because the old engine loaded only once. They guard the new code: memory loses nothing, a state that was never saved, a read during a failed save, an email after the save, no extra request for a verified user.

One unit case came later, after a review: "only the lock of the browser stands between two real tabs". The other cases share the queue of one module, so they would pass with a lock that locks nothing. This one loads the module once per tab, and it fails without the lock (checked with a temporary copy).

**Before the rebase**, on `3ea7f9e`. The parts of `pnpm verify` ran separately, some at the same time:

```text
pnpm typecheck / lint / lint:deps   exit 0
pnpm test:unit                      36 files, 891 passed
pnpm test:browser                   1301 passed, 4 failed, 3 skipped (32.5m)
                                    failed: api.spec.ts:25, once in each of the four projects (§5)
                                    visual baselines: all match
pnpm check:budgets                  landing 168.1/220, dashboard 183.4/200, workspace 183.6/300,
                                    public portfolio 137.5/160 (KB, mock build)
mock-tabs.spec.ts --repeat-each=5   40 passed, four projects
                                    (PW_DEV=1, against a production build of the dev-tools app made just before)
api.spec.ts:25, 3 times in four projects, on the same builds
                                    as it was: 12 of 12 failed; a copy with only the new line: 12 of 12 passed
```

**After the rebase**, on `4f06511`, with the line in `api.spec.ts`:

```text
pnpm exec prettier --check .   All matched files use Prettier code style!
pnpm typecheck                 exit 0
pnpm lint                      exit 0
pnpm lint:deps                 no dependency violations found (412 modules, 1291 dependencies cruised)
pnpm test:unit                 36 files, 892 passed
pnpm test:e2e tests/e2e/api.spec.ts tests/e2e/mock-tabs.spec.ts --repeat-each=5
                               160 passed (4.1m); in each of the four projects
                               30 of api.spec.ts and 10 of mock-tabs.spec.ts
```

The full browser suite was not repeated locally, as agreed: CI runs it (§4.3).

### 4.2 UI Completion Report

**Result:** Done
**Playwright:** chromium-paper 302/302 · chromium-night 301/301 · firefox-paper 301/301 · webkit-paper 301/301 · visual 100/100 (CI, §4.3) · axe serious/critical: 0 · console errors: 0
**Unit tests:** 892/892 (874 before) · **Typecheck / Lint / Boundaries:** pass · **Budgets:** met
**Screens / components delivered:** none; behaviour of the unverified banner and of M-14 with two tabs
**Design review:** N/A (no visual change); visual baselines added or updated: 0
**Deviations / decisions needed:** the line in `api.spec.ts` (§2)
**Follow-ups:** FU-046 closed; FU-021: shared state done, M-04 stays in P5.1
**Progress fragment:** `frontend/ui-progress/FU-046.md` written

### 4.3 CI results

[Run 51693587063](https://github.com/Moaz-Waell/WorkSim/actions/runs/51693587063) at `ff0806a`, first try.

| Job | Passed | Skipped | Failed | Flaky | Length |
|---|---|---|---|---|---|
| browser (chromium-paper) | 302 | 0 | 0 | 0 | 6:30 |
| browser (chromium-night) | 301 | 1 | 0 | 0 | 6:34 |
| browser (firefox-paper) | 301 | 1 | 0 | 0 | 8:35 |
| browser (webkit-paper) | 301 | 1 | 0 | 0 | 7:46 |
| visual | 100 | 0 | 0 | 0 | 4:22 |
| **Total** | **1305** | **3** | **0** | **0** | |

As expected: the 1297 of FU-048 and the two new tests in four projects.

**Budgets** (KB, mock build): landing 168.2 / 220 · dashboard 183.5 / 200 · workspace 183.6 / 300 · public portfolio 137.5 / 160.

| Check | Result |
|---|---|
| agent-docs | pass |
| protected-docs | pass |
| no-ai-attribution | pass |
| ci-gate (frontend, browser, visual) | pass |

The `ci` run of the first push, `a5b0211`, was cancelled by the next push (§5, row 3). The push of this report starts one more run. Its result is on the PR.

## 4b. Live checks (low-RAM machines)

Not needed.

## 5. Problems faced and fixes

| # | Problem | Root cause | Fix |
|---|---|---|---|
| 1 | `api.spec.ts:25` failed in all four projects | §2: a paused clock holds back the answer. Users are not affected, their clock does not stop. Loading before the answer time would avoid it, but a read could then return an old state | One line in the test, approved |
| 2 | A read took the lock twice and loaded the state twice (own first version) | Reads passed an empty `prepare` | Removed before the first commit |
| 3 | The first push had a progress fragment that was not formatted | A chained local command hid that Prettier had not formatted it | Formatted and pushed as `ff0806a` before CI had finished; no code or test changed |

## 6. Unresolved issues / known limitations

| # | Issue | Impact | Suggested next step / owning task |
|---|---|---|---|
| 1 | After a storage failure, nothing tells the user that the tab works on its own copy. A reload shows the shared state again, and the changes since the failure are gone | Mock only; before, such changes were lost on a reload too | None |
| 2 | `navigator.locks` exists only on `https` and `localhost`. Elsewhere each tab reads the latest state, but two writes at the very same time can overlap | Mock on a plain `http` address in a network | None |

## 7. Manual human steps needed

- Review and merge the PR.

## 8. Contract and architecture checks

- [x] No route, DTO, enum or error code touched
- [x] Boundary checks pass
- [x] Inside the scope fence, except for the approved line in §2; no package or lockfile change
- [x] No secrets or PII
- [x] No change of tokens, themes or motion
- [x] No AI attribution in any commit or the PR text

## 9. Proposed design changes and contract gaps (for the Architect)

| Proposal / gap | Reason | Affected docs |
|---|---|---|
| none | | |

## 10. Notes for the next task / reviewer

- A browser test that pauses the clock and waits for an answer of the mock must let the time run on (`page.clock.resume()`).
- A step inside `exclusive` must never call an operation of the engine: it would wait for itself.
- A custom `Persistence` without `exclusive`, as in `auth.identity.test.ts`, belongs to one engine, which loads it once.
- Playwright does not hide a tab in the background. `comeBackTo` in `mock-tabs.spec.ts` sends the visibility change itself.
- Sources: `refetchOnWindowFocus` as a function and `"always"`: TanStack Query docs, checked in the installed `query-core` 5.108.8.
