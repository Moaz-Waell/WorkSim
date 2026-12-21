# WorkSim — SDD §2: Master Use Case Diagram

> **Milestone:** Week 7 — Preliminary Design · **Deliverable 2 of 4** · **Status:** ✅ **Approved and locked** (rev. 5, 2026-11-15: team-approved code — black long-dashed «include»/«extend» arrows, stick-figure actors at 40 × 220 px; model unchanged since rev. 1)
> **Baseline:** `WorkSim_SRS_v1.1.md` (rev. c) · `ARCHITECTURE.md` (ADR-001 – ADR-022) · `SDD_01_System_Architecture.md` (rev. 3)
> **Validation:** approved code parsed and rendered with Mermaid 11 (`mmdc`), 2026-11-15.

## 1. Modeling Decisions

| #   | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                   | Basis                                             |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| M-1 | **One diagram, one system boundary**, partitioned into 10 functional packages (A – J) that follow the SRS module breakdown.                                                                                                                                                                                                                                                                                                                | User request; SRS §3.1 Modules 1 – 13             |
| M-2 | **Four human primary actors:** Learner, Administrator, Center Proctor (Could), Recruiter (public, no account).                                                                                                                                                                                                                                                                                                                             | SRS §2.2                                          |
| M-3 | **Scheduler** («timer») is the primary actor of every system-initiated use case (peer progression, review start, QA run, queued-reply release, deadline nudges, auto-pause, event injection, sprint start). It stands for the simulation clock and durable job table. This is the standard UML treatment of time-triggered behaviour.                                                                                                      | FR-64, FR-68; ADR-012, ADR-021                    |
| M-4 | **The AI Squad is modeled as «system» secondary actors** on the right-hand side, split into shift-bound and 24/7 groups. They are the roles the system uses to _carry out_ a use case, never the initiators. SRS §2.2 is unchanged: agents are not user classes, and they hold no privileges outside their tool allow-lists.                                                                                                               | SRS §2.1.2, FR-53, FR-58, FR-65; ADR-010, ADR-017 |
| M-5 | **External secondary actors:** Email Service (SMTP) and Identity Provider (Google / LinkedIn OIDC). The LLM providers and the Docker sandbox are not actors: the LLM sits behind the AI Squad actors, and the sandbox is an internal component (SDD_01).                                                                                                                                                                                   | SI-07, SI-08; SDD_01 §2.7                         |
| M-6 | **«include»** is used only when the base use case _always_ performs the included behaviour **and** the behaviour is either reused by more than one base or is a mandatory, separately specified step. **«extend»** is used only when the extension is optional or conditional and has a named extension point. No include/extend is used for plain sequencing (e.g., Submit PR → Review PR are separate use cases with separate triggers). | UML 2.5.1 §18.1                                   |
| M-7 | Extension use cases and included use cases carry **no direct actor association**; they inherit the actors of their base.                                                                                                                                                                                                                                                                                                                   | UML 2.5.1 convention                              |
| M-8 | Granularity = one user goal per use case. Purely internal steps (context injection, output validation, metric computation) are not use cases; they are traced as cross-cutting requirements in §6.                                                                                                                                                                                                                                         | Cockburn "user-goal level"                        |

## 2. Master Use Case Diagram

```mermaid
flowchart LR
    %% ===================== PRIMARY ACTORS (left) =====================
    LEARNER["<img src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSc0MCcgaGVpZ2h0PSc3Nicgdmlld0JveD0nMCAwIDQwIDc2Jz48ZyBmaWxsPSdub25lJyBzdHJva2U9JyMxNTY1QzAnIHN0cm9rZS13aWR0aD0nMi4yJyBzdHJva2UtbGluZWNhcD0ncm91bmQnPjxjaXJjbGUgY3g9JzIwJyBjeT0nMTEnIHI9JzknIGZpbGw9J3doaXRlJy8+PGxpbmUgeDE9JzIwJyB5MT0nMjAnIHgyPScyMCcgeTI9JzQ4Jy8+PGxpbmUgeDE9JzQnIHkxPSczMCcgeDI9JzM2JyB5Mj0nMzAnLz48bGluZSB4MT0nMjAnIHkxPSc0OCcgeDI9JzYnIHkyPSc3MicvPjxsaW5lIHgxPScyMCcgeTE9JzQ4JyB4Mj0nMzQnIHkyPSc3MicvPjwvZz48L3N2Zz4=' width='40' height='220'/><br/>Learner"]
    ADMIN["<img src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSc0MCcgaGVpZ2h0PSc3Nicgdmlld0JveD0nMCAwIDQwIDc2Jz48ZyBmaWxsPSdub25lJyBzdHJva2U9JyMxNTY1QzAnIHN0cm9rZS13aWR0aD0nMi4yJyBzdHJva2UtbGluZWNhcD0ncm91bmQnPjxjaXJjbGUgY3g9JzIwJyBjeT0nMTEnIHI9JzknIGZpbGw9J3doaXRlJy8+PGxpbmUgeDE9JzIwJyB5MT0nMjAnIHgyPScyMCcgeTI9JzQ4Jy8+PGxpbmUgeDE9JzQnIHkxPSczMCcgeDI9JzM2JyB5Mj0nMzAnLz48bGluZSB4MT0nMjAnIHkxPSc0OCcgeDI9JzYnIHkyPSc3MicvPjxsaW5lIHgxPScyMCcgeTE9JzQ4JyB4Mj0nMzQnIHkyPSc3MicvPjwvZz48L3N2Zz4=' width='40' height='220'/><br/>Administrator"]
    PROCTOR["<img src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSc0MCcgaGVpZ2h0PSc3Nicgdmlld0JveD0nMCAwIDQwIDc2Jz48ZyBmaWxsPSdub25lJyBzdHJva2U9JyMxNTY1QzAnIHN0cm9rZS13aWR0aD0nMi4yJyBzdHJva2UtbGluZWNhcD0ncm91bmQnPjxjaXJjbGUgY3g9JzIwJyBjeT0nMTEnIHI9JzknIGZpbGw9J3doaXRlJy8+PGxpbmUgeDE9JzIwJyB5MT0nMjAnIHgyPScyMCcgeTI9JzQ4Jy8+PGxpbmUgeDE9JzQnIHkxPSczMCcgeDI9JzM2JyB5Mj0nMzAnLz48bGluZSB4MT0nMjAnIHkxPSc0OCcgeDI9JzYnIHkyPSc3MicvPjxsaW5lIHgxPScyMCcgeTE9JzQ4JyB4Mj0nMzQnIHkyPSc3MicvPjwvZz48L3N2Zz4=' width='40' height='220'/><br/>Center Proctor"]
    RECRUITER["<img src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSc0MCcgaGVpZ2h0PSc3Nicgdmlld0JveD0nMCAwIDQwIDc2Jz48ZyBmaWxsPSdub25lJyBzdHJva2U9JyMxNTY1QzAnIHN0cm9rZS13aWR0aD0nMi4yJyBzdHJva2UtbGluZWNhcD0ncm91bmQnPjxjaXJjbGUgY3g9JzIwJyBjeT0nMTEnIHI9JzknIGZpbGw9J3doaXRlJy8+PGxpbmUgeDE9JzIwJyB5MT0nMjAnIHgyPScyMCcgeTI9JzQ4Jy8+PGxpbmUgeDE9JzQnIHkxPSczMCcgeDI9JzM2JyB5Mj0nMzAnLz48bGluZSB4MT0nMjAnIHkxPSc0OCcgeDI9JzYnIHkyPSc3MicvPjxsaW5lIHgxPScyMCcgeTE9JzQ4JyB4Mj0nMzQnIHkyPSc3MicvPjwvZz48L3N2Zz4=' width='40' height='220'/><br/>Recruiter<br/>Public visitor"]
    SCHED["<img src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSc0MCcgaGVpZ2h0PSc3Nicgdmlld0JveD0nMCAwIDQwIDc2Jz48ZyBmaWxsPSdub25lJyBzdHJva2U9JyMxNTY1QzAnIHN0cm9rZS13aWR0aD0nMi4yJyBzdHJva2UtbGluZWNhcD0ncm91bmQnPjxjaXJjbGUgY3g9JzIwJyBjeT0nMTEnIHI9JzknIGZpbGw9J3doaXRlJy8+PGxpbmUgeDE9JzIwJyB5MT0nMjAnIHgyPScyMCcgeTI9JzQ4Jy8+PGxpbmUgeDE9JzQnIHkxPSczMCcgeDI9JzM2JyB5Mj0nMzAnLz48bGluZSB4MT0nMjAnIHkxPSc0OCcgeDI9JzYnIHkyPSc3MicvPjxsaW5lIHgxPScyMCcgeTE9JzQ4JyB4Mj0nMzQnIHkyPSc3MicvPjwvZz48L3N2Zz4=' width='40' height='220'/><br/>«timer» Scheduler<br/>Simulation clock & job table"]

    %% ===================== SYSTEM BOUNDARY =====================
    subgraph SYS["WorkSim Platform · system boundary"]
        direction TB

        subgraph PA["A · Account & Access"]
            direction TB
            UC01(["UC-01 Register & Verify Account"])
            UC02(["UC-02 Log In / Log Out"])
            UC03(["UC-03 Sign In with Identity Provider"])
            UC04(["UC-04 Reset Password"])
            UC05(["UC-05 Manage Profile"])
            UC06(["UC-06 Configure Shift Window"])
            UC07(["UC-07 Export or Delete Personal Data"])
            UC08(["UC-08 View Notifications"])
        end

        subgraph PB["B · Enrollment & Onboarding"]
            direction TB
            UC09(["UC-09 Browse Simulation Catalog"])
            UC10(["UC-10 Enroll in Simulation Track"])
            UC11(["UC-11 Complete Project Genesis Onboarding"])
            UC12(["UC-12 View Project Docs"])
            UC13(["UC-13 Withdraw from Enrollment"])
        end

        subgraph PC["C · Sprint & Kanban"]
            direction TB
            UC14(["UC-14 View Board & Sprint Progress"])
            UC15(["UC-15 Pull or Return Ticket"])
            UC16(["UC-16 Flag Ticket as Blocked"])
            UC17(["UC-17 Assign Alternative Work"])
            UC18(["UC-18 Submit Daily Standup"])
            UC19(["UC-19 Plan Sprint"])
            UC20(["UC-20 Progress Peer Tickets"])
            UC21(["UC-21 Enforce Soft Deadlines"])
            UC22(["UC-22 Take Sprint Knowledge Check"])
            UC23(["UC-23 Close Sprint"])
            UC24(["UC-24 Post Sprint Summary"])
        end

        subgraph PD["D · Code Workspace"]
            direction TB
            UC25(["UC-25 Edit Code"])
            UC26(["UC-26 Run Visible Tests"])
            UC27(["UC-27 Update Working Copy from main"])
            UC28(["UC-28 Resolve File Conflicts"])
        end

        subgraph PE["E · Pull Request, Review & QA"]
            direction TB
            UC29(["UC-29 Submit Pull Request"])
            UC30(["UC-30 Run Deterministic Review Gate"])
            UC31(["UC-31 Review Pull Request"])
            UC32(["UC-32 Address Review Comments"])
            UC33(["UC-33 Verify in QA & Merge to main"])
            UC34(["UC-34 File Bug Ticket"])
            UC35(["UC-35 Re-validate Open PRs"])
        end

        subgraph PF["F · Squad Collaboration"]
            direction TB
            UC36(["UC-36 Chat with AI Squad"])
            UC37(["UC-37 Ask Mentor for a Hint"])
            UC38(["UC-38 Release Queued Messages"])
        end

        subgraph PG["G · Simulation Clock & Events"]
            direction TB
            UC39(["UC-39 Auto-Pause Inactive Enrollment"])
            UC40(["UC-40 Resume Paused Enrollment"])
            UC41(["UC-41 Declare Planned Leave"])
            UC42(["UC-42 Inject Operational Event"])
        end

        subgraph PH["H · Portfolio"]
            direction TB
            UC43(["UC-43 Manage Portfolio Visibility"])
            UC44(["UC-44 View Public Portfolio"])
        end

        subgraph PI["I · Certification (Tier-2)"]
            direction TB
            UC45(["UC-45 Book Center Exam"])
            UC46(["UC-46 Conduct Proctored Exam"])
            UC47(["UC-47 Validate Exam Code & Identity"])
            UC48(["UC-48 Issue Signed Certificate"])
            UC49(["UC-49 Verify Certificate"])
        end

        subgraph PJ["J · Administration"]
            direction TB
            UC50(["UC-50 Manage User Accounts"])
            UC51(["UC-51 Publish Simulation Content Version"])
            UC52(["UC-52 Manage LLM Quotas"])
            UC53(["UC-53 Monitor Platform & Audit Log"])
            UC54(["UC-54 Manage Centers & Proctors"])
            UC55(["UC-55 Revoke Certificate"])
        end
    end

    %% ===================== SECONDARY ACTORS (right) =====================
    subgraph SQUAD["AI Squad · «system» secondary actors"]
        direction TB
        subgraph SHIFT["Shift-bound agents"]
            direction TB
            PM["<img src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSc0MCcgaGVpZ2h0PSc3Nicgdmlld0JveD0nMCAwIDQwIDc2Jz48ZyBmaWxsPSdub25lJyBzdHJva2U9JyM1RTM1QjEnIHN0cm9rZS13aWR0aD0nMi4yJyBzdHJva2UtbGluZWNhcD0ncm91bmQnPjxjaXJjbGUgY3g9JzIwJyBjeT0nMTEnIHI9JzknIGZpbGw9J3doaXRlJy8+PGxpbmUgeDE9JzIwJyB5MT0nMjAnIHgyPScyMCcgeTI9JzQ4Jy8+PGxpbmUgeDE9JzQnIHkxPSczMCcgeDI9JzM2JyB5Mj0nMzAnLz48bGluZSB4MT0nMjAnIHkxPSc0OCcgeDI9JzYnIHkyPSc3MicvPjxsaW5lIHgxPScyMCcgeTE9JzQ4JyB4Mj0nMzQnIHkyPSc3MicvPjwvZz48L3N2Zz4=' width='40' height='220'/><br/>Project Manager"]
            PO["<img src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSc0MCcgaGVpZ2h0PSc3Nicgdmlld0JveD0nMCAwIDQwIDc2Jz48ZyBmaWxsPSdub25lJyBzdHJva2U9JyM1RTM1QjEnIHN0cm9rZS13aWR0aD0nMi4yJyBzdHJva2UtbGluZWNhcD0ncm91bmQnPjxjaXJjbGUgY3g9JzIwJyBjeT0nMTEnIHI9JzknIGZpbGw9J3doaXRlJy8+PGxpbmUgeDE9JzIwJyB5MT0nMjAnIHgyPScyMCcgeTI9JzQ4Jy8+PGxpbmUgeDE9JzQnIHkxPSczMCcgeDI9JzM2JyB5Mj0nMzAnLz48bGluZSB4MT0nMjAnIHkxPSc0OCcgeDI9JzYnIHkyPSc3MicvPjxsaW5lIHgxPScyMCcgeTE9JzQ4JyB4Mj0nMzQnIHkyPSc3MicvPjwvZz48L3N2Zz4=' width='40' height='220'/><br/>Product Owner"]
            SM["<img src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSc0MCcgaGVpZ2h0PSc3Nicgdmlld0JveD0nMCAwIDQwIDc2Jz48ZyBmaWxsPSdub25lJyBzdHJva2U9JyM1RTM1QjEnIHN0cm9rZS13aWR0aD0nMi4yJyBzdHJva2UtbGluZWNhcD0ncm91bmQnPjxjaXJjbGUgY3g9JzIwJyBjeT0nMTEnIHI9JzknIGZpbGw9J3doaXRlJy8+PGxpbmUgeDE9JzIwJyB5MT0nMjAnIHgyPScyMCcgeTI9JzQ4Jy8+PGxpbmUgeDE9JzQnIHkxPSczMCcgeDI9JzM2JyB5Mj0nMzAnLz48bGluZSB4MT0nMjAnIHkxPSc0OCcgeDI9JzYnIHkyPSc3MicvPjxsaW5lIHgxPScyMCcgeTE9JzQ4JyB4Mj0nMzQnIHkyPSc3MicvPjwvZz48L3N2Zz4=' width='40' height='220'/><br/>Scrum Master"]
            TL["<img src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSc0MCcgaGVpZ2h0PSc3Nicgdmlld0JveD0nMCAwIDQwIDc2Jz48ZyBmaWxsPSdub25lJyBzdHJva2U9JyM1RTM1QjEnIHN0cm9rZS13aWR0aD0nMi4yJyBzdHJva2UtbGluZWNhcD0ncm91bmQnPjxjaXJjbGUgY3g9JzIwJyBjeT0nMTEnIHI9JzknIGZpbGw9J3doaXRlJy8+PGxpbmUgeDE9JzIwJyB5MT0nMjAnIHgyPScyMCcgeTI9JzQ4Jy8+PGxpbmUgeDE9JzQnIHkxPSczMCcgeDI9JzM2JyB5Mj0nMzAnLz48bGluZSB4MT0nMjAnIHkxPSc0OCcgeDI9JzYnIHkyPSc3MicvPjxsaW5lIHgxPScyMCcgeTE9JzQ4JyB4Mj0nMzQnIHkyPSc3MicvPjwvZz48L3N2Zz4=' width='40' height='220'/><br/>Senior Tech Lead"]
            PEER["<img src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSc0MCcgaGVpZ2h0PSc3Nicgdmlld0JveD0nMCAwIDQwIDc2Jz48ZyBmaWxsPSdub25lJyBzdHJva2U9JyM1RTM1QjEnIHN0cm9rZS13aWR0aD0nMi4yJyBzdHJva2UtbGluZWNhcD0ncm91bmQnPjxjaXJjbGUgY3g9JzIwJyBjeT0nMTEnIHI9JzknIGZpbGw9J3doaXRlJy8+PGxpbmUgeDE9JzIwJyB5MT0nMjAnIHgyPScyMCcgeTI9JzQ4Jy8+PGxpbmUgeDE9JzQnIHkxPSczMCcgeDI9JzM2JyB5Mj0nMzAnLz48bGluZSB4MT0nMjAnIHkxPSc0OCcgeDI9JzYnIHkyPSc3MicvPjxsaW5lIHgxPScyMCcgeTE9JzQ4JyB4Mj0nMzQnIHkyPSc3MicvPjwvZz48L3N2Zz4=' width='40' height='220'/><br/>Peer Developer"]
        end
        subgraph ALWAYS["24/7 agents"]
            direction TB
            QA["<img src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSc0MCcgaGVpZ2h0PSc3Nicgdmlld0JveD0nMCAwIDQwIDc2Jz48ZyBmaWxsPSdub25lJyBzdHJva2U9JyM1RTM1QjEnIHN0cm9rZS13aWR0aD0nMi4yJyBzdHJva2UtbGluZWNhcD0ncm91bmQnPjxjaXJjbGUgY3g9JzIwJyBjeT0nMTEnIHI9JzknIGZpbGw9J3doaXRlJy8+PGxpbmUgeDE9JzIwJyB5MT0nMjAnIHgyPScyMCcgeTI9JzQ4Jy8+PGxpbmUgeDE9JzQnIHkxPSczMCcgeDI9JzM2JyB5Mj0nMzAnLz48bGluZSB4MT0nMjAnIHkxPSc0OCcgeDI9JzYnIHkyPSc3MicvPjxsaW5lIHgxPScyMCcgeTE9JzQ4JyB4Mj0nMzQnIHkyPSc3MicvPjwvZz48L3N2Zz4=' width='40' height='220'/><br/>QA Automation"]
            MENTOR["<img src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSc0MCcgaGVpZ2h0PSc3Nicgdmlld0JveD0nMCAwIDQwIDc2Jz48ZyBmaWxsPSdub25lJyBzdHJva2U9JyM1RTM1QjEnIHN0cm9rZS13aWR0aD0nMi4yJyBzdHJva2UtbGluZWNhcD0ncm91bmQnPjxjaXJjbGUgY3g9JzIwJyBjeT0nMTEnIHI9JzknIGZpbGw9J3doaXRlJy8+PGxpbmUgeDE9JzIwJyB5MT0nMjAnIHgyPScyMCcgeTI9JzQ4Jy8+PGxpbmUgeDE9JzQnIHkxPSczMCcgeDI9JzM2JyB5Mj0nMzAnLz48bGluZSB4MT0nMjAnIHkxPSc0OCcgeDI9JzYnIHkyPSc3MicvPjxsaW5lIHgxPScyMCcgeTE9JzQ4JyB4Mj0nMzQnIHkyPSc3MicvPjwvZz48L3N2Zz4=' width='40' height='220'/><br/>Technical Mentor"]
        end
    end

    subgraph EXT["External Systems · secondary actors"]
        direction TB
        EMAIL["<img src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSc0MCcgaGVpZ2h0PSc3Nicgdmlld0JveD0nMCAwIDQwIDc2Jz48ZyBmaWxsPSdub25lJyBzdHJva2U9JyM2MTYxNjEnIHN0cm9rZS13aWR0aD0nMi4yJyBzdHJva2UtbGluZWNhcD0ncm91bmQnPjxjaXJjbGUgY3g9JzIwJyBjeT0nMTEnIHI9JzknIGZpbGw9J3doaXRlJy8+PGxpbmUgeDE9JzIwJyB5MT0nMjAnIHgyPScyMCcgeTI9JzQ4Jy8+PGxpbmUgeDE9JzQnIHkxPSczMCcgeDI9JzM2JyB5Mj0nMzAnLz48bGluZSB4MT0nMjAnIHkxPSc0OCcgeDI9JzYnIHkyPSc3MicvPjxsaW5lIHgxPScyMCcgeTE9JzQ4JyB4Mj0nMzQnIHkyPSc3MicvPjwvZz48L3N2Zz4=' width='40' height='220'/><br/>Email Service<br/>SMTP"]
        IDP["<img src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSc0MCcgaGVpZ2h0PSc3Nicgdmlld0JveD0nMCAwIDQwIDc2Jz48ZyBmaWxsPSdub25lJyBzdHJva2U9JyM2MTYxNjEnIHN0cm9rZS13aWR0aD0nMi4yJyBzdHJva2UtbGluZWNhcD0ncm91bmQnPjxjaXJjbGUgY3g9JzIwJyBjeT0nMTEnIHI9JzknIGZpbGw9J3doaXRlJy8+PGxpbmUgeDE9JzIwJyB5MT0nMjAnIHgyPScyMCcgeTI9JzQ4Jy8+PGxpbmUgeDE9JzQnIHkxPSczMCcgeDI9JzM2JyB5Mj0nMzAnLz48bGluZSB4MT0nMjAnIHkxPSc0OCcgeDI9JzYnIHkyPSc3MicvPjxsaW5lIHgxPScyMCcgeTE9JzQ4JyB4Mj0nMzQnIHkyPSc3MicvPjwvZz48L3N2Zz4=' width='40' height='220'/><br/>Identity Provider<br/>Google / LinkedIn OIDC"]
    end

    %% ===================== PRIMARY ASSOCIATIONS =====================
    LEARNER --- UC02
    ADMIN --- UC02
    PROCTOR --- UC02
    LEARNER --- UC05
    ADMIN --- UC05
    PROCTOR --- UC05

    LEARNER --- UC01
    LEARNER --- UC06
    LEARNER --- UC07
    LEARNER --- UC08
    LEARNER --- UC09
    LEARNER --- UC10
    LEARNER --- UC11
    LEARNER --- UC12
    LEARNER --- UC13
    LEARNER --- UC14
    LEARNER --- UC15
    LEARNER --- UC16
    LEARNER --- UC18
    LEARNER --- UC22
    LEARNER --- UC25
    LEARNER --- UC26
    LEARNER --- UC27
    LEARNER --- UC29
    LEARNER --- UC32
    LEARNER --- UC36
    LEARNER --- UC37
    LEARNER --- UC41
    LEARNER --- UC43
    LEARNER --- UC45
    LEARNER --- UC46

    PROCTOR --- UC46

    ADMIN --- UC50
    ADMIN --- UC51
    ADMIN --- UC52
    ADMIN --- UC53
    ADMIN --- UC54
    ADMIN --- UC55

    RECRUITER --- UC44
    RECRUITER --- UC49

    SCHED --- UC19
    SCHED --- UC20
    SCHED --- UC21
    SCHED --- UC31
    SCHED --- UC33
    SCHED --- UC38
    SCHED --- UC39
    SCHED --- UC42

    %% ===================== «include» (base → included) =====================
    UC11 -.->|"«include»"| UC06
    UC29 -.->|"«include»"| UC30
    UC35 -.->|"«include»"| UC30
    UC42 -.->|"«include»"| UC35
    UC46 -.->|"«include»"| UC47

    %% ===================== «extend» (extension → base) =====================
    UC03 -.->|"«extend»"| UC02
    UC04 -.->|"«extend»"| UC02
    UC40 -.->|"«extend»"| UC02
    UC17 -.->|"«extend»"| UC16
    UC23 -.->|"«extend»"| UC22
    UC24 -.->|"«extend»"| UC23
    UC28 -.->|"«extend»"| UC27
    UC34 -.->|"«extend»"| UC33
    UC35 -.->|"«extend»"| UC33
    UC48 -.->|"«extend»"| UC46

    %% ===================== SECONDARY ASSOCIATIONS =====================
    UC01 --- EMAIL
    UC02 --- EMAIL
    UC04 --- EMAIL
    UC08 --- EMAIL
    UC03 --- IDP

    UC36 --- SQUAD
    UC38 --- SHIFT
    UC16 --- SM
    UC17 --- SM
    UC18 --- SM
    UC19 --- SM
    UC24 --- SM
    UC20 --- PEER
    UC21 --- PM
    UC42 --- PM
    UC42 --- PO
    UC31 --- TL
    UC33 --- QA
    UC34 --- QA
    UC37 --- MENTOR

    %% Layout hint only (invisible, not a UML relationship): places UC-34 to the right of UC-33
    %% so its «extend» arrow is short and is not routed behind UC-35
    UC33 ~~~ UC34

    %% ===================== STYLES =====================
    classDef actor fill:transparent,stroke:none,color:#1565C0,font-size:15px,font-weight:bold
    classDef agent fill:transparent,stroke:none,color:#5E35B1,font-size:15px,font-weight:bold
    classDef extsys fill:transparent,stroke:none,color:#616161,font-size:15px,font-weight:bold
    classDef must fill:#FFFFFF,stroke:#37474F,stroke-width:1.5px,color:#0D1B2A
    classDef should fill:#FFF8E1,stroke:#F9A825,stroke-width:1.5px,color:#0D1B2A
    classDef could fill:#FAFAFA,stroke:#9E9E9E,stroke-width:1.5px,stroke-dasharray:4 3,color:#424242

    class LEARNER,ADMIN,PROCTOR,RECRUITER,SCHED actor
    class PM,PO,SM,TL,PEER,QA,MENTOR agent
    class EMAIL,IDP extsys
    class UC01,UC02,UC04,UC05,UC06,UC07,UC08,UC09,UC10,UC11,UC14,UC15,UC16,UC17,UC19,UC20,UC21,UC22,UC23,UC25,UC26,UC27,UC28,UC29,UC30,UC31,UC32,UC33,UC34,UC35,UC36,UC37,UC38,UC39,UC40,UC42,UC43,UC44,UC50,UC51,UC52,UC53 must
    class UC03,UC12,UC13,UC18 should
    class UC24,UC41,UC45,UC46,UC47,UC48,UC49,UC54,UC55 could

    style SYS fill:#FAFAFA,stroke:#263238,stroke-width:2px
    style PA fill:#FFFFFF,stroke:#B0BEC5
    style PB fill:#FFFFFF,stroke:#B0BEC5
    style PC fill:#FFFFFF,stroke:#B0BEC5
    style PD fill:#FFFFFF,stroke:#B0BEC5
    style PE fill:#FFFFFF,stroke:#B0BEC5
    style PF fill:#FFFFFF,stroke:#B0BEC5
    style PG fill:#FFFFFF,stroke:#B0BEC5
    style PH fill:#FFFFFF,stroke:#B0BEC5
    style PI fill:#FFFFFF,stroke:#B0BEC5,stroke-dasharray:4 3
    style PJ fill:#FFFFFF,stroke:#B0BEC5
    style SQUAD fill:#F8F5FF,stroke:#7E57C2,stroke-width:1px
    style SHIFT fill:#FFFFFF,stroke:#B39DDB,stroke-width:1px
    style ALWAYS fill:#FFFFFF,stroke:#B39DDB,stroke-width:1px
    style EXT fill:#FAFAFA,stroke:#616161,stroke-width:1.5px,stroke-dasharray:6 4

    %% Dependency arrows: black, thicker, long dashes so they stay visible where Mermaid routes them
    %% through the same corridor as solid associations (indices = «include»/«extend» edges in declaration order)
    linkStyle 48,49,50,51,52,53,54,55,56,57,58,59,60,61,62 stroke:#000000,stroke-width:2px,stroke-dasharray:7 4
```

### 2.1 Notation

| Element                                                       | Meaning                                                                                                                                                                                                                    |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rounded oval (stadium)                                        | Use case, labelled `UC-nn Name`                                                                                                                                                                                            |
| Stick figure + name                                           | UML actor. Each actor is a transparent, borderless node whose label embeds a stick-figure SVG (head, body, arms, legs; same proportions as Draw.io's `umlActor`) above the bold name, displayed in a 40 × 220 px image box |
| Blue figure                                                   | Primary actor: Learner, Administrator, Center Proctor, Recruiter, and the «timer» Scheduler                                                                                                                                |
| Purple figure                                                 | AI Squad «system» secondary actor                                                                                                                                                                                          |
| Grey figure                                                   | External system secondary actor (Email Service, Identity Provider)                                                                                                                                                         |
| Solid line (no arrowhead)                                     | Association between an actor and a use case                                                                                                                                                                                |
| Black long-dashed arrow «include»                             | Base → included use case (always executed)                                                                                                                                                                                 |
| Black long-dashed arrow «extend»                              | Extension → base use case (executed only when the extension condition holds)                                                                                                                                               |
| White oval                                                    | Must Have                                                                                                                                                                                                                  |
| Amber oval                                                    | Should Have (UC-03 also covers LinkedIn [C])                                                                                                                                                                               |
| Grey dashed oval / package                                    | Could Have (Tier-2)                                                                                                                                                                                                        |
| Association to a group box (`AI Squad`, `Shift-bound agents`) | Association with every agent in that group. Used twice (UC-36, UC-38) instead of 7 / 5 parallel lines; Mermaid cannot draw actor generalization.                                                                           |

**Actor rendering:** the stick figure is a self-contained SVG embedded as `<img src='data:image/svg+xml;base64,…'>` in the node label. Three variants differ only in stroke colour (blue `#1565C0`, purple `#5E35B1`, grey `#616161`). An `<img>` data URI was chosen over inline `<svg>` because Mermaid's theme CSS restyles inline SVG shapes (the head picks up the node fill) and over the v11.3 `@{ img: … }` shape because older renderers do not support it. No icon font or network access is needed. Validated with mermaid-cli 11 on 2026-11-14.

**Dependency arrow styling:** Mermaid's auto-router sometimes sends a dashed «include»/«extend» arrow along the same channel as a solid association (e.g. UC-34 → UC-33 beside Scheduler — UC-33; UC-40 → UC-02 beside the Learner associations), which can make the dashes look solid. All 15 dependency arrows are therefore drawn black, 2 px, with long dashes (`stroke-dasharray:7 4`) via `linkStyle` on edge indices 48 – 62; labels keep Mermaid's default label colour. One invisible layout link (`UC33 ~~~ UC34`) places UC-34 beside UC-33 so R-11 is a short direct arrow instead of being routed behind UC-35. It is not a UML relationship and is declared after all real edges so the `linkStyle` indices stay valid. UC-40 → UC-02 (R-03) remains long because it crosses from package G to package A.

**Mermaid limitation noted:** UML actor generalization and use case generalization need a hollow-triangle arrow, which Mermaid flowcharts do not support. The design therefore uses no generalization; shared account use cases (UC-02, UC-05) are associated with each registered actor explicitly.

## 3. Actor Catalogue

| Actor             | Type                               | Description                                                                                                 | Source        |
| ----------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------- |
| Learner           | Primary · human                    | Registered candidate who enrolls, works tickets, codes, collaborates with the squad and builds a portfolio. | §2.2.1        |
| Administrator     | Primary · human                    | Operates the platform: users, content versions, quotas, monitoring, audit, centers (C).                     | §2.2.3        |
| Center Proctor    | Primary · human · [C]              | Supervises in-person exams at an authorized center.                                                         | §2.2.4        |
| Recruiter         | Primary · human · no account       | Views public portfolios and verifies certificates.                                                          | §2.2.2        |
| Scheduler         | Primary · «timer»                  | Simulation clock + durable job table; initiates all time- and system-triggered use cases.                   | FR-64, FR-68  |
| Project Manager   | Secondary · AI agent · shift-bound | Overdue nudges, incident announcements.                                                                     | §2.1.2        |
| Product Owner     | Secondary · AI agent · shift-bound | Acceptance-criteria changes during scope-adjustment events; story clarification in chat.                    | §2.1.2, FR-71 |
| Scrum Master      | Secondary · AI agent · shift-bound | Sprint planning, blocker acknowledgement, alternative work, standups, sprint summary.                       | §2.1.2        |
| Senior Tech Lead  | Secondary · AI agent · shift-bound | Line-level PR review and verdict (gate-guarded, FR-47).                                                     | §2.1.2        |
| Peer Developer    | Secondary · AI agent · shift-bound | Complementary-track teammate; status posts as peer tickets progress.                                        | §2.1.2, FR-61 |
| QA Automation     | Secondary · AI agent · 24/7        | Hidden-suite verification, Bug ticket filing.                                                               | §2.1.2        |
| Technical Mentor  | Secondary · AI agent · 24/7        | Socratic hints behind the solution guardrail.                                                               | §2.1.2, FR-60 |
| Email Service     | Secondary · external system        | Verification, reset, lockout and digest email.                                                              | SI-07         |
| Identity Provider | Secondary · external system        | Google [S] / LinkedIn [C] OIDC sign-in.                                                                     | SI-08         |

## 4. Relationship Justification

| #    | Relationship                                                       | Type      | Condition / reason                                                                                                                                                                                            | FR                  |
| ---- | ------------------------------------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| R-01 | UC-03 Sign In with Identity Provider → UC-02 Log In                | «extend»  | Extension point _Credentials_: user chooses a federated provider instead of email/password.                                                                                                                   | FR-07, FR-08        |
| R-02 | UC-04 Reset Password → UC-02 Log In                                | «extend»  | Extension point _Forgot password_.                                                                                                                                                                            | FR-06               |
| R-03 | UC-40 Resume Paused Enrollment → UC-02 Log In                      | «extend»  | Extension point _After authentication_, condition: an enrollment is Paused.                                                                                                                                   | FR-69               |
| R-04 | UC-11 Complete Onboarding → UC-06 Configure Shift Window           | «include» | Onboarding cannot finish without shift-window confirmation; UC-06 is also used standalone from settings (reuse).                                                                                              | FR-17, FR-19        |
| R-05 | UC-17 Assign Alternative Work → UC-16 Flag Ticket as Blocked       | «extend»  | Condition: after flagging, every ticket available to the learner is Blocked.                                                                                                                                  | FR-25               |
| R-06 | UC-23 Close Sprint → UC-22 Take Knowledge Check                    | «extend»  | Condition: first-attempt submission (retakes never close a sprint). Stories and incidents are already Done, because the check is only delivered then (FR-78) and events cannot fire after that point (FR-72). | FR-30, FR-76, FR-81 |
| R-07 | UC-24 Post Sprint Summary → UC-23 Close Sprint                     | «extend»  | Optional Could-Have feature.                                                                                                                                                                                  | FR-33               |
| R-08 | UC-28 Resolve File Conflicts → UC-27 Update from main              | «extend»  | Condition: a file changed in both the working copy and the new `main`.                                                                                                                                        | FR-42               |
| R-09 | UC-29 Submit Pull Request → UC-30 Run Review Gate                  | «include» | Every submission runs the gate.                                                                                                                                                                               | FR-43, FR-44        |
| R-10 | UC-35 Re-validate Open PRs → UC-30 Run Review Gate                 | «include» | Re-validation always re-runs the gate (reuse of R-09's target).                                                                                                                                               | FR-49               |
| R-11 | UC-34 File Bug Ticket → UC-33 Verify in QA & Merge                 | «extend»  | Condition: hidden suite fails.                                                                                                                                                                                | FR-48               |
| R-12 | UC-35 Re-validate Open PRs → UC-33 Verify in QA & Merge            | «extend»  | Condition: merge advanced `main` and other open PRs exist.                                                                                                                                                    | FR-49               |
| R-13 | UC-42 Inject Operational Event → UC-35 Re-validate Open PRs        | «include» | FR-74 requires re-validation on every event application.                                                                                                                                                      | FR-74               |
| R-14 | UC-46 Conduct Proctored Exam → UC-47 Validate Exam Code & Identity | «include» | The exam cannot start without code validation and the ID check.                                                                                                                                               | FR-92               |
| R-15 | UC-48 Issue Signed Certificate → UC-46 Conduct Proctored Exam      | «extend»  | Condition: score ≥ 70%.                                                                                                                                                                                       | FR-94, FR-96        |

**Deliberately not modelled as include/extend:** UC-29 → UC-31 (review starts later from a Scheduler job, a separate trigger); UC-31 → UC-33 (QA starts from its own immediate job, ADR-021); UC-32 → UC-29 (a resubmission is a new Submit PR); UC-10 → UC-11 (onboarding is a separate learner goal, not a step of enrollment).

## 5. Use Case Specification Table

Priority = highest MoSCoW priority among the traced FRs.

| ID    | Use case                            | Pri. | Primary actor                          | Secondary actor / system                                   | Description                                                                                                                                                                                                         | FR traceability                                                                         |
| ----- | ----------------------------------- | ---- | -------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| **A** | **Account & Access**                |      |                                        |                                                            |                                                                                                                                                                                                                     |                                                                                         |
| UC-01 | Register & Verify Account           | M    | Learner                                | Email Service                                              | Create an account under the password policy and confirm the email through a 24-h single-use link (resend ≤ 1 / 60 s). Unverified accounts cannot enroll.                                                            | FR-01, FR-02                                                                            |
| UC-02 | Log In / Log Out                    | M    | Learner, Administrator, Center Proctor | Email Service (lockout notice)                             | Authenticate by email/password with persistent cookie session and role-based access; 5 failures in 15 min lock the account; logout revokes the refresh token.                                                       | FR-03, FR-04, FR-05, FR-09                                                              |
| UC-03 | Sign In with Identity Provider      | S    | _(extends UC-02)_                      | Identity Provider                                          | OAuth 2.0 + PKCE / OIDC sign-in; linking to an existing account requires its password.                                                                                                                              | FR-07 [S], FR-08 [C]                                                                    |
| UC-04 | Reset Password                      | M    | _(extends UC-02)_                      | Email Service                                              | 15-min single-use token; neutral response; success revokes all sessions.                                                                                                                                            | FR-06                                                                                   |
| UC-05 | Manage Profile                      | M    | Learner, Administrator, Center Proctor | —                                                          | Edit name, bio, skill tags, avatar, external links, timezone.                                                                                                                                                       | FR-10                                                                                   |
| UC-06 | Configure Shift Window              | M    | Learner                                | —                                                          | Set IANA timezone, 8-h shift start and workweek (≥ 4 days); effective next business day; ≤ 1 change / 7 days. Defines business time.                                                                                | FR-19, FR-64                                                                            |
| UC-07 | Export or Delete Personal Data      | M    | Learner                                | —                                                          | Download a JSON export, or delete the account after re-authentication (purge per NFR-18).                                                                                                                           | FR-11                                                                                   |
| UC-08 | View Notifications                  | M    | Learner                                | Email Service (digest)                                     | In-app notification center with unread counts; optional daily email digest with opt-out.                                                                                                                            | FR-105, FR-106 [S]                                                                      |
| **B** | **Enrollment & Onboarding**         |      |                                        |                                                            |                                                                                                                                                                                                                     |                                                                                         |
| UC-09 | Browse Simulation Catalog           | M    | Learner                                | —                                                          | Search and filter published simulations.                                                                                                                                                                            | FR-12                                                                                   |
| UC-10 | Enroll in Simulation Track          | M    | Learner                                | —                                                          | Create an enrollment pinned to the current content version; initialize `main`, Sprint 1 backlog, channels and the squad (complementary-track peer). Max 1 per simulation, 2 active total; track fixed.              | FR-13, FR-14                                                                            |
| UC-11 | Complete Project Genesis Onboarding | M    | Learner                                | —                                                          | Confirm the six read-only Genesis stages (Stakeholder → BA BPMN → SRS → PM → PO backlog → SM Sprint 1); workspace stays locked until done. Includes UC-06.                                                          | FR-16, FR-17                                                                            |
| UC-12 | View Project Docs                   | S    | Learner                                | —                                                          | Re-open Genesis artifacts read-only from the workspace.                                                                                                                                                             | FR-18                                                                                   |
| UC-13 | Withdraw from Enrollment            | S    | Learner                                | —                                                          | Archive the enrollment (excluded from portfolio); a new enrollment may start.                                                                                                                                       | FR-15                                                                                   |
| **C** | **Sprint & Kanban**                 |      |                                        |                                                            |                                                                                                                                                                                                                     |                                                                                         |
| UC-14 | View Board & Sprint Progress        | M    | Learner                                | —                                                          | 6-column board, ticket detail (AC, PRs, tests, Decision Log), burndown and velocity.                                                                                                                                | FR-20, FR-21, FR-27, FR-32 [S]                                                          |
| UC-15 | Pull or Return Ticket               | M    | Learner                                | —                                                          | Move own ticket To Do ↔ In Progress under Appendix A guards and the WIP limit; creates/resumes the working copy.                                                                                                    | FR-22, FR-23 [S], FR-36; App. A T2, T3                                                  |
| UC-16 | Flag Ticket as Blocked              | M    | Learner                                | Scrum Master                                               | Set/clear the Blocked flag with reason ≥ 10 chars and optional blocking ticket; SM is notified; auto-clears when the blocker is Done.                                                                               | FR-24; App. A F1, F2                                                                    |
| UC-17 | Assign Alternative Work             | M    | _(extends UC-16)_                      | Scrum Master                                               | Within one business hour, SM assigns an unblocked Backlog item or a Buffer task.                                                                                                                                    | FR-25                                                                                   |
| UC-18 | Submit Daily Standup                | S    | Learner                                | Scrum Master                                               | Answer the SM's start-of-day prompt (yesterday / today / blockers); feeds MT-7.                                                                                                                                     | FR-31                                                                                   |
| UC-19 | Plan Sprint                         | M    | Scheduler                              | Scrum Master                                               | At sprint start, move planned items Backlog → To Do and post goal and summary in #general.                                                                                                                          | FR-29; App. A T1                                                                        |
| UC-20 | Progress Peer Tickets               | M    | Scheduler                              | Peer Developer                                             | Advance peer tickets by authored business-time durations; peer posts milestone status in #dev-team.                                                                                                                 | FR-26, FR-61 [S]; App. A P1                                                             |
| UC-21 | Enforce Soft Deadlines              | M    | Scheduler                              | Project Manager                                            | Mark missed tickets Overdue, PM nudges within one business hour, record for MT-4. Never blocks.                                                                                                                     | FR-28                                                                                   |
| UC-22 | Take Sprint Knowledge Check         | M    | Learner                                | —                                                          | Untimed 5–8 MCQs with immediate feedback; first attempt = score of record; unlimited logged retakes.                                                                                                                | FR-78, FR-79, FR-80, FR-81                                                              |
| UC-23 | Close Sprint                        | M    | _(extends UC-22)_                      | —                                                          | Advance Sprint N → N+1 when stories, incidents and the check are complete; mark the enrollment Completed after the final sprint.                                                                                    | FR-30, FR-76                                                                            |
| UC-24 | Post Sprint Summary                 | C    | _(extends UC-23)_                      | Scrum Master                                               | Post sprint summary and invite an optional retrospective note.                                                                                                                                                      | FR-33                                                                                   |
| **D** | **Code Workspace**                  |      |                                        |                                                            |                                                                                                                                                                                                                     |                                                                                         |
| UC-25 | Edit Code                           | M    | Learner                                | —                                                          | Monaco editor on the ticket working copy: autosave (2 s / blur), restore, stale-save protection, paste telemetry.                                                                                                   | FR-34, FR-35, FR-36, FR-37, FR-38 [S], FR-88 [C]                                        |
| UC-26 | Run Visible Tests                   | M    | Learner                                | —                                                          | Queue a sandbox run of the visible suite (≤ 20 / 10 min, queue position shown) and view console results.                                                                                                            | FR-39, FR-40, FR-41                                                                     |
| UC-27 | Update Working Copy from main       | M    | Learner                                | —                                                          | Rebase the working copy onto the advanced `main` after notification.                                                                                                                                                | FR-42                                                                                   |
| UC-28 | Resolve File Conflicts              | M    | _(extends UC-27)_                      | —                                                          | Per file: Keep Mine / Take main / Edit Manually.                                                                                                                                                                    | FR-42                                                                                   |
| **E** | **Pull Request, Review & QA**       |      |                                        |                                                            |                                                                                                                                                                                                                     |                                                                                         |
| UC-29 | Submit Pull Request                 | M    | Learner                                | —                                                          | Allowed only after a passing visible run; creates immutable revision n + diff; card → Code Review. Includes UC-30.                                                                                                  | FR-43, FR-50; App. A T4                                                                 |
| UC-30 | Run Deterministic Review Gate       | M    | _(included)_                           | —                                                          | Re-run visible tests + linter on the snapshot; failure returns the card to In Progress and blocks approval.                                                                                                         | FR-44; App. A T5; MT-3                                                                  |
| UC-31 | Review Pull Request                 | M    | Scheduler                              | Senior Tech Lead                                           | After a 15–90 business-minute delay, within the shift: line comments with severity and a verdict, under the round cap, scope rule, enforced round-3 approval and gate-only resubmissions.                           | FR-45, FR-47, FR-50; App. A T5, T6; MT-2                                                |
| UC-32 | Address Review Comments             | M    | Learner                                | —                                                          | Reply to and resolve each comment (deterministic "addressed"), then resubmit as revision n+1 via UC-29.                                                                                                             | FR-46, FR-47(d)                                                                         |
| UC-33 | Verify in QA & Merge to main        | M    | Scheduler                              | QA Automation                                              | Run the hidden suite 24/7; on pass merge into `main` and move to Done.                                                                                                                                              | FR-48; App. A T7                                                                        |
| UC-34 | File Bug Ticket                     | M    | _(extends UC-33)_                      | QA Automation                                              | On failure create a linked Bug ticket (test names/categories only) and return the card to In Progress.                                                                                                              | FR-48; App. A T8; NFR-22                                                                |
| UC-35 | Re-validate Open PRs                | M    | _(extends UC-33 / included by UC-42)_  | —                                                          | Re-run the gate on every open PR against the new `main`; flag "Needs Update" on failure. Includes UC-30.                                                                                                            | FR-49                                                                                   |
| **F** | **Squad Collaboration**             |      |                                        |                                                            |                                                                                                                                                                                                                     |                                                                                         |
| UC-36 | Chat with AI Squad                  | M    | Learner                                | AI Squad (all agents)                                      | Real-time channels and DMs; `@mention`/default-owner routing (one reply per message), context injection, redirection, tool enforcement, invalid-output fallback, AI badge, streaming, reconnect resync.             | FR-51, FR-52 [S], FR-53, FR-54, FR-55, FR-56, FR-57, FR-58, FR-59, FR-62 [S], FR-63 [S] |
| UC-37 | Ask Mentor for a Hint               | M    | Learner                                | Technical Mentor                                           | Private #mentor help 24/7; responses pass the solution guardrail (no code block > 3 lines).                                                                                                                         | FR-60, FR-65                                                                            |
| UC-38 | Release Queued Messages             | M    | Scheduler                              | Shift-bound agents (PM, PO, SM, Tech Lead, Peer)           | At shift start, each addressed agent posts one consolidated reply per channel for messages queued after hours.                                                                                                      | FR-65, FR-66                                                                            |
| **G** | **Simulation Clock & Events**       |      |                                        |                                                            |                                                                                                                                                                                                                     |                                                                                         |
| UC-39 | Auto-Pause Inactive Enrollment      | M    | Scheduler                              | —                                                          | After 3 inactive business days, pause the enrollment and freeze timers, deadlines, events and review delays.                                                                                                        | FR-69                                                                                   |
| UC-40 | Resume Paused Enrollment            | M    | _(extends UC-02)_                      | —                                                          | On next login, resume with remaining durations preserved and deadlines shifted.                                                                                                                                     | FR-69                                                                                   |
| UC-41 | Declare Planned Leave               | C    | Learner                                | —                                                          | Pause immediately for up to 5 business days per sprint.                                                                                                                                                             | FR-70                                                                                   |
| UC-42 | Inject Operational Event            | M    | Scheduler                              | Project Manager, Product Owner (Scrum Master may announce) | Fire a pre-authored event inside its window under the trigger rules; apply effects atomically, log to the Decision Log, announce in #general, insert an Incident ticket, capture adaptability data. Includes UC-35. | FR-71, FR-72, FR-73, FR-74, FR-75, FR-77                                                |
| **H** | **Portfolio**                       |      |                                        |                                                            |                                                                                                                                                                                                                     |                                                                                         |
| UC-43 | Manage Portfolio Visibility         | M    | Learner                                | —                                                          | Toggle whole-portfolio Public/Private (default Private) and change the slug (≤ 1 / 30 days).                                                                                                                        | FR-84, FR-85                                                                            |
| UC-44 | View Public Portfolio               | M    | Recruiter                              | —                                                          | Unauthenticated view of Overview, Code Deliverables, Collaboration Logs and Competency Metrics, sourced from immutable records with integrity markers. (Learners and admins may also view.)                         | FR-82, FR-83, FR-86, FR-87 [S]                                                          |
| **I** | **Certification (Tier-2)**          |      |                                        |                                                            |                                                                                                                                                                                                                     |                                                                                         |
| UC-45 | Book Center Exam                    | C    | Learner                                | —                                                          | Book one slot per Completed enrollment, cancel/reschedule ≥ 24 h before; receive `TEST-XXXX-XXXX` code; unvalidated codes become No-Show.                                                                           | FR-89, FR-90, FR-91, FR-98                                                              |
| UC-46 | Conduct Proctored Exam              | C    | Center Proctor, Learner                | —                                                          | Secure full-screen exam: auto-graded bank + proctor-scored code explanation; pass mark 70%; retake rules. Includes UC-47.                                                                                           | FR-93, FR-94, FR-95                                                                     |
| UC-47 | Validate Exam Code & Identity       | C    | _(included)_                           | —                                                          | Validate the code (rate-limited), show name and photo, confirm the ID check.                                                                                                                                        | FR-92                                                                                   |
| UC-48 | Issue Signed Certificate            | C    | _(extends UC-46)_                      | —                                                          | Sign the canonical payload with Ed25519.                                                                                                                                                                            | FR-96                                                                                   |
| UC-49 | Verify Certificate                  | C    | Recruiter                              | —                                                          | Public `/verify/[certId]`: payload, signature validity, Valid / Revoked / Not Found.                                                                                                                                | FR-96, FR-97                                                                            |
| **J** | **Administration**                  |      |                                        |                                                            |                                                                                                                                                                                                                     |                                                                                         |
| UC-50 | Manage User Accounts                | M    | Administrator                          | —                                                          | Search, view, suspend, reactivate, delete accounts; audited.                                                                                                                                                        | FR-100, FR-103                                                                          |
| UC-51 | Publish Simulation Content Version  | M    | Administrator                          | —                                                          | Edit drafts (tickets, code, tests, quizzes, events, personas) and publish an immutable version; enrollments stay pinned.                                                                                            | FR-101, FR-103                                                                          |
| UC-52 | Manage LLM Quotas                   | M    | Administrator                          | —                                                          | View per-learner token usage and adjust budgets.                                                                                                                                                                    | FR-104                                                                                  |
| UC-53 | Monitor Platform & Audit Log        | M    | Administrator                          | —                                                          | Operational dashboard [S] and append-only audit log inspection [M].                                                                                                                                                 | FR-99 [S], FR-103                                                                       |
| UC-54 | Manage Centers & Proctors           | C    | Administrator                          | —                                                          | Create, edit, deactivate centers and proctor accounts.                                                                                                                                                              | FR-102                                                                                  |
| UC-55 | Revoke Certificate                  | C    | Administrator                          | —                                                          | Revoke with a recorded reason; verification shows "Revoked".                                                                                                                                                        | FR-97, FR-103                                                                           |

## 6. FR Coverage Check

All **106 FRs** are traced. 104 map to at least one use case in §5; the remaining two are cross-cutting rules with no user goal of their own:

| FR                           | Treatment                                                                                                                                                                    |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-67 No Fast-Forward        | Negative requirement (a capability that must _not_ exist). Enforced by the absence of any such use case; verified in testing.                                                |
| FR-68 Durable Scheduled Jobs | Realized by the **Scheduler** actor itself: every Scheduler-initiated use case (UC-19, 20, 21, 31, 33, 38, 39, 42) and every sandbox run (UC-26, UC-30, UC-33) is a job row. |

Cross-cutting requirements applied inside multiple use cases rather than modelled separately: FR-09 (RBAC, every UC), FR-50 (immutability, UC-29 / 31 / 33), FR-56 – FR-59 (agent pipeline, every agent-supported UC), FR-82 (metric computation, feeds UC-44).

| Module                    | FRs             | Use cases                             |
| ------------------------- | --------------- | ------------------------------------- |
| 1 Account & Access        | FR-01 – FR-11   | UC-01 – UC-07                         |
| 2 Enrollment & Onboarding | FR-12 – FR-19   | UC-06, UC-09 – UC-13                  |
| 3 Kanban & Sprint         | FR-20 – FR-33   | UC-14 – UC-24                         |
| 4 Workspace & Sandbox     | FR-34 – FR-42   | UC-15, UC-25 – UC-28                  |
| 5 PR, Review & QA         | FR-43 – FR-50   | UC-29 – UC-35                         |
| 6 Chat & Agents           | FR-51 – FR-63   | UC-20, UC-36 – UC-37                  |
| 7 Clock & Scheduling      | FR-64 – FR-70   | UC-06, UC-37 – UC-41, Scheduler actor |
| 8 Operational Events      | FR-71 – FR-77   | UC-23, UC-42                          |
| 9 Knowledge Checks        | FR-78 – FR-81   | UC-22                                 |
| 10 Metrics & Portfolio    | FR-82 – FR-88   | UC-25, UC-43, UC-44                   |
| 11 Certification [C]      | FR-89 – FR-98   | UC-45 – UC-49, UC-55                  |
| 12 Administration         | FR-99 – FR-104  | UC-50 – UC-55                         |
| 13 Notifications          | FR-105 – FR-106 | UC-08                                 |

**Counts:** 55 use cases (42 Must · 4 Should · 9 Could) · 14 actors (5 primary, 9 secondary) · 5 «include» · 10 «extend».

## 7. SRS Impact

None. This deliverable introduces no requirement changes and no new ADRs; no Document Diff is required.
