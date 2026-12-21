# WorkSim — UI & Interactive Frontend Phase: Master Plan

> **Status:** **v1.1 — approved and locked 2026-12-19** (decisions D-UI-01 – D-UI-10 in §7; ADR-034 recorded; SRS v1.1 rev. i applied). Since gate GH (2026-12-21) the UI lane runs as parallel pairs (lane A Moaz, lane B Shahd) per docs/impl/KICKOFF_PLAN.md (DI-13 – DI-15).
> **Baseline:** `WorkSim_SRS_v1.1.md` rev. i (FR-01 – FR-106, NFR-01 – NFR-29, SF-01 – SF-11, UI-01 – UI-69, SCR-01 – SCR-18, Appendix A, Appendix B) · `ARCHITECTURE.md` ADR-001 – ADR-034 · `SDD_04b9` CD-28 route catalogue and `ErrorMapper` (I-57 – I-85) · `SDD_04b1a` CD-03 enumerations (59 PostgreSQL enums + 3 domain-only).
> **Workflow:** Claude (architect) owns this plan and `UI_PROGRESS.md` standards; Claude Code implements in the Next.js repository and verifies every task with Playwright; one prompt at a time, gated by the team's review of each Completion Report (§6.3).

**Contents.** §1 Research summary · §2 Design system · §3 Screen-by-screen blueprint · §4 Frontend architecture, mock layer and Playwright strategy · §5 Phased roadmap (35 prompts) · §6 `UI_PROGRESS.md` specification · §7 Decisions for team approval · §8 Traceability.

---

## 1. Research Summary

### 1.1 Skills and plugins for Claude Code (install in Prompt 1)

| # | Skill / plugin | Install in Claude Code | Used for | Phases |
|---|---|---|---|---|
| K-1 | **Impeccable** (Paul Bakaus) — 1 skill, 23 commands (`shape`, `critique`, `audit`, `polish`, `typeset`, `animate`, `distill`, `bolder`, `quieter`, `harden` …) plus deterministic anti-pattern detector rules | `npx impeccable install` from the repo root, or `/plugin marketplace add pbakaus/impeccable` then `/plugin install impeccable@impeccable`; then `/impeccable init` (writes `PRODUCT.md` / `DESIGN.md`, which we fill from §2) | Primary anti-slop guardrail. `critique` + `audit` run at the end of every UI task; `polish` before each phase closes | All |
| K-2 | **unslop** (heydamir) — build mode forces design decisions up front; audit mode scans code for AI tells | Per person, never in project settings: `claude plugin marketplace add "heydamir/unslop#7b01aa91a3f0074dadc00d6d4b3d098ab12dcbfd"`, then `claude plugin install unslop@heydamir --scope user` (full steps in `UI_PROGRESS.md` §2) | Second, independent slop audit at phase close (§5 exit criteria) | 1, 4, 7, 9, 12 |
| K-3 | **frontend-design** (Anthropic, already available as `frontend-design:frontend-design`) | already installed | Baseline aesthetic direction; Impeccable extends it | All |
| K-4 | **Design-engineering craft skills**: `emil-design-eng` (the author's own source, in place of the third-party `emil-design-engineering` copies), `make-interfaces-feel-better`. `web-animation-design` is not used (no author source to pin) | Installed in Claude Code at pinned commits (P0.3; SHAs in `UI_PROGRESS.md` §2) | Easing, springs, interruption, gesture feel, micro-interactions (§2.7) | 0, 4–8 |
| K-5 | **Web interface guidelines** (Vercel) — `web-design-guidelines` | Installed at a pinned commit (P0.3) | Forms, focus, hit areas, `prefers-*` media, number formatting | All |
| K-6 | **Accessibility audit** — `audit-as-a11y-eng`, `accessibility-review` | Installed at pinned commits (P0.3) | WCAG 2.1 AA review per phase (NFR-21) on top of axe-core, which stays the gate | All |
| K-7 | **GSAP official skills** (`greensock/gsap-skills`: `gsap-core`, `gsap-react`, `gsap-scrolltrigger`, `gsap-plugins`) — Markdown only, reviewed 2026-12-19 | `npx skills add "https://github.com/greensock/gsap-skills#aed9cfd3277740755f6bfc1155c7aa645403b760" --skill gsap-core gsap-react gsap-scrolltrigger gsap-plugins` (pinned, four skills only; never `npx skills update`) | `useGSAP` cleanup, ScrollTrigger, SplitText, DrawSVG. Ignore its `npm install` advice (versions are pinned in `package.json`) and its bounce/elastic eases (WS-SLOP-08) | 1, 3, 8 |
| K-8 | **Motion docs MCP** (`https://mcp.motion.dev`) | `claude mcp add --transport http motion https://mcp.motion.dev` | Version-accurate Motion API (layout, `AnimatePresence`, springs) | 0, 4–8 |
| K-9 | **React Three Fiber skill** (`CloudAI-X/threejs-skills` → `threejs-react-three-fiber`, targets R3F 9 + drei 10, React 19) — Markdown only, reviewed 2026-12-19 | `npx skills add "https://github.com/CloudAI-X/threejs-skills#0e181866f095b5f06d005133876e926515390d95" --skill threejs-react-three-fiber` (pinned; never `npx skills update`) | Landing hero and onboarding scenes, `frameloop="demand"`, adaptive DPR. Its `useGLTF` (Draco from gstatic.com) and `<Environment preset>` (HDR from raw.githack.com) examples fetch third-party files at runtime and are not used (§2.8.3) | 1, 3 |
| K-10 | **Playwright MCP** (Microsoft, official Claude plugin) | `claude mcp add -s project playwright -- npx -y @playwright/mcp@0.0.88 --caps=testing` | Exploratory driving and screenshots while building; **permanent checks go into `@playwright/test`** | All |
| K-11 | **Next.js DevTools MCP** (Next 16) | `claude mcp add -s project next-devtools -- npx -y next-devtools-mcp@0.4.2` | Reads build/runtime errors and route info from the running dev server | All |
| K-12 | **Context7** (connected in claude.ai; not available to Claude Code without its own sign-in) | Optional in Claude Code; fallback is the official docs site for the pinned version, cited in the Completion Report | Pin-accurate docs for Next 16, Tailwind 4, shadcn, dnd-kit, Monaco | All |
| K-13 | **superpowers:verification-before-completion** and **superpowers:test-driven-development** (already installed) | project-scoped and pinned in H-05 | No "done" without passing evidence; mock-engine rules written test-first | All |

Supply-chain rule: committed project configuration never runs unpinned third-party code. MCP servers started through `npx` use an exact version, never `@latest`; skill sources installed with `npx skills add` are pinned to a tag or commit. A third-party plugin is enabled in project settings only when it is pinned to a reviewed release tag; a plugin that has no release tags, or that ships executable hooks or scripts, is installed per person at a reviewed commit SHA. Reviewed versions and SHAs are recorded in `UI_PROGRESS.md` §2, and the diff is reviewed before any of them changes. Version bumps happen only at a phase close and are logged in `UI_PROGRESS.md` §8; security patch releases are the exception and are applied as soon as they are reviewed. pnpm's release-age protection (`minimumReleaseAge` with `minimumReleaseAgeStrict: true` in `pnpm-workspace.yaml`) stays on; a package newer than that window waits rather than getting an exemption.

Rule for Claude Code: a skill gives advice; this plan and the SRS decide. Where a skill contradicts §2 (for example, it suggests a font or colour outside the tokens), §2 wins and the conflict is noted in the Completion Report.

### 1.2 Libraries

All versions are pinned exactly in `package.json` in Prompt 1 and recorded in `UI_PROGRESS.md` §2. "SRS" = already named in SRS §2.4; "New" = needs team approval (D-UI-01).

| Package | Status | Role | Why this one |
|---|---|---|---|
| `next` **16.5.2** (App Router, Turbopack; Dec 15, 2026 security release), `react` / `react-dom` 19.x, `typescript` 5.x (strict), Node.js 22 or 24 LTS | SRS | Framework | Next 16 is the Active LTS line; 16.5.2 carries the December 2026 security fixes (team decision D-UI-01); SSR for `/portfolio/[slug]` and `/verify/[certId]` (SRS §2.4.1) |
| `tailwindcss` 4.x + **shadcn/ui** (Radix base, components copied into `src/components/ui/` and fully restyled) | SRS | Styling, accessible primitives | Tokens live in CSS (`@theme inline`), OKLCH variables, light/dark via class |
| shadcn runtime: `radix-ui`, `class-variance-authority`, `clsx` + `tailwind-merge` (the `cn()` helper in `src/lib/utils.ts`), `tw-animate-css`, `shadcn` (CSS entry only) | New (part of D-UI-01) | What the copied shadcn components import | Required by shadcn itself. `tw-animate-css` durations and easings are overridden by the §2.7 motion tokens (no bounce, reduced-motion honoured). shadcn init defaults (Lucide, Geist, default palette, stock Button) are removed |
| `@monaco-editor/react` (Editor **and** DiffEditor), lazy-loaded on workspace routes only | SRS | IDE (FR-34) and PR diff (UI-45) | One engine for editing and diffing; themes generated from tokens (§2.2.6) |
| `@dnd-kit/core` 6.x + `@dnd-kit/sortable` 10.x + `@dnd-kit/modifiers` | SRS | Kanban drag-and-drop with `KeyboardSensor` and screen-reader announcements (UI-24, NFR-21) | Stable line; the rebuilt `@dnd-kit/react` is still 0.x, so it is not used yet |
| `motion` (import from `motion/react`) | New | Component, layout and gesture animation | Successor package of Framer Motion; MIT |
| `gsap` + `@gsap/react` (ScrollTrigger, SplitText, DrawSVG, Flip, MotionPath) | New | Timeline choreography: landing scroll story, SVG line drawing, onboarding unfold, verdict stamps | All plugins free for commercial use since 2025 |
| `three` + `@react-three/fiber` 9 + `@react-three/drei` 10 | New | Two 3D placements only (§2.8.3), dynamic import, `frameloop="demand"` | R3F 9 pairs with React 19 |
| `@tanstack/react-query` 5 | New | Server-state cache over the API ports, optimistic Kanban moves with rollback (SF-09) | Standard; keeps components free of fetch logic |
| `zustand` | New | Client UI state (panel layout, palette, dev tools) | Tiny, no provider boilerplate |
| `react-resizable-panels` (shadcn `Resizable`) | New | UI-08 resizable, persisted workspace panels | Keyboard-resizable separators |
| `cmdk` (shadcn `Command`) | New | ⌘K command palette (UI-69) | Accessible combobox semantics |
| `sonner` (shadcn `Sonner`) | New | Toasts (UI-57) | Positionable, `aria-live` |
| `react-hook-form` + `zod` | New | Forms and inline validation (UI-12, UI-15, UI-16) | Zod schemas mirror the Pydantic DTO constraints |
| `@phosphor-icons/react` | New | Icon set (§2.6) | 6 weights incl. duotone; less templated than Lucide; SSR entry |
| `recharts` (via shadcn `Chart`) | New | Burndown, velocity, competency metrics, admin charts | Themed through CSS variables; text equivalents provided (UI-53) |
| `shiki` | New | Syntax highlighting in chat, portfolio diffs (SSR) | Same TextMate grammars as VS Code; dual-theme output |
| `react-markdown` + `rehype-sanitize` | New | Chat Markdown (UI-41) with sanitizing (NFR-15) | No raw HTML |
| `date-fns` + `@date-fns/tz` | New | Timezone-labelled display (UI-05) | Small, tree-shakable |
| `mermaid` (lazy) | SRS | Non-BPMN Genesis diagrams | SRS §2.4 |
| `react-zoom-pan-pinch` | New | BPMN viewer zoom/pan/fit (UI-20) | Keyboard and wheel support |
| `idb-keyval` | New | Mock-engine persistence in IndexedDB | 600 B |
| **Dev/test:** `@playwright/test`, `@axe-core/playwright`, `vitest` + `@testing-library/react`, `eslint` 9 (flat) + `typescript-eslint` + `eslint-plugin-jsx-a11y`, `dependency-cruiser`, `prettier` | New (dev) | E2E, a11y, unit tests of mock rules, boundary enforcement | §4.8 |
| Fonts via `next/font/google`: **Archivo** (variable `wght` + `wdth`), **Atkinson Hyperlegible Next**, **Atkinson Hyperlegible Mono** | New | §2.3 | OFL; self-hosted by `next/font` |

**Considered and not used.** MSW (mocks at the network edge; our simulation needs a stateful engine that also runs during SSR, so mocks live behind TypeScript ports instead; MSW v3 stays an option to exercise the HTTP adapter in contract tests, §4.3.5) · Redux (unneeded with Query + Zustand) · react-beautiful-dnd (unmaintained) · Lottie / Spline (proprietary or heavy runtimes; GSAP + SVG + R3F cover our motion) · Storybook (replaced by the `/dev/design-system` gallery route, which Playwright snapshots) · Lucide (shadcn default and the most common icon set in generated UIs) · any stock photography or generated people imagery.

### 1.3 Anti-slop rule set (WS-SLOP) — enforced in every review

Each rule names the tell and what WorkSim does instead. Claude Code checks the list in every Completion Report.

| # | Never | Instead |
|---|---|---|
| WS-SLOP-01 | Inter, Roboto, Space Grotesk, Geist as the face of the product; one weight everywhere | Archivo (display, title blocks) + Atkinson Hyperlegible Next (UI) + Atkinson Hyperlegible Mono (code, ids) with a defined scale (§2.3) |
| WS-SLOP-02 | Purple-to-blue / cyan-on-black gradients, neon glows, glassmorphism | Flat paper and ink surfaces; one brand accent (signal orange) used sparingly; elevation by hairlines, not glow |
| WS-SLOP-03 | Dark mode as the default "cool" look | OS preference default (UI-03); both themes designed as equals ("Paper" and "Blueprint night") |
| WS-SLOP-04 | Centered hero + three feature cards + logo strip + gradient CTA | Asymmetric drafting-sheet layout, scroll-driven product story built from real UI fragments (§3 S-01) |
| WS-SLOP-05 | Cards nested in cards; everything in a rounded card with soft shadow | Sheets divided by rules and title blocks; cards only for movable things (tickets, catalog entries) |
| WS-SLOP-06 | 16–24 px radii on everything | Small radii (2–6 px) for the engineering feel; 10 px only on dialogs (§2.5) |
| WS-SLOP-07 | Robot, brain, sparkle or "magic wand" imagery for AI | Role glyph avatars drawn as drafting symbols + a plain "AI" tag (UI-06) |
| WS-SLOP-08 | Bounce/elastic easing, everything fading up on scroll | Decelerating curves, critically damped springs, motion only where state changes (§2.7) |
| WS-SLOP-09 | Gray text on coloured fills; pure #000 / #FFF as a surface, text or line colour | Tinted neutrals from the token set; every pair contrast-checked (§2.2.3). Translucent black inside shadow values (`oklch(0 0 0 / α)`) is allowed |
| WS-SLOP-10 | Emoji as icons; blinking status dots everywhere | Phosphor icons + text labels; status shown by icon + word, never colour alone |
| WS-SLOP-11 | Placeholder copy ("Lorem", "Unlock your potential", "Seamless") | Plain professional copy from the label dictionary (§2.10) and the SRS vocabulary |
| WS-SLOP-12 | Modals for everything | Inline expansion, side sheets, intercepted routes for deep-linkable dialogs; modals only for confirmation (UI-60) and focused tasks |
| WS-SLOP-13 | Uniform spacing and identical section heights | Rhythm from the 4 px scale with deliberate density changes (dense workspace, airy marketing) |
| WS-SLOP-14 | Fake metrics, fake testimonials, fake company logos on the landing page | Real product fragments rendered from mock data and the published Appendix B formulas |
| WS-SLOP-15 | Grain/noise overlays and "beige + serif italic" warmth (the 2026 tell) | Grid-paper and dimension-line motifs, used only on marketing, onboarding and empty states |

### 1.4 Visual identity: "Drafting Sheet"

WorkSim is about revisions, reviews, sign-offs and records. Engineering drawing culture has a visual language for exactly that, and it continues the "engineering drawing sheet" style the team already approved for the Week 10 deck:

- **Title block** → page and dialog headers carry a compact block (ID, revision, status, date) in uppercase Archivo labels.
- **Revision table** → PR revisions (`REV 1`, `REV 2`), `main@r42`, sprint `REV`.
- **Approval stamp** → Tech Lead verdicts and QA results arrive as ink stamps (`APPROVED`, `CHANGES REQUESTED`, `MERGED`).
- **Red-pen markup** → review comments and Blocking severity.
- **Dimension lines and registration marks** → progress bars, timelines, onboarding stepper, empty-state illustrations.
- **"System-recorded" seal** → integrity marker on portfolio artifacts (FR-87).

Two themes: **Paper** (light — cool blue-gray paper, Prussian ink, signal-orange highlights) and **Blueprint night** (dark — deep ink-navy, chalk-white lines, the same accents re-tuned). Neither uses neon, gradients or glow.

---

## 2. Design System Specification

### 2.1 Principles

1. **Records over decoration.** Every visual device maps to a real WorkSim fact (revision, verdict, business time). If it does not, it is removed.
2. **Status = icon + word (+ colour).** Never colour alone (UI-22, UI-35, NFR-21).
3. **Density where people work, air where people decide.** Workspace is dense (14 px base, 4–8 px gaps); landing, onboarding and portfolio breathe.
4. **Motion explains a state change.** Nothing animates without a cause in the data (§2.7).
5. **Equal themes.** Every screen, chart, Monaco theme and illustration ships in both themes from its first commit.

### 2.2 Colour tokens

#### 2.2.1 Core tokens (CSS variables in `src/styles/tokens.css`; mapped to Tailwind with `@theme inline`)

All values verified with an OKLCH → sRGB conversion and WCAG 2.1 contrast computation (§2.2.3). Hex is the sRGB fallback.

| Token | Role | Paper (light) | Blueprint night (dark) |
|---|---|---|---|
| `--canvas` | App background | `oklch(0.972 0.006 240)` `#F2F6F9` | `oklch(0.18 0.018 255)` `#0C1219` |
| `--surface` | Panels, sheets | `oklch(0.992 0.003 240)` `#FBFDFE` | `oklch(0.215 0.02 255)` `#131A23` |
| `--surface-sunken` | Wells, console, table stripes | `oklch(0.948 0.008 240)` `#E9EFF3` | `oklch(0.155 0.016 255)` `#080D13` |
| `--surface-raised` | Popovers, dialogs, dragged card | `oklch(0.997 0.002 240)` `#FDFEFF` (never pure white, WS-SLOP-09) | `oklch(0.25 0.022 255)` `#1B222C` |
| `--ink` | Primary text | `oklch(0.23 0.025 255)` `#151E29` | `oklch(0.93 0.01 240)` `#E2E9EE` |
| `--ink-muted` | Secondary text | `oklch(0.46 0.02 255)` `#515963` | `oklch(0.75 0.015 245)` `#A6AFB7` |
| `--ink-subtle` | Placeholders, disabled text, decorative labels (≥ 3:1 only) | `oklch(0.56 0.016 255)` `#6E757E` | `oklch(0.63 0.016 245)` `#818A92` |
| `--line` | Hairline dividers | `oklch(0.89 0.01 245)` `#D5DCE1` | `oklch(0.31 0.02 255)` `#2A313A` |
| `--line-strong` | Panel borders, table headers | `oklch(0.80 0.014 245)` `#B7BFC6` | `oklch(0.39 0.022 255)` `#3D4651` |
| `--line-input` | Input and control boundaries (≥ 3:1, WCAG 1.4.11) | `oklch(0.62 0.02 250)` `#7D8792` | `oklch(0.53 0.025 255)` `#626D7A` |
| `--primary` | Prussian ink: primary actions, links, selection | `oklch(0.43 0.12 258)` `#204E90` | `oklch(0.74 0.11 250)` `#73B0EE` |
| `--primary-hover` | Hover/pressed | `oklch(0.38 0.12 258)` `#114081` | `oklch(0.79 0.10 250)` `#88C0F9` |
| `--primary-fg` | Text on primary | `oklch(0.985 0.004 240)` `#F8FAFD` | `oklch(0.17 0.02 255)` `#091018` |
| `--primary-soft` / `--primary-soft-fg` | Info tint, selected rows | `oklch(0.935 0.03 255)` `#DDEBFE` / `oklch(0.38 0.11 258)` `#18417C` | `oklch(0.29 0.05 255)` `#1A2C44` / `oklch(0.84 0.07 250)` `#A8CFF7` |
| `--signal` | Brand accent (safety orange): logo mark, "now" markers, highlights. **Never a status colour, never body text** | `oklch(0.66 0.17 48)` `#E26B1B` | `oklch(0.76 0.15 55)` `#F99549` |
| `--signal-soft` / `--signal-soft-fg` | Highlight backgrounds | `oklch(0.95 0.03 62)` / `oklch(0.47 0.13 45)` `#933D08` | `oklch(0.29 0.05 50)` `#3F2313` / `oklch(0.84 0.10 60)` `#FBBB87` |
| `--success` / `--success-soft` | Passed, Approved, Merged, Done | `oklch(0.50 0.12 152)` `#1A763F` / `oklch(0.945 0.04 152)` `#DAF5E0` | `oklch(0.75 0.13 152)` `#68C584` / `oklch(0.28 0.045 152)` `#162F1E` |
| `--warning` / `--warning-soft` / `--warning-stripe` | Overdue, Blocked, Queued, Needs Update, incident hazard stripe | `oklch(0.52 0.11 70)` `#915C08` / `oklch(0.955 0.045 88)` `#FDEFCF` / `oklch(0.80 0.15 82)` `#EDB333` | `oklch(0.82 0.12 82)` `#EBBC63` / `oklch(0.29 0.045 80)` `#37290F` / `oklch(0.70 0.13 80)` `#C8942D` |
| `--danger` / `--danger-soft` | Failed, Blocking comment, errors, destructive | `oklch(0.53 0.19 27)` `#C22826` / `oklch(0.945 0.028 25)` | `oklch(0.71 0.16 25)` `#F5746D` / `oklch(0.29 0.06 25)` `#451E1C` |
| `--dusk` / `--dusk-soft` | Off Shift, Paused, offline agents | `oklch(0.46 0.05 275)` `#505674` / `oklch(0.94 0.018 275)` `#E7EBF8` | `oklch(0.74 0.06 275)` `#9FA8D1` / `oklch(0.27 0.035 275)` `#212538` |
| `--focus` | Focus ring (2 px + 2 px offset) | `oklch(0.55 0.17 255)` `#1570D1` | `oklch(0.76 0.12 250)` `#73B6FA` |
| `--danger-hover` | Hover/pressed on danger buttons | `color-mix(in oklab, var(--danger) 86%, var(--ink))` (oklab keeps the hue red; oklch drifts to crimson) | same formula (mixes toward the light Night ink) |
| `--backdrop` | Dialog and sheet scrim | `--ink` at 40 % | `--surface-sunken` at 80 % |
| `--grid` | Drafting grid lines (marketing/onboarding only) | `--line` at 55 % opacity | `--line` at 70 % opacity |

#### 2.2.2 Domain tokens

| Token group | Paper | Blueprint night | Use |
|---|---|---|---|
| Agent role tint / glyph (bg / fg) — **PM** h85 | `#EFE0C0` / `#5E4300` | `#3F3112` / `#E9CE94` | Role avatars (UI-06), chat author chips |
| **PO** h185 | `#C1ECE5` / `#00574E` | `#0C3B36` / `#93E3D8` | |
| **SM** h320 | `#EFD8F4` / `#5D3666` | `#3E2A43` / `#E9C1F2` | |
| **Tech Lead** h258 | `#CFE3FF` / `#274777` | `#22334C` / `#B1D3FF` | |
| **Peer Developer** h130 | `#D7E8C9` / `#375116` | `#2A381C` / `#C0DCA5` | |
| **QA Automation** h20 | `#FED6D5` / `#703133` | `#492828` / `#FFBDBB` | |
| **Technical Mentor** h60 | `#F9DBC4` / `#6A3A06` | `#452C17` / `#F9C59C` | |
| Diff added line / gutter | `oklch(0.95 0.045 152)` / `--success` | `oklch(0.29 0.055 152)` / `--success` | Monaco DiffEditor, portfolio diffs |
| Diff removed line / gutter | `oklch(0.95 0.03 25)` / `--danger` | `oklch(0.29 0.06 25)` / `--danger` | |
| Learner ticket edge | 3 px `--primary` left rule + "You" avatar | same | UI-22 (plus avatar and label, not colour alone) |
| Peer ticket | `--surface-sunken` fill, dashed `--line-strong` border, lock glyph | same | UI-27 |
| Chart categorical 1–6 | primary, signal, success, SM plum `oklch(0.52 0.10 320)`, PO teal `oklch(0.52 0.08 185)`, ochre `oklch(0.58 0.11 75)` | primary, signal, success; plum, teal, ochre at L 0.75 / 0.75 / 0.78 with the Paper hues (exact values in `tokens.css`; each ≥ 7.5 : 1 on `--surface`) | Charts always add direct labels or patterns |

All role-avatar pairs measured 6.6 – 8.4 : 1.

#### 2.2.3 Contrast verification (computed)

| Pair | Paper | Night | Requirement |
|---|---|---|---|
| ink / canvas · surface · sunken | 15.6 · 16.5 · 14.5 | 15.3 · 14.3 · 15.9 | ≥ 4.5 |
| ink / surface-raised | 16.7 | 13.0 | ≥ 4.5 |
| ink-muted / canvas · surface · sunken | 6.6 · 7.0 · 6.1 | 8.5 · 7.9 · 8.8 | ≥ 4.5 |
| ink-subtle / surface | 4.55 | 5.02 | ≥ 3 (non-text / large only) |
| line-input / surface | 3.55 | 3.32 | ≥ 3 (UI boundary) |
| primary-fg / primary · primary-hover | 7.9 · 9.7 | 8.3 · 10.0 | ≥ 4.5 |
| primary (as link text) / surface | 8.0 | 7.6 | ≥ 4.5 |
| success · warning · danger · dusk / surface | 5.5 · 5.5 · 5.7 · 7.0 | 8.3 · 9.9 · 6.3 · 7.5 | ≥ 4.5 |
| each status colour on its own `-soft` tint | 4.9 · 5.0 · 4.9 · 6.0 | 6.8 · 8.1 · 5.2 · 6.5 | ≥ 4.5 |
| signal / surface (graphic use only) | 3.2 | 7.8 | ≥ 3 |
| focus / surface · canvas | 4.8 · 4.5 | 8.2 · 8.8 | ≥ 3 |

Claude Code re-runs this table as a unit test (`tests/unit/tokens.contrast.test.ts`) whenever `tokens.css` changes.

#### 2.2.4 Theme mechanics

- `<html class="light|dark" data-theme-source="system|account">`; an inline script in `app/layout.tsx` applies the stored choice before first paint (no flash).
- Default = OS preference (UI-03). The choice is persisted per account through `AuthApi.updateProfile({ uiTheme })` (enum `UiTheme`: `system | light | dark`) and mirrored in `localStorage` for first paint.
- Theme switch uses the View Transitions API (circular reveal from the toggle, 280 ms); crossfade fallback; instant under reduced motion.

#### 2.2.5 Status vocabulary → token + icon (single source: `src/design/status.ts`)

| Domain value (CD-03) | Label | Token | Phosphor icon |
|---|---|---|---|
| `RunStatus.queued` / `running` | Queued (#n) / Running | primary-soft | `HourglassMedium` / `CircleNotch` (spins; static under reduced motion) |
| `passed` | Passed | success | `CheckCircle` |
| `failed` | Failed | danger | `XCircle` |
| `time_limit_exceeded` / `out_of_memory` / `process_limit` | Time Limit Exceeded / Out of Memory / Process Limit | danger | `Timer` / `Memory` / `TreeStructure` |
| output truncated (flag) | Output Truncated | warning | `Scissors` |
| `Verdict.approve` | Approved | success | `SealCheck` |
| `request_changes` / `changes_requested_final` | Changes Requested / Changes Requested (Final) | danger | `PencilSimpleLine` |
| `Severity.blocking` / `non_blocking` | Blocking / Non-blocking | danger / ink-muted | `WarningOctagon` / `ChatCircleText` |
| Blocked flag | Blocked | warning | `Prohibit` |
| Overdue | Overdue · missed {date} | warning | `CalendarX` |
| `TicketType.incident` | Incident | danger (stripe) | `Siren` |
| `EnrollmentStatus.paused` / Off Shift | Paused / Off Shift | dusk | `PauseCircle` / `MoonStars` |
| `MessageStatus.queued` | Queued | warning | `ClockCountdown` |
| `PrStatus.merged` | Merged | success | `GitMerge` |
| Needs Update (`RevisionEventKind.needs_update`) | Needs Update | warning | `ArrowsClockwise` |

#### 2.2.6 Monaco themes

Two themes, `worksim-paper` and `worksim-night`, generated from the tokens in `src/features/editor/monaco-themes.ts`: editor background = `--surface`, gutter = `--surface-sunken`, line highlight = `--primary-soft` at 50 %, selection = `--primary-soft`, cursor = `--signal`, tokens tuned to Paper/Night (keywords Prussian/sky, strings green, numbers ochre, comments `--ink-subtle` italic). The Monaco theme follows the app theme (UI-03).

### 2.3 Typography

| Family | Source | Used for |
|---|---|---|
| **Archivo** (variable `wght` 100–900, `wdth` 62–125) | `next/font/google`, `axes: ['wdth']` | Display headings (wdth 112–125, wght 620–760), uppercase title-block labels, large numerals (tabular) |
| **Atkinson Hyperlegible Next** (variable 200–800) | `next/font/google` | All UI and body text |
| **Atkinson Hyperlegible Mono** (variable 200–800) | `next/font/google` | Monaco (13 px), ticket IDs, timestamps, `main@r42`, kbd hints, console |

Rationale: Atkinson Hyperlegible was designed by the Braille Institute for low-vision legibility, which supports NFR-21; a single superfamily for UI and code keeps the product coherent; Archivo's expanded widths reproduce the lettering of drawing title blocks.

| Token | Size / line-height | Family · weight · width | Use |
|---|---|---|---|
| `display-2xl` | clamp(44px, 6vw, 72px) / 1.02 | Archivo 720 · wdth 125 | Landing hero only |
| `display-xl` | 48 / 52 | Archivo 700 · 122 | Landing sections, onboarding stage titles |
| `display-lg` | 36 / 40 | Archivo 680 · 118 | Public portfolio name, completion screens |
| `heading-xl` | 28 / 34 | Archivo 660 · 112 | Page titles |
| `heading-lg` | 22 / 28 | Archivo 640 · 110 | Section titles, dialog titles |
| `heading-md` | 18 / 24 | Atkinson Next 700 | Panel titles |
| `heading-sm` | 15 / 20 | Atkinson Next 700 | Card titles, table headers |
| `body-lg` | 16 / 24 | Atkinson Next 400 | Marketing and onboarding prose |
| `body` | 14 / 20 | Atkinson Next 400 | **Minimum for all readable text (UI-04)** |
| `body-strong` | 14 / 20 | Atkinson Next 650 | Emphasis |
| `label` | 12 / 16, uppercase, tracking 0.08em | Archivo 640 · wdth 118 | Title-block labels, column headers, chips (labels only, never sentences) |
| `mono` | 13 / 20 | Atkinson Mono 400 | Code (UI-04 minimum 13 px), console |
| `mono-sm` | 12 / 16 | Atkinson Mono 500 | Ticket IDs, timestamps beside a full-size label |
| `numeral-xl` | 40 / 44, `font-variant-numeric: tabular-nums` | Archivo 700 · 112 | Metric values |

Rules: prose max-width `72ch` (≤ 90 ch, UI-04); headings use `text-wrap: balance`, paragraphs `pretty`; numbers in tables and clocks are tabular; no italics for emphasis in UI.

### 2.4 Spacing, grid and layout

- **Spacing scale (px):** 0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128 (Tailwind `--spacing: 4px` base).
- **App shell:** top bar 52 px; navigation rail 64 px collapsed / 232 px expanded (persisted); workspace status bar 28 px; content gutter 24 px (app), 16 px (workspace panels).
- **Workspace default split (≥ 1280 × 720, UI-08):** Board 32 % | Editor column 46 % (Editor 68 % over Console 32 %) | Chat 22 %. Presets in the panel menu: **Balanced**, **Board focus**, **Code focus**, **Review focus**. Minimum panel widths: Board 300, Editor 480, Chat 300; a panel narrower than its minimum collapses to a labelled tab rail.
- **Marketing grid:** 12 columns, 1200 px max content, 24 px gutters; sections deliberately break the grid with full-bleed drafting sheets.
- **Breakpoints:** `sm` 360 (public portfolio floor, NFR-27), `md` 768, `lg` 1024, `xl` 1280 (workspace floor, UI-10), `2xl` 1536.

### 2.5 Radii, borders, elevation, layers

| Token | Value | Use |
|---|---|---|
| `--radius-xs` / `sm` / `md` / `lg` | 2 / 4 / 6 / 10 px | Chips & kbd / inputs & buttons / cards & panels / dialogs & sheets |
| `--radius-pill` | 999 px | Avatars, counters only |
| Borders | 1 px `--line` dividers; 1 px `--line-strong` panel edges; 1 px `--line-input` controls; 2 px `--primary` selected | Hairline-first |
| `--elev-1` | Paper: `0 1px 0 oklch(0.23 0.025 255 / .05), 0 1px 2px oklch(0.23 0.025 255 / .06)` · Night: `0 0 0 1px var(--line-strong)` | Cards at rest |
| `--elev-2` | Paper: `0 8px 24px -8px oklch(0.23 0.025 255 / .18), 0 2px 6px -2px oklch(0.23 0.025 255 / .10)` · Night: `0 0 0 1px var(--line-strong), 0 12px 32px -8px oklch(0 0 0 / .55)` | Popovers, menus |
| `--elev-3` | Paper: `0 24px 64px -16px oklch(0.23 0.025 255 / .28)` · Night: `0 0 0 1px var(--line-strong), 0 28px 72px -12px oklch(0 0 0 / .65)` | Dialogs |
| `--elev-drag` | Paper: `0 18px 40px -12px oklch(0.23 0.025 255 / .30)` · Night: `0 0 0 1px var(--line-strong), 0 18px 40px -12px oklch(0 0 0 / .6)` + surface-raised | Lifted Kanban card |
| z-index | base 0 · sticky 10 · rail 20 · topbar 30 · dropdown 40 · sheet 50 · modal 60 · toast 70 · tooltip 80 · dev-tools 90 | One scale in `src/design/z.ts`. A list, menu or popover opened from inside a sheet or dialog takes that container's layer, so it never opens behind it |

In Night, elevation is shown by a lighter surface step plus a hairline; shadows are secondary.

### 2.6 Iconography

- **Set:** Phosphor. Weights: `regular` for UI (20 px in controls, 16 px inline, 24 px in empty states), `bold` for active rail items, `duotone` only inside illustrations. Stroke colour = `currentColor`.
- **Custom glyphs (SVG components in `src/design/glyphs/`):**
  - Ticket types: Story (folded sheet), Bug (red-pen circle mark), Incident (hazard triangle on stripe), Buffer (spare-part bracket).
  - Agent roles (drafting symbols in a 32 px rounded-square tile with the role tint): PM = milestone diamond on a timeline, PO = stacked backlog sheets, SM = cycle arc with a tick, Tech Lead = dividers/compass, Peer Developer = angle brackets, QA Automation = caliper, Technical Mentor = lantern with a question hook.
  - Kanban columns: Backlog (stack), To Do (pin), In Progress (pencil), Code Review (magnifier over sheet), In QA (caliper), Done (stamp).
  - Brand: registration-mark (crosshair circle) logo glyph + "WorkSim" wordmark in Archivo wdth 125.
- Every icon-only button has an `aria-label` and a tooltip with the same text and its shortcut.

### 2.7 Motion system

#### 2.7.1 Tokens (`src/design/motion.ts`, mirrored as CSS variables)

| Token | Value | Use |
|---|---|---|
| `dur-instant` | 80 ms | Press feedback, checkbox ticks |
| `dur-fast` | 140 ms | Hover, tooltip, chip swaps |
| `dur-base` | 200 ms | Menus, tabs, toasts in |
| `dur-moderate` | 280 ms | Sheets, dialogs, theme reveal |
| `dur-slow` | 420 ms | Stamps, onboarding sheet changes |
| `dur-story` | 700 – 1200 ms | Marketing and onboarding storytelling only |
| `ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Enter / move |
| `ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Leave |
| `ease-draft` | `cubic-bezier(0.65, 0, 0.35, 1)` | Line drawing (DrawSVG), dimension lines |
| `spring-snap` | stiffness 520 · damping 40 · mass 0.9 | Card drop, panel snap |
| `spring-soft` | stiffness 260 · damping 32 | Layout shifts, list reorders |
| `stagger-list` | 24 ms, max 8 items | Lists, test rows |

No bounce or elastic curves. Exit is faster than enter. Interruptible animations (Motion) for anything the user can trigger repeatedly.

#### 2.7.2 Division of labour

- **Motion (`motion/react`)** — `layout` / `layoutId` for card moves and tab indicators, gestures and drag visuals, chat arrival, number tickers.
- **Overlays** — Dialogs, sheets, popovers and menus animate with CSS (Radix data-state) using the motion tokens; Motion is used for layout, list reorder, drag and gesture, loaded lazily on the routes that use it.
- **GSAP** — timelines: landing ScrollTrigger story, DrawSVG line drawing (stepper, timeline routes, illustrations), SplitText on two display headlines, onboarding sheet unfold, verdict stamps. Always inside `useGSAP` with scoped selectors; never animates an element Motion also animates.
- **R3F** — the two scenes in §2.8.3.
- **CSS** — hover/focus transitions, skeleton scan line.

#### 2.7.3 Reduced motion

`prefers-reduced-motion: reduce` **or** the in-app setting *Settings → Appearance → Reduce motion* set to **Always reduce**. The setting has two values, **Match system** (default) and **Always reduce**; it can add reduction but never switch off an OS-level reduce preference. In that mode, transforms are replaced by ≤ 120 ms opacity crossfades; ScrollTrigger story becomes stacked static sections; R3F scenes become static SVG posters; spinners become static icons with "Loading…" text; no parallax, no auto-playing loops. Playwright runs visual snapshots with `reducedMotion: 'reduce'` to keep them deterministic and runs one motion-on smoke per screen.

#### 2.7.4 Signature interactions (each tied to a state change)

| ID | Moment | Choreography |
|---|---|---|
| MO-01 | Landing "Sprint Machine" | Scroll scrubs one ticket through the six column stations of a 3D drafting table; at each station a dimension line draws to a real UI fragment (board card, console run, review comment, QA result) and the copy panel changes; ends with a `MERGED · main@r42` stamp |
| MO-02 | Kanban drag | Lift: scale 1.02, `--elev-drag`, rotation follows horizontal drag velocity (clamped ±3°). Valid columns show a hatched `--primary-soft` highlight with "Drop to move to {Column}"; invalid columns dim to 55 % with a lock glyph and "Not allowed: {rule}". Drop: `spring-snap` settle. Server rejection: card returns along its path (280 ms) with one 6 px lateral nudge and a rule toast (UI-23) |
| MO-03 | Chat arrival | New message: 8 px rise + fade (200 ms); author chip appears first; streamed tokens render with a block caret; typing indicator = three short pen strokes drawing in sequence; Mentor's whole reply appears at once after the indicator (FR-62) |
| MO-04 | Incident card | Hazard stripe draws left → right (`ease-draft`, 420 ms), then the card content fades in; card stays pinned (UI-26) |
| MO-05 | Review timeline | Stages Gate → Tech Lead Review → QA → Merged on a route line; completed segments draw in; the current stage has a slow opacity pulse (no glow); verdict arrives as an ink stamp: scale 1.12 → 1, rotate −4° → −2°, 240 ms, with a paper-press shadow |
| MO-06 | Test run | A plotter line advances while Running; result rows reveal with `stagger-list`; pass ticks draw; failing rows get a red-pen underline |
| MO-07 | Onboarding | Each Genesis stage is a drawing sheet on a stack; "Confirm & Continue" draws a tick into the title block and slides the next sheet in; final confirmation unfolds the sheet into the workspace (shared-element transition) |
| MO-08 | `main` advances | Status-bar `main@rN` rolls like an odometer; the "Update from main" banner slides down from the editor header |
| MO-09 | Sprint transition | Title-block `SPRINT n → n+1` counter roll + sprint seal stamp on the dashboard |
| MO-10 | Loading | Skeleton blocks appear only after 300 ms (UI-59) with a faint scan line (1.6 s); never on reduced motion |
| MO-11 | Theme switch | View-transition circular reveal from the toggle (§2.2.4) |

### 2.8 Drafting motifs and visual assets

#### 2.8.1 Decorative system (`src/design/drafting/`)

`<GridPaper density="5|10" />` (SVG pattern), `<CornerTicks />` (registration corners on sheets), `<DimensionLine from to label />` (progress and spacing annotations), `<TitleBlock fields=[…] />`, `<RevisionTag rev="2" />`, `<Stamp kind="approved|changes|merged|void|recorded" />`, `<HazardStripe />`. All take colours from tokens, so both themes work automatically.

#### 2.8.2 2D illustrations (hand-authored, token-driven SVG components; no raster, no stock)

Line-drawn in the drafting style, 1.5 px strokes, `currentColor` + one accent fill. Each has a drawn-in animation (DrawSVG, once) and a static form.

| ID | Illustration | Used on |
|---|---|---|
| IL-01 | Empty drafting table with a pinned blank card | Empty board column / no tickets |
| IL-02 | Quiet inbox tray | No notifications |
| IL-03 | Two speech bubbles on a sheet, one "AI" tag | Empty channel |
| IL-04 | Magnifier over a blank catalog sheet | Catalog filters with no results |
| IL-05 | Misplaced drawing sheet with a "SHEET NOT FOUND" title block | 404 |
| IL-06 | Plotter with a jammed sheet | 500 / error boundary |
| IL-07 | Unplugged cable with dashed path | Reconnecting / offline |
| IL-08 | Desk lamp switched off | Paused enrollment |
| IL-09 | Moon over a drafting table | Off-shift notice |
| IL-10 | Protractor with a tick | Knowledge check completed |
| IL-11 | Folded sheet with a lock | Private portfolio (owner view) |
| IL-12 | "VOID" stamp | Revoked certificate |
| IL-13 | Desktop sheet annotated "1280 × 720 min" | Viewport guard |
| IL-14 | Squad roster sketch (7 role glyphs around a table) | Onboarding final step, landing |

Optional exploration: the Figma connector's vector-illustration generator may be used to sketch IL-xx ideas; only cleaned, token-driven SVG components enter the repo.

#### 2.8.3 3D (two placements only, lazy and optional)

| ID | Scene | Implementation | Fallback |
|---|---|---|---|
| 3D-01 | Landing hero "Sprint Machine": isometric drafting table, six station plinths, one ticket card travelling, cables as dimension lines | **No runtime requests to third-party hosts** (no remote Draco decoder, no drei `Environment` presets; any model, decoder or HDR file is self-hosted under `public/`). R3F + drei: procedural geometry (`RoundedBox`, extruded SVG glyphs via `SVGLoader`/`Extrude`), `Edges` for ink outlines, flat `meshStandardMaterial` coloured from tokens (re-read on theme change), orthographic camera, `frameloop="demand"`, `dpr={[1, 1.75]}`, `PerformanceMonitor` lowers DPR; scroll progress from GSAP ScrollTrigger drives the card along a `CatmullRomCurve3` | Static SVG poster (same composition) for reduced motion, no WebGL, `saveData`, or low-end devices; the hero headline or the poster is the LCP element (FU-028) |
| 3D-02 | Onboarding final step "Meet your squad": seven role tokens on a round table that settle into place, then the learner's seat lights up | Same stack, < 40 meshes, mounted only on the last stage | IL-14 static |

"Badges" = **Sprint seals**: one seal per closed sprint (from `sprint_closed` records), rendered as an embossed SVG medallion with CSS 3D tilt that follows the pointer (max 8°), shown on the dashboard and public portfolio Overview. No WebGL.

### 2.9 Shared component standards

All components live in `src/components/ui/` (restyled shadcn primitives) and `src/components/patterns/` (WorkSim compositions). Each component has every state from UI-02: default, hover, focus-visible, active, disabled, loading (+ selected, invalid where relevant), and appears in `/dev/design-system`.

| Component | Variants / sizes | Rules |
|---|---|---|
| **Button** | `primary` (ink fill), `secondary` (surface + line-input border), `ghost`, `danger`, `link`; sizes `sm` 28, `md` 32 (default), `lg` 40; icon-only square | Loading = spinner replaces leading icon + label stays (width locked); disabled buttons that block a task carry a tooltip with the reason (UI-36); blocked and loading buttons use `aria-disabled` (stay focusable so the reason is reachable by keyboard) and ignore activation; on public and touch-reachable pages the reason is also shown as visible helper text, because tooltips don't open on touch; one primary per region |
| **Input / Textarea** | `md` 32 / `lg` 40 | Label above (never placeholder-as-label); helper text below; inline error below in `--danger` with `WarningCircle` icon, `aria-describedby`; validate on blur, then live while correcting (UI-12); character counter where a minimum exists (UI-25) |
| **Password field** | with live policy checklist | Checklist items: "8+ characters", "1 uppercase letter", "1 digit", "1 special character" — each ✓/✗ icon + text (UI-12) |
| **Select / Combobox** | searchable for long lists (IANA timezones, UI-15) | Keyboard: type-ahead, arrows, Enter; shows selected value in mono where it is an identifier |
| **Checkbox / Switch / Toggle group** | — | Switch states stated in words next to it ("Public" / "Private", UI-55); weekday toggles show full day names to screen readers |
| **Dialog** | `confirm` 440 px (UI-60), `form` 560 px, `focus-task` 880 px (S-24b) | Title block header; consequence sentence in bold; destructive confirm in `danger` with initial focus on Cancel; Escape closes unless a task is in progress; a backdrop press does not close a dialog (sheets do); focus returns to trigger |
| **Typed confirmation** | for account deletion | Confirm button disabled until the input equals `DELETE` (UI-16) |
| **Sheet (side panel)** | right 420 / 560 px | Project Docs (UI-21), user detail (admin), burndown drawer |
| **Toast** | `success` and `info` (auto-dismiss 5 s), `warning` and `error` (stay until dismissed) | Bottom-left in the workspace (clear of the editor's active line and the chat composer on the right, UI-57), bottom-right elsewhere; max 3 visible; `role="alert"` for `error` only, `role="status"` for the rest; every toast also logs to the notification-free "Recent messages" list in the help menu |
| **Banner** | `info`, `warning`, `danger`, `dusk` | Full width under the top bar or editor header; icon + one sentence + at most one action (Reconnecting and Off Shift have none); priority when several apply: Reconnecting › Paused › Off Shift › Main advanced › Unverified email |
| **Skeleton** | text, card, table-row, board-column, editor | Shown only after 300 ms (UI-59); matches final layout to keep CLS ≤ 0.1 (NFR-01) |
| **Empty state** | `inline` (in panels), `page` | Illustration (IL-xx) + one-line explanation + one next action button (UI-59) |
| **Error state** | `inline`, `page` | Cause + corrective action in plain language + "Try again" (UI-58); correlation id shown only as "Reference: abc123" for 500s; an error of the browser gets an id of its own with the same label and format |
| **Badge / Chip** | status (§2.2.5), count, `AI` | **AI badge:** mono `AI` in a 1 px bordered chip (`--ink-muted` border), always next to agent names (UI-06, FR-54); never animated |
| **Avatar** | learner (photo or initials), agent (role glyph tile) | Agents never show a green "online dot"; presence is a text label "Online" / "Offline" / "Available 24/7" (UI-06, UI-39) |
| **Tabs** | underline (pages), segmented (panels) | Animated indicator via `layoutId`; URL-synced for deep links (UI-11) |
| **Table** (admin) | dense / comfortable | Sortable headers with `aria-sort`, filter row, search, 50 rows per page max (UI-61), sticky header, empty and error rows |
| **Tooltip / Popover / Hover card** | — | 400 ms open delay, instant on focus; Escape closes a tooltip without moving the focus, and it stays open while the pointer is over it or its control has the focus (WCAG 1.4.13); contains the shortcut in a `kbd` |
| **Kbd** | — | Mono 12 px, platform-aware (⌘ vs Ctrl, UI-69) |
| **Command palette** | ⌘K / Ctrl+K | Actions are the same functions as buttons (same labels, UI-02); groups: Navigate, Ticket, Code, Chat, View |
| **Ticket card** | learner, peer, incident, blocked, overdue, dragging, keyboard-grabbed | Shows ID (mono), type glyph, title (2 lines), points, assignee avatar (+AI badge for peers), due date; badges stack in fixed order Incident › Blocked › Overdue (UI-22, UI-25, UI-26) |
| **Charts** | line (burndown), bar (velocity), radial gauge + bar (metrics), area (admin) | Value labels on the chart, `<figure>` with `<figcaption>` and a visually-hidden data table (UI-53); patterns for series where colour would be the only difference |
| **Code block** | Shiki dual theme | Copy button; language label; long lines scroll horizontally |
| **Diff view** | Monaco DiffEditor (inline / side-by-side) | Read-only; review comments as view zones (§3 S-25) |
| **Clock** | business date/time + timezone | Always with timezone label (UI-05), tabular numerals, `aria-live="off"` (announced only on shift-state change) |

### 2.10 Copy and label dictionary

Strings live in `src/content/strings/en.ts` (typed keys; externalized per UI-05 / NFR-29). The same action always uses the same label (UI-02).

| Key | Label |
|---|---|
| `action.runTests` | Run Tests |
| `action.submitPr` | Submit PR |
| `action.flagBlocked` | Flag as Blocked |
| `action.clearBlocked` | Clear Blocked Flag |
| `action.moveTo` | Move to… |
| `action.updateFromMain` | Update from main |
| `action.keepMine` / `takeMain` / `editManually` | Keep Mine / Take main / Edit Manually |
| `action.confirmContinue` | Confirm & Continue |
| `action.format` | Format |
| `action.withdrawPr` | Withdraw PR |
| `action.reply` / `markResolved` | Reply / Mark Resolved |
| `action.retake` | Retake for practice |
| `action.markAllRead` | Mark all as read |
| `action.resendLink` | Resend link |
| `action.reloadLatest` / `overwrite` | Reload latest / Overwrite |
| `action.projectDocs` | Project Docs |
| `action.enroll` | Enroll in {Track} track |
| `action.withdrawEnrollment` | Withdraw from simulation |
| `action.copyLink` | Copy link |
| `action.exportData` / `deleteAccount` | Download my data / Delete account |
| `action.publishVersion` | Publish version |
| `action.revokeCertificate` | Revoke certificate |
| `state.onShift` / `offShift` / `paused` | On Shift / Off Shift / Paused |
| `state.saved` / `saving` / `unsaved` | Saved / Saving… / Unsaved changes |
| `state.connected` / `reconnecting` | Connected / Reconnecting… |
| `marker.systemRecorded` | System-recorded |
| `marker.scoreOfRecord` | Score of record (first attempt) |
| `marker.mentorUsage` | Mentor hints this sprint: {n} — private, not part of any score |

**Error message pattern (UI-58, NFR-22):** *{What happened}. {What to do}.* — e.g. "Your session has expired. Sign in again to continue." Rule-violation toasts name the rule in plain words plus its code: "Can't move SIM-14 to In Progress: you already have 2 tickets in progress (WIP limit). Move one back to To Do first." Agent outages appear as the agent's in-character status message, never as a toast (NFR-07).

---

## 3. Screen-by-Screen Blueprint

### 3.1 Route map

Route groups in `src/app/`: `(marketing)`, `(auth)`, `(app)` (learner shell), `(workspace)` (workspace shell), `(public)` (minimal shell, SSR), `(admin)`, `(proctor)`, `(exam)`, `(dev)` (excluded from production builds).

| ID | Route | Screen | SCR | Role | Priority | Phase |
|---|---|---|---|---|---|---|
| S-01 | `/` | Landing page | 17 | Public | S | 1 |
| S-02 | `/methodology` | How metrics are calculated (Appendix B) | 12 (linked from SCR-12) | Public | C | 9 |
| S-10 | `/sign-in` | Sign in (+ lockout state) | 01 | All | M | 1 |
| S-11 | `/register` | Register | 01 | All | M | 1 |
| S-12 | `/verify-email`, `/verify-email/confirm?token=` | Verify email (pending + result) | 01 | Learner | M | 1 |
| S-13 | `/forgot-password` | Request password reset | 01 | All | M | 1 |
| S-14 | `/reset-password?token=` | Set new password | 01 | All | M | 1 |
| S-15 | `/sign-in/link-account` | Confirm Google account link (FR-07) | 01 | Learner | S | 1 |
| S-20 | `/dashboard` | Learner dashboard | 02 | Learner | M | 2 |
| S-21 | `/catalog` | Simulation catalog | 03 | Learner | M | 2 |
| S-22 | `/catalog/[simulationId]` | Simulation detail + M-01 enrollment dialog | 03 | Learner | M | 2 |
| S-23 | `/enrollments/[enrollmentId]/onboarding?stage=1…7` | Project Genesis stepper (+ BPMN viewer, shift step) | 04 | Learner | M | 3 |
| S-24 | `/w/[enrollmentId]` | Workspace shell (4 panels + status bar) | 05/06/07 | Learner | M | 4 |
| S-24a | `/w/[id]?panel=board` | Kanban board panel | 05 | Learner | M | 4 |
| S-24b | `/w/[id]/tickets/[ticketId]` | Ticket detail (intercepted dialog; full page on reload) | 08 | Learner | M | 4 |
| S-24c | `/w/[id]?panel=editor&file=` | Editor panel | 06 | Learner | M | 5 |
| S-24d | `/w/[id]/working-copies/[copyId]/conflicts` | Per-file conflict resolution | 06 | Learner | M | 5 |
| S-24e | `/w/[id]?panel=console` | Test console | 06 | Learner | M | 5 |
| S-24f | `/w/[id]?panel=chat&channel=&message=` | Squad chat | 07 | Learner | M | 6 |
| S-24g | `/w/[id]?docs=[stage]` | Project Docs side sheet | 04 | Learner | S | 3 |
| S-24h | `/w/[id]?drawer=sprint` | Sprint progress, burndown, velocity drawer | 05 | Learner | S | 4 |
| S-25 | `/w/[id]/pull-requests/[prId]?rev=&mode=` | Pull request review & diff inspector | 09 | Learner | M | 7 |
| S-26 | `/w/[id]/knowledge-checks/[checkId]` | Sprint knowledge check (+ results, history) | 10 | Learner | M | 8 |
| S-27 | top-bar popover + `/notifications` | Notification center | 13 | Learner | M | 8 |
| S-28 | `/settings/[tab]` | Profile & work settings (7 tabs) | 11 | Learner / Admin / Proctor | M | 9 |
| S-29 | `/portfolio` | My portfolio (owner preview, visibility state) | 11/12 | Learner | M | 9 |
| S-30 | `/enrollments/[enrollmentId]/complete` | Simulation completed | 02 | Learner | M | 8 |
| S-40 | `/portfolio/[slug]/[tab]` | Public portfolio (SSR, ≥ 360 px) | 12 | Recruiter | M | 9 |
| S-41 | `/portfolio/[slug]` (unavailable) | Neutral "Not found" | 12 | Recruiter | M | 9 |
| S-50 | `/certification/book/[enrollmentId]` | Exam booking flow | 15 | Learner | C | 11 |
| S-51 | `/certification` | My bookings & certificates | 15 | Learner | C | 11 |
| S-52 | `/proctor` | Proctor portal: code validation + ID check | 16 | Proctor | C | 11 |
| S-53 | `/exam/[attemptId]` | Secure exam mode | 16 | Learner (on site) | C | 11 |
| S-54 | `/verify/[certId]` | Certificate verification (SSR, ≥ 360 px) | 15 | Public | C | 11 |
| S-60 | `/admin` | Operational dashboard | 14 | Admin | S | 10 |
| S-61 | `/admin/users`, `/admin/users/[userId]` | User lifecycle | 14 | Admin | M | 10 |
| S-62 | `/admin/content`, `/admin/content/[simulationId]/versions/[versionId]` | Content versions & draft editor | 14 | Admin | M | 10 |
| S-63 | `/admin/quotas` | LLM usage & budgets | 14 | Admin | M | 10 |
| S-64 | `/admin/audit` | Audit log | 14 | Admin | M | 10 |
| S-65 | `/admin/centers` | Centers & proctor accounts | 14 | Admin | C | 11 |
| S-66 | `/admin/certificates` | Certificates & revocation | 14 | Admin | C | 11 |
| S-70 | `not-found.tsx` | 404 | 18 | All | M | 0 |
| S-71 | `error.tsx` / `global-error.tsx` | Error boundary | 18 | All | M | 0 |
| S-72 | (component on workspace routes) | Viewport guard < 1280 × 720 | 18 | Learner | M | 0 |
| S-73 | `/suspended` | Account suspended | 18 | All | M | 1 |
| S-74 | `/forbidden` | 403 | 18 | All | M | 0 |
| S-75 | `/dev/design-system` | Component & token gallery (dev only) | — | Team | — | 0 |

Modals and overlays: **M-01** Enrollment confirmation · **M-02** Flag as Blocked · **M-03** Move to… menu · **M-04** Stale save · **M-05** Submit PR confirmation · **M-06** Keyboard shortcuts (`?`) · **M-07** Command palette (⌘K) · **M-08** Delete account · **M-09** Withdraw enrollment · **M-10** Publish content version · **M-11** Revoke certificate · **M-12** Withdraw PR · **M-13** Agent profile card · **M-14** Session expired · **M-15** Discard draft (admin).

### 3.2 Shell and global elements (UI-01, UI-07, UI-09)

**Top bar (52 px, all authenticated views).** Left: logo glyph + "WorkSim" (links to dashboard). Centre-left: enrollment switcher chip "{Simulation} · {Track} · Sprint {n}" (only when an enrollment is in context; dropdown lists active enrollments, max 2, FR-14). Right: ⌘K search button ("Search or run a command"), notification bell with unread count (S-27), theme toggle (`SunDim` / `MoonStars` / `Desktop` cycle with tooltip "Theme: System"), user menu (avatar → Profile, Settings, Keyboard shortcuts, Sign out).

**Navigation rail (64/232 px).** Learner: Dashboard (`SquaresFour`), Catalog (`Books`), Workspace (`Kanban` — disabled with tooltip "Finish onboarding to unlock the workspace" while locked), Portfolio (`IdentificationBadge`), Settings (`GearSix`). Admin: Dashboard, Users, Content, Quotas, Audit log (+ Centers, Certificates «C»). Proctor: Proctor Portal. Collapse toggle at the bottom ("Collapse navigation"); state persisted (UI-07).

**Workspace status bar (28 px, UI-09).** Left → right: `SPRINT 2 · {goal truncated}` · clock `Tue 14 Dec · 10:42 Africa/Cairo` · shift chip (`On Shift` success / `Off Shift` dusk / `Paused` dusk) · autosave (`Saved` / `Saving…` / `Unsaved changes`) · `main@r42` · connection (`Connected` / `Reconnecting…` danger). Each item is a button opening its detail popover (shift window, sync status).

**Public shell (UI-01).** Minimal header: WorkSim wordmark (links to `/`), no navigation; footer: "Records on this page are generated by WorkSim from system events." + link to `/methodology`.

---

### 3.3 Public and marketing

#### S-01 Landing page `/` (SCR-17, SRS rev. i)
- **Purpose:** explain WorkSim to learners and recruiters in under a minute; route to Register / Sign in / sample portfolio.
- **Layout (desktop):**
  1. **Header** (sticky, transparent until scroll → `--surface` + hairline): wordmark; links "How it works", "For recruiters", "Metrics"; buttons "Sign in" (ghost) and "Start your first sprint" (primary).
  2. **Hero** (asymmetric, 7/5 split on `GridPaper`): left — label `WORKSIM · VIRTUAL WORK EXPERIENCE`, headline (display-2xl, SplitText line reveal) **"Ship real tickets with an AI squad before your first job."**, sub "Pull tickets, write and test code, pass code review and QA, and leave with a portfolio recruiters can verify." Buttons "Start your first sprint" / "See a sample portfolio" (link to the seeded showcase `/portfolio/[slug]`). Right — 3D-01 Sprint Machine (poster first).
  3. **Scroll story "One ticket, start to merge"** (pinned, 6 steps; MO-01): Backlog → To Do (sprint planning by the Scrum Master) → In Progress (Monaco fragment with Run Tests) → Code Review (Tech Lead comment with Blocking chip, "Round 1 of 3") → In QA (hidden-suite result: names only) → Done (`MERGED · main@r42`). Each step's right column is a live, non-interactive render of the real component with mock data.
  4. **"Your squad"**: seven role glyph tiles with role, availability ("Shift-bound" / "Available 24/7") and one sentence each; plain `AI` badges; note "Every teammate is an AI agent and is labelled as one."
  5. **"Work like a real shift"**: shift window diagram (8-hour band on a week strip), off-shift queue explanation, auto-pause; illustration IL-09.
  6. **"Disruptions happen"**: three Must event types as hazard-striped incident cards.
  7. **"Evidence recruiters can check"**: portfolio fragment with metric MT-1 – MT-6 chips and the "System-recorded" seal; link "How metrics are calculated" → `/methodology`.
  8. **Footer**: AASTMT graduation project note, links (Sign in, Register, Methodology), theme toggle.
- **Assets:** 3D-01, IL-14, drafting motifs, SplitText on two headlines only.
- **States:** WebGL unsupported / reduced motion → poster + static stacked story; slow network → the hero headline or the poster is the LCP element, LCP ≤ 2.5 s (NFR-01; FU-028 option a).
- **Icons:** role glyphs, `ArrowRight`, `Play` (none autoplaying).
- **Playwright:** LCP element is the hero headline or the poster, LCP ≤ 2.5 s (FU-028 option a: an inline SVG poster is not an LCP candidate); no console errors; story steps reachable by keyboard (each step heading focusable via skip links "Skip story"); axe both themes; reduced-motion variant shows all 6 steps without scroll pinning; 360 px renders without horizontal scroll.

#### S-02 Methodology `/methodology` (C)
- One sheet per metric MT-1 – MT-7: name, formula rendered in mono, worked example with numbers, what is excluded (e.g. MT-2 excludes gate failures and rebase-only resubmissions), priority. Linked from every metric "How this is calculated" (UI-53). SSR, responsive.

---

### 3.4 Authentication and account (SCR-01)

Shared layout: two-column sheet (form left 440 px, right a quiet drafting panel with IL-14 and three bullets); single column below 1024 px.

#### S-10 Sign in `/sign-in`
- **Fields:** Email, Password (show/hide toggle `Eye`/`EyeSlash`, `aria-pressed`). Links: "Forgot password?", "Create an account". Button "Sign in". Divider "or" + "Continue with Google" «S» + "Continue with LinkedIn" «C» (hidden unless enabled by config).
- **States:** submitting (button loading); `InvalidCredentials` → form-level error "Email or password is incorrect. Check both and try again." (no field blame); `AccountLocked` (423) → danger banner "Too many failed attempts. Try again in **14:52**." with a live countdown (`aria-live="polite"` every minute) and the form disabled (UI-14); `AccountSuspended` → redirect S-73; `RateLimited` → "Too many sign-in attempts from this network. Wait {n} seconds."
- **After success:** unverified → S-20 with the unverified banner; returning from inactivity → toast "Welcome back. Your simulation has resumed." (FR-69 resume, NotificationType `simulation_resumed`).
- **Playwright:** happy path; 5 wrong passwords → lockout banner with countdown (clock-controlled); neutral error text; keyboard-only submit.

#### S-11 Register `/register`
- **Fields:** Full name, Email, Password (live checklist §2.9), Confirm password; checkbox "I agree to the processing of my data for this simulation (PDPL 151/2020)" with link; button "Create account".
- **Validation:** inline as you type after first blur (UI-12); `EmailTaken` (409) → field error "An account with this email already exists. Sign in instead." with link.
- **Success:** S-12 pending state.

#### S-12 Verify email
- **Pending (`/verify-email`):** IL-02 variant (envelope), "Check your inbox", "We sent a verification link to **n…@example.com**. It expires in 24 hours." Button "Resend link" disabled with countdown "Resend link in 0:42" (60 s cooldown, FR-02, UI-13). Link "Continue to dashboard" (unverified users may log in but not enroll).
- **Confirm (`/verify-email/confirm?token=`):** success stamp "EMAIL VERIFIED" → "Go to catalog"; expired/used token → "This link has expired or was already used. Request a new one." + "Resend link".
- **Global unverified banner (UI-13)** on all app pages until verified: warning banner "Verify your email to enroll in simulations." + "Resend link" (same cooldown).

#### S-13 Forgot password / S-14 Reset password
- **S-13:** Email + "Send reset link"; always the same confirmation "If an account exists for this email, we've sent a reset link. It expires in 15 minutes." (FR-06, UI-14).
- **S-14:** New password (checklist) + Confirm; success → "Password updated. All other sessions were signed out." → "Sign in"; invalid token → same expired message pattern.

#### S-15 Link Google account (FR-07, «S»)
- "An account with **{email}** already exists. Enter its password to link Google sign-in." Password field + "Link accounts" / "Cancel".

#### S-73 Account suspended
- IL-08 variant, "Your account is suspended. Contact the platform administrator if you think this is a mistake." No navigation except Sign out.

---

### 3.5 Learner dashboard, catalog, enrollment

#### S-20 Dashboard `/dashboard` (SCR-02)
- **Layout:** page title block `DASHBOARD · {Name}` with today's date in the learner's timezone. Grid: left 8 columns — **Active enrollments** (max 2 large sheets); right 4 — **Notifications** (latest 5, "View all"), **Shift window** summary ("Your shift: 09:00–17:00 Africa/Cairo · Sun–Thu · On Shift now"), **Sprint seals** row.
- **Enrollment sheet:** title block (Simulation, Track, Status chip, Sprint n of N), progress dimension line (Done vs required story points), next action button by state: `onboarding` → "Continue onboarding (stage {k} of 6)"; `active` → "Open workspace"; `paused` → "Resume" (explains timers resume on activity); `completed` → "View completion"; knowledge check available → secondary "Take Sprint {n} knowledge check". Kebab menu: "Withdraw from simulation" (M-09, «S»).
- **Empty:** IL-01 + "You're not enrolled in a simulation yet." + "Browse catalog".
- **States:** skeletons (2 sheets); error → inline error with retry; unverified → banner + enrollment CTA replaced with "Verify your email to enroll".
- **Motion:** sprint seal tilt; MO-09 when a sprint just advanced (once, flag stored).
- **Playwright:** each enrollment state renders the right CTA; withdraw dialog flow; 2-enrollment layout; empty state.

#### S-21 Catalog `/catalog` (SCR-03, UI-17)
- **Layout:** title block; filter bar (Track segmented: All / Frontend / Backend; Difficulty multi-select; Domain multi-select; search input "Search simulations"); results grid of catalog cards (3 columns at 1280, 2 at 1024, 1 at 768); result count "6 simulations".
- **Card:** domain label, title (heading-sm), difficulty chip (Beginner / Intermediate / Advanced), tracks with language chips ("Frontend · TypeScript/React", "Backend · Python/FastAPI"), "≈ 3 sprints", baseline competencies (first 3 + "+2"), status ribbon if already enrolled ("Enrolled · Sprint 2"). Whole card links to S-22.
- **Behaviour:** filters update results without full reload, URL-synced (`?track=frontend&difficulty=beginner`), debounced search 200 ms; layout animation on filter (`spring-soft`).
- **Empty filter result:** IL-04 + "No simulations match these filters." + "Clear filters".
- **Playwright:** filters combine correctly against seed data; URL restore; keyboard filter operation.

#### S-22 Simulation detail `/catalog/[simulationId]`
- **Layout:** header sheet (domain, title display-lg, difficulty, sprint count, short description) with an isometric 2D illustration of the simulated product; sections: **What you'll build** (per-track summary), **Tracks** (two side-by-side track sheets: languages, test tools from FR-35 — Frontend: TypeScript + React, Vitest, React Testing Library, jsdom, ESLint; Backend: Python 3.11 + FastAPI, pytest, httpx, SQLite in-memory, ruff), **Baseline competencies**, **Your squad** (role glyphs), **How progress works** (progress-gated sprints, soft deadlines, knowledge checks).
- **Primary actions:** per track "Enroll in Frontend track" / "Enroll in Backend track".
- **Guards:** unverified → buttons disabled + tooltip "Verify your email to enroll" (FR-02); already enrolled in this simulation → "You're already enrolled (Backend track) · Open"; 2 active enrollments → disabled + "You can have at most 2 active simulations (FR-14)".
- **M-01 Enrollment confirmation (UI-18):** title "Enroll in the Backend track?"; summary list: Track, Languages, Test tools, "Content version v3 (fixed for this enrollment)"; rules: "One active enrollment per simulation · at most two active enrollments · **the track can't be changed later**". Buttons "Cancel" / "Enroll in Backend track". Loading → progress steps text ("Creating your repository…", "Seeding Sprint 1 backlog…", "Assembling your squad…") mirroring FR-13; success → redirect to S-23. Errors `EnrollmentLimit` (409) / `EmailNotVerified` (403) → inline in the dialog.
- **Playwright:** guard states; dialog content exact; successful enrollment creates onboarding enrollment in mock state.

---

### 3.6 Project Genesis onboarding (SCR-04)

#### S-23 Genesis stepper `/enrollments/[enrollmentId]/onboarding?stage=k`
- **Layout:** full-height drafting desk. Left rail (280 px): vertical stepper of 7 steps with title-block numbering — 1 Stakeholder Vision, 2 Business Process (BPMN 2.0), 3 Requirements (SRS snippet), 4 Project Plan (PM tasks, milestones, time/cost), 5 Product Backlog (flat file), 6 Sprint 1 Backlog, 7 Your Shift Window. Each step shows state: Locked (`LockSimple`), Current, Confirmed (drawn tick). Centre: the stage "sheet" (max 880 px) with title block (`STAGE 2 OF 6 · BUSINESS ANALYST · REV 1`); author role glyph + "Prepared by the Business Analyst" (a narrative role, not a squad agent; no AI badge needed since no agent speaks). Bottom bar: progress dimension line, "Back", "Confirm & Continue".
- **Gate behaviour (UI-19):** "Confirm & Continue" enabled only after the stage content has been scrolled to the end (sentinel via IntersectionObserver; for short content it is enabled immediately); tooltip when disabled "Scroll to the end of this stage to continue". Stages confirm in order (`StageOutOfOrder` 409 if the URL skips ahead → redirect to the current stage with toast "Finish the current stage first").
- **Stage renderers:**
  - 1 Vision: prose + key goals list.
  - 2 BPMN viewer (UI-20): pre-rendered SVG in `react-zoom-pan-pinch`; controls "Zoom in", "Zoom out", "Fit to screen", "Full screen" (`ArrowsOut`), toggle "View as text" which swaps to the textual process description (ordered steps, actors, gateways); keyboard: `+`/`-`/`0`, arrows pan.
  - 3 SRS snippet: numbered requirements in a sheet with requirement IDs in mono.
  - 4 Project plan: milestones timeline (dimension line), task table (task, estimate, cost), totals.
  - 5 Backlog flat file: table of user stories (ID, story, functional goal, acceptance criteria expandable, calculation rules).
  - 6 Sprint 1 backlog: ticket preview cards (read-only) with the sprint goal.
  - 7 Shift window: the S-28 shift editor component (UI-15) with defaults (detected timezone, 09:00, Sun–Thu), live preview "Your shift: 09:00–17:00 · Africa/Cairo"; note "Your squad's shift-bound teammates work only inside this window. Mentor and QA are available 24/7."; button "Start working" → `completeOnboarding` → MO-07 unfold → S-24.
- **Assets:** GridPaper desk, 3D-02 on step 7 (lazy), IL-14 fallback.
- **States:** loading skeleton per sheet; artifact fetch error → inline retry; `InvalidShiftWindow` (422) → field errors; withdrawal available from the overflow menu ("Withdraw from simulation", M-09; SRS rev. h allows Onboarding → Withdrawn).
- **Playwright:** confirm disabled until scrolled; order enforcement; BPMN zoom/fit/full-screen/text toggle; shift validation (≥ 4 workdays); completion unlocks workspace and rail item; reload resumes at the current stage.

#### S-24g Project Docs side sheet (UI-21, FR-18)
- Opened from the workspace header button "Project Docs" (`BookOpenText`) or ⌘K. Right sheet 560 px with the six stage renderers in tabs, read-only, deep-linkable (`?docs=2`).

---

### 3.7 Workspace (SCR-05, SCR-06, SCR-07)

#### S-24 Workspace shell `/w/[enrollmentId]`
- **Layout:** top bar + workspace header row (ticket context, panel preset menu "Layout: Balanced", "Project Docs", "Sprint" drawer button) + 3 resizable columns (Board | Editor over Console | Chat) + status bar (§3.2). Each panel has a header with its title, a "Maximize panel" toggle and its own actions. Panel sizes persist per learner (UI-08).
- **Shortcuts (UI-69):** Ctrl/⌘+Enter Run Tests · Ctrl/⌘+S Save now · Shift+Alt/⇧⌥+F Format · Alt/⌥+1–4 focus Board / Editor / Console / Chat · Ctrl/⌘+K palette · `?` shortcut help (M-06). Suspended while focus is in a non-editor text input (UI-68).
- **Gate:** `WorkspaceLocked` (403) → redirect to S-23 with toast "Finish onboarding to open the workspace."
- **Banners (priority §2.9):** Reconnecting (danger, "Reconnecting… Messages will send when the connection is back."), Paused (dusk, "This simulation is paused after 3 inactive business days. Any action resumes the timers." + "Resume now"), Off Shift (dusk-soft, "You're off shift. Shift-bound teammates will reply at {next shift start, tz}."), Main advanced (shown in the editor header, §S-24c).
- **Viewport guard (S-72):** below 1280 × 720 the shell renders IL-13 + "The workspace needs a screen of at least 1280 × 720." + links "Open dashboard" and "View my portfolio" (UI-10); never a broken layout.
- **Playwright:** layout at 1280 × 720 / 1440 × 900 / 1920 × 1080 in both themes; Alt+1–4 focus; resize persists after reload; viewport guard at 1279 × 720 and 1280 × 719.

#### S-24a Kanban board panel (UI-22 – UI-29, FR-20 – FR-33)
- **Header:** sprint goal (one line, full in tooltip), progress "13 / 21 required points Done" with dimension line, filter chips "Mine" / "Peers" / "All", button "Sprint" (opens S-24h).
- **Columns:** Backlog, To Do, In Progress, Code Review, In QA, Done — each header shows column glyph, label, item count and story-point total (UI-22). Horizontal scroll inside the panel when narrow; columns can collapse to a vertical label (Backlog and Done collapsed by default at < 1440).
- **Cards:** per §2.9; Incident cards pinned to the top of their column until resolved (UI-26); Blocked badge with reason in hover/focus card (UI-25); Overdue label "Overdue · missed Mon 13 Dec" (UI-26); peer cards: dashed border, lock glyph, peer avatar + AI badge, not draggable (UI-27), progress text "In progress · about 4 business hours left".
- **Drag & drop (UI-23, SF-09, MO-02):** pointer + keyboard sensors; only valid targets per Appendix A highlight (T2 To Do → In Progress, T3 In Progress → To Do; learner never targets In QA/Done or moves peers). Drop renders optimistically within one frame and calls `KanbanApi.moveTicket`; a `RuleViolation` (409) rolls back with a toast naming the rule (examples: WIP limit (FR-23), "Can't move SIM-14 back to To Do: it has an open PR (T3)", "SIM-9 is Blocked — clear the flag first (T2)").
- **Keyboard (UI-24):** card focus → Enter opens detail; Space grabs (dnd-kit keyboard sensor with live-region announcements "Picked up SIM-14. Use arrow keys…"); context key/`M` opens **M-03 "Move to…"** menu listing only valid target columns.
- **Card actions (context menu / detail):** "Open ticket", "Move to…", "Flag as Blocked" / "Clear Blocked Flag", "Open working copy" (In Progress), "Open PR" (Code Review).
- **M-02 Flag as Blocked:** "Reason" textarea with live counter "12 / 10 minimum characters" (≥ 10, FR-24); optional "Blocking ticket" combobox (tickets in this enrollment); helper "The Scrum Master will be notified." Buttons "Cancel" / "Flag as Blocked".
- **Peer movement:** scheduler-driven moves (FR-26) animate the peer card between columns with `layout` + a small "moved by schedule" activity entry; no toast.
- **Empty column:** a quiet line "No tickets" (Backlog empty: IL-01 small).
- **Alternative work (FR-25):** when all learner tickets are blocked, an info strip "All your tickets are blocked. The Scrum Master will assign alternative work within the next business hour."
- **Playwright:** valid/invalid highlight per Appendix A; WIP rejection rollback + toast text; keyboard grab-move and Move to… menu; peer card not draggable; incident pinned; blocked flag dialog validation; optimistic render ≤ 16 ms (measured with `performance.now()` marks in a test build).

#### S-24b Ticket detail `/w/[id]/tickets/[ticketId]` (UI-28, FR-21, FR-27)
- **Presentation:** intercepting route → large dialog (880 px) over the workspace; direct load → full page in the workspace shell.
- **Header title block:** `SIM-14 · STORY · 5 PTS`, title, assignee, soft deadline "Due Thu 16 Dec (business date)", status chips; primary actions valid for the current state (e.g. To Do: "Move to In Progress", "Flag as Blocked"; In Progress: "Open in editor", "Run Tests", "Submit PR" (with UI-36 guard)).
- **Tabs:** Description · Acceptance Criteria (checklist, read-only, changed items marked "Changed by scope adjustment · {date}" after FR-74 events) · Linked Docs · Pull Requests (revisions with verdict stamps, links to S-25) · Test History (runs with status chips, duration) · Activity (transitions, flags, overdue, Decision Log entries with actor chips).
- **Peer ticket:** read-only variant with "Peer progress" section (UI-27).
- **Bug ticket from QA:** lists failing hidden-test names and categories only (UI-48).
- **States:** skeleton; `NotFound` → "This ticket doesn't exist in your simulation."
- **Playwright:** deep link opens dialog; reload opens full page; tabs URL-synced; actions match state.

#### S-24c Editor panel (UI-30 – UI-33, UI-36, FR-34 – FR-38, FR-42)
- **Header:** working-copy context "SIM-14 · working copy · base `main@r40`" (UI-31); actions "Format", "Run Tests" (also in console), "Submit PR" (primary when enabled). When `main` advanced: banner "main moved to r42 (merge of SIM-11). Update your working copy to stay current." + "Update from main" (UI-31, MO-08).
- **File tree (left, 220 px, collapsible):** folders/files with modified dot + text marker "M" for screen readers; read-only files with lock icon (UI-30), `ReadOnlyFile` (403) on edit attempt → toast "This file is protected and can't be edited."
- **Tabs:** open files with unsaved marker (●, `aria-label` "unsaved changes"), middle-click/close button, overflow menu.
- **Monaco:** theme per §2.2.6; 13 px Atkinson Mono; bracket matching, line numbers; format via action/shortcut.
- **Autosave (FR-37):** 2 s after last change and on blur; status-bar indicator; restore on reload.
- **M-04 Stale save (UI-33, FR-38):** "A newer version of `src/routes/deliveries.py` was saved at 10:41 from another tab." Buttons "Reload latest" / "Overwrite".
- **No working copy:** empty state "Move a ticket to In Progress to start a working copy." + "Open board".
- **Limits (SF-08):** `RepoLimitExceeded` (413) → inline error "Files can be at most 1 MB and the repository at most 200 files / 10 MB."
- **Paste telemetry (FR-88 «C»):** pastes > 200 characters recorded silently (no UI).
- **Playwright:** type into Monaco via keyboard, autosave state transitions, reload restores, stale-save dialog (two tabs), read-only lock, Format.

#### S-24d Conflict resolution `/w/[id]/working-copies/[copyId]/conflicts` (UI-32, FR-42)
- **Layout:** list of conflicting files (left) with status (Unresolved / Kept mine / Took main / Edited); right: side-by-side Monaco DiffEditor "Your version" vs "`main@r42`"; actions per file "Keep Mine", "Take main", "Edit Manually" (opens an editable merged buffer with "Save resolution"). Header counter "2 of 3 files resolved".
- **Rules:** "Submit PR" stays disabled while any file is unresolved (`UnresolvedConflicts` 409, I-84) with tooltip reason.
- **Playwright:** all three resolutions; counter; submit gate.

#### S-24e Test console (UI-34, UI-35, FR-39 – FR-41)
- **Header:** "Run Tests" button with states: idle "Run Tests" · queued "Queued · position 3" · running "Running · 6.2 s" · finished (re-enabled); rate limit chip "14 of 20 runs left (resets in 7 min)"; at limit disabled with countdown "Run limit reached · try again in 3:12" (FR-40).
- **Output:** summary line (status chip, "12 passed · 2 failed · 3.4 s"), test list with pass/fail icon + text label (UI-35), collapsible failure detail (assertion, expected/received diff for visible tests, stack trace in mono), terminal statuses (Passed, Failed, Time Limit Exceeded, Out of Memory, Process Limit, Output Truncated) with explanation lines (e.g. "The run used more than 256 MB of memory."), truncation notice "Output was cut at 64 KB." History dropdown "Run #18 · 10:38".
- **Empty:** "Run the visible tests to see results here."
- **Motion:** MO-06.
- **Playwright:** queued → running → result sequence (mock clock); failure expand; rate-limit countdown; each terminal status rendering.

#### M-05 Submit PR confirmation (UI-36, FR-43)
- Enabled only when the latest visible run on the current working-copy state passed; disabled tooltip states the reason ("Run the visible tests on your latest changes first." / "Your last run failed." / "Resolve conflicts first.").
- Dialog: "Submit SIM-14 for review?", diff summary "3 files changed · +48 −12" with file list, note "Your code goes through the automated gate (lint + visible tests) before the Tech Lead reviews it during your shift." Buttons "Cancel" / "Submit PR". Success → card moves to Code Review (animated) and toast "PR submitted. The gate is running." → link to S-25.

#### S-24f Squad chat panel (UI-38 – UI-44, FR-51 – FR-66)
- **Layout:** channel list (collapsible, 200 px): Channels `#general`, `#dev-team`, `#qa-testing`, `#mentor` (private, lock icon); Direct messages: PM, PO, SM, Tech Lead «S»; unread counts and mention markers "@" (UI-38); scroll position preserved per channel. Message pane with day separators, grouped messages, author chip (role glyph avatar + name + role title + `AI` badge, UI-06). Composer at the bottom.
- **Presence (UI-39):** member list popover per channel: "Online" / "Offline · back at 09:00 Sun" for shift-bound agents; "Available 24/7" for Mentor and QA; no dots imitating humans.
- **Composer (UI-40, UI-41):** Markdown with a toolbar-less hint "Markdown supported · ``` for code"; `@` autocompletion of squad members; Enter to send, Shift+Enter newline; off-shift notice above the composer when the addressed agent is shift-bound: "You're off shift. Your message will be queued and answered at **Sun 19 Dec, 09:00 Africa/Cairo**." Sent queued messages show a "Queued" chip until answered (FR-66).
- **Agent replies:** streaming with typing indicator "Tech Lead is typing…" (UI-42); Mentor: typing indicator then whole reply (FR-62); redirection replies render with a link chip to the suggested agent/channel (UI-43); incident announcements as system cards with hazard stripe and "Open incident SIM-22" (UI-43, MO-04); standup prompt card from SM (FR-31 «S») with inline fields Yesterday / Today / Blockers and "Post update" (one answer per prompt; `AlreadyAnswered` 409 → "You already answered today's standup."); sprint planning and summary posts as structured cards.
- **Mentor channel extras:** private usage counter in the channel header "Mentor hints this sprint: 4 — private, not part of any score" (UI-37).
- **Out of office (NFR-20):** agents answer with an in-character message when the token budget is exhausted; their author chip shows "Out of office until tomorrow".
- **Reconnect (UI-44, FR-63):** banner "Reconnecting…", composer disabled with "Sending is paused while reconnecting."; after reconnect missed messages appear once (dedupe by id) with a "New messages" divider.
- **Message deep link (UI-11):** "Copy link to message" in the message menu.
- **Empty channel:** IL-03 + "No messages yet. Say hello to the squad."
- **Playwright:** routing (mention vs default owner) produces exactly one reply; streaming render; Mentor non-streamed; off-shift queue + consolidated release at shift start (clock); reconnect without duplicates; Markdown sanitizing (script tag rendered as text); mention autocomplete via keyboard.

#### S-24h Sprint drawer (UI-29, FR-32 «S», FR-33 «C»)
- Right sheet: sprint goal, required vs done points, burndown line chart (remaining points per business day; ideal line dashed), velocity bars per past sprint, events handled count; text equivalents.

#### M-06 Shortcut help · M-07 Command palette
- M-06 lists the UI-69 table with platform-specific keys. M-07 groups: Navigate (Board, Editor, Console, Chat, Project Docs, Dashboard), Ticket (Open ticket…, Move to…, Flag as Blocked), Code (Run Tests, Format, Submit PR, Update from main), Chat (Go to channel…), View (Layout presets, Theme, Reduce motion).

---

### 3.8 Pull request review (SCR-09)

#### S-25 PR view `/w/[id]/pull-requests/[prId]?rev=2&mode=split|unified|incremental`
- **Header title block:** `PR · SIM-14 · REV 2`, ticket title, status chip, author ("You"), base `main@r40`, buttons "Withdraw PR" (M-12, when open), "Open ticket".
- **Review status timeline (UI-47, MO-05):** stages Gate → Tech Lead Review → QA → Merged with status icons and timestamps (learner timezone); round indicator "Round 2 of 3" (after the cap: "Gate-only resubmission"; rebase-only: "Approval carried forward"); unresolved Blocking count chip "2 unresolved Blocking"; pending review window "Tech Lead review expected between 10:55 and 12:20 today (within your shift)"; Needs Update state "main moved — update and resubmit".
- **Revision selector (UI-45):** `REV 1` · `REV 2` tabs with verdict stamps; mode switch: Split / Unified / Changes since previous revision.
- **Diff inspector:** file list with +/− counts and comment counts; Monaco DiffEditor (read-only) per file; review comments rendered as view zones at their anchored lines (UI-46): severity chip (Blocking / Non-blocking; "Downgraded to Non-blocking (outside changed lines)" marker when applied by the state machine, FR-47(c)), Tech Lead chip with AI badge, body (sanitized Markdown), reply thread, "Reply" (inline composer) and "Mark Resolved" (disabled until a reply exists: `ReplyRequired` 409 → "Reply to this comment before marking it resolved.", FR-47(d)).
- **Summary panel (right, 320 px):** verdict history with stamps, comment counts, gate result details (lint + visible tests), QA result: failing hidden-test **names and categories only** + link "Bug ticket SIM-27" (UI-48, NFR-22).
- **Loading/empty/error:** skeleton diff; no comments "No review comments in this revision."; `NotFound`.
- **Playwright:** full mock loop: submit → gate pass → review scheduled (clock) → comments → reply/resolve → resubmit rev 2 → round 2 scope rule (downgrade marker) → round 3 approve enforcement → QA fail shows names only → bug ticket → fix → QA pass → Merged; view modes; incremental mode diff; keyboard navigation between comments ("N" / "P" next/previous comment, listed in M-06).

---

### 3.9 Knowledge check and sprint closure (SCR-10)

#### S-26 Knowledge check `/w/[id]/knowledge-checks/[checkId]`
- **Entry:** notification `knowledge_check_ready` + board header button "Take Sprint 2 knowledge check" once all required stories and incidents are Done (FR-78).
- **Question flow (UI-49):** one question per sheet, progress "Question 3 of 6" with dimension line, **no timer anywhere** (FR-79); options as large radio cards (A–D) with keyboard 1–4; "Check answer"; leave and resume ("Save and leave" → returns later to the next unanswered question).
- **Feedback panel (UI-50, FR-80):** "Correct" (success, `CheckCircle`) or "Not quite" (danger, `XCircle`) with icon + text, explanation, "Where this applied: SIM-14 Validate delivery status" link; "Next question".
- **Results (UI-51, FR-81):** score of record (first attempt) in a stamped box labelled "Score of record (first attempt) · 83 %"; "Retake for practice" (practice attempts never change the score of record); attempt history table (attempt, date, score, "Practice"); IL-10.
- **Playwright:** no timer elements (assert no `timer`/countdown roles); resume mid-check; feedback content; first attempt locked as score of record; retake logs history.

#### Sprint transition (FR-30, FR-33)
- When the gate passes: full-width overlay sheet in the workspace "Sprint 2 complete" with summary (points, events handled, review rounds), optional "Write a retrospective note" «C», sprint seal stamp (MO-09), "Start Sprint 3" (dismisses; the SM's planning card appears in #general).

#### S-30 Simulation completed `/enrollments/[enrollmentId]/complete`
- Completion sheet: final title block (status Completed, dates, sprints), metrics summary, sprint seals, buttons "View my portfolio", "Make portfolio public" (if private), "Book a certification exam" «C».

---

### 3.10 Notifications (SCR-13)

#### S-27 Notification center (UI-56, FR-105)
- **Bell popover (400 px):** unread count badge (max "99+"), list newest first grouped "Today", "Yesterday", dates; each item: type icon (review verdict `SealCheck`, QA result `Flask`, gate result `ShieldCheck`, mention `At`, incident `Siren`, overdue `CalendarX`, queued replies released `ClockCountdown`, sprint transition `FlagCheckered`, knowledge check ready `Exam`, update from main `ArrowsClockwise`, dependency done `LinkSimple`, simulation resumed `Play`, account `UserCircle`), one-line text, relative time + absolute in tooltip, unread dot + "Unread" sr text; click navigates to the source deep link (UI-11) and marks read. Footer "Mark all as read", "View all".
- **Full page `/notifications`:** same list with filters (All / Unread / by type), cursor pagination "Load more", and the digest switch "Email me a daily digest of unread notifications" «S» (FR-106).
- **Empty:** IL-02 + "You're all caught up."
- **Playwright:** unread counts update on new mock events (realtime); mark all read; deep links land on the item.

---

### 3.11 Settings and portfolio (SCR-11, SCR-12)

#### S-28 Settings `/settings/[tab]`
Tabs (left vertical tab list): **Profile** · **Work schedule** · **Appearance** · **Portfolio** · **Notifications** · **Enrollments** · **Data & privacy**.
- **Profile (FR-10):** Name, Bio (300 chars counter), Skill tags (token input), Avatar upload (PNG/JPG/WebP ≤ 2 MB; client-side check with error "Images must be PNG, JPG or WebP and at most 2 MB."), GitHub URL, LinkedIn URL; "Save changes" (sticky save bar appears on change, "Discard").
- **Work schedule (UI-15, FR-19):** searchable IANA timezone combobox; shift start time picker (15-min steps) with preview band "Your shift: 09:00 – 17:00"; weekday toggles Sun…Sat (minimum 4 — error "Choose at least 4 workdays."); info lines "Changes take effect on **Sun 19 Dec** (next business day)." and "You can change your shift again after **Sun 26 Dec**." (once per 7 days; `ShiftChangeTooSoon` → disabled with that sentence).
- **Appearance:** Theme (System / Light / Dark radio cards with mini previews, persisted per account, UI-03), Reduce motion (Match system / Always reduce; §2.7.3), Editor font size (13 / 14 / 15 px; never below 13, UI-04).
- **Portfolio (UI-55, FR-84, FR-85):** one Public/Private switch with state sentence ("Your portfolio is private; visitors see 'Not found'." / "Your portfolio is public at the link below."); URL field `{site}/portfolio/nour-adel` with "Copy link"; slug editor (3–30 chars, lowercase/digits/hyphens, live validation, "You can change your link once every 30 days. Next change: 12 Jan."); link "Preview my portfolio" → S-29.
- **Notifications:** digest switch «S»; which events notify (read-only list per FR-105, explaining they're always on in-app).
- **Enrollments:** list with status; "Withdraw from simulation" per enrollment (M-09: "Withdraw from Courier Dispatch (Backend)? The enrollment is archived and removed from your public portfolio. You can start a new enrollment later." Buttons "Cancel" / "Withdraw").
- **Data & privacy (FR-11, UI-16):** "Download my data" (creates export request → status "Preparing your export… we'll notify you when it's ready" → "Download JSON"); "Delete account" → re-authentication (password) → **M-08** listing exactly what is erased and when ("Profile and sign-in data, code snapshots, chat logs and portfolio are removed from active storage within 48 hours and from backups within 30 days."), typed confirmation `DELETE`, danger "Delete account permanently".
- **Playwright:** each form's validation and save; shift rules; portfolio toggle sentence; slug validation; deletion requires re-auth + typed DELETE.

#### S-29 My portfolio (owner preview) `/portfolio`
- Same layout as S-40 with an owner bar: visibility state, "Copy link", "Edit settings"; private → owner sees content with a "Private" watermark band and IL-11 callout "Only you can see this page."

#### S-40 Public portfolio `/portfolio/[slug]/[tab]` (UI-52 – UI-54, FR-83 – FR-87) — SSR, responsive to 360 px
- **Header sheet:** avatar, name (display-lg), bio, skill tags, GitHub/LinkedIn links, sprint seals row.
- **Tabs (URL segments):** `overview` · `code` · `collaboration` · `metrics`.
  - **Overview:** enrollments (simulation, track, status In Progress / Completed, dates), events handled, knowledge-check scores of record.
  - **Code Deliverables:** per enrollment → merged PRs list (ticket, rev count, verdict stamps, merge date) → read-only Shiki diff with revision history (SSR; Monaco not loaded on public routes).
  - **Collaboration Logs:** review threads and squad transcripts per ticket, agents with AI badges, cursor pagination "Load more".
  - **Competency Metrics:** MT-1 – MT-6 (+ MT-7 when enabled) as gauge + value + accessible text, each with "How this is calculated" disclosure (formula in mono, link to S-02); "Not yet available" when the denominator is empty (ADR-029).
- **Integrity markers (UI-54):** every artifact shows "System-recorded · 14 Dec 2026, 10:42 UTC" with the seal.
- **Mobile (≤ 767 px):** tabs become a horizontal scroll strip; diffs switch to unified mode with horizontal scroll; metrics stack.
- **S-41 unavailable:** private, suspended, withdrawn, malformed slug → the same neutral 404 sheet "This portfolio isn't available." (FR-85, I-79), no hint about which case.
- **Playwright:** SSR HTML contains name and tabs without JS; 360 px no horizontal page scroll; private slug → 404 for anonymous; metric text equivalents present; axe both themes; LCP ≤ 2.5 s (Lighthouse optional in Phase 12).

---

### 3.12 Administration (SCR-14)

Admin shell = app shell with admin rail; tables follow UI-61 (paginated ≤ 50, sortable, filterable, searchable).

- **S-60 Operational dashboard «S» (FR-99, UI-63):** KPI strip (active sessions, enrollments by status, sandbox queue depth, run outcomes, LLM p90 latency, error rate, tokens today) + charts refreshing every 30 s with "Updated 10 s ago" and a pause toggle.
- **S-61 Users (FR-100):** table (name, email, role, status, verified, created, last active); filters role/status; row → right sheet with profile, enrollments, security events, actions "Suspend", "Reactivate", "Delete account" (confirmation per UI-60 with consequences); audit entry note "This action is recorded in the audit log."
- **S-62 Content versions (FR-101, UI-62):** simulations table → versions list (version, status Draft/Published, published at, **pinned enrollments count**); published versions open read-only with banner "Published versions can't be edited. Create a draft to make changes."; draft editor with tabs: Overview, Tracks, Tickets & durations, Starter code (Monaco), Visible tests, Hidden tests, Reference solutions, Onboarding artifacts, Quiz bank, Event scripts, Agent personas; autosave draft; **M-10 Publish**: "Publish v4 of Courier Dispatch? 37 enrollments stay on their pinned versions; new enrollments use v4." Buttons "Cancel" / "Publish version". M-15 discard draft.
- **S-63 Quotas (FR-104, UI-63):** per-learner daily usage vs budget (bar with value), search, "Adjust budget" inline editor (tokens/day, Mentor reserve % shown), provider usage chart.
- **S-64 Audit log (FR-103):** append-only table (time, actor, action, target, IP) with filters and CSV-free read-only view; row detail sheet.
- **S-65 Centers & proctors «C», S-66 Certificates «C»:** CRUD tables; **M-11 Revoke certificate** with mandatory reason.
- **Playwright:** pagination limits, sort/filter, suspend/reactivate flows, published read-only, publish confirmation shows pinned count, budget edit validation.

### 3.13 Certification «C» (SCR-15, SCR-16)

- **S-50 Booking (UI-64, FR-89 – FR-91):** stepper Center → Slot → Confirm → Access code. Center list with location/capacity; slot calendar (available slots only); confirmation summary; result sheet with the code `TEST-7K2M-9QXA` (mono, large, copy button), expiry, booking details, "Cancel booking" / "Reschedule" (until 24 h before; afterwards disabled with reason).
- **S-51 My bookings & certificates:** list with statuses (`booked`, `cancelled`, `checked_in`, `completed`, `no_show`), certificate links to S-54.
- **S-52 Proctor portal (UI-65, FR-92):** code input (format mask), "Validate code"; match card with learner name + photo; checkbox "I checked the identity document"; "Start Exam" enabled only after the check; rate-limit message on repeated failures.
- **S-53 Secure exam mode (UI-66, FR-93):** full-screen (Fullscreen API) without app navigation; persistent notice "Focus loss and tab switches are logged for the proctor."; question navigator; no clipboard actions; exit full-screen → warning overlay "Return to full screen to continue" (event logged).
- **S-54 Verify `/verify/[certId]` (UI-67, FR-96, FR-97):** status in icon + text — "Valid" (SealCheck), "Revoked" (IL-12, reason date), "Not found"; payload fields table; signature check "Ed25519 signature verified"; SSR, 360 px.

### 3.14 System pages

- **S-70 404:** IL-05, "We couldn't find that page." + "Go to dashboard" / "Go to home".
- **S-71 Error boundary:** IL-06, "Something went wrong on our side. Try again, and if it keeps happening, contact support with reference {id}." + "Try again".
- **S-72 Viewport guard:** §S-24.
- **S-74 Forbidden:** "You don't have access to this page." + role-appropriate home link (FR-09).
- **M-14 Session expired:** "Your session has expired. Sign in again to continue." + "Sign in" (keeps return URL).
- **S-75 `/dev/design-system`:** tokens (both themes side by side), type scale, every component in every state, motion samples, illustrations, glyphs; dev-only route.

---

## 4. Frontend Architecture, Mock Layer and Verification

### 4.1 Repository layout

```text
frontend/
├─ docs/spec/                    # copies the team places here: SRS rev. h, SDD_04b9, SDD_04b1a, SDD_03a, SDD_03e, this plan
├─ UI_PROGRESS.md
├─ PRODUCT.md, DESIGN.md         # Impeccable context, filled from §1.4 and §2
├─ src/
│  ├─ app/                       # route groups (§3.1); pages are thin
│  ├─ components/ui/             # restyled shadcn primitives
│  ├─ components/patterns/       # TitleBlock, TicketCard, StatusChip, Banner, EmptyState …
│  ├─ design/                    # tokens.ts (mirror), status.ts, motion.ts, z.ts, glyphs/, drafting/, illustrations/
│  ├─ features/                  # auth, catalog, onboarding, board, editor, console, chat, review, quiz,
│  │                             # notifications, settings, portfolio, admin, certification
│  │   └─ <feature>/{components,hooks,state,lib}
│  ├─ lib/api/
│  │   ├─ contracts/             # enums.ts (CD-03 string unions), dto/*.ts (per CD-28 router), errors.ts
│  │   ├─ ports/                 # AuthApi, EnrollmentApi, NotificationApi, KanbanApi, WorkspaceApi,
│  │   │                         # ReviewApi, QuizApi, MetricsApi, RealtimeApi, AdminApi, CertApi
│  │   ├─ adapters/mock/         # SimEngine + per-port mock adapters + fixtures/ (the ONLY place for mock data)
│  │   ├─ adapters/http/         # fetch + WebSocket clients for the CD-28 routes (built, off by default)
│  │   ├─ client.ts              # createApi(mode) → { auth, enrollment, … }  (mode = NEXT_PUBLIC_API_MODE)
│  │   └─ query/                 # TanStack Query keys + hooks per port
│  ├─ content/strings/en.ts      # all UI strings (§2.10)
│  └─ styles/tokens.css, globals.css
└─ tests/{e2e,visual,a11y,unit}/
└─ ui-progress/
```

### 4.2 Boundary rules (enforced in CI by `dependency-cruiser` + ESLint `no-restricted-imports`)

| Rule | Statement |
|---|---|
| FE-R1 | Components and pages never import from `lib/api/adapters/**` or `fixtures/**`; they use feature hooks, which use `lib/api/query`, which uses the port interfaces from `client.ts`. |
| FE-R2 | No array or object literal of domain data in JSX or component files (lint rule + review checklist). |
| FE-R3 | DTO and enum types come only from `lib/api/contracts`; names and literals match CD-28 and CD-03 exactly (`KanbanColumn = 'backlog' \| 'to_do' \| 'in_progress' \| 'code_review' \| 'in_qa' \| 'done'`, etc.). |
| FE-R4 | Ports mirror CD-28 routers one-to-one (operation names and parameters), plus `RealtimeApi` for the `WebSocketGateway` frames, `AdminApi` and `CertApi` for the routers CD-28 reserves for later. Every port method returns `Promise<T>` and rejects with `ApiError { code, status, rule?, retryAfter?, fieldErrors? }` using the `ErrorMapper` codes (CD-28 §5). |
| FE-R5 | The caller's identity is never passed by the UI (R-3 analogue): ports take resource ids only; the adapter supplies the session. |
| FE-R6 | Business rules (Appendix A, FR-47, FR-19, FR-23 …) live in the mock **engine**, never in components. Components may *preview* validity for UX (valid drop targets) only through a port-provided capability (`board.allowedMoves`), so the real API can supply the same data later. |
| FE-R7 | Dev tools (`/dev/*`, scenario panel, `window.__WORKSIM_MOCK__`) compile only when `NEXT_PUBLIC_DEV_TOOLS=1`; production builds fail if they are referenced (SF-06: no fast-forward in any role's UI). Implemented with the `.dev.tsx` page extension, which is enabled only under that flag; Playwright tests dev pages on a separate dev-tools build (`.next-devtools`). |
| FE-R8 | Server-state writes go through TanStack Query mutations; optimistic updates must declare their rollback. |

**Contract gaps to settle with the backend later (no SRS/SDD change now):** G-UI-1 per-learner workspace panel layout persistence (UI-08) has no CD-28 route → stored client-side keyed by user id, proposed as a `ui_prefs` field on `updateProfile`; G-UI-2 `board.allowedMoves` capability (FR-22/UI-23 preview) — derive client-side from a shared Appendix A table until the API exposes it; G-UI-3 WebSocket frame names — taken from SDD_03a (SEQ-05) and SDD_03e and listed in `contracts/realtime.ts` in task P0.5.

### 4.3 Mock layer: `SimEngine`

#### 4.3.1 Structure

- **Store:** normalized in-memory tables shaped like the SDD_04a entities the UI reads (users, simulations/versions, enrollments, sprints, tickets, ticket activity, working copies + files, runs, PRs/revisions/comments/verdicts, channels/messages, notifications, quiz checks/attempts, metric projections, admin entities). Seeded deterministically from `fixtures/seed.ts` with a `seed` id; persisted to IndexedDB (`worksim-mock-v{n}`); "Reset demo data" in dev tools.
- **Services (mirroring the backend services, simplified):** `ClockService` (business time from the learner's shift window, ADR-028; pause; shift state), `KanbanRules` (Appendix A table T1–T8, F1–F2, P1, WIP limit, ownership), `SandboxSim` (queue with ≤ 10 parallel slots, position, run durations 2–9 s, terminal statuses), `ReviewPipeline` (gate → scheduled review within 15–90 business-minutes inside the shift → comments with severities → verdict with FR-47 (a)–(i), ADR-025, ADR-026), `QaSim` (hidden suite → names+categories, bug ticket), `EventEngine` (scripted outage / dependency delay / scope adjustment with FR-72 rules), `AgentResponder` (per-role scripted personas), `QuizService`, `MetricsCalculator` (Appendix B formulas, "Not yet available" rule), `NotificationService`.
- **Latency and faults:** each call waits 80–400 ms (seeded jitter); a dev setting injects error codes per operation to exercise error states.

#### 4.3.2 Making it feel alive (and honest)

- **Code that matters:** each seeded ticket defines visible and hidden tests as **predicates over working-copy files** (e.g. `fileMatches('app/routes/deliveries.py', /status_code\s*=\s*404/)`). Editing code in Monaco changes test results; the gate re-evaluates the snapshot; hidden tests can fail on edge cases the visible ones don't cover. Each ticket also has a reference patch, applicable only from dev tools for demos.
- **Agents:** `AgentResponder` matches intents per role (greeting, acceptance-criteria question, blocker, code help, out-of-role question → `redirect` with link chip, FR-57), produces in-character text from templates seeded per simulation, streams tokens at 35–60 tokens/s (except Mentor, delivered whole after a 1.5–3 s "validation" delay, never with code blocks over 3 lines, FR-60), honours shift-bound availability and queues off-shift messages for one consolidated reply per channel at the next shift start (FR-66). Exactly one reply per learner message (FR-55).
- **Peers and schedule:** peer tickets advance on authored business-time durations (FR-26); SM plans sprints, posts standups; PM nudges overdue tickets; events fire per FR-72 (never Sprint 1, ≤ 2 per sprint, not concurrent).
- **Time:** the product shows real wall time and real business time only. Long waits (15–90 business-minute reviews, shift starts) are compressed **only in tests** with Playwright's clock API, and in dev demos through the dev-only scenario panel (D-UI-06).

#### 4.3.3 Realtime

`RealtimeApi` exposes `connect()`, `subscribe(enrollmentId)`, `sendChat(frame)`, `onEvent(handler)`, `lastSeen(channel)`; the mock implementation is an in-process event bus with a simulated connection that can drop (dev setting and test hook) to exercise UI-44/FR-63 resync (replay after last id, dedupe).

#### 4.3.4 SSR in mock mode

Public routes (`/portfolio/[slug]`, `/verify/[certId]`, `/methodology`) call the ports from server components. In mock mode the server uses a read-only engine built from the seed (a showcase learner "Nour Adel" with one completed and one in-progress enrollment), so SSR works without a backend. The learner's own browser-side progress appears on the owner preview (S-29), which is client-rendered.

#### 4.3.5 Swapping to the real backend

Set `NEXT_PUBLIC_API_MODE=http`. The HTTP adapter implements the same ports against the CD-28 route catalogue (paths, methods, CSRF header `X-CSRF-Token`, cookie session, `ApiError` from the error catalog) and the WebSocket gateway (`/ws`, same origin, ADR-022). A shared **port contract test suite** (`tests/contract/*.spec.ts`) runs against the mock adapter now and against the HTTP adapter during integration (optionally with MSW v3 recordings), so both behave identically.

### 4.4 Client state and persistence

| State | Where | Persisted | Notes |
|---|---|---|---|
| Server data (board, files, PRs, messages…) | TanStack Query cache | No (refetch) | Keys per port operation; realtime events update caches |
| Theme | Account (`updateProfile.uiTheme`) + `localStorage` mirror | Yes | First-paint script |
| Reduce motion, editor font size | `localStorage` (+ `ui_prefs` later, G-UI-1) | Yes | |
| Workspace panel sizes, collapsed panels, preset | `localStorage` keyed by user id (G-UI-1) | Yes | UI-08 |
| Nav rail collapsed | `localStorage` | Yes | |
| Per-channel scroll position, last-seen message ids | `sessionStorage` + RealtimeApi | Session | UI-38, FR-63 |
| Unsent chat drafts | `sessionStorage` per channel | Session | |
| Open editor tabs per working copy | `localStorage` keyed by copy id | Yes | |
| Knowledge-check progress | Server (mock engine) | Yes | Resume (UI-49) |
| Mock database | IndexedDB | Yes (mock mode only) | Versioned; reset in dev tools |

### 4.5 Error handling map (CD-28 `ErrorMapper` → UI)

| Code (HTTP) | UI treatment |
|---|---|
| `ValidationError`, value-object errors (422) | Inline field errors; focus first invalid field |
| `InvalidCredentials` (401) | Form-level neutral error |
| `TokenExpired` (401) | Silent single refresh, then retry; on failure M-14 |
| `SessionExpired`, `SessionRevoked` (401) | M-14 / redirect to sign-in with return URL |
| `AccountSuspended` (403) | S-73 |
| `Forbidden` (403) | S-74 |
| `EmailNotVerified` (403) | Inline in enrollment dialog + banner |
| `WorkspaceLocked` (403) | Redirect to onboarding + toast |
| `ReadOnlyFile` (403) | Toast, edit reverted |
| `NotFound` (404) | In-place not-found state (never reveals other users' data) |
| `RuleViolation`, `EnrollmentLimit`, `StageOutOfOrder`, `OnboardingIncomplete`, `StaleSave`, `NotPassing`, `BaseBehindMain`, `ReplyRequired`, `EmailTaken`, `AlreadyAnswered`, `UnresolvedConflicts` (409) | Rule-specific copy from `strings.errors.<code>`; Kanban rollback; StaleSave → M-04 |
| `RepoLimitExceeded` (413) | Inline editor error |
| `AccountLocked` (423) | Lockout banner with countdown |
| `RateLimited` (429) | Countdown from `Retry-After` on the triggering control |
| 500 / network | Error state with "Try again" and reference id; workspace shows Reconnecting banner for socket loss |

### 4.6 Performance budgets (NFR-01)

LCP ≤ 2.5 s on public/dashboard pages, ≤ 3.5 s on the workspace; INP ≤ 200 ms; CLS ≤ 0.1. Route JS budgets (gzip, first load): landing ≤ 220 KB excluding the lazily loaded 3D chunk; dashboard ≤ 200 KB; workspace ≤ 300 KB before Monaco; public portfolio ≤ 160 KB. Measured on the `NEXT_PUBLIC_API_MODE=http` build; React and Next.js alone are a floor of about 131 KB. Monaco, R3F, GSAP and Mermaid are dynamic imports on the routes that use them. Fonts are subset to Latin with `display: swap` and metric-compatible fallbacks.

### 4.7 Accessibility baseline (NFR-21, UI-68)

Skip link "Skip to main content"; landmark roles per shell; visible 2 px focus ring everywhere; logical tab order; all dialogs focus-trapped and labelled; live regions for toasts, run status changes and drag announcements; colour never the only signal; target size ≥ 24 × 24 px; reduced-motion support; zoom to 200 % without loss on non-workspace pages; manual keyboard checklist per phase (from `audit-as-a11y-eng`).

### 4.8 Playwright verification strategy

#### 4.8.1 Configuration

| Item | Setting |
|---|---|
| Projects | `chromium-paper`, `chromium-night` (every spec), `firefox-paper`, `webkit-paper` (smoke + critical path each phase; full in Phase 12), `msedge` channel in Phase 12 (NFR-27) |
| Theme | `colorScheme: 'light' \| 'dark'` per project; theme toggle covered separately |
| Viewports | 1280 × 720 (floor, default), 1440 × 900, 1920 × 1080; 1279 × 720 and 1280 × 719 for the guard; 360 × 780 and 768 × 1024 for public pages |
| Determinism | Seeded mock state via fixture `mock.reset(seedId)` (exposed through `window.__WORKSIM_MOCK__` only in dev/test builds); `page.clock.install()` + `setFixedTime()` / `runFor()` to drive business time; `reducedMotion: 'reduce'` for visual snapshots |
| Guards | Fixture fails the test on any `console.error`, `pageerror`, unhandled rejection, or failed request to `/_next` |
| Accessibility | `@axe-core/playwright` with tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` on every screen state in both themes; 0 critical/serious violations (NFR-21) |
| Visual | `toHaveScreenshot` per screen and key state (both themes), `maxDiffPixelRatio: 0.01`, masks for clocks and relative times; baselines come only from the official Playwright Docker image of the pinned `@playwright/test` version (`pnpm test:visual:update`, see `README.md`), Chromium in both themes. The projects `visual-paper` and `visual-night` exist only with that image and are part of `pnpm verify` |
| Keyboard | Dedicated specs for UI-24 (Move to…, keyboard drag), UI-68 tab order, UI-69 shortcuts |
| Production check | `next build && next start` smoke: dev routes return 404, no `__WORKSIM_MOCK__`, no scenario panel |
| Reports | HTML report + `tests/results/summary.json`; Completion Report quotes pass/fail counts per project |

#### 4.8.2 What Playwright verifies per phase

| Phase | Must pass before the next prompt |
|---|---|
| 0 | Token contrast unit test; design-system gallery snapshots (both themes); theme switch + persistence + no flash; app shells render; 404/error/forbidden pages; viewport guard; boundary lint passes; prod-build check |
| 1 | Landing: LCP headline or poster ≤ 2.5 s (FU-028), reduced-motion static story, keyboard skip, 360 px; auth flows incl. lockout countdown, neutral reset message, verify cooldown, unverified banner |
| 2 | Dashboard states; catalog filters/URL; enrollment guards and dialog; mock enrollment created |
| 3 | Stepper gating (scroll-to-end), order, BPMN controls + text view, shift validation, workspace unlock |
| 4 | Panel layout/resize persistence, shortcuts, palette; Appendix A highlight/rollback, WIP, keyboard moves, peer read-only, incident pin, blocked dialog, ticket dialog deep link |
| 5 | Monaco typing, autosave, restore, stale save, run lifecycle + statuses + rate limit, update from main, conflicts, Submit PR gating |
| 6 | Routing → one reply, streaming vs Mentor whole, off-shift queue + release, reconnect without duplicates, sanitizing, mentions |
| 7 | Full review loop through Merged incl. round 3 enforcement, downgrade marker, QA names-only, bug ticket, view modes |
| 8 | Events → incident card + ticket, paused banner + resume, notifications counts/deep links, knowledge check untimed/resume/score of record, sprint transition, completion |
| 9 | Settings validations, portfolio toggle/slug, deletion flow, public portfolio SSR + 360 px + 404 neutrality |
| 10 | Admin table limits, lifecycle actions, published read-only, publish confirm with pinned count, quotas |
| 11 | Booking flow + code, proctor gating, secure mode notices, verify statuses |
| 12 | Full cross-browser matrix, critical path (NFR-25 path: register → onboarding → ticket → PR → review → QA → merge → knowledge check), performance budgets, final axe sweep |

---

## 5. Phased Build Roadmap

Each task is one Claude Code prompt. A task is complete only when its acceptance criteria pass, Playwright evidence is in the Completion Report, `UI_PROGRESS.md` is updated, and Impeccable `critique` + `audit` findings of severity "high" are fixed. Estimated effort is for planning only.

### Phase 0 — Foundations
| Task | Scope | Acceptance criteria |
|---|---|---|
| **P0.1** Repo, tooling, harness | `next@16.5.2` on Node 22/24 LTS + TS strict + Tailwind 4 + shadcn init; ESLint/Prettier/dependency-cruiser; Vitest; Playwright config (§4.8.1) with fixtures (console guard, axe helper, mock reset stub, clock helper); install skills K-1 – K-11; `docs/spec/` placeholder + README; `UI_PROGRESS.md` created from §6; CI script `pnpm verify` (typecheck, lint, unit, e2e smoke) | `pnpm verify` green; Playwright smoke opens `/` in 4 projects; skills listed in report; versions pinned and recorded |
| **P0.2** Tokens, fonts, themes | `tokens.css` (§2.2), `@theme inline` mapping, fonts (§2.3), theme script + toggle + View Transition, reduce-motion setting, contrast unit test | Contrast test passes all §2.2.3 pairs; no theme flash (screenshot at first paint); OS default honoured; toggle persists |
| **P0.3** Primitives | Restyle shadcn primitives: Button, Input, Textarea, Select/Combobox, Checkbox, Switch, Toggle group, Tabs, Tooltip, Popover, Dialog, Sheet, Kbd, Avatar, Badge/Chip, Table; Phosphor setup; `/dev/design-system` gallery | Every state rendered in gallery; snapshots both themes; axe 0 serious; keyboard operable |
| **P0.4** Feedback & patterns | Toast system (placement rules), Banner (priority), Skeleton (300 ms), EmptyState, ErrorState, ConfirmDialog, TypedConfirm, TitleBlock, StatusChip (§2.2.5), AI badge, role glyphs, drafting motifs, motion tokens + reduced-motion helpers, 4 illustrations (IL-05, IL-06, IL-13, IL-01) | Gallery snapshots; toast a11y roles; skeleton delay test; reduced-motion swap verified |
| **P0.5** API contracts & mock engine skeleton | `contracts` (all CD-03 enums used by the UI, DTOs per CD-28 router), ports, `ApiError`, `client.ts` factory, SimEngine core (store, seed, persistence, latency, fault injection, ClockService), HTTP adapter skeleton (routes table only), Query setup, boundary lint rules FE-R1 – R8, unit tests for Clock and Appendix A table | Unit tests green (Appendix A: every allowed and a sample of rejected transitions); lint fails on a deliberate fixture import from a component (then removed) |
| **P0.6** Shells & system pages | Marketing, auth, app (top bar, rail), workspace (status bar placeholder), public, admin shells; role-based rail (UI-07); S-70, S-71, S-72, S-74, M-14; route guards using the mock session; help menu with the "Recent messages" list (FU-016); enter/exit motion for Dialog, Sheet, Popover and menus per §2.7 (FU-017) | Shell snapshots both themes; guard tests; viewport guard thresholds; prod build check passes; workspace toast placement (bottom-left) verified on a real `/w` route; overlay motion static under reduced motion |

### Phase 1 — Public & authentication
| Task | Scope | Acceptance criteria |
|---|---|---|
| **P1.1** Landing structure | S-01 sections 1, 2 (poster), 4–8 with real component fragments, IL-14, copy from §3.3 | Snapshots; axe; 360 px; no WS-SLOP violations (unslop audit attached; the person running the audit has unslop installed in their user settings at the reviewed commit (K-2, `UI_PROGRESS.md` §2), shown by quoting the unslop line from `claude plugin list`) |
| **P1.2** Landing motion & 3D | 3D-01 R3F scene, GSAP ScrollTrigger story (section 3), SplitText headlines, fallbacks | Poster = LCP; reduced-motion static story; no console errors; scene chunk lazy; FPS sampling ≥ 50 on 1280 × 720 (Chromium); Playwright asserts no request leaves the app's origin while the landing page loads and scrolls |
| **P1.3** Auth flows | S-10 – S-15, S-73, unverified banner, mock IdentityService (lockout, tokens, cooldowns) | All auth specs (§4.8.2 Phase 1) green |

### Phase 2 — Dashboard, catalog, enrollment
| Task | Scope | Acceptance criteria |
|---|---|---|
| **P2.1** Dashboard | S-20 with all enrollment states, sprint seals, notifications preview stub | State specs green; seals tilt disabled under reduced motion |
| **P2.2** Catalog & enrollment | S-21, S-22, M-01, EnrollmentService mock (FR-13/14 rules) | Filter/URL specs; guards; enrollment creates onboarding state |

### Phase 3 — Project Genesis
| Task | Scope | Acceptance criteria |
|---|---|---|
| **P3.1** Stepper & stage viewers | S-23 stages 1–6, BPMN viewer, scroll-to-end gating, order enforcement, S-24g Project Docs sheet | Gating/order/BPMN specs |
| **P3.2** Shift step & completion | Stage 7 with shift editor component, 3D-02, MO-07 unfold, workspace unlock | Validation specs; unlock; reduced-motion path |

### Phase 4 — Workspace & board
| Task | Scope | Acceptance criteria |
|---|---|---|
| **P4.1** Workspace shell | S-24 panels (resizable, presets, maximize), status bar live data, shortcuts, M-06, M-07, banners | Layout/persistence/shortcut specs at 3 viewports |
| **P4.2** Kanban board | S-24a with dnd-kit, Appendix A preview, optimistic move + rollback, M-03, peer scheduler moves, incident pin, overdue | Phase 4 board specs; ≤ 16 ms optimistic render mark |
| **P4.3** Ticket detail & sprint drawer | S-24b (all tabs), M-02 blocked flag, alternative-work strip, S-24h charts | Deep-link, validation, chart text-equivalent specs |

### Phase 5 — Editor & console
| Task | Scope | Acceptance criteria |
|---|---|---|
| **P5.1** Editor | S-24c Monaco (lazy), themes, file tree, tabs, autosave, restore, M-04 stale save, read-only, limits | Editor specs; `pnpm audit` shows 0 high/critical advisories in the Monaco dependency chain (FU-009) |
| **P5.2** Console & runs | S-24e, SandboxSim with predicate tests, queue position, statuses, rate limit, MO-06 | Run lifecycle specs incl. every terminal status |
| **P5.3** Sync, conflicts, Submit PR | Main-advanced banner, update from main, S-24d, M-05, card → Code Review | Conflict and submit-gate specs |

### Phase 6 — Squad chat
| Task | Scope | Acceptance criteria |
|---|---|---|
| **P6.1** Chat core | S-24f channels/DMs, messages, composer, Markdown + Shiki, mentions, unread, scroll memory, deep links | Core chat specs |
| **P6.2** Agent behaviour | AgentResponder (routing, redirect, streaming, Mentor whole + guardrail), presence, off-shift queue + release, incident cards, standup card, out-of-office, reconnect/resync | Phase 6 behaviour specs with clock control |

### Phase 7 — Pull requests
| Task | Scope | Acceptance criteria |
|---|---|---|
| **P7.1** Diff inspector | S-25 header, revision selector, modes, DiffEditor, file list | Mode specs, snapshots |
| **P7.2** Review loop | ReviewPipeline (FR-47 a–i, ADR-025/026), comments with reply/resolve, timeline MO-05, QA names-only, bug ticket, merge → `main` advance | End-to-end review loop spec |

### Phase 8 — Sprint lifecycle
| Task | Scope | Acceptance criteria |
|---|---|---|
| **P8.1** Events, pause, notifications | EventEngine (3 Must types), incident flow, paused/off-shift states, S-27 popover + page | Event, pause/resume, notification specs |
| **P8.2** Knowledge check & closure | S-26, sprint transition overlay, S-30 completion, metrics calculator | Untimed/resume/score-of-record specs; completion |

### Phase 9 — Settings & portfolio
| Task | Scope | Acceptance criteria |
|---|---|---|
| **P9.1** Settings | S-28 all tabs, M-08, M-09 | Settings specs |
| **P9.2** Public portfolio | S-40/S-41 SSR, Shiki diffs, collaboration paging, metrics with formulas, S-02 methodology | SSR/360 px/404 specs; Lighthouse ≤ budget (Chromium) |
| **P9.3** Owner preview | S-29, visibility watermark, copy link | Owner/anonymous difference spec |

### Phase 10 — Administration
| Task | Scope | Acceptance criteria |
|---|---|---|
| **P10.1** Dashboard, users, audit | S-60, S-61, S-64 | Table and lifecycle specs |
| **P10.2** Content & quotas | S-62 (versions, read-only published, draft editor tabs, M-10, M-15), S-63 | Publish/read-only/quota specs |

### Phase 11 — Certification «C» (final feature phase, kept by team decision D-UI-09; Phase 12 then hardens every screen including Tier-2)
| Task | Scope | Acceptance criteria |
|---|---|---|
| **P11.1** Booking & verification | S-50, S-51, S-54, S-65/S-66 admin tables, M-11 | Booking/verify specs |
| **P11.2** Proctor & secure exam | S-52, S-53 | Gating + notice specs |

### Phase 12 — Hardening
| Task | Scope | Acceptance criteria |
|---|---|---|
| **P12.1** Accessibility & keyboard | Full axe sweep (every state, both themes), manual keyboard checklist, screen-reader spot checks (NVDA/VoiceOver notes) | 0 critical/serious; checklist attached |
| **P12.2** Cross-browser, visual, performance | All projects incl. Edge; refreshed baselines; bundle and Web Vitals budgets (§4.6) | Matrix green; budgets met or documented |
| **P12.3** Critical path & handover | NFR-25 critical-path spec; final Impeccable `polish`/`audit` + unslop audit; port contract suite; integration guide for `API_MODE=http` | All green; unslop audit run at the reviewed commit (K-2) and attached; handover section in `UI_PROGRESS.md` |

**Total: 35 prompts** (Tier-2 kept, D-UI-09). **Prototype-first ordering** (if the team needs a demo before Week 15): P0.1 – P0.6 → P1.3 → P2.1 – P2.2 → P3.1 – P3.2 → P4.1 – P4.3 → P5.1 – P5.3 → P6.1 → P7.1 – P7.2 → P8.2 → P9.2, then the rest.

---

## 6. `UI_PROGRESS.md` Specification

Claude Code creates this file in the repository root in P0.1 and updates it at the end of every task. It is the single tracker for the UI phase; it never contains code.

### 6.1 File structure

```markdown
# WorkSim UI — Progress Tracker
> Plan: docs/spec/UI_FRONTEND_PLAN.md (v1.x) · SRS rev. h · Last updated: YYYY-MM-DD · Current task: P#.# · API mode: mock

## 1. Status Overview
| Phase | Tasks | Done | Status | Last Playwright run |
(one row per Phase 0 – 12; Status ∈ Not started · In progress · Blocked · Done)

## 2. Environment & Versions
(table: package → exact version; Node version; browsers installed; skills/MCP installed)

## 3. Task Log (newest first)
### P#.# — <title> — <Done | Partial | Blocked> — YYYY-MM-DD
- Scope delivered: …
- Screens / components: S-xx, M-xx, component names
- Requirements covered: FR-…, UI-…, NFR-…
- Files changed: (grouped by folder, with counts)
- Playwright: <passed>/<total> per project; axe: <serious/critical> = 0; visual baselines added/updated: n
- Unit tests: <passed>/<total>
- Design review: Impeccable critique/audit findings (fixed / deferred with reason); WS-SLOP checklist result
- Deviations from plan: (none | list with reason)
- Follow-ups: (ids FU-###)

## 4. Screen Coverage Matrix
| Screen | Route | Built | Paper | Night | Axe | Visual baseline | Keyboard | Notes |
(one row per S-xx and M-xx from plan §3.1)

## 5. Requirement Coverage
| UI-/FR- id | Screen(s) | Test file::test name | Status |

## 6. Mock Engine Coverage
| Rule | Source | Implemented in | Unit test | E2E test |
(Appendix A T1–T8/F1–F2/P1, FR-23, FR-25, FR-40, FR-47 a–i, ADR-025, ADR-026, FR-55, FR-60, FR-62, FR-66, FR-69, FR-72, Appendix B MT-1–MT-7)

## 7. Open Issues & Follow-ups
| ID | Severity | Description | Owner task | Status |

## 8. Decisions & Deviations Log
| Date | Decision | Approved by | Plan section affected |

## 9. Contract Gaps (frontend ↔ backend)
| ID | Gap | Temporary handling | Proposed contract |
(G-UI-1 … from plan §4.2)

## 10. Handover Notes (filled in P12.3)
```

### 6.2 Update rules

1. During a pair, each task writes frontend/ui-progress/<ID>.md instead of this file; the pair-close PR (chore/ui-pair-<n>-close) folds the fragments in, one task log entry per task, and renumbers FU-<ID>-n to FU-0xx (DI-14).
2. Status values are exactly: Not started · In progress · Partial · Blocked · Done.
3. A task may be marked Done only with the Playwright summary quoted from `tests/results/summary.json`.
4. Any deviation from this plan is recorded in §8 and flagged in the Completion Report for team approval.
5. Screenshots are referenced by repo path (`tests/visual/__screenshots__/…`), never pasted.
6. Pushing is part of Done. When a task is finished and `pnpm verify` is green, its branch is pushed to origin (`git push -u origin <branch>`); never a force-push, never a push to `main`, never a merge. The Completion Report states the pushed branch, the commit range and the result of the push security review. At the end of each phase, one pull request goes from that phase's last branch into `main` ("Phase N — <name> (P#.#–P#.#)"); the team merges it on GitHub with a merge commit, not a squash, so that the stacked branches stay valid. If a push fails (no remote, auth, rejected), stop pushing, keep the commits and report the exact error; do not work around it.

### 6.3 Completion Report (§4 of docs/impl/reports/<ID>_REPORT.md, DI-07; the member pastes the report into the Claude Project)

```markdown
## Completion Report — P#.# <title>
**Result:** Done | Partial | Blocked
**Summary (≤ 5 lines):**
**Acceptance criteria:**
| # | Criterion (from plan §5) | Result | Evidence (test file::name or command) |
**Playwright:** chromium-paper n/n · chromium-night n/n · firefox-paper n/n · webkit-paper n/n · axe serious/critical: 0 · console errors: 0
**Unit tests:** n/n · **Typecheck/Lint/Boundaries:** pass
**Screens/components delivered:** S-…, M-…, components
**Files changed:** (tree with counts)
**Design review:** Impeccable critique (top findings + fixes) · audit score · WS-SLOP 15/15
**Deviations / decisions needed:** (none | list)
**Known issues / follow-ups:** FU-…
**UI_PROGRESS.md:** updated sections …
**Push:** branch · commit range · security review result · PR link (if any)
```

Claude reviews each report against the task's acceptance criteria, the SRS requirements named in it and WS-SLOP, then either issues the next single prompt or a corrective prompt for the same task.

---

## 7. Decisions (team outcome 2026-12-19)

| ID | Outcome |
|---|---|
| D-UI-01 | **Approved** → ADR-034; pin `next@16.5.2` on Node 22/24 LTS |
| D-UI-02, D-UI-03 | **Approved** (Drafting Sheet identity; Archivo + Atkinson Hyperlegible Next + Mono) |
| D-UI-04 | **Approved** (typed ports + SimEngine; single env switch; no MSW) |
| D-UI-05 | **Approved**; Document Diff applied as SRS v1.1 rev. i (SCR-17, SCR-18) |
| D-UI-06 | **Approved** (dev/demo-only Scenario Panel, excluded from production builds) |
| D-UI-07 | **Confirmed**: the no-PNG/SVG rule covers Markdown documentation diagrams only, not app assets, illustrations or 3D fallbacks |
| D-UI-08 | **Locked**: contract gaps G-UI-1 (panel-layout persistence), G-UI-2 (`allowedMoves` capability), G-UI-3 (WebSocket frame names) handled client-side now, proposed to the backend at integration; no SDD change now |
| D-UI-09 | **Build**: Tier-2 screens kept as the final feature phase (Phase 11) |
| D-UI-10 | Done: plan saved in the Project; team copies it to `docs/spec/` in the repo |
| DI-13 – DI-16, FU-028 | **Approved 2026-12-21**: parallel pairs; progress fragments; one owner per shared file and no package changes inside a pair; gate GH scope (H-02 deferred); P1.2 LCP = headline or poster (option a) |

Original proposals, kept for the record:

| ID | Decision | Recommendation |
|---|---|---|
| D-UI-01 | Add the "New" libraries in §1.2 (Motion, GSAP, R3F/drei/three, TanStack Query, Zustand, react-resizable-panels, cmdk, sonner, react-hook-form + zod, Phosphor, Recharts, Shiki, react-markdown + rehype-sanitize, date-fns + tz, react-zoom-pan-pinch, idb-keyval; dev: Playwright, axe, Vitest, dependency-cruiser) | Approve. None is a multi-agent or backend framework (Project rule 5); all are frontend-only. Record as **ADR-034** "Frontend implementation stack and swappable API adapter layer". |
| D-UI-02 | Visual identity "Drafting Sheet" with Paper / Blueprint night themes and the §2.2 palette | Approve (continues the Week 10 deck style). |
| D-UI-03 | Fonts Archivo + Atkinson Hyperlegible Next + Atkinson Hyperlegible Mono | Approve. |
| D-UI-04 | Mocking through TypeScript ports + in-process SimEngine (not MSW at the network edge), HTTP adapter built against CD-28 and switched by `NEXT_PUBLIC_API_MODE` | Approve. |
| D-UI-05 | New screens beyond SCR-01 – SCR-16: Landing (S-01), Methodology (S-02, «C»), system pages (S-70 – S-74), owner preview (S-29), completion (S-30) | Approve, and apply the SRS Document Diff below as rev. i. |
| D-UI-06 | Dev-only scenario panel that can shift the mock clock for live demos, compiled out of production builds and labelled "Mock harness — not part of WorkSim" (SF-06 applies to the product, not the test harness) | Approve, or reject and rely on Playwright clock control only (demos then run in real time). |
| D-UI-07 | UI illustrations and glyphs as SVG **components** in the frontend repo. The team rule "no PNG/SVG files" concerns diagram deliverables in the Project docs, not product assets | Confirm this reading. |
| D-UI-08 | Contract gaps G-UI-1 – G-UI-3 handled client-side now and proposed to the backend at integration (no SDD change now) | Approve. |
| D-UI-09 | Tier-2 certification screens (Phase 11) in the prototype | Decide: build (35 prompts) or defer (33 prompts). |
| D-UI-10 | Where this plan lives | Save as `claude/UI_FRONTEND_PLAN.md` in the Project (done) and copy to `docs/spec/` in the repo. |

**Document Diff (applied 2026-12-19 as SRS v1.1 rev. i; the SRS rows use the column format of §3.2.1.2):**

| Location | Old text | New text | Rationale |
|---|---|---|---|
| §2.4 table, row "Frontend client" | Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, `@monaco-editor/react` (lazy-loaded), `dnd-kit` (with keyboard sensor), pre-rendered SVG for BPMN, Mermaid.js for non-BPMN diagrams | Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, `@monaco-editor/react` (lazy-loaded; editor and diff view), `dnd-kit` (with keyboard sensor), TanStack Query and Zustand (client state), Motion and GSAP (animation), React Three Fiber (optional 3D on marketing and onboarding views), pre-rendered SVG for BPMN, Mermaid.js for non-BPMN diagrams | Records ADR-034 libraries in the authoritative stack row |
| §3.2.1.2 Screen inventory, after SCR-16 | — | `SCR-17` Landing Page — Public — S — FR-12 (catalog entry), UI-01; `SCR-18` System Pages (404, error, forbidden, suspended, viewport guard) — All — M — UI-10, UI-58, FR-09, FR-100 | Screens added in the UI phase |
| Revision History | — | `1.1 (rev. i)` · date · "From the UI & Frontend phase (UI_FRONTEND_PLAN, ADR-034): §2.4 frontend row lists the client-state and animation libraries; screen inventory adds SCR-17 Landing Page and SCR-18 System Pages. Requirement counts unchanged." | Revision record |

Ripple sync applied 2026-12-19: `ARCHITECTURE.md` (ADR-034 row; §3 frontend bullet), `PROGRESS.md` (deliverable "UI & Interactive Frontend Phase" + change-log row), `PROJECT_OVERVIEW.md` (document register), Project memory. No SDD_01 – SDD_04 change is needed (the frontend container and its routes are unchanged).

---

## 8. Traceability

| Plan part | Requirements |
|---|---|
| §2 Design system | UI-01 – UI-06, UI-57 – UI-60, UI-68, NFR-21, NFR-29, §1.7.5 |
| §3.3 – 3.4 | FR-01 – FR-08, UI-12 – UI-16 (incl. UI-16 in S-28), NFR-13, NFR-17 |
| §3.5 | FR-12 – FR-15, FR-30, FR-105, UI-17, UI-18 |
| §3.6 | FR-16 – FR-19, UI-19 – UI-21, ADR-015, ADR-030 |
| §3.7 | FR-20 – FR-42, FR-51 – FR-66, FR-88, UI-08 – UI-11, UI-22 – UI-44, UI-69, SF-08, SF-09, Appendix A, ADR-002, ADR-005, ADR-017, ADR-024, ADR-027, ADR-028 |
| §3.8 | FR-43 – FR-50, UI-45 – UI-48, ADR-019, ADR-025, ADR-026, NFR-22 |
| §3.9 – 3.10 | FR-30, FR-33, FR-78 – FR-81, FR-105, FR-106, UI-49 – UI-51, UI-56 |
| §3.11 | FR-10, FR-11, FR-19, FR-83 – FR-87, UI-15, UI-16, UI-52 – UI-55, NFR-18, NFR-27, Appendix B, ADR-029 |
| §3.12 | FR-99 – FR-104, UI-61 – UI-63 |
| §3.13 | FR-89 – FR-98, UI-64 – UI-67 |
| §4 | NFR-01, NFR-15, NFR-21 – NFR-25, NFR-27, SF-06, CD-28 (R-1 – R-5, route catalogue, ErrorMapper), CD-03 |
| §4.8 | NFR-21, NFR-25, NFR-27, §3.2.1.16 (UI verification: inspection, automated E2E, axe-core) |
