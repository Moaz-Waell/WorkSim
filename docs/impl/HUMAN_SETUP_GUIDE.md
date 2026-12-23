# WorkSim — Human Setup Guide (gate GH, H-01 → H-05)

> **Repo path:** `docs/impl/HUMAN_SETUP_GUIDE.md` (protected). Shell: Git Bash on Windows, any Bash elsewhere. Paste every ✅ output to the Claude Project.
> **Scope for the UI phase (DI-16):** only Moaz (`Moaz-Waell`) and Shahd (`shahd-soud`) are active. H-02 is deferred to before Platform Phase 0. Youstina, Yassin and Ziad run H-04 when they join.

| Step | Author → reviewer/merger | Status | Detail |
|---|---|---|---|
| H-01 | Moaz → Shahd | ✅ 2026-12-21 | Claude Project `claude/H-01_RUNBOOK.md` (scrub, `main`/`dev`, archive tags, H-01a move, H-01b guards, rulesets, labels) |
| H-02 | Moaz | deferred | §2 below, before Platform Phase 0 |
| H-03 | Shahd → Moaz | ✅ 2026-12-21 | §3 below and the Claude Project `claude/H-03_RUNBOOK.md` |
| H-04 | each member | Moaz ✅ Shahd ✅ | §4 below |
| H-05 | Moaz → Shahd | ✅ 2026-12-23 | §5 below |

Merge order on `dev`: H-01a → H-01b → (FU-032 fix) → H-03 → S0b → H-05. Then release `dev` → `main` with a **merge commit** and tag `ws-gh`.

## 1. H-01 — repository, history, branches, rulesets (done)

Verified 2026-12-21: only `main` and `dev`; 7 `archive/ui-*` tags and `ws-ui-phase-0`; no AI trailers in history; squash into `dev`, merge commits into `main`, rebase merging off, head branches deleted after merge; rulesets `protect-dev` (squash, linear history), `protect-main` (merge), `protect-tags` (`ws-*`, `archive/*`), bypass list empty, one approval, code-owner review, approval of the most recent push, conversations resolved, required checks `agent-docs`, `protected-docs`, `no-ai-attribution`, `ci-gate`.

**Review rule for two people:** the reviewer never pushes to the author's branch (the author would then have to approve their own push). Request changes; the author pushes.

## 2. H-02 — accounts, secrets, provider reality tests (deferred, Moaz)

Free tiers, no payment card. Nothing secret in chat, issues, PRs or the Claude Project. Shared secrets live in `worksim-secrets.txt` **outside** the repository folder, shared offline.

| Provider | Purpose | Env vars (names only) | Default local + CI | Reality test |
|---|---|---|---|---|
| Google AI Studio (Gemini) | Primary LLM (ADR-016) | `GEMINI_API_KEY`, `GEMINI_MODEL` | `LLM_PROVIDER=fake` | One request from Egypt with the configured Flash-tier model; note the limits shown |
| Groq | Secondary LLM | `GROQ_API_KEY`, `GROQ_MODEL` | `fake` | One completion with the configured Llama 3.3 70B id; confirm it is still offered |
| SMTP (free, no-card tier) | Verification, reset, digests | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | `EMAIL_PROVIDER=console` | One real email to a teammate's inbox (not spam); note the daily limit |
| Docker Hub | Image pulls under CGNAT | none | — | `docker login` per member (H-04) |
| Google OAuth «S» | Federated sign-in (FR-07) | `OIDC_GOOGLE_CLIENT_ID`, `OIDC_GOOGLE_CLIENT_SECRET` | disabled | With the task that builds the backend side of S-15 |
| Object store | Snapshots, avatars, exports | `STORAGE_*` | local container | After ADR-035 |

✅ Verify (masked to 4 characters): per provider the account, the reality-test result and the limits seen; `git check-ignore -v .env infra/secrets/x.pem worksim-secrets.txt`.

## 3. H-03 — project docs into the repository (Shahd)

Branch `docs/H-03-project-docs` from `dev`. Contents and exact steps: Claude Project `claude/H-03_RUNBOOK.md` (the doc pack zip holds the new files; the spec set is copied from the Project). ✅ Verify:

```bash
git switch dev && git pull
git log --oneline -1 --format="%h %an <%ae> %s"      # squash authored by Shahd
ls docs/project docs/spec docs/impl docs/adr docs/templates docs/diagrams
diff -q CLAUDE.md AGENTS.md && echo "AGENTS.md identical"
cd frontend && pnpm test:unit 2>&1 | tail -3         # spec-drift tests pass against the new docs/spec
```

## 4. H-04 — toolchain, Git identity, Docker (every member)

| Tool | Version | Notes |
|---|---|---|
| Git | 2.45+ | Windows: `core.autocrlf input`, `core.longpaths true` |
| GitHub CLI | latest | `gh auth login` |
| Docker Desktop | latest, Compose v2 | WSL 2 backend; ≥ 8 GB RAM, 4 CPUs, 60 GB disk for Docker; `docker login` (free Docker Hub account) |
| Node.js | **22 LTS** (`frontend/.nvmrc`) | nvm / fnm / volta |
| pnpm | **12.30.1** via Corepack | `corepack enable` |
| uv + Python | uv latest, Python 3.11 | Platform lane only |
| make | any | optional; every target is a short command |

```bash
git config --global user.name  "<Full Name>"
git config --global user.email "<email verified on your GitHub account>"
git config --global pull.rebase true
git config --global init.defaultBranch main
git config --global core.autocrlf input      # Windows only
git config --global core.longpaths true      # Windows only
git clone https://github.com/Moaz-Waell/WorkSim.git && cd WorkSim
git config core.hooksPath .githooks
bash infra/scripts/check_env.sh > local/check_env_<name>.txt 2>&1     # PowerShell: infra/scripts/check_env.ps1
cd frontend && corepack enable && pnpm install --frozen-lockfile && pnpm test:unit 2>&1 | tail -3
```

✅ Send: `check_env_<name>.txt`, the unit-test summary line, "email verified ✅", machine RAM, coding agent used.

## 5. H-05 — team-wide pinned skills and MCP (Moaz)

Branch `docs/H-05-agent-skills` (it changes protected paths, so it must be a `docs/` branch, DI-11). `.claude/settings.json` deny/ask rules are already in H-01b.

1. Keep the 11 UI skills (10 pinned in `skills-lock.json`, plus Impeccable 4.13.16, which has its own installer) and the Impeccable agents. Never run `npx skills update`.
2. Add the process skills at project scope, pinned to a reviewed commit: test-driven-development, systematic-debugging, verification-before-completion (`obra/superpowers` v7.1.0, commit `522986dabe61efd8bee711a6ffe30df679cf6195`).
3. Backend skills (FastAPI, SQLAlchemy, pytest) wait for Platform Phase 0; Markdown-only skills, pinned, named in the PR body.
4. Install for the agents in use: `npx skills@1.11.0 add "https://github.com/<owner/repo>#<commit>" --skill <name> -a claude-code -y` (no `-g`), by hand in a terminal: `.claude/settings.json` denies it to agents.
5. MCP (`.mcp.json`, and `.cursor/mcp.json` if Cursor is used): keep `playwright` (`@playwright/mcp@0.0.88`), `next-devtools` (`next-devtools-mcp@0.4.2`), `motion`; add `context7` as an HTTP server without a key. Exact versions, never `@latest`.
6. `.cursor/rules/00-project.mdc` ("follow `CLAUDE.md`").

✅ Verify (Moaz and Shahd after pulling `dev`): `npx skills@1.11.0 ls` (14 skills); `claude mcp list` shows playwright, next-devtools, motion, context7; then ask your agent at the repo root "use context7 — in Next.js 16.5, what is the default value of `experimental.agentUpgrade`?" (expected `'security'`).

## 6. Release `ws-gh`

```bash
# Shahd opens it: she merged last into dev, so her approval might not count ("approval of the most recent push")
git switch dev && git pull --ff-only origin dev
gh pr create --base main --head dev --title "release: gate GH [ws-gh]" --body "H-01a, H-01b, FU-032, H-03, S0b, H-05."
gh pr checks <N> --watch
# Moaz
gh pr review <N> --approve && gh pr merge <N> --merge         # merge commit, never squash into main
# Moaz
git fetch origin && git switch main && git pull --ff-only origin main
git tag -a ws-gh -m "Gate GH closed" && git push origin ws-gh
```
