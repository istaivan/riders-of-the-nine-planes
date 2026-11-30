// tools/mountshape_audit.mjs
// ============================================================================
// MOUNT SHAPE AUDIT (v11.41). Every one of the 96 mounts rides the Great Field
// on a body FAMILY (spriteranks.mountFamilyOf). This audit holds that:
//
//   1. no mount falls through to the assumed horse (`generic`): every one is
//      named by its lore (name, blurb) or by its portrait;
//   2. every mount that has a portrait has a basis in MOUNT_BASIS, written by
//      LOOKING at the picture (a contact sheet of all 22, Claude, 2026-10-20);
//   3. each portrait is still the picture that was looked at: its hash is
//      recorded below, and a changed file turns this audit red, so the shape
//      is looked at again whenever the art changes (Douglas's rule for
//      portraits: verify art by looking, not by filename);
//   4. every family has a drawer.
//
// When it goes red on a hash: look at the new art, set its family and touches
// in MOUNT_BASIS (live/src/spriteranks.js), then record the new hash here.
//
//   node --import ./tools/register_hooks.mjs tools/mountshape_audit.mjs
// ============================================================================

import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { MOUNTS } = await import('../live/src/data.js');
const SR = await import('../live/src/spriteranks.js');

const LIVE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'live');

/** sha256 (first 16 hex) of each portrait as it was looked at, 2026-10-20. */
const LOOKED_AT = {
  courser: '788647520dbbf5f6',
  pegasus: '03792cfcaddd42ff',
  nightmare: '1737583be6918830',
  elk: '7795248eee62c9fa',
  peryton: '46cde9fafd51a2a4',
  dread: '594d31c363453190',
  direwolf: 'ddfb1eac534b5477',
  warboar: '9a3faa4b788dd9f3',
  sabertooth: '96f5eb22ec6239a3',
  giantbat: '32dbcc1bd3a06a3c',
  giantspider: 'ed533ffe90d95b03',
  unicorn: 'dfa46fb96983d6c2',
  griffon: '17749c3d88991962',
  hippocampus: '47b011d11af81089',
  wardrake: '92a0956f4f9863a5',
  warelephant: '2d058a7b72af939a',
  aurelsown: 'b122a46d2bbbf15d',
  trenchhorse: '8578168d561973de',
  pistoncourser: '3326ffbdd4eedf8c',
  ashmare: '763f9559240cc653',
  firstmare: 'eef915ef81bba35b',
  lastcavalier: 'b122a46d2bbbf15d',
};

const problems = [];
const fail = (m) => { problems.push(m); console.log('  MISS  ' + m); };
const families = {};

for (const m of MOUNTS) {
  const r = SR.mountFamilyOf(m);
  families[r.family] = (families[r.family] || 0) + 1;
  if (r.generic) fail(`${m.id}: no lore or portrait names its body (assumed a horse)`);
  if (!SR.MOUNT_FAMILIES[r.family]) fail(`${m.id}: family ${r.family} has no drawer`);
  if (m.portrait) {
    if (!SR.MOUNT_BASIS[m.id]) fail(`${m.id}: has a portrait but no looked-at basis in MOUNT_BASIS`);
    const file = path.join(LIVE, m.portrait);
    if (!fs.existsSync(file)) { fail(`${m.id}: portrait ${m.portrait} is missing`); continue; }
    const hash = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 16);
    if (LOOKED_AT[m.id] !== hash) fail(`${m.id}: portrait ${m.portrait} is not the picture that was looked at (${LOOKED_AT[m.id] || 'none'} -> ${hash}); look again`);
  }
}
for (const id of Object.keys(SR.MOUNT_BASIS)) {
  if (!MOUNTS.some((m) => m.id === id)) fail(`MOUNT_BASIS names ${id}, which is not a mount`);
}

const withPortrait = MOUNTS.filter((m) => m.portrait).length;
console.log(`  ·     ${MOUNTS.length} mounts, ${withPortrait} by portrait (looked at), ${MOUNTS.length - withPortrait} by lore; families: `
  + Object.entries(families).sort((a, b) => b[1] - a[1]).map(([f, n]) => `${f} ${n}`).join(', '));
if (problems.length) { console.log(`mountshape audit: ${problems.length} problem(s)`); process.exit(1); }
console.log('mountshape audit: every mount has a body, and every portrait is the one that was looked at');
