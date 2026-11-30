import { emptyKit, kitBonuses, isMountSlotType, makeAmmo,
  WANDS, RODS, STAVES, deviceReady, DEVICE_KINDS } from './kit.js';
import { RUNGS } from './folk.js';
import { ladderWage } from './parley.js';   // v11.07 — ONE WAGE LADDER
import { PG } from './polyglot.js';
import '../polyasset/qoi.js';
import '../polyasset/pax.js';

// ============================================================================
// COMPANIONS — the party.
//
// Until v0.84 the rider had exactly one companion, a nameless Footman, whose
// only real contribution was standing in your charge lane. Now companions are
// a ROSTER you recruit, each with a job that changes how a run plays.
//
// ── LINEAGE (register only, nothing taken) ─────────────────────────────────
// Squaresoft's JRPGs, broadly:
//   · Final Fantasy — you pick people up in taverns and inns, and they are
//     defined by a JOB rather than by stats: the shield, the white mage, the
//     dragoon who leaps, the thief who steals, the bard who sings a buff.
//   · The party member who joins with a line of dialogue and a small tragedy
//     already attached — every entry here has a `join` line and a `blurb`.
//   · Limit-break logic: a companion's ability fires on a COOLDOWN, not every
//     turn, so the party has a rhythm instead of a hum.
//   · Hanjuku Hero's deadpan sits underneath: several of these people are
//     employed by an institution that will not stop sending forms.
//
// ── THE ONE HARD RULE ──────────────────────────────────────────────────────
// A companion must NEVER cost the rider momentum. Every behaviour here is
// filtered through `companionYield()` in game.js first: clearing the charge
// lane outranks every job in this file, without exception.
// ============================================================================

export const COMPANIONS = [
  {
    id: 'footman', name: 'Footman', job: 'Retainer',
    glyph: 'c', color: '#e8c268',
    hp: 20, atk: 3, behavior: 'skirmish', cooldown: 0,
    cost: 0,
    blurb: 'Runs beside the horse because that is the arrangement.',
    join: 'He was assigned to you. Neither of you was consulted.',
  },
  {
    id: 'sergeant', name: 'Shield-Sergeant', job: 'Guard',
    glyph: 'S', color: '#9fd8ff',
    hp: 38, atk: 4, behavior: 'guard', cooldown: 0,
    cost: 10,
    blurb: 'Never leaves the stirrup. Hits only what comes to her.',
    join: '“I have buried four cavaliers. You will be the fifth or you will listen.”',
  },
  {
    id: 'chirurgeon', name: 'Hedge-Chirurgeon', job: 'Healer',
    glyph: 'h', color: '#8fd694',
    hp: 18, atk: 1, behavior: 'healer', cooldown: 6,
    heal: 7,
    cost: 14,
    blurb: 'Mends the rider every few rounds. Does not mend himself.',
    join: '“I am not licensed for horses. I will do what I can for the man on top.”',
  },
  {
    id: 'leaper', name: 'Leaper', job: 'Lancer',
    glyph: 'L', color: '#c39bff',
    hp: 24, atk: 7, behavior: 'lancer', cooldown: 5,
    cost: 18,
    blurb: 'Vaults clean over the field and comes down lance-first.',
    join: '“I do not ride. I arrive.”',
  },
  {
    id: 'cutpurse', name: 'Cutpurse', job: 'Thief',
    glyph: 't', color: '#c9a86a',
    hp: 20, atk: 3, behavior: 'thief', cooldown: 3,
    cost: 12,
    blurb: 'Takes essence off everything she touches, alive or otherwise.',
    join: '“The Guild says I am a liability. The Guild says that about weather.”',
  },
  {
    id: 'hedgewizard', name: 'Hedge-Wizard', job: 'Magus',
    glyph: 'w', color: '#66e0ff',
    hp: 16, atk: 2, behavior: 'mage', cooldown: 4,
    bolt: 6, range: 6,
    cost: 16,
    blurb: 'Throws a small bolt at range. Small, but it is his own.',
    join: '“Motion-magic is a fad. I have said so for thirty years. Take me with you.”',
  },
  {
    id: 'skald', name: 'Skald', job: 'Bard',
    glyph: 'b', color: '#ffd76a',
    hp: 22, atk: 2, behavior: 'bard', cooldown: 7,
    cost: 20,
    blurb: 'Sings the rider steady — momentum sheds slower while he has breath.',
    join: '“Somebody has to be able to describe this afterwards.”',
  },
  {
    id: 'underclerk', name: 'Seconded Under-Clerk', job: 'Bureau',
    glyph: 'k', color: '#e8c268',
    hp: 26, atk: 3, behavior: 'skirmish', cooldown: 8,
    cost: 8,
    blurb: 'Files your kills. Occasionally this produces an actual stipend.',
    join: '“I am seconded to you for the duration. I will need your speed, in triplicate.”',
  },

  // ---- v1.40: eight more jobs -------------------------------------------
  {
    id: 'outrider', name: 'Outrider', job: 'Scout',
    glyph: 'o', color: '#a8e05f', hp: 22, atk: 4, behavior: 'skirmish', cooldown: 5,
    cost: 11,
    blurb: 'Rides ahead and comes back with the shape of the plane.',
    join: '\u201cI have already been where you are going. It is not good.\u201d',
  },
  {
    id: 'farrier', name: 'Farrier', job: 'Smith',
    glyph: 'f', color: '#c9a86a', hp: 30, atk: 4, behavior: 'guard', cooldown: 6,
    heal: 5,
    cost: 13,
    blurb: 'Keeps the MOUNT sound rather than the rider. Which is correct.',
    join: '\u201cThe horse first. Always the horse. You will manage.\u201d',
  },
  {
    id: 'houndmaster', name: 'Hound-Master', job: 'Beastward',
    glyph: 'H', color: '#b9915e', hp: 26, atk: 6, behavior: 'skirmish', cooldown: 4,
    cost: 15,
    blurb: 'Brings dogs. The dogs are not modelled. The dogs are implied and lethal.',
    join: '\u201cThey will not bother you. They have been told which one you are.\u201d',
  },
  {
    id: 'herald', name: 'Herald', job: 'Officer',
    glyph: 'e', color: '#ffd76a', hp: 24, atk: 3, behavior: 'guard', cooldown: 7,
    cost: 17,
    blurb: 'Announces you. Wardens, unexpectedly, respond to being announced at.',
    join: '\u201cYou cannot simply arrive. There are forms of words.\u201d',
  },
  {
    id: 'quartermaster', name: 'Quartermaster', job: 'Bureau',
    glyph: 'q', color: '#e8c268', hp: 28, atk: 4, behavior: 'skirmish', cooldown: 6,
    cost: 14,
    blurb: 'Finds essence in places essence has no business being.',
    join: '\u201cI can account for anything. That is not the same as it being accounted for.\u201d',
  },
  {
    id: 'lamplighter', name: 'Lamplighter', job: 'Seeker',
    glyph: 'l', color: '#9fd8ff', hp: 20, atk: 3, behavior: 'skirmish', cooldown: 5,
    cost: 16,
    blurb: 'Senses hidden walls at twice the distance you can.',
    join: '\u201cThere is more here than there appears to be. There always is.\u201d',
  },
  {
    id: 'pikeman', name: 'Pikeman', job: 'Bulwark',
    glyph: 'p', color: '#cfd6de', hp: 44, atk: 8, behavior: 'guard', cooldown: 0,
    cost: 15,
    blurb: 'Sets a pike. Things that charge the rider meet the pike instead.',
    join: '\u201cI do not move. That is the whole of it.\u201d',
  },
  {
    id: 'chronicler', name: 'Chronicler', job: 'Loremaster',
    glyph: 'C', color: '#c39bff', hp: 22, atk: 2, behavior: 'skirmish', cooldown: 8,
    cost: 19,
    blurb: 'Writes it down. Things that are written down score more.',
    join: '\u201cSomebody has to get this right. The last nine accounts are useless.\u201d',
  },
  // -------------------------------------------------------------------------
  // v4.35b — TOBY ESTERHASE, and he turns up now and then.
  //
  // A homage, asked for by name. It fits almost too well: in le Carré a
  // LAMPLIGHTER is not a man with a lamp, it is the trade name for the
  // watchers — the people who do pavement work, surveillance and the quiet
  // arranging of things — and Toby runs them. This game already had a
  // Lamplighter whose whole school (`lamplight`, see retinuemagic.js) is
  // INFORMATION AND NEVER HARM, who charges IN THE DARK, and whose existing
  // blurb is "There is more here than there appears to be. There always is."
  //
  // So he is the same trade played better: further sight, a deeper reservoir,
  // and the manner. Nothing is taken but the name — no lines, no plot, no
  // circumstances. `rare: true` holds him to roughly one Seat in seven, which
  // is what "now and then" means and is also, in character, about how often
  // you would run into a man whose profession is not being run into.
  // -------------------------------------------------------------------------
  {
    id: 'esterhase', name: 'Toby Esterhase', job: 'Seeker',
    glyph: 'T', color: '#bfe9ff', hp: 28, atk: 5, behavior: 'skirmish',
    cooldown: 3, cost: 24, rare: true, promoted: true,
    // AND IF YOU DO GET HIM, HE IS EXTREMELY SKILLED. `mastery: 2` is worth
    // six more workings a plane and eight more tiles of lamp than an ordinary
    // Lamplighter, on top of what rank already gives - so the difference is
    // obvious inside the first ten minutes, which is the whole point of
    // meeting somebody who is genuinely good at a trade. He also charges his
    // taboo at three times the rate: a man who has spent his career in the
    // dark does not need much of it.
    mastery: 2, rung: 6,
    blurb: 'Lamplighter, in the older sense of the word. He arranges things, '
         + 'and afterwards it is difficult to say what he did.',
    join: '“I am very good at this. It is not a boast, it is a nuisance. '
        + 'People remember a boast.”',
  },
];

export const COMPANION_BY_ID = Object.fromEntries(COMPANIONS.map((c) => [c.id, c]));

// ---------------------------------------------------------------------------
// PROMOTION — Fire Emblem's other great idea.
//
// A companion who survives long enough is promoted into an advanced class: a
// new name, a new glyph, better numbers, and in several cases a genuinely new
// ability. Promotion happens at the Guild Seat on the March (they are the ones
// who keep the rolls), after PROMOTE_AT planes of service.
//
// Nothing is replaced — the base entry stays in the roster exactly as it was.
// ---------------------------------------------------------------------------
export const PROMOTE_AT = 3;      // planes served

export const PROMOTIONS = {
  footman: {
    id: 'footman_p', name: 'Master-Sergeant', job: 'Veteran Retainer',
    glyph: 'C', color: '#ffd76a', hp: 34, atk: 6, behavior: 'skirmish', cooldown: 6,
    blurb: 'Twenty years of running beside horses. He has views on all of them.',
    join: '"I have outlived four cavaliers. Do not make it five."',
  },
  sergeant: {
    id: 'sergeant_p', name: 'Shield-Captain', job: 'Bulwark',
    glyph: 'B', color: '#cfe6ff', hp: 56, atk: 7, behavior: 'guard', cooldown: 5,
    heal: 4,
    blurb: 'Now she braces the rider as well as herself.',
    join: '"Stay inside my shadow and we will both see the Ninth."',
  },
  chirurgeon: {
    id: 'chirurgeon_p', name: 'Guild Physician', job: 'White Mage',
    glyph: 'H', color: '#b6f2c4', hp: 28, atk: 2, behavior: 'healer', cooldown: 4,
    heal: 14,
    blurb: 'Licensed, at last, and for horses too.',
    join: '"The paperwork came through. I may now legally save your life."',
  },
  leaper: {
    id: 'leaper_p', name: 'Sky-Lancer', job: 'Dragoon',
    glyph: 'L', color: '#e0c0ff', hp: 34, atk: 12, behavior: 'lancer', cooldown: 4,
    blurb: 'Goes up, stays up an unreasonable length of time, comes down.',
    join: '"Higher, this time."',
  },
  cutpurse: {
    id: 'cutpurse_p', name: 'Master of Coin', job: 'Rogue',
    glyph: 'T', color: '#e8c268', hp: 30, atk: 6, behavior: 'thief', cooldown: 2,
    blurb: 'Takes more, more often, and from better-guarded places.',
    join: '"I have been promoted. The Guild does not know this yet."',
  },
  hedgewizard: {
    id: 'hedgewizard_p', name: 'Hedge-Archmage', job: 'Magus',
    glyph: 'W', color: '#9fe8ff', hp: 24, atk: 3, behavior: 'mage', cooldown: 3,
    bolt: 14, range: 8,
    blurb: 'Still says motion-magic is a fad. His bolt is now worth listening to.',
    join: '"Thirty-one years. Still a fad."',
  },
  skald: {
    id: 'skald_p', name: 'Court Skald', job: 'Master Bard',
    glyph: 'B', color: '#ffe9a3', hp: 32, atk: 4, behavior: 'bard', cooldown: 5,
    blurb: 'The marching air now carries further, and lasts.',
    join: '"I have the whole of it now. Ride, and I will keep up."',
  },
  outrider: {
    id: 'outrider_p', name: 'Pathfinder', job: 'Master Scout',
    glyph: 'O', color: '#c9f28a', hp: 32, atk: 7, behavior: 'skirmish', cooldown: 4,
    blurb: 'Now comes back with the shape of the NEXT plane as well.',
    join: '"I went two ahead. You are not going to enjoy either."',
  },
  farrier: {
    id: 'farrier_p', name: 'Master Farrier', job: 'Master Smith',
    glyph: 'F', color: '#e8c268', hp: 42, atk: 6, behavior: 'guard', cooldown: 4, heal: 10,
    blurb: 'Shoes the mount mid-gallop. Nobody has ever seen how.',
    join: '"Do not slow down on my account. I have never needed you to."',
  },
  houndmaster: {
    id: 'houndmaster_p', name: 'Master of Hounds', job: 'Beastlord',
    glyph: 'M', color: '#d9b07a', hp: 36, atk: 11, behavior: 'skirmish', cooldown: 3,
    blurb: 'More dogs. Materially more dogs.',
    join: '"They have been fed. That is not reassurance."',
  },
  herald: {
    id: 'herald_p', name: 'King-of-Arms', job: 'High Officer',
    glyph: 'E', color: '#ffe9a3', hp: 32, atk: 5, behavior: 'guard', cooldown: 5,
    blurb: 'Announces you in a form of words wardens are obliged to acknowledge.',
    join: '"I have looked up your arms. They are\u2026 provincial. I shall manage."',
  },
  quartermaster: {
    id: 'quartermaster_p', name: 'Comptroller', job: 'High Bureau',
    glyph: 'Q', color: '#ffd76a', hp: 38, atk: 6, behavior: 'skirmish', cooldown: 4,
    blurb: 'The accounting has become creative enough to be profitable.',
    join: '"I have reclassified you as a capital expense. Congratulations."',
  },
  lamplighter: {
    id: 'lamplighter_p', name: 'Dawn-Warden', job: 'Master Seeker',
    glyph: 'L', color: '#bfe9ff', hp: 28, atk: 5, behavior: 'skirmish', cooldown: 4,
    blurb: 'Every hidden wall on the plane, from arrival.',
    join: '"I no longer have to look. I simply know where they put things."',
  },
  pikeman: {
    id: 'pikeman_p', name: 'Pike-Sergeant', job: 'Great Bulwark',
    glyph: 'P', color: '#e6e9ee', hp: 64, atk: 12, behavior: 'guard', cooldown: 6,
    blurb: 'Sets a longer pike. The principle has not otherwise changed.',
    join: '"Still not moving. Longer pike."',
  },
  chronicler: {
    id: 'chronicler_p', name: 'Loremaster', job: 'High Chronicler',
    glyph: 'X', color: '#dcc0ff', hp: 30, atk: 4, behavior: 'skirmish', cooldown: 6,
    blurb: 'The account is now authoritative, which is worth a great deal.',
    join: '"I have superseded the previous nine accounts. They were useless."',
  },
  underclerk: {
    id: 'underclerk_p', name: 'Deputy Registrar', job: 'Bureau',
    glyph: 'K', color: '#ffe08a', hp: 36, atk: 5, behavior: 'skirmish', cooldown: 5,
    blurb: 'Files your kills FASTER, and has acquired a stamp of his own.',
    join: '"I am now empowered to certify your speed without countersignature."',
  },
};

// Every definition the save system might need to resolve, promoted or not.
export const ALL_COMPANION_DEFS = Object.assign(
  {}, COMPANION_BY_ID,
  Object.fromEntries(Object.values(PROMOTIONS).map((d) => [d.id, d])));

/** Can this live companion promote? */
export function promotionFor(comp) {
  if (!comp || comp.promoted) return null;
  const base = comp.id && comp.id.replace(/_p$/, '');
  return PROMOTIONS[base] || null;
}

/** How many letters a follower's own pack holds. Not a second rider-pack. */
export const FOLLOWER_PACK_MAX = 4;

/** Slot types a man on foot may fasten. Lamps, rings and tack stay the rider's. */
export const FOLLOWER_WEAR_TYPES = new Set([
  'body', 'head', 'legs', 'feet', 'hands', 'arms',
  'cloak', 'waist', 'shield', 'wield', 'hold',
]);

/**
 * v6.77 — A NAMED BLADE IS STILL A BLADE. Unique, relic, artifact, or
 * explicitly `named` arms that fasten on a man. Followers at a much lower
 * rank know what to do with these; tribute will take a named weapon.
 */
export function isNamedArms(it) {
  if (!it) return false;
  const named = !!(it.unique || it.named || it.artifactId || it.relic);
  if (!named) return false;
  const t = it.slotType;
  if (t && FOLLOWER_WEAR_TYPES.has(t)) return true;
  return /\b(sword|blade|lance|axe|mace|spear|glaive|mail|helm|shield|plate|armour|armor|hauberk|cuirass)\b/i
    .test(it.name || '');
}

/** Tribute takes a named WEAPON, not the shirt off anyone's back. */
export function isNamedWeapon(it) {
  if (!it) return false;
  const named = !!(it.unique || it.named || it.artifactId || it.relic);
  if (!named) return false;
  const t = it.slotType;
  if (t === 'wield' || t === 'hold' || t === 'shield') return true;
  return /\b(sword|blade|lance|axe|mace|spear|glaive|bow|wand|staff|rod|hammer|flail)\b/i
    .test(it.name || '');
}

// Twin of rust/src/retinue.rs Rank. Same ladder as folk.RUNGS.
const RANK_BY_ID = {
  footman: 1,        // runner — helm and mail, not a lance
  sergeant: 3,       // serjeant
  chirurgeon: 1,
  leaper: 2,         // spearman
  cutpurse: 1,
  hedgewizard: 1,
  skald: 1,
  underclerk: 0,     // drover — the boy who leads the spare horse
  outrider: 2,
  farrier: 1,
  houndmaster: 2,
  herald: 3,
  quartermaster: 3,
  lamplighter: 1,
  pikeman: 2,
  chronicler: 3,
};

/** Foot-ladder rank 0–7 (household, then knight, then baron). */
export function companionRank(c) {
  if (!c) return 0;
  if (typeof c.rung === 'number') return Math.max(0, Math.min(7, c.rung | 0));
  if (c.job && RUNGS.indexOf(c.job) >= 0) return RUNGS.indexOf(c.job);
  const raw = (c.id || '').replace(/_p$/, '');
  let r = RANK_BY_ID[raw];
  if (r == null) r = 1;
  if (c.promoted || /_p$/.test(c.id || '')) r = Math.min(5, r + 1);
  return r;
}

export function rankName(c) {
  return RUNGS[companionRank(c)] || 'drover';
}

/**
 * Twin of rust/src/retinue.rs Rank::wage. Rust owns 0–5 (drover–household).
 * Knight and baron are the JS foot beyond that ladder. If the numbers
 * disagree, the Rust tests are right for 0–5.
 */
export const RANK_WAGE = [1, 2, 3, 5, 8, 13, 16, 21];

export function wageOf(rank) {
  // v11.07 — ONE WAGE LADDER (Douglas: yes). A companion's rank is priced by
  // the same function as a hire's rung: parley.ladderWage, the C muster's
  // ladder (1 2 4 6 10 15 24 36). RANK_WAGE above stays as the Rust twin's
  // record; JS is the authority, and the Rust table follows on its rebuild.
  return ladderWage(rank);
}

export function wageBill(party, muster) {
  let n = 0;
  for (const c of party || []) {
    if (c && c.alive !== false) n += wageFor(c);
  }
  for (const c of muster || []) {
    n += wageFor(c);
  }
  return n;
}

/**
 * v10.20 — WP7: a person's rank on the one ladder. A companion's comes from
 * its kind (companionRank); somebody met on the road and taken on carries a
 * `rung` of their own and no companion kind, and keeps it.
 */
export function rankOfAny(c) {
  if (!c) return 0;
  const raw = (c.id || '').replace(/_p$/, '');
  if (c.rung != null && RANK_BY_ID[raw] == null) return Math.max(0, c.rung | 0);
  return companionRank(c);
}

/**
 * v10.20 — WP7: THE ONE WAGE. What a person is paid a season, and what the
 * strip says they are paid: an agreed wage when one was agreed (a hire's,
 * off the C muster's ladder in parley.js), else the wage of their rank.
 * Payday and the HUD both read this, so the number shown is the number
 * charged (before v10.20 payday charged a captain 1).
 */
export function wageFor(c) {
  if (!c) return 1;
  if (c.wage != null && (c.wage | 0) > 0) return c.wage | 0;
  return wageOf(rankOfAny(c));
}

/** v10.20 — the C's mu_seasons_of_pay: whole seasons the purse covers at this bill; 999 when nobody is paid. */
export function seasonsOfPay(purse, bill) {
  const b = bill | 0;
  if (b <= 0) return 999;
  return Math.floor(Math.max(0, purse | 0) / b);
}

/** v10.20 — the C's pay_sworn: the household rank is oath-bound, and does not walk over money. */
export const SWORN_RANK = 5;
export function swornToTheCode(c) { return rankOfAny(c) === SWORN_RANK; }

/**
 * Twin of rust/src/retinue.rs GearKind. If this and the Rust tests ever
 * disagree, the Rust tests are right.
 */
export function gearKindOf(it) {
  if (!it) return null;
  if (it.device) return 'Device';
  if (it.slotType && isMountSlotType(it.slotType)) return 'Barding';
  const t = it.slotType;
  if (t === 'body' || t === 'cloak' || t === 'legs' || t === 'arms'
      || t === 'waist' || t === 'hands' || t === 'feet') return 'Mail';
  if (t === 'head') return 'Helm';
  if (t === 'shield') return 'Shield';
  if (t === 'wield') {
    const n = (it.name || '').toLowerCase();
    if (/\b(lance|pike|spear|glaive)\b/.test(n)) return 'Lance';
    return 'Blade';
  }
  if (t === 'hold' && it.use) return 'Device';
  return 'Charm';
}

/**
 * Twin of rust/src/retinue.rs Serves::may_bear. A drover does not carry
 * the relic blade, and this is where that is said on the JS side.
 *
 * v6.31 — the Rust retinue answers when it is loaded (ret_may_bear,
 * issued through polyglot.js); the thresholds below are the twin and
 * decide when the module is late, missing, or throws.
 */
const GEAR_KIND_INDICES = {
  Lance: 0,
  Blade: 1,
  Mail: 2,
  Helm: 3,
  Shield: 4,
  Barding: 5,
  Charm: 6,
  Device: 7,
};

export function mayBear(c, it) {
  // v6.77 — NAMED ARMS ARE THE EXCEPTION. A footman knows a named blade
  // when he sees one; the rank gate is for ordinary kit, and it is lower
  // than it was (runner for a blade, anyone for mail). The JS table is the
  // gameplay rule so a late wasm module cannot put the old wall back.
  if (isNamedArms(it)) return true;
  const kind = gearKindOf(it);
  const rank = companionRank(c);
  if (PG && typeof PG.mayBear === 'function') {
    const kIdx = GEAR_KIND_INDICES[kind] != null ? GEAR_KIND_INDICES[kind] : 6;
    return !!PG.mayBear(rank, kIdx);
  }
  if (kind === 'Barding' || kind === 'Charm') return true;
  if (kind === 'Device') return rank >= 1;
  if (kind === 'Lance' || kind === 'Blade') return rank >= 1;
  if (kind === 'Mail' || kind === 'Helm' || kind === 'Shield') return true;
  return true;
}

export function ensureFollowerKit(c) {
  if (!c) return c;
  if (!c.kit) c.kit = emptyKit();
  // Capture the BODY, not the horse. If we first see them already up,
  // hpMax has the cob in it; peeling `_mountHp` off keeps the next
  // applyFollowerKit from minting a second cob's blood.
  if (c.baseHpMax == null) {
    c.baseHpMax = Math.max(1, (c.hpMax || 20) - (c._mountHp | 0));
  }
  if (c.baseAtk == null) c.baseAtk = c.atk || 3;
  if (!c.temper) rollTemper(c);
  if (isBrainy(c) && !c._armedRanged) armBrainy(c);
  return c;
}

/**
 * v6.97 — WHAT THEY WEAR, LIVE. The pane used to add kit.dmg on top of
 * a baked `atk`, or the blow used a stale `atk` with the bonuses listed
 * beside it. One reading: body + horse + what is on them.
 */
export function followerKitLive(c) {
  if (!c) return { ac: 0, dmg: 0, hp: 0, mountHp: 0, baseAtk: 0, atk: 0, hpMax: 1 };
  const b = kitBonuses(c.kit);
  let accAtk = 0, accAc = 0;
  if (Array.isArray(c.accoutrements)) {
    for (const a of c.accoutrements) {
      if (a) {
        accAtk += (a.bonusAtk | 0);
        accAc += (a.bonusAc | 0);
      }
    }
  }
  const mountHp = c._mountHp | 0;
  const baseAtk = (c.baseAtk != null) ? (c.baseAtk | 0) : (c.atk | 0);
  const baseHp = (c.baseHpMax != null) ? (c.baseHpMax | 0) : Math.max(1, (c.hpMax | 0) - mountHp);
  return {
    ac: (b.ac | 0) + accAc,
    dmg: (b.dmg | 0) + accAtk,
    hp: b.hp | 0,
    mountHp,
    baseAtk,
    atk: baseAtk + (b.dmg | 0) + accAtk,
    hpMax: baseHp + (b.hp | 0) + mountHp,
  };
}

/** The number the pane prints: attack, armour, a third of the extra blood. */
export function followerFightingPower(c) {
  if (!c || c.alive === false) return 0;
  const live = followerKitLive(c);
  return live.atk + (live.ac | 0) + Math.floor((live.hp | 0) / 3);
}

/**
 * v8.30 — WHAT ONE FOLLOWER IS WORTH IN A LINE, horse and all. The number the
 * garrison shuffle, the company's wings on the board (sinews.js) and the
 * parcel's force all read: fighting power (blow, armour, blood) × the horse
 * (a mounted man is a horse-wing man) × the horse's own barding.
 */
export function followerForce(c) {
  if (!c || c.alive === false) return 0;
  const base = followerFightingPower(c);
  if (!c.mount) return base;
  let barding = 0;
  try { barding = kitBonuses(null, c.mount.barding).ac | 0; } catch (_) { barding = 0; }
  return Math.round(base * 1.6 + (c.mount.hp | 0) / 6 + barding * 2);
}

/** Recalculate a follower's numbers from what they actually wear. */
export function applyFollowerKit(c) {
  if (!c) return c;
  ensureFollowerKit(c);
  const live = followerKitLive(c);
  const oldMax = c.hpMax || live.hpMax;
  c.hpMax = live.hpMax;
  if (c.maxhp != null) c.maxhp = c.hpMax;
  c.atk = live.atk;
  if (c.hp > c.hpMax) c.hp = c.hpMax;
  // A new shirt that raises the maximum should raise the current a little,
  // or putting mail on a wounded man would look like it hurt him.
  if (c.hpMax > oldMax && c.hp > 0) c.hp += (c.hpMax - oldMax);
  return c;
}

export function wornSummary(c) {
  if (!c || !c.kit || !c.kit.worn) return 'in rags';
  const names = [];
  for (const it of Object.values(c.kit.worn)) {
    if (it && it.name) names.push(it.name);
  }
  // v6.86 — a wand in the pack is as much of the kit as the sling in the hand.
  const pack = (c.kit && c.kit.pack) || [];
  for (const it of pack) {
    if (it && it.device && it.name) { names.push(it.name); break; }
  }
  if (!names.length) return 'in rags';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]}, ${names[1]}`;
  return `${names[0]}, ${names[1]} +${names.length - 2}`;
}

// ---------------------------------------------------------------------------
// v6.85 — TEMPER, AND THE BOOKISH ONES SHOOT.
//
// A retinue is not one mind. Some press in, some hold post, some keep their
// distance. The brainy jobs — magi, clerks, chirurgeons, skalds, seekers,
// loremasters — hang back AND they bring a launcher, because walking into
// a spear-wall with a pen is not scholarship, it is waste.
// ---------------------------------------------------------------------------

export const TEMPER = {
  press: 'press',
  steady: 'steady',
  standoff: 'standoff',
};

export const TEMPER_LINE = {
  press: 'presses in',
  steady: 'holds post',
  standoff: 'keeps their distance',
};

export const BRAINY_JOBS = new Set([
  'Magus', 'Healer', 'White Mage', 'Bard', 'Master Bard',
  'Bureau', 'High Bureau', 'Loremaster', 'High Chronicler',
  'Seeker', 'Master Seeker',
]);

export function isBrainy(who) {
  if (!who) return false;
  if (BRAINY_JOBS.has(who.job)) return true;
  const b = who.behavior;
  return b === 'mage' || b === 'healer' || b === 'bard';
}

function hashId(id) {
  let h = 2166136261;
  const s = String(id || '');
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * One temperament, rolled once, stable on the person.
 * Brainy jobs skew standoffish; guards hold; lancers press. Everybody
 * still has a chance of the other two, which is the variability.
 */
export function rollTemper(who) {
  if (!who) return TEMPER.steady;
  if (who.temper && TEMPER_LINE[who.temper]) return who.temper;
  const r = hashId(who.id || who.name || who.job) % 100;
  const b = who.behavior || '';
  const j = who.job || '';
  let t;
  if (isBrainy(who)) {
    t = r < 72 ? TEMPER.standoff : r < 94 ? TEMPER.steady : TEMPER.press;
  } else if (b === 'guard' || /Bulwark|Smith/.test(j)) {
    t = r < 70 ? TEMPER.steady : r < 90 ? TEMPER.standoff : TEMPER.press;
  } else if (b === 'lancer' || /Beast/.test(j)) {
    t = r < 72 ? TEMPER.press : r < 94 ? TEMPER.steady : TEMPER.standoff;
  } else if (b === 'thief') {
    t = r < 40 ? TEMPER.press : r < 60 ? TEMPER.steady : TEMPER.standoff;
  } else {
    t = r < 34 ? TEMPER.press : r < 74 ? TEMPER.steady : TEMPER.standoff;
  }
  who.temper = t;
  who.temperLine = TEMPER_LINE[t];
  return t;
}

function armsFor(who) {
  const j = (who && who.job) || '';
  const b = (who && who.behavior) || '';
  if (b === 'mage' || /Magus/.test(j)) {
    return { kind: 'sling', name: 'a scholar\u2019s sling', glyph: '}', color: '#66e0ff',
      launcher: 'shot', mult: 2, bonuses: { dmg: 1 }, ammo: 'shot', n: 16 };
  }
  if (b === 'healer' || /Healer|White Mage/.test(j)) {
    return { kind: 'sling', name: 'a chirurgeon\u2019s sling', glyph: '}', color: '#8fd694',
      launcher: 'shot', mult: 2, bonuses: { dmg: 1 }, ammo: 'shot', n: 14 };
  }
  if (b === 'bard' || /Bard/.test(j)) {
    return { kind: 'sling', name: 'a skald\u2019s sling', glyph: '}', color: '#ffd76a',
      launcher: 'shot', mult: 2, bonuses: { dmg: 1 }, ammo: 'shot', n: 14 };
  }
  if (/Bureau|Comptroller/.test(j)) {
    return { kind: 'latch', name: 'a clerk\u2019s latch-bow', glyph: '}', color: '#e8c268',
      launcher: 'bolt', mult: 3, bonuses: { dmg: 2 }, ammo: 'bolt', n: 12 };
  }
  if (/Lore|Chronic/.test(j)) {
    return { kind: 'huntbow', name: 'a chronicler\u2019s bow', glyph: '}', color: '#c39bff',
      launcher: 'arrow', mult: 2, bonuses: { dmg: 2 }, ammo: 'arrow', n: 14 };
  }
  return { kind: 'huntbow', name: 'a watcher\u2019s bow', glyph: '}', color: '#9fd8ff',
    launcher: 'arrow', mult: 2, bonuses: { dmg: 2 }, ammo: 'arrow', n: 16 };
}

/** Give a brainy companion a launcher and rounds, once. */
export function armBrainy(who) {
  if (!who) return false;
  if (!who.kit) who.kit = emptyKit();
  const hold = who.kit.worn && who.kit.worn.hold;
  if (hold && hold.launcher) {
    who._armedRanged = true;
    issueStarterDevice(who);
    return false;
  }
  const spec = armsFor(who);
  who.kit.worn.hold = {
    uid: `ret-bow-${who.id || 'x'}`,
    slotType: 'hold',
    kind: spec.kind,
    name: spec.name,
    glyph: spec.glyph,
    color: spec.color,
    launcher: spec.launcher,
    mult: spec.mult,
    bonuses: Object.assign({}, spec.bonuses),
  };
  const rounds = makeAmmo(spec.ammo, spec.n);
  if (rounds) {
    if (!who.kit.pack) who.kit.pack = [];
    who.kit.pack.push(rounds);
  }
  who._armedRanged = true;
  issueStarterDevice(who);
  return true;
}

function mintDevice(base, who) {
  if (!base) return null;
  const it = {
    uid: `ret-dev-${who.id || 'x'}-${base.kind}`,
    slotType: null,
    device: base.kind,
    kind: base.kind,
    name: base.name,
    glyph: base.glyph,
    color: base.color,
    note: base.note || '',
    effect: Object.assign({}, base.effect),
    bonuses: {},
  };
  if (base.kind === DEVICE_KINDS.ROD) {
    it.cool = base.cool | 0;
    it.cold = 0;
  } else {
    it.charges = Array.isArray(base.charges) ? base.charges[0] : (base.charges | 0) || 4;
    it.maxCharges = it.charges;
  }
  return it;
}

/** A magus joins with a wand in the pack. A clerk, a rod. They zap without being told. */
export function issueStarterDevice(who) {
  if (!who || who._issuedDevice) return false;
  if (!who.kit) who.kit = emptyKit();
  const j = who.job || '';
  const b = who.behavior || '';
  let base = null;
  if (b === 'mage' || /Magus/.test(j)) {
    // Exact name: /cinders/ also matches the cinder-scatter nova wand.
    base = WANDS.find((w) => w.name === 'a wand of cinders') || WANDS[5];
  } else if (/Bureau|Comptroller/.test(j)) {
    base = RODS.find((w) => w.name === 'a rod of the aether lance') || RODS[2];
  } else if (/Lore|Chronic/.test(j)) {
    base = WANDS.find((w) => w.name === 'a wand of the rime-lance') || WANDS[6];
  } else if (/Seek/.test(j)) {
    base = WANDS.find((w) => w.name === 'a wand of the aether needle') || WANDS[1];
  } else if (b === 'healer' || /Healer|White Mage/.test(j)) {
    base = STAVES.find((w) => w.name === 'a staff of the second wind') || STAVES[7];
  } else if (b === 'bard' || /Bard/.test(j)) {
    base = WANDS.find((w) => w.name === 'a wand of the green lash') || WANDS[0];
  }
  if (!base) return false;
  const it = mintDevice(base, who);
  if (!it) return false;
  if (!who.kit.pack) who.kit.pack = [];
  who.kit.pack.push(it);
  who._issuedDevice = true;
  return true;
}

/**
 * What a brainy companion would draw from the pack this turn.
 * Bolts first, then a nova if the room is crowded, then a mend if someone is hurt.
 * Never blink, never reshape — those are not a clerk's to spend on a whim.
 */
export function pickFollowerDevice(who, opts = {}) {
  if (!who || !who.kit || !who.kit.pack) return null;
  const want = opts.want || null;
  let best = null;
  for (const it of who.kit.pack) {
    if (!it || !it.device) continue;
    const rdy = deviceReady(it);
    if (!rdy.ok) continue;
    const k = (it.effect && it.effect.kind) || '';
    if (k === 'blink' || k === 'polymorph' || k === 'map' || k === 'reveal') continue;
    if (want && k !== want) continue;
    if (k === 'nova' && opts.friendsInBlast) continue;
    if (k === 'mend' && opts.hurt === false) continue;
    if (k === 'bolt' && opts.noLine) continue;
    let rank = k === 'bolt' ? 4 : k === 'nova' ? 3 : k === 'mend' ? 2 : 0;
    if (k === 'mend' && opts.hurt) rank = 5;
    if (k === 'nova' && (opts.foesInBlast | 0) >= 2) rank = 5;
    if (!best || rank > best.rank) best = { it, rank, kind: k };
  }
  return best;
}

/** The ASCII mark a wand, staff or rod shows while it is out. */
export function deviceMark(it) {
  if (!it) return '-';
  if (it.glyph) return it.glyph;
  if (it.device === 'staff') return '_';
  if (it.device === 'rod') return '/';
  return '-';
}

/**
 * What the field should draw beside a follower: the wand they just raised,
 * or the ready device still in the pack, or the sling they joined with.
 */
export function brandishOf(who, turn = 0) {
  if (!who) return null;
  if (who._brandish) {
    if ((who._brandish.until | 0) && turn && turn >= (who._brandish.until | 0)) {
      who._brandish = null;
    } else if (who._brandish.glyph) {
      return who._brandish;
    }
  }
  const pack = (who.kit && who.kit.pack) || [];
  for (const it of pack) {
    if (it && it.device && deviceReady(it).ok) {
      return { glyph: deviceMark(it), color: it.color || '#66e0ff', kind: it.device };
    }
  }
  const hold = who.kit && who.kit.worn && who.kit.worn.hold;
  if (hold && hold.launcher) {
    return { glyph: hold.glyph || '}', color: hold.color || '#e8c268', kind: 'bow' };
  }
  return null;
}

/** Top up rounds when a brainy companion is in town and running low. */
export function restockBrainy(who) {
  if (!who || !who.kit) return 0;
  const bow = who.kit.worn && who.kit.worn.hold;
  if (!bow || !bow.launcher) return 0;
  const pack = who.kit.pack || [];
  let have = 0;
  for (const it of pack) {
    if (it && it.ammo === bow.launcher) have += it.count | 0;
  }
  if (have >= 6) return 0;
  const add = makeAmmo(bow.launcher, 8);
  if (!add) return 0;
  if ((who.purse | 0) >= 1) who.purse = (who.purse | 0) - 1;
  pack.push(add);
  who.kit.pack = pack;
  return 8;
}

/** Build a live party-member instance from a roster entry. */
export function makeCompanion(def, x = 0, y = 0) {
  const c = {
    id: def.id, name: def.name, job: def.job,
    glyph: def.glyph, color: def.color,
    hp: def.hp, hpMax: def.hp, atk: def.atk,
    baseHpMax: def.hp, baseAtk: def.atk,
    behavior: def.behavior,
    cooldown: def.cooldown || 0, cd: 0,
    heal: def.heal, bolt: def.bolt, range: def.range,
    blurb: def.blurb,
    planesServed: 0,
    promoted: !!def.id && /_p$/.test(def.id),
    kit: emptyKit(),
    accoutrements: [],
    livery: null,
    gifts: 0,
    x, y, alive: true,
  };
  rollTemper(c);
  if (isBrainy(c)) { armBrainy(c); applyFollowerKit(c); }
  return c;
}

/**
 * Who is drinking in this tavern? Seeded, so a given March always offers the
 * same face — you can leave and come back for them.
 */
export function tavernOffer(rng, exclude = []) {
  // v4.35b — A RARE COMPANION IS RARE, which this pool could not express: every
  // entry was equally likely, so a unique would have turned up exactly as often
  // as a footman. Rolled first and separately, at about one Seat in seven.
  const rare = COMPANIONS.filter((c) => c.rare && c.cost > 0 && !exclude.includes(c.id));
  if (rare.length && rng() < 0.14) {
    return rare[Math.floor(rng() * rare.length) % rare.length];
  }
  const pool = COMPANIONS.filter((c) => c.cost > 0 && !c.rare && !exclude.includes(c.id));
  if (!pool.length) return rare.length ? rare[0] : null;
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

// ---------------------------------------------------------------------------
// v6.84 — THE RETINUE FIGHTS. They were charging the nearest sprite and
// taking full blows like the rider with no horse and no plate. Twice to
// three times better, and they stay in YOUR fight, not a patrol across
// the room.
// ---------------------------------------------------------------------------

/** Manhattan tiles from the rider a follower will close inside. Past this they post. */
export const RETINUE_LEASH = 4;

/** Outgoing, in fifths: 5/2 is two-and-a-half. */
export const RETINUE_BLOW_N = 5;
export const RETINUE_BLOW_D = 2;
/** Incoming: 2/5 of the raw blow, then armour. */
export const RETINUE_SOAK_N = 2;
export const RETINUE_SOAK_D = 5;

export function inRiderFight(ex, ey, px, py, leash = RETINUE_LEASH) {
  return Math.abs((ex | 0) - (px | 0)) + Math.abs((ey | 0) - (py | 0)) <= (leash | 0);
}

export function retinueBlow(atk) {
  return Math.max(1, Math.round(((atk | 0) * RETINUE_BLOW_N) / RETINUE_BLOW_D));
}

export function retinueSoak(who, raw, files = 0) {
  const ac = followerKitLive(who).ac | 0;
  const mount = (who && who.mount) ? 1 : 0;
  // v6.97 — THE FILES TAKE A SHARE. A serjeant with men under him is
  // not a lone 20-hp sprite. Each pair of living files knocks a point
  // off the nick, capped so a full squad is sturdy, not immortal.
  const ranks = Math.min(3, Math.max(0, files | 0));
  const n = Math.round(((raw | 0) * RETINUE_SOAK_N) / RETINUE_SOAK_D)
    - Math.floor(ac / 2) - mount - ranks;
  return Math.max(1, n);
}

// ============================================================================
// v11.23 — HERALDIC MANTLING, ACCOUTREMENTS & RETAINER LIVERY (PAX/QOI)
//
// Retainers and companions wear the house livery: packed into a .pax archive
// carrying .qoi heraldic badges. Each companion can be invested with heraldic
// accoutrements (mantle, signet ring, pennon, baldric, gorget), raising their
// prestige, battle contribution, and loyalty drift.
// ============================================================================

export const ACCOUTREMENTS = {
  mantle: { id: 'mantle', name: 'Heraldic Mantle', prestige: 3, bonusAtk: 1, bonusAc: 2, bonusLoyalty: 5, glyph: 'Ω', desc: 'Embroidered livery mantle in the house tinctures' },
  signet: { id: 'signet', name: 'House Signet Ring', prestige: 4, bonusAtk: 0, bonusAc: 1, bonusLoyalty: 8, glyph: '§', desc: 'Engraved signet matrix sealing commissions and warrants' },
  pennon: { id: 'pennon', name: 'Livery Pennon', prestige: 2, bonusAtk: 2, bonusAc: 0, bonusLoyalty: 4, glyph: '¶', desc: 'Forked lance pennon displaying the party blazon' },
  baldric: { id: 'baldric', name: 'Embroidered Baldric', prestige: 2, bonusAtk: 1, bonusAc: 1, bonusLoyalty: 3, glyph: '¥', desc: 'Cross-shoulder sash bearing heraldic studs' },
  gorget: { id: 'gorget', name: 'Steel Gorget', prestige: 3, bonusAtk: 0, bonusAc: 3, bonusLoyalty: 2, glyph: 'U', desc: 'Polished throat guard stamped with house hallmark' },
};

function calcCRC32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c ^= bytes[i];
    for (let j = 0; j < 8; j++) {
      c = (c >>> 1) ^ (-(c & 1) & 0xedb88320);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function generateHeraldicBadgeQOI(charge = 'diamond', primaryRGB = [218, 165, 32], secondaryRGB = [178, 34, 34], w = 8, h = 8) {
  const pixels = w * h;
  const out = new Uint8Array(14 + pixels * 5 + 8);
  let p = 0;
  out[p++] = 0x71; out[p++] = 0x6f; out[p++] = 0x69; out[p++] = 0x66;
  out[p++] = (w >>> 24) & 0xff; out[p++] = (w >>> 16) & 0xff;
  out[p++] = (w >>> 8) & 0xff; out[p++] = w & 0xff;
  out[p++] = (h >>> 24) & 0xff; out[p++] = (h >>> 16) & 0xff;
  out[p++] = (h >>> 8) & 0xff; out[p++] = h & 0xff;
  out[p++] = 4;
  out[p++] = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let isCharge = false;
      if (charge === 'cross') {
        isCharge = (x === 3 || x === 4 || y === 3 || y === 4);
      } else if (charge === 'saltire') {
        isCharge = (Math.abs(x - y) <= 1 || Math.abs((w - 1 - x) - y) <= 1);
      } else if (charge === 'chevron') {
        isCharge = (Math.abs(y - Math.abs(x - 3.5)) <= 1);
      } else if (charge === 'pale') {
        isCharge = (x >= 2 && x <= 5);
      } else if (charge === 'fess') {
        isCharge = (y >= 2 && y <= 5);
      } else {
        isCharge = (Math.abs(x - 3.5) + Math.abs(y - 3.5) <= 3.5);
      }
      const c = isCharge ? primaryRGB : secondaryRGB;
      out[p++] = 0xff; // QOI_OP_RGBA
      out[p++] = c[0] & 0xff;
      out[p++] = c[1] & 0xff;
      out[p++] = c[2] & 0xff;
      out[p++] = (c[3] != null ? c[3] : 255) & 0xff;
    }
  }
  out[p++] = 0; out[p++] = 0; out[p++] = 0; out[p++] = 0;
  out[p++] = 0; out[p++] = 0; out[p++] = 0; out[p++] = 1;

  return out.subarray(0, p);
}

export function decodeHeraldicBadgeQOI(buf) {
  if (typeof globalThis !== 'undefined' && typeof globalThis.decodeQOI === 'function') {
    return globalThis.decodeQOI(buf);
  }
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  if (b[0] !== 0x71 || b[1] !== 0x6f || b[2] !== 0x69 || b[3] !== 0x66) {
    throw new Error('not a QOI file');
  }
  const w = ((b[4] << 24) | (b[5] << 16) | (b[6] << 8) | b[7]) >>> 0;
  const h = ((b[8] << 24) | (b[9] << 16) | (b[10] << 8) | b[11]) >>> 0;
  const n = w * h;
  const rgba = new Uint8ClampedArray(n * 4);
  let px = 0;
  let i = 14;
  const end = b.length - 8;
  let pr = 0, pg = 0, pb = 0, pa = 255;
  const index = new Uint8Array(64 * 4);
  while (px < n && i < end) {
    const b0 = b[i++];
    if (b0 === 0xfe) {
      pr = b[i++]; pg = b[i++]; pb = b[i++];
    } else if (b0 === 0xff) {
      pr = b[i++]; pg = b[i++]; pb = b[i++]; pa = b[i++];
    } else if ((b0 & 0xc0) === 0x00) {
      const at = (b0 & 0x3f) * 4;
      pr = index[at]; pg = index[at + 1]; pb = index[at + 2]; pa = index[at + 3];
    } else if ((b0 & 0xc0) === 0x40) {
      pr = (pr + ((b0 >> 4) & 0x03) - 2) & 255;
      pg = (pg + ((b0 >> 2) & 0x03) - 2) & 255;
      pb = (pb + (b0 & 0x03) - 2) & 255;
    } else if ((b0 & 0xc0) === 0x80) {
      const b1 = b[i++];
      const vg = (b0 & 0x3f) - 32;
      pr = (pr + vg - 8 + ((b1 >> 4) & 0x0f)) & 255;
      pg = (pg + vg) & 255;
      pb = (pb + vg - 8 + (b1 & 0x0f)) & 255;
    } else if ((b0 & 0xc0) === 0xc0) {
      const run = (b0 & 0x3f) + 1;
      for (let r = 0; r < run && px < n; r++) {
        rgba[px * 4] = pr; rgba[px * 4 + 1] = pg; rgba[px * 4 + 2] = pb; rgba[px * 4 + 3] = pa;
        px++;
      }
      continue;
    }
    const idxPos = ((pr * 3 + pg * 5 + pb * 7 + pa * 11) % 64) * 4;
    index[idxPos] = pr; index[idxPos + 1] = pg; index[idxPos + 2] = pb; index[idxPos + 3] = pa;
    rgba[px * 4] = pr; rgba[px * 4 + 1] = pg; rgba[px * 4 + 2] = pb; rgba[px * 4 + 3] = pa;
    px++;
  }
  return { width: w, height: h, rgba };
}

export function packHeraldicLiveryPAX(name, dataBytes) {
  const data = dataBytes instanceof Uint8Array ? dataBytes : new Uint8Array(dataBytes);
  const entryName = `house/${name}`;
  const nameBytes = new TextEncoder().encode(entryName);
  const fileLen = data.length;
  const crc = calcCRC32(data);

  const localLen = 30 + nameBytes.length + fileLen;
  const centralLen = 46 + nameBytes.length;
  const totalLen = localLen + centralLen + 22;

  const buf = new Uint8Array(totalLen);
  const dv = new DataView(buf.buffer);

  // Local header
  dv.setUint32(0, 0x04034b50, true);
  dv.setUint16(4, 10, true);
  dv.setUint16(6, 0, true);
  dv.setUint16(8, 0, true);
  dv.setUint32(10, 0, true);
  dv.setUint32(14, crc, true);
  dv.setUint32(18, fileLen, true);
  dv.setUint32(22, fileLen, true);
  dv.setUint16(26, nameBytes.length, true);
  dv.setUint16(28, 0, true);
  buf.set(nameBytes, 30);
  buf.set(data, 30 + nameBytes.length);

  // Central directory header
  const cOff = localLen;
  dv.setUint32(cOff + 0, 0x02014b50, true);
  dv.setUint16(cOff + 4, 20, true);
  dv.setUint16(cOff + 6, 10, true);
  dv.setUint16(cOff + 8, 0, true);
  dv.setUint16(cOff + 10, 0, true);
  dv.setUint32(cOff + 12, 0, true);
  dv.setUint32(cOff + 16, crc, true);
  dv.setUint32(cOff + 20, fileLen, true);
  dv.setUint32(cOff + 24, fileLen, true);
  dv.setUint16(cOff + 28, nameBytes.length, true);
  dv.setUint16(cOff + 30, 0, true);
  dv.setUint16(cOff + 32, 0, true);
  dv.setUint16(cOff + 34, 0, true);
  dv.setUint16(cOff + 36, 0, true);
  dv.setUint32(cOff + 38, 0, true);
  dv.setUint32(cOff + 42, 0, true);
  buf.set(nameBytes, cOff + 46);

  // End of Central Directory
  const eOff = localLen + centralLen;
  dv.setUint32(eOff + 0, 0x06054b50, true);
  dv.setUint16(eOff + 4, 0, true);
  dv.setUint16(eOff + 6, 0, true);
  dv.setUint16(eOff + 8, 1, true);
  dv.setUint16(eOff + 10, 1, true);
  dv.setUint32(eOff + 12, centralLen, true);
  dv.setUint32(eOff + 16, localLen, true);
  dv.setUint16(eOff + 20, 0, true);

  return buf;
}

export function extractHeraldicLiveryPAX(paxBytes, memberName) {
  const b = paxBytes instanceof Uint8Array ? paxBytes : new Uint8Array(paxBytes);
  let eocd = -1;
  for (let i = b.length - 22; i >= 0; i--) {
    if (b[i] === 0x50 && b[i + 1] === 0x4b && b[i + 2] === 0x05 && b[i + 3] === 0x06) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('not a valid PAX archive');
  const count = b[eocd + 10] | (b[eocd + 11] << 8);
  let p = (b[eocd + 16] | (b[eocd + 17] << 8) | (b[eocd + 18] << 16) | (b[eocd + 19] << 24)) >>> 0;
  for (let n = 0; n < count; n++) {
    if (b[p] !== 0x50 || b[p + 1] !== 0x4b || b[p + 2] !== 0x01 || b[p + 3] !== 0x02) break;
    const compSize = (b[p + 20] | (b[p + 21] << 8) | (b[p + 22] << 16) | (b[p + 23] << 24)) >>> 0;
    const nameLen = b[p + 28] | (b[p + 29] << 8);
    const extraLen = b[p + 30] | (b[p + 31] << 8);
    const commentLen = b[p + 32] | (b[p + 33] << 8);
    const localOff = (b[p + 42] | (b[p + 43] << 8) | (b[p + 44] << 16) | (b[p + 45] << 24)) >>> 0;
    let name = '';
    for (let k = 0; k < nameLen; k++) name += String.fromCharCode(b[p + 46 + k]);
    if (name === memberName || name === `house/${memberName}` || name.endsWith(`/${memberName}`)) {
      const lo = localOff;
      const loNameLen = b[lo + 26] | (b[lo + 27] << 8);
      const loExtraLen = b[lo + 28] | (b[lo + 29] << 8);
      const start = lo + 30 + loNameLen + loExtraLen;
      return b.subarray(start, start + compSize);
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  return null;
}

export function equipAccoutrement(c, accoutrementId) {
  if (!c) return null;
  const item = ACCOUTREMENTS[accoutrementId];
  if (!item) return null;
  if (!Array.isArray(c.accoutrements)) c.accoutrements = [];
  if (c.accoutrements.some((a) => a && a.id === accoutrementId)) return item;
  c.accoutrements.push({ ...item });
  applyFollowerKit(c);
  return item;
}

export function removeAccoutrement(c, accoutrementId) {
  if (!c || !Array.isArray(c.accoutrements)) return false;
  const idx = c.accoutrements.findIndex((a) => a && a.id === accoutrementId);
  if (idx < 0) return false;
  c.accoutrements.splice(idx, 1);
  applyFollowerKit(c);
  return true;
}

export function companionPrestige(c) {
  if (!c) return 0;
  let p = (c.rung || 0) * 2 + (c.cost || 0);
  if (c.promoted) p += 5;
  if (Array.isArray(c.accoutrements)) {
    for (const a of c.accoutrements) {
      if (a) p += (a.prestige || 0);
    }
  }
  return p;
}

export function selfCheck() {
  const problems = [];
  if (retinueBlow(4) !== 10) problems.push(`retinueBlow(4) is ${retinueBlow(4)}, want 10 (2.5×)`);
  if (retinueBlow(3) !== 8) problems.push(`a footman's blow is ${retinueBlow(3)}, want 8`);
  if (retinueSoak(null, 10) !== 4) problems.push(`soak of 10 is ${retinueSoak(null, 10)}, want 4`);
  if (retinueSoak({ kit: { worn: { body: { bonuses: { ac: 4 } } } } }, 10) !== 2) {
    problems.push('armour did not take the edge off a retinue blow');
  }
  if (retinueSoak({ mount: { id: 'cob' } }, 5) !== 1) {
    problems.push('a mounted man still took a full nick');
  }
  if (retinueSoak(null, 10, 2) !== 2) {
    problems.push('the files did not take a share of the blow');
  }
  {
    const foot = makeCompanion(COMPANION_BY_ID.footman);
    const body = { bonuses: { ac: 4, hp: 10, dmg: 3 }, slotType: 'body', name: 'a test coat' };
    foot.kit.worn.body = body;
    applyFollowerKit(foot);
    if (foot.atk !== foot.baseAtk + 3) problems.push('a coat\'s bite did not land on the blow');
    if (foot.hpMax !== foot.baseHpMax + 10) problems.push('a coat\'s blood did not raise the bar');
    foot.mount = { id: 'cob', hp: 24, momMax: 4 };
    foot._mountHp = 4;
    applyFollowerKit(foot);
    if (foot.hpMax !== foot.baseHpMax + 10 + 4) {
      problems.push('putting a coat on after the cob wiped the horse\'s blood');
    }
    if (followerFightingPower(foot) !== (foot.baseAtk + 3 + 4 + Math.floor(10 / 3))) {
      problems.push('the pane double-counted a coat, or missed it');
    }
  }
  if (!inRiderFight(4, 0, 0, 0)) problems.push('a foe at four is still the rider\'s fight');
  if (inRiderFight(5, 0, 0, 0)) problems.push('a foe at five is a patrol, not the rider\'s fight');
  {
    if (!isBrainy({ job: 'Magus', behavior: 'mage' })) problems.push('a magus is not brainy');
    if (isBrainy({ job: 'Retainer', behavior: 'skirmish' })) problems.push('a footman was called brainy');
    const mage = makeCompanion(COMPANION_BY_ID.hedgewizard);
    if (!mage.temper) problems.push('a magus got no temperament');
    if (!TEMPER_LINE[mage.temper]) problems.push('temperament is not one of the three');
    const bow = mage.kit && mage.kit.worn && mage.kit.worn.hold;
    if (!bow || bow.launcher !== 'shot') problems.push('a magus did not bring a sling');
    const rounds = (mage.kit.pack || []).some((it) => it && it.ammo === 'shot' && (it.count | 0) > 0);
    if (!rounds) problems.push('a magus brought a sling and no shot');
    const wand = (mage.kit.pack || []).find((it) => it && it.device === 'wand');
    if (!wand) problems.push('a magus joined without a wand in the pack');
    const drawn = pickFollowerDevice(mage);
    if (!drawn || drawn.kind !== 'bolt') problems.push('a magus would not draw the wand to zap');
    const mark = brandishOf(mage);
    if (!mark || mark.kind !== 'wand') problems.push('a magus does not brandish the wand');
    const clerk = makeCompanion(COMPANION_BY_ID.underclerk);
    const latch = clerk.kit && clerk.kit.worn && clerk.kit.worn.hold;
    if (!latch || latch.launcher !== 'bolt') problems.push('a clerk did not bring a latch-bow');
    const rod = (clerk.kit.pack || []).find((it) => it && it.device === 'rod');
    if (!rod) problems.push('a clerk joined without a rod in the pack');
    const clerkDraw = pickFollowerDevice(clerk);
    if (!clerkDraw || clerkDraw.kind !== 'bolt') problems.push('a clerk would not zap the aether lance');
    const healer = makeCompanion(COMPANION_BY_ID.chirurgeon);
    const staff = (healer.kit.pack || []).find((it) => it && it.device === 'staff');
    if (!staff) problems.push('a chirurgeon joined without a staff in the pack');
    const mend = pickFollowerDevice(healer, { hurt: true });
    if (!mend || mend.kind !== 'mend') problems.push('a chirurgeon would not raise the staff to mend');
    const foot = makeCompanion(COMPANION_BY_ID.footman);
    if (foot.kit.worn.hold && foot.kit.worn.hold.launcher) {
      problems.push('a footman was issued a bow he did not ask for');
    }
    const seen = new Set();
    for (const d of COMPANIONS) {
      const c = makeCompanion(d);
      seen.add(c.temper);
    }
    if (seen.size < 2) problems.push('every companion rolled the same temperament');
  }
  {
    // v11.23 Heraldic Accoutrements, QOI badges & PAX packaging
    if (!ACCOUTREMENTS.mantle || !ACCOUTREMENTS.signet || !ACCOUTREMENTS.gorget) {
      problems.push('ACCOUTREMENTS dictionary missing core items');
    }
    const qoi = generateHeraldicBadgeQOI('cross', [255, 215, 0], [139, 0, 0], 8, 8);
    if (!qoi || qoi.length < 22 || qoi[0] !== 0x71 || qoi[1] !== 0x6f || qoi[2] !== 0x69 || qoi[3] !== 0x66) {
      problems.push('generateHeraldicBadgeQOI failed to produce valid QOI header');
    }
    const dec = decodeHeraldicBadgeQOI(qoi);
    if (!dec || dec.width !== 8 || dec.height !== 8 || dec.rgba.length !== 256) {
      problems.push('decodeHeraldicBadgeQOI failed to decode 8x8 badge');
    }
    const pax = packHeraldicLiveryPAX('lion_heraldry.qoi', qoi);
    if (!pax || pax.length < 50 || pax[0] !== 0x50 || pax[1] !== 0x4b) {
      problems.push('packHeraldicLiveryPAX failed to produce valid ZIP header');
    }
    const extracted = extractHeraldicLiveryPAX(pax, 'lion_heraldry.qoi');
    if (!extracted || extracted.length !== qoi.length) {
      problems.push('extractHeraldicLiveryPAX failed to recover exact badge bytes');
    }
    const foot = makeCompanion(COMPANION_BY_ID.footman);
    const initialAtk = foot.atk;
    const initialPrestige = companionPrestige(foot);
    equipAccoutrement(foot, 'mantle');
    if (foot.atk !== initialAtk + ACCOUTREMENTS.mantle.bonusAtk) {
      problems.push('heraldic mantle failed to augment companion attack');
    }
    if (companionPrestige(foot) !== initialPrestige + ACCOUTREMENTS.mantle.prestige) {
      problems.push('heraldic mantle failed to augment companion prestige');
    }
    removeAccoutrement(foot, 'mantle');
    if (foot.atk !== initialAtk) {
      problems.push('removing heraldic mantle failed to restore base attack');
    }
  }
  return problems;
}
