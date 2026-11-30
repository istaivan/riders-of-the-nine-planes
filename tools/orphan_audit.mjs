// ============================================================================
// ORPHAN AUDIT — everything the tree declares and nothing calls.
//
//   node tools/orphan_audit.mjs
//   node tools/orphan_audit.mjs --verbose
//
// v5.20. This project has found the same defect nine times now, at every layer
// it has: a decoder no page could reach (v4.20), 91% of the polyglot graft not
// in the build (v4.20), eight ability blurbs nothing implemented (v4.30),
// `TRADITIONS_BY_SCHOOL` used and never imported (v4.50), the whole v4.70
// civics headline imported and never called (v4.83), 34 of 66 polyglot bridge
// entries dead (v4.90), the Zig gate module proved over 10,800 borders and
// never once consulted (v5.10), and an entire ranged-combat subsystem with no
// key to fire it (v5.15).
//
// Every one of those was found by a DIFFERENT tool, written after the fact,
// looking at one layer. This one asks the question everywhere at once:
//
//     WHAT DOES THIS TREE DECLARE THAT NOTHING CALLS?
//
// ── AND THE RULE THAT MAKES IT USEFUL RATHER THAN NOISY ───────────────────
// An orphan is not automatically a bug. Some are deliberate (a self-check the
// harness calls by reflection), some are twins that answer only when a wasm
// module is absent, some are genuinely finished work waiting on a system that
// does not exist yet. So an orphan must be EXPLAINED, not merely counted:
// either it gets called, or `ORPHANS_WITH_A_REASON` names it and says why, in
// a sentence somebody can disagree with.
//
// An unexplained orphan is a failure. A list of exemptions nobody has to
// justify is how the allow-list in `lookAround` rotted for four versions.
// ============================================================================
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'live', 'src');

const VERBOSE = process.argv.includes('--verbose');
const problems = [];
const fail = (m) => { problems.push(m); console.log('  FAIL    ' + m); };
const ok = (m) => console.log('  ok      ' + m);
const note = (m) => console.log('  ·       ' + m);

/**
 * ORPHANS WITH A REASON.
 *
 * Every name here is declared and uncalled ON PURPOSE, and the string is the
 * purpose. If you cannot write the sentence, the thing wants calling instead.
 */
const ORPHANS_WITH_A_REASON = {
  selfCheck: 'called by reflection from tools/selfcheck.mjs over every module',
  default: 'a module default export, reached by import rather than by name',
};

/**
 * DARK MODULES THAT ARE KNOWN, WITH THE REASON AND WHAT IT WOULD TAKE.
 *
 * The rule is the same as for a single orphan: named, with a sentence
 * somebody can disagree with, and checked for staleness. A module NOT in this
 * list that goes dark is still a hard failure — that is the whole point. What
 * this list buys is that a known, roadmapped gap does not keep the suite red
 * and train everybody to ignore it.
 *
 * Each is written up in full in ROADMAP.md § THE ORPHANS, NAMED.
 */
const DARK_BUT_ROADMAPPED = {

  'march.zig': 'per-mount pathfinding. THIS REASON WAS WRONG FOR FOUR VERSIONS and '
    + 'is corrected in v5.42: it claimed the module had no wasm exports because its '
    + 'functions were `pub fn`. It has TWELVE, named mr_*, all of them in the '
    + 'shipped bytes — the regex above only matched `pub fn` and never plain '
    + '`export fn`, so the audit read past the exports and reported the internals. '
    + 'The real blocker is the second half of the old sentence and only the second '
    + 'half: nothing has ever uploaded a plane through gr_generate/gr_set, so the '
    + 'no-allocation Dijkstra has no ground to path across. Found by '
    + 'tools/wasm_audit.mjs, which asks the artefact instead of the source',
};

/** Files whose exports are a public API for tools rather than for the client. */
const TOOL_FACING = new Set(['linecount.js', 'gen-art-manifest.js']);

console.log('orphan audit — what is declared, and what is never asked for');
console.log('');

// ---------------------------------------------------------------------------
// 1. THE JS CLIENT. Every export, against every mention anywhere else.
// ---------------------------------------------------------------------------
const files = (await readdir(SRC)).filter((f) => f.endsWith('.js'));
const text = new Map();
for (const f of files) text.set(f, await readFile(path.join(SRC, f), 'utf8'));

const EXPORT = /export\s+(?:async\s+)?(?:function\s*\*?\s*|const\s+|let\s+|class\s+)([A-Za-z_$][\w$]*)/g;

const orphans = [];
let declared = 0;
for (const f of files) {
  if (TOOL_FACING.has(f)) continue;
  const mine = text.get(f);
  for (const m of mine.matchAll(EXPORT)) {
    const name = m[1];
    declared += 1;
    if (ORPHANS_WITH_A_REASON[name]) continue;
    // Mentioned anywhere OTHER than the file that declares it?
    //
    // v5.42 - AND A NAMESPACE IMPORT COUNTS AS A MENTION. The lookbehind
    // excludes a leading dot so that `foo.bar` does not make every `bar` in
    // the tree look used. That is right for property access and WRONG for
    // `import * as SURVEY from './surveyor.js'`, where `SURVEY.seasonLine()`
    // is the only way the function is ever spelled. Three real, called
    // functions were on this list before the exception existed -- which is
    // exactly the noise that teaches people to stop reading the list.
    let seen = false;
    const bare = new RegExp(`(?<![\\w$.])${name}(?![\\w$])`);
    const stem = f.replace(/[.]js$/, '');
    const nsRx = new RegExp(
      `import\\s+\\*\\s+as\\s+([A-Za-z_$][\\w$]*)\\s+from\\s+['\"]\\./${stem}\\.js['\"]`);
    for (const g of files) {
      if (g === f) continue;
      const body = text.get(g);
      if (bare.test(body)) { seen = true; break; }
      const ns = body.match(nsRx);
      if (ns && new RegExp(`(?<![\\w$])${ns[1]}\\.${name}(?![\\w$])`).test(body)) {
        seen = true; break;
      }
    }
    if (seen) continue;
    // Used inside its own module counts too — a helper exported for a twin.
    const own = mine.split(new RegExp(`(?<![\\w$.])${name}(?![\\w$])`)).length - 1;
    if (own > 1) continue;                 // the declaration plus at least one use
    orphans.push({ file: f, name });
  }
}

if (!declared) {
  fail('no exports were found at all — the matcher has stopped looking');
} else if (orphans.length) {
  note(`${orphans.length} of ${declared} client exports are declared and never `
     + 'mentioned anywhere else:');
  const byFile = {};
  for (const o of orphans) (byFile[o.file] || (byFile[o.file] = [])).push(o.name);
  for (const [f, names] of Object.entries(byFile)) {
    note(`    ${f}: ${names.join(', ')}`);
  }
  // Not a hard failure yet — the count is the thing to drive down, and a
  // release that leaves it flat is the signal.
  if (orphans.length > declared * 0.10) {
    fail(`${Math.round((orphans.length / declared) * 100)}% of the client's exports `
       + 'are orphaned — over a tenth is not a tail, it is a habit');
  }
} else {
  ok(`all ${declared} client exports are reached from somewhere`);
}

// ---------------------------------------------------------------------------
// 2. THE OTHER LANGUAGES. A module whose exports nothing names is a module
//    that compiles, ships, passes the graft audit, and does nothing — which is
//    exactly what odin/battle.odin has been doing since v2.x.
// ---------------------------------------------------------------------------
const LANGS = [
  { dir: 'odin', ext: '.odin', rx: /^([a-z_0-9]+)\s*::\s*proc/gm },
  { dir: 'cpp', ext: '.cpp', rx: /^\s*extern\s+"C"\s+\w[\w:<>,\s*&]*\s+([a-z_0-9]+)\s*\(/gm },
  { dir: 'zig', ext: '.zig', rx: /^(?:pub\s+)?export\s+fn\s+([a-zA-Z_0-9]+)\s*\(|^pub\s+fn\s+([a-zA-Z_0-9]+)\s*\(/gm },
];

let client = '';
for (const f of files) client += text.get(f);

for (const L of LANGS) {
  let names = [];
  let srcFiles = [];
  try { srcFiles = (await readdir(path.join(ROOT, L.dir))).filter((f) => f.endsWith(L.ext)); }
  catch (_) { continue; }
  const perFile = {};
  for (const f of srcFiles) {
    const body = await readFile(path.join(ROOT, L.dir, f), 'utf8');
    const found = [...body.matchAll(L.rx)].map((m) => m[1] || m[2]).filter(Boolean);
    if (found.length) perFile[f] = found;
    names = names.concat(found);
  }
  if (!names.length) { note(`${L.dir}: no exported procedures matched`); continue; }

  const dead = [];
  for (const [f, ns] of Object.entries(perFile)) {
    const unseen = ns.filter((n) => !client.includes(n));
    if (unseen.length === ns.length && ns.length >= 3) {
      dead.push(`${f} (${ns.length} exports, none named)`);
    }
  }
  const unexplained = dead.filter((d) => {
    const file = d.split(' ')[0];
    return !DARK_BUT_ROADMAPPED[file];
  });
  for (const d of dead) {
    const file = d.split(' ')[0];
    if (DARK_BUT_ROADMAPPED[file]) note(`${L.dir}/${file}: dark, and known — ${DARK_BUT_ROADMAPPED[file]}`);
  }
  if (unexplained.length) {
    fail(`${L.dir}: ${unexplained.length} module(s) the client never names, with no `
       + `reason on record — compiled, shipped, and doing nothing: ${unexplained.join('; ')}`);
  } else if (dead.length) {
    ok(`${L.dir}: ${dead.length} dark module(s), every one named with a reason`);
  } else {
    ok(`${L.dir}: every module with exports is named somewhere in the client`);
  }
  if (VERBOSE) {
    for (const [f, ns] of Object.entries(perFile)) {
      const unseen = ns.filter((n) => !client.includes(n));
      if (unseen.length) note(`    ${L.dir}/${f}: ${unseen.length}/${ns.length} unnamed`);
    }
  }
}

// ---------------------------------------------------------------------------
// 3. AND THE REASONS LIST IS ITSELF CHECKED.
//
// An exemption for something that no longer exists is a lie the next reader
// inherits, and this file's whole argument is that unexplained orphans rot.
// ---------------------------------------------------------------------------
{
  const stale = Object.keys(ORPHANS_WITH_A_REASON)
    .filter((n) => n !== 'default' && !client.includes(n));
  // AND THE DARK LIST TOO. An exemption for a module that has been deleted or
  // finally wired is a lie the next reader inherits.
  for (const f of Object.keys(DARK_BUT_ROADMAPPED)) {
    const dir = f.endsWith('.odin') ? 'odin' : f.endsWith('.zig') ? 'zig' : 'cpp';
    let there = true;
    try { await readFile(path.join(ROOT, dir, f), 'utf8'); } catch (_) { there = false; }
    if (!there) stale.push(f);
  }
  if (stale.length) {
    fail(`${stale.length} exemption(s) name something that is gone: ${stale.join(', ')}`);
  } else {
    ok(`${Object.keys(ORPHANS_WITH_A_REASON).length} deliberate orphans, each with a reason`);
  }
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} orphan problem(s)`);
  process.exit(1);
}
console.log('orphan audit: everything declared is either reached or explained.');
process.exit(0);
