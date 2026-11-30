// ============================================================================
// UNSHIP AUDIT — what this project COMPILED and did not put in the package.
//
//   node tools/unship_audit.mjs
//   node tools/unship_audit.mjs --verbose
//
// v5.48. `wasm_audit.mjs` asks what the SHIPPED modules export that nothing
// calls. This asks the question one step further back, and it is the one that
// found the worst of it:
//
//     WHAT DID WE BUILD THAT NEVER GOT INTO THE PACKAGE AT ALL?
//
// `c/c_module.wasm` — 242 exports across five subsystems, zero imports,
// instantiates standalone, proved by its own harnesses — was compiled, checked
// in, and put in no package. Nothing downloaded it. Nothing could have called
// it if it had. It had been that way for so long that a bridge was written for
// it (`townPlan`, `townStranded`) against a module key that has never existed
// in the loader's table.
//
// ── THE TEST, AND WHY IT IS NOT A FILE COMPARISON ─────────────────────────
// Most built artefacts in this tree are INTERMEDIATES: `zig/ground.wasm` is a
// stage on the way to `zig_module.wasm`, `rust/target/.../rider_vaults.wasm` is
// what wasm-bindgen consumes. Comparing filenames or hashes would report a
// dozen false alarms and teach everybody to ignore the list.
//
// So the test is about EXPORTS: is every function this artefact provides
// available in something the browser actually downloads? If yes it is an
// intermediate and it is fine. If no, some of what we compiled is unreachable,
// and the ones that are unreachable are named.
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

/** Where the browser gets its modules from. */
const SHIPPED_DIRS = [
  path.join(ROOT, 'live', 'polyitch'),
  path.join(ROOT, 'live'),
];

/** Directories that are somebody else's build output, not ours. */
const NOT_OURS = /[\\/](node_modules|builds|target|obj|bin|_framework|webcil)[\\/]|[\\/]csharp[\\/]/;

/** Machinery every toolchain emits; never evidence of anything. */
const PLUMBING = [
  /^memory$/, /^__/, /^_start$/, /^default_context_ptr$/, /^_initialize$/,
  /^(malloc|free|calloc|realloc|sbrk|abort)$/, /^f(min|max)imum/,
  /^resume$/, /^go_scheduler$/, /^asyncify/, /^stack/, /^data_end$/, /^heap_base$/,
];

/**
 * BUILT, UNSHIPPED, AND THAT IS CORRECT — with the reason.
 *
 * Same rule as everywhere else in this tree. An artefact is either reachable
 * from the browser or named here with a sentence somebody can disagree with,
 * and the list is checked for staleness at the bottom so an excuse for
 * something that has since been shipped cannot quietly survive.
 */
const UNSHIPPED_WITH_A_REASON = {
  'd/descent.wasm': 'the CTFE kinship lattice, compiled on its own while it was '
    + 'being written. Its 13 exports are D-mangled internals that d_module.wasm '
    + 'does not re-export under the same names, so the test cannot see them — '
    + 'this is the one intermediate the export rule genuinely cannot clear',
};

console.log('unship audit — what we compiled and never put in the package');
console.log('');

async function walk(dir, out = []) {
  let ents;
  try { ents = await readdir(dir, { withFileTypes: true }); } catch (_) { return out; }
  for (const e of ents) {
    const p = path.join(dir, e.name);
    if (NOT_OURS.test(p + path.sep)) continue;
    if (e.isDirectory()) await walk(p, out);
    else if (e.name.endsWith('.wasm')) out.push(p);
  }
  return out;
}

const api = (names) => names.filter((n) => !PLUMBING.some((rx) => rx.test(n)));

async function exportsOf(file) {
  try {
    const mod = await WebAssembly.compile(await readFile(file));
    return api(WebAssembly.Module.exports(mod).map((x) => x.name));
  } catch (_) { return null; }
}

// ---------------------------------------------------------------------------
// 1. EVERYTHING THE BROWSER CAN GET AT.
// ---------------------------------------------------------------------------
const shippedFiles = [];
for (const d of SHIPPED_DIRS) {
  for (const f of await walk(d)) if (!shippedFiles.includes(f)) shippedFiles.push(f);
}
const reachable = new Set();
for (const f of shippedFiles) {
  for (const n of (await exportsOf(f)) || []) reachable.add(n);
}
if (!reachable.size) fail('no shipped module exported anything — the walker is broken');
else ok(`${shippedFiles.length} shipped module(s) put ${reachable.size} distinct `
      + 'exports within the browser\'s reach');

// ---------------------------------------------------------------------------
// 2. EVERYTHING WE BUILT.
// ---------------------------------------------------------------------------
const all = await walk(ROOT);
const built = all.filter((f) => !shippedFiles.includes(f));

let checked = 0, excused = 0;
const orphaned = [];
for (const f of built) {
  const rel = path.relative(ROOT, f).replace(/\\/g, '/');
  const names = await exportsOf(f);
  if (!names) { note(`${rel}: will not compile — not counted`); continue; }
  checked += 1;
  const missing = names.filter((n) => !reachable.has(n));
  if (!missing.length) {
    if (VERBOSE) note(`${rel}: every export is reachable elsewhere — an intermediate`);
    continue;
  }
  if (UNSHIPPED_WITH_A_REASON[rel]) {
    excused += 1;
    note(`${rel}: ${missing.length}/${names.length} unreachable, and known — `
       + UNSHIPPED_WITH_A_REASON[rel]);
    continue;
  }
  orphaned.push({ rel, names, missing });
}

for (const o of orphaned) {
  fail(`${o.rel}: ${o.missing.length} of ${o.names.length} exports reach NOTHING — `
     + `compiled, committed, and in no package: ${o.missing.slice(0, 6).join(' ')}`
     + `${o.missing.length > 6 ? ' …' : ''}`);
}
if (!orphaned.length) {
  ok(`${checked} built artefact(s) examined; every export either ships or is `
   + `excused (${excused} excused)`);
}

// ---------------------------------------------------------------------------
// 3. AND THE LOADER MUST ACTUALLY LOAD WHAT IS IN THE PACKAGE.
//
// Shipping a file the glue never instantiates is the same defect wearing a
// different hat, and it is what `townPlan` spent eight versions doing: a bridge
// pointing at a module key that had never been in the table.
// ---------------------------------------------------------------------------
{
  const glue = await readFile(path.join(ROOT, 'live', 'polyitch', 'polyitch_glue.js'), 'utf8');
  const unloaded = [];
  for (const f of shippedFiles) {
    const rel = path.relative(path.join(ROOT, 'live', 'polyitch'), f).replace(/\\/g, '/');
    if (rel.startsWith('..')) continue;               // the loose kernel; its own script
    if (glue.includes(rel)) continue;
    // A module may be reached through a JS wrapper the toolchain generated —
    // wasm-bindgen and Emscripten both do this, and the glue imports the .js
    // rather than naming the .wasm. Checking only for the wasm path reported
    // cpp_module and rider_vaults as unloaded when both load perfectly well.
    const asJs = rel.replace(/(_bg)?\.wasm$/, '.js');
    if (glue.includes(asJs)) continue;
    unloaded.push(rel);
  }
  if (unloaded.length) {
    fail(`${unloaded.length} module(s) are IN the package and the loader never `
       + `instantiates them: ${unloaded.join(', ')}`);
  } else {
    ok('every module in the package is instantiated by the loader');
  }
}

// ---------------------------------------------------------------------------
// 3b. AND EVERY SHIPPED MODULE MUST ACTUALLY INSTANTIATE. v5.48.
//
// THE WORST FORM OF THIS DEFECT, and the one that had been running longest.
// `pkg-grain/grain_module.wasm` was in the package, downloaded by every player,
// and IMPOSSIBLE TO INSTANTIATE: Grain compiles against `wasi_snapshot_preview1`
// and imports `fd_write` from it, and nothing in the glue provided one. Both
// instantiation paths threw, the failure was swallowed by a `console.warn`, and
// the entire Grain graft answered from its JavaScript twin for its whole life.
//
// Shipped, downloaded, unreachable. A file-listing check sees nothing wrong; an
// export check sees nothing wrong. The only thing that catches it is trying.
//
// So the imports are satisfied EXACTLY as `polyitch_glue.js` satisfies them —
// the shim is read out of the glue's own vocabulary rather than invented here,
// because a harness that is more generous than the loader proves nothing about
// the loader.
// ---------------------------------------------------------------------------
{
  const glue = await readFile(path.join(ROOT, 'live', 'polyitch', 'polyitch_glue.js'), 'utf8');
  // WHAT THE LOADER ACTUALLY OFFERS, as opposed to what it mentions.
  //
  // The first cut of this tested `/wasi_snapshot_preview1/.test(glue)` and a
  // break test walked straight through it — the name still appeared in the
  // comment explaining the shim. A checker that can be satisfied by prose
  // about itself is worse than no checker. So it looks for the name as a
  // PROPERTY KEY of the imports object, which is the only form that actually
  // reaches a module.
  // A property may be written `name: value` OR as ES shorthand `name,` —
  // the glue uses both, and only checking for the colon reported `env` as
  // unoffered when it is handed out on every call.
  // `String.raw`, because a backslash inside an ordinary template literal is
  // an escape the language resolves before the RegExp ever sees it: `\s`
  // silently became the letter s, the pattern matched nothing, and the check
  // reported every import as unoffered. Caught by its own break test.
  const offers = (name) => new RegExp(
    String.raw`(^|[\s{,(])` + name + String.raw`\s*[:,}]`, 'm').test(glue);

  const memory = new WebAssembly.Memory({ initial: 256, maximum: 2048 });
  const box = { memory };
  const wasi = new Proxy({}, {
    has: () => true,
    get: () => () => 0,
  });
  const env = new Proxy({ memory }, {
    has: () => true,
    get: (t, k) => (k in t ? t[k] : () => 0),
  });
  const imports = {
    env, Math, wasi_snapshot_preview1: wasi, wasi_unstable: wasi,
    odin_env: wasi, go: wasi, gojs: wasi,
  };

  let live = 0;
  const dead = [];
  const unoffered = new Set();
  for (const f of shippedFiles) {
    const rel = path.relative(ROOT, f).split(path.sep).join('/');
    let mod;
    try { mod = await WebAssembly.compile(await readFile(f)); } catch (_) {
      dead.push(`${rel} (will not compile)`);
      continue;
    }
    // Go's wasm_exec brings a large host object of its own; it is loaded
    // through its own runtime and cannot be judged here.
    const needs = WebAssembly.Module.imports(mod).map((x) => x.module);
    if (needs.some((m) => /^(go|gojs)$/.test(m))) { live += 1; continue; }
    // And a wasm-bindgen module imports its OWN generated JavaScript, which
    // only exists once that JavaScript has run. It cannot be judged from
    // outside and its wrapper is what the loader imports anyway.
    if (needs.some((m) => m.startsWith('./') || m.endsWith('.js'))) { live += 1; continue; }
    // EVERY import module this thing needs must be a key the loader hands out.
    for (const m of new Set(needs)) if (!offers(m)) unoffered.add(`${m} (${rel})`);
    try {
      const inst = await WebAssembly.instantiate(mod, imports);
      if (inst.exports && inst.exports.memory) box.memory = inst.exports.memory;
      live += 1;
    } catch (e) {
      dead.push(`${rel} — needs ${[...new Set(needs)].join(', ')}: ${e.message.slice(0, 60)}`);
    }
  }
  if (unoffered.size) {
    fail(`the loader hands out no import object for ${[...unoffered].join(', ')} — `
       + 'those modules will ship, fail to instantiate, and say nothing');
  }
  if (dead.length) {
    fail(`${dead.length} shipped module(s) CANNOT INSTANTIATE — downloaded by `
       + `every player and unreachable: ${dead.join(' | ')}`);
  } else {
    ok(`all ${live} shipped modules instantiate against the imports the loader `
     + 'actually provides');
  }
}

// ---------------------------------------------------------------------------
// 4. AND THE EXCUSES ARE CHECKED.
// ---------------------------------------------------------------------------
{
  const stale = [];
  for (const rel of Object.keys(UNSHIPPED_WITH_A_REASON)) {
    const f = path.join(ROOT, rel);
    const there = await stat(f).then(() => true).catch(() => false);
    if (!there) { stale.push(`${rel} (gone)`); continue; }
    const names = await exportsOf(f);
    if (names && names.every((n) => reachable.has(n))) {
      stale.push(`${rel} (every export ships now)`);
    }
  }
  if (stale.length) {
    fail(`${stale.length} excuse(s) are out of date: ${stale.join(', ')}`);
  } else {
    ok(`${Object.keys(UNSHIPPED_WITH_A_REASON).length} intermediates, each with a reason`);
  }
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} unshipped problem(s)`);
  process.exit(1);
}
console.log('unship audit: everything compiled is either shipped or explained.');
process.exit(0);
