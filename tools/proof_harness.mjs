// ============================================================================
// PROOF HARNESS — resistances, through the real play paths. v9.50.
//
//   node --import ./tools/register_hooks.mjs tools/proof_harness.mjs
//
// Douglas, 2026-10-13: followers, enemies and rivals alike "on that
// ascending attempt to get resistances to attack types in their gear
// choices in the mid to late game", fed by towns, forges, artisans and
// Great Persons. proof.js holds the rules and its own self-check; this
// harness holds the WIRING to account: the rider struck and shot, a
// follower struck, foes that wear proof (and do not on the first roads),
// a forge's shelf, every house's season stamp, the field edge for both
// sides, and the save. Each check measures the thing the claim is about.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, ENEMIES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const COUNTRY = await import('../live/src/country.js');
const PROOF = await import('../live/src/proof.js');
const KIT = await import('../live/src/kit.js');
const { serializeGreatGame, restoreGreatGame } = await import('../live/src/journey.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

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
  return g;
}

function foe(type, x, y, depth = 1) {
  const p = ENEMIES[type];
  const sc = 1 + depth * 0.16;
  return {
    x, y, type, glyph: p.glyph, color: p.color, name: p.name,
    hp: 900, hpMax: 900, atk: Math.round(p.atk * sc), xp: p.xp, essence: p.essence,
    frozen: 0, conductive: !!p.conductive, arcana: p.arcana, ranged: !!p.ranged,
    charged: 0, chargeDmg: 0, chargeFromGraze: false,
  };
}

console.log('proof harness');

// ---- 0. the module ------------------------------------------------------------
{
  const sc = PROOF.selfCheck();
  if (sc.length) fail('0 self-check', sc.join('; ')); else ok('0 proof.js self-check');
}

// ---- 1. the rider, struck by an ember foe, with and without an ember coat -------
{
  const hurtWith = (coat) => {
    const g = boot(5001);
    g.state = 'play';
    const p = g.player;
    p.momentum = 1; p.hp = 999; p.hpMax = 999;
    if (p.buffs) { p.buffs.ward = 0; delete p.buffs.shield; }   // V1190: the Shells' descent shield soaks now; isolate it as the ward is
    if (coat) {
      const it = { slotType: 'cloak', kind: 'cloak', name: 'a test cloak', bonuses: { pf_ember: 40 } };
      KIT.wear(g.kit, it, 'cloak');
    }
    g.applyKit();
    g.party = []; g.companion = null;
    g.enemies = [foe('imp', p.x + 1, p.y, 6)];
    const before = p.hp;
    g.enemyTurn();
    return before - p.hp;
  };
  const bare = hurtWith(false), coated = hurtWith(true);
  if (!(bare > 0)) fail('1 rider struck', `the imp did not hit at all (${bare})`);
  else if (!(coated < bare)) fail('1 rider struck', `an ember-proof cloak took nothing off an ember blow (${coated} vs ${bare})`);
  else ok(`1 an ember-proof coat answers an ember blow (${bare} -> ${coated})`);
}

// ---- 2. the rider, shot: steel proof does not answer an arrow --------------------
{
  const shotWith = (bonuses) => {
    const g = boot(5002);
    g.state = 'play';
    const p = g.player;
    p.momentum = 0; p.hp = 999; p.hpMax = 999;
    if (p.buffs) { p.buffs.ward = 0; delete p.buffs.shield; }   // V1190: isolate the Shells' soak, as case 1
    if (bonuses) KIT.wear(g.kit, { slotType: 'cloak', kind: 'cloak', name: 'a test cloak', bonuses }, 'cloak');
    g.applyKit();
    g.party = []; g.companion = null;
    const archer = Object.entries(ENEMIES).find(([, d]) => d.ranged && !d.arcana) || Object.entries(ENEMIES).find(([, d]) => d.ranged);
    g.enemies = [foe(archer[0], p.x + 4, p.y, 6)];
    g.enemies[0].arcana = null;
    const before = p.hp;
    g.enemyTurn();
    return before - p.hp;
  };
  const bare = shotWith(null), steel = shotWith({ pf_steel: 40 }), shot = shotWith({ pf_shot: 40 });
  if (!(bare > 0)) fail('2 rider shot', `no shot landed (${bare})`);
  else if (steel !== bare) fail('2 rider shot', `steel proof answered an arrow (${steel} vs ${bare})`);
  else if (!(shot < bare)) fail('2 rider shot', `shot proof did nothing (${shot} vs ${bare})`);
  else ok(`2 shot proof answers the arrow, steel proof does not (${bare} / ${steel} / ${shot})`);
}

// ---- 3. a follower, struck, in his own proof --------------------------------------
{
  const g = boot(5003);
  const c = (g.party || []).find((m) => m && m.alive) || null;
  if (!c) fail('3 follower', 'no follower in the opening party');
  else {
    c.hp = c.hpMax = 999;
    const imp = foe('imp', c.x + 1, c.y, 6);
    const raw = 40;
    const bare = g.hurtCompanion(c, raw, imp);
    c.hp = c.hpMax;
    KIT.wear(c.kit, { slotType: 'cloak', kind: 'cloak', name: 'a test cloak', bonuses: { pf_ember: 40 } }, 'cloak');
    const coated = g.hurtCompanion(c, raw, imp);
    c.hp = c.hpMax;
    const untyped = g.hurtCompanion(c, raw);
    if (!(coated < bare)) fail('3 follower', `his ember proof took nothing off (${coated} vs ${bare})`);
    else if (untyped !== bare) fail('3 follower', `a blow with no striker was proofed (${untyped} vs ${bare})`);
    else ok(`3 a follower's proof answers the blow (${bare} -> ${coated}); an untyped blow is untouched`);
  }
}

// ---- 4. foes wear proof mid-to-late, never on the first roads; fame draws more ----
{
  const g = boot(5004);
  g.state = 'play';
  const count = (depth, elevate) => {
    g.depth = depth;
    if (elevate) { g.debugTestGrants = () => ({}); for (let i = 0; i < 5; i++) g.debugElevate(); }
    let worn = 0;
    for (let i = 0; i < 400; i++) {
      const e = foe('imp', 3 + (i % 40), 3 + Math.floor(i / 40), depth);
      g.damageEnemy(e, 5, '#fff', { noEnthusiasm: true });
      if (e.proof) worn++;
    }
    return worn;
  };
  const early = count(2, false), mid = count(12, false);
  const famous = count(12, true);
  if (early !== 0) fail('4 foes', `${early}/400 foes on the first roads wore proof`);
  else if (!(mid > 20)) fail('4 foes', `only ${mid}/400 foes at depth 12 wore proof`);
  else if (!(famous > mid)) fail('4 foes', `fame did not draw better-proofed foes (${famous} vs ${mid})`);
  else ok(`4 foes ascend: depth 2 ${early}/400, depth 12 ${mid}/400, a famous rider ${famous}/400`);
  // and a proofed foe takes less from the blow it is proof against
  const e = foe('imp', 5, 5, 12); e.proof = { steel: 40 };
  const hp0 = e.hp; g.damageEnemy(e, 50, '#fff', { noEnthusiasm: true, noArcana: true });
  const e2 = foe('imp', 6, 5, 12); e2.proof = null;
  const hp1 = e2.hp; g.damageEnemy(e2, 50, '#fff', { noEnthusiasm: true, noArcana: true });
  const tookProof = hp0 - e.hp, tookBare = hp1 - e2.hp;
  if (!(tookProof < tookBare)) fail('4 foe struck', `steel proof took nothing off (${tookProof} vs ${tookBare})`);
  else ok(`4 a steel-proof foe takes less from steel (${tookBare} -> ${tookProof})`);
}

// ---- 5. found gear ascends with depth ---------------------------------------------
{
  let shallow = 0, deep = 0;
  const rng = () => Math.random();
  for (let i = 0; i < 3000; i++) {
    const a = KIT.makeItem(rng, 2, { slotType: 'body', noJest: true });
    const b = KIT.makeItem(rng, 16, { slotType: 'body', noJest: true });
    if (a && PROOF.describeProof(a.bonuses).length) shallow++;
    if (b && PROOF.describeProof(b.bonuses).length) deep++;
  }
  const want = PROOF.proofChance(16) * 3000;
  if (shallow !== 0) fail('5 found gear', `${shallow} shallow pieces were proof`);
  else if (Math.abs(deep - want) > want * 0.25) fail('5 found gear', `deep proof ${deep}/3000, want ~${Math.round(want)}`);
  else {
    const it = KIT.makeItem(() => 0.5, 16, { slotType: 'body', noJest: true });
    ok(`5 found gear: depth 2 ${shallow}/3000, depth 16 ${deep}/3000 (~${Math.round(want)}); described as "${KIT.describeItem({ ...it, bonuses: { pf_rime: 12 } }).split(';')[0]}"`);
  }
}

// ---- 6. a forge's shelf ------------------------------------------------------------
// Measured first (_out/claude-v950/probe_forge.mjs): on default ground only a
// DEEP town quarries the iron a Forge needs; a Reach or farm town forges only
// where its surveyed ground has hills. So: find a deep town whose Forge works
// a rare, and a Reach town with none, and read their smiths' shelves.
{
  const g = boot(6006);
  g.state = 'march';
  let deep = null;
  for (let i = 0; i < 400 && !deep; i++) {
    for (const arcana of ['ember', 'rime', 'umbra', 'aether', 'verdure']) {
      const o = { kind: 'city', name: `Deepforge ${i}`, setting: 'deep', arcana, size: 'seat', townKey: `deep:probe:${i}:${arcana}`, x: 1, y: 1 };
      const y = COUNTRY.townYield(g.townRecordOf(o));
      if (y && y.craft && (y.craft.proof || []).length) { deep = { o, types: y.craft.proof }; break; }
    }
  }
  if (!deep) fail('6 forge', 'no deep town among 2000 worked a rare under a Forge');
  else {
    const shelf = { harness: [], _restocked: 0 };
    g.forgeProofStock(deep.o, shelf);
    const forged = shelf.harness.filter((it) => /-proof$/.test(it.name || ''));
    const right = forged.length && forged.every((it) => deep.types.some((t) => (it.bonuses[PROOF.PROOF_KEY[t]] | 0) > 0));
    const plain = { harness: [], _restocked: 0 };
    g.forgeProofStock({ kind: 'city', name: 'Plainford', setting: 'reach', arcana: 'verdure', size: 'town', townKey: 'reach:probe@2,2', x: 2, y: 2 }, plain);
    const again = { harness: [], _restocked: 0 };
    g.forgeProofStock(deep.o, again);
    if (!forged.length) fail('6 forge', `${deep.o.name} forges ${deep.types} and its smith stocks no proof`);
    else if (!right) fail('6 forge', 'a forged piece is proof against the wrong type');
    else if (plain.harness.length) fail('6 forge', 'a town with no Forge stocked forged proof');
    else if (again.harness.map((x) => x.name).join() !== shelf.harness.map((x) => x.name).join()) fail('6 forge', 'the same town and restock forged different pieces');
    else ok(`6 ${deep.o.name} (deep, ${deep.o.arcana}) forges ${deep.types}: "${forged[0].name}"; a forgeless town stocks none; seeded by the town`);
  }
}

// ---- 7. every house's season, and the field edge for both sides ------------------
{
  const g = boot(7007);
  const gg = g.greatGame;
  if (!gg) fail('7 season', 'no Great Game');
  else {
    g.sinewsSeason();
    const lords = (gg.lords || []).filter(Boolean);
    const stamped = lords.filter((l) => Array.isArray(l.proofForged) && 'advanced' in l).length;
    if (stamped !== lords.length) fail('7 season', `${stamped}/${lords.length} houses stamped with advanced + proofForged`);
    else ok(`7 the season stamps every house (${lords.length}) with its earned troops and forged proof`);
    const a = lords.find((l) => !l.isPlayer && gg.houseArcana(l).length);
    const b = lords.find((l) => l !== a && !l.isPlayer && gg.houseArcana(l).length);
    if (!a || !b) fail('7 edge', 'no two landed rivals');
    else {
      const foeArc = gg.houseArcana(b);
      a.proofLearned = [foeArc[0]];
      const edge = PROOF.proofEdge(gg.proofOfHouse(a), foeArc);
      const none = PROOF.proofEdge([], foeArc);
      if (!(edge > 0 && none === 0)) fail('7 edge', `edge ${edge} with proof, ${none} without`);
      else ok(`7 ${a.name}, proof against ${foeArc[0]}, has a +${edge}% edge on ${b.name}'s ground`);
      // the save keeps what a house has learned, and an old save restores none
      const saved = serializeGreatGame(gg);
      const fresh = boot(7007).greatGame;
      restoreGreatGame(fresh, saved);
      const back = (fresh.lords || []).find((l) => l && l.id === a.id);
      const old = JSON.parse(JSON.stringify(saved));
      for (const row of old.lords) delete row.proofLearned;
      const fresh2 = boot(7007).greatGame;
      restoreGreatGame(fresh2, old);
      const back2 = (fresh2.lords || []).find((l) => l && l.id === a.id);
      if (!back || (back.proofLearned || []).join() !== foeArc[0]) fail('7 save', `learned proof did not round-trip (${back && back.proofLearned})`);
      else if (!back2 || !Array.isArray(back2.proofLearned) || back2.proofLearned.length) fail('7 save', 'an older save did not restore an empty list');
      else ok('7 the save keeps learned proof; an older save restores none');
    }
  }
}

console.log(problems.length ? `PROOF HARNESS: ${problems.length} problem(s)` : 'PROOF HARNESS: all held');
process.exit(problems.length ? 1 : 0);
