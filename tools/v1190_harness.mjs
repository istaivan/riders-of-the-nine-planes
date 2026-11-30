// tools/v1190_harness.mjs
// V1190_IN_PLAY — the sixty-six plates, kept. Every Cartulary document,
// Cadastre sheet and Practicum drill ends "▸ IN PLAY". At v11.89 eleven of
// polybrag.js's calculators had a caller and several earlier wirings wrote a
// state nothing read (the descent's +15 shield, the moongate's hazard
// immunity, five immunities to a bite the ground never had). This drives a
// LIVE game through each rule and reads the tally the plate now prints.
//
//   node --import ./tools/register_hooks.mjs tools/v1190_harness.mjs
import { readFileSync } from 'fs';
import { installDom } from './domstub.mjs';
const dom = installDom();

const problems = [];
const check = (ok, msg) => {
  if (ok) console.log('  ok     ', msg);
  else { problems.push(msg); console.log('  FAIL   ', msg); }
};
const rd = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const gs = rd('../live/src/game.js');
const SCR = await import('../live/src/screens.js');
const IP = await import('../live/src/inplay.js');
const PB = await import('../live/src/polybrag.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');

const [maj, min] = String(SCR.VERSION).split('.').map(Number);
check(maj > 11 || (maj === 11 && min >= 90), '0 the version is 11.90 or later');

// ---- 1. the module's own arithmetic ------------------------------------------
{
  const p = IP.selfCheck();
  check(p.length === 0, '1a inplay.selfCheck is clean' + (p.length ? ': ' + p.join('; ') : ''));
  const pb = PB.selfCheck();
  check(pb.length === 0, '1b polybrag.selfCheck is still clean (the numbers were not touched)');
}

// ---- 2. the calculators have callers -----------------------------------------
{
  const names = Object.keys(PB).filter((k) => /^(calc|check|is)[A-Z]/.test(k));
  const ip = rd('../live/src/inplay.js');
  const hold = rd('../live/src/holding.js');
  const called = names.filter((n) => new RegExp(`\\b${n}\\(`).test(gs.replace(/import \{[\s\S]*?\} from '\.\/polybrag\.js';/, ''))
    || new RegExp(`PB\\.${n}\\(`).test(ip) || new RegExp(`\\b${n}\\(`).test(hold.replace(/import \{[^}]*\} from '\.\/polybrag\.js';/, '')));
  console.log(`         ${called.length} of ${names.length} calculators are called from play`);
  check(called.length >= 36, `2a at least 36 of polybrag's ${names.length} calculators are called from play (11 at v11.89), got ${called.length}`);
  for (const n of ['calcLatticeDamage', 'calcMountMaxSpeed', 'calcMatchupDamageMultiplier', 'checkNightstepSurvival', 'calcIceTurnSpeed', 'calcLightningDamage', 'calcBallisticZeroFalloff', 'checkWeaveEssenceStep']) {
    check(called.includes(n), `2b ${n} has a caller`);
  }
}

// ---- a live rider --------------------------------------------------------------
function pressKey(key) {
  const d = globalThis.__riderDom;
  const ev = { key, code: key, preventDefault() {}, stopPropagation() {}, repeat: false, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false };
  for (const fn of (d.listeners && d.listeners.keydown) || []) fn(ev);
}
function boot() {
  const d = globalThis.__riderDom;
  d.resetListeners();
  const g = new Game(d.canvas);
  g.render = () => {}; g.loop = () => {};
  g._noDeathCinematic = true;
  g.newRun(MOUNTS[0], { seed: 1190 });   // V1203_PINNED_SEED — a seed written before newRun is the clock
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  guard = 0;
  while (g.cutscene && guard++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.arrivalGrace = 0; g._justCrossed = false;
  return g;
}
const clearFoes = (g) => { g.enemies = []; g.folk = []; };
const foe = (g, x, y, over = {}) => {
  const e = Object.assign({ x, y, type: 'test', glyph: 't', color: '#fff', name: 'test foe', hp: 400, hpMax: 400, atk: 10, xp: 0, essence: 0,
    frozen: 0, conductive: false, arcana: null, charged: 0, chargeDmg: 0, chargeFromGraze: false, proof: null }, over);
  g.enemies.push(e); return e;
};
/** an open strip of floor east of the rider, so a charge has ground */
function strip(g, len = 14) {
  const p = g.player; const T = g.world.tiles;
  for (let i = -4; i <= len; i++) for (let j = -3; j <= 3; j++) {
    const x = p.x + i, y = p.y + j;
    if (T[y] && T[y][x] !== undefined && x > 0 && y > 0) { T[y][x] = 0; if (g.world.lith && g.world.lith[y]) g.world.lith[y][x] = null; if (g.world.secret && g.world.secret[y]) g.world.secret[y][x] = null; }
  }
  g.tricks = []; g.player.facing = 'right';
}

let g;
try {
  g = boot();
  check(g.state === 'play' && !!g.world, '3a a live plane under a live rider');
  check(/this\.effMomMax = INPLAY\.topSpeed\(Math\.max\(2, this\.mount\.momMax \+ this\.traits\.gravity\.momBonus\)\)/.test(gs) && IP.topSpeed(5) === 6 && g.effMomMax >= 3, `3b the Nine Points: the plane's top speed (${g.effMomMax} here) is one stride over what the saddle and the gravity gave`);
  check(g.secretSenseRange() === 3, '3c the Almanac: a hollow wall is sensed at three');
  g.player.relics = { nightowl: 1 }; check(g.secretSenseRange() === 4, '3d and the night-owl relic still leads it');
  g.player.relics = {};

  // -- 4. the rider's blow --
  clearFoes(g); strip(g);
  const p = g.player;
  let e = foe(g, p.x + 2, p.y);
  g.turns = 7; g.damageEnemy(e, 10, '#fff');
  const prime = 400 - e.hp;
  e.hp = 400; g.turns = 8; g.damageEnemy(e, 10, '#fff');
  const plain = 400 - e.hp;
  check(prime === Math.round(plain * 1.2) && IP.count(g, 'lattice') === 1, `4a the Lattice: ${prime} on a prime turn against ${plain}`);
  // a foe weak to the mount's arcana
  const ARC = { ember: 'verdure', verdure: 'rime', rime: 'ember', umbra: 'aether', aether: 'umbra' };
  const mine = g.mount.arcana;
  const { ARCANA } = await import('../live/src/data.js');
  const weak = ARCANA[mine] && ARCANA[mine].beats;
  if (weak) {
    e.hp = 400; e.arcana = weak; g.turns = 8; p.hp = Math.max(1, p.hpMax - 9);
    const before = p.hp;
    g.damageEnemy(e, 100, '#fff');
    check(400 - e.hp === 135, `4b the Matchup: 100 with the advantage lands ${400 - e.hp} (the kernel's 125 raised to the plate's 135)`);
    check(p.hp === before + 5, '4c the harmonic mends five');
    g.damageEnemy(e, 100, '#fff');
    check(p.hp === before + 5, '4d and only once a turn');
  } else check(false, '4b no arcana the first mount beats; cannot measure the matchup');
  e.arcana = null;

  // -- 5. a blast reaches its edge whole --
  clearFoes(g);
  const far = foe(g, p.x + 3, p.y);
  g.aoeDamage(p.x, p.y, 3, 50, '#fff');
  check(400 - far.hp === 50, `5a no falloff: 50 at the heart is ${400 - far.hp} three tiles out (was 23)`);

  // -- 6. the rider's hurt --
  clearFoes(g); g.ascent = g.ascent || {}; const hadArms = g.ascent.arms; g.ascent.arms = null;
  p.buffs.shield = 15; p.hp = p.hpMax;
  check(IP.ward(g, 9, {}) === 0 && p.buffs.shield === 6, '6a the descent\'s shield soaks a blow (it was written and never read)');
  delete p.buffs.shield;
  g.ascent.arms = hadArms || { tincture: 'or' };
  check(IP.ward(g, 9, {}) === 8, '6b a rider bearing arms turns one point');
  g.ascent.arms = hadArms || null;
  // the real melee site
  delete p.buffs.shield; p.momentum = 3; p.hp = p.hpMax; g.ascent.arms = null;
  const a1 = foe(g, p.x + 1, p.y, { atk: 20 }); const a2 = foe(g, p.x, p.y + 1, { atk: 20 });
  g.world.tiles[p.y + 1][p.x] = 0;
  const hp0 = p.hp; g.enemyTurn();
  check(IP.count(g, 'threat') >= 1 && hp0 - p.hp > 0, `6c two foes beside the rider: the Threat Map turned two off a blow (${hp0 - p.hp} taken)`);
  clearFoes(g);

  // -- 7. the casts --
  strip(g); p.hp = p.hpMax; p.momentum = 4;
  const sn = foe(g, p.x - 1, p.y);
  g.castSnare(4, 0);
  check(sn.frozen === 7 && sn.snareDrain === 7, `7a the Snare holds seven at speed 4 (was four) and drains`);
  const h0 = sn.hp; IP.onTurn(g);
  check(h0 - sn.hp === 2, '7b the root drinks two a turn');
  clearFoes(g);
  const cl = foe(g, p.x, p.y - 1); g.world.tiles[p.y - 1][p.x] = 0;
  g.castCleave(2, 0);
  check(400 - cl.hp === 4 + 2 + 3 && p.buffs.veil === 2, `7c the Cleave lands ${400 - cl.hp} (three more) and leaves a two-turn wake`);
  clearFoes(g);
  const sh = foe(g, p.x + 4, p.y, { ranged: true, atk: 10 });
  const hpV = p.hp; g.enemyTurn();
  check(p.hp === hpV, '7d a shooter cannot find a rider in the wake');
  delete p.buffs.veil; clearFoes(g);
  // Sunspear at top speed bites up close
  const near = foe(g, p.x + 2, p.y);
  g.castSunspear(g.effMomMax, 0);
  check(400 - near.hp === 15 && IP.count(g, 'sunspear') === 1, `7e the Sunspear at top speed bites ${400 - near.hp} two tiles out (cold before)`);
  near.hp = 400; g.castSunspear(g.effMomMax - 1, 0);
  check(near.hp === 400, '7f and stays cold up close below top speed');
  clearFoes(g);
  // Sunder stuns the large
  const big = foe(g, p.x + 2, p.y - 1, { hp: 4000, hpMax: 4000 }); g.world.tiles[p.y - 1][p.x + 2] = 0;
  IP.sunderStun(g, 4);
  check(big.frozen === 2, '7g the Sundering Charge stuns a large foe two turns');
  clearFoes(g);
  // Nova chills
  const cold = foe(g, p.x + 2, p.y);
  g.castNova(2, 0);
  check(cold.chill === 5, '7h the Nova leaves a five-turn chill');
  cold.frozen = 0; g.turns = 10; const cx0 = cold.x; g.stepToward(cold, p.x, p.y);
  check(cold.x === cx0, '7i a chilled foe does not step on an even turn');
  g.turns = 11; g.stepToward(cold, p.x, p.y);
  check(cold.x !== cx0, '7j and does on an odd one');
  clearFoes(g);

  // -- 8. the charge --
  strip(g); p.momentum = 4;
  const small = foe(g, p.x + 1, p.y, { hp: 9000, hpMax: 12 });
  const seeds0 = (g.pyreSeeds || []).length;
  const ch = g.chargeThrough(2, 4);
  check(small.frozen >= 1 && IP.count(g, 'trample') >= 1, '8a a small foe ridden down is on the ground for a turn');
  check((g.pyreSeeds || []).length > seeds0 && g.pyreSeeds[g.pyreSeeds.length - 1].dmg === 8 && g.pyreSeeds[g.pyreSeeds.length - 1].trample === true, '8b and an ember of eight is left where it stood');
  clearFoes(g); g.pyreSeeds = [];
  strip(g); p.momentum = 4; g._ipFire = [];
  const score0 = g.score | 0;
  foe(g, p.x + 4, p.y);
  g.cast(1);   // Cinder Burst: charges two, the foe one past the end is grazed
  check((g._ipFire || []).length >= 1, `8c the Cinder's wake is left burning (${(g._ipFire || []).length} tiles)`);
  check(IP.count(g, 'graze') >= 1 ? p.momentum === 1 : true, '8d a graze leaves a stride of speed through the cast');
  clearFoes(g);

  // -- 9. the Nightstep kept in hand --
  strip(g); p.hp = p.hpMax; p.jauntArmed = false; p.momentum = 2;
  g.castNightstep(2, 0);
  check(p.jauntArmed === true, '9a a Nightstep arms the contingency');
  const jx = p.x; p.hp = -3;
  g.die();
  check(g.state === 'play' && p.hp === Math.ceil(p.hpMax * 0.1) && p.x === jx - 3 && !p.jauntArmed, `9b the killing blow is jaunted: alive on ${p.hp}, three tiles back`);

  // -- 10. the Rimewall's stance, the Quickening --
  strip(g); p.hp = p.hpMax;
  g.castRimewall(2, 0);
  check(p.rimeBarrier === 1, '10a raising a Rimewall leaves one blow to the ice');
  check(IP.ward(g, 12, {}) === 0 && !p.rimeBarrier, '10b and it takes that blow whole');
  g.castQuickening(2, 0);
  check(p.buffs.quickened === 20 && IP.regenFactor(g) === 2, '10c the Quickening doubles the saddle\'s mending for twenty turns');

  // -- 11. the seams bite, and a sheet filed spares --
  strip(g); clearFoes(g); p.hp = p.hpMax; p.hazardImmune = 0; delete p.hazardImmune;
  if (g.ascent) g.ascent.sheets = {};
  g.world.lith = g.world.lith || [];
  const setLith = (x, y, l) => { g.world.lith[y] = g.world.lith[y] || []; g.world.lith[y][x] = l; g.world.tiles[y][x] = 1; };
  delete p.buffs.quickened;
  setLith(p.x, p.y - 1, 'ember');
  IP.onStride(g);
  check(p.hp === p.hpMax - 1, `11a slag beside the stride costs one (${p.hpMax - p.hp} taken)`);
  check(IP.plateLine(g, 'lith-slag').startsWith('not yet filed'), '11b the plate says the sheet is not yet filed');
  IP.fileSheet(g, 'ember');
  const hpS = p.hp; IP.onStride(g);
  check(p.hp === hpS && IP.count(g, 'lith-slag') >= 1, '11c the sheet filed, the slag does not bite');
  check(/filed against your name/.test(IP.plateLine(g, 'lith-slag')), '11d and the plate says so');
  // breakTerrain files it
  if (g.ascent) g.ascent.sheets = {};
  setLith(p.x + 1, p.y, 'verdure');
  const opened = g.breakTerrain(p.x + 1, p.y, 'ember', 4);
  check(opened && IP.sheetFiled(g, 'verdure'), '11e opening a seam of bramble files the bramble sheet');

  // -- 12. the moongate's twelve turns are read, and run down --
  p.hazardImmune = 12;
  const tk = { x: p.x, y: p.y, sprung: false, def: { id: 'falseway', name: 'a false way' } };
  check(IP.trickSpared(g, tk) === true, '12a a false way underfoot does not take a rider the gate still carries');
  for (let i = 0; i < 12; i++) IP.onTurn(g);
  check(!p.hazardImmune && IP.trickSpared(g, tk) === false, '12b and after twelve turns it does');

  // -- 13. the weave --
  const pd0 = g.planeDef; g.planeDef = Object.assign({}, pd0, { arcana: 'umbra' });
  g._ipWeave = 0; const es0 = g.essence | 0;
  for (let i = 0; i < 8; i++) IP.onStride(g);
  check((g.essence | 0) === es0 + 1, '13a eight strides on umbral ground: one essence from the weave');
  g.planeDef = pd0;

  // -- 14. a hazard never kills --
  p.hp = 1; setLith(p.x, p.y - 1, 'ember'); if (g.ascent) g.ascent.sheets = {};
  IP.onStride(g);
  check(p.hp === 1, '14a the ground never kills');

  // -- 15. a turn of the whole game still runs --
  p.hp = p.hpMax; clearFoes(g);
  let threw = null;
  try { for (let i = 0; i < 40; i++) { g.playerMove(i % 2 ? 'left' : 'right'); if (g.state !== 'play') break; } } catch (err) { threw = err; }
  check(!threw, '15a forty strides of the live game with every rule in' + (threw ? ': ' + String(threw && threw.stack || threw).split('\n').slice(0, 2).join(' | ') : ''));
} catch (err) {
  check(false, 'the live drive threw: ' + String(err && err.stack || err).split('\n').slice(0, 3).join(' | '));
}

// ---- 16. the plates print the tally ---------------------------------------------
check((gs.match(/INPLAY\.plateLine\(this, [dsp]\.id\)/g) || []).length === 3, '16a all three plate decks print the tally line');
check(/called on 2 times this journey/.test((() => { const x = { _inplay: { lattice: 2 } }; return IP.plateLine(x, 'lattice'); })()), '16b a rule fired twice reads "called on 2 times this journey"');
check(IP.plateLine({ _inplay: {} }, 'lattice') === '', '16c a rule not yet fired adds nothing');

console.log(problems.length ? `\nV1190 FAILED: ${problems.length}\n - ` + problems.join('\n - ') : '\nV1190 OK');
process.exit(problems.length ? 1 : 0);
