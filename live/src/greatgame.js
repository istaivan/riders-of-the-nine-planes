// ============================================================================
// THE GREAT GAME — the strategy game you are not playing.
//
// ── THE IDEA ───────────────────────────────────────────────────────────────
// The armigerous lords of `heraldry.js` are not scenery. They are running a
// full 4X campaign against each other across the twenty-seven planes — the
// Master-of-Magic register: hold planes, accumulate power, research, build
// stables, ally, betray, and try to reach a victory condition before a rival
// does. It is simulated every turn you take, whether you are watching or not.
//
// You are NOT playing it. You are a cavalier: you ride, you charge, you dive.
// But everything you finish sends a shock through the board, because the one
// thing none of these lords can do is what you do. They have armies and
// treasuries and nine centuries of grievance; they do not have a rider who can
// break a ward at full career.
//
// So the design contract is:
//
//     The lords play the strategy game.
//     You play the roguelike.
//     Your INFLUENCE is the only currency that crosses between them.
//
// Clear a plane, fell a warden, loosen a stanchion, break the Seal — and the
// balance of power moves. Which lord it moves toward depends on whose writ ran
// on the plane you did it in, which is a thing you can read off the shields
// before you commit. A player who never thinks about it still shifts the map.
// A player who DOES think about it is quietly playing a second game with one
// very strange piece.
//
// Nothing here is infringing: no names, text, art or data from any strategy
// game. What is borrowed is the shape of a 4X turn — upkeep, expansion,
// research, diplomacy, a victory race — and the pleasure of watching an AI
// empire notice you.
// ============================================================================

import { PLANES } from './data.js';
import {
  loadLattice, holdLattice, lobeCount, frontierCount, worldWhole, latticeLine,
} from './lattice.js';
import { rollReversal, applyReversal, reversalLines, REVERSAL_BY_ID } from './reversals.js';
import { fight, armyOf, battleLines, armyLine } from './battle.js';
import * as TACTICS from './tactics.js';   // V1226_TACTICS_STAT
import { proofEdge, edgeStrength, learnProof, seededRng, hashKey } from './proof.js';   // v9.50
import { boardRelief } from './relief.js';   // v10.79 — rival columns use the player's plan
import { houseIncome, seasonAccount, wingScale, afterField, moraleOf, moraleWord, groundTurn } from './sinews.js';
import { answer as levyAnswer } from './levyfolk.js';   // V1179_LEVY_FOLK
import { houseInArrears } from './arrears.js';
import { postedMen } from './squads.js';   // V1200_ONE_SUM
import { ensureRivalGarrisons, rivalMenAt } from './ground.js';
import {
  regionsOf, neighboursOf, frontierOf, claimFrontier, bordersAny, lobesOf, regionAt, nameOf,
} from './reach.js';
import { enfeoff, muster, chainOf, defector, detachVassal, sour } from './retinue.js';
import { PG, marshalMuster, commonestAbsence } from './polyglot.js';
import { dispatchLine } from './contracts.js';
import { passOnePiece } from './edgepieces.js';   // v11.05 — EDGE PIECES fall with the ground
import { rankOf as rankTitle, rankOfLord, fallOf, ceilingFor, PEERS } from './peerage.js';
import { chargeTags, relationOf, RELATION, cadetArms,
         augmentArms, abateArms, augmentationKindsFor, abatementMarksFor } from './heraldry.js';
import * as CULTURE from './culture.js';   // V1145_CULTURE — the customs of the Nine Planes

// The grantor behind every augmentation: the Seat itself, whose device is the
// seal — the same charge every order in the game exists to keep.
const SEAT = { name: 'the Seat', charge: 'a seal', chargeFamily: 'seal' };

// ---------------------------------------------------------------------------
// AGENDAS — what a lord is actually trying to do. Each weights its turn.
// ---------------------------------------------------------------------------
export const AGENDAS = {
  expand:  { id: 'expand',  name: 'Expansion',
             blurb: 'Take planes. Hold planes. Worry about it later.' },
  hoard:   { id: 'hoard',   name: 'Accumulation',
             blurb: 'Power first. Everything is purchasable eventually.' },
  study:   { id: 'study',   name: 'Study',
             blurb: 'Understand the Seal before anybody else does.' },
  war:     { id: 'war',     name: 'War',
             blurb: 'A rival is the problem. Remove the rival.' },
  keep:    { id: 'keep',    name: 'Preservation',
             blurb: 'The Seal must hold. Whatever that costs, and to whom.' },
  break:   { id: 'break',   name: 'Release',
             blurb: 'The Seal must come out. They have their reasons.' },
};

const AGENDA_LIST = Object.values(AGENDAS);

// ---------------------------------------------------------------------------
// RESIDENT OR ROAMING — where the head of a house actually IS.
//
// v3.70, and it answers a question the board had never been asked: are the
// players in the Great Game sitting in their halls, or are they out with their
// best captains riding about like cavaliers despite their rank?
//
// BOTH, and which one is a READABLE STATE with real consequences — because the
// Dune Messiah reading is the interesting one. A man who has become a head of
// state and goes on walkabout anyway, because the thing he is good at is not
// sitting.
//
// Every piece needed for this already existed. `retinue.js` knows which
// captains hold which ground; `reach.js` knows how far apart everything is;
// `muster()` already refuses service that cannot arrive in time; and
// `audience.js` already stages a meeting with somebody who is present. All
// disposition does is say WHERE the head of the house is standing, and let
// those four systems draw the obvious conclusions.
//
// The trade is the point, and it is the mirror of the player's own:
//
//   SEATED       strongest, and unreachable. Musters at full strength anywhere
//                they hold, and learns slowly - dispatches arrive late and
//                distorted. Cannot be MET except by walking into their hall.
//   PROGRESSING  the medieval default: moving between their own holdings.
//                Middling everything.
//   ROAMING      weakest at home (their men are WITH them, not at their
//                posts), but they arrive before the news does and they can be
//                met on a plane like any other rider - fought, courted,
//                robbed, or soured in person.
//
// The player is a roaming cavalier slowly acquiring ground. Watching a rival
// make the opposite trade - sitting down, getting stronger, becoming
// unreachable - is the clearest statement the game can make about what the
// ascent costs.
// ---------------------------------------------------------------------------
export const DISPOSITION = {
  seated: 'seated',
  progressing: 'progressing',
  roaming: 'roaming',
};

export const DISPOSITION_LINE = {
  seated: 'keeps the hall, and is not seen on the road',
  progressing: 'is moving between their own holdings',
  roaming: 'is out with their best, and rides like a cavalier',
};

/** What an agenda inclines a house toward. */
const AGENDA_BENT = {
  expand: DISPOSITION.roaming,
  war: DISPOSITION.progressing,
  hoard: DISPOSITION.seated,
  keep: DISPOSITION.seated,
  study: DISPOSITION.seated,
  break: DISPOSITION.progressing,
};

/**
 * Roll a disposition. Bent by agenda, but never fixed by it — a hoarder who
 * rides out is a story, and a board where every house is predictable from its
 * agenda is a board nobody needs to look at twice.
 */
export function rollDisposition(agendaId, r) {
  const bent = AGENDA_BENT[agendaId] || DISPOSITION.progressing;
  const roll = typeof r === 'function' ? r() : 0.5;
  if (roll < 0.6) return bent;
  if (roll < 0.8) return DISPOSITION.progressing;
  return bent === DISPOSITION.seated ? DISPOSITION.roaming : DISPOSITION.seated;
}

/** What service is worth at home, given where the head of the house is. */
export function musterFactor(disposition) {
  if (disposition === DISPOSITION.roaming) return 0.6;
  if (disposition === DISPOSITION.seated) return 1.0;
  return 0.85;
}

/** How badly news reaches them. A seated lord hears late and wrong. */
export function distortionFor(disposition) {
  if (disposition === DISPOSITION.seated) return 10;
  if (disposition === DISPOSITION.roaming) return 0;
  return 4;
}

// How a lord's standing is described. Same titles as the landed ladder
// in peerage.js — power is the other door into the same ranks.
/** V1154_CADET_NAMES — 'X, the cadet branch' -> 'X, the younger branch' -> 'X, the third branch' ... */
export function cadetName(name) {
  const ORD = ['cadet', 'younger', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'];
  const m = /^(.*), the (cadet|younger|third|fourth|fifth|sixth|seventh|eighth|ninth) branch$/.exec(String(name || ''));
  if (!m) return `${name}, the cadet branch`;
  const k = Math.min(ORD.length - 1, ORD.indexOf(m[2]) + 1);
  return `${m[1]}, the ${ORD[k]} branch`;
}

export function rankOf(power) {
  return rankTitle(power);
}

// ---------------------------------------------------------------------------
// THE BOARD
// ---------------------------------------------------------------------------
/**
 * WHERE A HOUSE'S SEAT IS, as a lattice region.
 *
 * Deterministic from the plane and the house's index, so a world is the same
 * world twice. Falls back to the plane id when there is no map at all, which
 * is the old behaviour and is what a bare harness gets.
 */
function seatRegionFor(map, planeId, i) {
  if (!map || !map.regions) return planeId;
  const mine = [];
  for (const r of map.regions.values()) if (r.realm === planeId) mine.push(r.id);
  if (!mine.length) return planeId;
  return mine[Math.abs(i | 0) % mine.length];
}

export class GreatGame {
  static TICKS_A_SEASON = 30;   // V1155_BOARD_SCALE — board ticks a season, measured from a real save: 43 ticks in 1.43 seasons (day 129)
  /**
   * @param {() => number} rng      seeded uniform (the run seed)
   * @param {Array} factions        from heraldry.generateFactions()
   */
  constructor(rng, factions, opts = {}) {
    this.rng = rng;
    this.turn = 0;
    this.log = [];
    this.battlesThisStep = [];
    this.absorbedThisStep = [];
    // v3.30 - THE AGE OF THE WORLD. The same dial the heraldry rides
    // (`register.heraldAge`, 0..5). No lord on this board may stand taller
    // than the world's own history supports, so a freshly folded world opens
    // with barons and nothing above them - and the Imperial Seat is empty
    // because nobody has yet lived long enough to sit it.
    this.era = opts.era | 0;
    // v3.50 - THE MAP. When it is supplied, a lord holds REGIONS and can only
    // take what borders something it already holds: the war acquires a front.
    // Without it every rule below falls back to the old plane-set behaviour,
    // so an old save or a bare harness still runs.
    this.map = opts.map || null;
    // v5.42 - AND THE MODULE IS TOLD ABOUT IT.
    //
    // `zig/reach.zig` has shipped a complete no-allocation implementation of
    // every bulk question below since v3.62 and nothing had ever handed it a
    // map, so every reader fell to its JS twin forever. This is the upload.
    // It fails soft: `loadLattice` returns false when the module is absent or
    // late, and every reader in `lattice.js` already answers from JS then.
    this.latticeLoaded = this.map ? loadLattice(this.map) : false;
    // AND THE CHECK NOBODY HAS EVER RUN. A world in more than one piece seeds
    // a house where no rival can reach it, and the board still looks right.
    // Recorded rather than thrown: a broken map is worth knowing about and is
    // not worth refusing to start over.
    this.latticeIslands = this.map ? !worldWhole(this.map) : false;
    // How many houses this world may carry. Set from what it opened with,
    // plus room for cadet branches to be filed as the age advances.
    this.boardCap = factions.length + 8;
    // v3.54 - AND EVERY HOUSE HAS PEOPLE IN IT.
    //
    // `power` used to be the whole army: one number that grew from land and
    // shrank from war, with nobody in it. A house now has CAPTAINS - rival
    // (former) cavaliers with ranks, holding ground of their own, with their
    // own sub-vassals and their own opinion of being called. What a house can
    // field is therefore a question about loyalty, distance and rank rather
    // than a stat, and the gap between paper strength and mustered strength is
    // the seam a player can work without ever fighting an army.
    this.retinues = true;
    // Monotonic, so no two cadet branches can ever share an id.
    this._cadetSeq = 0;
    this.lords = factions.map((f, i) => ({
      id: f.id,
      faction: f,
      name: f.name,
      arms: f.arms,
      agenda: this._agendaFor(f),
      power: 18 + Math.floor(rng() * 16),
      research: 0,
      // Which planes this lord holds. Seeded from its home plane outward.
      // v3.50 - A HOUSE STARTS WITH A SEAT, NOT A PLANE.
      //
      // The old seeding gave every faction its whole home plane, which meant
      // that with one faction per plane the entire map was claimed on turn
      // zero: nothing was ever free, expansion never fired, and there was
      // nothing for a rising cavalier to ACQUIRE. On the lattice a house holds
      // one region and the rest of the world is open ground - which is the
      // whole of the early and middle Great Game, for them and for you.
      // v5.49 - AND IT IS A REGION ID, NOT A PLANE ID.
      //
      // The comment above says "on the lattice a house holds one region" and
      // the code seeded `f.plane` — a PLANE id, while every region on the map
      // is `realm:rx,ry`. Two vocabularies in one Set, and everything that
      // asks the map about a house's ground got nothing back:
      //
      //   frontierOf(map, lord.holdings)  ->  0, for every house, always
      //
      // So no house has ever had a frontier, `weakestPrey` refused everybody,
      // and NOT ONE WAR HAS BEEN FOUGHT on the lattice. Three hundred turns of
      // a five-and-thirty house board produced zero seizures. The v5.42
      // frontier gate did not cause this — it made it total, by turning
      // "sometimes nothing happens" into "nothing can ever happen", which is
      // the only reason it was finally visible.
      //
      // The seat is a region OF the home plane, which is what the comment
      // always described.
      holdings: new Set([seatRegionFor(opts.map, f.plane, i)]),
      // Standing with the RIDER. Starts indifferent; you change it.
      favour: 0,
      lastAct: 'is consolidating.',
      vassals: [],
      tactics: TACTICS.seedTactics(f.id, this._agendaFor(f).id, 24),
      disposition: rollDisposition(this._agendaFor(f).id, rng),
      // Where a roaming lord is standing, once they are placed on a plane.
      atRegion: null,
    }));
    // Enfeoffed after the lords exist, because a captain needs a liege id.
    for (const l of this.lords) {
      l.vassals = enfeoff((rng() * 0xffffffff) >>> 0, l, Array.from(l.holdings));
    }
    // Everything unclaimed is contested.
    this.claimed = new Map();
    for (const l of this.lords) for (const p of l.holdings) this.claimed.set(p, l.id);
    this.victor = null;
    this.playerLord = null;
    this.indexLords();
  }

  /**
   * WHO IS WHO, IN CONSTANT TIME.
   *
   * v5.55. `lordFor` used to walk `this.lords` on every parcel ask. Fine at
   * nine houses, quadratic in the number of asks once there are five-and-thirty
   * and every tile on the lattice wants a holder. The index is rebuilt when
   * a house is seated, cadeted, or otherwise pushed — never on read.
   */
  indexLords() {
    this.byId = new Map();
    for (const l of this.lords || []) {
      if (l && l.id) this.byId.set(l.id, l);
    }
  }

  /**
   * v2.43 — THE PLAYER TAKES A SEAT. Until this fires they are a shock to
   * other people's boards. After it, their name is on the cadastre and the
   * other lords can take what they hold. The original contract ("you are
   * not playing") was superseded by the ascent design; this is the join.
   */
  seatPlayer(house) {
    if (this.playerLord) {
      this.syncPlayer(house);
      return this.playerLord;
    }
    const holdings = new Set((house && house.holdings || []).map((h) => h.planeId).filter(Boolean));
    this.playerLord = {
      id: 'you',
      isPlayer: true,
      name: (house && house.houseName) || 'a hedge riding',
      arms: (house && house.arms) || null,
      agenda: AGENDAS.keep,
      power: (house && house.power) || 14,
      research: 0,
      galleys: (house && house.galleys) | 0,
      holdings,
      tactics: (house && house.tactics != null) ? TACTICS.clampTactics(house.tactics) : TACTICS.TACTICS_DEFAULT_PLAYER,
      favour: 0,
      lastAct: 'has taken a seat.',
    };
    this.lords.push(this.playerLord);
    this.indexLords();
    for (const id of holdings) this.claimed.set(id, 'you');
    this._note(`${this.playerLord.name} is entered on the board.`);
    return this.playerLord;
  }

  /**
   * v8.30 — ONE SEASON OF EVERY HOUSE'S ECONOMY. Income from the ground its
   * regions stand on, upkeep from its men, the chest, power drift, morale.
   * The player's house is passed its REAL produce by game.js (`override`) so
   * both sides of the board are read by one rule. Returns the lines worth
   * hearing.
   */
  /** v9.50 — a house's proof: what its forges make, and what it has learned. */
  proofOfHouse(lord) {
    if (!lord) return [];
    return [...new Set([...(lord.proofForged || []), ...(lord.proofLearned || [])])];
  }

  /** v9.50 — the arcana of the ground a house holds (Reach regions or whole planes). */
  houseArcana(lord) {
    const out = [];
    if (!lord) return out;
    for (const id of lord.holdings || []) {
      const r = this.map ? regionAt(this.map, id) : null;
      const a = (r && r.arcana) || ((PLANES || []).find((p) => p && p.id === id) || {}).arcana;
      if (a) out.push(a);
    }
    return out;
  }

  /** V1155_BOARD_SCALE — a per-tick income on the season's scale: accrues, pays whole points at TICKS_A_SEASON to the tick. */
  accrue(lord, seasonFigure) {
    if (!lord || !seasonFigure) return;
    lord.accrued = (Number(lord.accrued) || 0) + seasonFigure / GreatGame.TICKS_A_SEASON;
    const whole = lord.accrued >= 0 ? Math.floor(lord.accrued) : Math.ceil(lord.accrued);
    if (whole) { lord.power = Math.max(0, (lord.power | 0) + whole); lord.accrued -= whole; }
  }

  economySeason(season, playerIncome, rivalPress = 1) {
    this.seasonNo = season | 0;   // v9.50 — a rival learns proof from the sixth
    const lines = [];
    for (const lord of this.lords || []) {
      if (!lord) continue;
      const inc = houseIncome(lord, this.map, season | 0, lord.isPlayer ? playerIncome : null);
      if (lord.isPlayer) { lord.income = inc; continue; }     // the player's season is game.js's
      const said = seasonAccount(lord, Object.assign({}, inc, { season: season | 0, map: this.map, rival: rivalPress }));   // v9.00 spread; v10.79 the map and the difficulty
      lord.wingScale = wingScale(lord);
      if (said) lines.push(said);
      // v9.10 -- AUTOMATED SETTLERS (Civ I-III, never a manual unit).
      // v10.80 — the chest stakes what the coin stakes. One function, ¤100, twice that in reserve.
      const stake = claimFrontier(this.map, lord.holdings, this.claimed, lord.chest, season);
      if (stake) {
        this.claimed.set(stake.id, lord.id);
        lord.holdings.add(stake.id);
        lord.chest = (lord.chest | 0) - stake.cost;
        // v10.79 — a claim is not a town. `founded` counts towns settlersArrive actually raises.
        lines.push(`${lord.name} claims frontier ground at ${stake.id}. No town stands there yet. (¤${stake.cost}.)`);
      }
    }
    if (this.playerLord) this.playerLord.wingScale = wingScale(this.playerLord);
    return lines;
  }

  /** v8.30 — the board's morale, for the standings page. */
  moraleLine(lord) {
    return `${moraleWord(moraleOf(lord))} · chest ${lord.chest | 0} · ${lord.income ? `${lord.income.coin | 0} a season off ${lord.income.regions | 0} region${lord.income.regions === 1 ? '' : 's'}` : 'unread'}${lord.trade ? ` · trade ¤${lord.trade | 0}` : ''}`;
  }

  syncPlayer(house) {
    if (!this.playerLord || !house) return;
    this.playerLord.name = house.houseName || this.playerLord.name;
    this.playerLord.power = house.power | 0;
    if (house.tactics != null) this.playerLord.tactics = TACTICS.clampTactics(house.tactics);
    // v6.43 — the fleet you BUILT rides the house on the board.
    this.playerLord.galleys = house.galleys | 0;
    // v8.18 — THE BOARD IS NOT STRUCK FROM THE ROLL. This used to rebuild the
    // player's holdings from the roll's plane ids and DELETE every 'you'
    // claim that was not one of them — so a region won on the board (the war
    // branch, a coalition's redistribution, the campaign season) vanished
    // the next time the rung was noted, and Douglas had to press Y in the
    // hall to have it back. Now: the roll's planes AND regions are added,
    // ground the board already says is yours is kept (game.js adopts it onto
    // the roll), and only what the ROLL itself has lost since the last sync
    // comes off the board.
    const roll = new Set();
    for (const h of (house.holdings || [])) {
      if (h.planeId) roll.add(h.planeId);
      if (h.regionId) roll.add(h.regionId);
    }
    const prevRoll = this._playerRoll || new Set();
    for (const key of prevRoll) {
      if (roll.has(key)) continue;
      // the roll no longer carries it: off the board
      this.playerLord.holdings.delete(key);
      if (this.claimed.get(key) === 'you') this.claimed.delete(key);
    }
    this._playerRoll = roll;
    for (const key of roll) { this.playerLord.holdings.add(key); this.claimed.set(key, 'you'); }
    for (const [pid, lid] of this.claimed.entries()) if (lid === 'you') this.playerLord.holdings.add(pid);
    if (house && house.holdings) {
      this.playerLord.garrisons = new Map();
      for (const h of (house.holdings || [])) {
        const str = postedMen(h);   // V1200_ONE_SUM — the muster row, not a second squad
        if (h.planeId) this.playerLord.garrisons.set(h.planeId, str);
        if (h.regionId) this.playerLord.garrisons.set(h.regionId, str);
      }
    }
  }

  /**
   * v6.79 — A LORD TAKES WAGES. They do not vanish from the board: they hold
   * OF the rider. Their captains stay under them. The cavalier is the apex
   * of that whole relation.
   */
  swearHouse(house) {
    if (!house || house.isPlayer || house.id === 'you') return false;
    house.swornTo = 'you';
    house.cadetOf = 'you';
    house.pact = true;
    house.lastAct = 'took wages and holds of the rider.';
    const you = this.playerLord;
    if (you) {
      you.vassals = you.vassals || [];
      if (!you.vassals.some((v) => v && v.id === house.id)) {
        const hold = house.holdings && house.holdings.size
          ? Array.from(house.holdings)[0] : null;
        you.vassals.push({
          id: house.id,
          name: house.name,
          rankId: 'baron',
          depth: 0,
          lances: Math.max(2, Math.min(12, (house.power | 0) >> 2)),
          loyalty: 8,
          grudge: 0,
          holds: hold,
          vassals: house.vassals || [],
        });
      }
    }
    this._note(`${house.name} holds of the rider.`);
    return true;
  }

  /**
   * A rival takes the player's weakest holding if they are stronger and the
   * parcel has been neglected. Returns the lost plane id or null.
   */
  contestPlayer(house, rng) {
    if (!this.playerLord || !house || !house.holdings || !house.holdings.length) return null;
    const weak = house.holdings.slice().sort((a, b) => (a.strength | 0) - (b.strength | 0))[0];
    if (!weak || (weak.strength | 0) > preyStrength(house.rung)) return null;
    const rivals = this.lords.filter((l) => !l.isPlayer && (l.power | 0) > (house.power | 0) + 6);
    if (!rivals.length) return null;
    if ((rng || Math.random)() >= pressChance(house.rung)) return null;
    const taker = rivals.slice().sort((a, b) => b.power - a.power)[0];
    this.playerLord.holdings.delete(weak.planeId);
    taker.holdings.add(weak.planeId);
    this.claimed.set(weak.planeId, taker.id);
    taker.lastAct = `has taken your parcel on ${weak.planeName}.`;
    this._note(`${taker.name} has taken Parcel ${weak.designation} (${weak.planeName}) from you.`);
    return { planeId: weak.planeId, taker };
  }

  /**
   * They came because they heard. No 35% shrug, no "too well kept" escape.
   * Still needs a rival at least as strong as you.
   */
  seizeFromPlayer(house) {
    if (!this.playerLord || !house || !house.holdings || !house.holdings.length) return null;
    const weak = house.holdings.slice().sort((a, b) => (a.strength | 0) - (b.strength | 0))[0];
    if (!weak) return null;
    const rivals = this.lords.filter((l) => !l.isPlayer && (l.power | 0) >= (house.power | 0));
    if (!rivals.length) return null;
    const taker = rivals.slice().sort((a, b) => b.power - a.power)[0];
    this.playerLord.holdings.delete(weak.planeId);
    taker.holdings.add(weak.planeId);
    this.claimed.set(weak.planeId, taker.id);
    taker.lastAct = `has come for your parcel on ${weak.planeName}.`;
    this._note(`${taker.name} has taken Parcel ${weak.designation} (${weak.planeName}) from you.`);
    return { planeId: weak.planeId, taker };
  }

  _pick(a) { return a[Math.floor(this.rng() * a.length) % a.length]; }

  /** The charge is the job. A horse-house expands; a seal-house keeps or breaks. */
  _agendaFor(f) {
    const tags = chargeTags(f && f.arms);
    const has = (t) => tags.indexOf(t) >= 0;
    if (has('war') && this.rng() < 0.55) return AGENDAS.war;
    if (has('seal') && this.rng() < 0.55) return this.rng() < 0.5 ? AGENDAS.keep : AGENDAS.break;
    if (has('bureau')) return AGENDAS.study;
    if (has('horse') && this.rng() < 0.5) return AGENDAS.expand;
    if ((has('heir') || has('adopted')) && this.rng() < 0.55) {
      return this.rng() < 0.5 ? AGENDAS.expand : AGENDAS.keep;
    }
    return this._pick(AGENDA_LIST);
  }

  _kin(a, b) {
    const fa = a && a.faction, fb = b && b.faction;
    if (!fa || !fb) return null;
    return relationOf(fa, fb) || relationOf(fb, fa);
  }

  lordFor(planeId) {
    const id = this.claimed.get(planeId);
    if (!id) return null;
    if (!this.byId || this.byId.size !== (this.lords || []).length) this.indexLords();
    return this.byId.get(id) || null;
  }

  leader() {
    return this.lords.slice().sort((a, b) => b.power - a.power)[0];
  }

  /**
   * ONE TURN OF THE GREAT GAME. Called on a cadence from the game loop — not
   * every frame, and not every player turn: roughly once per plane, so the
   * board moves at the pace of a campaign rather than a skirmish.
   */
  step() {
    this.turn++;
    this.battlesThisStep = [];
    this.absorbedThisStep = [];
    // v10.79 — rival reliefs already on the road. Arrival books a little power back; a loss books none.
    if (this.boardReliefs && this.boardReliefs.length) {
      const still = [];
      for (const r of this.boardReliefs) {
        if (!r) continue;
        r.left = (r.left | 0) - 1;
        if ((r.left | 0) > 0) { still.push(r); continue; }
        const home = (this.lords || []).find((l) => l && l.name === r.from && !l.ruined);
        if (home && r.fate !== 'lost') home.power = (home.power | 0) + Math.max(1, Math.floor((r.survivors | 0) / 2));
        this._note(r.fate === 'lost'
          ? `The riders ${r.from} sent against ${r.against} were lost on the road.`
          : `${r.survivors} of the riders ${r.from} sent reach the fight against ${r.against}.`);
      }
      this.boardReliefs = still;
    }
    // v7.00 — THE OUTSIDER'S TRUCE. While a host stands, wars wait and
    // decays: a truce between houses that hate each other is a treaty with
    // a term, and the board keeps the term honestly because the thing the
    // truce is against does not negotiate.
    if (this.outsiderTruce) {
      this.outsiderTruce.turns = (this.outsiderTruce.turns | 0) - 1;
      if ((this.outsiderTruce.turns | 0) <= 0) {
        this._note('The truce dissolves. The covets wake.');
        this.outsiderTruce = null;
        this.outsiderRide = null;
      }
    }
    // v5.42 - WHO HOLDS WHAT, before anything asks. The module keeps no
    // history, so a stale holder table would answer confidently and wrongly;
    // this is the one place it is refreshed and every reader below depends on
    // it having happened.
    if (this.latticeLoaded) holdLattice(this.map, this.lords);

    // v5.43 - AND SOMETHING STRANGE HAPPENS TO SOMEBODY.
    //
    // Every entry in `reversals.js` is a real medieval reversal of fortune,
    // transposed: an emperor drowning in a river he could stand up in, a war
    // over a bucket, a treasury lost to a tide table, a corpse put on trial.
    //
    // IMPARTIAL BY CONSTRUCTION. `pickTarget` takes the board and no player
    // flag, so there is no way to bias it without changing the signature and
    // having to say why. It falls on the player's house exactly as often as
    // its power says it should, and on the leader slightly more often than on
    // a hedge-baron -- not as a thumb on the scale, but because a house with
    // more ground and more treasure has more surface for fortune to land on.
    this._reversalsSeen = this._reversalsSeen || [];
    const ev = rollReversal(this.lords, this.rng, { recent: this._reversalsSeen.slice(-4) });
    if (ev) {
      this._reversalsSeen.push(ev.id);
      const moved = applyReversal(ev.house, ev);
      // Parcels are not a number on a house here, they are ground on a
      // lattice, so the register does what the delta asked for.
      if (moved.parcels < 0 && ev.house.holdings && ev.house.holdings.size) {
        for (let i = 0; i < -moved.parcels; i++) {
          const first = ev.house.holdings.values().next().value;
          if (first === undefined) break;
          ev.house.holdings.delete(first);
          this.claimed.delete(first);
        }
      }
      for (const line of reversalLines(ev)) this._note(line);
      // Named for the chronicle, so a run's history reads as a list of things
      // that happened rather than a list of numbers that moved.
      const entry = REVERSAL_BY_ID[ev.id];
      this.lastReversal = ev;
      this.reversalName = entry ? entry.name : null;
    }

    // AND THE WAGE BILL, on the same rules the player lives under. A house
    // that has overextended sheds men to arithmetic, without anybody
    // attacking it -- which is a thing a watching player can wait for.
    for (const lord of this.lords) {
      // v8.30 — the yield is what the GROUND pays (sinews.js), not two a
      // parcel: a house on the Slagworks and a house on the Bloomfield pay
      // their people from different purses.
      const inc = lord.income || houseIncome(lord, this.map, this.turn | 0);
      const short = houseInArrears({
        retinue: lord.captains || [],
        garrisons: lord.holdings ? lord.holdings.size : 0,
        yield: Math.max(0, Math.round(((inc.coin | 0) + (inc.grain | 0) / 2) / 3)),
        power: lord.power | 0,
      });
      if (short < 3) continue;
      const lost = Math.min(2, short - 2);
      lord.power = Math.max(1, (lord.power | 0) - lost * 4);
      if (lord.captains && lord.captains.length > 1) lord.captains.pop();
      if (short >= 4) {
        this._note(`${lord.name} cannot pay its people, and some of them have `
          + 'noticed.');
      }
    }
    // v3.50 - WHAT IS FREE, AND WHETHER YOU CAN REACH IT.
    //
    // On the lattice "unclaimed" is a set of REGIONS rather than whole planes,
    // and a house may only settle one that borders ground it already holds.
    // That single restriction is what turns the board from a list of numbers
    // into a map: expansion has a direction, war has a front, and a house
    // wedged between two rivals is genuinely stuck.
    const unclaimed = this.map
      ? [...this.map.regions.values()].filter((r) => !this.claimed.has(r.id))
      : PLANES.filter((p) => !this.claimed.has(p.id));

    for (const lord of this.lords) {
      // v10.82 — the turn pays what the ground pays. Was holdings.size * 2.
      // V1155_BOARD_SCALE — the ground pays a SEASON's figure; the board ticks ~30 times a season (measured: 43 ticks
      // in 1.43 seasons). Paid thirty times over, a nine-parcel house drew +1,500 in 200 ticks. The income accrues
      // and pays whole points at the season's rate; the same for `hoard` and `keep` below.
      this.accrue(lord, groundTurn(lord, this.map, this.turn | 0));

      // ---- the agenda acts ----------------------------------------------
      switch (lord.agenda.id) {
        case 'expand':
          if (unclaimed.length && lord.power > 20 && this.rng() < 0.55) {
            // On the lattice, only ground you can actually reach.
            const open = this.map
              ? unclaimed.filter((r) => bordersAny(this.map, r.id, lord.holdings))
              : unclaimed;
            const pool = open.length ? open : (this.map ? [] : unclaimed);
            if (!pool.length) { lord.lastAct = 'has nowhere it can reach.'; break; }
            const take = pool[Math.floor(this.rng() * pool.length)];
            const ui = unclaimed.indexOf(take);
            if (ui >= 0) unclaimed.splice(ui, 1);
            lord.holdings.add(take.id);
            this.claimed.set(take.id, lord.id);
            lord.power -= 8;
            lord.lastAct = `has taken ${take.name || take.id}.`;
            this._note(`${lord.name} takes ${take.name || take.id}.`);
          } else if (lord.power > 24 && this.rng() < 0.35) {
            // v3.30 - THE BOARD WAS STATIC AND NOBODY HAD NOTICED.
            //
            // One faction is generated per plane, so on turn zero every plane
            // is already claimed and `unclaimed` is empty FOREVER. The expand
            // agenda therefore never fired once in a real world: houses could
            // not grow, so they could not overreach, so they could not break,
            // and the whole world-history layer was a machine with nothing
            // turning it. Found by tools/world_harness.mjs, which counted
            // three holdings as the largest house across 10 worlds x 240 turns.
            //
            // When there is nothing free, expansion means taking it off
            // somebody weaker. That is the engine: conquest makes big houses,
            // big houses overreach the ceiling of the age and throw off cadet
            // branches, broken houses fall out of the peerage and offer you
            // their sword.
            const prey = this.weakestPrey(lord);
            if (prey) this.seize(lord, prey);
            else lord.lastAct = 'is massing on a border.';
          } else lord.lastAct = 'is massing on a border.';
          break;

        case 'hoard':
          this.accrue(lord, 3);   // V1155_BOARD_SCALE
          lord.lastAct = 'is buying something quietly.';
          break;

        case 'study':
          lord.research += 2 + Math.floor(this.rng() * 3);
          lord.lastAct = `has read further (${lord.research}).`;
          break;

        case 'war': {
          // v7.00 — AN OUTSIDER'S TRUCE REDIRECTS THE WAR. A house at war
          // under a band truce rides the host instead of its neighbour;
          // every season it stands, the riders have another go. The game
          // reads `outsiderRide` after the step and answers it — the pure
          // odds live in outsiders.js's race and the game's tick.
          if (this.outsiderTruce && (lord.power | 0) >= 16) {
            this.outsiderRide = {
              houseId: lord.id, houseName: lord.name,
              tries: ((this.outsiderRide && this.outsiderRide.tries) | 0) + 1,
            };
            lord.lastAct = `rides against ${this.outsiderTruce.name}.`;
            break;
          }
          // v3.50 - A WAR IS FOUGHT ON A BORDER.
          //
          // This picked ANY foe on the board and took ANY parcel off them, so
          // ground changed hands between houses with a continent in between.
          // The lattice harness caught it as scattered holdings that no house
          // could have walked to. Now the foes are the ones on your frontier,
          // and if you have no frontier you have no war - you are massing on a
          // border you do not have.
          let foes = this.lords.filter((l) => l !== lord);
          // v5.42: no frontier, no war - and that is a COUNT, so Zig answers
          // it and the set is only built for a house that actually has one.
          if (this.map && frontierCount(this.map, lord.holdings, lord.id || lord.name) === 0) {
            foes = [];
          } else if (this.map) {
            const front = new Set(frontierOf(this.map, lord.holdings));
            // v6.65 — the player's plane-id holdings match a front region by
            // the plane it stands on, so a war house can finally reach the
            // rider's ground.
            foes = foes.filter((l) => this._holdsOnFront(l, front));
          }
          const feud = foes.filter((l) => this._kin(lord, l) === RELATION.FEUD);
          const target = feud.length ? this._pick(feud) : this._pick(foes);
          if (target && lord.power > target.power * 0.8 && this.rng() < 0.45) {
            const bite = 4 + Math.floor(this.rng() * 6);
            const law = this._customs(lord, target);   // V1145_CULTURE — declared, or a breach
            target.power = Math.max(0, target.power - bite);
            lord.power -= 2;
            lord.lastAct = `has moved against ${target.name}.`;
            this._note(`${lord.name} moves against ${target.name}.`);
            // v10.79 — the defender's ground sends riders, by the player's own plan. The player's column is the Dawnbreach.
            if (!target.isPlayer) {
              const sent = boardRelief(target.name, target.power, lord.name, () => this.rng());
              if (sent) {
                this.boardReliefs = this.boardReliefs || [];
                this.boardReliefs.push(sent);
                if (this.boardReliefs.length > 8) this.boardReliefs.shift();
                this._note(`${target.name} sends ${sent.size} riders against ${lord.name}'s advance.`);
              }
            }
            // A plane changes hands when a war goes well.
            //
            // v3.30 - AND THE LAST ONE CAN GO TOO. This read `size > 1`, which
            // meant no house in the game could ever be driven off its final
            // parcel: every lord kept one plane forever, nobody was ever
            // ruined, and the whole consolidation half of the world's history
            // had nothing to consolidate. A house that is already broken
            // (power spent, one parcel left) now loses it, and becomes the
            // landless ex-lord the folk system can put in front of you.
            const beaten = target.power <= 4;
            if ((target.holdings.size > 1 || beaten) && this.rng() < 0.4) {
              // And the ground that changes hands is on the front.
              let lost = null;
              let lostRegion = null;
              if (this.map) {
                const front = new Set(frontierOf(this.map, lord.holdings));
                if (target.isPlayer) {
                  // Same plane-mapping as `seize`: the player holds planes,
                  // the front is regions, and the two meet on the plane.
                  for (const h of target.holdings) {
                    for (const r of front) {
                      const rr = regionAt(this.map, r);
                      if (rr && (rr.plane === h || rr.beneath === h || rr.realm === h)) { lost = h; lostRegion = r; break; }
                    }
                    if (lost) break;
                  }
                } else {
                  for (const h of target.holdings) if (front.has(h)) { lost = h; break; }
                }
              }
              if (lost == null && this.map) {
                // Same rule in the war branch: no front, no transfer.
                this._offFront = (this._offFront | 0) + 1;
              } else if (lost == null) {
                lost = Array.from(target.holdings)[0];
              }
              if (lost != null) {
                target.holdings.delete(lost);
                if (target.isPlayer && lostRegion) {
                  lord.holdings.add(lostRegion);
                  this.claimed.set(lostRegion, lord.id);
                  this._playerTaken = { planeId: lost, taker: lord };
                } else {
                  lord.holdings.add(lost);
                  this.claimed.set(lost, lord.id);
                }
                this._witnessTransfer(target, lord, lostRegion || lost, CULTURE.howOfWar(law));   // V1145_CULTURE
                if (!target.holdings.size) {
                  target.blamesPlayer = false;
                  this._note(`${target.name} is put off the last of it.`);
                }
                // v6.41 — THE SEAT REWARDS A COAT. Taking ground in war is
                // the kind of deed the manuals rewarded with an augmentation
                // of honour — the imperial chief, the tressure, the canton of
                // the grantor. The age must have a Seat old enough to grant
                // one, and a house already marked or already noticed is not
                // noticed again.
                if (this.era >= 3 && !lord.arms.augmentation && this.rng() < 0.45) {
                  const kinds = augmentationKindsFor(this.era);
                  if (kinds.length) {
                    const kindId = kinds[Math.floor(this.rng() * kinds.length)].id;
                    const aug = augmentArms(lord.arms, kindId, SEAT, this.rng, this.era);
                    if (aug && aug !== lord.arms) {
                      lord.arms = aug;
                      this._note(`${lord.name} is granted an augmentation by the Seat: ${aug.blazon}.`);
                    }
                  }
                }
              }
            }
          } else lord.lastAct = 'is choosing a moment.';
          break;
        }

        case 'keep':
          this.accrue(lord, 1); lord.research += 1;   // V1155_BOARD_SCALE
          lord.lastAct = 'is reinforcing the stanchions.';
          break;

        case 'break':
          lord.research += 3;
          lord.power -= 1;
          lord.lastAct = 'is working at the Seal.';
          break;
      }
      if (lord.power < 0) lord.power = 0;
    }

    // ---- ally or betray (additive: the board always did this; now it shows) --
    if (this.lords.length >= 2 && this.rng() < 0.35) {
      const a = this._pick(this.lords);
      const b = this._pick(this.lords.filter((l) => l !== a));
      if (a && b) {
        const rivalry = Math.abs(a.power - b.power);
        const kin = this._kin(a, b);
        let ally = PG.allianceScore(a.power, b.power, rivalry) | 0;
        let betray = PG.betrayalScore(a.power, b.power, rivalry) | 0;
        if (kin === RELATION.FEUD) betray += 10;
        else if (kin) ally += 10;
        if (betray > ally + 6 && betray > 10) {
          const bite = 3 + Math.floor(this.rng() * 4);
          b.power = Math.max(0, b.power - bite);
          a.power += 1;
          a.lastAct = `has broken faith with ${b.name}.`;
          this._note(`${a.name} breaks faith with ${b.name}.`);
          // v6.41 — THE STAIN FOLLOWS THE DEED. Breaking faith is lying to an
          // ally; the writers marked a lie in sanguine, and a world old enough
          // to have a law of arms may impose it. Only the betrayals somebody
          // talks about are marked — the hall that gets away with it keeps a
          // clean coat, which is the difference between a stain and a rumour.
          if (this.era >= 3 && this.rng() < 0.4) {
            const marks = abatementMarksFor(this.era);
            const markId = marks.length ? marks[Math.floor(this.rng() * marks.length)].id : null;
            if (markId) {
              const ab = abateArms(a.arms, markId, this.era);
              if (ab && ab !== a.arms) {
                a.arms = ab;
                this._note(`${a.name} is marked: ${ab.abatement.name}`
                  + `${ab.abatement.tincture ? ' ' + ab.abatement.tincture.name : ''}, ${ab.abatement.fault}.`);
              }
            }
          }
        } else if (ally > 8) {
          a.power += 1; b.power += 1;
          a.lastAct = `has dined with ${b.name}.`;
          this._note(`${a.name} and ${b.name} dine. Nobody is pleased.`);
        }
      }
    }
    if (this.rng() < 0.4) this._note(dispatchLine((this.turn * 7919) >>> 0));

    // ---- a house may take to the road, or sit down ------------------------
    // A season, not a turn: a lord who changed their mind every few weeks
    // would be noise rather than a state a player can read and act on.
    if (this.turn % 12 === 0) {
      for (const l of this.lords) {
        if (l.isPlayer || this.rng() > 0.35) continue;
        const was = l.disposition;
        l.disposition = rollDisposition(l.agenda ? l.agenda.id : 'keep', this.rng);
        if (l.disposition !== was) {
          l.atRegion = null;
          l.lastAct = DISPOSITION_LINE[l.disposition] || l.lastAct;
          this._note(`${l.name} ${DISPOSITION_LINE[l.disposition]}.`);
        }
      }
    }

    // ---- the world's history: houses break, and houses are taken in ------
    this.consolidate();

    // ---- has anybody won? ------------------------------------------------
    //
    // v3.30 - AND MAY THEY, YET? A world crowned a victor in every single run,
    // at every age, because this test only ever read power and holdings. So a
    // world whose tallest permissible rank was BARON still produced somebody
    // "on the point of settling the whole board" - an Emperor in an age that
    // has no Emperors, which is the exact anachronism the ceiling exists to
    // forbid, arriving through a different door.
    //
    // The Seat can only be settled once the age reaches the top of the ladder.
    // Before that, a house that overreaches is not a victor: it is a common
    // enemy, and the others combine on it. That is both the medieval reading
    // and the mechanically useful one - it is what keeps a young world
    // fragmented without any hand-tuned cap on how well a house may do.
    const seatCanBeSat = ceilingFor(this.era | 0) >= 19;
    for (const l of this.lords) {
      if (!(l.power >= 100 || l.research >= 60 || l.holdings.size >= 14)) continue;
      if (seatCanBeSat) {
        if (!this.victor) {
          this.victor = l;
          this._note(`${l.name} is on the point of settling the whole board.`);
        }
      } else if (this.rng() < 0.2) {
        // v4.60 — AND THE PLAYER IS NOT EXEMPT.
        //
        // This read `!l.isPlayer` from the day it was written, so the one
        // mechanism on this board that punishes a house for growing past what
        // the age will carry HAS NEVER ONCE FIRED AT THE PLAYER. The whole
        // late game was unopposed: you could take the multiverse and the only
        // thing that ever happened was a threshold turning true.
        //
        // A player house is bitten by the same rule as anybody else. What it
        // does NOT do is redistribute the player's parcels behind their back —
        // that is handled where the player can see it, as a standing coalition
        // they can fight, buy off or outrun. See src/interregnum.js.
        if (l.isPlayer) {
          this.playerCoalition = (this.playerCoalition | 0) + 1;
          l.power = Math.max(0, (l.power | 0) - (4 + Math.floor(this.rng() * 6)));
          l.lastAct = 'has become everybody else’s concern at once.';
          this._note(`${l.name} has grown past what the age will carry. The halls are talking.`);
        } else {
          this.coalitionAgainst(l);
        }
      }
    }
    this._customsTurn();   // V1145_CULTURE — the writs close and the High Bench sits
    return this;
  }

  /**
   * V1147_WRITRIDE — a field between two houses, outside a board turn: the
   * rider's house riding under its Bloodwrit. The same armies, proof and
   * wonder edges, supply and morale as seize builds (one field for every
   * house); its seed is its own hash, never the board's rng.
   */
  /** V1179_LEVY_FOLK — this lord's own country, the same answer a rival gets. */
  levyOpts(lord, regionId) {
    if (!lord || !this.countryside) return {};
    const held = lord.holdings;
    const ids = held && typeof held[Symbol.iterator] === 'function' ? Array.from(held) : [];
    const id = regionId && ids.indexOf(regionId) >= 0 ? regionId : (ids[0] || null);
    if (!id) return {};
    const region = this.map ? regionAt(this.map, id) : null;
    const out = levyAnswer(this.countryside, {
      regionId: id,
      lordId: lord.isPlayer ? 'you' : (lord.id || lord.name || 'lord'),
      day: this.countryside.day | 0,
      seasonIndex: this.countryside.seasonIndex | 0,
      seasonOfYear: this.countryside.seasonOfYear | 0,
      arcana: region && region.arcana,
      plane: region && region.plane,   // V1237_LEVY_PEOPLE - the Material plane's folk are mostly men
      seaboard: !!(region && region.seaboard),
      holderMorale: moraleOf(lord),
      pressure: this.countryside.pressure,
      name: (region && (region.biome || region.name)) || id,
      player: !!lord.isPlayer,
      folkHero: !!lord.folkHero,   // V1199_HUNT — the same flag a rival will carry when one is
      openCountry: !(region && region.setting === 'reach'),
      townRegard: lord.isPlayer && typeof this.countryside.townRegard === 'number' ? this.countryside.townRegard : undefined,
    });
    if (out && out.line) {
      this.levyNotes = this.levyNotes || [];
      if (this.levyNotes.length < 8) this.levyNotes.push(out.line);
    }
    const who = out && out.race ? { levyPeople: out.race, levyPeopleName: out.peopleName || null, levyKey: id, levyArcana: (region && region.arcana) || null } : {};   // V1237_LEVY_PEOPLE
    if (!out || typeof out.scale !== 'number' || out.scale === 1) return who;
    return Object.assign({ levyScale: out.scale }, who);
  }

  writField(lord, prey) {
    if (!lord || !prey) return null;
    const edgeMine = proofEdge(this.proofOfHouse(lord), this.houseArcana(prey));
    const edgeTheirs = proofEdge(this.proofOfHouse(prey), this.houseArcana(lord));
    const withEdge = (army, e) => (e > 0 ? army.map((w) => Object.assign({}, w, { strength: edgeStrength(w.strength, e) })) : army);
    const mine = withEdge(armyOf(lord, Object.assign({ arcana: 0, naval: false, scale: wingScale(lord) }, this.levyOpts(lord, null))), edgeMine + (lord.wonderEdge | 0) + (lord.artisanEdge | 0));
    const theirs = withEdge(armyOf(prey, Object.assign({ arcana: 0, defending: true, naval: false, scale: wingScale(prey) }, this.levyOpts(prey, null))), edgeTheirs + (prey.wonderEdge | 0) + (prey.artisanEdge | 0));
    const res = fight(mine, theirs, {
      attackerHouse: 0, defenderHouse: 1,
      seed: hashKey(`writ:${lord.id}:${prey.id}:${this.turn | 0}`) >>> 0,
      moraleA: moraleOf(lord), moraleD: moraleOf(prey),
      tacticsA: lord.tactics | 0, tacticsB: prey.tactics | 0,
    });
    lord.tactics = TACTICS.learnTactics(lord.tactics, res.outcome === 1, 1, lord.isPlayer ? null : TACTICS.aptitudeOf(lord.id, lord.agenda && lord.agenda.id));   // V1227_TACTICS_APTITUDE - a rival learns toward what it can ever be; the rider has no ceiling but the scale's
    prey.tactics = TACTICS.learnTactics(prey.tactics, res.outcome === 2, 1, prey.isPlayer ? null : TACTICS.aptitudeOf(prey.id, prey.agenda && prey.agenda.id));
    afterField(lord, res.outcome === 1);
    afterField(prey, res.outcome === 2 || res.outcome === 3);
    return { res, lines: battleLines(res, lord.isPlayer ? 'Your house' : lord.name, prey.name, {}) };
  }

  // V1145_CULTURE — THE CUSTOMS (culture.js). The game attaches them as
  // `this.culture`; a bare board (world_harness) has none, and every rule
  // below is then a no-op, so its seeded histories are untouched. No custom
  // draws on `this.rng`: the board's own sequence is never moved by them.
  _customs(lord, target) {
    if (!this.culture || !lord || !target) return null;
    return CULTURE.goToWar(this.culture, lord, target, this.turn | 0);
  }

  _witnessTransfer(from, to, parcel, how) {
    if (!this.culture || !from || !to || parcel == null) return null;
    let place = String(parcel);
    try { place = (this.map && nameOf(this.map, parcel, PLANES)) || ((PLANES.find((p) => p.id === parcel) || {}).name) || place; } catch (_) { /* the id stands for the name */ }
    return CULTURE.witness(this.culture, {
      from: from.id, fromName: from.isPlayer ? 'your house' : from.name,
      to: to.id, toName: to.isPlayer ? 'your house' : to.name,
      parcel, place, turn: this.turn | 0, how,
    });
  }

  /**
   * The customs' half of a board turn: writs close, and the High Bench hears
   * every crooked transfer. A censured taker pays the weregild to its victim;
   * the board returns its own lattice ground. The player's ground is planes,
   * which the lattice cannot hand back, so a player victim is paid in coin
   * (CULTURE.WEREGILD_COIN) as well, through `_customsForPlayer`.
   */
  _customsTurn() {
    const c = this.culture;
    if (!c) return;
    CULTURE.tickWrits(c, this.lords, this.turn | 0);
    const relate = (a, b) => { const r = this._kin(a, b); return r && r !== RELATION.FEUD ? 'kin' : null; };
    for (const r of CULTURE.hearCases(c, this.lords, this.turn | 0, relate, this.cultureReignId || null)) {
      if (!r.censured) continue;
      const e = r.entry;
      const taker = this.lords.find((l) => l && String(l.id) === e.to);
      const victim = this.lords.find((l) => l && String(l.id) === e.from);
      if (taker) taker.power = Math.max(1, (taker.power | 0) - r.weregild);
      if (!victim) continue;
      victim.power = (victim.power | 0) + r.weregild;
      if (victim.isPlayer) {
        if (!this._customsForPlayer) this._customsForPlayer = [];
        this._customsForPlayer.push({ coin: CULTURE.WEREGILD_COIN, power: r.weregild, from: e.toName, place: e.place });   // V1145_CULTURE_SCALE
        continue;
      }
      if (taker && !taker.isPlayer && !victim.ruined && taker.holdings && taker.holdings.has(e.parcel)) {
        taker.holdings.delete(e.parcel);
        victim.holdings.add(e.parcel);
        this.claimed.set(e.parcel, victim.id);
        e.returned = true;
        this._note(`The Surveyor's Arbiter returns ${e.place} to ${victim.name}.`);
      }
    }
  }

  /**
   * v4.60 — WHO WOULD COMBINE AGAINST THE PLAYER, and how hard.
   *
   * The board's own read of the field, handed to `interregnum.js` to weigh.
   * Kept here rather than in the game because it is a fact ABOUT THE BOARD:
   * who is big, who has sworn a pact, and who owes you anything.
   */
  fieldAgainstPlayer() {
    return this.lords
      .filter((l) => l && !l.isPlayer)
      .map((l) => ({
        id: l.id,
        name: l.name,
        power: l.power | 0,
        favour: l.favour | 0,
        pact: !!l.pact,
        // v4.60b — AND WHETHER THEIR CHAMPION HAS ALREADY BEEN PUT ON THE SAND.
        // Left out of the first version, and the harness caught it at once: a
        // house could be beaten in the Lists and still combine against you,
        // because this projection dropped the one field that said so.
        beaten: !!l.beaten,
        weight: (l.power | 0) + (l.holdings ? l.holdings.size * 3 : 0),
      }));
  }


  // ==========================================================================
  // CONSOLIDATION AND FISSION — what the world's history is actually MADE OF.
  //
  // v3.30. The board could already take planes, fight, ally and betray, but a
  // house could never DIE and a house could never SPLIT — so the map churned
  // without ever changing shape, and the peerage ceiling had nothing to open
  // for. This is the other half: houses shift, break and consolidate, and what
  // they do it over is REVENUE.
  //
  // Three movements, in the order a chancery would notice them:
  //
  //   ABSORB   a house with nothing left is taken into a stronger one. Its
  //            parcels transfer whole. The head of it does not die — see the
  //            fallen list below, which is the point of the whole mechanism.
  //   FISSION  a house holding more than it can pay for throws off a CADET
  //            branch with a differenced coat. This is how the world gets more
  //            houses than it started with, and why later eras are crowded.
  //   REVENUE  war is aimed at whoever is richest per holding rather than at
  //            random, so the fighting has a reason a player can read.
  //
  // THE FALLEN ARE THE INTERESTING PART. A baron who loses the last parcel
  // that made him a baron is not a lesser baron — he is a cavalier again, with
  // a horse and a grievance and nothing to file. That is precisely the player's
  // own starting condition, and the game already knows how to draw that person
  // and how to let them offer service. So a fallen lord goes on `this.fallen`,
  // and the folk system can put them on a plane with wages to ask for. The
  // ladder finally runs both ways: you can hire the man who used to outrank
  // you, and one day somebody may hire you.
  // ==========================================================================
  consolidate() {
    const era = this.era | 0;
    if (!this.fallen) this.fallen = [];

    // ---- ABSORB -----------------------------------------------------------
    // Landless and powerless. Somebody takes them in — the strongest house
    // that is not at feud with them, because a feud would rather see them ruined.
    for (const lord of this.lords.slice()) {
      if (lord.isPlayer) continue;                    // the player falls by other rules
      if (lord.holdings.size > 0 || lord.power > 4) {
        lord.landlessSince = 0;
        continue;
      }
      // A HOUSE IS NOT SWALLOWED THE INSTANT IT STUMBLES.
      //
      // The first version absorbed on the same turn the last parcel went, and
      // the harness counted a hundred and nineteen ruined houses per world -
      // a churn so fast that no fallen lord could ever be MET, which defeats
      // the point of tracking them. A ruined house now sits ruined for a few
      // seasons: long enough to be found on a plane, offered wages, or to
      // claw something back.
      lord.landlessSince = (lord.landlessSince | 0) + 1;
      if (lord.landlessSince < 6) continue;
      // v3.50 - AND THE HOUSE THAT TAKES YOU IN IS YOUR NEIGHBOUR.
      //
      // Absorption used to hand the whole estate to whoever was strongest
      // anywhere on the board, which scattered holdings across creation - the
      // lattice harness found a house with unreachable ground in 20 worlds out
      // of 20, and this was the largest of the leaks. A ruined house is taken
      // in by somebody standing next to it, which is both the historical
      // reading and the one the map can justify.
      let takers = this.lords
        .filter((l) => l !== lord && !l.isPlayer && this._kin(lord, l) !== RELATION.FEUD)
        .sort((a, b) => b.power - a.power);
      if (this.map && lord.holdings.size) {
        const near = takers.filter((l) => {
          for (const h of lord.holdings) if (bordersAny(this.map, h, l.holdings)) return true;
          return false;
        });
        if (near.length) takers = near;
      }
      const taker = takers[0];
      if (!taker) continue;
      lord.wasRank = rankOfLord(lord, era);
      for (const p of lord.holdings) {
        taker.holdings.add(p);
        this.claimed.set(p, taker.id);
      }
      lord.holdings = new Set();
      taker.power += 3;
      taker.lastAct = `has taken in ${lord.name}.`;
      this.lords = this.lords.filter((l) => l !== lord);
      const fall = fallOf(lord, era);
      this.fallen.push({
        id: lord.id,
        name: lord.name,
        arms: lord.arms,
        faction: lord.faction,
        wasRank: lord.wasRank,
        takenBy: taker.name,
        turn: this.turn,
        // Whether they will take wages from a rider, or ride off with it.
        mayRetain: !!(fall && fall.mayRetain),
        blamesPlayer: !!lord.blamesPlayer,
      });
      if (!this.absorbedThisStep) this.absorbedThisStep = [];
      this.absorbedThisStep.push({
        lord,
        taker,
        wasRank: lord.wasRank,
        mayRetain: !!(fall && fall.mayRetain),
      });
      this._note(`${lord.name} is taken into ${taker.name}. The plate is re-cut.`);
      // The fallen are a POOL the folk system draws from, not an archive. A
      // long journey ruins a great many houses and the oldest of them are of
      // no further use to anybody, so the list is bounded.
      if (this.fallen.length > 24) this.fallen.splice(0, this.fallen.length - 24);
    }

    // ---- DEFECTION --------------------------------------------------------
    // v3.54. Fission seen from below: a landed captain with a standing grudge
    // stops answering and becomes a house of their own. This is why a great
    // house can come apart without ever losing a battle, and it is the same
    // event the player causes by souring somebody's vassal.
    for (const lord of this.lords.slice()) {
      if (lord.isPlayer || this.lords.length >= this.boardCap) continue;
      const d = defector(lord);
      if (!d || this.rng() > 0.25) continue;
      detachVassal(lord, d);
      const holds = d.holds && lord.holdings.has(d.holds) ? d.holds : null;
      if (holds) lord.holdings.delete(holds);
      const house = {
        id: `${lord.id}-d${++this._cadetSeq}`,
        faction: lord.faction,
        name: `${d.name}, sworn to nobody`,
        arms: lord.arms,
        cadetOf: lord.id,
        agenda: this._agendaFor(lord.faction) || lord.agenda,
        power: Math.max(8, Math.round((lord.power | 0) / 4)),
        research: 0,
        holdings: new Set(holds ? [holds] : []),
        favour: 0,
        lastAct: 'has stopped answering.',
        vassals: d.vassals || [],
      };
      if (holds) this.claimed.set(holds, house.id);
      this.lords.push(house);
      this.indexLords();
      lord.power = Math.max(0, (lord.power | 0) - house.power);
      this._note(`${d.name} stops answering ${lord.name}, and keeps the ground.`);
    }

    // ---- FISSION ----------------------------------------------------------
    // More ground than the house can pay for. A younger son is given a third
    // of it and a differenced coat, and the chancery files a new house.
    for (const lord of this.lords.slice()) {
      if (lord.isPlayer) continue;
      // The board has a ceiling too, and it is relative: one faction per
      // plane is already ~27 houses, so a flat 14 would have forbidden
      // fission on every real world. (The harness caught exactly that.)
      // At the cap the excess ESCHEATS to existing houses rather than founding
      // a new one. Both invariants have to hold at once: the board may not
      // grow without bound, AND no house may stand on more ground than the age
      // allows. Filing another cadet breaks the first; doing nothing breaks
      // the second. Handing the parcels to neighbours breaks neither, and is
      // what a chancery with no more seals to cut would actually do.
      if (this.lords.length >= this.boardCap) {
        if (lord.holdings.size > this.holdingAllowance()) this.escheat(lord);
        continue;
      }
      // A house breaks when it holds more ground than THE AGE lets it hold
      // together. This is the same dial as the peerage ceiling, read from the
      // other end: in a young world the tallest rank is a baron, and a baron
      // has one parcel, so a conqueror who takes a second cannot keep both
      // under one seal - a younger son is given the difference. As the age
      // advances the allowance grows, and the same conquest that used to
      // shatter a house now consolidates one. That is the whole of "houses
      // shift, break and consolidate as the history unfolds".
      //
      // Revenue is the tiebreak, not the trigger: a rich house holds on to
      // more than it strictly should, for a while.
      const holds = lord.holdings.size;
      const allowed = this.holdingAllowance();
      if (holds <= allowed) continue;
      const rich = this.revenueOf(lord) >= 40;
      if (this.rng() > (rich ? 0.35 : 0.8)) continue;
      // Give away THE EXCESS, not a fixed third. A house that has bitten off
      // four planes in an age that permits one does not shed a third of them
      // and stay a monster - it comes apart down to what the age allows. The
      // earlier third-at-a-time version let a fast conqueror outrun its own
      // fission and stand on twenty planes in a world whose tallest rank was
      // baron, which is precisely the anachronism this system exists to stop.
      // The cadet receives at most what the age lets ONE house hold, so the
      // branch that is filed is itself legal. A parent still over the line
      // sheds again next turn, which is how a swollen house comes apart in
      // stages rather than in one implausible act of partition.
      const give = Math.max(1, Math.min(allowed, holds - allowed));
      // v3.50 - AND IT SPLITS WHERE IT IS ALREADY BROKEN.
      //
      // On the lattice a house whose lands have been cut in two by a rival IS
      // two houses, whatever the seal says. So if the holdings fall into more
      // than one contiguous lobe, the cadet branch takes the FAR lobe and the
      // partition is the one the map already made. Only when the ground is
      // whole does it fall back to slicing off a corner.
      let parcels = null;
      if (this.map) {
        // v5.42 - THE CHEAP QUESTION IN FRONT OF THE DEAR ONE.
        //
        // Splitting needs the CONTENTS of the far lobe, but it only ever needs
        // them when there is more than one lobe - which is the rare case. The
        // count is a bitset walk in Zig with no allocation; the contents are a
        // JS walk that builds a Set per call. Asking the count first means the
        // walk runs on the turns it matters and not on the other ninety.
        if (lobeCount(this.map, lord.holdings, lord.id || lord.name) > 1) {
          const lobes = lobesOf(this.map, lord.holdings);
          if (lobes.length > 1) parcels = lobes[lobes.length - 1];
        }
      }
      if (!parcels) parcels = Array.from(lord.holdings).slice(0, give);
      const order = 1 + Math.floor(this.rng() * 5);
      let arms = lord.arms;
      try { arms = cadetArms(lord.arms, order, this.rng) || lord.arms; } catch (_) {
        /* a coat that will not difference is still a coat */
      }
      const cadet = {
        // v3.34 - A UNIQUE ID, NOT A TURN STAMP.
        //
        // This was `${lord.id}-cadet${this.turn}`, and two branches filed from
        // the same house on the same turn therefore got the SAME id. It
        // happened in 6 of 60 sampled worlds. Two lords sharing an id makes
        // `claimed` ambiguous, makes a save ambiguous, and made the save
        // harness intermittently report a parcel appearing from nowhere - a
        // flake that looked like a serialization bug and was not one.
        id: `${lord.id}-c${++this._cadetSeq}`,
        faction: lord.faction,
        name: cadetName(lord.name),   // V1154_CADET_NAMES — the generation counted, the founding name kept
        arms,
        cadetOf: lord.id,
        agenda: this._agendaFor(lord.faction) || lord.agenda,
        power: Math.max(6, Math.floor(lord.power / 3)),
        research: 0,
        holdings: new Set(parcels),
        favour: 0,
        lastAct: 'has been given a third and a difference.',
      };
      for (const p of parcels) {
        lord.holdings.delete(p);
        this.claimed.set(p, cadet.id);
      }
      lord.power = Math.max(0, lord.power - cadet.power);
      lord.lastAct = 'has settled a cadet branch.';
      this.lords.push(cadet);
      this.indexLords();
      this._note(`${lord.name} breaks: a cadet branch is filed, and differenced.`);
    }
    return this;
  }




  /** Hand a bloated house's excess parcels to the weakest houses standing. */
  escheat(lord) {
    const allowed = this.holdingAllowance();
    const excess = lord.holdings.size - allowed;
    if (excess <= 0) return false;
    // V1153_ESCHEAT_ZERO_SUM — only a house that stays within the allowance after receiving may take the surplus
    const takers = this.lords
      .filter((l) => l !== lord && !l.isPlayer && l.holdings.size < allowed)
      .sort((a, b) => a.holdings.size - b.holdings.size);
    if (!takers.length) return false;
    const parcels = Array.from(lord.holdings).slice(0, excess);
    let i = 0;
    for (const parcel of parcels) {
      // Surplus is re-filed to a house that can actually reach it. A chancery
      // does not grant a man land on the other side of the world.
      let taker = null;
      if (this.map) {
        taker = takers.find((l) => bordersAny(this.map, parcel, l.holdings)) || null;
        if (!taker) continue;
      }
      if (!taker) taker = takers[i % takers.length];
      i += 1;
      if (taker.holdings.size >= allowed) continue;   // V1153_ESCHEAT_ZERO_SUM — it has taken its fill this turn
      lord.holdings.delete(parcel);
      taker.holdings.add(parcel);
      this.claimed.set(parcel, taker.id);
      taker.power += 2;
      lord.power = Math.max(0, (lord.power | 0) - 2);   // V1153_ESCHEAT_ZERO_SUM — the re-filing is paid by the house that could not hold it
    }
    lord.lastAct = 'has had the surplus escheated.';
    this._note(`${lord.name} cannot hold it all. The Surveyor re-files the surplus.`);
    return true;
  }

  /**
   * THE OTHERS COMBINE. A house that grows past what the age can countenance
   * finds every hall it ever slighted suddenly agreeing about something.
   *
   * Not a punishment dressed as a rule: it is the reason a young world stays a
   * scatter of barons no matter how well any one of them plays. The parcels
   * taken off the over-mighty house go to whoever helped, which is how the
   * board redistributes without anyone needing to have planned it.
   */
  coalitionAgainst(l) {
    const others = this.lords.filter((o) => o !== l && !o.isPlayer);
    if (others.length < 2) return false;
    const bite = 8 + Math.floor(this.rng() * 10);
    l.power = Math.max(0, l.power - bite);
    const shed = Math.max(1, Math.floor(l.holdings.size / 3));
    const parcels = Array.from(l.holdings).slice(0, shed);
    for (const parcel of parcels) {
      // Whoever is standing next to it gets it. A coalition redistributes
      // along the border, which is the only place a coalition can reach.
      let taker = null;
      if (this.map) {
        taker = others.find((o) => bordersAny(this.map, parcel, o.holdings)) || null;
      }
      if (!taker) taker = others[Math.floor(this.rng() * others.length)];
      if (!taker) break;
      l.holdings.delete(parcel);
      taker.holdings.add(parcel);
      this.claimed.set(parcel, taker.id);
      taker.power += 2;
    }
    l.lastAct = 'has become everybody else concern at once.';
    this._note(`${l.name} has grown past what the age will carry. The halls combine.`);
    return true;
  }

  /**
   * How many planes one seal may hold together at the current age.
   *
   * Read straight off the peerage ceiling: whatever the tallest permitted rank
   * is, its `holdings` threshold is what a single house can keep under one
   * writ. 99 in the table means "no stated limit", which at the top of the
   * ladder is the correct reading - an Emperor holds what he can reach.
   */
  holdingAllowance() {
    const lid = ceilingFor(this.era | 0);
    let allowed = 1;
    for (const d of PEERS) {
      if ((d.weight | 0) > lid) continue;
      const h = d.holdings | 0;
      // 99 is the table's sentinel for "an extra rung, reached by power or by
      // parcels rather than by a holdings count" - it is NOT a threshold of
      // ninety-nine planes. Reading it as one made every age from the first
      // upward allow nine holdings, which flattened the whole ladder: era 0
      // and era 5 behaved identically and the young world consolidated just
      // as hard as the old one.
      if (h > 0 && h < 90) allowed = Math.max(allowed, h);
    }
    return allowed;
  }

  /** The weakest house this one could plausibly take something off.
   *  v10.83 — a season yields on a lighter gate. Omit ratio and war stays at 1.4. */
  weakestPrey(lord, ratio = 1.4) {
    // v3.50 - YOU CAN ONLY FIGHT WHO YOU CAN REACH.
    //
    // Before the lattice this scanned every house on the board, so two lords
    // at opposite ends of creation could be at war with nothing in between and
    // supremacy had no geography. Now the candidates are exactly the houses
    // holding something on YOUR frontier, which is what makes a border a
    // border: a house wedged between two strong rivals is genuinely stuck, and
    // a house with open ground on three sides is genuinely dangerous.
    // v5.42: same gate. A house massing on a border it does not have is
    // the bug the lattice was added to prevent, and the cheapest way to ask
    // is the one that does not build a Set to find out the answer is zero.
    if (this.map && frontierCount(this.map, lord.holdings, lord.id || lord.name) === 0) {
      return null;
    }
    const front = this.map ? new Set(frontierOf(this.map, lord.holdings)) : null;
    let best = null;
    for (const l of this.lords) {
      // v6.65 — AND THE PLAYER IS ON THE MAP. The board was written to treat
      // the player's house as sacred: `l.isPlayer` here meant no house ever
      // weighed the rider as prey, and "they can take what you hold" — the
      // seatPlayer contract — had no engine. The player now stands in the
      // same power gate as any house; the neglected-parcel safety net stays
      // in `contestPlayer`, which is the slower, gentler path.
      if (l === lord) continue;
      if (!l.holdings || !l.holdings.size) continue;
      if (!outweighs(lord.power, l.power, ratio)) continue;
      if (front) {
        // Do they actually hold anything I am standing next to?
        if (!this._holdsOnFront(l, front)) continue;
      }
      // Feud first: the grievance is the excuse, and the player can read it
      // off the shields before committing.
      const feud = this._kin(lord, l) === RELATION.FEUD;
      const score = (l.power | 0) - (feud ? 12 : 0);
      if (!best || score < best.score) best = { lord: l, score };
    }
    return best ? best.lord : null;
  }

  /** Take one plane off `prey`. The losing house may be ruined by it. */
  /**
   * WHAT THIS HOUSE CAN ACTUALLY PUT AT THAT PLACE.
   *
   * Not `power`. Power is the treasury and the standing; this is who rode.
   * A house is weaker far from its own captains, weaker still if one of them
   * has a grudge, and a great captain will not turn out for a small thing.
   */
  strengthAt(lord, at) {
    if (lord && lord.isPlayer) {
      let gBonus = 0;
      if (this.playerLord && this.playerLord.garrisons && this.playerLord.garrisons.get) {
        gBonus = (this.playerLord.garrisons.get(at) | 0);
      }
      return Math.round((lord.power | 0) * 0.4) + Math.max(4, gBonus);
    }
    ensureRivalGarrisons(lord);
    const posted = rivalMenAt(lord, at);
    if (!this.retinues || !lord.vassals || !lord.vassals.length) return (lord.power | 0) + posted;
    const m = muster(this.map, lord, at, { small: (lord.holdings.size | 0) > 3 });
    lord._lastMuster = m;
    // v5.51 - AND THE MARSHAL CALLS THE ROLL.
    //
    // JavaScript did the arithmetic, which it was always going to keep; Go is
    // asked for the half it is actually built for. See `marshalMuster` — this
    // is what stands where the dead `musterLances` bridge used to.
    if ((m.missing || []).length || (m.came | 0) > 0) {
      lord.musterLine = marshalMuster(
        (this.turn | 0) * 2654435761, m.lances | 0, m.onPaper | 0,
        (m.missing || []).length, commonestAbsence(m.missing));
    }
    // v3.70 - AND WHERE THE HEAD OF THE HOUSE IS STANDING.
    //
    // A roaming lord has their best men WITH them rather than at their posts,
    // so the house fields less at home. That is the cost of walkabout, and it
    // is the opening a player gets: catch a house while its lord is out.
    const f = musterFactor(lord.disposition);
    // The treasury still counts - it pays for the men - but who came decides.
    return Math.round((lord.power | 0) * 0.4) + Math.round(m.lances * 3 * f) + posted;
  }

  seize(lord, prey) {
    // The ground that changes hands is ground on the FRONT, not whichever
    // parcel happened to be first in the set. A war eats inward.
    let lost = null;
    let lostRegion = null;
    if (this.map) {
      const front = new Set(frontierOf(this.map, lord.holdings));
      if (prey.isPlayer) {
        // v6.65 — THE PLAYER'S GROUND IS ON THE FRONT. The player holds
        // PLANES; the front is REGIONS. A lord whose frontier reaches the
        // plane can come for the parcel on it — and takes the REGION, which
        // is the only vocabulary that keeps the lattice consistent.
        for (const h of prey.holdings) {
          for (const r of front) {
            const rr = regionAt(this.map, r);
            if (rr && (rr.plane === h || rr.beneath === h || rr.realm === h)) { lost = h; lostRegion = r; break; }
          }
          if (lost) break;
        }
      } else {
        for (const h of prey.holdings) if (front.has(h)) { lost = h; break; }
      }
    }
    if (lost == null) {
      // Nothing of theirs is on my border. On the lattice that means this is
      // not a war I can fight, and taking anything would be a teleport.
      // Counted rather than silently allowed, so the harness can prove it.
      if (this.map) { this._offFront = (this._offFront | 0) + 1; return false; }
      lost = Array.from(prey.holdings)[0];
    }
    if (lost == null) return false;
    // v3.54 - AND THE MUSTER DECIDES IT. A house with more land and fewer men
    // who will ride for it loses to a smaller house that turns out in full.
    if (this.retinues) {
      const at = lostRegion || lost;
      const mine = this.strengthAt(lord, at);
      const theirs = this.strengthAt(prey, at);
      if (mine <= theirs) {
        const m = lord._lastMuster;
        if (m && m.missing.length) {
          const who = m.missing[0];
          lord.lastAct = `called the levy and ${who.v.name} ${who.why}.`;
          this._note(`${lord.name} calls the levy. ${who.v.name} ${who.why}.`);
          // And the marshal's own line, when the wasm has one — a wider
          // vocabulary than the twin's, which is the whole point of Go
          // keeping the sentences.
          if (lord.musterLine) this._note(lord.musterLine);
        } else {
          lord.lastAct = 'could not carry the field.';
        }
        return false;
      }
    }
    const law = this._customs(lord, prey);   // V1145_CULTURE — a war fought is a war declared, or a breach
    // v5.49 - AND IT IS FOUGHT, not compared.
    //
    // `odin/battle.odin` has been in the bundle since v2.x and could not even
    // instantiate until v5.48. A war between two houses was `power` against
    // `power`: whoever had more won, and every army was interchangeable.
    //
    // An army has a SHAPE now, and the shape decides what a total cannot —
    // above all whether the victor can KEEP what it took. A field won entirely
    // by flyers and siege engines is a field ridden away from, and the parcel
    // does not change hands. `cadastre.js` has taken a `took` flag since v5.42
    // and nothing had ever supplied it.
    // v6.43 — THE TIDES. When the ground being fought over is a seaboard,
    // the war goes to sea: same shapes, naval vocabulary, galleys for wings.
    const atRegion = this.map ? regionAt(this.map, lostRegion || lost) : null;
    const naval = !!(atRegion && atRegion.seaboard);
    // v8.30 — the wings fight at each house's supply × morale (sinews.js)
    // v9.50 — PROOF IN THE FIELD. Each house's forged and learned proof that
    // answers the arcana of the ground its foe holds is an edge on every
    // wing (proof.js proofEdge) — the same function for both sides, the
    // player's house included. `lord.advanced` (game.js, each season) is
    // towncraft's earned troops, now in the battle that DECIDES, not only
    // in the field painted afterwards.
    const edgeMine = proofEdge(this.proofOfHouse(lord), this.houseArcana(prey));
    const edgeTheirs = proofEdge(this.proofOfHouse(prey), this.houseArcana(lord));
    const withEdge = (army, e) => (e > 0 ? army.map((w) => Object.assign({}, w, { strength: edgeStrength(w.strength, e) })) : army);
    // v9.62 — and a finished wonder's sinews/mounts (game.js stamps wonderEdge each season)
    // v10.40 — and artisan workshops pipelining arms to the field (artisanEdge)
    const mineArmy = withEdge(armyOf(lord, Object.assign({ arcana: 0, naval, scale: wingScale(lord) }, this.levyOpts(lord, null))), edgeMine + (lord.wonderEdge | 0) + (lord.artisanEdge | 0));
    const theirArmy = withEdge(armyOf(prey, Object.assign({ arcana: 0, defending: true, naval, scale: wingScale(prey) }, this.levyOpts(prey, lostRegion || lost))), edgeTheirs + (prey.wonderEdge | 0) + (prey.artisanEdge | 0));
    const res = fight(mineArmy, theirArmy, {
      attackerHouse: 0, defenderHouse: 1,
      seed: (this.rng() * 0xffffffff) >>> 0,
      moraleA: moraleOf(lord), moraleD: moraleOf(prey),   // v9.20 — WP6: into the battle itself
      tacticsA: lord.tactics | 0, tacticsB: prey.tactics | 0,
    });
    lord.tactics = TACTICS.learnTactics(lord.tactics, res.outcome === 1, 1, lord.isPlayer ? null : TACTICS.aptitudeOf(lord.id, lord.agenda && lord.agenda.id));
    prey.tactics = TACTICS.learnTactics(prey.tactics, res.outcome === 2, 1, prey.isPlayer ? null : TACTICS.aptitudeOf(prey.id, prey.agenda && prey.agenda.id));
    this.lastBattle = { res, lord, prey, at: lost, moraleA: moraleOf(lord), moraleD: moraleOf(prey) };
    if (!this.battlesThisStep) this.battlesThisStep = [];
    this.battlesThisStep.push({
      attacker: lord,
      defender: prey,
      outcome: res.outcome,
      took: res.took,
      ground: lost,
      groundRegion: lostRegion,
      naval,
      res,
    });
    afterField(lord, res.outcome === 1);
    afterField(prey, res.outcome === 2 || res.outcome === 3);
    // v9.50 — A HOUSE THAT LOSES LEARNS: from the sixth season it may set its
    // smiths to the arcana of the ground that beat it. Its own seeded draw,
    // so the board's rng (and every seeded harness) is untouched.
    {
      const loser = res.outcome === 1 ? prey : res.outcome === 2 ? lord : null;
      const winner = loser === prey ? lord : loser === lord ? prey : null;
      if (loser && winner) {
        const before = (loser.proofLearned || []).length;
        loser.proofLearned = learnProof(loser.proofLearned, this.seasonNo | 0, this.houseArcana(winner)[0],
          seededRng(hashKey(`learn:${loser.id}:${winner.id}:${this.seasonNo | 0}:${this.turn | 0}`)));
        if (loser.proofLearned.length > before) {
          this._note(`${loser.name} sets its smiths to ${loser.proofLearned[loser.proofLearned.length - 1]}-proof steel.`);
        }
      }
    }
    if (naval) {
      // v6.44 — WHAT THE WATER MEANS HERE. A sea-war over a region of the
      // Ember Wastes is fought in cinder-barges, over the Rime Expanse in
      // ice-boats, in the Umbral Reach in shadow-hulls. The plane beneath
      // the seaboard decides the fleet.
      const HULL_WORD = {
        verdure: 'weed-hulled galleys', ember: 'cinder-barges', rime: 'ice-boats',
        umbra: 'shadow-hulls', aether: 'fold-barges',
      };
      const _beneathPlane = (PLANES || []).find((p) =>
        p.id === (atRegion && atRegion.beneath));
      const _fleet = HULL_WORD[(_beneathPlane && _beneathPlane.arcana)] || 'galleys';
      this._note(`The war is fought over ${nameOf(this.map, lost, PLANES)} — `
        + `${_fleet}, oars, and the sea between the two houses.`);
    }
    for (const line of battleLines(res, lord.name, prey.name, { naval })) this._note(line);

    if (res.outcome === 2 || res.outcome === 3) {
      // Held, or both ruined. The ground does not move, and both sides paid.
      lord.power = Math.max(1, (lord.power | 0) - 10);
      prey.power = Math.max(1, (prey.power | 0) - (res.outcome === 3 ? 10 : 4));
      lord.lastAct = res.outcome === 3
        ? `ruined itself against ${prey.name}.`
        : `could not carry the field against ${prey.name}.`;
      return false;
    }
    if (!res.took) {
      // Carried the field and cannot hold it. The most interesting outcome in
      // the model, and it is entirely a consequence of what they brought.
      lord.power = Math.max(1, (lord.power | 0) - 4);
      prey.power = Math.max(1, (prey.power | 0) - 12);
      lord.lastAct = `broke ${prey.name} in the field and took no ground.`;
      this._note(`${lord.name} fielded ${armyLine(mineArmy)}.`);
      return false;
    }

    prey.holdings.delete(lost);
    if (prey.isPlayer && lostRegion) {
      // The victor takes the REGION (its own vocabulary); the player's
      // cadastre loses the whole plane parcel, recorded for the season
      // boundary to surface.
      lord.holdings.add(lostRegion);
      this.claimed.set(lostRegion, lord.id);
      this._playerTaken = { planeId: lost, taker: lord };
    } else {
      lord.holdings.add(lost);
      this.claimed.set(lost, lord.id);
    }
    lord.power -= 8;
    prey.power = Math.max(0, prey.power - 6);
    this._witnessTransfer(prey, lord, lostRegion || lost, CULTURE.howOfWar(law));   // V1145_CULTURE
    // v11.05 — EDGE PIECES fall with the ground: one piece the loser carries
    // passes to the taker, the player's house included (edgepieces.js). The
    // game says it aloud from this note.
    const edgePiece = passOnePiece(prey, lord);
    if (edgePiece) (this._edgeSpoils = this._edgeSpoils || []).push({ from: prey.name, to: lord.name, toPlayer: !!lord.isPlayer, fromPlayer: !!prey.isPlayer, piece: edgePiece });
    const planeName = (PLANES.find((pl) => pl.id === lost) || {}).name || lost;
    lord.lastAct = `has taken ${planeName} off ${prey.name}.`;
    prey.lastAct = `has lost ${planeName}.`;
    this._note(`${lord.name} takes ${planeName} from ${prey.name}.`);
    if (!prey.holdings.size) {
      this._note(`${prey.name} holds nothing at all now.`);
    }
    return true;
  }

  /**
   * Revenue per holding — what the houses are actually fighting over.
   * A small rich house is a better target than a large poor one, which is why
   * the wars in a late era go where they go.
   */
  revenueOf(lord) {
    if (!lord) return 0;
    const n = lord.holdings ? lord.holdings.size : 0;
    if (!n) return 0;
    return Math.round((lord.power * 10) / n) / 10;
  }

  /**
   * WHICH HOUSES ARE OUT ON THE ROAD, and could be ridden into.
   *
   * A roaming lord is the only kind a cavalier can reach without first taking
   * their town, so this is the list the plane builder draws from. They are
   * placed in their OWN territory, because a lord on walkabout is inspecting
   * what they hold, not wandering at random.
   */
  roamers() {
    return this.lords.filter((l) => !l.isPlayer
      && l.disposition === DISPOSITION.roaming
      && l.holdings && l.holdings.size);
  }

  /** The fallen who will take wages, richest history first. */
  retainable() {
    return (this.fallen || []).filter((f) => f.mayRetain);
  }

  _note(text) {
    this.log.push({ turn: this.turn, text });
    if (this.log.length > 60) this.log.shift();
  }

  // =========================================================================
  // INFLUENCE — the only bridge between the two games.
  //
  // Everything the rider finishes moves the board. The lord whose writ ran on
  // the plane gains; their nearest rival loses. Doing your job in somebody's
  // territory is a political act whether or not you meant it that way.
  // =========================================================================
  influence(kind, planeId, magnitude = 1) {
    // Once seated, work you do on YOUR ground accrues to you. Work on a
    // rival's plane still moves them — you are still a cavalier there —
    // unless you are housed, at which point every clear is a claim.
    let lord = this.lordFor(planeId) || this.leader();
    if (this.playerLord) {
      const mine = this.playerLord.holdings && this.playerLord.holdings.has(planeId);
      const housed = this.playerLord.holdings && this.playerLord.holdings.size >= 2;
      if (mine || housed) lord = this.playerLord;
    }
    if (!lord) return null;

    // V1173_DEED_SCALE — x0.4 on today's board (Douglas: "Rescale to today's board"); favour unchanged
    const TABLE = {
      clear:     { power: 1,  favour: 2,  text: 'cleared' },
      warden:    { power: 3,  favour: 5,  text: 'felled the warden of' },
      stanchion: { power: 5,  favour: 7,  text: 'loosened the stanchion of' },
      secret:    { power: 1,  favour: 1,  text: 'opened something hidden in' },
      seal:      { power: 12, favour: 20, text: 'struck the Ninth from' },
      march:     { power: 1,  favour: 1,  text: 'rode the March beside' },
      jest:      { power: 2,  favour: 3,  text: 'filed the joke on' },
    };
    const eff = { ...(TABLE[kind] || TABLE.clear) };
    const tags = chargeTags(lord.faction && lord.faction.arms);
    if (tags.indexOf('horse') >= 0 && (kind === 'clear' || kind === 'march')) eff.favour += 2;
    if (tags.indexOf('seal') >= 0 && (kind === 'stanchion' || kind === 'warden')) eff.favour += 3;
    if (tags.indexOf('bureau') >= 0 && (kind === 'jest' || kind === 'secret')) eff.favour += 2;
    if (tags.indexOf('war') >= 0 && kind === 'warden') eff.favour += 2;
    const gain = Math.round(eff.power * magnitude);

    lord.power += gain;
    lord.favour += eff.favour;

    // v6.41 — THE PLAYER'S COAT CAN RISE. A high deed in a great house's
    // ground is the kind of thing the Seat notices, and the player's house is
    // a lord on the board like any other: the augmentation lands on the same
    // arms the Honour page draws. One grant per coat — the Seat does not
    // notice twice.
    if (lord === this.playerLord && (kind === 'seal' || kind === 'stanchion')
        && this.era >= 3 && lord.arms && !lord.arms.augmentation && this.rng() < 0.5) {
      const kinds = augmentationKindsFor(this.era);
      if (kinds.length) {
        const kindId = kinds[Math.floor(this.rng() * kinds.length)].id;
        const aug = augmentArms(lord.arms, kindId, SEAT, this.rng, this.era);
        if (aug && aug !== lord.arms) {
          lord.arms = aug;
          this._note(`${lord.name} bears an augmentation of the Seat: ${aug.blazon}.`);
        }
      }
    }

    // the nearest rival by power loses ground — a gift to one is a loss to one
    const rival = this.lords
      .filter((l) => l !== lord)
      .sort((a, b) => Math.abs(b.power - lord.power) - Math.abs(a.power - lord.power))
      .pop();
    // v5.15 — AND HOW HARD A DEED AT THIS DEPTH LANDS ON THE BOARD.
    //
    // `influence_shock` is the C++ board's own reading of that: a deed on the
    // eighth plane moves the Great Game further than the same deed on the
    // first, because the ground is worth more and everybody is watching. It
    // was shipped and never consulted, so a clear on the ninth plane shifted
    // the board exactly as much as a clear on the first — which is why the
    // late game has always felt like it stopped responding.
    const depth = (PLANES.findIndex((p) => p.id === planeId) + 1) || 1;
    const shock = PG.influenceShock(depth);
    const bite = (shock != null && shock > 0) ? Math.min(1.0, shock / 100) : 0.6;
    if (rival) rival.power = Math.max(0, rival.power - Math.round(gain * bite));

    const plane = PLANES.find((p) => p.id === planeId);
    const note = `You ${eff.text} ${plane ? plane.name : 'a plane'}. `
               + `${lord.name} gains ${gain}${rival ? `; ${rival.name} loses ground` : ''}.`;
    this._note(note);
    return { lord, rival, gain, note };
  }

  /** A readable board state, for the attract page and the death screen. */
  /**
   * WHICH SIDE IS ANSWERING, and about how much ground.
   *
   * Surfaced on the graft page. A graft nobody can see the effect of is a
   * graft nobody will notice has stopped working.
   */
  latticeReport() {
    const line = latticeLine(this.map);
    return this.latticeIslands
      ? `${line} — AND THE WORLD IS IN MORE THAN ONE PIECE`
      : line;
  }

  /**
   * v6.43 — A HOUSE'S FLEET. The player's is what they BUILT (the
   * Tidewrights); an AI house's is what it HOLDS — two galleys per seaboard
   * region it keeps, because a seaboard is a shore and a shore builds hulls.
   */
  fleetOf(lord) {
    if (!lord) return 0;
    if (lord.isPlayer) return lord.galleys | 0;
    if (!this.map || !lord.holdings) return 0;
    let n = 0;
    for (const h of lord.holdings) {
      const r = regionAt(this.map, h);
      if (r && r.seaboard) n += 2;
    }
    return n;
  }

  standings() {
    return this.lords.slice().sort((a, b) => b.power - a.power).map((l) => ({
      id: l.id,
      name: l.name,
      arms: l.arms,
      power: l.power,
      rank: (rankOfLord(l, this.era) && rankOfLord(l, this.era).name) || rankOf(l.power),
      peer: rankOfLord(l, this.era),
      agenda: l.agenda,
      holdings: l.holdings.size,
      research: l.research,
      favour: l.favour,
      lastAct: l.lastAct,
      disposition: l.disposition || DISPOSITION.progressing,
      dispositionLine: DISPOSITION_LINE[l.disposition] || DISPOSITION_LINE.progressing,
      atRegion: l.atRegion || null,
      isVictor: this.victor === l,
      tactics: TACTICS.clampTactics(l.tactics || 45),
      tacticsBand: TACTICS.tacticsBand(l.tactics || 45).label,
      // v6.43 — the galleys, read the same way the board reads power.
      galleys: this.fleetOf(l),
    }));
  }

  /**
   * Who owes you, and who does not.
   *
   * v6.65 — A PROMISE OUTWEIGHS FAVOUR. "Ask them to speak for a parcel" set
   * a log line and nothing else — the first parcel still went to whoever
   * happened to hold the most favour, so the loudest route to a sitting was
   * a line of dialogue. A lord who has publicly agreed to speak for you IS
   * your patron until the Surveyor enters the parcel; favour is only the
   * fallback for lords who promised nothing.
   */
  patron() {
    const spoken = this.lords.find((l) => l && l.speaksFor);
    if (spoken) return spoken;
    const best = this.lords.slice().sort((a, b) => b.favour - a.favour)[0];
    return best && best.favour > 0 ? best : null;
  }

  /**
   * Does this house hold ground on a given frontier?
   *
   * v6.65 — TWO VOCABULARIES, ONE FRONTIER. The lords hold REGIONS on the
   * lattice; the player's cadastre holds PLANES. `frontierOf` answers in
   * regions, so a front never "touched" a player parcel and the board could
   * never come for the player's ground. A plane id matches when a region on
   * the front stands ON that plane (`beneath`) or IS that plane (`realm`).
   */
  _holdsOnFront(l, front) {
    for (const h of l.holdings || []) {
      if (front.has(h)) return true;
      if (this.map) {
        for (const r of front) {
          const rr = regionAt(this.map, r);
          // A region names its plane `plane` (in-plane lattice), `beneath`
          // (reach ground over a plane) or `realm` (the plane itself).
          if (rr && (rr.plane === h || rr.beneath === h || rr.realm === h)) return true;
        }
      }
    }
    return false;
  }

  /**
   * v6.65 — THE FIELD IS THE TITHE. Beating a house in the Lists (its
   * champion, or a rider of its house met on the road) is a conquest: the
   * loser yields one holding to the winner. The player's cadastre holds
   * PLANES, so a region taken is mapped to the plane it stands on and the
   * player's board footprint grows by a plane; an AI winner keeps the
   * ground as-is. Returns { holding, planeId, planeName, depth }, or null.
   */
  conquestParcel(winner, loser) {
    if (!winner || !loser || loser === winner || loser.isPlayer) return null;
    if (!loser.holdings || !loser.holdings.size) return null;
    let hold = null;
    if (this.map) {
      const front = new Set(frontierOf(this.map, winner.holdings));
      for (const h of loser.holdings) if (front.has(h)) { hold = h; break; }
    }
    if (hold == null) hold = Array.from(loser.holdings)[0];
    loser.holdings.delete(hold);
    const isPlayer = !!winner.isPlayer;
    let planeId = hold;
    if (isPlayer && this.map) {
      const r = regionAt(this.map, hold);
      planeId = (r && (r.plane || r.beneath || r.realm)) || hold;
      if (r) this.claimed.delete(hold);
      winner.holdings.add(planeId);
      this.claimed.set(planeId, winner.id);
    } else {
      winner.holdings.add(hold);
      this.claimed.set(hold, winner.id);
    }
    winner.power = (winner.power | 0) + 8;
    loser.power = Math.max(0, (loser.power | 0) - 10);
    const plane = PLANES.find((pl) => pl.id === planeId);
    const planeName = (plane && plane.name)
      || (this.map ? nameOf(this.map, hold, PLANES) : planeId);
    winner.lastAct = `has taken ${planeName} off ${loser.name}.`;
    loser.lastAct = `has lost ${planeName}.`;
    this._note(`${winner.name} takes ${planeName} off ${loser.name}.`);
    if (!loser.holdings.size) this._note(`${loser.name} holds nothing at all now.`);
    return {
      holding: hold, planeId, planeName,
      depth: plane ? PLANES.indexOf(plane) : 0,
    };
  }

  /**
   * The game's season boundary asks: has the board taken one of the
   * player's parcels since it last looked? One per boundary, so the loss
   * lands where the player can read it.
   */
  drainPlayerTaken() {
    const t = this._playerTaken || null;
    this._playerTaken = null;
    return t;
  }

  /**
   * v6.65 — WHO IS COMING FOR YOU. The houses that outweigh `house` and hold
   * ground on the frontier of its holdings — the same two gates `weakestPrey`
   * reads, from the other end. The estate page prints this so the downward
   * half of the ladder is legible before it lands, and the board clock
   * sounds the horn the first time a house appears on it.
   */
  threatsOf(house) {
    if (!house || !house.holdings || !house.holdings.size || !this.map) return [];
    // v6.66 — THE THREAT IS THEIR FRONT, NOT OURS. A house is a threat when
    // ITS frontier reaches what we hold. The lords' holdings are regions and
    // the player's are planes, so each lord's own front is built and tested
    // against the house through `_holdsOnFront`, which speaks both: a region
    // on the front matches a plane by `plane`/`beneath`/`realm`. Building a
    // front from the PLAYER's plane ids instead would be empty, and a front
    // from every region on the player's planes would swallow the threat's
    // own ground — both wrong, both silent horns.
    const out = [];
    for (const l of this.lords) {
      if (l === house || l.isPlayer) continue;
      if (!l.holdings || !l.holdings.size) continue;
      if ((l.power | 0) <= (house.power | 0) * 1.4) continue;
      const front = new Set(frontierOf(this.map, l.holdings));
      if (!this._holdsOnFront(house, front)) continue;
      out.push({
        id: l.id,
        name: l.name,
        power: l.power | 0,
        holdings: l.holdings.size,
        agenda: l.agenda ? l.agenda.id : 'keep',
        pact: !!l.pact,
        beaten: !!l.beaten,
      });
    }
    return out.sort((a, b) => b.power - a.power).slice(0, 5);
  }
}

// ---------------------------------------------------------------------------
// THE AGENDA REGISTRY (v2.05) — a ~5% widening, no more.
//
// The lords always had war-aims; the game had never said what an aim IS. It is
// a POST, held by one house at a time, and the Guild recognises five. A lord
// does not choose an agenda so much as inherit the office and its expectations
// — which is why they behave so predictably and resent being told so.
//
// The Go engine (go/greatgame.go) implements one TYPE per agenda for exactly
// this reason: an aim is a named office with duties, not a mood. Adding a
// sixth office means adding a type, and the compiler then lists what that
// office still owes. The fiction and the dispatch table agree.
// ---------------------------------------------------------------------------

export const AGENDA_OFFICES = {
  Expansionist: { office: 'Warden of the Unclaimed',
    duty: 'Takes ground nobody was using, and files that nobody was using it.' },
  Raider: { office: 'Master of the Long Ride',
    duty: 'Would rather take yours than find its own. Considers this thrift.' },
  Courtier: { office: 'Speaker at the Seat',
    duty: 'Plays the room. Power follows favour, eventually and expensively.' },
  Fortifier: { office: 'Keeper of the Deep Hold',
    duty: 'Holds what it has, deeper every season. Has never once expanded.' },
  Sealkeeper: { office: 'Attendant of the Ninth',
    duty: 'Attends the Seal. Maintains this is a full-time post. It is not.' },
};

/** v10.83 — a season yields on a lighter gate. War's 1.4 is the default. */
export function outweighs(mine, theirs, ratio = 1.4) {
  const gate = (ratio == null || !Number.isFinite(+ratio)) ? 1.4 : +ratio;
  return (mine | 0) > (theirs | 0) * gate;
}

/** V1163_PARCEL_PRESS — rung 0 is the old parcel rule: 0.35, and only strength 3. */
export function pressChance(rung) {
  return Math.min(0.55, 0.35 + 0.04 * Math.max(0, rung | 0));
}
export function preyStrength(rung) {
  return 3 + Math.floor(Math.max(0, rung | 0) / 2);
}
/** Rung 0 is the old 0.45 chance a rival host is sent. */
export function hostSpawnChance(rung) {
  return Math.min(0.65, 0.45 + 0.04 * Math.max(0, rung | 0));
}
/** Of those hosts, how often one makes for a walled town of yours. */
export function townAimChance(rung) {
  return Math.min(0.55, 0.20 + 0.06 * Math.max(0, rung | 0));
}
/** One answered plea in eight arrives a little outside the gate. */
export function pleaIsLate(roll) {
  return ((roll | 0) >>> 0) % 8 === 0;
}

export function selfCheck() {
  const problems = [];
  if (pressChance(0) !== 0.35 || preyStrength(0) !== 3) problems.push('a rider is not on the old parcel rule');
  if (!(pressChance(5) > pressChance(0) && pressChance(5) <= 0.55)) problems.push('rank does not raise the parcel press');
  if (preyStrength(5) !== 5) problems.push('rank does not widen a neglected parcel');
  if (hostSpawnChance(0) !== 0.45 || !(hostSpawnChance(5) > hostSpawnChance(0))) problems.push('rank does not send more hosts');
  if (townAimChance(0) !== 0.20 || !(townAimChance(5) > townAimChance(0) && townAimChance(5) <= 0.55)) problems.push('a host does not turn toward a town more often with rank');
  if (!pleaIsLate(0) || !pleaIsLate(8) || pleaIsLate(1)) problems.push('the late arrival is not one in eight');
  if (!outweighs(15, 10)) problems.push('fifteen against ten is not a war');
  if (outweighs(14, 10)) problems.push('fourteen against ten cleared a war gate');
  if (!outweighs(11, 10, 1)) problems.push('a strictly stronger house did not yield');
  if (outweighs(10, 10, 1)) problems.push('an equal house yielded');
  if (outweighs(15, 10) !== outweighs(15, 10, 1.4)) problems.push('the default gate is not the war gate');
  if (!outweighs(15, 10, null) || outweighs(14, 10, null)) problems.push('a missing gate did not fall back to war');
  return problems;
}
