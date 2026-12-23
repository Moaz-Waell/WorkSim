#!/usr/bin/env bash
# Prints area=true|false lines for $GITHUB_OUTPUT (used by .github/workflows/ci.yml).
# Env: BASE_SHA, HEAD_SHA. A new-branch push (no base) runs every area.
set -euo pipefail
if [[ -z "${BASE_SHA:-}" || "$BASE_SHA" =~ ^0+$ ]] || ! git cat-file -e "${BASE_SHA}^{commit}" 2>/dev/null; then
  for a in frontend backend sandbox infra; do echo "$a=true"; done
  exit 0
fi
files="$(git diff --name-only "$BASE_SHA" "$HEAD_SHA")"
has() { grep -qE "$1" <<<"$files" && echo true || echo false; }
ci='|^\.github/workflows/ci\.yml$|^\.github/scripts/changed-areas\.sh$'
echo "frontend=$(has '^frontend/|^docs/spec/|^DESIGN\.md$|^PRODUCT\.md$'"$ci")"
echo "backend=$(has '^backend/|^docs/spec/'"$ci")"
echo "sandbox=$(has '^infra/sandbox/|^backend/src/worksim/infrastructure/adapters/sandbox/'"$ci")"
echo "infra=$(has '^infra/|^compose\.yaml$'"$ci")"
