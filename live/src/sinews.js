// ============================================================================
// THE SINEWS OF WAR — what the ground pays, and what that buys on the board.
// v8.30.
//
// Douglas, 2026-09-19: *"really strongly get the wiring done of the 4X
// strategy link between the economy of what the parcels produce and the
// effect on the great game … the whole ascent to Emperor, all the tiers and
// all the possible scales of total war type battles … proceeds going to the
// armies at-scale and effects on morale and all that."*
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// A house's yield on the board was `holdings.size * 2`. Every parcel of every
// plane paid the same two, whatever it was made of; an army's strength was a
// fraction of `power`, and `power` moved by conquest, by reversal and by a
// flat arrears rule. The parcels the player took (v8.18) produced grain,
// iron, salt, remounts, parchment, coin and goods into a strongbox — and
// nothing on the board read any of it. Two economies, one of them a number.
//
// ── THE LINK ──────────────────────────────────────────────────────────────
// ONE ground, ONE produce table (holding.js), read for EVERY house:
//
//   INCOME     a house's regions are read as parcels of their plane — the
//              plane's cues (arcana × section) give the census, holding.js
//              `produce()` gives coin and grain — and the player's holdings
//              are read from their real census. The board's yield IS this.
//   THE CHEST  each house keeps coin across seasons; upkeep is its power and
//              its captains; the CHEST pays or does not.
//   SUPPLY     chest and income against upkeep, 0.5 … 1.4. A paid, fed army
//              fights above its number; a starved one below it. This is the
//              multiplier `armyOf` puts on every wing, at every scale — a
//              roadside scrap, a house war, the Total War field, the naval
//              war over a seaboard — because they all build their wings
//              through `armyOf`.
//   MORALE     0..100, drifting toward what supply and the last field
//              warrant; it rides the same multiplier and is what the
//              Odin's `bt_attacker_morale` is compared against.
//   POWER      drifts by the balance of the chest: a house that out-earns
//              its upkeep climbs, one that cannot pay falls. Power is what
//              every rung of the ascent tests (`detectRung`, `canTakeTheSeat`,
//              the Assize, the leader), so the whole ladder to Emperor now
//              stands on what the ground pays.
//   THE COMPANY the player's OWN people — followers with their kit and
//              horses (companions.js `followerForce`), the muster, the
//              garrisons on the ground being fought over — are wings in the
//              player's army, not a fraction of a number.
//
// Pure. game.js and greatgame.js own the objects and call in.
// ============================================================================

import { produce, syntheticCensus } from './holding.js';
import { PLANES } from './data.js';
import { townYield, SOULS_BY_SIZE } from './country.js';
import { rollSpecialty } from './specialty.js';   // v8.74 — a board town's artificer   // v8.70 — a town's season, the same for every house
import { rivalCircuit } from './carried.js';       // v9.00 -- rival houses run carried-trade circuits
import { hallTraits } from './vices.js';           // v10.60 -- vices and virtues applied fairly to all factions

const PLANE_BY_ID = Object.fromEntries(PLANES.map((p) => [p.id, p]));

/** A stable small hash for a region id. */
function hashId(id) {
  let h = 2166136261;
  const s = String(id || '');
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h >>> 0;
}

const censusCache = new Map();

/** The census of a board region, from the plane's cues. Cached by id. */
export function regionCensus(region) {
  if (!region) return null;
  const key = region.id || `${region.plane}:${region.biome}`;
  if (censusCache.has(key)) return censusCache.get(key);
  const plane = PLANE_BY_ID[region.plane || region.beneath || region.realm];
  const c = syntheticCensus(plane ? plane.arcana : 'aether', region.biome, hashId(key));
  censusCache.set(key, c);
  return c;
}

/**
 * v8.74 — A BOARD TOWN'S ARTIFICER, rolled once from its region's census, the
 * way the player's towns roll theirs from their ground — so a rival's
 * workshops pay its house by the same artisans.artisanSeason.
 */
const artificerCache = new Map();
export function regionArtificer(region) {
  if (!region || !region.town) return null;
  const key = region.id || `${region.plane}:${region.biome}`;
  if (!artificerCache.has(key)) artificerCache.set(key, rollSpecialty((hashId(key) ^ 0x5a17) >>> 0, regionCensus(region)) || null);
  return artificerCache.get(key);
}

/** What a board region pays a season to whoever holds it: { coin, grain, stores }. */
export function regionIncome(region, season) {
  const g = regionCensus(region);
  const made = produce({ designation: 'R', strength: 8, ground: g }, { season: season | 0 });
  // a board REGION is a country — a third of a plane, many fields — where the
  // player's holding is one parcel of it: three parcels' worth per region
  const out = { coin: made.coin * 3, grain: (made.stores.grain | 0) * 3, stores: made.stores };
  // v8.70 — AND ITS TOWN PAYS ITS DUES, by the same rule the player's client
  // towns pay by. A board town is counted at its size's souls (a chapter 4,
  // a town 10, a seat 18) — the board keeps no census of a rival's town.
  if (region && region.town) {
    const souls = region.town.population || SOULS_BY_SIZE[region.town.size] || SOULS_BY_SIZE.hamlet;   // v8.72 — the one scale (same numbers)
    const setting = region.town.setting || (region.realm === 'reach' ? 'reach' : 'open');
    const plane = PLANE_BY_ID[region.plane || region.realm];
    const y = townYield({
      setting, arcana: region.arcana || (plane && plane.arcana), population: souls,
      artificer: regionArtificer(region), edge: region.town.edge, edgeWorks: region.town.edgeWorks,
    });   // v8.74, v11.11 — worked Edge pieces pay a rival's town by the same townYield
    out.coin += y.coin;
    out.grain += y.stores.grain | 0;
    out.town = y;
  }
  return out;
}

/**
 * A house's income this season. `map` is the lattice; a holding that is a
 * whole plane id (the pre-lattice shape) is read as three regions' worth.
 * `override` lets game.js pass the player's real produce.
 */
export function houseIncome(lord, map, season, override) {
  if (override) return override;
  const out = { coin: 0, grain: 0, regions: 0 };
  const ids = lord && lord.holdings ? Array.from(lord.holdings.size != null ? lord.holdings : lord.holdings) : [];
  for (const id of ids) {
    const r = map && map.regions ? map.regions.get(id) : null;
    if (r) {
      const inc = regionIncome(r, season);
      out.coin += inc.coin; out.grain += inc.grain; out.regions += 1;
    } else if (PLANE_BY_ID[id]) {
      const inc = regionIncome({ id: `${id}:plane`, plane: id, biome: null }, season);
      out.coin += inc.coin * 3; out.grain += inc.grain * 3; out.regions += 3;
    }
  }
  return out;
}

/**
 * v10.82 — the turn pays what the ground pays.
 * The board turn used to add holdings.size * 2, whatever the parcel was.
 * Median region coin on the seed-31 lattice is 18 (297 regions). A holding
 * pays 2, plus one for every 9 coin past that median, minus the old
 * floor(0.6 per holding). A plane key is one seat on this turn.
 * houseIncome still reads a plane as a country for the season.
 */
export const GROUND_MEDIAN = 18;
export function groundTurn(lord, map, season) {
  const ids = lord && lord.holdings
    ? Array.from(lord.holdings.size != null ? lord.holdings : lord.holdings)
    : [];
  if (!ids.length) return 0;
  let coin = 0;
  const n = ids.length;
  for (const id of ids) {
    const r = map && map.regions ? map.regions.get(id) : null;
    if (r) coin += regionIncome(r, season | 0).coin | 0;
    else if (PLANE_BY_ID[id]) coin += regionIncome({ id: `${id}:plane`, plane: id, biome: null }, season | 0).coin | 0;
    else coin += GROUND_MEDIAN;
  }
  const income = n * 2 + Math.round((coin - GROUND_MEDIAN * n) / 9);
  const upkeep = Math.floor(n * 0.6);
  return income - upkeep;
}

/**
 * v10.40 — ARTISAN TIERS OF A HOUSE.
 * Sum of workshop tiers (1: workshop, 2: journeymen, 3: masters, 4: legend)
 * across the ground the house holds. Symmetrically read:
 *   - Player: held parcels in ascent.holdings with h.specialty + client towns with artificer.
 *   - Rival: held regions with towns, read via regionArtificer(region).
 */
export function artisanTiersOf(lord, map, ascent) {
  if (!lord) return 0;
  let total = 0;
  if (lord.isPlayer) {
    for (const h of ((ascent && ascent.holdings) || [])) {
      if (h && h.specialty && (h.specialty.tier | 0) > 0) {
        total += (h.specialty.tier | 0);
      }
    }
    for (const c of ((ascent && ascent.clients) || [])) {
      if (c && c.artificer && (c.artificer.tier | 0) > 0) {
        total += (c.artificer.tier | 0);
      }
    }
    return total;
  }
  if (lord.holdings && map && map.regions) {
    const ids = Array.from(lord.holdings.size != null ? lord.holdings : lord.holdings);
    for (const id of ids) {
      const r = map.regions.get(id);
      if (r && r.town) {
        const art = regionArtificer(r);
        if (art && (art.tier | 0) > 0) total += (art.tier | 0);
      }
    }
  }
  return total;
}

/**
 * v10.80 — one pair of outputs for the tiers artisanTiersOf already sums.
 * The player's muster adds the bonus to each man. A rival has no kit roster,
 * so the same tiers become a field edge on every wing. Both call these.
 */
export function workshopLevyBonus(tiers) {
  return Math.min(6, Math.max(0, tiers | 0));
}
export function workshopEdge(tiers) {
  return Math.min(24, Math.max(0, tiers | 0) * 4);
}

/** What a house spends a season: its power is men, and men are paid. */
export function upkeepOf(lord) {
  if (!lord) return 0;
  const men = Math.max(0, lord.power | 0);
  const captains = (lord.captains && lord.captains.length) | 0;
  return Math.round(men * 0.35) + captains * 2;
}

/** 0.5 … 1.4 — how well the house can pay for what it fields. */
export function supplyOf(lord) {
  if (!lord) return 1;
  const up = Math.max(1, upkeepOf(lord));
  const inc = (lord.income && lord.income.coin) | 0;
  const chest = lord.chest | 0;
  const ratio = (inc + Math.max(0, chest) / 4) / up;
  return Math.max(0.5, Math.min(1.4, 0.6 + ratio * 0.5));
}

export function moraleOf(lord) {
  if (!lord) return 60;
  return lord.morale == null ? 60 : Math.max(0, Math.min(100, lord.morale | 0));
}

/** The multiplier every wing of this house fights at. */
export function wingScale(lord) {
  const s = supplyOf(lord);
  const m = moraleOf(lord);
  // supply moves it ±40%; morale ±20% around sixty
  return Math.max(0.45, Math.min(1.6, s * (1 + (m - 60) / 200)));
}

/**
 * ONE SEASON OF A HOUSE'S ECONOMY. Mutates the lord: chest, income, morale,
 * power. Returns a line when something a watcher should hear happened.
 */
export function seasonAccount(lord, income) {
  if (!lord) return null;
  lord.income = income;
  let up = upkeepOf(lord);
  // v10.60 -- vice and virtue traits affect every house's seasonal balance fairly
  const traits = hallTraits(lord);
  if (traits) {
    if (traits.vice && traits.vice.id === 'avarice') lord.chest = Math.round((lord.chest | 0) * 0.95);
    if (traits.vice && traits.vice.id === 'gluttony') up = Math.round(up * 1.1);
  }
  // v10.79 — rival pressure scales the same spread. One number is booked
  // into the chest, the standings, and the running total.
  const circuit = rivalCircuit(lord, ((income && income.season) | 0) || 0, income && income.map);
  const press = income && income.rival != null ? income.rival : 1;
  lord.trade = Math.max(0, Math.round(circuit.profit * press));
  lord.tradeTotal = (lord.tradeTotal | 0) + lord.trade;
  lord.chest = (lord.chest | 0) + (income.coin | 0) - up + lord.trade;
  const balance = (income.coin | 0) - up;
  // v10.80 — drift reads the rival column. Standard (press 1) is the old step.
  // The clamp stays -4..4. Trade above is already the pressed number.
  const drift = Math.max(-4, Math.min(4, Math.round((balance / 8) * press)));
  const before = lord.power | 0;
  lord.power = Math.max(1, before + drift);
  // an empty chest is where morale goes to die; a full one keeps it
  const target = lord.chest < 0 ? 35 : lord.chest > up * 2 ? 75 : 60;
  const m = moraleOf(lord);
  lord.morale = Math.round(m + (target - m) * 0.35 + (lord.streak | 0) * 3);
  if (traits) {
    if (traits.virtue && traits.virtue.id === 'brave') lord.morale = Math.min(100, lord.morale + 2);
    if (traits.vice && traits.vice.id === 'cowardice') lord.morale = Math.max(5, lord.morale - 2);
  }
  lord.morale = Math.max(5, Math.min(100, lord.morale));
  lord.streak = 0;
  if (lord.chest < -up * 2) {
    // a house that cannot pay for two seasons running is a house that sheds men
    lord.chest = Math.round(lord.chest / 2);
    return `${lord.name} cannot pay its people from what its ground brings in; the chest is empty and the men know it.`;
  }
  if (drift >= 3) return `${lord.name}'s ground pays well this season; its halls fill.`;
  return null;
}

/** After a field: a win warms the house, a loss cools it. */
export function afterField(lord, won) {
  if (!lord) return;
  lord.streak = (lord.streak | 0) + (won ? 2 : -3);
  lord.morale = Math.max(5, Math.min(100, moraleOf(lord) + (won ? 6 : -10)));
}

// ---------------------------------------------------------------------------
// THE COMPANY — the player's own people as wings
// ---------------------------------------------------------------------------

/**
 * `company`: { horse, foot, levy, garrison } strengths game.js computes from
 * the real followers, muster and holdings. Returns extra wings for armyOf.
 * kinds/forms are battle.js's WING/FORM indices, passed in to keep this pure.
 */
export function companyWings(company, K, arcana) {
  const out = [];
  if (!company) return out;
  if ((company.horse | 0) > 0) out.push({ kind: K.WING.horse, form: K.FORM.wedge, arcana: arcana | 0, strength: company.horse | 0, company: true });
  if ((company.foot | 0) > 0) out.push({ kind: K.WING.foot, form: company.defending ? K.FORM.square : K.FORM.line, arcana: arcana | 0, strength: company.foot | 0, company: true });
  if ((company.levy | 0) > 0) out.push({ kind: K.WING.levy, form: K.FORM.line, arcana: arcana | 0, strength: company.levy | 0, company: true });
  if ((company.garrison | 0) > 0 && company.defending) out.push({ kind: K.WING.foot, form: K.FORM.square, arcana: arcana | 0, strength: company.garrison | 0, company: true });
  // v9.38 — the advanced kinds a company's towns have earned (towncraft.js):
  // engines, wings, and a muster-hall household, when the caller counts them.
  if ((company.siege | 0) > 0) out.push({ kind: K.WING.siege, form: K.FORM.line, arcana: arcana | 0, strength: company.siege | 0, company: true });
  if ((company.flyers | 0) > 0) out.push({ kind: K.WING.flyers, form: K.FORM.loose, arcana: arcana | 0, strength: company.flyers | 0, company: true });
  if ((company.retinue | 0) > 0) out.push({ kind: K.WING.retinue, form: K.FORM.wedge, arcana: arcana | 0, strength: company.retinue | 0, company: true });
  // v10.73 — Unexpected friends showing up in Total War pitched battles as an allied wing
  if (company.friendWing && (company.friendWing.strength | 0) > 0) {
    out.push({
      kind: K.WING.retinue,
      form: K.FORM.wedge,
      arcana: arcana | 0,
      strength: company.friendWing.strength | 0,
      company: true,
      friend: true,
      name: company.friendWing.name ? `${company.friendWing.name}'s lances` : 'allied lances',
    });
  }
  return out;
}

/** The player's own season: what the parcels remitted and the stores did to power and morale. */
export function playerSeason(lord, remitted, storesNet, shortfalls, arrearsOwed, rivalPress = 1) {
  if (!lord) return { drift: 0, morale: 60 };
  const balance = (remitted | 0) + Math.round(((storesNet && storesNet.grain) | 0) / 2) - Math.round((arrearsOwed | 0) / 4);
  // v10.82 — the turn pays what the ground pays. The bill stays gentler than a
  // rival's (divisor 6, clamp -2..4). The same rival column scales the step.
  const press = Number.isFinite(+rivalPress) ? +rivalPress : 1;
  const drift = Math.max(-2, Math.min(4, Math.round((balance / 6) * press)));
  lord.power = Math.max(1, (lord.power | 0) + drift);
  const target = (shortfalls | 0) > 0 ? 35 : (arrearsOwed | 0) > 20 ? 45 : (remitted | 0) > 10 ? 75 : 60;
  const m = moraleOf(lord);
  lord.morale = Math.max(5, Math.min(100, Math.round(m + (target - m) * 0.35 + (lord.streak | 0) * 3)));
  lord.streak = 0;
  lord.chest = (lord.chest | 0) + (remitted | 0);
  return { drift, morale: lord.morale };
}

export function moraleWord(m) {
  const v = m | 0;
  if (v >= 80) return 'exultant';
  if (v >= 65) return 'steady';
  if (v >= 50) return 'willing';
  if (v >= 35) return 'sullen';
  return 'mutinous';
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  const inc = regionIncome({ id: 'fire:1,1', plane: 'fire', biome: 'the Slagworks' }, 2);
  if (!(inc.coin > 0)) problems.push('a Slagworks region pays no coin');
  const green = regionIncome({ id: 'material:0,0', plane: 'material', biome: 'the Bloomfield' }, 2);
  if (!(green.grain > inc.grain)) problems.push('the Bloomfield should out-grain the Slagworks');
  const map = { regions: new Map([['a', { id: 'a', plane: 'fire', biome: 'the Slagworks' }], ['b', { id: 'b', plane: 'material', biome: 'the Bloomfield' }]]) };
  const lord = { name: 'House Test', power: 20, holdings: new Set(['a', 'b']), captains: [] };
  const hi = houseIncome(lord, map, 1);
  if (hi.regions !== 2 || hi.coin !== regionIncome(map.regions.get('a'), 1).coin + regionIncome(map.regions.get('b'), 1).coin) problems.push('house income does not sum its regions');
  const rich = { name: 'Rich', power: 10, holdings: new Set(['a', 'b']), captains: [] };
  const poor = { name: 'Poor', power: 60, holdings: new Set(), captains: [{}, {}] };
  for (let i = 0; i < 3; i++) { seasonAccount(rich, houseIncome(rich, map, i)); seasonAccount(poor, houseIncome(poor, map, i)); }
  if (!(rich.power >= 10)) problems.push('a house that out-earns its upkeep must not lose power');
  if (!(poor.power < 60)) problems.push('a landless house with sixty men must lose power');
  if (!(wingScale(rich) > wingScale(poor))) problems.push('supply must scale the wings');
  if (!(moraleOf(poor) < moraleOf(rich))) problems.push('an empty chest must cost morale');
  afterField(rich, true); afterField(poor, false);
  if (!(rich.morale > poor.morale)) problems.push('afterField');
  const K = { WING: { horse: 3, foot: 0, levy: 1 }, FORM: { wedge: 2, line: 0, square: 1 } };
  const w = companyWings({ horse: 12, foot: 8, levy: 5, garrison: 30, defending: true }, K, 0);
  if (w.length !== 4 || w[0].kind !== 3 || w[3].strength !== 30) problems.push('company wings');
  if (companyWings({ garrison: 30, defending: false }, K, 0).length !== 0) problems.push('a garrison only defends');
  const you = { name: 'you', power: 20 };
  const ps = playerSeason(you, 30, { grain: 10 }, 0, 0);
  if (!(ps.drift > 0 && you.morale > 60)) problems.push('a good season must lift the player');
  const ps2 = playerSeason({ name: 'you', power: 20 }, 0, { grain: -4 }, 2, 60);
  if (!(ps2.drift < 0 && ps2.morale < 60)) problems.push('a bad season must cost the player');
  if (moraleWord(90) !== 'exultant' || moraleWord(10) !== 'mutinous') problems.push('morale words');
  const tLord = { isPlayer: true };
  const tAsc = { holdings: [{ specialty: { tier: 2 } }], clients: [{ artificer: { tier: 1 } }] };
  if (artisanTiersOf(tLord, null, tAsc) !== 3) problems.push('artisanTiersOf player');
  if (workshopLevyBonus(0) !== 0 || workshopLevyBonus(2) !== 2 || workshopLevyBonus(9) !== 6) problems.push('workshop levy bonus');
  if (workshopEdge(0) !== 0 || workshopEdge(2) !== 8 || workshopEdge(9) !== 24) problems.push('workshop edge');
  const driftAt = (press) => {
    const lord = { name: 'Drift', power: 20, holdings: new Set(), captains: [], chest: 100, _traits: { virtue: { id: 'steady' }, vice: { id: 'none' } } };
    seasonAccount(lord, { coin: 23, grain: 0, regions: 0, rival: press });
    return (lord.power | 0) - 20;
  };
  // balance 16, unscaled step 2. Storybook 0.70 steps 1. Folly 1.60 steps 3.
  if (driftAt(1) !== 2 || driftAt(0.7) !== 1 || driftAt(1.6) !== 3) problems.push('rival press does not scale drift');
  const slag = groundTurn({ holdings: new Set(['a']) }, map, 1);
  const bloom = groundTurn({ holdings: new Set(['b']) }, map, 1);
  const slagCoin = regionIncome(map.regions.get('a'), 1).coin | 0;
  const bloomCoin = regionIncome(map.regions.get('b'), 1).coin | 0;
  if (Math.abs(bloomCoin - slagCoin) >= 9 && bloom === slag) problems.push('ground turn ignores a region coin gap');
  if (bloom !== slag && Math.sign(bloom - slag) !== Math.sign(bloomCoin - slagCoin)) problems.push('ground turn pays against the coin');
  const planeCoin = regionIncome({ id: 'material:plane', plane: 'material', biome: null }, 1).coin | 0;
  const planePay = groundTurn({ holdings: new Set(['material']) }, null, 1);
  if (planePay !== 2 + Math.round((planeCoin - GROUND_MEDIAN) / 9)) problems.push('a plane seat is one region on the turn');
  if (!((houseIncome({ holdings: new Set(['material']) }, null, 1).coin | 0) > planeCoin)) problems.push('the season still reads a plane as a country');
  if (groundTurn({ holdings: new Set() }, map, 1) !== 0) problems.push('no ground pays nothing');
  // balance 12, step 2. Storybook 0.70 steps 1. Folly 1.60 steps 3. Clamp stays -2..4.
  const mid = playerSeason({ name: 'you', power: 20 }, 12, { grain: 0 }, 0, 0, 1);
  const soft = playerSeason({ name: 'you', power: 20 }, 12, { grain: 0 }, 0, 0, 0.7);
  const hard = playerSeason({ name: 'you', power: 20 }, 12, { grain: 0 }, 0, 0, 1.6);
  if (mid.drift !== 2 || soft.drift !== 1 || hard.drift !== 3) problems.push('player season does not read the rival column');
  return problems;
}
