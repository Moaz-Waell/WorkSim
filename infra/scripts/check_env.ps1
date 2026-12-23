# WorkSim H-04 toolchain check for Windows PowerShell. Run from the repo root:
#   powershell -ExecutionPolicy Bypass -File .\infra\scripts\check_env.ps1 *> check_env_<name>.txt
# Never prints secrets.

$Tools = @(
  @{ Name = 'git';      Cmd = 'git --version';                                 Expect = '2.45+' },
  @{ Name = 'gh';       Cmd = 'gh --version';                                  Expect = 'latest (gh auth login done)' },
  @{ Name = 'docker';   Cmd = "docker version --format '{{.Server.Version}}'"; Expect = 'engine running (WSL 2 backend)' },
  @{ Name = 'compose';  Cmd = 'docker compose version --short';                Expect = 'v2' },
  @{ Name = 'node';     Cmd = 'node -v';                                       Expect = 'v22.x (frontend/.nvmrc)' },
  @{ Name = 'corepack'; Cmd = 'corepack --version';                            Expect = 'bundled with node (corepack enable)' },
  @{ Name = 'pnpm';     Cmd = 'pnpm --version';                                Expect = '12.30.1 (packageManager)' },
  @{ Name = 'uv';       Cmd = 'uv --version';                                  Expect = 'latest' },
  @{ Name = 'make';     Cmd = 'make --version';                                Expect = 'any (scoop/choco), optional' }
)

$line = '-' * 60
"check_env (WorkSim) - $((Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ'))"
"os: $([System.Environment]::OSVersion.VersionString)"
$line
$ok = 0; $missing = 0
foreach ($t in $Tools) {
  $bin = $t.Cmd.Split(' ')[0]
  if (Get-Command $bin -ErrorAction SilentlyContinue) {
    $out = (Invoke-Expression "$($t.Cmd) 2>&1" | Select-Object -First 1) -join ' '
    '{0,-9} OK   {1}   (expected: {2})' -f $t.Name, $out, $t.Expect
    $ok++
  } else {
    '{0,-9} MISSING   (expected: {1})' -f $t.Name, $t.Expect
    $missing++
  }
}
if (Get-Command uv -ErrorAction SilentlyContinue) {
  "python    $(uv run --no-project --python 3.11 python --version 2>&1)   (expected: 3.11.x)"
}
$line
'git identity (must match an email VERIFIED on your GitHub account):'
"  user.name      = $(git config --global user.name)"
"  user.email     = $(git config --global user.email)"
"  core.autocrlf  = $(git config --global core.autocrlf)  (recommended: input)"
"  core.longpaths = $(git config --global core.longpaths)  (required: true)"
"  core.hooksPath = $(git config core.hooksPath)  (expected: .githooks)"
$line
$ramGB = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB)
"machine RAM: $ramGB GB  (<= 8 GB -> offline-verify + live-check rule)"
$lp = (Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem' -ErrorAction SilentlyContinue).LongPathsEnabled
"Windows long paths enabled: $lp  (required: 1)"
if (Get-Command docker -ErrorAction SilentlyContinue) {
  $mem = docker info --format '{{.MemTotal}}' 2>$null
  if ($mem) { "docker resources: $([math]::Round($mem / 1GB)) GB RAM, $(docker info --format '{{.NCPU}}') CPUs  (recommended: >= 8 GB, >= 4 CPUs)" }
  else { 'docker resources: docker not running' }
}
$line
"summary: $ok found, $missing missing"
