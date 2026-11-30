#!/usr/bin/env bash
# tools/battery.sh — every harness, parity suite, self-check and audit, each with its WHOLE log kept.
# v8.74: the v8.73 battery lost a screens failure to a grep that saw nothing (AGENTIC_SESSION_HYGIENE §11).
# v12.26: RAM-aware tiered runner under gentle.py (Lane 1 Light bounded parallel, Midstride release, Lane 2 Heavy serial,
#         blue (X/Y) progress + red [PRE-NOTE: TIME-INTENSIVE] warnings).
#   bash tools/battery.sh [<out-dir>] [--tier light|heavy|all] [--shard K/M] [--no-gentle]
#   -> <out-dir>/<name>.log, <out-dir>/SUMMARY, and <out-dir>/GENTLE.log
set -uo pipefail

export PYTHONUTF8=1
export PATH="/usr/bin:/mingw64/bin:$PATH"
if ! python --version >/dev/null 2>&1; then
  if [ -x /d/toolchains/emsdk/python/3.13.3_64bit/python.exe ]; then
    export PATH="/d/toolchains/emsdk/python/3.13.3_64bit:$PATH"
  else
    echo "BATTERY STOP: no working Python interpreter" >&2
    exit 2
  fi
fi
command -v node >/dev/null 2>&1 || { echo "BATTERY STOP: node not found on PATH" >&2; exit 2; }

cd "$(dirname "$0")/.." || exit 2

ORIG_ARGS=("$@")
OUT=""
TIER="all"
SHARD=""
USE_GENTLE=1

while [ $# -gt 0 ]; do
  case "$1" in
    --tier)
      [ $# -ge 2 ] || { echo "usage: tools/battery.sh [<out-dir>] [--tier light|heavy|all] [--shard K/M] [--no-gentle]" >&2; exit 2; }
      TIER="$2"; shift 2 ;;
    --tier=*)
      TIER="${1#*=}"; shift ;;
    --shard)
      [ $# -ge 2 ] || { echo "usage: tools/battery.sh [<out-dir>] [--tier light|heavy|all] [--shard K/M] [--no-gentle]" >&2; exit 2; }
      SHARD="$2"; shift 2 ;;
    --shard=*)
      SHARD="${1#*=}"; shift ;;
    --no-gentle)
      USE_GENTLE=0; shift ;;
    -h|--help)
      echo "usage: bash tools/battery.sh [<out-dir>] [--tier light|heavy|all] [--shard K/M] [--no-gentle]"
      exit 0 ;;
    -*)
      echo "BATTERY STOP: unknown option: $1" >&2; exit 2 ;;
    *)
      if [ -z "$OUT" ]; then OUT="$1"; else echo "BATTERY STOP: unexpected argument: $1" >&2; exit 2; fi
      shift ;;
  esac
done

case "$TIER" in
  light|heavy|all) ;;
  *) echo "BATTERY STOP: invalid --tier '$TIER' (expected light|heavy|all)" >&2; exit 2 ;;
esac

SHARD_K=1
SHARD_M=1
if [ -n "$SHARD" ]; then
  if [[ ! "$SHARD" =~ ^([1-9][0-9]*)/([1-9][0-9]*)$ ]]; then
    echo "BATTERY STOP: invalid --shard '$SHARD' (expected K/M, e.g. 1/2)" >&2; exit 2
  fi
  SHARD_K="${BASH_REMATCH[1]}"
  SHARD_M="${BASH_REMATCH[2]}"
  if [ "$SHARD_K" -gt "$SHARD_M" ]; then
    echo "BATTERY STOP: invalid --shard '$SHARD' (K > M)" >&2; exit 2
  fi
fi

if [ -z "$OUT" ]; then
  if [ "$SHARD_M" -gt 1 ] || [ "$TIER" != "all" ]; then
    OUT="_out/battery-${TIER}${SHARD:+-shard-${SHARD_K}of${SHARD_M}}"
  else
    OUT="_out/battery"
  fi
fi
GENTLE_PY="D:/dps phaser projects/tools/gentle.py"
GENTLE_PY_POSIX="/d/dps phaser projects/tools/gentle.py"

# Single outer gentle envelope (`heavy.lock` is global; multi-shard slices pass `--share` so concurrent shards don't refuse).
if [ -z "${BATTERY_GENTLE:-}" ] && [ "$USE_GENTLE" -eq 1 ] && [ -f "$GENTLE_PY_POSIX" ]; then
  BASH_WIN=""
  if command -v cygpath >/dev/null 2>&1 && [ -n "${BASH:-}" ]; then
    BASH_WIN=$(cygpath -m "$BASH" 2>/dev/null || true)
  fi
  if [ -z "$BASH_WIN" ] && [ -f "/c/Program Files/Git/bin/bash.exe" ]; then
    BASH_WIN="C:/Program Files/Git/bin/bash.exe"
  fi
  [ -n "$BASH_WIN" ] || BASH_WIN="${BASH:-bash}"
  GENTLE_SHARE=()
  [ "$SHARD_M" -gt 1 ] && GENTLE_SHARE=(--share)
  export BATTERY_GENTLE=1
  exec python "$GENTLE_PY" run --preset test --release ${GENTLE_SHARE[@]+"${GENTLE_SHARE[@]}"} -- "$BASH_WIN" tools/battery.sh ${ORIG_ARGS[@]+"${ORIG_ARGS[@]}"}
fi

mkdir -p "$OUT" "$OUT/.rc"
: > "$OUT/SUMMARY"
: > "$OUT/GENTLE.log"

is_heavy_script() {
  local f="$1" base
  base=$(basename "$f" .mjs)
  case "$base" in
    ladder_harness|screens_harness|v1209_arcs_harness|siege_harness|v1220_harness|v1222_harness|v1225_harness|v1117_harness|stall_harness)
      return 0 ;;
  esac
  grep -qE 'game\.js|new[[:space:]]+Game\(|THREE\.WebGLRenderer|writeFile|createWriteStream|appendFile|electron|puppeteer|playwright' "$f" 2>/dev/null
}

RAW_LIGHT=()
RAW_HEAVY=()

for h in tools/*_harness.mjs; do
  [ -e "$h" ] || continue
  name=$(basename "$h" .mjs)
  if is_heavy_script "$h"; then
    RAW_HEAVY+=("node:$name:$h")
  else
    RAW_LIGHT+=("node:$name:$h")
  fi
done

for p in tools/*_parity.mjs; do
  [ -e "$p" ] || continue
  name=$(basename "$p" .mjs)
  if is_heavy_script "$p"; then
    RAW_HEAVY+=("node:$name:$p")
  else
    RAW_LIGHT+=("node:$name:$p")
  fi
done

RAW_LIGHT+=("node_fast:selfcheck:tools/selfcheck.mjs")
for a in orphan_audit wasm_audit interface_audit graft_audit unship_audit asset_audit shape_audit mountshape_audit; do
  RAW_LIGHT+=("node_fast:$a:tools/$a.mjs")
done
RAW_LIGHT+=("python:scope_check:tools/scope_check.py")

LANE1_ITEMS=()
LANE2_ITEMS=()
if [ "$TIER" = "light" ] || [ "$TIER" = "all" ]; then
  idx=0
  for item in ${RAW_LIGHT[@]+"${RAW_LIGHT[@]}"}; do
    if [ $((idx % SHARD_M)) -eq $((SHARD_K - 1)) ]; then
      LANE1_ITEMS+=("$item")
    fi
    idx=$((idx + 1))
  done
fi
if [ "$TIER" = "heavy" ] || [ "$TIER" = "all" ]; then
  idx=0
  HEAVY_FIRST=()
  HEAVY_LATER=()
  for item in ${RAW_HEAVY[@]+"${RAW_HEAVY[@]}"}; do
    if [ $((idx % SHARD_M)) -eq $((SHARD_K - 1)) ]; then
      case "$item" in
        *:ladder_harness:*|*:screens_harness:*)
          HEAVY_FIRST+=("$item") ;;
        *)
          HEAVY_LATER+=("$item") ;;
      esac
    fi
    idx=$((idx + 1))
  done
  LANE2_ITEMS=(${HEAVY_FIRST[@]+"${HEAVY_FIRST[@]}"} ${HEAVY_LATER[@]+"${HEAVY_LATER[@]}"})
fi

TOTAL=$(( ${#LANE1_ITEMS[@]} + ${#LANE2_ITEMS[@]} ))
DONE=0

emit_summary_blue() {
  local line="$1"
  printf '%s\n' "$line" >> "$OUT/SUMMARY"
  printf '\033[1;34m%s\033[0m\n' "$line"
}

emit_prenote_heavy() {
  local name="$1" upcoming="$2" lane2_start="${3:-0}" why=""
  case "$name" in
    ladder_harness)     why="multi-campaign retainer promotion sim, ~2-12m" ;;
    screens_harness)    why="79+ page full-Game UI & modal sweep, ~1-3m" ;;
    v1209_arcs_harness) why="27 seed/mount/plane Game boots, ~30-90s" ;;
    siege_harness)      why="full-field siege simulation up to 630s sim-time" ;;
    v1220_harness)      why="12 March siege conform simulations" ;;
    v1222_harness)      why="6 multi-level siege simulations" ;;
    v1225_harness)      why="fortress / composite siege verification" ;;
    *)
      if [ "$lane2_start" -eq 1 ]; then
        why="serialized Lane 2 full-Game phase starting, ${#LANE2_ITEMS[@]} checks"
      else
        return 0
      fi
      ;;
  esac
  local line="[PRE-NOTE: TIME-INTENSIVE] $name starting next ($why) ... (upcoming $upcoming/$TOTAL)"
  printf '%s\n' "$line" >> "$OUT/SUMMARY"
  printf '\033[1;31m%s\033[0m\n' "$line"
}

gentle_release() {
  local why="$1"
  [ "$USE_GENTLE" -eq 1 ] && [ -f "$GENTLE_PY_POSIX" ] || return 0
  printf '[%s] gentle release (%s)\n' "$(date +%H:%M:%S)" "$why" >> "$OUT/GENTLE.log"
  python "$GENTLE_PY" release 2>&1 | tr -d '\r' | tee -a "$OUT/GENTLE.log" || true
}

maybe_release_low_ram() {
  local why="$1" hr_out hr_line avail_str avail_tenths
  [ "$USE_GENTLE" -eq 1 ] && [ -f "$GENTLE_PY_POSIX" ] || return 0
  hr_out=$(python "$GENTLE_PY" headroom --per-gb 2.0 --floor-gb 3 2>&1 | tr -d '\r' || true)
  hr_line=$(printf '%s\n' "$hr_out" | head -n 1)
  [ -n "$hr_line" ] && printf '%s\n' "$hr_line" >> "$OUT/GENTLE.log"
  avail_str=$(printf '%s\n' "$hr_line" | sed -n 's/^GENTLE-HEADROOM \([0-9][0-9.]*\) GB.*/\1/p')
  if [[ "$avail_str" =~ ^([0-9]+)(\.([0-9]))? ]]; then
    avail_tenths=$(( 10#${BASH_REMATCH[1]} * 10 + 10#${BASH_REMATCH[3]:-0} ))
    if [ "$avail_tenths" -lt 50 ]; then
      gentle_release "low-ram ${avail_str}GB at $why"
    fi
  fi
}

run_item_to_log() {
  local kind="$1" name="$2" script="$3"
  case "$kind" in
    node)
      timeout 900 node --import ./tools/register_hooks.mjs "$script" > "$OUT/$name.log" 2>&1 ;;
    node_fast)
      timeout 300 node --import ./tools/register_hooks.mjs "$script" > "$OUT/$name.log" 2>&1 ;;
    python)
      timeout 300 python "$script" > "$OUT/$name.log" 2>&1 ;;
    *)
      return 2 ;;
  esac
}

emit_result() {
  local name="$1" c="$2" msg=""
  DONE=$((DONE + 1))
  msg=$( (grep -vE '^[[:space:]]+ok|^\[|MODULE_TYPE|Reparsing|eliminate|trace-warn|^[[:space:]]*$' "$OUT/$name.log" 2>/dev/null || true) | tail -2 | tr -d '\r' | tr '\n' ' ' | cut -c1-220 )
  emit_summary_blue "$name exit=$c :: $msg ($DONE/$TOTAL)"
}

run_sync() {
  local kind="$1" name="$2" script="$3" rc=0
  run_item_to_log "$kind" "$name" "$script" || rc=$?
  emit_result "$name" "$rc"
}

# ---- Lane 1: Light headless checks (bounded parallel) -----------------------
if [ "${#LANE1_ITEMS[@]}" -gt 0 ]; then
  WORKERS=1
  if [ "$USE_GENTLE" -eq 1 ] && [ -f "$GENTLE_PY_POSIX" ]; then
    hr_out=$(python "$GENTLE_PY" headroom --per-gb 1.0 --floor-gb 3 --most 4 2>&1 | tr -d '\r' || true)
    hr_line=$(printf '%s\n' "$hr_out" | head -n 1)
    [ -n "$hr_line" ] && printf '%s\n' "$hr_line" | tee -a "$OUT/GENTLE.log"
    WORKERS=$(printf '%s\n' "$hr_out" | tail -n 1)
  fi
  [[ "$WORKERS" =~ ^[1-9][0-9]*$ ]] || WORKERS=1
  if [ -n "${BATTERY_JOBS:-}" ] && [[ "${BATTERY_JOBS}" =~ ^[1-9][0-9]*$ ]]; then
    if [ "$USE_GENTLE" -eq 1 ] && [ -f "$GENTLE_PY_POSIX" ]; then
      [ "$BATTERY_JOBS" -lt "$WORKERS" ] && WORKERS="$BATTERY_JOBS"
    else
      WORKERS="$BATTERY_JOBS"
    fi
  fi
  [ "$WORKERS" -gt 4 ] && WORKERS=4
  [ "$WORKERS" -lt 1 ] && WORKERS=1

  if [ "$WORKERS" -eq 1 ]; then
    for item in "${LANE1_ITEMS[@]}"; do
      IFS=':' read -r kind name script <<< "$item"
      run_sync "$kind" "$name" "$script"
    done
  else
    HAS_WAIT_N=0
    if [ "${BASH_VERSINFO[0]:-0}" -gt 4 ] || { [ "${BASH_VERSINFO[0]:-0}" -eq 4 ] && [ "${BASH_VERSINFO[1]:-0}" -ge 3 ]; }; then
      HAS_WAIT_N=1
    fi
    ACTIVE_PIDS=()
    ACTIVE_IDXS=()
    ACTIVE_NAMES=()

    reap_done() {
      local progressed=1 i pid idx name rc
      local next_pids=() next_idxs=() next_names=()
      for i in "${!ACTIVE_PIDS[@]}"; do
        pid="${ACTIVE_PIDS[$i]}"
        idx="${ACTIVE_IDXS[$i]}"
        name="${ACTIVE_NAMES[$i]}"
        if ! kill -0 "$pid" 2>/dev/null; then
          wait "$pid" 2>/dev/null || true
          rc=$(tr -d '\r\n' < "$OUT/.rc/$idx.rc" 2>/dev/null || true)
          [[ "$rc" =~ ^[0-9]+$ ]] || rc=1
          emit_result "$name" "$rc"
          progressed=0
        else
          next_pids+=("$pid")
          next_idxs+=("$idx")
          next_names+=("$name")
        fi
      done
      ACTIVE_PIDS=(${next_pids[@]+"${next_pids[@]}"})
      ACTIVE_IDXS=(${next_idxs[@]+"${next_idxs[@]}"})
      ACTIVE_NAMES=(${next_names[@]+"${next_names[@]}"})
      return "$progressed"
    }

    l1_idx=0
    for item in "${LANE1_ITEMS[@]}"; do
      while [ "${#ACTIVE_PIDS[@]}" -ge "$WORKERS" ]; do
        if ! reap_done; then
          if [ "$HAS_WAIT_N" -eq 1 ]; then
            wait -n 2>/dev/null || true
          else
            wait "${ACTIVE_PIDS[0]}" 2>/dev/null || true
          fi
          reap_done || wait "${ACTIVE_PIDS[0]}" 2>/dev/null || true
        fi
      done
      IFS=':' read -r kind name script <<< "$item"
      : > "$OUT/.rc/$l1_idx.rc"
      (
        rc=0
        run_item_to_log "$kind" "$name" "$script" || rc=$?
        printf '%s\n' "$rc" > "$OUT/.rc/$l1_idx.rc"
      ) &
      ACTIVE_PIDS+=("$!")
      ACTIVE_IDXS+=("$l1_idx")
      ACTIVE_NAMES+=("$name")
      l1_idx=$((l1_idx + 1))
    done

    while [ "${#ACTIVE_PIDS[@]}" -gt 0 ]; do
      if ! reap_done; then
        if [ "$HAS_WAIT_N" -eq 1 ]; then
          wait -n 2>/dev/null || true
        else
          wait "${ACTIVE_PIDS[0]}" 2>/dev/null || true
        fi
        reap_done || wait "${ACTIVE_PIDS[0]}" 2>/dev/null || true
      fi
    done
  fi
fi

# ---- Midstride Checkpoint #1 + Lane 2: Heavy / mutating checks (serial) -----
if [ "${#LANE2_ITEMS[@]}" -gt 0 ]; then
  IFS=':' read -r _ next_name _ <<< "${LANE2_ITEMS[0]}"
  emit_prenote_heavy "$next_name" "$((DONE + 1))" 1
  gentle_release "pre-lane2"
  heavy_done=0
  for item in "${LANE2_ITEMS[@]}"; do
    IFS=':' read -r kind name script <<< "$item"
    run_sync "$kind" "$name" "$script"
    heavy_done=$((heavy_done + 1))
    if [ "$heavy_done" -lt "${#LANE2_ITEMS[@]}" ]; then
      IFS=':' read -r _ next_name _ <<< "${LANE2_ITEMS[$heavy_done]}"
      emit_prenote_heavy "$next_name" "$((DONE + 1))" 0
    fi
    if [ "$name" = "ladder_harness" ] || [ "$name" = "screens_harness" ]; then
      gentle_release "post-$name"
    elif [ $((heavy_done % 10)) -eq 0 ] && [ "$heavy_done" -lt "${#LANE2_ITEMS[@]}" ]; then
      maybe_release_low_ram "heavy-$heavy_done"
    fi
  done
fi

OK_CNT=$(grep -cE '^[^[:space:]]+ exit=0 ::' "$OUT/SUMMARY" || true)
NOT_CNT=$(grep -cE '^[^[:space:]]+ exit=-?[1-9][0-9]* ::' "$OUT/SUMMARY" || true)
emit_summary_blue "BATTERY DONE $OK_CNT ok / $NOT_CNT not"
[ "$NOT_CNT" -eq 0 ]
