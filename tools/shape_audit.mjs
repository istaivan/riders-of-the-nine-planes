// ============================================================================
// SHAPE AUDIT — the defects a parser forgives and a reader never sees.
//
//   node --import ./tools/register_hooks.mjs tools/shape_audit.mjs
//
// WHY THIS EXISTS: `verify_js.py` proves every module PARSES, `scope_check.py`
// proves every name RESOLVES, and the harnesses prove the game RUNS. None of
// them can see the two ways a long-lived class quietly rots when several
// hands (and several models) have edited it:
//
//   1. A COLLAPSED DECLARATION.  `}  drawMountNaming() {` — a method opened on
//      the same line as the brace that closed the one before it. Perfectly
//      legal JavaScript. It shipped in v7.01 and it made `scope_check.py`
//      unable to see the method at all, so a real call to it read as a call
//      to nothing. A check that cannot see a declaration reports a defect
//      that is not there, and that is how people learn to stop reading checks.
//
//   2. A DUPLICATE METHOD.  Two `drawFoo() {}` in one class body: the second
//      silently wins and the first becomes unreachable code that still reads
//      as if it were live. Nothing in the suite catches it, and it is the
//      single most likely artefact of a file edited by more than one agent
//      that could not see the whole of it at once.
//
// Both are REPORTED with a line number, and both FAIL the audit, because
// unlike a dark export neither of them has a legitimate form.
// ============================================================================

import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'live', 'src');

const problems = [];
const fail = (m) => { problems.push(m); console.log('  FAIL    ' + m); };
const ok = (m) => console.log('  ok      ' + m);
const note = (m) => console.log('  ·       ' + m);

/** Words that open a block and are not a method name. */
const KEYWORD = new Set([
  'catch', 'else', 'finally', 'while', 'if', 'for', 'switch', 'do', 'try',
  'return', 'function', 'constructor', 'get', 'set', 'async', 'new', 'typeof',
  'case', 'default', 'in', 'of', 'delete', 'void', 'await', 'yield',
]);

console.log('shape audit — the defects a parser forgives\n');

const files = (await readdir(SRC)).filter((f) => f.endsWith('.js')).sort();
let collapsed = 0;
let duplicated = 0;
let methods = 0;

for (const f of files) {
  const text = await readFile(path.join(SRC, f), 'utf8');
  const lines = text.split(/\r?\n/);

  // --- 1. A METHOD OPENED ON THE LINE THAT CLOSED THE ONE BEFORE IT.
  lines.forEach((line, i) => {
    const m = /^\s*\}\s+([A-Za-z_$][\w$]*)\s*\(/.exec(line);
    if (!m || KEYWORD.has(m[1])) return;
    collapsed += 1;
    fail(`${f}:${i + 1} declares \`${m[1]}\` on the brace that closed the method `
      + 'before it. Legal, and invisible to scope_check');
  });

  // --- 2. THE SAME METHOD DECLARED TWICE IN ONE CLASS BODY.
  //
  // Two-space indent is the class-member shape everywhere in this tree. An
  // object literal's members are `name: (` or `name(` at deeper indent, so
  // this does not confuse the two.
  const seen = new Map();
  lines.forEach((line, i) => {
    const m = /^ {2}(?:async\s+)?(?:\*\s*)?([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/.exec(line);
    if (!m || KEYWORD.has(m[1])) return;
    methods += 1;
    const name = m[1];
    if (seen.has(name)) {
      duplicated += 1;
      fail(`${f}: \`${name}\` is declared twice — line ${seen.get(name)} is dead, `
        + `line ${i + 1} is the one that runs`);
    } else seen.set(name, i + 1);
  });
}

if (!collapsed) ok(`no collapsed declarations across ${files.length} modules`);
if (!duplicated) ok(`no method is declared twice (${methods} class members read)`);
note(`${files.length} modules, ${methods} class-member declarations`);

console.log('');
if (problems.length) {
  console.log(`${problems.length} failing`);
  process.exit(1);
}
console.log('shape audit: nothing is declared twice, and nothing hides behind a brace.');
process.exit(0);
