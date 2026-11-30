// tools/v1214_cognomen_harness.mjs - V1214_COGNOMEN (12.14, Claude Opus 5.5). Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1214_cognomen_harness.mjs
// The cognomen (ROADMAP V1213_SOON_COGNOMEN): the decided tallies, the 30 % roll past the tally, an Edge Unique certain on one kill,
// at most three names, the save keeps it, and the game credits a decided field once.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as CNG from '../live/src/cognomen.js';
import { serializeAscent, restoreAscent } from '../live/src/ascent.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1214 cognomen harness');

{ const p = CNG.selfCheck(); if (p.length) fail('0 selfCheck', p.join('; ')); else ok('0 cognomen.selfCheck clean'); }

// 1. the decided tallies, from the doctrine's mass
{
  const rows = ['ogre', 'sky', 'gnoll', 'bugbear', 'beastman', 'lizard', 'hobgoblin', 'kobold', 'goblin', 'boggart', 'troglodyte', 'wolf', 'uncolossus'].map((k) => `${k} ${CNG.tallyOf(k)}`);
  const want = 'ogre 9,sky 10,gnoll 19,bugbear 19,beastman 24,lizard 28,hobgoblin 31,kobold 40,goblin 40,boggart 40,troglodyte 40,wolf 40,uncolossus 1';
  if (rows.join(',') === want) ok(`1 tallies as decided: ${rows.join(', ')}`); else fail('1 tallies', rows.join(','));
}

// 2. the roll past the tally: 30 % +/- 5 over 1,000 seeded qualifying fields
{
  let n = 0, s = 11; const rng = () => { s = (s * 1103515245 + 12345) >>> 0; return (s >>> 8) / 16777216; };
  for (let i = 0; i < 1000; i++) { const h = { cognomen: { slain: { gnoll: 19 }, names: [], at: {} } }; if (CNG.creditField(h, { left: [], right: [{ species: 'gnolls', fig: { job: 'wing', name: 'gnolls' }, men: 40, men0: 45 }] }, 'left', rng).length) n++; }
  if (Math.abs(n / 1000 - CNG.BESTOW) <= 0.05) ok(`2 past the tally, ${n / 10} % of 1,000 qualifying fields bestowed (decided ${CNG.BESTOW * 100} %; 70 % fail)`); else fail('2 roll', `${n / 10} %`);
}

// 3. every Edge Unique, slain once, names its slayer whatever the roll; alive, it names nobody
{
  const EDGE = { oculant: 'the Oculant Tyrant', maulwyrm: 'the Maulwyrm', hoarlevian: 'the Hoar-Leviathan', pyrelisk: 'the Pyrelisk', graveregal: 'the Grave-Regal', uncolossus: 'the Un-Colossus' };
  const got = [], wrong = [];
  for (const [id, name] of Object.entries(EDGE)) {
    const dead = {}, alive = {};
    const d = CNG.creditField(dead, { left: [], right: [{ fig: { job: 'outsider', name, id, heads: 1 }, men: 0, men0: 1 }] }, 'left', () => 0.999);
    const a = CNG.creditField(alive, { left: [], right: [{ fig: { job: 'outsider', name, id, heads: 1 }, men: 1, men0: 1 }] }, 'left', () => 0);
    if (d.length !== 1 || a.length) wrong.push(id); else got.push(d[0].latin);
  }
  if (!wrong.length) ok(`3 each Edge Unique slain once is certain: ${got.join(', ')}`); else fail('3 edge', wrong.join(' '));
}

// 4. the save keeps it (the ascent schema is a whitelist)
{
  const a = { rung: 2, cognomen: { slain: { ogre: 12 }, names: ['ogre', 'pyrelisk'], first: 'ogre', at: { ogre: 'the Steppe' } } };
  const back = restoreAscent(JSON.parse(JSON.stringify(serializeAscent(a))));
  const old = restoreAscent(JSON.parse(JSON.stringify(serializeAscent({ rung: 1 }))));
  if (back.cognomen && back.cognomen.names.join() === 'ogre,pyrelisk' && back.cognomen.slain.ogre === 12 && back.cognomen.first === 'ogre' && old.cognomen === null)
    ok(`4 a reload keeps the names and the tallies (${CNG.styleOf(back, 'House Harness')}); an older save has none`);
  else fail('4 save', JSON.stringify(back.cognomen));
}

// 5. the game credits a decided field ONCE, from the field's own count, to the rider's side
{
  const src = fs.readFileSync(path.join(ROOT, 'live/src/game.js'), 'utf8');
  const iCount = src.indexOf('const wholeCount = BFLOOK.fieldCount(bf);'), iHook = src.indexOf('bf._cognomenNoted = true;');
  // V1216 - structural, not a character count: 12.16's civil consequences sit between the count and the hook, in the same method
  const between = iCount > 0 && iHook > iCount ? src.slice(iCount, iHook) : '';
  const methodStart = /\n  [A-Za-z_$][\w$]*\([^)\n]*\) \{\r?\n/;
  if (iCount > 0 && iHook > iCount && !methodStart.test(between) && src.includes("playerSide === 'B' ? 'right' : 'left'")) ok('5 the field report credits the field once (bf._cognomenNoted), on the rider\'s own side, in the same method after the count');
  else fail('5 hook', `count ${iCount} hook ${iHook}`);
}

// 6. V1215_COGNOMEN_SHOWN - the holdings page names the house by its cognomen, under the reign line, only when one is earned
{
  const src = fs.readFileSync(path.join(ROOT, 'live/src/game.js'), 'utf8');
  const iFn = src.indexOf('drawHoldingSplash() {'), iReign = src.indexOf('fillText(reignLine(this.ascent)', iFn), iShown = src.indexOf('V1215_COGNOMEN_SHOWN', iFn);
  if (iFn > 0 && iShown > iReign && iShown - iReign < 400 && CNG.styleOf({}, '') === '' && CNG.styleOf({ cognomen: { names: ['ogre'] } }, '') === 'Ogrifragus') ok('6 the holdings page shows "known as <house> Ogrifragus" under the reign line, and nothing for a house with none');
  else fail('6 shown', `fn ${iFn} reign ${iReign} shown ${iShown}`);
}

console.log(bad ? `v1214 cognomen harness FAILED ${bad} (ok ${okN})` : `v1214 cognomen harness OK ${okN}`);
process.exit(bad ? 1 : 0);
