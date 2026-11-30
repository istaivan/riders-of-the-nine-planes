// ============================================================================
// v11.72 harness — The Hosts Ride (Claude, 2026-10-22).
//
//   0. screens VERSION is 11.72 or later;
//   1. hosts.js's self-check (tiers, jealousy, red / orange / green, the coalition);
//   2. what the March sends: red tiers grow with the houses' jealousy, green with rank, ground and threat;
//   3. meeting: a war-band is the road clash; a host is the field, and winning it pays as the clash paid;
//   4. a house's host broken on the field costs the house power;
//   5. a large friend rides with you into your next field;
//   6. the early crown: the houses that did not back you combine, and their host comes onto the March.
//
//   node --import ./tools/register_hooks.mjs tools/v1172_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { VERSION } = await import('../live/src/screens.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');
const HOSTS = await import('../live/src/hosts.js');
const { beginReign } = await import('../live/src/coronation.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('v11.72 harness');
const [vMaj, vMin] = String(VERSION).split('.').map((s) => parseInt(s, 10));
if (!(vMaj > 11 || (vMaj === 11 && vMin >= 72))) fail('0 version', `screens VERSION is ${VERSION}`);
else ok('0 screens VERSION ' + VERSION);
{ const p = HOSTS.selfCheck(); if (p.length) fail('1 self', p.join('; ')); else ok('1 hosts.js self-check: five tiers, jealousy, red / orange / green, the coalition'); }

function boot(seed, parcels = 2) {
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
  const planes = PLANES.filter((p) => p && p.id).slice(0, 8);
  for (let i = 0; i < parcels; i++) claimParcel(g.ascent, planes[i % planes.length], i, null);
  g.greatGame.seatPlayer(g.ascent);
  try { g.greatGame.syncPlayer(g.ascent); } catch (_) { /* read again */ }
  if (!g.ascent.houseName && g.greatGame.playerLord) g.ascent.houseName = g.greatGame.playerLord.name;
  g.noteRung();
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'march';
  return g;
}
const rivals = (g) => g.greatGame.lords.filter((l) => l && !l.isPlayer && !l.ruined);
const logText = (g) => (g.log || []).map((l) => String((l && l.text) || l)).join('\n');
const tierIx = (id) => HOSTS.TIERS.findIndex((t) => t.id === id);

/** Spawn the March's armies over `days` days, clearing between, and gather what came. */
function sample(g, days) {
  const m = g.march, got = [];
  for (let d = 0; d < days; d++) {
    m.day = (m.day | 0) + 1;
    g.caravans = [];
    g.spawnMarchArmies();
    for (const c of g.caravans) if (c && c.men) got.push({ kind: c.kind, tier: c.tier, men: c.men });
  }
  return got;
}

// ---- 2. what the March sends ----
{
  const calm = boot(11730, 1);
  calm.ascent.rung = 0;
  for (const l of rivals(calm)) { l.favour = 4; l.blamesPlayer = false; l.power = Math.max(l.power | 0, 120); }
  const sore = boot(11730, 6);
  sore.ascent.rung = 4;
  for (const l of rivals(sore)) { l.favour = -10; l.blamesPlayer = true; l.power = Math.max(l.power | 0, 120); }
  const a = sample(calm, 160), b = sample(sore, 160);
  const red = (xs) => xs.filter((x) => x.kind === 'rival_army');
  const big = (xs) => xs.filter((x) => tierIx(x.tier) >= 2).length / Math.max(1, xs.length);
  const green = (xs) => xs.filter((x) => x.kind === 'friendly_army');
  const meanMen = (xs) => xs.reduce((n, x) => n + x.men, 0) / Math.max(1, xs.length);
  const ra = red(a), rb = red(b), ga = green(a), gb = green(b);
  const orange = b.filter((x) => x.kind === 'bandit' || x.kind === 'planar_warp');
  if (!ra.length || !rb.length) fail('2 red', `red hosts sent: calm ${ra.length}, sore ${rb.length}`);
  else if (!(big(rb) > big(ra) + 0.15)) fail('2 jealousy', `host-or-larger share: calm ${(big(ra) * 100).toFixed(0)}%, sore ${(big(rb) * 100).toFixed(0)}%`);
  else if (ga.length && gb.length && !(meanMen(gb) > meanMen(ga))) fail('2 green', `friends: rank 0 ${meanMen(ga).toFixed(0)} men, rank 4 with ground and resentment ${meanMen(gb).toFixed(0)}`);
  else if (orange.some((x) => x.tier === 'great')) fail('2 orange', 'outlaws or a vanguard came as a great host');
  else ok(`2 over 160 days: houses at peace sent ${ra.length} hosts, ${(big(ra) * 100).toFixed(0)}% host-sized or larger; resentful houses ${rb.length}, ${(big(rb) * 100).toFixed(0)}% (largest ${Math.max(...rb.map((x) => x.men)).toLocaleString()}); friends came ${meanMen(ga).toFixed(0)} men strong at rank 0, ${meanMen(gb).toFixed(0)} at rank 4 under threat`);
}

// ---- 3 + 4. meeting ----
{
  const g = boot(11731, 2);
  const m = g.march;
  const at = (dx) => ({ x: m.x + dx, y: m.y });
  const small = Object.assign({ id: 'b-small', kind: 'bandit', owner: 'bandit', ownerName: 'Wild Outlaws', march: g.marchKeyNow(), strength: 8, men: 120, tier: 'warband', days: m.day | 0 }, at(1));
  g.caravans = [small];
  g.meetBanditArmy(small);
  const clashStayed = g.state === 'march' && !g.cut;
  const big = Object.assign({ id: 'b-big', kind: 'bandit', owner: 'bandit', ownerName: 'Wild Outlaws', march: g.marchKeyNow(), strength: 40, men: 1500, tier: 'host', days: m.day | 0 }, at(1));
  g.caravans = [big];
  const coin0 = g.coin | 0;
  g.meetBanditArmy(big);
  const field = g.state === 'combat-view' && g.cut && g.cut.mapHost && g.cut.mapHost.men === 1500;
  const menB = field && g.cut3d ? g.cut3d.bf.right.reduce((n, u) => n + (u.men0 | 0), 0) : 0;
  if (field) { g.cut3d.bf.resolved = 'victory'; try { g.combatLeave(); } catch (_) { /* left */ } }
  const paid = (g.coin | 0) > coin0;
  // a house's host
  const lord = rivals(g).sort((p, q) => (q.power | 0) - (p.power | 0))[0];
  const p0 = lord.power | 0;
  const host = Object.assign({ id: 'r-big', kind: 'rival_army', owner: lord.id, ownerName: lord.name, march: g.marchKeyNow(), strength: 40, men: 2500, tier: 'host', days: m.day | 0 }, at(1));
  g.caravans = [host]; g.state = 'march'; g.cut = null;
  g.meetRivalArmy(host);
  const rfield = g.state === 'combat-view' && g.cut && g.cut.mapHost;
  if (rfield) { g.cut3d.bf.resolved = 'victory'; try { g.combatLeave(); } catch (_) { /* left */ } }
  if (!clashStayed) fail('3 clash', `a war-band of 120 opened ${g.state}`);
  else if (!field) fail('3 field', 'a host of 1,500 outlaws did not open the field');
  else if (!(menB >= 1050 && menB <= 1500)) fail('3 men', `the field put ${menB} outlaws against you for a host of 1,500`);   // V1172_HARNESS_FIX — the levy turns out by the ground (V1165)
  else if (!paid) fail('3 pay', 'winning the field paid nothing');
  else if (!rfield) fail('4 field', 'a house host of 2,500 did not open the field');
  else if (!((lord.power | 0) < p0)) fail('4 power', `${lord.name} kept its power (${p0} -> ${lord.power})`);
  else ok(`3 a war-band of 120 is the road clash; a host of 1,500 opens the field (${menB.toLocaleString()} men on it, its levy turned out by the ground) and pays when won (¤${(g.coin | 0) - coin0}); 4 ${lord.name}'s host of 2,500 broken costs it ${p0 - (lord.power | 0)} power`);
}

// ---- 5. a large friend rides with you ----
{
  const g = boot(11732, 2);
  const m = g.march;
  const friend = { id: 'f-big', kind: 'friendly_army', owner: 'friend', ownerName: 'House Allyn', march: g.marchKeyNow(), x: m.x + 1, y: m.y, strength: 8, men: 900, tier: 'raid', days: m.day | 0 };
  g.caravans = [friend];
  const muster0 = (g.muster || []).length;
  g.meetFriendlyArmy(friend);
  const rally = g._rally && g._rally.men === 900;
  const foe = { id: 'b2', kind: 'bandit', owner: 'bandit', ownerName: 'Wild Outlaws', march: g.marchKeyNow(), x: m.x + 1, y: m.y, strength: 30, men: 1200, tier: 'host', days: m.day | 0 };
  g.caravans = [foe]; g.state = 'march';
  g.meetBanditArmy(foe);
  const withMe = g.cut3d && g.cut3d.bf && g.cut3d.bf.left.some((u) => (u.men0 | 0) === 900);
  if (!rally) fail('5 rally', 'a friend of 900 did not rally to you');
  else if (!withMe) fail('5 field', 'the rallied 900 were not on your side of the next field');
  else ok(`5 a friend of 900 met on the March (+${(g.muster || []).length - muster0} recruits) rides with you: the next field puts their 900 beside your house`);
}

// ---- 6. the early crown ----
{
  const g = boot(11733, 2);
  for (const l of rivals(g)) { l.favour = 0; l.power = Math.max(l.power | 0, 60); }
  g._season = 10;
  g.ascent.power = 70;
  g.crownRider({ how: 'pressed by the rider', says: 'x', by: 'the harness', margin: 1 });
  g.cut = null; g.coronation = null; g.state = 'march';
  beginReign(g.ascent, g.turns | 0); g.noteRung();
  const co = g._coalition;
  g._season = co ? co.due : 11;
  const host = g.coalitionSeason();
  g.caravans = [];
  g.spawnMarchArmies();
  const army = (g.caravans || []).find((c) => c && c.coalition);
  if (!co) fail('6 schedule', 'the crowning scheduled no coalition');
  else if (co.due - 10 !== 1) fail('6 due', `a landless-ish Emperor (2 parcels) meets the coalition ${co.due - 10} season(s) later`);
  else if (!host || !(host.men >= 1000)) fail('6 host', `the coalition mustered ${host ? host.men : 0} men`);
  else if (!army) fail('6 march', 'the coalition never took the March');
  else {
    army.x = g.march.x + 1; army.y = g.march.y; g.state = 'march';
    g.meetRivalArmy(army);
    const onField = g.state === 'combat-view' && g.cut && g.cut.mapHost && g.cut.mapHost.coalition;
    if (!onField) fail('6 field', 'meeting the coalition did not open the field');
    else ok(`6 crowned with two parcels: ${co.members.length} houses combine; next season ${host.name} brings ${HOSTS.TIER_BY_ID[host.tier].name} of ${host.men.toLocaleString()} men onto the March, and meeting it is the field`);
  }
}

console.log(problems.length ? `v11.72 harness: ${problems.length} problem(s)` : 'v11.72 harness: the hosts ride at their size, the jealous send more, friends rally, and an early crown is a gamble');
process.exit(problems.length ? 1 : 0);
