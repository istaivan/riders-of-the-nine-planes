<#
  build_wasm.ps1 — compile tools/wasm/rider_kernel.c to WebAssembly.

  The kernel is pure integer arithmetic with no libm and no allocation, so the
  wasm build is fully freestanding: no imports at all. That is what makes it
  byte-exact against the JS twin in live/src/rider-kernel.js.

  Prereq: LLVM (clang + wasm-ld), resident at C:\Program Files\LLVM\bin.
  See ..\_playbooks\TOOLCHAIN_REGISTRY.md — ONE machine-wide copy; do not
  reinstall per project.

  Output: live/rider_kernel.wasm
  The loader live/rider-wasm.js prefers it and falls back to the twin.
#>
param([string]$Root = (Split-Path -Parent $PSScriptRoot))
$ErrorActionPreference = 'Stop'
function Say($m, $c = 'Gray') { Write-Host $m -ForegroundColor $c }

$src = Join-Path $Root 'tools\wasm\rider_kernel.c'
$out = Join-Path $Root 'live\rider_kernel.wasm'
if (-not (Test-Path $src)) { Say "missing $src" Red; exit 1 }

if (-not (Get-Command clang -ErrorAction SilentlyContinue)) {
  $llvm = 'C:\Program Files\LLVM\bin'
  if (Test-Path (Join-Path $llvm 'clang.exe')) { $env:PATH = "$llvm;$env:PATH" }
  else {
    Say 'clang not found. Install LLVM (see _playbooks/TOOLCHAIN_REGISTRY.md):' Yellow
    Say '    winget install --id LLVM.LLVM -e' Yellow
    Say '(The game still runs now via the JS twin fallback.)' Yellow
    exit 1
  }
}

# Every public entry point must be exported explicitly under -nostdlib.
$exports = @(
  'rk_version',
  'rk_gait_gain', 'rk_gait_loss', 'rk_step_momentum',
  'rk_arcana_match', 'rk_arcana_permille',
  'rk_charge_damage', 'rk_trample_damage', 'rk_incoming_damage',
  'rk_xp_to_next', 'rk_kill_score', 'rk_plane_clear_score',
  'rk_map_width', 'rk_map_height', 'rk_plane_count', 'rk_home_plane_count', 'rk_mount_count',
  'rk_secret_permille', 'rk_enemy_count', 'rk_enemy_scale_permille',
  'rk_ward_threshold', 'rk_ward_breaks'
) | ForEach-Object { "-Wl,--export=$_" }

# ---------------------------------------------------------------------------
# THE EXPORT LIST IS DERIVED, NOT TYPED. v5.50.
#
# The list above was hand-maintained, and `rider_poly_kernel.c` grew fifteen
# functions across several versions that were never added to it. They compiled.
# They were committed. They were BRIDGED — fifteen entries in polyglot.js
# pointing at them — and the shipped module did not export a single one, so
# every one of those bridges fell through to its JavaScript twin, silently,
# for as long as it had existed.
#
# A hand-maintained list of what to export is the same defect this project has
# found a dozen times in other coats: a table that silently covers less than it
# claims. So the list is read OUT OF THE SOURCE, and a function that exists is
# a function that ships.
# ---------------------------------------------------------------------------
$derived = @()
foreach ($file in @($src)) {
  if (-not (Test-Path $file)) { continue }
  Select-String -Path $file -Pattern '^(?:int|unsigned int|float|void)\s+(r[kp]_[a-z_0-9]+)\s*\(' -AllMatches |
    ForEach-Object { $_.Matches } | ForEach-Object { $derived += $_.Groups[1].Value }
}
$derived = $derived | Sort-Object -Unique
if ($derived.Count -gt 0) {
  $missing = $derived | Where-Object { $exports -notcontains "-Wl,--export=$_" }
  if ($missing.Count -gt 0) {
    Say ("  deriving {0} export(s) the hand list did not have: {1}" -f $missing.Count, ($missing -join ' ')) Yellow
  }
  $exports = $derived | ForEach-Object { "-Wl,--export=$_" }
  Say ("  exporting {0} symbols, read out of the source" -f $derived.Count) DarkGray
}

$clangArgs = @(
  '--target=wasm32', '-O3', '-nostdlib', '-ffreestanding',
  '-Wl,--no-entry', '-Wl,--strip-all'
) + $exports + @('-o', $out, $src)

Say "clang $($clangArgs -join ' ')" DarkGray
& clang @clangArgs
if ($LASTEXITCODE -ne 0) { Say 'wasm build FAILED' Red; exit 1 }
Say ("OK  {0}  ({1:N0} bytes)" -f $out, (Get-Item $out).Length) Green

Say 'verifying parity against the JS twin...' Gray
& node (Join-Path $Root 'tools\wasm\test_rider_kernel.mjs')
if ($LASTEXITCODE -ne 0) { Say 'PARITY FAILED — wasm and twin disagree.' Red; exit 1 }
Say 'wasm === twin. Loader live/rider-wasm.js will prefer the native build.' Green
