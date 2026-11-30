// ============================================================================
// WAT PARITY — the hand-written WebAssembly against the JS it is the
// reference for.
//
//   node tools/wat_parity.mjs
//
// v4.95. `wat/mix.wat` is the first module in this project written directly in
// WebAssembly text, and it exists because five languages here each spell
// wrapping 32-bit multiply differently and are required to agree byte for
// byte. In WAT there is nothing to spell: `i32.mul` wraps because that is what
// `i32.mul` does.
//
// A reference nobody checks is an opinion, so this drives the assembled module
// against `lineage.js`'s `mix` over a large sweep and asserts they never
// differ — and then asserts the properties the world actually depends on:
// that the pair hash is UNORDERED, that the seed matters, and that a rotate by
// zero is a rotate by zero (the case every hand-rolled JS rotate gets right
// only by accident and every C one gets wrong outright).
// ============================================================================
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };

console.log('wat parity — the machine against the language');
console.log('');

const bytes = await readFile(path.join(ROOT, 'wat', 'mix.wasm'));
const { instance } = await WebAssembly.instantiate(bytes);
const w = instance.exports;

// --- THE MODULE VOUCHES FOR ITSELF FIRST -----------------------------------
if (w.rp_mix_selftest() !== 1) fail('the module says it is not itself');
else ok(`mix.wasm is ${bytes.length} bytes and passes its own vectors`);

// --- AND THEN AGAINST THE LANGUAGE -----------------------------------------
// The JS reference, copied from `lineage.js` — deliberately copied rather than
// imported, so that a change to the module cannot silently change the thing
// it is being checked against. If these two drift, that is the finding.
function jsMix(seed, a, b) {
  let h = ((seed | 0) ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (a | 0), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (b | 0), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}

{
  let checked = 0;
  let wrong = 0;
  let firstBad = null;
  const seeds = [0, 1, 7, 1234, 65535, 0x7fffffff, -1, -12345, 0x9e3779b9 | 0];
  for (const s of seeds) {
    for (let a = -40; a <= 40; a++) {
      for (let b = -40; b <= 40; b++) {
        const mine = w.rp_mix(s, a, b) >>> 0;
        const theirs = jsMix(s, a, b) >>> 0;
        checked += 1;
        if (mine !== theirs) {
          wrong += 1;
          if (!firstBad) firstBad = { s, a, b, mine, theirs };
        }
      }
    }
  }
  if (wrong) {
    fail(`${wrong} of ${checked} disagree — first at seed ${firstBad.s} `
       + `(${firstBad.a}, ${firstBad.b}): wasm ${firstBad.mine} vs js ${firstBad.theirs}`);
  } else {
    ok(`${checked} mixes agree exactly with lineage.js across ${seeds.length} seeds, `
     + 'including negative inputs and the sign boundary');
  }
}

// --- THE PROPERTY THE WORLD DEPENDS ON -------------------------------------
// Both sides of a border must hash the same without meeting, or a gate is cut
// on one tile from the east and a different tile from the west.
{
  let bad = 0;
  for (let s = 0; s < 64; s++) {
    for (let x = 0; x < 54; x++) {
      for (let y = 0; y < 54; y++) {
        if (w.rp_edge_hash(s, x, y) !== w.rp_edge_hash(s, y, x)) bad += 1;
      }
    }
  }
  if (bad) fail(`${bad} borders hash differently depending which side you stand on`);
  else ok('186,624 ordered pairs hash the same as their reverse — the border agrees');
}

{
  let same = 0;
  for (let x = 0; x < 40; x++) {
    if (w.rp_edge_hash(1, x, x + 1) === w.rp_edge_hash(2, x, x + 1)) same += 1;
  }
  if (same > 1) fail(`${same} borders ignore the seed entirely`);
  else ok('and the seed really moves them, so two journeys are two worlds');
}

{
  let neg = 0;
  for (let s = -2000; s < 2000; s += 7) if (w.rp_edge_hash(s, 3, 9) < 0) neg += 1;
  if (neg) fail(`${neg} hashes came back negative, which indexes backwards`);
  else ok('every hash is non-negative — the sign bit is masked in the module, once');
}

// --- THE ROTATE, WHICH IS THE POINT ----------------------------------------
// `(x << n) | (x >>> (32 - n))` is the universal hand-rolled rotate. At n = 0
// it shifts by 32; JS defines that as a shift by 0 and gets the right answer
// by accident, and C calls it undefined behaviour. WebAssembly has the
// instruction.
{
  let bad = 0;
  for (let x of [1, -1, 0x80000000 | 0, 0x0f0f0f0f, 123456789]) {
    for (let k = 0; k < 32; k++) {
      const round = w.rp_rotr(w.rp_rotl(x, k), k) | 0;
      if (round !== (x | 0)) bad += 1;
    }
  }
  if (bad) fail(`${bad} rotations do not round-trip`);
  else ok('160 rotate/unrotate pairs round-trip exactly, n = 0 included');

  if ((w.rp_rotl(1, 0) | 0) !== 1) fail('rotate by zero is not the identity');
  else ok('rotl(x, 0) === x, which is the case the hand-rolled version fluffs');
}

{
  const counts = [[0, 0], [1, 1], [255, 8], [-1, 32], [0x80000000 | 0, 1]];
  const bad = counts.filter(([x, c]) => w.rp_popcount(x) !== c);
  if (bad.length) fail(`popcount is wrong for ${bad.length} inputs`);
  else ok('popcount matches on all five boundary cases, as one instruction');
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} wat parity problem(s)`);
  process.exit(1);
}
console.log('wat parity: the language and the machine agree, and the machine is the reference.');
process.exit(0);
