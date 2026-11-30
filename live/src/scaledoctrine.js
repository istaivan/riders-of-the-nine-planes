// scaledoctrine.js - V1208_SCALE. The one place a size lives. "The kaiju clause."
//
// Douglas, 12.08: the models "might be beautiful in execution and be way wrong size"; the Edge Beasts "should indeed
// be the largest things on the total war battles in the whole game, but modestly"; fortresses "supposed to be somewhat
// big, we just don't want it so big it's an erroneous thing." So every height on the field - a beast, a nest body, a
// wall course, a tower, a keep, a windmill - is expressed here in MEN and checked against the WALL, and nothing else
// is allowed to invent a size. monsterstage.cast() reads KIND_TALL / EDGE_TALL; monstermodels.paint() reads the caps;
// fortmodels (12.08 phase 6) and civilstage (phase 8) read the fort/civil bands; tools/models_scale_check.mjs and
// polyasset `models scale` read all of it and flag any body or part outside its band.
//
// Units: a man is MAN field units (game.js manH). siege.js WALLS.height is in field units; divide by MAN for men.
// 12.06's pre-Aura statures were the baseline: nests 1.05-2.8 men (kept exactly), Edge Beasts max(12, hp/5) = 17-22
// men (6-10 fortress walls; too big - the mediation below brings them to 2-4.5 walls and keeps their order).
export const MARK = 'V1208_SCALE';
// V1226_AURA_SHOW - the drawn height of every Aura 3D body on the field that is not part of a fortification (creatures, squads,
// mounts and riders, civil buildings) is multiplied by this: Douglas measured them by eye at about three times too large beside
// the walls. The fort kit keeps the procedural walls' heights. The picture only; no rule of the fight reads it.
export const AURA_SHOW = 1 / 3;
let auraShown = AURA_SHOW;
export function setAuraShow(k) { auraShown = k > 0 ? +k : AURA_SHOW; return auraShown; }
export function auraShow() { return auraShown; }
export const MAN = 1.6;                                  // field units per man
export const WALL_UNITS = { stockade: 1.6, fort: 2.2, fortress: 3.0 };   // = siege.js WALLS[*].height
export const WALL_MEN = Object.fromEntries(Object.entries(WALL_UNITS).map(([k, v]) => [k, v / MAN]));
export const FORTRESS_WALL = WALL_MEN.fortress;          // 1.875 men - the yardstick

// --- the bands, in fortress walls ---------------------------------------------------------------
export const BAND = {
  nest:  { min: 0.4, max: 2.0 },      // a nest body: a kobold to an ogre
  edge:  { min: 2.0, max: 4.5 },      // an Edge Beast: always over the keep, never a kaiju
  curtain: { min: 0.5, max: 1.0 },    // a curtain course is the wall itself (stockade..fortress), never taller
  tower: { min: 1.0, max: 1.6 },      // a tower tops its wall by up to six tenths
  gate:  { min: 1.0, max: 1.5 },
  keep:  { min: 1.4, max: 1.9 },      // the keep is the tallest built thing; every Edge Beast (floor 2.0) still out-tops it
  civil: { min: 0.3, max: 1.5 },      // a windmill may reach a fort wall and a half; a farmhouse half a wall
  // V1211_SCALE_CLASSES - rows that are not creatures
  building: { min: 0.8, max: 4.0 },   // a civil body (civil-*): a shrine post to a windmill that tops a curtain
  mount:    { min: 0.7, max: 1.1 },   // a mount-kit back (mount-*): where a rider sits, 1.3-2.0 men
  troop:    { min: 0.8, max: 1.0 },   // a troop body (troop-*): a man, or a seated man
  pose:     { min: 0.5, max: 2.7 },   // a gesture core (core-*): a POSE of a body PLAN, drawn at the species' height; its own height is nominal
};
export const EDGE_CAP_PX = 560;      // monstermodels.paint: an Edge Beast sprite never exceeds this on screen
export const NEST_CAP_MEN = 3.6;     // monstermodels.paint: a nest body never exceeds hPx * this

// --- statures, in men ------------------------------------------------------------------------------
/** Nest and creature kinds (bestiary.creatureKind ids). 12.06's class statures, kept; the once-undeclared kinds declared. */
export const KIND_TALL = {
  goblin: 1.05, kobold: 1.05, boggart: 1.1, gloam: 1.5,
  gnoll: 1.6, bugbear: 1.8, beastman: 1.7, hobgoblin: 1.6,
  lizard: 1.5, troglodyte: 1.5, sky: 1.6,
  ogre: 2.8, wolf: 1.15, wraith: 1.9, construct: 2.6, vine: 2.2, jelly: 1.3,
  cinder: 1.4, rime: 1.4, wisp: 0.9, clerk: 1.6, beast: 1.6,
};
export const KIND_DEFAULT_TALL = 1.7;
// V1211_SCALE_CLASSES - a gesture core's expected stature is its PLAN's (docs/AURA_GESTURE_CORES.md), not the creature default
export const PLAN_TALL = { human: 1.8, brute: 2.8, slight: 1.15, bestial: 2.0, quad: 1.9, serpent: 3.2, winged: 2.4, blob: 2.0, colossus: 4.5 };
/** Which class a manifest row is, by its id: 'pose' (core-<plan>-<gesture>), 'building' (civil-*), 'mount' (mount-*), 'troop' (troop-*), else 'creature'. */
export function classOf(id) {
  const s = String(id || '');
  return s.startsWith('core-') ? 'pose' : s.startsWith('civil-') ? 'building' : s.startsWith('mount-') ? 'mount' : s.startsWith('troop-') ? 'troop' : 'creature';
}
/** The expected stature of a non-creature row, in men (a core by its plan word; others by their band's middle). */
export function expectOfClass(id) {
  const c = classOf(id);
  if (c === 'pose') { const plan = String(id).split('-')[1]; return PLAN_TALL[plan] || KIND_DEFAULT_TALL; }
  if (c === 'creature') return KIND_DEFAULT_TALL;
  const b = BAND[c]; return ((b.min + b.max) / 2) * FORTRESS_WALL;
}
/** The six Edge Beasts, mediated: the largest things on any field, modestly. Order kept: the Un-Colossus is tallest. */
export const EDGE_TALL = { pyrelisk: 5.5, oculant: 6.0, graveregal: 6.0, maulwyrm: 7.0, hoarlevian: 7.5, uncolossus: 8.4 };
export const EDGE_MIN_MEN = BAND.edge.min * FORTRESS_WALL;   // 3.75
export const EDGE_MAX_MEN = BAND.edge.max * FORTRESS_WALL;   // 8.4375
/** An edge stature from hp when the id is unknown: hp 84..110 -> ~5.5..8.5 men, clamped to the band. */
export function edgeTallFromHp(hp) { return Math.max(EDGE_MIN_MEN, Math.min(EDGE_MAX_MEN, (hp | 0) / 13)); }

export function tallOf(id, { edge = false, hp = 0 } = {}) {
  if (edge) return EDGE_TALL[id] || edgeTallFromHp(hp);
  if (STATURE_FROM === 'lore' && LORE[id]) return LORE[id].men;   // V1212_LORE_STATURE - the lore's stature (the knob 'aura' restores KIND_TALL)
  return KIND_TALL[id] || KIND_DEFAULT_TALL;
}
export function walls(men) { return men / FORTRESS_WALL; }

// ---- V1212_LORE_STATURE - every lesser creature's stature from OUR lore and the bestiary it was harvested from ---------------
// Douglas, 2026-11-13: "smaller beasts would be bigger than humanoid but not all -that- big compared to edge beasts, so that when
// they clump to large numbers per unit of beastly soldiery they don't take up half the field ... and in rare cases where the
// non-human actually should be smaller than human cover those too ... use the actual lore". The roster is the open-licence
// fantasy bestiary's (the SRD's) lineage; heights were re-fetched 2026-11-13 and quoted below. status: 'sourced' (the SRD text
// gives feet), 'size' (the SRD gives only a size category), 'house' (our own creature; Aura's 12.08 stature kept unless our own
// text says otherwise), 'unconfirmed' (a common figure that was not fetched). A man of the field is MAN_FT.
// KIND_TALL above is kept exactly: STATURE_FROM = 'aura' draws every creature as 12.08-12.11 did.
export const MAN_FT = 5.75;    // the house's man: a medieval footman, 5 ft 9 in
export const LORE = {
  kobold:     { men: 0.39, ft: [2, 2.5], size: 'Small',  status: 'sourced', src: 'SRD 3.5 kobold: "2 to 2-1/2 feet tall" (d20srd.org)' },
  goblin:     { men: 0.57, ft: [3, 3.5], size: 'Small',  status: 'sourced', src: 'SRD 3.5 goblin: "stands 3 to 3-1/2 feet tall" (35srd.com)' },
  boggart:    { men: 0.6,  ft: null, size: 'Small',  status: 'house', src: 'the household boggart of folklore; drawn as the goblin\'s kin' },
  gloam:      { men: 0.8,  ft: null, size: 'Small',  status: 'house', src: 'gloamkin: "a short hood, two eyes, no feet" (bestiary.js); nestfigures class small' },
  hobgoblin:  { men: 1.1,  ft: null, size: 'Medium', status: 'size', src: 'SRD 3.5 hobgoblin: Medium Humanoid (Goblinoid), height unstated; the goblin\'s larger cousin' },
  gnoll:      { men: 1.3,  ft: [7.5, 7.5], size: 'Medium', status: 'sourced', src: 'SRD 3.5 gnoll: "about 7-1/2 feet tall" (35srd.com)' },
  bugbear:    { men: 1.3,  ft: null, size: 'Medium', status: 'size', src: 'SRD 3.5 bugbear: Medium Humanoid (Goblinoid), height unstated; the hulking goblinoid, top of Medium' },
  beastman:   { men: 1.2,  ft: null, size: 'Medium', status: 'house', src: 'beastmen: horned and hoofed, a head over a man' },
  ogre:       { men: 1.65, ft: [9, 10], size: 'Large',  status: 'sourced', src: 'SRD 3.5 ogre: "Adult ogres stand 9 to 10 feet tall" (35srd.com)' },
  lizard:     { men: 1.13, ft: [6, 7], size: 'Medium', status: 'sourced', src: 'SRD 3.5 lizardfolk: "usually 6 to 7 feet tall" (35srd.com)' },
  troglodyte: { men: 0.87, ft: [5, 5], size: 'Medium', status: 'sourced', src: 'SRD 3.5 troglodyte: "stands about 5 feet tall" (35srd.com)' },
  construct:  { men: 1.57, ft: [9, 9], size: 'Large',  status: 'sourced', src: 'SRD stone golem: 9 feet tall (SRD mirror, dungeons.fandom.com)' },
  wolf:       { men: 0.6,  ft: null, size: 'Medium', status: 'unconfirmed', src: 'a grey wolf, ~2.5 ft at the shoulder, the head higher (zoology; not fetched)' },
  wraith:     { men: 1.1,  ft: null, size: 'Medium', status: 'unconfirmed', src: 'a man-sized shade, hovering (not fetched)' },
  clerk:      { men: 1.05, ft: null, size: 'Medium', status: 'house', src: 'a man of the Bureau under a tall hat (bestiary.js)' },
  cinder:     { men: 1.05, ft: null, size: 'Medium', status: 'house', src: 'a cinder-man: a man of the ember folk' },
  rime:       { men: 1.05, ft: null, size: 'Medium', status: 'house', src: 'a rime-raider: a man of the frost folk' },
  sky:        { men: 1.6,  ft: null, size: 'Medium', status: 'house', src: 'a sky-reaver: man-sized, the wings carry the height (Aura 12.08, kept)' },
  wisp:       { men: 0.9,  ft: null, size: 'Tiny',   status: 'house', src: 'a mote that floats at head height (Aura 12.08, kept)' },
  jelly:      { men: 1.3,  ft: null, size: 'Large',  status: 'house', src: 'a spill that heaves up as it comes (Aura 12.08, kept)' },
  vine:       { men: 2.2,  ft: null, size: 'Large',  status: 'house', src: 'a snarl that rears to lash (Aura 12.08, kept)' },
  beast:      { men: 1.6,  ft: null, size: 'Medium', status: 'house', src: 'the generic hunched beast (Aura 12.08, kept)' },
};
/** Species whose bestiary kind is not their body ('kobolds' read as goblins, 'beastmen' as the generic beast). */
export const SPECIES_KIND = { kobolds: 'kobold', beastmen: 'beastman' };
/** 'lore' (12.12) or 'aura' (KIND_TALL, as 12.08-12.11 drew every creature). A knob, not a deletion. */
export let STATURE_FROM = 'lore';
export function setStatureFrom(v) { STATURE_FROM = v === 'aura' ? 'aura' : 'lore'; return STATURE_FROM; }
/** The one stature of a lesser creature, in men, by species or kind. Edge Beasts are EDGE_TALL's (tallOf with edge). */
export function statureOf(idOrSpecies, kind) {
  const k = SPECIES_KIND[idOrSpecies] || kind || idOrSpecies;
  if (STATURE_FROM === 'lore') { if (LORE[k]) return LORE[k].men; if (LORE[idOrSpecies]) return LORE[idOrSpecies].men; }
  return KIND_TALL[k] || KIND_TALL[kind] || KIND_TALL[idOrSpecies] || KIND_DEFAULT_TALL;
}

// ---- V1213_FOOTPRINT - Douglas decided 2026-11-13: fewer heads per point by MASS, frontage by GIRTH, value-preserving -------------
// `men` stays the fighting weight in man-equivalents everywhere; HEADS = men / mass are what is seen (card, bodies, deploy width).
export let FOOTPRINT_ON = true;
export function setFootprint(v) { FOOTPRINT_ON = !!v; return FOOTPRINT_ON; }
/** V1213_DEPLOY_KNOB - the MECHANICAL deploy width; off until a flank/frontage compensation keeps the odds within 5 points (measured:
 *  an ogre warband 24/24 -> 18/24 narrowed). The view (heads, bodies, the drawn block) follows FOOTPRINT_ON alone. */
export let FOOTPRINT_DEPLOY = false;
export function setFootprintDeploy(v) { FOOTPRINT_DEPLOY = !!v; return FOOTPRINT_DEPLOY; }
/** V1216_FOOTPRINT_TURN - how much of the flank/rear penalty a narrowed big-bodied unit takes: footprint^FOOTPRINT_TURN (1 for men). */
export let FOOTPRINT_TURN = 2;   // measured 12.16: 2 holds an ogre/gnoll/bugbear warband ATTACKING three companies within 5 points (ogres 96 vs 100);
                                 // nothing holds the beasts DEFENDING a shorter line at host scale (ogres 0 -> 29 % attacker wins) - see V1216 breadcrumb
export function setFootprintTurn(v) { FOOTPRINT_TURN = Math.max(0, +v || 0); return FOOTPRINT_TURN; }
export const MASS_MAX = 6;   // no lesser creature outweighs six men in the press (an ogre 4.5, a sky-reaver 4.1)
/** A lesser creature's fighting weight in men: stature cubed, never under a man (the small keep their dice as men), never over MASS_MAX. */
export function massOf(idOrSpecies, kind) { const m = statureOf(idOrSpecies, kind); return Math.max(1, Math.min(MASS_MAX, m * m * m)); }
/** Deploy width per man-equivalent: girth / mass for a creature heavier than a man (fewer, wider bodies), 1 otherwise or with the knob off. */
export function footprintOf(idOrSpecies, kind) {
  if (!FOOTPRINT_ON) return 1;
  const m = massOf(idOrSpecies, kind);
  return m > 1 ? Math.min(1, girthOf(idOrSpecies, kind) / m) : 1;
}
/** The lesser creatures' band, in fortress walls (0.375-2.25 men): a kobold to a rearing vine. The Edge band starts above it. */
export const BAND_LESSER = { min: 0.2, max: 1.2 };
/** An Edge Beast stands at least this many times the tallest lesser creature: "not all that big compared to edge beasts". */
export const EDGE_GAP = 2.5;
/** Footprint per head, in a man's file: breadth follows stature gently (a kobold 0.55, a man 1, an ogre 1.46, a vine 1.6). */
export function girthOf(idOrSpecies, kind) { const m = statureOf(idOrSpecies, kind); return Math.max(0.55, Math.min(1.6, Math.pow(m, 0.75))); }
/** Which band a thing belongs to and whether it sits inside it. */
export function check(kind, men) {
  const b = BAND[kind];
  if (!b) return { ok: false, why: `unknown band ${kind}` };
  const w = walls(men);
  if (!(men > 0)) return { ok: false, why: 'no height' };
  if (w < b.min) return { ok: false, why: `${w.toFixed(2)} fortress walls, under the ${kind} band (${b.min}-${b.max})` };
  if (w > b.max) return { ok: false, why: `${w.toFixed(2)} fortress walls, over the ${kind} band (${b.min}-${b.max})` };
  return { ok: true, why: '' };
}

export function selfCheck() {
  const p = [];
  if (Math.abs(FORTRESS_WALL - 1.875) > 1e-9) p.push('a fortress wall is 1.875 men');
  const order = ['pyrelisk', 'oculant', 'graveregal', 'maulwyrm', 'hoarlevian', 'uncolossus'];
  for (let i = 1; i < order.length; i++) if (EDGE_TALL[order[i]] < EDGE_TALL[order[i - 1]]) p.push('edge order broken at ' + order[i]);
  for (const [id, m] of Object.entries(EDGE_TALL)) if (!check('edge', m).ok) p.push(`${id} outside the edge band`);
  for (const [id, m] of Object.entries(KIND_TALL)) if (!check('nest', m).ok) p.push(`${id} outside the nest band`);
  if (!(BAND.edge.min > BAND.keep.max)) p.push('an Edge Beast must out-top the keep');
  if (!(BAND.keep.min >= BAND.tower.min && BAND.civil.max <= BAND.tower.max)) p.push('built bands out of order');
  if (edgeTallFromHp(1000) !== EDGE_MAX_MEN || edgeTallFromHp(0) !== EDGE_MIN_MEN) p.push('hp clamp');
  // V1212_LORE_STATURE - the lore's band, the gap under the Edge Beasts, the small ones under a man, the sourced rows on their feet
  for (const [k, L] of Object.entries(LORE)) { const w = L.men / FORTRESS_WALL; if (w < BAND_LESSER.min || w > BAND_LESSER.max) p.push(`lore ${k} ${L.men} men outside the lesser band`); }
  { const top = Math.max(...Object.values(LORE).map((L) => L.men)), low = Math.min(...Object.values(EDGE_TALL)); if (top * EDGE_GAP > low) p.push(`the tallest lesser creature (${top}) is within ${EDGE_GAP}x of an Edge Beast (${low})`); }
  for (const k of ['kobold', 'goblin', 'boggart', 'troglodyte']) if (!(LORE[k].men < 1)) p.push(`${k} should stand under a man`);
  for (const [k, L] of Object.entries(LORE)) if (L.status === 'sourced' && L.ft) { const want = (L.ft[0] + L.ft[1]) / 2 / MAN_FT; if (Math.abs(want - L.men) > 0.03) p.push(`lore ${k}: ${L.men} men is not its ${L.ft.join('-')} ft`); }
  if (statureOf('kobolds', 'goblin') !== LORE.kobold.men || statureOf('beastmen', 'beast') !== LORE.beastman.men) p.push('a species whose kind is not its body');
  { const was = STATURE_FROM; setStatureFrom('aura'); const ogre = statureOf('ogres', 'ogre'); setStatureFrom(was); if (ogre !== KIND_TALL.ogre) p.push('the aura knob does not restore KIND_TALL'); }
  // V1213_FOOTPRINT - the small keep mass 1; an ogre is ~4.5 men and stands ~a third as wide; the knob restores 1
  if (massOf('kobolds', 'goblin') !== 1 || footprintOf('goblins', 'goblin') !== 1) p.push('a small creature must keep its dice as men');
  if (!(massOf('ogres', 'ogre') > 4 && massOf('ogres', 'ogre') <= MASS_MAX) || !(footprintOf('ogres', 'ogre') < 0.4)) p.push('an ogre is not heavy and narrow');
  { const was = FOOTPRINT_ON; setFootprint(false); const f = footprintOf('ogres', 'ogre'); setFootprint(was); if (f !== 1) p.push('the footprint knob does not restore 12.12'); }
  return p;
}
