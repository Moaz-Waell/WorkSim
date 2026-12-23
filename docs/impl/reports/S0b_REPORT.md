# S0b — Completion Report

| Field | Value |
|---|---|
| Task | S0b — CD-28 Batch A (I-86 – I-93): spec rows and frontend contracts |
| Lane · pair | UI setup, before Pair 1 (DI-17). Planned for lane B; run from Moaz's account, so Shahd reviews |
| Member | Moaz Wael |
| Agent / model | Claude, Opus 5.6 |
| Branch | `docs/S0b-cd28-batch-a` |
| PR | see the PR that carries this file |
| Rebased on `origin/dev` at | `703431c` |
| Overall status | ⚠️ Partial until CI has run the browser and budget checks (§4.3) |

## 1. Summary

- `SDD_04b9` moves from I-85 to I-93: 9 routes (51 → 60), 4 error codes, both panels, R-2, §6, §8, §9.
- `SDD_04b1a` gains the domain-only `FlowPurpose` (62 → 63 enumerations, 276 → 278 literals).
- Frontend contracts follow: 5 DTOs with a body, 8 port methods, 9 route rows, 4 error codes with messages.
- No screen, no mock behaviour, no package change. The new operations reject with `NotImplementedError` in both adapters; P1.3, P2.1 and P2.2 build them.
- DI-17 is in force: `api.routes.test.ts` compares the catalogue and `routes.ts` in both directions.

## 2. Files created / edited

| Path | Action | What changed |
|---|---|---|
| `docs/spec/SDD_04b9_Spec_API_Layer.md` | edit | Batch A, from the Project copy |
| `docs/spec/SDD_04b1a_Enumerations_Core_Types.md` | edit | `FlowPurpose` in CD-03b, counts |
| `docs/spec/README.md`, `docs/spec/UI_PARALLEL_PLAN.md` | edit | 444 classes, I-93; DI-17 in force |
| `docs/impl/progress_implementation.md` | edit | H-03 done, S0b row, DI-17, Batch A status, FU-032 closed |
| `frontend/UI_PROGRESS.md` | edit | G-UI-5 rows 1 – 7 and 24, FU-028 |
| `frontend/src/lib/api/contracts/{errors.ts,dto/*}` | edit | codes, `PendingLinkView`, `LinkRequest`, `EnrollmentCard`, `ShiftStatusView`, `SprintSummary` |
| `frontend/src/lib/api/ports/{auth,enrollment,kanban}.ts` | edit | +4, +3, +1 methods |
| `frontend/src/lib/api/adapters/http/routes.ts` | edit | +8 port routes, +1 navigation route |
| `frontend/src/lib/api/adapters/mock/kanban.ts` | edit | return type leaves out `sprints` |
| `frontend/src/content/strings/errors.ts` | edit | 4 messages |
| `frontend/tests/unit/{api.routes,contracts.enums,contracts.errors}.test.ts` | edit | new counts and I-93 codes |

### Out-of-scope edits (files not in the scope fence)

| Path | Why it was necessary |
|---|---|
| `src/content/strings/errors.ts` | `Record<ApiErrorCode, string>` does not compile without a message for each new code. `en.ts` is untouched |
| `src/lib/api/adapters/mock/kanban.ts` | One type: the mock says which operations it does not have yet |

## 3. Acceptance criteria

| AC | Status | Evidence |
|---|---|---|
| The nine Batch A rows are in `docs/spec` | ✅ | `api.routes.test.ts` "reads the whole specification": 60 |
| Contracts, ports and routes match them in both directions | ✅ | `api.routes.test.ts`, all tests |
| New error codes have the CD-28 status and a message | ✅ | `contracts.errors.test.ts` |
| Every enumeration is accounted for | ✅ | `contracts.enums.test.ts`: 59 + 4, 278 literals |
| G-UI-5 rows 1 – 7 and 24 match the batch | ✅ | compared with `SDD_04b9a` §1, no difference |
| Frontend CI job stays green | ⏳ | §4.3 |

## 4. Verification — real results

### 4.1 Commands

```text
before the code change   6 failed (60 routes, 63 enumerations and 34 codes in the spec, old counts in code)
pnpm test:unit           23 files, 667 passed (666 before, +1)
pnpm typecheck           pass
pnpm lint                pass, 0 warnings
pnpm lint:deps           no dependency violations (312 modules)
prettier --check .       pass
mermaid.parse            all panels of SDD_04b9 and SDD_04b1a parse
```

`pnpm check:budgets` and `pnpm test:browser` did not run locally: the build needs Google Fonts and the network of this machine blocks them. CI runs both.

### 4.3 CI results

See the checks of the PR.

## 5. Problems faced and fixes

| # | Problem | Root cause | Fix |
|---|---|---|---|
| 1 | `docs/spec` was half at I-85 and half at I-93 | The H-03 pack mixed copies from before and after the merge of Batch A | This PR updates the two files that were behind |
| 2 | Lines with only a space in the two spec files | Artefact of the older copy | Emptied, as in the Project. Review with "hide whitespace" |

## 6. Unresolved issues / known limitations

| # | Issue | Impact | Suggested next step / owning task |
|---|---|---|---|
| 1 | The new operations have no mock behaviour | None until a screen calls them | P1.3 (auth), P2.2 and P2.1 (enrollment, sprints) |

## 7. Manual human steps needed

- Shahd reviews and squash-merges.

## 8. Contract and architecture checks

- [x] Routes, DTO fields, enum literals and error codes match CD-28 / CD-03
- [x] Boundary checks pass
- [x] No package or lockfile change
- [x] No secrets or PII
- [x] No AI attribution in any commit or the PR text

## 9. Proposed design changes and contract gaps (for the Architect)

| Proposal / gap | Reason | Affected docs |
|---|---|---|
| `federatedCallback` has a route but no port method, and the port names `federatedStart` `federatedStartUrl` | As approved in `SDD_04b9a` §8. The test lists both exceptions by name, so nothing else can differ | none |
| `federatedStartUrl` returns `Promise<string>` | FE-R4, and `client.ts` loads the adapter on the first call | none |
| `donePoints` is always sent; for a closed sprint its meaning is open | `SDD_04b9a` §4 says "current sprint" without `[0..1]` | G-UI-4, before P2.1 |

## 10. Notes for the next task / reviewer

- S0 can run in parallel: this branch touches neither `en.ts` nor the scenario registry.
- P1.3 leaves `/sign-in?error=<key>` to the six keys of SDD_04b9 §5.
