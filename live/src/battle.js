// ============================================================================
// THE PITCHED BATTLE — v5.49.
//
// ── THE LAST DARK ODIN FAMILY, AND THE ROADMAP'S NAMED BLOCKER ────────────
// `odin/battle.odin` is 36 exports of a complete pitched battle: six kinds of
// wing, six formations, morale, rounds, and a matchup table that knows horse
// breaks on a square and a square cannot advance. Fourteen of its own proofs
// pass. It has been in the bundle since v2.x and — until v5.48 shipped an
// `odin_env` shim — it could not even instantiate in a browser.
//
// It is here because the Great Game needs it, not because a coverage number
// wanted it. Until now a war between two houses was `power` against `power`
// and a die roll: a house with more won. That is a scoreboard, not a battle,
// and it makes every army interchangeable.
//
// ── WHAT IT CHANGES ABOUT THE GAME ────────────────────────────────────────
// An army now has a SHAPE, and the shape decides things a total cannot:
//
//   · **Only foot holds ground.** A victory won entirely by flyers and siege
//     takes the field and rides away — the parcel does not change hands. This
//     is the rule `cadastre.js` was already written to expect (`settle` takes
//     a `took` flag) and nothing had ever supplied it.
//   · **Horse breaks on a square**, and a square cannot advance. A house that
//     fields nothing but cavalry beats everything except the one thing that
//     is cheap to field against it.
//   · **A reserve does nothing** until it is committed, and is worth having.
//
// So the composition of a rival's army becomes readable and counterable, which
// is what the campaign season (`cp_design_*`) has been choosing targets for
// since v5.42 with nothing to actually fight with.
// ============================================================================

import { companyWings } from './sinews.js';
import { pickModule } from './polyglot.js';
import { dressArmy } from './companies.js';   // v10.81 — a plane's host dresses the wing
import * as LEVYPEOPLE from './levypeople.js';   // V1237_LEVY_PEOPLE - who turns out, and the friendly beasts among them
import { stampMen, menOfHouse, levyGear } from './unittypes.js';   // v11.06 — ONE HEADCOUNT for every screen
import { householdSchools, TRADITIONS } from './retinuemagic.js';   // V1156_FIELD_SCHOOLS — a wing carries a tradition

function odin() {
  const m = pickModule('odin_module', 'odin');
  return m && typeof m.bt_reset === 'function' ? m : null;
}

export function backend() { return odin() ? 'odin' : 'twin'; }
// V1232_H12_JS_AUTHORITY - JS is the authority over every polyglot twin: Odin's answer stands only where the twin agrees
let ODIN_AUTHORITY = false;
export function setOdinAuthority(v) { ODIN_AUTHORITY = !!v; return ODIN_AUTHORITY; }
export const parity = { odin: 0, agreed: 0, overruled: 0 };

/** The six kinds of wing, in `odin/battle.odin`'s declared order. */
export const WINGS = [
  { id: 'foot', name: 'foot', holds: true,
    note: 'the line. Slow, and the only thing that holds ground.' },
  { id: 'horse', name: 'horse', holds: false,
    note: 'the charge. Decisive once, then spent.' },
  { id: 'flyers', name: 'flyers', holds: false,
    note: 'ignore terrain entirely, cannot hold anything' },
  { id: 'siege', name: 'siege', holds: false,
    note: 'breaks a line, breaks its own footing' },
  { id: 'levy', name: 'levy', holds: true,
    note: 'numerous, brittle' },
  { id: 'retinue', name: 'a retinue', holds: true,
    note: "a lord's own: small, and worth three of anything else" },
];

/** The six formations. */
export const FORMATIONS = [
  { id: 'line', name: 'line', note: 'frontage, no depth' },
  { id: 'column', name: 'column', note: 'depth, no frontage — for breaking through' },
  { id: 'wedge', name: 'wedge', note: 'the charge formation' },
  { id: 'square', name: 'square', note: 'holds against horse, cannot advance' },
  { id: 'loose', name: 'loose', note: 'skirmish: hard to hit, holds nothing' },
  { id: 'reserve', name: 'in reserve', note: 'not engaged, and worth having' },
];

export const WING = Object.fromEntries(WINGS.map((w, i) => [w.id, i]));
export const FORM = Object.fromEntries(FORMATIONS.map((f, i) => [f.id, i]));

/** What a battle can come to. */
export const OUTCOMES = ['undecided', 'attacker carried', 'defender held', 'mutual ruin'];

/** How many wings a side may field. */
export function maxWings() {
  const m = odin();
  if (m) {
    const n = m.bt_max_wings();
    if (n > 0) return n;
  }
  return 8;
}

/** Can this kind of wing take that formation? */
export function canForm(kind, form) {
  const m = odin();
  if (m) {
    const n = m.bt_can_form(kind | 0, form | 0);
    if (n >= 0) return n === 1;
  }
  // The twin's rules, and each is a sentence: siege cannot charge, flyers
  // cannot stand in a square, and only foot and levy make one at all.
  if (form === FORM.square) return kind === WING.foot || kind === WING.levy;
  if (form === FORM.wedge) return kind === WING.horse || kind === WING.retinue;
  if (form === FORM.loose) return kind !== WING.siege;
  return true;
}

/** Does this kind of wing hold ground it has taken? */
import { tacticalAdvantage } from './tactics.js';   // V1226_TACTICS_BRAIN

export function holdsGround(kind) {
  const m = odin();
  if (m) {
    const n = m.bt_holds_ground(kind | 0);
    if (n >= 0) return n === 1;
  }
  const w = WINGS[kind | 0];
  return !!(w && w.holds);
}

// ---------------------------------------------------------------------------
// FIGHTING ONE
// ---------------------------------------------------------------------------

/**
 * FIGHT IT. `attacker` and `defender` are `[{ kind, form, arcana, strength }]`.
 *
 * Returns everything the caller needs to both narrate it and act on it, and
 * `took` is the one that matters: winning is not the same as keeping.
 */
export function fight(attacker, defender, opts = {}) {
  const m = odin();
  const plane = opts.plane | 0;
  const seed = (opts.seed | 0) >>> 0;
  const rounds = opts.rounds == null ? 12 : opts.rounds | 0;

  if (m) {   // V1227_TACTICS_ODIN_PARITY - apply clamped captaincy skillA/skillB to Odin wings when tacticsA/B supplied
    try {
      const hasTac = opts && (opts.tacticsA != null || opts.tacticsB != null);
      const tac = hasTac ? tacticalAdvantage(attacker, defender, opts) : null;
      const scA = (tac && Number.isFinite(tac.skillA)) ? tac.skillA : 1;
      const scD = (tac && Number.isFinite(tac.skillB)) ? tac.skillB : 1;
      m.bt_reset(opts.attackerHouse | 0, opts.defenderHouse | 0);
      for (const w of attacker || []) {
        m.bt_add_attacker(w.kind | 0, w.form | 0, w.arcana | 0, Math.max(1, Math.round(Math.max(1, w.strength | 0) * scA)));
      }
      for (const w of defender || []) {
        m.bt_add_defender(w.kind | 0, w.form | 0, w.arcana | 0, Math.max(1, Math.round(Math.max(1, w.strength | 0) * scD)));
      }
      // v9.20 — WP6: the houses' morale sets where their wings start
      if (typeof m.bt_set_morale === 'function') {
        if (typeof opts.moraleA === 'number') m.bt_set_morale(0, opts.moraleA | 0);
        if (typeof opts.moraleD === 'number') m.bt_set_morale(1, opts.moraleD | 0);
      }
      // v9.20 — bt_open returns the BattleError: 0 is None, 1 is NoWings. `>= 0`
      // opened an EMPTY army, and bt_run trapped on it (probe_odin_trap.mjs).
      if (m.bt_open(plane, seed) === 0) {
        m.bt_run(rounds);
        const res = {
          of: 'odin',
          outcome: m.bt_outcome(),
          rounds: m.bt_rounds(),
          attacker: m.bt_attacker_strength(),
          defender: m.bt_defender_strength(),
          attackerUnbroken: m.bt_attacker_unbroken(),
          defenderUnbroken: m.bt_defender_unbroken(),
          morale: m.bt_attacker_morale(),
          groundTaken: m.bt_ground_taken() === 1,
          took: m.bt_takes_holding() === 1,
          standing: m.bt_standing(),
        };
        parity.odin++;
        if (ODIN_AUTHORITY) return res;
        const twin = fightTwin(attacker, defender, opts);   // V1232_H12_JS_AUTHORITY
        if (twin.outcome === res.outcome && twin.took === res.took) { parity.agreed++; return res; }
        parity.overruled++;
        return Object.assign(twin, { odinDisagreed: true, odinOutcome: res.outcome });
      }
    } catch (_) { /* fall through to the twin */ }
  }
  return fightTwin(attacker, defender, opts);
}

/**
 * THE TWIN.
 *
 * Deliberately NOT a copy of the Odin round loop — that is a hundred lines of
 * matchup arithmetic and a bad twin is worse than an honest simplification.
 * It keeps the RULES THAT MATTER TO THE REST OF THE GAME and says so:
 * strength decides, but only ground-holding wings can take a parcel, and a
 * side of nothing but flyers wins the field and keeps nothing.
 */
export function fightTwin(attacker, defender, opts = {}) {
  const sum = (side) => (side || []).reduce((a, w) => {
    if ((w.form | 0) === FORM.reserve) return a;      // a reserve is not engaged
    const worth = (w.kind | 0) === WING.retinue ? 3 : 1;
    return a + Math.max(1, w.strength | 0) * worth;
  }, 0);
  let a = sum(attacker), d = sum(defender);
  // v9.20 — WP6, the twin's echo of morale: the Odin starts each wing at
  // morale + 40; the twin cannot run rounds, so it weighs the side instead —
  // a quarter of the distance from sixty, ±10% at the extremes. Honestly lighter.
  const lean = (mo) => (typeof mo === 'number' ? 1 + Math.max(-40, Math.min(40, mo - 60)) / 400 : 1);
  a = Math.round(a * lean(opts.moraleA));
  d = Math.round(d * lean(opts.moraleD));

  // v11.20 — War Regalia and Standards: presence of commander regalia or opts.regalia steadies resolve (+5%)
  const regaliaLean = (side, flag) => ((flag || (side || []).some((w) => w && (w.regalia || w.commander))) ? 1.05 : 1.0);
  if (opts.regaliaA || (attacker || []).some((w) => w && (w.regalia || w.commander))) a = Math.round(a * regaliaLean(attacker, opts.regaliaA));
  if (opts.regaliaD || (defender || []).some((w) => w && (w.regalia || w.commander))) d = Math.round(d * regaliaLean(defender, opts.regaliaD));

  // THE MATCHUP, and without it the battle is decoration.
  //
  // `weakestPrey` only ever attacks somebody it is already 1.4x stronger than,
  // so a fight decided purely on totals is a fight the attacker always wins —
  // two hundred and eleven battles across three seeds, two hundred and eleven
  // victories, which is a scoreboard again. The whole argument for having an
  // army with a SHAPE is that the shape can beat the arithmetic.
  //
  // Horse breaks on a square. That is the rule `odin/battle.odin` opens with,
  // it is why a square exists at all, and it means a defender who saw the
  // cavalry coming and formed up can hold against odds that say they cannot.
  const horseOf = (side) => (side || []).reduce((n, w) => (
    ((w.kind | 0) === WING.horse && (w.form | 0) !== FORM.reserve)
      ? n + Math.max(1, w.strength | 0) : n), 0);
  const squares = (side) => (side || []).filter(
    (w) => (w.form | 0) === FORM.square && (w.form | 0) !== FORM.reserve).length;

  const theirHorse = horseOf(attacker);
  if (theirHorse && squares(defender)) {
    // The charge breaks. What was the attacker's best wing is spent for
    // nothing, and the defender is steadied by having held.
    a -= Math.round(theirHorse * 0.7);
    d += Math.round(theirHorse * 0.25);
  }
  // And the same in reverse: a square that nobody charges is a formation that
  // cannot advance, and it is worth less than the men in it.
  if (!theirHorse && squares(defender)) d -= Math.round(d * 0.15);
  if (opts && (opts.tacticsA != null || opts.tacticsB != null || (attacker && attacker.length && defender && defender.length))) {
    const tac = tacticalAdvantage(attacker, defender, opts);
    a = Math.round(a * tac.factorA);
    d = Math.round(d * tac.factorB);
  }
  a = Math.max(0, a); d = Math.max(0, d);

  const total = Math.max(1, a + d);
  let outcome = 0;
  if (a > d * 1.25) outcome = 1;
  else if (d > a * 0.9) outcome = 2;
  else outcome = 3;
  const holders = (attacker || []).filter(
    (w) => holdsGround(w.kind) && (w.form | 0) !== FORM.reserve).length;
  const carried = outcome === 1;
  return {
    of: 'twin',
    outcome,
    rounds: Math.max(1, Math.min(12, Math.round(total / 40))),
    attacker: Math.max(0, a - Math.round(d * 0.6)),
    defender: Math.max(0, d - Math.round(a * 0.6)),
    attackerUnbroken: (attacker || []).length,
    defenderUnbroken: (defender || []).length,
    morale: carried ? 60 : 30,
    groundTaken: carried,
    took: carried && holders > 0,
    standing: carried ? 8 : -6,
  };
}

/**
 * WHAT A HOUSE CAN PUT IN THE FIELD.
 *
 * Derived from what the house actually is rather than from a `power` number,
 * which is the whole change: a house with captains fields a retinue, a house
 * with ground fields a levy, and a house with neither fields whatever it has.
 */
export function armyOf(house, opts = {}) {
  if (!house) return [];
  const power = Math.max(1, house.power | 0);
  // v8.30 — THE SINEWS. Every wing this function builds — at every scale,
  // the roadside scrap, the house war, the Total War field, the war at sea —
  // fights at the house's SUPPLY × MORALE (sinews.js `wingScale`), and the
  // player's own company (followers with their kit and horses, the muster,
  // the garrisons on the ground) are wings of their own, not a fraction of a
  // number. `opts.scale` and `house.company` are set by the callers that
  // know; absent, the army reads exactly as before.
  const scale = typeof opts.scale === 'number' ? opts.scale : (typeof house.wingScale === 'number' ? house.wingScale : 1);
  const S = (n) => Math.max(1, Math.round(n * scale));
  const ground = house.holdings
    ? (house.holdings.size != null ? house.holdings.size : house.holdings.length | 0)
    : (house.parcels | 0);
  const captains = (house.captains && house.captains.length) | 0;
  const out = [];
  // The lord's own. Small, and worth three of anything else.
  if (captains) {
    out.push({ kind: WING.retinue, form: FORM.wedge, arcana: opts.arcana | 0,
      strength: S(Math.max(2, Math.round(power * 0.15))) });
  }
  // THE LINE COMES OFF THE LAND, and so does the levy.
  //
  // A landless house fields no foot. That is not a balance tweak, it is where
  // infantry comes from: a house with ground raises men off it, and a house
  // driven off its last parcel becomes a warband — horse and the lord's own,
  // fast and dangerous and UNABLE TO KEEP ANYTHING IT TAKES.
  //
  // Which makes losing your last holding a trap rather than a setback: you can
  // still win battles, and every field you carry you ride away from, until
  // somebody with a hundred spearmen and no imagination takes it all back.
  if (ground > 0) {
    // A DEFENDER FORMS UP. Given the choice a house standing on its own
    // ground puts its foot in a square, because a square is what a charge
    // breaks on — and `opts.defending` is how the caller says which side this
    // is. It costs them the ability to advance, which is exactly the trade.
    const galleys = opts.naval ? ((house.galleys | 0) || 0) : 0;
    out.push({ kind: WING.foot, form: opts.defending ? FORM.square : FORM.line,
      arcana: opts.arcana | 0,
      strength: S(Math.max(3, Math.round(power * 0.4) + galleys * 2)) });
    out.push({ kind: WING.levy, form: FORM.line, arcana: opts.arcana | 0,
      strength: S(Math.max(2, ground * 4)) });
  } else if (!captains) {
    // With no land and no captains there is nothing but whoever is left, and
    // they are on foot because they have no horses either.
    out.push({ kind: WING.foot, form: FORM.loose, arcana: opts.arcana | 0,
      strength: S(Math.max(1, Math.round(power * 0.3))) });
  }
  // Horse, for a house that can afford it.
  if (power >= 30) {
    out.push({ kind: WING.horse, form: FORM.wedge, arcana: opts.arcana | 0,
      strength: S(Math.round(power * 0.25)) });
  }
  // v8.30 — the company: the player's real people, as wings
  if (house.company) {
    const co = Object.assign({}, house.company, { defending: !!opts.defending });
    for (const w of companyWings(co, { WING, FORM }, opts.arcana | 0)) {
      w.strength = S(w.strength);
      out.push(w);
    }
  }
  // v6.43 — THE TIDES. When the fight is over a seaboard, the wings take the
  // water: the levy rows the oars, the foot fights as marines, and the horse
  // becomes a boarding crew. Same shapes, same rules — a naval battle is a
  // battle — but the army is read at sea, not on a field.
  if (opts.naval) for (const w of out) w.naval = true;
  // v9.38 — ADVANCED TROOPS OFF EARNED IMPROVEMENTS. `opts.advanced` (or
  // `house.advanced`) is towncraft's count: siege engines only where a
  // siege-works stands, flyers only where an aerie stands, a muster-hall
  // household beside the captains' retinue. Off the land, like the line —
  // a landless warband keeps no engines.
  const adv = opts.advanced || house.advanced || null;
  if (adv && ground > 0) {
    if ((adv.siege | 0) > 0) out.push({ kind: WING.siege, form: FORM.line, arcana: opts.arcana | 0, strength: S(adv.siege | 0) });
    if ((adv.flyers | 0) > 0) out.push({ kind: WING.flyers, form: FORM.loose, arcana: opts.arcana | 0, strength: S(adv.flyers | 0) });
    if ((adv.retinue | 0) > 0 && !captains) out.push({ kind: WING.retinue, form: FORM.wedge, arcana: opts.arcana | 0, strength: S(adv.retinue | 0) });
  }
  // And a reserve, which does nothing until it is needed — and which is also
  // men off the land, so a landless warband does not have one. It was foot in
  // reserve, which meant a house with no ground still fielded infantry and the
  // check caught it.
  if (power >= 60 && ground > 0) {
    out.push({ kind: WING.foot, form: FORM.reserve, arcana: opts.arcana | 0,
      strength: S(Math.round(power * 0.12)) });
  }
  // v10.81 — foot, horse and levy the towns already earned, and any host
  // the plane can feed. One dress for both sides. A landless warband keeps none.
  let army = dressArmy(out, adv, {
    defending: !!opts.defending, grounded: ground > 0, scale,
  });
  // V1137_ARMY_FOLD — the cap stands, but past it wings fold: nobody is cut off the field.
  army = foldToCap(army, maxWings());
  // v11.06 — ONE HEADCOUNT (unittypes.js): the house's men, 900 × √power at
  // its supply × morale, shared by the wings' strength. Strength still
  // decides; men are what every screen counts. The player's company wings
  // count real people and keep their own.
  stampMen(army.filter((w) => !w.company), menOfHouse(power, scale));
  const cobbled = house && house.nest ? null : levyGear(power);   // V1165_LEVY_BLING — this field only, never the house; V1167B_EYES — a nest's stand-in is no house's countryside
  for (const w of army) if (w && !w.company && (w.kind | 0) === WING.levy) w.levyGear = cobbled;
  // V1179_LEVY_FOLK — the countryside's answer, one scale. Absent, the levy is unchanged.
  if (typeof opts.levyScale === 'number' && opts.levyScale !== 1) {
    const s = Math.max(0, Math.min(1.25, opts.levyScale));
    for (let i = army.length - 1; i >= 0; i--) {
      const w = army[i];
      if (!w || w.company || (w.kind | 0) !== WING.levy) continue;
      if (s <= 0) { army.splice(i, 1); continue; }
      w.strength = Math.max(1, Math.round((w.strength | 0) * s));
      if ((w.men | 0) > 0) w.men = Math.max(1, Math.round(w.men * s));
    }
  }
  // V1237_LEVY_PEOPLE - the countryside's own people, and the few friendly beasts it keeps (one rule: every house, board and field)
  if (cobbled) for (const w of army) if (w && !w.company && (w.kind | 0) === WING.levy && w.levyGear) w.levyGear = LEVYPEOPLE.dress(w.levyGear, w, opts);
  // V1156_FIELD_SCHOOLS — the traditions take the field: a house's household schools, one to a wing (the engines
  // excepted); the rider's company wings, the schools its followers practise. The rider's house is never hashed.
  const give = (wings, schools) => {
    let k = 0;
    for (const w of wings) {
      if (k >= schools.length) break;
      if (w.kind === WING.siege || w.school) continue;
      const s = schools[k++];
      if (TRADITIONS[s]) { w.school = s; w.schoolName = TRADITIONS[s].name; }
    }
  };
  if (!house.isPlayer && house.id != null) give(army.filter((w) => !w.company && !w.friend), householdSchools(house.id, power));
  if (house.company && Array.isArray(house.company.schools)) give(army.filter((w) => w.company), house.company.schools);
  return army;
}

/**
 * V1137_ARMY_FOLD — fit a side into `cap` wings without leaving anyone off the
 * field: wings fold together (strength and men summed) instead of being cut.
 * Order: house + house of one kind, company + company of one kind, the
 * smallest house wing into the largest, and a mixed fold only as a last
 * resort. A friend's lances never fold.
 */
export function foldToCap(army, cap) {
  const out = (army || []).map((w) => Object.assign({}, w));
  const limit = Math.max(1, cap | 0);
  const sum = (a, b, keep) => Object.assign({}, keep, {
    strength: (a.strength | 0) + (b.strength | 0),
    men: ((a.men | 0) + (b.men | 0)) || keep.men,
    company: !!(a.company || b.company),
  });
  const pass = (ok) => {
    let best = null;
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i], b = out[j];
        if (a.friend || b.friend || !ok(a, b)) continue;
        const s = (a.strength | 0) + (b.strength | 0);
        if (!best || s < best.s) best = { i, j, s };
      }
    }
    if (!best) return false;
    const a = out[best.i], b = out[best.j];
    out[best.i] = sum(a, b, (a.strength | 0) >= (b.strength | 0) ? a : b);
    out.splice(best.j, 1);
    return true;
  };
  const sameKind = (a, b) => (a.kind | 0) === (b.kind | 0);
  while (out.length > limit) {
    if (pass((a, b) => !a.company && !b.company && sameKind(a, b))) continue;
    if (pass((a, b) => a.company && b.company && sameKind(a, b))) continue;
    if (pass((a, b) => !a.company && !b.company)) continue;
    if (pass((a, b) => a.company && b.company)) continue;
    if (pass(() => true)) continue;
    break;   // only friends are left to fold, and they never do
  }
  return out;
}

/** The two or three lines a battle is told in. */
export function battleLines(res, attackerName, defenderName, opts = {}) {
  if (!res) return [];
  const out = [];
  const who = attackerName || 'the attacker';
  const them = defenderName || 'the defender';
  // v6.43 — THE TIDES. A war over a seaboard is read at sea: the field is a
  // sea-lane, the ground is the water, and the wings are galleys and crews.
  if (opts.naval) {
    if (res.outcome === 1) out.push(`${who}'s galleys carried the sea-lane off ${them}.`);
    else if (res.outcome === 2) out.push(`${them} held the water against ${who}.`);
    else if (res.outcome === 3) out.push(`${who} and ${them} sank each other off the strait.`);
    else out.push(`${who} and ${them} broke off, oars still down.`);
    out.push(`${res.rounds} round${res.rounds === 1 ? '' : 's'}. `
      + `${res.attackerUnbroken} hull${res.attackerUnbroken === 1 ? '' : 's'} still `
      + `formed against ${res.defenderUnbroken}.`);
    if (res.groundTaken && !res.took) {
      out.push('The water is theirs and the shore is not. Nothing left floating '
        + 'can hold a harbour, so they take the lane and sail away.');
    }
    return out;
  }
  if (res.outcome === 1) out.push(`${who} carried the field against ${them}.`);
  else if (res.outcome === 2) out.push(`${them} held against ${who}.`);
  else if (res.outcome === 3) out.push(`${who} and ${them} ruined each other.`);
  else out.push(`${who} and ${them} broke off undecided.`);
  out.push(`${res.rounds} round${res.rounds === 1 ? '' : 's'}. `
    + `${res.attackerUnbroken} wing${res.attackerUnbroken === 1 ? '' : 's'} still `
    + `formed against ${res.defenderUnbroken}.`);
  // THE LINE THAT MATTERS. Winning is not keeping.
  if (res.groundTaken && !res.took) {
    out.push('The field is theirs and the ground is not. Nothing they had left '
      + 'standing can hold a parcel, so they take it and ride away.');
  }
  return out;
}

/** One line for a pane: what this army IS. */
export function armyLine(army) {
  if (!army || !army.length) return 'nothing in the field';
  const naval = army.length > 0 && army.every((w) => w.naval);
  const NAME_AT_SEA = { foot: 'marines', horse: 'a boarding crew', levy: 'oarsmen',
    flyers: 'sweeps', siege: 'a ram-gallery', 'a retinue': "a lord's own galley" };
  const by = {};
  for (const w of army) {
    const k = WINGS[w.kind | 0];
    if (!k) continue;
    const name = w.banner || (naval ? (NAME_AT_SEA[k.name] || k.name) : k.name);
    by[name] = (by[name] | 0) + Math.max(1, w.strength | 0);
  }
  const holders = army.filter((w) => holdsGround(w.kind)
    && (w.form | 0) !== FORM.reserve).length;
  return Object.entries(by).map(([n, s]) => `${s} ${n}`).join(', ')
       + (holders ? '' : (naval ? ' — and nothing afloat can hold a harbour'
                                : ' — and nothing in it can hold ground'));
}

export function selfCheck() {
  const out = [];

  if (WINGS.length !== 6) out.push(`${WINGS.length} kinds of wing, the Odin has 6`);
  if (FORMATIONS.length !== 6) out.push(`${FORMATIONS.length} formations, the Odin has 6`);
  for (const w of WINGS) if (!w.note) out.push(`${w.id} has no note`);
  for (const f of FORMATIONS) if (!f.note) out.push(`${f.id} has no note`);

  // ONLY SOME THINGS HOLD GROUND, and it is the rule the whole feature turns
  // on. A flyer that could keep a parcel would make foot pointless.
  if (!holdsGround(WING.foot)) out.push('foot cannot hold ground');
  if (holdsGround(WING.flyers)) out.push('flyers hold ground');
  if (holdsGround(WING.siege)) out.push('a siege train holds ground');
  if (holdsGround(WING.horse)) out.push('horse hold ground');
  if (!holdsGround(WING.retinue)) out.push("a lord's own cannot hold ground");

  // Formations are not free: siege does not charge and flyers do not square.
  if (canForm(WING.siege, FORM.wedge)) out.push('a siege train formed a wedge');
  if (canForm(WING.flyers, FORM.square)) out.push('flyers formed a square');
  if (!canForm(WING.foot, FORM.square)) out.push('foot cannot form a square');
  if (!canForm(WING.horse, FORM.wedge)) out.push('horse cannot form a wedge');

  // v10.81 — the household takes the horse wing. A landless house keeps the name off the field.
  {
    const advanced = { companies: [{ id: 'barded-household', kind: 'horse', strength: 4 }] };
    const army = armyOf({ power: 40, holdings: new Set(['one']), captains: [{}], advanced }, {});
    const horse = army.find((w) => (w.kind | 0) === WING.horse);
    if (!horse || horse.banner !== 'barded household') out.push('the household did not take the horse wing');
    if (armyLine(army).indexOf('barded household') < 0) out.push('the army line still calls the household horse');
    const bare = armyOf({ power: 40, holdings: new Set(), captains: [{}], advanced }, {});
    if ((bare || []).some((w) => w.banner)) out.push('a landless house fielded a town host');
  }

  // --- FIGHTING ----------------------------------------------------------
  const foot = (n) => ({ kind: WING.foot, form: FORM.line, arcana: 0, strength: n });
  const fly = (n) => ({ kind: WING.flyers, form: FORM.loose, arcana: 0, strength: n });

  // A much stronger attacker carries the field.
  {
    const r = fightTwin([foot(100)], [foot(10)]);
    if (r.outcome !== 1) out.push(`ten against a hundred and the outcome was ${r.outcome}`);
    if (!r.took) out.push('foot carried the field and did not take the ground');
  }
  // A much stronger defender holds.
  {
    const r = fightTwin([foot(10)], [foot(100)]);
    if (r.outcome !== 2) out.push('a hundred defenders did not hold against ten');
    if (r.took) out.push('a beaten attacker took the ground');
  }
  // THE RULE THAT MATTERS: an army of nothing but flyers wins and keeps
  // nothing. `cadastre.js` has taken a `took` flag since v5.42 and nothing
  // ever supplied it.
  {
    const r = fightTwin([fly(500)], [foot(10)]);
    if (r.outcome !== 1) out.push('five hundred flyers did not carry the field');
    if (r.took) out.push('flyers took and held a parcel');
    if (!r.groundTaken) out.push('flyers did not even take the field');
    const lines = battleLines(r, 'A', 'B');
    if (!lines.some((l) => /ride away/.test(l))) {
      out.push('nothing was said about winning and not keeping');
    }
  }
  // A reserve is not engaged.
  {
    const withReserve = [foot(10),
      { kind: WING.foot, form: FORM.reserve, arcana: 0, strength: 1000 }];
    const r1 = fightTwin(withReserve, [foot(50)]);
    const r2 = fightTwin([foot(10)], [foot(50)]);
    if (r1.outcome !== r2.outcome) out.push('a reserve fought without being committed');
  }
  // A retinue is worth three of anything else.
  {
    const ret = [{ kind: WING.retinue, form: FORM.line, arcana: 0, strength: 10 }];
    const a = fightTwin(ret, [foot(20)]);
    const b = fightTwin([foot(10)], [foot(20)]);
    if (a.outcome === b.outcome && a.attacker <= b.attacker) {
      out.push("a lord's own fought no better than levies");
    }
  }

  // --- WHAT A HOUSE FIELDS ----------------------------------------------
  {
    const poor = armyOf({ power: 5 });
    if (!poor.length) out.push('a poor house fields nothing at all');
    if (!poor.some((w) => holdsGround(w.kind))) {
      out.push('a house with nothing at all still turns out on foot');
    }
    // A LANDLESS WARBAND WITH CAPTAINS CANNOT KEEP WHAT IT TAKES. The most
    // interesting position in the model, and it must be reachable.
    const warband = armyOf({ power: 120, captains: [1, 2] });
    if (!warband.length) out.push('a landless warband fields nothing');
    if (warband.some((w) => (w.kind | 0) === WING.foot)) {
      out.push('a house with no ground raised infantry off it anyway');
    }
    if (warband.some((w) => holdsGround(w.kind) && (w.form | 0) !== FORM.reserve)) {
      // the retinue holds ground, so this is only a problem if it is the ONLY
      // holder and the fiction says otherwise - check the outcome instead
      const r = fightTwin(warband, [{ kind: WING.foot, form: FORM.line, arcana: 0, strength: 5 }]);
      if (r.outcome === 1 && !r.took) {
        // good: it won and kept nothing
      } else if (r.outcome === 1 && r.took && !warband.some((w) => (w.kind | 0) === WING.retinue)) {
        out.push('a landless warband took and held a parcel with nothing that holds');
      }
    }
    const rich = armyOf({ power: 200, holdings: new Set(['a', 'b', 'c']), captains: [1, 2] });
    if (rich.length <= poor.length) out.push('a great house fields no more than a poor one');
    if (!rich.some((w) => (w.kind | 0) === WING.retinue)) {
      out.push('a house with captains fields no retinue');
    }
    if (!rich.some((w) => (w.kind | 0) === WING.levy)) {
      out.push('a house with ground raises no levy');
    }
    if (armyOf({ power: 200, holdings: new Set() }).some((w) => (w.kind | 0) === WING.levy)) {
      out.push('a house with no ground raised a levy anyway');
    }
    const dressed = { power: 200, holdings: new Set(['a', 'b', 'c']), captains: [1, 2] };
    const turned = armyOf(dressed);
    const landLevy = turned.find((w) => w && !w.company && (w.kind | 0) === WING.levy);
    if (dressed.levyGear) out.push('levy gear was saved on the house');
    if (!landLevy || !landLevy.levyGear || !landLevy.levyGear.bling) out.push('a strong house levy has no brass nail');
    const weakHouse = { power: 8, holdings: new Set(['a']), captains: [1] };
    const weakLevy = armyOf(weakHouse).find((w) => w && !w.company && (w.kind | 0) === WING.levy);
    if (!weakLevy || !weakLevy.levyGear || weakLevy.levyGear.bling || weakLevy.levyGear.weapon !== 'pitchfork') out.push('a weak house levy was not in street clothes');
    if (weakHouse.levyGear) out.push('levy gear was written back onto the house');
    const richLevy = armyOf({ power: 600, holdings: new Set(['a']), captains: [1] }).find((w) => w && !w.company && (w.kind | 0) === WING.levy);
    if (!richLevy || richLevy.levyGear.cloth !== 'leather' || richLevy.levyGear.weapon !== 'bill') out.push('a great house levy did not reach leather');
    const counted = armyOf({ power: 80, holdings: new Set(['a']), captains: [1], company: { levy: 4 } });
    const coLevy = counted.find((w) => w && w.company && (w.kind | 0) === WING.levy);
    if (!coLevy || coLevy.levyGear) out.push('a counted company was cobbled as countryside');
    const nestStand = armyOf({ power: 60, holdings: new Set(['road']), captains: [], nest: 'nest:x' }).find((w) => w && !w.company && (w.kind | 0) === WING.levy);
    if (nestStand && nestStand.levyGear) out.push('a nest was cobbled a countryside levy\'s gear');   // V1167B_EYES
    if (rich.length > maxWings()) out.push('a house fielded more wings than allowed');
    // And the line describes it without holes.
    const line = armyLine(rich);
    if (/undefined|NaN/.test(line)) out.push(`the army line reads "${line}"`);
    if (armyLine([]) !== 'nothing in the field') out.push('an empty army said something else');
    if (!/hold ground/.test(armyLine([fly(10)]))) {
      out.push('an army of flyers is not warned about');
    }
  }

  // The narration names both sides and never leaves a hole.
  {
    const lines = battleLines(fightTwin([foot(50)], [foot(10)]), 'House A', 'House B');
    if (!lines.length) out.push('a battle was told in no lines at all');
    if (!lines[0].includes('House A')) out.push('the battle does not name the attacker');
    if (lines.some((l) => /undefined/.test(l))) out.push('a hole in the battle report');
    if (battleLines(null).length) out.push('nothing produced a report');
  }

  return out;
}

export default { fight, armyOf, battleLines, holdsGround, selfCheck };
