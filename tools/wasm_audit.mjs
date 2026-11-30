// ============================================================================
// WASM AUDIT — what the SHIPPED modules export, against what anything calls.
//
//   node tools/wasm_audit.mjs
//   node tools/wasm_audit.mjs --verbose
//
// v5.42. `orphan_audit.mjs` asks what the SOURCE declares that nothing calls.
// This asks the harder and more embarrassing version of the same question:
//
//     WHAT DID WE COMPILE, SHIP TO THE PLAYER'S BROWSER, AND NEVER CALL?
//
// The difference matters because the orphan audit reads .zig and .odin files
// with regular expressions, and a regex can be wrong about a language in ways
// that make a dark module look bright or a bright one look dark. This one
// reads the ARTEFACT. It compiles every .wasm the page actually downloads and
// asks WebAssembly.Module.exports() what is in it — which is the project's
// oldest rule, applied to the one place it had never been applied:
//
//     ASK THE ARTEFACT WHAT IT EXPORTS, NEVER THE SOURCE WHAT IT DECLARES.
//
// ── WHAT IT FOUND THE FIRST TIME IT RAN ───────────────────────────────────
// 947 of 1172 shipped exports — 81% — were never named anywhere in the tree.
// Including, in full and in the browser bundle:
//
//   · zig/reach.zig    10 exports. The whole lattice: distance, lobes,
//                      frontier, holdings, towns, connectivity. The JS twins
//                      that were supposed to be the FALLBACK are the only
//                      thing that has ever run.
//   · zig/march.zig    12 `mr_*` exports — and the orphan audit called this
//                      module dark for the WRONG REASON. Its regex wanted
//                      `pub fn`; these are plain `export fn`, which is the
//                      only form that actually reaches wasm. The audit was
//                      reading past the exports and reporting the internals.
//   · zig/ground.zig   23 `gr_*` exports, the packed-tile world march needs.
//   · odin/*.odin     138 exports across four subsystems — the Cadastre, the
//                      campaign season, the pitched battle and the Chancery —
//                      each of which ships its OWN self-test suite that has
//                      never been run outside a verify script.
//
// ── THE RULE ──────────────────────────────────────────────────────────────
// Same as the orphan audit, because it is the same disease: an export is
// either CALLED or NAMED WITH A REASON somebody can disagree with. A number
// on its own trains everybody to ignore the number.
// ============================================================================
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERBOSE = process.argv.includes('--verbose');

const problems = [];
const fail = (m) => { problems.push(m); console.log('  FAIL    ' + m); };
const ok = (m) => console.log('  ok      ' + m);
const note = (m) => console.log('  ·       ' + m);

/**
 * NEVER COUNTED. Machinery, not API — every wasm toolchain emits these and no
 * client was ever meant to call them.
 */
const PLUMBING = [
  /^memory$/, /^__/, /^_start$/, /^default_context_ptr$/,
  /^(malloc|free|calloc|realloc|sbrk|abort)$/,
  /^f(min|max)imum/, /^resume$/, /^go_scheduler$/, /^asyncify/, /^stack/,
  /^_initialize$/, /^data_end$/, /^heap_base$/,
];

/**
 * EXEMPT, WITH THE REASON. Each entry is a matcher and the sentence.
 *
 * The self-test families are the interesting case. `cd_check_borders_symmetric`
 * is not dead code — it is a PROOF the module carries about itself, and the
 * right way to call it is one `*_check_all` that runs the lot. So the family is
 * exempt and the ROLL-UP is not: if `cd_check_all` is uncalled, that is a
 * failure, because then the proofs really are never run.
 */
const EXEMPT = [
  { rx: /^_D\d/, why: 'a D mangled symbol — extern(C) names are the callable surface, '
       + 'and these are the module\'s own internals that the linker happened to keep' },
  { rx: /_check_(?!all$|count$)/, why: 'one proof inside a self-test family; the family '
       + 'is called through its `_check_all` roll-up, which is NOT exempt' },
  { rx: /^check(?!All$|Count$)[A-Z]/, why: 'a Grain self-test, same rule: reached through '
       + '`checkAll`, which is not exempt' },
  { rx: /^mb_check_(?!all$|count$)/, why: 'a Malbolge conformance probe, reached through '
       + '`mb_check_all`' },
];

/**
 * DARK BUT ROADMAPPED — a whole family the client does not call yet, with the
 * reason and what it would take. Checked for staleness at the bottom: an
 * exemption that names something already wired is a lie the next reader
 * inherits.
 */
const DARK_BUT_ROADMAPPED = {
  'clang': 'THE C MODULE ARRIVED IN v5.48. v5.55 actually SPAWNS into `wire_*` '
    + '(roster.syncRoster on hire and payday) and STAMPS `town_plan`/`town_check` '
    + 'from generateTown, proved gate-identical over 16 plans. What remains dark: '
    + '`wire_get_*` field accessors (computed names the corpus cannot see, used '
    + 'through `wire_get_${field}`), the rest of `mu_*` (wage ladder is adopted; '
    + 'parity file names the others), `co_*` (34, codec with no save consumer), '
    + 'and leftover `fx_*`. Do not renew this as "just arrived"',
  'grain': 'FIVE Grain programs ship and instantiate — AND, AS OF v8.07, RUN. '
    + 'Until then the loader never called Grain\'s `_start`, so every export '
    + 'trapped, and the four programs after the first were asked for by names '
    + 'the loader never gave them: the suites read "absent" and this reason was '
    + 'written about engines that had never answered once. Now started (by the '
    + 'WASI import), tagged through `grainCall`, and DECIDING: lists.gr judges '
    + 'every tilt pass (abiResolve / abiPassPoints / abiRecoveryBeats), '
    + 'herald.gr is the crowd (abiMood / abiReact / abiCrowdStanding), '
    + 'reckoning.gr prices a chronicle entry (abiEntryWorth); all 73 proofs run '
    + 'on the tally page. What remains dark is the internal surface those '
    + 'accessors are built from (heightOf, elementOf, passIndex, moodIndex, the '
    + 'sample* fixtures) and testimony\'s `credibility`, which has no JS page '
    + 'yet — a design question, not a plumbing one',

  'as_module': 'the swarm/steering internals (fracX, velX, bucketCount, sepX and '
    + 'their kin) are the guts of one system whose public face IS called; they are '
    + 'exported because AssemblyScript exports everything at top level, not because '
    + 'anybody meant them to be API',
  'd_module': 'the Almanac answers through its extern(C) surface; the rest is what '
    + 'the D linker kept',
  'zig_module': 'THE UPLOAD LANDED IN v5.43-44 AND THIS REASON IS NOW A '
    + 'DIFFERENT ONE. `gr_*`, `mr_*`, `sv_*` and `sm_*` are live — the plane '
    + 'goes in on arrival, the march paths across it and the survey measures '
    + 'it. What is left in those families is the INTERNALS the wired functions '
    + 'use (gr_mix3, sv_report_*, sm_dir_cost) plus `rd_*` (roads, 27 exports), '
    + 'which wants a road network the JS side does not model at all — a design '
    + 'question rather than a plumbing one, and the only Zig family still dark '
    + 'for its original reason',
  'go_module': 'v8.07: marshal_pass, marshal_crossing and marshal_lines have '
    + 'their reader — the marshal calls every pass of the aimed and the flapped '
    + 'course (game.js `marshalCall`) and the herald says every overland '
    + 'crossing (`heraldCrossing`). marshal_muster / marshal_byte / '
    + 'marshal_muster_reasons (v5.51), parcel_ceremony (v6.66) and lore_* are '
    + 'called. The one left, marshal_version, is a version stamp with no page',
  'malbolge': 'the VM is a working exhibit, not a subsystem: mb_load/mb_run drive '
    + 'it and mb_check_all now proves it in the browser. The rest (mb_reg_a, '
    + 'mb_mem_ptr, mb_snapshot) is a DEBUGGER surface for a machine nobody is '
    + 'debugging, and a Malbolge single-step view is a page this game does not have',
  'grain_module': "the Cavalier's Code answers through `judgeInFull` and its "
    + 'siblings, and checkAll now runs its twelve proofs on load. The forty-odd '
    + 'left are the accessors that suite uses — arcanaOf, groundWeight, witnessOf '
    + '— which are API for a rule engine the JS twin currently decides',
  'odin': 'bt_* is the pitched battle: 36 exports, all 14 of its own proofs '
    + 'passing, and it is the LAST piece before ASCII animation section 3 (the '
    + 'field). It is roadmapped as one job with that, because a battle nobody can '
    + 'watch is a number. The dozen cd_/cp_ left over are constants and variants '
    + '(cd_max_parcels, cd_right_yield, cp_season_took) whose values `surveyor.js` '
    + 'carries as its own literals, checked against the module by '
    + 'tools/surveyor_parity.mjs',
};

console.log('wasm audit — what we shipped, against what we call');
console.log('');

// ---------------------------------------------------------------------------
// 1. EVERY LINE OF JS AND HTML IN THE PROJECT. If a name appears anywhere at
//    all — in a bridge, a harness, a loader, an HTML shell — it counts as
//    reached. This is deliberately generous: the claim being tested is
//    "nothing anywhere asks for this", and it must be unarguable.
// ---------------------------------------------------------------------------
const SKIP_DIR = /node_modules|pkg-csharp|pkg-python|[\\/]builds[\\/]|__pycache__/;

/**
 * AND THIS FILE IS NOT PART OF THE CORPUS.
 *
 * Found the first time an exemption was written: the reasons above NAME the
 * dark exports they excuse, and this file lives under tools/, so every export
 * mentioned in a reason string was immediately counted as `called` and the
 * exemption then failed as stale. An auditor that reads its own notes and
 * treats them as evidence will always find the tree in perfect health.
 */
const SELF = fileURLToPath(import.meta.url);

async function walk(dir, out = []) {
  let ents;
  try { ents = await readdir(dir, { withFileTypes: true }); } catch (_) { return out; }
  for (const e of ents) {
    const p = path.join(dir, e.name);
    if (SKIP_DIR.test(p)) continue;
    if (e.isDirectory()) await walk(p, out);
    else if (/\.(js|mjs|cjs|html)$/.test(e.name) && p !== SELF) out.push(p);
  }
  return out;
}

const files = [
  ...await walk(path.join(ROOT, 'live')),
  ...await walk(path.join(ROOT, 'tools')),
  ...await walk(path.join(ROOT, 'odin')),
  ...await walk(path.join(ROOT, 'zig')),
  ...await walk(path.join(ROOT, 'go')),
  ...await walk(path.join(ROOT, 'c')),
];
let corpus = '';
for (const f of files) corpus += await readFile(f, 'utf8') + '\n';

if (corpus.length < 10000) {
  fail('the corpus is empty — the walker has stopped finding source');
}

// ---------------------------------------------------------------------------
// 2. EVERY WASM THE PAGE DOWNLOADS.
// ---------------------------------------------------------------------------
const POLYITCH = path.join(ROOT, 'live', 'polyitch');
const bundles = [];
for (const d of (await readdir(POLYITCH).catch(() => []))) {
  if (!d.startsWith('pkg-')) continue;
  const dir = path.join(POLYITCH, d);
  if (SKIP_DIR.test(dir)) continue;
  for (const f of (await readdir(dir).catch(() => []))) {
    if (f.endsWith('.wasm')) bundles.push({ pkg: d, file: f, at: path.join(dir, f) });
  }
}
// The rules kernel ships loose at the root, loaded by a plain script tag.
for (const loose of ['rider_kernel.wasm']) {
  const at = path.join(ROOT, 'live', loose);
  if (await stat(at).then(() => true).catch(() => false)) {
    bundles.push({ pkg: 'live', file: loose, at });
  }
}

if (!bundles.length) fail('no shipped .wasm was found at all');

const reasonFor = (name) => {
  for (const e of EXEMPT) if (e.rx.test(name)) return e.why;
  return null;
};

let total = 0, called = 0, exempt = 0;
const deadByPkg = {};

for (const b of bundles) {
  let names;
  try {
    const mod = await WebAssembly.compile(await readFile(b.at));
    names = WebAssembly.Module.exports(mod).map((x) => x.name);
  } catch (e) {
    fail(`${b.pkg}/${b.file} will not compile: ${e.message}`);
    continue;
  }
  const api = names.filter((n) => !PLUMBING.some((rx) => rx.test(n)));
  if (!api.length) { note(`${b.pkg}/${b.file}: nothing but plumbing`); continue; }

  const dead = [];
  let ex = 0;
  for (const n of api) {
    total += 1;
    if (corpus.includes(n)) { called += 1; continue; }
    if (reasonFor(n)) { ex += 1; exempt += 1; continue; }
    dead.push(n);
  }
  // v5.55 — KEY BY PACKAGE, ACCUMULATE PER FILE.
  //
  // The first draft did `deadByPkg[key] = dead`, so a package that ships
  // FIVE wasm files (Grain) kept only the LAST file's dark list. lists,
  // reckoning, testimony and grain_module could be entirely dark and the
  // family summary would still report herald's 28, then call the family
  // "explained". An auditor that overwrites its own evidence will always
  // find the tree in better health than it is.
  const key = b.pkg.replace(/^pkg-/, '');
  if (dead.length) {
    if (!deadByPkg[key]) deadByPkg[key] = [];
    deadByPkg[key].push(...dead);
  }
  const line = `${b.pkg}/${b.file}: ${api.length} exports, `
    + `${api.length - dead.length - ex} called, ${ex} exempt, ${dead.length} DARK`;
  if (dead.length) note(line); else ok(line);
  if (VERBOSE && dead.length) note(`      ${dead.join(' ')}`);
}

// ---------------------------------------------------------------------------
// 3. THE VERDICT.
// ---------------------------------------------------------------------------
console.log('');
const dark = Object.values(deadByPkg).reduce((a, b2) => a + b2.length, 0);
const unexplained = Object.entries(deadByPkg)
  .filter(([k]) => !DARK_BUT_ROADMAPPED[k] && !DARK_BUT_ROADMAPPED[`${k}_module`]);

for (const [k, names] of Object.entries(deadByPkg)) {
  const why = DARK_BUT_ROADMAPPED[k] || DARK_BUT_ROADMAPPED[`${k}_module`];
  if (why) note(`${k}: ${names.length} dark, and known — ${why}`);
}

if (!total) {
  fail('no exports were counted — the matcher has stopped looking');
} else if (unexplained.length) {
  for (const [k, names] of unexplained) {
    fail(`${k}: ${names.length} shipped export(s) nothing names and no reason on `
       + `record — compiled, downloaded, and doing nothing: `
       + `${names.slice(0, 8).join(' ')}${names.length > 8 ? ' …' : ''}`);
  }
} else {
  ok(`${called} of ${total} shipped exports are called; ${exempt} exempt with a `
   + `reason; ${dark} dark and every family explained`);
}

// The reasons list is itself checked, same as the orphan audit's.
{
  const stale = Object.keys(DARK_BUT_ROADMAPPED)
    .filter((k) => !deadByPkg[k] && !deadByPkg[k.replace(/_module$/, '')]);
  if (stale.length) {
    fail(`${stale.length} exemption(s) name a package with nothing dark in it — `
       + `wired since, and the reason is now a lie: ${stale.join(', ')}`);
  } else {
    ok(`${Object.keys(DARK_BUT_ROADMAPPED).length} dark families, each with a reason`);
  }
}

console.log('');
console.log(`  ${called}/${total} called · ${exempt} exempt · ${dark} dark `
  + `(${Math.round((called / total) * 100)}% of the shipped surface is live)`);

if (problems.length) {
  console.log('');
  console.log(`${problems.length} wasm problem(s)`);
  process.exit(1);
}
console.log('');
console.log('wasm audit: everything shipped is either called or explained.');
process.exit(0);
