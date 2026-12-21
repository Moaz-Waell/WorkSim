# WorkSim — Project Overview
 
> **Status:** Active · **Last updated:** 2026-12-19 · **SRS baseline:** v1.1 rev. i · UI & Interactive Frontend Phase started 2026-12-19 (`UI_FRONTEND_PLAN.md` v1.1 approved, ADR-034) · **Milestone:** Week 7 Preliminary Design complete (2026-11-19; re-locked 2026-11-21 after the UML 2.5 refactor) · Week 10 Milestone Evaluation deck built 2026-11-21 · Feature Model (`SDD_02b`) approved and locked 2026-11-21 · Detailed Design (Weeks 11–12) started 2026-11-22: Detailed Use Case Specifications Part 1 (`SDD_02c`, UC-01 – UC-28) approved and locked 2026-11-22 (SRS rev. h; I-83 – I-85, 442 classes)
>
> Memory Bank (stored in the Project's `claude/` folder): `PROJECT_OVERVIEW.md` (this file: vision, team, document register) · `ARCHITECTURE.md` (ADRs, SDLC simulation design, stack) · `PROGRESS.md` (scope, deliverables, change log).
> **`WorkSim_SRS_v1.1.md` is the supreme, authoritative source for all requirements (FRs, NFRs, SFs, UIs).**
 
---
 
## 1. Identity
 
| Field | Value |
|---|---|
| **Project Name** | **WorkSim** (official; used consistently in all documents, code, and UI). Former working names "InternSim" and "PROOF" are retired (ADR-001). |
| **Tagline** | AI-Powered Virtual Work Experience & Technical Assessment Platform |
| **Academic Year** | 2026 – 2027 (Graduation Project I & II) |
| **Institution** | College of Computing and Information Technology, Heliopolis Campus, AASTMT |
| **Supervisor** | Dr. Mostafa Abd ElAzim |
| **Team** | Moaz Wael · Shahd Osama · Youstina Mamdouh · Yassin Tamer · Ziad Ehab (all SE) |
 
---
 
## 2. Core Problem
 
The **"Experience Paradox"**: fresh graduates cannot get jobs without practical experience, but cannot gain experience because internships are scarce and do not scale. Resumes and static GitHub repos do not prove real ability.
 
## 3. Core Solution
 
A browser-based workplace simulation. The learner joins an AI-powered engineering squad, works through agile sprints on an in-house Kanban board, codes in a browser IDE, handles operational disruptions, and builds a verified public portfolio. Tier-2 in-person certification is optional (Could Have for Project I).
 
---
 
## 4. Document Register (current versions in the Project)
 
| Document | Location | Format | Version | Role |
|---|---|---|---|---|
| `WorkSim_SRS_v1.1.md` | root | Markdown | v1.1 rev. i | **Supreme source of truth.** Editable master copy of the SRS; all FRs/NFRs/SFs/UIs. rev. h (2026-11-22): §2.1.3 enrollment state diagram allows Onboarding → Withdrawn. rev. i (2026-12-19): §2.4 frontend row (ADR-034 libraries), screens SCR-17 Landing Page and SCR-18 System Pages. |
| `ARCHITECTURE.md` | root | Markdown | Live (ADR-001 – ADR-034) | Locked ADR log, SDLC simulation design, technical stack & sandbox. |
| `UI_FRONTEND_PLAN.md` | `claude/` | Markdown | v1.1, approved 2026-12-19 | UI & Interactive Frontend Phase: research summary, design system (Drafting Sheet; Paper / Blueprint night), screen blueprint S-01 – S-75 and M-01 – M-15, mock adapter architecture, Playwright strategy, 35-prompt roadmap, `UI_PROGRESS.md` specification. |
| `PROGRESS.md` | `claude/` | Markdown | Live | Scope tiering, deliverables checklist, change log. |
| `PROJECT_OVERVIEW.md` | `claude/` | Markdown | Live | This file: vision, team, document register. |
| `SDD_01_System_Architecture.md` | `claude/` | Markdown + Mermaid | rev. 3.3, locked | Week 7 Deliverable 1: high-level block diagram. rev. 3.3 (2026-11-21): datastore box and §2.8 read PostgreSQL 16 (team-approved drift fix). |
| `SDD_02_Master_Use_Case.md`, `SDD_02a_Master_Scenario.md` | `claude/` | Markdown + Mermaid | rev. 5, locked | Deliverable 2: master use case diagram and end-to-end master scenario. |
| `SDD_02b_Feature_Model.md` | `claude/` | Markdown + Mermaid (ELK) | v1, locked 2026-11-21 | FODA feature model: 13 SRS modules with MoSCoW mapping, XOR/OR groups, cross-tree constraints CT-1 – CT-11, modeling decisions MD-1 – MD-5. |
| `SDD_02c_Detailed_Use_Cases_Part1.md` | root | Markdown | Part 1 locked 2026-11-22 | Detailed Design: fully dressed specifications of UC-01 – UC-28 (Packages A – D); DN-1 – DN-12 confirmed, Q-1 applied as SRS rev. h. Parts 2 (UC-29 – UC-42) and 3 (UC-43 – UC-55) pending. |
| `SDD_03_Sequence_Diagrams.md` + `SDD_03a` – `SDD_03h` | `claude/` and root | Markdown + Mermaid | Locked (UML 2.5, re-locked 2026-11-21) | Deliverable 3: 28 Core sequence diagrams (index + 8 phase files). |
| `SDD_04a_Database_ERD.md` + `SDD_04a1` – `SDD_04a3` | `claude/` | Markdown + Mermaid | rev. 2, locked | Deliverable 4, Step 4A: 82-table ERD. |
| `SDD_04a_schema.sql` | root | SQL | rev. 2, locked | PostgreSQL 16 DDL generated from the ERD. |
| `SDD_04a_Dictionary_Part1` – `Part3.md` | `claude/` | Markdown | Locked | Data Dictionary: 82 tables, 642 columns. |
| `SDD_04_Class_Diagram.md` + `SDD_04b1`, `SDD_04b1a`, `SDD_04b2` – `SDD_04b7`, `SDD_04b9` | root and `claude/` | Markdown + Mermaid | Locked (amendments to I-85) | Deliverable 4, Step 4B: class diagram index and part files (CD-00 – CD-24, CD-28); 442 classes after I-83 `NotificationRouter`, I-84 `WorkspaceRouter.resolveConflict`, I-85 error codes (2026-11-22). |
| `SDD_04b8_Ports_Services_Exemplar.md` | root | Markdown + Mermaid | Locked | Step 4B final part: ports and adapters, services and lock order, persistence exemplar (CD-25 – CD-27). |
| `WorkSim_Master_Use_Case.drawio` | `claude/` | Draw.io | Superseded | Rejected Draw.io trial of Deliverable 2; kept for history. |
| `HANDOVER.md` | root | Markdown | Retired | Pointer only; content split into the three Memory Bank files (2026-11-11). |
| `SRS v1.1.pdf` | uploads | PDF | Team copy | Submission copy; must stay in sync with the `.md` master (the team regenerates it). |
| `Abstract v1.1.pdf` | uploads | PDF | v1.1 | ≈180 words; identical to SRS Appendix E. |
| `Project I Requirements Document.pdf` | uploads | PDF | – | College course guide (milestones, grading, SRS/SDD outline). |
| `college logo.webp` | uploads | Image | – | AASTMT logo (used on the Week 10 deck title slide). |
| `WorkSim_Week10_Milestone_Evaluation.pptx` | delivered in chat | PowerPoint | v1 (2026-11-21) | Week 10 oral discussion deck: 25 main + 5 backup slides with speaker notes; diagrams rendered from the locked Markdown (one-time image exception). Feature Model slide placement pending the team's instruction. |
 
Retired and removed from the Project: `SRS.pdf` (v1.0) and `Proposal.pdf` (original abstract, replaced by `Abstract v1.1.pdf`).
 
### 4.1 Precedence on conflict
1. `WorkSim_SRS_v1.1.md` → 2. `ARCHITECTURE.md` → 3. `PROJECT_OVERVIEW.md` → 4. `PROGRESS.md`.
 