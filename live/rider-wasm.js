/* rider-wasm.js — native WASM loader for the Rider rules kernel.
 *
 * Instantiates live/rider_kernel.wasm and rebinds window.RIDER_KERNEL.* to the
 * native exports. The kernel is pure integer arithmetic with NO imports, so the
 * native results are byte-identical to the JS twin in live/src/rider-kernel.js
 * (asserted by tools/wasm/test_rider_kernel.mjs across 10,482 checks) — this is
 * a speed change and an "is the C real?" proof, never a behaviour change.
 *
 * Load order: AFTER main.js has created window.RIDER_KERNEL (the twin must
 * exist to fall back to). If anything at all goes wrong — no WebAssembly, a
 * file:// origin that blocks fetch, a missing .wasm, an ABI-version mismatch —
 * the twin simply keeps running and the game is unaffected.
 */
(function () {
  'use strict';

  const EXPECTED_ABI = 78;   // the RULES ABI, not the game version

  function bind() {
    const K = window.RIDER_KERNEL;
    if (!K) { setTimeout(bind, 60); return; }        // module not evaluated yet
    if (typeof WebAssembly !== 'object' || typeof fetch !== 'function') return;

    fetch('./rider_kernel.wasm').then((r) => {
      if (!r.ok) throw new Error('no wasm (' + r.status + ')');
      return r.arrayBuffer();
    }).then((bytes) => WebAssembly.instantiate(bytes, {})).then(({ instance }) => {
      const ex = instance.exports;
      if (typeof ex.rk_version !== 'function') throw new Error('missing exports');

      const abi = ex.rk_version();
      if (abi !== EXPECTED_ABI) {
        // A stale .wasm beside fresh JS would silently change the rules.
        // Refuse it loudly and keep the twin.
        console.warn(`[rider-wasm] ABI ${abi} != expected ${EXPECTED_ABI}; keeping JS twin.`);
        return;
      }

      // Every kernel entry point, twin name -> native name.
      const MAP = {
        version: 'rk_version',
        gait_gain: 'rk_gait_gain',
        gait_loss: 'rk_gait_loss',
        step_momentum: 'rk_step_momentum',
        arcana_match: 'rk_arcana_match',
        arcana_permille: 'rk_arcana_permille',
        charge_damage: 'rk_charge_damage',
        trample_damage: 'rk_trample_damage',
        incoming_damage: 'rk_incoming_damage',
        xp_to_next: 'rk_xp_to_next',
        kill_score: 'rk_kill_score',
        plane_clear_score: 'rk_plane_clear_score',
        map_width: 'rk_map_width',
        map_height: 'rk_map_height',
        plane_count: 'rk_plane_count',
        home_plane_count: 'rk_home_plane_count',
        mount_count: 'rk_mount_count',
        secret_permille: 'rk_secret_permille',
        enemy_count: 'rk_enemy_count',
        enemy_scale_permille: 'rk_enemy_scale_permille',
        ward_threshold: 'rk_ward_threshold',
        ward_breaks: 'rk_ward_breaks',
      };

      // Spot-check a few values against the twin BEFORE swapping. Cheap
      // insurance against a build that exports the right names and the wrong
      // maths.
      const probes = [
        ['charge_damage', [5, 4, 1, 2]],
        ['step_momentum', [2, 2, 7, 1]],
        ['ward_threshold', [9]],
        ['kill_score', [8, 4, 5]],
        ['enemy_count', [6, 1250]],
        ['arcana_match', [6, 7]], // V1181_FARTHER — a stale wasm answers 0; the twin keeps the ring
      ];
      for (const [fn, args] of probes) {
        const native = ex[MAP[fn]].apply(null, args);
        const js = K[fn].apply(K, args);
        if (native !== js) {
          console.warn(`[rider-wasm] probe mismatch on ${fn}(${args}); keeping JS twin.`);
          return;
        }
      }

      for (const [jsName, wasmName] of Object.entries(MAP)) {
        if (typeof ex[wasmName] === 'function') K[jsName] = ex[wasmName];
      }
      K.backend = 'wasm';
      console.info('[rider-wasm] native kernel active (C99 → wasm32, ABI ' + abi + ').');
    }).catch((err) => {
      console.info('[rider-wasm] ' + err.message + '; JS twin remains active.');
    });
  }

  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', bind);
  else setTimeout(bind, 0);
})();
