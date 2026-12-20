# WorkSim — helper targets (Git Bash on Windows, any Bash elsewhere).
# No make? Run the command under each target by hand.

SHELL := bash
.DEFAULT_GOAL := help
FE := frontend

.PHONY: help hooks sync-agent-docs check-agent-docs check-attribution check-protected preflight \
        fe-install fe-dev fe-verify fe-unit fe-browser fe-visual-update fe-format-check

help:  ## List targets
	@grep -hE '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) | sort | awk 'BEGIN{FS=":.*?## "}{printf "  %-18s %s\n", $$1, $$2}'

# ── Repo guards (same scripts as CI) ───────────────────────────────────────
hooks:  ## Enable the local commit-msg hook (no AI attribution) — once per clone
	git config core.hooksPath .githooks
	@echo "hooks enabled (.githooks)"

sync-agent-docs:  ## Copy CLAUDE.md -> AGENTS.md (docs/* branches only)
	cp CLAUDE.md AGENTS.md
	@echo "AGENTS.md updated"

check-agent-docs:  ## CI job agent-docs
	bash .github/scripts/check-agent-docs.sh

check-attribution:  ## CI job no-ai-attribution, on your branch vs origin/dev
	git fetch -q origin dev
	BASE_SHA=$$(git merge-base origin/dev HEAD) HEAD_SHA=$$(git rev-parse HEAD) \
	  bash .github/scripts/check-ai-attribution.sh

check-protected:  ## CI job protected-docs, on your branch vs origin/dev
	git fetch -q origin dev
	BASE_SHA=$$(git merge-base origin/dev HEAD) HEAD_SHA=$$(git rev-parse HEAD) \
	  HEAD_REF=$$(git branch --show-current) bash .github/scripts/check-protected-docs.sh

preflight: check-agent-docs check-attribution check-protected  ## All repo guards before opening a PR

# ── Frontend (UI lane) ─────────────────────────────────────────────────────
fe-install:  ## pnpm install --frozen-lockfile in frontend/
	cd $(FE) && pnpm install --frozen-lockfile

fe-dev:  ## Next.js dev server (mock API)
	cd $(FE) && pnpm dev

fe-verify:  ## Everything CI's frontend job runs (needs Docker for visual specs)
	cd $(FE) && pnpm exec prettier --check . && pnpm verify

fe-unit:  ## Vitest only
	cd $(FE) && pnpm test:unit

fe-browser:  ## Playwright: e2e + axe + visual (Docker)
	cd $(FE) && pnpm test:browser

fe-visual-update:  ## Rewrite visual baselines in the Playwright Docker image (review every image)
	cd $(FE) && pnpm test:visual:update

fe-format-check:  ## Prettier check
	cd $(FE) && pnpm exec prettier --check .

# ── Stack (Platform Phase 0 fills these in) ────────────────────────────────
# keys:   ## Generate per-machine secrets into infra/secrets/ (run BEFORE the first up)
# up:     ## docker compose up (NFR-28: one command)
# down / reset / smoke / be-test / openapi
