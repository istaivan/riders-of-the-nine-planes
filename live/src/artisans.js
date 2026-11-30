// ============================================================================
// THE ARTISANS HAVE A SEASON. v8.74.
//
// Douglas, 2026-10-13: *"… their resource generation from artisans or mines
// or resource tiles, are all zero because it doesnt even exist yet. in the
// latter case if it's true, completely fix that."* v8.72 fixed the tiles and
// the mines. This fixes the artisans.
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// specialty.js (v8.30) rolls an ARTIFICER onto a place from its ground —
// helm-smiths on stone, saddlers on turf, cloak-weavers by water — at a grade
// (52% none · a workshop · journeymen · masters · a legend). It ISSUES: when
// the company comes to a parcel, the followers are fitted on the spot. That
// is all it did. A workshop made nothing in a season, sold nothing, sent
// nothing; and a town that came over to you never had one rolled at all.
//
// ── WHAT THIS IS ──────────────────────────────────────────────────────────
// A town you hold rolls its artificer ONCE, from ITS OWN ground (the fat
// cross townworks surveyed, read as lithology — hills are scree, peaks are
// stone, water is water). Each season the workshop makes PIECES of its craft
// — one at a workshop, two by journeymen or masters, three by a legend —
// each worth what the factor pays for gear (specialty.worthOf); the town
// sells them and sends HALF (ARTISAN_SHARE, as it sends half its works).
// A rival's town on the board rolls from its region's census and pays by the
// same rule (sinews.regionIncome). country.townYield composes it, so the
// season, the projection, the EXCHEQUER, the STORES plate and the bar's
// breakdown all carry it with no other wiring.
//
// Pure. The roll is deterministic from the seed and the ground.
// ============================================================================

import { rollSpecialty, forge, worthOf, GRADES } from './specialty.js';

/** The March's terrain read as the lithology the artificers' slices name. */
export const TERRAIN_LITH = {
  plains: 'sward', scrub: 'soil', road: 'road', ford: 'water', forest: 'sward',
  hills: 'scree', mountain: 'stone', sand: 'salt', swamp: 'marsh', water: 'water', unmade: null,
};

/** A deep town's ground is its plane's rock. */
export const ARCANA_LITH = { ember: 'ash', rime: 'ice', umbra: 'stone', aether: 'glass', verdure: 'marsh' };

/** Pieces a season, by grade tier. */
export const PIECES = [0, 1, 2, 2, 3];
export const ARTISAN_SHARE = 0.5;

/** A town's ground (townworks counts) as a census the slices weigh. */
export function censusOfGround(ground, setting, arcana) {
  const liths = {};
  let open = 0;
  for (const [id, n] of Object.entries((ground && ground.counts) || {})) {
    const l = TERRAIN_LITH[id];
    if (!l || !(n > 0)) continue;
    liths[l] = (liths[l] | 0) + n;
    open += n;
  }
  if (setting === 'deep' && ARCANA_LITH[arcana]) {
    liths[ARCANA_LITH[arcana]] = (liths[ARCANA_LITH[arcana]] | 0) + 12;   // the rock the deep town is cut into
    open += 12;
  }
  return { liths, open: Math.max(1, open) };
}

/** Roll a town's artificer (null for most). `seed` is the town's identity. */
export function rollTownArtificer(seed, ground, setting, arcana) {
  return rollSpecialty(seed >>> 0, censusOfGround(ground, setting, arcana)) || null;
}

/**
 * A WORKSHOP'S SEASON. Returns { pieces, worth, sale, sent, kept, item, line }
 * — `sent` is what reaches whoever holds the town. Deterministic.
 */
export function artisanSeason(spec, extraPieces = 0, share = ARTISAN_SHARE) {
  if (!spec || !(spec.tier > 0) || !spec.base) return null;
  const item = forge(spec, 0);
  if (!item) return null;
  // v8.74 — the town's ARTISANS (cityhall.js) add pieces; its ADMINISTRATORS and governor raise the share
  const pieces = (PIECES[Math.min(PIECES.length - 1, spec.tier | 0)] | 0) + Math.max(0, extraPieces | 0);
  const worth = worthOf(item);
  const sale = pieces * worth;
  const sent = Math.floor(sale * share);
  const grade = GRADES.find((g) => g.id === spec.grade);
  return {
    pieces, worth, sale, sent, kept: sale - sent, item: item.name, craft: spec.craft, grade: grade ? grade.name : spec.grade,
    line: `${spec.craft} (${grade ? grade.name : spec.grade}) sell ${pieces} × ${item.name} at ¤${worth}: ¤${sale}, ¤${sent} to you`,
  };
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  // the ground leans the slice: a stony town makes smiths far more often than a meadow does
  const stony = { counts: { mountain: 8, hills: 8 } }, green = { counts: { plains: 10, scrub: 6 } };
  let smithsOnStone = 0, smithsOnGrass = 0, rolled = 0;
  for (let s = 1; s <= 600; s++) {
    const a = rollTownArtificer(s * 7919, stony, 'reach', null);
    const b = rollTownArtificer(s * 7919, green, 'reach', null);
    if (a) { rolled++; if (/smith|wright|armourer/.test(a.craft) && !/shield/.test(a.craft)) smithsOnStone++; }
    if (b && /smith|wright|armourer/.test(b.craft) && !/shield/.test(b.craft)) smithsOnGrass++;
  }
  if (!(smithsOnStone > smithsOnGrass)) problems.push(`the ground does not lean the craft (${smithsOnStone} smiths on stone, ${smithsOnGrass} on grass)`);
  // most places have none (the 52% of specialty.GRADES)
  if (!(rolled > 600 * 0.35 && rolled < 600 * 0.6)) problems.push(`${rolled} of 600 towns rolled an artificer`);
  // deterministic
  if (JSON.stringify(rollTownArtificer(42, stony, 'reach', null)) !== JSON.stringify(rollTownArtificer(42, stony, 'reach', null))) problems.push('the roll is not deterministic');
  // a season: more pieces at higher grades, half sent, nothing for none
  let found = null;
  for (let s = 1; s < 4000 && !found; s++) { const a = rollTownArtificer(s, stony, 'reach', null); if (a && a.tier >= 3) found = a; }
  const S = artisanSeason(found);
  if (!S || S.pieces < 2 || S.sent !== Math.floor(S.sale / 2) || S.sale !== S.pieces * S.worth) problems.push(`a master's season: ${JSON.stringify(S)}`);
  if (artisanSeason(null) !== null) problems.push('no artificer made something');
  // a deep town of rime leans to ice crafts' ground
  const c = censusOfGround({ counts: {} }, 'deep', 'rime');
  if (!(c.liths.ice > 0)) problems.push('a deep town is not cut into its plane\'s rock');
  return problems;
}
