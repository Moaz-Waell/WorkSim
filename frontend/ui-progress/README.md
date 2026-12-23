# UI progress fragments

During a pair, each task writes its progress here and nobody edits `UI_PROGRESS.md` (DI-14).

- One file per task, called `<ID>.md`, for example `P1.2.md`.
- Follow-ups are numbered `FU-<ID>-<n>`, for example `FU-P1.2-1`.
- The pair close folds the file into `UI_PROGRESS.md` and deletes it.

## Template

From `docs/impl/KICKOFF_PLAN.md` §5:

```markdown
# <ID> — <title> — Done | Partial | Blocked — YYYY-MM-DD — lane A|B — pair <n>

## §3 task log entry

(the plan §6.1 task-log block)

## Rows to add

### §4 Screen coverage · ### §5 Requirement coverage · ### §6 Mock engine coverage

### §7 Follow-ups (FU-<ID>-1, …) · ### §8 Decisions · ### §9 Contract gaps
```
