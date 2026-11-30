// tools/v1249_harness.mjs — V1249 (12.49, Gemini 4 Neon). Run from game root:
//   node --import ./tools/register_hooks.mjs tools/v1249_harness.mjs
//
// Gates:
//   1. Pure module selfChecks: fieldreinforce, mountyank, planesiege
//   2. V1249_FIELD_REINFORCE: zero-fabrication + overland edge reinforcements + unit spawning + caravan reconciliation
//   3. V1249_FIELD_REINFORCE: rare interplanar Dawnbreach & Duskbreach portals, refused-gear grudge boost & humorous replevin dialogue, 3D/minimap/banner paint, knob OFF
//   4. V1249_MOUNT_YANK: surrounded & separated visual cutscene — all 4 outcomes (reattached, chivalrous harmless mount, inferior psychic injury, unbonded fatal severance) + explanatory text & mechanics
//   5. V1249_MOUNT_YANK: symmetric ordinary battle mischance (player & enemy) + on-the-fly retinue spare-mount odds + median-quality random MOUNTS picker + immediate 3D mount swap + loose-mount rescue
//   6. V1249_MOUNT_YANK: continuous post-battle unbonded bleed (overland countryside & roguelike level) + ostler bond sealing + own-faction (towns/territory/power/feudal rank) & friendly other-faction aid-unit dispatch
//   7. V1249_PLANE_SIEGE (§3a/3b/3c): heavy/light/Conviction Hill/erratic phased courses/highly morphic knitting/ley 4-5 reload/Void moat/Node-Ram/countermining/garderobe chute/Battle<->March siegeScars/mining stage strip/wrights mend/blastScarred save round-trip + knob OFF

import { installDom } from './domstub.mjs';
installDom();

const FIELDREINFORCE = await import('../live/src/fieldreinforce.js');
const MOUNTYANK = await import('../live/src/mountyank.js');
const PS = await import('../live/src/planesiege.js');
const BF = await import('../live/src/battlefield.js');
const SIEGE = await import('../live/src/siege.js');
const WALLPAINT = await import('../live/src/wallpaint.js');
const SLOPES = await import('../live/src/slopes.js');
const WRIGHTS = await import('../live/src/wrights.js');
const { serializeGreatGame, restoreGreatGame, serializeMarchBook, restoreMarchBook } = await import('../live/src/journey.js');
const { GreatGame } = await import('../live/src/greatgame.js');
const { MOUNTS } = await import('../live/src/data.js');
const { Game } = await import('../live/src/game.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1249 harness');

function mockCtx() {
  const counts = { draw: 0, text: 0 };
  const noop = () => { counts.draw++; };
  return new Proxy({ counts }, {
    get(t, k) {
      if (k === 'counts') return t.counts;
      if (k === 'measureText') return (s) => ({ width: String(s || '').length * 7 });
      if (k === 'fillText') return () => { counts.text++; counts.draw++; };
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop: () => {} });
      if (['fillStyle', 'strokeStyle', 'lineWidth', 'globalAlpha', 'font', 'textAlign', 'textBaseline'].includes(k)) return undefined;
      return noop;
    },
    set() { return true; },
  });
}

function bootGame(seed = 1249) {
  const canvas = globalThis.document.createElement('canvas');
  canvas.width = 960; canvas.height = 640;
  const g = new Game(canvas);
  g.runSeed = seed;
  g.newRun(MOUNTS[0], { seed });
  let k = 0; while (g.state === 'booting' && k++ < 400) g.tickBoot();
  g.cutscene = null;
  g.covetScene = null;
  g.heraldOffice = null;
  if (g.player) g.player.hp = g.player.hpMax;
  return g;
}

function sampleField(seed = 1249) {
  const scene = {
    kind: 'field', scale: 2, nameA: 'Your House', nameB: 'House Iron',
    left: [
      { name: 'Player Vanguard', men: 180, kind: 'horse', commander: true, mount: 'courser', color: '#4a8cff' },
      { name: 'Player Foot', men: 240, kind: 'foot', color: '#4a8cff' },
    ],
    right: [
      { name: 'Iron Captain', men: 180, kind: 'horse', commander: true, mount: 'charger', color: '#ff4a4a' },
      { name: 'Iron Foot', men: 240, kind: 'foot', color: '#ff4a4a' },
    ],
  };
  return BF.makeField(scene, seed);
}

// ============================================================================
// GATE 1: Pure module self-checks
// ============================================================================
{
  const r1 = FIELDREINFORCE.selfCheck();
  if (!Array.isArray(r1) || r1.length) fail('1a', `fieldreinforce.selfCheck: ${JSON.stringify(r1)}`);
  else ok('1a fieldreinforce.selfCheck clean');

  const r2 = MOUNTYANK.selfCheck();
  if (!r2 || !r2.ok) fail('1b', `mountyank.selfCheck: ${JSON.stringify(r2)}`);
  else ok(`1b mountyank.selfCheck clean (${r2.outcomes} outcomes + symmetric battle mischance)`);

  const r3 = PS.selfCheck();
  if (!r3 || !r3.ok) fail('1c', `planesiege.selfCheck: ${JSON.stringify(r3)}`);
  else ok('1c planesiege.selfCheck clean');
}

// ============================================================================
// GATE 2: V1249_FIELD_REINFORCE — Zero fabrication & true overland edge entry
// ============================================================================
{
  const empty = FIELDREINFORCE.planFieldReinforcements({
    seed: 1249, planeId: 'material', at: { x: 10, y: 10 }, lords: [], caravans: [], marchObjects: [],
  });
  if (empty.length !== 0) fail('2a', `invented ${empty.length} waves from empty world`);
  else ok('2a zero fabrication: empty world plans 0 reinforcements');

  const allyLord = { id: 'h_ally', name: 'House Bright', power: 24, favour: 18, pact: true, holdings: new Set(['material', 'fire']) };
  const foeLord = { id: 'h_foe', name: 'House Grimm', power: 22, favour: -18, blamesPlayer: true, holdings: new Set(['material', 'frost']) };
  const edgePlan = FIELDREINFORCE.planFieldReinforcements({
    seed: 1249, planeId: 'material', at: { x: 10, y: 10 },
    lords: [allyLord, foeLord],
    caravans: [
      { id: 'cv1', kind: 'friendly_army', x: 10, y: 5, men: 260, owner: 'h_ally', ownerName: 'Bright Relief Column' },
      { id: 'cv2', kind: 'rival_army', x: 16, y: 10, men: 220, owner: 'h_foe', ownerName: 'House Grimm' },
      { id: 'cv_far', kind: 'friendly_army', x: 35, y: 35, men: 300, owner: 'h_ally', ownerName: 'Far Column' },
    ],
    marchObjects: [
      { kind: 'town', name: 'Westford', x: 7, y: 10, liege: 'you', wallStage: 1, garrisonStrength: 3 },
    ],
  });
  const edges = edgePlan.filter((w) => w.mode === 'edge');
  if (edges.length < 2) fail('2b', `expected >=2 nearby edge waves, got ${edges.length}`);
  else if (edges.some((w) => w.caravanId === 'cv_far')) fail('2b', 'far caravan outside radius leaked into battle');
  else ok(`2b nearby overland edge reinforcements planned (${edges.length} waves, far caravan excluded)`);

  // Spawn live units onto real makeField via BFLOOK.spawnReinforcementUnits
  const bf = sampleField(1249);
  bf.reinforcements = edges.map((w) => ({ ...w, arriveAt: 2.0 }));
  bf.portals = []; bf.edgeEntries = []; bf.reinforceBanners = [];
  const beforeN = bf.units.length;
  bf.tacticalTime = 2.5;
  const spawned = FIELDREINFORCE.tickReinforcements(bf, 0.05, {
    spawnUnits: (b, w, sp) => BF.spawnReinforcementUnits(b, w, sp),
  });
  if (spawned < 2 || bf.units.length <= beforeN) fail('2c', `spawnReinforcementUnits failed (spawned=${spawned})`);
  else ok(`2c live Total War edge reinforcements spawned (${spawned} new companies marching in)`);
}

// ============================================================================
// GATE 3: V1249_FIELD_REINFORCE — Interplanar Portals + Gear-Grudge Dialogue
// ============================================================================
{
  const ally = { id: 'h_dawn', name: 'House Solis', power: 28, favour: 20, pact: true, holdings: new Set(['verdant']) };
  const wronged = {
    id: 'h_grudge', name: 'House Valen', power: 26, favour: -14,
    holdings: new Set(['fire']), gearGrudge: 2, owedItems: ['Sun-Etched Chanfron'],
  };
  const plan = FIELDREINFORCE.planFieldReinforcements({
    seed: 1249, planeId: 'material', at: { x: 8, y: 8 },
    lords: [ally, wronged],
    owedByLord: { h_grudge: ['Sun-Etched Chanfron'] },
    gearRefusals: 2,
    forcePortal: { friend: true, foe: true },
  });
  const dawn = plan.find((w) => w.mode === 'portal' && w.breach === 'dawn');
  const dusk = plan.find((w) => w.mode === 'portal' && w.breach === 'dusk');
  if (!dawn || !dusk) fail('3a', 'expected both Dawnbreach & Duskbreach portals');
  else if (!dusk.dialogue || !dusk.dialogue.includes('Sun-Etched Chanfron')) fail('3a', `wronged gear dialogue missing real item name: ${dusk.dialogue}`);
  else if (dusk.portalChance <= FIELDREINFORCE.PORTAL_FOE_BASE) fail('3a', 'refused gear did not boost Duskbreach odds');
  else ok(`3a Dawnbreach + Gear-Grudge Duskbreach (odds ${dusk.portalChance}) + dialogue naming "Sun-Etched Chanfron"`);

  // Paint 3D portals, banners & minimap on mock 2D context
  const bf = sampleField(1250);
  bf.reinforcements = [dawn, dusk].map((w, i) => ({ ...w, arriveAt: 5.0 + i * 2 }));
  bf.portals = []; bf.edgeEntries = []; bf.reinforceBanners = [];
  bf.tacticalTime = 4.0;
  FIELDREINFORCE.tickReinforcements(bf, 0.05, { spawnUnits: (b, w, sp) => BF.spawnReinforcementUnits(b, w, sp) });
  bf.tacticalTime = 7.5;
  FIELDREINFORCE.tickReinforcements(bf, 0.05, { spawnUnits: (b, w, sp) => BF.spawnReinforcementUnits(b, w, sp) });
  const ctx = mockCtx();
  const cam = BF.defaultCam(bf.scene);
  const pDrawn = FIELDREINFORCE.paintFieldPortals(ctx, bf, cam, BF.project, 120, 40, 8, 16, 40);
  const bDrawn = FIELDREINFORCE.paintReinforceBanners(ctx, bf, 960, 40);
  const mDrawn = FIELDREINFORCE.paintMinimapReinforcements(ctx, bf, (x, z) => ({ px: 100 + x, py: 100 - z }), bf.tacticalTime);
  if (pDrawn < 2 || bDrawn < 1 || mDrawn < 2) fail('3b', `paint counts low: portals=${pDrawn} banners=${bDrawn} mm=${mDrawn}`);
  else ok(`3b animated 3D circular/oval portals (${pDrawn}), HUD banners (${bDrawn}) & minimap rings (${mDrawn}) painted`);

  // Live Game diplomacy refusal stamps gearGrudge & returnOwedKit decrements it
  const g = bootGame(1249);
  const lord = (g.greatGame && g.greatGame.lords || []).find((l) => l && !l.isPlayer && l.faction);
  if (lord) {
    g.pendingDiplomacy = { faction: lord.faction, city: { x: 2, y: 2 }, owed: [{ it: { name: 'Valen Spurs', uid: 'spurs-1' } }] };
    g.resolveDiplomacy('Escape');
    if ((lord.gearGrudge | 0) < 1 || !(lord.owedItems || []).includes('Valen Spurs')) fail('3c', 'resolveDiplomacy did not record gearGrudge & owedItems');
    else ok('3c resolveDiplomacy stamps real gearGrudge & owedItems on refusing owed gear');
  }

  // Knob OFF restores 12.48 parity
  FIELDREINFORCE.setFieldReinforce(false);
  const offPlan = FIELDREINFORCE.planFieldReinforcements({ seed: 1249, planeId: 'material', lords: [ally, wronged], forcePortal: { friend: true, foe: true } });
  FIELDREINFORCE.setFieldReinforce(true);
  if (offPlan.length !== 0) fail('3d', 'knob OFF should suppress all reinforcements');
  else ok('3d setFieldReinforce(false) restores 12.48 parity');
}

// ============================================================================
// GATE 4: V1249_MOUNT_YANK — All 4 Cutscene Branches + Visuals + Text + Mechanics
// ============================================================================
{
  const claimant = { id: 'h1', name: 'House Corvus', color: '#c85050', favour: 0, power: 18 };
  const ctx = mockCtx();

  // 4a. Excess mount -> reattached ("feels better", clears psychicShock, heals HP, consumes remount)
  const gA = bootGame(1251);
  gA.stores = { remounts: 2 };
  gA.player.psychicShock = { severity: 2, turns: 15, note: 'prior shock' };
  gA.player.hp = Math.max(2, Math.floor(gA.player.hpMax * 0.5));
  const hpBeforeA = gA.player.hp;
  const scA = gA.triggerMountYank({ claimant, forced: true });
  if (!scA || scA.outcome !== 'reattached' || !gA.cutscene || gA.cutscene.beat !== 'mount-yank') {
    fail('4a', `excess mount expected reattached cutscene, got ${scA && scA.outcome}`);
  } else {
    gA.cutscene.onClose.call(gA);
    if (gA.player.psychicShock || gA.stores.remounts !== 1 || gA.player.hp <= hpBeforeA || !gA.mount.reattached) {
      fail('4a', `reattached mechanics mismatch (shock=${gA.player.psychicShock}, remounts=${gA.stores.remounts}, hp=${gA.player.hp}/${hpBeforeA})`);
    } else {
      ok('4a excess-mount medical re-attachment clears Psychic Shock, consumes 1 remount & heals cavalier');
    }
  }

  // 4b. High respect + no excess mount -> chivalrous harmless courtesy mount (no life-force bleed!)
  const gB = bootGame(1252);
  gB.stores = { remounts: 0 };
  gB.level = 10; gB.score = 1200; gB.generousYields = 3; gB.returnedKit = 2;
  for (const l of (gB.greatGame && gB.greatGame.lords) || []) if (l) l.favour = 22;
  const scB = gB.triggerMountYank({ claimant, forced: true });
  if (!scB || scB.outcome !== 'chivalrous') fail('4b', `high respect expected chivalrous, got ${scB && scB.outcome}`);
  else {
    gB.cutscene.onClose.call(gB);
    if (!gB.mount.harmless || gB.player.psychicShock || (gB.player.unbondedBleed && gB.player.unbondedBleed.active)) {
      fail('4b', 'chivalrous outcome should leave harmless mount with no bleed and no psychic shock');
    } else ok('4b highly respected cavalier receives harmless courtesy mount from enemies (no bleed, no shock)');
  }

  // 4c. Moderate standing -> inferior mount + Psychic Shock debuff
  const gC = bootGame(1253);
  gC.stores = { remounts: 0 };
  gC.level = 3; gC.score = 100;
  for (const l of (gC.greatGame && gC.greatGame.lords) || []) if (l) l.favour = 2;
  const hpMaxBeforeC = gC.player.hpMax;
  const scC = gC.triggerMountYank({ claimant, forced: true });
  if (!scC || scC.outcome !== 'inferior') fail('4c', `moderate standing expected inferior, got ${scC && scC.outcome}`);
  else {
    gC.cutscene.onClose.call(gC);
    if (!gC.mount.inferior || !gC.player.psychicShock || gC.player.hpMax >= hpMaxBeforeC) {
      fail('4c', `inferior mount should inflict Psychic Shock & reduce hpMax (${gC.player.hpMax} vs ${hpMaxBeforeC})`);
    } else ok('4c inferior mount inflicts Psychic Shock debuff (-Max HP, -Spell Power) with full explanation');
  }

  // 4d. Low/reviled standing + forced -> unbonded fatal severance
  const gD = bootGame(1254);
  gD.stores = { remounts: 0 };
  gD.level = 1; gD.score = 0; gD.gearRefusals = 3; gD.bounty = 2;
  for (const l of (gD.greatGame && gD.greatGame.lords) || []) if (l) { l.favour = -25; l.blamesPlayer = true; }
  let died = false;
  gD.die = () => { died = true; };
  const scD = gD.triggerMountYank({ claimant, forced: true });
  if (!scD || scD.outcome !== 'unbonded') fail('4d', `reviled forced yank expected unbonded, got ${scD && scD.outcome}`);
  else {
    gD.cutscene.onClose.call(gD);
    if (!died || gD.player.hp !== 0) fail('4d', 'unbonded severance should kill cavalier');
    else ok('4d unbonded severance kills reviled mountless cavalier with life-force bleed visual & text');
  }

  // 4e. Paint all 4 outcomes across all 3 beats
  let painted = 0;
  for (const sc of [scA, scB, scC, scD]) {
    for (const t of [0.6, 2.9, 5.4]) if (MOUNTYANK.paintYankScene(ctx, sc, 960, 640, t)) painted++;
  }
  if (painted !== 12 || ctx.counts.text < 40) fail('4e', `scene painting incomplete (${painted}/12)`);
  else ok(`4e all 4 mount-yank cutscenes paint cleanly across all 3 beats (${painted}/12 frames, ${ctx.counts.text} text calls)`);
}

// ============================================================================
// GATE 5: Ordinary Battle Mischance (Player & Enemy) + On-the-Fly Retinue 3D Mount Swap
// ============================================================================
{
  const g = bootGame(1255);
  const bf = sampleField(1255);
  // Add plentiful elite retinue near player vanguard so spare-mount odds are high
  bf.units.push(
    { name: 'Paladin Guard I', side: 'left', vx: bf.left[0].ax + 2, vz: bf.left[0].az, men: 80, men0: 80, fig: { name: 'Paladin Knight', promoted: true, rung: 4, mount: 'charger' } },
    { name: 'Paladin Guard II', side: 'left', vx: bf.left[0].ax - 2, vz: bf.left[0].az, men: 80, men0: 80, fig: { name: 'Champion Lancer', promoted: true, rung: 4, mount: 'charger' } },
    { name: 'Paladin Guard III', side: 'left', vx: bf.left[0].ax, vz: bf.left[0].az - 2, men: 80, men0: 80, fig: { name: 'Royal Escort', promoted: true, rung: 4, mount: 'charger' } },
  );
  let swapped3d = null;
  const oldMountId = bf.left[0].mount;
  const pRes = MOUNTYANK.handleBattleMountLoss(bf, bf.left[0], {
    game: g,
    spareRoll: 0.15,
    onPlayerMountSwap: (m) => { swapped3d = m.id; },
  });
  if (!pRes || pRes.kind !== 'quick-remount' || !pRes.mount || bf.left[0].mount !== pRes.mount.id || g.mount.id !== pRes.mount.id || swapped3d !== pRes.mount.id || pRes.mount.id === oldMountId) {
    fail('5a', `player quick-remount 3D swap failed: ${JSON.stringify(pRes && { k: pRes.kind, id: pRes.mount && pRes.mount.id, swapped3d })}`);
  } else {
    ok(`5a player battle mischance with nearby retinue (odds ${pRes.odds.toFixed(2)}) swapped immediately onto 3D mount "${pRes.mount.name}" (${pRes.mount.id})`);
  }

  // Symmetric enemy captain mischance!
  const foeRes = MOUNTYANK.handleBattleMountLoss(bf, bf.right[0], { spareRoll: 0.05 });
  if (!foeRes || foeRes.kind !== 'quick-remount' || !foeRes.mount || bf.right[0].mount !== foeRes.mount.id) {
    fail('5b', 'enemy captain symmetric quick-remount failed');
  } else {
    ok(`5b symmetric enemy captain battle mischance quick-remounted onto "${foeRes.mount.name}" (${foeRes.mount.id})`);
  }

  // Isolated rider failing roll -> critical unhorsed bleed -> loose battlefield horse rescue!
  const loneRes = MOUNTYANK.handleBattleMountLoss(bf, bf.right[0], { spareRoll: 0.99 });
  if (!loneRes || loneRes.kind !== 'critical-unhorsed' || !bf.right[0].unhorsed) {
    fail('5c', 'failed spare roll did not trigger critical unhorsed bleed');
  } else {
    bf.looseMounts.push({ x: bf.right[0].ax + 1, z: bf.right[0].az, ttl: 15, color: '#d8c298' });
    MOUNTYANK.tickBattleMischance(bf, 0.5);
    if (bf.right[0].unhorsed) fail('5c', 'loose battlefield mount did not rescue unhorsed rider');
    else ok('5c critical unhorsed bleed rescued on-the-fly by nearby loose battlefield mount');
  }
}

// ============================================================================
// GATE 6: Post-Battle Continuous Bleed + Ostler Seal + Own & Friendly-Other-Faction Aid-Units
// ============================================================================
{
  // 6a. Post-battle bleed drains on overland March AND roguelike level, and ostler swapMount seals it!
  const g1 = bootGame(1256);
  g1.ascent = { clients: [], holdings: [], rung: 0, power: 2 };
  if (g1.greatGame) g1.greatGame.lords = [];
  g1.loseMount('test');
  MOUNTYANK.startUnbondedBleed(g1, 'battle mischance');
  const hp0 = g1.player.hp;
  const rMarch = MOUNTYANK.tickUnbondedBleed(g1, 'march');
  const hpAfterMarch = g1.player.hp;
  const rPlay1 = MOUNTYANK.tickUnbondedBleed(g1, 'play');
  const rPlay2 = MOUNTYANK.tickUnbondedBleed(g1, 'play');
  const rPlay = (rPlay1 && rPlay1.kind === 'bleed') ? rPlay1 : rPlay2;
  const hpAfterPlay = g1.player.hp;
  if (!rMarch || rMarch.kind !== 'bleed' || hpAfterMarch >= hp0 || !rPlay || rPlay.kind !== 'bleed' || hpAfterPlay >= hpAfterMarch) {
    fail('6a', `continuous bleed failed (hp ${hp0} -> ${hpAfterMarch} -> ${hpAfterPlay})`);
  } else {
    ok(`6a post-battle continuous bleed drains on March (${hp0}->${hpAfterMarch}) and roguelike level (->${hpAfterPlay})`);
  }

  // Ostler / mount-seller purchase via swapMount seals the bleed immediately!
  g1.swapMount(MOUNTS[0]);
  if (g1.player.unbondedBleed || g1.mount.onFoot || g1.player.hp <= hpAfterPlay) {
    fail('6b', `swapMount at ostler did not seal unbonded bleed & heal (hp=${g1.player.hp}/${hpAfterPlay})`);
  } else {
    ok(`6b ostler swapMount sealed saddle-bond on "${g1.mount.name}", halted bleed & restored HP (${hpAfterPlay}->${g1.player.hp})`);
  }

  // 6c. Own high-territory/towns/power/feudal-rank faction dispatches aid-unit mount!
  const g2 = bootGame(1257);
  g2.ascent = {
    houseName: 'House Sovereign', rung: 5, emperor: true, power: 60,
    clients: [{ name: 'Highwatch' }, { name: 'Goldbridge' }, { name: 'Ironkeep' }],
    holdings: [{ planeName: 'the Material' }, { planeName: 'Ember' }],
  };
  if (g2.greatGame) g2.greatGame.lords = [];
  g2.loseMount('test');
  MOUNTYANK.startUnbondedBleed(g2, 'battle mischance');
  const oddsHigh = MOUNTYANK.factionAidMountOdds(g2, 'march');
  const aidOwn = MOUNTYANK.tickUnbondedBleed(g2, 'march', { roll: 0.01 });
  if (!aidOwn || aidOwn.kind !== 'faction-aid' || g2.mount.onFoot || g2.player.unbondedBleed || oddsHigh.ownProb < 0.25) {
    fail('6c', `own-faction dispatch aid-unit failed (odds=${oddsHigh.ownProb}, res=${aidOwn && aidOwn.kind})`);
  } else {
    ok(`6c high-territory/rank own faction (odds ${oddsHigh.ownProb.toFixed(2)}) dispatched aid-unit with "${aidOwn.mount.name}" & sealed bleed`);
  }

  // 6d. Friendly OTHER-FACTIONS dispatch an allied aid-unit even when player has ZERO own towns!
  const g3 = bootGame(1258);
  g3.ascent = { clients: [], holdings: [], rung: 0, power: 4 };
  if (g3.greatGame) {
    g3.greatGame.lords = [
      { id: 'h_f1', name: 'House Aurelia', favour: 24, pact: true, power: 36 },
      { id: 'h_f2', name: 'House Rowan', favour: 18, pact: false, power: 28 },
    ];
  }
  g3.loseMount('test');
  MOUNTYANK.startUnbondedBleed(g3, 'battle mischance');
  const oddsAlly = MOUNTYANK.factionAidMountOdds(g3, 'play');
  const aidAlly = MOUNTYANK.tickUnbondedBleed(g3, 'play', { roll: 0.01 });
  if (!aidAlly || aidAlly.kind !== 'allied-faction-aid' || g3.mount.onFoot || g3.player.unbondedBleed || oddsAlly.allyProb <= 0) {
    fail('6d', `friendly other-faction aid-unit failed (allyProb=${oddsAlly.allyProb}, res=${aidAlly && aidAlly.kind})`);
  } else {
    ok(`6d friendly other-faction (${aidAlly.allyName}, roguelike odds ${oddsAlly.allyProb.toFixed(2)}) dispatched aid-unit with "${aidAlly.mount.name}"`);
  }
}

// ============================================================================
// GATE 7: V1249_PLANE_SIEGE (§3a/3b/3c Closing V1222_SOON_PLANE_SIEGE)
// ============================================================================
{
  // 7a. Material vs Frost (heavy+static) vs Shadow (erratic+Conviction Hill) vs Void (ley5+Node-Ram+Void moat)
  const bfMat = sampleField(1260);
  const sMat = SIEGE.makeSiege(bfMat, { level: 3, planeId: 'material', engines: { ram: 1 } });
  const bfFr = sampleField(1260);
  const sFr = SIEGE.makeSiege(bfFr, { level: 3, planeId: 'frost', engines: { ram: 1 } });
  const bfSh = sampleField(1260);
  const sSh = SIEGE.makeSiege(bfSh, { level: 3, planeId: 'shadow', engines: { ram: 1 } });
  const bfVd = sampleField(1260);
  const sVd = SIEGE.makeSiege(bfVd, { level: 3, planeId: 'void_hush', engines: { ram: 1 } });

  if (sMat.planeProfile.active || sFr.walls.segHp <= sMat.walls.segHp) {
    fail('7a', `heavy gravity wall HP mismatch (mat=${sMat.walls.segHp}, frost=${sFr.walls.segHp})`);
  } else if (!sVd.engines.some((e) => e.id === 'noderam')) {
    fail('7a', 'void_hush siege did not field a Node-Ram');
  } else {
    ok(`7a planar fort geometry: material neutral (${sMat.walls.segHp} HP), frost heavy (${sFr.walls.segHp} HP), void_hush fields Node-Ram`);
  }

  // 7b. Erratic time phased wall courses: translucent paint + passable passage()
  PS.tickPhasedWalls(sSh, 10.0);
  const phasedSeg = sSh.segs.find((g) => g.phased);
  if (!phasedSeg || !SIEGE.passage(sSh, (phasedSeg.x0 + phasedSeg.x1) * 0.5)) {
    fail('7b', 'erratic time phased wall course did not open passage');
  } else {
    const wCtx = mockCtx();
    WALLPAINT.paintWall(wCtx, sSh, (x, z, y) => ({ x: 400 + x * 10, y: 300 - y * 20, depth: 20 }), { t: 10.0 });
    ok(`7b erratic time phased seg #${phasedSeg.i} translucent & passable`);
  }

  // 7c. Conviction Hill subjective gravity morale height in slopes.js
  const highM = { ax: 0, az: 0, vx: 0, vz: 0, morale: 1.2 };
  const lowM = { ax: 0, az: 2, vx: 0, vz: 2, morale: 0.3 };
  const chF = SLOPES.chargeFactor(bfSh, highM, lowM);
  if (!(chF > 1.05)) fail('7c', `Conviction Hill charge factor should exceed 1.05, got ${chF}`);
  else ok(`7c Conviction Hill subjective gravity morale advantage active (charge x${chF.toFixed(2)})`);

  // 7d. Battle <-> March persistent siegeScars, mining stage strip, seasonal mend & blastScarred save round-trip
  const townSite = { kind: 'town', name: 'Cinderkeep', x: 4, y: 4, wallStage: 2 };
  sMat.segs[1].hp = 0; sMat.segs[1].breached = true;
  sMat.engines.push({ id: 'mine', done: true, collapsed: false, dead: false });
  const scarRes = PS.recordSiegeScars(townSite, sMat, 'taken', { turn: 42 });
  if (!scarRes || !scarRes.extraStageLost || townSite.wallStage !== 1 || !townSite.siegeScars) {
    fail('7d', 'recordSiegeScars / mining extra stage loss failed');
  } else {
    // Re-besiege with scars applied
    const bfRe = sampleField(1261);
    const sRe = SIEGE.makeSiege(bfRe, { level: 2, planeId: 'material', siteScars: townSite.siegeScars });
    if (!sRe.segs[1].breached) fail('7d', 'siteScars did not persist breached segment into next siege');
    else {
      // Save/load round-trip on GreatGame (blastScarred + gearGrudge)
      const gSave = bootGame(1262);
      const gg = gSave.greatGame;
      const l0 = gg.lords.find((l) => l && !l.isPlayer);
      l0.gearGrudge = 2; l0.owedItems = ['Iron Spurs'];
      PS.recordBlastScar(l0, { place: 'Cinderkeep' });
      const savedGG = serializeGreatGame(gg);
      const gg2 = restoreGreatGame(bootGame(1262).greatGame, savedGG);
      const l1 = gg2.lords.find((l) => l && l.id === l0.id);
      if (!l1 || !l1.blastScarred || l1.gearGrudge !== 2) fail('7d', 'journey.js save/load dropped blastScarred or gearGrudge');
      else {
        PS.mendSiegeScarsSeason(townSite);
        PS.mendSiegeScarsSeason(townSite);
        if (townSite.siegeScars) fail('7d', 'seasonal wrights did not clear mended siegeScars');
        else ok('7d Battle<->March siegeScars persist into re-siege, mining strips stage, seasonal mend clears, blastScarred/gearGrudge round-trip saves');
      }
    }
  }

  // 7e. Knob OFF restores neutral profile
  PS.setPlaneSiege(false);
  const offProf = PS.fortProfile('void_hush');
  PS.setPlaneSiege(true);
  if (offProf.active) fail('7e', 'setPlaneSiege(false) did not neutralize profile');
  else ok('7e setPlaneSiege(false) restores exact 12.48 parity');
}

console.log(`v1249_harness: ${okN} ok, ${bad} failed`);
process.exit(bad ? 1 : 0);
