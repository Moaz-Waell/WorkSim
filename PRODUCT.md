# Product

<!-- impeccable:product-schema 1 -->

> Sources: `docs/spec/WorkSim_SRS_v1.1.md` (rev. i) and `docs/spec/UI_FRONTEND_PLAN.md` (v1.1). The SRS decides on any conflict. Filled from these approved documents, without a separate Impeccable interview.

## Platform

web

## Users

- **Learners (primary).** Aspiring software engineers who cannot get hands-on experience without a first role. They join a simulated squad as a Frontend or Backend Developer and work on a desktop browser during a shift they configure.
- **Technical recruiters and hiring managers.** They open a shared public portfolio link, often on a phone, to judge how a candidate works.
- **Platform administrators.** They manage users, simulation content versions, LLM quotas and the audit log.
- **Proctors at authorized centers (Tier 2, Could Have).** They validate exam codes and identities on site.

## Product Purpose

WorkSim is an AI-powered virtual work-experience and technical-assessment platform. Learners complete track-specific tickets inside agile sprints, handle realistic disruptions and build a verifiable record of practical ability. Success means that a learner can finish the whole path (onboarding, ticket, pull request, review, QA, merge, knowledge check) and that a recruiter can trust the resulting record.

## Positioning

Resumes and static repositories show only final output. WorkSim records the work itself: code diffs, review exchanges, test results and metrics computed with published, deterministic formulas (SRS Appendix B). No hidden AI judgement affects a learner's public record.

## Operating Context

1. **Project Genesis:** a read-only stepper shows how the project originated; the learner then confirms a track and a shift window.
2. **Sprint execution:** a Kanban board, a code editor with a test console, squad chat and pull request review, used together in one workspace for hours at a time.
3. **Verification:** an untimed knowledge check per sprint, and a public portfolio.

Time is real. Durations and deadlines count in business time inside the learner's 8-hour shift. There is no fast-forward in any role's UI (SF-06).

## Capabilities and Constraints

- The squad has seven agent roles: Project Manager, Product Owner, Scrum Master, Senior Tech Lead, Peer Developer, QA Automation and Technical Mentor.
- The board has six columns: Backlog, To Do, In Progress, Code Review, In QA, Done. "Blocked" is a flag, not a column.
- The workspace needs at least 1280 × 720. The public portfolio works from 360 px wide.
- The backend does not exist yet. Screens read data only through typed ports, served by a mock adapter now and by FastAPI later (ADR-034).
- Each action keeps one label everywhere (UI-02). Labels come from plan §2.10.

## Brand Commitments

- Name: **WorkSim**.
- Visual identity: "Drafting Sheet", approved by the team (D-UI-02). See `DESIGN.md`.
- Voice: plain and professional. Errors follow "{What happened}. {What to do}."

## Evidence on Hand

- The approved specifications in `docs/spec/`.
- The published metric formulas (SRS Appendix B).
- There are no customers, testimonials, usage numbers or partner logos. Never invent them (WS-SLOP-14).

## Product Principles

1. Records over decoration: every visual device maps to a real WorkSim fact.
2. Agents are always labelled as AI, and the UI never implies a human teammate.
3. Evaluation is explainable: metrics are deterministic and their formulas are published.
4. Learning is low-stress: knowledge checks are untimed and never block progress.
5. Business rules live behind the API ports, never in components.

## Accessibility & Inclusion

WCAG 2.1 Level AA on core user flows (NFR-21). Status is never shown by colour alone, every flow works with a keyboard, reduced motion is supported, and times always carry a timezone label.
