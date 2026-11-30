#!/usr/bin/env bash
# V1130_SHIP_PATH — a non-login Git Bash must locate its own utilities.
export PATH="/usr/bin:/mingw64/bin:$PATH"
# The Windows Store execution alias is not executable in every worker.
# Use the installed Emscripten Python only when the usual interpreter fails.
if ! python --version >/dev/null 2>&1; then
  if [ -x /d/toolchains/emsdk/python/3.13.3_64bit/python.exe ]; then
    export PATH="/d/toolchains/emsdk/python/3.13.3_64bit:$PATH"
  else
    echo "SHIP STOP: no working Python interpreter"; exit 2
  fi
fi
export PYTHONDONTWRITEBYTECODE=1
# ============================================================================
# SHIP — the whole Z5 recipe as ONE prompted command line (v9.44, Claude).
#
#   & "C:\Program Files\Git\bin\bash.exe" tools/ship.sh 9.44
#
# Why: v9.28 and v9.38 each shipped as ~10 separately approved lines (zips,
# dist, portable, asar, depot, probe, receipt, roadmap ...) - and v9.10's
# hand-rolled chain ran PAST its first failure and rebuilt v9.00's exe from
# mid-v9.10 code. This script is the candidate `tools/ship.sh <ver>` from the
# Wonder playbook (2026-10-13h, 6c.3), made real:
#
#   1. PRE-FLIGHT: screens VERSION == package.json == linecount TALLY, the
#      minor never "x.x0" with a leading zero (9.00 -> 9.0.0 broke a depot),
#      the battery SUMMARY for this version exists and reads 0 not-ok, the
#      per-version asar verifier exists, and NO artefact of this version
#      exists yet (KEEP-FOREVER: abort, never overwrite).
#   2. Then each step in order, whole log to _out/ship-<ver>/, and it STOPS
#      at the first non-zero exit.
#
# It never deletes, never uploads, never passes --force. Douglas uploads.
# Run the battery first (routine, not Z5):  bash tools/battery.sh _out/battery-v<UV>
# ============================================================================
cd "$(dirname "$0")/.." || exit 2
# v9.86 — THE DOORWAY WAIVER (the one spot). Wonder launches through an NTFS
# doorway of symlinks into D: (playbook 6g.9); everything routine follows
# links happily EXCEPT electron-builder, whose file traversal does not
# follow directory symlinks — from the doorway it packed a 120-byte empty
# app.asar ("desktop/main.js was not found in this archive"). So: if the
# app dirs are links, re-root to the physical game folder they point at,
# and refuse BEFORE creating anything if they are still links after that.
if [ -L desktop ] || [ -L live ]; then
  REAL="$(cd -P desktop 2>/dev/null && pwd -P)"
  [ -n "$REAL" ] && cd "$(dirname "$REAL")" || exit 2
  echo "ship: doorway links resolved; building from $(pwd -P)"
fi
if [ -L desktop ] || [ -L live ]; then
  echo "SHIP STOP: desktop/ or live/ is still a symlink here ($(pwd -P)); electron-builder cannot pack through it - run the ship from the real game folder"; exit 3
fi
V="${1:-}"
RESUME=0
[ "${2:-}" = "--resume" ] && RESUME=1
[[ "$V" =~ ^[0-9]+\.[0-9]+$ ]] || { echo "usage: tools/ship.sh <major.minor> [--resume], e.g. 9.44"; exit 2; }
U="${V/./_}"; UV="${V/./}"
# v11.02 -- xx.xx names. The house name keeps two minor digits (11.02); semver
# may not lead with a zero, so package.json and electron-builder's exe carry
# the minor as an integer (11.2.0). PV is that semver everywhere below.
PV="${V%%.*}.$((10#${V#*.})).0"
LOG="_out/ship-v$U"; mkdir -p "$LOG"
STATUS_FILE="$LOG/SHIP_STATUS.txt"
status_blue() {
  local line="$1"
  printf '%s\n' "$line" >> "$STATUS_FILE"
  printf '\033[1;34m%s\033[0m\n' "$line"
}
status_prenote_red() {
  local line="$1"
  printf '%s\n' "$line" >> "$STATUS_FILE"
  printf '\033[1;31m%s\033[0m\n' "$line"
}
if [ $RESUME -eq 0 ] || [ ! -f "$STATUS_FILE" ]; then
  : > "$STATUS_FILE"
else
  status_blue "[$(date +%H:%M:%S)] --- resume v$V ---"
fi
SHIP_TOTAL=9
SHIP_DONE=0
export PYTHONUTF8=1

# ---- 1. pre-flight ---------------------------------------------------------
S=$(grep -o "export const VERSION = '[0-9.]*'" live/src/screens.js | grep -o "[0-9]*\.[0-9]*")
P=$(grep -o '"version": "[0-9.]*"' package.json | grep -o "[0-9]*\.[0-9]*\.[0-9]*")
T=$(grep -o "TALLY_VERSION = '[0-9.]*'" live/src/linecount.js | grep -o "[0-9]*\.[0-9]*")
echo "preflight: want=$V screens=$S package=$P tally=$T"
[ "$S" = "$V" ] && [ "$P" = "$PV" ] && [ "$T" = "$V" ] || { echo "SHIP STOP: version mismatch (package.json must be $PV)"; exit 3; }
[[ "${V#*.}" =~ ^[0-9][0-9]$ ]] || { echo "SHIP STOP: minor ${V#*.} is not two digits; the house names versions xx.xx (11.02, not 11.2)"; exit 3; }
SUM="_out/battery-v$UV/SUMMARY"
[ -f "$SUM" ] || { echo "SHIP STOP: no battery summary at $SUM - run tools/battery.sh _out/battery-v$UV first"; exit 3; }
grep -qE "^BATTERY DONE [1-9][0-9]* ok / 0 not" "$SUM" || { echo "SHIP STOP: battery not green:"; tail -3 "$SUM"; exit 3; }
[ -f "_out/verify_asar_v$UV.py" ] || { echo "SHIP STOP: write _out/verify_asar_v$UV.py (this version's markers) first"; exit 3; }
if [ $RESUME -eq 0 ]; then
  for f in "rider-of-the-nine-planes-v${U}-itch.zip" "rider-of-the-nine-planes-v${U}_FULL.zip" \
           "rider-of-the-nine-planes-v${U}_ARCHIVE_FULL.zip" "rider-of-the-nine-planes-v${U}-win-unpacked.zip" \
           "riders-of-the-nine-planes-v${U}-win64.exe" "dist-desktop/RidersOfTheNinePlanes-v${PV}-win64.exe"; do
    [ -e "$f" ] && { echo "SHIP STOP: KEEP-FOREVER - $f already exists"; exit 4; }
  done
fi
if tasklist 2>/dev/null | grep -qi "Riders of the Nine Planes"; then
  echo "SHIP STOP: a game instance is running (a lingering probe?) - close it first"; exit 5
fi
SHIP_DONE=$((SHIP_DONE + 1))
status_blue "[$(date +%H:%M:%S)] preflight exit=0 ($SHIP_DONE/$SHIP_TOTAL)"

# ---- 2. the recipe, stopping at the first failure ---------------------------
step() {  # step <name> <command...>
  local name="$1"; shift
  SHIP_DONE=$((SHIP_DONE + 1))
  if [ $RESUME -eq 1 ] && [ -f "$LOG/$name.log" ]; then
    if [ "$name" = "zips" ] && [ -f "rider-of-the-nine-planes-v${U}-itch.zip" ] && [ -f "rider-of-the-nine-planes-v${U}_FULL.zip" ] && grep -q "build(s) now on disk" "$LOG/zips.log"; then
      status_blue "[$(date +%H:%M:%S)] $name already done, skipping ($SHIP_DONE/$SHIP_TOTAL)"
      return 0
    fi
    if [ "$name" = "dist" ] && [ -f "dist-desktop/RidersOfTheNinePlanes-v${PV}-win64.exe" ] && [ -f "dist-desktop/win-unpacked/resources/app.asar" ] && python tools/check_portable.py "dist-desktop/RidersOfTheNinePlanes-v${PV}-win64.exe" >/dev/null 2>&1; then
      status_blue "[$(date +%H:%M:%S)] $name already done, skipping ($SHIP_DONE/$SHIP_TOTAL)"
      return 0
    fi
    if [ "$name" = "depot" ] && [ -f "rider-of-the-nine-planes-v${U}-win-unpacked.zip" ] && [ -f "riders-of-the-nine-planes-v${U}-win64.exe" ] && grep -q "^DEPOT " "$LOG/depot.log"; then
      status_blue "[$(date +%H:%M:%S)] $name already done, skipping ($SHIP_DONE/$SHIP_TOTAL)"
      return 0
    fi
  fi
  case "$name" in
    zips)  status_prenote_red "[PRE-NOTE: TIME-INTENSIVE] zips starting next (building 3 release ZIPs + 6 source bundles) ... (upcoming $SHIP_DONE/$SHIP_TOTAL)" ;;
    dist)  status_prenote_red "[PRE-NOTE: TIME-INTENSIVE] dist starting next (electron-builder packaging win-unpacked + portable .exe) ... (upcoming $SHIP_DONE/$SHIP_TOTAL)" ;;
    depot) status_prenote_red "[PRE-NOTE: TIME-INTENSIVE] depot starting next (packaging Steam depot win-unpacked.zip + win64.exe) ... (upcoming $SHIP_DONE/$SHIP_TOTAL)" ;;
    probe) status_prenote_red "[PRE-NOTE: TIME-INTENSIVE] probe starting next (muted Electron boot & self-check verification) ... (upcoming $SHIP_DONE/$SHIP_TOTAL)" ;;
  esac
  printf '\033[1;34m[%s] %s ... (%s/%s)\033[0m\n' "$(date +%H:%M:%S)" "$name" "$SHIP_DONE" "$SHIP_TOTAL"
  "$@" > "$LOG/$name.log" 2>&1
  local rc=$?
  status_blue "[$(date +%H:%M:%S)] $name exit=$rc ($SHIP_DONE/$SHIP_TOTAL)"
  [ $rc -eq 0 ] || { echo "SHIP STOP at $name ($SHIP_DONE/$SHIP_TOTAL) - read $LOG/$name.log"; tail -15 "$LOG/$name.log"; exit 10; }
}

budget() { (cd "D:/DPS Polyasset UE5 Tool" && python -m polyasset budget --path "D:/DPS Phaser Projects/Rider Of The Nine Planes" --write); }
probe() {  # muted, self-exiting; bounded so it can never linger
  RNP_PROBE=1 timeout 240 "dist-desktop/win-unpacked/Riders of the Nine Planes.exe" --mute-audio
}
step budget   budget
step zips     python tools/package_zips.py
step dist     npm run dist
step portable python tools/check_portable.py "dist-desktop/RidersOfTheNinePlanes-v${PV}-win64.exe"
step asar     python "_out/verify_asar_v$UV.py"
step depot    python tools/package_steam_depot.py
step probe    probe
if ! grep -qF "\"version\":\"$PV\"" "$LOG/probe.log"; then
  status_prenote_red "[$(date +%H:%M:%S)] probe verify exit=1 ($SHIP_DONE/$SHIP_TOTAL)"
  echo "SHIP STOP at probe ($SHIP_DONE/$SHIP_TOTAL) - expected \"version\":\"$PV\" missing in $LOG/probe.log"
  tail -15 "$LOG/probe.log"
  exit 10
fi
echo "probe reported: $(grep -m 1 -o '"version":"[0-9.]*"' "$LOG/probe.log")"
step receipt  python tools/release_receipt.py "$V"
cat "_out/release-v$U.sha256"
status_blue "SHIP DONE v$V ($SHIP_DONE/$SHIP_TOTAL) - nothing uploaded; Douglas uploads."
