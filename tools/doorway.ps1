# doorway.ps1 - NTFS doorway for exFAT game folders.
#
# Why: Muse 1.4.7 cannot read a workspace folder's identity on exFAT
# volumes (verified 2026-10-14: any folder on D: gives "workspace trust
# target is unavailable or changed" and "MCP configuration error ... its
# details could not be read (I/O error); MCP is disabled for this runtime").
# A real folder on NTFS whose children are junctions/symlinks into the game
# folder on D: gives Muse an NTFS root it can trust, so project rules and
# MCP load, while every byte of game work stays on D:.
#
# Usage:
#   doorway.ps1 -Resolve <cwd>
#     Prints the doorway path to cd into (building/syncing it first), or
#     prints nothing when <cwd> is already fine (system drive).
#   doorway.ps1 -GameRoot <path> [-DoorRoot <path>]
#     Builds/syncs the doorway and prints its path.
#
# Sync rules (every call, additive, never deletes game data):
#   - top-level dirs  -> junctions (no admin needed)
#   - top-level files -> symlinks (admin or Developer Mode); if that fails,
#     small files are copied and listed as COPY-ONLY warnings.
#   - real files that appeared in the doorway root (written during a Muse
#     session on C:) are moved back to D: and re-linked, so D: stays the
#     single archive. Divergences are printed as DOORWAY-WARN lines, never
#     silently resolved.

param(
  [string]$Resolve,
  [string]$GameRoot,
  [string]$DoorRoot
)
$ErrorActionPreference = 'Continue'

function Get-GameRoot([string]$Path) {
  $full = [IO.Path]::GetFullPath($Path)
  $prefix = 'D:\DPS Phaser Projects\'
  if ($full.StartsWith($prefix, [StringComparison]::OrdinalIgnoreCase)) {
    $rest = $full.Substring($prefix.Length)
    $leaf = ($rest -split '\\')[0]
    if ($leaf) { return (Join-Path 'D:\DPS Phaser Projects' $leaf) }
  }
  return $full.TrimEnd('\')
}

function Get-DoorRoot([string]$Root) {
  $prefix = 'D:\DPS Phaser Projects\'
  if ($Root.StartsWith($prefix, [StringComparison]::OrdinalIgnoreCase)) {
    $leaf = Split-Path $Root -Leaf
    return (Join-Path "$env:USERPROFILE\DPS" $leaf)
  }
  $h = [BitConverter]::ToString(
    [Security.Cryptography.SHA256]::Create().ComputeHash(
      [Text.Encoding]::UTF8.GetBytes($Root.ToLower()))).Replace('-','').Substring(0,8)
  $leaf = (Split-Path $Root -Leaf) -replace '[^\w\- ]','_'
  return (Join-Path "$env:USERPROFILE\DPS\_doorways" "$leaf-$h")
}

function Test-Reparse([string]$p) {
  return ([IO.File]::GetAttributes($p) -band [IO.FileAttributes]::ReparsePoint) -ne 0
}

function Sync-Doorway([string]$Root, [string]$Door) {
  New-Item -ItemType Directory -Force $Door | Out-Null

  # Move real files written into the doorway back to D: first.
  Get-ChildItem $Door -Force -File | Where-Object { -not (Test-Reparse $_.FullName) } | ForEach-Object {
    $dest = Join-Path $Root $_.Name
    if (Test-Path $dest) {
      Write-Host "DOORWAY-WARN: '$($_.Name)' exists as a real file in BOTH doorway and game root; left untouched for a human to merge." -ForegroundColor Yellow
    } else {
      Move-Item $_.FullName $dest
      Write-Host "DOORWAY: moved '$($_.Name)' from doorway back to D:."
    }
  }

  # Junction every top-level directory.
  Get-ChildItem $Root -Force -Directory | ForEach-Object {
    $link = Join-Path $Door $_.Name
    if (-not (Test-Path $link)) {
      cmd /c mklink /J "$link" "$($_.FullName)" 2>$null | Out-Null
    } elseif (-not (Test-Reparse $link)) {
      Write-Host "DOORWAY-WARN: doorway dir '$($_.Name)' is a real folder, not a junction; left untouched." -ForegroundColor Yellow
    }
  }

  # Symlink every top-level file (copy small ones if linking is not allowed).
  Get-ChildItem $Root -Force -File | ForEach-Object {
    $link = Join-Path $Door $_.Name
    if (-not (Test-Path $link)) {
      cmd /c mklink "$link" "$($_.FullName)" 2>$null | Out-Null
      if (-not (Test-Path $link)) {
        if ($_.Length -lt 5MB) {
          Copy-Item $_.FullName $link
          Write-Host "DOORWAY-WARN: COPY-ONLY '$($_.Name)' (file symlinks need admin or Developer Mode). Edits to the copy will NOT reach D:." -ForegroundColor Yellow
        } else {
          Write-Host "DOORWAY-WARN: '$($_.Name)' not linked (needs admin or Developer Mode); run doorway.ps1 once elevated to link it." -ForegroundColor Yellow
        }
      }
    }
  }
}

if ($Resolve) {
  $sys = $env:SystemDrive  # C:
  if ([IO.Path]::GetPathRoot([IO.Path]::GetFullPath($Resolve)) -ieq "$sys\") {
    return  # already on NTFS system drive: no doorway needed
  }
  $GameRoot = Get-GameRoot $Resolve
  if (-not $DoorRoot) { $DoorRoot = Get-DoorRoot $GameRoot }
}

if (-not $GameRoot -or -not (Test-Path $GameRoot)) {
  Write-Host "DOORWAY-WARN: game root not found: $GameRoot" -ForegroundColor Yellow
  return
}
$GameRoot = [IO.Path]::GetFullPath($GameRoot).TrimEnd('\')
if (-not $DoorRoot) { $DoorRoot = Get-DoorRoot $GameRoot }

Sync-Doorway $GameRoot $DoorRoot

if ($Resolve) {
  $rel = [IO.Path]::GetFullPath($Resolve).Substring($GameRoot.Length).TrimStart('\')
  if ($rel) { Write-Output (Join-Path $DoorRoot $rel) } else { Write-Output $DoorRoot }
} else {
  Write-Output $DoorRoot
}
