> **Repo path:** `docs/templates/ADR_TEMPLATE.md` · ADR-001 – ADR-034 live in `docs/project/ARCHITECTURE.md`; ADR-035 onwards get one file each in `docs/adr/` plus a register row (DI-09). Every ADR runs the zero-drift ripple check below.

# ADR-<NNN>: <Short decision title>

| Field | Value |
|---|---|
| Status | Proposed · Accepted · Superseded by ADR-<NNN> · Deprecated |
| Date | <YYYY-MM-DD> |
| Deciders | <names / team> |
| Related | Decisions DI-<xx>, requirements FR-/NFR-/UI-<xx>, ADR-<NNN>, SDD sections |
| Trigger | <spike result, provider limit, review finding, requirement change> |

## Context
<What forces this decision? Facts, constraints, measured results (with numbers and sources). 3–8 sentences.>

## Decision
<What we will do, stated plainly. Include the concrete technology, version, boundary or contract.>

## Alternatives considered
| Option | Pros | Cons | Why rejected |
|---|---|---|---|
| <A> | | | |
| <B> | | | |

## Consequences
- **Positive:** …
- **Negative / trade-offs:** …
- **Risks and mitigations:** …

## Affected artifacts (ripple-effect check)
| Artifact | Change |
|---|---|
| `docs/project/ARCHITECTURE.md` §1 register row + §<n> | |
| `docs/spec/WorkSim_SRS_v1.1.md` (Document Diff: location / old / new / rationale) | |
| SDD_01 block diagram · SDD_02 / 02a · SDD_03 sequences · SDD_04a ERD / schema / dictionary · SDD_04 class diagrams | |
| Diagrams (`docs/diagrams/<file>`) | |
| Contracts / error codes / events | |
| `CLAUDE.md` + `AGENTS.md` | |
| Tracker (tasks, decisions) | |
| Tests | |

## Verification
<How we will know it works: test, measurement, gate step.>
