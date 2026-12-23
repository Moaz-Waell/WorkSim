# docs/spec — WorkSim specification set

> **Protected** (`.github/protected-paths.txt`). Changes only through a `docs/*` PR built from the Architect's files in the Claude Project ("WorkSim").
> **Originals:** every file here is a copy of the Claude Project version, **except `UI_FRONTEND_PLAN.md`**, whose repository copy is the original (Moaz uploads it to the Project at each UI phase close).
> **Readers:** frontend unit tests compare enums, error codes, routes, schema tables and Appendix A with these files; the backend contract tests will do the same. `frontend/tests/support/files.ts` reads `docs/`, `DESIGN.md` and `PRODUCT.md` from the **repository root** and everything else from `frontend/` (H-01a).
> Project documents that are not specifications (`PROJECT_OVERVIEW.md`, `ARCHITECTURE.md`, `PROGRESS.md`) live in `docs/project/`.

## Authority

`WorkSim_SRS_v1.1.md` (rev. i) > `docs/project/ARCHITECTURE.md` (ADR-001 – ADR-034) > the SDD files > `UI_FRONTEND_PLAN.md`. Any SRS change comes with a Document Diff (location / old / new / rationale) so the team can sync the Word and PDF copies.

## Files (35)

| Group | File | Content | Status |
|---|---|---|---|
| Requirements | `WorkSim_SRS_v1.1.md` | 106 FRs, 29 NFRs, SF-01 – SF-11, UI-01 – UI-69, SCR-01 – SCR-18, Appendices A – E | rev. i |
| UI plan | `UI_FRONTEND_PLAN.md` | Design system, screen blueprint, frontend architecture, 35-task roadmap, `UI_PROGRESS.md` spec | v1.1 + repo edits (original here) |
| SDD §1 | `SDD_01_System_Architecture.md` | Block diagram (C4 container level) | rev. 3.3, locked |
| SDD §2 | `SDD_02_Master_Use_Case.md` · `SDD_02a_Master_Scenario.md` · `SDD_02b_Feature_Model.md` · `SDD_02c_Detailed_Use_Cases_Part1.md` | Master use case, narrative scenario, FODA feature model, fully dressed UC-01 – UC-28 | locked |
| SDD §3 | `SDD_03_Sequence_Diagrams.md` (index) · `SDD_03a_Phase0_Foundations.md` · `SDD_03b_Phase1-2_Identity_Enrollment.md` · `SDD_03c_Phase3-4_Board_Workspace.md` · `SDD_03d_Phase5_PR_Review_QA.md` · `SDD_03e_Phase6_Squad_Chat.md` · `SDD_03f_Phase7_Clock_Events.md` · `SDD_03g_Phase8_Sprint_Closure.md` · `SDD_03h_Phase9_Portfolio.md` | 28 Core sequence diagrams, UML 2.5 (D-8 – D-12) | locked |
| SDD §4 classes | `SDD_04_Class_Diagram.md` (index) · `SDD_04b1_Conceptual.md` · `SDD_04b1a_Enumerations_Core_Types.md` · `SDD_04b2_Spec_Scheduling_Identity_Content.md` · `SDD_04b3_Spec_Enrollment_Kanban.md` · `SDD_04b4_Spec_Workspace_Sandbox_Review.md` · `SDD_04b5_Spec_Chat_Events.md` · `SDD_04b6_Spec_Quiz_Portfolio.md` · `SDD_04b7_Spec_Notify_Admin_Cert.md` · `SDD_04b8_Ports_Services_Exemplar.md` · `SDD_04b9_Spec_API_Layer.md` | 444 classes; CD-03 enumerations; CD-28 API layer, route catalogue and error mapping (amendments I-57 – I-93) | locked |
| SDD §4 data | `SDD_04a_Database_ERD.md` (index) · `SDD_04a1_ERD_Identity_Content_Enrollment_Kanban.md` · `SDD_04a2_ERD_Workspace_Review_Chat_Scheduling.md` · `SDD_04a3_ERD_Quiz_Metrics_Admin_Certification.md` · `SDD_04a_schema.sql` · `SDD_04a_Dictionary_Part1.md` · `SDD_04a_Dictionary_Part2.md` · `SDD_04a_Dictionary_Part3.md` | 82 tables, PostgreSQL 16 DDL, data dictionary (642 columns) | locked |

CD-28 amendment **Batch A** (I-86 – I-93, G-UI-5 gaps 1 – 7 and 24) was confirmed on 2026-12-21 and is merged here (task S0b, DI-17); `SDD_04b9a_CD28_BatchA_Draft.md` is the record of the batch and holds its DTO fields (§4).
