// ============================================================================
// THE FARTHER RING — v11.81. A second five, and the country that belongs to them.
//
// Leaf module. It imports nothing. The modules that already decide a fight,
// a wall, a harvest, a name, or a piece of tack import this and spread it in.
// Counts double. Yield amounts, grade odds, the six battle wings, the sixteen
// lithologies, the Reach biomes, the Odin cadastre, and the twelve spells do not.
// ============================================================================

export const FAR_ARCANA = {
  brine:  { id: 'brine',  name: 'Brine',  glyph: '~', color: '#5fb8cc',
            beats: 'silt',  blurb: 'The heavy tide. It settles silt, and the gale tears it.' },
  silt:   { id: 'silt',   name: 'Silt',   glyph: '=', color: '#c4ab72',
            beats: 'gale',  blurb: 'What the water laid down. It chokes a wind, and the tide takes it.' },
  gale:   { id: 'gale',   name: 'Gale',   glyph: '*', color: '#9fd8ff',
            beats: 'brine', blurb: 'A law with no ground. It lifts the tide, and the dust stops it.' },
  marrow: { id: 'marrow', name: 'Marrow', glyph: '+', color: '#e0c0b0',
            beats: 'gilt',  blurb: 'The bone under the mint. It spends a leaf, and the leaf gilds it.' },
  gilt:   { id: 'gilt',   name: 'Gilt',   glyph: '$', color: '#e8c268',
            beats: 'marrow', blurb: 'A receipt that grew a country. It plates the bone, and the bone spends it.' },
};

export const FAR_ARCANA_ORDER = ['brine', 'silt', 'gale', 'marrow', 'gilt'];

const FAMILIES = [
  { id: 'shoal', arcana: 'brine', gravity: 'heavy', time: 'swift', magic: 'normal', morphic: 'alterable', ley: 2,
    routine: 'ring', floor: '#12343a', wall: '#1a6a72', accent: '#7fd0c4', tint: '#061418',
    weather: 'shoaltide', weatherName: 'shoal-tide',
    names: ['The First Shoal', 'The Second Bar', 'The Outer Reef'],
    feelings: [
      'Weight is a law and the hours run ahead of the hoof.',
      'The bar is heavy, and the day finishes before the rider does.',
      'Nothing here is light. The clock is the only thing that hurries.',
    ] },
  { id: 'siltbed', arcana: 'silt', gravity: 'heavy', time: 'erratic', magic: 'impeded', morphic: 'static', ley: 1,
    routine: 'columns', floor: '#3a3428', wall: '#6a5a40', accent: '#c4ab72', tint: '#14110c',
    weather: 'siltfall', weatherName: 'silt-fall',
    names: ['The Settled Bed', 'The Second Silt', 'The Deep Loam'],
    feelings: [
      'The ground is heavy and will not be rearranged, and the hours miss their appointments.',
      'Spellwork sinks. The bed has already decided what it is.',
      'Down is down. Time is a rumour the silt does not repeat.',
    ] },
  { id: 'gale', arcana: 'gale', gravity: 'light', time: 'swift', magic: 'enhanced', morphic: 'alterable', ley: 3,
    routine: 'spiral', floor: '#1a2430', wall: '#4a6070', accent: '#9fd8ff', tint: '#070c14',
    weather: 'galeblow', weatherName: 'the blow',
    names: ['The Gale Shelf', 'The Second Blow', 'The High Stair'],
    feelings: [
      'A stride carries, the air wants to burn, and the day runs twice.',
      'Light gravity and a swift clock. Casting here is cheap and late is earlier.',
      'The shelf will be rewritten. The wind has already started.',
    ] },
  { id: 'marrow', arcana: 'marrow', gravity: 'heavy', time: 'normal', magic: 'enhanced', morphic: 'static', ley: 2,
    routine: 'lattice', floor: '#2a2420', wall: '#6a5048', accent: '#e0c0b0', tint: '#100c0a',
    weather: 'marrowdust', weatherName: 'bone-dust',
    names: ['The Marrow Vault', 'The Second Rib', 'The Inner Vault'],
    feelings: [
      'The vault is heavy and will not move, and the air itself wants a fire.',
      'One turn is one turn. The stone is not a suggestion.',
      'Enhanced work, static bone. What you cast stays where the vault put it.',
    ] },
  { id: 'gilt', arcana: 'gilt', gravity: 'subjective', time: 'slow', magic: 'wild', morphic: 'highly', ley: 3,
    routine: 'stamp', floor: '#2a2618', wall: '#6a5a28', accent: '#e8c268', tint: '#100e08',
    weather: 'giltmote', weatherName: 'leaf-mote',
    names: ['The Gilt Mint', 'The Second Leaf', 'The Far Receipt'],
    feelings: [
      'Down is a conviction, the hours are late, and nobody including the mint knows the spell.',
      'The walls are suggestions with a receipt. Time waits on the clerk.',
      'Wild work on slow ground. The leaf plates whatever you insist is the floor.',
    ] },
  { id: 'tidemarsh', arcana: 'brine', gravity: 'heavy', time: 'slow', magic: 'impeded', morphic: 'highly', ley: 2,
    routine: 'iris', floor: '#0e2a32', wall: '#145058', accent: '#5fb8cc', tint: '#041014',
    weather: 'tidestand', weatherName: 'the stand',
    names: ['The Tide Marsh', 'The Second Flood', 'The Heavy Water'],
    feelings: [
      'Heavy, late, and hard to cast in, and the marsh consents to be rearranged by the tide.',
      'The flood is slow. A spell shouted here arrives muffled.',
      'The water is the morphic law. Everything else is weight.',
    ] },
  { id: 'loess', arcana: 'silt', gravity: 'light', time: 'erratic', magic: 'enhanced', morphic: 'highly', ley: 2,
    routine: 'shatter', floor: '#2a2820', wall: '#5a5848', accent: '#d4c89a', tint: '#10100c',
    weather: 'loessblow', weatherName: 'loess-blow',
    names: ['The Loess Stair', 'The Second Drift', 'The Winded Pan'],
    feelings: [
      'The dust is light, the clock misses, and the stair consents to come apart.',
      'Enhanced work in a blow that does not keep time.',
      'A stride carries. The pan has already started to be a different pan.',
    ] },
  { id: 'spume', arcana: 'gale', gravity: 'light', time: 'erratic', magic: 'wild', morphic: 'alterable', ley: 4,
    routine: 'nodearc', floor: '#1a2030', wall: '#3a4860', accent: '#c9d8ff', tint: '#080c16',
    weather: 'spumefret', weatherName: 'spume-fret',
    names: ['The Spume', 'The Second Gust', 'The Erratic Shelf'],
    feelings: [
      'Light, wild, and late to its own appointments. The shelf is ordinary stone that will not stay put in time.',
      'The gust does not know what the spell will do. Neither does the clock.',
      'You carry further. The hour you left in does not arrive with you.',
    ] },
  { id: 'ossuary', arcana: 'marrow', gravity: 'subjective', time: 'swift', magic: 'impeded', morphic: 'static', ley: 2,
    routine: 'tear', floor: '#241c22', wall: '#5c3f52', accent: '#d8b0c4', tint: '#0c080c',
    weather: 'ossuaryhush', weatherName: 'the bone-hush',
    names: ['The Ossuary', 'The Second Crypt', 'The Swift Bone'],
    feelings: [
      'Down is a conviction, the crypt runs ahead, and casting is like shouting into bone.',
      'The bone will not be rearranged. The day will not wait while you try.',
      'Subjective weight, swift time, impeded work. The crypt has already moved on.',
    ] },
];

const FOF = {
  brine:  ['brinewight', 'wolf', 'brigand', 'wraith', 'deepcrawler', 'gloamstalker'],
  silt:   ['siltlurker', 'hollowman', 'duskmoth', 'shadeknight', 'gloamrat', 'deepcrawler'],
  gale:   ['galemote', 'nodewisp', 'wraith', 'wolf', 'duskmoth', 'brigand'],
  marrow: ['marrowjack', 'hollowman', 'shadeknight', 'gloamrat', 'wraith', 'deepcrawler'],
  gilt:   ['gilttoller', 'nodewisp', 'brigand', 'wolf', 'duskmoth', 'gloamstalker'],
};

export const FAR_PLANES = FAMILIES.flatMap((fam, fi) => fam.names.map((name, rank) => {
  const depth = 28 + fi * 3 + rank;
  const density = Math.round((1.15 + rank * 0.08 + (depth - 28) * 0.005) * 100) / 100;
  return {
    id: `${fam.id}_${rank + 1}`,
    name,
    arcana: fam.arcana,
    depth,
    home: false,
    family: fam.id,
    outerRank: rank + 1,
    floor: fam.floor,
    floorGlyphs: ['\u00b7', '.', '\u2219', ',', ' '],
    wall: fam.wall,
    wallGlyphs: ['#', '\u2593', '\u25b2', '\u256c'],
    accent: fam.accent,
    tint: fam.tint,
    enemies: FOF[fam.arcana].slice(),
    density,
    floorTile: `assets/gen/tile-under-${depth % 6}.png`,
    wallTile: `assets/gen/tile-under-${(depth + 1) % 6}.png`,
    props: ['prop-portal'],
    weather: { id: fam.weather, name: fam.weatherName, glyph: '\u00b7', color: fam.accent, rate: 0.12 },
    feeling: fam.feelings[rank],
  };
}));

export const FAR_TRAITS = Object.fromEntries(FAMILIES.map((f) => [f.id, {
  gravity: f.gravity, time: f.time, magic: f.magic, morphic: f.morphic, ley: f.ley,
}]));

export const FAR_PORTALS = Object.fromEntries(FAMILIES.map((f) => [f.id, {
  routine: f.routine, down: f.accent, up: f.floor, speed: 1.0,
  flavour: `The ${f.id} opens in its own law.`,
}]));

export const FAR_LITH = {
  brine:  { name: 'tide-gate',    by: 'gale',   glyph: '~', color: '#5fb8cc' },
  silt:   { name: 'loess plug',   by: 'brine',  glyph: '=', color: '#c4ab72' },
  gale:   { name: 'wind-lattice', by: 'silt',   glyph: '*', color: '#9fd8ff' },
  marrow: { name: 'bone seal',    by: 'gilt',   glyph: '+', color: '#e0c0b0' },
  gilt:   { name: 'leaf-stamp',   by: 'marrow', glyph: '$', color: '#e8c268' },
};
export const FAR_LITH_KEYS = ['brine', 'silt', 'gale', 'marrow', 'gilt'];

export const FAR_ENEMIES = {
  brinewight:  { name: 'a brinewight',  glyph: '\u0182', color: '#7fd0c4', hp: 18, atk: 6, xp: 14, essence: 4, arcana: 'brine',  conductive: true },
  siltlurker:  { name: 'a siltlurker',  glyph: '\u0187', color: '#c4ab72', hp: 20, atk: 6, xp: 14, essence: 3, arcana: 'silt' },
  galemote:    { name: 'a galemote',    glyph: '\u018a', color: '#9fd8ff', hp: 16, atk: 6, xp: 14, essence: 4, arcana: 'gale',   conductive: true },
  marrowjack:  { name: 'a marrowjack',  glyph: '\u0191', color: '#e0c0b0', hp: 22, atk: 7, xp: 16, essence: 4, arcana: 'marrow' },
  gilttoller:  { name: 'a gilttoller',  glyph: '\u0193', color: '#e8c268', hp: 18, atk: 6, xp: 15, essence: 5, arcana: 'gilt' },
};

export const FAR_SEAM = {
  brine:  { salt: 4, grain: 1, good: 'tide salt' },
  silt:   { grain: 2, iron: 2, good: 'loess ore' },
  gale:   { parchment: 3, coin: 2, good: 'gale writs' },
  marrow: { iron: 4, good: 'bone iron' },
  gilt:   { coin: 6, parchment: 2, good: 'gilt leaf' },
};

export const FAR_GOODS = {
  'tide salt':  { worth: 4, of: 'the tide-gate' },
  'loess ore':  { worth: 4, of: 'the loess plug' },
  'gale writs': { worth: 5, of: 'the wind-lattice' },
  'bone iron':  { worth: 5, of: 'the bone seal' },
  'gilt leaf':  { worth: 7, of: 'the leaf-stamp' },
};

export const FAR_CENSUS = {
  brine:  { water: 48, salt: 18, marsh: 12, sward: 8, stone: 8, road: 6 },
  silt:   { soil: 36, marsh: 22, sward: 16, stone: 12, water: 8, road: 6 },
  gale:   { sward: 28, road: 22, stone: 16, glass: 12, void: 12, water: 10 },
  marrow: { stone: 42, crag: 16, scree: 14, ash: 10, road: 8, chasm: 10 },
  gilt:   { glass: 24, road: 20, stone: 18, sward: 16, salt: 12, void: 10 },
};

export const FAR_BIOMES = {
  brine:  ['the Brine Shelf', 'the Kelp Stair', 'the Tide Yard'],
  silt:   ['the Silt Bed', 'the Loess Stair', 'the Dry Pan'],
  gale:   ['the Gale Shelf', 'the Wind Stair', 'the Open Blow'],
  marrow: ['the Marrow Vault', 'the Ossuary Hall', 'the Bone Yard'],
  gilt:   ['the Gilt Mint', 'the Leaf Press', 'the Receipt Hall'],
};

export const FAR_NUDGE = {
  'brine shelf':  { water: 12, salt: 6 },
  'kelp stair':   { marsh: 10, sward: 6 },
  'tide yard':    { water: 16, road: 4 },
  'silt bed':     { soil: 14, marsh: 6 },
  'loess stair':  { soil: 10, stone: 6 },
  'dry pan':      { stone: 8, sward: 6 },
  'gale shelf':   { sward: 10, road: 6 },
  'wind stair':   { road: 10, void: 4 },
  'open blow':    { sward: 12, glass: 4 },
  'marrow vault': { stone: 12, crag: 6 },
  'ossuary hall': { stone: 10, chasm: 4 },
  'bone yard':    { scree: 8, ash: 4 },
  'gilt mint':    { glass: 8, road: 6 },
  'leaf press':   { sward: 8, salt: 4 },
  'receipt hall': { road: 10, glass: 4 },
};

const odd = (id, name, glyph, color, store, coin = 0) =>
  ({ id, name, glyph, color, store, amount: 2, coin });

export const FAR_ODDITIES = {
  brine: [
    odd('tidekelp', 'tide-kelp', '~', '#7fd0c4', 'grain'),
    odd('brinesalt', 'brine-salt', '=', '#dff2ff', 'salt'),
    odd('wreckpitch', 'wreck-pitch', '*', '#5a8a96', 'parchment', 1),
  ],
  silt: [
    odd('loesscake', 'loess-cake', '=', '#d4c89a', 'grain'),
    odd('panochre', 'pan-ochre', '#', '#c4ab72', 'iron'),
    odd('dryreed', 'dry-reed', 'π', '#e0d2a8', 'parchment'),
  ],
  gale: [
    odd('windflax', 'wind-flax', 'π', '#e8f4ff', 'parchment'),
    odd('shelfsalt', 'shelf-salt', '=', '#c9d8ff', 'salt'),
    odd('gustiron', 'gust-iron', '+', '#9fd8ff', 'iron'),
  ],
  marrow: [
    odd('bonechar', 'bone-char', '+', '#e0c0b0', 'iron'),
    odd('cryptsalt', 'crypt-salt', '=', '#f2ead8', 'salt'),
    odd('ribink', 'rib-ink', '*', '#c8a898', 'parchment'),
  ],
  gilt: [
    odd('leafgold', 'leaf-gold', '$', '#e8c268', 'parchment', 1),
    odd('mintflake', 'mint-flake', '*', '#ffe9a8', 'salt'),
    odd('receiptflax', 'receipt-flax', 'π', '#f0e0a0', 'parchment'),
  ],
};

function flavor(id, tint, welcome, lakes, rivers, seas, harbours) {
  return {
    id, tint, glyph: '~', lakes, rivers, seas, harbours,
    fordWord: 'a wade',
    hulls: ['a farther hull', 'a ring barge', 'a law-galley'],
    ferryWord: 'the farther ferry',
    tideWord: 'the stand',
    deck: ['#102028', '#1a3040', 0.4],
    welcome,
  };
}

export const FAR_WATER = {
  brine: flavor('brine', '#145058', 'The water here is the tide, and the tide is a law.',
    ['the Tide Hold', 'the Kelp Mere', 'the Brine Tarn', 'the Shelf Pool', 'the Standing Flood'],
    ['the Tide Run', 'the Kelp Rill', 'the Brine Way', 'the Shelf Dike', 'the Flood Cut'],
    ['the Heavy Sea', 'the Brine Reach', 'the Standing Water'],
    ['Kelp Quay', 'the Tide Dock', 'the Shelf Landing', 'the Flood Wharf']),
  silt: flavor('silt', '#6a5a40', 'The water here is silt that has not decided to be ground.',
    ['the Loess Mere', 'the Pan Pool', 'the Settled Tarn', 'the Dry Hold', 'the Bedwater'],
    ['the Loess Run', 'the Pan Rill', 'the Bed Way', 'the Silt Dike', 'the Drift Cut'],
    ['the Silt Sea', 'the Pan Reach', 'the Settled Water'],
    ['Pan Quay', 'the Loess Dock', 'the Bed Landing', 'the Drift Wharf']),
  gale: flavor('gale', '#4a6070', 'The water here is wind that pooled because it was told to.',
    ['the Blow Mere', 'the Shelf Pool', 'the Gust Tarn', 'the Stair Hold', 'the Open Water'],
    ['the Blow Run', 'the Shelf Rill', 'the Gust Way', 'the Stair Dike', 'the Open Cut'],
    ['the Gale Sea', 'the Blow Reach', 'the Open Water'],
    ['Blow Quay', 'the Shelf Dock', 'the Stair Landing', 'the Gust Wharf']),
  marrow: flavor('marrow', '#6a5048', 'The water here is a fluid the bone allowed.',
    ['the Bone Mere', 'the Vault Pool', 'the Rib Tarn', 'the Crypt Hold', 'the Inner Water'],
    ['the Bone Run', 'the Vault Rill', 'the Rib Way', 'the Crypt Dike', 'the Inner Cut'],
    ['the Marrow Sea', 'the Bone Reach', 'the Vault Water'],
    ['Bone Quay', 'the Vault Dock', 'the Crypt Landing', 'the Rib Wharf']),
  gilt: flavor('gilt', '#6a5a28', 'The water here is accounted, and the account is the water.',
    ['the Mint Mere', 'the Leaf Pool', 'the Receipt Tarn', 'the Press Hold', 'the Gilt Water'],
    ['the Mint Run', 'the Leaf Rill', 'the Receipt Way', 'the Press Dike', 'the Gilt Cut'],
    ['the Gilt Sea', 'the Mint Reach', 'the Leaf Water'],
    ['Mint Quay', 'the Leaf Dock', 'the Receipt Landing', 'the Press Wharf']),
};

const land = (id, glyph, color, cost, name) => ({ id, glyph, color, cost, name });

export const FAR_TERRAIN = {
  heath:   land('heath', '"', '#8a7a58', 1, 'heath'),
  mead:    land('mead', '"', '#c4b45a', 1, 'mead'),
  chalk:   land('chalk', '.', '#d8d0b0', 1, 'chalk'),
  brake:   land('brake', '\u2663', '#3d5c38', 2, 'brake'),
  orchard: land('orchard', '\u2663', '#6a8a40', 2, 'orchard'),
  tor:     land('tor', '\u2229', '#8a7860', 2, 'tor'),
  scarp:   land('scarp', '\u25b2', '#9a8a78', 4, 'scarp'),
  pan:     land('pan', '\u2591', '#d2c090', 2, 'pan'),
  drift:   land('drift', '\u2591', '#c8b888', 2, 'drift'),
  fen:     land('fen', '\u2261', '#4a6850', 3, 'fen'),
  bog:     land('bog', '\u2261', '#3a5040', 3, 'bog'),
};

export const FAR_TERRAIN_TILE = {
  heath: 'assets/gen/tile-material-0.png',
  mead: 'assets/gen/tile-material-1.png',
  chalk: 'assets/gen/tile-material-0.png',
  brake: 'assets/gen/tile-verdant-0.png',
  orchard: 'assets/gen/tile-verdant-1.png',
  tor: 'assets/gen/tile-caverns-1.png',
  scarp: 'assets/gen/tile-caverns-0.png',
  pan: 'assets/gen/tile-fire-0.png',
  drift: 'assets/gen/tile-fire-0.png',
  fen: 'assets/gen/tile-verdant-1.png',
  bog: 'assets/gen/tile-verdant-1.png',
};

const good = (id, name, store) => ({ id, name, store, amount: 2, coin: 0 });

export const FAR_REACH_GOODS = {
  heath:   good('heather', 'heather', 'parchment'),
  mead:    good('honey', 'honey', 'grain'),
  chalk:   good('flint', 'flint', 'iron'),
  brake:   good('mast', 'mast', 'grain'),
  orchard: good('honey', 'honey', 'grain'),
  tor:     good('tin', 'tin', 'iron'),
  scarp:   good('tin', 'tin', 'iron'),
  pan:     good('natron', 'natron', 'salt'),
  drift:   good('natron', 'natron', 'salt'),
  fen:     good('peat', 'peat', 'parchment'),
  bog:     good('peat', 'peat', 'parchment'),
};

export const FAR_ICONS = {
  heath:   { glyph: '\u03c0', name: 'heather' },
  mead:    { glyph: '\u25cf', name: 'honey' },
  chalk:   { glyph: '\u25ca', name: 'flint' },
  brake:   { glyph: '\u2663', name: 'mast' },
  orchard: { glyph: '\u25cf', name: 'honey' },
  tor:     { glyph: '\u25b2', name: 'tin' },
  scarp:   { glyph: '\u25c6', name: 'tin' },
  pan:     { glyph: '\u25ca', name: 'natron' },
  drift:   { glyph: '\u2591', name: 'natron' },
  fen:     { glyph: '\u2261', name: 'peat' },
  bog:     { glyph: '\u2261', name: 'peat' },
};

export const FAR_PLANE_RESOURCE = {
  brine: 'heath', silt: 'pan', gale: 'tor', marrow: 'scarp', gilt: 'orchard',
};

export const FAR_LEVY = {
  heath: 1.05, mead: 1.10, chalk: 0.95, brake: 0.84, orchard: 1.00,
  tor: 0.66, scarp: 0.48, pan: 0.52, drift: 0.50, fen: 0.50, bog: 0.46,
};

const rare = (id, name, glyph, color, store, terrains, arcana, density, coin = 0) =>
  ({ id, name, glyph, color, store, amount: store ? 2 : 0, coin, terrains, arcana, density, troop: null });

export const FAR_RARES = [
  rare('kelpiron', 'kelp-iron', '+', '#7fd0c4', 'iron', ['heath', 'fen'], ['brine'], 47),
  rare('tidecrystal', 'tide-crystal', '=', '#dff2ff', 'salt', ['bog', 'mead'], ['brine'], 43, 1),
  rare('loessochre', 'loess-ochre', '#', '#c4ab72', 'parchment', ['pan', 'drift'], ['silt'], 41),
  rare('dryflint', 'dry flint', '\u25ca', '#d8d0b0', 'iron', ['chalk', 'tor'], ['silt'], 47),
  rare('galeweb', 'gale-web', '*', '#9fd8ff', 'parchment', ['tor', 'scarp'], ['gale'], 53),
  rare('skysalt', 'sky salt', '=', '#c9d8ff', 'salt', ['heath', 'orchard'], ['gale'], 43),
  rare('ossuaryink', 'ossuary ink', '*', '#e0c0b0', 'parchment', ['fen', 'brake'], ['marrow'], 43, 1),
  rare('ribiron', 'rib-iron', '+', '#c8a898', 'iron', ['scarp', 'bog'], ['marrow'], 47),
  rare('giltleaf', 'gilt leaf', '$', '#e8c268', 'parchment', ['orchard', 'mead'], ['gilt'], 41, 1),
  rare('receiptwax', 'receipt wax', '\u25cf', '#f0e0a0', 'salt', ['chalk', 'pan'], ['gilt'], 47),
  rare('farhoney', 'far honey', '\u25cf', '#ffe9a8', 'grain', ['mead', 'orchard'], ['gilt'], 43, 1),
  rare('tidemane', 'tide-mane', '^', '#5fb8cc', 'remounts', ['heath', 'mead'], ['brine'], 41, 1),
];

const troop = (id, name, size, worth, wing) => ({ id, name, size, worth, wings: [wing] });

export const FAR_TROOPS = [
  troop('slingers', 'slingers', 50, 0.7, 'sling'),
  troop('pavisiers', 'pavisiers', 70, 1.1, 'pavise'),
  troop('hobelars', 'hobelars', 36, 2.2, 'hobelar'),
  troop('demilances', 'demilances', 30, 3.5, 'demilance'),
  troop('arbalesters', 'arbalesters', 48, 1.0, 'arbalester'),
  troop('firepots', 'firepots', 20, 1.3, 'firepot'),
  troop('miners', 'miners', 40, 1.1, 'miner'),
  troop('horsearchers', 'horse archers', 28, 2.0, 'horsebow'),
  troop('bannerguard', 'banner guard', 20, 4.5, 'bannerguard'),
  troop('boarders', 'boarders', 80, 1.3, 'boarder'),
  troop('chaplains', 'chaplains', 10, 6.0, 'chaplain'),
  troop('scouts', 'scouts', 16, 1.6, 'scout'),
];

const relief = (ops, amps, sea, n, says) => ({ ops, amps, sea, relief: n, says });

export const FAR_RELIEF = {
  brine:  relief(['downs', 'terrace', 'sink'], [0.50, 0.32, 0.18], 0.55, 1.7, 'a shelf the tide cut, and the basins it left'),
  silt:   relief(['downs', 'sink', 'downs'], [0.48, 0.34, 0.18], 0.42, 1.8, 'beds of silt, sunk where the water stood'),
  gale:   relief(['ridge', 'lattice', 'downs'], [0.40, 0.36, 0.24], 0.22, 2.2, 'a shelf the wind keeps, ridged and open'),
  marrow: relief(['sink', 'ridge', 'chain'], [0.42, 0.36, 0.22], 0.26, 2.4, 'vaults sunk in the bone, chained where they hold'),
  gilt:   relief(['lattice', 'terrace', 'lattice'], [0.40, 0.36, 0.24], 0.28, 1.9, 'a mint in terraces, each step a receipt'),
};

const fluid = (id, name, says, glow = false) => ({
  id, name, glyphs: ['~', '=', '~', '~'], inks: ['#1a3040', '#2a5060', '#3a6070', '#1a3040'],
  period: 2.4, glow, deadly: false, says,
});

export const FAR_FLUIDS = {
  tide:   fluid('tide', 'the tide', 'tide that stands because the law says it stands'),
  slurry: fluid('slurry', 'slurry', 'silt still deciding whether it is water'),
  blow:   fluid('blow', 'the blow', 'wind pooled until it would hold a hull', true),
  ichor:  fluid('ichor', 'ichor', 'the fluid the bone allowed'),
  leaf:   fluid('leaf', 'leaf-water', 'water with a receipt, and the receipt is the shine', true),
};

export const FAR_ARCANA_FLUID = {
  brine: 'tide', silt: 'slurry', gale: 'blow', marrow: 'ichor', gilt: 'leaf',
};

const fume = (id, name) => ({
  id, name, where: 'fluid', poison: false,
  glyphs: ['\u00b7', '\u2219', '\u00b7', '\u2219'],
  inks: ['#c0d0d8', '#e0e8ee', '#a0b8c4', '#d0dce4'],
  rise: 0.7, sway: 0.4, rate: 0.3,
});

export const FAR_FUMES = {
  tidefog:    fume('tidefog', 'tide-fog'),
  siltbreath: fume('siltbreath', 'silt-breath'),
  galewash:   fume('galewash', 'gale-wash'),
  marrowreek: fume('marrowreek', 'marrow-reek'),
  giltfume:   fume('giltfume', 'gilt-fume'),
};

export const FAR_ARCANA_FUMES = {
  brine: 'tidefog', silt: 'siltbreath', gale: 'galewash', marrow: 'marrowreek', gilt: 'giltfume',
};

export const FAR_FARMING = {
  brine:  { id: 'kelpfield', name: 'kelp-fields and salt-pans', goods: 'kelp and salt', main: 'grain', side: 'salt' },
  silt:   { id: 'loessmillet', name: 'loess-millet', goods: 'millet and clay', main: 'grain', side: 'iron' },
  gale:   { id: 'windsown', name: 'wind-sown barley', goods: 'barley and fibre', main: 'grain', side: 'parchment' },
  marrow: { id: 'bonemeal', name: 'bone-meal plots', goods: 'meal and tallow', main: 'grain', side: 'iron' },
  gilt:   { id: 'leafwheat', name: 'leaf-wheat', goods: 'wheat and leaf', main: 'grain', side: 'parchment' },
};

export const FAR_NICHE = {
  brine:  { id: 'tidepans', name: 'tide-pans', goods: 'tide salt', main: 'salt', side: 'parchment' },
  silt:   { id: 'panfurnaces', name: 'pan furnaces', goods: 'loess ore', main: 'iron', side: 'salt' },
  gale:   { id: 'galebinds', name: 'gale-binds', goods: 'gale writs', main: 'parchment', side: 'iron' },
  marrow: { id: 'bonesmiths', name: 'bone-smiths', goods: 'bone iron', main: 'iron', side: 'salt' },
  gilt:   { id: 'leafpress', name: 'the leaf press', goods: 'gilt leaf', main: 'parchment', side: 'salt' },
};

export const FAR_OPEN = { brine: 3, silt: 2, gale: 4, marrow: 2, gilt: 3 };

const REMAP = {
  plains: ['heath', 'mead', 'chalk', 'plains', 'plains'],
  forest: ['brake', 'orchard', 'forest', 'forest', 'forest'],
  hills: ['tor', 'hills', 'hills', 'tor', 'hills'],
  mountain: ['scarp', 'mountain', 'mountain', 'mountain', 'mountain'],
  sand: ['pan', 'drift', 'sand', 'pan', 'sand'],
  swamp: ['fen', 'bog', 'swamp', 'fen', 'swamp'],
};

const NEW_IDS = new Set(Object.keys(FAR_TERRAIN));

function farHash(x, y) {
  let h = (x * 374761393 + y * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return h;
}

/** Repaint a farther march onto the new ground. Does not draw from the march rng. */
export function remapFarTerrain(tiles) {
  let hit = false;
  let fallback = null;
  for (let y = 0; y < tiles.length; y++) {
    const row = tiles[y];
    if (!row) continue;
    for (let x = 0; x < row.length; x++) {
      const opts = REMAP[row[x]];
      if (!opts) continue;
      if (!fallback) fallback = [y, x, row[x]];
      const next = opts[farHash(x, y) % opts.length];
      if (next !== row[x]) {
        row[x] = next;
        if (NEW_IDS.has(next)) hit = true;
      }
    }
  }
  if (!hit && fallback) {
    const [y, x, id] = fallback;
    const opts = REMAP[id];
    tiles[y][x] = opts.find((o) => o !== id) || opts[0];
  }
}

export const NAME_DOUBLED = {};

const CONS = 'bcdfghjklmnprstvwyz';
const VOWS = 'aeiou';

function mintHash(salt, n, i) {
  let h = 2166136261 >>> 0;
  const s = `${salt}:${n}:${i}`;
  for (let k = 0; k < s.length; k++) {
    h ^= s.charCodeAt(k);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mintWord(salt, n, title) {
  const pick = (alpha, i) => alpha[mintHash(salt, n, i) % alpha.length];
  let w = pick(CONS, 1) + pick(VOWS, 2) + pick(CONS, 3) + pick(CONS, 4) + pick(VOWS, 5) + pick(CONS, 6);
  if (/([a-z])\1\1/.test(w)) return '';
  if (title) w = w.charAt(0).toUpperCase() + w.slice(1);
  return w;
}

/** Push minted words until each list is twice the length it had at the call. */
export function doubleNamePools(pools) {
  for (const [key, list] of Object.entries(pools || {})) {
    if (!Array.isArray(list) || !list.length) continue;
    const before = list.length;
    const title = /^[A-Z]/.test(list[0]) && list[0] !== list[0].toLowerCase();
    const have = new Set(list);
    const need = before;
    let guard = 0;
    let n = 0;
    while (list.length < before * 2 && guard < need * 40) {
      guard++;
      const word = mintWord(key, n++, title);
      if (!word || have.has(word) || !/^[A-Za-z']+$/.test(word)) continue;
      have.add(word);
      list.push(word);
    }
    NAME_DOUBLED[key] = { before, after: list.length };
  }
}

export const GEAR_DOUBLED = { slots: {}, lists: {} };

function twinOf(entry, i, nameKey) {
  const copy = Object.assign({}, entry);
  if (nameKey === 'tag') copy.tag = `${entry.tag || entry.name || 'ego'}, farther`;
  else {
    const kind = entry.kind || entry.id || 'piece';
    copy.kind = `${kind}-far-${i}`;
    if (entry.name) copy.name = `${entry.name}, of the farther ring`;
  }
  if (entry.bonuses && typeof entry.bonuses === 'object') copy.bonuses = Object.assign({}, entry.bonuses);
  if (entry.use && typeof entry.use === 'object') copy.use = Object.assign({}, entry.use);
  return copy;
}

/** Append a twin of every current row. The row already at [0] stays at [0]. */
export function twinSlotTable(table) {
  for (const slot of Object.keys(table || {})) {
    const arr = table[slot];
    if (!Array.isArray(arr)) continue;
    const before = arr.length;
    const firstKind = arr[0] && (arr[0].kind || arr[0].id) || null;
    const twins = [];
    for (let i = 0; i < before; i++) twins.push(twinOf(arr[i], i, 'kind'));
    arr.push(...twins);
    GEAR_DOUBLED.slots[slot] = { before, after: arr.length, firstKind };
  }
}

export function twinList(arr, nameKey = 'name', label = nameKey) {
  if (!Array.isArray(arr)) return { before: 0, after: 0 };
  const before = arr.length;
  const twins = [];
  for (let i = 0; i < before; i++) twins.push(twinOf(arr[i], i, nameKey));
  arr.push(...twins);
  const rec = { before, after: arr.length, nameKey };
  GEAR_DOUBLED.lists[label] = rec;
  return rec;
}

const OLD_AXES = [
  ['normal', 'normal', 'normal', 'alterable'],
  ['normal', 'swift', 'enhanced', 'highly'],
  ['heavy', 'slow', 'impeded', 'static'],
  ['subjective', 'erratic', 'normal', 'alterable'],
  ['normal', 'normal', 'enhanced', 'highly'],
  ['heavy', 'slow', 'impeded', 'alterable'],
  ['normal', 'slow', 'impeded', 'static'],
  ['light', 'swift', 'wild', 'highly'],
  ['subjective', 'erratic', 'wild', 'static'],
  ['heavy', 'slow', 'normal', 'alterable'],
  ['heavy', 'swift', 'enhanced', 'static'],
  ['normal', 'erratic', 'wild', 'highly'],
  ['light', 'erratic', 'wild', 'highly'],
  ['subjective', 'swift', 'enhanced', 'static'],
];

/** Laws a farther family adds, using flags the field already knows. */
export const FAR_LAWS = {
  shoal:     { tidal: true, water: 'The river is the shoal-tide. The bed waits, and then it stands.' },
  tidemarsh: { tidal: true, water: 'The river is the marsh. It stands up in its own time.' },
  gilt:      { permit: 8, water: 'A receipt is required at every crossing. The mint keeps the stamp.', siege: 'The mint requires a receipt for every engine. The stamp is the range.' },
  marrow:    { roof: true, ground: 'There is a vault overhead. The flyers fight low, under the bone.' },
  ossuary:   { roof: true, ground: 'The crypt has a roof. The flyers fight among the ribs.' },
};

export function farLaw(familyId) {
  return FAR_LAWS[familyId] || null;
}

export function selfCheck() { // V1182_FARREAD
  const problems = [];
  const ids = Object.keys(FAR_ARCANA);
  if (ids.length !== 5) problems.push('the farther ring is not five');
  if (FAR_ARCANA.brine.beats !== 'silt' || FAR_ARCANA.silt.beats !== 'gale' || FAR_ARCANA.gale.beats !== 'brine') {
    problems.push('the tide ring does not close');
  }
  if (FAR_ARCANA.marrow.beats !== 'gilt' || FAR_ARCANA.gilt.beats !== 'marrow') problems.push('the mint ring does not close');
  if (FAR_PLANES.length !== 27) problems.push(`farther planes ${FAR_PLANES.length}, not 27`);
  const depths = new Set();
  for (const p of FAR_PLANES) {
    if (p.home) problems.push(`${p.id} is marked home`);
    if (p.depth < 28 || p.depth > 54) problems.push(`${p.id} depth ${p.depth}`);
    if (depths.has(p.depth)) problems.push(`depth ${p.depth} twice`);
    depths.add(p.depth);
    if (!FAR_TRAITS[p.family] || !FAR_PORTALS[p.family]) problems.push(`${p.id} has no family law`);
    if (!p.enemies.includes(Object.keys(FAR_ENEMIES).find((id) => FAR_ENEMIES[id].arcana === p.arcana))) {
      problems.push(`${p.id} does not field its own foe`);
    }
  }
  const seen = new Set();
  for (const f of FAMILIES) {
    const key = [f.gravity, f.time, f.magic, f.morphic].join('/');
    if (seen.has(key)) problems.push(`${f.id} repeats a farther law`);
    seen.add(key);
    if (OLD_AXES.some((a) => a.join('/') === key)) problems.push(`${f.id} repeats an older law`);
  }
  if (Object.keys(FAR_TERRAIN).length !== 11) problems.push('the farther ground is not eleven');
  if (FAR_TROOPS.length !== 12) problems.push('the farther troops are not twelve');
  if (FAR_RARES.length !== 12) problems.push('the farther rares are not twelve');
  if (FAR_LITH_KEYS.length !== 5) problems.push('the farther membranes are not five');
  const wings = new Set(['horse', 'foot', 'levy', 'retinue', 'flyers', 'siege', 'skirmish', 'crossbow', 'naphtha', 'magi', 'galleys', 'heavy']);
  for (const t of FAR_TROOPS) {
    if (wings.has(t.wings[0])) problems.push(`${t.id} reuses a canonical wing`);
  }
  for (const id of Object.keys(FAR_ARCANA)) {
    if (!FAR_SEAM[id] || !FAR_CENSUS[id] || !FAR_ODDITIES[id] || FAR_ODDITIES[id].length !== 3) problems.push(`${id} is not harvested`);
    if (!FAR_WATER[id] || FAR_WATER[id].id !== id) problems.push(`${id} water does not wear its own name`);
    if (!FAR_RELIEF[id] || !FAR_FARMING[id] || !FAR_NICHE[id]) problems.push(`${id} has no country`);
    if (FAR_NICHE[id].main === 'grain') problems.push(`${id} deep niche pays grain`);
    if (FAR_FARMING[id].main !== 'grain') problems.push(`${id} open fields do not pay grain`);
  }
  const sample = [['plains', 'plains'], ['forest', 'forest'], ['hills', 'hills']];
  remapFarTerrain(sample);
  if (!sample.some((row) => row.some((id) => NEW_IDS.has(id)))) problems.push('a farther march did not take new ground');
  const scratch = ['Ald', 'Ash'];
  doubleNamePools({ _scratch: scratch });
  if (scratch.length !== 4 || scratch[0] !== 'Ald') problems.push('a name list was not doubled in place');
  if (!/^[A-Za-z']+$/.test(scratch[2]) || !/^[A-Za-z']+$/.test(scratch[3])) problems.push('a minted name is not letters');
  if (!farLaw('shoal').tidal || farLaw('gilt').permit !== 8 || !farLaw('marrow').roof) problems.push('a farther family lost its law');
  if (farLaw('siltbed') || farLaw('gale')) problems.push('a family that already has its traits grew an extra law');
  return problems;
}
