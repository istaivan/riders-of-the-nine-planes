// ============================================================================
// CARAVANS HARNESS — camels on the March, through the real play paths. v9.68.
//
//   node --import ./tools/register_hooks.mjs tools/caravans_harness.mjs
//
// Douglas, 2026-10-13/14: physical caravans ferrying wonder materials, rich
// when captured, a powerful armed response, the player's own attacked
// equally disastrously through ONE shared attack function; a camel, so the
// old caravan icon reads at once. caravans.js holds the rules and its
// self-check; this harness holds the wiring.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const CARAVANS = await import('../live/src/caravans.js');
const { describeMarchTile } = await import('../live/src/look.js');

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

/** A March with at least two rival house towns, the rider standing on it. */
function onMarch(g) {
  for (const r of regionsOf(g.reach, 'reach')) {
    g.regionId = r.id; g.march = null; g.enterMarch(true);
    const rivals = g.march.objects.filter((o) => o.kind === 'city' && o.faction && g.lordOfFaction(o.faction) && !g.lordOfFaction(o.faction).isPlayer);
    if (rivals.length >= 2) { g.state = 'march'; return rivals; }
  }
  return null;
}

/** Spawn until a rival caravan is on the road. */
function aCaravan(g) {
  const m = g.march;
  for (let d = 0; d < 60; d++) {
    m.day = (m.day | 0) + 1;
    g.spawnCaravans();
    const c = g.caravansHere().find((x) => x.kind === 'caravan' && x.owner !== 'you');
    if (c) return c;
  }
  return null;
}

console.log('caravans harness');
{
  const sc = CARAVANS.selfCheck();
  if (sc.length) fail('0 self-check', sc.join('; ')); else ok('0 caravans.js self-check');
}

// ---- 1. a rival's camel takes the road, and is drawn ---------------------------
const g = boot(9681);
const rivals = onMarch(g);
if (!rivals) fail('1 march', 'no March with two rival towns');
else {
  const c = aCaravan(g);
  if (!c) fail('1 spawn', 'no caravan set out in sixty days');
  else {
    try {
      g.drawCaravans(g.ctx, g.march, 0, 0, 16);
      ok(`1 ${c.ownerName}'s caravan (${c.purpose}, ¤${c.load.coin}) sets out from ${c.from.name} for ${c.to.name}, drawn as a camel in livery ${c.color}`);
    } catch (e) { fail('1 draw', e.message); }
    // ---- 2. it walks the road and arrives -------------------------------------
    const m = g.march;
    m.x = 0; m.y = 0;
    const d0 = Math.abs(c.x - c.tx) + Math.abs(c.y - c.ty);
    let steps = 0;
    while (!c.gone && steps++ < 600) g.tickCaravans();
    if (!c.gone) fail('2 road', `still ${Math.abs(c.x - c.tx) + Math.abs(c.y - c.ty)} from ${c.to.name} after 600 steps (started ${d0})`);
    else ok(`2 it walked ${d0} tiles of road and arrived (${steps} rider-steps)`);
  }
}

// ---- 3. fall on theirs: a warning, then the raid, the loot, the answer ---------
{
  const h = boot(9682);
  onMarch(h);
  h.myRoadStrength = () => 99;   // a strong company, so the take is the likely case
  let taken = null, tries = 0;
  while (!taken && tries++ < 12) {
    const c = aCaravan(h);
    if (!c) break;
    const coin0 = h.coin | 0, pack0 = ((h.kit && h.kit.pack) || []).length;
    const lord = h.greatGame.lords.find((l) => l.id === c.owner);
    const fav0 = lord.favour | 0;
    h.resolveCaravan(c);
    // v10.85 — a bump asks; y answers. A friend or a train bound home is never asked.
    const warned = h.pendingCaravanRaid === c.id && !c.gone;
    if (warned) pressKey('y');
    if (c.gone) taken = { c, warned, coin: (h.coin | 0) - coin0, pack: ((h.kit && h.kit.pack) || []).length - pack0, lord, fav: (lord.favour | 0) - fav0 };
  }
  if (!taken) fail('3 raid', 'a company of 99 never took a caravan');
  else {
    const col = h.caravansHere().find((x) => x.kind === 'reprisal' && x.owner === taken.lord.id);
    const bits = [];
    if (!taken.warned) bits.push('no warning before the raid');
    if (!(taken.coin > 0)) bits.push('no coin taken');
    if (!(taken.pack > 0)) bits.push('no prize in the pack');
    if (!(taken.fav < 0) || !taken.lord.blamesPlayer) bits.push('the house did not blame you');
    if (!col || !(col.strength >= 8)) bits.push('no powerful reprisal column');
    if (bits.length) fail('3 raid', bits.join('; '));
    else {
      ok(`3 warned, then taken: ¤${taken.coin} and a prize; ${taken.lord.name} favour ${taken.fav}, a reprisal column of strength ${col.strength} rides`);
      // ---- 4. the column hunts you, and the clash decides -----------------------
      const m = h.march;
      m.x = col.x + 6 < m.w ? col.x + 6 : Math.max(0, col.x - 6); m.y = col.y;
      const hp0 = h.player.hp;
      let s = 0;
      while (!col.gone && s++ < 60) h.tickCaravans();
      if (!col.gone) fail('4 column', 'the column never caught the rider');
      else ok(`4 the column hunted the rider down in ${s} steps and the clash was fought (HP ${hp0} -> ${h.player.hp})`);
      // and a weak company loses to one
      const weak = boot(9683); onMarch(weak);
      weak.myRoadStrength = () => 0;
      const hpW = weak.player.hp = weak.player.hpMax;
      const coinW = weak.coin = 100;
      weak.caravans.push({ id: 'rp:test', kind: 'reprisal', owner: taken.lord.id, ownerName: 'A house', march: weak.marchKeyNow(), x: weak.march.x, y: weak.march.y, tx: 0, ty: 0, load: { coin: 0, goods: {} }, strength: 30, days: weak.march.day | 0 });
      weak.meetReprisal(weak.caravans[weak.caravans.length - 1]);
      if (!(weak.player.hp < hpW) || !(weak.coin < coinW)) fail('4 column', `a weak company lost nothing (${hpW}->${weak.player.hp}, ¤${coinW}->${weak.coin})`);
      else ok(`4 a weak company is ridden down: HP ${hpW} -> ${weak.player.hp}, ¤${coinW} -> ${weak.coin}`);
    }
  }
}

// ---- 5. your own caravan: called from the Works, lands a season early ----------
function myWonderMarch(seed) {
  const q = boot(seed);
  const rv = onMarch(q);
  const towns = rv;
  q.takeTown(towns[0], null);
  q.takeTown(towns[1], null);
  const at = towns[0];
  q.wonders.push({ id: 'w:mine', name: 'The Test Causeway', effect: 'sinews', pct: 10, holder: 'you', holderName: 'you',
    at: at.townKey || q.townKey(at), atName: at.name, progress: 2, required: 12, needs: { iron: 2, coin: 6 }, done: false, line: 'x', why: 'y' });
  q.stores = { grain: 50, iron: 50, salt: 50, parchment: 50, remounts: 0 };
  q.coin = 200;
  return { q, at, other: towns[1] };
}
{
  const { q } = myWonderMarch(9684);
  for (const l of q.greatGame.lords) if (l && !l.isPlayer) l.favour = 5;   // nobody hostile: the road is safe
  const iron0 = q.stores.iron, coin0 = q.coin;
  q.callCaravan();
  const c = q.caravansHere().find((x) => x.owner === 'you');
  if (!c) fail('5 call', 'the Works did not send a caravan');
  else {
    const paid = iron0 - q.stores.iron === 2 && coin0 - q.coin === 6;
    let s = 0;
    q.march.x = 0; q.march.y = 0;
    while (!c.gone && s++ < 800) q.tickCaravans();
    const w = q.wonders.find((x) => x.id === 'w:mine');
    if (!paid) fail('5 call', 'the season of materials was not paid at the gate');
    else if (!c.gone) fail('5 road', 'your caravan never arrived');
    else if (w.progress !== 3) fail('5 arrive', `the work stands at ${w.progress}, want 3`);
    else ok(`5 your caravan carried a season from ${c.from.name} to ${c.to.name} in ${s} steps: The Test Causeway 2 -> 3`);
  }
}

// ---- 6. theirs on yours: the same rule; couriers and your presence guard -------
{
  const trips = (escortSkill) => {
    let lost = 0, n = 0;
    for (let i = 0; i < 16; i++) {
      const { q } = myWonderMarch(9700 + i);
      for (const l of q.greatGame.lords) if (l && !l.isPlayer) { l.favour = -9; l.power = 90; }
      q.agents = escortSkill ? [{ id: 'cr', cls: 'courier', name: 'Fen', skill: escortSkill, depth: 0, wage: 0, kind: 'escort' }] : [];
      q.callCaravan();
      const c = q.caravansHere().find((x) => x.owner === 'you');
      if (!c) continue;
      n++;
      q.march.x = 0; q.march.y = 0;   // the rider far away: no help from the saddle
      let s = 0;
      const chest0 = q.greatGame.lords.reduce((a, l) => a + (l.chest | 0), 0);
      while (!c.gone && s++ < 800) q.tickCaravans();
      const w = q.wonders.find((x) => x.id === 'w:mine');
      if (w.progress < 3) { lost++; if (!(q.greatGame.lords.reduce((a, l) => a + (l.chest | 0), 0) > chest0)) fail('6 raided', 'a taken caravan paid nobody'); }
    }
    return { lost, n };
  };
  const bare = trips(0), guarded = trips(40);
  if (!(bare.lost > 0)) fail('6 raided', `hostile houses never took an unguarded caravan in ${bare.n} trips`);
  else if (!(guarded.lost < bare.lost)) fail('6 escort', `couriers did not help (${guarded.lost} vs ${bare.lost} of ${bare.n})`);
  else ok(`6 hostile houses took ${bare.lost}/${bare.n} unguarded trains (each a season lost, their chest paid); with couriers ${guarded.lost}/${guarded.n}`);
}

// ---- 7. look and hover name it; the save keeps the road ------------------------
{
  const h = boot(9685);
  onMarch(h);
  const c = aCaravan(h);
  if (!c) fail('7 look', 'no caravan');
  else {
    h.march.seen[c.y][c.x] = true;
    const d = describeMarchTile(h, c.x, c.y);
    const st = JSON.parse(JSON.stringify(h.serializeRun()));
    const r = boot(9685);
    r._restoreRun(st);
    const back = (r.caravans || []).find((x) => x.id === c.id);
    delete st.caravans;
    const o = boot(9685); o._restoreRun(st);
    if (!d || d.kind !== 'caravan' || !/caravan/.test(d.brief)) fail('7 look', `look read ${d && d.brief}`);
    else if (!back || back.load.coin !== c.load.coin) fail('7 save', 'the caravan did not survive the save');
    else if (!Array.isArray(o.caravans) || o.caravans.length) fail('7 save', 'an older save did not restore none');
    else ok(`7 look: "${d.brief}" — ${d.detail}; the save keeps it; an older save restores none`);
  }
}

// ---- 8. couriers sit at the inn now -------------------------------------------
{
  const AG = await import('../live/src/agents.js');
  let seen = 0;
  for (let s = 0; s < 40; s++) for (const a of AG.innOffer(`k${s}`, s, 'seat', 2)) if (a.cls === 'courier') seen++;
  const h = boot(9686);
  const filtered = h.innTables.toString().includes("cls !== 'courier'");
  if (!seen || filtered) fail('8 couriers', `offered ${seen}; still filtered ${filtered}`);
  else ok(`8 couriers come to the inn tables (${seen} across forty seasons of seats)`);
}

// ---- 9. v9.72 — a train left behind on another March still travels ------------
{
  const h = boot(9691);
  onMarch(h);
  const c = aCaravan(h);
  if (!c) fail('9 abroad', 'no caravan');
  else {
    h.caravans.push({ id: 'rp:left', kind: 'reprisal', owner: c.owner, ownerName: 'A house', march: c.march, x: 1, y: 1, tx: 1, ty: 1, load: { coin: 0, goods: {} }, strength: 9, days: 0 });
    h.march = null;   // the rider has left this March
    let d = 0;
    while (h.caravans.some((x) => x.id === c.id) && d++ < 10) h.travelAbroad(1);
    const colGone = !h.caravans.some((x) => x.id === 'rp:left');
    if (h.caravans.some((x) => x.id === c.id)) fail('9 abroad', 'a train left on another March never arrived');
    else if (!colGone) fail('9 abroad', 'a reprisal column left on another March lingered');
    else ok(`9 a train left on another March arrived after ${d} day(s); the column there gave up`);
  }
}

// ---- 10. v9.72 — your wonder on another March: the train goes abroad -----------
{
  const { q } = myWonderMarch(9692);
  for (const l of q.greatGame.lords) if (l && !l.isPlayer) l.favour = 5;
  const w = q.wonders.find((x) => x.id === 'w:mine');
  w.at = 'some:other:march@1,1'; w.atName = 'Farhold';
  q.callCaravan();
  const c = q.caravans.find((x) => x.owner === 'you');
  if (!c || c.march !== 'abroad') fail('10 abroad', 'no abroad caravan for a distant wonder');
  else {
    let d = 0;
    while (q.caravans.some((x) => x === c) && d++ < 10) q.travelAbroad(1);
    if (w.progress !== 3) fail('10 abroad', `the distant work stands at ${w.progress}, want 3`);
    else ok(`10 a caravan abroad to ${w.atName} arrived in ${d} days: ${w.name} 2 -> 3`);
  }
}

// ---- 11. v9.72 — a train that arrives after its wonder stands unloads --------
{
  const { q } = myWonderMarch(9693);
  for (const l of q.greatGame.lords) if (l && !l.isPlayer) l.favour = 5;
  q.callCaravan();
  const c = q.caravansHere().find((x) => x.owner === 'you');
  const w = q.wonders.find((x) => x.id === 'w:mine');
  w.done = true;
  const iron0 = q.stores.iron | 0, coin0 = q.coin | 0;
  q.caravanArrives(c);
  if (!((q.stores.iron | 0) > iron0) || !((q.coin | 0) > coin0)) fail('11 refund', 'a late train lost its load');
  else ok(`11 a train arriving after its wonder stands unloads: iron ${iron0} -> ${q.stores.iron}, ¤${coin0} -> ¤${q.coin}`);
}

// ---- 12. v9.76 — house on house: a rival's train abroad meets the raid rule ---
{
  let taken = 0, trips = 0, paidRight = 0, wonderBit = 0;
  for (let i = 0; i < 16; i++) {
    const h = boot(9760 + i);
    if (!onMarch(h)) continue;
    const c = aCaravan(h);
    if (!c) continue;
    trips++;
    const owner = h.greatGame.lords.find((l) => l.id === c.owner);
    for (const l of h.greatGame.lords) if (l && !l.isPlayer && l.id !== c.owner) { l.favour = -9; l.power = 90; }
    h.wonders.push({ id: 'w:theirs', name: 'The Test Spire', effect: 'sinews', pct: 10, holder: c.owner, holderName: c.ownerName,
      at: 'far:away@1,1', atName: 'Farhold', progress: 5, required: 12, needs: { iron: 2, coin: 6 }, done: false, line: 'x', why: 'y' });
    c.wonderId = 'w:theirs'; c.purpose = 'wonder';
    const chestOf = (l) => l.chest | 0;
    const before = new Map(h.greatGame.lords.map((l) => [l.id, chestOf(l)]));
    const ownerChest0 = owner ? chestOf(owner) : 0;
    h.raidAbroad(c);
    if (c.gone) {
      taken++;
      const paid = h.greatGame.lords.filter((l) => !l.isPlayer && l.id !== c.owner && chestOf(l) > before.get(l.id));
      if (paid.length === 1 && (!owner || chestOf(owner) === ownerChest0)) paidRight++;
      const w = h.wonders.find((x) => x.id === 'w:theirs');
      if (w && w.progress === 4) wonderBit++;
    }
  }
  if (!trips) fail('12 house-on-house', 'no rival train ever set out');
  else if (!taken) fail('12 house-on-house', `no rival train abroad was ever taken in ${trips} trips`);
  else if (paidRight !== taken) fail('12 house-on-house', `loot went to the wrong chest (${paidRight}/${taken})`);
  else if (wonderBit !== taken) fail('12 house-on-house', `the victim's wonder lost its season only ${wonderBit}/${taken} times`);
  else ok(`12 house on house abroad: ${taken}/${trips} rival trains taken by another house; the raider's chest paid, the victim's wonder a season back each time`);
}

console.log(problems.length ? `CARAVANS HARNESS: ${problems.length} problem(s)` : 'CARAVANS HARNESS: all held');
process.exit(problems.length ? 1 : 0);
