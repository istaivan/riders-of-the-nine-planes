// ============================================================================
// EDGE PIECES HARNESS — v11.04. An outsider's corpse is a short stack of one
// material; a matching hall at its third tier works one piece onto one town,
// and then that piece is gone. Douglas, 2026-10-16 (ROADMAP v10.85 note).
//
// Driven the way the player drives it: the outsider is slain through
// noteOutsiderSlain, the piece is worked with the K key on the March at a
// town of yours, and the lift is read back through country.townYield, the
// one function the bar's projection and the season's booking both read.
//
//   node --import ./tools/register_hooks.mjs tools/edgepieces_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const EDGE = await import('../live/src/edgepieces.js');
const COUNTRY = await import('../live/src/country.js');
const NESTS = await import('../live/src/nests.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('edge pieces harness');

{
  const s = EDGE.selfCheck();
  if (s.length) fail('0 rules', s.join('; ')); else ok('0 edgepieces.js self-check');
}

// ---- 1. one function: a worked piece rides townYield; walls ride townGuard ----
{
  const bare = { name: 'Heskford', population: 12, setting: 'reach' };
  const blessed = { ...bare, edge: ['rootsap'] };
  const y0 = COUNTRY.townYield(bare), y1 = COUNTRY.townYield(blessed);
  if ((y1.stores.grain - y0.stores.grain) !== 4) fail('1 yield', `root-sap lifted grain by ${y1.stores.grain - y0.stores.grain}, not 4`);
  else ok('1 root-sap lifts the town\'s grain by 4 through townYield');
  const coal = COUNTRY.townYield({ ...bare, edge: ['heartcoal'] });
  if ((coal.coin - y0.coin) !== 2 || (coal.stores.iron - y0.stores.iron) !== 3) fail('1 coal', `heartcoal lifted coin ${coal.coin - y0.coin}, iron ${coal.stores.iron - y0.stores.iron}`);
  else ok('1 heartcoal lifts iron by 3 and coin by 2');
  const g0 = NESTS.townGuard('town', false, 0), g1 = NESTS.townGuard('town', false, 0, EDGE.edgeLift({ edge: ['glazeshard'] }).walls);
  if (g1 - g0 !== 6) fail('1 walls', `glaze-shard added ${g1 - g0} to the guard`);
  else ok(`1 glaze-shard walls: a town's guard ${g0} -> ${g1}`);
}

// ---- 2. a real game: the corpse fills the purse; K works it at your town ------
const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 11041;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();
k = 0;
while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
g.cutscene = null;
g.debugElevate(); g.cutscene = null; g.heraldOffice = null;

{
  // the log is capped (Game.LOG_KEEP), so a full log's length does not move
  // on a push: read the tail, not slice(length-before)
  g.noteOutsiderSlain({ type: 'graveregal', name: 'the Grave-Regal', x: 0, y: 0, outside: true });
  const said = g.log.slice(-8).join(' | ');
  if ((g.edgePurse.rootsap | 0) !== 4) fail('2 corpse', `the Grave-Regal left ${JSON.stringify(g.edgePurse)}`);
  else if (!/4 vials of root-sap/.test(said) || !/K at a town of yours/.test(said)) fail('2 say', `the fall said "${said.slice(0, 160)}"`);
  else ok('2 the Grave-Regal leaves 4 vials of root-sap, and the log says what to do');
  const saved = g.serializeRun();
  if (!saved.edgePurse || saved.edgePurse.rootsap !== 4) fail('2 save', `the purse did not ride the save: ${JSON.stringify(saved.edgePurse)}`);
  else ok('2 the purse rides the save');
}

// a March with a town of yours on it, its hall forced to the case under test
// A town on the March, made yours as a fixture: F10's towns are not on the
// Marches this walks. The client row is the shape the season books
// (key, name, population, setting), keyed the way looseWildfireNear and
// workEdgeHere match a map town to a row (o.townKey === row.key).
let m = null, town = null, row = null;
for (const r of regionsOf(g.reach, 'reach')) {
  g.regionId = r.id; g.march = null; g.enterMarch(true);
  if (!g.march) continue;
  g.state = 'march';
  town = (g.march.objects || []).find((o) => o && !o.gone && (o.kind === 'town' || o.kind === 'city'));
  if (!town) continue;
  m = g.march;
  town.townKey = g.townKey(town);
  g.ascent.clients = g.ascent.clients || [];
  row = g.ascent.clients.find((c) => c && c.key === town.townKey);
  if (!row) { row = { key: town.townKey, name: town.name, population: 10, setting: 'reach', planeId: 'reach' }; g.ascent.clients.push(row); }
  break;
}
if (!m) fail('3 town', 'no March carried a town');
else {
  m.x = town.x; m.y = town.y;
  // ---- 3. a hedge hall refuses, and the piece stays -----------------------------
  row.slant = { id: 'verdure', tier: 0, tierName: 'a hedge-wizard', name: 'a green-mage town' };
  pressKey('k');
  const msg = () => String((g.marchMsg && g.marchMsg.text) || '');
  if ((g.edgePurse.rootsap | 0) !== 4) fail('3 hedge', 'a hedge hall spent the root-sap');
  else if (!/green tower/.test(msg())) fail('3 say', `the refusal said "${msg()}"`);
  else ok(`3 a hedge hall refuses and names the hall it wants: "${msg().slice(0, 100)}"`);
  // ---- 4. a green tower works one vial onto this town ---------------------------
  row.slant = { id: 'verdure', tier: 2, tierName: 'a green tower', name: 'a green-mage town' };
  const pop0 = row.population | 0;
  const y0 = COUNTRY.townYield(row);
  pressKey('K');
  const y1 = COUNTRY.townYield(row);
  if ((g.edgePurse.rootsap | 0) !== 3) fail('4 spend', `the purse holds ${g.edgePurse.rootsap} after working one`);
  else if (!(row.edge || []).includes('rootsap')) fail('4 town', 'the town carries no worked piece');
  else if ((row.population | 0) !== pop0 + 1) fail('4 hearth', 'no hearth was lit');
  else if (!(y1.stores.grain > y0.stores.grain)) fail('4 grain', `the town's grain did not rise (${y0.stores.grain} -> ${y1.stores.grain})`);
  else ok(`4 a green tower works a vial onto ${row.name}: a hearth lit (${pop0} -> ${row.population}), grain ${y0.stores.grain} -> ${y1.stores.grain}, 3 vials left`);
  // ---- 5. the season books the lift: projection is the booking -------------------
  const grain0 = (g.stores && g.stores.grain) | 0;
  // V1140_EDGE_PROJECTION_MARKER — project from the town as the pages do,
  // surveyed first (refreshClientSouls), not as it stood before anybody looked.
  g.refreshClientSouls();
  const proj = (g.ascent.clients || []).reduce((a, c) => a + ((c && COUNTRY.townYield(c).stores.grain) | 0), 0);
  g.tickStores();
  const booked = ((g.stores && g.stores.grain) | 0) - grain0;
  if (booked < proj) fail('5 booking', `the season booked ${booked} grain; the towns projected ${proj}`);
  else ok(`5 the season books what the towns project (${proj} grain from the towns)`);
  // ---- 6. the nail-bone: house-wide, four seasons, then gone ---------------------
  g.edgePurse.nailbone = 1;
  row.slant = { id: 'umbra', tier: 3, tierName: 'the Unlit Chapter', name: 'a shadow-mage town' };
  pressKey('k');
  const others = (g.ascent.clients || []).filter((c) => c);
  const lifted = others.filter((c) => c.edgeWorks && c.edgeWorks.left === 4).length;
  if (g.edgePurse.nailbone) fail('6 bone', 'the nail-bone was not spent');
  else if (lifted !== others.length) fail('6 house', `${lifted} of ${others.length} towns took the lift`);
  else ok(`6 one nail-bone lifts all ${others.length} towns of the house for 4 seasons`);
  for (let i = 0; i < 4; i++) g.tickStores();
  if (others.some((c) => EDGE.edgeLift(c).coin > 0 && !(c.edge || []).some((id) => EDGE.PIECES[id].coin))) fail('6 runs out', 'the nail-bone outlived its four seasons');
  else ok('6 after four seasons the nail-bone\'s lift is gone');
  // ---- 7. v11.11: rival house works Edge pieces onto its held town --------------
  const rival = (g.greatGame.lords || []).find((l) => l && !l.isPlayer && l.holdings && l.holdings.size);
  if (rival) {
    const rHid = Array.from(rival.holdings)[0];
    const rReg = g.reach.regions.get(rHid);
    if (rReg) {
      rReg.town = rReg.town || { name: 'Rivalhold', size: 'town', population: 10 };
      rReg.town.slant = { id: 'verdure', tier: 2, tierName: 'a green tower' };
      rival.edgePurse = { rootsap: 1 };
      g.edgeSeason();
      if (!(rReg.town.edge || []).includes('rootsap') || (rival.edgePurse.rootsap | 0) !== 0) {
        fail('7 rival-work', `rival did not work rootsap onto ${rReg.town.name}`);
      } else {
        ok(`7 ${rival.name} works root-sap from its edgePurse onto ${rReg.town.name}`);
      }
    }
  }
  // ---- 8. v11.11: town spoils endowment, armoury guard, hearth growth, and 10+ approach click ----
  g.kit.pack.push(
    { name: 'Spoils Breastplate', slotType: 'body', bonuses: { ac: 8, hp: 10 } },
    { name: 'Spoils Greaves', slotType: 'feet', bonuses: { ac: 6, mom: 2 } },
    { name: 'Spoils Greathelm', slotType: 'head', bonuses: { ac: 7, dmg: 4 } },
  );
  const popBeforeEndow = row.population | 0;
  const wallsBeforeEndow = EDGE.edgeLift(row).walls | 0;
  g.approachTown(town);
  const ways = (g.townApproach && g.townApproach.ways) || [];
  const endowIdx = ways.findIndex((w) => w && w.endow);
  if (endowIdx < 0) {
    fail('8 approach-endow', 'approachTown did not offer the Endow way');
  } else {
    // Pad ways to at least 10 rows so Endow is at index >= 9, proving 10+ selection works!
    while (g.townApproach.ways.length < 10) {
      g.townApproach.ways.splice(g.townApproach.ways.length - 1, 0, { id: 'pad', label: 'Extra street', note: 'test', at: { x: 1, y: 1 } });
    }
    const idx10 = g.townApproach.ways.findIndex((w) => w && w.endow);
    const letterKey = String.fromCharCode(97 + idx10 - 9);
    pressKey(letterKey);
    const wallsAfterEndow = EDGE.edgeLift(row).walls | 0;
    if (g.townApproach !== null) fail('8 letter-10+', `pressing ${letterKey} for row ${idx10 + 1} did not trigger Endow`);
    else if (!((row.spoilsFund | 0) >= 40) || !(wallsAfterEndow > wallsBeforeEndow)) fail('8 armoury', `spoilsFund=${row.spoilsFund}, walls ${wallsBeforeEndow}->${wallsAfterEndow}`);
    else if (!((row.population | 0) > popBeforeEndow)) fail('8 hearth', `population did not grow from spoils endowment (${popBeforeEndow}->${row.population})`);
    else ok(`8 row ${idx10 + 1}/${letterKey}) endows ${row.name}: spoilsFund ¤${row.spoilsFund}, walls ${wallsBeforeEndow} -> ${wallsAfterEndow}, souls ${popBeforeEndow} -> ${row.population}`);
  }
  const fundBeforeTrickle = row.spoilsFund | 0;
  g.trickleSpoilsToNearestTown(12, 'shop');
  if ((row.spoilsFund | 0) !== fundBeforeTrickle + 12) fail('8 trickle', `shop trickle did not add 12 to spoilsFund (${fundBeforeTrickle} -> ${row.spoilsFund})`);
  else ok(`8 shop/surplus trickle credits nearest town's spoilsFund (${fundBeforeTrickle} -> ${row.spoilsFund})`);
}

console.log(problems.length ? `edge pieces: ${problems.length} problem(s)` : 'edge pieces: all ok');
process.exit(problems.length ? 1 : 0);
