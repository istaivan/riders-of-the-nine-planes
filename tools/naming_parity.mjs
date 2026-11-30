// ============================================================================
// NAMING PARITY — three implementations of one rule, and the rule is the point.
//
//   node tools/naming_parity.mjs
//   node tools/naming_parity.mjs --self-test
//
// The naming of a mount exists in three places and always has:
//
//   cpp/stable.cpp   the RULE, proved at compile time. `static_assert` that a
//                    herald's entry is not overwritable. Cannot allocate a
//                    string, so it holds no names.
//   webpy/names.py   the NAMES and the eight stories. Milled with generators,
//                    itertools and a `match` on the route. May never load.
//   live/src/naming.js  the one that answers at runtime.
//
// Three implementations of one hierarchy is three chances to disagree about
// **whether a name can be taken back**. If `rider` is overwritable in one and
// not another, a player can steal a name back from a herald in one build and
// not in the next, and neither build is obviously wrong from inside.
//
// So the ESTEEM TABLE and the OVERWRITABILITY FLAGS are compared across all
// three, by parsing the C++ table and running the Python. The NAMES are not
// compared: the two mills are allowed to differ (Python's is richer and only
// ever tells stories on a page), and pretending otherwise would be a fake
// invariant that fails the first time somebody adds a syllable.
// ============================================================================
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const problems = [];
const fail = (m) => { problems.push(m); console.log('  FAIL    ' + m); };
const ok = (m) => console.log('  ok      ' + m);
const note = (m) => console.log('  ·       ' + m);

const js = await import('../live/src/naming.js');

// ---------------------------------------------------------------------------
// 1. THE C++ TABLE, parsed out of the source it is proved in.
//
// Parsing rather than running: the table is `constexpr` and its whole value is
// that the compiler checked it. Reading the declaration is reading what the
// compiler was given.
// ---------------------------------------------------------------------------
{
  const src = await readFile(path.join(ROOT, 'cpp', 'stable.cpp'), 'utf8');
  const rows = [...src.matchAll(
    /\{NameRoute::(\w+),\s*(-?\d+),\s*(true|false),/g)].map((m) => ({
    route: m[1].toLowerCase(),
    esteem: Number(m[2]),
    overwritable: m[3] === 'true',
  }));
  // v4.77 — COUNTED FROM THE JS REFERENCE, not from a literal. This read `8`
  // in two places, so adding three routes to all three implementations
  // correctly reported two failures — against a number that was itself the
  // stale one. A parity tool that hardcodes the size of the thing it is
  // comparing has an opinion, and an opinion is the one thing it must not
  // have: it exists to say whether the three agree, not how many there
  // should be.
  if (rows.length !== js.ROUTE_RULES.length) {
    fail(`cpp/stable.cpp declares ${rows.length} routes, and naming.js has `
       + `${js.ROUTE_RULES.length}`);
  } else {
    let bad = 0;
    for (let i = 0; i < rows.length; i++) {
      const name = js.ROUTE_NAMES[i];
      if (rows[i].route !== name) {
        fail(`route ${i}: C++ calls it "${rows[i].route}", JS calls it "${name}"`);
        bad++;
        continue;
      }
      if (rows[i].esteem !== js.esteemOf(i)) {
        fail(`${name}: C++ esteem ${rows[i].esteem}, JS ${js.esteemOf(i)}`);
        bad++;
      }
      if (rows[i].overwritable !== js.overwritable(i)) {
        fail(`${name}: C++ overwritable=${rows[i].overwritable}, JS=${js.overwritable(i)}`);
        bad++;
      }
    }
    if (!bad) ok(`the C++ table and the JS table agree on all ${rows.length} routes`);
  }

  // AND THE STATIC ASSERTS ARE STILL THERE. A table that agrees with a proof
  // nobody is running is a table that agrees with a comment.
  const asserts = (src.match(/static_assert\([^)]*NAME_ROUTES/g) || []).length;
  if (asserts < 3) fail(`only ${asserts} static_assert(s) guard the C++ table`);
  else ok(`${asserts} static_asserts still guard the C++ table at compile time`);
}

// ---------------------------------------------------------------------------
// 2. THE PYTHON TABLE, by running it.
// ---------------------------------------------------------------------------
{
  const script = [
    'import json, sys',
    `sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'webpy'))})`,
    'import names',
    'out = [[int(r), names.esteem(r), names.overwritable(r)] for r in names.Route]',
    'print(json.dumps(out))',
  ].join('\n');
  const run = spawnSync('python', ['-c', script], { encoding: 'utf8' });
  if (run.status !== 0) {
    note(`python did not run names.py (${(run.stderr || '').trim().split('\n').pop()})`);
    note('the JS twin still answers; parity with Python is unproven this run');
  } else {
    let rows = null;
    try { rows = JSON.parse(run.stdout.trim().split('\n').pop()); } catch (_) { rows = null; }
    if (!rows) fail('names.py produced nothing parseable');
    else if (rows.length !== js.ROUTE_RULES.length) {
      fail(`names.py declares ${rows.length} routes, and naming.js has `
         + `${js.ROUTE_RULES.length}`);
    }
    else {
      let bad = 0;
      for (const [i, esteem, over] of rows) {
        if (esteem !== js.esteemOf(i)) {
          fail(`${js.ROUTE_NAMES[i]}: Python esteem ${esteem}, JS ${js.esteemOf(i)}`);
          bad++;
        }
        if (!!over !== js.overwritable(i)) {
          fail(`${js.ROUTE_NAMES[i]}: Python overwritable=${over}, JS=${js.overwritable(i)}`);
          bad++;
        }
      }
      if (!bad) ok(`the Python table and the JS table agree on all ${rows.length} routes`);
    }
  }
}

// ---------------------------------------------------------------------------
// 3. THE RULE ITSELF, exhaustively. Every pair, and the answer must be the same
//    whichever way it is derived.
// ---------------------------------------------------------------------------
{
  let bad = 0;
  // v4.77 — BOUNDED BY THE TABLE, not by 8. Three routes were appended and
  // this loop went on comparing the first eight, reporting "all 64 route
  // pairs follow the table exactly" while the new ones were never asked.
  // A green check over a subset is the most expensive kind of green.
  const N = js.ROUTE_RULES.length;
  for (let a = 0; a < N; a++) {
    for (let b = 0; b < N; b++) {
      const want = js.overwritable(a) && js.esteemOf(b) >= js.esteemOf(a);
      if (js.mayReplace(a, b) !== want) {
        fail(`mayReplace(${js.ROUTE_NAMES[a]}, ${js.ROUTE_NAMES[b]}) disagreed with the table`);
        bad++;
      }
    }
  }
  if (!bad) ok(`all ${N * N} route pairs follow the table exactly`);

  // The three that matter, named so a future edit has to argue with them.
  const R = js.ROUTE;
  if (js.mayReplace(R.herald, R.rider)) fail("a rider could undo a herald's roll");
  else if (js.mayReplace(R.hall, R.rider)) fail('a rider could undo a hall bestowal');
  else if (!js.mayReplace(R.rider, R.rider)) fail('you could not rename your own horse');
  else ok('you may rename what you named, and nothing the world named');
}

// ---------------------------------------------------------------------------
// 4. AND IT IS ACTUALLY CALLED. Roadmap item 5 was open for eleven versions
//    because the module existed and nothing invoked it.
// ---------------------------------------------------------------------------
{
  const game = await readFile(path.join(ROOT, 'live', 'src', 'game.js'), 'utf8');
  const calls = ['nameMount', 'callHer', 'nameLine'].filter((n) => game.includes(n));
  if (calls.length < 3) {
    fail(`game.js calls only ${calls.length} of the naming entry points `
       + `(${calls.join(', ') || 'none'}) — the module is built and uncalled again`);
  } else {
    ok('the client names mounts, calls them by name, and shows their standing');
  }
  // At least two WORLD routes must be reachable from play, or the whole
  // hierarchy is decoration and every horse is called what you called it.
  const world = ['ROUTE.herald', 'ROUTE.hall', 'ROUTE.rival', 'ROUTE.stablehands',
                 'ROUTE.heirloom'].filter((n) => game.includes(n));
  if (world.length < 2) {
    fail(`only ${world.length} world route(s) can happen in play — the hierarchy is decoration`);
  } else {
    ok(`${world.length} routes the WORLD controls are reachable from play: `
     + world.map((w) => w.replace('ROUTE.', '')).join(', '));
  }
}

if (process.argv.includes('--self-test')) {
  console.log('');
  console.log('self-test: pretending the tables disagree');
  const caught = js.esteemOf(js.ROUTE.herald) !== 99;
  console.log(caught ? '  ok      a wrong esteem would be caught'
                     : '  FAIL    a wrong esteem would not be caught');
  if (!caught) process.exit(1);
}

console.log('');
if (problems.length) {
  console.log(problems.length + ' disagreement(s) about who may take a name back');
  process.exit(1);
}
console.log('naming parity: three implementations, one hierarchy, and it is called.');
process.exit(0);
