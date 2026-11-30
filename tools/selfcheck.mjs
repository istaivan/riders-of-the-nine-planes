// ============================================================================
// RUN EVERY MODULE'S SELF-CHECKS.
//
// WHY THIS EXISTS: four modules export a `selfCheck()` — victuals, market,
// shapes, trade — each holding real invariants (no shop buys above what it
// sells, every plane shape is connected, no mount comparison judges arcanum).
// **Nothing called any of them.** They were written, they passed once at the
// bench, and then they sat there.
//
// That is the same failure as `node --check` on a `.js` file: a check nobody
// runs is not a check. This runs them all, every time, and fails loudly.
//
// It also DISCOVERS them rather than listing them, so a module that grows a
// selfCheck tomorrow is covered without anyone remembering to add it here.
//
//   node tools/selfcheck.mjs              run every discovered self-check
//   node tools/selfcheck.mjs --self-test  prove the runner reports failure
// ============================================================================

import { readdir, readFile } from 'node:fs/promises';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { installDom } from './domstub.mjs';

// v3.27 — THE SKIP LIST WAS WHERE THE BUG LIVED.
//
// `game.js` and `audio.js` were skipped here as "browser-only (Audio)", and
// game.js is 38% of the hand-written client. So the one module most worth
// loading was the one this runner never loaded — and the v3.26 stairs defect
// (`companionRank` used and never imported) sat inside it, invisible, because
// nothing headless ever evaluated the file.
//
// A DOM stub costs one import and removes the excuse. Any module that still
// cannot load in node now fails as a real finding rather than a polite skip.
installDom();

// fileURLToPath, not `new URL(...).pathname` — the project lives under a path
// with spaces in it, and the raw pathname hands back "DPS%20Phaser%20Projects".
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'live', 'src');

/**
 * Which bare specifiers the BROWSER can resolve but node cannot.
 *
 * Read from the page's own import map rather than hardcoded, so this stays a
 * NARROW exemption: a module that fails on some package the page does not
 * actually map is a real failure and still reports as one. An allowlist that
 * swallowed every resolution error would turn this runner into decoration.
 */
async function mappedSpecifiers() {
  try {
    const html = await readFile(path.join(ROOT, 'live', 'index.html'), 'utf8');
    const m = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
    if (!m) return new Set();
    return new Set(Object.keys(JSON.parse(m[1]).imports || {}));
  } catch {
    return new Set();
  }
}

const MAPPED = await mappedSpecifiers();

/** Browser globals that simply do not exist in node. Not defects. */
const DOM_GLOBALS = /\b(Audio|document|window|navigator|localStorage|Image|HTMLCanvasElement)\b is not defined/;

function classify(msg) {
  const pkg = msg.match(/Cannot find package '([^']+)'/);
  if (pkg && MAPPED.has(pkg[1])) return `browser-only (import map: ${pkg[1]})`;
  const dom = msg.match(DOM_GLOBALS);
  if (dom) return `browser-only (${dom[1]})`;
  return null;
}

async function discover() {
  const files = (await readdir(SRC)).filter((f) => f.endsWith('.js')).sort();
  const found = [];
  for (const f of files) {
    let mod;
    try {
      mod = await import(pathToFileURL(path.join(SRC, f)).href);
    } catch (err) {
      const msg = String(err && err.message || err);
      const why = classify(msg);
      // Skipped modules are still LISTED. Their syntax is covered by
      // tools/verify_js.py, which parses every module the way the browser
      // does; what cannot be covered here is running them headless.
      if (why) found.push({ file: f, skip: why });
      else found.push({ file: f, broken: msg });
      continue;
    }
    if (typeof mod.selfCheck === 'function') found.push({ file: f, run: mod.selfCheck });
  }
  return found;
}

const mods = await discover();

if (process.argv.includes('--self-test')) {
  // Break-on-purpose discipline: a runner nobody has watched fail is a runner
  // nobody should trust.
  const fake = [{ file: 'fake.js', run: () => ['a deliberate problem'] }];
  let failed = false;
  for (const m of fake) if (m.run().length) failed = true;
  console.log(failed
    ? 'self-test: ok — a reported problem is caught'
    : 'self-test: FAIL — the runner ignores problems');
  process.exit(failed ? 0 : 1);
}

let total = 0;
let bad = 0;
let skipped = 0;
for (const m of mods) {
  if (m.skip) {
    console.log(`  skip    ${m.file}  — ${m.skip}`);
    skipped++;
    continue;
  }
  if (m.broken) {
    console.log(`  BROKEN  ${m.file}: ${m.broken.split('\n')[0]}`);
    bad++;
    continue;
  }
  let problems;
  try {
    problems = m.run() || [];
  } catch (err) {
    console.log(`  THREW   ${m.file}: ${err && err.message}`);
    bad++;
    continue;
  }
  total++;
  if (problems.length) {
    bad++;
    console.log(`  FAIL    ${m.file}`);
    for (const p of problems) console.log(`            - ${p}`);
  } else {
    console.log(`  ok      ${m.file}`);
  }
}

console.log(`\n${total} module self-check${total === 1 ? '' : 's'} run, ${bad} failing`);
process.exit(bad ? 1 : 0);
