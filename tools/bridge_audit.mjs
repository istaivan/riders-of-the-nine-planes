// ============================================================================
// BRIDGE AUDIT — does every bridge actually FIT the wasm it points at?
//
//   node tools/bridge_audit.mjs
//   node tools/bridge_audit.mjs --verbose
//
// v5.50. The other audits ask coarser questions and all of them pass while
// this one fails:
//
//   `graft_audit`   is every bridge entry CALLED?              (yes)
//   `wasm_audit`    is every shipped export NAMED?             (yes)
//   `unship_audit`  did everything we built get PACKAGED?      (yes)
//   this one        does the call actually FIT the function?
//
// ── THE FAILURE MODE IT EXISTS FOR ────────────────────────────────────────
// A JavaScript call into WebAssembly with the wrong number of arguments DOES
// NOT THROW. Missing arguments are padded with zero and extra ones are
// dropped. The call succeeds, returns a number, and means something else.
//
// That is exactly what `watEdgeHash` did: `rp_edge_hash` is `(seed, x, y)` and
// the bridge passed two arguments, so every border key in the game was hashed
// from a seed of nothing — deterministically, silently, and wrongly. Nothing
// else in the tree could see it, because every other check was satisfied: the
// module shipped, it loaded, the bridge was called, and it gave an answer.
//
// ── AND THE SECOND QUESTION ───────────────────────────────────────────────
// Every module key a bridge names must exist in the loader's table. A bridge
// pointing at a key that has never been in it falls through to its twin
// forever without a word — which `townPlan` did for eight versions.
// ============================================================================
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERBOSE = process.argv.includes('--verbose');

const problems = [];
const fail = (m) => { problems.push(m); console.log('  FAIL    ' + m); };
const ok = (m) => console.log('  ok      ' + m);
const note = (m) => console.log('  ·       ' + m);

console.log('bridge audit — does every bridge fit the wasm it points at?');
console.log('');

// ---------------------------------------------------------------------------
// 0. EVERY SHIPPED FUNCTION, AND HOW MANY ARGUMENTS IT REALLY TAKES.
//
// Read off the instantiated exports, not the source. `Function.length` on a
// wasm export is the declared parameter count, which is the only authority.
// ---------------------------------------------------------------------------
const wasi = new Proxy({}, { has: () => true, get: () => () => 0 });
const env = new Proxy({ memory: new WebAssembly.Memory({ initial: 256 }) }, {
  has: () => true,
  get: (t, k) => (k in t ? t[k] : () => 0),
});
const imports = {
  env, Math, wasi_snapshot_preview1: wasi, wasi_unstable: wasi, odin_env: wasi,
};

const arity = new Map();          // export name -> parameter count
const homes = new Map();          // export name -> which module it came from
const compiled = new Set();       // names that EXIST even if instantiate failed
{
  const P = path.join(ROOT, 'live', 'polyitch');
  for (const d of (await readdir(P).catch(() => []))) {
    if (!d.startsWith('pkg-')) continue;
    for (const f of (await readdir(path.join(P, d)).catch(() => []))) {
      if (!f.endsWith('.wasm')) continue;
      const buf = await readFile(path.join(P, d, f)).catch(() => null);
      if (!buf) continue;
      // v5.55 — COMPILE FIRST. Go (and anything that wants wasm_exec / a
      // scheduler) throws on instantiate against this stub, and the first
      // draft treated a failed instantiate as "the function does not exist".
      // `marshal_muster_reasons` has been in the bytes since it was written
      // and this audit reported it as the one bridge pointing nowhere.
      try {
        const mod = await WebAssembly.compile(buf);
        for (const e of WebAssembly.Module.exports(mod)) {
          if (e.kind !== 'function') continue;
          compiled.add(e.name);
          if (!homes.has(e.name)) homes.set(e.name, `${d}/${f}`);
        }
      } catch (_) { /* a file that will not compile is not a function */ }
      let inst;
      try {
        const r = await WebAssembly.instantiate(buf, imports);
        inst = r.instance;
      } catch (_) { continue; }
      for (const [k, v] of Object.entries(inst.exports)) {
        if (typeof v !== 'function' || arity.has(k)) continue;
        arity.set(k, v.length);
        homes.set(k, `${d}/${f}`);
      }
    }
  }
}
/**
 * AND THE NAMES A JS WRAPPER PROVIDES.
 *
 * Emscripten minifies a wasm's exports to single letters and resolves the real
 * names through its generated JavaScript, as `_name`. So a function can be
 * perfectly reachable while the wasm's own export table shows nothing but
 * `a b c d`, and an audit that reads only the wasm calls ten working C++
 * bridges dead. Arity cannot be checked for these — the wrapper declares none
 * — and saying so is better than guessing.
 */
const viaWrapper = new Set();
for (const dir of (await readdir(path.join(ROOT, 'live', 'polyitch')).catch(() => []))) {
  if (!dir.startsWith('pkg-')) continue;
  const here = path.join(ROOT, 'live', 'polyitch', dir);
  for (const f of (await readdir(here).catch(() => []))) {
    if (!f.endsWith('.js')) continue;
    const body = await readFile(path.join(here, f), 'utf8').catch(() => '');
    // Emscripten: `_name`. wasm-bindgen: `export function name`. Two
    // toolchains, two conventions, and an audit that knew only the first
    // called nine perfectly live Rust bridges dead.
    for (const m of body.matchAll(/_([a-z][a-z_0-9]{3,})/g)) viaWrapper.add(m[1]);
    for (const m of body.matchAll(/export function ([a-z][a-z_0-9]*)/g)) viaWrapper.add(m[1]);
    for (const m of body.matchAll(/^\s*([a-z][a-z_0-9]{3,})\s*\(/gm)) viaWrapper.add(m[1]);
  }
}

if (!arity.size) fail('no shipped module would instantiate — nothing to check against');
else ok(`${arity.size} shipped functions, with the parameter counts they declare`);

// ---------------------------------------------------------------------------
// 1. THE BRIDGE'S OWN CALL SITES.
// ---------------------------------------------------------------------------
const bridge = await readFile(path.join(ROOT, 'live', 'src', 'polyglot.js'), 'utf8');

/** Split an argument list on top-level commas — `f(a, b)` is ONE argument. */
function splitArgs(s) {
  const t = s.trim();
  if (!t) return [];
  const out = [];
  let depth = 0, cur = '';
  for (const ch of t) {
    if (ch === '(' || ch === '[' || ch === '{') depth += 1;
    if (ch === ')' || ch === ']' || ch === '}') depth -= 1;
    if (ch === ',' && depth === 0) { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

const CALLS = /prefer\(\s*\[([^\]]*)\]\s*,\s*'([^']+)'\s*,\s*\[([\s\S]*?)\]\s*,/g;
const sites = [];
for (const m of bridge.matchAll(CALLS)) {
  sites.push({
    keys: m[1].split(',').map((s) => s.trim().replace(/['"`]/g, '')).filter(Boolean),
    fn: m[2],
    args: splitArgs(m[3]).length,
  });
}
if (!sites.length) fail('no prefer() call sites were found — the matcher has stopped looking');
else ok(`${sites.length} prefer() call sites read out of polyglot.js`);

// ---------------------------------------------------------------------------
// 2. THE ARITY MUST MATCH. This is the whole reason the file exists.
// ---------------------------------------------------------------------------
{
  let checked = 0, bad = 0, unknown = 0;
  for (const s of sites) {
    const want = arity.get(s.fn);
    if (want === undefined) { unknown += 1; continue; }
    checked += 1;
    if (s.args !== want) {
      bad += 1;
      fail(`${s.fn}: the bridge passes ${s.args} argument(s) and the wasm declares `
         + `${want} (${homes.get(s.fn)}). WebAssembly pads the missing ones with `
         + 'ZERO and drops the extra ones — the call succeeds and means something else');
    }
  }
  if (!bad) ok(`all ${checked} bridges that point at a shipped function fit its signature`);
  if (unknown) {
    const wrapped = sites.filter(
      (x) => arity.get(x.fn) === undefined && viaWrapper.has(x.fn)).length;
    const nowhere = unknown - wrapped;
    if (wrapped) {
      note(`${wrapped} bridge(s) resolve through a generated JS wrapper rather than a `
         + 'raw export — reachable, but their arity cannot be checked from here');
    }
    // AND THE ONE PLACE THIS AUDIT CANNOT SEE.
    //
    // .NET exposes its methods through `getAssemblyExports` off a webcil
    // assembly, not as wasm exports and not as names in a readable wrapper.
    // A bridge naming `csharp` therefore looks dead from out here and is not:
    // `csharp/Catalog.cs` carries [JSExport] on every one of them. Stating the
    // limit is better than reporting ten false alarms every run, and better
    // than quietly dropping them from the count.
    const dotnet = sites.filter((x) => arity.get(x.fn) === undefined
      && !viaWrapper.has(x.fn) && x.keys.includes('csharp')).length;
    if (dotnet) {
      note(`${dotnet} bridge(s) go to .NET, whose [JSExport] methods this audit `
         + 'cannot see from outside the runtime — checked by csharp/Catalog.cs instead');
    }
    const compiledOnly = sites.filter((x) => arity.get(x.fn) === undefined
      && !viaWrapper.has(x.fn) && !x.keys.includes('csharp') && compiled.has(x.fn)).length;
    const trulyDead = sites.filter((x) => arity.get(x.fn) === undefined
      && !viaWrapper.has(x.fn) && !x.keys.includes('csharp') && !compiled.has(x.fn));
    if (compiledOnly) {
      note(`${compiledOnly} bridge(s) name a function that is in the wasm bytes `
        + 'but this stub cannot instantiate the module (Go needs wasm_exec) — '
        + 'present, arity unread');
    }
    if (trulyDead.length) {
      fail(`${trulyDead.length} bridge(s) name a function NO shipped module has `
        + `under any name: ${trulyDead.map((x) => x.fn).join(', ')}`);
    }
  }
  if (checked < 20) {
    fail(`only ${checked} bridges could be checked at all — the arity table is too thin `
       + 'to be evidence');
  }
}

// ---------------------------------------------------------------------------
// 3. EVERY MODULE KEY A BRIDGE NAMES MUST BE IN THE LOADER'S TABLE.
// ---------------------------------------------------------------------------
{
  const glue = await readFile(
    path.join(ROOT, 'live', 'polyitch', 'polyitch_glue.js'), 'utf8');
  const tbl = glue.slice(glue.indexOf('const modules = {'));
  const have = new Set([...tbl.matchAll(/^\s{4}([a-zA-Z_][\w]*)\s*:/gm)].map((x) => x[1]));
  if (have.size < 5) fail('the loader table could not be read');
  const bad = sites.filter((s) => !s.keys.some((k) => have.has(k)));
  if (bad.length) {
    for (const s of bad.slice(0, 8)) {
      fail(`${s.fn} names ${s.keys.join(' | ')} and the loader has no such key — `
         + 'it will fall through to its twin forever, silently');
    }
  } else {
    ok(`every bridge names at least one key the loader actually hands out `
     + `(${have.size} keys)`);
  }
}

// ---------------------------------------------------------------------------
// 4. AND THE FUNCTION MUST BE WHERE THE BRIDGE SAYS IT IS.
//
// A bridge may name several keys as fallbacks, but if the function lives in a
// module NONE of them names, the fallbacks are decoration and the twin always
// answers. `townPlan` looked exactly like this.
// ---------------------------------------------------------------------------
{
  const KEY_TO_PKG = {
    rider_kernel: 'pkg-clang/rider_kernel.wasm',
    rider_poly_kernel: 'pkg-clang/rider_poly_kernel.wasm',
    clang: 'pkg-clang/', c_module: 'pkg-clang/c_module.wasm', c: 'pkg-clang/',
    cpp_module: 'pkg-cpp/', cpp: 'pkg-cpp/',
    d_module: 'pkg-d/', malbolge: 'pkg-malbolge/',
    grain_module: 'pkg-grain/grain_module.wasm', grain: 'pkg-grain/',
    grain_lists: 'pkg-grain/lists.wasm', grain_reckoning: 'pkg-grain/reckoning.wasm',
    grain_testimony: 'pkg-grain/testimony.wasm', grain_herald: 'pkg-grain/herald.wasm',
    grain_all: 'pkg-grain/',
    odin_module: 'pkg-odin/', odin: 'pkg-odin/',
    zig_module: 'pkg-zig/', zig: 'pkg-zig/',
    go_module: 'pkg-go/', as_module: 'pkg-as/',
    wat_module: 'pkg-wat/', rust: 'pkg-rust/', rider_vaults: 'pkg-rust/',
  };
  let misplaced = 0, placed = 0;
  for (const s of sites) {
    const home = homes.get(s.fn);
    if (!home) continue;
    placed += 1;
    const reachable = s.keys.some((k) => {
      const pre = KEY_TO_PKG[k];
      return pre && home.startsWith(pre);
    });
    if (!reachable) {
      misplaced += 1;
      fail(`${s.fn} lives in ${home} and the bridge only looks in `
         + `${s.keys.join(' | ')} — the module is loaded and this bridge cannot see it`);
    }
  }
  if (!misplaced) {
    ok(`all ${placed} bridges look in a module that actually holds their function`);
  }
}

// ---------------------------------------------------------------------------
// 5. A LIVE SMOKE TEST. Call each one and check it comes back a number.
// ---------------------------------------------------------------------------
{
  let called = 0, threw = 0, notNumber = 0;
  for (const s of sites) {
    const want = arity.get(s.fn);
    if (want === undefined) continue;
    const P = path.join(ROOT, 'live', 'polyitch');
    const home = homes.get(s.fn);
    if (!home) continue;
    let fn = null;
    try {
      const r = await WebAssembly.instantiate(await readFile(path.join(P, home)), imports);
      fn = r.instance.exports[s.fn];
    } catch (_) { continue; }
    if (typeof fn !== 'function') continue;
    called += 1;
    try {
      const v = fn(...new Array(want).fill(1));
      if (typeof v !== 'number' && v !== undefined) notNumber += 1;
    } catch (_) { threw += 1; }
  }
  if (threw) {
    fail(`${threw} of ${called} bridged functions THREW when called with ones — a `
       + 'bridge that cannot survive being called is a bridge that will take the '
       + 'game down with it');
  } else if (notNumber) {
    fail(`${notNumber} bridged functions returned something that is not a number`);
  } else {
    ok(`${called} bridged functions called live: none threw, all returned numbers`);
  }
}

// ---------------------------------------------------------------------------
// 6. AND A KERNEL MUST EXPORT EVERYTHING ITS SOURCE DEFINES. v5.50.
//
// `rider_poly_kernel.c` grew fifteen functions across several versions and the
// build script's HAND-MAINTAINED export list was never updated. They compiled,
// they were committed, they were bridged — and the shipped module exported not
// one of them, so fifteen bridges fell through to their twins in silence.
//
// Nothing else could see it: the module shipped, it loaded, the bridges were
// "called", and every audit passed. The only way to notice is to ask the C
// what it defines and the wasm what it exports, and compare.
// ---------------------------------------------------------------------------
{
  const PAIRS = [
    ['tools/wasm/rider_kernel.c', 'live/polyitch/pkg-clang/rider_kernel.wasm'],
    ['tools/wasm/rider_poly_kernel.c', 'live/polyitch/pkg-clang/rider_poly_kernel.wasm'],
    ['c/wire.c', 'live/polyitch/pkg-clang/c_module.wasm'],
    ['c/muster.c', 'live/polyitch/pkg-clang/c_module.wasm'],
    ['c/townplan.c', 'live/polyitch/pkg-clang/c_module.wasm'],
  ];
  const DEFINES = /^(?:int32_t|uint32_t|int|unsigned int|float|void)\s+([a-z][a-z_0-9]*)\s*\(/gm;
  let missing = 0, pairs = 0;
  for (const [csrc, wasmPath] of PAIRS) {
    let src, names;
    try { src = await readFile(path.join(ROOT, csrc), 'utf8'); } catch (_) { continue; }
    try {
      const mod = await WebAssembly.compile(await readFile(path.join(ROOT, wasmPath)));
      names = new Set(WebAssembly.Module.exports(mod).map((x) => x.name));
    } catch (_) { continue; }
    pairs += 1;
    const defined = [...src.matchAll(DEFINES)].map((m) => m[1])
      .filter((n) => /^(rk_|rp_|wire_|mu_|town_|co_|fx_|bit_)/.test(n));
    const gone = [...new Set(defined)].filter((n) => !names.has(n));
    if (gone.length) {
      missing += gone.length;
      fail(`${csrc} defines ${gone.length} function(s) that ${path.basename(wasmPath)} `
         + `does not export: ${gone.slice(0, 8).join(' ')}${gone.length > 8 ? ' …' : ''} `
         + '— the build list has fallen behind the source');
    }
  }
  if (!pairs) note('no C source/wasm pair could be compared');
  else if (!missing) ok(`${pairs} C sources export everything they define`);
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} bridge problem(s)`);
  process.exit(1);
}
console.log('bridge audit: every bridge fits the function it points at.');
process.exit(0);
