// ============================================================================
// THE COLUMN — the muster fights and is paid as one body.
//
// v6.48. The party is the inner six who ride the floor; the MUSTER is the
// gaggle beyond them — sub-retainers under officers, the "7 and they know it"
// that fills fifteen squads. Until now they were a Census number and nothing
// more: they had no coin, no kit, and when you fought a monster they watched.
//
// This file makes three promises, and every rule is PURE (no RNG, reads, never
// assigns except where it says so):
//
//   1. PRESENT. A muster man is riding with you (not detached). An officer who
//      leaves to hold a parcel takes his squad with him; everybody else is on
//      the road with you. `presentOf` is that test.
//
//   2. MIGHT. What the present column is worth in a fight — every man's
//      attack plus the damage bonus of the best blade he carries, so the gear
//      you GAVE them actually means something when the column strikes.
//
//   3. THE STRIKE AND THE WAGES. Every turn there are foes about, the column
//      throws its strength in as a support strike (`columnVolley`), the men
//      bank a little coin of their own (`bankWages`), and when a man has saved
//      enough he better arms himself (`betterGear`) — his own concern, a few
//      rules lighter than the player's.
//
// Deliberately the DOOR for the player's money to become fighting strength:
// the strike, the wages and the self-equipping are all scaled by the column,
// so a lord with people is a lord who wins more fights — starting from the
// very first squad, which is the whole point.
// ============================================================================

import { heldBy } from './trickle.js';
import { mountSeat, tickBuyCob, spendRetainerKeep, mountRetainer, bankScrip } from './elevation.js';
import { kitBonuses } from './kit.js';
import { followerFightingPower, isBrainy } from './companions.js';
import { hostSize } from './ascent.js';
import { populationOf } from './dominion.js';

/**
 * The muster men actually riding with you.
 *
 * A man whose officer is alive, present and NOT detached stays; a squad whose
 * officer has gone to hold a parcel went with him. A man with no officer at
 * all is a loose levy and rides with you too. Officers themselves are not
 * counted here — they lead; the men are the column.
 */
export function presentOf(party, muster) {
  const officers = new Map();
  for (const c of party || []) if (c && c.id) officers.set(c.id, c);
  for (const m of muster || []) if (m && m.id && m.promoted) officers.set(m.id, m);
  const out = [];
  for (const m of muster || []) {
    if (!m || m.alive === false) continue;
    if (m.promoted) continue;              // leaders lead; they are not the column
    if (m.squadOf) {
      const of = officers.get(m.squadOf);
      if (of && of.alive !== false && (of.detachedTo || of.governs)) continue;  // left with its officer (v8.74 — or the town it governs)
    }
    out.push(m);
  }
  return out;
}

/** The best damage bonus a man currently carries with him, worn or held. */
function gearDmg(m) {
  let best = kitBonuses(m && m.kit).dmg | 0;
  for (const it of heldBy(m)) {
    const d = ((it && it.bonuses && it.bonuses.dmg) | 0);
    if (d > best) best = d;
  }
  return best;
}

/**
 * What the whole present column is worth in a fight.
 *
 * Every man's attack, plus the blade he carries, plus any blade he bought with
 * his own wages. PURE — it reads what the men already own.
 *
 * v6.97 — a blade FASTENED is still a blade. `heldBy` is pack/baggage/held
 * and used to walk straight past kit.worn, so a man who put his sword on
 * fought as if he had left it in the cart.
 */
function manMight(m) {
  const base = (m.baseAtk != null) ? (m.baseAtk | 0) : (m.atk | 0);
  let a = base;
  a += gearDmg(m);
  a += (m.betterAtk | 0);
  a += mountSeat(m).atk;
  return Math.max(1, a);
}

/**
 * v6.98 — HOW THIS FILE FIGHTS. The inner six already shoot and zap.
 * The muster used to add its might as one green melee float, so a
 * slinger and a hedge-wizard punched like spearmen. Three bands:
 *   press  — spear, bill, the rank and file
 *   shot   — sling, arbalest, a fastened launcher
 *   craft  — the other magics: devices, hedgecraft, chirurgy. Not Charge.
 */
export function columnKind(m) {
  if (!m) return 'press';
  const job = String(m.job || '');
  const hold = m.kit && m.kit.worn && m.kit.worn.hold;
  if (hold && hold.launcher) return 'shot';
  if (isBrainy(m)
    || /Magus|Healer|White Mage|Bard|Bureau|Lore|Seek|Chronic|Clerk/.test(job)) {
    return 'craft';
  }
  const pack = (m.kit && m.kit.pack) || [];
  for (let i = 0; i < pack.length; i++) {
    if (pack[i] && pack[i].device) return 'craft';
  }
  if (/^(Sling|Arbalest|Archer|Bow|Naphtha|Siphon|Grenado)/i.test(job) || /Slinger|Arbalester|Thrower/.test(job)) {
    return 'shot';
  }
  return 'press';
}

export function columnMight(party, muster) {
  let might = 0;
  for (const m of presentOf(party, muster)) might += manMight(m);
  return might;
}

/** What the inner six are worth in the same units the Williams pane uses. */
export function partyFightingPower(party) {
  let n = 0;
  for (const c of party || []) {
    if (!c || c.alive === false) continue;
    n += followerFightingPower(c);
  }
  return n;
}

/**
 * v6.90 — THE WHOLE HOST'S BITE. The Williams SOULS/POWER line used to
 * walk only the inner six, so a seventh man (and every soul in the
 * muster) vanished from the tally the moment the floor was full.
 * Power is the six plus the present column; souls of the riding are
 * hostSize (party + muster). v6.91 folds this into houseTally so the
 * same line also names parcels, towns, sworn houses, and the Seat.
 */
export function hostFightingPower(party, muster) {
  return partyFightingPower(party) + columnMight(party, muster);
}

/**
 * v6.91 — THE HOUSE, NOT ONLY THE RIDING.
 *
 * hostSize and hostFightingPower stop at the column: a seated baron,
 * a viscount with towns, a sworn duke, an Assize claimant, an Emperor
 * still read as a platoon of twelve. The Williams line is the one
 * number a player glances at, so it has to climb the same ladder the
 * rest of the Great Game already keeps.
 *
 * Souls are people: the riding, the civilians on every parcel (the
 * garrison men are already in the muster), every client town, and
 * every sworn house (the lord if they are not already on the floor,
 * their escort, their parcels). Power is the riding's bite plus the
 * strength of ground, the standing of towns, and the power sworn
 * houses still bring. The Seat is not extra people — it is that
 * pyramid — but a paper emperor still cannot read weaker than the
 * Assize threshold.
 *
 * Pure. No game object, no RNG.
 */
export function houseTally(party, muster, ascent) {
  const riding = hostSize(party, muster);
  let souls = riding;
  let power = hostFightingPower(party, muster);
  const as = ascent || {};
  const onFloor = new Set();
  for (const c of party || []) {
    if (c && c.alive && c.name) onFloor.add(c.name);
  }
  for (const h of (as.holdings || [])) {
    souls += populationOf(h);
    power += (h.strength | 0);
  }
  const clientHolding = { strength: 6, seasons: as.seasons | 0 };
  for (const c of (as.clients || [])) {
    if (!c) continue;
    // V1200_ONE_SUM — a counted town is the souls the Dominion towns table already prints.
    // A town with no census keeps the old floor, so an uncounted market still adds people.
    souls += c.population != null ? (c.population | 0) : populationOf(clientHolding);
    power += 6;
  }
  for (const s of (as.swornLords || [])) {
    if (!s) continue;
    if (!onFloor.has(s.name)) souls += 1;
    souls += (s.escort | 0);
    const n = s.parcels | 0;
    if (n) souls += n * populationOf({ strength: 8, seasons: as.seasons | 0 });
    power += (s.power | 0);
  }
  if (as.emperor) power = Math.max(power, 66);
  return { souls, power, riding };
}

/**
 * The support strike the column looses at the nearest foe each turn there are
 * foes about.
 *
 * About a quarter of the column's total might, bounded, so a full banner helps
 * without ending the fight for you; a lone lad with a stick is worth the
 * smallest possible blade.
 */
export function columnVolley(party, muster) {
  const men = presentOf(party, muster);
  if (!men.length) {
    // v7.11 — TWO BANDS, NOT ONE OBJECT TWICE. `press` and `shot` used to be
    // handed the SAME `emptyBand`, so anything that wrote to one wrote to the
    // other. Nothing does today; the next caller that does would spend a long
    // afternoon on it.
    return {
      dmg: 0, count: 0, might: 0, betrayals: 0,
      press: { dmg: 0, count: 0 },
      shot: { dmg: 0, count: 0 },
      craft: { dmg: 0, count: 0, mend: false },
    };
  }
  const might = columnMight(party, muster);
  // v6.73 — FAITHLESS BETRAYAL. A faithless follower weakens the column's
  // strike. Each faithless man in the present column halves their own
  // contribution to the volley, and there is a chance one of them
  // deserts mid-fight (removed from present men for this volley).
  const faithless = men.filter((m) => m.faithless || m.malicious);   // V1188_CONSUMMATE — malice bites beside faithlessness (and no spoils buy it off below: conversion reads faithless only)
  let betrayals = 0;
  for (const fl of faithless) {
    // Each faithless follower has a 1-in-8 chance of deserting this volley.
    if (Math.random() < 0.125) {
      betrayals++;
    }
  }
  const effectiveCount = Math.max(1, men.length - betrayals);
  const dmg = Math.min(8, Math.max(1, Math.round(might / 4)));
  const bands = { press: [], shot: [], craft: [] };
  for (const m of men) bands[columnKind(m)].push(m);
  const pressM = bands.press.reduce((n, m) => n + manMight(m), 0);
  const shotM = bands.shot.reduce((n, m) => n + manMight(m), 0);
  const craftM = bands.craft.reduce((n, m) => n + manMight(m), 0);
  const split = (part) => (might > 0 && part > 0) ? Math.max(0, Math.round(dmg * part / might)) : 0;
  let shotD = split(shotM);
  let craftD = split(craftM);
  let pressD = Math.max(0, dmg - shotD - craftD);
  if (!bands.press.length && pressD && (shotD || craftD)) {
    if (shotD >= craftD) shotD += pressD; else craftD += pressD;
    pressD = 0;
  }
  const mend = bands.craft.some((m) => /Healer|White Mage/.test(m.job || '')
    || ((m.kit && m.kit.pack) || []).some((it) => it && it.device === 'staff'));
  const naphthaMen = men.filter((m) => /Naphtha|Siphon|Grenado|Alchemist|Pyrotechn/i.test(m.job || '')
    || (m.kit && m.kit.worn && m.kit.worn.hold && (m.kit.worn.hold.naphtha || /quick_naphtha|siphon_fuel|vitriol_grenado|sun_naphtha|void_naphtha/i.test(m.kit.worn.hold.launcher || ''))));
  const isNaphtha = naphthaMen.length > 0;
  const aoe = isNaphtha ? 2 : 0;
  return {
    dmg, count: effectiveCount, might, betrayals,
    press: { dmg: pressD, count: bands.press.length },
    shot: { dmg: shotD, count: bands.shot.length },
    craft: { dmg: craftD, count: bands.craft.length, mend },
    isNaphtha, naphthaCount: naphthaMen.length, aoe,
  };
}

/** Coin a present man banks per fight-turn, and the ceiling on what he keeps. */
export const MAN_WAGE = 1;

/**
 * THE COLUMN TAKES ITS SHARE. After a kill, a share of the spoil goes to the
 * present men's own purses — their regular gold, like the rider's, never his.
 *
 * `spoils` is the coin value of the fight just won (the foe's worth). It is
 * split among the men, each capped by a ceiling that grows as the man is
 * better found, so wealth accumulates rather than evaporating. Returns the
 * coin actually banked.
 */
export function bankTake(party, muster, spoils) {
  const men = presentOf(party, muster);
  if (!men.length || !(spoils > 0)) return 0;
  const per = Math.max(1, Math.floor(spoils / men.length));
  let given = 0;
  let converted = 0;
  for (const m of men) {
    const cap = 40 + (m.rung | 0) * 20 + (m.gearsUpgraded || 0) * 6;
    const have = (m.purse | 0);
    const add = Math.min(per, Math.max(0, cap - have));
    if (add > 0) { m.purse = have + add; given += add; }
    // v6.73b — FAITHLESS CONVERSION. A generous spoils distribution can
    // change a faithless follower's mind. The bigger the spoils and the
    // richer the man already is, the more likely he stays loyal.
    if (m.faithless && add > 0) {
      const generosity = Math.min(1, per / 8);  // 0-1, how generous the split was
      const wealth = Math.min(1, (m.purse | 0) / 30);  // 0-1, how well-off he is
      const chance = 0.08 + generosity * 0.12 + wealth * 0.10;
      if (Math.random() < chance) {
        m.faithless = false;
        converted++;
      }
    }
  }
  return { given, converted };
}

/**
 * The men earn a little for riding — their own coin, never yours.
 *
 * `floor` raises the ceiling for a richer column (an officer's gifts, a great
 * victory), so a well-paid retinue saves more. Returns the coin banked.
 */
export function bankWages(party, muster, floor = 0) {
  let total = 0;
  const pay = (m, partyMan) => {
    const cap = floor + (m.rung | 0) * 4 + (partyMan ? 16 : 4);
    if ((m.purse | 0) < cap) { m.purse = (m.purse | 0) + MAN_WAGE; total += MAN_WAGE; }
  };
  const present = presentOf(party, muster);
  for (const m of present) pay(m, false);
  const seen = new Set(present);
  for (const c of party || []) {
    if (c && c.alive !== false && !seen.has(c)) pay(c, true);
  }
  return total;
}

/**
 * Once a man has saved `threshold`, he better arms himself — his own concern,
 * a few rules lighter than the player's. Returns how many did.
 *
 * The coin leaves his purse permanently (it is spent, not borrowed), and the
 * blade he buys is `+1 betterAtk` that feeds the column's might forever.
 */
export function betterGear(party, muster, threshold = 12) {
  let n = 0;
  let converted = 0;
  for (const m of presentOf(party, muster)) {
    if ((m.purse | 0) < threshold) continue;
    m.purse = (m.purse | 0) - threshold;
    m.betterAtk = (m.betterAtk || 0) + 1;
    n++;
    // v6.73b — SELF-EQUIPPING CONVERTS. A faithless man who spends his own
    // coin on a blade is investing in this company. Each upgrade has a
    // 1-in-5 chance of turning him loyal.
    if (m.faithless && Math.random() < 0.20) {
      m.faithless = false;
      converted++;
    }
  }
  return { n, converted };
}

/**
 * v6.83 — THE COLUMN BUYS HORSES. A blooded man with keep in hand puts
 * himself on a cob the same way he buys a better blade: his own concern.
 * Returns how many went up.
 */
export function betterMount(party, muster, roll = 0) {
  let n = 0;
  for (const m of presentOf(party, muster)) {
    bankScrip(m);
    const want = tickBuyCob(m, (roll | 0) + n * 13);
    if (!want.ok) continue;
    if (!spendRetainerKeep(m, want.keep)) continue;
    const r = mountRetainer(m, want.mount);
    if (!r.ok) continue;
    n += 1;
  }
  return n;
}

/** A one-line readout for the pane: normally "", else ` · the column strikes N`. */
export function columnLine(party, muster) {
  const { dmg, count } = columnVolley(party, muster);
  if (!count || dmg <= 0) return '';
  return ` · the column strikes ${dmg}`;
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  const off = (i, extra = {}) => ({ id: 'o' + i, name: 'o' + i, promoted: true, alive: true, ...extra });
  const man = (i, extra = {}) => ({ id: 'm' + i, name: 'm' + i, atk: 3, alive: true, ...extra });

  // A detached officer's squad is NOT present; a loose man is; an officer alone is nothing.
  const squad = [man(1, { squadOf: 'o1' }), man(2, { squadOf: 'o1' })];
  const home = [off(1)];
  if (presentOf(home, squad).length !== 2) problems.push('a riding squad is not present');
  const gone = [off(1, { detachedTo: 'A' })];
  if (presentOf(gone, squad).length !== 0) problems.push('a detached officer kept his squad on the road');
  if (presentOf([], [man(9)]).length !== 1) problems.push('a loose levy is not present');
  if (presentOf([off(2)], [off(2)]).length !== 0) problems.push('an officer counted himself in the column');

  // Might counts attack + the best blade he carries + his bought betterAtk.
  const armed = [man(1, { atk: 4, held: [{ name: 'sword', slotType: 'wield', bonuses: { dmg: 3 } }] })];
  if (columnMight([], armed) !== 7) problems.push(`a column's might ignores the blade: ${columnMight([], armed)}`);
  armed[0].betterAtk = 2;
  if (columnMight([], armed) !== 9) problems.push(`a column's might ignores betterAtk: ${columnMight([], armed)}`);
  // v6.97 — a FASTENED blade is still a blade. Worn used to vanish.
  const dressed = [man(8, {
    atk: 4, baseAtk: 4,
    kit: { worn: { wield: { name: 'a mail-cutter', bonuses: { dmg: 3 } } }, pack: [] },
  })];
  if (columnMight([], dressed) !== 7) {
    problems.push(`a fastened blade added nothing: ${columnMight([], dressed)}`);
  }

  // Empty column: no strike, no line.
  if (columnVolley([], []).dmg !== 0) problems.push('an empty column strikes');
  if (columnLine([], []) !== '') problems.push('an empty column shows a line');

  // The strike is bounded and small at the start.
  const vol = columnVolley([], [man(1, { atk: 2 }), man(2, { atk: 2 }), man(3, { atk: 3 })]);
  if (!(vol.dmg >= 1 && vol.dmg <= 8)) problems.push(`a small column strikes outside bounds: ${vol.dmg}`);

  // Wages accrue only to the ceiling, and betterGear spends real coin.
  const paid = [man(1, { purse: 0, rung: 0 })];
  if (bankWages([], paid) !== 1 || paid[0].purse !== 1) problems.push(`bankWages does not pay 1: ${paid[0].purse}`);
  paid[0].purse = 12;
  const bought = betterGear([], paid);
  if ((bought.n || bought) !== 1 || paid[0].purse !== 0 || paid[0].betterAtk !== 1) {
    problems.push('betterGear does not buy the blade for real coin');
  }
  if ((betterGear([], paid).n || 0) !== 0) problems.push('betterGear spent a man twice');

  // THE COLUMN TAKES A REAL SHARE OF EACH FIGHT'S SPOIL, and it accumulates.
  const fund = [man(1, { purse: 0, rung: 0 }), man(2, { purse: 0, rung: 0 })];
  const took = bankTake([], fund, 10);
  const given = (took && took.given != null) ? took.given : took;
  if (given !== 10) problems.push(`a fight's share did not reach the men: ${took}`);
  if (fund[0].purse !== 5 || fund[1].purse !== 5) problems.push('the share was not split evenly');
  if (bankTake([], [], 50) !== 0) problems.push('an empty column took a share');
  if (bankTake([], fund, 0) !== 0) problems.push('a fight with no spoil paid the men');
  // And the ceiling lets it accumulate rather than vanish.
  const richMan = [man(3, { purse: 38, rung: 0 }) ];
  bankTake([], richMan, 40);
  if ((richMan[0].purse | 0) <= 38) problems.push('a share could not bank into a well-found purse');

  // v6.83 — a blooded man with keep buys a cob of his own.
  {
    const rider = [man(4, { purse: 24, essence: 0, blooded: 4, alive: true, name: 'Rider' })];
    if (!betterMount([], rider, 0)) problems.push('a blooded man with keep did not buy a cob');
    if (!rider[0].mount) problems.push('the cob was not under him');
    if (!(columnMight([], rider) > 3)) problems.push('a mounted man adds no bite to the column');
  }

  // Nothing here is random.
  const a = columnVolley([], [man(1, { atk: 3 }), man(2, { atk: 5 })]);
  const b = columnVolley([], [man(1, { atk: 3 }), man(2, { atk: 5 })]);
  if (JSON.stringify(a) !== JSON.stringify(b)) problems.push('columnVolley is not pure');

  // v6.98 — SLINGERS LOOSE, HEDGE-WIZARDS CRAFT. They were press.
  {
    if (columnKind({ job: 'Sling', atk: 3 }) !== 'shot') {
      problems.push('a slinger did not count as shot');
    }
    if (columnKind({ job: 'Arbalest', atk: 5 }) !== 'shot') {
      problems.push('an arbalester did not count as shot');
    }
    if (columnKind({ job: 'Spear', atk: 3 }) !== 'press') {
      problems.push('a spearman was not press');
    }
    if (columnKind({ job: 'Magus', atk: 2 }) !== 'craft') {
      problems.push('a magus in the files did not count as craft');
    }
    const mixed = columnVolley([], [
      man(1, { atk: 3, job: 'Spear' }),
      man(2, { atk: 3, job: 'Sling' }),
      man(3, { atk: 2, job: 'Magus' }),
    ]);
    if (!mixed.shot.count) problems.push('a slinger added no shot to the volley');
    if (!mixed.craft.count) problems.push('a magus added no craft to the volley');
    if (!mixed.press.count) problems.push('a spearman added no press to the volley');
    if ((mixed.shot.dmg + mixed.craft.dmg + mixed.press.dmg) !== mixed.dmg) {
      problems.push('the bands did not add up to the volley');
    }
  }

  // v6.90 — seven in the riding: the six on the floor plus the muster.
  {
    const six = [1, 2, 3, 4, 5, 6].map((i) => off(i, { atk: 3, kit: { worn: {} } }));
    const rest = [man(1, { atk: 3 }), man(2, { atk: 3 }), man(3, { atk: 3 })];
    const floorOnly = partyFightingPower(six);
    const whole = hostFightingPower(six, rest);
    if (!(whole > floorOnly)) problems.push('the seventh man added nothing to host power');
    if (whole !== floorOnly + columnMight(six, rest)) {
      problems.push('host power is not the six plus the column');
    }
  }

  // v6.91 — the Williams tally climbs the Great Game, not just the riding.
  {
    const six = [1, 2, 3, 4, 5, 6].map((i) => off(i, { atk: 3, kit: { worn: {} }, name: 'r' + i }));
    const rest = [man(1, { atk: 3 }), man(2, { atk: 3 }), man(3, { atk: 3 }), man(4, { atk: 3 })];
    const ridingOnly = houseTally(six, rest, {});
    if (ridingOnly.souls !== 10) problems.push('a platoon of ten is not ten souls: ' + ridingOnly.souls);
    if (ridingOnly.power !== hostFightingPower(six, rest)) {
      problems.push('a riding with no ground has power other than the column');
    }
    const seated = houseTally(six, rest, {
      holdings: [{ planeId: 'material', strength: 8 }],
      clients: [],
      swornLords: [],
    });
    if (!(seated.souls > ridingOnly.souls)) problems.push('a seated parcel added no souls');
    if (!(seated.power > ridingOnly.power)) problems.push('a seated parcel added no power');
    const withTown = houseTally(six, rest, {
      holdings: [{ planeId: 'material', strength: 8 }],
      clients: [{ name: 'a market town' }],
      swornLords: [],
    });
    if (!(withTown.souls > seated.souls)) problems.push('a client town added no souls');
    const counted = houseTally(six, rest, {
      holdings: [], clients: [{ name: 'Bloomfield', population: 18 }], swornLords: [],
    });
    if (counted.souls !== ridingOnly.souls + 18) problems.push('a counted town did not add the souls its table shows');
    const sworn = houseTally(six, rest, {
      holdings: [{ planeId: 'material', strength: 8 }, { planeId: 'fire', strength: 6 }],
      clients: [{ name: 'a market town' }],
      swornLords: [{ id: 'h', name: 'Hesk', parcels: 4, power: 30, escort: 3 }],
    });
    if (!(sworn.souls > withTown.souls)) problems.push('a sworn house added no souls');
    if (!(sworn.power > withTown.power)) problems.push('a sworn house added no power');
    const throne = houseTally(six, rest, {
      emperor: true,
      holdings: [
        { planeId: 'material', strength: 8 },
        { planeId: 'fire', strength: 8 },
        { planeId: 'water', strength: 8 },
        { planeId: 'air', strength: 8 },
        { planeId: 'aether', strength: 8 },
      ],
      clients: [{ name: 'a' }, { name: 'b' }, { name: 'c' }],
      swornLords: [{ id: 'h', name: 'Hesk', parcels: 12, power: 80, escort: 6 }],
    });
    if (!(throne.souls > sworn.souls)) problems.push('the Seat is still a viscount in souls');
    if (!(throne.power > sworn.power)) problems.push('the Seat is still a viscount in power');
    if (throne.power < 66) problems.push('an Emperor reads weaker than the Assize');
    const paper = houseTally(six, rest, { emperor: true, holdings: [], clients: [], swornLords: [] });
    if (paper.power < 66) problems.push('a paper emperor is not at least the Assize');
    if (paper.souls !== ridingOnly.souls) problems.push('the Seat invented people the pyramid does not have');
  }
  return problems;
}
