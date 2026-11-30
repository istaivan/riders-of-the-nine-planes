// ============================================================================
// IN PLAY — v11.90 (V1190_IN_PLAY). The sixty-six plates, kept.
//
// Every Cartulary document, Cadastre sheet and Practicum drill on the splash
// deck ends in a line that begins "▸ IN PLAY". polybrag.js (v11.25) holds the
// numbers for all sixty-six. Measured at v11.89: eleven of its calculators
// had a caller; a handful more were written inline; and several of the
// wirings that did exist WROTE a state nothing read:
//
//   the +15 shield on a descent      set on buffs.shield, absorbed nothing
//   the moongate's hazard immunity   set on player.hazardImmune, never read,
//                                    never counted down
//   the five lithology immunities    immunity to a bite the ground never had
//
// This module is the one place the rest are kept. game.js calls in at a
// dozen seams (the rider's blow, the rider's hurt, the stride, the turn, the
// cast, the fall) and each rule that fires is TALLIED, so the plate can say
// how often it has been called on this journey and a harness can prove it.
//
// Rules of the house, kept here:
//   - polybrag.js is the authority for every number. Nothing is restated.
//   - No ROT.RNG. Nothing here draws from the shared seeded stream, so a
//     plane's layout and every other system's rolls are untouched.
//   - The C kernel is not edited. The matchup drill is applied after the
//     kernel's permille, as the ratio between the plate and the kernel.
//   - A hazard never kills. The ground bites; a foe finishes.
// ============================================================================

import * as PB from './polybrag.js';
import { ARCANA, ARCANA_ORDER } from './data.js';   // V1191_THE_REST_KEPT - the Bestiary reads the ring
import * as PG from './polyglot.js';   // V1190_IN_PLAY_BRIDGE — the C twin is asked first; the JS below is what it must agree with

export const MARK = 'V1190_IN_PLAY';

/** The kernel's own advantage, in permille (rk_arcana_permille). */
export const KERNEL_ADVANTAGE = 1250;

// ---------------------------------------------------------------------------
// The tally
// ---------------------------------------------------------------------------

export function tally(g) {
  if (!g) return {};
  if (!g._inplay) g._inplay = {};
  return g._inplay;
}

export function note(g, id, n = 1) {
  const t = tally(g);
  t[id] = (t[id] | 0) + (n | 0);
  return t[id];
}

export function count(g, id) { return tally(g)[id] | 0; }

/** The line a plate adds under its promise. Empty until the rule has fired. */
export function plateLine(g, id) {
  const n = count(g, id);
  if (FILED[id]) {
    const lith = FILED[id];
    if (!sheetFiled(g, lith)) return `not yet filed: open a seam of ${LITH_WORD[lith]} and the sheet is yours`;
    return n ? `filed against your name; it has spared you ${n} time${n === 1 ? '' : 's'} this journey` : 'filed against your name';
  }
  if (!n) return '';
  return `called on ${n} time${n === 1 ? '' : 's'} this journey`;
}

// ---------------------------------------------------------------------------
// The Cadastre's five lithology sheets: FILED by opening a seam of that stone
// ---------------------------------------------------------------------------

/** plate id -> the lithology key world.js uses (LITHOLOGY). */
export const FILED = {
  'lith-bramble': 'verdure', 'lith-ice': 'rime', 'lith-slag': 'ember',
  'lith-brass': 'aether', 'lith-void': 'umbra',
};
const PLATE_OF = Object.fromEntries(Object.entries(FILED).map(([k, v]) => [v, k]));
const LITH_WORD = { verdure: 'bramble', rime: 'ice', ember: 'slag', aether: 'brass lattice', umbra: 'void-knot' };

function sheets(g) {
  if (g && g.ascent) { if (!g.ascent.sheets) g.ascent.sheets = {}; return g.ascent.sheets; }
  if (!g._sheets) g._sheets = {};
  return g._sheets;
}

export function sheetFiled(g, lith) { return !!(g && sheets(g)[lith]); }

/** breakTerrain opened a seam: the Cadastre takes the sheet. Returns true the first time. */
export function fileSheet(g, lith) {
  if (!g || !PLATE_OF[lith]) return false;
  const s = sheets(g);
  if (s[lith]) return false;
  s[lith] = 1;
  if (typeof g.pushLog === 'function') {
    g.pushLog(`The Cadastre takes the sheet: ${LITH_WORD[lith]}. What it does to a rider beside it, it will not do to you again.`, '#8fd694');
  }
  return true;
}

// ---------------------------------------------------------------------------
// The rider's blow (damageEnemy)
// ---------------------------------------------------------------------------

/** Cartulary, The Lattice: a blow struck on a prime-numbered turn. */
export function latticeBlow(g, dmg) {
  const turn = (g && g.turns) | 0;
  const out = PG.inplayLattice(dmg, turn, Math.round(PB.CARTULARY_EFFECTS.lattice.criticalMultiplier * 1000),
    () => PB.calcLatticeDamage(dmg, turn));
  if (out !== dmg) note(g, 'lattice');
  return out;
}

/** Practicum, The Arcana Matchup: the plate's advantage over the kernel's. */
export function matchupBlow(g, dmg) {
  const plate = Math.round(PB.calcMatchupDamageMultiplier(true) * 1000);
  if (!(plate > KERNEL_ADVANTAGE)) return dmg;
  note(g, 'matchup');
  return PG.inplayScale(dmg, plate, KERNEL_ADVANTAGE, () => Math.max(1, Math.floor((dmg * plate) / KERNEL_ADVANTAGE)));
}

/** Cartulary, The Arcana Triangle: once a turn, a blow with the advantage mends. */
export function harmonicHeal(g) {
  const p = g && g.player;
  if (!p || !(p.hp > 0)) return 0;
  const turn = g.turns | 0;
  if (g._ipHarmonicTurn === turn) return 0;
  g._ipHarmonicTurn = turn;
  const heal = Math.min(PB.calcArcanaHarmonicHeal(true), Math.max(0, (p.hpMax | 0) - (p.hp | 0)));
  if (heal <= 0) return 0;
  p.hp += heal;
  note(g, 'arcana');
  if (typeof g.spawnFloat === 'function') g.spawnFloat(p.x, p.y, `+${heal}`, '#8fd694');
  return heal;
}

/** Practicum, Damage Falloff: the share of a blast that reaches distance d. */
export function blastShare(g, d) {
  if (PB.calcBallisticZeroFalloff()) { if (d > 0) note(g, 'falloff'); return 1; }
  return 1 - d * 0.18;
}

// ---------------------------------------------------------------------------
// The rider's hurt (the three sites a foe's blow lands)
// ---------------------------------------------------------------------------

function foesBeside(g) {
  const p = g.player; let n = 0;
  for (const e of (g.enemies || [])) {
    if (!e || !(e.hp > 0) || e.benign) continue;
    if (Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) <= 1) n++;
  }
  return n;
}

/** The JavaScript of what TURNS a blow, step by step; each step that bit is reported in `hit`. */
function turnBlowJs(d, armsAc, threatAc, keep, plating, hit) {
  if (armsAc > 0 && d > 1) { d = Math.max(1, d - armsAc); if (hit) hit.arms = 1; }
  if (threatAc > 0 && d > 1) { d = Math.max(1, d - threatAc); if (hit) hit.threat = 1; }
  if (keep < 1000 && d > 1) {
    const r = Math.max(1, Math.floor((d * keep + 500) / 1000));
    if (r < d) { d = r; if (hit) hit.planes = 1; }
  }
  if (plating > 0 && d > 1) { d = Math.max(1, d - plating); if (hit) hit['warden-skin'] = 1; }
  return d;
}

/** Arms, the threat map, the shell's attunement, the plating study: one call, the C twin first. */
function turnBlow(g, d, o) {
  const armsAc = (g.ascent && g.ascent.arms) ? PB.calcCavalierACBonus() : 0;
  const threatAc = foesBeside(g) >= 2 ? PB.calcVoronoiThreatDodgeAC() : 0;
  const keep = (o.src && o.src.arcana) ? Math.round((1 - PB.CARTULARY_EFFECTS.planes.elementalResistRatio) * 1000) : 1000;
  const plating = o.boss ? PB.CARTULARY_EFFECTS['warden-skin'].flatDamageReduction : 0;
  const hit = {};
  const js = turnBlowJs(d, armsAc, threatAc, keep, plating, hit);
  for (const id of Object.keys(hit)) note(g, id);
  return PG.inplayWard(d, armsAc, threatAc, keep, plating, () => js);
}

/**
 * What is left of a blow after the plates. o: { src, ranged, boss }.
 * Order: what turns the blow (arms, the threat radar, the shell's attunement,
 * the plating study), then what takes it whole (the rime barrier), then what
 * soaks it (the descent's shield). May return 0.
 */
export function ward(g, dmg, o = {}) {
  const p = g && g.player;
  if (!p || !(dmg > 0)) return dmg;
  let d = dmg | 0;
  d = turnBlow(g, d, o);                               // arms, the threat map, the shell, the plating study
  if ((p.rimeBarrier | 0) > 0) {                       // Practicum: Rimewall
    p.rimeBarrier = (p.rimeBarrier | 0) - PB.calcRimewallAbsorbBlow();
    if (p.rimeBarrier <= 0) delete p.rimeBarrier;
    note(g, 'rimewall');
    if (typeof g.spawnFloat === 'function') g.spawnFloat(p.x, p.y, 'the rime takes it', '#9fd8ff');
    if (typeof g.pushLog === 'function') g.pushLog('The rime barrier takes the blow and goes to powder.', '#9fd8ff');
    return 0;
  }
  const sh = (p.buffs && p.buffs.shield) | 0;          // Cadastre: The Shells
  if (sh > 0 && d > 0) {
    const soak = Math.min(sh, d);
    p.buffs.shield = sh - soak;
    if (p.buffs.shield <= 0) delete p.buffs.shield;
    d -= soak; note(g, 'shells', soak);
    if (typeof g.spawnFloat === 'function') g.spawnFloat(p.x, p.y, `shell -${soak}`, '#bfe9ff');
  }
  return d;
}

/** Practicum, Umbral Cleave: a shooter cannot find a rider inside the wake. */
export function veiled(g) {
  const p = g && g.player;
  if (!(p && p.buffs && p.buffs.veil > 0)) return false;
  note(g, 'cleave');
  return true;
}

// ---------------------------------------------------------------------------
// The casts
// ---------------------------------------------------------------------------

export function snareHold(mom) { return 2 + Math.floor((mom | 0) / 2) + PB.calcVerdantSnareDurationBonus(); }

/** Practicum, Verdant Snare: the root drinks while it holds. */
export function snareTake(g, e, mom) {
  if (!e) return;
  e.snareDrain = Math.max(e.snareDrain | 0, snareHold(mom));
  note(g, 'wake');
}

export function cleaveBonus() { return PB.calcUmbralCleaveBonus().damage; }

export function cleaveWake(g) {
  const p = g && g.player; if (!p || !p.buffs) return;
  p.buffs.veil = Math.max(p.buffs.veil | 0, PB.calcUmbralCleaveBonus().shadowWakeTurns);
}

function isLarge(e) { return !!e && !e.warden && ((e.hpMax | 0) >= 18 || !!e.mounted || !!e.outside); }

/** Practicum, Sundering Charge: the large things in the blast are stunned. */
export function sunderStun(g, radius) {
  const p = g.player; let n = 0;
  const turns = PB.calcSunderingChargeBonus().stunTurns;
  for (const e of (g.enemies || [])) {
    if (!e || !(e.hp > 0) || !isLarge(e)) continue;
    if (Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) > radius) continue;
    e.frozen = Math.max(e.frozen | 0, turns); n++;
  }
  if (n) note(g, 'sunder', n);
  return n;
}

/** Practicum, Sunspear: at the mount's top speed the cold near shaft bites too. Returns that bite, or 0. */
export function sunbeam(g, mom, i) {
  const cap = (g.effMomMax | 0) || ((g.mount && g.mount.momMax) | 0);
  const b = PB.calcSolarSpearBonus();
  if (!(cap > 0) || (mom | 0) < cap || i > b.length) return 0;
  return b.damage;
}

export function rimeStance(g) {
  const p = g && g.player; if (!p) return;
  p.rimeBarrier = Math.max(p.rimeBarrier | 0, PB.calcRimewallAbsorbBlow());
  g._ipRimeDrill = true;
  g._ipRimeAt = g.turns | 0;
}

export function armJaunt(g) { if (g && g.player) g.player.jauntArmed = true; }

export function quicken(g) {
  const p = g && g.player; if (!p || !p.buffs) return;
  p.buffs.quickened = Math.max(p.buffs.quickened | 0, 20);
}

/** Practicum, Quickening: the saddle's own mending, doubled on green ground or while the Quickening lasts. */
export function regenFactor(g) {
  const p = g && g.player;
  const green = (p && p.buffs && p.buffs.quickened > 0) || (g.planeDef && g.planeDef.arcana === 'verdure');
  const f = PB.calcVerdantRegenMultiplier(green ? 'verdant' : '');
  if (f > 1 && p && p.hp < p.hpMax) note(g, 'quickening');
  return f;
}

/**
 * Practicum, Nightstep: the contingency. A Nightstep cast arms it; the blow
 * that would have killed spends it. Called first thing in die().
 */
export function jaunt(g) {
  const p = g && g.player;
  if (!p || !p.jauntArmed || g.state !== 'play' || !g.world) return false;
  if (!PB.checkNightstepSurvival(Math.min(p.hp | 0, 0), p.hpMax | 0)) return false;
  p.jauntArmed = false;
  const DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const [dx, dy] = DIR[p.facing] || [1, 0];
  const reach = PB.PRACTICUM_EFFECTS.nightstep.escapeDistance;
  let bx = p.x, by = p.y;
  for (let i = 1; i <= reach; i++) {
    const cx = p.x - dx * i, cy = p.y - dy * i;
    if (!g.isFloor(cx, cy)) continue;            // the dark passes through walls
    if (g.entityAt(cx, cy)) continue;
    bx = cx; by = cy;
  }
  if (typeof g.spawnBurst === 'function') g.spawnBurst(p.x, p.y, 1, '#b58cff', ['☾', '·', '░']);
  p.x = bx; p.y = by;
  p.hp = Math.max(1, Math.ceil((p.hpMax | 0) * PB.PRACTICUM_EFFECTS.nightstep.jauntThresholdPercent));
  p.momentum = 0;
  note(g, 'nightstep');
  if (typeof g.spawnBurst === 'function') g.spawnBurst(bx, by, 1, '#b58cff', ['☾', '▒', '✦']);
  if (typeof g.pushLog === 'function') g.pushLog('The blow lands on the dark where you were. The Nightstep you kept in hand is spent.', '#b58cff');
  return true;
}

// ---------------------------------------------------------------------------
// The charge
// ---------------------------------------------------------------------------

/** Practicum, Trample: a foe ridden down and still standing is on the ground for a turn. */
export function overrun(g, foe) {
  if (!foe || !(foe.hp > 0) || foe.warden || isLarge(foe) || !PB.calcTrampleKnockProne()) return false;
  foe.frozen = Math.max(foe.frozen | 0, PB.PRACTICUM_EFFECTS.trample.cancelsCounterattackTurns);
  note(g, 'trample');
  return true;
}

/** Practicum, Pyre Seed: what is ridden down leaves an ember where it stood. */
export function trampleSeed(g, x, y) {
  if (!g) return;
  g.pyreSeeds = g.pyreSeeds || [];
  if (g.pyreSeeds.length > 24) return;
  g.pyreSeeds.push({ x, y, fuse: 2, radius: 1, dmg: PB.calcPyreseedTrampleDamage(), trample: true });
  note(g, 'pyreseed');
}

/** Practicum, The Graze: the near miss is worth a little more, and leaves you a stride of speed. */
export function grazed(g) {
  g.score = (g.score | 0) + PB.calcGrazeBonusScore();
  g._ipGrazeSpeed = PB.calcGrazeMomentumBonus();
  note(g, 'graze');
}

/** Called after a cast has zeroed the rider's speed. */
export function afterCast(g) {
  const p = g && g.player;
  if (p && g._ipGrazeSpeed) {
    const cap = (g.effMomMax | 0) || ((g.mount && g.mount.momMax) | 0) || 5;
    p.momentum = Math.min(cap, (p.momentum | 0) + (g._ipGrazeSpeed | 0));
  }
  g._ipGrazeSpeed = 0;
}

// ---------------------------------------------------------------------------
// Fire on the ground: the Cinder's wake, and Spread
// ---------------------------------------------------------------------------

// The fire tiles live at g._ipFire: g.burning is game.js's v11.71 augury state.
const BURN_CAP = 96;

/** Practicum, Cinder in Flight: the tiles the charge crossed are left burning. */
export function igniteTrail(g, x, y, dx, dy, moved) {
  if (!g || !(moved > 0)) return 0;
  g._ipFire = g._ipFire || [];
  const ttl = PB.PRACTICUM_EFFECTS['vfx-cinder'].trailDurationTurns;
  const spread = PB.PRACTICUM_EFFECTS.spread.surgeTurns;
  let n = 0;
  for (let i = 1; i <= moved; i++) {
    const tx = x - dx * i, ty = y - dy * i;
    if (!g.isFloor(tx, ty) || g._ipFire.length >= BURN_CAP) continue;
    if (g._ipFire.some((b) => b.x === tx && b.y === ty)) continue;
    g._ipFire.push({ x: tx, y: ty, ttl, spread }); n++;
  }
  if (n) note(g, 'vfx-cinder', n);
  return n;
}

function burnTick(g) {
  const fire = g._ipFire;
  if (!fire || !fire.length) return;
  const dmg = PB.calcVfxCinderTrailDamage();
  const p = g.player;
  for (const e of (g.enemies || []).slice()) {
    if (!e || !(e.hp > 0) || e.benign) continue;
    if (!fire.some((b) => b.x === e.x && b.y === e.y)) continue;
    g.damageEnemy(e, dmg, '#ff8a3c', { noEnthusiasm: true, noArcana: true, inplay: true });
  }
  // Spread: one tile outward a turn, while the surge lasts
  const r = PB.calcSpreadSurgeRadius();
  const born = [];
  for (const b of fire) {
    if (!(b.spread > 0) || b.ttl <= 1) continue;
    for (const [ox, oy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {
      const tx = b.x + ox, ty = b.y + oy;
      if (fire.length + born.length >= BURN_CAP) break;
      if (!g.isFloor(tx, ty)) continue;
      if (p && p.x === tx && p.y === ty) continue;      // it does not climb the rider's own stirrup
      if (fire.some((q) => q.x === tx && q.y === ty) || born.some((q) => q.x === tx && q.y === ty)) continue;
      born.push({ x: tx, y: ty, ttl: b.ttl - 1, spread: b.spread - 1 });
    }
    b.spread = 0;
  }
  if (born.length) { note(g, 'spread', born.length); for (const b of born) fire.push(b); }
  let shown = 0;
  for (const b of fire) {
    b.ttl--;
    if (b.ttl > 0 && shown < 28 && typeof g.spawnBurst === 'function') { g.spawnBurst(b.x, b.y, 0, '#ff8a3c', ['^', '*', '·']); shown++; }
  }
  g._ipFire = fire.filter((b) => b.ttl > 0);
}

export function burningAt(g, x, y) {
  return !!(g && g._ipFire && g._ipFire.some((b) => b.x === x && b.y === y));
}

// ---------------------------------------------------------------------------
// The chill (Practicum: Rime, on Contact)
// ---------------------------------------------------------------------------

export function chill(g, e) {
  if (!e) return;
  e.chill = Math.max(e.chill | 0, PB.PRACTICUM_EFFECTS['vfx-rime'].chillDurationTurns);
  note(g, 'vfx-rime');
}

/** True on the turns a chilled thing cannot take its step (every other one: half speed). */
export function chillHolds(g, ent) {
  if (!ent || !(ent.chill > 0)) return false;
  const half = PB.calcVfxRimeChillSlow();           // 0.5
  const every = Math.max(2, Math.round(1 / Math.max(0.05, 1 - half)));
  return ((g.turns | 0) % every) === 0;
}

// ---------------------------------------------------------------------------
// The stride: the weave, the seams' bites, the rime stance
// ---------------------------------------------------------------------------

function lithsBeside(g) {
  const p = g.player; const out = {};
  if (typeof g.lithAt !== 'function') return out;
  for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const l = g.lithAt(p.x + ox, p.y + oy);
    if (l && PLATE_OF[l]) out[l] = true;
  }
  return out;
}

function warnOnce(g, lith, line) {
  g._ipWarned = g._ipWarned || {};
  if (g._ipWarned[lith]) return;
  g._ipWarned[lith] = true;
  if (typeof g.pushLog === 'function') g.pushLog(line, '#ffd76a');
}

function spared(g, lith) {
  const p = g.player;
  if ((p.hazardImmune | 0) > 0) { note(g, 'moongate'); return true; }   // Cartulary: The Moongate Table
  if (sheetFiled(g, lith)) { note(g, PLATE_OF[lith]); return true; }
  return false;
}

function hurt(g, n, color) {
  const p = g.player;
  const took = Math.min(n | 0, Math.max(0, (p.hp | 0) - 1));    // the ground never kills
  if (took <= 0) return 0;
  p.hp -= took;
  if (typeof g.spawnFloat === 'function') g.spawnFloat(p.x, p.y, `-${took}`, color);
  return took;
}

/** Called once for every stride the rider actually takes on a plane (finishStride). */
export function onStride(g) {
  const p = g && g.player;
  if (!p || !g.world || g.state !== 'play') return;
  const turned = !!g._ipFacing && g._ipFacing !== p.facing;
  const carried = g._ipMom | 0;                      // the speed she had at the end of the stride before

  // Cartulary, The Weave: on dark ground the motes are there for the taking.
  const pd = g.planeDef || {};
  if (pd.arcana === 'umbra' || pd.family === 'void') {
    g._ipWeave = (g._ipWeave | 0) + 1;
    const gain = PB.checkWeaveEssenceStep(g._ipWeave);
    if (gain > 0) { g.essence = (g.essence | 0) + gain; note(g, 'weave', gain); }
  }

  // The seams beside her.
  const near = lithsBeside(g);
  if (near.verdure && (p.momentum | 0) >= 2 && !spared(g, 'verdure')) {
    p.momentum -= 1;
    warnOnce(g, 'verdure', 'Bramble along the seam catches at her legs: a stride of speed gone. Ember opens bramble.');
    if (typeof g.spawnFloat === 'function') g.spawnFloat(p.x, p.y, 'briar', '#6f9e57');
  }
  if (near.rime && turned && carried >= 2) {
    if (spared(g, 'rime')) {
      p.momentum = Math.max(p.momentum | 0, PG.inplayIceTurn(carried,
        Math.round(PB.CADASTRE_EFFECTS['lith-ice'].turnPreservationRatio * 1000), () => PB.calcIceTurnSpeed(carried)));   // 75% kept through the turn
    } else {
      p.momentum = 0;
      warnOnce(g, 'rime', 'She turns on the ice beside the plug and her feet go out from under the gallop. Verdure opens ice.');
      if (typeof g.spawnFloat === 'function') g.spawnFloat(p.x, p.y, 'spin-out', '#8fc8ea');
    }
  }
  if (near.ember && !spared(g, 'ember')) {
    if (hurt(g, 1, '#c9682f')) warnOnce(g, 'ember', 'The slag beside you is still hot enough to matter. Rime opens slag.');
  }
  if (near.aether && ((g.turns | 0) % 3) === 0) {
    const immune = (p.hazardImmune | 0) > 0;
    if (immune) note(g, 'moongate');
    else {
      const filed = sheetFiled(g, 'aether');
      const bite = filed ? PB.calcLightningDamage(2) : 2;                    // the sheet halves it; it does not stop it
      if (filed) note(g, 'lith-brass');
      if (hurt(g, bite, '#c8a94a')) warnOnce(g, 'aether', 'The brass lattice arcs to the nearest iron, which is yours. Umbra opens brass.');
    }
  }

  // Practicum, Rimewall: a rider who has raised one keeps the stance. A turn re-lays the barrier, a dozen turns apart.
  if (g._ipRimeDrill && turned && !(p.rimeBarrier > 0) && ((g.turns | 0) - (g._ipRimeAt | 0)) >= 12) {
    p.rimeBarrier = PB.calcRimewallAbsorbBlow();
    g._ipRimeAt = g.turns | 0;
    if (typeof g.spawnFloat === 'function') g.spawnFloat(p.x, p.y, 'rime', '#9fd8ff');
  }

  // Cadastre, A Sealed Vault in Plan: the recess the blueprint promised,
  // found the first time she stands inside the room it drew.
  const vault = g.world && g.world.vault;
  if (vault && !vault._ipGrand && PB.CADASTRE_EFFECTS['vault-plan'].guaranteedGrandRelic
    && vault.cells && vault.cells.some((c) => c[0] === p.x && c[1] === p.y)) {
    vault._ipGrand = 1;
    note(g, 'vault-plan');
    if (typeof g.rollNamedOrLoot === 'function' && typeof g.giveKitItem === 'function') {
      const recess = g.rollNamedOrLoot('vault', true);
      if (recess) g.giveKitItem(recess, `A reliquary recess, exactly where the plan inked it: ${recess.name}.`);
    }
  }

  g._ipFacing = p.facing;
  g._ipMom = p.momentum | 0;
}

/** Called once a turn from endPlayerTurn, beside the residual charge and the Withheld Six. */
export function onTurn(g) {
  const p = g && g.player;
  if (!p || !g.world) return;
  if ((p.hazardImmune | 0) > 0) { p.hazardImmune -= 1; if (p.hazardImmune <= 0) delete p.hazardImmune; }

  // Cadastre, Verdant Surfacing: on verdant ground the mount grazes as she goes.
  if (g.state === 'play' && g.planeDef && g.planeDef.arcana === 'verdure' && p.hp > 0 && p.hp < p.hpMax) {
    const grazed = PB.calcGrassGrazingVitality('verdant');
    if (grazed > 0) { p.hp = Math.min(p.hpMax, p.hp + grazed); note(g, 'surface-verdant', grazed); }
  }

  // the snare's drain
  const drain = PB.PRACTICUM_EFFECTS.wake.hpDrainPerTurn;
  for (const e of (g.enemies || []).slice()) {
    if (!e || !(e.snareDrain > 0) || !(e.hp > 0)) continue;
    e.snareDrain--;
    g.damageEnemy(e, drain, '#a8e05f', { noEnthusiasm: true, noArcana: true, inplay: true });
  }
  for (const e of (g.enemies || [])) if (e && e.chill > 0) e.chill--;

  burnTick(g);

  // a void-knot and a rider standing still beside it
  if ((p.momentum | 0) === 0 && lithsBeside(g).umbra && !spared(g, 'umbra')) {
    const pull = Math.max(1, Math.floor((p.hp | 0) / 4));
    if (hurt(g, pull, '#8d78b8')) warnOnce(g, 'umbra', 'The void-knot draws on whatever stands still beside it. Aether opens a void-knot.');
  }
  if (g.state !== 'play') return;
  g._ipFacing = g._ipFacing || p.facing;
  g._ipMom = p.momentum | 0;
}

/** A fresh plane: nothing laid on the last one travels. */
export function onPlane(g) {
  if (!g) return;
  g._ipFire = [];
  g._ipWarned = {};
  g._ipFacing = null; g._ipMom = 0; g._ipWeave = 0;
}

/** A fresh journey. */
export function onRun(g) {
  if (!g) return;
  g._inplay = {};
  g._sheets = {};
  g._ipRimeDrill = false; g._ipRimeAt = 0; g._ipGrazeSpeed = 0;
  onPlane(g);
}

// ---------------------------------------------------------------------------
// The tricks (the Moongate Table's twelve turns)
// ---------------------------------------------------------------------------

const HARMFUL_TRICKS = new Set(['deadfall', 'bait', 'falseway', 'dormant']);

/** True when a trick underfoot is passed over: the gate's fibres still carry the rider. */
export function trickSpared(g, tk) {
  const p = g && g.player;
  if (!p || !((p.hazardImmune | 0) > 0) || !tk || !tk.def || !HARMFUL_TRICKS.has(tk.def.id)) return false;
  note(g, 'moongate');
  if (typeof g.pushLog === 'function') g.pushLog(`The gate's fibres still carry you: you pass over ${tk.def.name} and it does not take.`, '#bfe9ff');
  return true;
}

// ---------------------------------------------------------------------------
// The top speed and the hollow walls
// ---------------------------------------------------------------------------

/** Cartulary, The Nine Points: one more stride of top speed on every saddle. */
export function topSpeed(base) { return PB.calcMountMaxSpeed(base); }

/** Cartulary, The Almanac: how far a hollow wall is sensed with nothing else to help. */
export function senseBase() { return PB.calcAlmanacSecretWallDetectRange(); }

// ---------------------------------------------------------------------------
// The rest, kept - v11.91 (V1191_THE_REST_KEPT). The plain-OPEN plates of
// ledger V1190, kept the same way. Still open, on purpose: the Twenty-Seven,
// the First Survey and the Parcel Card (the Great Game is Douglas's), the
// Gate Network (every crossing is a blind jump by design), and the ground
// that does not exist yet (a plane's morale, storm and flood, tack wear).
// v11.96 (V1196_THE_GROUND): that ground is built in ground.js, with the Twenty-Seven, the
// First Survey and the Gate Network as Douglas chose them. Only the Parcel Card stays open.
// ---------------------------------------------------------------------------

export const MARK_REST = 'V1191_THE_REST_KEPT';

/** Cartulary, The Moongate Table: while the gate carries her, a turned
 *  heading does not spill the gallop. Returns step_momentum's sameHeading. */
export function gallopHeld(g, dir) {
  const p = g && g.player;
  if (!p) return 0;
  if (dir === p.facing) return 1;
  if ((p.hazardImmune | 0) > 0) { note(g, 'moongate'); return 1; }
  return 0;
}

/** Cartulary, A Grant of Arms: the follower's +1 (the rider's is in ward).
 *  Swells the volley's press band; returns what was added. */
export function armsColumn(g, volley) {
  if (!g || !volley || !(g.ascent && g.ascent.arms)) return 0;
  const add = (volley.count | 0) * PB.calcFollowerAttackBonus();
  if (!(add > 0)) return 0;
  volley.dmg = (volley.dmg | 0) + add;
  if (volley.press) volley.press.dmg = (volley.press.dmg | 0) + add;
  note(g, 'arms');
  return add;
}

/** Cadastre, The March in Geometry: a paved step at half a travel point.
 *  Pure on purpose (spawn probes ask the same question); roadSpent tallies. */
export function roadCost(g, x, y, base) {
  if (base == null || !g || !g.march) return base;
  const m = g.march;
  const tid = (m.tiles && m.tiles[y] && m.tiles[y][x]) || '';
  const way = (m.works && m.works[`${x},${y}`] && (m.works[`${x},${y}`].road | 0)) || 0;
  if (tid !== 'road' && way < 2) return base;
  return PB.calcRoadTravelCost(base);
}

/** A discounted step actually spent on the March (the only sub-1 cost). */
export function roadSpent(g, cost) {
  if (cost != null && cost < 1) note(g, 'march-geometry');
}

/** Cadastre, The Steppe in Relief: +2 sight on open ground - the March's
 *  plains and scrub, and the Material Steppe itself. Tallied once a turn. */
export function steppeReach(g) {
  if (!g) return 0;
  let word = '';
  if (g.march && typeof g.marchTerrainAt === 'function') {
    const t = g.marchTerrainAt(g.march.x, g.march.y);
    const id = (t && t.id) || '';
    if (id === 'plains') word = 'plain';
    else if (id === 'scrub' || id === 'road') word = 'open';
  } else if (g.planeDef && g.planeDef.id === 'material') word = 'steppe';
  const bonus = PB.calcSteppeVisionBonus(word);
  if (bonus > 0 && g._ipSteppeTurn !== (g.turns | 0)) {
    g._ipSteppeTurn = g.turns | 0;
    note(g, 'relief-steppe');
  }
  return bonus;
}

/** Cadastre, The Caverns in Relief: is this ground the listening dark? */
export function cavernCave(g) {
  const pd = (g && g.planeDef) || {};
  return pd.id === 'caverns' || pd.family === 'under';
}

/** Footsteps at eight tiles: a live foe close enough to be heard here. */
export function cavernPing(g, e) {
  if (!g || !e || !(e.hp > 0) || !cavernCave(g)) return false;
  const p = g.player;
  if (!p) return false;
  const range = PB.calcCavernAcousticListenRange(true);
  if (!(range > 0)) return false;
  if (Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) > range) return false;
  const key = `${g.depth | 0}:${(g.planeDef && g.planeDef.id) || ''}`;
  if (g._ipCavernKey !== key) { g._ipCavernKey = key; note(g, 'relief-caverns'); }
  return true;
}

/** Practicum, The Threat Map: the floor a living foe can strike next turn -
 *  the four squares beside each of them (the +2 for standing in it is ward's). */
export function threatCells(g) {
  const out = [];
  if (!g) return out;
  const seen = new Set();
  for (const e of (g.enemies || [])) {
    if (!e || !(e.hp > 0) || e.benign) continue;
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = e.x + ox, y = e.y + oy, k = `${x},${y}`;
      if (seen.has(k)) continue;
      if (typeof g.isFloor === 'function' && !g.isFloor(x, y)) continue;
      seen.add(k);
      out.push({ x, y });
      if (out.length >= 400) return out;
    }
  }
  return out;
}

/** Cartulary, The Bestiary: what examining a foe recalls - its reach, its
 *  blow, and the arcana that answers it. Tallied once a beast kind a journey
 *  (the hover asks every frame; the plate counts beasts known, not glances). */
export function recallBits(g, e, proto) {
  if (!PB.calcRecallAnatomyActive() || !e) return [];
  const bits = [e.ranged ? 'looses at seven' : 'strikes beside it', `blow ${e.atk | 0}`];
  if (e.jest) bits.push(`of the ${e.jest} vein`);   // V1192 — the jest bestiary's taxonomy, named at last
  const foeArc = e.arcana || (proto && proto.arcana);
  if (foeArc) {
    const weak = ARCANA_ORDER.find((id) => ARCANA[id] && ARCANA[id].beats === foeArc);
    if (weak && ARCANA[weak]) bits.push(`${ARCANA[weak].name} answers it`);
  }
  if (g) {
    const seen = (g._ipRecalled = g._ipRecalled || {});
    const key = e.type || 'foe';
    if (!seen[key]) { seen[key] = 1; note(g, 'bestiary'); }
  }
  return bits;
}

/** Cartulary, A Requisition: the Bureau's card at a chapter town's gate -
 *  one quiver, once a gate. The chapter houses are the Bureau's own. */
export const REQ_QUIVER = 12;
export function requisition(g, site, plan) {
  if (!site || !plan || plan.size !== 'chapter' || site._ipReq) return null;
  if (!PB.checkBureauRequisition(plan.size, 'bureau')) return null;
  site._ipReq = 1;
  note(g, 'requisition');
  return { kind: 'arrow', count: REQ_QUIVER };
}

/** Practicum, The Unissued Case: +50% essence for a plane cleared under a
 *  sworn Withheld Stricture. The base is the Register's per-plane scale
 *  (calcArchivalEndowment); the helper returns 150% whole, so the bonus is
 *  the delta. codeTable is almanac's CODE, passed by the caller. */
export function clearEssence(g, cleared, depth1, codeTable) {
  if (!g || !cleared) return 0;
  const sworn = g.sworn || [];
  const held = sworn.some((id) => (codeTable || []).some((c) => c && c.id === id && c.withheld));
  if (!held) return 0;
  const base = PB.calcArchivalEndowment(depth1 | 0, sworn.length);
  const bonus = PB.calcWithheldStrictureBonus(base) - base;
  if (!(bonus > 0)) return 0;
  g.essence = (g.essence | 0) + bonus;
  note(g, 'withheld');
  if (typeof g.pushLog === 'function') {
    g.pushLog(`The Unissued Case pays out: +${bonus} essence for a plane cleared under a withheld oath.`, '#ffd76a');
  }
  return bonus;
}

// ---------------------------------------------------------------------------
// Self-check: the arithmetic, on a stub rider. No game, no canvas, no RNG.
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];
  const mk = () => ({
    turns: 7, state: 'play', world: {}, score: 0, essence: 0, enemies: [], effMomMax: 6,
    planeDef: { arcana: 'umbra' }, ascent: { arms: { x: 1 } }, mount: { momMax: 5 }, burning: { reads: {} },
    player: { x: 5, y: 5, hp: 20, hpMax: 40, momentum: 3, facing: 'right', buffs: {} },
    _lith: {}, lithAt(x, y) { return this._lith[`${x},${y}`] || null; },
    isFloor() { return true; }, entityAt() { return null; },
    damageEnemy(e, d) { e.hp -= d; },
  });
  let g = mk();
  if (latticeBlow(g, 10) !== 12) problems.push('a blow on turn 7 (prime) was not 12');
  g.turns = 8; if (latticeBlow(g, 10) !== 10) problems.push('a blow on turn 8 was raised');
  if (matchupBlow(g, 125) !== 135) problems.push(`the matchup drill on a kernel 125 gave ${matchupBlow(g, 125)}, not 135`);
  if (harmonicHeal(g) !== 5 || harmonicHeal(g) !== 0) problems.push('the harmonic mended other than five, once a turn');
  if (blastShare(g, 2) !== 1) problems.push('a blast still falls off');

  g = mk(); g.ascent = null;
  if (ward(g, 9, {}) !== 9) problems.push('a bare rider was warded');
  g.ascent = { arms: {} }; if (ward(g, 9, {}) !== 8) problems.push('arms did not turn one point');
  g.enemies = [{ x: 6, y: 5, hp: 3 }, { x: 4, y: 4, hp: 3 }];
  if (ward(g, 9, {}) !== 6) problems.push('arms and two foes beside did not turn three');
  g.enemies = []; g.ascent = null;
  if (ward(g, 20, { src: { arcana: 'ember' } }) !== 18) problems.push('the shell did not resist a tenth');
  if (ward(g, 9, { boss: true }) !== 6) problems.push('the plating study did not take three');
  g.player.buffs.shield = 15;
  if (ward(g, 9, {}) !== 0 || g.player.buffs.shield !== 6) problems.push('the shell did not soak nine of fifteen');
  if (ward(g, 9, {}) !== 3 || g.player.buffs.shield) problems.push('the shell did not run out at six');
  g.player.rimeBarrier = 1;
  if (ward(g, 9, {}) !== 0 || g.player.rimeBarrier) problems.push('the rime barrier did not take one blow whole');

  g = mk(); g.player.jauntArmed = true; g.player.hp = -4;
  if (!jaunt(g) || g.player.hp !== 4 || g.player.x !== 2 || g.player.jauntArmed) problems.push('the jaunt did not set the rider three back on a tenth of her life');
  if (jaunt(g)) problems.push('the jaunt fired twice on one arming');

  g = mk(); g._lith['6,5'] = 'verdure'; g._ipFacing = 'right';
  onStride(g); if (g.player.momentum !== 2) problems.push('bramble did not take a stride of speed');
  fileSheet(g, 'verdure'); g.player.momentum = 3; onStride(g);
  if (g.player.momentum !== 3 || count(g, 'lith-bramble') !== 1) problems.push('a filed bramble sheet did not spare the rider');
  g = mk(); g._lith['5,6'] = 'rime'; g._ipFacing = 'up'; g._ipMom = 4;
  onStride(g); if (g.player.momentum !== 0) problems.push('a turn on ice did not spin out');
  g = mk(); g._lith['5,6'] = 'rime'; g._ipFacing = 'up'; g._ipMom = 4; g.player.momentum = 1; fileSheet(g, 'rime');
  onStride(g); if (g.player.momentum !== 3) problems.push('a filed ice sheet did not keep three of four');
  g = mk(); g._lith['5,4'] = 'ember'; g.player.hazardImmune = 2;
  onStride(g); if (g.player.hp !== 20 || count(g, 'moongate') !== 1) problems.push('the gate did not carry the rider past the slag');
  onTurn(g); onTurn(g); onStride(g); if (g.player.hp !== 19) problems.push('the gate\'s twelve turns never ran out, or the slag does not bite');
  g = mk(); g._lith['5,4'] = 'ember'; g.player.hp = 1; onStride(g);
  if (g.player.hp !== 1) problems.push('the ground killed a rider');
  g = mk(); g._lith['4,5'] = 'umbra'; g.player.momentum = 0; onTurn(g);
  if (g.player.hp !== 15) problems.push('a void-knot did not draw a quarter from a rider standing still');
  if (!(count(g, 'weave') === 0)) problems.push('the weave counted before eight strides');
  g = mk(); for (let i = 0; i < 8; i++) onStride(g);
  if (g.essence !== 1) problems.push('eight strides on dark ground did not yield one essence');

  g = mk(); igniteTrail(g, 5, 5, 1, 0, 3);
  if (g._ipFire.length !== 3) problems.push('three tiles of a charge were not left burning');
  const foe = { x: 4, y: 5, hp: 10 }; g.enemies = [foe]; onTurn(g);
  if (foe.hp !== 7) problems.push('a foe in the wake did not burn for three');
  if (g._ipFire.length <= 3) problems.push('the fire did not spread');
  for (let i = 0; i < 6; i++) onTurn(g);
  if (g._ipFire.length !== 0) problems.push('the fire did not go out');
  onPlane(g);
  if (!g.burning || !g.burning.reads || g._ipFire.length !== 0) problems.push('a fresh plane kept the fire, or spent the augury state');

  if (topSpeed(5) !== 6) problems.push('the Nine Points did not add a stride of top speed');
  if (senseBase() !== 3) problems.push('the Almanac does not sense at three');
  if (snareHold(4) !== 7) problems.push('a snare at speed 4 does not hold seven');
  if (sunbeam(mk(), 6, 3) !== 15 || sunbeam(mk(), 5, 3) !== 0 || sunbeam(mk(), 6, 6) !== 0) problems.push('the sunbeam bites off its rule');
  const ch = { chill: 5 }; g = mk(); g.turns = 4;
  if (!chillHolds(g, ch)) problems.push('a chilled thing stepped on an even turn');
  g.turns = 5; if (chillHolds(g, ch)) problems.push('a chilled thing was held on an odd turn');
  if (plateLine(mk(), 'lith-ice').indexOf('not yet filed') !== 0) problems.push('an unfiled sheet did not say so');

  // V1191_THE_REST_KEPT
  g = mk(); g.player.hazardImmune = 3;
  if (gallopHeld(g, 'up') !== 1 || count(g, 'moongate') !== 1) problems.push('the gate did not carry the gallop through a turn');
  g = mk(); if (gallopHeld(g, 'up') !== 0) problems.push('a bare turn kept its gallop');
  g = mk(); g.ascent = { arms: { x: 1 } };
  const vol = { dmg: 4, count: 3, press: { dmg: 2 } };
  if (armsColumn(g, vol) !== 3 || vol.dmg !== 7 || vol.press.dmg !== 5) problems.push('arms did not lend the column a point a man');
  g = mk(); g.march = { tiles: [['road']], works: {}, x: 0, y: 0 };
  if (roadCost(g, 0, 0, 1) !== 0.5) problems.push('a paved step was not halved');
  g = mk(); g.planeDef = { id: 'material', arcana: 'verdure' };
  if (steppeReach(g) !== 2) problems.push('the steppe relief did not lend two of sight');
  const bits = recallBits(g, { type: 'imp', atk: 6, arcana: 'ember', hp: 9 }, { arcana: 'ember' });
  if (!bits.join(' ').includes('Rime answers it') || count(g, 'bestiary') !== 1) problems.push('the bestiary did not recall the imp');
  recallBits(g, { type: 'imp', atk: 6, arcana: 'ember', hp: 9 }, {});
  if (count(g, 'bestiary') !== 1) problems.push('the bestiary tallied one beast twice');
  g = mk(); const reqSite = {}; const rq = requisition(g, reqSite, { size: 'chapter' });
  if (!rq || rq.count !== REQ_QUIVER || requisition(g, reqSite, { size: 'chapter' }) !== null) problems.push('the requisition card was not honoured once at a chapter gate');
  g = mk(); g.sworn = ['long_sight']; g.essence = 0;
  const codeTbl = [{ id: 'long_sight', withheld: true }, { id: 'no_hiding' }];
  if (!(clearEssence(g, true, 3, codeTbl) > 0) || !(g.essence > 0)) problems.push('a withheld oath did not pay essence on a clear');
  if (clearEssence(g, false, 3, codeTbl) !== 0) problems.push('an uncleared plane paid the syllabus');
  g = mk(); g.enemies = [{ x: 6, y: 5, hp: 3 }];
  if (threatCells(g).length !== 4) problems.push('the threat map did not mark four cells');
  g = mk(); g.planeDef = { id: 'caverns', arcana: 'umbra' };
  if (!cavernPing(g, { x: 9, y: 5, hp: 3 })) problems.push('footsteps at four tiles in the caverns were not heard');
  if (cavernPing(g, { x: 30, y: 5, hp: 3 })) problems.push('footsteps at twenty-five tiles were heard');
  g = mk(); g.planeDef = { arcana: 'verdure' }; g.player.hp = 10; onTurn(g);
  if (g.player.hp !== 11) problems.push('the pasture did not graze a point back');
  g = mk(); g.world.vault = { cells: [[5, 5]] }; let granted = null;
  g.rollNamedOrLoot = () => ({ name: 'a test relic' });
  g.giveKitItem = (it) => { granted = it; return true; };
  onStride(g);
  if (!granted || count(g, 'vault-plan') !== 1) problems.push('the vault plan found no recess');
  return problems;
}
