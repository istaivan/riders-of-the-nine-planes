// tools/v1216_harness.mjs - V1216 (12.16, Claude Opus 5.5) gates. Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1216_harness.mjs
// 1. V1216_SEED_V1191 - the v1191 harness boots its world from the seed it meant
// 2. V1216_COGNOMEN_HOUSES - every Great Game house earns cognomens by the player's rule (a nest razed on the board, an Edge beast
//    brought down by its riders) and the rider by felling an Edge beast on a plane; the style carries it; a lord's save keeps it
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as CNG from '../live/src/cognomen.js';
import { addressLord } from '../live/src/address.js';
import { serializeGreatGame, restoreGreatGame } from '../live/src/journey.js';
import { AGENDAS } from '../live/src/greatgame.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GAME = fs.readFileSync(path.join(ROOT, 'live/src/game.js'), 'utf8');
let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1216 harness');

// 1. the seed
{
  const h = fs.readFileSync(path.join(ROOT, 'tools/v1191_harness.mjs'), 'utf8');
  if (h.includes("g.newRun(MOUNTS[0], { seed: 1191 })")) ok('1 v1191 boots its world from seed 1191 (newRun overwrote runSeed from Date.now())'); else fail('1 seed', 'the v1191 newRun is not seeded');
}

// 2a. the module: a house razing a nest tallies by heads; an Edge beast felled by any house is certain
{
  const p = CNG.selfCheck();
  const lord = {};
  const heads = CNG.headsOf('gnoll', 120);   // a nest of 120 men's weight of gnolls = 55 gnolls
  const named = CNG.creditKills(lord, CNG.kindOfSpecies('gnolls'), heads, () => 0.2, 'the Fen');
  if (!p.length && heads === 55 && named.length === 1 && named[0].latin === 'Gnollicida' && lord.cognomen.at.gnoll === 'the Fen') ok(`2a a house razing 120 men's weight of gnolls (${heads} heads) past the tally rolls and is named ${named[0].latin}`);
  else fail('2a module', `${p.join('; ')} heads ${heads} named ${JSON.stringify(named)}`);
}

// 2b. the style: earned names lead the house's address (Edge first); a house with none is styled as before
{
  const lord = { id: 'l1', name: 'Lord Aelred', power: 12, holdings: new Set(['a']) };
  const before = addressLord(lord).full;
  lord.cognomen = { names: ['ogre', 'pyrelisk'], slain: {}, at: {} };
  const after = addressLord(lord);
  const plain = addressLord({ id: 'l1', name: 'Lord Aelred', power: 12, holdings: new Set(['a']) }).full;
  if (after.full.includes('Qui Non Aspexit, Ogrifragus') && after.short.includes('Qui Non Aspexit') && plain === before)
    ok(`2b the style: "${after.full}"; with none earned it is unchanged`);
  else fail('2b style', `${after.full} | ${plain} vs ${before}`);
}

// 2c. a lord's cognomen rides the board's save
{
  const f = { id: 'f1', name: 'a house' };
  const gg = { turn: 3, era: 3, boardCap: 35, victor: null, fallen: [], lords: [{ id: 'f1', name: 'a house', faction: f, agenda: AGENDAS.expand, power: 20, research: 0, holdings: new Set(['material']), favour: 0, lastAct: '', cognomen: { names: ['ogre'], slain: { ogre: 11 }, first: 'ogre', at: {} } }] };
  const packed = JSON.parse(JSON.stringify(serializeGreatGame(gg)));
  const fresh = { turn: 0, era: 3, boardCap: 35, victor: null, fallen: [], claimed: new Map(), lords: [{ id: 'f1', name: 'a house', faction: f, agenda: AGENDAS.keep, power: 1, research: 0, holdings: new Set(), favour: 0, lastAct: '' }] };
  restoreGreatGame(fresh, packed);
  const back = fresh.lords.find((l) => l.id === 'f1');
  if (back && back.cognomen && back.cognomen.names[0] === 'ogre' && back.cognomen.slain.ogre === 11) ok('2c a house\'s cognomen and its tallies survive the board\'s save');
  else fail('2c save', JSON.stringify(back && back.cognomen));
}

// 2d. the three deeds are hooked where they happen
{
  const fn = (name) => { const i = GAME.indexOf(`\n  ${name}(`); return i < 0 ? '' : GAME.slice(i, GAME.indexOf('\n  }\n', i)); };
  const nest = fn('housesRazeNests');
  const iFall = GAME.indexOf('falls. The deed will be repeated in every hall');
  const iRide = GAME.indexOf("brought down ${proto.name}");
  const near = (i, needle) => i > 0 && GAME.slice(Math.max(0, i - 1500), i + 1500).includes(needle);
  if (nest.includes('CNG.creditKills(lord, kind, CNG.headsOf(kind') && near(iFall, 'CNG.creditKills(this.ascent, CNG.kindOfEdgeEnemy(e)') && near(iRide, 'CNG.creditKills(lord, CNG.kindOfEdgeEnemy'))
    ok('2d hooked: a house razing a nest (housesRazeNests), a house\'s riders downing the Edge beast, the rider felling one on a plane');
  else fail('2d hooks', `nest ${nest.length} fall ${iFall} ride ${iRide}`);
}

// 3. V1216_FOOTPRINT_TURN - a narrowed big-bodied unit takes flank/rear at footprint^2; with FOOTPRINT_DEPLOY OFF (shipped) every factor
//    is 12.15's exactly; the deploy stays off because measured, it cannot hold Douglas's 5-point contract when the beasts defend a line
{
  const SCALE = await import('../live/src/scaledoctrine.js'); const FC = await import('../live/src/fieldcraft.js');
  const ogres = { species: 'ogres', fig: { job: 'wing', name: 'ogres' }, men: 300, men0: 300, ax: 0, az: 0, dir: 1, heading: 0 };
  const man = { fig: { name: 'foot' }, men: 150, men0: 150, ax: 0, az: 0, dir: 1, heading: 0 };
  const offO = FC.turnOf(ogres), offM = FC.turnOf(man);
  SCALE.setFootprintDeploy(true); const onO = FC.turnOf(ogres), onM = FC.turnOf(man); SCALE.setFootprintDeploy(false);
  const fp = SCALE.footprintOf('ogres', 'ogre');
  if (SCALE.FOOTPRINT_DEPLOY === false && offO === 1 && offM === 1 && onM === 1 && Math.abs(onO - fp * fp) < 1e-9 && SCALE.FOOTPRINT_TURN === 2)
    ok(`3 shipped with the deploy OFF: every unit takes flank/rear as 12.15 (turn 1); on, an ogre warband would take ${(onO * 100).toFixed(0)} % of it (footprint ${fp.toFixed(3)}^2)`);
  else fail('3 turn', `deploy ${SCALE.FOOTPRINT_DEPLOY} off ${offO}/${offM} on ${onO}/${onM}`);
}

// 4. V1216_RENOWN - through the REAL Game.prototype.noticeClearance on a stub road: 400 folk in hearing, the same seed; a deed of 0 is
//    12.15 exactly; goblins (man-sized) weigh nothing; an ogre nest raises the notice count, impressed and rungs; an orange host is a flat deed
{
  const { installDom } = await import('./domstub.mjs'); installDom();
  const { Game } = await import('../live/src/game.js');
  const RENOWN = await import('../live/src/renown.js');
  const road = (deed, kind = 'nest') => {
    const folk = Array.from({ length: 400 }, (_, i) => ({ id: `f${i}`, name: `f${i}`, x: 10 + (i % 5), y: 10, rung: 1, impressed: 0, redDays: 0 }));
    const g = { march: { day: 3, realm: null }, runSeed: 77, marchFolk: folk, wouldHire: () => false, rememberFolkNotice() {}, rememberRivalMark() {}, logs: [], pushLog(t) { this.logs.push(t); } };
    Game.prototype.noticeClearance.call(g, kind, 12, 10, deed);
    const n = folk.filter((f) => f.noticedClear);
    return { n: n.length, imp: n.reduce((a, f) => a + f.impressed, 0) / Math.max(1, n.length), rung: n.filter((f) => f.rung > 1).length, logs: g.logs };
  };
  const ogreDeed = RENOWN.deedOf('nest', { kind: 'ogre', men: 120 }), gobDeed = RENOWN.deedOf('nest', { kind: 'goblin', men: 120 });
  const base = road(0), gob = road(gobDeed), ogre = road(ogreDeed), orange = road(RENOWN.deedOf('outlaws', {}), 'outlaws');
  if (gob.n === base.n && gob.imp === base.imp && ogre.n > base.n && ogre.imp > base.imp && ogre.rung === ogre.n && base.rung === 0 && ogre.logs.some((t) => t.includes('Word of the beasts')) && orange.n > 0)
    ok(`4 renown on the real noticeClearance: 400 folk in hearing - quiet nest ${base.n} notice (impressed ${base.imp.toFixed(1)}), goblin nest ${gob.n} (the same: goblins weigh nothing), ogre nest (deed ${ogreDeed}) ${ogre.n} notice, impressed ${ogre.imp.toFixed(1)}, all a rung up; an orange host is noticed now (${orange.n})`);
  else fail('4 renown', `base ${JSON.stringify(base)} gob ${JSON.stringify(gob)} ogre ${JSON.stringify({ n: ogre.n, imp: ogre.imp, rung: ogre.rung })} orange ${orange.n}`);
}

// 5. V1216_COMPOSITE - a capital's siege on the REAL makeSiege fights inside Aura's composite (one closed ring of 16/32 elements, wards,
//    the card speaking the composite); an ordinary fort's siege is exactly as before (no composite, no cardLines)
{
  const SIEGE = await import('../live/src/siege.js'); const FORT = await import('../live/src/fortcraft.js'); const FOOTC = await import('../live/src/fortcomposite.js');
  const mk = (side, i, x, z, men) => ({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.6 }, fig: { name: 'men', men }, order: 'hold', frontW: 4 });
  const field = (K) => { const left = [mk('left', 0, 0, -30, 400)], right = [mk('right', 1, 0, 40, 100)]; const bf = { seed: 7, g: { extentX: 24, lineZ: 15, relief: 1, contact: 2.4 }, left, right, units: left.concat(right), corpses: [], tacticalTime: 0, siegeOpts: {} }; return SIEGE.makeSiege(bf, { level: 3, defender: 'right', engines: { ram: 0, ladders: 0, onager: 0 }, limit: 9999, kind: K }); };
  const base = FORT.siegeTraits(FORT.byId('concentric') || FORT.FORTIFICATIONS.find((f) => f && f.id));
  const plain = field(Object.assign({}, base));
  const capK = Object.assign({}, base, { composite: FOOTC.planFor({ capital: true, stage: 5, seed: 'harness-capital' }) });
  const cap = field(capK);
  const capFoot = FOOTC.compose(capK.composite, 24, 8);
  if (cap.cardLines && cap.cardLines.length && String(cap.cardLines[0]).includes('composite') && !plain.cardLines && capK.composite.tier === 32 && (cap.returns || []).length >= (plain.returns || []).length && capFoot.closed)
    ok(`5 a capital's siege fights in a ${capK.composite.tier}-element composite (${(cap.returns || []).length} courses round vs ${(plain.returns || []).length} for the plain ${base.id}); the card: "${String(cap.cardLines[0]).slice(0, 60)}"`);
  else fail('5 composite', `tier ${capK.composite && capK.composite.tier} cardLines ${JSON.stringify(cap.cardLines).slice(0, 120)} plain ${JSON.stringify(plain.cardLines)} returns ${(cap.returns || []).length}/${(plain.returns || []).length}`);
}

// 6. V1216_CIVIL_CONSEQUENCES - a granary burnt inside a besieged circuit by a WIDE beast blow, through the REAL siege.tick, shortens the
//    hold; the ledger books the windmill / farmhouse / shrine for the field's report, applied once to the defender's house
{
  const SIEGE = await import('../live/src/siege.js'); const BD = await import('../live/src/beastdamage.js'); const CIVIL = await import('../live/src/civilbuildings.js');
  const mk = (side, i, x, z, men, extra = {}) => Object.assign({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.6 }, fig: { name: 'men', men }, order: 'hold', frontW: 4 }, extra);
  const left = [mk('left', 0, 0, -30, 400), mk('left', 9, 0, -2, 1, { fig: { name: 'the Maulwyrm', id: 'maulwyrm' }, men0: 1, men: 1, marks0: 1, marks: 1 })], right = [mk('right', 1, 0, 40, 100)];
  const bf = { seed: 7, g: { extentX: 24, lineZ: 15, relief: 1, contact: 2.4 }, left, right, units: left.concat(right), corpses: [], tacticalTime: 0, siegeOpts: {}, ground: { source: 'reach', at: () => ({ h: 0.3 }) } };
  const S = SIEGE.makeSiege(bf, { level: 1, defender: 'right', engines: { ram: 0, ladders: 0, onager: 0 }, limit: 600 }); bf.siege = S;
  const beast = left[1]; const wz = SIEGE.wallAt(S, beast.ax); beast.az = S.s * wz - S.s * 1.5; beast.vz = beast.az;
  CIVIL.ensure(bf, { wallAt: SIEGE.wallAt });
  bf.civil.list = [{ id: 'civil-granary', x: beast.ax + 3, z: S.s * wz + S.s * 2, hp: 2, hp0: 2, stuff: 'timber', burning: 0, razed: false, inside: true, why: 'harness', yaw: 0 }];
  const hit0 = BD.WALL.maulwyrm.hit; BD.WALL.maulwyrm.hit = 0;
  let t = 0; try { while (t < 40 && !bf.civil.list[0].razed) { SIEGE.tick(bf, 1 / 30); bf.tacticalTime += 1 / 30; t += 1 / 30; } } finally { BD.WALL.maulwyrm.hit = hit0; }
  const left0 = 600 - t, leftNow = S.limit - S.time;
  const cq = CIVIL.consequencesOf({ razed: ['civil-windmill', 'civil-farmhouse', 'civil-shrine'] });
  const src = fs.readFileSync(path.join(ROOT, 'live/src/game.js'), 'utf8');
  if (bf.civil.list[0].razed && Math.abs(leftNow - left0 * (1 - CIVIL.GRANARY_CUT)) < 0.5 && cq.essence === 2 && cq.power === 1 && cq.insult === 2 && src.includes('bf._civilNoted = true;'))
    ok(`6 a wide maulwyrm breath burnt the granary inside the circuit at ${t.toFixed(1)} s: the garrison can hold ${Math.round(leftNow)} s, not ${Math.round(left0)}; a windmill / farmhouse / shrine cost the owner 2 essence / 1 power / 2 favour, once`);
  else fail('6 civil', `razed ${bf.civil.list[0].razed} left ${leftNow} vs ${left0} cq ${JSON.stringify(cq)}`);
}

console.log(bad ? `v1216 harness FAILED ${bad} (ok ${okN})` : `v1216 harness OK ${okN}`);
process.exit(bad ? 1 : 0);
