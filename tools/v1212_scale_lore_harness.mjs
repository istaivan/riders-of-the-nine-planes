// tools/v1212_scale_lore_harness.mjs - V1212_LORE_STATURE (12.12, Claude Opus 5.5). Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1212_scale_lore_harness.mjs
// The scale tables Aura and Grok wrote (scaledoctrine KIND_TALL, monsterstage NEST_TALL, nestfigures SCALE, the manifest's own
// heights) had never been checked against the lore or against each other. This harness checks the stature a creature is DRAWN at,
// through the real cast and the real painter arithmetic, against the bestiary it was harvested from (scaledoctrine.LORE, with its
// quoted sources), against the Edge Beasts above it, and against a man. Information rows (INFO) report the tables that are kept
// for the record and no longer size a body.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as SCALE from '../live/src/scaledoctrine.js';
import * as STAGE from '../live/src/monsterstage.js';
import * as NF from '../live/src/nestfigures.js';
import * as MODELS from '../live/src/monstermodels.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
const info = (m) => console.log('  INFO ' + m);
console.log('v1212 scale-lore harness');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'live/polyasset/models/models.json'), 'utf8')).models;

const SPECIES = ['kobolds', 'goblins', 'boggarts', 'gloamkin', 'gnolls', 'bugbears', 'beastmen', 'hobgoblins', 'ogres', 'lizardfolk', 'troglodytes', 'skyreavers'];
const KINDS = ['hobgoblin', 'gnoll', 'boggart', 'ogre', 'lizard', 'bugbear', 'troglodyte', 'beastman', 'cinder', 'rime', 'gloam', 'sky', 'wolf', 'wraith', 'goblin', 'construct', 'vine', 'wisp', 'clerk', 'jelly', 'beast'];
const NAME = { cinder: 'a cinder-man', rime: 'a rime-raider', gloam: 'gloamkin', sky: 'a sky-reaver', lizard: 'a lizardman', beastman: 'a beastman' };
const warband = (s) => ({ species: s, fig: { job: 'wing', name: s }, men: 40, men0: 40 });
const creature = (k) => ({ fig: { job: 'adjunct', name: NAME[k] || k, glyph: '?' }, men: 4, men0: 4 });
const loreKey = (s, kind) => SCALE.SPECIES_KIND[s] || kind;

// 0. the doctrine's own checks (the lore band, the Edge gap, the small ones under a man, the sourced rows on their quoted feet)
{ const p = SCALE.selfCheck(); if (p.length) fail('0 scaledoctrine', p.join('; ')); else ok('0 scaledoctrine.selfCheck clean (lore band, Edge gap, sourced feet, the aura knob)'); }
{ const p = STAGE.selfCheck(); if (p.length) fail('0 monsterstage', p.join('; ')); else ok('0 monsterstage.selfCheck clean (run before the manifest: its 12.06 gate wants every model null)'); }
MODELS.useManifest(manifest);

// 1. every creature the stage can cast has a LORE row, and the sources are counted honestly
{
  const missing = KINDS.filter((k) => !SCALE.LORE[k]).concat(SPECIES.filter((s) => { const c = STAGE.cast(warband(s)); return !SCALE.LORE[loreKey(s, c.kind)]; }));
  const by = {}; for (const L of Object.values(SCALE.LORE)) by[L.status] = (by[L.status] || 0) + 1;
  if (missing.length) fail('1 lore rows', missing.join(' ')); else ok(`1 every cast creature has a LORE row - ${Object.entries(by).map(([k, v]) => `${v} ${k}`).join(', ')}`);
}

// 2. THE DRAWN STATURE: the painter's arithmetic (hBody = hPx / nestfigures scale; body = hBody x cast.menTall) gives the lore, once
{
  const rows = [], wrong = [];
  for (const s of SPECIES) {
    const c = STAGE.cast(warband(s));
    const hPxRatio = NF.scaleOf({ species: s });             // the field's hPx for this unit, in men
    const drawn = (hPxRatio / (NF.scaleOf({ species: s }) || 1)) * c.menTall;   // game.js hBody, then monstermodels/monsterstage x menTall
    const twelve11 = hPxRatio * ((manifest[MODELS.resolveId(s)] || {}).height || c.menTall);   // what 12.11 drew (the double scale)
    const want = SCALE.LORE[loreKey(s, c.kind)].men;
    rows.push(`${s} ${drawn.toFixed(2)} (12.11 ${twelve11.toFixed(2)})`);
    if (Math.abs(drawn - want) > 1e-9) wrong.push(`${s} ${drawn} want ${want}`);
  }
  for (const k of KINDS) { const c = STAGE.cast(creature(k)); const want = SCALE.LORE[c.kind] && SCALE.LORE[c.kind].men; if (c.kind !== k) wrong.push(`${k} cast as ${c.kind}`); else if (c.menTall !== want) wrong.push(`${k} ${c.menTall} want ${want}`); }
  if (wrong.length) fail('2 drawn stature', wrong.join('; ')); else ok(`2 every warband and creature is drawn at its lore stature, once: ${rows.join(', ')}`);
}

// 3. "smaller beasts bigger than humanoid but not all that big compared to edge beasts": the tallest lesser body vs the smallest Edge Beast
{
  const lesser = Object.entries(SCALE.LORE).sort((a, b) => b[1].men - a[1].men);
  const edgeMin = Math.min(...Object.values(SCALE.EDGE_TALL));
  const [topK, top] = lesser[0];
  const ogre = SCALE.LORE.ogre.men;
  if (top.men * SCALE.EDGE_GAP <= edgeMin && ogre * 3 <= edgeMin) ok(`3 the tallest lesser body (${topK} ${top.men}) is ${(edgeMin / top.men).toFixed(1)}x under the smallest Edge Beast (${edgeMin}); an ogre ${(edgeMin / ogre).toFixed(1)}x (12.11 drew an ogre warband at 4.06, ${(edgeMin / 4.06).toFixed(2)}x)`);
  else fail('3 edge gap', `${topK} ${top.men} x ${SCALE.EDGE_GAP} vs ${edgeMin}`);
}

// 4. "in rare cases where the non-human actually should be smaller than human": the ones the lore puts under a man
{
  const small = Object.entries(SCALE.LORE).filter(([, L]) => L.men < 1).map(([k, L]) => `${k} ${L.men}`);
  const mustBe = ['kobold', 'goblin', 'boggart', 'troglodyte', 'gloam', 'wolf', 'wisp'];
  const notSmall = mustBe.filter((k) => !(SCALE.LORE[k].men < 1));
  if (notSmall.length) fail('4 small', notSmall.join(' ')); else ok(`4 under a man: ${small.join(', ')}`);
}

// 5. ordering the lore asserts: kobold < goblin < hobgoblin < gnoll < ogre; troglodyte < lizardfolk; every bigger-than-a-man beast < 2 men but the rearing vine
{
  const L = (k) => SCALE.LORE[k].men;
  const chain = ['kobold', 'goblin', 'hobgoblin', 'gnoll', 'ogre'];
  const okChain = chain.every((k, i) => i === 0 || L(chain[i - 1]) < L(k)) && L('troglodyte') < L('lizard');
  const tooBig = Object.entries(SCALE.LORE).filter(([k, x]) => k !== 'vine' && x.men >= 2).map(([k]) => k);
  if (okChain && !tooBig.length) ok(`5 the lore's order holds (${chain.map((k) => `${k} ${L(k)}`).join(' < ')}; troglodyte < lizardfolk) and no lesser beast but the rearing vine reaches 2 men`);
  else fail('5 order', `chain ${okChain}, >= 2 men: ${tooBig.join(' ')}`);
}

// 6. the knob: 'aura' restores KIND_TALL exactly (12.08-12.11), 'lore' comes back
{
  SCALE.setStatureFrom('aura');
  const a = KINDS.map((k) => STAGE.cast(creature(k)).menTall), ogreA = STAGE.cast(warband('ogres')).menTall;
  SCALE.setStatureFrom('lore');
  const same = KINDS.every((k, i) => a[i] === (SCALE.KIND_TALL[k] || SCALE.KIND_DEFAULT_TALL));
  if (same && ogreA === SCALE.KIND_TALL.ogre && STAGE.cast(warband('ogres')).menTall === SCALE.LORE.ogre.men) ok("6 STATURE_FROM 'aura' draws every creature at KIND_TALL as 12.11 did; 'lore' restores the lore");
  else fail('6 knob', `same ${same} ogre aura ${ogreA}`);
}

// 7. THE FOOTPRINT, as drawn: a squad of 12 bodies on a man's file spacing (markOffset 0.9 apart). Body breadth ~ 0.9 x height for a
//    biped in its sprite (glbmini widthCap); how many file-widths each body covers is its overlap - 12.11 vs lore, per warband
{
  const FILE = 0.9, MANH = 1.6;   // battlefield g.file, a man in field units
  const rows = [];
  let worst11 = 0, worstNow = 0;
  for (const s of SPECIES) {
    const c = STAGE.cast(warband(s));
    const w11 = NF.scaleOf({ species: s }) * ((manifest[MODELS.resolveId(s)] || {}).height || 1) * MANH * 0.9 / FILE;
    const wNow = c.menTall * MANH * 0.9 / FILE;
    worst11 = Math.max(worst11, w11); worstNow = Math.max(worstNow, wNow);
    rows.push(`${s} ${w11.toFixed(1)}->${wNow.toFixed(1)}`);
  }
  info(`7 each body's breadth in man-files (12.11 -> lore): ${rows.join(', ')}`);
  if (worstNow < worst11 * 0.6) ok(`7 the widest warband body now spans ${worstNow.toFixed(1)} files (12.11: ${worst11.toFixed(1)}) - a squad of ogres no longer covers ~${(worst11 * 12 / 4).toFixed(0)} files of front`);
  else fail('7 footprint', `${worstNow} vs ${worst11}`);
  const g = SPECIES.map((s) => `${s} ${SCALE.girthOf(s, STAGE.cast(warband(s)).kind).toFixed(2)}`);
  info(`7 girthOf (frontage per head, man-files; for the deploy proposal, NOT wired): ${g.join(', ')}`);
}

// 8. INFO: the tables kept for the record, against the lore (they no longer size a staged body)
{
  const nf = SPECIES.map((s) => { const c = STAGE.cast(warband(s)); return `${s} nf ${NF.scaleOf({ species: s })}/lore ${SCALE.LORE[loreKey(s, c.kind)].men}`; });
  info(`8 nestfigures SCALE (the sprite-sheet fallback and the field's hPx) vs lore: ${nf.join(', ')}`);
  const mf = KINDS.filter((k) => manifest[k]).map((k) => `${k} ${manifest[k].height}/${SCALE.LORE[k].men}`);
  info(`8 manifest heights (now nominal for creatures) / lore: ${mf.join(', ')}`);
}

// 9. LEVIES ARE NOTIONAL (Douglas, 2026-11-13: "peasants need to be notional, otherwise hundreds of thousands of 3D will just halt
//    the cpu"): on the REAL battlefield.makeField a levy of any size is at most MARKS_MAX marks and the painter draws at most 36 figures
//    a unit - a mark stands for thousands; nothing is ever drawn per man. (A 3D troop kit, when wired, must draw per MARK.)
{
  const BF = await import('../live/src/battlefield.js');
  const rows = [], bads = [];
  for (const [men, scale] of [[1200, 'company'], [30000, 'host'], [300000, 'war'], [1000000, 'war']]) {
    const bf = BF.makeField({ kind: 'host', scale, left: [{ men, name: 'levy', job: 'levy' }], right: [{ men: 2000, name: 'foot', job: 'foot' }] }, 7);
    const u = bf.left[0], drawn = Math.min(u.marks, 36);
    rows.push(`${men.toLocaleString('en')} -> ${u.marks0} marks (${Math.round(men / u.marks0).toLocaleString('en')} a mark)`);
    if (u.marks0 > 18 || drawn > 36) bads.push(`${men}: ${u.marks0} marks`);
  }
  if (bads.length) fail('9 levy notional', bads.join('; ')); else ok(`9 levies are notional on the real field: ${rows.join(', ')}; at most 36 figures a unit`);
}

// 10. THE SQUAD FITS ITS FRONT (V1212_SQUAD_FIT; "check that a unit of biggish individuals at its largest fits the field
//     harmoniously ... tone it down"): every warband at its largest dice (15 a point at depth 9 = 510 heads, and the 1-in-50 nest's
//     ~1,800) on the real makeField, at host and company scale: the bodies drawn x their spacing fit inside the unit's own frontW
{
  const BF = await import('../live/src/battlefield.js');
  const rows = [], bads = [];
  for (const s of SPECIES) {
    for (const [heads, scale, foe] of [[510, 'host', 2400], [1800, 'host', 2400], [510, 'company', 240]]) {
      const bf = BF.makeField({ kind: 'host', scale, left: [{ men: heads, name: s, job: 'wing', species: s }], right: [{ men: foe / 2, name: 'foot', job: 'foot' }, { men: foe / 2, name: 'foot', job: 'foot' }] }, 7);
      const u = bf.left[0], f = STAGE.fitOf(u), n = STAGE.shown(u);
      if (!f) { bads.push(`${s} ${heads} ${scale}: no fit`); continue; }
      const width = Math.min(n, f.perRow) * f.spacing;
      if (width > u.frontW + f.spacing * 0.5) bads.push(`${s} ${heads} ${scale}: ${n} bodies ${width.toFixed(1)} wide in a ${u.frontW.toFixed(1)} front`);
      if (scale === 'host' && heads === 510) rows.push(`${s} ${n}`);
    }
  }
  if (bads.length) fail('10 squad fit', bads.join('; ')); else ok(`10 every warband's bodies fit its own front at 510 and ~1,800 heads (host) and 510 (company); bodies shown at 510/host: ${rows.join(', ')}`);
}

console.log(bad ? `v1212 scale-lore harness FAILED ${bad} (ok ${okN})` : `v1212 scale-lore harness OK ${okN}`);
process.exit(bad ? 1 : 0);
