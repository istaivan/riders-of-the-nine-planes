// ============================================================================
// FORTCRAFT — every kind of fortification a house might raise, with its plan.
// v11.51.
//
// Douglas, 2026-10-21: "the fortifications should run the full gamut of all
// possible terrestrial historical fortresses AND noninfringingly all major
// fantasy fortification depictions as well … a large array of the obscure
// fantasy as well and that includes all fanfic … probably you could use DXF
// for fortress architecture and 'autocad them'."
//
// ── THREE SHELVES ─────────────────────────────────────────────────────────
//   HISTORIC  real kinds of fortification, named as historians name them,
//             each with where and when it stood. Facts only: a kind, a region,
//             a span. Nothing here is a claim about one particular siege.
//   FANTASY   the fortresses fantasy keeps drawing (the hold in the mountain,
//             the tree-city, the wizard's tower, the dark citadel on the
//             volcano …), described by what they ARE, never by any work's names.
//   TROPE     the obscure and the fan-fiction staples (the hidden base behind
//             the waterfall, the castle bigger inside, the blanket fort),
//             again by the trope, never by a work.
//
// ── EACH ENTRY ────────────────────────────────────────────────────────────
//   id, name, shelf, stages (which March fort stages it can be: 1 stockade,
//   2 fort, 3 fortress), stuff (what it is built of, which the field draws),
//   plan (a drawing recipe, below) and its numbers, the siege traits it brings
//   (siege.js reads them), the plane families it belongs to (none: anywhere a
//   people of the Material builds), and where it is from.
//
// ── THE PLANS ARE CAD ─────────────────────────────────────────────────────
//   planOf(entry) draws the entry's plan as DXF geometry on named layers
//   (<ID>-CURTAIN, -TOWER, -GATE, -DITCH, -KEEP, -BANK, -WATER, -HALL, -WARD,
//   -GLACIS, -TERRACE, -FEATURE). libraryDXF() writes every plan as one AutoCAD
//   R12 BLOCK LIBRARY: a BLOCK per fortification, inserted on a titled sheet,
//   with a LAYER table that colours the parts the way a surveyor would.
//   tools/gen_fortplans.mjs mints it to live/polyasset/fortifications/ beside
//   its PNG contact sheet (the twin, rasterised from the DXF as decoded), and
//   the siege shows the besieged place's plan from the shipped library when it
//   loads, or from planOf when it does not: the same lines either way.
// ============================================================================

// ---------------------------------------------------------------------------
// THE CATALOGUE
// ---------------------------------------------------------------------------

const H = 'historic', F = 'fantasy', T = 'trope', C = 'crossing';   // V1152_CROSSINGS — the fourth shelf
/** One entry; `x` carries the plan's numbers and the siege traits. */
const e = (id, name, shelf, stages, stuff, plan, x, from, planes) => Object.assign({ id, name, shelf, stages, stuff, plan, from, planes: planes || null }, x);

export const FORTIFICATIONS = [
  // ===================== HISTORIC: earth, timber, the first walls =====================
  e('palisade', 'a timber palisade', H, [1], 'timber', 'ring', { r: 22, gates: 1, towers: 0, segMul: 1, gateMul: 1 }, 'everywhere wood grows, from the Neolithic on'),
  e('ringfort', 'a ringfort', H, [1], 'earth', 'ring', { r: 20, banks: 2, gates: 1, ditch: true, segMul: 1.1 }, 'Ireland and western Britain, the Iron Age to the Middle Ages (the rath)'),
  e('crannog', 'a crannog', H, [1], 'timber', 'ring', { r: 14, water: true, gates: 1, moat: true }, 'the lakes of Scotland and Ireland: a dwelling on an island built for the purpose'),
  e('pa', 'a terraced pa', H, [1, 2], 'timber', 'contour', { r: 26, rings: 3, terraces: true, gates: 1, segMul: 1.15, noLadders: false }, 'Aotearoa New Zealand: Maori hilltop pa, terraced and palisaded'),
  e('boma', 'a thorn boma', H, [1], 'thorn', 'ring', { r: 18, gates: 1, regrow: true, segMul: 0.8 }, 'eastern and southern Africa: the thorn enclosure (the zariba of the Sudan)'),
  e('wagenburg', 'a wagon fort', H, [1], 'timber', 'wagons', { r: 20, n: 18, gates: 1, segMul: 0.9, gateMul: 0.8 }, 'the Hussite wagenburg of fifteenth-century Bohemia; the laager of the nineteenth-century veld'),
  e('gord', 'a gord', H, [1, 2], 'earth', 'ring', { r: 24, banks: 1, gates: 1, ditch: true, segMul: 1.2 }, 'the Slavic lands, seventh to thirteenth centuries: a ring of earth and timber'),
  e('redoubt', 'an earthwork redoubt', H, [1], 'earth', 'castrum', { w: 30, h: 30, gates: 1, ditch: true, abatis: true, segMul: 1.1 }, 'Europe and the Americas, seventeenth to nineteenth centuries'),
  e('sconce', 'an earthen sconce', H, [1, 2], 'earth', 'star', { points: 4, r: 24, ravelins: 0, segMul: 1.2, flank: true }, 'the Low Countries, sixteenth and seventeenth centuries'),
  e('marchcamp', 'a marching camp', H, [1], 'earth', 'castrum', { w: 46, h: 36, gates: 4, ditch: true, segMul: 0.9 }, 'the Roman legions on campaign: ditch, bank and stakes thrown up each evening'),
  e('blockhouse', 'a frontier blockhouse', H, [1], 'timber', 'tower', { side: 12, square: true, palisade: true, noLadders: true }, 'the North American frontier, eighteenth and nineteenth centuries'),
  e('longhousevillage', 'a palisaded longhouse village', H, [1], 'timber', 'ring', { r: 26, banks: 0, gates: 2, halls: 5, segMul: 1 }, 'the Haudenosaunee and their neighbours of the eastern woodlands: triple-palisaded towns'),
  e('motte', 'a motte-and-bailey', H, [1, 2], 'timber', 'motte', { r: 10, bailey: 30, segMul: 1.1, concentric: false }, 'Normandy and England, tenth to twelfth centuries'),
  // ===================== HISTORIC: the fort, in stone and earth =====================
  e('castrum', 'a Roman castrum', H, [2], 'stone', 'castrum', { w: 56, h: 44, gates: 4, towers: 4, rounded: true, ditch: true }, 'the Roman legionary fortress, first to fourth centuries'),
  e('shorefort', 'a shore fort', H, [2], 'stone', 'castrum', { w: 52, h: 48, gates: 2, towers: 6, bastions: true, flank: true }, 'the late Roman forts of the Saxon Shore, third century'),
  e('burh', 'a burh', H, [2], 'earth', 'castrum', { w: 64, h: 50, gates: 4, ditch: true, segMul: 1.15 }, 'Anglo-Saxon England, ninth and tenth centuries'),
  e('trelleborg', 'a ring fortress of the Trelleborg kind', H, [2], 'earth', 'ring', { r: 30, banks: 1, gates: 4, streets: true, halls: 16, ditch: true }, 'Denmark, about 980: a perfect circle quartered by two streets'),
  e('broch', 'a broch', H, [2], 'stone', 'tower', { r: 9, thick: 4, noLadders: true, gateMul: 1.3 }, 'Iron Age Scotland: a hollow drystone tower'),
  e('nuraghe', 'a nuraghe', H, [2], 'stone', 'tower', { r: 8, thick: 3, bastions: 3, noLadders: true }, 'Bronze Age Sardinia: towers of great unmortared stones'),
  e('towerhouse', 'a tower house', H, [2], 'stone', 'tower', { side: 14, square: true, barmkin: true, noLadders: true }, 'Scotland and Ireland, fourteenth to seventeenth centuries'),
  e('peel', 'a peel tower', H, [2], 'stone', 'tower', { side: 10, square: true, barmkin: true, noLadders: true, segMul: 0.9 }, 'the Anglo-Scottish border'),
  e('shellkeep', 'a shell keep', H, [2], 'stone', 'motte', { r: 14, bailey: 34, shell: true }, 'Norman England and France, twelfth century'),
  e('martello', 'a Martello tower', H, [2], 'stone', 'tower', { r: 8, thick: 3, noLadders: true, ditch: true, segMul: 1.4 }, 'the coasts of the British Empire, early nineteenth century'),
  e('kasbah', 'a kasbah', H, [2, 3], 'earth', 'kasbah', { w: 40, h: 40, towers: 4, tall: true }, 'the Maghreb: the fortified house and citadel of rammed earth (the tighremt)'),
  e('ribat', 'a ribat', H, [2], 'stone', 'kasbah', { w: 34, h: 34, towers: 4, round: true }, 'North Africa, eighth and ninth centuries: a fortified house of devotion'),
  e('tulou', 'a tulou', H, [2], 'earth', 'tulou', { r: 26, rings: 2, rooms: 28, noLadders: true, gateMul: 1.4 }, 'Fujian, China, twelfth to twentieth centuries: a round communal fortress'),
  e('sanseong', 'a mountain fortress (sanseong)', H, [2, 3], 'stone', 'contour', { r: 40, rings: 2, gates: 3, segMul: 1.2 }, 'Korea, from the Three Kingdoms on: walls run along the ridges'),
  e('kirchenburg', 'a fortified church', H, [2], 'stone', 'ring', { r: 24, banks: 0, gates: 1, keep: true, towers: 2 }, 'Transylvania, thirteenth to sixteenth centuries'),
  e('pukara', 'a pukara', H, [2], 'stone', 'contour', { r: 30, rings: 3, gates: 1 }, 'the Andes: walled hilltops of the Inca and before'),
  e('yamajiro', 'a mountain castle (yamajiro)', H, [2], 'timber', 'contour', { r: 34, rings: 3, gates: 2, segMul: 1.1 }, 'Japan, fourteenth to sixteenth centuries'),
  e('presidio', 'a presidio', H, [2], 'earth', 'castrum', { w: 50, h: 50, gates: 1, towers: 2, bastions: true, flank: true }, 'New Spain, sixteenth to nineteenth centuries: adobe walls, two bastions'),
  e('sich', 'a Cossack sich', H, [1, 2], 'timber', 'ring', { r: 30, banks: 1, gates: 2, water: true, moat: true }, 'the Dnieper, sixteenth to eighteenth centuries: a fortress on a river island'),
  e('tidal', 'a tidal-island fortress', H, [2, 3], 'stone', 'island', { r: 26, tidal: true, gateMul: 1.2 }, 'Normandy and Cornwall: a hold reached on foot only at low water'),
  // ===================== HISTORIC: the fortress =====================
  e('concentric', 'a concentric castle', H, [3], 'stone', 'concentric', { rings: 2, w: 60, h: 54, towers: 8, gatehouse: true, concentric: true, moat: true }, 'Edwardian Wales, late thirteenth century'),
  e('crusader', 'a crusader castle', H, [3], 'stone', 'concentric', { rings: 2, w: 56, h: 50, towers: 7, glacis: true, concentric: true, segMul: 1.2 }, 'the Levant, twelfth and thirteenth centuries'),
  e('theodosian', 'a triple land wall', H, [3], 'stone', 'triple', { span: 120, towers: 6, moat: true, concentric: true, segMul: 1.3 }, 'Constantinople, fifth century: a moat, an outer wall, an inner wall'),
  e('traceitalienne', 'a star fort', H, [3], 'earth', 'star', { points: 5, r: 40, ravelins: 5, glacis: true, flank: true, segMul: 1.3 }, 'Italy, sixteenth century: the trace italienne, low walls and angled bastions'),
  e('vauban', 'a bastioned fortress of the Vauban school', H, [3], 'stone', 'star', { points: 6, r: 46, ravelins: 6, glacis: true, flank: true, moat: true, segMul: 1.35 }, 'France and its frontiers, seventeenth century'),
  e('hirajiro', 'a stone-walled castle (hirajiro)', H, [3], 'stone', 'japan', { w: 60, h: 56, baileys: 3, masugata: true, moat: true, noLadders: true }, 'Japan, sixteenth and seventeenth centuries: sloped stone bases, a tower keep'),
  e('wengcheng', 'a walled city with barbicans', H, [3], 'brick', 'barbican', { w: 70, h: 60, gates: 4, towers: 8, moat: true, segMul: 1.3 }, 'Ming China: every gate guarded by a second walled court (the wengcheng)'),
  e('greatwall', 'a frontier wall with watchtowers', H, [3], 'brick', 'wall', { span: 130, towers: 6, segMul: 1.4 }, 'the long walls of northern China'),
  e('limes', 'a frontier wall with milecastles', H, [2, 3], 'stone', 'wall', { span: 120, towers: 4, ditch: true, segMul: 1.1 }, 'Roman Britain, from AD 122'),
  e('kremlin', 'a kremlin', H, [3], 'brick', 'kremlin', { r: 40, towers: 6, segMul: 1.3, water: true }, 'Russia: a city\'s citadel, triangular on its river bluff'),
  e('ordensburg', 'a brick castle of a military order', H, [3], 'brick', 'concentric', { rings: 2, w: 54, h: 48, towers: 4, moat: true, segMul: 1.25 }, 'Prussia and Livonia, thirteenth to fifteenth centuries'),
  e('alcazaba', 'an alcazaba', H, [3], 'earth', 'contour', { r: 40, rings: 2, gates: 2, towers: 6, segMul: 1.2 }, 'al-Andalus: the hilltop citadel above the medina'),
  e('durg', 'a hill fort (durg)', H, [3], 'stone', 'contour', { r: 48, rings: 3, gates: 3, noLadders: true, segMul: 1.3 }, 'the Deccan and Rajasthan: forts along a hill\'s whole crown'),
  e('mughalfort', 'a red sandstone fort', H, [3], 'stone', 'barbican', { w: 66, h: 56, gates: 2, towers: 10, moat: true, segMul: 1.3 }, 'Mughal India, sixteenth and seventeenth centuries'),
  e('zimbabwe', 'a great drystone enclosure', H, [3], 'stone', 'enclosure', { r: 36, inner: true, segMul: 1.35, noLadders: true }, 'southern Africa, eleventh to fifteenth centuries'),
  e('ganuwa', 'a walled city of earth', H, [3], 'earth', 'ring', { r: 46, banks: 1, gates: 8, ditch: true, segMul: 1.2 }, 'Hausaland: the city walls (ganuwa) of Kano and its peers'),
  e('zigzag', 'a terraced zigzag fortress', H, [3], 'stone', 'zigzag', { span: 100, tiers: 3, segMul: 1.5, unbreachable: true }, 'the Inca, fifteenth century: three tiers of fitted, saw-toothed walls above Cusco'),
  e('plateau', 'a plateau fortress', H, [3], 'stone', 'contour', { r: 44, rings: 1, gates: 1, cliff: true, noLadders: true, noRam: false }, 'Judea, first century BC: a palace-fortress on a cliff-girt mesa'),
  e('rockfortress', 'a rock fortress', H, [3], 'stone', 'rock', { r: 30, terraces: 3, noLadders: true }, 'Sri Lanka, fifth century: a palace on the summit of a sheer rock'),
  e('cyclopean', 'a cyclopean citadel', H, [3], 'stone', 'enclosure', { r: 34, inner: false, gallery: true, segMul: 1.4 }, 'Mycenaean Greece, thirteenth century BC: walls of boulders no men seemed able to lift'),
  e('buhen', 'a river frontier fortress', H, [3], 'brick', 'castrum', { w: 60, h: 56, gates: 2, towers: 10, ditch: true, bastions: true, flank: true }, 'Middle Kingdom Egypt in Nubia, about 1860 BC'),
  e('doublewall', 'a double-walled city with a moat', H, [3], 'brick', 'concentric', { rings: 2, w: 70, h: 62, towers: 10, moat: true, concentric: true }, 'Babylon, sixth century BC'),
  e('murusdacicus', 'a hill fortress of fitted ashlar and timber', H, [3], 'stone', 'contour', { r: 36, rings: 2, gates: 1, segMul: 1.2 }, 'Dacia, first century: the murus dacicus'),
  e('oppidum', 'an oppidum', H, [2, 3], 'earth', 'contour', { r: 50, rings: 1, gates: 2, segMul: 1.15 }, 'Iron Age Gaul: a hill town behind the murus gallicus of timber, stone and earth'),
  e('hillfort', 'a multivallate hill fort', H, [2, 3], 'earth', 'contour', { r: 44, rings: 4, gates: 2, ditch: true, segMul: 1.2 }, 'Iron Age Britain: ramparts and ditches, three and four deep'),
  e('hwaseong', 'a fortress city of the late Joseon kind', H, [3], 'stone', 'barbican', { w: 72, h: 60, gates: 4, towers: 8, segMul: 1.3, flank: true }, 'Korea, 1796: walls with barbicans, sentry posts and arrow towers'),
  e('cite', 'a double-walled cite', H, [3], 'stone', 'concentric', { rings: 2, w: 66, h: 50, towers: 12, concentric: true }, 'Languedoc: the walled hill town with two circuits of towers'),
  // ===================== FANTASY: what the genre keeps drawing =====================
  e('mountainhold', 'a hold carved into a mountain', F, [2, 3], 'rock', 'cliff', { span: 90, halls: 6, unbreachable: true, noLadders: true, gateMul: 1.8 }, 'fantasy: the gate in the cliff, the halls behind it, the mountain for a wall', ['caverns', 'material']),
  e('treecity', 'a city in the trees', F, [2, 3], 'livingwood', 'tree', { r: 36, trunks: 9, regrow: true, noRam: true }, 'fantasy: halls in living trees, joined by bridges, the gate a stair', ['verdant']),
  e('wizardtower', 'a wizard\'s tower', F, [2], 'stone', 'spire', { r: 8, noLadders: true, gateMul: 1.6 }, 'fantasy: one tall tower and its stair, and something on the top floor', null),
  e('darkcitadel', 'a black citadel on a fiery mountain', F, [3], 'obsidian', 'concentric', { rings: 3, w: 64, h: 58, towers: 9, concentric: true, segMul: 1.4 }, 'fantasy: the dark lord\'s keep above a lake of fire', ['fire', 'kiln']),
  e('icepalace', 'an ice palace', F, [2, 3], 'ice', 'crystal', { r: 30, facets: 6, regrow: true, segMul: 0.9 }, 'fantasy: walls of ice that the cold mends', ['frost']),
  e('skycastle', 'a castle on a floating island', F, [3], 'stone', 'island', { r: 30, floating: true, chains: true, noRam: true, noLadders: true }, 'fantasy: the hold in the sky, reached by bridge, by wing, or not at all', ['nodes', 'void']),
  e('necropolis', 'a fortress of bone', F, [2, 3], 'bone', 'ribs', { span: 80, ribs: 9 }, 'fantasy: a keep built of what the last war left lying', ['shadow', 'seal']),
  e('giantkeep', 'a giant\'s keep', F, [3], 'stone', 'tower', { r: 16, thick: 6, noLadders: true, segMul: 1.6, gateMul: 2 }, 'fantasy: everything at three times the size, including the doorstep', null),
  e('dragonroost', 'a dragon\'s roost', F, [3], 'rock', 'rock', { r: 34, terraces: 2, noRam: true }, 'fantasy: a mountain-top hall built round whatever sleeps in it', ['fire', 'caverns']),
  e('seacitadel', 'a sea citadel', F, [2, 3], 'stone', 'island', { r: 28, tidal: true, moat: true }, 'fantasy: walls rising sheer out of the sea, a harbour for a gate', ['salt']),
  e('labyrinth', 'a labyrinth fortress', F, [2, 3], 'stone', 'maze', { n: 9, shifting: false, falseWalls: true }, 'fantasy: the walls are the defence, and so is getting lost between them', null),
  e('clockwork', 'a clockwork citadel', F, [3], 'brass', 'concentric', { rings: 3, w: 56, h: 56, towers: 6, shifting: true }, 'fantasy: rings of wall that turn on a schedule', ['cog', 'bureau']),
  e('crystalspire', 'a crystal spire', F, [2, 3], 'crystal', 'crystal', { r: 24, facets: 8, segMul: 1.2 }, 'fantasy: a tower grown, not built, that sings when struck', ['nodes']),
  e('hollowhill', 'a hollow hill of the fair folk', F, [1, 2], 'earth', 'ring', { r: 22, banks: 3, gates: 0, falseWalls: true }, 'fantasy and folklore: the mound whose door is only there at the right hour', ['verdant', 'shadow']),
  e('warren', 'a goblin warren', F, [1, 2], 'rock', 'maze', { n: 7, falseWalls: true, segMul: 0.8 }, 'fantasy: a hill riddled with tunnels, every hole a sally port', ['caverns']),
  e('icewall', 'a colossal wall of ice', F, [3], 'ice', 'wall', { span: 130, towers: 3, regrow: true, segMul: 1.8, noLadders: true }, 'fantasy: one wall across the whole north, and whatever it keeps out', ['frost']),
  e('stonecircle', 'a warded ring of standing stones', F, [1, 2], 'rock', 'ring', { r: 18, stones: 12, gates: 0, unbreachable: true, falseWalls: true }, 'fantasy and folklore: a circle no hostile thing may cross, except where it may', ['verdant', 'material']),
  e('mirrorfort', 'a fortress of mirrors', F, [2, 3], 'crystal', 'crystal', { r: 26, facets: 12, falseWalls: true }, 'fantasy: half of its walls are reflections of the other half', ['shadow']),
  e('fungalkeep', 'a fungal keep', F, [2], 'fungus', 'tree', { r: 26, trunks: 7, regrow: true, segMul: 0.8 }, 'fantasy: a keep grown from caps and stalks, which grows back', ['caverns', 'verdant']),
  e('cloudmonastery', 'a monastery fortress above the clouds', F, [2, 3], 'stone', 'rock', { r: 22, terraces: 4, noLadders: true }, 'fantasy: a hold on a needle of rock, its stair the only way', ['nodes', 'material']),
  e('chainhold', 'a citadel hung on chains', F, [3], 'stone', 'island', { r: 26, chains: true, floating: true, noRam: true }, 'fantasy: a fortress slung between chains as thick as roads', ['seal']),
  e('filingbastion', 'a bastion of filing cabinets', F, [2, 3], 'paper', 'barbican', { w: 54, h: 46, gates: 1, towers: 4, segMul: 1.1 }, 'the Brass Bureau: a wall of drawers, alphabetised, and a gate that requires the form', ['bureau', 'gilded']),
  e('bourse', 'a gilded bourse-fortress', F, [3], 'brass', 'barbican', { w: 60, h: 50, gates: 2, towers: 6 }, 'the Grand Exchange: a market that can close its doors against a war', ['gilded']),
  e('saltkeep', 'a keep of salt', F, [2, 3], 'salt', 'kasbah', { w: 40, h: 40, towers: 4, regrow: true }, 'the Salt: walls the brine re-crusts every tide', ['salt']),
  e('glassfort', 'a fortress of fused glass', F, [2, 3], 'glass', 'crystal', { r: 26, facets: 7, segMul: 0.9 }, 'the Kiln: sand fired into a wall, and fired again', ['kiln', 'fire']),
  e('voidanchor', 'a void anchor', F, [3], 'obsidian', 'spire', { r: 10, floating: true, noRam: true, noLadders: true }, 'the Void: a tower nailed to nothing', ['void']),
  e('cogfortress', 'a fortress of cogs', F, [3], 'brass', 'concentric', { rings: 2, w: 58, h: 58, towers: 8, shifting: true }, 'the Cog: the walls are the mechanism', ['cog']),
  e('undercroft', 'an undercroft stronghold', F, [2, 3], 'rock', 'cliff', { span: 70, halls: 4, unbreachable: true }, 'the Under: a hold beneath the floor of something else', ['under', 'caverns']),
  e('shadowkeep', 'a keep that is mostly shadow', F, [2, 3], 'shadow', 'concentric', { rings: 1, w: 46, h: 46, towers: 4, falseWalls: true }, 'the Umbral Reach: where the shadow of a wall is as good as the wall', ['shadow']),
  e('emberforge', 'a forge-citadel', F, [2, 3], 'obsidian', 'kasbah', { w: 44, h: 44, towers: 4, oil: true }, 'the Ember Wastes: the smiths\' hold, where the oil is always hot', ['fire']),
  e('rimehold', 'a rime-hold', F, [2], 'ice', 'tower', { r: 10, thick: 4, regrow: true, noLadders: true }, 'the Rime Expanse: a tower the frost keeps building', ['frost']),
  e('thornwall', 'a wall of living thorn', F, [1, 2], 'thorn', 'ring', { r: 26, gates: 1, regrow: true, segMul: 1.1 }, 'the Verdant Snarl: a hedge with opinions about riders', ['verdant']),
  e('bellfortress', 'a fortress of bells', F, [2, 3], 'brass', 'spire', { r: 12, noLadders: true }, 'the obscure kind: every tower a belfry, every bell a warning', null),
  e('turtlefort', 'a fortress on a giant turtle\'s back', F, [3], 'stone', 'island', { r: 28, shell: true, floating: false, tidal: true }, 'fantasy and myth: a citadel carried on something old and slow', ['salt', 'material']),
  e('walkingcastle', 'a castle on legs', F, [2, 3], 'brass', 'tower', { side: 16, square: true, legs: true, shifting: true }, 'fantasy: the fortress that walks to the fight, or away from it', null),
  e('gingerbread', 'a keep of baked walls', F, [1], 'cake', 'kasbah', { w: 24, h: 24, towers: 2, segMul: 0.6, regrow: false }, 'the obscure fairy-tale kind: the walls are edible, and the besiegers know it', null),
  // ===================== TROPE: the obscure and the fan-fiction staples =====================
  e('waterfallbase', 'the hidden base behind the waterfall', T, [1, 2], 'rock', 'cliff', { span: 60, halls: 3, falseWalls: true, unbreachable: true }, 'the trope: the way in is through the water, and only those who know it find it', null),
  e('biggerinside', 'the castle that is bigger inside', T, [2, 3], 'stone', 'concentric', { rings: 3, w: 40, h: 40, towers: 4, concentric: true, plazaMul: 2 }, 'the trope: the plaza is a long way further in than the walls promised', null),
  e('movingstairs', 'the academy castle whose stairs will not stay put', T, [2, 3], 'stone', 'japan', { w: 54, h: 50, baileys: 3, shifting: true }, 'the trope: the passages rearrange themselves, and the defenders know the timetable', null),
  e('secretinn', 'the inn that is secretly a fortress', T, [1], 'timber', 'kasbah', { w: 26, h: 22, towers: 0, gateMul: 3 }, 'the trope: a common room, a cellar of pikes, and a door like a vault', null),
  e('lighthouse', 'the lighthouse at the edge of the world', T, [2], 'stone', 'spire', { r: 7, noLadders: true, tidal: true }, 'the trope: one tower, one keeper, one light that must not go out', ['salt', 'material']),
  e('treehousefort', 'the found family\'s treehouse fort', T, [1], 'timber', 'tree', { r: 14, trunks: 3, noRam: true, segMul: 0.7 }, 'the fan-fiction staple: planks, a rope ladder (pulled up), and a sign about who is allowed', null),
  e('blanketfort', 'the blanket fort', T, [1], 'cloth', 'blanket', { w: 20, h: 14, segMul: 0.25, gateMul: 0.3 }, 'the fan-fiction staple: cushions for walls, a sheet for a roof, morale beyond measure', null),
  e('cafestronghold', 'the coffee-house stronghold', T, [1, 2], 'brick', 'kasbah', { w: 30, h: 24, towers: 1, oil: true }, 'the alternate-universe staple: the defenders are baristas, and the oil is coffee', null),
  e('safehouse', 'the shared safehouse with one bed', T, [1], 'brick', 'tower', { side: 10, square: true, gateMul: 1.5 }, 'the fan-fiction staple: rivals forced to hold the same small room', null),
  e('snowglobe', 'the keep under a glass dome', T, [2, 3], 'glass', 'crystal', { r: 22, facets: 16, dome: true, noLadders: true }, 'the trope: a perfect little castle in a perfect little bubble', null),
  e('cursedcastle', 'the cursed castle whose roses keep the time', T, [2, 3], 'thorn', 'concentric', { rings: 2, w: 48, h: 44, towers: 4, regrow: true }, 'the fairy-tale trope: a wall of briars that closes behind whoever came in', null),
  e('sentientkeep', 'the keep that rearranges its rooms', T, [2, 3], 'stone', 'maze', { n: 8, shifting: true, falseWalls: true }, 'the trope: the house is on the defenders\' side', null),
  e('frozentime', 'the fortress where time stopped', T, [3], 'stone', 'concentric', { rings: 2, w: 50, h: 50, towers: 6, frozenTime: true }, 'the obscure trope: inside its walls the clocks have not moved since the curse', null),
  e('tidalabbey', 'the abbey fortress cut off by the tide', T, [2, 3], 'stone', 'island', { r: 24, tidal: true, gateMul: 1.4 }, 'the trope (and the history behind it): the causeway drowns twice a day', null),
  e('library', 'the floating library citadel', T, [3], 'paper', 'island', { r: 26, floating: true, noRam: true }, 'the fan-fiction staple: every book in every world, and the walls are shelves', ['nodes', 'bureau']),
  e('wallofshields', 'the last stand behind a wall of shields', T, [1], 'timber', 'ring', { r: 12, gates: 0, segMul: 0.7 }, 'the trope: no fort at all, only the shield wall and the dawn', null),
  // ===================== CROSSING: what a river battle is fought over (v11.52) =====================
  e('ford', 'a ford', C, [1], 'water', 'crossing', { kind: 'ford', span: 30, fordW: 6 }, 'everywhere a river runs shallow over gravel'),
  e('steppingstones', 'stepping-stones', C, [1], 'stone', 'crossing', { kind: 'ford', span: 26, fordW: 3, stones: 9 }, 'a brook anywhere; one man at a time'),
  e('trestle', 'a timber trestle bridge', C, [1, 2], 'timber', 'crossing', { kind: 'bridge', span: 30, bridgeW: 2.2, piers: 4 }, 'any country with trees and a carpenter'),
  e('archbridge', 'a stone arch bridge', C, [2, 3], 'stone', 'crossing', { kind: 'bridge', span: 34, bridgeW: 2.6, arches: 3 }, 'Rome and after: the arch that outlived the empire'),
  e('pontoon', 'a pontoon bridge', C, [1], 'timber', 'crossing', { kind: 'bridge', span: 36, bridgeW: 2, boats: 9, cut: true }, 'armies on the march, from the Persians at the Hellespont on'),
  e('coveredbridge', 'a covered bridge', C, [2], 'timber', 'crossing', { kind: 'bridge', span: 28, bridgeW: 2.4, roofed: true }, 'New England and the Alps: a barn over a river'),
  e('bridgetowers', 'a fortified bridge with gate-towers', C, [2, 3], 'stone', 'crossing', { kind: 'bridge', span: 34, bridgeW: 2.6, towers: 2, gate: true }, 'medieval Europe: the bridge that was also the toll and the wall'),
  e('causeway', 'a causeway over the flats', C, [1, 2], 'stone', 'crossing', { kind: 'causeway', span: 40, bridgeW: 3, tidal: true }, 'tidal coasts: the road that drowns twice a day'),
  e('swingbridge', 'a swing-bridge', C, [2], 'brass', 'crossing', { kind: 'bridge', span: 30, bridgeW: 2.2, swing: true }, 'the Cog: it turns on its schedule', ['cog']),
  e('basaltbridge', 'a basalt bridge over slag', C, [2, 3], 'obsidian', 'crossing', { kind: 'bridge', span: 32, bridgeW: 2.4, noFord: true }, 'the Ember Wastes: the only way over', ['fire', 'kiln']),
  e('iceroad', 'an ice road', C, [1], 'ice', 'crossing', { kind: 'ford', span: 40, fordW: 40, ice: true }, 'the Rime Expanse: the whole river is the ford', ['frost']),
  e('voidbridge', 'a bridge over nothing', C, [2, 3], 'obsidian', 'crossing', { kind: 'bridge', span: 30, bridgeW: 2, voidBridge: true }, 'the Void: under it there is nothing at all', ['void']),
  e('ropebridge', 'a rope bridge', C, [1], 'rope', 'crossing', { kind: 'bridge', span: 30, bridgeW: 1.2, sway: true }, 'gorges everywhere: one file, holding on'),
  e('ferry', 'a ferry stage', C, [1], 'timber', 'crossing', { kind: 'ferry', span: 30, boats: 2 }, 'any wide river without a bridge: the crossing goes back and forth'),
  e('weir', 'a weir with a mill-leat', C, [1, 2], 'stone', 'crossing', { kind: 'ford', span: 30, fordW: 5, weir: true }, 'any mill river: the weir is a ford when the leat is shut'),  // ===================== V1208_GAMUT (2026-11-13) - the audit's twelve: the gamut re-checked against the full historical range =====================
  // Appended after the crossings so no earlier plan's sheet index moves. Each on a proven form; generic archetypes, real names.
  e('gusuku', 'a gusuku', H, [2, 3], 'stone', 'contour', { r: 36, rings: 2, gates: 2, cliff: true, segMul: 1.2 }, 'the Ryukyu Kingdom, twelfth to sixteenth centuries: curved limestone walls that follow the ridge'),
  e('bastle', 'a bastle house', H, [1, 2], 'stone', 'tower', { square: true, side: 10, barmkin: true, noLadders: true, segMul: 1.3 }, 'the Anglo-Scottish Border, sixteenth and seventeenth centuries: a fortified farmhouse, the beasts below and the family above'),
  e('wasserburg', 'a water castle', H, [2, 3], 'stone', 'castrum', { w: 36, h: 32, gates: 1, towers: 4, rounded: true, ditch: true, moat: true, segMul: 1.15 }, 'the Low Countries and the Rhineland, thirteenth to fifteenth centuries: a castle standing in its own moat'),
  e('promontory', 'a promontory fort', H, [1, 2], 'earth', 'contour', { r: 34, rings: 1, cliff: true, gates: 1, ditch: true }, 'the Atlantic headlands of Ireland, Wales and Brittany, the Iron Age: banks across the neck, the sea for the other three walls'),
  e('ziggurat', 'a temple-platform precinct', H, [3], 'brick', 'concentric', { rings: 3, w: 56, h: 56, towers: 0, gatehouse: true, segMul: 1.25, noLadders: true }, 'Sumer and Babylon: a stepped platform of baked brick inside a walled precinct'),
  e('polygonal', 'a polygonal fort', H, [3], 'earth', 'star', { points: 6, r: 38, ravelins: 0, moat: true, flank: true, segMul: 1.35, noLadders: true }, 'Prussia, Austria and the Palmerston forts, nineteenth century: a low polygon with caponiers in the ditch instead of bastions'),
  e('cliffdwelling', 'a cliff-alcove pueblo', H, [2], 'stone', 'cliff', { r: 30, span: 44, halls: 6 }, 'the canyon country of the American Southwest, twelfth and thirteenth centuries: masonry rooms set into a cliff alcove, reached by ladder'),
  e('moatedtemple', 'a moated temple-city', H, [3], 'stone', 'concentric', { rings: 2, w: 70, h: 60, towers: 4, gatehouse: true, moat: true, segMul: 1.2 }, 'the Khmer plains, ninth to thirteenth centuries: a broad moat, a laterite wall, causeways to the gates'),
  e('mudtowers', 'a mud tower-city', H, [2, 3], 'earth', 'kasbah', { w: 44, h: 38, towers: 6, tall: true, rooms: 40, segMul: 1.1 }, 'the Hadramawt and the Sahel: tower-houses of sun-dried brick packed shoulder to shoulder behind one wall'),
  e('castlecompound', 'a castle compound of many kings', H, [3], 'stone', 'enclosure', { r: 40, inner: 3, tiers: 2, span: 60 }, 'the Ethiopian highlands, seventeenth century: several stone castles of successive kings inside one curtain'),
  e('coastalwalled', 'a walled coastal city', H, [2, 3], 'stone', 'castrum', { w: 60, h: 36, gates: 3, towers: 0, ditch: false, segMul: 1.1 }, 'the Yucatan coast, thirteenth to fifteenth centuries: a low thick wall on three sides, the cliff and sea on the fourth'),
  e('bergfried', 'a hill castle with a bergfried', H, [2, 3], 'stone', 'motte', { r: 9, bailey: 26, shell: false, segMul: 1.2 }, 'the German lands, twelfth to fourteenth centuries: a tall refuge tower on the crag, the hall and bailey below'),
];

const BY_ID = new Map(FORTIFICATIONS.map((f) => [f.id, f]));
export function byId(id) { return BY_ID.get(id) || null; }
export function counts() {
  const c = { historic: 0, fantasy: 0, trope: 0, crossing: 0, all: FORTIFICATIONS.length };   // V1152_CROSSINGS
  for (const f of FORTIFICATIONS) c[f.shelf] += 1;
  return c;
}

// ---------------------------------------------------------------------------
// WHICH ONE A FORT IS
// ---------------------------------------------------------------------------

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  // v11.53 — a final mix: FNV-1a's top bits barely move when only the last character varies (measured on the locales' pick)
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16;
  return h >>> 0;
}

/**
 * The fortification a March fort of this stage is, on this plane family,
 * seeded (so the same square always grows the same kind of place). A plane's
 * own fantasy kinds weigh heaviest there; the historic kinds belong anywhere a
 * people of the Material builds (the Steppe and the Reach most of all); the
 * tropes turn up now and then, everywhere.
 */
/** V1208_FORT_VARIETY - no one FORM (ring, castrum, star, contour, tower, ...) may hold more than this share of a pool's weight. A stage-1
 *  pool was 12 rings of 28 kinds: the player saw rings. Forms are rescaled so the gamut that EXISTS is the gamut that is MET. */
export const FORM_CAP = 0.25;
export function balanceForms(pool) {
  const total = pool.reduce((n, [, w]) => n + w, 0);
  if (!(total > 0)) return pool;
  const byForm = new Map();
  for (const [f, w] of pool) byForm.set(f.plan, (byForm.get(f.plan) || 0) + w);
  const over = [...byForm.entries()].filter(([, w]) => w > total * FORM_CAP);
  if (!over.length) return pool;
  const scale = new Map(over.map(([form, w]) => [form, (total * FORM_CAP) / w]));
  return pool.map(([f, w]) => [f, w * (scale.get(f.plan) || 1)]);
}

export function pickFor(stage, family, seed, opts = {}) {
  const st = Math.max(1, Math.min(3, stage | 0));
  const fam = family || 'material';
  if (opts && opts.force) { const forced = BY_ID.get(opts.force); if (forced && forced.shelf !== C) return forced; }   // V1208_FORT_VARIETY - a named plan
  let pool = [];
  for (const f of FORTIFICATIONS) {
    if (!f.stages.includes(st) || f.shelf === C) continue;   // V1152_CROSSINGS - a crossing is not a fort
    let w;
    if (f.shelf === H) w = (fam === 'material' || fam === 'reach') ? 3 : 0.6;
    else if (f.shelf === F) w = f.planes ? (f.planes.includes(fam) ? 6 : 0) : 1;
    else w = f.planes ? (f.planes.includes(fam) ? 1.2 : 0.15) : 0.35;
    if (w > 0) pool.push([f, w]);
  }
  if (!(opts && opts.unbalanced)) pool = balanceForms(pool);   // V1208_FORT_VARIETY
  const total = pool.reduce((n, [, w]) => n + w, 0);
  let r = (hashStr(`fort:${seed}`) / 4294967296) * total;
  for (const [f, w] of pool) { r -= w; if (r <= 0) return f; }
  return pool.length ? pool[pool.length - 1][0] : FORTIFICATIONS[0];
}

/** The siege traits of an entry, as siege.js reads them. */
// V1186_FORTRESS — plans that are a front only: the rest is terrain or nothing at all.
const OPEN_PLANS = new Set(['wall', 'cliff', 'zigzag', 'crossing', 'blanket']);
/**
 * Whether the plan encloses, and its depth as a fraction of its width, read
 * off the plan's own geometry. The diagram has always drawn the whole plan;
 * the battle now fights it whole.
 */
export function enclosureOf(f) {
  const ent = typeof f === 'string' ? byId(f) : f;
  if (!ent) return { closed: true, depth: 0.75 };
  if (OPEN_PLANS.has(ent.plan)) return { closed: false, depth: 0 };
  const p = planOf(ent);
  let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity;
  const see = (x, y) => { if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (y < mny) mny = y; if (y > mxy) mxy = y; };
  for (const l of p.lines) { see(l.x1, l.y1); see(l.x2, l.y2); }
  for (const c of p.circles) { see(c.x - c.r, c.y - c.r); see(c.x + c.r, c.y + c.r); }
  for (const a of p.arcs) { see(a.x - a.r, a.y - a.r); see(a.x + a.r, a.y + a.r); }
  for (const q of p.polys) for (const pt of q.pts) see(pt[0], pt[1]);
  const w = mxx - mnx, d = mxy - mny;
  const ratio = w > 1e-6 && d > 0 ? Math.max(0.45, Math.min(1.05, d / w)) : 0.75;
  return { closed: true, depth: ratio };
}

/**
 * V1187_FIELD_DETAIL — what of the plan the battle draws beyond its front:
 * a ditch, a second bank, a keep. Read off the plan's own parts, once.
 */
export function planDetailOf(f) {
  const ent = typeof f === 'string' ? byId(f) : f;
  if (!ent) return null;
  const parts = partsOfPlan(planOf(ent));
  const has = (p) => { const s = parts[p]; return !!(s && (s.lines.length || s.circles.length || s.arcs.length || s.polys.length)); };
  const radii = ((parts.BANK && parts.BANK.circles) || []).map((c) => c[2])
    .concat(((parts.BANK && parts.BANK.arcs) || []).map((a) => a[2]));
  const bank2 = new Set(radii.map((r) => Math.round(r))).size >= 2 || ((ent.banks | 0) >= 2);
  let keep = null;
  const kp = parts.KEEP;
  if (kp && ent.plan !== 'tower' && ent.plan !== 'spire') {
    let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity;
    const see = (x, y) => { if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (y < mny) mny = y; if (y > mxy) mxy = y; };
    for (const l of kp.lines) { see(l[0], l[1]); see(l[2], l[3]); }
    for (const c of kp.circles) { see(c[0] - c[2], c[1] - c[2]); see(c[0] + c[2], c[1] + c[2]); }
    for (const p of kp.polys) for (const q of p) see(q[0], q[1]);
    if (isFinite(mnx)) keep = { w: mxx - mnx, d: mxy - mny };
  }
  return { ditch: has('DITCH') || !!ent.ditch || !!ent.moat, water: has('WATER') || !!ent.moat, bank2, keep, towers: has('TOWER') };
}

export function siegeTraits(f) {
  if (!f) return null;
  const k = ['segMul', 'gateMul', 'towers', 'oil', 'moat', 'noLadders', 'noRam', 'unbreachable', 'regrow', 'flank', 'concentric', 'falseWalls', 'shifting', 'tidal', 'floating', 'plazaMul', 'frozenTime'];
  const out = { id: f.id, name: f.name, stuff: f.stuff, shelf: f.shelf, plan: f.plan, enclosure: enclosureOf(f), detail: planDetailOf(f) };   // V1186_FORTRESS; V1187_FIELD_DETAIL
  for (const key of k) if (f[key] != null) out[key] = f[key];
  return out;
}

// ---------------------------------------------------------------------------
// THE PLANS — DXF geometry on named layers
// ---------------------------------------------------------------------------

/** The parts a plan draws, each its own layer, coloured as a surveyor would (AutoCAD colour numbers). */
export const PARTS = {
  CURTAIN: 7, TOWER: 1, GATE: 2, DITCH: 5, KEEP: 6, BANK: 3, WATER: 4, HALL: 8, WARD: 30, GLACIS: 9, TERRACE: 32, FEATURE: 40,
};

function sheet(id) {
  const g = { id, lines: [], circles: [], arcs: [], polys: [], texts: [] };
  const L = (part) => `${id.toUpperCase()}-${part}`;
  g.line = (part, x1, y1, x2, y2) => g.lines.push({ layer: L(part), x1, y1, x2, y2 });
  g.circle = (part, x, y, r) => g.circles.push({ layer: L(part), x, y, r });
  g.arc = (part, x, y, r, a0, a1) => g.arcs.push({ layer: L(part), x, y, r, a0, a1 });
  g.poly = (part, pts, closed) => g.polys.push({ layer: L(part), pts: pts.map(([x, y]) => [round(x), round(y)]), closed: !!closed });
  g.rect = (part, cx, cy, w, h) => g.poly(part, [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]], true);
  g.text = (part, x, y, h, s) => g.texts.push({ layer: L(part), x, y, h, s });
  return g;
}
const round = (v) => Math.round(v * 100) / 100;
const ring = (r, n, rot = 0) => Array.from({ length: n }, (_, i) => [Math.cos(rot + (i / n) * Math.PI * 2) * r, Math.sin(rot + (i / n) * Math.PI * 2) * r]);
/** A circle with gaps for gates, as arcs (so a gate reads as a gap in the curtain). */
function gatedCircle(g, part, r, gates, gap = 10) {
  if (!gates) { g.circle(part, 0, 0, r); return; }
  for (let i = 0; i < gates; i++) {
    const a = 270 + (i * 360) / gates;
    g.arc(part, 0, 0, r, a + gap / 2, a + 360 / gates - gap / 2);
    const ra = (a * Math.PI) / 180;
    g.line('GATE', Math.cos(ra) * (r - 2), Math.sin(ra) * (r - 2), Math.cos(ra) * (r + 2), Math.sin(ra) * (r + 2));
  }
}
function towersOn(g, pts, size) { for (const [x, y] of pts) g.circle('TOWER', x, y, size); }
function rectWall(g, w, h, gates, towers, opts = {}) {
  const x0 = -w / 2, y0 = -h / 2;
  const corners = [[x0, y0], [-x0, y0], [-x0, -y0], [x0, -y0]];
  if (opts.rounded) {
    const rr = Math.min(w, h) * 0.12;
    g.poly('CURTAIN', [[x0 + rr, y0], [-x0 - rr, y0]]); g.poly('CURTAIN', [[-x0, y0 + rr], [-x0, -y0 - rr]]);
    g.poly('CURTAIN', [[-x0 - rr, -y0], [x0 + rr, -y0]]); g.poly('CURTAIN', [[x0, -y0 - rr], [x0, y0 + rr]]);
    g.arc('CURTAIN', x0 + rr, y0 + rr, rr, 180, 270); g.arc('CURTAIN', -x0 - rr, y0 + rr, rr, 270, 360);
    g.arc('CURTAIN', -x0 - rr, -y0 - rr, rr, 0, 90); g.arc('CURTAIN', x0 + rr, -y0 - rr, rr, 90, 180);
  } else g.poly('CURTAIN', corners, true);
  const mids = [[0, y0], [-x0, 0], [0, -y0], [x0, 0]];
  for (let i = 0; i < Math.min(4, gates | 0); i++) g.rect('GATE', mids[i][0], mids[i][1], i % 2 ? 3 : 6, i % 2 ? 6 : 3);
  const tw = towers | 0;
  if (tw) {
    const pts = corners.slice(0, Math.min(4, tw));
    for (let i = 4; i < tw; i++) { const s = mids[(i - 4) % 4]; pts.push([s[0] * (i % 2 ? 0.5 : 1) + (i % 2 ? (s === mids[1] || s === mids[3] ? 0 : w / 4) : 0), s[1]]); }
    if (opts.bastions) for (const [x, y] of pts) g.poly('TOWER', [[x - 3, y - 3], [x + 3, y - 3], [x + 3, y + 3], [x - 3, y + 3]], true);
    else towersOn(g, pts, 2.6);
  }
}

/** The recipes: each draws a plan on its layers. */
const RECIPES = {
  ring(g, f) {
    const r = f.r || 22;
    gatedCircle(g, f.stuff === 'earth' ? 'BANK' : 'CURTAIN', r, f.gates == null ? 1 : f.gates);
    for (let b = 1; b < (f.banks || 0); b++) gatedCircle(g, 'BANK', r + b * 4, f.gates == null ? 1 : f.gates);
    if (f.ditch) g.circle('DITCH', 0, 0, r + (f.banks || 1) * 4 + 2);
    if (f.water) g.circle('WATER', 0, 0, r + 9);
    if (f.streets) { g.line('WARD', -r, 0, r, 0); g.line('WARD', 0, -r, 0, r); }
    for (let i = 0; i < (f.halls || 0); i++) {
      const q = i % 4, k = Math.floor(i / 4), a = (q * Math.PI) / 2 + Math.PI / 4, d = r * 0.55;
      const cx = Math.cos(a) * d + (k - 1.5) * 2.2 * Math.sin(a), cy = Math.sin(a) * d - (k - 1.5) * 2.2 * Math.cos(a);
      g.rect('HALL', cx, cy, 2, 6);
    }
    if (f.stones) for (const [x, y] of ring(r, f.stones)) g.rect('FEATURE', x, y, 1.6, 2.4);
    if (f.keep) g.rect('KEEP', 0, 0, 10, 16);
    if (f.towers) towersOn(g, ring(r, f.towers, Math.PI / 4), 2.4);
    // a timber or thorn ring shows its stakes (or thorns) round the curtain, as a surveyor ticks a palisade
    if (f.stuff === 'timber' || f.stuff === 'thorn') for (const [x, y] of ring(r, 20)) g.line('FEATURE', x * 0.96, y * 0.96, x * 1.04, y * 1.04);
    if (f.id === 'wallofshields') for (const [x, y] of ring(r, 14)) g.circle('FEATURE', x, y, 1.1);   // the shields themselves
  },
  motte(g, f) {
    const r = f.r || 10, b = f.bailey || 30;
    g.circle('BANK', 0, 0, r);
    if (f.shell) g.circle('KEEP', 0, 0, r - 2); else g.rect('KEEP', 0, 0, r * 0.8, r * 0.8);
    g.circle('DITCH', 0, 0, r + 3);
    g.poly('CURTAIN', [[r + 3, -b * 0.35], [r + b * 0.4, -b * 0.45], [r + b, -b * 0.2], [r + b, b * 0.2], [r + b * 0.4, b * 0.45], [r + 3, b * 0.35]]);
    g.rect('GATE', r + b, 0, 3, 5);
    g.line('FEATURE', r + 3, 0, r - 1, 0);   // the bridge up the motte
    for (let i = 0; i < 3; i++) g.rect('HALL', r + b * 0.4 + i * 6, b * 0.12, 4, 6);
  },
  castrum(g, f) {
    rectWall(g, f.w || 50, f.h || 40, f.gates == null ? 4 : f.gates, f.towers || 0, { rounded: f.rounded, bastions: f.bastions });
    if (f.ditch) g.rect('DITCH', 0, 0, (f.w || 50) + 10, (f.h || 40) + 10);
    if (f.abatis) for (let i = -3; i <= 3; i++) g.line('FEATURE', i * 5, -(f.h || 30) / 2 - 8, i * 5 + 2, -(f.h || 30) / 2 - 11);
    if ((f.gates | 0) >= 4) { g.line('WARD', 0, -(f.h || 40) / 2, 0, (f.h || 40) / 2); g.line('WARD', -(f.w || 50) / 2, 0, (f.w || 50) / 2, 0); g.rect('KEEP', 0, 0, 10, 8); }
  },
  star(g, f) {
    const n = f.points || 5, R = f.r || 40, r = R * 0.68;
    const pts = [];
    for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2; pts.push([Math.cos(a) * (i % 2 ? r : R), Math.sin(a) * (i % 2 ? r : R)]); }
    g.poly('CURTAIN', pts, true);
    for (let i = 0; i < n; i++) g.circle('TOWER', pts[i * 2][0], pts[i * 2][1], 1.2);
    for (let i = 0; i < (f.ravelins || 0); i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2, d = R * 0.98;
      const c = [Math.cos(a) * d, Math.sin(a) * d], s = 6;
      g.poly('TOWER', [[c[0] + Math.cos(a) * s, c[1] + Math.sin(a) * s], [c[0] + Math.cos(a + 1.9) * s, c[1] + Math.sin(a + 1.9) * s], [c[0] + Math.cos(a - 1.9) * s, c[1] + Math.sin(a - 1.9) * s]], true);
    }
    if (f.moat) g.poly('DITCH', ring(R + 9, n * 2, -Math.PI / 2), true);
    if (f.glacis) g.circle('GLACIS', 0, 0, R + 16);
    g.rect('GATE', 0, r, 4, 3);
  },
  tower(g, f) {
    if (f.square) { const s = f.side || 12; g.rect('KEEP', 0, 0, s, s); g.rect('KEEP', 0, 0, s - 3, s - 3); }
    else { const r = f.r || 9; g.circle('KEEP', 0, 0, r); g.circle('KEEP', 0, 0, r - (f.thick || 3)); g.arc('FEATURE', 0, 0, r - (f.thick || 3) / 2, 20, 160); }
    if (f.barmkin || f.palisade) g.rect(f.palisade ? 'CURTAIN' : 'WARD', 2, 4, (f.side || 18) * 2.2, (f.side || 18) * 1.8);
    if (f.ditch) g.circle('DITCH', 0, 0, (f.r || 8) + 6);
    for (let i = 0; i < (f.bastions || 0); i++) { const a = (i / f.bastions) * Math.PI * 2; g.circle('TOWER', Math.cos(a) * (f.r || 8) * 1.4, Math.sin(a) * (f.r || 8) * 1.4, 3); }
    if (f.legs) for (const [x, y] of ring((f.side || 16) * 0.85, 4, Math.PI / 4)) g.line('FEATURE', x * 0.6, y * 0.6, x * 1.3, y * 1.3);
    g.rect('GATE', 0, -((f.side || (f.r || 9) * 2) / 2), 2.5, 2);
  },
  contour(g, f) {
    const R = f.r || 40, rings = f.rings || 2;
    for (let k = 0; k < rings; k++) {
      const pts = [];
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2, wob = 1 + 0.12 * Math.sin(a * 3 + k) + 0.07 * Math.cos(a * 5 + k * 2);
        pts.push([Math.cos(a) * R * wob * (1 - k * 0.17), Math.sin(a) * R * wob * 0.72 * (1 - k * 0.17)]);
      }
      g.poly(k === 0 ? (f.stuff === 'earth' ? 'BANK' : 'CURTAIN') : (f.terraces ? 'TERRACE' : 'CURTAIN'), pts, true);
    }
    if (f.ditch) { const pts = ring(R * 1.12, 36).map(([x, y]) => [x, y * 0.72]); g.poly('DITCH', pts, true); }
    if (f.cliff) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; g.line('FEATURE', Math.cos(a) * R * 1.05, Math.sin(a) * R * 0.76, Math.cos(a) * R * 1.18, Math.sin(a) * R * 0.85); }
    for (let i = 0; i < (f.gates || 1); i++) { const a = Math.PI / 2 + (i / (f.gates || 1)) * Math.PI * 2; g.rect('GATE', Math.cos(a) * R, Math.sin(a) * R * 0.72, 4, 4); }
    if (f.towers) towersOn(g, ring(R * 0.97, f.towers).map(([x, y]) => [x, y * 0.72]), 2.2);
    g.rect('KEEP', 0, 0, R * 0.22, R * 0.16);
  },
  enclosure(g, f) {
    const R = f.r || 34;
    const pts = [];
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, wob = 1 + 0.15 * Math.sin(a * 2) + 0.05 * Math.sin(a * 7); pts.push([Math.cos(a) * R * wob, Math.sin(a) * R * 0.8 * wob]); }
    g.poly('CURTAIN', pts, true);
    if (f.inner) { g.poly('CURTAIN', pts.map(([x, y]) => [x * 0.62 + 4, y * 0.6]), true); g.circle('FEATURE', R * 0.55, 0, 2.5); }
    if (f.gallery) g.poly('FEATURE', pts.slice(4, 12).map(([x, y]) => [x * 0.92, y * 0.92]));
    g.rect('GATE', 0, R * 0.8, 3, 3);
  },
  zigzag(g, f) {
    const span = f.span || 100, tiers = f.tiers || 3;
    for (let t = 0; t < tiers; t++) {
      const pts = [], y = -t * 8, n = 14;
      for (let i = 0; i <= n; i++) pts.push([-span / 2 + (i / n) * span, y + (i % 2 ? -5 : 0)]);
      g.poly(t === 0 ? 'CURTAIN' : 'TERRACE', pts);
    }
    g.rect('GATE', 0, 2, 3, 3);
    g.rect('KEEP', 0, -tiers * 8 - 10, 20, 10);
  },
  wagons(g, f) {
    const n = f.n || 18, r = f.r || 20;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r, l = (2 * Math.PI * r) / n * 0.42;
      const dx = -Math.sin(a) * l, dy = Math.cos(a) * l, nx = Math.cos(a) * 1.2, ny = Math.sin(a) * 1.2;
      g.poly(i === 0 ? 'GATE' : 'CURTAIN', [[x - dx - nx, y - dy - ny], [x + dx - nx, y + dy - ny], [x + dx + nx, y + dy + ny], [x - dx + nx, y - dy + ny]], true);
    }
    g.circle('WARD', 0, 0, r * 0.3);
  },
  barbican(g, f) {
    const w = f.w || 70, h = f.h || 60;
    rectWall(g, w, h, 0, f.towers || 4, {});
    const mids = [[0, -h / 2, 1], [w / 2, 0, 0], [0, h / 2, -1], [-w / 2, 0, 0]];
    for (let i = 0; i < Math.min(4, f.gates || 1); i++) {
      const [x, y, sy] = mids[i];
      if (sy) { g.poly('WARD', [[x - 6, y], [x - 6, y - sy * 9], [x + 6, y - sy * 9], [x + 6, y]]); g.rect('GATE', x, y - sy * 9, 4, 2); }
      else { const sx = x > 0 ? 1 : -1; g.poly('WARD', [[x, y - 6], [x + sx * 9, y - 6], [x + sx * 9, y + 6], [x, y + 6]]); g.rect('GATE', x + sx * 9, y, 2, 4); }
    }
    if (f.moat) g.rect('WATER', 0, 0, w + 26, h + 26);
    g.rect('KEEP', 0, 0, w * 0.2, h * 0.16);
  },
  kasbah(g, f) {
    const w = f.w || 40, h = f.h || 40;
    g.rect('CURTAIN', 0, 0, w, h);
    const c = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    for (let i = 0; i < Math.min(4, f.towers | 0); i++) f.round ? g.circle('TOWER', c[i][0], c[i][1], 3) : g.rect('TOWER', c[i][0], c[i][1], f.tall ? 7 : 5, f.tall ? 7 : 5);
    g.rect('WARD', 0, 0, w * 0.45, h * 0.45);
    g.rect('GATE', 0, -h / 2, 4, 2);
  },
  tulou(g, f) {
    const r = f.r || 26;
    g.circle('CURTAIN', 0, 0, r);
    for (let k = 1; k < (f.rings || 2); k++) g.circle('HALL', 0, 0, r - k * 7);
    for (let i = 0; i < (f.rooms || 24); i++) { const a = (i / (f.rooms || 24)) * Math.PI * 2; g.line('HALL', Math.cos(a) * (r - 6), Math.sin(a) * (r - 6), Math.cos(a) * r, Math.sin(a) * r); }
    g.circle('FEATURE', 0, 0, 3);
    g.rect('GATE', 0, -r, 3, 2);
  },
  cliff(g, f) {
    const span = f.span || 80;
    const face = [];
    for (let i = 0; i <= 16; i++) face.push([-span / 2 + (i / 16) * span, 6 * Math.sin(i * 1.3) + (i % 3) * 2]);
    g.poly('FEATURE', face);
    g.rect('GATE', 0, 0, 6, 4);
    for (let i = 0; i < (f.halls || 4); i++) g.rect('HALL', (i - (f.halls - 1) / 2) * 14, -18 - (i % 2) * 10, 10, 8);
    g.line('WARD', 0, -2, 0, -14);
    for (let i = 0; i < (f.halls || 4) - 1; i++) g.line('WARD', (i - (f.halls - 1) / 2) * 14 + 5, -18, (i + 1 - (f.halls - 1) / 2) * 14 - 5, -18);
  },
  tree(g, f) {
    const r = f.r || 30, n = f.trunks || 7;
    const pts = ring(r * 0.6, n - 1);
    g.circle('KEEP', 0, 0, 5);
    for (const [x, y] of pts) { g.circle('TOWER', x, y, 3.2); g.line('WARD', 0, 0, x, y); }
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; g.line('CURTAIN', a[0], a[1], b[0], b[1]); }
    g.circle('BANK', 0, 0, r);
    g.rect('GATE', 0, r * 0.6, 2, 4);
  },
  spire(g, f) {
    const r = f.r || 8;
    g.circle('KEEP', 0, 0, r); g.circle('KEEP', 0, 0, r * 0.6);
    for (let k = 0; k < 4; k++) g.arc('FEATURE', 0, 0, r * (0.65 + k * 0.08), k * 90, k * 90 + 80);
    g.circle('CURTAIN', 0, 0, r * 2.4);
    g.rect('GATE', 0, -r * 2.4, 3, 2);
  },
  island(g, f) {
    const R = f.r || 28;
    const pts = [];
    for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, wob = 1 + 0.18 * Math.sin(a * 3) + 0.08 * Math.cos(a * 5); pts.push([Math.cos(a) * R * wob, Math.sin(a) * R * 0.8 * wob]); }
    g.poly(f.floating ? 'FEATURE' : 'BANK', pts, true);
    g.poly('CURTAIN', pts.map(([x, y]) => [x * 0.7, y * 0.7]), true);
    g.rect('KEEP', 0, 0, R * 0.3, R * 0.26);
    if (f.tidal || !f.floating) g.poly('WATER', ring(R * 1.4, 30).map(([x, y]) => [x, y * 0.8]), true);
    if (f.tidal) g.line('FEATURE', 0, R * 0.8, 0, R * 1.6);   // the causeway
    if (f.chains) for (const [x, y] of ring(R * 0.9, 4, Math.PI / 4)) g.line('FEATURE', x, y * 0.8, x * 1.7, y * 1.36);
    if (f.shell) for (let i = 0; i < 6; i++) g.line('FEATURE', 0, 0, ...ring(R * 0.7, 6)[i]);
    g.rect('GATE', 0, R * 0.56, 3, 2);
  },
  maze(g, f) {
    const n = f.n || 8, s = 6, o = (n * s) / 2;
    g.rect('CURTAIN', 0, 0, n * s, n * s);
    let h = hashStr(g.id);
    const rnd = () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return h / 4294967296; };
    for (let i = 1; i < n; i++) for (let j = 0; j < n; j++) {
      if (rnd() < 0.5) g.line('WARD', -o + i * s, -o + j * s, -o + i * s, -o + (j + 1) * s);
      else g.line('WARD', -o + j * s, -o + i * s, -o + (j + 1) * s, -o + i * s);
    }
    g.rect('GATE', 0, -o, 3, 2);
    g.rect('KEEP', 0, 0, s, s);
  },
  wall(g, f) {
    const span = f.span || 120;
    g.line('CURTAIN', -span / 2, 0, span / 2, 0);
    g.line('CURTAIN', -span / 2, 2, span / 2, 2);
    for (let i = 0; i <= (f.towers || 4); i++) g.rect('TOWER', -span / 2 + (i / (f.towers || 4)) * span, 1, 5, 6);
    if (f.ditch) g.line('DITCH', -span / 2, -6, span / 2, -6);
    g.rect('GATE', 0, 1, 3, 4);
  },
  kremlin(g, f) {
    const r = f.r || 40;
    const tri = [[-r, r * 0.4], [r, r * 0.5], [r * 0.1, -r * 0.7]];
    g.poly('CURTAIN', tri, true);
    for (const [x, y] of tri) g.circle('TOWER', x, y, 3.5);
    for (let i = 0; i < Math.max(0, (f.towers || 3) - 3); i++) { const a = tri[i % 3], b = tri[(i + 1) % 3]; g.rect('TOWER', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 4, 4); }
    if (f.water) g.poly('WATER', [[-r * 1.3, r * 0.65], [r * 1.3, r * 0.75]]);
    g.rect('KEEP', 0, 0, r * 0.25, r * 0.2);
    g.rect('GATE', -r * 0.45, -r * 0.14, 3, 3);
  },
  concentric(g, f) {
    const w = f.w || 56, h = f.h || 50, rings = f.rings || 2;
    for (let k = 0; k < rings; k++) {
      const sc = 1 - k * 0.32;
      rectWall(g, w * sc, h * sc, k === 0 ? 1 : 1, k === 0 ? (f.towers || 4) : Math.min(4, f.towers || 4), {});
    }
    if (f.gatehouse) g.rect('GATE', 0, -h / 2, 8, 6);
    if (f.moat) g.rect('WATER', 0, 0, w + 16, h + 16);
    if (f.glacis) g.poly('GLACIS', [[-w / 2 - 6, h / 2 + 4], [w / 2 + 6, h / 2 + 4], [w / 2 + 2, h / 2 + 10], [-w / 2 - 2, h / 2 + 10]], true);
    g.rect('KEEP', 0, 0, w * 0.18, h * 0.18);
  },
  triple(g, f) {
    const span = f.span || 120;
    if (f.moat) g.line('WATER', -span / 2, -10, span / 2, -10);
    g.line('CURTAIN', -span / 2, -5, span / 2, -5);
    g.line('CURTAIN', -span / 2, 3, span / 2, 3);
    for (let i = 0; i <= (f.towers || 6); i++) { const x = -span / 2 + (i / (f.towers || 6)) * span; g.rect('TOWER', x, -5, 3, 3); g.rect('TOWER', x + span / (f.towers || 6) / 2, 3, 4, 4); }
    g.rect('GATE', 0, -1, 4, 9);
  },
  japan(g, f) {
    const w = f.w || 60, h = f.h || 56, n = f.baileys || 3;
    for (let k = 0; k < n; k++) { const sc = 1 - k * 0.27; g.rect(k === 0 ? 'CURTAIN' : 'WARD', k * 4, -k * 3, w * sc, h * sc); }
    if (f.masugata) { g.rect('GATE', -w / 2 + 8, h / 2, 8, 8); g.line('GATE', -w / 2 + 4, h / 2 + 4, -w / 2 + 12, h / 2 + 4); }
    else g.rect('GATE', 0, h / 2, 4, 3);
    if (f.moat) g.rect('WATER', 0, 0, w + 14, h + 14);
    g.rect('KEEP', n * 4, -n * 3, 10, 9);
  },
  crystal(g, f) {
    const r = f.r || 26, n = f.facets || 6;
    g.poly('CURTAIN', ring(r, n, Math.PI / n), true);
    g.poly('KEEP', ring(r * 0.38, n), true);
    for (const [x, y] of ring(r, n, Math.PI / n)) g.line('FEATURE', x * 0.38, y * 0.38, x, y);
    if (f.dome) g.circle('FEATURE', 0, 0, r * 1.18);
    g.rect('GATE', 0, -r * Math.cos(Math.PI / n), 3, 2);
  },
  ribs(g, f) {
    const span = f.span || 80, n = f.ribs || 9;
    g.line('KEEP', -span / 2, 0, span / 2, 0);
    for (let i = 0; i < n; i++) { const x = -span / 2 + ((i + 0.5) / n) * span; g.arc('CURTAIN', x, 0, 9, 20, 160); g.arc('CURTAIN', x, 0, 9, 200, 340); }
    g.circle('KEEP', span / 2 + 6, 0, 6);
    g.rect('GATE', -span / 2, 0, 3, 5);
  },
  rock(g, f) {
    const R = f.r || 30, n = f.terraces || 3;
    for (let k = 0; k < n; k++) {
      const pts = [];
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, wob = 1 + 0.1 * Math.sin(a * 4 + k); pts.push([Math.cos(a) * R * wob * (1 - k * 0.22), Math.sin(a) * R * 0.85 * wob * (1 - k * 0.22)]); }
      g.poly(k === 0 ? 'FEATURE' : 'TERRACE', pts, true);
    }
    g.rect('KEEP', 0, 0, R * 0.3, R * 0.24);
    const stair = [];
    for (let i = 0; i <= 8; i++) stair.push([Math.sin(i) * 3, R * 0.85 - i * (R * 0.75 / 8)]);
    g.poly('WARD', stair);
    g.rect('GATE', 0, R * 0.85, 3, 2);
  },
  crossing(g, f) {
    const span = f.span || 30, w = 3.2;
    // the banks
    g.poly('WATER', [[-span / 2, -w / 2], [span / 2, -w / 2]]); g.poly('WATER', [[-span / 2, w / 2], [span / 2, w / 2]]);
    if (f.kind === 'ford' || f.weir) {
      const fw = Math.min(span, f.fordW || 6);
      for (let x = -fw / 2; x <= fw / 2; x += (f.stones ? fw / (f.stones - 1) : 1.2)) for (let z = -w / 2 + 0.4; z <= w / 2 - 0.4; z += 0.9) g.circle('FEATURE', x, z, f.stones ? 0.5 : 0.25);
      if (f.weir) { g.line('CURTAIN', -fw / 2 - 1, -w / 2, -fw / 2 - 1, w / 2); g.poly('WARD', [[-fw / 2 - 1, w / 2], [-fw / 2 - 8, w / 2 + 3], [-fw / 2 - 14, w / 2 + 3]]); g.rect('HALL', -fw / 2 - 14, w / 2 + 5, 4, 3); }
      if (f.ice) for (let x = -span / 2; x <= span / 2; x += 3) g.line('FEATURE', x, -w / 2, x + 1.5, w / 2);
    }
    if (f.kind === 'bridge' || f.kind === 'causeway') {
      const bw = f.bridgeW || 2.4, L = f.kind === 'causeway' ? span * 0.9 : w + 2;
      const z0 = -L / 2, z1 = L / 2;
      g.rect('CURTAIN', 0, 0, bw, L);
      if (f.piers) for (let k = 1; k < f.piers; k++) g.rect('TOWER', 0, z0 + (k / f.piers) * L, bw + 0.6, 0.4);
      if (f.arches) for (let k = 0; k < f.arches; k++) g.arc('FEATURE', 0, z0 + ((k + 0.5) / f.arches) * L, bw * 0.45, 0, 180);
      if (f.boats) for (let k = 0; k < f.boats; k++) g.rect('FEATURE', 0, z0 + ((k + 0.5) / f.boats) * L, bw + 1.2, L / f.boats * 0.7);
      if (f.towers) { g.rect('TOWER', 0, z0 - 1.5, bw + 3, 3); g.rect('TOWER', 0, z1 + 1.5, bw + 3, 3); }
      if (f.gate) g.rect('GATE', 0, z0 - 1.5, bw, 1);
      if (f.roofed) { g.line('HALL', -bw / 2 - 0.4, z0, -bw / 2 - 0.4, z1); g.line('HALL', bw / 2 + 0.4, z0, bw / 2 + 0.4, z1); }
      if (f.swing) { g.circle('TOWER', 0, 0, 0.8); g.poly('FEATURE', [[0, 0], [L / 2, -L / 2 * 0.6]]); }
      if (f.sway) { g.poly('FEATURE', [[-bw / 2, z0], [-bw / 2 - 0.8, 0], [-bw / 2, z1]]); g.poly('FEATURE', [[bw / 2, z0], [bw / 2 + 0.8, 0], [bw / 2, z1]]); }
      if (f.voidBridge) for (let x = -span / 2; x <= span / 2; x += 2) g.circle('FEATURE', x, (x % 4 ? 1 : -1) * 1.1, 0.15);
      if (f.tidal) for (let x = -span / 2; x <= span / 2; x += 2.5) g.line('WATER', x, -w / 2 - 2, x + 1, -w / 2 - 2.6);
    }
    if (f.kind === 'ferry') { g.rect('HALL', -2, -w / 2 - 2, 4, 2); g.rect('HALL', 2, w / 2 + 2, 4, 2); g.line('FEATURE', -2, -w / 2, 2, w / 2); for (let k = 0; k < (f.boats || 2); k++) g.rect('FEATURE', (k ? 1 : -1) * 3, 0, 2.4, 1.2); }
  },
  blanket(g, f) {
    const w = f.w || 20, h = f.h || 14;
    for (let i = 0; i < 5; i++) g.rect('CURTAIN', -w / 2 + 2 + i * (w - 4) / 4, -h / 2, 4, 3);   // cushions
    for (let i = 0; i < 3; i++) g.rect('CURTAIN', w / 2, -h / 2 + 3 + i * 4, 3, 4);
    g.rect('KEEP', -w / 2, 0, 3, h);                                                          // the sofa
    g.poly('FEATURE', [[-w / 2, -h / 2], [w / 2, h / 2]]); g.poly('FEATURE', [[w / 2, -h / 2], [-w / 2, h / 2]]);   // the sheet's folds
    g.circle('FEATURE', 0, 0, 1.2);                                                           // the torch
    g.rect('GATE', 0, h / 2, 4, 1);
  },
};

/** The plan of one fortification, on its layers. */
export function planOf(f) {
  const g = sheet(f.id);
  (RECIPES[f.plan] || RECIPES.ring)(g, f);
  return g;
}

// ---------------------------------------------------------------------------
// THE BLOCK LIBRARY — one AutoCAD R12 DXF of every plan
// ---------------------------------------------------------------------------

const P = (c, v) => `${c}\n${v}\n`;
const num = (v) => String(round(v));
function entitiesOf(g) {
  let s = '';
  for (const l of g.lines) s += P(0, 'LINE') + P(8, l.layer) + P(10, num(l.x1)) + P(20, num(l.y1)) + P(30, 0) + P(11, num(l.x2)) + P(21, num(l.y2)) + P(31, 0);
  for (const c of g.circles) s += P(0, 'CIRCLE') + P(8, c.layer) + P(10, num(c.x)) + P(20, num(c.y)) + P(30, 0) + P(40, num(c.r));
  for (const a of g.arcs) s += P(0, 'ARC') + P(8, a.layer) + P(10, num(a.x)) + P(20, num(a.y)) + P(30, 0) + P(40, num(a.r)) + P(50, num(a.a0)) + P(51, num(a.a1));
  for (const p of g.polys) {
    s += P(0, 'POLYLINE') + P(8, p.layer) + P(66, 1) + P(70, p.closed ? 1 : 0);
    for (const [x, y] of p.pts) s += P(0, 'VERTEX') + P(8, p.layer) + P(10, num(x)) + P(20, num(y)) + P(30, 0);
    s += P(0, 'SEQEND') + P(8, p.layer);
  }
  for (const t of g.texts) s += P(0, 'TEXT') + P(8, t.layer) + P(10, num(t.x)) + P(20, num(t.y)) + P(30, 0) + P(40, num(t.h)) + P(1, t.s);
  return s;
}

export const LIBRARY_COLS = 10, LIBRARY_CELL = 180;
/** Where entry i sits on the library sheet (its INSERT point). */
export function sheetSpot(i) { return [(i % LIBRARY_COLS) * LIBRARY_CELL, -Math.floor(i / LIBRARY_COLS) * LIBRARY_CELL]; }

/**
 * Every plan as one AutoCAD R12 DXF block library: a LAYER table (each part
 * of each plan coloured as PARTS says), a BLOCK per fortification (named by
 * its id, upper-case), and a sheet in ENTITIES that INSERTs each block in a
 * grid with its name and provenance under it. ASCII only: names are written
 * plain, as R12 expects.
 */
export function libraryDXF(list = FORTIFICATIONS) {
  const plans = list.map(planOf);
  const layers = new Set(['0', 'SHEET-TITLE', 'SHEET-NOTE', 'SHEET-FRAME']);
  for (const g of plans) for (const k of ['lines', 'circles', 'arcs', 'polys', 'texts']) for (const it of g[k]) layers.add(it.layer);
  const ascii = (s) => String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/[^\x20-\x7e]/g, '?');
  let s = P(0, 'SECTION') + P(2, 'HEADER') + P(9, '$ACADVER') + P(1, 'AC1009') + P(9, '$INSUNITS') + P(70, 6)
    + P(9, '$EXTMIN') + P(10, 0) + P(20, num(-Math.ceil(list.length / LIBRARY_COLS) * LIBRARY_CELL)) + P(9, '$EXTMAX') + P(10, LIBRARY_COLS * LIBRARY_CELL) + P(20, LIBRARY_CELL) + P(0, 'ENDSEC');
  s += P(0, 'SECTION') + P(2, 'TABLES') + P(0, 'TABLE') + P(2, 'LAYER') + P(70, layers.size);
  for (const L of [...layers].sort()) {
    const part = L.split('-').pop();
    s += P(0, 'LAYER') + P(2, L) + P(70, 0) + P(62, PARTS[part] || (L.startsWith('SHEET') ? 7 : 7)) + P(6, 'CONTINUOUS');
  }
  s += P(0, 'ENDTAB') + P(0, 'ENDSEC');
  s += P(0, 'SECTION') + P(2, 'BLOCKS');
  for (const g of plans) {
    const name = g.id.toUpperCase();
    s += P(0, 'BLOCK') + P(8, '0') + P(2, name) + P(70, 0) + P(10, 0) + P(20, 0) + P(30, 0) + P(3, name) + entitiesOf(g) + P(0, 'ENDBLK') + P(8, '0');
  }
  s += P(0, 'ENDSEC');
  s += P(0, 'SECTION') + P(2, 'ENTITIES');
  s += P(0, 'TEXT') + P(8, 'SHEET-TITLE') + P(10, 0) + P(20, LIBRARY_CELL * 0.6) + P(30, 0) + P(40, 14)
    + P(1, `RIDERS OF THE NINE PLANES - THE FORTIFICATIONS AND CROSSINGS (${list.length} plans: ${counts().historic} historic, ${counts().fantasy} fantasy, ${counts().trope} trope, ${counts().crossing} crossing)`);   // V1152_CROSSINGS
  list.forEach((f, i) => {
    const [x, y] = sheetSpot(i);
    s += P(0, 'INSERT') + P(8, 'SHEET-FRAME') + P(2, f.id.toUpperCase()) + P(10, x) + P(20, y) + P(30, 0) + P(41, 1) + P(42, 1) + P(43, 1) + P(50, 0);
    s += P(0, 'TEXT') + P(8, 'SHEET-TITLE') + P(10, x - 60) + P(20, y - 70) + P(30, 0) + P(40, 5) + P(1, ascii(`${String(i + 1).padStart(3, '0')} ${f.name.toUpperCase()}`));
    s += P(0, 'TEXT') + P(8, 'SHEET-NOTE') + P(10, x - 60) + P(20, y - 78) + P(30, 0) + P(40, 2.6) + P(1, ascii(`${f.shelf}: ${f.from}`).slice(0, 110));
  });
  s += P(0, 'ENDSEC') + P(0, 'EOF');
  return s;
}

// ---------------------------------------------------------------------------
// THE LIBRARY AT RUNTIME — the shipped DXF when it loads; planOf when it does not
// ---------------------------------------------------------------------------

let LOADED = null, LOADING = null;
export const LIBRARY_URL = './polyasset/fortifications/fortifications.dxf';
/** Fetch and decode the shipped library once (browser only; fail-soft). */
export function loadLibrary() {
  if (LOADED || LOADING) return LOADING;
  const w = typeof window !== 'undefined' ? window : null;
  const dec = (w && w.decodeDXF) || (typeof globalThis !== 'undefined' && globalThis.decodeDXF);   // v11.53 — the test DOM binds it to window
  if (typeof fetch !== 'function' || typeof dec !== 'function') return null;
  LOADING = fetch(LIBRARY_URL).then((r) => (r.ok ? r.text() : null)).then((t) => { if (t) LOADED = dec(t); return LOADED; }).catch(() => null);
  return LOADING;
}
export function useLibrary(geom) { LOADED = geom || null; }
/** The plan to draw: the library's block of that name when it has one, else planOf. Both carry lines/circles/polys/arcs. */
export function planToDraw(f) {
  const b = LOADED && LOADED.blocks && LOADED.blocks[f.id.toUpperCase()];
  if (b) return { from: 'dxf', lines: b.lines.map((l) => ({ x1: l[0], y1: l[1], x2: l[2], y2: l[3] })), circles: b.circles.map((c) => ({ x: c[0], y: c[1], r: c[2] })), polys: b.polys.map((p) => ({ pts: p })), arcs: [] };
  const g = planOf(f);
  return { from: 'plan', lines: g.lines, circles: g.circles, polys: g.polys, arcs: g.arcs };
}

// ---------------------------------------------------------------------------
// V1156_DXF_WALLS — THE PLAN'S FRONT, for the siege's wall
// ---------------------------------------------------------------------------

export const TRACE_SAMPLES = 49;
const FRONT_PARTS = ['CURTAIN', 'TOWER', 'GATE'];
const emptyParts = () => ({ lines: [], circles: [], arcs: [], polys: [] });

/** planOf's geometry grouped by part (the layer's last word): { CURTAIN: { lines, circles, arcs, polys }, ... } in plan units. */
export function partsOfPlan(g) {
  const out = {};
  const put = (layer, kind, v) => { const part = String(layer).split('-').pop(); (out[part] || (out[part] = emptyParts()))[kind].push(v); };
  for (const l of g.lines) put(l.layer, 'lines', [l.x1, l.y1, l.x2, l.y2]);
  for (const c of g.circles) put(c.layer, 'circles', [c.x, c.y, c.r]);
  for (const a of g.arcs) put(a.layer, 'arcs', [a.x, a.y, a.r, a.a0, a.a1]);
  for (const p of g.polys) put(p.layer, 'polys', p.closed ? p.pts.concat([p.pts[0]]) : p.pts);
  return out;
}

/** The same parts read out of the decoded block library: the block's layers, less its sheet spot. */
export function partsOfDXF(geom, f) {
  const i = FORTIFICATIONS.indexOf(f);
  if (!geom || !geom.byLayer || i < 0) return null;
  const [sx, sy] = sheetSpot(i);
  const pre = `${f.id.toUpperCase()}-`;
  const out = {};
  for (const [L, b] of Object.entries(geom.byLayer)) {
    if (L.indexOf(pre) !== 0) continue;
    const part = L.slice(pre.length);
    const o = out[part] || (out[part] = emptyParts());
    for (const l of b.lines || []) o.lines.push([l[0] - sx, l[1] - sy, l[2] - sx, l[3] - sy]);
    for (const c of b.circles || []) o.circles.push([c[0] - sx, c[1] - sy, c[2]]);
    for (const a of b.arcs || []) o.arcs.push([a[0] - sx, a[1] - sy, a[2], a[3], a[4]]);
    // V1156_DXF_EXACT — a polyline that is only the flattening of one of this layer's circles or arcs is not read twice
    const rings = (b.circles || []).map((c) => [c[0], c[1], c[2]]).concat((b.arcs || []).map((a) => [a[0], a[1], a[2]]));
    const flattening = (p) => p.length > 2 && rings.some(([cx, cy, r]) => p.every(([x, y]) => Math.abs(Math.hypot(x - cx, y - cy) - r) < 0.02));
    for (const p of b.polys || []) if (!flattening(p)) o.polys.push(p.map(([x, y]) => [x - sx, y - sy]));
  }
  return out;
}

/** The frontmost y each primitive offers at column x (front is -y, the side the gate faces). */
function frontAt(set, x, eps) {
  let best = Infinity;
  const seg = (x1, y1, x2, y2) => {
    if (Math.abs(x2 - x1) < 1e-9) { if (Math.abs(x - x1) <= eps) best = Math.min(best, y1, y2); return; }
    const lo = Math.min(x1, x2), hi = Math.max(x1, x2);
    if (x < lo - 1e-9 || x > hi + 1e-9) return;
    best = Math.min(best, y1 + (y2 - y1) * ((x - x1) / (x2 - x1)));
  };
  for (const l of set.lines) seg(l[0], l[1], l[2], l[3]);
  for (const p of set.polys) for (let k = 1; k < p.length; k++) seg(p[k - 1][0], p[k - 1][1], p[k][0], p[k][1]);
  // V1156_DXF_TANGENT — a column touching a circle at its side is on it, whatever the last bit of the centre says
  for (const c of set.circles) { const dx = x - c[0]; if (Math.abs(dx) <= c[2] + 1e-9) best = Math.min(best, c[1] - Math.sqrt(Math.max(0, c[2] * c[2] - dx * dx))); }
  for (const a of set.arcs) {
    const dx = x - a[0];
    if (Math.abs(dx) > a[2] + 1e-9) continue;
    const dy = -Math.sqrt(Math.max(0, a[2] * a[2] - dx * dx));   // V1156_DXF_TANGENT                       // the near (front) point of the circle at x
    let ang = (Math.atan2(dy, dx) * 180) / Math.PI; if (ang < 0) ang += 360;
    let a0 = a[3] % 360, a1 = a[4] % 360; if (a0 < 0) a0 += 360; if (a1 < 0) a1 += 360;
    const inArc = a0 <= a1 ? (ang >= a0 && ang <= a1) : (ang >= a0 || ang <= a1);
    if (inArc) best = Math.min(best, a[1] + dy);
  }
  return best;
}

/**
 * The front of a plan: { xs (-1..1), off (fractions of the plan's width, from the mean), width, parts } or null.
 * `parts` from partsOfPlan(planOf(f)) or partsOfDXF(decoded, f).
 */
export function frontTraceOfParts(parts, n = TRACE_SAMPLES) {
  if (!parts) return null;
  const pick = (names) => { const s = emptyParts(); for (const nm of names) { const p = parts[nm]; if (p) for (const k of Object.keys(s)) s[k] = s[k].concat(p[k]); } return s; };
  let set = pick(FRONT_PARTS);
  const has = (s) => s.lines.length + s.circles.length + s.arcs.length + s.polys.length > 0;
  if (!has(set) || !(parts.CURTAIN && has(parts.CURTAIN))) set = pick(FRONT_PARTS.concat(['BANK']));
  if (!has(set)) set = pick(['KEEP']);
  if (!has(set)) return null;
  let mnx = Infinity, mxx = -Infinity;
  const see = (x) => { if (x < mnx) mnx = x; if (x > mxx) mxx = x; };
  for (const l of set.lines) { see(l[0]); see(l[2]); }
  for (const p of set.polys) for (const q of p) see(q[0]);
  for (const c of set.circles) { see(c[0] - c[2]); see(c[0] + c[2]); }
  for (const a of set.arcs) { see(a[0] - a[2]); see(a[0] + a[2]); }
  const width = mxx - mnx;
  if (!(width > 1e-6)) return null;
  // V1156_DXF_WALLS_FIX — the back of a plan is never its front: a column whose frontmost geometry lies behind the
  // plan's middle (a gate's gap, seen through to the far wall) is a gap, and is bridged like one
  let mny = Infinity, mxy = -Infinity;
  const seeY = (y) => { if (y < mny) mny = y; if (y > mxy) mxy = y; };
  for (const l of set.lines) { seeY(l[1]); seeY(l[3]); }
  for (const p of set.polys) for (const q of p) seeY(q[1]);
  for (const c of set.circles) { seeY(c[1] - c[2]); seeY(c[1] + c[2]); }
  for (const a of set.arcs) { seeY(a[1] - a[2]); seeY(a[1] + a[2]); }
  const middle = (mny + mxy) / 2;
  const eps = width / (n - 1) / 2;
  const ys = [];
  for (let k = 0; k < n; k++) { const x = mnx + (width * k) / (n - 1); const y = frontAt(set, x, eps); ys.push(Number.isFinite(y) && y <= middle + 1e-9 ? y : null); }
  // a column with nothing in it (a gap the gate leaves) is bridged from its neighbours
  for (let k = 0; k < n; k++) {
    if (ys[k] != null) continue;
    let a = k - 1; while (a >= 0 && ys[a] == null) a--;
    let b = k + 1; while (b < n && ys[b] == null) b++;
    ys[k] = a >= 0 && b < n ? ys[a] + (ys[b] - ys[a]) * ((k - a) / (b - a)) : (a >= 0 ? ys[a] : b < n ? ys[b] : 0);
  }
  const mean = ys.reduce((s, y) => s + y, 0) / n;
  return { xs: ys.map((_, k) => -1 + (2 * k) / (n - 1)), off: ys.map((y) => (y - mean) / width), width };
}
const TRACES = new Map();
/** The front of fortification `f` (or its id), from its plan: cached, deterministic. */
export function frontTrace(f) {
  const ent = typeof f === 'string' ? byId(f) : f;
  if (!ent) return null;
  if (!TRACES.has(ent.id)) TRACES.set(ent.id, frontTraceOfParts(partsOfPlan(planOf(ent))));
  return TRACES.get(ent.id);
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];
  const c = counts();
  if (c.historic < 50 || c.fantasy < 30 || c.trope < 12 || c.crossing < 12) problems.push(`the catalogue is thin: ${JSON.stringify(c)}`);   // V1152_CROSSINGS
  for (let s = 0; s < 120; s++) for (const st of [1, 2, 3]) if (pickFor(st, s % 2 ? 'material' : 'cog', `x${s}`).shelf === C) problems.push('a crossing was picked as a fort');
  const ids = new Set();
  for (const f of FORTIFICATIONS) {
    if (ids.has(f.id)) problems.push(`two entries called ${f.id}`);
    ids.add(f.id);
    if (!RECIPES[f.plan]) problems.push(`${f.id} has no recipe ${f.plan}`);
    if (!f.stages.length || f.stages.some((s) => s < 1 || s > 3)) problems.push(`${f.id} stands at no stage`);
    if (!f.from) problems.push(`${f.id} says nowhere it is from`);
    const g = planOf(f);
    const n = g.lines.length + g.circles.length + g.arcs.length + g.polys.length;
    if (n < 3) problems.push(`${f.id}'s plan draws ${n} things`);
    for (const k of ['lines', 'circles', 'arcs', 'polys']) for (const it of g[k]) {
      if (!it.layer.startsWith(`${f.id.toUpperCase()}-`) || !(it.layer.split('-').pop() in PARTS)) problems.push(`${f.id} draws on ${it.layer}`);
      const vals = k === 'polys' ? it.pts.flat() : Object.values(it).filter((v) => typeof v === 'number');
      if (vals.some((v) => !isFinite(v))) problems.push(`${f.id} draws a non-number`);
    }
  }
  for (let st = 1; st <= 3; st++) for (const fam of ['material', 'fire', 'frost', 'shadow', 'verdant', 'caverns', 'bureau', 'nodes', 'seal', 'gilded', 'salt', 'cog', 'kiln', 'void', 'under']) {
    const seen = new Set();
    for (let s = 0; s < 60; s++) seen.add(pickFor(st, fam, `${fam}:${st}:${s}`).id);
    if (!seen.size) problems.push(`no fortification for stage ${st} on ${fam}`);
  }
  const frost = new Set(); for (let s = 0; s < 80; s++) frost.add(pickFor(3, 'frost', s).shelf + ':' + pickFor(3, 'frost', s).id);
  if (![...frost].some((k) => k.includes('icewall') || k.includes('icepalace'))) problems.push('the Rime never raises ice');
  if (!byId('icewall').planes || byId('icewall').planes[0] !== 'frost') problems.push('an entry lost its planes');
  { const ember = new Set(); for (let s = 0; s < 80; s++) ember.add(pickFor(3, 'fire', s).id); if (ember.has('icewall') || ember.has('icepalace')) problems.push('the Ember Wastes raised ice'); }
  if (pickFor(2, 'material', 'x').id !== pickFor(2, 'material', 'x').id) problems.push('the pick is not seeded');
  const dxf = libraryDXF(FORTIFICATIONS.slice(0, 3));
  if (!/\nBLOCKS\n/.test(dxf) || !/\nPALISADE\n/.test(dxf) || (dxf.match(/\nINSERT\n/g) || []).length !== 3) problems.push('the library DXF lacks its blocks or inserts');
  if (/[^\x00-\x7f]/.test(dxf)) problems.push('the library DXF is not ASCII');
  return problems;
}
