#!/usr/bin/env bash
# WorkSim H-04 toolchain check. Run from the repo root:
#   bash infra/scripts/check_env.sh > check_env_<name>.txt 2>&1
# Never prints secrets.
set -uo pipefail

# name | command that prints a version | expected
TOOLS=(
  "git|git --version|2.45+"
  "gh|gh --version|latest (gh auth login done)"
  "docker|docker version --format '{{.Server.Version}}'|engine running"
  "compose|docker compose version --short|v2"
  "node|node -v|v22.x (frontend/.nvmrc)"
  "corepack|corepack --version|bundled with node (corepack enable)"
  "pnpm|pnpm --version|12.30.1 (packageManager)"
  "uv|uv --version|latest"
  "python|uv run --no-project --python 3.11 python --version|3.11.x (uv python install 3.11)"
  "make|make --version|any"
)

line() { printf '%s\n' "------------------------------------------------------------"; }
ok=0; missing=0

echo "check_env (WorkSim) — $(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "os: $(uname -srm 2>/dev/null || echo unknown)"
line
for entry in "${TOOLS[@]}"; do
  IFS='|' read -r name cmd expect <<<"$entry"
  bin="${cmd%% *}"
  if command -v "$bin" >/dev/null 2>&1; then
    out="$(eval "$cmd" 2>&1 | head -n 1)"
    printf '%-9s OK   %s   (expected: %s)\n' "$name" "$out" "$expect"; ok=$((ok+1))
  else
    printf '%-9s MISSING   (expected: %s)\n' "$name" "$expect"; missing=$((missing+1))
  fi
done

line
echo "git identity (must match an email VERIFIED on your GitHub account):"
echo "  user.name      = $(git config --global user.name || echo '<not set>')"
echo "  user.email     = $(git config --global user.email || echo '<not set>')"
echo "  core.autocrlf  = $(git config --global core.autocrlf || echo '<not set>')  (Windows: input)"
echo "  core.longpaths = $(git config --global core.longpaths || echo '<not set>')  (Windows: true)"
echo "  pull.rebase    = $(git config --global pull.rebase || echo '<not set>')  (recommended: true)"
if git rev-parse --show-toplevel >/dev/null 2>&1; then
  echo "  core.hooksPath = $(git config core.hooksPath || echo '<not set>')  (expected: .githooks — run make hooks)"
fi

line
if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  mem=$(docker info --format '{{.MemTotal}}' 2>/dev/null || echo 0)
  cpus=$(docker info --format '{{.NCPU}}' 2>/dev/null || echo '?')
  echo "docker resources: $((mem/1024/1024/1024)) GiB RAM, ${cpus} CPUs  (recommended: >= 8 GiB, >= 4 CPUs)"
  if grep -q '^ *Username:' <<<"$(docker info 2>/dev/null)"; then echo "docker hub: logged in"; else echo "docker hub: not logged in (docker login — CGNAT pull limits)"; fi
else
  echo "docker resources: docker not running"
fi
if command -v free >/dev/null 2>&1; then
  echo "machine RAM: $(free -g | awk '/^Mem:/{print $2}') GiB  (<= 8 GiB -> offline-verify + live-check rule)"
elif command -v sysctl >/dev/null 2>&1 && sysctl -n hw.memsize >/dev/null 2>&1; then
  echo "machine RAM: $(( $(sysctl -n hw.memsize) / 1024 / 1024 / 1024 )) GiB"
fi
command -v df >/dev/null 2>&1 && echo "free disk (home): $(df -h "$HOME" | awk 'NR==2{print $4}')"

line
echo "summary: ${ok} found, ${missing} missing"
