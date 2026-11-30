// ============================================================================
// ORTHOGONAL MAGIC — fifty years of tabletop, read for what the cavalier is NOT.
//
// v4.30. Asked for directly:
//
//   *"do a scan of ways that the other non cavalier spell systems might be so
//    alien that theyre orthogonal to cavalier charge-spells in fun ways, and
//    do that by checking the entirety of table top RPGs on the stale and
//    current internet 1974 to current"*
//
// ── FIRST, WHAT THE CAVALIER'S MAGIC ACTUALLY IS ──────────────────────────
// Six spells. Charged by MOMENTUM, so it requires a horse and a road. Spent
// from ESSENCE, a currency you carry. Aimed down a LANE, so it is directional
// and geometric. Fired NOW, resolved NOW. Available always, if you can pay.
//
// That is five axes: FUEL, PREREQUISITE, SHAPE, TIMING, AVAILABILITY. A
// follower's magic is orthogonal exactly to the degree that it inverts one of
// them — and the survey below is a hunt for inversions that are FUN rather
// than merely different.
//
// ── THE SURVEY (1974 → now), by the axis each one inverts ─────────────────
//
// TIMING — when the decision is made
//   D&D (1974) VANCIAN         prepared in the morning, spent, gone. The choice
//                              happens before the situation exists.
//   Blades in the Dark (2015)  FLASHBACK. You declare the preparation AFTER
//                              you needed it, and it was always true. The most
//                              genuinely alien timing in the medium.
//   Earthdawn (1993)           THREADS woven over several rounds before the
//                              effect exists at all. A ritual with a window.
//   Ars Magica (1987)          ritual castings measured in hours and seasons.
//
// FUEL — what it costs
//   Call of Cthulhu (1981)     SANITY and POW, permanently. It never comes back.
//   Shadowrun (1989)           DRAIN: the spell wounds the caster.
//   Tunnels & Trolls (1975)    STR, the same stat you fight with.
//   Unknown Armies (1998)      CHARGES earned by performing a TABOO — you must
//                              do a specific strange thing to be able to cast.
//   Sorcerer (2001)            the demon has NEEDS and you must feed them.
//   Changeling (1995)          Glamour harvested from other people's dreams.
//   The One Ring (2011)        SHADOW: using it corrupts you by degrees.
//
// WITNESSES — who is watching
//   Mage: the Ascension (1993)  PARADOX. Vulgar magic in front of sleepers
//                              backfires. The audience is the cost.
//   Exalted (2001)             the ANIMA BANNER: using power makes you visible,
//                              and visibility is a political fact.
//   Chivalry & Sorcery (1977)  guild licence and social standing gate what you
//                              are permitted to cast at all.
//
// SHAPE — what it can touch
//   Nobilis (1999)             ESTATES: you may only affect the thing you are
//                              the embodiment of. Total domain restriction.
//   Ars Magica (1987)          TECHNIQUE x FORM: a verb-noun grid, improvised.
//   RuneQuest (1978)           spirit magic you must first DEFEAT in spirit
//                              combat, then bind, then carry.
//   Numenera (2013)            CYPHERS: one-use found objects, no list at all.
//   Into the Odd / Electric
//     Bastionland (2018-20)    ARCANA: an item that does one strange thing,
//                              no roll, no cost, and that is the whole system.
//
// AVAILABILITY — whether you get to choose
//   Maze Rats / Knave (2017-18) the spell list is REROLLED every day.
//   Dungeon Crawl Classics (2012) MERCURIAL magic: each caster's version of a
//                              spell is unique and mutates on a bad roll.
//   Warhammer FRP (1986)       miscast tables on doubles; the dice punish.
//   Everway (1995)             a fortune DECK rather than dice.
//   Rolemaster (1980)          critical and fumble charts as the real system.
//
// ── WHAT WAS TAKEN, AND WHY THOSE ─────────────────────────────────────────
// Seven axes, chosen because this game ALREADY TRACKS the thing each one keys
// off, so none of them is a bolt-on:
//
//   1. WITNESSES     `conspicuity()` has existed since v2.21 and only ever fed
//                    reputation. Paradox gives it teeth.
//   2. TABOO         the game tracks kills, thefts, turns in darkness, and
//                    whether you have written anything down.
//   3. FLASHBACK     the Quartermaster's blurb is literally "I can account for
//                    anything. That is not the same as it being accounted for."
//   4. DOMAIN        the Roll of names already exists (`heraldry`, `patent`).
//   5. DAILY REROLL  a plane is a day; the satchel can differ per plane.
//   6. PERMANENT     the chirurgeon's blood already does not return this plane.
//   7. BOUND         the dogs must be fed, and `fodder.js` is right there.
//
// Rejected on purpose: dice-fumble charts (this game has no dice the player
// sees), verb-noun grids (a second spell UI is a second game), and card decks
// (nothing else in the project is card-driven, so it would read as a guest).
// ============================================================================

/** The five axes the cavalier's own magic sits on, for comparison. */
export const CAVALIER_AXES = {
  fuel: 'momentum and essence',
  prerequisite: 'a horse and a road',
  shape: 'a lane, aimed',
  timing: 'now, resolved now',
  availability: 'always, if you can pay',
};

/**
 * THE ORTHOGONAL AXES, each with the tabletop lineage it came from and the
 * ONE fact in this game it keys off. `keys` is load-bearing: an axis that does
 * not read something the game already tracks is a bolt-on, and reads as one.
 */
export const AXES = {
  witnesses: {
    name: 'Vulgar working',
    inverts: 'availability',
    lineage: 'Mage: the Ascension (1993) Paradox; Exalted (2001) anima banner',
    keys: 'conspicuity — how visible the riding already is',
    note: 'Works better unobserved and BACKFIRES in a crowd. The cavalier’s '
        + 'magic does not care who is looking; this cares about nothing else.',
  },
  taboo: {
    name: 'Charged working',
    inverts: 'fuel',
    lineage: 'Unknown Armies (1998) schools and taboos',
    keys: 'what the follower has actually been doing',
    note: 'You cannot cast it because you want to. You can cast it because you '
        + 'did the strange specific thing that charges it.',
  },
  flashback: {
    name: 'Retroactive working',
    inverts: 'timing',
    lineage: 'Blades in the Dark (2015) flashbacks',
    keys: 'coin, and whether the party ever passed a Seat',
    note: 'Declared AFTER it was needed, and it was always true. Costs coin, '
        + 'because the requisition really was filed and really was paid for.',
  },
  domain: {
    name: 'Estate working',
    inverts: 'shape',
    lineage: 'Nobilis (1999) Estates; Ars Magica Form restrictions',
    keys: 'the Roll — whether the thing has a NAME',
    note: 'Only affects what is on the roll. Nameless things are invisible to '
        + 'it, which makes NAMING a tactical act.',
  },
  satchel: {
    name: 'Rerolled working',
    inverts: 'availability',
    lineage: 'Maze Rats / Knave (2017-18) daily spell generation; DCC mercurial magic',
    keys: 'the plane seed — a plane is a day',
    note: 'The satchel is different on every plane and nobody chooses what is '
        + 'in it. Planning is replaced by improvising with what turned up.',
  },
  permanent: {
    name: 'Spent working',
    inverts: 'fuel',
    lineage: 'Call of Cthulhu (1981) POW loss; The One Ring (2011) Shadow',
    keys: 'the follower’s own maximum, not their current',
    note: 'The cost does not come back. Not this plane, not at a Seat. It is '
        + 'the only thing in this game that takes something permanently.',
  },
  bound: {
    name: 'Bound working',
    inverts: 'prerequisite',
    lineage: 'RuneQuest (1978) spirit binding; Sorcerer (2001) demon needs',
    keys: 'the larder — what is in the fodder bag',
    note: 'The thing that does the work is not the caster and has its own '
        + 'appetite. Feed it or it does not come.',
  },
};

/** Which axis each school rides on, and the taboo or gate that goes with it. */
export const SCHOOL_AXIS = {
  chirurgy:   { axis: 'permanent',
                gate: 'her own maximum falls by one each time; it does not return' },
  hedgecraft: { axis: 'satchel',
                gate: 'three cantrips, rerolled every plane, and he does not choose them' },
  plainsong:  { axis: 'witnesses',
                gate: 'a crowd helps him and a fight ruins him — the opposite of vulgar' },
  ironwork:   { axis: 'flashback',
                gate: 'he shod her before you left; it costs coin and it was always true' },
  beastspeech: { axis: 'bound',
                gate: 'the dogs eat first. No meat in the bag, no dogs' },
  precedent:  { axis: 'domain',
                gate: 'only what is on the roll — a thing with no name cannot be cited' },
  lamplight:  { axis: 'taboo',
                gate: 'charges in the dark. A lamplighter who never sees dark has nothing' },
  larceny:    { axis: 'witnesses',
                gate: 'only works while nobody in the riding is looking at him' },
  drill:      { axis: 'taboo',
                gate: 'charges by holding formation — steps out of post and it is gone' },
  vault:      { axis: 'flashback', gate: 'borrows the rider’s speed, spent before the leap' },
};

/**
 * IS THE AXIS SATISFIED? Returns `{ ok, why, bonus }`.
 *
 * `state` carries the facts each axis keys off. A missing fact reads as
 * "unknown", and unknown must never block — a follower silently doing nothing
 * because the caller forgot a field is exactly the bug this whole release is
 * about.
 */
export function axisAllows(school, state = {}) {
  const link = SCHOOL_AXIS[school];
  if (!link) return { ok: true, why: '', bonus: 1 };

  switch (link.axis) {
    case 'witnesses': {
      const seen = state.conspicuity | 0;
      if (school === 'larceny') {
        // Larceny is the vulgar case: being watched ruins it.
        if (seen >= 6) {
          return { ok: false, bonus: 1,
                   why: 'Too many eyes on the riding. He will wait.' };
        }
        return { ok: true, why: '', bonus: seen <= 2 ? 1.25 : 1 };
      }
      // Plainsong is the INVERSION of the inversion: an audience helps.
      return { ok: true, why: '', bonus: 1 + Math.min(0.5, seen * 0.06) };
    }

    case 'taboo': {
      const charged = state.taboo != null ? (state.taboo | 0) : 1;
      if (charged <= 0) {
        return { ok: false, bonus: 1,
                 why: school === 'lamplight'
                   ? 'Nothing has been dark enough for long enough.'
                   : 'The formation has not held long enough to be worth anything.' };
      }
      return { ok: true, why: '', bonus: 1 + Math.min(0.6, charged * 0.1) };
    }

    case 'flashback': {
      const coin = state.coin != null ? (state.coin | 0) : 99;
      const cost = 2;
      if (coin < cost) {
        return { ok: false, bonus: 1,
                 why: `It was requisitioned, and requisitions cost ${cost} coin.` };
      }
      return { ok: true, why: '', bonus: 1, spendCoin: cost };
    }

    case 'domain': {
      if (state.named === false) {
        return { ok: false, bonus: 1,
                 why: 'It is not on any roll. There is nothing to cite.' };
      }
      return { ok: true, why: '', bonus: 1 };
    }

    case 'satchel':
      return { ok: true, why: '', bonus: 1 };

    case 'permanent': {
      // She will not spend her last. The floor is the same third `intentFor`
      // uses, stated once here so both agree.
      //
      // A MISSING FACT NEVER BLOCKS — the rule the self-check found this
      // clause breaking, and the exact bug this whole release is about: an
      // absent `casterHpMax` read as zero and stopped every chirurgeon in the
      // game from working, silently.
      const hpMax = state.casterHpMax != null ? (state.casterHpMax | 0) : 99;
      if (hpMax <= 6) {
        return { ok: false, bonus: 1,
                 why: 'There is not enough of her left to spend any more of it.' };
      }
      return { ok: true, why: '', bonus: 1, permanentCost: 1 };
    }

    case 'bound': {
      const meat = state.meat != null ? (state.meat | 0) : 1;
      if (meat <= 0) {
        return { ok: false, bonus: 1,
                 why: 'The dogs eat first. There is nothing in the bag for them.' };
      }
      return { ok: true, why: '', bonus: 1, spendMeat: 1 };
    }

    default:
      return { ok: true, why: '', bonus: 1 };
  }
}

/** The line the Company page shows: what makes this person's magic strange. */
export function axisLine(school) {
  const link = SCHOOL_AXIS[school];
  if (!link) return '';
  const ax = AXES[link.axis];
  if (!ax) return '';
  return `${ax.name} — ${link.gate}`;
}

/**
 * THE SATCHEL, rerolled every plane.
 *
 * Maze Rats' idea, and the reason it is worth having here: the hedge-wizard
 * stops being "a worse cavalier" and becomes somebody who is improvising with
 * whatever turned up this morning. Nobody chooses these, including him.
 */
export const CANTRIPS = [
  { id: 'bolt',     name: 'a plain bolt',        kind: 'harm',   power: 5 },
  { id: 'snare',    name: 'a clinging snare',    kind: 'hold',   power: 3 },
  { id: 'gutter',   name: 'a guttering',         kind: 'blind',  power: 2 },
  { id: 'ward',     name: 'a scrap of ward',     kind: 'ward',   power: 4 },
  { id: 'lift',     name: 'a lifting word',      kind: 'move',   power: 3 },
  { id: 'sour',     name: 'a souring',           kind: 'weaken', power: 4 },
  { id: 'spark',    name: 'a spark that spreads', kind: 'chain', power: 4 },
  { id: 'thicken',  name: 'a thickening of air', kind: 'slow',   power: 3 },
  { id: 'call',     name: 'a small calling',     kind: 'lure',   power: 2 },
  { id: 'unpick',   name: 'an unpicking',        kind: 'sunder', power: 6 },
];

function mix(seed, a, b) {
  let x = (seed >>> 0) ^ (Math.imul(a | 0, 374761393) >>> 0)
                      ^ (Math.imul(b | 0, 668265263) >>> 0);
  x = Math.imul(x, 2246822519) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 3266489917) >>> 0;
  x ^= x >>> 13;
  return x >>> 0;
}

/** Three cantrips for this plane, and no two the same. */
export function satchelFor(seed, depth, who) {
  const out = [];
  const salt = (who || '').length;
  for (let i = 0; out.length < 3 && i < 40; i++) {
    const c = CANTRIPS[mix(seed, depth * 31 + i, salt + 7) % CANTRIPS.length];
    if (!out.some((x) => x.id === c.id)) out.push(c);
  }
  return out;
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];

  // EVERY AXIS INVERTS ONE OF THE CAVALIER'S FIVE, NAMES ITS LINEAGE, AND
  // KEYS OFF SOMETHING THIS GAME ALREADY TRACKS. The third is the one that
  // matters: an axis that reads nothing real is a bolt-on and reads as one.
  const five = Object.keys(CAVALIER_AXES);
  for (const [id, ax] of Object.entries(AXES)) {
    if (five.indexOf(ax.inverts) < 0) problems.push(`${id} inverts "${ax.inverts}", which is not an axis`);
    if (!/\(\d{4}/.test(ax.lineage)) problems.push(`${id} names no dated lineage`);
    if (!ax.keys) problems.push(`${id} keys off nothing the game tracks`);
    if (!ax.note) problems.push(`${id} does not say what makes it strange`);
  }
  // And between them they must invert MORE THAN ONE axis, or they are all the
  // same idea wearing seven hats.
  const inverted = new Set(Object.values(AXES).map((a) => a.inverts));
  if (inverted.size < 4) problems.push(`the seven axes only invert ${inverted.size} things`);

  // EVERY SCHOOL RIDES ON AN AXIS THAT EXISTS, and says what its gate is.
  for (const [school, link] of Object.entries(SCHOOL_AXIS)) {
    if (!AXES[link.axis]) problems.push(`${school} rides on "${link.axis}", which is not an axis`);
    if (!link.gate) problems.push(`${school} has no gate`);
    if (!axisLine(school)) problems.push(`${school} has no line for the Company page`);
  }

  // THE GATES ACTUALLY GATE. Each one must be able to say no, and the refusal
  // must name the reason — the rule every pane in this game follows.
  const refusals = [
    ['larceny', { conspicuity: 9 }],
    ['lamplight', { taboo: 0 }],
    ['ironwork', { coin: 0 }],
    ['precedent', { named: false }],
    ['beastspeech', { meat: 0 }],
  ];
  for (const [school, state] of refusals) {
    const r = axisAllows(school, state);
    if (r.ok) problems.push(`${school} could not be stopped by its own gate`);
    else if (!r.why) problems.push(`${school} refused without saying why`);
  }

  // AND A MISSING FACT NEVER BLOCKS. A follower silently doing nothing because
  // the caller forgot a field is the exact bug this release exists to end.
  for (const school of Object.keys(SCHOOL_AXIS)) {
    const r = axisAllows(school, {});
    if (!r.ok) problems.push(`${school} refused on an empty state — a missing fact blocked it`);
  }

  // PLAINSONG IS THE INVERSION OF THE INVERSION: a crowd HELPS him, where it
  // ruins the thief. If these ever agree, one of them is pointless.
  {
    const quiet = axisAllows('plainsong', { conspicuity: 0 });
    const crowd = axisAllows('plainsong', { conspicuity: 8 });
    if (!(crowd.bonus > quiet.bonus)) problems.push('an audience did not help the skald');
    const thiefQuiet = axisAllows('larceny', { conspicuity: 0 });
    const thiefCrowd = axisAllows('larceny', { conspicuity: 9 });
    if (!thiefQuiet.ok || thiefCrowd.ok) problems.push('the thief was not ruined by a crowd');
  }

  // THE SATCHEL IS REROLLED PER PLANE, and holds three distinct cantrips.
  {
    const a = satchelFor(99, 1, 'hedgewizard');
    const b = satchelFor(99, 2, 'hedgewizard');
    if (a.length !== 3) problems.push(`a satchel held ${a.length} cantrips`);
    if (new Set(a.map((c) => c.id)).size !== a.length) problems.push('a satchel held a duplicate');
    if (a.map((c) => c.id).join() === b.map((c) => c.id).join()) {
      problems.push('the satchel was the same on two different planes');
    }
    if (satchelFor(99, 1, 'x').map((c) => c.id).join()
        !== satchelFor(99, 1, 'x').map((c) => c.id).join()) {
      problems.push('the satchel was not deterministic');
    }
    // And the mill must reach most of the list over a run.
    const seen = new Set();
    for (let d = 0; d < 27; d++) for (const c of satchelFor(5, d, 'w')) seen.add(c.id);
    if (seen.size < 6) problems.push(`a whole run only ever offered ${seen.size} cantrips`);
  }

  // THE PERMANENT COST IS PERMANENT — it comes back as a cost, not a loan.
  {
    const r = axisAllows('chirurgy', { casterHpMax: 20 });
    if (!r.ok || !(r.permanentCost > 0)) problems.push('chirurgy cost nothing permanent');
    const done = axisAllows('chirurgy', { casterHpMax: 4 });
    if (done.ok) problems.push('a chirurgeon spent past the end of herself');
  }
  return problems;
}
