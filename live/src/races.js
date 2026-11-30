// ============================================================================
// RACES — what the blood leans on, and what it costs.
//
// There are eight humanoid kinds (origins.js FORM A), and until v6.50 the only
// thing the blood changed was which saddle-mount arcanum felt like home
// (mending.js KIN_ARCANA). Every other person — every muster man, every quay
// hire, every stipend-sent soldier — was mechanically a Human in different
// clothes. That made race a label instead of a fact.
//
// This module is the fact. Each kind leans on SIX attributes other than how it
// mends, and on regeneration itself (the requested axis), each as a multiplier
// against a Human baseline of 1.0. The decisions are deliberately the ones the
// blurb already promises:
//
//   HUMAN        the default, in every direction, and the Guild will remind you.
//   ASHLING      quick to the strike, brittle in the cold.   ember-quick attack
//   STONEWROUGHT made things knit slow and wear long.        tanky, slow mender
//   THORNBORN    heals fast in the green, slow in the cold.  the great mender
//   RIMELING     reads a cold ground like a page.            quick, thin
//   DUSKBORN     draws on the dark, and it draws back.       hot attack, dark-healer
//   FENKIN       marsh-blooded; wounds soften before they close.  hardy, calm
//   BRASSKIN     the Bureau made you patient.                durable, slow
//
//   ATTR  MEANING
//   hpMax  how much they can be, on the same baseline as any other person
//   atk    how hard their blow lands
//   ac     how well they shrug a blow
//   mom    their momentum ceiling — how fast a gallop they can hold
//   regen  how fast they mend (wired through mending.js for EVERYONE)
//   arcane the lean that feeds the pair's bond (same five-blood triangle as
//          KIN_ARCANA, expressed as a plain number the callers can trust)
//
// Nothing here randomises. `raceFor` is a deterministic hash so a given seed
// is always the same kind, and `applyRace` is a pure mutation of a person's
// baseline stats. This is a leaf module — it imports nothing, so mending can
// import it without a cycle.
// ============================================================================

export const KINDS = [
  'human', 'ashling', 'stonewrought', 'thornborn', 'rimeling',
  'duskborn', 'fenkin', 'brasskin',
];

export const KIND_PROFILE = {
  human:        { hpMax: 1.00, atk: 1.00, ac: 1.00, mom: 1.00, regen: 1.00, arcane: 1.00,
    line: 'Human. The Guild’s default, in every direction, and it will remind you.' },
  ashling:      { hpMax: 0.92, atk: 1.08, ac: 0.95, mom: 1.06, regen: 0.95, arcane: 1.06,
    line: 'Ashling — ember in the blood. Quick to the strike, quick to tire in the cold.' },
  stonewrought: { hpMax: 1.08, atk: 1.02, ac: 1.12, mom: 0.92, regen: 0.80, arcane: 1.04,
    line: 'Stonewrought — made, or descended from made. It knits slow and wears long.' },
  thornborn:    { hpMax: 1.04, atk: 0.94, ac: 1.02, mom: 1.00, regen: 1.25, arcane: 1.02,
    line: 'Thornborn — verdure-kin. Heals fast in the green and slow in the cold.' },
  rimeling:     { hpMax: 1.00, atk: 0.98, ac: 1.00, mom: 1.08, regen: 0.90, arcane: 1.05,
    line: 'Rimeling — rime-kin. Reads a cold ground like a page and is not built to mend on one.' },
  duskborn:     { hpMax: 1.02, atk: 1.06, ac: 0.98, mom: 1.02, regen: 1.05, arcane: 1.08,
    line: 'Duskborn — umbra-touched. Draws on the dark, and it draws back.' },
  fenkin:       { hpMax: 1.06, atk: 0.96, ac: 1.04, mom: 0.98, regen: 1.10, arcane: 1.02,
    line: 'Fen-kin — marsh-blooded. Wounds soften in the damp before they close.' },
  brasskin:     { hpMax: 1.05, atk: 1.00, ac: 1.06, mom: 0.95, regen: 0.85, arcane: 1.04,
    line: 'Brasskin — aether-worked. The Bureau made you patient, and it shows.' },
};

export function profileFor(kindId) {
  return KIND_PROFILE[String(kindId || 'human')] || KIND_PROFILE.human;
}

/** The requested axis: regeneration by race. 1.0 is Human. */
export function raceRegen(kindId) {
  return profileFor(kindId).regen;
}

export function raceLine(kindId) {
  return profileFor(kindId).line;
}

/** A deterministic race for someone the world never named. Pure. */
export function raceFor(seed) {
  return KINDS[(seed >>> 0) % KINDS.length];
}

/**
 * Lay the six attributes onto a person after their baseline stats have been
 * recorded. Mutates and returns the person. Only fields that are already
 * numbers on them are scaled, so it is safe to call on a half-formed object.
 */
export function applyRace(person, kindId) {
  if (!person) return person;
  const id = KIND_PROFILE[String(kindId || '')] ? String(kindId) : 'human';
  const p = KIND_PROFILE[id];
  person.race = id;
  if (typeof person.hpMax === 'number') {
    person.hpMax = Math.max(1, Math.round(person.hpMax * p.hpMax));
    if (typeof person.hp === 'number') person.hp = Math.min(person.hp, person.hpMax);
  }
  if (typeof person.atk === 'number') person.atk = Math.max(1, Math.round(person.atk * p.atk));
  if (typeof person.ac === 'number') person.ac = Math.max(0, Math.round(person.ac * p.ac));
  if (typeof person.mom === 'number') person.mom = Math.max(1, Math.round(person.mom * p.mom));
  if (typeof person.regen !== 'number') person.regen = p.regen;
  return person;
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];

  // EVERY ONE OF THE EIGHT KINDS HAS ALL SIX ATTRIBUTES AND A LINE.
  for (const k of KINDS) {
    const p = KIND_PROFILE[k];
    if (!p) { problems.push(`kind ${k} has no profile`); continue; }
    for (const a of ['hpMax', 'atk', 'ac', 'mom', 'regen', 'arcane']) {
      if (typeof p[a] !== 'number' || !(p[a] > 0)) problems.push(`${k} has no ${a}`);
    }
    if (!p.line) problems.push(`${k} has no line`);
  }

  // HUMAN IS THE NEUTRAL BASELINE.
  const h = KIND_PROFILE.human;
  for (const a of ['hpMax', 'atk', 'ac', 'mom', 'regen', 'arcane']) {
    if (h[a] !== 1) problems.push(`Human is not neutral on ${a}`);
  }

  // THE DECISIONS BITE: thornborn mends best, stonewrought wears longest,
  // rimeling is quickest, ashling strikes hardest.
  if (!(raceRegen('thornborn') > raceRegen('human'))) problems.push('a Thornborn does not mend best');
  if (!(raceRegen('human') > raceRegen('stonewrought'))) problems.push('a Stonewrought does not mend worst of the made');
  if (!(KIND_PROFILE.rimeling.mom > KIND_PROFILE.human.mom)) problems.push('a Rimeling is not the quickest');
  if (!(KIND_PROFILE.ashling.atk > KIND_PROFILE.human.atk)) problems.push('an Ashling does not strike hardest');
  if (raceRegen('thornborn') >= KIND_PROFILE.human.hpMax * 99) problems.push('a Thornborn regen has no bound');

  // raceFor IS PURE AND COVERS THE TABLE.
  for (let s = 0; s < 64; s++) if (raceFor(s) !== raceFor(s)) { problems.push('raceFor is not pure'); break; }
  const seen = new Set();
  for (let s = 0; s < 256; s++) seen.add(raceFor(s * 7919));
  if (seen.size < 8) problems.push(`raceFor never hit all kinds (${seen.size})`);

  // applyRace scales and stays sane on a real person.
  {
    const man = { hpMax: 20, hp: 20, atk: 4, ac: 2, mom: 5 };
    const out = applyRace(man, 'stonewrought');
    if (out.race !== 'stonewrought') problems.push('applyRace did not record the race');
    if (!(out.hpMax > 20)) problems.push('a Stonewrought did not get tougher');
    if (!(out.mom <= 5)) problems.push('a Stonewrought did not lose momentum');
    if (typeof out.regen !== 'number') problems.push('applyRace did not set a regen');
    applyRace(man, 'not-a-kind');
    if (man.race !== 'human') problems.push('an unknown kind fell through to human');
  }

  // An unknown kind is a Human, not a crash.
  if (profileFor('void').line !== KIND_PROFILE.human.line) problems.push('unknown kind did not fall through');

  return problems;
}
