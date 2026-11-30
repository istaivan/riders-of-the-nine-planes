// beastdamage.js - V1210_BEAST_DAMAGE (Riders 12.10, 12.08 §6b carried). ONE TABLE for what a monster's attack does to a
// WALL, to MEN, and what answers it - read by beastsiege.js (walls), by battlefield's volley/melee hooks (men) and by beastfx.js
// (the visuals draw what the numbers did). Douglas: "attacking large beasts can damage fortresses like siege weapons ... with breath
// or whatever appropriate abilities the monsters have" / "all these attacks obviously need impressive damage calculation wiring".
//
// UNITS. Wall damage is in ONAGER UNITS: siege.ENGINES.onager.dmg (24) x L.dmg x L.wallTake x siege.planEdge, exactly as a stone,
// so one Edge Beast is one engine and a half, never a battery. Men casualties are a FRACTION of the company (`frac`), the same idiom
// as monsterstage's nest volleys (goblin .015, cinder .03); THE TOSS does not change the number, only the picture.
import { ENGINES } from './siege.js';

export const MARK = 'V1210_BEAST_DAMAGE';

/** Against WALLS, per volley/blow, in onager units. `matter` multiplies by the wall's stuff. `burn` = +onager-units/s for `burnFor` s. */
export const WALL = {
  oculant:    { units: 1.0, reload: 5, hit: 0.90, range: 8, aim: 'segment' },
  pyrelisk:   { units: 0.8, reload: 4, hit: 1.00, range: 5, aim: 'segment', still: true, compound: 1.3, compoundCap: 2.5 },
  maulwyrm:   { units: 1.2, reload: 6, hit: 0.85, range: 6, aim: 'segment', matter: { timber: 1.6, earth: 0.8, stone: 0.6, brick: 0.7, ice: 1.4, brass: 0.5 }, burn: 0.4, burnFor: 12 },
  hoarlevian: { units: 1.1, reload: 6, hit: 0.85, range: 7, aim: 'segment', matter: { ice: 0.0, stone: 1.2, brick: 1.1, timber: 0.9, earth: 0.7, brass: 0.8 } },
  graveregal: { units: 1.4, reload: 8, hit: 0.60, range: 6, aim: 'tower' },
  uncolossus: { units: 1.6, reload: 7, gateReload: 1.0, hit: 1.00, range: 2, aim: 'gate', gateRate: 1.5 },   // the GATE: ENGINES.ram.rate x 1.5 per second in contact, like a ram at strength 1.5
};

/** Against MEN, per volley (frac of the company) or per stride in contact; `cone` hits a second company at half. */
export const MEN = {
  oculant:    { frac: 0.04, style: 'beam' },
  pyrelisk:   { frac: 0.04, style: 'beam' },
  maulwyrm:   { frac: 0.06, style: 'breath', cone: true },
  hoarlevian: { frac: 0.06, style: 'breath', cone: true },
  graveregal: { frac: 0.05, style: 'arc' },
  uncolossus: { frac: 0.08, style: 'contact' },
};

/** Shields and arms mitigate by style (battleContext's armsA idiom). */
export const MITIGATION = { beam: 1.0, breath: 0.8, arc: 0.7, contact: 1.0 };

/** The answers: a braced spearwall (`u.square`) halves contact casualties and costs the beast; a ballista bolt; oil over the gate. */
export const COUNTER = {
  spearwallHalves: 0.5,         // contact casualties x this when the company stands in a hedge of spears
  spearwallCost: 0.6,           // beast hp lost per man it WOULD have tossed into the spears
  ballistaHp: 40,               // ENGINES.ballista.kill x this = hp off an Edge Beast per true bolt (~1 hp a shot)
  oilPerStep: 4,                // the gatehouse oil burns the uncolossus for this x step, like a ram
};

/** THE TOSS - the melee casualty made visible; numbers for beastfx. */
export const TOSS = {
  airborneCap: 14,              // at most this many airborne per beast at once; the rest die in place
  goreEvery: 6,                 // one toss in six is a GORE: hooked straight up on the beast's facing side
  lengthsPerMan: 1.2,           // flung distance in man-lengths per man of the beast's height (8.4-man colossus -> ~10 lengths)
  flinchAt: 0.25,               // a company losing >= this fraction to one toss volley takes a one-beat flinch
  flightSeconds: [1.4, 2.2], goreSeconds: 2.6, tumbles: [2, 3], launchDeg: [35, 70],
  ogreOneMan: 3,                // Tier 2: an ogre club gets a one-man toss of this many lengths; nothing smaller tosses
};

/** Collateral: a breath/arc that overshoots its mark by > `over` lands on the nearest civil building within `within`. */
export const COLLATERAL = { over: 2, within: 3 };

/** The wall's material word as the kit/wallpaint know it ('timber and earth' -> 'timber'); unknown -> 'stone'. */
export function stuffOf(siege) {
  const s = siege && ((siege.walls && siege.walls.stuff) || (siege.kind && (siege.kind.stuff || siege.kind.material)) || siege.stuff);
  if (typeof s !== 'string' || !s) return 'stone';
  const w = s.toLowerCase().split(/[\s,/-]+/)[0];
  return w === 'rock' ? 'stone' : w;
}

/** Wall damage for one true volley of `id` on a wall of `stuff`, in HP. `laws` = siege.laws, `planEdge` = siege.planEdge. */
export function wallDamage(id, stuff, laws, planEdge = 1, consecutive = 0) {
  const W = WALL[id];
  if (!W) return 0;
  const L = laws || { dmg: 1, wallTake: 1 };
  const m = W.matter ? (W.matter[stuff] != null ? W.matter[stuff] : 1) : 1;
  const comp = W.compound ? Math.min(W.compoundCap || 99, Math.pow(W.compound, Math.max(0, consecutive))) : 1;
  return ENGINES.onager.dmg * W.units * m * comp * (L.dmg || 1) * (L.wallTake == null ? 1 : L.wallTake) * (planEdge || 1);
}

/** Men lost to one volley/stride of `id` against a company of `men`, after arms mitigation; never below 1 while men stand. */
export function menLost(id, men, opts = {}) {
  const M = MEN[id];
  if (!M || !(men > 0)) return 0;
  let f = M.frac * (MITIGATION[M.style] || 1) * (opts.second ? 0.5 : 1);
  if (M.style === 'contact' && opts.square) f *= COUNTER.spearwallHalves;
  return Math.max(1, Math.round(men * f));
}

/** How many of `lost` men go airborne (the picture), and how many of those are gores. */
export function tossCount(lost, airborneNow = 0) {
  const n = Math.max(0, Math.min(lost, TOSS.airborneCap - airborneNow));
  return { airborne: n, gores: Math.floor(n / TOSS.goreEvery) };
}

/** How far a man flies, in man-lengths, from a beast `menTall` men high. */
export function flingLengths(menTall, gore = false) {
  const base = Math.max(3, (menTall || 5) * TOSS.lengthsPerMan);
  return gore ? base * 0.35 : base;
}

export function selfCheck() {
  const p = [];
  const L = { dmg: 1, wallTake: 1 };
  if (Math.abs(wallDamage('oculant', 'stone', L) - ENGINES.onager.dmg) > 1e-9) p.push('oculant beam is not one onager');
  if (wallDamage('hoarlevian', 'ice', L) !== 0) p.push('frost breath should not touch ice');
  if (!(wallDamage('maulwyrm', 'timber', L) > wallDamage('maulwyrm', 'stone', L) * 2)) p.push('fire breath should favour timber');
  if (!(wallDamage('pyrelisk', 'stone', L, 1, 4) > wallDamage('pyrelisk', 'stone', L, 1, 0) * 2)) p.push('pyrelisk should compound');
  if (wallDamage('pyrelisk', 'stone', L, 1, 40) > ENGINES.onager.dmg * 0.8 * 2.5 + 1e-9) p.push('pyrelisk compounding is uncapped');
  if (menLost('uncolossus', 120) !== 10) p.push(`colossus stride on 120 men should take 10, took ${menLost('uncolossus', 120)}`);
  if (menLost('uncolossus', 120, { square: true }) !== 5) p.push('a braced spearwall should halve the contact loss to 5');
  if (menLost('maulwyrm', 100, { second: true }) !== Math.max(1, Math.round(100 * 0.06 * 0.8 * 0.5))) p.push('cone second company at half');
  const t = tossCount(14, 0); if (t.airborne !== 14 || t.gores !== 2) p.push('toss count 14 -> 14 airborne, 2 gores');
  if (tossCount(20, 10).airborne !== 4) p.push('airborne cap not honoured');
  if (!(flingLengths(8.4) > flingLengths(5.5))) p.push('a taller beast throws farther');
  if (wallDamage('nothing', 'stone', L) !== 0) p.push('unknown id should do 0');
  return p;
}
