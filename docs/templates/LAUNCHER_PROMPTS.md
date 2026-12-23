# Launcher Prompts (paste into the coding agent)

> Open the agent **at the repository root** (not in `frontend/`). Replace the placeholders; keep the rules block as it is.

---

## 1. Task file committed in `docs/impl/tasks/`

```text
You are working in the WorkSim repository. Your task is <ID>.

1. Read CLAUDE.md fully, then docs/impl/tasks/<ID>.md and every doc it references.
2. Create the branch exactly as §0 of the task says, from the latest origin/dev.
3. Before writing any code, reply with your plan (max 10 bullets) and the exact list of files
   you will create or edit. Then STOP and wait for my approval.

Rules for the whole task:
- Stay inside the scope fence (task §3.1). Never touch package.json, pnpm-lock.yaml,
  strings/index.ts, scenarios/index.ts, tokens.css or UI_PROGRESS.md inside a pair.
- Never edit protected files (CLAUDE.md §1 rule 3); put proposals in report §9.
- Do not invent routes, fields, enum literals or error codes; a missing one is a contract gap (§9).
- Look up current library docs for the pinned version (context7 / motion / next-devtools).
- Run every verification command for real and paste the real output.
- Write docs/impl/reports/<ID>_REPORT.md (template in docs/templates/) and frontend/ui-progress/<ID>.md.
- Commits: type(scope): summary [<ID>], authored with my git identity.
- NO AI attribution anywhere: no Co-Authored-By trailer, no "Generated with" line, no session link.
- When done: rebase on origin/dev, rerun verification, push, open the PR to dev with gh pr create
  (use the PR template), wait for the checks (gh pr checks --watch), add the results to the
  report, commit and push again. NEVER merge the PR.
```

## 2. Task file in `local/` (normal during a UI pair)

Save the downloaded `<ID>.md` as `local/<ID>.md` first (gitignored).

```text
You are working in the WorkSim repository. Your task file is local/<ID>.md (gitignored; read it
from disk, do not commit it). Read CLAUDE.md fully, then local/<ID>.md and every doc it
references. Create the branch exactly as §0 says. Reply with your plan (max 10 bullets) and the
exact file list, then STOP and wait for my approval.

[same "Rules for the whole task" block as prompt 1]
```

## 3. Plan approved → continue

```text
Your plan is approved with these changes:
1. <fix>
Go ahead. Same rules: scope fence, real verification output, report and progress fragment,
no AI attribution, open the PR and wait for the checks, never merge.
```

## 4. Fix round after review

```text
The reviewer requested these changes on <ID>:
1. <change> — acceptance: <how it will be checked>
Stay on feat/<ID>-<slug>. Make only these changes, rerun the affected verification, update report
§3 / §4 / §6 and the progress fragment, commit (fix(web): <summary> [<ID>]), push, wait for the
checks, add the results to the report, push again. No AI attribution. Never merge.
```

## 5. Rebase after the other lane merged first

```text
The other PR of this pair is merged. Run: git fetch origin && git rebase origin/dev.
Resolve conflicts only inside your own fence (stop and tell me if a conflict is in a file you
do not own). Then cd frontend && pnpm verify, update report §4, push (git push --force-with-lease
on your own branch only), and wait for the checks. Never merge.
```

## 6. Pair close (lane A, short task file from the Architect)

```text
Task: close pair <n>. Branch chore/ui-pair-<n>-close from origin/dev. Fold
frontend/ui-progress/<ID-A>.md and frontend/ui-progress/<ID-B>.md into frontend/UI_PROGRESS.md
(§1 status, §3 task log newest first, §4 – §9 rows), renumber FU-<ID>-<n> to the next free
FU-0xx (keep a mapping table in the PR body), delete the two fragments, run
cd frontend && pnpm exec prettier --check . && pnpm test:unit, open the PR with label pair-close.
No other file. No AI attribution. Never merge.
```

## 7. Read-only investigation

```text
Read-only investigation in the WorkSim repository. Do NOT edit files, create branches or commit.
Question: <question>. Look at: <paths / commands>. Answer with findings (file:line), the evidence
(command output) and a recommendation. Keep it short.
```
