#!/usr/bin/env bash
# Fails if a PR changes a protected path from a branch that is not allowed to,
# or modifies / deletes a merged database migration (any branch).
#
# Allowed to change protected paths:
#   - branches starting with docs/   (the architect's wrap-up / kickoff / setup PRs)
#   - the head branch "dev"          (the dev -> main release PR)
#
# Env (set by the workflow):
#   BASE_SHA  base commit of the PR
#   HEAD_SHA  head commit of the PR
#   HEAD_REF  head branch name (github.head_ref)
#   PROTECTED_PATHS_FILE  optional, default .github/protected-paths.txt
set -euo pipefail

: "${BASE_SHA:?BASE_SHA is required}"
: "${HEAD_SHA:?HEAD_SHA is required}"
: "${HEAD_REF:?HEAD_REF is required}"
PATTERNS_FILE="${PROTECTED_PATHS_FILE:-.github/protected-paths.txt}"

# Merged migrations are append-only for every branch: add a new revision, never edit,
# rename or delete one (WorkSim plan §4.5; backend/ arrives in Platform Phase 0).
touched_migrations="$(git diff --name-status --diff-filter=MDR "$BASE_SHA" "$HEAD_SHA" -- backend/alembic/versions/)"
if [[ -n "$touched_migrations" ]]; then
  echo "::error::Merged migrations are immutable. Add a new revision instead."
  printf '%s\n' "$touched_migrations" | sed 's/^/  /'
  exit 1
fi

if [[ "$HEAD_REF" == docs/* || "$HEAD_REF" == "dev" ]]; then
  echo "protected-docs: branch '$HEAD_REF' may change protected paths."
  exit 0
fi

if [[ ! -f "$PATTERNS_FILE" ]]; then
  echo "::error::$PATTERNS_FILE not found."
  exit 1
fi

# Build one extended regex from the non-comment, non-empty lines.
regex="$(grep -vE '^\s*(#|$)' "$PATTERNS_FILE" | paste -sd '|' -)"
if [[ -z "$regex" ]]; then
  echo "protected-docs: no patterns configured."
  exit 0
fi

changed="$(git diff --name-only "$BASE_SHA" "$HEAD_SHA")"
# Reports written by agents are always allowed.
hits="$(printf '%s\n' "$changed" | grep -E "$regex" | grep -vE '^docs/impl/reports/' || true)"

if [[ -n "$hits" ]]; then
  echo "::error::Branch '$HEAD_REF' changes protected paths. Only docs/* branches (the architect's wrap-up PR) may change them."
  echo "Put your proposal in report section 9 instead. Protected files touched:"
  printf '%s\n' "$hits" | sed 's/^/  /'
  exit 1
fi

echo "protected-docs: no protected paths changed."
