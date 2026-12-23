# WorkSim — UI Phase Parallel Execution Plan (two leads, P1.2 → P12.3)

> **Status:** **Approved 2026-12-21** (DI-13 – DI-16 and FU-028 option (a), §6). Starts after gate GH (`ws-gh`). The repository copy is `docs/impl/KICKOFF_PLAN.md` (H-03); CD-28 Batch A draft: `claude/SDD_04b9a_CD28_BatchA_Draft.md`.
> **Inputs:** `UI_FRONTEND_PLAN.md` v1.1 (repo copy canonical) §3 – §5, `frontend/UI_PROGRESS.md` (P0.1 – P1.1 done, FU-001 – FU-031), the repo tree at `ui/p1-1-landing`, `WORKSIM_REPO_SETUP_PLAN.md` (DI-01 – DI-12).
> **People:** lane **A = Moaz Wael** (lead), lane **B = Shahd Osama** (co-lead). Each runs one Claude Code prompt at a time on their own branch and machine; the other lead reviews and squash-merges.
> **No requirement changes.** Task scopes and acceptance criteria stay as in plan §5; this plan only orders them, fences them, and adds two pieces of scaffolding (S0, and four lines in the P4.1 prompt). No SRS Document Diff.

---

## 1. Schedule at a glance

28 plan tasks remain plus one follow-up sweep. Fourteen pairs, then one closing task. The demo path from the plan's "prototype-first ordering" (P1.3, P2, P3, P4, P5, P6.1, P7, P8.2, P9.2) is complete at the end of **Pair 11**.

| Step | Lane A — Moaz | Lane B — Shahd | Why these two fit together |
|---|---|---|---|
| **S0** | **FU-030** strings split + parallel registries (§3) | (reviews S0; finishes H-04) | Removes the shared `en.ts` and seed hotspots before any pair |
| **1** | **P1.2** Landing motion & 3D | **P1.3** Auth flows | `(marketing)` vs `(session)/(auth)`; no shared feature code |
| **2** | **P2.2** Catalog & enrollment | **P2.1** Dashboard | Catalog writes enrollments; dashboard only reads them through the port |
| **3** | **P4.1** Workspace shell | **P3.1** Genesis stepper (stages 1 – 6) | Long chain starts early; onboarding lives in its own route |
| **4** | **P4.2** Kanban board | **P3.2** Shift step & completion | Board panel file vs onboarding + one workspace slot file |
| **5** | **P5.1** Editor | **P4.3** Ticket detail & sprint drawer | Editor panel vs `@modal` ticket route + drawer |
| **6** | **P5.2** Console & runs | **P6.1** Chat core | Two different workspace panels |
| **7** | **P5.3** Sync, conflicts, Submit PR | **P6.2** Agent behaviour | Editor/console vs chat engine |
| **8** | **P7.1** Diff inspector | **P9.1** Settings | PR route vs settings route |
| **9** | **P7.2** Review loop | **P8.1** Events, pause, notifications | Joined only by the engine event bus (contract below) |
| **10** | **P8.2** Knowledge check & closure (+ metrics calculator) | **P10.1** Admin dashboard, users, audit | Learner vs admin shell |
| **11** | **P9.2** Public portfolio | **P10.2** Content & quotas | Public SSR vs admin |
| **12** | **P9.3** Owner preview | **P11.1** Booking & verification «C» | Portfolio vs certification |
| **13** | **P11.2** Proctor & secure exam «C» | **FU sweep** (FU-010, 013, 019, 021, 025, 027, 029 + any open pair FUs) | Proctor/exam routes vs shells, theme, landing links |
| **14** | **P12.2** Cross-browser, visual, performance | **P12.1** Accessibility & keyboard | Config/baselines/budgets vs component a11y fixes |
| **15** | review | **P12.3** Critical path & handover (solo) | Needs everything merged |

Lane totals: A = S0 + 14 tasks · B = 14 tasks + FU sweep. Dependencies are met at every step: each task only needs tasks from **earlier** pairs (checked against plan §3 – §5: P3.2 needs P3.1; P4.2 / P5.1 / P6.1 need P4.1; P4.3 needs P4.2; P5.2 → P5.3 → P7.1 → P7.2; P8.1 needs P4.2 + P6; P8.2 needs P4.2; P9.1 reuses P3.2's shift editor; P9.2 needs P8.2's calculator; P10.2 reuses P5.1's Monaco loader).

---

## 2. Per-pair scope fences and hotspot owners

Paths are under `frontend/`. "Owns" = only that lane may edit it in that pair. Anything not listed for a lane is outside its fence. Every task may always add: its own spec files under `tests/e2e/`, `tests/unit/`, its own visual baselines, its own strings area file, its own scenario module (§3), and `ui-progress/<ID>.md`.

**Standing owners (every pair unless the row says otherwise):** lane **A** owns `src/app/layout.tsx`, `package.json` + `pnpm-lock.yaml`, `next.config.ts`, `playwright.config.ts`, `tests/fixtures.ts`, `tests/servers.ts`, `scripts/check-budgets.mjs`, `src/features/shell/**`. **Nobody** edits `src/content/strings/index.ts`, `src/lib/api/adapters/mock/fixtures/scenarios/index.ts` (both final after S0), `src/styles/tokens.css` (protected), `UI_PROGRESS.md` (pair-close only). No pair adds a package: everything in plan §1.2 is already installed.

| Pair | Lane A owns | Lane B owns | Hotspots moved to B | Contract between them |
|---|---|---|---|---|
| 1 | `features/landing/**`, `app/(marketing)/**`, `public/landing/**`, budget row "landing" | `app/(session)/(auth)/**`, `app/(session)/suspended/**`, `features/auth/**`, `lib/session/**`, `mock/auth.ts`, new `mock/engine/identity.ts` | `features/shell/**` (unverified banner), `app/(session)/layout.tsx`, `mock/engine/sim-engine.ts` (register identity) | Landing CTAs keep linking to `/register` and `/sign-in`; B replaces P1.1's `/register` placeholder |
| 2 | `app/(session)/(app)/catalog/**`, `features/catalog/**`, `features/enrollment/**`, `mock/enrollment.ts`, new `mock/engine/enrollment-service.ts`, `sim-engine.ts`, `fixtures/seed.ts` | `app/(session)/(app)/dashboard/**`, `features/dashboard/**`, new `components/patterns/sprint-seal/**` | — | B reads enrollments only through existing `EnrollmentApi` hooks; dashboard states come from B's scenario module |
| 3 | `app/(session)/(workspace)/**`, `features/workspace/**`, `features/{board,editor,console,chat}/index.tsx` stubs, budget row "workspace" | `app/(session)/(app)/enrollments/[enrollmentId]/onboarding/**`, `features/onboarding/**` (incl. `ProjectDocsSheet`), onboarding ops in `mock/enrollment.ts` | `mock/enrollment.ts` | A's P4.1 prompt adds: (1) panel registry `features/workspace/panels.tsx` lazily importing one stub per panel folder; (2) `@modal/default.tsx` slot in the workspace layout; (3) slot file `features/workspace/slots/project-docs.tsx` returning `null`; (4) `view-transition-name: worksim-sheet` on the workspace main container |
| 4 | `features/board/**`, `mock/kanban.ts`, `mock/engine/kanban-rules.ts`, scheduler/peer moves | `features/onboarding/**` (stage 7, MO-07, 3D-02), new `components/patterns/shift-window-editor/**`, `features/workspace/slots/project-docs.tsx` | — | B fills the one slot file with `ProjectDocsSheet`; B's unfold ends on the `worksim-sheet` name set in Pair 3 |
| 5 | `features/editor/**`, `mock/workspace.ts` (working copies, files, autosave), Monaco loader | `app/(session)/(workspace)/w/[enrollmentId]/@modal/**`, `…/tickets/**`, `features/ticket/**`, `features/sprint/**` | — | B links from board cards through `next/link` only; does not edit `features/board/**` |
| 6 | `features/console/**`, new `mock/engine/sandbox-sim.ts` | `features/chat/**`, `mock/engine/realtime.ts` (bus + connection), chat ops | — | A reads working-copy files through `WorkspaceApi` (Pair 5) |
| 7 | `features/editor/**`, `features/console/**`, `app/(session)/(workspace)/w/[enrollmentId]/working-copies/**`, Submit PR (M-05) | `features/chat/**`, new `mock/engine/agent-responder.ts` | — | A moves the card to Code Review through `KanbanApi`, never by editing board code |
| 8 | `app/(session)/(workspace)/w/[enrollmentId]/pull-requests/**`, `features/review/**`, `mock/review.ts` | `app/(session)/(account)/settings/**`, `features/settings/**`, `mock/enrollment.ts` (withdraw), profile ops in `mock/auth.ts` | `mock/enrollment.ts`, `mock/auth.ts` | B reuses `shift-window-editor` unchanged |
| 9 | `features/review/**`, new `mock/engine/review-pipeline.ts`, `qa-sim.ts` | `features/notifications/**`, `features/events/**`, new `mock/engine/{event-engine,notification-service}.ts` | `features/shell/**` (bell popover, paused / off-shift banners) | A **publishes** `review.*` and `qa.*` events on the engine bus with the CD-03 payload types; B **subscribes** and turns them into notifications. Neither imports the other's engine file |
| 10 | `app/(session)/(workspace)/w/[enrollmentId]/knowledge-checks/**`, `app/(session)/(app)/enrollments/[enrollmentId]/complete/**`, `features/{quiz,closure}/**`, new `mock/engine/{quiz-service,metrics-calculator}.ts` | `app/(session)/(admin)/admin/{page,users,audit}/**`, `features/admin/{dashboard,users,audit}/**`, new `mock/admin.ts` | — | — |
| 11 | `app/(public)/portfolio/**`, `app/(public)/methodology/**`, `features/portfolio/**`, budget row "public portfolio" | `app/(session)/(admin)/admin/{content,quotas}/**`, `features/admin/{content,quotas}/**` | — | B lazy-loads Monaco through A's Pair 5 loader, unchanged |
| 12 | `app/(session)/(app)/portfolio/**`, `features/portfolio/owner/**` | `app/(session)/(app)/certification/**`, `app/(public)/verify/**`, `app/(session)/(admin)/admin/{centers,certificates}/**`, `features/certification/**`, new `mock/cert.ts` | — | — |
| 13 | `app/(session)/(proctor)/**`, the new exam route group (plan §3.1 `(exam)`), `features/{proctor,exam}/**` | per-FU files: `lib/theme/**` (FU-010/019), `components/ui/table/**` (FU-013), landing links (FU-025/027), `fixtures/seed.ts` (FU-029), tab-sync (FU-021) | `features/shell/**`, `fixtures/seed.ts`, `features/landing/**` | — |
| 14 | `playwright.config.ts`, `tests/visual/**` baselines, `scripts/check-budgets.mjs`, route-level code splitting in `app/**/page.tsx` | `components/**` and `features/**/components/**` a11y fixes, `tests/a11y/**`, keyboard specs | — | B does not touch page files; A does not touch component internals |

If a task discovers it needs a file outside its fence, it stops and writes the change in report §9; the Architect either moves it to the next pair or tells the owner to add it.

---

## 3. S0 — FU-030 strings split + parallel registries (Moaz, before Pair 1)

Branch `feat/FU-030-strings-split`, reviewer Shahd. One Claude Code prompt (issued after `ws-gh`). Scope:

1. Split `src/content/strings/en.ts` into one file per area — `common.ts` (app, a11y, theme, action, state, status, field, toast, banner, key, system, …), `landing.ts`, `auth.ts`, `dashboard.ts`, `catalog.ts`, `onboarding.ts`, `workspace.ts`, `board.ts`, `editor.ts`, `chat.ts`, `review.ts`, `quiz.ts`, `notifications.ts`, `settings.ts`, `portfolio.ts`, `admin.ts`, `certification.ts` — future areas as empty typed objects. `index.ts` spreads them into `en` and keeps `StringKey`; every import site keeps working through a re-export from `en.ts`. Unit test: no key is defined in two areas; every key keeps its value.
2. Scenario registry: `src/lib/api/adapters/mock/fixtures/scenarios/<area>.ts` stubs (same areas) and `scenarios/index.ts` that lists them **once**, alphabetically, each entry separated by a comment line, so later tasks only edit their own area file.
3. `frontend/ui-progress/README.md` with the fragment template (§4) and an empty `.gitkeep`.
4. Bundle check: dashboard and workspace first-load JS must not grow (FU-030's original aim, per-route loading, stays open as FU-030b if not reached).

---

## 4. Running a pair

1. The Architect issues **two prompts** (one per lane) with the fence rows above pasted in. Both start from the same `origin/dev`.
2. Each agent finishes with: `pnpm verify` green, `ui-progress/<ID>.md`, report (Completion Report = report §4), PR to `dev`.
3. **Merge order:** the first green and approved PR merges. The second runs `git fetch && git rebase origin/dev`, re-runs `pnpm verify`, pushes, and asks for a fresh review (the rebase dismisses the old approval).
4. **Pair close** (Moaz, branch `chore/ui-pair-<n>-close`, Shahd approves): folds both fragments into `UI_PROGRESS.md` (§1 status, §3 task log, §4 – §9 rows), renumbers `FU-<ID>-<n>` to the next `FU-0xx`, deletes the fragments. The Architect provides this as a short third prompt. Both Completion Reports are pasted into the Project before the next pair is issued.

**Fragment template** (`frontend/ui-progress/<ID>.md`):

```markdown
# <ID> — <title> — Done | Partial | Blocked — YYYY-MM-DD — lane A|B — pair <n>
## §3 task log entry
(the plan §6.1 task-log block)
## Rows to add
### §4 Screen coverage · ### §5 Requirement coverage · ### §6 Mock engine coverage
### §7 Follow-ups (FU-<ID>-1, …) · ### §8 Decisions · ### §9 Contract gaps
```

---

## 5. Entry conditions for Pair 1

**P1.3 (lane B) needs CD-28 amendment Batch A first.** The G-UI-5 audit (2026-12-19) found 31 operations missing from the CD-28 route catalogue; Batch A (gaps 1 – 7 and 24, the operations P1.3 needs) must be drafted as I-86+ in `SDD_04b9`, approved, and synced to `docs/spec/` before the P1.3 prompt is issued. The Architect drafts Batch A while gate GH runs, so it is ready for the H-03 docs PR. **Update 2026-12-21:** Batch A is confirmed (I-86 – I-93) and merged into the Project spec files. H-03 carries `SDD_04b9` at I-85; Batch A reaches `docs/spec/` after H-03 step 7 (§6: plain docs PR, or S0b under DI-17).

**FU-028 (lane A, P1.2).** P1.2's criterion "the poster is the LCP element" cannot hold: an inline SVG is never an LCP candidate, so the browser reports the headline. Options: **(a)** change the criterion to "LCP element is the hero headline or the poster, and LCP ≤ 2.5 s (NFR-01)" — no new files; **(b)** export the poster as one raster image per theme under `public/landing/`. **Recommendation: (a)** — it measures what NFR-01 asks for, keeps the landing budget, and avoids two binary assets to keep in sync with the tokens. The plan row changes in the H-03 or next `docs/*` PR.

---

## 6. Decisions (all approved 2026-12-21 as recommended; FU-028 = option (a); CD-28 Batch A confirmed 2026-12-21; DI-17 approved on condition)

| ID | Decision | Recommendation |
|---|---|---|
| DI-13 | Run the UI lane as **parallel pairs** (lane A Moaz, lane B Shahd) in the order of §1, with S0 first and a pair-close PR after each pair. Amends DI-10 (UI lane was one task at a time) | Yes |
| DI-14 | During a pair, agents write `frontend/ui-progress/<ID>.md` instead of editing `UI_PROGRESS.md`; follow-ups are `FU-<ID>-<n>` until the pair close renumbers them. Amends DI-08, which said to revisit "if the UI lane ever runs two tasks at once" | Yes |
| DI-15 | One owner per hotspot per pair (§2 standing owners + row overrides); registries are pre-built in S0 and P4.1 so tasks add files instead of editing shared ones; no package changes inside a pair | Yes |
| DI-16 | Gate GH for this phase: only Moaz and Shahd; H-03 Shahd → Moaz merges; H-05 Moaz → Shahd merges; H-04 for the other three when they join; **H-02 deferred to before Platform Phase 0** (the UI lane uses fakes only) | Yes |
| FU-028 | P1.2 LCP criterion | (a) headline or poster, LCP ≤ 2.5 s |
| — | CD-28 amendment Batch A (G-UI-5 gaps 1 – 7, 24 → I-86+) before the P1.3 prompt | **Confirmed 2026-12-21** (I-86 – I-93, Q-A1 – Q-A4) and merged into the Project spec files. It does **not** ride in the H-03 PR (H-03 carries `SDD_04b9` at I-85); it lands after Shahd's H-03 step 7 answer and her check of `UI_PROGRESS.md` §9 rows 1 – 7 and 24: code ⊆ doc → plain `docs/CD28-batch-A` PR, contract code in P1.3; both directions → DI-17 + S0b |
| DI-17 | *(conditional: in force only if H-03 step 7 shows that `frontend/tests/unit/api.routes.test.ts` checks every SDD_04b9 route against `routes.ts`)* Batch A reaches `dev` through task **S0b** on `docs/S0b-cd28-batch-a`, lane B (Shahd), parallel with S0: the nine `docs/spec` rows **and** the matching `contracts/` DTOs and error codes, `ports/` (`AuthApi` +4: `resendVerification`, `federatedStartUrl`, `pendingLink`, `linkFederated`; `EnrollmentApi` +3; `KanbanApi` +1), `adapters/http/routes.ts` (+9 rows) and `NotImplemented` mock stubs, in one PR, so the frontend job stays green. Touches no S0 hotspot (`strings/`, scenario registry) | Approved by the team 2026-12-21 on condition. **In force since 2026-12-23:** the test compares both directions; the PR is run from Moaz's account and Shahd reviews |
