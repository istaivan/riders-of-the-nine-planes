// ============================================================================
// THE MARKET — shops on the March.
//
// v2.23. A standing defect report: no item-type-specific shops and no general
// store. The taxonomy is the one the 1990s dungeon-crawl lineage settled on
// (general store, armoury, weaponsmith, alchemist, magic shop, black market,
// home) — taken as a SHAPE and reflavoured entirely to this game's plot. No
// names, no prose, no pricing formulae are borrowed; what is borrowed is the
// insight that a town is more interesting as several specialists than as one
// counter that sells everything.
//
// TELESCOPED PASS. This file is deliberately the FRONT of the work rather than
// the whole of it:
//
//   FULL       the eight houses, their stock rules, pricing, and the BUYING
//              INTERFACE with its keys — the part a player actually touches
//   FULL       selling back, at per-shop rates (v6.39)
//   FULL       standing-based pricing, haggling, and restock over time (v6.39)
//   ROADMAP    everything else, recorded at the end of this file and in
//              ROADMAP.md under "SHOPS — the rest of the way"
//
// The ordering is on purpose: a shop you cannot walk into and buy from is not
// a shop, whatever else it has. So the interface comes first and the economy
// comes later.
// ============================================================================

import { makeItem } from './kit.js';
import { stockFor, makeConsumable } from './victuals.js';
import { makeAmmo, AMMO } from './kit.js';
import { ENEMIES, PLANES } from './data.js';
import * as PROV from './provocateurs.js';   // V1162_PROVOCATEURS
import * as WRITS from './writs.js';   // V1175_WRITS — the writs of passage, where things hum

// ---------------------------------------------------------------------------
// THE EIGHT HOUSES
//
// `slots` is what this house deals in; null means consumables rather than kit.
// ---------------------------------------------------------------------------

export const SHOPS = [
  {
    id: 'provisioner', glyph: '1', color: '#c9a86a',
    name: 'the Provisioner',
    keeper: 'Bureau',
    line: 'Rations, flasks, rope, and whatever else you forgot.',
    slots: null, consumables: true, tier: 0, markup: 100, size: 10,
    buy: 0.30, buyOwn: 0.40,
  },
  {
    id: 'harness', glyph: '2', color: '#b8c0c8',
    name: 'the Harness-maker',
    keeper: 'Smith',
    line: 'Armour for the rider, barding for the beast. Both, under one roof.',
    slots: ['body', 'head', 'legs', 'feet', 'hands', 'arms', 'shield', 'cloak', 'waist',
            'chanfron', 'crinet', 'peytral', 'flanchards', 'crupper'],
    consumables: false, tier: 2, markup: 120, size: 12,
    buy: 0.32, buyOwn: 0.45,
  },
  {
    id: 'lancewright', glyph: '3', color: '#d98f5a',
    name: 'the Lancewright',
    keeper: 'Smith',
    line: 'Lances, blades, and strong opinions about both.',
    slots: ['wield', 'hold'],
    consumables: false, tier: 2, markup: 125, size: 8,
    buy: 0.30, buyOwn: 0.50,
  },
  {
    id: 'apothecary', glyph: '4', color: '#8fd694',
    name: 'the Apothecary',
    keeper: 'Healer',
    line: 'Draughts and salves. The labels are accurate; the claims are not.',
    slots: null, consumables: true, tier: 2, markup: 115, size: 10,
    buy: 0.32, buyOwn: 0.42,
  },
  {
    id: 'reliquary', glyph: '5', color: '#c39bff',
    name: 'the Reliquary',
    keeper: 'Magus',
    line: 'Charms, rings, and things that hum when you pick them up.',
    slots: ['finger', 'neck', 'wrist', 'light'],
    consumables: false, tier: 3, markup: 145, size: 8,
    buy: 0.35, buyOwn: 0.55,
  },
  {
    id: 'ostler', glyph: '6', color: '#8fd6c8',
    name: 'the Ostler',
    keeper: 'Beastward',
    line: 'Saddles, stirrups, shoes and caparisons. They will judge your seat.',
    slots: ['saddle', 'stirrups', 'shoes', 'caparison'],
    consumables: false, tier: 2, markup: 110, size: 8,
    buy: 0.30, buyOwn: 0.45,
  },
  {
    id: 'greymarket', glyph: '7', color: '#9c8fc9',
    name: 'the Grey Market',
    keeper: 'Scout',
    line: 'Anything at all, at a price that reflects how badly you want it.',
    slots: 'any', consumables: true, tier: 3, markup: 230, size: 7,
    buy: 0.25, buyOwn: 0.35,
  },
  {
    id: 'heralds', glyph: '8', color: '#ffd76a',
    name: 'the Herald’s Office',
    keeper: 'Officer',
    line: 'Not a shop. They enter deeds on the roll, and they name mounts.',
    slots: null, consumables: false, tier: 0, markup: 100, size: 0,
    service: true,
  },
];

export const SHOP_BY_ID = Object.fromEntries(SHOPS.map((s) => [s.id, s]));

/** The real shop ids in a town's shelf, excluding housekeeping stamps. */
export function shopIdsOf(built) {
  return Object.keys(built || {}).filter((id) => SHOP_BY_ID[id]);
}

// ---------------------------------------------------------------------------
// PRICING
//
// Deliberately simple for this pass, and honest about it: a flat markup on a
// worth derived from what the thing actually does, moved by how the town
// regards you. Standing is the v6.39 economy: a town that is yours or well
// disposed sells cheaper and buys dearer; a town that has gone cold does the
// inverse. No prices are faked — the same table that prices the shelf prices
// what you sell back.
// ---------------------------------------------------------------------------

export function worthOf(item) {
  if (!item) return 0;
  if (item.consumable) return item.coin | 0;
  const b = item.bonuses || {};
  let w = 0;
  w += (b.ac | 0) * 5;
  w += (b.dmg | 0) * 5;
  w += (b.pow | 0) * 4;
  w += (b.mom | 0) * 6;
  w += (b.hp | 0) * 1;
  w += (b.graze | 0) * 3;
  w += (b.essence | 0) * 3;
  w += (b.light | 0) * 2;
  w += (b.look | 0) * 2;
  if (item.unique) w += 40;
  if (item.relic) w += 60;
  return Math.max(2, w);
}

/**
 * How standing moves a price. `band` is the Clientela band: 2 a client town,
 * 1 well disposed, 0 plain, -1 wary, -2 leaving. Buying is cheaper and
 * selling is dearer the better they think of you; every move is the inverse
 * of the other, so a town cannot be both cheap to buy from and generous to
 * sell to at the same time.
 */
export function standingBuyMult(band) {
  const b = band | 0;
  if (b >= 2) return 0.8;
  if (b === 1) return 0.9;
  if (b === -1) return 1.1;
  if (b <= -2) return 1.2;
  return 1;
}

export function standingSellMult(band) {
  const b = band | 0;
  if (b >= 2) return 1.2;
  if (b === 1) return 1.1;
  if (b === -1) return 0.9;
  if (b <= -2) return 0.8;
  return 1;
}

export function priceOf(shop, item, band = 0) {
  return Math.max(1, Math.round(worthOf(item) * (shop.markup / 100) * standingBuyMult(band)));
}

/**
 * What a shop pays you. v6.39 — per-shop rates: a Lancewright pays more for
 * a lance than the Provisioner does. `buy` is the base rate for things the
 * house does not deal in; `buyOwn` is what it pays for its own line, so
 * selling a lance to the Lancewright beats selling it to the Provisioner.
 */
export function dealsIn(shop, item) {
  if (!shop || !item) return false;
  if (item.consumable) return !!shop.consumables;
  if (shop.slots === 'any') return true;
  return (shop.slots || []).includes(item.slotType);
}

export function sellPriceOf(shop, item, band = 0) {
  const rate = dealsIn(shop, item) ? (shop.buyOwn || 0.45) : (shop.buy || 0.32);
  return Math.max(1, Math.round(worthOf(item) * rate * standingSellMult(band)));
}

/**
 * A haggle attempt at the counter. `band` is the Clientela band; a town that
 * likes you will dicker, a town that has gone cold will not. Returns a
 * multiplier on the LIST price — below 1 when the keeper comes down, above 1
 * when the attempt sours — plus the keeper's one-line reply.
 */
export function haggle(shop, band, rng) {
  const b = band | 0;
  // The keeper's temper is a shop fact, not a player fact: the Grey Market
  // will always dicker, the Reliquary's magus is insulted by the attempt.
  const base = shop.id === 'greymarket' ? 0.65
    : shop.id === 'reliquary' ? 0.25
    : shop.id === 'provisioner' ? 0.5 : 0.4;
  const chance = Math.max(0.05, Math.min(0.95, base + b * 0.12));
  const ok = (rng || Math.random)() < chance;
  if (ok) {
    const mult = shop.id === 'greymarket' ? 0.8 : 0.88;
    return { ok, mult, line: `${shop.keeper} comes down. ${Math.round((1 - mult) * 100)} off, and not a coin more.` };
  }
  return { ok, mult: 1.06, line: `${shop.keeper} does not move. The price stands.` };
}

// ---------------------------------------------------------------------------
// STOCK
// ---------------------------------------------------------------------------

/**
 * Fill a shop.
 *
 * Themed to the plane's arcanum like everything else in v2.21+, and capped by
 * the shop's own tier so the Grey Market is the only place a relic turns up
 * early.
 */
/**
 * How hard a plane fights back, as one number the shops can read.
 *
 * Density, the average bite of its hostile roster, outer-vs-home, and listed
 * depth. Material Steppe sits near zero; the Undermost does not. Benign
 * fauna (hares, doves) do not count — they are not why you buy a better coat.
 */
export function hostilityOf(plane) {
  if (!plane) return 0;
  let h = 0;
  const dens = Number(plane.density);
  if (Number.isFinite(dens)) h += Math.max(0, (dens - 1) * 10);
  const foes = plane.enemies || [];
  let sum = 0, n = 0;
  for (const id of foes) {
    const e = ENEMIES[id];
    if (!e || e.benign || !(e.atk | 0)) continue;
    sum += (e.hp | 0) + (e.atk | 0) * 2;
    n++;
  }
  if (n) h += Math.max(0, (sum / n - 16) / 4);
  if (plane.home === false) h += 4;
  const d = plane.depth | 0;
  if (d > 1) h += (d - 1) * 0.35;
  return Math.round(h);
}

export function stockShop(shop, rng, depth, arcana, ctx = {}) {
  const out = [];
  if (shop.service) return out;
  const hostile = ctx.hostility | 0;
  const gradeDepth = Math.min(27, (depth | 0) + (shop.tier | 0) + Math.floor(hostile / 2));
  const extra = (shop.id === 'harness' || shop.id === 'lancewright')
    ? Math.min(6, Math.floor(hostile / 4)) : 0;
  const want = (shop.size | 0) + extra;

  // v2.24 — AMMO MUST BE BUYABLE, or the launchers are ornaments. The
  // Provisioner and the Lancewright both carry it, because running out of
  // arrows two planes from a shop should be a mistake you made rather than a
  // thing the game did to you.
  if (shop.id === 'provisioner' || shop.id === 'lancewright') {
    for (const kind of ['shot', 'arrow', 'bolt', 'dart']) {
      if (kind === 'bolt' && depth < 3) continue;   // bolts arrive with crossbows
      const n = 8 + Math.floor(rng() * 12);
      const a = makeAmmo(kind, n);
      if (a) out.push(a);
    }
  }

  for (let i = 0; i < want; i++) {
    if (shop.consumables && (!shop.slots || rng() < 0.7)) {
      const pool = stockFor(arcana, Math.min(shop.tier, depth >= 6 ? 2 : depth >= 3 ? 1 : 0));
      if (pool.length) {
        const def = pool[Math.floor(rng() * pool.length)];
        const it = makeConsumable(def.id);
        if (it) out.push(it);
        continue;
      }
    }
    if (shop.slots && shop.slots !== 'any') {
      const slot = shop.slots[Math.floor(rng() * shop.slots.length)];
      const it = makeItem(rng, Math.min(gradeDepth, 27), {
        slotType: slot, grey: shop.id === 'greymarket', hostility: hostile,
      });
      if (it) out.push(it);
    } else if (shop.slots === 'any') {
      const it = makeItem(rng, Math.min(gradeDepth, 27), {
        grey: shop.id === 'greymarket', hostility: hostile,
      });
      if (it) out.push(it);
    }
  }
  if (WRITS.SELLERS.includes(shop.id) && rng() < WRITS.STOCK_CHANCE) {   // V1175_WRITS — a writ of passage on the shelf, the cheaper the commoner
    const w = makeConsumable(WRITS.pickWrit(rng()).id);
    if (w) out.push(w);
  }
  if (Array.isArray(ctx.lords) && ctx.lords.length && ctx.provSeed != null) {   // V1162_PROVOCATEURS — its own stream
    let h = (ctx.provSeed | 0) ^ 0x9e3779b9;
    const id = String(shop.id || '');
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
    const pr = () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return h / 4294967296; };
    for (const it of out) PROV.markLot(it, ctx.lords, ctx, pr);
  }
  return out;
}

/**
 * The restock cadence in MARCH DAYS. v6.39 — a shop you bought out stays
 * bought out until enough days have passed, and then the shelves come back
 * partway. Slow on purpose: restock is a reason to come back, not a reason
 * to never leave.
 */
export const RESTOCK_EVERY_DAYS = 5;

/**
 * Refill a shop partway. `keep` is what is already on the shelf; returns
 * `keep` plus enough fresh stock to reach `shop.size` again. The Grey Market
 * is the exception and the point of it: it refills with DIFFERENT things,
 * because "anything at all" restocked is a new fence, not a topped-up one.
 */
export function restockShop(shop, rng, depth, arcana, keep = [], ctx = {}) {
  if (shop.service) return keep;
  if (shop.id === 'greymarket') {
    // A fresh roll, not a top-up: the fence moves different goods.
    return stockShop(shop, rng, depth, arcana, ctx);
  }
  const out = (keep || []).slice();
  const extra = (shop.id === 'harness' || shop.id === 'lancewright')
    ? Math.min(6, Math.floor((ctx.hostility | 0) / 4)) : 0;
  const cap = (shop.size | 0) + extra;
  const fresh = stockShop(shop, rng, depth, arcana, ctx);
  for (const it of fresh) {
    if (out.length >= cap) break;
    out.push(it);
  }
  return out;
}

/**
 * Which shops stand at a town.
 *
 * Not all eight everywhere — a chapter house on plane 1 is not a capital. The
 * Provisioner is always there because somewhere to buy a ration is the whole
 * point of a town.
 */
export function shopsAtTown(rng, depth, ctx = {}) {
  const roll = rng || Math.random;
  const out = ['provisioner'];
  const hostility = ctx.hostility | 0;
  const reach = !!ctx.reach;
  const outer = !!ctx.outer;
  const d = depth | 0;
  // v6.78 — ARMS HOUSES ARE THE POINT OF A TOWN THAT STANDS IN A FIGHT.
  // The Reach and the outer planes always keep a Lancewright and a
  // Harness-maker. A quiet chapter on the Material Steppe still usually
  // has at least one. The Provisioner stays; it is no longer the whole street.
  const wantBoth = reach || outer || hostility >= 6 || d >= 6;
  const wantOne = wantBoth || hostility >= 3 || d >= 2 || roll() < 0.78;
  if (wantBoth) {
    out.push('harness', 'lancewright');
  } else if (wantOne) {
    if (roll() < 0.5) {
      out.push('harness');
      if (roll() < 0.62) out.push('lancewright');
    } else {
      out.push('lancewright');
      if (roll() < 0.62) out.push('harness');
    }
  }

  const pool = ['apothecary', 'ostler', 'reliquary', 'heralds', 'greymarket'];
  if (!out.includes('harness')) pool.unshift('harness');
  if (!out.includes('lancewright')) pool.unshift('lancewright');

  let extra = 2 + Math.floor(d / 4);
  if (reach) extra += 1;
  if (outer) extra += 1;
  if (hostility >= 8) extra += 1;
  extra = Math.min(pool.length, extra);

  const shuffled = pool.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  for (const id of shuffled) {
    if (extra <= 0) break;
    if (out.includes(id)) continue;
    out.push(id);
    extra--;
  }
  return out.slice(0, 8);
}

// ---------------------------------------------------------------------------
// THE COUNTER
// ---------------------------------------------------------------------------

export const LETTERS = 'abcdefghijklmnopqrstuvw';

/** Can this be bought? Returns a reason string when not. */
export function refuseReason(g, shop, item, band = 0) {
  if (!item) return 'Nothing there.';
  const price = priceOf(shop, item, band);
  if ((g.coin | 0) < price) return `That is ${price} coin. You have ${g.coin | 0}.`;
  if (!item.consumable && g.kit && g.kit.pack && g.kit.pack.length >= 23) {
    return 'Your pack is full. Something has to go first.';
  }
  return null;
}

export function describeStockLine(shop, item, i, band = 0) {
  const letter = LETTERS[i] || '?';
  const price = priceOf(shop, item, band);
  return { letter, price, name: item.name, glyph: item.glyph || '*', color: item.color || '#d7dee6' };
}

// ---------------------------------------------------------------------------
// SELF-CHECKS
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];
  const ids = SHOPS.map((s) => s.id);
  if (new Set(ids).size !== ids.length) problems.push('duplicate shop ids');

  for (const s of SHOPS) {
    if (!s.name || !s.line || !s.glyph) problems.push(`${s.id}: incomplete`);
    if (!(s.markup >= 100)) problems.push(`${s.id}: sells at or below worth`);
    if (s.service) {
      if (s.size !== 0) problems.push(`${s.id}: a service should stock nothing`);
      continue;
    }
    if (!(s.size > 0)) problems.push(`${s.id}: stocks nothing`);
    if (!s.consumables && !s.slots) problems.push(`${s.id}: deals in nothing`);
  }

  // THE GREY MARKET MUST BE THE DEAREST. That is the whole idea of it.
  const grey = SHOP_BY_ID.greymarket;
  for (const s of SHOPS) {
    if (s.id === 'greymarket' || s.service) continue;
    if (s.markup >= grey.markup) problems.push(`${s.id} is as dear as the Grey Market`);
  }

  // A shop must never buy at more than it sells, or the player prints money by
  // standing still. This is the one economic rule that MUST hold in this pass.
  // The worst case is selling at the BEST standing (band 2) into a shop that
  // deals in the thing, against buying at the WORST standing (band -2) from
  // the same shop — so both extremes are probed together.
  const probe = { bonuses: { ac: 3, dmg: 2 }, slotType: 'body' };
  for (const s of SHOPS) {
    if (s.service) continue;
    if (sellPriceOf(s, probe, 2) >= priceOf(s, probe, -2)) {
      problems.push(`${s.id}: buys at or above what it sells for — infinite money`);
    }
  }
  // And a specialist must pay MORE for its own line than for other things,
  // or the "sell it to the specialist" fantasy is a lie. A slot the house
  // deals in versus a slot it does not, on the same item.
  const spec = { bonuses: { ac: 1, dmg: 1 } };
  for (const s of SHOPS) {
    if (s.service) continue;
    if (s.slots === 'any' || !s.slots || !s.slots.length) continue;
    const ownSlot = s.slots[0];
    const otherSlot = ['body', 'wield', 'finger', 'saddle'].find((sl) => !s.slots.includes(sl)) || 'head';
    const own = sellPriceOf(s, Object.assign({}, spec, { slotType: ownSlot }), 0);
    const other = sellPriceOf(s, Object.assign({}, spec, { slotType: otherSlot }), 0);
    if (!(own > other)) {
      problems.push(`${s.id}: does not pay more for its own line`);
    }
  }

  // Every slot the game has must be purchasable SOMEWHERE, or some equipment
  // can only ever be found and never bought.
  const covered = new Set();
  for (const s of SHOPS) {
    if (s.slots === 'any') { covered.add('any'); continue; }
    for (const sl of (s.slots || [])) covered.add(sl);
  }
  const wanted = ['body', 'head', 'wield', 'shield', 'saddle', 'shoes', 'finger', 'neck'];
  for (const w of wanted) {
    if (!covered.has(w) && !covered.has('any')) problems.push(`no shop sells ${w}`);
  }

  // v6.78 — THE REACH KEEPS ARMS HOUSES, AND A HARD PLANE STOCKS HARD STEEL.
  {
    const seq = (seed) => {
      let s = seed >>> 0;
      return () => {
        s = Math.imul(s ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
        return ((s >>> 8) & 0xffffff) / 0x1000000;
      };
    };
    for (let i = 0; i < 24; i++) {
      const ids = shopsAtTown(seq(i * 19 + 7), 0, { reach: true, hostility: 2 });
      if (!ids.includes('harness') || !ids.includes('lancewright')) {
        problems.push('a Reach town opened without a Lancewright and a Harness-maker');
        break;
      }
      if (!ids.includes('provisioner')) {
        problems.push('a Reach town lost its Provisioner');
        break;
      }
    }
    for (let i = 0; i < 16; i++) {
      const ids = shopsAtTown(seq(i * 31 + 3), 12, { outer: true, hostility: 12 });
      if (!ids.includes('harness') || !ids.includes('lancewright')) {
        problems.push('an outer-plane town opened without arms houses');
        break;
      }
    }
    const steppe = PLANES.find((p) => p.id === 'material');
    const undermost = PLANES.find((p) => p.id === 'under_most');
    if (steppe && undermost && !(hostilityOf(undermost) > hostilityOf(steppe) + 8)) {
      problems.push('the Undermost is not read as nastier than the Steppe');
    }
    const lw = SHOP_BY_ID.lancewright;
    const mild = stockShop(lw, seq(99), 0, 'verdure', { hostility: 0 });
    const nasty = stockShop(lw, seq(99), 0, 'verdure', { hostility: 20 });
    const score = (stock) => stock.reduce((n, it) => {
      const b = (it && it.bonuses) || {};
      return n + (b.dmg | 0) + (b.ac | 0) + (b.hp | 0);
    }, 0);
    if (!(score(nasty) > score(mild))) {
      problems.push('a hostile plane did not stock better steel than a quiet one');
    }
    const shelfLords = [{ id: 'ash', name: 'House Ash' }, { id: 'birch', name: 'House Birch' }];
    const marked = stockShop(lw, seq(99), 0, 'verdure', { hostility: 0, lords: shelfLords, buyerId: 'you', provSeed: 99 });
    const clean = stockShop(lw, seq(99), 0, 'verdure', { hostility: 0 });
    if (marked.length !== clean.length || marked.some((it, i) => !it || !clean[i] || it.name !== clean[i].name)) {
      problems.push('a marked shelf changed which lots were rolled');   // V1162_PROVOCATEURS
    }
  }

  return problems;
}

// ---------------------------------------------------------------------------
// WHAT IS NOT DONE — see ROADMAP.md, "SHOPS — the rest of the way"
//
// Recorded here as well as there so a reader of this file is not misled about
// how finished it is:
//
//   - the Herald's Office is placed and named but its SERVICES are not wired
//     (registering a deed, naming a mount) — those want the naming system in
//     webpy/names.py brought across, which is its own job
//   - no Home / storage, which properly belongs with the ascent's first Seat
//   - shops do not appear inside PLANES at all, only on the March
//
// DONE in v6.39: haggling and standing-based pricing, restock over time
// (Grey Market restocks different), per-shop sell rates (a specialist pays
// more for its own line), and the self-checks that hold them all honest.
// ---------------------------------------------------------------------------
