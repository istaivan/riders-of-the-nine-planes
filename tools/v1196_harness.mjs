// v11.96 — THE GROUND UNDER THE PLATES, driven through the Game's own doors.
// The arithmetic is ground.js's selfCheck; this proves the JOINS: the save, the March day,
// the ford, the inn, the shrine, the moongate, the plane's heart and the Assize.
import assert from 'node:assert/strict';
import { installDom } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const GROUND = await import('../live/src/ground.js');
const INPLAY = await import('../live/src/inplay.js');
const PB = await import('../live/src/polybrag.js');
const ASCENT = await import('../live/src/ascent.js');
const { regionsOf } = await import('../live/src/reach.js');
const { rivalClaim } = await import('../live/src/interregnum.js');
const dom = globalThis.__riderDom;

let passed = 0;
const ok = (cond, label) => { assert.ok(cond, label); passed += 1; console.log('  ok      ' + label); };

function boot(seed) {
  dom.resetListeners();
  const game = new Game(dom.canvas); game.loop = () => {};
  game.newRun(MOUNTS[0], { seed });
  for (let i = 0; game.state === 'booting' && i < 400; i++) game.tickBoot();
  game.cutscene = null; game.state = 'play';
  return game;
}
/** The March banner's words (setMarchMsg keeps { text, color }). */
const banner = (game) => String((game.marchMsg && game.marchMsg.text) || '');
function onTheMarch(game) {
  for (const region of regionsOf(game.reach, 'reach')) { game.regionId = region.id; game.march = null; game.enterMarch(true); break; }
  game.state = 'march';
  return game.march;
}
/** A day of the wanted sky whose yesterday was not a storm (so no Book is filed by arriving on it). */
function dayOf(game, wanted) {
  const sky = (d) => GROUND.skyFor(game.runSeed | 0, GROUND.countryOf(game), d);
  let day = 2;
  while (sky(day) !== wanted || sky(day - 1) === 'storm') day++;
  return day;
}

console.log('v1196 harness — the ground under the plates');

// ---- 1. the save: filed sheets, the plate tally and the ground all survive ----------------
{
  const g = boot(11961);
  INPLAY.fileSheet(g, 'rime'); INPLAY.note(g, 'lattice', 3);
  GROUND.fileBook(g); GROUND.ground(g).wear[g.mount.id] = 120; GROUND.learnGate(g, 'a:0,0', 'b:1,1', false);
  const country = GROUND.countryOf(g);
  const saved = JSON.parse(JSON.stringify(g.serializeRun()));
  ok(saved.ascent.sheets && saved.ascent.sheets.rime === 1, '1a a filed lithology sheet is written to the save (it never was before 11.96)');
  const h = boot(11962);
  h.deserializeRun(saved);
  ok(INPLAY.sheetFiled(h, 'rime'), '1b and is still filed after a reload');
  ok(INPLAY.count(h, 'lattice') === 3, '1c the plate tally survives the reload');
  ok(GROUND.bookFiled(h, country) && GROUND.tackWear(h) === 120 && GROUND.gateRoute(h, 'a:0,0') === 'b:1,1', '1d the Weather Book, the tack and the gates survive the reload');
  const old = JSON.parse(JSON.stringify(saved)); delete old.ascent.sheets; delete old.ascent.ground; delete old.inplayTally;
  const o = boot(11963); o.deserializeRun(old);
  ok(!INPLAY.sheetFiled(o, 'rime') && INPLAY.count(o, 'lattice') === 0 && !GROUND.bookFiled(o, country), '1e an older save loads with nothing filed and an empty tally');
  const fresh = boot(11964);
  ok(Object.keys(GROUND.ground(fresh).books).length === 0 && INPLAY.count(fresh, 'lattice') === 0, '1f a new ride inherits nothing');
}

// ---- 2. the March day: a storm takes a third, riding it out files the Book -----------------
const g = boot(11965);
const m = onTheMarch(g);
m.country = true;   // a plane's own open country: the same day, without the Unmaking's league
{
  const storm = dayOf(g, 'storm');
  const full = m.moveMax | 0;
  m.day = storm - 1; g.endMarchDay();
  ok(m.day === storm && m.move === GROUND.allowance(full, 'storm', false) && m.move < full, `2a a storm dawn gives ${m.move} of ${full}`);
  ok(/storm/i.test(banner(g)), '2b and the day’s banner says so');
  g.endMarchDay();
  ok(GROUND.bookFiled(g), '2c riding the storm out files the Weather Book for that country');
  m.day = storm - 1; g.endMarchDay();
  ok(m.move === full && INPLAY.count(g, 'weather') === 1, '2d the same storm, booked, keeps the day whole and the plate is tallied');
}

// ---- 3. the ford: it rises under a foul sky, bites in a storm, and is sounded in fair water --
{
  let spot = null;
  for (let y = 3; y < m.h - 3 && !spot; y++) for (let x = 3; x < m.w - 4 && !spot; x++) {
    const clear = (cx) => m.tiles[y][cx] === 'plains' && !(m.objects || []).some((o) => o && Math.abs(o.x - cx) + Math.abs(o.y - y) < 3);
    if (clear(x) && clear(x + 1) && clear(x + 2)) spot = { x, y };
  }
  assert.ok(spot, 'a clear run of plains for the ford');
  m.tiles[spot.y][spot.x + 1] = 'ford';
  m.x = spot.x; m.y = spot.y;
  m.day = dayOf(g, 'storm');
  ok(g.rideCost(spot.x + 1, spot.y) === GROUND.FORD_WADE + 2, '3a an unsounded ford under a storm costs five to wade');
  m.move = 9; g.player.hp = 9;
  g.marchMove('right');
  ok(m.x === spot.x + 1 && g.player.hp === 9 - GROUND.FORD_BITE, '3b and bites as she wades it');
  ok(GROUND.tackWear(g) === GROUND.WEAR_ROUGH, '3c the wade wears the tack as rough ground does');
  m.x = spot.x; m.day = dayOf(g, 'fair'); m.move = 9;
  ok(g.rideCost(spot.x + 1, spot.y) === GROUND.FORD_WADE, '3d in fair water it costs its old three');
  g.marchMove('right');
  ok(GROUND.tableFiled(g), '3e wading it in fair water sounds the Water Table for that country');
  m.x = spot.x; m.day = dayOf(g, 'storm'); m.move = 9;
  const hp = g.player.hp;
  ok(g.rideCost(spot.x + 1, spot.y) === GROUND.FORD_WADE, '3f a sounded ford does not rise');
  g.marchMove('right');
  ok(g.player.hp === hp && INPLAY.count(g, 'watertable') === 1, '3g nor bite, and the plate is tallied');
}

// ---- 4. the tack: it galls, the day is a step short, the ostler enters the Ledger ----------
{
  GROUND.ground(g).wear[g.mount.id] = GROUND.WEAR_GALL + GROUND.WEAR_CAMP + 10;   // still galled after the night's camp
  const fair = dayOf(g, 'fair');
  m.day = fair - 1; g.endMarchDay();
  ok(m.move === (m.moveMax | 0) - 1, '4a galled tack costs the day a step');
  g.coin = 20;
  g.restAtInn();
  ok(GROUND.tackWear(g) === 0 && GROUND.ground(g).ledger === 1, '4b an inn’s ostler makes the tack whole and enters the Terrain Ledger');
  ok(GROUND.wearTack(g, 3) === PB.calcTackWear(GROUND.WEAR_ROUGH), '4c and from then the road wears it by the plate');
}

// ---- 5. the shrine: essence is restored to the full measure ---------------------------------
{
  g.essence = 60; GROUND.sample(g); g.essence = 12;
  const full = GROUND.ground(g).measure;
  g.resolveMarchNode({ kind: 'shrine', boon: 'ward', x: m.x, y: m.y });
  ok(g.essence === full && full >= 60, `5a a shrine restores essence to the full measure (${full})`);
  ok(/full measure/.test(banner(g)), '5b and says so');
}

// ---- 6. the gate: the first throw is blind and entered, the second lands true ---------------
{
  const from = [...regionsOf(g.reach, 'reach')][3].id;
  g.regionId = from;
  const first = g.crossBy('moongate');
  ok(first && GROUND.gateRoute(g, from) === first, '6a a moongate’s first throw is entered on the Network');
  ok(GROUND.gateRoute(g, first) === from || GROUND.gateRoute(g, first) != null, '6b and the far country knows a way back');
  g.regionId = from;
  const second = g.crossBy('moongate');
  ok(second === first && INPLAY.count(g, 'gate-network') === 1, '6c the same gate lands true the second time');
  g.regionId = from;
  const stair = g.crossBy('descent');
  ok(stair != null, '6d a stair is still the Fold’s blind jump (no road consulted)');
}

// ---- 7. a plane's heart: comrades falling break a foe, and it runs --------------------------
{
  const p = boot(11966);
  const pl = p.player;
  const foes = p.enemies.filter((e) => e && !e.warden && !e.benign && !e.outside && !e.rooted && e.hp > 0);
  assert.ok(foes.length >= 2, 'the first plane has foes to shake');
  ok(foes.every((e) => e.heart === GROUND.HEART || e.heart === PB.calcGoeticaBossMinionMorale(GROUND.HEART)), '7a every foe is given a heart when the plane is mustered');
  const man = foes[0], victim = foes[1];
  man.x = pl.x + 6; man.y = pl.y; man.heart = 1; man.shaken = 0; man.household = true;
  victim.x = pl.x + 7; victim.y = pl.y;
  p.killEnemy(victim);
  ok(man.routed === GROUND.ROUT_TURNS && INPLAY.count(p, 'goetica') >= 1, '7b a household man who sees a comrade fall breaks, and the Goetica is tallied');
  const before = Math.abs(man.x - pl.x) + Math.abs(man.y - pl.y);
  p.enemyTurn();
  const after = Math.abs(man.x - pl.x) + Math.abs(man.y - pl.y);
  ok(after >= before && man.routed === GROUND.ROUT_TURNS - 1, '7c a broken foe does not close on the rider; the rout counts down');
  for (let i = 0; i < GROUND.ROUT_TURNS; i++) p.enemyTurn();
  ok(!man.routed && man.rallied === 1 && GROUND.steadfast(man), '7d it steadies after six turns and will not break twice');
}

// ---- 8. the council: one scale for the rider and for every rival ----------------------------
{
  const c = boot(11967);
  const material = PLANES.find((x) => x.id === 'material');
  const other = PLANES.find((x) => x.family && x.family !== (material.family || material.id));
  ASCENT.claimParcel(c.ascent, material, 0, null);
  c.greatGame.seatPlayer(c.ascent);
  const one = c.councilGroundOf(null);
  ok(one.prestige === 1 && one.precedent === PB.calcFirstSurveyLegalPrecedent(), '8a one family: no prestige; the first ground still held is two on paper');
  const paperBefore = c.myClaim().scores.precedent;
  ASCENT.claimParcel(c.ascent, other, 1, null);
  const two = c.councilGroundOf(null);
  ok(two.prestige === PB.calcMultiFamilyPrestigeMultiplier(2), '8b ground in two plane families carries the Twenty-Seven’s prestige');
  c.ascent.holdings.shift();
  ok(c.councilGroundOf(null).precedent === 0, '8c a house put off its first ground loses the First Survey’s paper');
  ok(paperBefore >= PB.calcFirstSurveyLegalPrecedent(), '8d and the rider’s claim carried it on the paper road');
  // a rival, by the same function
  const lord = { id: 'h', name: 'House Probe', power: 100, favour: 0, vassals: [], generation: 0, research: 0,
    holdings: new Set(['material:0,0', 'material:1,0']) };
  const plain = rivalClaim(lord, c.claimBoard());
  const single = c.claimOfLord(lord);
  ok(single.scores.acclamation === plain.scores.acclamation && single.scores.precedent === Math.min(100, plain.scores.precedent + PB.calcFirstSurveyLegalPrecedent()),
    '8e a rival in one family: acclamation unchanged, the First Survey on its paper');
  lord.holdings.add(`${other.id}:0,0`);
  const spread = c.claimOfLord(lord);
  ok(spread.scores.acclamation > plain.scores.acclamation, `8f a rival in two families is heard louder (${plain.scores.acclamation} -> ${spread.scores.acclamation})`);
  lord.holdings.delete('material:0,0');
  ok(c.claimOfLord(lord).scores.precedent === plain.scores.precedent, '8g a rival put off its first ground loses the paper too');
}

console.log(`\nV1196 OK: ${passed} checks — the ground is under the plates, and the plates are in the save`);
process.exit(0);
