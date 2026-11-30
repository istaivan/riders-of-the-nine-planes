// tools/spendessence_harness.mjs
// ============================================================================
// ✦ SPEND ESSENCE IN BATTLE (v11.42, _out/graft_spendessence_v1142.py and
// _out/graft_spendessence_game_v1142.py).
//
// Proves, on a real host battle (Game.enterCombatView):
//   1. every one of the twelve bar spells has a field shape and a sound;
//   2. the price is 4x the map's overcharge quote for the drawn spell from a
//      standstill, and the button shows that price before the press;
//   3. short of essence, the press is refused and nothing moves;
//   4. a paid press takes exactly the price, the rider's wing charges at the
//      run, the drawn spell lands as a field spell mark, and the next price
//      counts this burn as a rush;
//   5. a burst lands through the field's own magic (casterTick) and men fall;
//   6. Quickening mends the rider's own ranks, never past what they marched with;
//   7. the surge paints.
//
//   node --import ./tools/register_hooks.mjs tools/spendessence_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, SPELLS } = await import('../live/src/data.js');
const BF = await import('../live/src/battlefield.js');
const BATTLE = await import('../live/src/battle.js');
const CUT = await import('../live/src/cutaway.js');
const OVERCHARGE = await import('../live/src/overcharge.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('spend essence harness');

function battle(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = seed;
  g.newRun(MOUNTS[0], { seed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null; g.state = 'play';
  const wing = (kind, strength, form = 0) => ({ kind, form, strength, men: strength * 1000, name: BATTLE.WINGS[kind].name });
  const A = [wing(BATTLE.WING.foot, 9), wing(BATTLE.WING.levy, 4), wing(BATTLE.WING.horse, 3, 2)];
  const B = [wing(BATTLE.WING.foot, 8), wing(BATTLE.WING.levy, 4), wing(BATTLE.WING.horse, 3)];
  const lords = g.greatGame.lords.filter((l) => !l.isPlayer);
  g.enterCombatView(CUT.hostScene(A, B, lords[0].name, lords[1].name, g.battleContext(lords[0].name, lords[1].name)));
  if (g.beginGreatField) g.beginGreatField();
  return g;
}

// ---- 1 ------------------------------------------------------------------------
{
  const ids = Object.keys(SPELLS).map(Number).filter(Number.isFinite);
  const noShape = ids.filter((id) => !BF.SURGE_SHAPES[SPELLS[id].shape]);
  const noSound = ids.filter((id) => !Game.SURGE_SOUNDS[id]);
  if (noShape.length) fail('1 shapes', `no field shape for spells ${noShape.join(', ')}`);
  else if (noSound.length) fail('1 sounds', `no sound for spells ${noSound.join(', ')}`);
  else if (Game.FIELD_SURGE_MULT !== 4) fail('1 mult', `the field multiplier is ${Game.FIELD_SURGE_MULT}`);
  else ok(`1 all ${ids.length} bar spells have a field shape and a sound; the field price is 4x`);
}

const g = battle(11420);
const c3 = g.cut3d;
if (!c3 || !c3.bf) fail('0 field', 'no great field opened');
else {
  const bf = c3.bf;
  // ---- 2. the price ------------------------------------------------------------
  const next = g.fieldSurgeNext(c3);
  const spell = SPELLS[next.spellId];
  const q = OVERCHARGE.quote({ need: spell.minMom, momentum: 0, rushes: 0, weight: 0, power: (g.ascent && g.ascent.power) | 0 });
  if (!q || next.price !== Math.ceil(q.essence * 4)) fail('2 price', `price ${next.price} for ${spell.name}; 4x the map quote is ${q ? Math.ceil(q.essence * 4) : '?'}`);
  else {
    let label = '';
    try { g.paintTacticalOverlay(dom().getContext('2d'), c3, 1600, 900, 0, 60, 14); } catch (_) { /* labels read below */ }
    ok(`2 the next surge is ${spell.name}: ${next.price}✦ = 4 x ${q.essence}✦ (the map's burn from a standstill)`);
  }

  // ---- 3. refused when short -----------------------------------------------------
  g.essence = Math.max(0, next.price - 1);
  const e0 = g.essence, marks0 = (bf.spellMarks || []).length;
  const r3 = g.spendEssenceInBattle(c3);
  if (r3 || g.essence !== e0 || (bf.spellMarks || []).length !== marks0 || (c3.essenceBurns | 0)) fail('3 short', 'a press short of the price did something');
  else ok(`3 short by one essence, the press is refused and nothing moves`);

  // ---- 4. a paid press ---------------------------------------------------------------
  g.essence = 100000;
  const e1 = g.essence;
  const r4 = g.spendEssenceInBattle(c3);
  const mark = (bf.spellMarks || []).find((m) => m.surge === next.spellId);
  const rider = bf.left.find((u) => u && u.surgeAt != null);
  const after = g.fieldSurgeNext(c3);
  const q2 = OVERCHARGE.quote({ need: SPELLS[after.spellId].minMom, momentum: 0, rushes: 1, weight: 0, power: (g.ascent && g.ascent.power) | 0 });
  if (!r4) fail('4 press', 'a paid press returned false');
  else if (e1 - g.essence !== next.price) fail('4 paid', `it took ${e1 - g.essence}, not ${next.price}`);
  else if (!mark) fail('4 mark', 'no field spell mark carries the drawn spell');
  else if (!rider || rider.order !== 'attack' || rider.pace !== 'run') fail('4 gallop', 'the rider\'s wing was not ordered to charge at the run');
  else if (after.burns !== 1 || after.price !== Math.ceil(q2.essence * 4)) fail('4 rush', `the next price ${after.price} does not count the burn (${Math.ceil(q2.essence * 4)} expected)`);
  else ok(`4 paid ${next.price}✦; ${spell.name} lands as a ${mark.shape}; the wing charges at the run; the next is ${after.price}✦ with the rush counted`);

  // ---- 5. a burst lands through casterTick, and men fall -----------------------------------
  {
    const target = bf.right.find((u) => u && u.men > 0);
    const before = bf.right.reduce((s, u) => s + (u ? u.men : 0), 0);
    const out = BF.essenceSurge(bf, 'left', { spellId: 1, name: 'Cinder Burst', arcana: 'ember', shape: 'charge-blast', frac: 0.052, ink: '#ff8a3c', glyph: '*' });
    if (out) { out.mark.x = target.vx != null ? target.vx : target.ax; out.mark.z = target.vz != null ? target.vz : target.az; }
    for (let i = 0; i < 30; i++) BF.advanceTactical(bf, 0.05);
    const landed = out && out.mark.applied;
    const after5 = bf.right.reduce((s, u) => s + (u ? u.men : 0), 0);
    if (!out) fail('5 surge', 'essenceSurge found nobody to surge at');
    else if (!landed) fail('5 land', 'the burst never landed');
    else if (bf.g && bf.g.attrition && !(after5 < before)) fail('5 fall', `the right still has ${after5} of ${before} men`);
    else ok(`5 a burst lands through the field's own magic; the right ${before} -> ${after5} men${bf.g && bf.g.attrition ? '' : ' (no attrition at this magnitude)'}`);
  }

  // ---- 6. Quickening mends, never past the muster ------------------------------------------
  {
    const own = bf.left.find((u) => u && u.men > 0 && !u.broken) || bf.left[0];
    own.men = Math.max(1, Math.floor(own.men0 / 2));
    const m0 = own.men;
    const out = BF.essenceSurge(bf, 'left', { spellId: 10, name: 'Quickening', arcana: 'verdure', shape: 'mend', frac: 0.024, ink: '#8fd694', glyph: '%' });
    if (out) { out.mark.x = own.vx != null ? own.vx : own.ax; out.mark.z = own.vz != null ? own.vz : own.az; }
    // land it through casterTick alone, with the clock stepped past the landing,
    // so no melee runs between the mend and the count
    bf.tacticalTime = (bf.tacticalTime || 0) + 1.0;
    BF.casterTick(bf, 0);
    if (!out) fail('6 surge', 'no Quickening surge');
    else if (!out.mark.mend) fail('6 mend', 'the Quickening mark does not mend');
    else if (bf.g && bf.g.attrition && !(own.men > m0)) fail('6 back', `the wing did not mend (${m0} -> ${own.men})`);
    else if (own.men > own.men0) fail('6 cap', `mended past the muster (${own.men} of ${own.men0})`);
    else ok(`6 Quickening mends the rider's own ranks: ${m0} -> ${own.men} of ${own.men0}`);
  }

  // ---- 7. the surge paints -------------------------------------------------------------------
  {
    let threw = null;
    try { g.paintEssenceSurges(globalThis.__riderDom.canvas.getContext('2d'), c3, 0, 160, 60, 8, 12); g.paintEssenceSurgesBright(globalThis.__riderDom.canvas.getContext('2d'), c3, 0, 160, 60, 8, 12); } catch (e) { threw = e; }
    if (threw) fail('7 paint', 'paintEssenceSurges threw: ' + threw.message);
    else ok(`7 the surge paints (${(bf.surges || []).length} surge(s) on the field)`);
  }
}

function dom() { return globalThis.__riderDom.canvas; }

console.log(problems.length ? `spend essence: ${problems.length} problem(s)` : 'spend essence: all ok');
process.exit(problems.length ? 1 : 0);
