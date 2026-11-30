// ============================================================================
// TOWN PARITY — does the C street planner stamp the same gate as the JS twin?
//
//   node tools/town_parity.mjs
//
// v5.55. generateTown now asks town_plan / town_check. This file instantiates
// the kernel itself so a node harness does not depend on the browser loader,
// and fails if the south gate disagrees — that is the hash drifting.
// ============================================================================
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateTown, SIZES } from '../live/src/town.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];
const ok = (m) => console.log(`  ok      ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${m}`); };

console.log('town parity — C street planner against the JS twin');
console.log('');

const wasi = new Proxy({}, { has: () => true, get: () => () => 0 });
const env = new Proxy({ memory: new WebAssembly.Memory({ initial: 256 }) }, {
  has: () => true, get: (t, k) => (k in t ? t[k] : () => 0),
});
const wasmPath = path.join(ROOT, 'live', 'polyitch', 'pkg-clang', 'c_module.wasm');
let exports = null;
try {
  const r = await WebAssembly.instantiate(await readFile(wasmPath), {
    env, Math, wasi_snapshot_preview1: wasi, wasi_unstable: wasi,
  });
  exports = r.instance.exports;
} catch (e) {
  fail(`c_module.wasm would not instantiate: ${e.message}`);
}

if (exports && typeof exports.town_plan === 'function') {
  let compared = 0;
  for (const size of Object.keys(SIZES)) {
    const S = SIZES[size];
    for (const seed of [1, 17, 512, 90210]) {
      const n = exports.town_plan(seed >>> 0, S.w, S.h, S.blocks, S.wall ? 1 : 0, S.plaza ? 1 : 0);
      const gx = exports.town_gate_x();
      const gy = exports.town_gate_y();
      const stranded = exports.town_check();
      const plan = generateTown(seed, { size, name: 'probe' });
      compared += 1;
      if (plan.gates[0].x !== gx || plan.gates[0].y !== gy) {
        fail(`${size}/${seed}: C gate ${gx},${gy} against JS ${plan.gates[0].x},${plan.gates[0].y}`);
      }
      if (stranded > 0) {
        fail(`${size}/${seed}: C reports ${stranded} stranded door(s) of ${n}`);
      }
    }
  }
  if (!problems.length) ok(`${compared} plans: south gate agrees, C stranded is 0`);
} else if (exports) {
  fail('c_module.wasm loaded but has no town_plan — the street planner is not in this build');
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} town-parity problem(s)`);
  process.exit(1);
}
console.log('town parity: the kernel stamps the same gate the player walks in by.');
process.exit(0);
