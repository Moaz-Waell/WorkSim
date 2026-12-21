# Agent Completion Report Template

> **Repo path:** `docs/templates/AGENT_REPORT_TEMPLATE.md`
> Every coding agent writes `docs/impl/reports/<ID>_REPORT.md` in this shape at the end of its task (DI-07). For UI tasks, §4 holds the UI Completion Report block of `docs/spec/UI_FRONTEND_PLAN.md` §6.3. The member pastes the file and the PR link into the Claude Project. **An honest "not done" is better than a wrong "done".**

---

```markdown
# <ID> — Completion Report

| Field | Value |
|---|---|
| Task | <ID> — <title> |
| Lane · pair | <UI A / UI B / Platform> · <n> |
| Member | <name> |
| Agent / model | <Claude Code — model> |
| Branch | `feat/<ID>-<slug>` @ `<short sha>` |
| PR | <link or "not opened yet"> |
| Rebased on `origin/dev` at | <sha> |
| Overall status | ✅ Done · ⚠️ Partial · ❌ Blocked |

## 1. Summary (3–6 bullets)

## 2. Files created / edited
| Path | Action | What changed |
|---|---|---|

### Out-of-scope edits (files not in the scope fence)
| Path | Why it was necessary |
|---|---|
| none | |

## 3. Acceptance criteria
| AC | Status (✅ / ⚠️ / ❌) | Evidence (test file::name, command output line) |
|---|---|---|

## 4. Verification — real results

### 4.1 Commands
```text
<command>
<trimmed output: pass/fail counts, lint, build, budgets>
```

### 4.2 UI Completion Report (UI tasks)
**Result:** Done | Partial | Blocked
**Playwright:** chromium-paper n/n · chromium-night n/n · firefox-paper n/n · webkit-paper n/n · axe serious/critical: 0 · console errors: 0
**Unit tests:** n/n · **Typecheck / Lint / Boundaries:** pass · **Budgets:** <route: KB / limit>
**Screens / components delivered:** S-…, M-…, components
**Design review:** Impeccable critique (top findings + fixes) · audit score · WS-SLOP n/15
**Deviations / decisions needed:** none | list
**Follow-ups:** FU-<ID>-1 …
**Progress fragment:** `frontend/ui-progress/<ID>.md` written

### 4.3 CI results (after the PR checks finished)
| Check | Result |
|---|---|
| agent-docs | |
| protected-docs | |
| no-ai-attribution | |
| ci-gate (frontend job) | |

## 4b. Live checks (low-RAM machines)
| # | Step | Expected | Result | By |
|---|---|---|---|---|

## 5. Problems faced and fixes
| # | Problem | Root cause | Fix |
|---|---|---|---|

## 6. Unresolved issues / known limitations
| # | Issue | Impact | Suggested next step / owning task |
|---|---|---|---|

## 7. Manual human steps needed
- None

## 8. Contract and architecture checks
- [ ] Routes, DTO fields, enum literals and error codes match CD-28 / CD-03 exactly (list any difference)
- [ ] Boundary checks pass (FE-R1 – FE-R8 / import-linter)
- [ ] Stayed inside the pair fence; no package or lockfile change
- [ ] No secrets or PII in code, logs, fixtures, screenshots or commits
- [ ] Tokens only (no raw colours, off-scale sizes); both themes; reduced motion
- [ ] No AI attribution in any commit or the PR text

## 9. Proposed design changes and contract gaps (for the Architect)
| Proposal / gap | Reason | Affected docs |
|---|---|---|
| none | | |

## 10. Notes for the next task / reviewer
- …
```
