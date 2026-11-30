// ============================================================================
// LAYOUTS & TRICKS — the dungeon's bad manners.
//
// ── LINEAGE (register only; no names, text, maps or stats taken) ───────────
// Iron Crown Enterprises' Middle-earth modules were, mechanically, a school of
// *keyed-map design*: every site had an archetype (a ruined watchtower, a
// barrow field, a delved gallery behind a cataract), and every archetype came
// with a page of sneaky business — the concealed door that only opens if you
// do the specific thing, the corridor that loops back and lies about it, the
// treasure that is bait, the floor that is not a floor.
//
// This module takes that *practice* and makes it procedural. Names, places and
// text are entirely this game's own; what is borrowed is the habit of giving a
// generated level an archetype and then betraying the player inside it.
//
// Everything here is ADDITIVE and probabilistic: a plane rolls an archetype and
// a couple of tricks. Nothing is guaranteed, so nothing becomes rote.
// ============================================================================

// ---------------------------------------------------------------------------
// LAYOUT ARCHETYPES — bias the cellular generator, and name what you made.
//
// `fill` seeds the automaton (lower = more open riding room), `smooth` is the
// number of smoothing passes, `secretMult` scales hidden-wall density.
// ---------------------------------------------------------------------------
export const LAYOUTS = [
  { id: 'openfield',  name: 'Open Field',
    fill: 0.42, smooth: 5, secretMult: 0.8, weight: 3,
    blurb: 'Room to build speed, and nowhere to hide when you cannot.' },
  { id: 'watchtower', name: 'Ruined Watch-Tower',
    fill: 0.50, smooth: 4, secretMult: 1.3, weight: 2,
    blurb: 'Somebody built here to see a long way. They stopped watching.' },
  { id: 'barrowfield', name: 'Barrow Field',
    fill: 0.47, smooth: 4, secretMult: 1.8, weight: 2,
    blurb: 'Mounds in rows. Most are graves. Most.' },
  { id: 'gallery',    name: 'Delved Gallery',
    fill: 0.54, smooth: 3, secretMult: 1.5, weight: 2,
    blurb: 'Long straight cuttings. A charge here has nowhere to turn.' },
  { id: 'cliffstair', name: 'Cliff Stair',
    fill: 0.56, smooth: 3, secretMult: 1.0, weight: 1,
    blurb: 'Switchbacks against a drop. Momentum is a liability.' },
  { id: 'fordkeep',   name: 'Ford-Keep',
    fill: 0.45, smooth: 5, secretMult: 1.1, weight: 2,
    blurb: 'A crossing somebody fortified, badly, a long time ago.' },
  { id: 'cataract',   name: 'Cataract Cave',
    fill: 0.52, smooth: 4, secretMult: 2.0, weight: 1,
    blurb: 'Water cut this. Water hid things in it.' },
  { id: 'warren',     name: 'Warren',
    fill: 0.58, smooth: 3, secretMult: 1.6, weight: 1,
    blurb: 'Dug by something with no interest in straight lines.' },
];

export function rollLayout(rng) {
  const total = LAYOUTS.reduce((a, l) => a + l.weight, 0);
  let r = rng() * total;
  for (const l of LAYOUTS) { r -= l.weight; if (r <= 0) return l; }
  return LAYOUTS[0];
}

// ---------------------------------------------------------------------------
// TRICKS — the sneaky business, in ICE's spirit.
//
// Each has a `place` (where it can go) and a `spring` (what it does). They are
// resolved in game.js so they can reach the run state.
// ---------------------------------------------------------------------------
export const TRICKS = {
  // The floor that is not a floor. In a game about DESCENT this is a gift:
  // springing it drops you a plane for free, which is either a disaster or
  // exactly what you wanted.
  deadfall: {
    id: 'deadfall', glyph: '˯', color: '#8a7a6a', hidden: true,
    name: 'a deadfall',
    sprung: 'The floor gives. You and the horse go through it together.',
    hint: 'The ground here rings hollow.',
  },
  // The cache that is bait. ICE's favourite: the treasure is real, and so is
  // the thing that put it there.
  bait: {
    id: 'bait', glyph: '▣', color: '#e8c268', hidden: false,
    name: 'a cache, conspicuously placed',
    sprung: 'The cache is real. So is what was keeping it.',
    hint: 'Somebody wanted this found.',
  },
  // The wall that is not a wall. Ride straight at it.
  illusory: {
    id: 'illusory', glyph: '#', color: '#9b8fbe', hidden: true,
    name: 'an illusory wall',
    sprung: 'You ride straight through it. It was never there.',
    hint: 'That wall does not cast a shadow.',
  },
  // The corridor that lies. Springing it teleports you a short way and does
  // not tell you it has.
  falseway: {
    id: 'falseway', glyph: '·', color: '#7f8a96', hidden: true,
    name: 'a false way',
    sprung: 'The corridor doubles back. You are not where you were.',
    hint: 'You have ridden this stretch before. You are almost sure.',
  },
  // The guardian that is inert until touched — and then very much is not.
  dormant: {
    id: 'dormant', glyph: '☗', color: '#7d7266', hidden: false,
    name: 'a dormant guardian',
    sprung: 'The statue was not a statue.',
    hint: 'It is facing the wrong way to be decorative.',
  },
  // A rune-locked cache: opens only to a rider at real speed. The whole game's
  // verb, used as a lock.
  runelock: {
    id: 'runelock', glyph: '⌘', color: '#c39bff', hidden: false,
    name: 'a rune-locked stone',
    sprung: 'The runes read your speed and let go.',
    hint: 'The runes are counting something.',
  },
  // V1182_FARREAD — six more, each one a law the plane already had.
  ringwall: {
    id: 'ringwall', glyph: '◎', color: '#9fd8ff', hidden: true,
    name: 'a ring-wall',
    sprung: 'The wall is listening for an arcana.',
    hint: 'The stone is waiting to be named.',
  },
  stillness: {
    id: 'stillness', glyph: '○', color: '#c9d4de', hidden: false,
    name: 'a still-lock',
    sprung: 'Something here is counting whether you are moving.',
    hint: 'It wants the opposite of a charge.',
  },
  undertow: {
    id: 'undertow', glyph: '~', color: '#5fb8cc', hidden: true,
    name: 'an undertow',
    sprung: 'The ground pulls at the hoof.',
    hint: 'The tile sounds like water that is not there.',
  },
  stamp: {
    id: 'stamp', glyph: '$', color: '#e8c268', hidden: false,
    name: 'a clerk\'s stamp',
    sprung: 'A stamp is waiting on this tile.',
    hint: 'Somebody expects to be paid before you pass.',
  },
  hollow: {
    id: 'hollow', glyph: '▢', color: '#c4ab72', hidden: true,
    name: 'a hollow wall',
    sprung: 'The wall is listening to the plane.',
    hint: 'That stretch of wall is the wrong thickness.',
  },
  longfall: {
    id: 'longfall', glyph: '↓', color: '#8a7a6a', hidden: true,
    name: 'a long fall',
    sprung: 'The floor is a question about weight.',
    hint: 'The ground here is heavier than the room around it.',
  },
};

export const TRICK_LIST = Object.values(TRICKS);

/**
 * How many tricks a plane gets. Deeper planes are nastier, and highly-morphic
 * planes hide more (they have more wall to hide it in).
 */
export function trickCount(rng, depth, morphicMult = 1) {
  const base = 1 + Math.floor(depth / 3);
  const roll = rng() < 0.5 ? 0 : 1;
  return Math.max(1, Math.round((base + roll) * morphicMult));
}

export function rollTrick(rng, depth) {
  // Deadfalls only from the second plane on — dropping a first-timer through
  // the floor before they know what the floor is for is just rude.
  const pool = TRICK_LIST.filter((t) => (t.id !== 'deadfall' && t.id !== 'longfall') || depth >= 2); // V1182_FARREAD
  return pool[Math.floor(rng() * pool.length) % pool.length];
}
