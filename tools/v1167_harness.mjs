// tools/v1167_harness.mjs
// ============================================================================
// v11.67 — the audit, measured (Claude, 2026-10-22). Each fixture drives the
// real key in the state the player is in, and asserts what changed.
//
//   1. T at an open-Seat bulletin, on a board where the rider is not the
//      strongest: the chip says a hearing, the claim is heard, and the
//      coronation stands the houses that did not combine with the emperor and
//      keeps the coalition against him (with a pretender, and without one).
//      With the rider far the strongest, the uncontested roll paints nobody
//      against.
//   2. A plea: riding on leaves it standing; its host meeting the walls lapses
//      it; a Y after that does nothing; the next host gets its own plea; a live
//      plea answered Y opens the siege and the ring's arrival is drawn; a Y in
//      a town is not taken; a new run carries no plea.
//   3. The ring sets the rider down on the map, on ground, east of the dark.
//   4. On a real board after ten seasons, the levy shows every step of its gear.
//   5. A far plea lapses at the turn of the rider's day, and the guard answers.
//
//   node --import ./tools/register_hooks.mjs tools/v1167_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { VERSION } = await import('../live/src/screens.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');
const { moveCost } = await import('../live/src/overworld.js');
const UNITS = await import('../live/src/unittypes.js');
const PORTALS = await import('../live/src/portals.js');
const { hashKey } = await import('../live/src/wonders.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('v11.67 harness');
const [vMaj, vMin] = String(VERSION).split('.').map((s) => parseInt(s, 10));
if (!(vMaj > 11 || (vMaj === 11 && vMin >= 67))) fail('0 version', `screens VERSION is ${VERSION}`);
else ok('0 screens VERSION ' + VERSION);   // V1167_AUDIT — a numeric pin, never a string compare

function boot(seed, ticks) {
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
  g.movesMade = 600;   // past the press grace, set after the boot (_bootReset zeroes it)
  claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
  g.greatGame.seatPlayer(g.ascent);
  if (ticks) { g.state = 'play'; for (let t = 0; t < ticks; t++) g.tickBackgroundGreatGame(); }
  return g;
}
function onMarchWithTown(g, skip) {
  for (const r of regionsOf(g.reach, 'reach')) {
    if (skip && skip.has(r.id)) continue;
    g.regionId = r.id; g.march = null; g.enterMarch(true);
    const towns = g.march.objects.filter((o) => (o.kind === 'city' || o.kind === 'town') && !o.gone);
    if (towns.length) { g.state = 'march'; return { region: r.id, towns }; }
  }
  return null;
}

// ---- 1. the T chip, the hearing, and its shields ----
{
  const g = boot(9001, 120);
  onMarchWithTown(g);
  g.state = 'march';
  const lords = g.greatGame.lords.filter((l) => l && !l.isPlayer && !l.ruined);
  for (const l of lords) l.favour = 0;
  const big = lords.slice().sort((a, b) => (b.power | 0) - (a.power | 0)).slice(0, 4);
  const co = { members: big.map((l) => ({ id: l.id, name: l.name, bite: Math.max(1, Math.round((l.power | 0) / 8)), reluctant: false })), weight: 30 };
  const strong = { election: 400, conquest: 400, acclamation: 400, precedent: 400 };
  g.myClaim = () => ({ scores: strong });
  g.myCoalition = () => co;
  const weakPretender = { who: big[0], scores: { election: 5, conquest: 5, acclamation: 5, precedent: 5 }, coalitionWeight: 0, name: big[0].name };
  const crown = (rivals, ratio) => {
    g.ascent.emperor = false; g.wonEmperor = false; g.coronation = null; g.state = 'play';
    // the board's strongest house at 100, the rider at ratio x that (the press-T harness's own setting)
    const others = g.greatGame.lords.filter((l) => l && !l.isPlayer);
    for (const l of others) l.power = Math.min(l.power | 0, 100);
    others[0].power = 100;
    g.ascent.power = 100 * ratio; g.greatGame.syncPlayer(g.ascent);
    g.rivalClaims = () => rivals.map((r) => Object.assign({}, r));
    g.rivalClaimsAll = g.rivalClaims;   // V1177 — the hearing reads the complete set through its own name now; same fixture
    g.queueSeatBulletin('vacant', null);
    g.openQueuedSeatBulletin();
    // an older tree has no label method: read the chip it printed, so a red run fails on the words, not on a throw
    const chip = typeof g.pressChipLabel === 'function' ? g.pressChipLabel() : `T  PRESS YOUR CLAIM (${Math.round(g.uncontestedChance() * 100)}% unopposed)`;
    const logAt = g.log.length;
    pressKey('t');
    const sc = g.coronation && g.coronation.scene;
    return { chip, sc, said: g.log.slice(-6).map((l) => (l && l.text) || String(l)).join(' | '), state: g.state, logAt };
  };
  const heardWith = crown([weakPretender], 0.9);
  if (!/hearing/.test(heardWith.chip) || /unopposed/.test(heardWith.chip)) fail('1 chip', heardWith.chip);
  else ok(`1 at 0% the chip says "${heardWith.chip}"`);
  if (!heardWith.sc) fail('1 heard', `no coronation (${heardWith.state}): ${heardWith.said}`);
  else if (heardWith.sc.against.length !== co.members.length) fail('1 heard against', `${heardWith.sc.against.length} against, coalition ${co.members.length}`);
  else if (!heardWith.sc.forYou.length) fail('1 heard for', 'a won hearing with a pretender still drew nobody on the left');
  else if (heardWith.sc.forYou.some((h) => co.members.some((m) => m.id === h.id))) fail('1 heard bruce', 'a member with no favour stood on the left');
  else ok(`1 a won hearing with a pretender: ${heardWith.sc.forYou.length} stood with you, ${heardWith.sc.against.length} combined against`);
  const heardNone = crown([], 0.9);
  if (!heardNone.sc) fail('1 none', `no coronation: ${heardNone.said}`);
  else if (heardNone.sc.against.length !== co.members.length) fail('1 none against', `the coalition was painted away (${heardNone.sc.against.length})`);
  else if (!/No pretender stood against it/.test(heardNone.said)) fail('1 none said', heardNone.said);
  else ok(`1 a won hearing with no pretender keeps its coalition (${heardNone.sc.against.length}) and says so`);
  const free = crown([], 40);
  if (!/no house contests it/.test(free.chip)) fail('1 free chip', free.chip);
  else if (!free.sc || free.sc.against.length) fail('1 free', `the uncontested roll painted ${free.sc ? free.sc.against.length : '?'} against`);
  else ok(`1 the uncontested roll ("${free.chip}") paints nobody against and ${free.sc.forYou.length} with you`);
}

// ---- 2. the plea ----
{
  const g = boot(9001, 0);
  const here = onMarchWithTown(g);
  const m = g.march;
  const site = here.towns[0];
  site.liege = 'you'; site.wallStage = 2;
  const lord = g.greatGame.lords.find((l) => l && !l.isPlayer);
  const host = (id, dx) => {
    const a = { id, kind: 'rival_army', owner: lord.id, ownerName: lord.name, march: g.marchKeyNow(), x: site.x + dx, y: site.y,
      tx: site.x, ty: site.y, strength: 6, arms: lord.arms, days: m.day | 0, pleaTown: { x: site.x, y: site.y, name: site.name } };
    g.caravans = (g.caravans || []).concat([a]);
    return a;
  };
  const first = host('h1', 1);
  g.offerTownPlea(first, site, lord, null);
  if (!g.pendingPlea) fail('2 offer', 'no plea');
  // riding on: keys that are not y or n
  m.x = Math.max(1, Math.min(m.w - 2, m.x));
  for (const k of ['d', 'a']) pressKey(k);
  if (!g.pendingPlea && !first.gone) fail('2 ride', 'riding on dropped a plea whose host still walks');
  // the host meets the walls
  if (!first.gone) g.hostAtEmptyTown(first);
  first.gone = true;
  if (typeof g.pleaStands === 'function') g.pleaStands();   // it may already have lapsed during the ride, when the host met the walls then
  if (g.pendingPlea) fail('2 lapse', 'the plea outlived its host');
  else ok(`2 the plea lapses when its host has met the walls: "${(g.log[g.log.length - 1] || {}).text || ''}"`);
  const at = `${m.x},${m.y}`;
  g.state = 'march';
  pressKey('y');
  if (g.cut && g.cut.siege) fail('2 stale y', 'a Y after the lapse opened a siege');
  else if (`${m.x},${m.y}` !== at) fail('2 stale ring', `a Y after the lapse moved the rider ${at} -> ${m.x},${m.y}`);
  else ok('2 a Y after the lapse does nothing');
  // the next host gets its own plea, and the ring is up on that day (the first host may have slighted the walls,
  // which breaks the ring until they are raised: stand the town back up, as its wrights would)
  site.liege = 'you'; site.wallStage = 2; site.portalBroke = false; site.portalHurt = false;
  let day = m.day | 0;
  for (let d = day; d < day + 60; d++) {
    const roll = (hashKey(`ring:${site.x},${site.y}:${d}:${g.runSeed | 0}`) % 1000) / 1000;
    if (PORTALS.hasPortal(site, d, roll).up) { day = d; break; }
  }
  m.day = day;
  const second = host('h2', 6);
  g.offerTownPlea(second, site, lord, null);
  if (!g.pendingPlea || g.pendingPlea.id !== 'h2') fail('2 next', `the next host had no plea (${g.pendingPlea && g.pendingPlea.id})`);
  else ok('2 the next host gets its own plea');
  // a y in a town is not taken
  g.state = 'town';
  pressKey('y');
  if (!g.pendingPlea) fail('2 town', 'a y inside a town answered the plea');
  else ok('2 a y inside a town leaves the plea for the road');
  g.state = 'march';
  pressKey('y');
  const c3 = g.cut3d;
  if (!(g.cut && g.cut.siege) || !c3) fail('2 live', `a live plea did not open the siege: ${g.marchMsg && g.marchMsg.text}`);
  else if (!c3.bf.ringArrival || typeof g.paintRingArrival !== 'function') fail('2 ring', 'the ring\'s arrival was not set on the field');
  else {
    const calls = { rect: 0, ellipse: 0 };
    const grad = { addColorStop() {} };
    const fake = new Proxy({}, { get: (t, k) => (k === 'createLinearGradient' ? () => grad
      : k === 'fillRect' ? () => { calls.rect++; } : k === 'ellipse' ? () => { calls.ellipse++; } : (typeof k === 'string' ? () => {} : undefined)), set: () => true });
    const drawn = g.paintRingArrival(fake, c3, 0, 120, 60, 8, 14);
    c3.bf.tacticalTime = (c3.bf.ringArrival.at || 0) + 5;
    const later = g.paintRingArrival(fake, c3, 0, 120, 60, 8, 14);
    if (!(drawn > 0) || calls.ellipse < drawn) fail('2 drawn', `drew ${drawn} (ellipses ${calls.ellipse})`);
    else if (later) fail('2 gone', 'the ring was still drawn after its time');
    else ok(`2 a live plea answered Y opens the siege, and the ring brings ${drawn} companies through it on the field`);
  }
  if (g.cut3d) g.closeGreatField();
  g.cut = null; g.state = 'march';
  // a new run carries no plea
  const third = host('h3', 8);
  g.offerTownPlea(third, site, lord, null);
  g.closeAllModals();
  if (g.pendingPlea) fail('2 run', 'closeAllModals left the plea standing');
  else ok('2 the run boundary clears a plea');
}

// ---- 3. the set-down ----
{
  const g = boot(11670, 0);
  onMarchWithTown(g);
  const m = g.march;
  let bad = [];
  for (const un of [0, 2, 20, Math.floor(m.w / 2), m.w - 6, m.w - 3, m.w - 2]) {
    for (const y of [1, Math.floor(m.h / 2), m.h - 2]) {
      m.unmade = un; m.y = y;
      g.setDownClear();
      const inside = m.x >= 0 && m.x < m.w && m.y >= 0 && m.y < m.h;
      const walk = inside && moveCost(m, m.x, m.y) != null;
      const clear = m.x > un || un >= m.w - 1;
      if (!inside || !walk || !clear) bad.push(`unmade ${un} y ${y} -> ${m.x},${m.y} inside ${inside} walk ${walk}`);
    }
  }
  m.unmade = 0;
  if (bad.length) fail('3 set-down', bad.slice(0, 3).join('; '));
  else ok('3 the ring sets the rider down on the map, on ground, east of the dark (21 cases, seed 11670)');
}

// ---- 4. the levy's steps on a real board ----
{
  const tiers = [0, 0, 0];
  for (const seed of [9001, 350311]) {
    const g = boot(seed, 300);
    for (const l of g.greatGame.lords) if (l && !l.isPlayer && !l.ruined && l.holdings && l.holdings.size) tiers[UNITS.levyGear(l.power).tier]++;
  }
  if (!tiers[0] || !tiers[1] || !tiers[2]) fail('4 tiers', `pitchfork ${tiers[0]} nail ${tiers[1]} leather ${tiers[2]}`);
  else ok(`4 after ten seasons on two boards: pitchfork ${tiers[0]}, the nail ${tiers[1]}, leather ${tiers[2]}`);
}

// ---- 5. a far plea lapses at the day's turn ----
{
  const g = boot(350311, 0);
  const home = onMarchWithTown(g);
  const homeKey = g.marchKeyNow();
  const far = onMarchWithTown(g, new Set([home.region]));
  const fsite = far.towns[0];
  fsite.liege = 'you'; fsite.wallStage = 2;
  const fkey = g.marchKeyNow();
  const fm = g.march;
  g.regionId = home.region; g.march = null; g.enterMarch(true); g.state = 'march';
  const lord = g.greatGame.lords.find((l) => l && !l.isPlayer);
  g.offerTownPlea(null, fsite, lord, { bookKey: fkey, depth: fm.depth | 0, regionId: far.region, day: fm.day | 0 });
  if (!g.pendingPlea) fail('5 far', 'no far plea');
  else {
    const stands = () => (typeof g.pleaStands === 'function' ? g.pleaStands() : !!g.pendingPlea);
    const kept = stands();
    g.march.day = (g.march.day | 0) + 1;
    const gone = !stands();
    const said = g.marchMsg && g.marchMsg.text || '';
    if (!kept) fail('5 same day', 'a far plea lapsed on its own day');
    else if (!gone || g.pendingPlea) fail('5 day', 'a far plea outlived the turn of the day');
    else if (!/stayed out of it|already gone/.test(said)) fail('5 guard', said);
    else ok(`5 a far plea lapses at the turn of the day, and the guard answers: "${said}"`);
  }
  void homeKey;
}

// ---- 6. the split sky draws on a still sky (V1167B_EYES) ----
{
  const g = boot(9001, 0);
  const here = onMarchWithTown(g);
  const site = here.towns[0];
  site.liege = 'you'; site.wallStage = 2;
  g.march.planeId = 'material';   // the Steppe's sky is the still sun
  const lord = g.greatGame.lords.find((l) => l && !l.isPlayer);
  g.openSiege({ attackerIsYou: false, lord, level: 2, at: { x: site.x, y: site.y }, name: site.name, town: site, circuit: 0 });
  const c3 = g.cut3d;
  if (!c3 || !c3.bf || !c3.bf.siege) fail('6 siege', 'no siege to darken');
  else if (typeof g.paintSplitSky !== 'function') fail('6 sky', 'no painter for the split sky outside the moving sky');
  else {
    const fake = new Proxy({}, { get: (t, k) => (typeof k === 'string' ? () => {} : undefined), set: () => true });
    const none = g.paintSplitSky(fake, c3, 0, 1200, 700);
    c3.bf.siege.split = 0.8;
    const drawn = g.paintSplitSky(fake, c3, 0, 1200, 700);
    if (none) fail('6 calm', 'a split sky drew before the dark came');
    else if (!(drawn > 0)) fail('6 sky', 'the split sky drew nothing on a still sky');
    else ok(`6 the split sky draws ${drawn} bands on the Steppe's still sky`);
  }
  if (g.cut3d) g.closeGreatField();
}

if (problems.length) {
  console.log(`v11.67 harness: ${problems.length} problem(s)`);
  process.exit(1);
}
console.log('v11.67 harness: the hearing, the plea, the set-down, the levy, the far day');
