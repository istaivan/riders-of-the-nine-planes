// ============================================================================
// FORTSITING - V1217_FORT_SITING (Riders 12.17, Claude Opus 5.5). How each fort kind takes its ground.
//
// Douglas, 2026-11-13 ("the ambitious part", ROADMAP V1216_SOON_CONFORM): the fortifications CLEAVE, ADHERE, CONFORM to the terrain's
// variable heights the way fortresses have used high ground across recorded history and every locale - harvested from the internet and
// cited - plus public-domain fantasy. The research, with its sources, is docs/FORT_SITING_RESEARCH_v12_17.md. This module is its table:
// a SITING class for every one of fortcraft's 139 kinds, and each class's rule for lying on the relief. The conforming geometry that
// lays a footprint's courses on the ground by these rules is 12.18; nothing here moves a wall yet (landed, self-checking).
// ============================================================================
import { FORTIFICATIONS } from './fortcraft.js';

export const MARK = 'V1217_FORT_SITING';

/** The classes, and the ground each wants (docs/FORT_SITING_RESEARCH_v12_17.md section 2). */
export const CLASSES = {
  summit:    { wants: 'a hill top or a crag', keep: 'highest point', ring: 'as high as the hill allows' },
  contour:   { wants: 'a rounded hill', keep: 'inside', ring: 'follows one contour band round the hill' },
  spur:      { wants: 'a ridge end steep on 2-3 sides', keep: 'the tip', ring: 'the steep edges; a neck ditch across the level approach' },
  plateau:   { wants: 'a flat top ending in cliffs', keep: 'inside', ring: 'the cliff edge where it is steep enough; the siege comes up a ramp' },
  hillplain: { wants: 'a hill out of a plain', keep: 'on the hill', ring: 'the wards and the town down its foot' },
  terraced:  { wants: 'a steep hill', keep: 'the top terrace', ring: 'rings climbing it, each a contour higher' },
  plain:     { wants: 'level ground', keep: 'the centre', ring: 'square only where the ground is flat; else the flattest ground near' },
  ridge:     { wants: 'a ridgeline or escarpment', keep: 'the high point of the run', ring: 'a chain along the crest (the composite chain)' },
  water:     { wants: 'a shore, a lake, a river', keep: 'the water side', ring: 'on the water edge or in it; a wet moat only where water reaches' },
  free:      { wants: 'nothing (it floats, walks, or is inside)', keep: 'as drawn', ring: 'no conforming' },
};

/** class -> the fort kinds sited so (every fortcraft kind exactly once). */
export const BY_CLASS = {
  summit: ['motte', 'towerhouse', 'peel', 'shellkeep', 'broch', 'nuraghe', 'durg', 'mountainhold', 'yamajiro', 'giantkeep', 'dragonroost', 'wizardtower', 'darkcitadel', 'cyclopean', 'rockfortress', 'alcazaba', 'crystalspire', 'bellfortress', 'cursedcastle', 'sentientkeep', 'bergfried', 'ziggurat'],
  contour: ['hillfort', 'oppidum', 'ringfort', 'gord', 'trelleborg', 'sanseong', 'zimbabwe', 'stonecircle'],
  spur: ['promontory', 'crusader', 'cliffdwelling', 'mirrorfort', 'shadowkeep', 'castlecompound'],
  plateau: ['plateau', 'necropolis', 'icepalace', 'rimehold'],
  hillplain: ['kremlin', 'concentric', 'ordensburg', 'mughalfort', 'hwaseong', 'theodosian', 'cite', 'kasbah', 'ribat', 'gusuku', 'emberforge'],
  terraced: ['pa', 'pukara', 'cloudmonastery', 'treecity'],
  plain: ['palisade', 'boma', 'wagenburg', 'redoubt', 'sconce', 'marchcamp', 'blockhouse', 'longhousevillage', 'castrum', 'burh', 'presidio', 'sich', 'traceitalienne', 'vauban', 'hirajiro', 'wengcheng', 'kirchenburg', 'tulou', 'doublewall', 'ganuwa', 'polygonal', 'bastle', 'mudtowers', 'labyrinth', 'clockwork', 'filingbastion', 'bourse', 'saltkeep', 'glassfort', 'cogfortress', 'undercroft', 'thornwall', 'gingerbread', 'blanketfort', 'cafestronghold', 'safehouse', 'library', 'secretinn', 'wallofshields', 'fungalkeep', 'turtlefort'],
  ridge: ['greatwall', 'limes', 'murusdacicus', 'zigzag', 'icewall', 'chainhold'],
  water: ['crannog', 'shorefort', 'martello', 'tidal', 'seacitadel', 'wasserburg', 'moatedtemple', 'lighthouse', 'tidalabbey', 'buhen', 'coastalwalled', 'waterfallbase', 'ford', 'steppingstones', 'causeway', 'weir', 'ferry'],
  free: ['skycastle', 'walkingcastle', 'hollowhill', 'warren', 'voidanchor', 'biggerinside', 'movingstairs', 'snowglobe', 'frozentime', 'trestle', 'archbridge', 'pontoon', 'coveredbridge', 'bridgetowers', 'swingbridge', 'basaltbridge', 'iceroad', 'voidbridge', 'ropebridge', 'treehousefort'],
};

export const SITING = Object.freeze(Object.fromEntries(Object.entries(BY_CLASS).flatMap(([cls, ids]) => ids.map((id) => [id, cls]))));

/** A fort kind's siting class ('plain' for a kind this table does not know - a new kind is flagged by the self-check). */
export function sitingOf(kindOrId) {
  const id = typeof kindOrId === 'string' ? kindOrId : (kindOrId && kindOrId.id);
  return SITING[id] || 'plain';
}

export function selfCheck() {
  const p = [];
  const ids = (FORTIFICATIONS || []).map((f) => f && f.id).filter(Boolean);
  const missing = ids.filter((id) => !SITING[id]);
  const stray = Object.keys(SITING).filter((id) => !ids.includes(id));
  if (missing.length) p.push(`kinds with no siting: ${missing.join(' ')}`);
  if (stray.length) p.push(`sitings for no kind: ${stray.join(' ')}`);
  for (const cls of Object.keys(BY_CLASS)) if (!CLASSES[cls]) p.push(`class ${cls} has no rule`);
  const seen = new Set(); for (const ids2 of Object.values(BY_CLASS)) for (const id of ids2) { if (seen.has(id)) p.push(`${id} sited twice`); seen.add(id); }
  if (sitingOf('hillfort') !== 'contour' || sitingOf('castrum') !== 'plain' || sitingOf('greatwall') !== 'ridge' || sitingOf('crusader') !== 'spur' || sitingOf('plateau') !== 'plateau') p.push('the research rows moved');
  return p;
}
