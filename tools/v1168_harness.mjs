// tools/v1168_harness.mjs
// ============================================================================
// v11.68 — The Lie of the Land (Claude, 2026-10-22).
//
//   1. sites.js and siege.js self-checks (every site reads off its own ground;
//      a site's wall closes the front only and its ends meet the ground).
//   2. A real field: a nest under a scarp on the March opens a siege on that
//      site; a company sent round the rock gets inside, and the rock is slow
//      going (measured against the same ride on open ground); on open ground
//      the same company is held at the wall the whole way.
//   3. Nests on fresh Marches stand on defensible ground far more often than
//      open squares picked at random on the same Marches.
//   4. Towns on fresh Marches stand on defensible ground for the most part,
//      and every object the March could reach before the shaping it still can.
//   5. A town's siege is laid on the town's own site, and a host at an empty
//      town meets the ground as well as the guard.
//
//   node --import ./tools/register_hooks.mjs tools/v1168_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { VERSION } = await import('../live/src/screens.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');
const { generateMarch, moveCost } = await import('../live/src/overworld.js');
const SITES = await import('../live/src/sites.js');
const SIEGE = await import('../live/src/siege.js');
const BF = await import('../live/src/battlefield.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('v11.68 harness');
const [vMaj, vMin] = String(VERSION).split('.').map((s) => parseInt(s, 10));
if (!(vMaj > 11 || (vMaj === 11 && vMin >= 68))) fail('0 version', `screens VERSION is ${VERSION}`);
else ok('0 screens VERSION ' + VERSION);

// ---- 1. the self-checks ----
{
  const a = SITES.selfCheck(), b = SIEGE.selfCheck();
  if (a.length) fail('1 sites', a.join('; ')); else ok('1 sites.js self-check: thirteen sites read off their ground, laid, paced, justified');
  if (b.length) fail('1 siege', b.join('; ')); else ok('1 siege.js self-check, the site\'s open ends included');
}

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
  g.cutscene = null;
  g.movesMade = 600;
  claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
  g.greatGame.seatPlayer(g.ascent);
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'march';
  return g;
}

// ---- 2. a real field under a scarp ----
const CONFORM = await import('../live/src/fortconform.js');   // V1220_ISOLATE - the reference ride is on open ground, not a re-seated one
function rideRound(g, siteOn) { CONFORM.setConform(false); try { return rideRoundIn(g, siteOn); } finally { CONFORM.setConform(true); } }
function rideRoundIn(g, siteOn) {
  const m = g.march;
  let spot = null;
  for (let y = 4; y < m.h - 4 && !spot; y++) for (let x = 4; x < m.w - 4 && !spot; x++) {
    if (m.tiles[y][x] === 'plains' && !(m.objects || []).some((o) => o && Math.abs(o.x - x) + Math.abs(o.y - y) < 3)) spot = { x, y };
  }
  if (siteOn) { for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [0, -2]]) m.tiles[spot.y + dy][spot.x + dx] = 'mountain'; }
  // V1173_HARNESS — a rival's fort on the square (a nest's siege brings only the rider's company since V1173_NEST_SIEGE)
  const o = null;
  const lord = g.greatGame.lords.find((l) => l && !l.isPlayer);
  const siteHere = siteOn ? SITES.SITE_BY_ID.scarp : null;
  if (!g.openSiege({ attackerIsYou: true, lord, level: 2, at: { x: spot.x, y: spot.y }, name: 'the probe fort', site: siteHere })) return { opened: false };
  const bf = g.cut3d.bf, siege = bf.siege, s = siege.s;
  const atk = siege.attacker === 'left' ? bf.left : bf.right;
  const u = atk.find((x) => x && x.men > 0 && !(siege.engines || []).some((e) => e.unit === x)) || atk[0];
  // one order, given once as the player gives it: from in front of the wall's end, round it to behind the wall line
  const endX = (siege.X || 24) + 5;
  u.ax = endX; u.az = s * (SIEGE.WALL_Z - 6); u.vx = u.ax; u.vz = u.az;
  for (const d of (siege.defender === 'left' ? bf.left : bf.right)) { d.order = 'hold'; d.ax = -Math.abs(d.ax); }   // the garrison keeps to the far side
  BF.orderMove(bf, [u], endX, s * (SIEGE.WALL_Z + 6));
  let t = 0, inside = false, slow = [], open = [];
  for (let k = 0; k < 1200 && !bf.resolved; k++) {   // V1225 - 60 s: the round on steep ground is slower
    const x0 = u.ax, z0 = u.az;
    SIEGE.before(bf); BF.advanceTactical(bf, 0.05); SIEGE.tick(bf, 0.05);
    // V1225 - the garrison is KEPT on the far side every step. MEASURED on the steep fort ground: the round is slower (rock and the grade),
    // and a garrison put aside once came across and met the company at z 10.5 - the gate measures the WAY ROUND, not that fight.
    for (const d of (siege.defender === 'left' ? bf.left : bf.right)) { if (d._parkX == null) { d._parkX = d.ax; d._parkZ = d.az; } d.ax = d._parkX; d.az = d._parkZ; d.vx = d.ax; d.vz = d.az; d.order = 'hold'; d.inCombat = false; }
    u.inCombat = false;
    t += 0.05;
    const v = Math.hypot(u.ax - x0, u.az - z0) / 0.05;
    const here = bf.ground.at(u.ax, u.az);
    if (v > 0) (here.rock ? slow : open).push(v);
    if (u._sideIn) { inside = true; break; }
    if (u.order !== 'move') break;
  }
  const mean = (a) => (a.length ? a.reduce((n, v) => n + v, 0) / a.length : 0);
  const out = { opened: true, site: siege.site, X: siege.X, inside, t, rockPace: mean(slow), openPace: mean(open), stuckZ: s * u.az };
  g.closeGreatField(); g.cut = null; g.state = 'march';
  m.objects = m.objects.filter((x) => x !== o);
  return out;
}
{
  const g = boot(11680);
  const sc = rideRound(g, true);
  const g2 = boot(11680);
  const lv = rideRound(g2, false);   // the same company, the same order, on open ground: its open pace is the measure
  if (!sc.opened) fail('2 scarp', 'the nest under the scarp did not open a siege');
  else if (sc.site !== 'scarp') fail('2 scarp', `the siege was laid on ${sc.site}`);
  else if (!sc.inside) fail('2 round', `a company sent round the rock never got inside (z ${sc.stuckZ.toFixed(1)})`);
  else if (!(sc.rockPace > 0) || !(lv.openPace > 0) || !(sc.rockPace < lv.openPace * 0.75)) fail('2 slow', `rock ${sc.rockPace.toFixed(2)} against open ground ${(lv.openPace || 0).toFixed(2)} paces a second`);
  else ok(`2 under the scarp the wall spans ${(sc.X * 2).toFixed(0)} of 48 paces; one order took a company round the rock and inside in ${sc.t.toFixed(1)}s, at ${sc.rockPace.toFixed(2)} paces a second on the rock against ${lv.openPace.toFixed(2)} on open ground`);
  if (!lv.opened) fail('2 open', 'the nest on open ground did not open a siege');
  else if (lv.site !== 'level' && lv.site != null) ok(`2 (the open square read as ${lv.site}; its ends are the ground's too)`);
  else if (lv.inside) fail('2 open', 'on open ground a company walked round a wall that runs the field\'s width');
  else ok('2 on open ground the same ride is held at the wall the whole way');
}

// ---- 2b. the field's general goes round too (V1168_GO_ROUND) ----
// The rider holds a town; the other house's companies come at the wall. Where the site leaves the ends open and
// the going is not deep water, a company of theirs is sent round; on open ground and off a headland, none is.
function generalRound(siteId) {
  const g = boot(11680);
  const m = g.march;
  const lord = g.greatGame.lords.find((l) => l && !l.isPlayer);
  if (!g.openSiege({ attackerIsYou: false, lord, level: 2, at: { x: m.x, y: m.y }, name: 'the probe town', site: SITES.SITE_BY_ID[siteId] })) return { opened: false };
  const bf = g.cut3d.bf, siege = bf.siege;
  const atk = siege.attacker === 'left' ? bf.left : bf.right;
  let sent = 0, inRound = 0, t = 0;
  const seen = new Set();
  for (let k = 0; k < 1800 && !bf.resolved; k++) {
    SIEGE.before(bf); BF.advanceTactical(bf, 0.05); SIEGE.tick(bf, 0.05); t += 0.05;
    for (const u of atk) {
      if (u._goRound && !seen.has(u.i)) { seen.add(u.i); sent++; }
      if (seen.has(u.i) && u._sideIn && siege.ends && Math.abs(u.ax) > siege.X - 1 && !u._countedIn) { u._countedIn = true; inRound++; }
    }
  }
  const out = { opened: true, attacker: siege.attacker, ends: !!siege.ends, sent, inRound, t, said: siege.lines.some((l) => /go round its end/.test(l)) };
  g.closeGreatField(); g.cut = null; g.state = 'march';
  return out;
}
{
  const sc = generalRound('scarp'), lv = generalRound('level'), hd = generalRound('headland');
  if (!sc.opened || !lv.opened || !hd.opened) fail('2b open', `a defended siege did not open (scarp ${sc.opened}, level ${lv.opened}, headland ${hd.opened})`);
  else if (sc.attacker !== 'right') fail('2b side', `the besiegers were the ${sc.attacker} side`);
  else if (!sc.sent) fail('2b scarp', `no company of the besiegers went round the scarp's ends in ${sc.t.toFixed(0)}s`);
  else if (!sc.inRound) fail('2b scarp', `${sc.sent} compan${sc.sent === 1 ? 'y' : 'ies'} went round the scarp and none came in behind the wall's end`);
  else if (!sc.said) fail('2b log', 'the siege log never said a company went round');
  else if (lv.sent) fail('2b level', `on open ground ${lv.sent} compan${lv.sent === 1 ? 'y' : 'ies'} went round a wall that runs the field's width`);
  else if (hd.sent) fail('2b headland', `${hd.sent} compan${hd.sent === 1 ? 'y' : 'ies'} tried the deep water off the headland`);
  else ok(`2b besieging the rider under a scarp, the other side's general sent ${sc.sent} compan${sc.sent === 1 ? 'y' : 'ies'} round the rock and ${sc.inRound} came in behind the wall's end (${sc.t.toFixed(0)}s); on open ground none, off a headland none`);
}

// ---- 3. nests choose their ground ----
{
  let nestSites = 0, nests = 0, randSites = 0, rands = 0;
  for (const seed of [9001, 350311, 11670, 4242]) {
    const g = boot(seed);
    for (const r of regionsOf(g.reach, 'reach').slice(0, 4)) {
      g.regionId = r.id; g.march = null; g.enterMarch(true);
      const m = g.march;
      m.objects = (m.objects || []).filter((o) => o && o.kind !== 'nest');
      m._nestsSeeded = false;
      g.seedNests(m);
      for (const o of m.objects.filter((x) => x && x.kind === 'nest')) { nests++; if (SITES.siteOf(m.tiles, o.x, o.y).id !== 'level') nestSites++; }
      let h = seed;
      for (let k = 0; k < 40; k++) {
        h = (Math.imul(h, 1103515245) + 12345) >>> 0;
        const x = 2 + (h % (m.w - 4)), y = 2 + ((h >>> 12) % (m.h - 4));
        if (moveCost(m, x, y) == null) continue;
        rands++; if (SITES.siteOf(m.tiles, x, y).id !== 'level') randSites++;
      }
    }
  }
  const ns = nestSites / Math.max(1, nests), rs = randSites / Math.max(1, rands);
  if (!(ns >= rs + 0.15)) fail('3 nests', `nests on a site ${(ns * 100).toFixed(0)}% against open squares ${(rs * 100).toFixed(0)}%`);
  else ok(`3 nests stand on defensible ground ${(ns * 100).toFixed(0)}% of the time (${nests} camps), open squares ${(rs * 100).toFixed(0)}%`);
}

// ---- 4. towns stand on defensible ground, and the March keeps its ways ----
{
  let towns = 0, sited = 0, lost = 0, marches = 0;
  for (const seed of [1, 7, 42, 9001, 350311, 11670]) {
    let h = seed >>> 0;
    const rng = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
    for (let d = 1; d <= 4; d++) {
      const m = generateMarch(rng, d, null, null);
      marches++;
      const seen = new Uint8Array(m.w * m.h);
      const q = [[m.entry[0], m.entry[1]]]; seen[m.entry[1] * m.w + m.entry[0]] = 1;
      while (q.length) {
        const [x, y] = q.pop();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || seen[ny * m.w + nx] || moveCost(m, nx, ny) == null) continue;
          seen[ny * m.w + nx] = 1; q.push([nx, ny]);
        }
      }
      for (const o of m.objects) {
        if (o.kind === 'town' || o.kind === 'city') { towns++; if (SITES.siteOf(m.tiles, o.x, o.y).id !== 'level') sited++; }
        if (moveCost(m, o.x, o.y) != null && !seen[o.y * m.w + o.x]) lost++;
      }
    }
  }
  const share = sited / Math.max(1, towns);
  if (!(share >= 0.65)) fail('4 towns', `only ${(share * 100).toFixed(0)}% of ${towns} towns stand on a site`);
  else if (lost) fail('4 ways', `${lost} object(s) on passable ground cut off from the entry`);
  else ok(`4 ${(share * 100).toFixed(0)}% of ${towns} towns on ${marches} fresh Marches stand on defensible ground, and none is cut off`);
}

// ---- 5. a town's siege on its own site; the ground stands with the guard ----
{
  const g = boot(9001);
  const m = g.march;
  const site = (m.objects || []).find((o) => o && (o.kind === 'town' || o.kind === 'city'));
  if (!site) fail('5 town', 'no town on the first March');
  else {
    site.liege = 'you'; site.wallStage = 2;
    const want = SITES.siteOf(m.tiles, site.x, site.y);
    const lord = g.greatGame.lords.find((l) => l && !l.isPlayer);
    g.openSiege({ attackerIsYou: false, lord, level: 2, at: { x: site.x, y: site.y }, name: site.name, town: site, circuit: 0 });
    const got = g.cut3d && g.cut3d.bf && g.cut3d.bf.siege && g.cut3d.bf.siege;
    if (!got) fail('5 siege', 'no siege');
    else if ((got.site || 'level') !== want.id) fail('5 site', `the siege was laid on ${got.site}, the town stands ${want.id}`);
    else ok(`5 ${site.name}'s siege is laid on its own ground (${want.name})`);
    if (g.cut3d) g.closeGreatField(); g.cut = null; g.state = 'march';
    const host = { id: 'h1168', kind: 'rival_army', owner: lord.id, ownerName: lord.name, x: site.x + 1, y: site.y, strength: 1, gone: false };
    g.hostAtEmptyTown(host);
    const said = g.log.slice(-3).map((l) => (l && l.text) || String(l)).join(' | ');
    if (!/with the ground/.test(said)) fail('5 guard', said);
    else ok('5 a host at an empty town meets the guard with the ground');
  }
}

if (problems.length) {
  console.log(`v11.68 harness: ${problems.length} problem(s)`);
  process.exit(1);
}
console.log('v11.68 harness: the ground holds the wall, the camps and the towns choose it, and round it is slow');
