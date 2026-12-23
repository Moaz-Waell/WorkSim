# WorkSim — SDD §2.2b: Feature Model (FODA Feature Diagram)
 
> **Status:** Approved and locked 2026-11-21 · **Source:** `WorkSim_SRS_v1.1.md` rev. g (Modules 1–13, MoSCoW tiers) · **Related:** `SDD_02_Master_Use_Case.md`, `SDD_02a_Master_Scenario.md` · **Validated:** mermaid-cli 11.16.0 (ELK layout)
>
> Rendering note: the diagram uses Mermaid's ELK layout engine (`"layout": "elk"`), which needs Mermaid 11 or later (for example mermaid.live or mermaid-cli 11). A renderer without ELK falls back to the default layout and draws a cluttered diagram.
 
---
 
## 1. Feature Diagram
 
The root sits in the centre. The left wing holds M1, M2, M4, M5, M6 and M13; the right wing holds M3, M7, M8, M9, M10, M11 and M12. Each wing keeps its cross-tree constraints inside itself, so the tree stays readable on one 16:9 slide.
 
```mermaid
%%{init: {"layout": "elk", "elk": {"nodePlacementStrategy": "NETWORK_SIMPLEX", "considerModelOrder": "NODES_AND_EDGES", "forceNodeModelOrder": true}, "theme": "base", "themeVariables": {"fontFamily": "Arial, Helvetica, sans-serif", "fontSize": "14px", "edgeLabelBackground": "#ffffff", "lineColor": "#475569"}} }%%
flowchart LR
    ROOT["<b>WorkSim Platform</b>"]
 
    %% ================= LEFT WING (drawn right-to-left: child --- parent) =================
    %% M1 Account
    M1A["● Email / Password Auth<br/>FR-01–06"] --- M1
    M1B["● Role-Based Access<br/>FR-09"] --- M1
    M1C["● Profile & Data Rights<br/>FR-10, FR-11"] --- M1
    G1G["Google OIDC · S<br/>FR-07"] --- G1
    G1L["LinkedIn OIDC · C<br/>FR-08"] --- G1
    G1(("OR")) --- M1D
    M1D["○ Federated Sign-In"] --- M1
    M1["● M1 Account &<br/>Access Control"] --- ROOT
 
    %% M2 Enrollment
    M2A["● Simulation Catalog<br/>FR-12"] --- M2
    TF["Frontend Track<br/>TS + React"] --- X1
    TB["Backend Track<br/>Python + FastAPI"] --- X1
    X1(("XOR")) --- M2B
    M2B["● Enrollment & Track<br/>FR-13, FR-14"] --- M2
    M2C["● Genesis Stepper + Gate<br/>FR-16, FR-17"] --- M2
    M2D["● Shift Window<br/>FR-19"] --- M2
    M2E["○ Withdraw / Restart · S<br/>FR-15"] --- M2
    M2["● M2 Catalog, Enrollment<br/>& Onboarding"] --- ROOT
 
    %% M4 Workspace
    M4A["● Monaco IDE + Autosave<br/>FR-34, FR-37"] --- M4
    M4B["● Snapshot Versioning & main Sync<br/>FR-36, FR-42"] --- M4
    M4C["● Sandboxed Visible Tests<br/>FR-39–41"] --- M4
    PF["fe-node image"] --- X2
    PB["be-python image"] --- X2
    X2(("XOR")) --- M4D
    M4D["● Track Execution Profile<br/>FR-35"] --- M4
    M4E["○ Multi-Tab Write Safety · S<br/>FR-38"] --- M4
    M4["● M4 Workspace &<br/>Sandboxed Execution"] --- ROOT
 
    %% M5 PR / Review / QA
    M5A["● PR Submission<br/>FR-43"] --- M5
    M5B["● Deterministic Gate<br/>FR-44"] --- M5
    M5C["● Tech Lead Review · 3-round cap<br/>FR-45–47"] --- M5
    M5D["● Hidden-Suite QA & Merge<br/>FR-48, FR-49"] --- M5
    M5E["● Immutable PR Records<br/>FR-50"] --- M5
    M5["● M5 Pull Requests,<br/>Review & QA"] --- ROOT
 
    %% M6 Squad
    M6A["● Channels & Routing<br/>FR-51, FR-55"] --- M6
    PRF["Frontend Peer"] --- X3
    PRB["Backend Peer"] --- X3
    X3(("XOR")) --- M6B
    M6B["● AI Agent Roster<br/>FR-53, FR-54"] --- M6
    M6C["● Tool Enforcement & Redirect<br/>FR-57–59"] --- M6
    M6D["● Mentor Guardrail<br/>FR-60"] --- M6
    M6E["○ DMs · Streaming · Resync · S<br/>FR-52, FR-62, FR-63"] --- M6
    M6["● M6 Squad Chat &<br/>Agent Orchestration"] --- ROOT
 
    %% M13 Notifications
    M13A["● In-App Notification Center<br/>FR-105"] --- M13
    M13B["○ Email Notifications · S<br/>FR-106"] --- M13
    M13["● M13 Notifications"] --- ROOT
 
    %% ================= RIGHT WING (parent --- child) =================
    %% M3 Kanban
    ROOT --- M3["● M3 Kanban &<br/>Sprint Management"]
    M3 --- M3A["● 6-Column Board + Transitions<br/>FR-20–22"]
    M3 --- M3B["● Blocked Flag & Alt. Work<br/>FR-24, FR-25"]
    M3 --- M3C["● Peer Ticket Progression<br/>FR-26"]
    M3 --- M3D["● Sprint Completion Gate<br/>FR-29, FR-30"]
    M3 --- M3E["○ WIP · Standup · Burndown · Retro<br/>FR-23, FR-31–33 · S/C"]
 
    %% M7 Clock
    ROOT --- M7["● M7 Simulation Clock<br/>& Scheduling"]
    M7 --- M7A["● Business-Time Clock, No Fast-Forward<br/>FR-64, FR-67"]
    M7 --- M7B["● Shift Availability & Queue<br/>FR-65, FR-66"]
    M7 --- M7C["● Durable Job Table<br/>FR-68"]
    M7 --- M7D["● Auto-Pause<br/>FR-69"]
    M7 --- M7E["○ Planned Leave · C<br/>FR-70"]
 
    %% M8 Events
    ROOT --- M8["● M8 Operational<br/>Events Engine"]
    M8 --- M8A["● Triggering & Application<br/>FR-72–74"]
    M8 --- M8B["● Incident Ticket & Gate<br/>FR-75, FR-76"]
    M8 --- M8C["● Adaptability Capture<br/>FR-77"]
    M8 --- M8D["● Event Type Catalog<br/>FR-71"]
    M8D --- E1["● Outage · Dependency Delay<br/>· Scope Adjustment"]
    M8D --- E2["○ Extended Types · S"]
    E2 --- G2(("OR"))
    G2 --- E2A["Teammate Handoff"]
    G2 --- E2B["Breaking Schema Update"]
    G2 --- E2C["QA Bug Report"]
 
    %% M9 Quiz
    ROOT --- M9["● M9 Sprint<br/>Knowledge Checks"]
    M9 --- M9A["● Untimed MCQ + Feedback<br/>FR-78–80"]
    M9 --- M9B["● Score of Record & Retakes<br/>FR-81"]
 
    %% M10 Portfolio
    ROOT --- M10["● M10 Metrics &<br/>Public Portfolio"]
    M10 --- M10A["● Deterministic Metrics MT-1–6<br/>FR-82"]
    M10 --- M10B["● Public Portfolio & Visibility<br/>FR-83–86"]
    M10 --- M10C["○ Integrity · MT-7 · Paste Telemetry<br/>FR-87, FR-88 · S/C"]
 
    %% M11 Certification (Tier-2, Could)
    ROOT --- M11["○ M11 Center Certification<br/>Tier-2 · C"]
    M11 --- M11A["● Exam Booking & Access Code<br/>FR-89–91, FR-98"]
    M11 --- M11B["● Proctor Check & Secure Exam<br/>FR-92–95"]
    M11 --- M11C["● Ed25519 Certificate & Verify<br/>FR-96, FR-97"]
 
    %% M12 Admin
    ROOT --- M12["● M12 Administration<br/>& Content"]
    M12 --- M12A["● User Lifecycle & Audit Log<br/>FR-100, FR-103"]
    M12 --- M12B["● Versioned Content<br/>FR-101"]
    M12 --- M12C["● LLM Usage Quotas<br/>FR-104"]
    M12 --- M12D["○ Ops Dashboard · S<br/>FR-99"]
    M12 --- M12E["○ Center & Proctor Mgmt · C<br/>FR-102"]
 
    %% ================= CROSS-TREE CONSTRAINTS =================
    M5A -.->|«requires»| M4C
    M5C -.->|«requires»| M5B
    TF -.->|«requires»| PF
    TB -.->|«requires»| PB
    TF -.->|«excludes»| PRF
    TB -.->|«excludes»| PRB
    M11 -.->|«requires»| M3D
    M11 -.->|«requires»| M12E
    M3 -.->|«requires»| M9A
    M3 -.->|«requires»| M8B
    M10 -.->|«requires»| M8C
 
    %% ================= STYLES =================
    classDef root fill:#1e3a5f,color:#ffffff,stroke:#1e3a5f,stroke-width:2px
    classDef module fill:#dbeafe,stroke:#1e3a5f,stroke-width:2px,color:#0f172a
    classDef mand fill:#ffffff,stroke:#1e3a5f,stroke-width:1.5px,color:#0f172a
    classDef opt fill:#ffffff,stroke:#64748b,stroke-width:1.5px,stroke-dasharray:5 3,color:#334155
    classDef optmod fill:#f1f5f9,stroke:#64748b,stroke-width:2px,stroke-dasharray:5 3,color:#334155
    classDef alt fill:#fef3c7,stroke:#b45309,stroke-width:1.5px,color:#0f172a
    classDef grp fill:#b45309,stroke:#b45309,color:#ffffff,font-size:10px
 
    class ROOT root
    class M1,M2,M3,M4,M5,M6,M7,M8,M9,M10,M12,M13 module
    class M11 optmod
    class M1A,M1B,M1C,M2A,M2B,M2C,M2D,M3A,M3B,M3C,M3D,M4A,M4B,M4C,M4D,M5A,M5B,M5C,M5D,M5E,M6A,M6B,M6C,M6D,M7A,M7B,M7C,M7D,M8A,M8B,M8C,M8D,E1,M9A,M9B,M10A,M10B,M11A,M11B,M11C,M12A,M12B,M12C,M13A mand
    class M1D,M2E,M3E,M4E,M6E,M7E,E2,M10C,M12D,M12E,M13B opt
    class G1G,G1L,TF,TB,PF,PB,PRF,PRB,E2A,E2B,E2C alt
    class X1,X2,X3,G1,G2 grp
 
    linkStyle 84,85,86,87,90,91,92,93,94 stroke:#1d4ed8,stroke-width:1.6px,stroke-dasharray:6 4,color:#1d4ed8
    linkStyle 88,89 stroke:#b91c1c,stroke-width:1.6px,stroke-dasharray:6 4,color:#b91c1c
```
 
---
 
## 2. FODA Notation Legend
 
| Notation | Meaning | MoSCoW mapping |
|---|---|---|
| **Dark root box** | The system concept: WorkSim Platform | — |
| **● solid border** (light-blue fill = functional module) | **Mandatory feature:** present whenever its parent is present | Must Have [M] |
| **○ dashed border** | **Optional feature:** may be left out of a configuration | Should [S] or Could [C], tagged `· S` / `· C` in the box |
| **XOR** (orange circle) with amber children | **Alternative group:** exactly one child is selected | Learner track, execution image, complementary peer |
| **OR** (orange circle) with amber children | **Or group:** at least one child is selected | Federated sign-in providers, extended event types |
| **Blue dashed arrow «requires»** | Cross-tree constraint: selecting the source forces selection of the target | — |
| **Red dashed arrow «excludes»** | Cross-tree constraint: source and target can never be selected together | — |
| `FR-xx` in a box | SRS v1.1 requirements realized by the feature | — |
 
Members of an XOR or OR group carry no ● / ○ marker of their own: the group decides how many of them are selected.
 
---
 
## 3. Cross-Tree Constraints
 
| # | Source feature | Type | Target feature | SRS traceability |
|---|---|---|---|---|
| CT-1 | PR Submission (M5) | «requires» | Sandboxed Visible Tests (M4) | FR-43: a PR may be submitted only if the latest visible run on the current working-copy state passed; FR-39 |
| CT-2 | Tech Lead Review (M5) | «requires» | Deterministic Gate (M5) | FR-44: the Tech Lead cannot approve when the gate fails; FR-47(e), (f) |
| CT-3 | Frontend Track (M2) | «requires» | fe-node image (M4) | FR-35: fixed Frontend profile (TypeScript + React, Vitest, ESLint); §2.4, DEP-2 |
| CT-4 | Backend Track (M2) | «requires» | be-python image (M4) | FR-35: fixed Backend profile (Python 3.11 + FastAPI, pytest, ruff); §2.4, DEP-2 |
| CT-5 | Frontend Track (M2) | «excludes» | Frontend Peer (M6) | FR-13, §2.1.2: the peer developer always covers the track the learner did not choose |
| CT-6 | Backend Track (M2) | «excludes» | Backend Peer (M6) | FR-13, §2.1.2 (same rule) |
| CT-7 | M11 Center Certification | «requires» | Sprint Completion Gate (M3) | FR-90: booking needs a Completed enrollment; FR-30: completing the final sprint marks the enrollment Completed |
| CT-8 | M11 Center Certification | «requires» | Center & Proctor Mgmt (M12) | FR-89 lists authorized centers and slots; FR-102 creates and maintains them |
| CT-9 | M3 Kanban & Sprint Management | «requires» | Untimed MCQ + Feedback (M9) | FR-30(c): Sprint N closes only after its knowledge check is submitted; FR-78 |
| CT-10 | M3 Kanban & Sprint Management | «requires» | Incident Ticket & Gate (M8) | FR-30(b), FR-76: every Incident ticket must reach Done before the sprint closes |
| CT-11 | M10 Metrics & Public Portfolio | «requires» | Adaptability Capture (M8) | Appendix B MT-5 is computed from the FR-77 event data |
 
---
 
## 4. Walkthrough & Modeling Decisions
 
### 4.1 Walkthrough
 
- **Root and modules.** WorkSim Platform decomposes into the 13 functional modules of SRS §3.1. Twelve are mandatory. **M11 Center Certification** is optional because all of Tier-2 is Could Have (FR-89 – FR-98).
- **Configuration points.** The learner chooses one track (XOR, FR-14: it cannot change later). The track then fixes the sandbox image (CT-3, CT-4) and rules out the same-track peer (CT-5, CT-6), so the remaining peer XOR resolves to the complementary track.
- **Delivery pipeline.** M4 and M5 form the code path: working copy, visible tests, PR submission (CT-1), deterministic gate, Tech Lead review (CT-2), hidden-suite QA and merge.
- **Sprint closure.** M3's Sprint Completion Gate ties together M9 (knowledge check, CT-9) and M8 (incident resolution, CT-10). The Completed status it produces is what M11 needs before an exam can be booked (CT-7).
- **Optional tiers.** Should and Could features appear as ○ leaves with their tier tag. Examples: federated sign-in (OR group: Google [S], LinkedIn [C]), WIP limit and agile ceremonies, DMs and streaming, planned leave, extended event types (OR group of the three Should types in FR-71), integrity markers and paste telemetry, the ops dashboard and email notifications.
 
### 4.2 Modeling decisions (team-approved 2026-11-21)
 
| # | Decision | Rationale |
|---|---|---|
| MD-1 | **Root-centred layout, 6 / 7 module split, ELK layout engine.** Left wing: M1, M2, M4, M5, M6, M13. Right wing: M3, M7, M8, M9, M10, M11, M12. | A one-sided tree of 13 modules is either very wide or very tall. Splitting it gives a roughly 4:3 diagram that fits a 16:9 slide, and keeps every cross-tree constraint inside one wing so the layout engine does not tangle the tree. |
| MD-2 | **CT-9 and CT-10 start at the M3 module, not at the Sprint Completion Gate leaf.** | Anchoring them on the leaf pulled leaves out of their columns in the layout. The meaning is unchanged because the gate (FR-30) belongs to M3. |
| MD-3 | **M11 is an optional parent with mandatory children.** | In FODA, "mandatory" means "required whenever the parent is selected". If Tier-2 is built, booking, proctoring and signed certificates must all be present. |
| MD-4 | **The only «excludes» constraints are track vs. same-track peer (CT-5, CT-6).** | These are the only exclusions in the SRS between features in different subtrees. All other mutual exclusions are already expressed as XOR groups (track, execution image). |
| MD-5 | **Related optional FRs are grouped into single ○ nodes** (M3: FR-23, FR-31 – 33; M6: FR-52, FR-62, FR-63; M10: FR-87, FR-88, MT-7). The three Must event types of FR-71 form one ● node; the three Should types form an OR group. | Keeps the diagram at module-level granularity (85 nodes, including group markers, instead of 106 separate FR codes) so it stays readable on one slide. Every FR is still traceable through the codes in the boxes. |
 