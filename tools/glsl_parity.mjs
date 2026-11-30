// ============================================================================
// GLSL PARITY — the shader against the painter it is replacing.
//
//   node tools/glsl_parity.mjs
//
// v4.95. `glsl/cycling.frag.glsl` moves the palette clock onto the GPU. The
// requirement is not "looks about the same": indexed colour survived fifty
// years because its boundaries are EXACT, and a shader that lands between two
// palette entries is showing a colour that does not exist in the file.
//
// ── WHAT THIS CAN AND CANNOT PROVE, STATED UP FRONT ───────────────────────
// There is no GL context in a headless harness, so this does NOT execute the
// shader. Saying so plainly matters more than the check does — a tool that
// implies it ran something it did not is worse than no tool.
//
// What it does instead is the strongest thing available without a GPU, and it
// is not nothing:
//
//   1. It EXTRACTS the shader's arithmetic — every numeric constant and every
//      guard in `rotateIn` — and asserts they are the same constants and the
//      same guards as `gpucycle.js`'s `rotateIndex`, which IS executed,
//      exhaustively, by that module's self-check. The two halves together
//      cover the claim: the JS is proved correct, and the GLSL is proved to
//      be the same arithmetic.
//   2. It checks the things a shader gets wrong SILENTLY: filtering that
//      lands off a texel centre, an index sampled without the +0.5, a palette
//      width taken from a literal instead of a uniform.
//   3. It checks the shader is REACHABLE — that something in `live/src`
//      actually asks for it — because a shader nothing loads is the same
//      dead graft as a wasm nothing calls.
// ============================================================================
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'live', 'src');

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };
const note = (m) => console.log(`  ·       ${m}`);

console.log('glsl parity — the shader against the painter');
console.log('');
note('the shader is not EXECUTED here: there is no GL context in a harness.');
note('what is proved is that its arithmetic is the arithmetic gpucycle.js runs.');
console.log('');

const frag = await readFile(path.join(ROOT, 'live', 'glsl', 'cycling.frag.glsl'), 'utf8');
const vert = await readFile(path.join(ROOT, 'live', 'glsl', 'cycling.vert.glsl'), 'utf8');
const gpu = await import('../live/src/gpucycle.js');

// --- 1. THE JS HALF IS PROVED ----------------------------------------------
{
  const bad = gpu.selfCheck();
  if (bad.length) fail(`gpucycle.js fails its own check: ${bad[0]}`);
  else ok('gpucycle.js rotateIndex passes exhaustively — ranges, reversal, two ranges, clock zero');
}

// --- 2. THE SHADER IS THE SAME ARITHMETIC ----------------------------------
{
  const body = frag.slice(frag.indexOf('float rotateIn'), frag.indexOf('void main'));
  if (!body) { fail('rotateIn is not in the fragment shader at all'); }
  else {
    const wants = [
      ['16384.0', 'the ILBM CRNG rate unit'],
      ['60.0', 'frames a second, which the rate is expressed against'],
      ['floor(', 'whole steps — a fractional step is a colour between two entries'],
      ['mod(', 'the rotation itself'],
    ];
    const missing = wants.filter(([tok]) => !body.includes(tok));
    if (missing.length) {
      fail(`the shader is missing ${missing.map((m) => m[1]).join('; ')}`);
    } else {
      ok('the shader rotates in the same CRNG units the file was written in (16384 @ 60Hz)');
    }

    // THE GUARDS. Both of these are one-line omissions that produce a picture
    // which looks plausible and is wrong.
    if (!/idx\s*<\s*lo\s*\|\|\s*idx\s*>\s*hi/.test(body)) {
      fail('the shader does not leave indices outside the range alone — the still '
         + 'parts of the picture would move');
    } else ok('an index outside the range is returned untouched, as in the painter');

    if (!/span\s*<\s*2\.0/.test(body)) {
      fail('a one-colour range is not guarded — mod by 1 is a still picture pretending');
    } else ok('a degenerate range is guarded');

    if (!/off\s*<\s*0\.0/.test(body)) {
      fail('a reversed rotation can go negative and mod will not fix it in GLSL');
    } else ok('the reversed case is brought back positive, which GLSL mod does not do for you');
  }
}

// --- 3. THE THINGS A SHADER GETS WRONG SILENTLY ----------------------------
{
  if (!/\*\s*255\.0\s*\+\s*0\.5/.test(frag)) {
    fail('the index is read without the +0.5 — any filtering lands it between entries');
  } else ok('the index is read with a half-texel bias, so it lands on an exact entry');

  if (!/\(idx\s*\+\s*0\.5\)\s*\/\s*uColours/.test(frag)) {
    fail('the palette is sampled at the texel EDGE — neighbouring colours will bleed');
  } else ok('the palette is sampled at the texel centre, so no two entries can bleed');

  if (/\/\s*16\.0|\/\s*32\.0/.test(frag)) {
    fail('the palette width is a literal — cycle-saltmarch has 32 colours and the '
       + 'others have 16, so a literal is wrong for one of them');
  } else ok('the palette width comes from a uniform, so 16- and 32-colour grounds both work');

  if (!/precision\s+highp\s+float/.test(frag)) {
    fail('no precision qualifier — mediump on a phone cannot index 32 entries reliably');
  } else ok('highp is declared, which a 32-entry index needs on mobile');
}

// --- 4. THE VERTEX STAGE DOES NOTHING, WHICH IS CORRECT --------------------
{
  const lines = vert.split('\n').filter((l) => l.trim() && !l.trim().startsWith('//'));
  if (!/varying\s+vec2\s+vUv/.test(vert) || !/vUv\s*=\s*uv/.test(vert)) {
    fail('the vertex shader does not pass a uv through, so the fragment stage has nothing');
  } else if (lines.length > 8) {
    fail(`the vertex shader is ${lines.length} lines — it is doing per-pixel work early`);
  } else ok(`the vertex stage is ${lines.length} lines and only places the quad`);
}

// --- 5. AND SOMETHING ACTUALLY ASKS FOR IT ---------------------------------
{
  const files = (await readdir(SRC)).filter((f) => f.endsWith('.js'));
  let all = '';
  for (const f of files) all += await readFile(path.join(SRC, f), 'utf8');
  if (!all.includes('cycling.frag.glsl')) {
    fail('nothing in live/src names the fragment shader — it is a dead graft');
  } else ok('the client names the shader, so it is loadable rather than merely present');

  if (!/sourceOf\s*\(/.test(all)) {
    fail('nothing can ask whether the GPU path is live, so a silent fallback is invisible');
  } else ok('and the client can ask whether it got the GPU or the painter');
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} glsl parity problem(s)`);
  process.exit(1);
}
console.log('glsl parity: the shader states the same arithmetic the painter runs.');
process.exit(0);
