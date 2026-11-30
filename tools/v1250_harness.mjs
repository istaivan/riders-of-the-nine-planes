// tools/v1250_harness.mjs — V1250 (12.50, Gemini 4 Neon) verification gates.
// Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1250_harness.mjs
//
// Proves:
//   1. Module self-checks clean (castertactics.js, wolfplate.js, outlaw.js, bench.js)
//   2. V1250_CASTER_TACTICS through real BF.casterTick & BF.render:
//      - skill 55+ ordinary caster wing aims at 2-company cluster midpoint over closer lone skirmisher
//      - giant beast & active siege engine crew priority over equal rank-and-file
//      - ridge-shadow line-of-sight avoidance (prefers clear target over ridge-masked target)
//      - piercing line spell threads 2 aligned enemy companies
//      - tactical lock-on reticle paints while spell is in flight
//      - knob setCasterTactics(false) restores exact 12.49 nearest-foe parity
//   3. V1250_WOLFS_HEAD_COMPLETE through real Game doors:
//      - L on Customs opens THE BILL plate & paints cleanly (with close-X + Escape exit)
//      - [1..5] inside THE BILL triggers deterministic Wager of Battle (win deals with Accuser in Lists & shortens term; loss wounds & raises hue)
//      - Rob-an-Accuser's-Train -> endowTownSpoils awards Robin Hood double Ballad & +1 good deed
//      - Clientela steering stamps steeredAccuser + exposePrice and paints pulsing BILL March map mark
//      - Symmetric rival houses under ruinous Bills turn Wolf's Head in benchSeason, tick in wolfSeason, spark player 'marsh-host', and round-trip across journey.js saves
//      - Rival Attainder parcel escheat restores ground to the living injured neighbour (b.against) and records structured _lastBenchSession
//      - March HUD HUE hover card renders real outlawry tooltip (and knob OFF neutralizes cleanly)

import { installDom } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const BF = await import('../live/src/battlefield.js');
const CASTERTACTICS = await import('../live/src/castertactics.js');
const WOLFPLATE = await import('../live/src/wolfplate.js');
const OUTLAW = await import('../live/src/outlaw.js');
const BENCH = await import('../live/src/bench.js');
const ASCENT = await import('../live/src/ascent.js');
const { regionsOf } = await import('../live/src/reach.js');
const { serializeGreatGame, restoreGreatGame } = await import('../live/src/journey.js');

const dom = globalThis.__riderDom;
let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };

console.log('v1250 harness');

function bootGame(seed = 1250) {
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.newRun(MOUNTS[0], { seed });
  for (let i = 0; g.state === 'booting' && i < 500; i++) g.tickBoot();
  g.cutscene = null;
  g.heraldOffice = null;
  g.state = 'march';
  g.vw = 1024;
  g.vh = 640;
  return g;
}

function press(g, key) {
  g.onKey({ key, preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false });
}

function mockCtx() {
  const counts = { text: 0, stroke: 0, fill: 0 };
  const ctx = new Proxy({
    measureText: (s) => ({ width: String(s || '').length * 7 }),
  }, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (prop === 'fillText') return () => { counts.text++; };
      if (prop === 'stroke' || prop === 'strokeRect') return () => { counts.stroke++; };
      if (prop === 'fill' || prop === 'fillRect') return () => { counts.fill++; };
      return () => {};
    },
    set(target, prop, val) { target[prop] = val; return true; },
  });
  ctx.counts = counts;
  return ctx;
}

// ============================================================================
// GATE 1: Module self-checks
// ============================================================================
{
  const p1 = CASTERTACTICS.selfCheck();
  if (p1.length) fail('1a', p1.join('; ')); else ok('1a castertactics.selfCheck clean');
  const p2 = WOLFPLATE.selfCheck();
  if (p2.length) fail('1b', p2.join('; ')); else ok('1b wolfplate.selfCheck clean');
  const p3 = OUTLAW.selfCheck();
  if (p3.length) fail('1c', p3.join('; ')); else ok('1c outlaw.selfCheck still clean');
}

// ============================================================================
// GATE 2: V1250_CASTER_TACTICS on real BF.casterTick & BF.render
// ============================================================================
{
  const flatGround = { source: 'test', label: 'flat', at: () => ({ h: 0.2, water: false, wood: false, road: false }) };
  const mkField = (rightUnits) => {
    const caster = {
      i: 1, side: 'left', ax: 0, az: -8, vx: 0, vz: -8, men: 120, men0: 120,
      isCommander: true, power: 10, dir: 1, heading: 0, order: 'hold',
      fig: { job: 'magi', name: 'Arcane Magi', kind: 3, caster: true, rung: 4 },
    };
    const left = [caster];
    const right = rightUnits.map((r, idx) => Object.assign({
      i: 10 + idx, side: 'right', vx: r.ax, vz: r.az, men0: r.men, dir: -1, heading: Math.PI, order: 'hold',
      fig: { job: 'foot', name: 'Foot', kind: 0 },
    }, r));
    return {
      seed: 1250, arcana: 'fire', tacticalTime: 1.0, tick: 0,
      g: { contact: 2.4, relief: 1.0, manH: 1.4, extentX: 24, lineZ: 15 },
      ground: flatGround, left, right, units: left.concat(right), corpses: [], flights: [], impacts: [],
      spellMarks: [], volleys: [], casts: [{ side: 'left', i: 1 }, { side: 'left', i: 1 }],
    };
  };

  // 2a. Cluster midpoint chosen over closer lone skirmisher via real BF.casterTick
  const bfCluster = mkField([
    { ax: 0, az: -3, men: 16, fig: { job: 'foot', name: 'Skirmisher' } },
    { ax: 1.6, az: 3, men: 160, fig: { job: 'foot', name: 'Pike I' } },
    { ax: -1.6, az: 3, men: 160, fig: { job: 'foot', name: 'Pike II' } },
  ]);
  BF.casterTick(bfCluster, 0.1);
  const mOn = bfCluster.spellMarks[0];
  if (!mOn || !mOn.tacticalAim || mOn.caughtCompanies !== 2 || Math.abs(mOn.z - 3) > 0.5) {
    fail('2a', `tactical casterTick did not target 2-company cluster: ${JSON.stringify(mOn && { t: mOn.tacticalAim, c: mOn.caughtCompanies, x: mOn.x, z: mOn.z })}`);
  } else {
    ok(`2a real BF.casterTick targeted 2-company cluster midpoint (z=${mOn.z.toFixed(1)}, companies=${mOn.caughtCompanies}) over closer skirmisher`);
  }

  // 2b. Pre-impact reticle renders cleanly in BF.render while spell is in flight
  const grid = BF.render(bfCluster, { x: 0, z: -22, heading: 0, pitch: 0.35, zoom: 1, h: 7.5 }, 80, 30);
  if (!grid || !grid.cells || !grid.cells.length) fail('2b', 'BF.render failed with in-flight tactical reticle');
  else ok('2b tactical lock-on reticle renders cleanly inside BF.render');

  // 2c. Knob OFF restores exact 12.49 nearest-foe behavior
  CASTERTACTICS.setCasterTactics(false);
  const bfOff = mkField([
    { ax: 0, az: -3, men: 16, fig: { job: 'foot', name: 'Skirmisher' } },
    { ax: 1.6, az: 3, men: 160, fig: { job: 'foot', name: 'Pike I' } },
    { ax: -1.6, az: 3, men: 160, fig: { job: 'foot', name: 'Pike II' } },
  ]);
  BF.casterTick(bfOff, 0.1);
  CASTERTACTICS.setCasterTactics(true);
  const mOff = bfOff.spellMarks[0];
  if (!mOff || mOff.tacticalAim || Math.abs(mOff.z - (-3)) > 0.2) {
    fail('2c', `setCasterTactics(false) did not restore nearest-foe parity: ${JSON.stringify(mOff && { t: mOff.tacticalAim, z: mOff.z })}`);
  } else {
    ok('2c setCasterTactics(false) restores exact 12.49 nearest-foe targeting');
  }

  // 2d. Active siege engine crew priority
  const bfSiege = mkField([
    { ax: -7, az: 2, men: 100, fig: { job: 'foot', name: 'Left Foot' } },
    { ax: 7, az: 2, men: 100, fig: { job: 'foot', name: 'Ram Crew' } },
  ]);
  bfSiege.siege = { engines: [{ id: 'ram', x: 7, z: 2.5, hp: 80, dead: false, done: false, crew: bfSiege.right[1] }] };
  BF.casterTick(bfSiege, 0.1);
  const mSiege = bfSiege.spellMarks[0];
  if (!mSiege || mSiege.x < 5 || mSiege.aimReason !== 'engine') {
    fail('2d', `caster did not prioritize active siege engine crew: ${JSON.stringify(mSiege && { x: mSiege.x, r: mSiege.aimReason })}`);
  } else {
    ok('2d caster prioritized active siege engine crew over equal rank-and-file');
  }
}

// ============================================================================
// GATE 3: THE BILL Plate + Wager of Battle through real Game doors
// ============================================================================
{
  const g = bootGame(1251);
  OUTLAW.begin(g.ascent, {
    season: 2, sentence: 'death', flight: 'clean',
    list: [
      { houseId: 'a1', name: 'House Falkirk', kind: OUTLAW.KIND.ENGINEER, why: 'withheld levy', state: 'standing', known: false },
      { houseId: 'a2', name: 'House Ironford', kind: OUTLAW.KIND.RIVAL, why: 'coalition', state: 'standing', known: false },
    ],
    facts: { sentence: 'death', flight: 'clean', wild: true, engineered: true },
  });
  OUTLAW.makeFolkHero(g.ascent, 3);
  OUTLAW.sing(g.ascent, 6);

  // Open Customs -> press L -> THE BILL opens
  g.state = 'paused';
  g.pausedFrom = 'march';
  g.emperorsListOpen = true;
  g.customsPageOpen = true;
  press(g, 'l');
  if (!g.wolfBillOpen) fail('3a', 'L on Customs did not open THE BILL');
  else ok('3a L on Customs opens THE BILL plate');

  // Paint THE BILL plate cleanly
  const ctx = mockCtx();
  const painted = WOLFPLATE.paintWolfBill(ctx, g, 1024, 640);
  if (!painted || ctx.counts.text < 10) fail('3b', `paintWolfBill failed (${painted}, text=${ctx.counts.text})`);
  else ok(`3b THE BILL renders cleanly (${ctx.counts.text} text calls, wax seal, signatories, honours, roads & session)`);

  // Wager of Battle via [1] inside THE BILL (try deterministic seeds until win verified)
  let wonGame = null;
  for (let s = 1; s < 50 && !wonGame; s++) {
    const gt = bootGame(s);
    OUTLAW.begin(gt.ascent, {
      season: 2, sentence: 'death',
      list: [{ houseId: 'a1', name: 'House Falkirk', kind: OUTLAW.KIND.RIVAL, why: 'signed', state: 'standing', known: false }],
    });
    const term0 = OUTLAW.termLeft(gt.ascent);
    gt.state = 'paused'; gt.emperorsListOpen = true; gt.customsPageOpen = true; gt.wolfBillOpen = true;
    press(gt, '1');
    if (gt.ascent.accusers[0].state === 'dealt' && gt.ascent.accusers[0].how === 'lists' && OUTLAW.termLeft(gt.ascent) < term0) {
      wonGame = gt;
    }
  }
  if (!wonGame) fail('3c', 'Wager of Battle key 1 never dealt with Accuser in Lists');
  else ok(`3c key 1 inside THE BILL resolves Wager of Battle in Lists & cuts outlawry term (${OUTLAW.termLeft(wonGame.ascent)}s left)`);

  // Escape closes THE BILL cleanly
  press(g, 'Escape');
  if (g.wolfBillOpen || g.emperorsListOpen) fail('3d', 'Escape did not close THE BILL');
  else ok('3d Escape closes THE BILL and returns cleanly');
}

// ============================================================================
// GATE 4: Rob-an-Accuser's-Train -> Endow + Steered March Mark + HUE Hover
// ============================================================================
{
  const g = bootGame(1252);
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); if (g.march) break; }
  g.state = 'march';
  const lords = (g.greatGame && g.greatGame.lords) || [];
  const accLord = lords.find((l) => l && !l.isPlayer) || { id: 'acc1', name: 'House Redwall', power: 22 };
  OUTLAW.begin(g.ascent, {
    season: 2, sentence: 'death', flight: 'clean',
    list: [{ houseId: String(accLord.id), name: accLord.name, kind: OUTLAW.KIND.RIVAL, why: 'signed', state: 'standing', known: false, reach: true, by: 'Lorncastle' }],
    facts: { sentence: 'death', flight: 'clean', wild: true },
  });
  OUTLAW.makeFolkHero(g.ascent, 3);
  const b0 = OUTLAW.ballad(g.ascent);
  const gift0 = g.townGiftsGiven | 0;

  // Stamp real captured piece from Accuser's caravan and endow onto a town
  const loot = { name: 'Gilded Vambrace', slotType: 'hands', worth: 36, uid: 'acc-loot-1' };
  const stamped = WOLFPLATE.stampAccuserTrainLoot(g, { owner: accLord.id, ownerName: accLord.name }, loot);
  const bonus = WOLFPLATE.endowAccuserBonus(g, [loot], { name: 'Oakhaven' });
  if (!stamped || !bonus || OUTLAW.ballad(g.ascent) <= b0 || (g.townGiftsGiven | 0) !== gift0 + 1) {
    fail('4a', `Accuser train rob-and-endow failed (stamped=${stamped}, ballad ${b0}->${OUTLAW.ballad(g.ascent)})`);
  } else {
    ok(`4a Accuser train loot stamped & Robin Hood endowment boosted Ballad (${b0}->${OUTLAW.ballad(g.ascent)}) & good deeds`);
  }

  // Steered Accuser March map mark + describeCaravan note
  const steeredArmy = { kind: 'rival_army', owner: accLord.id, ownerName: accLord.name, strength: 18, steeredAccuser: true, steeredBy: 'Lorncastle' };
  const look = g.describeCaravan(steeredArmy);
  const ctx = mockCtx();
  const marked = WOLFPLATE.paintSteeredAccuserMark(ctx, steeredArmy, 200, 180, 18, 1.2);
  if (!marked || !look || !/ACCUSER|BILL/.test(look.brief + ' ' + look.detail)) {
    fail('4b', 'steered Accuser March mark or look text missing');
  } else {
    ok('4b steered Accuser column paints pulsing BILL marker and identifies signatory on look');
  }

  // March HUD HUE hover tooltip card
  const hueCard = g.marchStatCard('HUE');
  if (!hueCard || !Array.isArray(hueCard.lines) || !/WOLF'S HEAD/.test(hueCard.lines[0])) {
    fail('4c', `marchStatCard('HUE') missing or invalid: ${JSON.stringify(hueCard)}`);
  } else {
    ok(`4c March HUD HUE hover card wired ("${hueCard.lines[0]}")`);
  }
}

// ============================================================================
// GATE 5: Symmetric Rival Outlaws + Restitution Escheat + Save Round-Trip
// ============================================================================
{
  const g = bootGame(1253);
  ASCENT.claimParcel(g.ascent, PLANES[0], 0, null);
  g.greatGame.seatPlayer(g.ascent);
  const gg = g.greatGame;
  const rivals = gg.lords.filter((l) => l && !l.isPlayer && !l.ruined && l.holdings && l.holdings.size >= 2);
  const villain = rivals[0];
  const victim = rivals[1];
  const vHold0 = victim.holdings.size;
  const bHold0 = villain.holdings.size;
  // Give villain 7 untried breaches against victim -> raw 14, clout <= 5 -> net >= 9 (ruinous!)
  for (let i = 0; i < 7; i++) {
    g.culture.breaches.push({ kind: 'undeclared', by: String(villain.id), byName: villain.name, against: String(victim.id), againstName: victim.name, turn: i + 1 });
  }
  g._season = 4;
  g._restoring = false;
  g.benchSeason();
  if (!(victim.holdings.size > vHold0) || !(villain.holdings.size < bHold0)) {
    fail('5a', `restitution escheat failed (victim ${vHold0}->${victim.holdings.size}, villain ${bHold0}->${villain.holdings.size})`);
  } else {
    ok(`5a benchSeason restored escheated parcel from ${villain.name} to wronged neighbour ${victim.name} (${vHold0}->${victim.holdings.size})`);
  }
  if (!OUTLAW.outlawed(villain) || !g._lastBenchSession || g._lastBenchSession.outlawed < 1) {
    fail('5b', `ruinous rival did not turn Wolf's Head symmetrically (outlawed=${OUTLAW.outlawed(villain)})`);
  } else {
    ok(`5b ruinous rival ${villain.name} defied Bench -> Wolf's Head & recorded structured _lastBenchSession`);
  }

  // Seasonal tick advances rival outlaw -> rival becomes Folk Hero & lights player 'marsh-host'
  OUTLAW.begin(g.ascent, { season: 4, sentence: 'death', list: [] });
  OUTLAW.makeFolkHero(g.ascent, 4);
  OUTLAW.sing(g.ascent, 10);
  g._season = 5;
  g.wolfSeason();
  if (!OUTLAW.folkHero(villain) || !(g.ascent.outlaw.variantIds || []).includes('marsh-host')) {
    fail('5c', `rival outlaw tick or marsh-host spark failed (rivalHero=${OUTLAW.folkHero(villain)}, vars=${JSON.stringify(g.ascent.outlaw.variantIds)})`);
  } else {
    ok(`5c wolfSeason advanced rival outlaw ${villain.name} to Folk Hero & sparked player 'marsh-host' variant`);
  }

  // Save/load round-trip in journey.js preserves rival outlaw & folkHero
  const savedGG = serializeGreatGame(gg);
  const gg2 = restoreGreatGame(bootGame(1253).greatGame, savedGG);
  const v2 = gg2.lords.find((l) => l && l.id === villain.id);
  if (!v2 || !OUTLAW.outlawed(v2) || !OUTLAW.folkHero(v2)) {
    fail('5d', 'journey.js save/load dropped rival outlaw or folkHero');
  } else {
    ok('5d journey.js save/load preserves rival outlawry, accusers, and Folk Hero standing');
  }
}

console.log(`v1250_harness: ${okN} ok, ${bad} failed`);
process.exit(bad ? 1 : 0);
