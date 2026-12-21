# Diagrams

**Mermaid lives inside the SDD Markdown files** (`docs/spec/SDD_01` – `SDD_04*`); the team renders it from the `.md` files. This folder holds only non-Mermaid sources.

| File | What | Note |
|---|---|---|
| `WorkSim_Master_Use_Case.drawio` | Draw.io attempt of the master use case diagram | Kept for the record; the locked diagram is the Mermaid one in `docs/spec/SDD_02_Master_Use_Case.md` |

Rules (team decisions 2026-11-12 and 2026-11-20):
- No PNG or SVG renders of documentation diagrams are committed (the playbook's `png/` folder is not used). App assets (illustrations, glyphs, 3D posters) are not diagrams and live in `frontend/`.
- C4-style container boxes with name + technology / one-line responsibility; solid borders for internal parts, dashed for external services and the sandbox boundary; arrows caller → callee labelled "Action [Protocol · Port]"; traceability in a table below the diagram.
- Sequence diagrams follow UML 2.5 conventions D-8 – D-12 (`docs/spec/SDD_03_Sequence_Diagrams.md` §2.2); class diagrams follow C-1 – C-13 (`docs/spec/SDD_04_Class_Diagram.md`).
- Every diagram is validated with mermaid-cli 11 before it is locked.
- Diagrams change only in `docs/*` PRs, together with the ADR or decision that changes them.
