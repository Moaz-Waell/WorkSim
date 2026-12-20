#!/usr/bin/env bash
# Fails if any commit in the PR range, or the PR title/body, contains AI attribution:
#   - Co-Authored-By / Co-authored-by trailers naming an AI tool or bot
#   - "Generated with/by <AI tool>" lines or the robot-emoji footer
#   - AI session links / session trailers
#
# Usage (CI):    BASE_SHA=... HEAD_SHA=... PR_TITLE=... PR_BODY=... check-ai-attribution.sh
# Usage (hook):  check-ai-attribution.sh --message-file <path>
set -euo pipefail

TOOLS='claude|anthropic|cursor|copilot|gemini|antigravity|codex|openai|chatgpt|gpt-[0-9]|devin|aider|windsurf|codeium|tabnine|amazon q|\[bot\]'
PATTERNS=(
  "co-authored-by:.*(${TOOLS})"
  "generated (with|by) .*(${TOOLS}|ai\b)"
  "🤖"
  "claude-session:"
  "claude\.ai/(code|chat)"
  "noreply@anthropic\.com"
)

scan() {  # $1 = label, stdin = text
  local label="$1" text found=0
  text="$(cat)"
  for p in "${PATTERNS[@]}"; do
    if grep -qiE -- "$p" <<<"$text"; then
      echo "::error::AI attribution found in ${label} (pattern: ${p})"
      grep -niE -- "$p" <<<"$text" | head -n 5 | sed 's/^/    /'
      found=1
    fi
  done
  return $found
}

status=0

if [[ "${1:-}" == "--message-file" ]]; then
  # Strip comment lines that git adds to the editor template.
  grep -v '^#' "$2" | scan "commit message" || status=1
  exit $status
fi

: "${BASE_SHA:?BASE_SHA is required}"
: "${HEAD_SHA:?HEAD_SHA is required}"

while read -r sha; do
  [[ -z "$sha" ]] && continue
  git log -1 --format='%B' "$sha" | scan "commit ${sha:0:9}" || status=1
done < <(git rev-list "${BASE_SHA}..${HEAD_SHA}")

printf '%s' "${PR_TITLE:-}" | scan "PR title" || status=1
printf '%s' "${PR_BODY:-}"  | scan "PR body"  || status=1

if [[ $status -ne 0 ]]; then
  cat <<'MSG'

How to fix:
  - Commits: git rebase -i origin/dev  -> reword the commit(s), remove the trailer/footer,
    then push your FEATURE branch (git push --force-with-lease is fine on your own unshared
    feature branch; never on dev/main). Already shared? Start a fresh branch from dev and cherry-pick.
  - PR text: edit the PR title/body on GitHub (the check re-runs on "edited").
  - Remember: anything pushed to a PR stays visible under refs/pull/<N>/head. Prevent it at commit time.
MSG
  exit 1
fi
echo "no-ai-attribution: clean."
