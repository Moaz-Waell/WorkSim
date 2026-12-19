---
name: WorkSim
description: "Drafting Sheet: engineering-drawing culture for a simulated software squad"
colors:
  canvas: "#F2F6F9"
  surface: "#FBFDFE"
  surface-sunken: "#E9EFF3"
  surface-raised: "#FDFEFF"
  ink: "#151E29"
  ink-muted: "#515963"
  ink-subtle: "#6E757E"
  line: "#D5DCE1"
  line-strong: "#B7BFC6"
  line-input: "#7D8792"
  primary: "#204E90"
  primary-hover: "#114081"
  primary-fg: "#F8FAFD"
  primary-soft: "#DDEBFE"
  primary-soft-fg: "#18417C"
  signal: "#E26B1B"
  signal-soft: "oklch(0.95 0.03 62)"
  signal-soft-fg: "#933D08"
  success: "#1A763F"
  success-soft: "#DAF5E0"
  warning: "#915C08"
  warning-soft: "#FDEFCF"
  warning-stripe: "#EDB333"
  danger: "#C22826"
  danger-soft: "oklch(0.945 0.028 25)"
  dusk: "#505674"
  dusk-soft: "#E7EBF8"
  focus: "#1570D1"
  canvas-night: "#0C1219"
  surface-night: "#131A23"
  surface-sunken-night: "#080D13"
  surface-raised-night: "#1B222C"
  ink-night: "#E2E9EE"
  ink-muted-night: "#A6AFB7"
  ink-subtle-night: "#818A92"
  line-night: "#2A313A"
  line-strong-night: "#3D4651"
  line-input-night: "#626D7A"
  primary-night: "#73B0EE"
  primary-hover-night: "#88C0F9"
  primary-fg-night: "#091018"
  primary-soft-night: "#1A2C44"
  primary-soft-fg-night: "#A8CFF7"
  signal-night: "#F99549"
  signal-soft-night: "#3F2313"
  signal-soft-fg-night: "#FBBB87"
  success-night: "#68C584"
  success-soft-night: "#162F1E"
  warning-night: "#EBBC63"
  warning-soft-night: "#37290F"
  warning-stripe-night: "#C8942D"
  danger-night: "#F5746D"
  danger-soft-night: "#451E1C"
  dusk-night: "#9FA8D1"
  dusk-soft-night: "#212538"
  focus-night: "#73B6FA"
typography:
  display-2xl:
    fontFamily: "Archivo"
    fontSize: "clamp(44px, 6vw, 72px)"
    fontWeight: 720
    lineHeight: "1.02"
    fontVariation: "'wdth' 125"
  display-xl:
    fontFamily: "Archivo"
    fontSize: "48px"
    fontWeight: 700
    lineHeight: "52px"
    fontVariation: "'wdth' 122"
  display-lg:
    fontFamily: "Archivo"
    fontSize: "36px"
    fontWeight: 680
    lineHeight: "40px"
    fontVariation: "'wdth' 118"
  heading-xl:
    fontFamily: "Archivo"
    fontSize: "28px"
    fontWeight: 660
    lineHeight: "34px"
    fontVariation: "'wdth' 112"
  heading-lg:
    fontFamily: "Archivo"
    fontSize: "22px"
    fontWeight: 640
    lineHeight: "28px"
    fontVariation: "'wdth' 110"
  heading-md:
    fontFamily: "Atkinson Hyperlegible Next"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: "24px"
  heading-sm:
    fontFamily: "Atkinson Hyperlegible Next"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: "20px"
  body-lg:
    fontFamily: "Atkinson Hyperlegible Next"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "24px"
  body:
    fontFamily: "Atkinson Hyperlegible Next"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  body-strong:
    fontFamily: "Atkinson Hyperlegible Next"
    fontSize: "14px"
    fontWeight: 650
    lineHeight: "20px"
  label:
    fontFamily: "Archivo"
    fontSize: "12px"
    fontWeight: 640
    lineHeight: "16px"
    letterSpacing: "0.08em"
    fontVariation: "'wdth' 118"
  mono:
    fontFamily: "Atkinson Hyperlegible Mono"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "20px"
  mono-sm:
    fontFamily: "Atkinson Hyperlegible Mono"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
  numeral-xl:
    fontFamily: "Archivo"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: "44px"
    fontVariation: "'wdth' 112"
rounded:
  xs: "2px"
  sm: "4px"
  md: "6px"
  lg: "10px"
  pill: "999px"
---

# Design System: WorkSim

> Filled from `docs/spec/UI_FRONTEND_PLAN.md` v1.1, §1.3, §1.4 and §2. The plan decides on any conflict. The tokens are implemented: values are set in `src/styles/tokens.css` and `src/styles/typography.css`, and `tests/unit/tokens.sync.test.ts` fails when this file differs from them. The primitives are built in P0.3, the patterns, glyphs and illustrations in P0.4. In the frontmatter, plain colour names are the Paper theme and names ending in `-night` are the Blueprint night theme.

## Overview

**Creative North Star: "Drafting Sheet"**

WorkSim is about revisions, reviews, sign-offs and records. Engineering drawing culture already has a visual language for exactly that: title blocks, revision tables, approval stamps, red-pen markup, dimension lines and registration marks. Each device stands for a real WorkSim fact.

- **Title block:** page and dialog headers carry ID, revision, status and date in uppercase Archivo labels.
- **Revision table:** PR revisions (`REV 1`, `REV 2`), `main@r42` and the sprint `REV`.
- **Approval stamp:** Tech Lead verdicts and QA results arrive as ink stamps (`APPROVED`, `CHANGES REQUESTED`, `MERGED`).
- **Red-pen markup:** review comments and Blocking severity.
- **Dimension lines and registration marks:** progress bars, timelines, the onboarding stepper and empty-state illustrations.
- **"System-recorded" seal:** the integrity marker on portfolio artifacts (FR-87).

There are two equal themes. **Paper** (light) is cool blue-gray paper, Prussian ink and signal-orange highlights. **Blueprint night** (dark) is deep ink-navy and chalk-white lines with the same accents re-tuned. Neither uses neon, gradients or glow.

**Key Characteristics:**

- Records over decoration: a device that maps to no real fact is removed.
- Status is icon + word (+ colour), never colour alone.
- Dense where people work, airy where people decide.
- Motion explains a state change.
- Every screen, chart, editor theme and illustration ships in both themes from its first commit.

## Colors

Tinted paper and ink neutrals, one Prussian primary and one safety-orange accent.

| Token                                               | Role                                                                                                           | Paper (light)                                                                                         | Blueprint night (dark)                                                                               |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `--canvas`                                          | App background                                                                                                 | `oklch(0.972 0.006 240)` `#F2F6F9`                                                                    | `oklch(0.18 0.018 255)` `#0C1219`                                                                    |
| `--surface`                                         | Panels, sheets                                                                                                 | `oklch(0.992 0.003 240)` `#FBFDFE`                                                                    | `oklch(0.215 0.02 255)` `#131A23`                                                                    |
| `--surface-sunken`                                  | Wells, console, table stripes                                                                                  | `oklch(0.948 0.008 240)` `#E9EFF3`                                                                    | `oklch(0.155 0.016 255)` `#080D13`                                                                   |
| `--surface-raised`                                  | Popovers, dialogs, dragged card                                                                                | `oklch(0.997 0.002 240)` `#FDFEFF` (never pure white, WS-SLOP-09)                                     | `oklch(0.25 0.022 255)` `#1B222C`                                                                    |
| `--ink`                                             | Primary text                                                                                                   | `oklch(0.23 0.025 255)` `#151E29`                                                                     | `oklch(0.93 0.01 240)` `#E2E9EE`                                                                     |
| `--ink-muted`                                       | Secondary text                                                                                                 | `oklch(0.46 0.02 255)` `#515963`                                                                      | `oklch(0.75 0.015 245)` `#A6AFB7`                                                                    |
| `--ink-subtle`                                      | Placeholders, disabled text, decorative labels (≥ 3:1 only)                                                    | `oklch(0.56 0.016 255)` `#6E757E`                                                                     | `oklch(0.63 0.016 245)` `#818A92`                                                                    |
| `--line`                                            | Hairline dividers                                                                                              | `oklch(0.89 0.01 245)` `#D5DCE1`                                                                      | `oklch(0.31 0.02 255)` `#2A313A`                                                                     |
| `--line-strong`                                     | Panel borders, table headers                                                                                   | `oklch(0.80 0.014 245)` `#B7BFC6`                                                                     | `oklch(0.39 0.022 255)` `#3D4651`                                                                    |
| `--line-input`                                      | Input and control boundaries (≥ 3:1, WCAG 1.4.11)                                                              | `oklch(0.62 0.02 250)` `#7D8792`                                                                      | `oklch(0.53 0.025 255)` `#626D7A`                                                                    |
| `--primary`                                         | Prussian ink: primary actions, links, selection                                                                | `oklch(0.43 0.12 258)` `#204E90`                                                                      | `oklch(0.74 0.11 250)` `#73B0EE`                                                                     |
| `--primary-hover`                                   | Hover/pressed                                                                                                  | `oklch(0.38 0.12 258)` `#114081`                                                                      | `oklch(0.79 0.10 250)` `#88C0F9`                                                                     |
| `--primary-fg`                                      | Text on primary                                                                                                | `oklch(0.985 0.004 240)` `#F8FAFD`                                                                    | `oklch(0.17 0.02 255)` `#091018`                                                                     |
| `--primary-soft` / `--primary-soft-fg`              | Info tint, selected rows                                                                                       | `oklch(0.935 0.03 255)` `#DDEBFE` / `oklch(0.38 0.11 258)` `#18417C`                                  | `oklch(0.29 0.05 255)` `#1A2C44` / `oklch(0.84 0.07 250)` `#A8CFF7`                                  |
| `--signal`                                          | Brand accent (safety orange): logo mark, "now" markers, highlights. **Never a status colour, never body text** | `oklch(0.66 0.17 48)` `#E26B1B`                                                                       | `oklch(0.76 0.15 55)` `#F99549`                                                                      |
| `--signal-soft` / `--signal-soft-fg`                | Highlight backgrounds                                                                                          | `oklch(0.95 0.03 62)` / `oklch(0.47 0.13 45)` `#933D08`                                               | `oklch(0.29 0.05 50)` `#3F2313` / `oklch(0.84 0.10 60)` `#FBBB87`                                    |
| `--success` / `--success-soft`                      | Passed, Approved, Merged, Done                                                                                 | `oklch(0.50 0.12 152)` `#1A763F` / `oklch(0.945 0.04 152)` `#DAF5E0`                                  | `oklch(0.75 0.13 152)` `#68C584` / `oklch(0.28 0.045 152)` `#162F1E`                                 |
| `--warning` / `--warning-soft` / `--warning-stripe` | Overdue, Blocked, Queued, Needs Update, incident hazard stripe                                                 | `oklch(0.52 0.11 70)` `#915C08` / `oklch(0.955 0.045 88)` `#FDEFCF` / `oklch(0.80 0.15 82)` `#EDB333` | `oklch(0.82 0.12 82)` `#EBBC63` / `oklch(0.29 0.045 80)` `#37290F` / `oklch(0.70 0.13 80)` `#C8942D` |
| `--danger` / `--danger-soft`                        | Failed, Blocking comment, errors, destructive                                                                  | `oklch(0.53 0.19 27)` `#C22826` / `oklch(0.945 0.028 25)`                                             | `oklch(0.71 0.16 25)` `#F5746D` / `oklch(0.29 0.06 25)` `#451E1C`                                    |
| `--dusk` / `--dusk-soft`                            | Off Shift, Paused, offline agents                                                                              | `oklch(0.46 0.05 275)` `#505674` / `oklch(0.94 0.018 275)` `#E7EBF8`                                  | `oklch(0.74 0.06 275)` `#9FA8D1` / `oklch(0.27 0.035 275)` `#212538`                                 |
| `--danger-hover`                                    | Danger buttons, hovered and pressed                                                                            | `color-mix(in oklab, var(--danger) 86%, var(--ink))`                                                  | same                                                                                                 |
| `--backdrop`                                        | Behind dialogs and sheets                                                                                      | `--ink` at 40 %                                                                                       | `--surface-sunken` at 80 %                                                                           |
| `--focus`                                           | Focus ring (2 px + 2 px offset)                                                                                | `oklch(0.55 0.17 255)` `#1570D1`                                                                      | `oklch(0.76 0.12 250)` `#73B6FA`                                                                     |
| `--grid`                                            | Drafting grid lines (marketing/onboarding only)                                                                | `--line` at 55 % opacity                                                                              | `--line` at 70 % opacity                                                                             |

### Domain tokens

| Token group                                    | Paper                                                                                                                 | Blueprint night                                                                                                 | Use                                             |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Agent role tint / glyph (bg / fg) — **PM** h85 | `#EFE0C0` / `#5E4300`                                                                                                 | `#3F3112` / `#E9CE94`                                                                                           | Role avatars (UI-06), chat author chips         |
| **PO** h185                                    | `#C1ECE5` / `#00574E`                                                                                                 | `#0C3B36` / `#93E3D8`                                                                                           |                                                 |
| **SM** h320                                    | `#EFD8F4` / `#5D3666`                                                                                                 | `#3E2A43` / `#E9C1F2`                                                                                           |                                                 |
| **Tech Lead** h258                             | `#CFE3FF` / `#274777`                                                                                                 | `#22334C` / `#B1D3FF`                                                                                           |                                                 |
| **Peer Developer** h130                        | `#D7E8C9` / `#375116`                                                                                                 | `#2A381C` / `#C0DCA5`                                                                                           |                                                 |
| **QA Automation** h20                          | `#FED6D5` / `#703133`                                                                                                 | `#492828` / `#FFBDBB`                                                                                           |                                                 |
| **Technical Mentor** h60                       | `#F9DBC4` / `#6A3A06`                                                                                                 | `#452C17` / `#F9C59C`                                                                                           |                                                 |
| Diff added line / gutter                       | `oklch(0.95 0.045 152)` / `--success`                                                                                 | `oklch(0.29 0.055 152)` / `--success`                                                                           | Monaco DiffEditor, portfolio diffs              |
| Diff removed line / gutter                     | `oklch(0.95 0.03 25)` / `--danger`                                                                                    | `oklch(0.29 0.06 25)` / `--danger`                                                                              |                                                 |
| Learner ticket edge                            | 3 px `--primary` left rule + "You" avatar                                                                             | same                                                                                                            | UI-22 (plus avatar and label, not colour alone) |
| Peer ticket                                    | `--surface-sunken` fill, dashed `--line-strong` border, lock glyph                                                    | same                                                                                                            | UI-27                                           |
| Chart categorical 1–6                          | primary, signal, success, SM plum `oklch(0.52 0.10 320)`, PO teal `oklch(0.52 0.08 185)`, ochre `oklch(0.58 0.11 75)` | primary, signal, success, plum `oklch(0.75 0.10 320)`, teal `oklch(0.75 0.08 185)`, ochre `oklch(0.78 0.11 75)` | Charts always add direct labels or patterns     |

### Named Rules

**The Signal Rule.** `--signal` marks the brand and "now". It is never a status colour and never body text.

**The Theme Rule.** The default is the OS preference (UI-03). Every colour pair is contrast-checked in both themes (plan §2.2.3).

## Typography

| Family                                               | Source                               | Used for                                                                                              |
| ---------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| **Archivo** (variable `wght` 100–900, `wdth` 62–125) | `next/font/google`, `axes: ['wdth']` | Display headings (wdth 112–125, wght 620–760), uppercase title-block labels, large numerals (tabular) |
| **Atkinson Hyperlegible Next** (variable 200–800)    | `next/font/google`                   | All UI and body text                                                                                  |
| **Atkinson Hyperlegible Mono** (variable 200–800)    | `next/font/google`                   | Monaco (13 px), ticket IDs, timestamps, `main@r42`, kbd hints, console                                |

### Hierarchy

Each token is a Tailwind utility with the prefix `type-`, for example `type-heading-xl`. The default Tailwind font sizes, colours, radii and shadows are removed.

| Token         | Size / line-height                            | Family · weight · width | Use                                                                      |
| ------------- | --------------------------------------------- | ----------------------- | ------------------------------------------------------------------------ |
| `display-2xl` | clamp(44px, 6vw, 72px) / 1.02                 | Archivo 720 · wdth 125  | Landing hero only                                                        |
| `display-xl`  | 48 / 52                                       | Archivo 700 · 122       | Landing sections, onboarding stage titles                                |
| `display-lg`  | 36 / 40                                       | Archivo 680 · 118       | Public portfolio name, completion screens                                |
| `heading-xl`  | 28 / 34                                       | Archivo 660 · 112       | Page titles                                                              |
| `heading-lg`  | 22 / 28                                       | Archivo 640 · 110       | Section titles, dialog titles                                            |
| `heading-md`  | 18 / 24                                       | Atkinson Next 700       | Panel titles                                                             |
| `heading-sm`  | 15 / 20                                       | Atkinson Next 700       | Card titles, table headers                                               |
| `body-lg`     | 16 / 24                                       | Atkinson Next 400       | Marketing and onboarding prose                                           |
| `body`        | 14 / 20                                       | Atkinson Next 400       | **Minimum for all readable text (UI-04)**                                |
| `body-strong` | 14 / 20                                       | Atkinson Next 650       | Emphasis                                                                 |
| `label`       | 12 / 16, uppercase, tracking 0.08em           | Archivo 640 · wdth 118  | Title-block labels, column headers, chips (labels only, never sentences) |
| `mono`        | 13 / 20                                       | Atkinson Mono 400       | Code (UI-04 minimum 13 px), console                                      |
| `mono-sm`     | 12 / 16                                       | Atkinson Mono 500       | Ticket IDs, timestamps beside a full-size label                          |
| `numeral-xl`  | 40 / 44, `font-variant-numeric: tabular-nums` | Archivo 700 · 112       | Metric values                                                            |

Prose is at most `72ch` wide. Headings use `text-wrap: balance` and paragraphs `pretty`. Numbers in tables and clocks are tabular. UI text never uses italics for emphasis.

## Layout

- **Spacing scale (px):** 0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128.
- **App shell:** top bar 52 px; navigation rail 64 px collapsed or 232 px expanded; workspace status bar 28 px; content gutter 24 px in the app and 16 px in workspace panels.
- **Workspace split at 1280 × 720 and above:** Board 32 %, Editor column 46 % (Editor 68 % over Console 32 %), Chat 22 %. Minimum widths: Board 300, Editor 480, Chat 300.
- **Marketing grid:** 12 columns, 1200 px maximum content width, 24 px gutters.
- **Breakpoints:** `sm` 360, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536.

## Elevation & Depth

Hairlines come first and shadows second. In Blueprint night, elevation is a lighter surface step plus a hairline. The values are in the table under Shapes.

## Shapes

Small radii give the engineering feel. Only dialogs and sheets use 10 px.

| Token                              | Value                                                                                                                                                                         | Use                                                                |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `--radius-xs` / `sm` / `md` / `lg` | 2 / 4 / 6 / 10 px                                                                                                                                                             | Chips & kbd / inputs & buttons / cards & panels / dialogs & sheets |
| `--radius-pill`                    | 999 px                                                                                                                                                                        | Avatars, counters only                                             |
| Borders                            | 1 px `--line` dividers; 1 px `--line-strong` panel edges; 1 px `--line-input` controls; 2 px `--primary` selected                                                             | Hairline-first                                                     |
| `--elev-1`                         | Paper: `0 1px 0 oklch(0.23 0.025 255 / .05), 0 1px 2px oklch(0.23 0.025 255 / .06)` · Night: `0 0 0 1px var(--line-strong)`                                                   | Cards at rest                                                      |
| `--elev-2`                         | Paper: `0 8px 24px -8px oklch(0.23 0.025 255 / .18), 0 2px 6px -2px oklch(0.23 0.025 255 / .10)` · Night: `0 0 0 1px var(--line-strong), 0 12px 32px -8px oklch(0 0 0 / .55)` | Popovers, menus                                                    |
| `--elev-3`                         | Paper: `0 24px 64px -16px oklch(0.23 0.025 255 / .28)` · Night: `0 0 0 1px var(--line-strong), 0 28px 72px -12px oklch(0 0 0 / .65)`                                          | Dialogs                                                            |
| `--elev-drag`                      | Paper: `0 18px 40px -12px oklch(0.23 0.025 255 / .30)` · Night: `0 0 0 1px var(--line-strong), 0 18px 40px -12px oklch(0 0 0 / .6)` + surface-raised                          | Lifted Kanban card                                                 |
| z-index                            | base 0 · sticky 10 · rail 20 · topbar 30 · dropdown 40 · sheet 50 · modal 60 · toast 70 · tooltip 80 · dev-tools 90                                                           | One scale in `src/design/z.ts`                                     |

## Motion

| Token           | Value                                 | Use                                        |
| --------------- | ------------------------------------- | ------------------------------------------ |
| `dur-instant`   | 80 ms                                 | Press feedback, checkbox ticks             |
| `dur-fast`      | 140 ms                                | Hover, tooltip, chip swaps                 |
| `dur-base`      | 200 ms                                | Menus, tabs, toasts in                     |
| `dur-moderate`  | 280 ms                                | Sheets, dialogs, theme reveal              |
| `dur-slow`      | 420 ms                                | Stamps, onboarding sheet changes           |
| `dur-story`     | 700 – 1200 ms                         | Marketing and onboarding storytelling only |
| `ease-standard` | `cubic-bezier(0.2, 0, 0, 1)`          | Enter / move                               |
| `ease-exit`     | `cubic-bezier(0.4, 0, 1, 1)`          | Leave                                      |
| `ease-draft`    | `cubic-bezier(0.65, 0, 0.35, 1)`      | Line drawing (DrawSVG), dimension lines    |
| `spring-snap`   | stiffness 520 · damping 40 · mass 0.9 | Card drop, panel snap                      |
| `spring-soft`   | stiffness 260 · damping 32            | Layout shifts, list reorders               |
| `stagger-list`  | 24 ms, max 8 items                    | Lists, test rows                           |

The values are in `src/design/motion.ts` and, as CSS variables, in `tokens.css`; a test keeps both equal to the plan. Two moments have their own timing: a stamp lands in 240 ms (MO-05) and a skeleton scan takes 1.6 s (MO-10).

- No bounce or elastic curves. Exit is faster than enter. Anything the user can trigger repeatedly is interruptible.
- **Motion (`motion/react`)** runs all in-app UI. **GSAP** runs timelines (landing story, line drawing, onboarding unfold, stamps), always inside `useGSAP`, and never animates an element that Motion also animates. **R3F** runs the two 3D scenes only. **CSS** runs hover and focus transitions and the skeleton scan line.
- **Reduced motion** (the OS asks for it, or the in-app setting is "Always reduce"; the setting cannot switch off an OS preference): transforms become opacity crossfades of at most 120 ms, the scroll story becomes static sections, 3D scenes become SVG posters and spinners become static icons with text. There is no parallax and no looping. Components ask `useReducedMotion()` from `src/lib/theme/use-reduced-motion.ts`; CSS uses `motion-safe:` and `motion-reduce:`. The plain styles are always the finished state.

## Iconography

Phosphor icons: `regular` in the UI, `bold` for active rail items, `duotone` only inside illustrations. Ticket types, agent roles, Kanban columns and the brand mark use custom glyphs. They live in `src/design/glyphs`: 24-unit grid, 1.5 strokes, `currentColor`, always next to a label. Every icon-only button has an `aria-label` and a tooltip with the same text.

## Components

Product components live in `src/components/ui` (primitives) and `src/components/patterns` (compositions). Plan §2.9 is the full standard, and `/dev/design-system` shows every variant, size and state in both themes.

Every control has default, hover, focus-visible, active and disabled states, plus loading, selected and invalid where they apply. The focus ring is 2 px `--focus` with a 2 px offset. Every target is at least 24 × 24 px.

### Built

- **Button:** primary, secondary, ghost, danger, link; 28, 32 and 40 px high. Hover uses `--primary-hover`; danger uses `--danger-hover`; secondary and ghost use `--surface-sunken`, then `--primary-soft` while pressed. Disabled is `--ink-subtle` on `--surface-sunken`. Loading keeps the label and the width. A button blocked for a reason stays focusable and gives the reason in a tooltip.
- **Icon button:** square, with a required label that is also its tooltip.
- **Field:** label above, then the control, helper, error (icon and `--danger` text) and counter. Input, Textarea, Select and Combobox are 32 or 40 px high with a `--line-input` border and `--radius-sm`; an invalid one has a 2 px `--danger` border.
- **Select and Combobox:** a raised list with 32 px rows. The chosen row has a tick, the current row the focus outline.
- **Checkbox, Switch, Toggle group:** a 16 px box in a 24 px target; a 40 × 24 px switch with its state in words; a selected toggle has a 2 px `--primary` border and the soft tint.
- **Tabs:** underline for pages, segmented for panels. The marker slides to the new tab with `spring-soft`; under reduced motion it jumps.
- **Tooltip, Popover, Kbd:** `--surface-raised` with `--elev-2` and no extra border, because the Night elevation already draws a hairline. Tooltips open after 400 ms, at once on focus.
- **Dialog and Sheet:** `--elev-3` and `--radius-lg`. Dialogs are 440 (confirm), 560 (form) and 880 px (focus task) wide and do not close on a backdrop press; a destructive confirmation opens with focus on Cancel; sheets are 420 or 560 px. Both use `--backdrop`.
- **Avatar, Badge, Count:** pills for people and counts only. An agent is a square tile with the glyph of its role on the role tint, never with an online dot. A badge with a tone always has an icon and a word.
- **Table:** 44 px rows, or 32 px when dense, with a sticky header on `--surface-sunken`. A selected row has a ticked checkbox as well as the tint.
- **Theme toggle** (`src/components/patterns`): an icon button whose icon, name and tooltip state the choice ("Theme: System").

### Patterns

- **Status chip:** icon + word for every value in `src/design/status.ts`, the only place that maps a status to a label, colour and icon. Only Running moves.
- **AI badge:** mono "AI" in a 1 px `--ink-muted` border, next to every agent name. Never animated.
- **Title block:** a title over a ruled row of label and value pairs. It is the header of pages and of dialogs about a record.
- **Toast:** at most three, 356 px wide, bottom-left on the workspace and bottom-right elsewhere. Success and information leave after 5 s; warnings and errors stay until dismissed. Only an error interrupts a screen reader (`role="alert"`); the rest use `role="status"`. Every toast is kept in Recent messages.
- **Banner:** full width on the soft tint of its tone, with one icon, one message and at most one action. A stack shows Reconnecting, Paused, Off Shift, Main advanced, Unverified email, in that order.
- **Skeleton:** nothing for 300 ms, then `--line` blocks in the size of the final layout, with a scan line unless motion is reduced.
- **Empty and error states:** inline in a panel (centred) or as a page (left-aligned, with the drawing on grid paper). An empty state offers one next step. An error gives the cause, the remedy and "Try again"; a reference shows for a 5xx only.
- **Confirm dialog:** the consequence in bold, the confirm button with the label of the action. A destructive one is red and starts on Cancel. Account deletion stays blocked until `DELETE` is typed.

### Drafting motifs and illustrations

`src/design/drafting` holds GridPaper, CornerTicks, DimensionLine, RevisionTag, Stamp and HazardStripe. Grid paper and dimension lines stay on marketing, onboarding and empty states. A stamp lands only when the verdict has just arrived.

`src/design/illustrations` holds line drawings (IL-01, IL-05, IL-06, IL-13): 240 × 160, 1.5 px strokes in the text colour, `--signal` as the one accent. They draw themselves once and are hidden from screen readers unless they get a title.

## Do's and Don'ts

The WS-SLOP rule set (plan §1.3), checked in every review.

### Do:

- **Do** (WS-SLOP-01) Archivo (display, title blocks) + Atkinson Hyperlegible Next (UI) + Atkinson Hyperlegible Mono (code, ids) with a defined scale (§2.3)
- **Do** (WS-SLOP-02) Flat paper and ink surfaces; one brand accent (signal orange) used sparingly; elevation by hairlines, not glow
- **Do** (WS-SLOP-03) OS preference default (UI-03); both themes designed as equals ("Paper" and "Blueprint night")
- **Do** (WS-SLOP-04) Asymmetric drafting-sheet layout, scroll-driven product story built from real UI fragments (§3 S-01)
- **Do** (WS-SLOP-05) Sheets divided by rules and title blocks; cards only for movable things (tickets, catalog entries)
- **Do** (WS-SLOP-06) Small radii (2–6 px) for the engineering feel; 10 px only on dialogs (§2.5)
- **Do** (WS-SLOP-07) Role glyph avatars drawn as drafting symbols + a plain "AI" tag (UI-06)
- **Do** (WS-SLOP-08) Decelerating curves, critically damped springs, motion only where state changes (§2.7)
- **Do** (WS-SLOP-09) Tinted neutrals from the token set; every pair contrast-checked (§2.2.3). Translucent black inside shadow values (`oklch(0 0 0 / α)`) is allowed
- **Do** (WS-SLOP-10) Phosphor icons + text labels; status shown by icon + word, never colour alone
- **Do** (WS-SLOP-11) Plain professional copy from the label dictionary (§2.10) and the SRS vocabulary
- **Do** (WS-SLOP-12) Inline expansion, side sheets, intercepted routes for deep-linkable dialogs; modals only for confirmation (UI-60) and focused tasks
- **Do** (WS-SLOP-13) Rhythm from the 4 px scale with deliberate density changes (dense workspace, airy marketing)
- **Do** (WS-SLOP-14) Real product fragments rendered from mock data and the published Appendix B formulas
- **Do** (WS-SLOP-15) Grid-paper and dimension-line motifs, used only on marketing, onboarding and empty states

### Don't:

- **Don't** (WS-SLOP-01) Inter, Roboto, Space Grotesk, Geist as the face of the product; one weight everywhere
- **Don't** (WS-SLOP-02) Purple-to-blue / cyan-on-black gradients, neon glows, glassmorphism
- **Don't** (WS-SLOP-03) Dark mode as the default "cool" look
- **Don't** (WS-SLOP-04) Centered hero + three feature cards + logo strip + gradient CTA
- **Don't** (WS-SLOP-05) Cards nested in cards; everything in a rounded card with soft shadow
- **Don't** (WS-SLOP-06) 16–24 px radii on everything
- **Don't** (WS-SLOP-07) Robot, brain, sparkle or "magic wand" imagery for AI
- **Don't** (WS-SLOP-08) Bounce/elastic easing, everything fading up on scroll
- **Don't** (WS-SLOP-09) Gray text on coloured fills; pure #000 / #FFF as a surface, text or line colour
- **Don't** (WS-SLOP-10) Emoji as icons; blinking status dots everywhere
- **Don't** (WS-SLOP-11) Placeholder copy ("Lorem", "Unlock your potential", "Seamless")
- **Don't** (WS-SLOP-12) Modals for everything
- **Don't** (WS-SLOP-13) Uniform spacing and identical section heights
- **Don't** (WS-SLOP-14) Fake metrics, fake testimonials, fake company logos on the landing page
- **Don't** (WS-SLOP-15) Grain/noise overlays and "beige + serif italic" warmth (the 2026 tell)
