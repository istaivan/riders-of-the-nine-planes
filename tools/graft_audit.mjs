// ============================================================================
// GRAFT AUDIT — ask the ARTEFACT what it exports, not the source what it says.
//
//   node tools/graft_audit.mjs
//   node tools/graft_audit.mjs --self-test   prove this audit can fail
//
// WHY THIS EXISTS, and it is the single most productive check written in this
// project since `verify_js.py`:
//
// At v4.10 the polyglot graft looked magnificent. Twelve languages detected,
// twelve pkg- directories, a glue file that named them all, and a HOW THIS WAS
// MADE page that listed them by job. What was actually IN THE PAGE was:
//
//     assembly/   3,263 lines, 224 exported functions   ->  9 shipped
//     zig/        7 modules, all tested                 -> 13 shipped
//     cpp/        6 translation units                   -> 14 shipped
//     d/          298 exports, committed and working    ->  0 shipped
//     odin/       139 exports, committed and working    ->  0 shipped
//     grain/       66 exports, committed and working    ->  0 shipped
//     malbolge/    31 exports, committed and working    ->  0 shipped
//
// Every one of those was a silent success. polyitch compiles a backend's ENTRY
// POINT and follows its imports; nothing imported the siblings, so five
// AssemblyScript modules and six Zig modules were compiled by nobody. Its C++
// backend took `.next()` off the list of sources it had just collected. And a
// backend whose compiler was missing shipped nothing at all, even when a
// perfectly good `.wasm` was committed three feet away.
//
// None of it failed. Nothing was red. The zip built, the page ran, and the
// languages were decorative.
//
// THE RULE THIS FILE ENFORCES:
//
//     A SOURCE FILE THAT DECLARES AN EXPORT MUST BE ABLE TO POINT AT A
//     SHIPPED ARTEFACT THAT HAS IT.
//
// It is deliberately coarse — it compares COUNTS and spot-checks NAMES, not
// behaviour — because the failure it exists for is not subtle. It is the
// difference between 224 and 9.
// ============================================================================
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'live', 'src');
const PKG = path.join(ROOT, 'live', 'polyitch');

const problems = [];
const fail = (m) => { problems.push(m); console.log('  FAIL    ' + m); };
const ok = (m) => console.log('  ok      ' + m);
const note = (m) => console.log('  ·       ' + m);

/** Every export name of a wasm file, or null if it will not compile. */
async function exportsOf(file) {
  try {
    const mod = await WebAssembly.compile(await readFile(file));
    return WebAssembly.Module.exports(mod).map((e) => e.name);
  } catch (_) {
    return null;
  }
}

/** Walk a directory for files with any of these extensions. */
async function sourcesIn(dir, exts) {
  try {
    const names = await readdir(dir);
    const out = [];
    for (const n of names) {
      const p = path.join(dir, n);
      if (!(await stat(p)).isFile()) continue;
      if (exts.some((e) => n.endsWith(e))) out.push(p);
    }
    return out;
  } catch (_) {
    return [];
  }
}

/**
 * THE BACKENDS, and how to count what each source DECLARES.
 *
 * The patterns are the language's own way of saying "this crosses the wasm
 * boundary". A source file that says it none of those ways is not counted.
 */
const BACKENDS = [
  {
    lang: 'zig', dir: 'zig', exts: ['.zig'],
    pkg: 'pkg-zig/zig_module.wasm',
    declares: /^\s*export fn\s+(\w+)/gm,
    // Test files and the root aggregator declare nothing themselves.
    skip: (f) => /root\.zig$/.test(f),
  },
  {
    lang: 'assemblyscript', dir: 'assembly', exts: ['.ts'],
    pkg: 'pkg-as/as_module.wasm',
    declares: /^\s*export function\s+(\w+)/gm,
    skip: (f) => /main\.ts$/.test(f),
  },
  {
    lang: 'cpp', dir: 'cpp', exts: ['.cpp'],
    pkg: 'pkg-cpp/cpp_module.wasm',
    declares: /^\s*KEEP\s+\w[\w:*&<>\s]*?\b(\w+)\s*\(/gm,
    // EMCC MINIFIES THE WASM EXPORT NAMES to single letters and puts the real
    // surface in the JS glue, where `ccall` finds it. Asking the `.wasm` what
    // it exports gets back `a b c d e ...` — true, and useless. So this
    // backend is audited against its glue instead: the thing the page actually
    // calls through. (Caught by this file's own first run, which is the right
    // way to find out that a check is looking in the wrong place.)
    surface: 'pkg-cpp/cpp_module.js',
  },
  {
    lang: 'clang', dir: 'tools/wasm', exts: ['_kernel.c'],
    pkg: 'pkg-clang/rider_poly_kernel.wasm',
    declares: /^(?:int|unsigned|long|short|float|double|void)\s+(rp_\w+)\s*\(/gm,
    only: /rider_poly_kernel\.c$/,
  },
];

console.log('graft audit — what the sources declare vs what the page loads');
console.log('');

for (const b of BACKENDS) {
  const files = (await sourcesIn(path.join(ROOT, b.dir), b.exts))
    .filter((f) => !(b.skip && b.skip(f)))
    .filter((f) => !b.only || b.only.test(f))
    .filter((f) => !/_test\.|\.test\./.test(f));
  if (!files.length) { note(`${b.lang}: no sources found in ${b.dir}/`); continue; }

  const declared = new Map();          // name -> file it came from
  for (const f of files) {
    const text = await readFile(f, 'utf8');
    // Strip block and line comments so a doc comment naming an export does not
    // count as one. (Learned by `verify_js.py` the same way.)
    const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    for (const m of code.matchAll(b.declares)) declared.set(m[1], path.basename(f));
  }
  if (!declared.size) { note(`${b.lang}: ${files.length} files, none declaring an export`); continue; }

  let shipped = null;
  if (b.surface) {
    try {
      const glue = await readFile(path.join(PKG, b.surface), 'utf8');
      shipped = [...glue.matchAll(/_([A-Za-z_]\w{2,})/g)].map((m) => m[1]);
    } catch (_) { shipped = null; }
  } else {
    shipped = await exportsOf(path.join(PKG, b.pkg));
  }
  if (shipped === null) {
    fail(`${b.lang}: ${b.pkg} is missing or will not compile — ${declared.size} declared exports ship nowhere`);
    continue;
  }
  const have = new Set(shipped);
  const missing = [...declared.keys()].filter((n) => !have.has(n));
  const byFile = new Map();
  for (const n of missing) {
    const f = declared.get(n);
    byFile.set(f, (byFile.get(f) | 0) + 1);
  }

  if (missing.length) {
    // A whole FILE missing is the disease this exists for; a stray name is
    // usually an inlined helper and is reported without failing.
    const whole = [...byFile.entries()].filter(([f, n]) => {
      const total = [...declared.entries()].filter(([, ff]) => ff === f).length;
      return n === total;
    });
    if (whole.length) {
      fail(`${b.lang}: ${whole.length} source file(s) ship NOTHING — `
         + whole.map(([f, n]) => `${f} (${n} exports)`).join(', '));
    } else {
      note(`${b.lang}: ${shipped.length} shipped, ${missing.length} declared names absent `
         + `(inlined or renamed): ${missing.slice(0, 4).join(', ')}`);
      ok(`${b.lang}: every source file is represented in the shipped module`);
    }
  } else {
    ok(`${b.lang}: all ${declared.size} declared exports are in ${path.basename(b.pkg)} `
     + `(${shipped.length} total)`);
  }
}

// ---------------------------------------------------------------------------
// AND THE LANGUAGES THAT SHIP A COMMITTED MODULE RATHER THAN A BUILT ONE.
//
// D, Odin, Grain and Malbolge have no toolchain on this machine. polyitch now
// adopts their committed `.wasm` — but an adopted module that never reaches
// `pkg-` is the same silent nothing in a new coat, so it is checked here.
// ---------------------------------------------------------------------------
console.log('');
for (const [lang, file] of [
  ['d', 'pkg-d/d_module.wasm'],
  ['odin', 'pkg-odin/chancery.wasm'],
  ['grain', 'pkg-grain/grain_module.wasm'],
  ['malbolge', 'pkg-malbolge/malbolge.wasm'],
]) {
  const ex = await exportsOf(path.join(PKG, file));
  if (ex === null) fail(`${lang}: ${file} is not in the package — the language ships nothing`);
  else ok(`${lang}: ${ex.length} exports shipped from a committed module`);
}

// ---------------------------------------------------------------------------
// THE GLUE MUST NOT POINT OUTSIDE THE PACKAGE.
//
// The first version of the adopt-a-prebuilt feature wrote an ABSOLUTE MACHINE
// PATH into a browser fetch. It "worked" on the machine that built it and
// nowhere else, which is the worst possible outcome — a bug that only exists
// for other people.
// ---------------------------------------------------------------------------
{
  const glue = await readFile(path.join(PKG, 'polyitch_glue.js'), 'utf8');
  const bad = [...glue.matchAll(/instantiate\w*\(\s*'([^']+)'/g)]
    .map((m) => m[1])
    .filter((u) => /^[A-Za-z]:|^\/\/|^file:|\\/.test(u));
  if (bad.length) fail(`the glue fetches ${bad.length} path(s) outside the package: ${bad[0]}`);
  else ok('every module the glue loads is inside the package');
}

// ---------------------------------------------------------------------------
// THE THIRD QUESTION, added v4.90: IS THE BRIDGE CALLED?
//
// This tool was written to ask whether a language that DECLARES an export
// SHIPS one, after v4.20 found that 91% of the polyglot graft was not in the
// build. It has asked that faithfully ever since and it has been asking half
// the question.
//
// `polyglot.js` is the seam: every distilled function gets a `PG.name` entry
// that prefers the wasm and falls back to a hand-written JS twin. An entry
// nothing calls is a function that was written in C, compiled, exported,
// shipped, twinned, and then never reached from the game — and every check in
// this project passed it, because every check was looking at the artefact and
// not at the CALLER.
//
// Measured the day this was written: **34 of 66 entries had never been
// called**, including all seven of v4.70's succession functions, whose release
// note says the arithmetic was distilled "because the same arithmetic decides
// whether the player may press and whether a rival presses first." It did not
// decide either. The JS reference did, twice.
//
// Same lesson as the ILBM decoder and the eight unimplemented blurbs, one
// layer further in: reachable is not the same as reached.
// ---------------------------------------------------------------------------
{
  const bridge = await readFile(path.join(SRC, 'polyglot.js'), 'utf8');
  // v5.45 - AND `export function` COUNTS AS A BRIDGE ENTRY TOO.
  //
  // This matched only the object-literal form `  name: (` inside the PG
  // object, and `polyglot.js` has been growing `export function` entries
  // since v3.62 -- the whole peristaltic sweep is written that way. So the
  // audit has been reporting "all 70 bridge entries are called" while
  // twenty-odd others it could not see sat uncalled beside them, which is
  // exactly the shape of every defect this project keeps finding: a checker
  // that silently covers less than it claims.
  const entries = [
    ...[...bridge.matchAll(/^ {2}([a-zA-Z][A-Za-z0-9_]*):\s*\(/gm)].map((m) => m[1]),
    ...[...bridge.matchAll(/^export function ([a-zA-Z][A-Za-z0-9_]*)\s*\(/gm)].map((m) => m[1]),
  ];

  const files = (await readdir(SRC)).filter((f) => f.endsWith('.js') && f !== 'polyglot.js');
  let client = '';
  for (const f of files) client += await readFile(path.join(SRC, f), 'utf8');

  // AND A NAMED IMPORT IS A CALL. The second half of the same blind spot:
  // this tested only for `PG.name`, and `lattice.js` and its kin do
  // `import { reachLoad } from './polyglot.js'` and then call it bare. Twelve
  // entries that are called on every turn were being reported as dead, which
  // is worse than missing them — a false alarm in a checker is what teaches
  // people to stop reading it.
  /**
   * BRIDGE ENTRIES THAT ARE UNCALLED ON PURPOSE, with the reason.
   *
   * Same rule as everywhere else in this tree: either it is called, or it is
   * named here with a sentence somebody can disagree with. A bare count of
   * uncalled entries is what taught everybody to stop reading the count.
   */
  const UNCALLED_WITH_A_REASON = {
    enthuseScale: 'superseded in v5.45 by `enthuseDmg`, which does the multiply '
      + 'AND the omni-relic add in one call. The old entry is kept because the C '
      + 'export it wraps is still in the kernel and still parity-tested; deleting '
      + 'the bridge would only hide it',
    polyHash: "the kernel's own mixer, exposed so anything that must mix the "
      + 'same way it does can. Nothing needs to yet — every current caller has '
      + 'its own seeded rng — and inventing a caller to satisfy a count would be '
      + 'worse than the count',
    // v5.51: musterLances is GONE, not excused. The bridge named a Go
    // function that never existed, and rather than build an ABI to a number
    // we would have declined to believe, the question changed: JavaScript
    // keeps the arithmetic and Go is asked for the sentence it is built to
    // produce. `marshalMuster` is what stands there now, and it is called.
    //
    // v5.55: townStranded / townPlan are CALLED. generateTown stamps the
    // kernel with the same seed and reads the stranded count. The excuse
    // that "the day something generates towns that way it is already wired"
    // was the pretend-wired shape this audit exists to catch.
  };

  const bare = new RegExp('(?<![\w$.])NAME(?![\w$])');
  const uncalled = entries.filter((n) => {
    if (UNCALLED_WITH_A_REASON[n]) return false;
    if (client.includes(`PG.${n}`)) return false;
    return !new RegExp(bare.source.replace('NAME', n)).test(client);
  });
  for (const [n, why] of Object.entries(UNCALLED_WITH_A_REASON)) {
    note(`${n}: uncalled, and known — ${why}`);
  }
  // AND THE REASONS LIST IS CHECKED. An exemption for an entry that has since
  // been wired is a lie the next reader inherits.
  const stale = Object.keys(UNCALLED_WITH_A_REASON)
    .filter((n) => client.includes(`PG.${n}`)
      || new RegExp(bare.source.replace('NAME', n)).test(client));
  if (stale.length) {
    fail(`${stale.length} bridge exemption(s) name something now called: ${stale.join(', ')}`);
  }
  if (!entries.length) {
    fail('no PG entries found at all — the matcher has stopped looking');
  } else if (uncalled.length) {
    // A NOTE, not a failure, and deliberately so. Some of these are genuinely
    // waiting on a system that is not built yet, and turning this red today
    // would make the whole suite red for a reason nobody could fix in one
    // session. What it must never do is stay SILENT.
    note(`${uncalled.length} of ${entries.length} polyglot bridge entries are never `
       + `called from live/src — the wasm is shipped and unreachable: `
       + `${uncalled.slice(0, 6).join(', ')}${uncalled.length > 6 ? '…' : ''}`);
    const pct = Math.round((uncalled.length / entries.length) * 100);
    if (pct >= 50) {
      fail(`${pct}% of the polyglot bridge is dead — more of it is unreachable than `
         + 'reachable, which means the distillation is decorative');
    }
  } else {
    ok(`all ${entries.length} polyglot bridge entries are called from the client`);
  }
}

if (process.argv.includes('--self-test')) {
  console.log('');
  console.log('self-test: asking for a module that is not there');
  const ex = await exportsOf(path.join(PKG, 'pkg-nowhere/nothing.wasm'));
  if (ex !== null) { console.log('  FAIL    a missing module reported exports'); process.exit(1); }
  console.log('  ok      a missing module is detected as missing');
}

console.log('');
if (problems.length) {
  console.log(problems.length + ' backend(s) declare more than they ship');
  process.exit(1);
}
console.log('graft audit: every language that declares an export ships one.');
process.exit(0);
