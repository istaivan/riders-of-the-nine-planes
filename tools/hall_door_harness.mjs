// ============================================================================
// HALL DOOR HARNESS — WP3: the profession hall you walk into. v9.98.
//
//   node --import ./tools/register_hooks.mjs tools/hall_door_harness.mjs
//
// v9.00 gave a slanted town's hall an H action on the city screen, which only
// a town you hold has. The roadmap's remainder: one building per slanted town
// at its tier, whose DOOR opens a page; the bards' songs land on
// playerLord.morale. One function for both doors (cityHallAction), one
// season's use per town, one slant per town.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { generateTown } = await import('../live/src/town.js');
const SINEWS = await import('../live/src/sinews.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {}; g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  guard = 0;
  while (g.cutscene && guard++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  return g;
}

console.log('hall door harness');

// ---- 1. the street plan keeps a hall in a slanted town, none in a plain one --
const BARD = { id: 'bard', name: 'a bardic town', tier: 1, tierName: 'a skald hall' };
{
  const withHall = generateTown(4242, { size: 'town', slant: BARD });
  const plain = generateTown(4242, { size: 'town' });
  const hall = withHall.buildings.find((b) => b.service === 'guild');
  if (!hall) fail('1 plan', 'a bardic town has no profession hall in its streets');
  else if (plain.buildings.some((b) => b.service === 'guild')) fail('1 plan', 'a town with no slant grew a profession hall');
  else if (hall.name !== 'A skald hall') fail('1 plan', `the hall is named "${hall.name}", not for its tier`);
  else if (withHall.slant !== BARD) fail('1 plan', 'the plan does not carry its slant');
  else ok(`1 a bardic town keeps "${hall.name}" with a door at ${hall.door.x},${hall.door.y}; a plain town keeps none`);
}

// ---- find a real slanted town on a real March ------------------------------
let g = null, site = null, way = null;
for (const seed of [9981, 9982, 9983, 9984, 9985, 9986, 9987, 9988, 9989, 9990, 9991, 9992]) {
  g = boot(seed);
  g.state = 'playing';
  try { g.enterMarch(); } catch (_) { continue; }
  for (const o of (g.march && g.march.objects) || []) {
    if (o.kind !== 'town') continue;
    g.march.x = o.x; g.march.y = o.y;
    try { g.approachTown(o); } catch (_) { continue; }
    const w = ((g.townApproach && g.townApproach.ways) || []).find((x) => x.id === 'guild');
    if (w) { site = o; way = w; break; }
  }
  if (site) break;
}

if (!site) fail('2 walk', 'no slanted town with a hall door on twelve seeds');
else {
  // ---- 2. walking onto the door opens the page -------------------------------
  g.enterTown(site, way.at);
  const d = way.building.door;
  const dir = d.x > g.townPos.x ? 'right' : d.x < g.townPos.x ? 'left' : d.y > g.townPos.y ? 'down' : 'up';
  g.townMove(dir);
  if (g.townPos.x !== d.x || g.townPos.y !== d.y) fail('2 walk', 'the rider did not reach the hall door');
  else if (!g.guildOpen) fail('2 walk', 'standing on the hall door opened no page');
  else {
    let drew = true;
    try { g.drawGuildHall(); } catch (e) { drew = false; fail('2 draw', e.message); }
    if (drew) ok(`2 walking onto ${way.building.name}'s door at ${site.name || 'the town'} opens the hall page, and it draws`);
  }

  // ---- 3. ENTER takes the lesson once a season, through cityHallAction --------
  const rec = g.guildHallHere();
  g.coin = 60;
  const act = rec ? (await import('../live/src/cityhall.js')).hallActionOf(rec) : null;
  if (!rec || !act) fail('3 use', 'no hall record or action at the door');
  else {
    if (act.kind === 'grade') rec.artificer = rec.artificer || null;   // a visitor's town has no workshop: refused honestly
    const c0 = g.coin | 0;
    g.guildKey('Enter');
    const paid = c0 - (g.coin | 0);
    const c1 = g.coin | 0;
    g.guildKey('Enter');
    if (act.kind === 'grade') {
      if (paid !== 0) fail('3 use', 'a visitor paid the smiths to raise a workshop that is not there');
      else ok('3 the smiths refuse a visitor with no workshop to raise (honest refusal, no coin taken)');
    } else if (paid !== act.cost) fail('3 use', `paid ¤${paid}, the hall asks ¤${act.cost}`);
    else if (rec.hallSeason !== (g._season | 0)) fail('3 use', 'the hall did not mark its season');
    else if ((g.coin | 0) !== c1) fail('3 use', 'a second lesson in one season was sold');
    else ok(`3 ENTER takes "${act.label}" for ¤${act.cost}, once; the second ENTER is refused`);
  }

  // ---- 4. the bards' songs land on your house's morale ------------------------
  {
    // FIXTURE (stated): the rider takes a seat on the board, as the game does at the house rung
    if (g.greatGame && !g.greatGame.playerLord) g.greatGame.seatPlayer(g.ascent);
    const pl = g.greatGame && g.greatGame.playerLord;
    if (!pl) fail('4 morale', 'no player lord on the board');
    else {
      // FIXTURE (stated): this town is made a bardic one for the check
      g.town.slant = BARD;
      const r = g.guildHallHere();
      r.hallSeason = -1;
      g.coin = 60;
      const m0 = SINEWS.moraleOf(pl);
      g.guildKey('Enter');
      const m1 = SINEWS.moraleOf(pl);
      if (m1 !== Math.min(100, m0 + 4)) fail('4 morale', `morale ${m0} -> ${m1}, want +4`);
      else ok(`4 the songs lift your house's morale ${m0} -> ${m1} (the wings fight at it)`);
    }
  }

  // ---- 5. the visitor's season survives a save --------------------------------
  {
    const key = site.townKey;
    const saved = JSON.parse(JSON.stringify(g.serializeRun()));
    const back = saved.guildHalls && saved.guildHalls[key];
    if (!back) fail('5 save', 'the save carries no guildHalls record for the town');
    else if (back.hallSeason !== (g._season | 0)) fail('5 save', 'the saved record lost its season');
    else {
      const g2 = boot(9981);
      g2._restoreRun(saved);
      const r2 = g2.guildHalls && g2.guildHalls[key];
      if (!r2 || r2.hallSeason !== (g._season | 0)) fail('5 save', 'the restored game forgot the hall was used');
      else ok('5 the hall remembers its season across a save');
    }
  }

  // ---- 6. a town you hold: the door and the city screen share one record ------
  {
    g.guildOpen = null;
    if (!g.ascent) fail('6 one slant', 'no ascent to hold towns in');
    else {
      const row = { key: site.townKey, name: site.name || 'the town', slant: { id: 'cavalier', name: 'a cavalier school', tier: 0, tierName: 'a riding yard' } };
      if (!Array.isArray(g.ascent.clients)) g.ascent.clients = [];
      g.ascent.clients.push(row);   // FIXTURE (stated): this town is yours
      delete g.townBook[site.townKey];
      const plan = g.townPlanFor(site);
      g.town = plan;
      const r = g.guildHallHere();
      if (!plan || plan.slant !== row.slant) fail('6 one slant', `the street plan's slant (${plan && plan.slant && plan.slant.id}) is not the city record's (cavalier)`);
      else if (r !== row) fail('6 one slant', 'the door keeps a separate record from the city screen');
      else ok('6 a town you hold: the street plan wears the city record\'s slant, and the door uses that record');
      g.ascent.clients.pop();
    }
  }
}

if (problems.length) { console.log(`hall door harness: ${problems.length} problem(s)`); process.exit(1); }
console.log('hall door harness: the hall has a door, and the door has a page');
