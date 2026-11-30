// tools/v1148_harness.mjs
// ============================================================================
// v11.48 — breaches back, the delves' ways out, the plane chip, the Hall's
// tooltips, the Aleph you can turn and dive into (and the governor view), and
// turnabout: rival cavaliers' surges.
//
//   1. a grown company meets breaches again (capped host); a delve always can,
//      and in a real delve the masters' check plans one;
//   2. a delve has a far stair: stepping on it comes out on the March (across
//      the border when it is open); a passage deeper leads to a connector
//      delve of its own, and '<' still leads home;
//   3. the plane chip counts a won town's region in the share, and is core;
//   4. hovering the Hall's coronet names the rank ("Viscount");
//   5. the Aleph: the realm bar picks a realm, a drag turns it, zoom anchored
//      at the pointer reveals detail level by level, G opens the governor view;
//   6. turnabout: with a cavalier present and the reserves, a rival surges; no
//      reserves, no surge; no house, no surge; a big field for the Seat surges
//      far more often.
//
//   node --import ./tools/register_hooks.mjs tools/v1148_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const RELIEF = await import('../live/src/relief.js');
const DOMPLATE = await import('../live/src/dominionplate.js');
const PANO = await import('../live/src/panorama.js');
const IMPERIUM = await import('../live/src/imperium.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('v11.48 harness');

const dom = globalThis.__riderDom;
function boot(seed) {
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null; g.state = 'play';
  return g;
}

// ---- 1. breaches ----
{
  const grown = RELIEF.foePerilOf({ depth: 3, diffIdx: 2, level: 5, host: 30 });
  const old = RELIEF.perilOf({ depth: 3, diffIdx: 2, level: 5, host: 30 });
  const delve = RELIEF.foePerilOf({ depth: 1, diffIdx: 2, level: 9, host: 30 }, true);
  const g = boot(11480);
  const reach = regionsOf(g.reach, 'reach');
  g.regionId = reach[0].id; g.march = null; g.enterMarch(true); g.state = 'march';
  g.enterThoroughfare('reach');
  let planned = 0;
  for (let i = 0; i < 300 && !planned; i++) {
    g.turns = (g.turns | 0) + RELIEF.RELIEF.FOE_CHECK; g._foeCheckAt = 0; g.foeRelief = null;
    g.tickRelief();
    if (g.foeRelief) planned++;
  }
  if (grown < RELIEF.RELIEF.FOE_PERIL || old >= RELIEF.RELIEF.FOE_PERIL) fail('1 cap', `grown company peril ${grown} (uncapped ${old})`);
  else if (delve < RELIEF.RELIEF.FOE_PERIL) fail('1 delve', `a delve's peril ${delve}`);
  else if (!g.thoroughfare || !planned) fail('1 real', 'no breach was ever planned in a real delve');
  else ok(`1 a grown company at depth 3 now reads peril ${grown} (was ${old}: no breach); in a real delve the masters plan a breach`);
}

// ---- 2. the delves' ways out ----
{
  let found = null;
  for (let seed = 11481; seed < 11530 && !found; seed++) {
    const g = boot(seed);
    const reach = regionsOf(g.reach, 'reach');
    for (const r of reach.slice(0, 6)) {
      g.regionId = r.id; g.march = null; g.enterMarch(true); g.state = 'march';
      if (!g.enterThoroughfare('reach')) continue;
      if (g.wayOut && g.connector) { found = g; break; }
      g.leaveThoroughfare(false);
    }
  }
  if (!found) fail('2 setup', 'no delve with both a far stair and a passage deeper in 50 runs');
  else {
    const g = found;
    const from = g.regionId;
    const world0 = g.world;
    const visit = { ...g.thoroughfare };
    g.player.x = g.connector.x; g.player.y = g.connector.y;
    g.checkTileEvents();
    const deeper = g.thoroughfare && (g.thoroughfare.chain | 0) === 1 && g.world !== world0;
    const outExists = !!g.wayOut;
    g.player.x = g.wayOut.x; g.player.y = g.wayOut.y;
    g.checkTileEvents();
    const outState = g.state, outRegion = g.regionId;
    if (!deeper) fail('2 deeper', 'the passage deeper did not lead to a connector delve');
    else if (!outExists) fail('2 connector', 'the connector delve has no far stair');
    else if (outState !== 'march' || g.thoroughfare) fail('2 out', `the far stair left the rider in ${outState}`);
    else ok(`2 a passage deeper leads to connector 1 (its own ground, its own far stair); the far stair comes out on the March${outRegion !== visit.regionId ? ', across the border' : ''}`);
  }
}

// ---- 3. the plane chip ----
{
  const g = boot(11482);
  const plane = PLANES.find((p) => p.id === 'material');
  const h = claimParcel(g.ascent, plane, 0, null);
  g.realmHere = () => 'material';
  const regs = regionsOf(g.reach, 'material');
  h.regions = [regs[0].id];
  const before = g.hereOnTheBar();
  g.ascent.clients = (g.ascent.clients || []).concat([{ name: 'Wonford', planeId: 'material', regionId: regs[3].id, key: 'x@1,1' }]);
  const after = g.hereOnTheBar();
  const parts = DOMPLATE.ribbonParts({ souls: 3, holdings: 1, clients: 1, parcels: 1, planes: 1 }, { here: after });
  const chip = parts.find((p) => p.id === 'here');
  if (!before || !after || after.held <= before.held) fail('3 share', `held ${before && before.held} -> ${after && after.held}`);
  else if (!chip || !/%/.test(chip.text)) fail('3 chip', 'no plane chip in the ribbon');
  else ok(`3 winning a town in a new region moves the share ${before.held}/${before.cap} -> ${after.held}/${after.cap}: "${chip.text}"`);
}

// ---- 4. the Hall's tooltips ----
{
  const g = boot(11483);
  g.scores = [{ initials: 'DPS', score: 9000, depth: 7, peak: { id: 'viscount', coronet: 'viscount', weight: 2 }, commanders: 4, troops: 20, parcels: 5, towns: 3, planes: 2, power: 80 }];
  const { SPLASH_DECK } = await import('../live/src/screens.js');
  g.state = 'splash'; g.splashIdx = SPLASH_DECK.indexOf('scores'); g.splashScroll = 0;
  g.render();
  const tips = g._hallTips || [];
  const rankTip = tips.find((t) => t.lines && /Viscount/i.test(t.lines[0] || ''));
  const head = tips.find((t) => t.lines && t.lines[0] === 'RANK');
  let drawn = null;
  if (rankTip) { g.mx = rankTip.x + rankTip.w / 2; g.my = rankTip.y + rankTip.h / 2 - (g.splashScroll || 0); try { g.render(); drawn = true; } catch (e) { drawn = e; } }
  if (!head) fail('4 header', 'the RANK header has no tooltip');
  else if (!rankTip) fail('4 coronet', `no tooltip names the Viscount (${tips.length} tips)`);
  else if (drawn !== true) fail('4 draw', String(drawn && drawn.message));
  else ok(`4 the Hall: ${tips.length} tooltips; the coronet says "${rankTip.lines[0]}", the header "${head.lines[1]}"`);
}

// ---- 5. the Aleph ----
{
  const g = boot(11484);
  g.alephStands = () => true;
  g.atlasFrom = 'play'; g.state = 'atlas'; g.atlasScale = 'aleph'; g.alephZoom = 0.3;
  g.render();
  const v0 = g._alephViewNow;
  const bar = g._alephBar;
  // the realm bar: click the third realm
  const y3 = bar ? bar.top + ((bar.bot - bar.top) / bar.n) * 2.5 : 0;
  g.onPointerDown({ pointerId: 1, clientX: bar ? bar.x + 9 : 0, clientY: y3, button: 0, preventDefault() {} }); g.onPointerUp({ pointerId: 1 });
  const picked = g.alephFocus | 0;
  // a drag turns it
  const yaw0 = g.alephViewState().yaw;
  g.onPointerDown({ pointerId: 1, clientX: 300, clientY: 300, button: 0, preventDefault() {} });
  g.onPointerMove({ pointerId: 1, clientX: 420, clientY: 300 }); g.onPointerUp({ pointerId: 1 });
  const turned = g.alephViewState().yaw - yaw0;
  // zoom, level by level
  const seen = new Set();
  for (let i = 0; i < 40; i++) { g.alephZoomAt(g.vw / 2, g.vh / 2, 1.18); g.render(); const L = g._alephViewNow.LOD; seen.add(L.counties ? 4 : L.arms ? 3 : L.names ? 2 : L.towns ? 1 : 0); }
  // G: the governor view of a held plane
  PANO.grant(g.specula || (g.specula = {}), 'material');
  g.alephFocus = Math.max(0, g.alephViewRealms().indexOf('material'));
  pressKey('g');
  const gov = g.atlasScale === 'speculum';
  let govDrew = null; try { g.render(); govDrew = g._alephViewNow && g._alephViewNow.realms.length === 1; } catch (e) { govDrew = e; }
  if (!v0 || !bar) fail('5 draw', 'the Aleph view did not draw its bar');
  else if (picked !== 2) fail('5 bar', `the bar picked realm ${picked}`);
  else if (!(turned > 0.5)) fail('5 turn', `a drag turned it ${turned.toFixed(2)} rad`);
  else if (seen.size < 4) fail('5 zoom', `zooming showed only detail levels ${[...seen].join(',')}`);
  else if (!gov || govDrew !== true) fail('5 governor', `G -> ${g.atlasScale}, drew ${govDrew}`);
  else ok(`5 the Aleph: the bar brings realm 3 forward, a drag turns it ${(turned * 180 / Math.PI).toFixed(0)}°, zoom shows ${seen.size} levels of detail, G opens the governor view of the plane`);
}

// ---- 6. turnabout ----
{
  const g = boot(11485);
  const lords = g.greatGame.lords.filter((l) => l && !l.isPlayer).sort((a, b) => (b.power | 0) - (a.power | 0));
  const A = lords[0], B = lords[1], weak = lords[lords.length - 1];
  const unit = (i, side) => ({ i, men: 4000, ax: side === 'left' ? -10 : 10, az: 0, vx: side === 'left' ? -10 : 10, vz: 0, isCommander: i === 0, fig: {} });
  const field = (seed) => ({ bf: { seed, left: [unit(0, 'left'), unit(1, 'left')], right: [unit(0, 'right'), unit(1, 'right')], tacticalTime: 0, spellMarks: [], volleys: [], surges: [] }, started: true });
  const run = (nameA, nameB, seeds, bank) => {
    let surges = 0;
    for (let s = 1; s <= seeds; s++) {
      for (const l of [A, B]) l.essenceBank = bank;
      const c3 = field(s * 7919);
      g.cut = { scene: { nameA, nameB } };
      for (let t = 0; t <= 60; t += 1) { c3.bf.tacticalTime = t; const r = g.rivalSurgeTick(c3); if (r) surges++; }
    }
    return surges;
  };
  const e0 = A.essenceBank || 0; g.houseEssenceTick(); const banked = (A.essenceBank || 0) - e0;
  const critical = run(A.name, B.name, 30, 5000);
  const broke = run(A.name, B.name, 30, 0);
  const monsters = run('your column', 'the host', 30, 5000);
  // a small field for the same two houses: not critical
  const small = (() => { let s2 = 0; for (let s = 1; s <= 30; s++) { for (const l of [A, B]) l.essenceBank = 5000; const c3 = field(s * 7919); for (const u of [...c3.bf.left, ...c3.bf.right]) u.men = 300; g.cut = { scene: { nameA: A.name, nameB: B.name } }; for (let t = 0; t <= 60; t++) { c3.bf.tacticalTime = t; if (g.rivalSurgeTick(c3)) s2++; } } return s2; })();
  if (!(banked > 0)) fail('6 bank', 'a house banked no essence');
  else if (broke) fail('6 reserves', `${broke} surges with no reserves`);
  else if (monsters) fail('6 present', `${monsters} surges with no house on the field`);
  else if (!critical || !(critical > small * 2)) fail('6 critical', `big field for the Seat ${critical} surges, small field ${small}`);
  else ok(`6 turnabout: houses bank essence (+${banked.toFixed(1)} a turn for the leader); no reserves 0, no house 0; 30 small fields ${small} surges, 30 big fields for the Seat ${critical}`);
}

console.log(problems.length ? `v11.48 harness: ${problems.length} problem(s)` : 'v11.48 harness: all hold');
process.exit(problems.length ? 1 : 0);
