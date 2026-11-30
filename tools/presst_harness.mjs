// tools/presst_harness.mjs
// ============================================================================
// T: PRESS YOUR CLAIM, from the Seat's bulletin (v11.49, _out/graft_press_from_bulletin_v1149.py).
//
//   1. the uncontested chance follows the power ratio: 0 when even or behind,
//      rising toward certainty at ten times the strongest rival;
//   2. a VACANT bulletin offers T; with a stupendous ratio T crowns the rider
//      unopposed (the coronation follows, the run goes on);
//   3. with no lead, T goes to the ordinary hearing (never crowned unopposed);
//   4. a rival's FIRST/CHANGED bulletin offers T only while the succession is
//      open; no bulletin offers T to a rider who already reigns;
//   5. the succession opening with nobody reigning queues THE SEAT MAY BE
//      PRESSED (once), and P still resumes the pause.
//
//   node --import ./tools/register_hooks.mjs tools/presst_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const IMPERIUM = await import('../live/src/imperium.js');
const { claimParcel } = await import('../live/src/ascent.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('press-T harness');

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
  claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
  g.greatGame.seatPlayer(g.ascent);
  g.movesMade = 600;   // v11.51 — past the press grace (tools/press_grace_harness.mjs proves the grace itself)
  return g;
}
const rivals = (g) => g.greatGame.lords.filter((l) => l && !l.isPlayer);
const setRatio = (g, ratio) => { const top = 100; for (const l of rivals(g)) l.power = Math.min(l.power | 0, top); rivals(g)[0].power = top; g.ascent.power = top * ratio; g.greatGame.syncPlayer(g.ascent); };

// ---- 1. the ratio ----
{
  const g = boot(11495);
  const at = (r) => { setRatio(g, r); return g.uncontestedChance(); };
  const c = [0.8, 1, 2, 5, 10].map(at);
  if (c[0] !== 0 || c[1] !== 0 || !(c[2] > 0.5 && c[2] < 0.8) || !(c[3] > c[2]) || !(c[4] > 0.95)) fail('1 ratio', c.map((x) => x.toFixed(2)).join(' '));
  else ok(`1 uncontested chance by power ratio: x0.8 ${c[0]}, x1 ${c[1]}, x2 ${c[2].toFixed(2)}, x5 ${c[3].toFixed(2)}, x10 ${c[4].toFixed(2)}`);
}

// ---- 2. vacant, stupendous, AND the heaviest claim: T crowns unopposed ----
// V1178_VOTE_SEATS — a power lead is not a vote. Silence crowns only when the
// rider's claim is strictly the heaviest the Assize can see.
{
  let crowned = null;
  for (let seed = 11496; seed < 11520 && !crowned; seed++) {
    const g = boot(seed);
    setRatio(g, 40);
    g.myClaim = () => ({ scores: { acclamation: 99, precedent: 99, purchase: 99, conquest: 99 }, weight: 999 });
    g.myCoalition = () => ({ members: [], weight: 0, road: 'conquest', bite: 0 });
    g.rivalClaimsAll = () => [{ id: 'small', name: 'Small', scores: { election: 20, conquest: 20, acclamation: 20, precedent: 20 }, coalitionWeight: 0 }];
    g.queueSeatBulletin('vacant', null);
    g.openQueuedSeatBulletin();
    const offered = g.bulletinOffersPress(g.seatBulletin);
    if (!offered) { fail('2 offer', 'a vacant bulletin did not offer T'); break; }
    pressKey('t');
    if (g.ascent.emperor) crowned = { g, chance: g._lastPress && g._lastPress.chance };
  }
  if (!crowned) fail('2 crown', 'with the heaviest claim and forty times the strongest house, T never crowned the rider unopposed');
  else if (!(crowned.g.state === 'coronation' || crowned.g.wonEmperor)) fail('2 coronation', `state ${crowned.g.state}`);
  else ok(`2 a vacant bulletin offers T; when the vote is yours and the power lead is stupendous it crowns the rider unopposed (${Math.round(crowned.chance * 100)}%), and the coronation follows`);
}

// ---- 2b. the same power lead, and a heavier vote: someone else is Emperor ----
{
  const g = boot(11497);
  setRatio(g, 40);
  g.myClaim = () => ({ id: 'you', name: 'You', scores: { election: 95, conquest: 10, acclamation: 10, precedent: 10 } });
  g.myCoalition = () => ({ members: [], weight: 0, road: 'election', bite: 0 });
  g.rivalClaimsAll = () => [{ id: 'quiet', name: 'Quiet House', scores: { election: 100, conquest: 50, acclamation: 50, precedent: 50 }, coalitionWeight: 0 }];
  g.queueSeatBulletin('vacant', null);
  g.openQueuedSeatBulletin();
  pressKey('t');
  const reign = IMPERIUM.currentReign(g.imperium);
  if (g.ascent.emperor || g.wonEmperor) fail('2b rider', 'a losing vote still crowned the rider');
  else if (!reign || reign.houseId !== 'quiet' || reign.isPlayer) fail('2b seat', `reign ${reign && reign.houseId} player ${reign && reign.isPlayer}`);
  else ok('2b forty times the strongest house, and a heavier claim: Quiet is Emperor, and the rider is not');
}

// ---- 3. no lead: the hearing ----
{
  const g = boot(11521);
  setRatio(g, 0.9);
  g.myClaim = () => ({ scores: { acclamation: 99, precedent: 99, purchase: 99, conquest: 99 }, weight: 999 });
  let heard = false;
  const orig = g.pressTheClaim.bind(g);
  g.pressTheClaim = () => { heard = true; return orig(); };
  g.queueSeatBulletin('vacant', null);
  g.openQueuedSeatBulletin();
  pressKey('t');
  if (!heard) fail('3 hearing', 'with no lead T did not go to the hearing');
  else if (g._lastPress && g._lastPress.chance !== 0) fail('3 chance', `chance ${g._lastPress.chance}`);
  else ok('3 with no lead over the strongest house, T goes to the ordinary hearing (0% unopposed)');
}

// ---- 4. a rival's bulletin, and a reigning rider ----
{
  const g = boot(11522);
  const lord = rivals(g)[0];
  const reign = IMPERIUM.crown(g.imperium, { key: `h:${lord.id}`, given: 'Ottar', houseId: lord.id, houseName: lord.name }, g.turns | 0, 'pressed');
  g.queueSeatBulletin('first', reign);
  g.openQueuedSeatBulletin();
  g.successionOpen = () => false;
  const shut = g.bulletinOffersPress(g.seatBulletin);
  g.successionOpen = () => true;
  const open = g.bulletinOffersPress(g.seatBulletin);
  g.ascent.emperor = true;
  const reigning = g.bulletinOffersPress({ kind: 'vacant' });
  if (shut || !open) fail('4 rival', `succession shut ${shut}, open ${open}`);
  else if (reigning) fail('4 reigning', 'a rider who reigns was offered T');
  else ok('4 a rival\'s new reign offers T only while the succession is open; a reigning rider is never offered it');
}

// ---- 5. the Seat may be pressed; P still resumes ----
{
  const g = boot(11523);
  g.imperium = IMPERIUM.emptyImperium(0);
  g.successionOpen = () => true;
  g._seatBulletins = [];
  g.tickImperialSeat();
  g.tickImperialSeat();
  const opens = (g._seatBulletins || []).filter((b) => b.kind === 'open').length;
  g.openQueuedSeatBulletin();
  const titled = g.seatBulletin && g.seatBulletin.title;
  pressKey('P');
  const resumed = g.state !== 'paused';
  if (opens !== 1) fail('5 open', `${opens} 'may be pressed' bulletins for one opening`);
  else if (titled !== 'THE IMPERIAL SEAT MAY BE PRESSED') fail('5 title', String(titled));
  else if (!resumed) fail('5 P', 'P no longer resumes the pause');
  else ok('5 the succession opening with nobody reigning is announced once (THE IMPERIAL SEAT MAY BE PRESSED); P still resumes');
}

console.log(problems.length ? `press-T harness: ${problems.length} problem(s)` : 'press-T harness: the Seat can be pressed from its news');
process.exit(problems.length ? 1 : 0);
