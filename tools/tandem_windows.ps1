# Tandem Windows: Electron wrap of live/ AND UBT compile of the same kernel.
# Riders of the Nine Planes. See _playbooks/TANDEM_WINDOWS_BUILD_UE5_PLAYBOOK.md
# Do not run this in parallel with package_zips.py (32 GB freeze class).
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host '=== TANDEM WINDOWS: kernel copies must match ==='
$src = Join-Path $root 'tools\wasm\rider_kernel.c'
$ue  = Join-Path $root 'ue5\Source\RiderNinePlanes\Private\rider_kernel.c'
if ((Test-Path $src) -and (Test-Path $ue)) {
  $h1 = (Get-FileHash $src -Algorithm SHA256).Hash
  $h2 = (Get-FileHash $ue  -Algorithm SHA256).Hash
  if ($h1 -ne $h2) {
    Write-Host 'kernel drift: copying tools/wasm/rider_kernel.c -> ue5 Private/'
    Copy-Item $src $ue -Force
  } else {
    Write-Host 'kernel copies agree'
  }
} else {
  Write-Host 'kernel source missing — doctor that sitting'
}

Write-Host '=== TANDEM WINDOWS: floor 1 kernel wasm ==='
$wasm = Join-Path $root 'tools\build_wasm.ps1'
if (Test-Path $wasm) {
  powershell -ExecutionPolicy Bypass -File $wasm
}

Write-Host '=== TANDEM WINDOWS: floor 3 Electron portable ==='
Write-Host 'Music-weight: skip dist if you only needed dual zips. KEEP-FOREVER copy the exe beside old ones.'
if (Get-Command npm -ErrorAction SilentlyContinue) {
  if (-not (Test-Path (Join-Path $root 'node_modules\electron'))) {
    npm install --no-fund --no-audit
  }
  npm run dist
} else {
  Write-Host 'npm missing — Electron wrap skipped'
}

Write-Host '=== TANDEM WINDOWS: floor 2 UBT ==='
$uebat = 'C:\Program Files\Epic Games\UE_5.8\Engine\Build\BatchFiles\Build.bat'
$proj = Join-Path $root 'ue5\RiderNinePlanes.uproject'
if (Test-Path $uebat) {
  & $uebat RiderNinePlanesEditor Win64 Development "-Project=$proj" -NoUBA -MaxParallelActions=2
} else {
  Write-Host 'UE 5.8 Build.bat not found — UBT skipped (kernel still in tools/wasm/rider_kernel.c)'
}

Write-Host 'KEEP-FOREVER: copy dist-desktop exe beside previous versions, never overwrite.'
