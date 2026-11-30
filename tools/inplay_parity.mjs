// tools/inplay_parity.mjs — V1190_IN_PLAY. The C twin of the plates' integer
// rules (tools/wasm/rider_poly_kernel.c rp_inplay_*) against the JavaScript
// that decides them (live/src/inplay.js over polybrag.js). JS is the
// authority; a disagreement here is a defect in the C.
//
//   node --import ./tools/register_hooks.mjs tools/inplay_parity.mjs
//   INPLAY_WASM=<path> ... to prove a scratch build before it is installed
import { readFileSync } from 'fs';
const path = process.env.INPLAY_WASM || new URL('../live/polyitch/pkg-clang/rider_poly_kernel.wasm', import.meta.url);
const { instance } = await WebAssembly.instantiate(readFileSync(path), {});
const X = instance.exports;
const IP = await import('../live/src/inplay.js');
const PB = await import('../live/src/polybrag.js');
let bad = 0, n = 0;
const fail = (m) => { if (bad++ < 12) console.log('  FAIL   ', m); };
for (const f of ['rp_inplay_prime', 'rp_inplay_lattice', 'rp_inplay_scale', 'rp_inplay_ward', 'rp_inplay_ice_turn']) {
  if (typeof X[f] !== 'function') { fail(`the shipped module does not export ${f}`); }
}
if (!bad) {
  const stub = (turn) => ({ turns: turn, _inplay: {} });
  for (let turn = 0; turn <= 400; turn++) {
    n++; if (!!X.rp_inplay_prime(turn) !== PB.isLatticePrimeStep(turn)) fail(`prime(${turn})`);
    for (const dmg of [1, 2, 3, 5, 7, 10, 13, 24, 25, 99, 125, 1000, 4096]) {
      n++; const js = IP.latticeBlow(stub(turn), dmg);
      const c = X.rp_inplay_lattice(dmg, turn, Math.round(PB.CARTULARY_EFFECTS.lattice.criticalMultiplier * 1000));
      if (js !== c) fail(`lattice(${dmg}, turn ${turn}): js ${js} c ${c}`);
    }
  }
  const num = Math.round(PB.calcMatchupDamageMultiplier(true) * 1000);
  for (let dmg = 1; dmg <= 5000; dmg++) {
    n++; const js = IP.matchupBlow(stub(1), dmg); const c = X.rp_inplay_scale(dmg, num, IP.KERNEL_ADVANTAGE);
    if (js !== c) fail(`matchup(${dmg}): js ${js} c ${c}`);
  }
  // the ward chain: every combination of what turns a blow
  const mk = (arms, foes, hp = 50) => ({ _inplay: {}, ascent: arms ? { arms: {} } : null,
    enemies: Array.from({ length: foes }, (_, i) => ({ x: 6, y: 4 + i, hp: 5 })), player: { x: 5, y: 5, hp, hpMax: 60, buffs: {} } });
  const keep = Math.round((1 - PB.CARTULARY_EFFECTS.planes.elementalResistRatio) * 1000);
  for (let dmg = 0; dmg <= 400; dmg++) for (const arms of [0, 1]) for (const foes of [0, 1, 2, 3]) for (const el of [0, 1]) for (const boss of [0, 1]) {
    n++;
    const js = IP.ward(mk(arms, foes), dmg, { src: el ? { arcana: 'ember' } : {}, boss: !!boss });
    const c = X.rp_inplay_ward(dmg, arms ? PB.calcCavalierACBonus() : 0, foes >= 2 ? PB.calcVoronoiThreatDodgeAC() : 0,
      el ? keep : 1000, boss ? PB.CARTULARY_EFFECTS['warden-skin'].flatDamageReduction : 0);
    if (js !== c) fail(`ward(${dmg}, arms ${arms}, foes ${foes}, elemental ${el}, boss ${boss}): js ${js} c ${c}`);
  }
  for (let s = 0; s <= 40; s++) {
    n++; const js = PB.calcIceTurnSpeed(s);
    const c = X.rp_inplay_ice_turn(s, Math.round(PB.CADASTRE_EFFECTS['lith-ice'].turnPreservationRatio * 1000));
    if (js !== c) fail(`ice(${s}): js ${js} c ${c}`);
  }
}
console.log(bad ? `INPLAY PARITY FAILED: ${bad} of ${n}` : `INPLAY PARITY OK: ${n} cases, C and JS agree`);
process.exit(bad ? 1 : 0);
