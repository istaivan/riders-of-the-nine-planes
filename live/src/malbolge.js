// ============================================================================
// THE CIPHER-WARDS — Malbolge, doing an actual job in the game.
//
// IN UNIVERSE
// -----------
// The Seal's wards are inscribed in a script that RE-ENCIPHERS ITSELF THE
// INSTANT IT IS READ. You cannot copy a ward down and study it later; the act
// of reading burns it. The only way to learn what a stanchion says is to break
// it at full career and read the thing as it comes apart.
//
// OUT OF UNIVERSE
// ---------------
// That is not a metaphor for Malbolge. It IS Malbolge — the defining property
// of Ben Olmstead's 1998 language is that every instruction is encrypted the
// moment after it executes, so a program is different the next time control
// reaches the same address.
//
// So the ward inscriptions are not strings in this codebase. **They do not
// exist until the machine computes them.** `ward-ciphers.js` holds Malbolge
// programs; this file is the interpreter; and the text you read when a
// stanchion loosens is the actual output of an actual Malbolge run, decoded on
// your machine, in the frame it appears.
//
// The programs were written by `tools/malbolge_gen.py`, which refuses to emit
// a program it has not executed and watched print the exact bytes asked of it.
// That check exists because an earlier "Hello, world" recalled from memory
// loaded cleanly, ran 39 steps, halted, and printed garbage.
//
// This mirrors `malbolge/vm.c` exactly — same tables, same loop, same
// encryption step. The C is the wasm build; this is the one the page runs.
// `selfCheck()` proves the two agree on the primitives.
// ============================================================================

const XLAT1 = '+b(29e*j1VMEKLyC})8&m#~W>qxdRp0wkrUo[D7,XTcA"lI'
  + '.v%{gJh4G\\-=O@5`_3i<?Z\';FNQuY]szf$!BS/|t:Pn6^Ha';
const XLAT2 = '5z]&gqtyfr$(we4{WP)H-Zn,[%\\3dL+Q;>U!pJS72FhOA1C'
  + "B6v^=I_0/8|jsb9m<.TVac`uY*MK'X~xDl}REokN:#?G\"i@";

const CRAZY = [[1, 0, 0], [1, 0, 2], [2, 2, 1]];
const MEM_SIZE = 59049;

/** Malbolge's only arithmetic, and it is not arithmetic: ten trits, looked up. */
export function crazy(a, b) {
  let out = 0, p = 1;
  for (let i = 0; i < 10; i++) {
    out += CRAZY[a % 3][b % 3] * p;
    a = Math.floor(a / 3);
    b = Math.floor(b / 3);
    p *= 3;
  }
  return out;
}

/** Rotate one trit right: the low trit becomes the high one. */
export function rotr(x) {
  return Math.floor(x / 3) + (x % 3) * 19683;
}

/**
 * Run a Malbolge program.
 *
 * Returns { text, halted, steps, churn } — where `churn` is a sampled strip of
 * the machine's own memory taken WHILE IT RAN. That is the visible part: the
 * ward is not decorated with random glyphs, it is showing you the cells the
 * decipherment actually touched, rewriting themselves.
 *
 * The memory is allocated at full size (59,049 cells) because that is the
 * machine; it is a single Uint32Array and costs ~236KB for the moment it lives.
 */
export function runMalbolge(program, opts) {
  opts = opts || {};
  const budget = opts.budget || 200000;
  const churnWidth = opts.churnWidth || 0;

  const mem = new Uint32Array(MEM_SIZE);
  // v5.52 — WHITESPACE IS NOT PART OF THE PROGRAM.
  //
  // Olmstead's loader skips whitespace, and this one did not: a newline is
  // byte 10, which is below 33, so a program wrapped across lines was rejected
  // as "non-printable" and the game silently got nothing. That was fine while
  // every program in the tree was a single unbroken line inside a JS string,
  // and it is not fine now that they are files on disk. A .mb file a person
  // can look at is worth having.
  const source = String(program).replace(/[\s]+/g, '');
  const n = source.length;
  for (let i = 0; i < n; i++) {
    const c = source.charCodeAt(i);
    if (c < 33 || c > 126) return { text: '', halted: 2, steps: 0, churn: [], after: '' };
    mem[i] = c;
  }
  // The fill is part of the language: everything past the program is
  // crazy(prev, prev2), so a Malbolge machine is never blank.
  for (let i = n; i < MEM_SIZE; i++) mem[i] = crazy(mem[i - 1], mem[i - 2]);

  let a = 0, c = 0, d = 0, steps = 0, halted = 0;
  let out = '';
  const churn = [];

  while (steps < budget) {
    const cell = mem[c];
    if (cell < 33 || cell > 126) { halted = 2; break; }
    const instr = XLAT1[(cell - 33 + c) % 94];

    if (instr === 'j') d = mem[d];
    else if (instr === 'i') c = mem[d];
    else if (instr === '*') { a = mem[d] = rotr(mem[d]); }
    else if (instr === 'p') { a = mem[d] = crazy(a, mem[d]); }
    else if (instr === '<') out += String.fromCharCode(a % 256);
    else if (instr === '/') a = 59048;
    else if (instr === 'v') { halted = 1; steps++; break; }

    // THE LINE THAT MAKES MALBOLGE MALBOLGE.
    mem[c] = XLAT2.charCodeAt(cell - 33);

    if (churnWidth && churn.length < churnWidth) {
      // Sample the cell that was just burned. This is the ward coming apart.
      churn.push(mem[c]);
    }
    c = (c + 1) % MEM_SIZE;
    d = (d + 1) % MEM_SIZE;
    steps++;
  }
  // ── WHAT THE PROGRAM IS NOW ───────────────────────────────────────────────
  //
  // v5.52, and this is the whole reason the wards are written in this language
  // rather than kept in a string table.
  //
  // `mem[c] = XLAT2[cell - 33]` runs after EVERY instruction, and XLAT2 is a
  // permutation of the printable range — so a Malbolge program that has been
  // executed is still a valid Malbolge program, and it is a DIFFERENT one. The
  // ward really does re-encipher itself as it is read. That is not a metaphor
  // the fiction borrowed; it is the defining property of the machine.
  //
  // Handing the mutated prefix back lets the game store what a stanchion has
  // become and run THAT the next time somebody reads it. The second reading is
  // not a degraded copy of the first — it is the honest output of the program
  // the first reading left behind, and nothing in this codebase knows what it
  // will say until it is run.
  let after = '';
  for (let i = 0; i < n; i++) {
    const v = mem[i];
    after += (v >= 33 && v <= 126) ? String.fromCharCode(v) : ' ';
  }
  return { text: out, halted, steps, churn, after };
}

// ---------------------------------------------------------------------------
// SELF-CHECKS
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];

  if (XLAT1.length !== 94) problems.push(`xlat1 is ${XLAT1.length}, must be 94`);
  if (XLAT2.length !== 94) problems.push(`xlat2 is ${XLAT2.length}, must be 94`);

  // xlat2 must be a PERMUTATION of the printable characters, or the encryption
  // is not reversible even in principle and the language is not Malbolge.
  const seen = new Set(XLAT2.split(''));
  if (seen.size !== 94) problems.push('xlat2 is not a permutation');

  // Every instruction must be present exactly once, or some instruction can
  // never be encoded at all.
  for (const ch of 'jip*</vo') {
    const k = XLAT1.split('').filter((x) => x === ch).length;
    if (k !== 1) problems.push(`xlat1 has ${k} of '${ch}', expected 1`);
  }

  // crazy must match its truth table on every trit pair, and must operate on
  // ALL TEN trits rather than only the lowest — the second is the mistake a
  // hand-written implementation actually makes.
  for (let x = 0; x < 3; x++) {
    for (let y = 0; y < 3; y++) {
      if (crazy(x, y) % 3 !== CRAZY[x][y]) problems.push(`crazy(${x},${y}) wrong`);
    }
  }
  if (crazy(59048, 0) === crazy(2, 0)) problems.push('crazy only sees the low trit');
  if (rotr(1) !== 19683) problems.push('rotr does not wrap the low trit to the top');
  if (rotr(3) !== 1) problems.push('rotr does not divide');

  return problems;
}
