// ============================================================================
// SAVE HARNESS — write the journey out, read it back, and check what survived.
//
//   node --import ./tools/register_hooks.mjs tools/save_harness.mjs
//
// The defect this exists for was on the roadmap for eleven versions as "a LIVE
// DEFECT rather than merely future work" and was still live at v3.30: the save
// payload was written when the seed, some scalars and the party genuinely were
// everything, and nothing added since had been put in it.
//
// The reason it survived so long is that a save/load bug LOOKS FINE. The game
// reloads, the rider is where they were, the mount is right — and the shop you
// emptied is full again. Nothing throws. Nothing logs. You only notice if you
// go and look at the one thing that was quietly reset.
//
// So this does the only thing that can catch that class: mutate the world, run
// the real serialize, JSON round-trip it (which is what localStorage does, and
// is where a Set becomes `{}` and a function vanishes), restore into a FRESH
// Game, and compare.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
// A FIXED MOUNT, because `rollTitleMounts()` uses unseeded Math.random() and
// the front panel is therefore different every process. A fixture whose result
// depends on which horse turned up is not a fixture - it is a coin toss that
// occasionally accuses the code of a bug it does not have. (Learned the hard
// way: the fallen-lord fixture passed alone and failed in the batch.)
const { MOUNTS } = await import('../live/src/data.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {};
  g.loop = () => {};
  g.runSeed = (seed || 1) >>> 0;
  return g;
}

function startRun(g) {
  g.newRun(MOUNTS[0]);
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  guard = 0;
  while (g.cutscene && guard++ < 12) {
    if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' ');
  }
  return g;
}

/** Serialize, round-trip through JSON exactly as localStorage would, restore. */
function roundTrip(src, seed) {
  const payload = JSON.parse(JSON.stringify(src.serializeRun()));
  const dst = boot(seed + 1);
  dst.deserializeRun(payload);
  return { dst, payload };
}

// ---------------------------------------------------------------------------
// 1. THE EXPLOIT: a bought-out shop stays bought out.
// ---------------------------------------------------------------------------
{
  const g = boot(5001);
  startRun(g);
  g.townShops = { '0:4,5': { provisioner: [{ id: 'rope', price: 3 }] } };
  g.coin = 137;
  const { dst } = roundTrip(g, 5001);
  const shelf = dst.townShops && dst.townShops['0:4,5'];
  if (!shelf) fail('1-shops', 'shop stock was not saved at all — the shelves refill on reload');
  else if (!shelf.provisioner || shelf.provisioner.length !== 1) {
    fail('1-shelf', 'the shelf did not come back as it was left');
  } else if ((dst.coin | 0) !== 137) {
    fail('1-coin', `coin came back as ${dst.coin} — the currency is not saved`);
  } else ok('1  shop stock and coin survive a reload');
}

// ---------------------------------------------------------------------------
// 2. A WELL STAYS DRUNK FROM.
// ---------------------------------------------------------------------------
{
  const g = boot(5010);
  startRun(g);
  g.springDraws = { '0:9,9': 0, '1:3,4': 2 };
  const { dst } = roundTrip(g, 5010);
  if (!dst.springDraws || dst.springDraws['0:9,9'] !== 0) {
    fail('2-springs', 'a dry well refilled itself across a save');
  } else ok('2  a well remembers how often it was drunk from');
}

// ---------------------------------------------------------------------------
// 3. THE DEAD STAY DEAD, AND THE LEDGERS SURVIVE.
// ---------------------------------------------------------------------------
{
  const g = boot(5020);
  startRun(g);
  g.slainNamed = { rival7: { name: 'a rival', kind: 'rival', plane: 1, turn: 40 } };
  g.planeVisits = { 0: 3, 1: 1 };
  g.planeDeeds = { material: ['clear', 'sit'] };
  const { dst } = roundTrip(g, 5020);
  if (!dst.slainNamed || !dst.slainNamed.rival7) fail('3-slain', 'a killed rival came back to life');
  else if ((dst.planeVisits && dst.planeVisits[0]) !== 3) fail('3-visits', 'the revisit ledger reset');
  else if (!dst.planeDeeds || !dst.planeDeeds.material) fail('3-deeds', 'the plane deeds reset');
  else ok('3  the slain, the revisits and the deeds all survive');
}

// ---------------------------------------------------------------------------
// 4. THE WORLD'S HISTORY SURVIVES.
//
// The hard one, and the reason journey.js exists: `holdings` is a Set and
// `claimed` is a Map, and JSON turns a Set into `{}` without complaining.
// ---------------------------------------------------------------------------
{
  const g = boot(5030);
  startRun(g);
  const gg = g.greatGame;
  for (let t = 0; t < 120; t++) gg.step();
  const beforeTurn = gg.turn;
  const beforeLords = gg.lords.filter((l) => !l.isPlayer).length;
  const beforeHoldings = gg.lords
    .filter((l) => !l.isPlayer)
    .reduce((n, l) => n + l.holdings.size, 0);
  const beforeFallen = (gg.fallen || []).length;
  const beforeCadets = gg.lords.filter((l) => l.cadetOf).length;

  const { dst } = roundTrip(g, 5030);
  const gg2 = dst.greatGame;
  const afterLords = gg2.lords.filter((l) => !l.isPlayer).length;
  const afterHoldings = gg2.lords
    .filter((l) => !l.isPlayer)
    .reduce((n, l) => n + (l.holdings ? l.holdings.size : 0), 0);

  if (gg2.turn !== beforeTurn) {
    fail('4-turn', `the board went back to turn ${gg2.turn} from ${beforeTurn}`);
  } else if (afterLords !== beforeLords) {
    fail('4-lords', `${beforeLords} houses became ${afterLords} across the save`);
  } else if (afterHoldings !== beforeHoldings) {
    fail('4-holdings', `${beforeHoldings} parcels became ${afterHoldings} — a Set JSONs to {}`);
  } else if ((gg2.fallen || []).length !== beforeFallen) {
    fail('4-fallen', `${beforeFallen} ruined houses became ${(gg2.fallen || []).length}`);
  } else if (gg2.lords.filter((l) => l.cadetOf).length !== beforeCadets) {
    fail('4-cadets', 'cadet branches did not survive the save');
  } else if (!gg2.claimed || gg2.claimed.size !== afterHoldings) {
    fail('4-claimed', 'the claimed map was not rebuilt from the holdings');
  } else {
    ok(`4  the world's history survives (${beforeTurn} turns, ${beforeLords} houses, `
       + `${beforeHoldings} parcels, ${beforeFallen} ruined, ${beforeCadets} cadets)`);
  }
}

// ---------------------------------------------------------------------------
// 5. THE MARCH YOU SCOUTED IS THE MARCH YOU COME BACK TO.
//
// And no live ordeal may be written to the file: its stage tests are functions
// and JSON drops them SILENTLY, leaving an ordeal that can never be passed.
// ---------------------------------------------------------------------------
{
  const g = boot(5040);
  startRun(g);
  g.enterMarch();
  const march = g.march;
  march.unmade = 3;
  march.seen[0][0] = true;
  const town = (march.objects || []).find((o) => o.kind === 'town');
  if (town) {
    town.used = true;
    // Exactly the shape that breaks a naive save.
    town.larder = { ordeal: { stages: [{ def: { test: () => true } }] }, done: false };
  }
  const { dst, payload } = roundTrip(g, 5040);
  const packed = JSON.stringify(payload.marchBook || {});
  const back = dst.marchBook && dst.marchBook[Object.keys(dst.marchBook)[0]];
  if (!back) fail('5-book', 'the March book did not survive');
  else if (back.unmade !== 3) fail('5-unmade', 'the Unmaking reset across the save');
  else if (!back.seen[0][0]) fail('5-fog', 'the fog of war reset across the save');
  else if (/larder/.test(packed)) {
    fail('5-ordeal', 'a live ordeal was written to the save; its test() is gone');
  } else if (town && !(back.objects || []).some((o) => o.kind === 'town' && o.used)) {
    fail('5-used', 'a used site came back unused');
  } else ok('5  the March, its fog and its used sites survive; no ordeal is written');
}

// ---------------------------------------------------------------------------
// 6. THE RECKONING SURVIVES — the past you were dealt, and its pressure.
// ---------------------------------------------------------------------------
{
  const g = boot(5050);
  startRun(g);
  if (!g.thread) ok('6  (no thread on this seed — skipped)');
  else {
    const before = JSON.stringify(g.thread);
    const { dst } = roundTrip(g, 5050);
    if (!dst.thread) fail('6-thread', 'the Reckoning thread was dropped by the save');
    else if (JSON.stringify(dst.thread) !== before) fail('6-drift', 'the thread changed across the save');
    else if (!dst.origin) fail('6-origin', 'the attested origin was dropped');
    else ok('6  the Reckoning thread and origin survive intact');
  }
}

// ---------------------------------------------------------------------------
// 7. A SAVE IS PURE DATA — nothing in it may be a function.
//
// The generic form of the ordeal trap. A function in a payload is not an
// error, it is a SILENT omission, so it has to be looked for on purpose.
// ---------------------------------------------------------------------------
{
  const g = boot(5060);
  startRun(g);
  g.enterMarch();
  const raw = g.serializeRun();
  const bad = [];
  const walk = (v, path, depth) => {
    if (depth > 8 || bad.length > 6) return;
    if (typeof v === 'function') { bad.push(path); return; }
    if (v && typeof v === 'object') {
      if (v instanceof Set) { bad.push(path + ' (a Set)'); return; }
      if (v instanceof Map) { bad.push(path + ' (a Map)'); return; }
      for (const k of Object.keys(v)) walk(v[k], path + '.' + k, depth + 1);
    }
  };
  walk(raw, 'run', 0);
  if (bad.length) fail('7-impure', 'the payload carries things JSON will drop: ' + bad.join(', '));
  else ok('7  the payload is pure data — no functions, no Sets, no Maps');
}

// ---------------------------------------------------------------------------
// 8. YOU CAN MEET, AND HIRE, THE LORD YOU RUINED.
//
// The whole point of the peerage ceiling: the ladder runs DOWN as well as up.
// Until v3.34 the fallen went onto a list and were never seen again, so the
// mechanism was invisible from inside a run — which is the same as not
// existing. This drives the actual meeting.
// ---------------------------------------------------------------------------
{
  const g = boot(5070);
  startRun(g);
  // Ruin a house on purpose, the way the board would.
  g.greatGame.fallen = [{
    id: 'ruined1', name: 'the House of the Broken Fetlock', takenBy: 'a rival',
    turn: 20, mayRetain: true, blamesPlayer: false, wasRankId: 'baron', hired: false,
  }];
  // Rebuild planes until one of them puts the ruined lord on the road.
  // NB: rebuilding the SAME depth redraws the SAME deterministic roll, so
  // looping on one plane can never find them if that seed's roll misses.
  // Descend, which is what a player does anyway.
  // Probabilistic by design (a ruined lord on the road is a story, not a
  // fixture), and the roll is deterministic per depth — so this walks every
  // depth several times rather than hammering one.
  let met = null;
  for (let i = 0; i < 90 && !met; i++) {
    g.depth = i % 9;
    g.runSeed = (g.runSeed + 7919) >>> 0;
    g.greatGame.fallen[0].met = false;
    g.greatGame.fallen[0].hired = false;
    g.buildPlane();
    met = (g.folk || []).find((f) => f.fallen);
  }
  if (!met) {
    fail('8-never-met', 'a ruined lord never once appeared on a plane in 60 rebuilds');
  } else if (!/lately/.test(met.name)) {
    fail('8-name', `a fallen lord is not named for what they were: "${met.name}"`);
  } else {
    // And the ordinary hire path must take them.
    g.player.x = met.x - 1; g.player.y = met.y;
    g.meetFolkAt(met);
    if (!g.pendingHire && !g.pendingDemand && !g.pendingChallenge && !g.pendingErrand) {
      ok('8  a ruined lord stands on the road (this one had nothing to ask)');
    } else if (g.pendingHire) {
      g.coin = 99;
      const before = g.party.length;
      g.answerFolk(true);
      if (g.party.length <= before) fail('8-hire', 'y did not take the fallen lord into the party');
      else if (!g.greatGame.fallen[0].hired) fail('8-ledger', 'the board still lists them as retainable');
      else ok('8  you hired the lord you ruined, and the board knows it');
    } else {
      ok('8  a ruined lord stands on the road and had something else to say');
    }
  }
}

// ---------------------------------------------------------------------------
// 9. A GARRISON IS STILL THERE AFTER LUNCH.
//
// Squads and detachments live on the muster and on the holdings, both of which
// were already serialized — but "already serialized" is exactly what was
// believed about half the payload before v3.34, so it is asserted rather than
// assumed.
// ---------------------------------------------------------------------------
{
  const g = boot(5080);
  startRun(g);
  g.ascent.holdings = [
    { planeId: 'material', planeName: 'Material', designation: 'I', tithe: 2, strength: 8 },
    { planeId: 'fire', planeName: 'Fire', designation: 'II', tithe: 2, strength: 8,
      garrison: 'serj_p', garrisonSize: 3 },
  ];
  g.party = [{ alive: true, id: 'serj_p', name: 'a serjeant', promoted: true,
               planesServed: 4, detachedTo: 'fire', hp: 10, hpMax: 10, job: 'Footman' }];
  g.muster = [
    { id: 'm0', name: 'man 0', squadOf: 'serj_p' },
    { id: 'm1', name: 'man 1', squadOf: 'serj_p' },
    { id: 'm2', name: 'man 2', squadOf: 'serj_p' },
  ];
  const { dst } = roundTrip(g, 5080);
  const held = (dst.ascent.holdings || []).find((h) => h.planeId === 'fire');
  const squadded = (dst.muster || []).filter((m) => m.squadOf === 'serj_p').length;
  if (!held || !held.garrison) fail('9-garrison', 'the garrison was lost — the parcel is cut off again');
  else if (squadded !== 3) fail('9-squad', `${squadded} of 3 stayed in the squad`);
  else ok('9  the garrison and its squad are still standing after a reload');
}

// ---------------------------------------------------------------------------
// 10. THE NAMING COMMIT ACTUALLY LANDS ON THE SHELF.
//
// v6.32b — "you can enter the name, but nothing finalizes." `commit()` called
// `PG.slotValid(name, MAX_SLOTS)` with the name STRING where `SlotValid(int
// nameLen, ...)` wants the LENGTH, so `'ARN' >= 1` was `NaN >= 1` — every name
// was rejected and the journey save never fired from the pause menu OR the
// title file screen (they share this commit). This check presses the real keys:
// pause, J, spell a name, ENTER — and then looks at the shelf.
// ---------------------------------------------------------------------------
{
  const g = boot(5090);
  startRun(g);
  const { saves } = await import('../live/src/savesystem.js');
  localStorage.removeItem('ridernineplanes:slot-index');
  g.pauseGame();
  pressKey('j');
  if (!g.naming || !g.naming.elevate) fail('10-elevate', 'J did not open the elevate naming pane');
  else {
    for (const ch of 'ARNE') pressKey(ch);
    pressKey('Enter');
    if (g.naming) fail('10-commit', 'ENTER left the naming pane open — the commit did not fire');
    else if (g.saveSlot !== 'ARNE') fail('10-slot', `saveSlot is ${g.saveSlot}, not ARNE`);
    else if (!(saves.listSlots() || []).some((s) => s && s.name === 'ARNE')) {
      fail('10-shelf', 'no slot named ARNE on the shelf — the commit wrote nothing');
    } else ok('10 the naming commit lands on the shelf (pause J \u2192 name \u2192 ENTER)');
  }
  // And the duplicate is refused, not silently overwritten.
  if (!g.naming) {
    g.naming = { slot: -1, name: 'ARNE', cx: 0, cy: 0, elevate: true };
    g.state = 'naming';
  } else { g.naming.name = 'ARNE'; }
  const before = g.log.length;
  pressKey('Enter');
  if (!g.naming) fail('10-dup', 'a duplicate name overwrote the saved journey instead of being refused');
  else if (!g.log.slice(before).some((l) => String(l).includes('already on the shelf'))) {
    fail('10-dupmsg', 'the duplicate refusal said nothing');
  } else ok('10b a duplicate name is refused, not silently overwritten');
}

// ---------------------------------------------------------------------------
// 11. THE HERALD'S OFFICE IS A REAL SERVICE, AND ITS ROLL SURVIVES.
//
// The town door must enter a name through the naming kernel, file a deed, and
// keep both facts when the journey is put down and picked up.
// ---------------------------------------------------------------------------
{
  const g = boot(5100);
  startRun(g);
  g.mount.given = { text: 'a rider-given name', route: 1, turn: 2, witness: 'the rider' };
  g.foundArtifacts = ['seal-fragment'];
  g.openHeraldOffice();
  pressKey('1');
  if (!g.mount.given || (g.mount.given.route | 0) !== 5) {
    fail('11-name', 'the Herald did not enter the mount on the roll');
  } else {
    g.openHeraldOffice();
    pressKey('2');
    if (!g.heraldedDeeds || !g.heraldedDeeds.length) fail('11-deed', 'the Herald did not file the outstanding deed');
    else {
      const { dst } = roundTrip(g, 5100);
      if (!dst.mount.given || (dst.mount.given.route | 0) !== 5) fail('11-save-name', 'the heralded mount name did not survive reload');
      else if (!dst.heraldedDeeds || dst.heraldedDeeds.length !== 1) fail('11-save-deed', 'the public deed ledger did not survive reload');
      else ok('11 the Herald enters a mount and deed, and both survive a reload');
    }
  }
}

console.log('');
if (problems.length) {
  console.log(problems.length + ' failing');
  process.exit(1);
}
console.log('save harness: the journey survives being put down and picked up.');
process.exit(0);
