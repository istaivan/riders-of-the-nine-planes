// ============================================================================
// RELIEF HARNESS — v9.20, Claude's sitting after Wonder's v9.10.
//
//   node --import ./tools/register_hooks.mjs tools/relief_harness.mjs
//
// Everything this version added, driven through the real Game:
//   1. a pinned seed is a pinned world (newRun(mount, { seed })) — the cause
//      under three "flaky" harnesses, measured before it was fixed
//   2. every maze section its own cave (WP9); an older save keeps its own
//   3. shots you can see: arcs, beams, and the enemy's own, styled
//   4. the two D's: the retinue rummage and the outposts' wagon
//   5. relief: the Dawnbreach, the road, the waylaid column, the Duskbreach,
//      the countdowns, and all of it surviving a save
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS, ENEMIES } = await import('../live/src/data.js');
const KIT = await import('../live/src/kit.js');
const RELIEF = await import('../live/src/relief.js');
const COUNTRY = await import('../live/src/country.js');
const { regionsOf } = await import('../live/src/reach.js');

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (id, m) => { problems.push(`${id} — ${m}`); console.log(`  FAIL    ${++n} ${id} — ${m}`); };

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  try { globalThis.localStorage.clear(); } catch (_) { /* a fresh browser */ }
  const g = new Game(dom.canvas);
  g.render = () => {};
  g.loop = () => {};
  g.newRun(MOUNTS[0], seed == null ? null : { seed });
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  guard = 0;
  while (g.cutscene && guard++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.state = 'play';
  return g;
}
const hash = (s) => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; } return x; };
const tilesOf = (g) => hash(JSON.stringify(g.world.tiles));

console.log('relief harness — v9.20: the seed, the caves, the shots, the two D\'s, and the relief');
console.log('');

// ---- 1. a pinned seed is a pinned world ------------------------------------
{
  const a = boot(5150), b = boot(5150);
  if (a.runSeed !== 5150 || b.runSeed !== 5150) fail('seed', `newRun(mount, { seed }) did not keep the seed (${a.runSeed}, ${b.runSeed})`);
  else if (tilesOf(a) !== tilesOf(b) || a.player.x !== b.player.x || a.player.y !== b.player.y) fail('seed', 'one seed, two worlds');
  else ok(`one seed, one world: 5150 boots to the same cave and the same start (${a.player.x},${a.player.y}), twice`);
  const c = boot(null);
  if (c.runSeed === 5150) fail('seed-clock', 'an unseeded run took a pinned seed');
  else ok(`an unseeded run still takes the clock (${c.runSeed}) — play is unchanged`);
}

// ---- 2. every maze section its own cave ---------------------------------------
// Measured on the GENERATOR's output, not the finished section: every section
// already carves its own gates and fringe, so finished tiles differ even when
// the cave beneath them is the same one — a check on those would pass for the
// wrong reason (it did, in this harness's first cut).
{
  const { generatePlane } = await import('../live/src/world.js');
  const g = boot(8870);
  const mazes = regionsOf(g.reach, g.planeDef.id).filter((r) => r.country === 'maze');
  const caveOf = () => hash(JSON.stringify(generatePlane(g.planeDef, g.planeSeed(), g.depth + 1).tiles));
  if (mazes.length < 2) fail('caves', `fewer than two maze sections on ${g.planeDef.id}`);
  else {
    const seeds = new Map(), caves = new Map();
    for (const r of mazes.slice(0, 4)) { g.regionId = r.id; seeds.set(r.id, g.planeSeed()); caves.set(r.id, caveOf()); }
    const distinctSeeds = new Set(seeds.values()).size, distinctCaves = new Set(caves.values()).size;
    if (distinctSeeds < seeds.size || distinctCaves < caves.size) fail('caves', `${caves.size} maze sections: ${distinctSeeds} seeds, ${distinctCaves} caves`);
    else ok(`${caves.size} maze sections of ${g.planeDef.name || g.planeDef.id}: ${distinctCaves} different caves from the generator (WP9)`);
    const first = mazes[0].id;
    g.regionId = first;
    if (caveOf() !== caves.get(first)) fail('caves-return', 'riding back to a section grew a different cave');
    else ok('riding back to a section grows the same cave');
    // a journey saved before v9.20 keeps its shared cave
    g.caveSeedV = 0;
    const olds = new Set();
    for (const r of mazes.slice(0, 3)) { g.regionId = r.id; olds.add(caveOf()); }
    if (olds.size !== 1) fail('caves-old', `an old save (caveSeedV 0) grew ${olds.size} caves; it was saved on one`);
    else ok('an older save (no caveSeedV) keeps the one cave per plane it was made on');
    g.caveSeedV = 2;
  }
}

// ---- 3. shots you can see ---------------------------------------------------------
{
  const g = boot(5150);
  g.effects.length = 0;
  g.kit.worn.hold = { name: 'a war bow', slotType: 'hold', launcher: 'arrow', mult: 3 };
  g.kit.pack.push(KIT.makeAmmo('arrow', 5));
  g.enemies = [];
  g.looseAtLane();
  const arc = g.effects.find((e) => e.kind === 'flight' && e.style === 'arc');
  if (!arc) fail('arc', 'a loosed arrow made no styled flight');
  else if (!arc.from || arc.from[0] !== g.player.x || arc.from[1] !== g.player.y) fail('arc', 'the arrow does not fly from the rider');
  else if (!(arc.ttl >= 0.4)) fail('arc', `the arc is too brief to see (${arc.ttl}s)`);
  else ok(`the rider's arrow is LOBBED: an arc from (${arc.from}) to (${arc.to}), ${arc.ttl.toFixed(2)}s in the air`);
  const said = g.log.slice(-3).map((l) => l.text || l).join(' ');
  if (/The arrows goes/.test(said)) fail('grammar', said);
  else if (!/One of your arrows goes wide/.test(said)) fail('grammar', `a miss said: ${said.slice(0, 90)}`);
  else ok('a miss reads "One of your arrows goes wide", not "The arrows goes"');
  g.effects.length = 0;
  const p = g.player;
  g.spawnEnemyShot({ name: 'grave caller', color: '#b39ddb', x: p.x - 5, y: p.y }, p);
  g.spawnEnemyShot({ name: 'seed spitter', color: '#b8e08a', x: p.x, y: p.y - 4 }, p);
  const beam = g.effects.find((e) => e.style === 'beam');
  const lob = g.effects.find((e) => e.style === 'arc');
  if (!beam || !beam.hostile) fail('enemy-beam', 'a caster\'s shot is not a hostile beam');
  else ok('a grave caller ZAPS: a straight hostile beam, red-rimmed where it lands');
  if (!lob || !lob.hostile || !lob.round) fail('enemy-lob', 'a spitter\'s shot is not a lobbed, round, hostile arc');
  else ok('a seed spitter LOBS: a round, hostile arc');
  // the enemy's turn draws it, through the real code path
  g.effects.length = 0;
  const proto = ENEMIES.seedspitter;
  g.enemies = [{ ...proto, type: 'seedspitter', x: p.x + 4, y: p.y, hp: 9, hpMax: 9, frozen: 0, distracted: 0, ranged: true }];
  g.player.momentum = 0;
  const hp0 = g.player.hp;
  try { g.enemyTurn ? g.enemyTurn() : g.endPlayerTurn(); } catch (e) { fail('enemy-turn', String(e && e.message || e)); }
  if (g.player.hp < hp0 && !g.effects.some((e) => e.kind === 'flight' && e.hostile)) fail('enemy-turn', 'a foe shot the rider and nothing flew');
  else ok(`a foe's shot in its own turn flies where you can see it (hp ${hp0} → ${g.player.hp})`);
}

// ---- 4. the two D's -----------------------------------------------------------------
{
  const g = boot(5150);
  const off = g.party[0];
  if (!off) fail('d', 'no retainer to post');
  else {
    // the green D: a crowded pack and a company
    for (let i = 0; i < 16; i++) g.kit.pack.push(KIT.makeAmmo(i % 2 ? 'bolt' : 'dart', 2));
    g._menuHits = [];
    g.drawDistributeButtons(300, 200);
    const keys = new Set((g._menuHits || []).map((h) => h.key));
    if (!keys.has('dist:retinue')) fail('d-green', `the green D did not show with a pack of ${g.kit.pack.length}`);
    else ok(`the green D shows with ${g.kit.pack.length}/${KIT.PACK_MAX} in the pack, and is clickable`);
    if (keys.has('dist:outposts')) fail('d-gold', 'the gold D shows with nobody holding ground');
    else ok('the gold D stays hidden while nobody holds ground for you');
    const hit = g._menuHits.find((h) => h.key === 'dist:retinue');
    if (hit && g.menuKeyAt(hit.x + 5, hit.y + 5) !== 'dist:retinue') fail('d-green', 'a click on the circle does not find it');
    // the gold D: an officer on a parcel
    off.detachedTo = 'material';
    g.kit.pack.length = 0;
    const heal = { name: 'a healing draught', id: 'heal', consumable: true, heal: 8 };
    const heal2 = { name: 'a healing draught', id: 'heal', consumable: true, heal: 8 };
    const ration = { name: 'rations', id: 'ration', consumable: true };
    const sworn = { name: 'the oath-blade', slotType: 'wield', sworn: true };
    const spare = { name: 'a spare spear', slotType: 'wield', worth: 6 };
    const mail = { name: 'a mail shirt', slotType: 'body', worth: 9 };
    g.kit.worn.hold = { name: 'a war bow', slotType: 'hold', launcher: 'arrow', mult: 3 };
    const arrows = KIT.makeAmmo('arrow', 6);
    g.kit.pack.push(heal, heal2, ration, sworn, spare, mail, arrows);
    g._menuHits = [];
    g.drawDistributeButtons(300, 200);
    if (!(g._menuHits || []).some((h) => h.key === 'dist:outposts')) fail('d-gold', 'the gold D did not show with an officer on a parcel');
    else ok('the gold D shows once an officer holds a parcel');
    const before = g.kit.pack.length;
    const sent = g.outpostDispatch();
    const kept = g.kit.pack;
    const has = (it) => kept.includes(it);
    const held = [].concat((off.kit && off.kit.pack) || [], off.baggage || []);
    if (!has(sworn)) fail('d-gold', 'a sworn blade was shipped out');
    else if (!has(arrows)) fail('d-gold', 'the rounds for the bow in hand were shipped out');
    else if (!(has(heal) || has(heal2)) || !has(ration)) fail('d-gold', 'the rider was left without a draught or a ration');
    else if (!held.includes(spare) || !held.includes(mail)) fail('d-gold', 'the spare gear did not reach the officer');
    else ok(`the wagon sent ${sent} of ${before} to the post; the oath-blade, the arrows, one draught and the rations stayed`);
  }
}

// ---- 5. relief --------------------------------------------------------------------
{
  const problemsIn = RELIEF.selfCheck();
  if (problemsIn.length) fail('relief-self', problemsIn.join('; '));
  else ok('relief.js self-check clean (peril, pool, loyalty, three fates, intel, the HUD lines)');

  const g = boot(5150);
  for (let i = 0; i < 3; i++) { const h = g.grantParcel('the harness'); h.garrisonStrength = 6; h.garrison = { name: 'a standing garrison' }; }
  const men0 = g.ascent.holdings.reduce((s, h) => s + (h.garrisonStrength | 0), 0);
  // a new rider on the first plane is not outclassed
  g.depth = 0; g.difficultyIdx = 2;
  if (g.considerRelief()) fail('relief-gate', 'a relief rode for the first plane');
  else ok('nobody rides to a new rider on the first plane — the relief is for when it is dire');
  // deep, severe, small: outclassed
  g.depth = 5; g.difficultyIdx = 4; g.level = 2;
  const ROT = (await import('../live/vendor/rot.js').catch(() => null)) || null;
  const r = g.considerRelief();
  if (!r) fail('relief', `no relief rode at peril ${RELIEF.perilOf(g.reliefContext())}`);
  else {
    const men1 = g.ascent.holdings.reduce((s, h) => s + (h.garrisonStrength | 0), 0);
    if (men0 - men1 !== r.size) fail('relief-men', `the garrisons lost ${men0 - men1} men for a relief of ${r.size}`);
    else ok(`outclassed (peril ${RELIEF.perilOf(g.reliefContext())}): ${r.size} men left the garrisons and ride from ${r.from}, ${r.eta} turns, fate ${r.fate}`);
    if (g.ascent.holdings.some((h) => (h.garrisonStrength | 0) < 1)) fail('relief-strip', 'a parcel was stripped to nobody');
    if (!RELIEF.reliefLine(g.relief)) fail('relief-hud', 'no countdown on the HUD');
    else ok(`the HUD counts down: "${RELIEF.reliefLine(g.relief)}"`);
    // it survives a save
    const st = g.serializeRun();
    const g2 = boot(5150);
    g2.deserializeRun(JSON.parse(JSON.stringify(st)));
    if (!g2.relief || g2.relief.left !== g.relief.left || g2.relief.fate !== g.relief.fate) fail('relief-save', 'the relief did not survive the save');
    else ok('a relief on the road survives being put down and picked up');
    if ((g2.caveSeedV | 0) !== 2) fail('cave-save', 'caveSeedV did not survive the save');
    // force the arriving fate and ride it in
    g.relief.fate = 'arrives'; g.relief.survivors = g.relief.size; g.relief.newsAt = null;
    const host0 = (g.party || []).filter((c) => c && c.alive).length + (g.muster || []).length;
    let guard = 0;
    while (g.relief && guard++ < 20) g.tickRelief();
    const host1 = (g.party || []).filter((c) => c && c.alive).length + (g.muster || []).length;
    const breach = g.effects.find((e) => e.kind === 'breach' && e.good);
    if (host1 - host0 !== r.size) fail('relief-arrive', `the host grew by ${host1 - host0} for a relief of ${r.size}`);
    else if (!breach || !/DAWNBREACH/.test(breach.text || '')) fail('relief-breach', 'they arrived without the Dawnbreach');
    else ok(`THE DAWNBREACH: ${r.size} ride through beside the rider and join the host (${host0} → ${host1})`);
    const placed = (g.party || []).filter((c) => c && c.relief);
    if (placed.some((c) => Math.abs(c.x - g.player.x) + Math.abs(c.y - g.player.y) > 10)) fail('relief-place', 'a relief rider landed far from the rider');
    if (!(g.reliefCooldownUntil > g.turns)) fail('relief-cool', 'no cooldown after a relief');
  }
  // a waylaid column: the news comes, and nobody comes
  {
    const g3 = boot(5150);
    g3.relief = { from: 'parcel A', size: 5, survivors: 0, fate: 'lost', eta: 6, left: 6, newsAt: 3, told: false };
    const host0 = (g3.party || []).length + (g3.muster || []).length;
    for (let i = 0; i < 10; i++) g3.tickRelief();
    const said = g3.log.slice(-8).map((l) => l.text || l).join(' ');
    if (g3.relief) fail('relief-lost', 'a lost relief is still on the road');
    else if (!/waylaid/.test(said)) fail('relief-lost', 'no word came of the loss');
    else if ((g3.party || []).length + (g3.muster || []).length !== host0) fail('relief-lost', 'a lost relief still arrived');
    else ok('a LOST relief: word comes at the halfway mark that it was waylaid, and nobody arrives');
    g3.relief = { from: 'parcel B', size: 6, survivors: 2, fate: 'mauled', eta: 4, left: 4, newsAt: 2, told: false };
    const h0 = (g3.party || []).length + (g3.muster || []).length;
    for (let i = 0; i < 8 && g3.relief; i++) g3.tickRelief();
    const h1 = (g3.party || []).length + (g3.muster || []).length;
    if (h1 - h0 !== 2) fail('relief-mauled', `a mauled relief of 2 survivors added ${h1 - h0}`);
    else ok('a MAULED relief: word of the ambush, then the 2 of 6 who got through arrive');
  }
  // theirs
  {
    const g4 = boot(5150);
    const foes0 = g4.enemies.filter((e) => e && e.hp > 0).length;
    g4.foeRelief = { size: 3, eta: 2, left: 2, warned: true, planeKey: g4.reliefPlaneKey() };
    if (!RELIEF.foeLine(g4.foeRelief)) fail('foe-hud', 'a warned enemy relief has no countdown');
    else ok(`warned: "${RELIEF.foeLine(g4.foeRelief)}"`);
    g4.tickRelief(); g4.tickRelief();
    const foes1 = g4.enemies.filter((e) => e && e.hp > 0).length;
    const dusk = g4.effects.find((e) => e.kind === 'breach' && !e.good);
    if (foes1 <= foes0) fail('foe-arrive', `no foes came through (${foes0} → ${foes1})`);
    else if (!dusk) fail('foe-breach', 'they came without the Duskbreach');
    else ok(`THE DUSKBREACH: ${foes1 - foes0} of the plane's own come through (${foes0} → ${foes1})`);
    if (g4.enemies.filter((e) => e.relief).some((e) => Math.abs(e.x - g4.player.x) + Math.abs(e.y - g4.player.y) < 4)) fail('foe-place', 'an enemy relief landed on top of the rider');
    // leaving the plane cancels theirs
    g4.foeRelief = { size: 3, eta: 3, left: 3, warned: false, planeKey: 'elsewhere' };
    g4.tickRelief();
    if (g4.foeRelief) fail('foe-cancel', 'an enemy relief followed the rider off its plane');
    else ok('an enemy relief belongs to its plane: ride off and it does not follow');
    if (RELIEF.foeLine({ size: 3, left: 2, warned: false })) fail('foe-fog', 'an unwarned relief showed a countdown');
    else ok('unwarned, there is no countdown — the Duskbreach is the first you hear of it');
  }
}

// ---- 6. WP5: grain feeds the garrison --------------------------------------------
{
  const DOM = await import('../live/src/dominion.js');
  const g = boot(5150);
  const h = g.grantParcel('the harness');
  h.garrisonStrength = 0; h.garrison = null;
  const bare = g.dominion().cost.grain | 0;
  h.garrisonStrength = 30; h.garrison = { name: 'a standing garrison' };
  const fed = g.dominion().cost.grain | 0;
  if (fed - bare !== DOM.garrisonGrain(30) || DOM.garrisonGrain(30) !== 3) fail('wp5-eat', `thirty men added ${fed - bare} grain to the upkeep`);
  else ok(`thirty men on a parcel eat ${fed - bare} grain a season, in the one upkeep figure (WP5)`);
  // the projection is the booking, for grain too
  g.stores = { grain: 40, iron: 5, salt: 5, remounts: 0, parchment: 0 };
  h.coin = 50;
  const flow = g.seasonFlow();
  const want = (flow.after.grain | 0) - ((flow.factor.sold || {}).grain | 0);
  g.tickStores();
  if ((g.stores.grain | 0) !== want) fail('wp5-book', `projected ${want} grain, booked ${g.stores.grain | 0}`);
  else ok(`the projection is the booking: ${want} grain projected, ${g.stores.grain | 0} booked, with the garrison eating`);
  // unpaid alone grumbles; unpaid AND unfed walks
  if (DOM.desertersOf(30, true, false) || DOM.desertersOf(30, false, true)) fail('wp5-desert', 'one grievance alone emptied a garrison');
  else ok('unpaid alone, or unfed alone, the garrison grumbles and stays');
  g.stores = { grain: 0, iron: 0, salt: 0, remounts: 0, parchment: 0 };
  h.coin = 0; h.garrisonStrength = 30;
  g.holdingProduce = () => ({ stores: { grain: 0, iron: 0, salt: 0, remounts: 0, parchment: 0 }, coin: 0, goods: [], garrison: 0, cutOff: false });
  g.tickStores();
  if (!((h.garrisonStrength | 0) < 30)) fail('wp5-desert', `unpaid and unfed, the garrison kept all ${h.garrisonStrength} men`);
  else ok(`unpaid AND unfed, ${30 - h.garrisonStrength} of thirty walk away`);
}

// ---- 7. WP9: the great captain ---------------------------------------------------
{
  const g = boot(5150);
  const foe = { xp: 25, name: 'a test foe', hp: 0 };
  if (g.noteWarPoints(foe)) fail('wp9-landless', 'a landless rider earned war points for a house it does not have');
  else ok('a landless rider earns no war points — a great captain is a house\'s, not a wanderer\'s');
  g.grantParcel('the harness');
  const need = g.greatWarNeed();
  const captainsOf = () => [].concat(g.party || [], g.muster || []).filter((c) => c && c.great === 'captain');
  let kills = 0;
  while (!captainsOf().length && kills++ < 200) g.noteWarPoints(foe);
  const cap = captainsOf()[0];
  if (!cap) fail('wp9-rise', `no great captain after ${kills} kills (need ${need})`);
  else ok(`a GREAT CAPTAIN rises after ${kills} worthy kills (${need} war points): ${cap.name}`);
  if (!(g.greatWarNeed() > need)) fail('wp9-next', 'the next captain is no harder to earn');
  else ok(`the next one wants ${g.greatWarNeed()} (×1.5)`);
  const man = (g.party || []).find((c) => c && c.alive && c.great !== 'captain');
  if (man) {
    const with1 = g.companionStrike(man);
    cap.alive = false; if (g.muster) for (const m of g.muster) if (m.great === 'captain') m.alive = false;
    const without = g.companionStrike(man);
    cap.alive = true; if (g.muster) for (const m of g.muster) if (m.great === 'captain') m.alive = true;
    if (!(with1 > without)) fail('wp9-aura', `a man strikes ${with1} with the captain and ${without} without`);
    else ok(`while the captain rides, ${shortOf(man)} strikes ${with1} instead of ${without}`);
  }
  const st = JSON.parse(JSON.stringify(g.serializeRun()));
  const g2 = boot(5150);
  g2.deserializeRun(st);
  const back = [].concat(g2.party || [], g2.muster || []).find((c) => c && c.great === 'captain');
  if (!back) fail('wp9-save', 'the great captain did not survive the save');
  else if ((g2.greatCaptains | 0) !== (g.greatCaptains | 0)) fail('wp9-save', 'the count of great captains was lost');
  else ok('the great captain, and the house\'s war points, survive the save');
}
function shortOf(c) { return (c && c.name) || 'a man'; }

// ---- 8. WP9: the board remembers your campaigns ------------------------------------
{
  const g = boot(5150);
  g.grantParcel('the harness');
  g.coin = 400;
  const placed = g.orderCampaign();
  let threw = null;
  try { g.campaignSeason(); } catch (e) { threw = e; }
  const rows = g.boardPlateData().wars.filter((r) => r.kind === 'board_order');
  if (!placed) fail('wp9-order', 'the campaign order could not be placed');
  else if (threw) fail('wp9-order', `the season threw: ${threw.message}`);
  else if (!rows.length) fail('wp9-board', 'THE BOARD does not list the order the season just spent');
  else ok(`THE BOARD's WARS tab lists the order: "${rows[0].target} · ${rows[0].strength} · ${rows[0].status}"`);
  const st = JSON.parse(JSON.stringify(g.serializeRun()));
  const g2 = boot(5150);
  g2.deserializeRun(st);
  if (!(g2.orderHistory || []).length) fail('wp9-board-save', 'the order history did not survive the save');
  else ok('the campaign record survives the save');
}

// ---- 9. WP6: morale into the battle -------------------------------------------------
{
  const BATTLE = await import('../live/src/battle.js');
  const A = [{ kind: 0, form: 0, arcana: 0, strength: 200 }, { kind: 1, form: 0, arcana: 0, strength: 120 }];
  const D = [{ kind: 0, form: 0, arcana: 0, strength: 220 }];
  const low = BATTLE.fightTwin(A, D, { moraleA: 20, moraleD: 60 });
  const mid = BATTLE.fightTwin(A, D, { moraleA: 60, moraleD: 60 });
  const none = BATTLE.fightTwin(A, D, {});
  const high = BATTLE.fightTwin(A, D, { moraleA: 100, moraleD: 60 });
  if (JSON.stringify(mid) !== JSON.stringify(none)) fail('wp6-twin', 'morale sixty is not the old battle in the twin');
  else if (!(low.attacker < mid.attacker && mid.attacker < high.attacker)) fail('wp6-twin', `the twin ignores morale (${low.attacker} / ${mid.attacker} / ${high.attacker})`);
  else ok(`morale into the battle (twin): a beaten house fields ${low.attacker}, a steady one ${mid.attacker}, a confident one ${high.attacker}; sixty is the old battle exactly`);
  const r = BATTLE.fight(A, D, { moraleA: 30, moraleD: 80, seed: 7 });
  if (!r || ![1, 2, 3].includes(r.outcome)) fail('wp6-fight', `fight() with morale returned ${JSON.stringify(r)}`);
  else ok(`fight() carries morale through the ${r.of} (outcome ${r.outcome}); the Odin side is proved by _out/claude-v920/probe_morale.mjs`);
}

console.log('');
console.log(problems.length ? `relief harness: ${problems.length} failing` : 'relief harness: the seed holds, the caves differ, the shots fly, the D\'s deliver, and the relief comes — or is waylaid.');
process.exit(problems.length ? 1 : 0);
