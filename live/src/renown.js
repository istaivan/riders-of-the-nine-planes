// ============================================================================
// RENOWN - V1216_RENOWN (Riders 12.16, Claude Opus 5.5). The beast-slayer's name runs ahead of the company.
//
// Douglas, 2026-11-13 (ROADMAP V1213_SOON_RENOWN): clearing nests already makes hires likelier; impressively killing MEDIUM and
// LARGE monsters in red or orange army clears, and above all a red SETTLEMENT, brings better and higher-quality hires, turns some
// regular hires into the finer kind, makes green help likelier, and - to a lesser extent - turns the horse-icon RIVAL CAVALIERS into
// hireable triangle-plus hires. Orange (outlaw) clears: "a flat deed, moderate, if no beasts; then augmentation when there are
// beasts, by how many".
//
// THE DEED WEIGHT: how much bigger than a man the beasts slain were - heads x (mass - 1) (scaledoctrine.massOf; a goblin's mass is 1,
// so goblins weigh nothing here: impressive means BIG) - times the threat of the clear: a red SETTLEMENT (a nest razed) 2, a red ARMY
// (a nest's war-band) 1.5, an orange outlaw host 1 plus its flat ORANGE_FLAT. 120 men's weight of ogres = 26.7 heads x 3.49 = 93;
// of gnolls 54.6 x 1.20 = 65; of goblins 0.
// THE EFFECTS ride the seam that already exists - game.noticeClearance (folk and rivals in hearing roll NC.considerNotice):
//   folkBonus     a second chance for a folk member who missed the roll (capped 35 %)
//   impressed     extra `impressed` on every folk member who notices (capped +3) - the existing thresholds do the rest: >= 4 they
//                 come to you to join (tryNoticeJoin), the most impressed rides to your help (findUnexpectedFriend, the green help)
//   rungLift      a deed of RUNG_AT or more lifts the noticing folk a rung (higher-quality hires), capped at rung 5
//   rivalBonus    a second chance for a rival cavalier to be marked hireable - the LESSER share (capped 15 %)
// ============================================================================
import * as SCALE from './scaledoctrine.js';

export const MARK = 'V1216_RENOWN';
export const THREAT = { nest: 2, band: 1.5, outlaws: 1, post: 1.2 };   // V1248_WARDEN_POSTS
export const ORANGE_FLAT = 20;
export const POST_FLAT = 18;
export const RUNG_AT = 60;
export const CAP = { folk: 0.35, impressed: 3, rival: 0.15 };

/** How much bigger than men the beasts in `men` man-equivalents of `kind` were: heads x (mass - 1). 0 for anything man-sized. */
export function beastDeed(kind, men) {
  if (!kind || !((men | 0) > 0)) return 0;
  const m = SCALE.massOf ? SCALE.massOf(kind) : 1;
  if (!(m > 1)) return 0;
  return ((men | 0) / m) * (m - 1);
}

/** The deed weight of a clear: 'nest' | 'band' | 'outlaws'. `beasts`: [{ kind, men }] riding with the clear (an outlaw host's). */
export function deedOf(clear, { kind = null, men = 0, beasts = [] } = {}) {
  const t = THREAT[clear] || 0;
  if (!t) return 0;
  let d = kind ? beastDeed(kind, men) : 0;
  for (const b of beasts || []) d += beastDeed(b && b.kind, b && b.men);
  d *= t;
  if (clear === 'outlaws') d += ORANGE_FLAT;
  else if (clear === 'post') d += POST_FLAT;
  return Math.round(d * 10) / 10;
}

/** What a deed does to the notice rolls of game.noticeClearance. A deed of 0 changes nothing at all. */
export function effectsOf(deed) {
  const d = Math.max(0, +deed || 0);
  return {
    folkBonus: Math.min(CAP.folk, d / 400),
    impressed: Math.min(CAP.impressed, Math.floor(d / 40)),
    rungLift: d >= RUNG_AT ? 1 : 0,
    rivalBonus: Math.min(CAP.rival, d / 800),
  };
}

/** A small deterministic roll for a second chance, from the notice's own seed and the person's id. */
export function rollOf(seed, id) {
  let h = (seed >>> 0) ^ 0x9e3779b9;
  const s = String(id || '');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export function selfCheck() {
  const p = [];
  const ogre = deedOf('nest', { kind: 'ogre', men: 120 }), gnoll = deedOf('nest', { kind: 'gnoll', men: 120 }), gob = deedOf('nest', { kind: 'goblin', men: 120 });
  if (!(Math.abs(ogre - 186.7) < 1 && Math.abs(gnoll - 130.8) < 1 && gob === 0)) p.push(`nest deeds ogre ${ogre} gnoll ${gnoll} goblin ${gob}`);
  if (!(deedOf('band', { kind: 'ogre', men: 120 }) < ogre)) p.push('a war-band should weigh less than the settlement');
  if (deedOf('outlaws', {}) !== ORANGE_FLAT || !(deedOf('outlaws', { beasts: [{ kind: 'ogre', men: 45 }] }) > ORANGE_FLAT)) p.push('orange: a flat deed, more with beasts');
  if (deedOf('revenge', { kind: 'ogre', men: 120 }) !== 0) p.push('a house reprisal (men) is no beast deed');
  const none = effectsOf(0);
  if (none.folkBonus || none.impressed || none.rungLift || none.rivalBonus) p.push('a deed of 0 must change nothing');
  const big = effectsOf(1000);
  if (big.folkBonus !== CAP.folk || big.impressed !== CAP.impressed || big.rivalBonus !== CAP.rival || !(big.rivalBonus < big.folkBonus)) p.push('caps, or the rivals are not the lesser share');
  const r = rollOf(7, 'x');
  if (!(r >= 0 && r < 1) || r !== rollOf(7, 'x') || r === rollOf(8, 'x')) p.push('the roll is not deterministic');
  return p;
}
