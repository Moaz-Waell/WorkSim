# WorkSim — Kickoff Plan: UI lane in parallel pairs

> **Repo path:** `docs/impl/KICKOFF_PLAN.md` (protected; changes only in `docs/*` PRs).
> **Status:** approved 2026-12-21 (DI-13 – DI-16, FU-028 option (a)). Source: the Architect's `claude/UI_PARALLEL_PLAN.md` in the Claude Project.
> **People:** lane **A = Moaz Wael** (`Moaz-Waell`, lead), lane **B = Shahd Osama** (`shahd-soud`, co-lead). Each runs one Claude Code task at a time on their own branch and machine; the other lead reviews and squash-merges. Youstina Mamdouh, Yassin Tamer and Ziad Ehab join at the Platform lane (H-04 for them then).
> **No requirement changes.** Task scopes and acceptance criteria are those of `docs/spec/UI_FRONTEND_PLAN.md` §5; this plan orders and fences them.
> The Platform lane (backend, worker, sandbox, proxy, compose) gets its own kickoff section at gate G0 of Platform Phase 0, after H-02.

---

## 1. Schedule

28 plan tasks remain plus one follow-up sweep: S0, fourteen pairs, then one closing task. The demo path of the plan's "prototype-first ordering" (P1.3, P2, P3, P4, P5, P6.1, P7, P8.2, P9.2) is complete at the end of **Pair 11**.

| Step | Lane A — Moaz | Lane B — Shahd | Why these two fit together |
|---|---|---|---|
| **S0** | **FU-030** strings split + parallel registries (§4) | reviews S0 | Removes the shared `en.ts` and seed hotspots before any pair |
| **1** | **P1.2** Landing motion & 3D | **P1.3** Auth flows | `(marketing)` vs `(session)/(auth)`; no shared feature code |
| **2** | **P2.2** Catalog & enrollment | **P2.1** Dashboard | Catalog writes enrollments; dashboard only reads them through the port |
| **3** | **P4.1** Workspace shell | **P3.1** Genesis stepper (stages 1 – 6) | Long chain starts early; onboarding lives in its own route |
| **4** | **P4.2** Kanban board | **P3.2** Shift step & completion | Board panel vs onboarding + one workspace slot file |
| **5** | **P5.1** Editor | **P4.3** Ticket detail & sprint drawer | Editor panel vs `@modal` ticket route + drawer |
| **6** | **P5.2** Console & runs | **P6.1** Chat core | Two different workspace panels |
| **7** | **P5.3** Sync, conflicts, Submit PR | **P6.2** Agent behaviour | Editor/console vs chat engine |
| **8** | **P7.1** Diff inspector | **P9.1** Settings | PR route vs settings route |
| **9** | **P7.2** Review loop | **P8.1** Events, pause, notifications | Joined only by the engine event bus (contract in §3) |
| **10** | **P8.2** Knowledge check & closure (+ metrics calculator) | **P10.1** Admin dashboard, users, audit | Learner vs admin shell |
| **11** | **P9.2** Public portfolio | **P10.2** Content & quotas | Public SSR vs admin |
| **12** | **P9.3** Owner preview | **P11.1** Booking & verification «C» | Portfolio vs certification |
| **13** | **P11.2** Proctor & secure exam «C» | **FU sweep** (FU-010, 013, 019, 021, 025, 027, 029 + open pair FUs) | Proctor/exam routes vs shells, theme, landing links |
| **14** | **P12.2** Cross-browser, visual, performance | **P12.1** Accessibility & keyboard | Config/baselines/budgets vs component a11y fixes |
| **15** | review | **P12.3** Critical path & handover (solo) | Needs everything merged |

Every task needs only tasks from earlier pairs (P3.2 ← P3.1; P4.2 / P5.1 / P6.1 ← P4.1; P4.3 ← P4.2; P5.2 → P5.3 → P7.1 → P7.2; P8.1 ← P4.2 + P6; P8.2 ← P4.2; P9.1 reuses P3.2's shift editor; P9.2 ← P8.2's calculator; P10.2 reuses P5.1's Monaco loader).

## 2. Entry conditions

| Before | Condition |
|---|---|
| S0 | Gate GH released (`ws-gh` tag on `main`); `dev` CI green (FU-032 merged) |
| Pair 1, P1.2 (lane A) | S0 merged. Acceptance uses **FU-028 option (a)**: the LCP element is the hero headline or the poster, and LCP ≤ 2.5 s (NFR-01) |
| Pair 1, P1.3 (lane B) | S0 merged **and** CD-28 amendment **Batch A** (G-UI-5 gaps 1 – 7, 24 → I-86 onwards) confirmed by the team and present in `docs/spec/SDD_04b9_Spec_API_Layer.md` |
| Every later pair | The previous pair-close PR merged; both Completion Reports pasted into the Claude Project |

## 3. Scope fences and hotspot owners

Paths are under `frontend/`. "Owns" = only that lane may edit it in that pair. Anything not listed for a lane is outside its fence. Every task may always add: its own specs under `tests/e2e/` and `tests/unit/`, its own visual baselines, its own strings area file, its own scenario module (`src/lib/api/adapters/mock/fixtures/scenarios/<area>.ts`), `docs/impl/reports/<ID>_REPORT.md` and `ui-progress/<ID>.md`.

**Standing owners (every pair unless the row says otherwise):** lane **A** owns `src/app/layout.tsx`, `package.json` + `pnpm-lock.yaml`, `next.config.ts`, `playwright.config.ts`, `tests/fixtures.ts`, `tests/servers.ts`, `scripts/check-budgets.mjs`, `src/features/shell/**`. **Nobody** edits `src/content/strings/index.ts`, `src/lib/api/adapters/mock/fixtures/scenarios/index.ts` (both final after S0), `src/styles/tokens.css` (protected), `UI_PROGRESS.md` (pair close only). No pair adds or upgrades a package (DI-15).

| Pair | Lane A owns | Lane B owns | Hotspots moved to B | Contract between them |
|---|---|---|---|---|
| 1 | `features/landing/**`, `app/(marketing)/**`, `public/landing/**`, budget row "landing" | `app/(session)/(auth)/**`, `app/(session)/suspended/**`, `features/auth/**`, `lib/session/**`, `mock/auth.ts`, new `mock/engine/identity.ts` | `features/shell/**` (unverified banner), `app/(session)/layout.tsx`, `mock/engine/sim-engine.ts` (register identity) | Landing CTAs keep linking to `/register` and `/sign-in`; B replaces P1.1's `/register` placeholder |
| 2 | `app/(session)/(app)/catalog/**`, `features/catalog/**`, `features/enrollment/**`, `mock/enrollment.ts`, new `mock/engine/enrollment-service.ts`, `sim-engine.ts`, `fixtures/seed.ts` | `app/(session)/(app)/dashboard/**`, `features/dashboard/**`, new `components/patterns/sprint-seal/**` | — | B reads enrollments only through `EnrollmentApi` hooks; dashboard states come from B's scenario module |
| 3 | `app/(session)/(workspace)/**`, `features/workspace/**`, `features/{board,editor,console,chat}/index.tsx` stubs, budget row "workspace" | `app/(session)/(app)/enrollments/[enrollmentId]/onboarding/**`, `features/onboarding/**` (incl. `ProjectDocsSheet`), onboarding ops in `mock/enrollment.ts` | `mock/enrollment.ts` | A's P4.1 adds: (1) panel registry `features/workspace/panels.tsx` lazily importing one stub per panel folder; (2) `@modal/default.tsx` slot in the workspace layout; (3) slot file `features/workspace/slots/project-docs.tsx` returning `null`; (4) `view-transition-name: worksim-sheet` on the workspace main container |
| 4 | `features/board/**`, `mock/kanban.ts`, `mock/engine/kanban-rules.ts`, scheduler/peer moves | `features/onboarding/**` (stage 7, MO-07, 3D-02), new `components/patterns/shift-window-editor/**`, `features/workspace/slots/project-docs.tsx` | — | B fills the slot file with `ProjectDocsSheet`; B's unfold ends on the `worksim-sheet` name set in Pair 3 |
| 5 | `features/editor/**`, `mock/workspace.ts` (working copies, files, autosave), Monaco loader | `app/(session)/(workspace)/w/[enrollmentId]/@modal/**`, `…/tickets/**`, `features/ticket/**`, `features/sprint/**` | — | B links from board cards through `next/link` only; does not edit `features/board/**` |
| 6 | `features/console/**`, new `mock/engine/sandbox-sim.ts` | `features/chat/**`, `mock/engine/realtime.ts` (bus + connection), chat ops | — | A reads working-copy files through `WorkspaceApi` (Pair 5) |
| 7 | `features/editor/**`, `features/console/**`, `app/(session)/(workspace)/w/[enrollmentId]/working-copies/**`, Submit PR (M-05) | `features/chat/**`, new `mock/engine/agent-responder.ts` | — | A moves the card to Code Review through `KanbanApi`, never by editing board code |
| 8 | `app/(session)/(workspace)/w/[enrollmentId]/pull-requests/**`, `features/review/**`, `mock/review.ts` | `app/(session)/(account)/settings/**`, `features/settings/**`, `mock/enrollment.ts` (withdraw), profile ops in `mock/auth.ts` | `mock/enrollment.ts`, `mock/auth.ts` | B reuses `shift-window-editor` unchanged |
| 9 | `features/review/**`, new `mock/engine/review-pipeline.ts`, `qa-sim.ts` | `features/notifications/**`, `features/events/**`, new `mock/engine/{event-engine,notification-service}.ts` | `features/shell/**` (bell popover, paused / off-shift banners) | A **publishes** `review.*` and `qa.*` events on the engine bus with the CD-03 payload types; B **subscribes** and turns them into notifications. Neither imports the other's engine file |
| 10 | `app/(session)/(workspace)/w/[enrollmentId]/knowledge-checks/**`, `app/(session)/(app)/enrollments/[enrollmentId]/complete/**`, `features/{quiz,closure}/**`, new `mock/engine/{quiz-service,metrics-calculator}.ts` | `app/(session)/(admin)/admin/{page,users,audit}/**`, `features/admin/{dashboard,users,audit}/**`, new `mock/admin.ts` | — | — |
| 11 | `app/(public)/portfolio/**`, `app/(public)/methodology/**`, `features/portfolio/**`, budget row "public portfolio" | `app/(session)/(admin)/admin/{content,quotas}/**`, `features/admin/{content,quotas}/**` | — | B lazy-loads Monaco through A's Pair 5 loader, unchanged |
| 12 | `app/(session)/(app)/portfolio/**`, `features/portfolio/owner/**` | `app/(session)/(app)/certification/**`, `app/(public)/verify/**`, `app/(session)/(admin)/admin/{centers,certificates}/**`, `features/certification/**`, new `mock/cert.ts` | — | — |
| 13 | `app/(session)/(proctor)/**`, the exam route group (plan §3.1 `(exam)`), `features/{proctor,exam}/**` | per-FU files: `lib/theme/**` (FU-010/019), `components/ui/table/**` (FU-013), landing links (FU-025/027), `fixtures/seed.ts` (FU-029), tab-sync (FU-021) | `features/shell/**`, `fixtures/seed.ts`, `features/landing/**` | — |
| 14 | `playwright.config.ts`, `tests/visual/**` baselines, `scripts/check-budgets.mjs`, route-level code splitting in `app/**/page.tsx` | `components/**` and `features/**/components/**` a11y fixes, `tests/a11y/**`, keyboard specs | — | B does not touch page files; A does not touch component internals |

If a task finds it needs a file outside its fence, it stops and writes the change in report §9; the Architect moves it to the next pair or tells the owner to add it.

## 4. S0 — FU-030 strings split + parallel registries (lane A, before Pair 1)

Branch `feat/FU-030-strings-split`, reviewer Shahd. Scope:

1. Split `src/content/strings/en.ts` into one file per area: `common.ts` (app, a11y, theme, action, state, status, field, toast, banner, key, system, …), `landing.ts`, `auth.ts`, `dashboard.ts`, `catalog.ts`, `onboarding.ts`, `workspace.ts`, `board.ts`, `editor.ts`, `chat.ts`, `review.ts`, `quiz.ts`, `notifications.ts`, `settings.ts`, `portfolio.ts`, `admin.ts`, `certification.ts` (future areas as empty typed objects). `index.ts` spreads them into `en` and keeps `StringKey`; every import site keeps working through a re-export from `en.ts`. Unit test: no key is defined in two areas; every key keeps its value.
2. Scenario registry: `src/lib/api/adapters/mock/fixtures/scenarios/<area>.ts` stubs (same areas) and `scenarios/index.ts` that lists them once, alphabetically, each entry separated by a comment line, so later tasks edit only their own area file.
3. `frontend/ui-progress/README.md` with the fragment template (§5) and an empty `.gitkeep`.
4. Bundle check: dashboard and workspace first-load JS must not grow (the per-route loading aim of FU-030 stays open as FU-030b if not reached).

## 5. Running a pair

1. The Architect issues **two task files** (one per lane) with the fence row pasted in. Each member saves theirs as `local/<ID>.md` and starts the agent from the repo root with launcher prompt 2 (`docs/templates/LAUNCHER_PROMPTS.md`). Both start from the same `origin/dev`.
2. Each agent finishes with `pnpm verify` green, `ui-progress/<ID>.md`, `docs/impl/reports/<ID>_REPORT.md` (UI Completion Report in §4) and a PR to `dev`.
3. **Merge order:** the first green and approved PR merges. The second runs `git fetch && git rebase origin/dev`, re-runs `pnpm verify`, pushes and asks for a fresh review (the push dismisses the old approval).
4. **Pair close** (Moaz, branch `chore/ui-pair-<n>-close`, label `pair-close`, Shahd approves): folds both fragments into `UI_PROGRESS.md` (§1 status, §3 task log, §4 – §9 rows), renumbers `FU-<ID>-<n>` to the next `FU-0xx`, deletes the fragments. The Architect provides this as a short third task file. Both reports are pasted into the Claude Project before the next pair is issued.

**Fragment template** (`frontend/ui-progress/<ID>.md`):

```markdown
# <ID> — <title> — Done | Partial | Blocked — YYYY-MM-DD — lane A|B — pair <n>
## §3 task log entry
(the plan §6.1 task-log block)
## Rows to add
### §4 Screen coverage · ### §5 Requirement coverage · ### §6 Mock engine coverage
### §7 Follow-ups (FU-<ID>-1, …) · ### §8 Decisions · ### §9 Contract gaps
```

## 6. Review checklist for the reviewing lead

- [ ] Diff stays inside the pair row (`git diff --name-only origin/dev...HEAD`); no `package.json` / lockfile change; no edit to `strings/index.ts`, `scenarios/index.ts`, `tokens.css`, `UI_PROGRESS.md`.
- [ ] CI: `agent-docs`, `protected-docs`, `no-ai-attribution`, `ci-gate` green.
- [ ] Report §4 has the Playwright summary per project, axe 0 serious/critical, unit totals, budgets.
- [ ] `ui-progress/<ID>.md` present; follow-ups numbered `FU-<ID>-n`.
- [ ] No AI attribution in commits or PR text.
- [ ] Never push to the author's branch: request changes; the author pushes the fix.
