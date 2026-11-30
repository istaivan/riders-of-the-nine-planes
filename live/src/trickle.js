// ============================================================================
// THE TRICKLE — a second way to turn loot into power, and it is not the shop.
//
// v4.77. Until now every item you did not wear had exactly one fate: carry it
// to a town and sell it. That is one economy with one verb, and it means the
// correct play with a fourth helmet is always the same play.
//
// So: GIVE IT TO YOUR PEOPLE. `(G)` already hands an item to a retainer. What
// was missing is what happens next.
//
// ── A RETAINER HAS MORE THAN THEY WEAR ────────────────────────────────────
// The rule that makes this work is that they take things they CANNOT USE.
// A footman accepts a fourth helmet, a wand he cannot read, barding for a
// horse he does not have. He is not being polite — he is being given capital.
// What he wears is WORN; everything else is SURPLUS, and surplus is the
// beginning of a purse.
//
//   worn      the best thing he can actually use in each slot he knows
//   surplus   duplicates, unknown slots, tack for a horse he has not got
//
// ── AND SURPLUS BUYS PEOPLE ───────────────────────────────────────────────
// He does not sell it at a shop. He trades it among his own — worse rates, no
// travel, no questions — and the coin never reaches your purse, which is the
// entire trade this system offers:
//
//   THE SHOP  full price, into YOUR hand, spent on YOUR kit. Immediate.
//   THE TRICKLE  six-tenths of it, into HIS hand, spent on PEOPLE. Compounds.
//
// A retinue that recruits is a retinue that grows squads, and squads are what
// a rank is made of. The cavalier who sells everything is richer and smaller.
//
// ── UNDER THE HOOD, ON PURPOSE ────────────────────────────────────────────
// There is no recruiting dialogue and there never will be. Nobody wants to
// approve a spearman. It happens on the planes as you descend, and the way you
// find out is that the party pane says your Master-Sergeant has five men this
// week and had three last week. The interface for this feature is a NUMBER
// GOING UP, and that is the whole design.
// ============================================================================

import { SLOTS, MOUNT_SLOTS, isMountSlotType } from './kit.js';
import { SQUAD_MAX, isOfficer, squadOf, squadCapOf } from './squads.js';

/**
 * WHAT EACH JOB ACTUALLY KNOWS HOW TO USE.
 *
 * Slot TYPES, matching `kit.js`. Anything outside a job's list is accepted and
 * becomes surplus — that is the point of the system, not an oversight.
 *
 * These are deliberately narrow. A retainer who could use everything would
 * generate no surplus and the whole pathway would close.
 */
export const PROFICIENCY = {
  Retainer:          ['head', 'body', 'wield', 'feet'],
  'Veteran Retainer': ['head', 'body', 'wield', 'feet', 'shield', 'arms'],
  Guard:             ['head', 'body', 'shield', 'arms', 'legs'],
  Bulwark:           ['head', 'body', 'shield', 'arms', 'legs', 'wield'],
  Healer:            ['body', 'hold', 'neck'],
  'White Mage':      ['body', 'hold', 'neck', 'finger'],
  Lancer:            ['wield', 'body', 'legs', 'feet'],
  Thief:             ['hands', 'cloak', 'wield', 'waist'],
  Magus:             ['hold', 'finger', 'neck', 'cloak'],
  Bard:              ['hold', 'cloak', 'neck'],
  Bureau:            ['hold', 'neck', 'light'],
  Scout:             ['feet', 'cloak', 'light', 'wield'],
  Smith:             ['hands', 'wield', 'shoes', 'chanfron'],
  Beastward:         ['hands', 'waist', 'wield'],
  Officer:           ['head', 'body', 'neck', 'cloak', 'wield'],
  Seeker:            ['light', 'cloak', 'hands', 'hold'],
  Loremaster:        ['hold', 'neck', 'light'],
};

/** Anything whose job is not in the table gets the plain soldier's list. */
export const DEFAULT_PROFICIENCY = ['head', 'body', 'wield'];

export function proficiencyOf(who) {
  if (!who) return [];
  return PROFICIENCY[who.job] || DEFAULT_PROFICIENCY;
}

/**
 * Can this retainer actually USE this?
 *
 * Barding and tack are a special case worth stating out loud: a retainer on
 * foot cannot use a chanfron, but a MOUNTED one can — which is the hinge the
 * mounted-follower path turns on. Give a footman a saddle and it is surplus;
 * give it to him after he has a horse and he wears it.
 */
export function canUse(who, item) {
  if (!who || !item || !item.slotType) return false;
  if (isMountSlotType(item.slotType)) return !!who.mount;
  // v6.38 — A LAUNCHER IS A WEAPON, AND A WEAPON IS ANY SOLDIER'S TRADE.
  // Launchers live in the `hold` slot, which most foot jobs are not
  // proficient in — so a retainer could be HANDED a war bow (v4.77 makes
  // anything a capital asset) but could never fasten it, and "archers" were
  // a line in the playbook with no way onto the board. The bow is a weapon;
  // the proficiency gate was for trinkets.
  if (item.launcher) return true;
  // v6.77 — NAMED ARMS TEACH THEIR OWN USE. A named blade or a named shirt
  // does not wait on the job list; the name is the instruction.
  if (item.unique || item.named || item.artifactId || item.relic) {
    if (item.slotType === 'wield' || item.slotType === 'hold' || item.slotType === 'shield'
        || item.slotType === 'body' || item.slotType === 'head' || item.slotType === 'arms'
        || item.slotType === 'legs' || item.slotType === 'hands' || item.slotType === 'feet') {
      return true;
    }
  }
  return proficiencyOf(who).indexOf(item.slotType) >= 0;
}

/**
 * Everything they hold that is NOT fastened on.
 *
 * Three stores, and they are three because the game already had two of them:
 *
 *   who.kit.pack   the follower pack that has existed since v2.39 — what a
 *                  man can physically carry, capped at FOLLOWER_PACK_MAX.
 *   who.baggage    v4.77. Overflow. Once a retainer's hands are full the rest
 *                  goes in the TRAIN, because "he is carrying all he can" was
 *                  a refusal in a system whose whole premise is that he takes
 *                  what he cannot use. A company has carts.
 *   who.held       the flat form, for tests and for anything constructed
 *                  outside the game.
 *
 * All three are optional. A retainer from an old save has none of them and
 * that is a complete, valid state.
 */
export function heldBy(who) {
  if (!who) return [];
  const pack = (who.kit && who.kit.pack) || [];
  return [].concat(pack, who.baggage || [], who.held || []);
}

/** Where a new surplus item goes: the pack while there is room, then the train. */
export function stowSurplus(who, item, packMax) {
  if (!who || !item) return null;
  const pack = (who.kit && who.kit.pack) || null;
  if (pack && pack.length < (packMax | 0)) { pack.push(item); return 'pack'; }
  (who.baggage || (who.baggage = [])).push(item);
  return 'baggage';
}

/** Remove specific items from wherever they are being kept. */
export function removeHeld(who, items) {
  if (!who || !items || !items.length) return;
  const gone = new Set(items);
  if (who.kit && who.kit.pack) who.kit.pack = who.kit.pack.filter((i) => !gone.has(i));
  if (who.baggage) who.baggage = who.baggage.filter((i) => !gone.has(i));
  if (who.held) who.held = who.held.filter((i) => !gone.has(i));
}

/**
 * Sort what a retainer holds into WORN and SURPLUS.
 *
 * One item per slot type they know — the best by worth — and everything else
 * is capital. Pure: it reads, it does not assign.
 */
export function sortKit(who) {
  const worn = {};
  const surplus = [];
  for (const item of heldBy(who)) {
    if (!item) continue;
    if (!canUse(who, item)) { surplus.push(item); continue; }
    const slot = item.slotType;
    const sitting = worn[slot];
    if (!sitting) { worn[slot] = item; continue; }
    // A second of the same slot: the better one is worn, the other is capital.
    if (worthOf(item) > worthOf(sitting)) {
      worn[slot] = item;
      surplus.push(sitting);
    } else {
      surplus.push(item);
    }
  }
  return { worn, surplus };
}

/**
 * What a thing is worth, in coin.
 *
 * Deliberately the same reading the shops use — bonuses plus a floor — so a
 * player who has learned what a helmet is worth at a stall is not learning a
 * second, secret price list. What differs is the RATE it changes hands at,
 * below, not the value of the object.
 */
export function worthOf(item) {
  if (!item) return 0;
  const b = item.bonuses || {};
  let n = 4;
  n += (b.hp | 0) * 2;
  n += (b.ac | 0) * 5;
  n += (b.dmg | 0) * 6;
  n += (b.mom | 0) * 5;
  n += (b.pow | 0) * 6;
  n += (b.look | 0) * 3;
  n += (b.light | 0) * 2;
  n += (b.graze | 0) * 4;
  if (item.use) n += 8;
  if (item.relic) n += 30;
  return n;
}

/**
 * Six-tenths, and the missing four-tenths is the whole point.
 *
 * He is not a merchant. He trades among people who have no money either, and
 * he takes what he can get because what he is buying is not goods.
 */
export const TRICKLE_RATE = 0.6;

/** The coin a retainer's surplus is worth to HIM. Never to you. */
export function purseOfRetainer(who) {
  const { surplus } = sortKit(who);
  let n = 0;
  for (const it of surplus) n += worthOf(it);
  return Math.floor(n * TRICKLE_RATE) + ((who && who.purse) | 0);
}

// ---------------------------------------------------------------------------
// WHAT A PURSE BUYS
// ---------------------------------------------------------------------------

/**
 * The people a retinue can raise on the planes, cheapest first.
 *
 * These are RANK AND FILE, not companions — they have a profession and a
 * number and they fill a squad. The roster in `companions.js` is who rides
 * with you; this is who follows them.
 */
export const RECRUITS = [
  { id: 'spearman',  name: 'Spearman',   job: 'Spear',    cost: 18, hp: 14, atk: 3 },
  { id: 'slinger',   name: 'Slinger',    job: 'Sling',    cost: 22, hp: 11, atk: 3 },
  { id: 'billman',   name: 'Billman',    job: 'Bill',     cost: 30, hp: 18, atk: 4 },
  { id: 'crossbow',  name: 'Arbalester', job: 'Arbalest', cost: 44, hp: 15, atk: 5 },
  { id: 'sapper',    name: 'Sapper',     job: 'Sap',      cost: 52, hp: 20, atk: 4 },
  { id: 'serjeant',  name: 'Serjeant',   job: 'Serjeant', cost: 70, hp: 26, atk: 6 },
  // v6.43 — THE TIDES. The naval line, cheapest first, in the same ladder.
  // The Salt March and the Still Water breed these; a house that holds a
  // seaboard recruits its oars from exactly where its galleys row.
  { id: 'oarsman',    name: 'Oarsman',    job: 'Oar',        cost: 14, hp: 10, atk: 2 },
  { id: 'bosun',      name: 'Bosun',      job: 'Bosun',      cost: 38, hp: 18, atk: 4 },
  { id: 'navigator',  name: 'Navigator',  job: 'Nav',        cost: 46, hp: 13, atk: 3 },
  { id: 'shipmaster', name: 'Shipmaster', job: 'Shipmaster', cost: 78, hp: 24, atk: 5 },
];

export const RECRUIT_BY_ID = Object.fromEntries(RECRUITS.map((r) => [r.id, r]));

/**
 * What this officer can afford and would actually take.
 *
 * An officer buys the DEAREST thing they can afford, not the cheapest, because
 * a serjeant who can field an arbalester and fields a spearman instead is not
 * an officer anybody would follow.
 */
export function affordable(purse, biomeBias) {
  let best = null;
  for (const r of RECRUITS) {
    const cost = costIn(r, biomeBias);
    if (cost <= purse && (!best || cost > costIn(best, biomeBias))) best = r;
  }
  return best;
}

/**
 * BIOME BIAS — who is available where.
 *
 * The Reach is not uniform and neither is its manpower. Sappers come off the
 * Cog Waste; the Salt March breeds slingers; nobody raises an arbalester in
 * the Thin Country at any price. Expressed as a cost multiplier in tenths so
 * the arithmetic stays integer.
 */
export const BIOME_MARKET = {
  downs:     { spearman: 8, billman: 9 },
  mire:      { slinger: 8, sapper: 9 },
  ashflat:   { sapper: 7, billman: 11 },
  rimewold:  { crossbow: 9, spearman: 12 },
  gloam:     { slinger: 9, crossbow: 11 },
  saltmarch: { slinger: 7, sapper: 10 },
  cogwaste:  { sapper: 6, crossbow: 8 },
  thinland:  { crossbow: 30, serjeant: 14, shipmaster: 10 },
  // v6.43 — the water breeds the water-folk.
  saltmarch: { slinger: 7, sapper: 10, oarsman: 5, bosun: 8, shipmaster: 9 },
  rimewold:  { crossbow: 9, spearman: 12, oarsman: 8, navigator: 11 },
};

export function costIn(recruit, biome) {
  if (!recruit) return Infinity;
  const m = (BIOME_MARKET[biome] || {})[recruit.id];
  return m ? Math.max(1, Math.round((recruit.cost * m) / 10)) : recruit.cost;
}

/**
 * ONE TICK OF UNDER-THE-HOOD RECRUITING, for one officer.
 *
 * PURE. It returns what WOULD happen; the caller commits it. That keeps the
 * whole feature drivable from a harness, which matters more here than usual —
 * a system with no dialogue and no prompt is a system whose only visible
 * output is a number, and a number that is wrong looks exactly like a number
 * that is right.
 *
 * `roll` is a caller-supplied integer. Nothing in this file is random.
 */
export function tickRecruit(officer, muster, biome, roll) {
  const none = { hires: null, spend: 0, why: '' };
  if (!officer || !officer.alive) return { ...none, why: 'no officer' };
  if (!isOfficer(officer)) return { ...none, why: 'not an officer — a title is not a command' };
  // v4.90 — A DETACHED OFFICER RECRUITS FOR THE PARCEL. This used to refuse
  // outright, and the refusal even said "recruiting for the parcel instead"
  // while doing nothing of the kind — a promise the string made and the
  // function did not keep, in one line. A garrison that grows its own numbers
  // is the whole reason to leave somebody on a parcel.
  const garrison = !!officer.detachedTo;
  const size = squadOf(officer, muster).length;
  // V1203_DIRECT_REPORTS — a parcel is a place, and it can be fully manned.
  // A cavalier on the road is not. His men are listed under the inner six.
  const baseCap = squadCapOf ? squadCapOf(officer) : SQUAD_MAX;
  if (garrison && size >= baseCap + 4) return { ...none, why: 'the parcel is fully manned' };

  const purse = purseOfRetainer(officer);
  const want = affordable(purse, biome);
  if (!want) return { ...none, why: `${purse} in hand, and nobody takes that` };

  // Even with the coin, a stranger has to say yes. A full-ish squad is a
  // harder sell than an empty one — men join units that need them.
  //
  // A garrison recruits BETTER than a riding squad, because a man joining a
  // garrison is being offered a bed and a wall rather than nine planes and a
  // horse to keep up with.
  const chance = (garrison ? 72 : 55) - size * 6;
  if ((roll % 100) >= chance) {
    return { ...none, why: `${want.name} asked for and turned it down this time` };
  }
  return { hires: want, spend: costIn(want, biome), why: '', garrison };
}

/**
 * RETAINERS TRADE AMONG THEMSELVES.
 *
 * A chirurgeon holding a helmet and a guard holding a wand is a trade both of
 * them want, and it costs the player nothing to have happened. Runs under the
 * hood with the recruiting; the only visible effect is that your people are
 * better equipped than the sum of what you handed each of them.
 *
 * PURE — returns the moves, the caller commits them. Bounded: one round, and
 * a thing already being worn never moves.
 */
export function tradesAmong(folk) {
  const moves = [];
  const people = (folk || []).filter((f) => f && f.alive !== false);
  for (const from of people) {
    const { surplus } = sortKit(from);
    for (const item of surplus) {
      if (canUse(from, item)) continue;                 // shouldn't happen; cheap guard
      const to = people.find((t) => t !== from && canUse(t, item)
        && !sortKit(t).worn[item.slotType]);
      if (!to) continue;
      moves.push({ from, to, item });
    }
  }
  return moves;
}

/** Commit what `tradesAmong` proposed. */
export function commitTrades(moves, packMax) {
  const done = [];
  for (const m of moves || []) {
    if (!m || !m.item) continue;
    removeHeld(m.from, [m.item]);
    stowSurplus(m.to, m.item, packMax | 0);
    done.push(m);
  }
  return done;
}

/**
 * Commit a hire. Spends from surplus FIRST — the items really do go — and
 * only then from any coin the officer was already sitting on.
 *
 * Returns the items that left, so the party pane can say what it cost. A
 * system that silently consumes your gifts is one players learn to distrust.
 */
export function commitHire(officer, hire, spend, muster, seq) {
  if (!officer || !hire) return { taken: [], man: null };
  const { surplus } = sortKit(officer);
  surplus.sort((a, b) => worthOf(a) - worthOf(b));     // cheapest first
  const taken = [];
  let raised = (officer.purse | 0);
  let i = 0;
  while (raised < spend && i < surplus.length) {
    const it = surplus[i++];
    raised += Math.floor(worthOf(it) * TRICKLE_RATE);
    taken.push(it);
  }
  if (raised < spend) return { taken: [], man: null };

  removeHeld(officer, taken);
  officer.purse = raised - spend;

  const man = {
    id: `${hire.id}-${seq}`,
    name: hire.name,
    job: hire.job,
    kind: hire.id,
    // v5.47: `hpMax` is the spelling seventy-five readers use; `maxhp` is
    // kept beside it so an old save still loads. Without this every man an
    // officer raised under the hood drew with an empty health bar.
    hp: hire.hp, hpMax: hire.hp, maxhp: hire.hp, atk: hire.atk,
    baseHpMax: hire.hp, baseAtk: hire.atk,
    alive: true,
    squadOf: officer.id,
    raisedBy: officer.id,
    // v6.48 — a man is born with a purse of his own. It is HIS coin, never
    // the player's; the column pays it out and he spends it on a better
    // blade once he has saved the threshold (src/column.js).
    purse: 3,
  };
  if (muster) muster.push(man);
  return { taken, man };
}

// ---------------------------------------------------------------------------
// THE CENSUS — the panel, and the only interface this feature has
// ---------------------------------------------------------------------------

/**
 * One squad, counted and described.
 *
 *   { officer, size, professions: [['Spear', 3], ['Arbalest', 1]], line }
 *
 * PROFESSIONS ARE THE POINT. "5 men" tells a player their squad grew; "3
 * Spear · 1 Arbalest · 1 Sap" tells them what it grew INTO, which is the
 * difference between a number going up and a unit taking shape.
 */
export function census(officer, muster) {
  const men = squadOf(officer, muster).filter((m) => m && m.alive !== false);
  const by = new Map();
  for (const m of men) by.set(m.job || 'Foot', (by.get(m.job || 'Foot') | 0) + 1);
  const professions = [...by.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return {
    officer,
    size: men.length,
    professions,
    line: professions.length
      ? professions.map(([j, n]) => `${n} ${j}`).join(' · ')
      : 'no one yet',
  };
}

/** Every squad, for the abbreviated party pane. */
export function musterRoll(party, muster) {
  const out = [];
  for (const c of party || []) if (c && c.alive && isOfficer(c)) out.push(census(c, muster));
  for (const c of muster || []) if (c && isOfficer(c) && c.alive !== false) out.push(census(c, muster));
  return out;
}

/** The one-line summary for the HUD: `retinue 11 in 3 squads`. */
export function retinueLine(party, muster) {
  const roll = musterRoll(party, muster);
  const men = roll.reduce((s, r) => s + r.size, 0);
  if (!roll.length) return '';
  if (!men) return `${roll.length} officer${roll.length > 1 ? 's' : ''}, no squads yet`;
  return `retinue ${men} in ${roll.length} squad${roll.length > 1 ? 's' : ''}`;
}

// ---------------------------------------------------------------------------
// AND WHAT IT IS ALL FOR — rank
// ---------------------------------------------------------------------------

/**
 * WEIGHT OF RETINUE, which is what a rank is actually made of.
 *
 * In this world a lord is not a man with a title, he is a man with people. The
 * ascent has always been driven by deeds; this makes it also driven by how
 * many people ride under your banner and how well found they are.
 *
 * Deliberately SUBLINEAR in headcount and rewarded for VARIETY, because ten
 * spearmen is a mob and four professions is a company. It also counts the
 * officers themselves, at three men each — raising somebody to command is a
 * larger act than hiring another spear.
 */
export function retinueWeight(party, muster) {
  const roll = musterRoll(party, muster);
  if (!roll.length) return 0;
  let men = 0;
  const jobs = new Set();
  for (const r of roll) {
    men += r.size;
    for (const [j] of r.professions) jobs.add(j);
  }
  const bodies = Math.round(Math.sqrt(men) * 4) + roll.length * 3;
  const breadth = jobs.size * 2;
  return bodies + breadth;
}

/** Retinue weight expressed as the rungs it is worth on the social ladder. */
export function rungsFromRetinue(party, muster) {
  const w = retinueWeight(party, muster);
  if (w >= 46) return 3;
  if (w >= 30) return 2;
  if (w >= 16) return 1;
  return 0;
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  const helm = { name: 'helm', slotType: 'head', bonuses: { ac: 2 } };
  const better = { name: 'good helm', slotType: 'head', bonuses: { ac: 5 } };
  const wand = { name: 'wand', slotType: 'hold', bonuses: { pow: 3 } };
  const saddle = { name: 'saddle', slotType: 'saddle', bonuses: { mom: 2 } };

  // THE WHOLE PREMISE: he takes what he cannot use, and it is not lost.
  const foot = { id: 'footman', job: 'Retainer', alive: true,
                 held: [helm, better, wand, saddle] };
  const s = sortKit(foot);
  if (s.worn.head !== better) problems.push('the retainer wore the worse helm');
  if (s.surplus.indexOf(helm) < 0) problems.push('the spare helm vanished instead of becoming capital');
  if (s.surplus.indexOf(wand) < 0) problems.push('a wand he cannot read was not counted as surplus');
  if (s.surplus.indexOf(saddle) < 0) problems.push('barding for a horse he has not got was not surplus');
  if (s.surplus.length !== 3) problems.push('surplus lost or invented an item');

  // AND A MOUNTED RETAINER WEARS THE TACK. This is the hinge the whole
  // mounted-follower path turns on, so it is asserted rather than assumed.
  const horsed = { id: 'f2', job: 'Retainer', alive: true, mount: { name: 'cob' },
                   held: [saddle] };
  if (!canUse(horsed, saddle)) problems.push('a mounted retainer could not use a saddle');
  if (sortKit(horsed).surplus.length) problems.push('a mounted retainer treated his tack as surplus');

  // THE RATE IS WORSE THAN A SHOP, AND THE COIN IS HIS.
  const raw = worthOf(helm) + worthOf(wand) + worthOf(saddle);
  const p = purseOfRetainer(foot);
  if (p >= raw) problems.push('the trickle pays shop rates, which removes the trade-off');
  if (p !== Math.floor(raw * TRICKLE_RATE)) problems.push('the purse does not follow the rate');

  // AN OFFICER IS REQUIRED. A title is not a command.
  const plain = { id: 'footman', job: 'Retainer', alive: true, held: [wand, wand, wand] };
  if (tickRecruit(plain, [], 'downs', 0).hires) {
    problems.push('a man with no command recruited anyway');
  }

  // WITH A PURSE AND A COMMISSION, HE HIRES — AND THE DEAREST HE CAN AFFORD.
  const rich = [];
  for (let i = 0; i < 12; i++) rich.push({ name: 'relic', slotType: 'hold', relic: true });
  const cap = { id: 'footman_p', job: 'Veteran Retainer', alive: true, held: rich };
  const t = tickRecruit(cap, [], 'downs', 0);
  if (!t.hires) problems.push(`a well-found officer hired nobody: ${t.why}`);
  else {
    // v6.43 — the naval line made the shipmaster the top of the ladder; the
    // rule is still "the dearest he can afford", whoever that now is.
    const dearest = affordable(purseOfRetainer(cap), 'downs');
    if (!dearest || dearest.id !== t.hires.id) {
      problems.push('an officer bought beneath his means');
    }
  }

  // THE ITEMS REALLY LEAVE, AND THE MAN REALLY ARRIVES.
  const muster = [];
  const before = heldBy(cap).length;
  const done = commitHire(cap, t.hires, t.spend, muster, 1);
  if (!done.man) problems.push('the hire did not produce a man');
  if (!done.taken.length) problems.push('a hire cost no items — the gifts were free');
  if (heldBy(cap).length !== before - done.taken.length) {
    problems.push('the officer holds the wrong number of things after paying');
  }
  if (muster.length !== 1 || muster[0].squadOf !== cap.id) {
    problems.push('the new man is not in his officer’s squad');
  }

  // A RIDING SQUAD DOES NOT CLOSE AT THE OLD MARK OF SIX.
  const full = [];
  for (let i = 0; i < SQUAD_MAX; i++) full.push({ id: `m${i}`, alive: true, squadOf: cap.id, job: 'Spear' });
  const again = tickRecruit(cap, full, 'downs', 0);
  if (!again.hires) problems.push(`a cavalier at six men refused another: ${again.why}`);

  // THE CENSUS COUNTS AND NAMES.
  const c = census(cap, full);
  if (c.size !== SQUAD_MAX) problems.push('the census miscounted the squad');
  if (!/6 Spear/.test(c.line)) problems.push(`the census does not name professions: ${c.line}`);
  if (census({ id: 'nobody' }, []).line !== 'no one yet') {
    problems.push('an empty squad did not say so plainly');
  }

  // BIOME MARKETS REALLY DIFFER, and the Thin Country really is a bad place
  // to look for an arbalester.
  const bow = RECRUIT_BY_ID.crossbow;
  if (costIn(bow, 'cogwaste') >= costIn(bow, 'thinland')) {
    problems.push('the Cog Waste is no better for an arbalester than the Thin Country');
  }
  if (costIn(bow, 'nowhere-at-all') !== bow.cost) problems.push('an unknown biome changed the price');

  // RANK IS SUBLINEAR AND REWARDS BREADTH, or ten spearmen would be a duchy.
  const mob = [];
  for (let i = 0; i < 12; i++) mob.push({ id: `s${i}`, alive: true, squadOf: cap.id, job: 'Spear' });
  const mixed = mob.slice(0, 8).map((m, i) => ({ ...m, job: ['Spear', 'Bill', 'Sling', 'Sap'][i % 4] }));
  if (retinueWeight([cap], mixed) <= retinueWeight([cap], mob) - 8) {
    problems.push('breadth of profession counts for nothing');
  }
  if (retinueWeight([], []) !== 0) problems.push('an empty retinue has weight');
  if (rungsFromRetinue([], []) !== 0) problems.push('an empty retinue is worth a rung');

  // NOTHING HERE IS RANDOM. The same roll must give the same answer twice.
  const a = tickRecruit(cap, [], 'downs', 37);
  const b = tickRecruit(cap, [], 'downs', 37);
  if (JSON.stringify(a) !== JSON.stringify(b)) problems.push('tickRecruit is not pure');

  // A DETACHED OFFICER RECRUITS FOR THE PARCEL, and recruits BETTER, because
  // he is offering a bed and a wall rather than nine planes at a gallop.
  {
    const det = { id: 'g_p', job: 'Veteran Retainer', alive: true, detachedTo: 'A',
                  held: rich.slice() };
    const t2 = tickRecruit(det, [], 'downs', 0);
    if (!t2.hires) problems.push(`a detached officer recruited nobody: ${t2.why}`);
    if (!t2.garrison) problems.push('a garrison hire is not marked as one');
    // And the parcel holds more than a riding squad does.
    const many = [];
    for (let i = 0; i < SQUAD_MAX + 1; i++) {
      many.push({ id: `q${i}`, alive: true, squadOf: det.id, job: 'Spear' });
    }
    if (!tickRecruit(det, many, 'downs', 0).hires) {
      problems.push('a parcel stopped at a riding squad’s size');
    }
  }

  // THEY TRADE AMONG THEMSELVES. A helmet in a magus’s baggage and a wand in
  // a guard’s is a swap both of them want.
  {
    const mage = { id: 'm', job: 'Magus', alive: true, held: [{ name: 'helm', slotType: 'head', bonuses: { ac: 2 } }] };
    const guard = { id: 'g', job: 'Guard', alive: true, held: [{ name: 'wand', slotType: 'hold', bonuses: { pow: 3 } }] };
    const moves = tradesAmong([mage, guard]);
    if (moves.length !== 2) problems.push(`${moves.length} trades proposed, wanted 2`);
    commitTrades(moves, 4);
    if (!sortKit(guard).worn.head) problems.push('the guard did not end up with the helmet');
    if (!sortKit(mage).worn.hold) problems.push('the magus did not end up with the wand');
    if (sortKit(mage).surplus.length || sortKit(guard).surplus.length) {
      problems.push('the trade left surplus that should have been used');
    }
    // And it must not loop forever: a second round proposes nothing.
    if (tradesAmong([mage, guard]).length) problems.push('the trade never settles');
  }

  // AND OLD SAVES, WHICH HAVE NO `held` AT ALL, ARE A VALID STATE.
  const old = { id: 'x_p', job: 'Retainer', alive: true };
  if (purseOfRetainer(old) !== 0) problems.push('a retainer from an old save had money');
  if (sortKit(old).surplus.length) problems.push('a retainer from an old save had surplus');
  if (SLOTS.length + MOUNT_SLOTS.length < 20) problems.push('the slot tables shrank underneath this file');

  return problems;
}
