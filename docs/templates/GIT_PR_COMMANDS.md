# Git & PR Command Patterns — WorkSim (copy-paste)

> Shell: **Git Bash** on Windows, any Bash on macOS/Linux. Type one command at a time if a paste gives "command not found" (hidden non-breaking spaces).
> WorkSim: repository `Moaz-Waell/WorkSim`, release prefix `ws`. Replace `<…>`. Never push to `dev`/`main` directly; never force-push a shared branch. No AI attribution in any message.

---

## 0. One-time per machine

```bash
git config --global user.name  "<Full Name>"
git config --global user.email "<email verified on your GitHub account>"
git config --global pull.rebase true
git config --global init.defaultBranch main
git config --global core.autocrlf input        # Windows only
git config --global core.longpaths true        # Windows only (pnpm paths > 260 chars)
gh auth login
# inside the repo, once per clone:
git config core.hooksPath .githooks            # local no-AI-attribution check (or: make hooks)
```

## A. Setup PR (human tasks H-03 / H-05)

```bash
git switch dev && git pull
git switch -c docs/H-03-project-docs           # or docs/H-05-agent-skills (protected paths → docs/ branch, DI-11)
# … add files …
git add -A
git status --short                             # check: no secrets, nothing unexpected
git commit -m "docs(docs): add project docs, templates and agent rules [H-03]"
git push -u origin docs/H-03-project-docs
gh pr create --base dev --title "docs(docs): project docs and agent kit [H-03]" \
  --body "Human task H-03. Docs only."
```

## B. Feature PR (every task — the agent usually runs this)

```bash
git fetch origin
git switch -c feat/<TASK_ID>-<slug> origin/dev
# … work, commit in small steps …
git add <paths>
git commit -m "feat(web): <imperative summary> [<TASK_ID>]"
# before pushing:
git fetch origin && git rebase origin/dev       # shared branch? use: git merge origin/dev
make preflight                                   # agent-docs, attribution, protected-paths
(cd frontend && pnpm verify)                     # the CI frontend job, line by line
git push -u origin feat/<TASK_ID>-<slug>
gh pr create --base dev --head feat/<TASK_ID>-<slug> \
  --title "feat(web): <title> [<TASK_ID>]" \
  --body-file .github/pull_request_template.md   # then edit the body on GitHub, or use --body "…"
gh pr checks --watch
# add CI results to the report, then:
git add docs/impl/reports/<TASK_ID>_REPORT.md
git commit -m "docs(docs): add CI results to <TASK_ID> report [<TASK_ID>]"
git push
```

## C. Review and merge (reviewer = code owner, not the author, not the last pusher)

```bash
gh pr view <PR#> --web                           # read the diff
gh pr checks <PR#> --watch                       # all checks that ran must be green
gh pr review <PR#> --approve
gh pr merge <PR#> --squash --delete-branch       # into dev: squash
```
Request changes instead: `gh pr review <PR#> --request-changes --body "<what and why>"`.
PR says "behind dev": `gh pr update-branch <PR#>` then wait for checks again.

## D. Live check on someone else's PR

```bash
git fetch origin
git switch feat/<TASK_ID>-<slug>                 # creates a local tracking branch
git pull
cd frontend && pnpm install --frozen-lockfile && pnpm verify && cd ..
# … run the report §4b steps, update §4b …
git add docs/impl/reports/<TASK_ID>_REPORT.md
git commit -m "docs(docs): live check results for <TASK_ID> [<TASK_ID>]"
git push
```
Now you are the last pusher: someone else approves and merges.

## E. Pair close (lane A) and wrap-up docs patch

Pair close (no protected files):

```bash
git fetch origin && git switch -c chore/ui-pair-<n>-close origin/dev
# fold frontend/ui-progress/<ID>.md fragments into frontend/UI_PROGRESS.md, delete the fragments
cd frontend && pnpm exec prettier --check . && pnpm test:unit && cd ..
git add -A && git commit -m "chore(docs): close UI pair <n> [P<x.y>, P<u.v>]"
git push -u origin chore/ui-pair-<n>-close
gh pr create --base dev --title "chore(docs): close UI pair <n>" --label pair-close --body "Fragments folded; FU renumbering: <table>."
```

Wrap-up docs patch (Architect's patch file, protected files):

```bash
git fetch origin
git switch -c docs/P<N>-wrapup origin/dev
git log --oneline -1                             # must match the SHA the patch was built on
git apply --index local/P<N>_wrapup.patch
diff CLAUDE.md AGENTS.md && echo IDENTICAL
git diff --cached --stat
git commit -m "docs: Phase <N> wrap-up (D-<xx>..D-<yy>) [P<N>-wrapup]"
git push -u origin docs/P<N>-wrapup
gh pr create --base dev --head docs/P<N>-wrapup \
  --title "docs: Phase <N> wrap-up [P<N>-wrapup]" --body "<summary>. Docs only."
```
`git apply` conflict (dev moved): `git restore --staged . && git checkout -- .`, unzip the fallback files, `git add <exact list>`, and check nothing newer was reverted.

## F. Release `dev` → `main` + tag

> Whoever merged last into `dev` opens the release PR, and the other lead approves and merges it: `protect-main` asks for approval by someone other than the last pusher. Swap "Lead" and "Co-lead" below when needed; the tag stays with the lead.

Lead:
```bash
git switch dev && git pull --ff-only origin dev
gh pr create --base main --head dev --title "release: Phase <N> (G<N+1>)" \
  --body "dev -> main after Gate G<N+1>."
gh pr checks <PR#> --watch
```
Co-lead:
```bash
gh pr review <PR#> --approve
gh pr merge <PR#> --merge                        # merge commit — never squash or rebase into main
```
Lead:
```bash
git fetch origin && git switch main && git pull --ff-only origin main
git log -1 --oneline main                        # the merge commit
git tag -a ws-phase-<N> -m "Phase <N>: <summary>"
git push origin ws-phase-<N>
git ls-remote --tags origin | grep ws-phase-<N>
git switch dev
```
Final release: also `git tag -a ws-submission -m "<milestone> submission"` on the same merge commit.

## G. Housekeeping

```bash
# Before judging any PR/task status (a stale checkout lies):
git fetch origin --prune && git switch dev && git pull --ff-only origin dev
gh pr list --state all --limit 20

# After your PR was squash-merged — never reuse the branch:
git branch -D feat/<TASK_ID>-<slug>

# Is this diff only line endings?
git diff --ignore-cr-at-eol --stat

# Count secret matches without printing them:
grep -rFc -- "$(cat infra/secrets/<name>)" <path> || true

# Fix an AI-attributed commit on YOUR unshared feature branch:
git rebase -i origin/dev                         # mark the commit "reword", remove the trailer
git push --force-with-lease                      # only on your own feature branch
# Branch already pulled by others? Start fresh instead:
git switch -c feat/<TASK_ID>-<slug>-v2 origin/dev && git cherry-pick <good-commits>

# Review a PR locally without checking out its branch:
git fetch origin refs/pull/<PR#>/head:pr<PR#>
git diff --stat origin/dev...pr<PR#>

# Interactive make targets inside an agent or script:
printf 'reset\n' | make reset
```
