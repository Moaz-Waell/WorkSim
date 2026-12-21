# Architecture Decision Records

- **ADR-001 – ADR-034** are recorded in the register table of `docs/project/ARCHITECTURE.md` §1 (DI-09). The index below lists each one with its first bold phrase from that table; the register is the original.
- **ADR-035 onwards** get one file each, `docs/adr/ADR-<NNN>-<kebab-slug>.md`, from `docs/templates/ADR_TEMPLATE.md`, **plus** a row in the `ARCHITECTURE.md` register in the same PR.
- Numbers are never reused. A replaced decision stays, with status **Superseded by ADR-<NNN>**.
- Write an ADR for any new container, technology, external provider, boundary or contract change. Smaller implementation choices are `DI-xx` decisions in `docs/impl/progress_implementation.md`.
- Every ADR runs the zero-drift ripple check (SRS Document Diff, SDD_01 – SDD_04, ERD / schema / dictionary, `PROGRESS.md`) and lists the affected artifacts.
- ADRs change only in `docs/*` PRs (CI `protected-docs`).

## Index

<!-- ADR-INDEX:START (generated in H-03 from docs/project/ARCHITECTURE.md; see claude/H-03_RUNBOOK.md step 5) -->
| ADR | Decision (first bold phrase in the register) | Status | Date |
|---|---|---|---|
| ADR-001 | WorkSim | Locked | 2026-11-10 |
| ADR-002 | Kanban = 6 columns | Locked | 2026-11-10 |
| ADR-003 | Sprint model = progress-gated with soft deadlines. | Locked | 2026-11-10 |
| ADR-004 | Working hours = learner-configurable 8-hour shift window | Locked | 2026-11-10 |
| ADR-005 | Code versioning = lightweight in-house snapshots & diffs | Locked | 2026-11-10 |
| ADR-006 | Sandbox = isolated Docker runner with pre-built images | Locked | 2026-11-10 |
| ADR-007 | Scope tiering: | Locked | 2026-11-10 |
| ADR-008 | Deterministic review gate. | Adopted from audit (amended 2026-11-11) | 2026-11-10 |
| ADR-009 | Visible vs hidden tests. | Adopted from audit | 2026-11-10 |
| ADR-010 | Agent routing & tool safety. | Adopted from audit | 2026-11-10 |
| ADR-011 | Agent memory = per-enrollment Sprint Decision Log | Adopted from audit | 2026-11-10 |
| ADR-012 | Durable scheduler. | Adopted from audit | 2026-11-10 |
| ADR-013 | Operational events are pre-authored | Adopted from audit | 2026-11-10 |
| ADR-014 | Metrics are deterministic | Adopted from audit | 2026-11-10 |
| ADR-015 | BPMN diagrams are pre-rendered SVGs | Adopted from audit | 2026-11-10 |
| ADR-016 | LLM provider abstraction. | Adopted from audit | 2026-11-10 |
| ADR-017 | Agent availability: | Adopted from audit | 2026-11-10 |
| ADR-018 | Simulation content is versioned. | Adopted from audit | 2026-11-10 |
| ADR-019 | Review convergence rules (SRS FR-47). | Locked (team approved) | 2026-11-11 |
| ADR-020 | Worker → API event fan-out via Redis Pub/Sub. | Locked (team approved) | 2026-11-12 |
| ADR-021 | Sandbox run requests are rows in the unified PostgreSQL job table | Locked (team approved) | 2026-11-12 |
| ADR-022 | TLS-terminating reverse proxy (Caddy or Nginx) as the single ingress | Locked (team approved) | 2026-11-12 |
| ADR-023 | Job lifecycle, lease & failure policy | Locked (team approved) | 2026-11-15 |
| ADR-024 | Working copies in PostgreSQL; only immutable snapshots in S3 | Locked (team decision) | 2026-11-15 |
| ADR-025 | Review verdict consistency | Locked (team approved) | 2026-11-15 |
| ADR-026 | Rebase-only resubmissions keep their approval | Locked (team approved) | 2026-11-15 |
| ADR-027 | Chat reply guarantee | Locked (team approved) | 2026-11-15 |
| ADR-028 | Business-time clock as the temporal axis | Locked (team approved) | 2026-11-15 |
| ADR-029 | Coalesced metric recomputation and portfolio projection | Locked (team approved) | 2026-11-15 |
| ADR-030 | Effective-dated shift windows | Locked (team approved) | 2026-11-17 |
| ADR-031 | Clean Architecture: pure domain model separated from persistence | Locked (team decision) | 2026-11-17 |
| ADR-032 | Service dependency DAG | Locked (team approved) | 2026-11-18 |
| ADR-033 | Global transaction lock order | Locked (team approved) | 2026-11-19 |
| ADR-034 | Frontend implementation stack and swappable API adapter layer | Locked (team approved) | 2026-12-19 |
<!-- ADR-INDEX:END -->

## Open

| ADR | Topic | Trigger |
|---|---|---|
| ADR-035 | Local S3-compatible object store (MinIO Community images stopped in Oct 2025, repository archived Feb 2026) | Platform Phase 0 spike |
