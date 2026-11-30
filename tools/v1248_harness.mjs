// tools/v1248_harness.mjs - V1248 (12.48, Gemini 4 Neon). Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1248_harness.mjs
// 1. V1248_PLANE_CONTOURS: one deterministic height function per plane, map <-> Total War field crest agreement,
//    revisit determinism, flat-law planes draw zero contours.
// 2. V1248_PLANE_CONTOURS live rendering: paintMarch (fog-of-war respected) & paintPlane (hilly vs flat-law).
// 3. V1248_WARDEN_POSTS Douglas's 4 rulings on a real Game: shallow quick set-to, deep 180s mini-siege,
//    ride-down free pass, toll & garrison scaling with posting house's real power.
// 4. V1248_WARDEN_POSTS three garrison archetypes: Great Game house men, open-road outlaws, nest-held beasts.
// 5. V1248_WARDEN_POSTS aftermath: idempotent house toll/favour hit, Renown 'post' deed, Portitorum Terror cognomen, repulse holds.
// 6. V1248_WARDEN_POSTS seasonal repost + player-held town suppression + serializeMarchBook/restoreMarchBook round-trip.
// 7. Knobs OFF (setPlaneContours(false), setWardenPosts(false)) restore exact 12.47 behavior.
import { installDom } from './domstub.mjs';
installDom();

const CONTOURS = await import('../live/src/contours.js');
const GEODESY = await import('../live/src/geodesy.js');
const BG = await import('../live/src/battleground.js');
const SLOPES = await import('../live/src/slopes.js');
const WARDENPOSTS = await import('../live/src/wardenposts.js');
const RENOWN = await import('../live/src/renown.js');
const CNG = await import('../live/src/cognomen.js');
const { guardianAccount, guardianRiderFrom } = await import('../live/src/regard.js');
const { serializeMarchBook, restoreMarchBook } = await import('../live/src/journey.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { Game } = await import('../live/src/game.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1248 harness');

function countingCtx() {
  const c = { moves: 0, lines: 0 };
  return new Proxy({ c }, {
    get(t, k) {
      if (k === 'c') return t.c;
      if (k === 'moveTo') return () => { t.c.moves++; };
      if (k === 'lineTo') return () => { t.c.lines++; };
      if (['fillStyle', 'strokeStyle', 'lineWidth', 'globalAlpha', 'font', 'textAlign', 'textBaseline'].includes(k)) return undefined;
      return () => {};
    },
    set() { return true; },
  });
}

// 1. V1248_PLANE_CONTOURS: selfCheck, map <-> battlefield crest agreement, revisit determinism, flat-law planes
{
  const sc = CONTOURS.selfCheck();
  // Flat-law planes draw 0 lines and return constant 0.5
  const flatWorld = () => ({ tiles: Array.from({ length: 88 }, () => new Array(128).fill(0)) });
  const flatBad = [];
  for (const pid of CONTOURS.FLAT_PLANES) {
    const pDef = PLANES.find((p) => p.id === pid) || { id: pid, arcana: 'aether' };
    if (CONTOURS.heightOfPlane(pid, 12, 34, { runSeed: 1248, arcana: pDef.arcana }) !== 0.5) flatBad.push(pid + ':h');
    if (CONTOURS.linesForPlane(flatWorld(), pDef, 1248).length !== 0) flatBad.push(pid + ':lines');
  }
  // Two visits to 'fire' and 'frost' draw identical lines
  const f1 = CONTOURS.linesForPlane(flatWorld(), { id: 'fire', arcana: 'ember' }, 1248);
  const f2 = CONTOURS.linesForPlane(flatWorld(), { id: 'fire', arcana: 'ember' }, 1248);
  const r1 = CONTOURS.linesForPlane(flatWorld(), { id: 'frost', arcana: 'rime' }, 1248);
  const r2 = CONTOURS.linesForPlane(flatWorld(), { id: 'frost', arcana: 'rime' }, 1248);
  const detOk = f1.length >= 4 && JSON.stringify(f1) === JSON.stringify(f2) && r1.length >= 4 && JSON.stringify(r1) === JSON.stringify(r2);

  // Plane map heightOfPlane <-> planeGround battlefield crest agreement (on open floor around 64,44)
  const wOpen = flatWorld();
  const pg = BG.planeGround(wOpen, 64, 44, 1248, { runSeed: 1248, planeId: 'fire', arcana: 'ember' });
  const xs = [], ys = [];
  for (let dz = -18; dz <= 18; dz += 3) for (let dx = -18; dx <= 18; dx += 3) {
    xs.push(CONTOURS.heightOfPlane('fire', 64 + dx, 44 + dz, { runSeed: 1248, arcana: 'ember' }));
    ys.push(pg.at(dx, dz).h);
  }
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let num = 0, vx = 0, vy = 0;
  for (let i = 0; i < xs.length; i++) { num += (xs[i] - mx) * (ys[i] - my); vx += (xs[i] - mx) ** 2; vy += (ys[i] - my) ** 2; }
  const corr = num / Math.sqrt(Math.max(1e-12, vx * vy));

  // March map geodesy <-> reachGround geodesy exact height agreement at the battle square
  const geo = GEODESY.geoFor(1248, 'fire', 'ember', 0, 0);
  const march = {
    w: 78, h: 46, depth: 2, planeId: 'fire',
    geo: GEODESY.storedOf(geo),
    tiles: Array.from({ length: 46 }, () => new Array(78).fill('plains')),
    seen: Array.from({ length: 46 }, () => new Array(78).fill(true)),
  };
  const mLines = CONTOURS.linesForMarch(march, 1248);
  const rg = BG.reachGround(march, 30, 22, 1248);
  const mapH = Math.max(0.22, GEODESY.heightAt(geo, 30, 22));
  const fieldH = rg.at(0, 0).h;
  const marchAgree = Math.abs(mapH - fieldH) < 1e-6 && mLines.length >= 4;

  // SLOPES.heightOf reads the plane battleground's relief cleanly
  const bfStub = { g: { relief: 1.5 }, ground: pg };
  const sH0 = SLOPES.heightOf(bfStub, 0, 0), sH1 = SLOPES.heightOf(bfStub, 12, -9);

  if (!sc.length && !flatBad.length && detOk && corr > 0.99 && marchAgree && Number.isFinite(sH0) && Number.isFinite(sH1)) {
    ok(`1 V1248_PLANE_CONTOURS: selfCheck clean; 5 flat-law planes=0 lines; fire/frost revisit byte-exact (${f1.length}/${r1.length} bands); plane map<->field corr=${corr.toFixed(4)}; March<->field diff=${Math.abs(mapH - fieldH).toFixed(6)}`);
  } else {
    fail('1 contours', JSON.stringify({ sc, flatBad, detOk, corr, marchAgree, mapH, fieldH }));
  }
}

// 2. paintMarch fog-of-war & paintPlane rendering strokes
{
  const geo = GEODESY.geoFor(1248, 'frost', 'rime', 0, 0);
  const mAllSeen = {
    w: 78, h: 46, depth: 2, planeId: 'frost', geo: GEODESY.storedOf(geo),
    tiles: Array.from({ length: 46 }, () => new Array(78).fill('plains')),
    seen: Array.from({ length: 46 }, () => new Array(78).fill(true)),
  };
  const mHidden = Object.assign({}, mAllSeen, {
    _contours: null,
    seen: Array.from({ length: 46 }, () => new Array(78).fill(false)),
  });
  const cSeen = countingCtx(), cHid = countingCtx();
  const nSeen = CONTOURS.paintMarch(cSeen, mAllSeen, 0, 0, 14, 1248);
  const nHid = CONTOURS.paintMarch(cHid, mHidden, 0, 0, 14, 1248);

  const wOpen = { tiles: Array.from({ length: 88 }, () => new Array(128).fill(0)) };
  const cFire = countingCtx(), cBur = countingCtx();
  const nFire = CONTOURS.paintPlane(cFire, wOpen, { id: 'fire', arcana: 'ember' }, 1248, 0, 0, 24, { sx: 0, sy: 0, ex: 60, ey: 40 });
  const nBur = CONTOURS.paintPlane(cBur, { tiles: wOpen.tiles }, { id: 'bureau', arcana: 'aether' }, 1248, 0, 0, 24, { sx: 0, sy: 0, ex: 60, ey: 40 });
  if (nSeen > 50 && cSeen.c.lines === nSeen && nHid === 0 && cHid.c.lines === 0 && nFire > 50 && nBur === 0) {
    ok(`2 paintMarch & paintPlane: March seen=${nSeen} segs, hidden=0 (fog respected); fire plane=${nFire} segs, flat-law bureau=0`);
  } else {
    fail('2 paint', JSON.stringify({ nSeen, cSeen: cSeen.c, nHid, nFire, nBur }));
  }
}

// 3. V1248_WARDEN_POSTS: selfCheck + Douglas's 4 rulings on a real Game
const mkGame = (seed = 1248) => {
  const dom = globalThis.__riderDom; dom.resetListeners();
  const g = new Game(dom.canvas); g.loop = () => {}; g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0; while (g.state === 'booting' && k++ < 400) g.tickBoot();
  g.cutscene = null; g.heraldOffice = null;
  if (g.ascent && (g.ascent.power | 0) < 30) g.ascent.power = 30;
  if (g.greatGame && g.greatGame.syncPlayer) g.greatGame.syncPlayer(g.ascent);
  for (const rg of regionsOf(g.reach, 'reach')) { g.regionId = rg.id; g.march = null; g.enterMarch(true); if (g.march) break; }
  g.state = 'march';
  if (g.player) g.player.hp = g.player.hpMax;
  return g;
};
{
  const sc = WARDENPOSTS.selfCheck();
  const g = mkGame();
  const lords = (g.greatGame && g.greatGame.lords) || [];
  const lord = lords.find((l) => l && !l.isPlayer && l.faction);
  // Build deterministic town + guardian on g.march
  const town = { kind: 'city', name: 'Varr Crossing', x: 18, y: 18, faction: lord.faction, regard: 0 };
  const guardShallow = { kind: 'guardian', x: 20, y: 18, toll: 5, threshold: 4 };
  g.march.objects = [town, guardShallow];
  g.march.depth = 1;
  g.march.x = 20; g.march.y = 18;
  g.mount = Object.assign({}, MOUNTS[0], { momMax: 2 });
  g.player.spellPow = 10; // strong enough to clear quick set-to
  g.fightGuardian();
  const shallowQuickOk = g.state === 'march' && guardShallow.gone === true && guardShallow.repostSeason != null;

  // Deep March (depth = 3): toll & garrison scale monotonically with lord.power
  const guardDeep = { kind: 'guardian', x: 20, y: 18, toll: 5, threshold: 4 };
  g.march.objects = [town, guardDeep];
  g.march.depth = 3;
  lord.power = 10;
  const pLow = g.guardianPostNow(g.march, guardDeep);
  lord.power = 90;
  const pHigh = g.guardianPostNow(g.march, guardDeep);
  const scaleOk = pHigh.toll > pLow.toll && pHigh.garrisonMen > pLow.garrisonMen;

  // Hover/look guardianAccount reads the exact same scaled toll & mini-siege wording
  const acct = guardianAccount(g.march, guardDeep, guardianRiderFrom({ momMax: 2 }, 1, 2), { post: pHigh });
  const hoverOk = acct.toll === pHigh.toll && acct.detail.includes('mini-siege') && acct.detail.includes(String(pHigh.garrisonMen));

  // Ride-down stays a free pass even on deep March
  const guardRide = { kind: 'guardian', x: 22, y: 18, toll: 5, threshold: 4 };
  g.march.objects.push(guardRide);
  g.mount = Object.assign({}, MOUNTS[0], { momMax: 6 });
  g.resolveGuardian(guardRide);
  const rideFreeOk = g.state === 'march' && guardRide.gone === true;

  // Deep March F storms a real 180s mini-fort siege
  g.march.x = 20; g.march.y = 18;
  g.mount = Object.assign({}, MOUNTS[0], { momMax: 5 });
  g.fightGuardian();
  const bf = g.cut3d && g.cut3d.bf;
  const defMen = bf ? (bf.right || []).reduce((s, u) => s + ((u && u.men0) | 0), 0) : 0;
  const siegeOpened = g.state === 'combat-view' && bf && bf.siege && bf.siege.limit === WARDENPOSTS.POST_LIMIT
    && WARDENPOSTS.POST_KINDS.includes(bf.siege.kind && bf.siege.kind.id)
    && bf.siege.openingShock > 1 && Math.abs(defMen - pHigh.garrisonMen) <= 4;

  if (!sc.length && shallowQuickOk && scaleOk && hoverOk && rideFreeOk && siegeOpened) {
    ok(`3 V1248_WARDEN_POSTS 4 rulings: shallow=quick set-to; deep(d=3) toll ${pLow.toll}->${pHigh.toll}, garrison ${pLow.garrisonMen}->${pHigh.garrisonMen}; ride-down=free pass; F opens ${bf.siege.limit}s ${bf.siege.kind.id} mini-siege (shock x${bf.siege.openingShock.toFixed(2)}, ${defMen} defenders)`);
  } else {
    fail('3 warden rulings', JSON.stringify({ sc, shallowQuickOk, scaleOk, hoverOk, rideFreeOk, siegeOpened, defMen, wantMen: pHigh.garrisonMen, state: g.state }));
  }
}

// 4. Three garrison archetypes: house, open-road outlaws, nest beasts (true monster bodies)
{
  const g = mkGame();
  const lords = (g.greatGame && g.greatGame.lords) || [];
  const lord = lords.find((l) => l && !l.isPlayer && l.faction);
  g.march.depth = 3;

  // Open-road outlaws
  const gOpen = { kind: 'guardian', x: 50, y: 30, toll: 4, threshold: 3 };
  g.march.objects = [gOpen];
  const pOpen = g.guardianPostNow(g.march, gOpen);

  // Nest-held beast garrison
  const gNest = { kind: 'guardian', x: 14, y: 14, toll: 4, threshold: 3 };
  const nest = { kind: 'nest', x: 12, y: 14, nest: { id: 'n-ogre', species: 'ogres', strength: 45, name: 'Crag Den' } };
  g.march.objects = [nest, gNest];
  const pNest = g.guardianPostNow(g.march, gNest);
  g.march.x = 14; g.march.y = 14;
  g.fightGuardian();
  const bf = g.cut3d && g.cut3d.bf;
  const beastUnits = bf ? (bf.right || []).filter((u) => u && (u.species === 'ogres' || (u.fig && u.fig.species === 'ogres'))) : [];

  // House garrison
  const gHouse = { kind: 'guardian', x: 16, y: 16, toll: 4, threshold: 3 };
  const town = { kind: 'city', name: 'Oakhaven', x: 15, y: 16, faction: lord.faction };
  g.march.objects = [town, gHouse];
  const pHouse = g.guardianPostNow(g.march, gHouse);

  if (pOpen.holder === 'outlaws' && pHouse.holder === 'house' && pNest.holder === 'nest' && pNest.species === 'ogres' && beastUnits.length > 0) {
    ok(`4 three archetypes: house (${pHouse.garrisonMen} men of ${pHouse.holderName}), outlaws (${pOpen.garrisonMen}), nest beasts (${pNest.garrisonMen} ${pNest.species}, ${beastUnits.length} monster wing(s) stamped on field)`);
  } else {
    fail('4 archetypes', JSON.stringify({ open: pOpen.holder, house: pHouse.holder, nest: pNest.holder, sp: pNest.species, beastUnits: beastUnits.length }));
  }
}

// 5. Aftermath: taken vs held, idempotent ledger hit, Renown deed, Portitorum Terror cognomen
{
  const g = mkGame();
  const lords = (g.greatGame && g.greatGame.lords) || [];
  const lord = lords.find((l) => l && !l.isPlayer && l.faction);
  lord.power = 40; lord.favour = 3;
  const town = { kind: 'city', name: 'Tollbridge', x: 18, y: 18, faction: lord.faction, regard: 0 };
  const guard = { kind: 'guardian', x: 20, y: 18, toll: 5, threshold: 4 };
  g.march.depth = 3; g.march.objects = [town, guard];
  g.march.x = 20; g.march.y = 18;
  g.fightGuardian();
  // Simulate held (repulsed) first on a separate guard
  const heldGuard = { kind: 'guardian', x: 21, y: 18, toll: 5, threshold: 4 };
  const hp0 = g.player.hp;
  g.wardenSiegeAftermath({ warden: heldGuard, wardenPost: g.cut.siege.wardenPost, name: 'test post' }, { siege: { result: 'held' } });
  const heldOk = !heldGuard.gone && g.player.hp < hp0;

  // Now win the real toll-post siege
  const p0 = lord.power, f0 = lord.favour;
  g.cut3d.bf.siege.result = 'taken';
  g.siegeAftermath(g.cut.siege, g.cut3d.bf);
  const p1 = lord.power, f1 = lord.favour;
  // Calling bookWardenFall a second time must be a no-op (idempotent)
  const again = g.bookWardenFall(guard, g.cut.siege.wardenPost);
  const idempOk = again && again.booked === false && lord.power === p1 && lord.favour === f1;

  // Renown deed & Portitorum Terror cognomen after 3 posts
  const postDeed = RENOWN.deedOf('post', {});
  const holder = {};
  CNG.creditKills(holder, 'post', 2, () => 0.01);
  const before3 = (holder.cognomen && holder.cognomen.names || []).length;
  const got3 = CNG.creditKills(holder, 'post', 1, () => 0.01);
  const cngOk = CNG.tallyOf('post') === 3 && before3 === 0 && got3.length === 1 && got3[0].latin === 'Portitorum Terror';

  if (heldOk && guard.gone && p1 < p0 && f1 === f0 - WARDENPOSTS.WRIT_FAVOUR_LOSS && idempOk && postDeed === RENOWN.POST_FLAT && cngOk) {
    ok(`5 aftermath: held hurts & stays shut; taken clears, books once (power ${p0}->${p1}, favour ${f0}->${f1}), Renown deed=${postDeed}, cognomen="${got3[0].latin}" (${got3[0].english})`);
  } else {
    fail('5 aftermath', JSON.stringify({ heldOk, gone: guard.gone, p0, p1, f0, f1, idempOk, postDeed, cngOk, got3 }));
  }
}

// 6. Seasonal repost + held-town suppression + save/load round-trip
{
  const g = mkGame();
  const lords = (g.greatGame && g.greatGame.lords) || [];
  const lord = lords.find((l) => l && !l.isPlayer && l.faction);
  const town = { kind: 'city', name: 'Redford', x: 18, y: 18, faction: lord.faction };
  const guard = { kind: 'guardian', x: 20, y: 18, toll: 5, threshold: 4 };
  g.march.depth = 3; g.march.objects = [town, guard];
  g._season = 4;
  const post = g.guardianPostNow(g.march, guard);
  g.bookWardenFall(guard, post);
  const dueAt = guard.repostSeason;

  // Save/load round-trip preserves gone + repostSeason + postHolder + postLordId
  const packed = JSON.parse(JSON.stringify(serializeMarchBook({ k1: g.march })));
  const restored = restoreMarchBook(packed, null, [lord.faction]);
  const rg = restored.k1.objects.find((o) => o.kind === 'guardian');
  const saveOk = rg && rg.gone === true && rg.repostSeason === dueAt && rg.postHolder === 'house' && rg.postLordId === lord.id;

  // Advance season before dueAt -> still gone; at dueAt -> reposts!
  g._season = dueAt - 1;
  const evEarly = g.wardenRepostSeason();
  g._season = dueAt;
  const evDue = g.wardenRepostSeason();
  const repostOk = evEarly.length === 0 && evDue.length === 1 && guard.gone === false;

  // Clear again, then player holds nearest town -> NEVER reposts!
  g.bookWardenFall(guard, post);
  town.liege = 'you';
  g._season = (guard.repostSeason | 0) + 2;
  const evHeld = g.wardenRepostSeason();
  const heldSuppressOk = evHeld.length === 0 && guard.gone === true;

  if (saveOk && repostOk && heldSuppressOk) {
    ok(`6 repost & save: gone/repostSeason (${dueAt}) survive March save; reposts at season ${dueAt} while writ runs; suppressed when player holds nearest town`);
  } else {
    fail('6 repost & save', JSON.stringify({ saveOk, repostOk, heldSuppressOk, dueAt, rg }));
  }
}

// 7. Reversible knobs OFF restore exact 12.47 behavior
{
  CONTOURS.setPlaneContours(false);
  WARDENPOSTS.setWardenPosts(false);
  try {
    const wOpen = { tiles: Array.from({ length: 88 }, () => new Array(128).fill(0)) };
    const noPlaneLines = CONTOURS.linesForPlane(wOpen, { id: 'fire', arcana: 'ember' }, 1248).length === 0;
    const pgOff = BG.planeGround(wOpen, 64, 44, 1248, { runSeed: 1248, planeId: 'fire', arcana: 'ember' });
    const noGeo = !pgOff.geo && !pgOff.planeId;
    const g = mkGame();
    const lords = (g.greatGame && g.greatGame.lords) || [];
    const lord = lords.find((l) => l && !l.isPlayer && l.faction);
    lord.power = 90;
    const guard = { kind: 'guardian', x: 20, y: 18, toll: 5, threshold: 4 };
    g.march.depth = 3;
    g.march.objects = [{ kind: 'city', name: 'Oldford', x: 18, y: 18, faction: lord.faction }, guard];
    g.march.x = 20; g.march.y = 18;
    g.mount = Object.assign({}, MOUNTS[0], { momMax: 2 });
    g.player.spellPow = 10;
    const postNull = g.guardianPostNow(g.march, guard) === null;
    g.fightGuardian();
    const quickEvenDeep = g.state === 'march' && guard.gone === true && guard.repostSeason == null;
    if (noPlaneLines && noGeo && postNull && quickEvenDeep) {
      ok('7 knobs OFF (setPlaneContours(false), setWardenPosts(false)): exact 12.47 behavior restored');
    } else {
      fail('7 knobs OFF', JSON.stringify({ noPlaneLines, noGeo, postNull, quickEvenDeep }));
    }
  } finally {
    CONTOURS.setPlaneContours(true);
    WARDENPOSTS.setWardenPosts(true);
  }
}

console.log(bad ? `v1248 harness FAILED ${bad} (ok ${okN})` : `v1248 harness OK ${okN}`);
process.exit(bad ? 1 : 0);
