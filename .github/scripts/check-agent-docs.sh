#!/usr/bin/env bash
# Fails if CLAUDE.md and AGENTS.md are not byte-identical.
# Fix locally with: make sync-agent-docs   (copies CLAUDE.md -> AGENTS.md)
set -euo pipefail

if [[ ! -f CLAUDE.md || ! -f AGENTS.md ]]; then
  echo "::error::CLAUDE.md and AGENTS.md must both exist at the repo root."
  exit 1
fi

if cmp -s CLAUDE.md AGENTS.md; then
  echo "agent-docs: CLAUDE.md and AGENTS.md are identical."
else
  echo "::error::CLAUDE.md and AGENTS.md differ. Run 'make sync-agent-docs' (or cp CLAUDE.md AGENTS.md) in a docs/* PR."
  diff -u AGENTS.md CLAUDE.md | head -n 40 || true
  exit 1
fi
