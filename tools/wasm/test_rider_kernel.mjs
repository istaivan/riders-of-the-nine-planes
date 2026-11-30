/**
 * test_rider_kernel.mjs — parity harness for the Rider kernel.
 *
 * Asserts that live/src/rider-kernel.js (the JS twin) and
 * live/rider_kernel.wasm (clang, wasm32, freestanding) agree EXACTLY across an
 * exhaustive sweep of every input domain the game can produce.
 *
 * The twin is the fallback the browser uses when wasm is unavailable, so "they
 * agree" is a correctness requirement, not a nicety: a mismatch would mean the
 * game plays differently depending on whether a file loaded.
 *
 *   node tools/wasm/test_rider_kernel.mjs
 *
 * Exits 0 on full parity, 1 on the first divergence (with the inputs printed).
 * If the .wasm is absent it reports SKIP and exits 0 — the twin still runs.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const WASM = path.join(ROOT, 'live', 'rider_kernel.wasm');
const TWIN = path.join(ROOT, 'live', 'src', 'rider-kernel.js');

const { KERNEL: twin } = await import('file://' + TWIN.replace(/\\/g, '/'));

if (!fs.existsSync(WASM)) {
  console.log('SKIP  no live/rider_kernel.wasm yet — run tools/build_wasm.ps1.');
  console.log('      (The JS twin is the active backend; the game is unaffected.)');
  process.exit(0);
}

const bytes = fs.readFileSync(WASM);
const { instance } = await WebAssembly.instantiate(bytes, {});
const w = instance.exports;

let checks = 0;
const fails = [];

function eq(name, got, want, args) {
  checks++;
  if (got !== want) {
    fails.push(`${name}(${args.join(', ')})  wasm=${got}  twin=${want}`);
    if (fails.length > 8) throw new Error('too many divergences');
  }
}

// ── version ────────────────────────────────────────────────────────────────
eq('version', w.rk_version(), twin.version(), []);

// ── momentum: every gait x every momentum x every ceiling x both headings ──
for (let gait = 0; gait <= 3; gait++) {
  for (let mom = -1; mom <= 12; mom++) {
    eq('gait_gain', w.rk_gait_gain(gait, mom), twin.gait_gain(gait, mom), [gait, mom]);
    eq('gait_loss', w.rk_gait_loss(gait, mom), twin.gait_loss(gait, mom), [gait, mom]);
    for (let max = 1; max <= 9; max++) {
      for (const same of [0, 1]) {
        eq('step_momentum',
           w.rk_step_momentum(gait, mom, max, same),
           twin.step_momentum(gait, mom, max, same),
           [gait, mom, max, same]);
      }
    }
  }
}

// ── the arcana triangle: the old 6x6, plus the farther ring (ids 6..10) ──
for (let a = 0; a <= 10; a++) {
  for (let d = 0; d <= 10; d++) {
    eq('arcana_match', w.rk_arcana_match(a, d), twin.arcana_match(a, d), [a, d]);
    eq('arcana_permille', w.rk_arcana_permille(a, d), twin.arcana_permille(a, d), [a, d]);
  }
}

// ── damage: the full realistic domain ──────────────────────────────────────
for (let mom = 0; mom <= 10; mom++) {
  for (let pow = 0; pow <= 9; pow++) {
    for (let a = 0; a <= 10; a++) {
      for (let d = 0; d <= 10; d++) {
        eq('charge_damage',
           w.rk_charge_damage(mom, pow, a, d), twin.charge_damage(mom, pow, a, d),
           [mom, pow, a, d]);
      }
    }
    eq('trample_damage', w.rk_trample_damage(mom, 1, 2), twin.trample_damage(mom, 1, 2), [mom]);
  }
  for (let raw = 1; raw <= 30; raw++) {
    eq('incoming_damage', w.rk_incoming_damage(raw, mom), twin.incoming_damage(raw, mom), [raw, mom]);
  }
}

// ── progression ────────────────────────────────────────────────────────────
for (let lvl = 1; lvl <= 30; lvl++) {
  eq('xp_to_next', w.rk_xp_to_next(lvl), twin.xp_to_next(lvl), [lvl]);
}
for (let xp = 1; xp <= 25; xp++) {
  for (let depth = 1; depth <= 12; depth++) {
    for (let mom = 0; mom <= 8; mom++) {
      eq('kill_score', w.rk_kill_score(xp, depth, mom), twin.kill_score(xp, depth, mom), [xp, depth, mom]);
    }
  }
}
for (let depth = 1; depth <= 12; depth++) {
  for (let kills = 0; kills <= 40; kills += 3) {
    for (let grazes = 0; grazes <= 20; grazes += 2) {
      eq('plane_clear_score',
         w.rk_plane_clear_score(depth, kills, grazes),
         twin.plane_clear_score(depth, kills, grazes), [depth, kills, grazes]);
    }
  }
}

// ── world constants + generation ───────────────────────────────────────────
for (const n of ['map_width', 'map_height', 'plane_count', 'home_plane_count', 'mount_count', 'secret_permille']) {
  eq(n, w['rk_' + n](), twin[n](), []);
}
for (let depth = 0; depth <= 30; depth++) {
  eq('enemy_scale_permille', w.rk_enemy_scale_permille(depth), twin.enemy_scale_permille(depth), [depth]);
  for (const dens of [1000, 1100, 1150, 1200, 1250, 1300, 1350, 1400, 1500]) {
    eq('enemy_count', w.rk_enemy_count(depth, dens), twin.enemy_count(depth, dens), [depth, dens]);
  }
}

// ── the Seal ───────────────────────────────────────────────────────────────
for (let depth = 0; depth <= 30; depth++) {
  eq('ward_threshold', w.rk_ward_threshold(depth), twin.ward_threshold(depth), [depth]);
  for (let mom = 0; mom <= 10; mom++) {
    eq('ward_breaks', w.rk_ward_breaks(depth, mom), twin.ward_breaks(depth, mom), [depth, mom]);
  }
}

// ── report ─────────────────────────────────────────────────────────────────
if (fails.length) {
  console.error(`FAIL  ${fails.length} divergence(s) out of ${checks} checks:`);
  for (const f of fails) console.error('   ' + f);
  process.exit(1);
}
console.log(`PASS  wasm === twin across all ${checks.toLocaleString()} checks.`);
process.exit(0);
