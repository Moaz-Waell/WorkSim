# WorkSim UI — Progress Tracker

> Plan: docs/spec/UI_FRONTEND_PLAN.md (v1.1) · SRS rev. i · Last updated: 2026-12-19 · Current task: P0.3 · API mode: mock

## 1. Status Overview

| Phase                                            | Tasks | Done | Status      | Last Playwright run               |
| ------------------------------------------------ | ----- | ---- | ----------- | --------------------------------- |
| 0 — Foundations                                  | 6     | 3    | In progress | 2026-12-19: 211 passed, 3 skipped |
| 1 — Public & authentication                      | 3     | 0    | Not started | –                                 |
| 2 — Dashboard, catalog, enrollment               | 2     | 0    | Not started | –                                 |
| 3 — Project Genesis                              | 2     | 0    | Not started | –                                 |
| 4 — Workspace & board                            | 3     | 0    | Not started | –                                 |
| 5 — Editor & console                             | 3     | 0    | Not started | –                                 |
| 6 — Squad chat                                   | 2     | 0    | Not started | –                                 |
| 7 — Pull requests                                | 2     | 0    | Not started | –                                 |
| 8 — Sprint lifecycle                             | 2     | 0    | Not started | –                                 |
| 9 — Settings & portfolio                         | 3     | 0    | Not started | –                                 |
| 10 — Administration                              | 2     | 0    | Not started | –                                 |
| 11 — Certification «C» (Tier 2, kept by D-UI-09) | 2     | 0    | Not started | –                                 |
| 12 — Hardening                                   | 3     | 0    | Not started | –                                 |

## 2. Environment & Versions

Node.js 22.24.0 (`.nvmrc` = 22, `engines` = `>=22 <25`) · pnpm 12.30.1

| Package                    | Exact version | Type    |
| -------------------------- | ------------- | ------- |
| `@date-fns/tz`             | 1.5.0         | runtime |
| `@dnd-kit/core`            | 6.3.1         | runtime |
| `@dnd-kit/modifiers`       | 9.0.0         | runtime |
| `@dnd-kit/sortable`        | 10.0.0        | runtime |
| `@gsap/react`              | 2.1.2         | runtime |
| `@monaco-editor/react`     | 4.7.0         | runtime |
| `@phosphor-icons/react`    | 2.1.10        | runtime |
| `@react-three/drei`        | 10.7.9        | runtime |
| `@react-three/fiber`       | 9.8.2         | runtime |
| `@tanstack/react-query`    | 5.108.8       | runtime |
| `class-variance-authority` | 0.7.1         | runtime |
| `cmdk`                     | 1.1.1         | runtime |
| `clsx`                     | 2.1.1         | runtime |
| `date-fns`                 | 4.4.0         | runtime |
| `gsap`                     | 3.15.1        | runtime |
| `idb-keyval`               | 6.3.0         | runtime |
| `mermaid`                  | 13.0.0        | runtime |
| `motion`                   | 15.0.3        | runtime |
| `next`                     | 16.5.2        | runtime |
| `radix-ui`                 | 1.9.1         | runtime |
| `react`                    | 19.3.1        | runtime |
| `react-dom`                | 19.3.1        | runtime |
| `react-hook-form`          | 7.93.0        | runtime |
| `react-markdown`           | 10.1.0        | runtime |
| `react-resizable-panels`   | 4.27.5        | runtime |
| `react-zoom-pan-pinch`     | 4.4.0         | runtime |
| `recharts`                 | 3.11.3        | runtime |
| `rehype-sanitize`          | 6.0.0         | runtime |
| `shiki`                    | 4.6.1         | runtime |
| `sonner`                   | 2.0.8         | runtime |
| `tailwind-merge`           | 3.7.3         | runtime |
| `three`                    | 0.187.0       | runtime |
| `tw-animate-css`           | 1.5.0         | runtime |
| `zod`                      | 4.6.7         | runtime |
| `zustand`                  | 5.1.0         | runtime |
| `@axe-core/playwright`     | 4.14.1        | dev     |
| `@playwright/test`         | 1.66.1        | dev     |
| `@tailwindcss/postcss`     | 4.3.5         | dev     |
| `@testing-library/react`   | 16.3.3        | dev     |
| `@types/node`              | 22.20.8       | dev     |
| `@types/react`             | 19.3.4        | dev     |
| `@types/react-dom`         | 19.3.0        | dev     |
| `@types/three`             | 0.187.0       | dev     |
| `dependency-cruiser`       | 18.9.1        | dev     |
| `eslint`                   | 9.39.5        | dev     |
| `eslint-config-next`       | 16.5.2        | dev     |
| `eslint-plugin-jsx-a11y`   | 6.10.2        | dev     |
| `jsdom`                    | 31.3.0        | dev     |
| `prettier`                 | 3.10.3        | dev     |
| `shadcn`                   | 4.24.1        | dev     |
| `tailwindcss`              | 4.3.5         | dev     |
| `typescript`               | 5.9.3         | dev     |
| `typescript-eslint`        | 8.76.0        | dev     |
| `vitest`                   | 5.1.2         | dev     |

P0.2 and P0.3 added no packages: `@phosphor-icons/react` and `cmdk` were already pinned in P0.1. In use so far: `next`, `react`, `react-dom`, `radix-ui`, `cmdk`, `@phosphor-icons/react` and the styling packages (`tw-animate-css`, `clsx`, `tailwind-merge`). The other runtime packages are installed but not used yet.

| Font (`next/font/google`, self-hosted at build) | Axes       | Fallback metrics                                                    |
| ----------------------------------------------- | ---------- | ------------------------------------------------------------------- |
| Archivo                                         | wght, wdth | Generated by next/font                                              |
| Atkinson Hyperlegible Next (Google Fonts v7)    | wght       | Measured by hand in `src/styles/typography.css`: next/font has none |
| Atkinson Hyperlegible Mono (Google Fonts v8)    | wght       | Measured by hand in `src/styles/typography.css`: next/font has none |

To open `/dev/design-system`, set `NEXT_PUBLIC_DEV_TOOLS=1` in `.env.local` and run `pnpm dev`.

| Playwright browser | Version                   |
| ------------------ | ------------------------- |
| Chromium           | 161.0.8219.4 (build 1260) |
| Firefox            | 162.0.1 (build 1589)      |
| WebKit             | 27.2 (build 2413)         |

| #    | Skill / MCP server                                   | Status                                                                                                                                               | Where                                                            |
| ---- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| K-1  | Impeccable 4.13.16                                   | Installed. Its design hook is active only on the machine that installed it, because the installer writes it to `settings.local.json` (FU-003)        | `.claude/skills/impeccable`, `.claude/agents`                    |
| K-2  | unslop (`unslop@heydamir`)                           | Not in project settings; each person installs it before P1.1 (steps below). Reviewed commit: `7b01aa91a3f0074dadc00d6d4b3d098ab12dcbfd` (2026-12-18) | User settings                                                    |
| K-3  | frontend-design                                      | Already installed                                                                                                                                    | Claude Code plugin                                               |
| K-4  | make-interfaces-feel-better                          | Installed. Reviewed commit: `2a1d3affe5ba207b68e084feef52b3254e9f7485` (2026-12-18)                                                                  | `.claude/skills/make-interfaces-feel-better`, `skills-lock.json` |
| K-4  | emil-design-eng (replaces `emil-design-engineering`) | Installed from the author's repository. Reviewed commit: `82d613b20ae1ef6e8c1951232d8f8edabf784f95` (2026-12-17)                                     | `.claude/skills/emil-design-eng`, `skills-lock.json`             |
| K-4  | web-animation-design, ui-animation                   | **Not available**: no source published by an author that can be pinned (§8)                                                                          | –                                                                |
| K-5  | web-design-guidelines                                | Installed. Reviewed commit: `18e8440f8e9eebe072fe1617bf19af957e942a97` (2026-12-11)                                                                  | `.claude/skills/web-design-guidelines`, `skills-lock.json`       |
| K-6  | audit-as-a11y-eng                                    | Installed. Reviewed commit: `11024cd8437aae061463348d4f1f6f3f0bd8e3b3` (2026-04-16)                                                                  | `.claude/skills/audit-as-a11y-eng`, `skills-lock.json`           |
| K-6  | accessibility-review (design plugin)                 | Installed. Reviewed commit: `cda82fc853026cda5cfac488ea6d931cf5c89859` (2026-12-18)                                                                  | `.claude/skills/accessibility-review`, `skills-lock.json`        |
| K-7  | GSAP skills: core, react, scrolltrigger, plugins     | Installed. Reviewed commit: `aed9cfd3277740755f6bfc1155c7aa645403b760` (2026-04-21)                                                                  | `.claude/skills/gsap-*`, `skills-lock.json`                      |
| K-8  | Motion docs MCP                                      | Configured, server answers; needs approval in Claude Code (FU-001)                                                                                   | `.mcp.json`                                                      |
| K-9  | threejs-react-three-fiber                            | Installed. Reviewed commit: `0e181866f095b5f06d005133876e926515390d95` (2026-10-19)                                                                  | `.claude/skills/threejs-react-three-fiber`, `skills-lock.json`   |
| K-10 | Playwright MCP 0.0.88 (`--caps=testing`)             | Configured, server starts with 30 tools; needs approval in Claude Code (FU-001)                                                                      | `.mcp.json`                                                      |
| K-11 | Next.js DevTools MCP 0.4.2                           | Configured, server starts with 4 tools; needs approval in Claude Code (FU-001)                                                                       | `.mcp.json`                                                      |

**K-7 and K-9 review (2026-12-19).** The installed skills are five `SKILL.md` files, identical to the reviewed commits. They are Markdown only: no scripts, hooks, MCP servers or hidden text, and nothing in them runs or downloads by itself. Points to watch when following their advice:

- `gsap-react` and `gsap-plugins` suggest `npm install gsap` and `npm install @gsap/react`. Do not run them: both packages are already pinned in `package.json`.
- The React Three Fiber examples include drei features that download files in the visitor's browser: `useGLTF` gets its Draco decoder from gstatic by default, and `<Environment preset>` loads a remote HDR file. Self-host these files or leave the features out.
- `gsap-core` and `gsap-plugins` document bounce, elastic and overshoot easing, which WS-SLOP-08 bans. The plan wins.

**K-4 to K-6 review (2026-12-19).** Fifteen text files, identical to the reviewed commits: Markdown plus one YAML file with display names. No scripts, hooks, MCP servers or network steps. Installed with `skills` 1.11.0, for example `npx skills@1.11.0 add "https://github.com/Recusive/Skills#11024cd8437aae061463348d4f1f6f3f0bd8e3b3" --skill audit-as-a11y-eng`; never `npx skills update`. Where their advice differs, the plan wins:

- Press scaling, blur and springs wait for the motion tokens (P0.4), and WS-SLOP-08 bans bounce.
- `make-interfaces-feel-better` suggests pure black and white image outlines and concentric radii; WS-SLOP-09 and §2.5 decide.
- `web-design-guidelines` asks for Title Case labels; the dictionary in §2.10 decides.
- `accessibility-review` quotes 44 px targets (WCAG AAA); the plan's floor is 24 px (§4.7).
- `audit-as-a11y-eng` writes its report to `reviews/`; findings go in the Completion Report instead.

**unslop, per-person install (Phase 1 exit criterion).** Run once, outside the project settings:

```bash
claude plugin marketplace remove heydamir   # "not found" is fine on a first install
claude plugin marketplace add "heydamir/unslop#7b01aa91a3f0074dadc00d6d4b3d098ab12dcbfd"
claude plugin install unslop@heydamir --scope user
claude plugin list                          # must show unslop version 7b01aa91a3f0
```

Review of that commit: one skill with reference files and images, plus three Node.js scripts (`snapshot.mjs`, `story.mjs`, `story-path.mjs`). No hooks, MCP servers, commands or agents, and no release tags. The scripts run only when the skill calls them: they open a page in Playwright, write files to the given output path, and `story.mjs` also serves files on localhost and runs `ffmpeg`. To move to a newer commit, review the diff first, then change the SHA here. Use it for audits only; where its advice differs from the plan (uppercase labels, heading weights, Lucide icons), the plan wins.

## 3. Task Log (newest first)

### P0.3 — Primitives — Done — 2026-12-19

- Scope delivered: the restyled primitives of plan §2.9, their shared strings and a gallery section for each one, with forced states (`data-force`) so that snapshots need no pointer; P0.2 decisions closed and five review skills installed (first commit)
- Screens / components: S-75 (tokens and primitives); Button, IconButton, Field, Input, Textarea, Select, Combobox, Checkbox, Switch, ToggleGroup, Tabs, Tooltip, Popover, Dialog, Sheet, Kbd, Avatar, Badge, CountBadge, Table
- Requirements covered: UI-02 (states), UI-12 (field errors), UI-36 (blocked buttons), UI-55 (switch words), UI-68 (focus, keyboard), UI-69 (platform keys), NFR-21; all partial until the screens use them
- Files changed: `src/components/ui` (22 new), `src/app/dev/design-system` (3 new, 2 changed), `src/content/strings` (2), `src/components/patterns` (1), `src/app` (1), `src/styles` (1), `tests/` (unit 2, e2e 1, visual 1), `DESIGN.md`, `UI_PROGRESS.md`
- Playwright (two runs, `tests/e2e` and `tests/visual`; unexpected 0, flaky 0): chromium-paper 61/61 · chromium-night 60/60 · firefox-paper 45/45 · webkit-paper 45/45. The 3 skips are the crossfade test, which runs in chromium-paper only; axe: serious/critical = 0 on the page and on each open panel; visual baselines added: 56, replacing the 2 of the token page
- Unit tests: 164/164
- Design review: Impeccable critique (one context, no sub-agents) and audit 18/20; no P0. Fixed: typing on a closed Combobox lost the first letter (P1), a tooltip closed when Tab scrolled its control into view (P1), disabled Switch word below 4.5:1 (P1), weekday names that did not match the visible text (P1), danger hover turning purple (P2), fields stretched in a grid row and the counter squeezing the error (P2), square focus ring on underline tabs (P3). Left: disabled text at 4.3:1 (exempt in WCAG), and the notes of P0.2. WS-SLOP 15/15
- Deviations from plan: listed in §8
- Follow-ups: FU-013, FU-014

### P0.2 follow-up — Reduce motion, crossfade test, doctor — Done — 2026-12-19

- Scope delivered: two-value Reduce motion setting with migration; browser test for the crossfade fallback; Components section in `DESIGN.md`; plan synced with the Project copy
- Screens / components: none new
- Requirements covered: NFR-21 (reduced motion; partial)
- Files changed: `src/lib/theme` (2), `src/styles` (1), `tests/` (3), `DESIGN.md`, `UI_PROGRESS.md`, the plan
- Playwright (two runs: `tests/e2e` expected 73, skipped 3; `tests/visual` expected 12; unexpected 0, flaky 0): chromium-paper 25/25 · chromium-night 24/24 · firefox-paper 18/18 · webkit-paper 18/18. The 3 skips are the crossfade test, which runs in chromium-paper only; axe: serious/critical = 0; visual baselines added/updated: 0
- Unit tests: 130/130
- Design review: `/impeccable doctor`, 2 findings: 1 fixed, 1 open (§8). No visual change
- Deviations from plan: none new
- Follow-ups: FU-012 extended

### P0.2 — Tokens, fonts, themes — Done — 2026-12-19

- Scope delivered: colour, elevation, radius, spacing, breakpoint and z-index tokens; Tailwind mapping with the default palette, sizes, radii and shadows removed; three self-hosted fonts and the 14 `type-*` utilities; theme script, store, toggle and reveal; reduce-motion setting (stored and applied; its control is part of Settings); token page
- Screens / components: S-75 (tokens section only), ThemeToggle, ThemeSync
- Requirements covered: UI-03 (partial: the account copy needs P0.5), UI-04 (type scale), NFR-21 (contrast, reduced motion; partial)
- Files changed: `src/styles` (3), `src/design` (2), `src/lib` (5), `src/components/patterns` (2), `src/app` (5), `src/content` (1), `tests/` (unit 5, e2e 4, visual 2 + 6 baselines, support 3, shared 2), root config and docs
- Playwright (`tests/results/summary.json`: expected 80, unexpected 0, flaky 0, skipped 0): chromium-paper 23/23 · chromium-night 23/23 · firefox-paper 17/17 · webkit-paper 17/17; axe: serious/critical = 0; visual baselines added/updated: 6 (`tests/visual/__screenshots__/`)
- Unit tests: 126/126
- Design review: Impeccable critique (one context, no sub-agents) and audit 19/20; no P0 or P1. Fixed: OKLCH values breaking inside a number at 360 px (P2), doubled hairline on the Night tooltip (P2), brand name shown as "WORKSIM" (P3), incomplete type scale in DESIGN.md (P2). Detector warnings left, all intended: two metric-fallback font names, the skip link growing on focus, and `--token` names counted as em-dashes. WS-SLOP 15/15
- Deviations from plan: listed in §8
- Follow-ups: FU-010 to FU-012

### P0.1 — Repo, tooling, harness — Done — 2026-12-19

- Scope delivered: Next.js 16.5.2 scaffold with strict TypeScript, Tailwind CSS 4 and the shadcn/ui base; pinned ADR-034 packages; plan §4.1 folder skeleton; import boundaries; Vitest; Playwright harness; project skills and MCP servers; `PRODUCT.md`, `DESIGN.md`, `docs/spec/README.md`
- Screens / components: none (temporary `/` page only; S-01 is built in P1.1)
- Requirements covered: none complete; the harness prepares NFR-21, NFR-25 and NFR-27
- Files changed: root config and docs, `src/` (app, design, features, lib, content, styles), `tests/` (fixtures, e2e, unit), `.claude/`, `docs/spec/`
- Playwright (`tests/results/summary.json`: expected 16, unexpected 0, flaky 0, skipped 0): chromium-paper 4/4 · chromium-night 4/4 · firefox-paper 4/4 · webkit-paper 4/4; axe: serious/critical = 0; visual baselines added/updated: 0
- Unit tests: 3/3
- Design review: N/A (no UI in P0.1); WS-SLOP: N/A (no UI in P0.1)
- Deviations from plan: listed in §8
- Follow-ups: FU-001 to FU-006

## 4. Screen Coverage Matrix

| Screen                                                        | Route                                                                  | Built       | Paper | Night | Axe | Visual baseline | Keyboard | Notes                                                        |
| ------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------- | ----- | ----- | --- | --------------- | -------- | ------------------------------------------------------------ |
| S-01 Landing page                                             | `/`                                                                    | Not started | –     | –     | –   | –               | –        | Phase 1                                                      |
| S-02 How metrics are calculated (Appendix B)                  | `/methodology`                                                         | Not started | –     | –     | –   | –               | –        | Phase 9                                                      |
| S-10 Sign in (+ lockout state)                                | `/sign-in`                                                             | Not started | –     | –     | –   | –               | –        | Phase 1                                                      |
| S-11 Register                                                 | `/register`                                                            | Not started | –     | –     | –   | –               | –        | Phase 1                                                      |
| S-12 Verify email (pending + result)                          | `/verify-email`, `/verify-email/confirm?token=`                        | Not started | –     | –     | –   | –               | –        | Phase 1                                                      |
| S-13 Request password reset                                   | `/forgot-password`                                                     | Not started | –     | –     | –   | –               | –        | Phase 1                                                      |
| S-14 Set new password                                         | `/reset-password?token=`                                               | Not started | –     | –     | –   | –               | –        | Phase 1                                                      |
| S-15 Confirm Google account link (FR-07)                      | `/sign-in/link-account`                                                | Not started | –     | –     | –   | –               | –        | Phase 1                                                      |
| S-20 Learner dashboard                                        | `/dashboard`                                                           | Not started | –     | –     | –   | –               | –        | Phase 2                                                      |
| S-21 Simulation catalog                                       | `/catalog`                                                             | Not started | –     | –     | –   | –               | –        | Phase 2                                                      |
| S-22 Simulation detail + M-01 enrollment dialog               | `/catalog/[simulationId]`                                              | Not started | –     | –     | –   | –               | –        | Phase 2                                                      |
| S-23 Project Genesis stepper (+ BPMN viewer, shift step)      | `/enrollments/[enrollmentId]/onboarding?stage=1…7`                     | Not started | –     | –     | –   | –               | –        | Phase 3                                                      |
| S-24 Workspace shell (4 panels + status bar)                  | `/w/[enrollmentId]`                                                    | Not started | –     | –     | –   | –               | –        | Phase 4                                                      |
| S-24a Kanban board panel                                      | `/w/[id]?panel=board`                                                  | Not started | –     | –     | –   | –               | –        | Phase 4                                                      |
| S-24b Ticket detail (intercepted dialog; full page on reload) | `/w/[id]/tickets/[ticketId]`                                           | Not started | –     | –     | –   | –               | –        | Phase 4                                                      |
| S-24c Editor panel                                            | `/w/[id]?panel=editor&file=`                                           | Not started | –     | –     | –   | –               | –        | Phase 5                                                      |
| S-24d Per-file conflict resolution                            | `/w/[id]/working-copies/[copyId]/conflicts`                            | Not started | –     | –     | –   | –               | –        | Phase 5                                                      |
| S-24e Test console                                            | `/w/[id]?panel=console`                                                | Not started | –     | –     | –   | –               | –        | Phase 5                                                      |
| S-24f Squad chat                                              | `/w/[id]?panel=chat&channel=&message=`                                 | Not started | –     | –     | –   | –               | –        | Phase 6                                                      |
| S-24g Project Docs side sheet                                 | `/w/[id]?docs=[stage]`                                                 | Not started | –     | –     | –   | –               | –        | Phase 3                                                      |
| S-24h Sprint progress, burndown, velocity drawer              | `/w/[id]?drawer=sprint`                                                | Not started | –     | –     | –   | –               | –        | Phase 4                                                      |
| S-25 Pull request review & diff inspector                     | `/w/[id]/pull-requests/[prId]?rev=&mode=`                              | Not started | –     | –     | –   | –               | –        | Phase 7                                                      |
| S-26 Sprint knowledge check (+ results, history)              | `/w/[id]/knowledge-checks/[checkId]`                                   | Not started | –     | –     | –   | –               | –        | Phase 8                                                      |
| S-27 Notification center                                      | top-bar popover + `/notifications`                                     | Not started | –     | –     | –   | –               | –        | Phase 8                                                      |
| S-28 Profile & work settings (7 tabs)                         | `/settings/[tab]`                                                      | Not started | –     | –     | –   | –               | –        | Phase 9                                                      |
| S-29 My portfolio (owner preview, visibility state)           | `/portfolio`                                                           | Not started | –     | –     | –   | –               | –        | Phase 9                                                      |
| S-30 Simulation completed                                     | `/enrollments/[enrollmentId]/complete`                                 | Not started | –     | –     | –   | –               | –        | Phase 8                                                      |
| S-40 Public portfolio (SSR, ≥ 360 px)                         | `/portfolio/[slug]/[tab]`                                              | Not started | –     | –     | –   | –               | –        | Phase 9                                                      |
| S-41 Neutral "Not found"                                      | `/portfolio/[slug]` (unavailable)                                      | Not started | –     | –     | –   | –               | –        | Phase 9                                                      |
| S-50 Exam booking flow                                        | `/certification/book/[enrollmentId]`                                   | Not started | –     | –     | –   | –               | –        | Phase 11                                                     |
| S-51 My bookings & certificates                               | `/certification`                                                       | Not started | –     | –     | –   | –               | –        | Phase 11                                                     |
| S-52 Proctor portal: code validation + ID check               | `/proctor`                                                             | Not started | –     | –     | –   | –               | –        | Phase 11                                                     |
| S-53 Secure exam mode                                         | `/exam/[attemptId]`                                                    | Not started | –     | –     | –   | –               | –        | Phase 11                                                     |
| S-54 Certificate verification (SSR, ≥ 360 px)                 | `/verify/[certId]`                                                     | Not started | –     | –     | –   | –               | –        | Phase 11                                                     |
| S-60 Operational dashboard                                    | `/admin`                                                               | Not started | –     | –     | –   | –               | –        | Phase 10                                                     |
| S-61 User lifecycle                                           | `/admin/users`, `/admin/users/[userId]`                                | Not started | –     | –     | –   | –               | –        | Phase 10                                                     |
| S-62 Content versions & draft editor                          | `/admin/content`, `/admin/content/[simulationId]/versions/[versionId]` | Not started | –     | –     | –   | –               | –        | Phase 10                                                     |
| S-63 LLM usage & budgets                                      | `/admin/quotas`                                                        | Not started | –     | –     | –   | –               | –        | Phase 10                                                     |
| S-64 Audit log                                                | `/admin/audit`                                                         | Not started | –     | –     | –   | –               | –        | Phase 10                                                     |
| S-65 Centers & proctor accounts                               | `/admin/centers`                                                       | Not started | –     | –     | –   | –               | –        | Phase 11                                                     |
| S-66 Certificates & revocation                                | `/admin/certificates`                                                  | Not started | –     | –     | –   | –               | –        | Phase 11                                                     |
| S-70 404                                                      | `not-found.tsx`                                                        | Not started | –     | –     | –   | –               | –        | Phase 0                                                      |
| S-71 Error boundary                                           | `error.tsx` / `global-error.tsx`                                       | Not started | –     | –     | –   | –               | –        | Phase 0                                                      |
| S-72 Viewport guard < 1280 × 720                              | (component on workspace routes)                                        | Not started | –     | –     | –   | –               | –        | Phase 0                                                      |
| S-73 Account suspended                                        | `/suspended`                                                           | Not started | –     | –     | –   | –               | –        | Phase 1                                                      |
| S-74 403                                                      | `/forbidden`                                                           | Not started | –     | –     | –   | –               | –        | Phase 0                                                      |
| S-75 Component & token gallery (dev only)                     | `/dev/design-system`                                                   | Partial     | Yes   | Yes   | 0   | Yes             | Yes      | Tokens (P0.2) and primitives (P0.3); patterns follow in P0.4 |
| M-01 Enrollment confirmation                                  | (overlay)                                                              | Not started | –     | –     | –   | –               | –        |                                                              |
| M-02 Flag as Blocked                                          | (overlay)                                                              | Not started | –     | –     | –   | –               | –        |                                                              |
| M-03 Move to… menu                                            | (overlay)                                                              | Not started | –     | –     | –   | –               | –        |                                                              |
| M-04 Stale save                                               | (overlay)                                                              | Not started | –     | –     | –   | –               | –        |                                                              |
| M-05 Submit PR confirmation                                   | (overlay)                                                              | Not started | –     | –     | –   | –               | –        |                                                              |
| M-06 Keyboard shortcuts (`?`)                                 | (overlay)                                                              | Not started | –     | –     | –   | –               | –        |                                                              |
| M-07 Command palette (⌘K)                                     | (overlay)                                                              | Not started | –     | –     | –   | –               | –        |                                                              |
| M-08 Delete account                                           | (overlay)                                                              | Not started | –     | –     | –   | –               | –        |                                                              |
| M-09 Withdraw enrollment                                      | (overlay)                                                              | Not started | –     | –     | –   | –               | –        |                                                              |
| M-10 Publish content version                                  | (overlay)                                                              | Not started | –     | –     | –   | –               | –        |                                                              |
| M-11 Revoke certificate                                       | (overlay)                                                              | Not started | –     | –     | –   | –               | –        |                                                              |
| M-12 Withdraw PR                                              | (overlay)                                                              | Not started | –     | –     | –   | –               | –        |                                                              |
| M-13 Agent profile card                                       | (overlay)                                                              | Not started | –     | –     | –   | –               | –        |                                                              |
| M-14 Session expired                                          | (overlay)                                                              | Not started | –     | –     | –   | –               | –        |                                                              |
| M-15 Discard draft (admin)                                    | (overlay)                                                              | Not started | –     | –     | –   | –               | –        |                                                              |

## 5. Requirement Coverage

| UI-/FR- id | Screen(s) | Test file::test name                                                                      | Status  |
| ---------- | --------- | ----------------------------------------------------------------------------------------- | ------- |
| UI-03      | All       | `tests/e2e/theme.spec.ts`, `tests/visual/first-paint.spec.ts`, `tests/unit/theme.test.ts` | Partial |
| UI-04      | All       | `tests/unit/tokens.sync.test.ts::type scale (plan §2.3)`, `tests/e2e/fonts.spec.ts`       | Partial |
| NFR-21     | All       | `tests/unit/tokens.contrast.test.ts`, axe in `smoke.spec.ts` and `design-system.spec.ts`  | Partial |

## 6. Mock Engine Coverage

| Rule                                                  | Source         | Implemented in | Unit test   | E2E test    |
| ----------------------------------------------------- | -------------- | -------------- | ----------- | ----------- |
| T1 Backlog → To Do                                    | SRS Appendix A | Not started    | Not started | Not started |
| T2 To Do → In Progress                                | SRS Appendix A | Not started    | Not started | Not started |
| T3 In Progress → To Do                                | SRS Appendix A | Not started    | Not started | Not started |
| T4 In Progress → Code Review                          | SRS Appendix A | Not started    | Not started | Not started |
| T5 Code Review → In Progress                          | SRS Appendix A | Not started    | Not started | Not started |
| T6 Code Review → In QA                                | SRS Appendix A | Not started    | Not started | Not started |
| T7 In QA → Done                                       | SRS Appendix A | Not started    | Not started | Not started |
| T8 In QA → In Progress                                | SRS Appendix A | Not started    | Not started | Not started |
| F1 Blocked flag: set                                  | SRS Appendix A | Not started    | Not started | Not started |
| F2 Blocked flag: clear                                | SRS Appendix A | Not started    | Not started | Not started |
| P1 Any peer transition                                | SRS Appendix A | Not started    | Not started | Not started |
| FR-23 Work-in-progress limit                          | SRS            | Not started    | Not started | Not started |
| FR-25 Alternative work guarantee                      | SRS            | Not started    | Not started | Not started |
| FR-40 Test run rate limit                             | SRS            | Not started    | Not started | Not started |
| FR-47(a) Round definition                             | SRS            | Not started    | Not started | Not started |
| FR-47(b) Round 1: full review                         | SRS            | Not started    | Not started | Not started |
| FR-47(c) Rounds 2 and 3: scope rule                   | SRS            | Not started    | Not started | Not started |
| FR-47(d) "Addressed" definition                       | SRS            | Not started    | Not started | Not started |
| FR-47(e) Round 3: final LLM review                    | SRS            | Not started    | Not started | Not started |
| FR-47(f) Gate-only resubmissions after round 3        | SRS            | Not started    | Not started | Not started |
| FR-47(g) Termination guarantee                        | SRS            | Not started    | Not started | Not started |
| FR-47(h) Recording                                    | SRS            | Not started    | Not started | Not started |
| FR-47(i) Rebase-only resubmissions                    | SRS            | Not started    | Not started | Not started |
| ADR-025 Review verdict consistency                    | ARCHITECTURE   | Not started    | Not started | Not started |
| ADR-026 Rebase-only resubmissions keep their approval | ARCHITECTURE   | Not started    | Not started | Not started |
| FR-55 Message routing                                 | SRS            | Not started    | Not started | Not started |
| FR-60 Mentor solution guardrail                       | SRS            | Not started    | Not started | Not started |
| FR-62 Streaming and typing indicators                 | SRS            | Not started    | Not started | Not started |
| FR-66 After-hours message queuing                     | SRS            | Not started    | Not started | Not started |
| FR-69 Auto-pause on inactivity                        | SRS            | Not started    | Not started | Not started |
| FR-72 Event triggering rules                          | SRS            | Not started    | Not started | Not started |
| MT-1 First-Pass QA Rate                               | SRS Appendix B | Not started    | Not started | Not started |
| MT-2 Review Efficiency                                | SRS Appendix B | Not started    | Not started | Not started |
| MT-3 Gate Pass Rate                                   | SRS Appendix B | Not started    | Not started | Not started |
| MT-4 On-Time Delivery                                 | SRS Appendix B | Not started    | Not started | Not started |
| MT-5 Agile Adaptability                               | SRS Appendix B | Not started    | Not started | Not started |
| MT-6 Knowledge Score                                  | SRS Appendix B | Not started    | Not started | Not started |
| MT-7 Participation                                    | SRS Appendix B | Not started    | Not started | Not started |

## 7. Open Issues & Follow-ups

| ID     | Severity | Description                                                                                                                                                                                                                                                                                                                                                           | Owner task                                                   | Status      |
| ------ | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ----------- |
| FU-001 | Medium   | Approve the three project MCP servers (motion, playwright, next-devtools): run `claude` in the repository and accept the prompt. Approved by the team; Motion is a remote, docs-only server and cannot be pinned (accepted)                                                                                                                                           | Team, before P0.2                                            | Done        |
| FU-002 | Medium   | The `audit-suite:*`, `design:*` and `anthropic-skills:ui-animation` skills the plan lists as already installed (K-4 to K-6) are missing from this session; the a11y review in later phases relies on them. Five of the skills are installed from pinned commits (§2); `web-animation-design` and `ui-animation` have no source that can be pinned (§8)                | Team, before P0.3                                            | Done        |
| FU-003 | Low      | Decide whether the Impeccable design hook should be shared through `.claude/settings.json`; it runs a command after every edit for everyone who trusts the repository                                                                                                                                                                                                 | Team                                                         | Not started |
| FU-004 | Low      | `eslint` 9 is marked deprecated on npm; moving to 10 needs a plan change                                                                                                                                                                                                                                                                                              | P12.2                                                        | Not started |
| FU-005 | Low      | Plan inconsistency: `--surface-raised` in Paper is `#FFFFFF` (§2.2.1), while WS-SLOP-09 bans pure white                                                                                                                                                                                                                                                               | Team, before P0.2                                            | Done        |
| FU-006 | Medium   | `next` 16.5.3 has no security fixes, so the project stays on 16.5.2 (reviewed 2026-12-19). Re-check for a newer release at Phase 0 close                                                                                                                                                                                                                              | P0.6 (Phase 0 close)                                         | In progress |
| FU-007 | Low      | Copy the P1.1 change into the master plan, and update its K-2 install command (§1.1), which still uses `--scope project`                                                                                                                                                                                                                                              | Team, before P1.1                                            | Done        |
| FU-008 | Medium   | The `npx skills add` commands of K-7 (GSAP) and K-9 (React Three Fiber) in plan §1.1 are not pinned to a tag or commit, which the supply-chain rule requires. The installed copies are committed in `.claude/skills`, and `skills-lock.json` records their commits (`aed9cfd32777`, `0e181866f095`). Review those commits, pin the commands and record the SHAs in §2 | P0.1 (first installed there); close before Phase 1 uses them | Done        |
| FU-009 | Medium   | DOMPurify advisories (1 high, 1 moderate) via monaco-editor ← @monaco-editor/react; option not enabled by Monaco, editor not built yet. Preferred fix: upgrade to a Monaco release that bundles a patched DOMPurify. Fallback: pnpm override to the patched version with editor specs green                                                                           | P5.1                                                         | Not started |
| FU-010 | Medium   | Save the theme to the account: give `themeStore` (`src/lib/theme/theme.ts`) a `PreferencePersistence` that also calls `AuthApi.updateProfile({ uiTheme })`, and set the store from the profile after sign-in                                                                                                                                                          | P0.5                                                         | Not started |
| FU-011 | Low      | Replace the 280 ms duration and easing written in `theme.ts` and `globals.css` with the motion tokens                                                                                                                                                                                                                                                                 | P0.4                                                         | Not started |
| FU-012 | Low      | Visual baselines exist for Windows only (`-win32`). Another OS, or a Linux CI, needs its own baselines. Generate baselines in the official Playwright Docker image (version matching @playwright/test) as the single source of truth.                                                                                                                                 | P0.6 (Phase 0 close)                                         | Not started |
| FU-013 | Low      | Every Table scroll area is a Tab stop, also when nothing overflows. Make it one only when it can scroll                                                                                                                                                                                                                                                               | P10.1 (first admin table)                                    | Not started |
| FU-014 | Low      | Tooltips do not open on touch, so a blocked button cannot show its reason on a phone. The app needs 1280 px, but the public pages go down to 360 px: do not rely on a blocked reason there. Closed: rule added to plan §2.9 Button                                                                                                                                    | P0.4                                                         | Done        |

## 8. Decisions & Deviations Log

| Date       | Decision                                                                                                                                                                                                                                                                                                                                                                        | Approved by                                                                      | Plan section affected    |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------ |
| 2026-12-19 | Context7 needs a sign-in that was not available, so the official documentation sites and the `create-next-app@16.5.2` template were used instead                                                                                                                                                                                                                                | Approved (2026-12-19, Moaz)                                                      | §1.1 (K-12)              |
| 2026-12-19 | `shadcn init` adds a Button, `lucide-react`, the Geist font and default colours. All were removed; the icon library is set to Phosphor. Pinned shadcn packages: `radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`, `shadcn`. The `cn` npm package that init added was replaced by a local `cn()` helper built from `clsx` and `tailwind-merge` | Approved (2026-12-19, Moaz)                                                      | §1.2                     |
| 2026-12-19 | `@tanstack/react-query` 5.108.8 and `react-hook-form` 7.93.0 are one release behind the latest, because the newest ones were less than a day old and needed an exemption from pnpm's release-age protection                                                                                                                                                                     | Approved (2026-12-19, Moaz)                                                      | §1.2                     |
| 2026-12-19 | TypeScript stays on 5.9.3 as planned: `typescript-eslint` supports versions below 6.1 only                                                                                                                                                                                                                                                                                      | Closed: not a deviation                                                          | §1.2                     |
| 2026-12-19 | The skip link has an explicit `tabIndex={0}`, because Safari leaves plain links out of the Tab order                                                                                                                                                                                                                                                                            | Approved (2026-12-19, Moaz)                                                      | §4.7                     |
| 2026-12-19 | Of the GSAP skills, only the four named in K-7 were installed                                                                                                                                                                                                                                                                                                                   | Closed: covered by K-7                                                           | §1.1                     |
| 2026-12-19 | The Playwright and Next.js DevTools MCP servers are pinned to exact versions in `.mcp.json` instead of `@latest`, so a new release never runs unreviewed                                                                                                                                                                                                                        | Approved (2026-12-19, Moaz)                                                      | §1.1 (K-10, K-11)        |
| 2026-12-19 | unslop removed from the project settings: the repository has no release tags and ships executable scripts. It becomes a per-person install at reviewed commit `7b01aa91a3f0`, required by the P1.1 acceptance criteria                                                                                                                                                          | Team (request of 2026-12-19)                                                     | §1.1 (K-2), §5 (P1.1)    |
| 2026-12-19 | K-7 and K-9 install commands pinned to reviewed commits (`aed9cfd32777`, `0e181866f095`) with the `#<commit>` form of the `skills` CLI, tested with version 1.11.0. Closes FU-008                                                                                                                                                                                               | Team (request of 2026-12-19)                                                     | §1.1 (K-7, K-9)          |
| 2026-12-19 | `skills-lock.json` refreshed by re-running the pinned K-7 and K-9 installs (`skills` 1.11.0; K-7 limited to its four named skills). The lock file now records the pinned `ref` for all five skills; the installed files are byte-identical                                                                                                                                      | Team (request of 2026-12-19)                                                     | §1.1 (K-7, K-9)          |
| 2026-12-19 | Impeccable init: `PRODUCT.md` filled from the approved documents instead of the interview                                                                                                                                                                                                                                                                                       | Approved (2026-12-19, Moaz)                                                      | §1.1 (K-1)               |
| 2026-12-19 | `--surface-raised` in Paper changed from pure white to `oklch(0.997 0.002 240)` `#FDFEFF`. Updated in the plan and `DESIGN.md`; closes FU-005                                                                                                                                                                                                                                   | Approved (2026-12-19, Moaz)                                                      | §2.2.1                   |
| 2026-12-19 | `next` stays on 16.5.2. The 16.5.3 release notes list no security fixes (one `@next/mcp` publishing fix, one docs change, one test change)                                                                                                                                                                                                                                      | Approved (2026-12-19, Moaz)                                                      | §1.2                     |
| 2026-12-19 | `minimumReleaseAgeStrict: true` set in the new `pnpm-workspace.yaml`. Tested: pnpm now refuses packages younger than its default 24-hour release age instead of exempting them by itself                                                                                                                                                                                        | Approved (2026-12-19, Moaz)                                                      | §1.1 (supply-chain rule) |
| 2026-12-19 | DOMPurify advisories in the Monaco dependency chain deferred to P5.1 as FU-009; P5.1 now requires 0 high/critical advisories there                                                                                                                                                                                                                                              | Approved (2026-12-19, Moaz)                                                      | §5 (P5.1)                |
| 2026-12-19 | Night values for chart colours 4 to 6, which the plan gives only as "L 0.72–0.78": plum `oklch(0.75 0.10 320)`, teal `oklch(0.75 0.08 185)`, ochre `oklch(0.78 0.11 75)`. Colours 1 to 3 reuse primary, signal and success                                                                                                                                                      | Approved (2026-12-19, Moaz)                                                      | §2.2.2                   |
| 2026-12-19 | Role tints and glyphs are given as hex in the plan; `tokens.css` holds OKLCH values that convert back to exactly those hex codes (tested)                                                                                                                                                                                                                                       | Approved (2026-12-19, Moaz)                                                      | §2.2.2                   |
| 2026-12-19 | Night `--elev-drag` is written with "…" in the plan. Read as the hairline plus the Paper offsets: `0 0 0 1px var(--line-strong), 0 18px 40px -12px oklch(0 0 0 / .6)`                                                                                                                                                                                                           | Approved (2026-12-19, Moaz)                                                      | §2.5                     |
| 2026-12-19 | Night shadows keep the plan's `oklch(0 0 0 / …)`. They are translucent shadows, so they are not counted as pure black under WS-SLOP-09                                                                                                                                                                                                                                          | Approved (2026-12-19, Moaz)                                                      | §1.3, §2.5               |
| 2026-12-19 | Reduce motion has two values, Match system (default) and Always reduce. It can add reduction but never switch off an OS reduce preference. Stored values are migrated: `off` to `system`, and `on` to `always` so that nobody loses a reduction they asked for                                                                                                                  | Team (request of 2026-12-19)                                                     | §2.7.3, §3 (S-28)        |
| 2026-12-19 | `UiTheme` is added to `lib/api/contracts` before P0.5, because FE-R3 allows enum types only there. It is a type only; no port was stubbed                                                                                                                                                                                                                                       | Approved (2026-12-19, Moaz)                                                      | §4.2                     |
| 2026-12-19 | `/dev` pages use the extension `.dev.tsx`, which is a page only when `NEXT_PUBLIC_DEV_TOOLS=1`. Playwright tests them on a second build in `.next-devtools`                                                                                                                                                                                                                     | Approved (2026-12-19, Moaz)                                                      | §4.2 (FE-R7), §4.8.1     |
| 2026-12-19 | `pnpm test:e2e:smoke`, and so `pnpm verify`, now runs all of `tests/e2e`. Visual specs run with `pnpm test:e2e`, in Chromium only                                                                                                                                                                                                                                               | Approved until FU-012, then visual specs rejoin `pnpm verify` (2026-12-19, Moaz) | §5 (P0.1)                |
| 2026-12-19 | The fallback crossfade animates surfaces, borders and shadows; text colour changes at once, because transitions on an inherited colour lag behind                                                                                                                                                                                                                               | Approved (2026-12-19, Moaz)                                                      | §2.2.4                   |
| 2026-12-19 | Plan synced with the Project copy: WS-SLOP-09, §2.2.2 (Night charts), §2.2.3 (ink / surface-raised), §2.5 (Night `--elev-drag`), §2.7.3 and S-28                                                                                                                                                                                                                                | Team (request of 2026-12-19)                                                     | §1.3, §2, §3             |
| 2026-12-19 | `DESIGN.md` gains a Components section, as `/impeccable doctor` asked. Its other finding, the size of the file, stays open: `design-compact` needs consent after its result is seen, and the sync test reads the full file                                                                                                                                                      | Team (request of 2026-12-19)                                                     | §1.1 (K-1)               |
| 2026-12-19 | K-4 to K-6: five skills installed at reviewed commits, closing FU-002. `emil-design-eng` from the author's repository replaces `emil-design-engineering`, which exists only as third-party copies. `web-animation-design` is left out: there are only copies, based on a paid course, with no author source. axe and the keyboard specs (§4.7) stay the gate                    | Approved (2026-12-19, Moaz)                                                      | §1.1 (K-4 to K-6)        |
| 2026-12-19 | The plan has no hover token for danger buttons. Hover and pressed mix 14 % `--ink` into `--danger`, which raises the contrast in both themes                                                                                                                                                                                                                                    | Approved (2026-12-19, Moaz)                                                      | §2.2.1, §2.9             |
| 2026-12-19 | The plan has no backdrop colour for dialogs and sheets. Paper uses `--ink` at 40 %, Night `--surface-sunken` at 80 %; no new token                                                                                                                                                                                                                                              | Approved (2026-12-19, Moaz)                                                      | §2.9                     |
| 2026-12-19 | Dialog widths, which the plan does not give: confirm 440, form 560, focus-task 800 px. Dialogs do not close on a backdrop press, so typed text is not lost; sheets do                                                                                                                                                                                                           | Approved with a change: focus-task is 880 px (2026-12-19, Moaz)                  | §2.9                     |
| 2026-12-19 | A list or popover opened inside a dialog or sheet takes that layer instead of `dropdown` (40), or it would open behind the dialog (60)                                                                                                                                                                                                                                          | Approved (2026-12-19, Moaz)                                                      | §2.5 (z-index)           |
| 2026-12-19 | Blocked and loading buttons use `aria-disabled` and stay focusable, so that the reason can be read and focus is not lost. Buttons that are simply disabled use the native attribute                                                                                                                                                                                             | Approved (2026-12-19, Moaz)                                                      | §2.9 (UI-36)             |
| 2026-12-19 | Open panels are shown in both themes side by side as pictures inside the page. The live ones open in the theme of the page and have one snapshot per theme                                                                                                                                                                                                                      | Approved (2026-12-19, Moaz)                                                      | §5 (P0.3)                |
| 2026-12-19 | The axe scan of an open Select covers the list only: Radix hides the page behind it with `aria-hidden` but not `inert`, which axe reports although focus cannot leave the list                                                                                                                                                                                                  | Approved (2026-12-19, Moaz)                                                      | §4.8.1                   |

## 9. Contract Gaps (frontend ↔ backend)

Handled client-side now and proposed to the backend at integration (D-UI-08).

| ID     | Gap                                                                       | Temporary handling                                                                 | Proposed contract                     |
| ------ | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------- |
| G-UI-1 | Per-learner workspace panel layout persistence (UI-08) has no CD-28 route | Stored client-side, keyed by user id                                               | A `ui_prefs` field on `updateProfile` |
| G-UI-2 | `board.allowedMoves` capability for the FR-22 / UI-23 move preview        | Derived client-side from a shared Appendix A table                                 | The API exposes the capability        |
| G-UI-3 | WebSocket frame names                                                     | Taken from SDD_03a (SEQ-05) and SDD_03e, listed in `contracts/realtime.ts` in P0.5 | Frame names confirmed at integration  |

## 10. Handover Notes (filled in P12.3)
