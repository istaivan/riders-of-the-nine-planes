// ============================================================================
// MODULE AUDIT — is every export actually NAMED by somebody?
//
//   node tools/module_audit.mjs
//   node tools/module_audit.mjs --list      (print every unnamed export)
//
// v5.52. `graft_audit` asks whether every POLYGLOT bridge is called. Nothing
// asked the same question of plain JavaScript, and the answer was worse.
//
// ── THE DEFECT THAT PRODUCED THIS FILE ────────────────────────────────────
// `advance.js` is a 290-line advancement ladder with eleven exports. game.js
// takes it as `import * as ADVANCE` and calls exactly ONE of them. The other
// ten — including the entire gate (`mayRide`), the entire display
// (`advanceLine`) and three of the four tickers — were dead, so three of the
// six accruals the ladder scores were never incremented by anything and no
// retainer could be horsed in any build of this game.
//
// A first pass at finding this by hand reported 1357 dead exports, which is
// to say it was broken; and the reason it was broken is worth more than the
// result. It tested each name with a `\b`-anchored regex built inside a shell
// heredoc, and THE HEREDOC HALVED THE BACKSLASHES. `\\b` reached the file as
// `\b`, which inside a template literal is a backspace character, so every
// test compared against a control code and every export looked dead. This
// file is written to disk directly for that reason.
//
// ── THE RULE THIS FILE ADDS ───────────────────────────────────────────────
// A NAMESPACE IMPORT IS A HIDING PLACE. `import * as X` satisfies any check
// that asks "is this module used?" while nine tenths of it rots. The question
// has to be asked one export at a time, and a namespace import has to be
// resolved to the member accesses that actually occur.
// ============================================================================
import fs from 'fs';
import path from 'path';

const DIR = 'live/src';
const LIST = process.argv.includes('--list');

const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.js'));
const src = new Map(files.map((f) => [f, fs.readFileSync(path.join(DIR, f), 'utf8')]));

// ---------------------------------------------------------------------------
// WHAT EACH FILE EXPORTS.
//
// Asking the SOURCE what it declares is the thing this project keeps warning
// against, but for plain ES modules the source is the artefact: there is no
// build step between this text and what the browser loads. The `export`
// keyword is the whole contract.
// ---------------------------------------------------------------------------
const EXPORT_RES = [
  /export\s+(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)/g,
  /export\s+(?:const|let|var)\s+([A-Za-z_$][\w$]*)/g,
  /export\s+class\s+([A-Za-z_$][\w$]*)/g,
];

function exportsOf(text) {
  const out = new Set();
  for (const re of EXPORT_RES) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text))) out.add(m[1]);
  }
  // `export { a, b as c }` — the exported name is what follows `as`.
  const braced = /export\s*\{([^}]*)\}(?!\s*from)/g;
  let b;
  while ((b = braced.exec(text))) {
    for (const part of b[1].split(',')) {
      const bits = part.trim().split(/\s+as\s+/);
      const name = (bits[1] || bits[0] || '').trim();
      if (/^[A-Za-z_$][\w$]*$/.test(name)) out.add(name);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// WHAT EACH FILE TAKES, AND UNDER WHAT NAME.
//
// Three shapes, and the third is the one that hides things:
//   import { a, b as c } from './x.js'   -> names a and b of x
//   import D from './x.js'               -> names default of x
//   import * as NS from './x.js'         -> names WHATEVER `NS.` is used with
// ---------------------------------------------------------------------------
function importsOf(text) {
  const namedFrom = new Map();     // file -> Set(original export names)
  const namespaces = new Map();    // local alias -> file
  const add = (file, name) => {
    if (!namedFrom.has(file)) namedFrom.set(file, new Set());
    namedFrom.get(file).add(name);
  };

  const star = /import\s*\*\s*as\s+([A-Za-z_$][\w$]*)\s*from\s*['"]\.\/([\w.\-]+\.js)['"]/g;
  let m;
  while ((m = star.exec(text))) namespaces.set(m[1], m[2]);

  const named = /import\s+([^;]*?)\s*from\s*['"]\.\/([\w.\-]+\.js)['"]/g;
  while ((m = named.exec(text))) {
    const clause = m[1], file = m[2];
    if (/^\*\s*as\s/.test(clause.trim())) continue;         // handled above
    const brace = clause.match(/\{([\s\S]*?)\}/);
    if (brace) {
      for (const part of brace[1].split(',')) {
        // `a as b` imports a; the local name b is irrelevant to the exporter.
        const orig = part.trim().split(/\s+as\s+/)[0].trim();
        if (/^[A-Za-z_$][\w$]*$/.test(orig)) add(file, orig);
      }
    }
    const bare = clause.replace(/\{[\s\S]*?\}/, '').replace(/,/g, '').trim();
    if (/^[A-Za-z_$][\w$]*$/.test(bare)) add(file, 'default');
  }

  // AND NOW RESOLVE THE NAMESPACES. Every `NS.member` in the body is a use of
  // that member. This is the step whose absence is the whole point of the file.
  for (const [alias, file] of namespaces) {
    const use = new RegExp(`\\b${alias}\\s*\\.\\s*([A-Za-z_$][\\w$]*)`, 'g');
    let u;
    let any = false;
    while ((u = use.exec(text))) { add(file, u[1]); any = true; }
    // A namespace imported and never dereferenced is itself worth knowing.
    if (!any) add(file, '<namespace never dereferenced>');
  }
  return namedFrom;
}

// ---------------------------------------------------------------------------
const consumed = new Map(files.map((f) => [f, new Set()]));
const importers = new Map(files.map((f) => [f, []]));
for (const [f, text] of src) {
  for (const [target, names] of importsOf(text)) {
    if (!consumed.has(target)) continue;
    importers.get(target).push(f);
    for (const n of names) consumed.get(target).add(n);
  }
}

// ---------------------------------------------------------------------------
// THE EXEMPTIONS, each with a reason. An exemption without a reason is a
// silenced check, and a silenced check is how the tree got here.
// ---------------------------------------------------------------------------
const ALWAYS_FINE = new Set([
  'selfCheck',    // discovered by name by tools/selfcheck.mjs, never imported
  'default',      // a default export is consumed as `default`
]);

const EXEMPT = {
  'game.js': 'the entry point — nothing imports it, index.html loads it',
  'linecount.js': 'generated by tools/linecount.py and read by the tally page',
  'gen-art-manifest.js': 'generated by the art pipeline',
  'devnotes.js': 'read by screens.js through the splash deck, by name',
};

let deadTotal = 0;
const rows = [];
for (const f of files) {
  if (EXEMPT[f]) continue;
  const declared = exportsOf(src.get(f));
  const used = consumed.get(f);
  const dead = [...declared].filter((n) => !ALWAYS_FINE.has(n) && !used.has(n));
  if (!dead.length) continue;
  deadTotal += dead.length;
  rows.push({ file: f, dead, declared: declared.size, importers: importers.get(f).length });
}
rows.sort((a, b) => b.dead.length - a.dead.length);

console.log('module audit — is every export named by somebody?');
console.log('');
console.log(`  ${files.length} modules, ${[...consumed.keys()]
  .reduce((s, f) => s + exportsOf(src.get(f)).size, 0)} exports declared.`);
console.log('');

// A module whose exports are ALL unnamed is a different and louder problem
// from one with a couple of spare helpers.
const whollyDark = rows.filter((r) => r.dead.length === r.declared);
if (whollyDark.length) {
  console.log('  WHOLLY DARK — every export unnamed by any other module:');
  for (const r of whollyDark) {
    console.log(`    ${r.file.padEnd(22)} ${r.dead.length} exports, `
      + `${r.importers} importer(s)`);
  }
  console.log('');
}

// AND THE NAMESPACE HIDING PLACES: a module that IS imported, whose exports
// are mostly not named. This is the shape `advance.js` had.
const hidden = rows.filter((r) => r.importers > 0 && r.dead.length >= 4
  && r.dead.length / Math.max(1, r.declared) >= 0.5);
if (hidden.length) {
  console.log('  MOSTLY DARK — imported, but half or more of it is unnamed:');
  for (const r of hidden) {
    console.log(`    ${r.file.padEnd(22)} ${r.dead.length} of ${r.declared} unnamed`);
    if (LIST) console.log(`        ${r.dead.join(', ')}`);
  }
  console.log('');
}

if (LIST) {
  console.log('  EVERY UNNAMED EXPORT:');
  for (const r of rows) console.log(`    ${r.file.padEnd(22)} ${r.dead.join(', ')}`);
  console.log('');
}

console.log(`  ${deadTotal} export(s) across ${rows.length} module(s) are named by `
  + 'nothing outside their own file.');
console.log('');
console.log('  This is a REPORT, not a verdict: a data table read only by its own');
console.log('  module is fine, and so is a helper kept for symmetry. What it is for');
console.log('  is the shape in the middle section — a module that looks used because');
console.log('  ONE of its exports is, while the machine it was written to be is dark.');
process.exit(0);
