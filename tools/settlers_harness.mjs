// ============================================================================
// SETTLERS HARNESS — v10.10: the covered wagon that founds a town.
//
//   node --import ./tools/register_hooks.mjs tools/settlers_harness.mjs
//
// Douglas, 2026-10-14: fewer towns than planes, or a lot of recently claimed
// ground with no town -> existing towns of a faction, the player's included,
// send a settler unit to found a town, guarded like caravans; drawn as a
// notional covered wagon. One need rule, one raid rule, both sides.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const CARAVANS = await import('../live/src/caravans.js');
const { serializeGreatGame } = await import('../live/src/journey.js');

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

console.log('settlers harness');
const g = boot(10101);
if (typeof g.settlersSeason !== 'function') { fail('0 wired', 'game.settlersSeason is not a function'); }
else {
  const gg = g.greatGame;
  // FIXTURE (stated): the rider holds two planes and no town, and sits on the board
  g.grantParcel('the harness'); g.grantParcel('the harness');
  if (gg && !gg.playerLord) gg.seatPlayer(g.ascent);
  const planes = [...new Set((g.ascent.holdings || []).map((h) => h && h.planeId).filter(Boolean))];
  g.ascent.clients = [];
  for (const l of gg.lords || []) if (l && !l.isPlayer) { l.favour = 0; l.settledSeason = 999; }   // quiet the rivals for checks 1-3
  g.coin = 300;
  g.march = null;   // abroad: no town of yours on a March to roll from

  // ---- 1. fewer towns than planes: your wagons go, for a plane with no town ---
  const s1 = 30;
  g.settlersSeason(s1);
  const mine = (g.caravans || []).find((c) => c && c.kind === 'settlers' && c.owner === 'you');
  if (!planes.length) fail('1 need', 'the fixture granted no plane');
  else if (!mine) fail('1 need', `no settler train for ${planes.length} plane(s) held and no town`);
  else if ((g.coin | 0) !== 240) fail('1 need', `coin ${g.coin}, want 300 - 60`);
  else if (!planes.includes(mine.target.plane) || mine.target.why !== 'planes') fail('1 need', `target ${JSON.stringify(mine.target)}`);
  else ok(`1 two planes, no town: settlers set out to found ${mine.to.name} (${mine.target.why}), ¤60 from the purse`);

  // ---- 2. one train at a time ------------------------------------------------
  g.settlersSeason(s1 + 5);
  const n2 = (g.caravans || []).filter((c) => c && c.kind === 'settlers' && c.owner === 'you').length;
  if (n2 !== 1) fail('2 one', `${n2} trains on the road`); else ok('2 one train on the road at a time');

  // ---- 3. arrival founds a town of yours on that plane -------------------------
  if (mine) {
    const before = g.ascent.clients.length, pow0 = g.ascent.power | 0;
    g.travelAbroad(30);   // no hostile house (favour 0 all round): no raid on this trip
    const t = g.ascent.clients.find((c) => c && c.foundedBy === 'settlers');
    if (g.ascent.clients.length !== before + 1 || !t) fail('3 found', 'no town founded on arrival');
    else if (t.planeId !== mine.target.plane || t.name !== mine.to.name) fail('3 found', `founded ${t.name} on ${t.planeId}`);
    else if ((g.ascent.power | 0) !== pow0 + 1) fail('3 found', 'the house is no stronger for it');
    else ok(`3 the wagons arrive: ${t.name} founded on ${t.planeId}; power ${pow0} -> ${g.ascent.power | 0}`);
  }

  // ---- 4. a rival house with a lot of empty new ground sends its own ----------
  const lord = (gg.lords || []).find((l) => l && !l.isPlayer && l.holdings && l.holdings.size);
  const R = gg.map && gg.map.regions ? [...gg.map.regions.values()] : [];
  if (!lord || !R.length) fail('4 rival', 'no rival house or no board map');
  else {
    // FIXTURE (stated): four more regions of its first plane, newly claimed, no town in them
    const first = [...lord.holdings][0];
    const realm = (gg.map.regions.get(first) || {}).realm;
    const extra = R.filter((r) => r.realm === realm && !lord.holdings.has(r.id)).slice(0, 4).map((r) => r.id);
    for (const id of extra) lord.holdings.add(id);
    lord.towns = [first];
    lord.chest = 200; lord.settledSeason = undefined;
    g.settlersSeason(s1 + 1);
    const theirs = (g.caravans || []).find((c) => c && c.kind === 'settlers' && c.owner === lord.id);
    if (extra.length < 3) fail('4 rival', `only ${extra.length} spare regions on its plane for the fixture`);
    else if (!theirs) fail('4 rival', 'the house sent nobody to its empty ground');
    else if (theirs.target.why !== 'sparse' || theirs.target.id !== extra[extra.length - 1]) fail('4 rival', `target ${JSON.stringify(theirs.target)}, want the newest (${extra[extra.length - 1]})`);
    else if ((lord.chest | 0) !== 170) fail('4 rival', `chest ${lord.chest}, want 200 - 30`);
    else {
      g.settlersArrive(theirs);   // abroad leg arrives
      if (!lord.towns.includes(theirs.target.id)) fail('4 rival', 'the rival town was not founded');
      else ok(`4 ${lord.name}, ${extra.length} empty new regions: settlers found ${theirs.to.name} in ${theirs.target.id} (the newest)`);
    }
  }

  // ---- 5. guarded like a caravan, raided by the one rule --------------------
  {
    let taken = null, tries = 0;
    for (const l of gg.lords || []) if (l && !l.isPlayer) l.favour = -5;   // FIXTURE: every house hostile
    while (!taken && tries++ < 60) {
      const c = { id: `st:you:test:${tries}`, kind: 'settlers', purpose: 'settle', owner: 'you', ownerName: 'you', march: 'abroad', eta: 3, x: 0, y: 0, tx: 0, ty: 0, to: { name: 'New Testford' }, target: { id: 'x', plane: 'x', why: 'planes' }, load: { coin: 20, goods: { grain: 3 } }, power: 10 };
      g.raidAbroad(c);
      if (c.gone) taken = c;
    }
    const guards = CARAVANS.guardsOf({ load: { coin: 20 }, power: 10 }, 0, 0);
    if (!taken) fail('5 raid', `no raid ever took a settler train in ${tries} tries`);
    else ok(`5 a settler train is guarded (${guards} guards) and can be taken by the one raid rule (tries ${tries})`);
    for (const l of gg.lords || []) if (l && !l.isPlayer) l.favour = 0;
  }

  // ---- 6. on your March: the wagon rolls out of your town, drawn ---------------
  {
    const Rr = regionsOf(g.reach, 'reach');
    g.regionId = Rr[0].id; g.march = null; g.enterMarch(true); g.state = 'march';
    const city = (g.march.objects || []).find((o) => o.kind === 'city' && o.faction);
    if (!city) fail('6 march', 'no city on the March to take');
    else {
      g.takeTown(city, null);
      g.caravans = (g.caravans || []).filter((c) => c.kind !== 'settlers');
      const c = g.sendSettlers('you', gg.playerLord, { why: 'planes', target: { id: 'p#0', plane: planes[0] || 'p' } }, 40);
      const onMarch = c && c.march === g.marchKeyNow();
      let drew = true;
      const fills = [];
      const ctx = g.ctx;
      const spy = ctx.fillRect.bind(ctx);
      ctx.fillRect = (...a) => { fills.push(ctx.fillStyle); return spy(...a); };
      try { g.march.seen[c.y][c.x] = true; g.drawCaravans(ctx, g.march, 0, 0, 16); } catch (e) { drew = false; fail('6 draw', e.message); }
      ctx.fillRect = spy;
      let steps = 0;
      while (c.march !== 'abroad' && steps++ < 600) { g.march.day = (g.march.day | 0); g.tickCaravans(); }
      if (!onMarch) fail('6 march', `the wagon did not start on this March (march ${c && c.march})`);
      else if (drew && !fills.includes('#7a5530')) fail('6 draw', 'no wagon bed was painted');
      else if (c.march !== 'abroad') fail('6 march', `the wagon never reached the road out in ${steps} steps`);
      else ok(`6 the wagon rolls out of ${city.name} on your March, painted in livery, and takes the road out after ${steps} steps`);
    }
  }

  // ---- 7. the save keeps the train and the houses' towns ------------------------
  {
    const rows = CARAVANS.serializeCaravans(g.caravans);
    const st = rows.find((r) => r.kind === 'settlers');
    const board = serializeGreatGame(gg);
    const lrow = lord && board.lords.find((l) => l.id === lord.id);
    if (!st || !st.target) fail('7 save', 'the settler train lost its kind or its target in the save');
    else if (!lrow || !Array.isArray(lrow.towns) || !lrow.towns.length) fail('7 save', 'the house\'s towns are not in the save');
    else ok(`7 the save keeps the wagon (${st.to.name}, ${st.target.why}) and ${lord.name}'s ${lrow.towns.length} towns`);
  }
}

if (problems.length) { console.log(`settlers harness: ${problems.length} problem(s)`); process.exit(1); }
console.log('settlers harness: the wagons go where the towns are not, and found them');
