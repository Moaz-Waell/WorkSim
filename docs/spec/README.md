# docs/spec

Copies of the approved WorkSim specification files. They are read-only inputs for the frontend: change the originals, then copy the new version here.

Exception: UI_FRONTEND_PLAN.md — the repo copy is the original. Edit it here; Moaz uploads it to the Project at each phase end.

**Authority order on any conflict:** `WorkSim_SRS_v1.1.md` > `ARCHITECTURE.md` (ADR-034) > `UI_FRONTEND_PLAN.md`.

| File | Content | Used for |
|---|---|---|
| `WorkSim_SRS_v1.1.md` | Software requirements, v1.1 rev. i | Requirements FR-, NFR-, SF-, UI-, SCR-; Appendices A and B |
| `ARCHITECTURE.md` | Architecture decision log, ADR-001 to ADR-034 | ADR-034: frontend stack and swappable API adapter layer |
| `UI_FRONTEND_PLAN.md` | UI phase master plan, v1.1 (approved) | Design system, screen blueprints, roadmap, tracker format |
| `SDD_04b9_Spec_API_Layer.md` | CD-28: API layer and routers | Ports, DTOs, route catalogue, `ErrorMapper` codes |
| `SDD_04a_schema.sql` | Database schema (PostgreSQL) | Names, types and nullability of DTO fields and mock tables |
| `SDD_04b1a_Enumerations_Core_Types.md` | CD-03: domain enumerations and core types | String unions in `src/lib/api/contracts` |
| `SDD_02c_Detailed_Use_Cases_Part1.md` | Detailed use cases, part 1 | Flows and exceptions of UC-01 to UC-23, such as peer tickets (UC-20) |
| `SDD_03a_Phase0_Foundations.md` | Sequence diagrams, Phase 0 | WebSocket frames (SEQ-05), gap G-UI-3 |
| `SDD_03c_Phase3-4_Board_Workspace.md` | Sequence diagrams, Phases 3 and 4 | Board and workspace behaviour, SEQ-19 (peer tickets) |
| `SDD_03e_Phase6_Squad_Chat.md` | Sequence diagrams, Phase 6 | Squad chat behaviour and frames, gap G-UI-3 |

All seven files the plan calls for (§4.1) are present, and SDD_04a, SDD_02c (part 1) and SDD_03c besides. Plan §4.1 and §6.1 still mention SRS "rev. h"; the file here is rev. i, which is the approved baseline.
