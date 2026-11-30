// ============================================================================
// SEAL HARNESS — does the Malbolge actually say anything?
//
//   node --import ./tools/register_hooks.mjs tools/seal_harness.mjs
//   node --import ./tools/register_hooks.mjs tools/seal_harness.mjs --all
//
// v5.52. `malbolge.js` has shipped a working VM since v2.31 with almost
// nothing to run on it, and the dev notes said so honestly: running Malbolge
// is easy, writing it is the hard part, and one twenty-character ward per
// plane is a demonstration rather than a system.
//
// There are 623 programs now, carrying 81 stanchion passages across nine
// planes — and this file exists because THE ONLY WAY TO KNOW WHETHER A
// MALBOLGE PROGRAM IS CORRECT IS TO RUN IT. There is no reading it. A
// mis-transcribed Malbolge program loads cleanly, runs, halts, and prints
// garbage; that exact thing happened during v2.31's development with a
// "Hello, world" recalled from memory.
//
// ── THE RULE THIS FILE ADDS ───────────────────────────────────────────────
// A corpus in a language nobody can read must be EXECUTED by its checker, and
// every claim made about it must be a claim the execution supports:
//
//   - every stanchion says something, and something long enough to be a passage
//   - it is legible — printable, upper-case, ending in a full stop
//   - THE WORDS ARE NOT IN THE SHIPPED SOURCE. This is the claim the whole
//     design rests on, and it is checked by grepping the generated module for
//     words the machine produced.
//   - reading burns it, so the second reading differs from the first
//   - and a burnt stanchion survives a save, or the seal can be read by
//     reloading
// ============================================================================
import fs from 'fs';
import { installDom } from './domstub.mjs';

installDom();
const S = await import('../live/src/seals.js');
const { SEAL_CIPHERS, PROGRAM_COUNT, STANCHION_COUNT } =
  await import('../live/src/seal-ciphers.js');

const ALL = process.argv.includes('--all');

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };

console.log('seal harness — does the Malbolge actually say anything?');
console.log('');
console.log(`  ${SEAL_CIPHERS.length} planes, ${STANCHION_COUNT} stanchions, `
  + `${PROGRAM_COUNT} Malbolge programs.`);
console.log('');

// ---------------------------------------------------------------------------
// 1. EVERY STANCHION SPEAKS.
//
// Executed, not inspected. By default one stanchion per plane plus the first
// plane entire, because running all 623 programs takes about two seconds and a
// check nobody runs is a check that does not exist; `--all` does the lot and
// is what the release runs.
// ---------------------------------------------------------------------------
{
  const targets = [];
  for (const plane of SEAL_CIPHERS) {
    const ns = ALL ? plane.stanchions.map((s) => s.n)
      : (plane.id === SEAL_CIPHERS[0].id ? plane.stanchions.map((s) => s.n) : [1, 5, 9]);
    for (const k of ns) targets.push([plane.id, k]);
  }

  let silent = 0, short = 0, illegible = 0, unfinished = 0;
  let chars = 0, steps = 0;
  const said = [];
  for (const [id, k] of targets) {
    const r = S.readStanchion(id, k);
    chars += r.text.length;
    steps += r.steps;
    if (!r.text) { silent += 1; continue; }
    said.push(r.text);
    // A PASSAGE, not a line. The whole reason this corpus is a sequence of
    // programs rather than one program is that one program cannot carry a
    // passage, so a stanchion that comes back short means fragments are being
    // dropped somewhere between the compiler and here.
    if (r.text.length < 120) short += 1;
    if (/[^\x20-\x7e]/.test(r.text)) illegible += 1;
    // Cut stone ends in a full stop. It is a cheap check and it catches a
    // truncated final fragment, which is the failure a length check misses
    // when only the last of nine programs has gone wrong.
    if (!/[.!?]$/.test(r.text.trim())) unfinished += 1;
  }

  if (silent) fail(`${silent} of ${targets.length} stanchions said nothing at all`);
  else ok(`all ${targets.length} stanchions read spoke, ${chars} characters `
    + `from ${steps} Malbolge instructions`);

  if (short) fail(`${short} stanchion(s) came back under 120 characters — fragments `
    + 'are being dropped');
  else ok('every passage is a passage rather than a line');

  if (illegible) fail(`${illegible} passage(s) contain non-printable bytes`);
  else ok('every passage is printable throughout');

  if (unfinished) fail(`${unfinished} passage(s) do not end in a full stop — the `
    + 'last fragment is being truncated');
  else ok('every passage ends where it means to');

  // AND THEY ARE NOT ALL THE SAME PASSAGE. A generator bug that emitted the
  // first stanchion 81 times would pass every check above.
  const distinct = new Set(said).size;
  if (distinct !== said.length) {
    fail(`${said.length} stanchions produced only ${distinct} distinct passages`);
  } else {
    ok(`all ${distinct} passages are distinct`);
  }
}

// ---------------------------------------------------------------------------
// 2. THE WORDS ARE NOT IN THE SHIPPED SOURCE.
//
// THE CLAIM THE WHOLE DESIGN RESTS ON. If the text were sitting in the module
// as characters, every other check here would still pass and the Malbolge
// would be decoration.
// ---------------------------------------------------------------------------
{
  const src = fs.readFileSync('live/src/seal-ciphers.js', 'utf8');

  // PHRASES, NOT WORDS, and the first draft of this check got that wrong: it
  // grepped for STANCHION and SEAL, which are structural — they are the key
  // name and the module name — so it failed against a module whose payload was
  // perfectly well hidden, and two rounds of rewriting the generator's
  // comments did not and could not fix it.
  //
  // The claim is not "these letters do not occur". It is "THE INSCRIPTION IS
  // NOT HERE", and the test for that is a phrase long enough that its presence
  // could not be a coincidence. Four consecutive words out of a passage the
  // machine actually printed is unambiguous.
  const phrases = [];
  for (const plane of SEAL_CIPHERS) {
    const r = S.readStanchion(plane.id, 1);
    const words = r.text.split(/\s+/).filter(Boolean);
    for (let i = 0; i + 4 <= words.length; i += 7) {
      phrases.push(words.slice(i, i + 4).join(' '));
    }
  }
  const leaked = phrases.filter((ph) => src.includes(ph));
  if (leaked.length) {
    fail(`the shipped module contains ${leaked.length} phrase(s) the machine `
      + `printed, e.g. "${leaked[0]}" — the text is in the source and the `
      + 'Malbolge is decoration');
  } else {
    ok(`none of ${phrases.length} four-word phrases the machine printed appear `
      + 'anywhere in the module that carries it');
  }

  // And the plain-text corpus is not IMPORTED by anything shipped. A mention
  // in a comment is a pointer for a reader; an import would be the leak.
  const importers = fs.readdirSync('live/src').filter((f) => f.endsWith('.js'))
    .filter((f) => /(import|require)[^\n]*seal_corpus/.test(
      fs.readFileSync(`live/src/${f}`, 'utf8')));
  if (importers.length) {
    fail(`${importers.join(', ')} import(s) the plain-text corpus`);
  } else {
    ok('no shipped module imports the plain-text corpus');
  }
}

// ---------------------------------------------------------------------------
// 3. READING BURNS IT.
//
// The property that makes this Malbolge rather than a string table: XLAT2 is
// applied to every cell as it executes, so a program that has run is a
// different program. If this check fails the corpus still works and the design
// is gone.
// ---------------------------------------------------------------------------
{
  let same = 0, checked = 0;
  for (const plane of SEAL_CIPHERS) {
    const st = S.newSealState();
    const a = S.readStanchion(plane.id, 1, st);
    const b = S.readStanchion(plane.id, 1, st);
    checked += 1;
    if (a.text && a.text === b.text) same += 1;
  }
  if (same) {
    fail(`${same} of ${checked} stanchions said exactly the same thing twice — `
      + 'the program is not re-enciphering as it runs');
  } else {
    ok(`all ${checked} stanchions tested say something different the second time`);
  }
}

// ---------------------------------------------------------------------------
// 4. AND A BURNT STANCHION STAYS BURNT ACROSS A SAVE.
//
// Same exploit shape as the town shelves that refilled on reload in v3.34: a
// resource whose only cost is quitting is not a resource.
// ---------------------------------------------------------------------------
{
  const st = S.newSealState();
  S.readStanchion(SEAL_CIPHERS[0].id, 1, st);
  const roundTripped = JSON.parse(JSON.stringify(st));
  const after = S.readStanchion(SEAL_CIPHERS[0].id, 1, roundTripped);
  if (after.fresh) {
    fail('a stanchion read before a save reads as fresh after one — the seal can '
      + 'be read through by reloading');
  } else {
    ok('a burnt stanchion survives a save/restore round trip');
  }
  if (S.readCount(SEAL_CIPHERS[0].id, roundTripped) !== 1) {
    fail('the read count did not survive the round trip');
  } else {
    ok('and the count of what has been read survives with it');
  }
}

// ---------------------------------------------------------------------------
// 5. NINE AND NINE.
// ---------------------------------------------------------------------------
{
  if (SEAL_CIPHERS.length !== 9) fail(`${SEAL_CIPHERS.length} sealed planes, not nine`);
  else ok('nine planes carry a seal');
  const wrong = SEAL_CIPHERS.filter((p) => p.stanchions.length !== 9);
  if (wrong.length) fail(`${wrong.map((p) => p.id).join(', ')} do not have nine stanchions`);
  else ok('and every seal has its nine stanchions');
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} problem(s): the seals are not saying what they should`);
  process.exit(1);
}
console.log('seal harness: the machine speaks, and burns as it does it.');
process.exit(0);
