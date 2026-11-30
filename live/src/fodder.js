import { MOUNTS } from './data.js';

// ============================================================================
// FODDER — the saddlebag. Food is for the MOUNT.
//
// Three reactions: love (they lean into the fight), tolerate (fine), refuse (sack stays shut).
// No starvation. The favourite is enthusiasm, not a hunger clock.
// A tripe ration is a combat writ: it only seeks upward. Never a penalty.
// ============================================================================

export const FOODS = {
  hay:            { id: 'hay',            name: 'steppe hay',           glyph: ',', color: '#c9b77a' },
  oats:           { id: 'oats',           name: 'oats',                 glyph: ',', color: '#e0c07a' },
  apples:         { id: 'apples',         name: 'wrinkled apples',      glyph: ',', color: '#d06040' },
  sugar:          { id: 'sugar',          name: 'a sugar-knob',         glyph: '*', color: '#ffe8c0' },
  nectar:         { id: 'nectar',         name: 'horn-nectar',          glyph: '*', color: '#d9f5c9' },
  guild_biscuit:  { id: 'guild_biscuit',  name: 'Guild biscuit',        glyph: ',', color: '#c9a86a' },
  tripe:          { id: 'tripe',          name: 'tripe ration',         glyph: '%', color: '#aa7a7a', combat: true },
  raw_meat:       { id: 'raw_meat',       name: 'raw meat',             glyph: '%', color: '#c05050' },
  offal:          { id: 'offal',          name: 'offal',                glyph: '%', color: '#8a4040' },
  cooked_meat:    { id: 'cooked_meat',    name: 'cooked meat',          glyph: '%', color: '#c47848' },
  bone:           { id: 'bone',           name: 'a marrow bone',        glyph: '%', color: '#e6e0d0' },
  fish:           { id: 'fish',           name: 'salt fish',            glyph: '%', color: '#7fd0c4' },
  moths:          { id: 'moths',          name: 'shadow-moths',         glyph: '˚', color: '#a98fc7' },
  cinders:        { id: 'cinders',        name: 'live cinders',         glyph: '°', color: '#ff8a3c' },
  brimstone:      { id: 'brimstone',      name: 'brimstone',            glyph: '°', color: '#c9a020' },
  coal:           { id: 'coal',           name: 'a scuttle of coal',    glyph: '°', color: '#4a4a50' },
  brass:          { id: 'brass',          name: 'brass filings',        glyph: '.', color: '#e8c268' },
  nails:          { id: 'nails',          name: 'iron nails',           glyph: '.', color: '#8a8a92' },
  forms:          { id: 'forms',          name: 'surplus forms',        glyph: '▤', color: '#e8c268' },
  kelp:           { id: 'kelp',           name: 'salt-kelp',            glyph: '~', color: '#5fb8cc' },
  void_ash:       { id: 'void_ash',       name: 'void-ash',             glyph: '·', color: '#b58fff' },
  // ---- harvests: not meals. The Forge at a Seat wants these. ----
  steppe_gall:    { id: 'steppe_gall',    name: 'steppe-gall',          glyph: '%', color: '#8fd694', harvest: true },
  hare_saddle:    { id: 'hare_saddle',    name: 'a hare-saddle',        glyph: '%', color: '#c9b89a', harvest: true },
  ember_marrow:   { id: 'ember_marrow',   name: 'ember-marrow',         glyph: '%', color: '#ff6a3c', harvest: true },
  rime_grease:    { id: 'rime_grease',    name: 'rime-grease',          glyph: '%', color: '#bfe9ff', harvest: true },
  moth_caul:      { id: 'moth_caul',      name: 'a moth-caul',          glyph: '˚', color: '#a98fc7', harvest: true },
  ink_bladder:    { id: 'ink_bladder',    name: 'an ink-bladder',       glyph: '▤', color: '#e8c268', harvest: true },
  trench_oil:     { id: 'trench_oil',     name: 'trench-oil',           glyph: '~', color: '#4f8390', harvest: true },
  slag_suet:      { id: 'slag_suet',      name: 'slag-suet',            glyph: '°', color: '#b98fc4', harvest: true },
  between_caul:   { id: 'between_caul',   name: 'a between-caul',       glyph: '·', color: '#8fa8ff', harvest: true },
  seal_fat:       { id: 'seal_fat',       name: 'seal-fat',             glyph: '%', color: '#ff7ad9', harvest: true },
  // ---- forged career-feed: high performance, upward-seeking ----
  career_mash:    { id: 'career_mash',    name: 'Career Mash',          glyph: '*', color: '#e8c268', combat: true, performance: true },
  ember_broth:    { id: 'ember_broth',    name: 'Ember Broth',          glyph: '*', color: '#ff8a3c', combat: true, performance: true },
  rime_aspic:     { id: 'rime_aspic',     name: 'Rime Aspic',           glyph: '*', color: '#bfe9ff', combat: true, performance: true },
  moth_confit:    { id: 'moth_confit',    name: 'Moth Confit',          glyph: '*', color: '#c39bff', combat: true, performance: true },
  ink_reduction:  { id: 'ink_reduction',  name: 'Ink Reduction',        glyph: '*', color: '#e8c268', combat: true, performance: true },
  brass_fondue:   { id: 'brass_fondue',   name: 'Brass Fondue',         glyph: '*', color: '#d9a441', combat: true, performance: true },
  hush_ashcake:   { id: 'hush_ashcake',   name: 'Hush-Ashcake',         glyph: '*', color: '#b58fff', combat: true, performance: true },
  brine_aspic:    { id: 'brine_aspic',    name: 'Brine Aspic',          glyph: '*', color: '#7fd0c4', combat: true, performance: true },
  ninth_mash:     { id: 'ninth_mash',     name: 'Ninth Mash',           glyph: '*', color: '#ff7ad9', combat: true, performance: true },
  // ---- forged incendiary naphtha: siege munitions & volatile feed ----
  quick_naphtha:   { id: 'quick_naphtha',   name: 'quick-naphtha pot',    glyph: 'ô', color: '#ff5522', combat: true, performance: true, naphtha: 'quick' },
  cheirosiphon:    { id: 'cheirosiphon',    name: 'cheirosiphon charge',  glyph: '≈', color: '#ffd700', combat: true, performance: true, naphtha: 'siphon' },
  vitriol_grenado: { id: 'vitriol_grenado', name: 'vitriol grenado',      glyph: 'ò', color: '#2ecc71', combat: true, performance: true, naphtha: 'vitriol' },
  solar_projector: { id: 'solar_projector', name: 'sun-pitch canister',   glyph: '☼', color: '#fff59d', combat: true, performance: true, naphtha: 'sun' },
  void_naphtha:    { id: 'void_naphtha',    name: 'void-naphtha phial',   glyph: '·', color: '#b58fff', combat: true, performance: true, naphtha: 'void' },
};

const KIND = {
  grazer:  { love: ['hay', 'oats', 'apples', 'career_mash', 'ninth_mash'], ok: ['guild_biscuit', 'sugar'],
             hate: ['bone', 'brimstone', 'nails', 'raw_meat', 'offal', 'cooked_meat'] },
  hunter:  { love: ['tripe', 'bone', 'raw_meat', 'offal', 'rime_aspic', 'ninth_mash'], ok: ['guild_biscuit', 'fish', 'cooked_meat', 'vitriol_grenado'],
             hate: ['hay', 'oats', 'brass'] },
  flyer:   { love: ['moths', 'fish', 'moth_confit', 'ninth_mash', 'solar_projector'], ok: ['guild_biscuit', 'tripe', 'raw_meat', 'cooked_meat', 'offal', 'quick_naphtha'],
             hate: ['hay', 'nails'] },
  fire:    { love: ['cinders', 'brimstone', 'ember_broth', 'ninth_mash', 'quick_naphtha', 'cheirosiphon', 'solar_projector'], ok: ['coal', 'guild_biscuit'],
             hate: ['hay', 'apples', 'kelp', 'raw_meat', 'offal', 'cooked_meat'] },
  machine: { love: ['coal', 'brass', 'brass_fondue', 'ninth_mash', 'cheirosiphon', 'solar_projector'], ok: ['nails', 'guild_biscuit', 'quick_naphtha'],
             hate: ['hay', 'apples', 'raw_meat', 'offal', 'cooked_meat'] },
  paper:   { love: ['forms', 'ink_reduction', 'ninth_mash'], ok: ['guild_biscuit', 'brass'],
             hate: ['hay', 'kelp', 'raw_meat', 'offal', 'cooked_meat'] },
  void:    { love: ['void_ash', 'hush_ashcake', 'ninth_mash', 'void_naphtha'], ok: ['tripe', 'guild_biscuit', 'offal', 'raw_meat'],
             hate: ['hay', 'sugar', 'nectar'] },
  water:   { love: ['kelp', 'fish', 'brine_aspic', 'ninth_mash'], ok: ['guild_biscuit', 'tripe', 'raw_meat', 'cooked_meat', 'offal', 'trench_oil'],
             hate: ['hay', 'cinders', 'brass'] },
  insect:  { love: ['moths', 'moth_confit'], ok: ['guild_biscuit', 'hay', 'ninth_mash'],
             hate: ['bone', 'coal', 'raw_meat', 'offal'] },
  mule:    { love: ['nails', 'oats', 'career_mash'], ok: ['hay', 'guild_biscuit', 'ninth_mash'],
             hate: ['sugar', 'nectar', 'raw_meat', 'offal'] },
};

// Floor sacks and ostler gifts are Guild goods. Butcher products come off a carcass.
const BUTCHER_FOODS = new Set(['raw_meat', 'offal', 'cooked_meat']);

function isSpecialFood(id) {
  if (isCareerFood(id)) return true;
  const f = FOODS[id];
  return BUTCHER_FOODS.has(id) || !!(f && (f.harvest || f.performance));
}

/** Where to dress the creature. Wrong plane: ordinary meat, no gall. */
export const HARVEST_TABLE = [
  { id: 'steppe_gall',  from: /wolf|brigand/,                         families: ['material'], where: 'a wolf on the Material Steppe' },
  { id: 'hare_saddle',  from: /hare|hart/,                            families: ['material', 'verdant'], where: 'a hare or hart on the Steppe or in the Snarl' },
  { id: 'ember_marrow', from: /magma hound|kiln|imp|cinderling/,      families: ['fire', 'kiln'], where: 'a magma hound or kiln-thing in the Ember Wastes or the Kilns' },
  { id: 'rime_grease',  from: /frost wolf|brine|rime/,                families: ['frost', 'salt'], where: 'a frost wolf or brine ghast on the Rime or the Salt' },
  { id: 'moth_caul',    from: /gloam|stalker|bat|chordling|spider/,   families: ['shadow', 'nodes', 'void'], where: 'a gloam stalker, bat, or chordling in the Reach, the Nodes, or the Hush' },
  { id: 'ink_bladder',  from: /clerk|auditor|toll/,                   families: ['bureau', 'gilded'], where: 'an under-clerk, auditor, or toll-man in the Bureau or the Gilded Marches' },
  { id: 'trench_oil',   from: /trench|drowned|maw/,                   families: ['salt'], where: 'a trench maw or drowned cob in the Unlit Trench' },
  { id: 'slag_suet',    from: /slag|piston|cog-wright|governor/,      families: ['kiln', 'cog'], where: 'a slag crawler or piston hound in the Kilns or the Cog Yards' },
  { id: 'between_caul', from: /hush|between|chord/,                   families: ['void'], where: 'a hush-thing or the betweener in the Hush or the Between' },
  { id: 'seal_fat',     from: /seal warden|chain warden|sealwarden|chainwarden/, families: ['seal', 'under'], where: 'a seal warden or chain warden at the Ninth, or under it' },
];

export const FORGE_RECIPES = [
  {
    id: 'career_mash', out: 'career_mash',
    need: [{ id: 'steppe_gall', n: 1 }, { id: 'hay', n: 1 }, { id: 'apples', n: 1 }],
    hint: 'Dress a wolf on the Material Steppe. Then hay and apples.',
    deep: false,
  },
  {
    id: 'ember_broth', out: 'ember_broth',
    need: [{ id: 'ember_marrow', n: 1 }, { id: 'cinders', n: 1 }],
    hint: 'Dress a magma hound in the Ember Wastes (or a kiln-thing in the Kilns). Then live cinders.',
    deep: false,
  },
  {
    id: 'rime_aspic', out: 'rime_aspic',
    need: [{ id: 'rime_grease', n: 1 }, { id: 'fish', n: 1 }],
    hint: 'Dress a frost wolf on the Rime Expanse, or a brine ghast on the Salt. Then salt fish.',
    deep: false,
  },
  {
    id: 'moth_confit', out: 'moth_confit',
    need: [{ id: 'moth_caul', n: 1 }, { id: 'moths', n: 1 }],
    hint: 'Dress a gloam stalker in the Umbral Reach, or a chordling in the Nodes. Then shadow-moths.',
    deep: false,
  },
  {
    id: 'ink_reduction', out: 'ink_reduction',
    need: [{ id: 'ink_bladder', n: 1 }, { id: 'forms', n: 1 }],
    hint: 'Dress an under-clerk in the Brass Bureau (or an auditor in the Gilded Marches). Then surplus forms.',
    deep: false,
  },
  {
    id: 'brass_fondue', out: 'brass_fondue',
    need: [{ id: 'slag_suet', n: 1 }, { id: 'brass', n: 1 }, { id: 'coal', n: 1 }],
    hint: 'Dress a slag crawler in the Kilns, or a piston hound in the Cog Yards. Then brass and coal.',
    deep: true,
  },
  {
    id: 'hush_ashcake', out: 'hush_ashcake',
    need: [{ id: 'between_caul', n: 1 }, { id: 'void_ash', n: 1 }],
    hint: 'Dress a hush-thing or the betweener in the Hush or the Between. Then void-ash.',
    deep: true,
  },
  {
    id: 'brine_aspic', out: 'brine_aspic',
    need: [{ id: 'trench_oil', n: 1 }, { id: 'kelp', n: 1 }],
    hint: 'Dress a trench maw in the Unlit Trench. Then salt-kelp. The weight of it.',
    deep: true,
  },
  {
    id: 'ninth_mash', out: 'ninth_mash',
    need: [{ id: 'seal_fat', n: 1 }, { id: 'offal', n: 1 }, { id: 'guild_biscuit', n: 1 }],
    hint: 'Dress a seal warden at the Ninth, or a chain warden under it. Then offal and a Guild biscuit.',
    deep: true,
  },
  // ---- INCENDIARY FORGE CHAIN: NAPHTHA THROWERS & MUNITIONS ----
  {
    id: 'quick_naphtha', out: 'quick_naphtha',
    need: [{ id: 'trench_oil', n: 1 }, { id: 'cinders', n: 1 }, { id: 'coal', n: 1 }],
    hint: 'Trench-oil from the Unlit Trench, live cinders from the Ember Wastes, and coal. Hand-thrown quick-naphtha pots.',
    deep: false, ammo: 'quick_naphtha', ammoCount: 6, launcher: 'pot_sling',
  },
  {
    id: 'cheirosiphon', out: 'cheirosiphon',
    need: [{ id: 'brass', n: 2 }, { id: 'brimstone', n: 1 }, { id: 'trench_oil', n: 1 }],
    hint: 'Brass filings, brimstone from the Kilns, and trench-oil. Hand-siphon of pressurized liquid fire.',
    deep: false, ammo: 'siphon_fuel', ammoCount: 8, launcher: 'cheirosiphon',
  },
  {
    id: 'vitriol_grenado', out: 'vitriol_grenado',
    need: [{ id: 'steppe_gall', n: 1 }, { id: 'slag_suet', n: 1 }, { id: 'brimstone', n: 1 }],
    hint: 'Steppe-gall from wolves, slag-suet from Cog Yards, and brimstone. Alchemical caustic emerald grenadoes.',
    deep: true, ammo: 'vitriol_grenado', ammoCount: 6, launcher: 'vitriol_mortar',
  },
  {
    id: 'solar_projector', out: 'solar_projector',
    need: [{ id: 'ember_marrow', n: 1 }, { id: 'brass', n: 1 }, { id: 'cinders', n: 2 }],
    hint: 'Ember-marrow from the Long Kilns, brass filings, and live cinders. Incandescent solar pitch projector.',
    deep: true, ammo: 'sun_naphtha', ammoCount: 5, launcher: 'sun_projector',
  },
  {
    id: 'void_naphtha', out: 'void_naphtha',
    need: [{ id: 'between_caul', n: 1 }, { id: 'void_ash', n: 1 }, { id: 'trench_oil', n: 1 }],
    hint: 'A between-caul from the Hush, void-ash, and trench-oil. Abyssal cold-fire concussive casks.',
    deep: true, ammo: 'void_naphtha', ammoCount: 5, launcher: 'void_siphon',
  },
];

const KIND_OF = {
  courser: 'grazer', pegasus: 'grazer', elk: 'grazer', unicorn: 'grazer',
  warelephant: 'grazer', aurochs: 'grazer', palfrey: 'grazer', emeritus: 'grazer',
  destrier: 'grazer', gildedgrey: 'grazer', exchangebay: 'grazer', vaulthorse: 'grazer',
  ashmare: 'grazer', hushmare: 'grazer', chordhorse: 'grazer', chainhorse: 'grazer',
  nailmare: 'grazer', gallowsgrey: 'grazer', steppeking: 'grazer', ninefoldgrey: 'grazer',
  localpride: 'grazer', homeward: 'grazer', ninthhorse: 'grazer', firstmare: 'grazer',
  thelongway: 'grazer', shallowscob: 'water', drownedgrey: 'water', trenchhorse: 'water',
  flywheelmare: 'machine',
  direwolf: 'hunter', sabertooth: 'hunter', kilnhound: 'hunter', tuftbeak: 'hunter',
  marque: 'hunter', yondercat: 'hunter',
  giantbat: 'flyer', roc: 'flyer', bondedroc: 'flyer', nullroc: 'flyer',
  griffon: 'flyer', tourney: 'flyer', dread: 'flyer', sable: 'flyer',
  peryton: 'hunter',
  nightmare: 'fire', salamander: 'fire', wardrake: 'fire', regnant: 'fire',
  tariff: 'fire', escrowdrake: 'fire', clockdrake: 'fire', firedwyrm: 'fire',
  colossus: 'machine', slade: 'machine', yardengine: 'machine', pistoncourser: 'machine',
  governorsteed: 'machine', brassdray: 'machine', auditsteed: 'machine',
  writwyrm: 'paper',
  behemoth: 'void', unmaking: 'void', firstridden: 'void', thingbeneath: 'void',
  betweenbeast: 'void', restsable: 'void', undermost_m: 'void', ninthrider: 'void',
  firstsaddle: 'void', unridden: 'void', lastcavalier: 'void', ninthstanchion: 'void',
  hippocampus: 'water', kelpie: 'water', naga: 'water', saltkelpie: 'water',
  tidebull: 'water', brinenaga: 'water', delveshark: 'water',
  giantspider: 'insect', stagbeetle: 'insect', cockatricecob: 'insect',
  rustmuzzle: 'mule', warboar: 'grazer', caravan: 'grazer',
  ostlerspride: 'grazer', lastlink: 'machine', clinkercolt: 'fire',
  mournsteed: 'void', slagbeast: 'void', chordling_m: 'void',
  djinn: 'fire', quivering: 'void',
};

const FAVORITE = {
  courser: 'apples', pegasus: 'sugar', elk: 'hay', unicorn: 'nectar',
  nightmare: 'cinders', direwolf: 'raw_meat', sabertooth: 'raw_meat',
  rustmuzzle: 'nails', warboar: 'oats', warelephant: 'apples',
  tariff: 'forms', auditsteed: 'forms', writwyrm: 'forms',
  kilnhound: 'offal',
  unmaking: 'void_ash', firstridden: 'void_ash',
  localpride: 'apples', steppeking: 'oats',
  djinn: 'brimstone', colossus: 'brass',
  hippocampus: 'kelp', kelpie: 'fish',
  giantbat: 'moths', giantspider: 'moths',
  quivering: 'guild_biscuit',
  yondercat: 'raw_meat', marque: 'raw_meat',
  peryton: 'offal', tuftbeak: 'offal',
};

// How they take gut-feed. none = not a meat saddle (tin is only a writ).
// tinned = the Guild ration. simple = dressed offal. raw = the carcass itself.
const TASTE = {
  direwolf: 'raw', sabertooth: 'raw', yondercat: 'raw', marque: 'raw',
  thingbeneath: 'raw', undermost_m: 'raw', delveshark: 'raw',
  kilnhound: 'simple', tuftbeak: 'simple', peryton: 'simple',
  behemoth: 'simple', betweenbeast: 'simple',
};

const TASTE_FOOD = { tinned: 'tripe', simple: 'offal', raw: 'raw_meat' };
const TASTE_RANK = { none: -1, tinned: 0, simple: 1, raw: 2 };
const MEAT_RANK = { tripe: 0, cooked_meat: 0, offal: 1, raw_meat: 2 };

export function tripeTaste(mount) {
  if (!mount) return 'none';
  if (APPETITE_FIXED[mount.id] === 'omnivore') return 'raw';
  if (TASTE[mount.id]) return TASTE[mount.id];
  const k = kindOf(mount);
  const h = hashId(mount.id);
  if (k === 'hunter') {
    if (h % 8 === 0) return 'raw';
    if (h % 3 === 0) return 'simple';
    return 'tinned';
  }
  if (k === 'void' || k === 'flyer' || k === 'water') {
    if (h % 10 === 0) return 'simple';
    if (h % 4 === 0) return 'tinned';
    return k === 'void' ? 'tinned' : 'none';
  }
  return 'none';
}

export function tripeTasteLine(mount) {
  if (appetiteOf(mount).omnivore) return 'Eats anything. Raw, tinned, forms, nails. It all rises.';
  const t = tripeTaste(mount);
  if (t === 'raw') return 'Wants it raw. The tin would be an insult.';
  if (t === 'simple') return 'Wants it simple — offal, not the tin.';
  if (t === 'tinned') return 'Takes tripe from the tin.';
  return '';
}

// How hard the Guild makes you work for this saddle's favourite,
// and how widely it will eat. One mount in ninety-six is omnivore.
const APPETITE_FIXED = {
  quivering: 'omnivore',
  unicorn: 'sworn', nightmare: 'sworn', writwyrm: 'sworn',
  firstsaddle: 'sworn', ninthstanchion: 'sworn', tariff: 'sworn',
  firstridden: 'sworn', lastcavalier: 'sworn',
  warboar: 'hearty', caravan: 'hearty', rustmuzzle: 'hearty',
  localpride: 'hearty', homeward: 'hearty', aurochs: 'hearty',
  warelephant: 'hearty', ostlerspride: 'hearty',
};

export function appetiteOf(mount) {
  if (!mount) {
    return { grade: 'ordinary', burden: 2, handshake: 0.5, omnivore: false, hearty: false, line: '' };
  }
  let grade = APPETITE_FIXED[mount.id];
  if (!grade) {
    const h = hashId(mount.id);
    if (h % 5 === 0) grade = 'particular';
    else if (h % 7 === 0) grade = 'hearty';
    else grade = 'ordinary';
  }
  const table = {
    sworn:      { burden: 4, handshake: 0,    hearty: false, omnivore: false,
      line: 'The favourite is a sworn SKU. The Provender will want a chain of stamps.' },
    particular: { burden: 3, handshake: 0.12, hearty: false, omnivore: false,
      line: 'Particular. The favourite takes a writ, not a wave.' },
    ordinary:   { burden: 2, handshake: 0.55, hearty: false, omnivore: false,
      line: '' },
    hearty:     { burden: 1, handshake: 0.88, hearty: true, omnivore: false,
      line: 'Hearty. Most sacks will do. The favourite is a handshake.' },
    omnivore:   { burden: 0, handshake: 1,    hearty: true, omnivore: true,
      line: 'Omnivore. It will eat the form, the tin, the carcass, and the filing fee.' },
  };
  const row = table[grade] || table.ordinary;
  return { grade, ...row };
}

export function foodClass(foodId) {
  if (isCareerFood(foodId)) return 'career';
  const f = FOODS[foodId];
  if (f && f.harvest) return 'harvest';
  if (f && f.performance) return 'career';
  const id = String(foodId || '');
  if (/hay|oats|apples|sugar|nectar|guild_biscuit/.test(id)) return 'plant';
  if (/tripe|raw_meat|offal|cooked_meat|bone|fish/.test(id)) return 'meat';
  if (/cinders|brimstone|coal/.test(id)) return 'fire';
  if (/brass|nails/.test(id)) return 'metal';
  if (/forms/.test(id)) return 'paper';
  if (/void_ash/.test(id)) return 'void';
  if (/kelp/.test(id)) return 'water';
  if (/moths/.test(id)) return 'insect';
  return 'other';
}

export function kindOf(mount) {
  if (!mount) return 'grazer';
  if (KIND_OF[mount.id]) return KIND_OF[mount.id];
  const s = `${mount.id} ${mount.name}`.toLowerCase();
  if (/wolf|hound|cat|tooth|manticore|peryton|bruin/.test(s)) return 'hunter';
  if (/drake|dragon|wyrm|nightmare|salamander|cinder|kiln|clinker|fired/.test(s)) return 'fire';
  if (/engine|cog|piston|clock|colossus|brass|governor|flywheel|audit|slade/.test(s)) return 'machine';
  if (/writ|form|ledger|escrow|exchange|vault horse/.test(s)) return 'paper';
  if (/void|unmaking|beneath|between|hush|null|rest\b|stanchion|first saddle/.test(s)) return 'void';
  if (/kelpie|naga|hippocamp|shark|tide|trench|drown|salt|shallows|brine/.test(s)) return 'water';
  if (/spider|beetle|cockatrice/.test(s)) return 'insect';
  if (/mule|rust/.test(s)) return 'mule';
  if (/roc|bat|griffon|hippogriff/.test(s)) return 'flyer';
  return 'grazer';
}

export function dietOf(mount) {
  const k = kindOf(mount);
  const base = KIND[k] || KIND.grazer;
  const taste = tripeTaste(mount);
  let fav = FAVORITE[mount && mount.id] || base.love[0];
  if (taste !== 'none' && (fav === 'tripe' || !FAVORITE[mount && mount.id])) {
    if (k === 'hunter' || TASTE[mount && mount.id]) fav = TASTE_FOOD[taste] || fav;
  }
  if (taste === 'raw' && FAVORITE[mount && mount.id] === 'raw_meat') fav = 'raw_meat';
  if (taste === 'simple' && FAVORITE[mount && mount.id] === 'offal') fav = 'offal';
  return {
    kind: k,
    love: fav,
    loveList: base.love,
    ok: base.ok,
    hate: base.hate,
    tripe: taste,
  };
}

export function reactionTo(mount, foodId) {
  if (appetiteOf(mount).omnivore) return 'love';
  const d = dietOf(mount);
  if (foodId === d.love || (d.loveList && d.loveList.includes(foodId))) return 'love';
  if (d.hate.includes(foodId)) return 'bad';
  return 'ok';
}

export function isCareerFood(id) {
  return typeof id === 'string' && id.startsWith('career_');
}

export function careerMountId(id) {
  return isCareerFood(id) ? id.slice(7) : null;
}

function mountById(id) {
  return MOUNTS.find((m) => m.id === id) || null;
}

export function foodName(id) {
  if (FOODS[id]) return FOODS[id].name;
  if (isCareerFood(id)) {
    const m = mountById(careerMountId(id));
    return m ? `${m.name}'s Career` : 'a career reduction';
  }
  return id;
}

const HOME_HARVEST = {
  material: [
    { id: 'steppe_gall', where: 'a wolf on the Material Steppe' },
    { id: 'hare_saddle', where: 'a hare or hart on the Material Steppe' },
  ],
  fire: [
    { id: 'ember_marrow', where: 'a magma hound in the Ember Wastes' },
    { id: 'ember_marrow', where: 'an ash-imp or cinderling in the Ember Wastes' },
  ],
  frost: [
    { id: 'rime_grease', where: 'a frost wolf on the Rime Expanse' },
    { id: 'rime_grease', where: 'a brine-thing strayed onto the ice' },
  ],
  shadow: [
    { id: 'moth_caul', where: 'a gloam stalker in the Umbral Reach' },
    { id: 'moth_caul', where: 'a shadow-bat or spider in the Umbral Reach' },
  ],
  verdant: [
    { id: 'hare_saddle', where: 'a hart in the Verdant Snarl' },
    { id: 'steppe_gall', where: 'a wolf that came into the Snarl' },
  ],
  caverns: [
    { id: 'moth_caul', where: 'a dusk-bat in the Sunless Caverns' },
    { id: 'moth_caul', where: 'a deep-loom spider in the Sunless Caverns' },
  ],
  bureau: [
    { id: 'ink_bladder', where: 'an under-clerk in the Brass Bureau' },
    { id: 'ink_bladder', where: 'a toll-man in the Brass Bureau' },
  ],
  nodes: [
    { id: 'moth_caul', where: 'a chordling in the Aetheric Nodes' },
    { id: 'moth_caul', where: 'a gloam stalker under the Nodes' },
  ],
  seal: [
    { id: 'seal_fat', where: 'a seal warden at the Ninth Seal' },
    { id: 'between_caul', where: 'a hush-thing on the Ninth' },
  ],
  gilded: [
    { id: 'ink_bladder', where: 'an auditor or toll-man in the Gilded Marches' },
    { id: 'ink_bladder', where: 'a gild-hound in the Grand Exchange' },
  ],
  salt: [
    { id: 'trench_oil', where: 'a trench maw in the Unlit Trench' },
    { id: 'rime_grease', where: 'a brine ghast in the Salt Shallows' },
  ],
  cog: [
    { id: 'slag_suet', where: 'a piston hound in the Cog Yards' },
    { id: 'slag_suet', where: 'a cog-wright on the Engine Floor' },
  ],
  kiln: [
    { id: 'ember_marrow', where: 'a kiln wight in the Long Kilns' },
    { id: 'slag_suet', where: 'a slag crawler in the Slag Fields' },
  ],
  void: [
    { id: 'between_caul', where: 'a hush-thing in the Hush' },
    { id: 'between_caul', where: 'the betweener in the Between' },
  ],
  under: [
    { id: 'seal_fat', where: 'a chain warden in the Chainworks' },
    { id: 'seal_fat', where: 'a seal warden under the Head of the Nail' },
  ],
};

function hashId(s) {
  let h = 0;
  for (let i = 0; i < String(s).length; i++) h = (h * 33 + String(s).charCodeAt(i)) | 0;
  return Math.abs(h);
}

function pickHomeHarvest(mount) {
  const home = (mount && mount.home) || 'material';
  const opts = HOME_HARVEST[home] || HOME_HARVEST.material;
  return opts[hashId(mount && mount.id) % opts.length];
}

/** This mount's kiln errand: home-plane harvest + its favourite + a staple. */
export function mountRecipe(mount) {
  if (!mount) return null;
  const d = dietOf(mount);
  const fav = d.love;
  const hv = pickHomeHarvest(mount);
  const staple = (d.loveList || []).find((id) => id !== fav && FOODS[id] && !FOODS[id].performance)
    || 'guild_biscuit';
  const need = [];
  const seen = new Set();
  for (const id of [hv.id, fav, staple]) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    need.push({ id, n: 1 });
  }
  const deep = (mount.tier | 0) >= 8 || /seal|under|void/.test(mount.home || '');
  return {
    id: `career_${mount.id}`,
    out: `career_${mount.id}`,
    mountId: mount.id,
    need,
    hint: `Dress ${hv.where}. Then ${foodName(fav)} — what ${mount.name} actually wants.`,
    deep,
    forMount: mount.id,
    name: `${mount.name}'s Career`,
    harvestId: hv.id,
  };
}

/** Board at the kiln: this mount's Career first, then the chapter pots. */
export function forgeBoard(mount) {
  const own = mountRecipe(mount);
  const rest = FORGE_RECIPES.filter((r) => !own || r.out !== own.out);
  return own ? [own, ...rest].slice(0, 9) : rest.slice(0, 9);
}

/** Combat bonuses only rise. A shorter writ never cuts a longer one. */
export function seekBonus(current, incoming) {
  return Math.max(current | 0, incoming | 0);
}

export function feedMount(mount, foodId) {
  if (!mount || !foodId) return null;
  const app = appetiteOf(mount);
  if (app.omnivore) {
    const label = foodName(foodId);
    return {
      reaction: 'love',
      food: FOODS[foodId] || { id: foodId, name: label, glyph: '*', color: '#e8c268' },
      exact: true,
      log: `${mount.name} takes the ${label}. Course after course. It all rises.`,
      heal: 6, mom: 2, enthusiasm: 16, refuse: false,
      omniClass: foodClass(foodId),
    };
  }
  if (isCareerFood(foodId)) {
    const forWhom = careerMountId(foodId);
    const mine = mount.id === forWhom;
    const who = mount.name;
    const label = foodName(foodId);
    return {
      reaction: mine ? 'love' : 'ok',
      food: { id: foodId, name: label, glyph: '*', color: '#e8c268', performance: true },
      exact: mine,
      log: mine
        ? `${who} takes ${label}. Reduced for this saddle. The gallop will mean it.`
        : `${who} takes ${label}. Reduced for another saddle. A writ, not a friendship.`,
      heal: 0, mom: mine ? 3 : 1,
      enthusiasm: mine ? 24 : 10,
      refuse: false,
    };
  }
  const food = FOODS[foodId];
  if (!food) return null;
  const d = dietOf(mount);
  const r = reactionTo(mount, foodId);
  const who = mount.name;
  const exact = foodId === d.love;

  if (food.harvest) {
    return {
      reaction: 'bad', food, exact: false,
      log: `${food.name} is a Forge ingredient, not a meal. F at a Seat.`,
      heal: 0, mom: 0, enthusiasm: 0, refuse: true,
    };
  }

  if (food.performance) {
    const keen = r === 'love' || exact;
    return {
      reaction: keen ? 'love' : 'ok', food, exact,
      log: keen
        ? `${who} takes the ${food.name}. This is not lunch. This is career.`
        : `${who} takes the ${food.name} as a forged writ. The gallop rises hard.`,
      heal: 0, mom: keen ? 3 : 2,
      enthusiasm: keen ? 22 : 16,
      refuse: false,
    };
  }

  // Gut-feed spectrum: tinned → simple offal → raw. Match rises; mismatch
  // still a writ. Grazers who want none refuse the carcass, not the tin.
  if (MEAT_RANK[foodId] != null) {
    const taste = tripeTaste(mount);
    const want = TASTE_RANK[taste];
    const got = MEAT_RANK[foodId];
    if (taste === 'none') {
      if (foodId === 'tripe') {
        return {
          reaction: 'ok', food, exact: false,
          log: `${who} takes the ration as a writ, not a meal. The gallop still rises.`,
          heal: 0, mom: 1, enthusiasm: 10, refuse: false,
        };
      }
      return {
        reaction: 'bad', food, exact: false,
        log: `${who} regards the meat as a personal betrayal. The sack stays shut.`,
        heal: 0, mom: 0, enthusiasm: 0, refuse: true,
      };
    }
    const dist = Math.abs(want - got);
    if (dist === 0) {
      let log = `${who} takes the ${food.name} as though it had been owed.`;
      if (foodId === 'raw_meat') log = `${who} takes it raw. The tin would have been an insult.`;
      else if (foodId === 'offal') log = `${who} is not squeamish. Simple. Right.`;
      else log = `${who} empties the tin. That is how they like it.`;
      return {
        reaction: 'love', food, exact: foodId === d.love,
        log, heal: exact ? 6 : 2, mom: 2, enthusiasm: 18, refuse: false,
      };
    }
    if (dist === 1) {
      const log = want > got
        ? `${who} takes the ${food.name}, but they wanted it simpler.`
        : `${who} takes the ${food.name}. A little rawer than they asked.`;
      return {
        reaction: 'ok', food, exact: false,
        log, heal: 0, mom: 1, enthusiasm: 12, refuse: false,
      };
    }
    const log = want === 2
      ? `${who} takes the tin. They wanted it bloody.`
      : `${who} takes the ${food.name}. They would have preferred the tin.`;
    return {
      reaction: 'ok', food, exact: false,
      log, heal: 0, mom: 1, enthusiasm: 8, refuse: false,
    };
  }

  if (r === 'love') {
    let extra = exact
      ? `${who} takes the ${food.name} as though it had been owed. The gallop will remember.`
      : `${who} takes the ${food.name}. Not the favourite — close enough to lean in.`;
    return {
      reaction: 'love', food, exact,
      log: extra,
      heal: exact ? 6 : 3, mom: exact ? 2 : 1,
      enthusiasm: exact ? 14 : 8,
      refuse: false,
    };
  }
  if (r === 'bad') {
    return {
      reaction: 'bad', food, exact: false,
      log: `${who} will not touch the ${food.name}. The sack stays shut.`,
      heal: 0, mom: 0, enthusiasm: 0, refuse: true,
    };
  }
  if (app.hearty) {
    return {
      reaction: 'ok', food, exact: false,
      log: `${who} eats the ${food.name}. Hearty. It all goes down.`,
      heal: 2, mom: 0, enthusiasm: 6, refuse: false,
    };
  }
  return {
    reaction: 'ok', food, exact: false,
    log: `${who} eats the ${food.name}, without comment. Fine. Not a fight.`,
    heal: 0, mom: 0, enthusiasm: 0, refuse: false,
  };
}

export function randomFodder(rng) {
  const ids = Object.keys(FOODS).filter((id) => !isSpecialFood(id));
  const bag = rng && typeof rng === 'function' ? rng : Math.random;
  // Tripe shows up often — that is the point. The Guild issues the ration.
  if (bag() < 0.22) return 'tripe';
  if (bag() < 0.18) return 'hay';
  if (bag() < 0.14) return 'guild_biscuit';
  return ids[Math.floor(bag() * ids.length) % ids.length];
}

/** What a fallen body is made of. Flesh butchers; the rest drops as slag. */
export function carcassKind(e) {
  const s = `${(e && e.type) || ''} ${(e && e.name) || ''}`.toLowerCase();
  if (/wraith|shade|wisp|clerk|hush|chord|between|node wisp|nodewisp/.test(s)) return 'spirit';
  if (/cog|piston|governor|wright/.test(s)) return 'machine';
  if (/cinderling|kiln wight|kilnwight|ash mourner|ashmourner/.test(s)) return 'ash';
  if (/strangle|vine/.test(s)) return 'plant';
  return 'flesh';
}

export function isFleshy(e) {
  return carcassKind(e) === 'flesh';
}

/**
 * What comes off a body. Flesh wants a butcher (E on the carcass).
 * Unfleshly kills drop these as sacks — there is nothing to dress.
 */
export function carcassYield(e, rng) {
  const bag = rng && typeof rng === 'function' ? rng : Math.random;
  const kind = carcassKind(e);
  if (kind === 'spirit') return [{ id: 'void_ash', n: 1 }];
  if (kind === 'machine') {
    const out = [{ id: 'brass', n: 1 }];
    if (bag() < 0.45) out.push({ id: bag() < 0.5 ? 'nails' : 'coal', n: 1 });
    return out;
  }
  if (kind === 'ash') return [{ id: 'cinders', n: 1 }];
  if (kind === 'plant') return [{ id: 'hay', n: 1 }];
  const meat = (e && e.warden) ? 2 : 1;
  const out = [{ id: 'raw_meat', n: meat }];
  if ((e && e.warden) || bag() < 0.6) out.push({ id: 'offal', n: (e && e.warden) ? 2 : 1 });
  if ((e && e.warden) || bag() < 0.35) out.push({ id: 'bone', n: 1 });
  return out;
}

export function harvestFrom(e, planeDef) {
  if (!e) return null;
  const fam = (planeDef && (planeDef.family || planeDef.id)) || '';
  const pid = (planeDef && planeDef.id) || '';
  const s = `${e.type || ''} ${e.name || ''}`.toLowerCase();
  for (const h of HARVEST_TABLE) {
    const here = (h.families || []).includes(fam) || (h.families || []).includes(pid);
    if (!here) continue;
    if (h.from.test(s)) return h.id;
  }
  return null;
}

export function harvestHint(id) {
  const h = HARVEST_TABLE.find((x) => x.id === id);
  return h ? h.where : foodName(id);
}

export function recipeReady(bag, recipe) {
  if (!recipe || !bag) return false;
  return recipe.need.every((row) => (bag[row.id] | 0) >= (row.n || 1));
}

export function craftRecipe(bag, recipe) {
  if (!recipeReady(bag, recipe)) return null;
  for (const row of recipe.need) {
    for (let i = 0; i < (row.n || 1); i++) takeFodder(bag, row.id);
  }
  addFodder(bag, recipe.out, 1);
  return recipe.out;
}

export function cookOne(bag) {
  if (!takeFodder(bag, 'raw_meat')) return null;
  addFodder(bag, 'cooked_meat', 1);
  return 'cooked_meat';
}

export function tinOne(bag) {
  if (!takeFodder(bag, 'offal')) return null;
  addFodder(bag, 'tripe', 1);
  return 'tripe';
}

export function startingBag() {
  return { hay: 1, guild_biscuit: 2, tripe: 1 };
}

export function bagList(bag) {
  const out = [];
  const seen = new Set();
  for (const id of Object.keys(FOODS)) {
    const n = bag && bag[id] | 0;
    if (n > 0) {
      out.push({ id, n, food: FOODS[id] });
      seen.add(id);
    }
  }
  for (const id of Object.keys(bag || {})) {
    if (seen.has(id) || !(bag[id] > 0)) continue;
    if (isCareerFood(id)) {
      out.push({
        id, n: bag[id],
        food: { id, name: foodName(id), glyph: '*', color: '#e8c268', performance: true, combat: true },
      });
    }
  }
  return out;
}

export function addFodder(bag, id, n = 1) {
  const b = bag || {};
  b[id] = (b[id] | 0) + n;
  return b;
}

export function likesTripe(name) {
  return /wolf|hound|imp|wraith|stalker|maw|crawler|cat|ghast|behemoth|drake|wyrm|spider|bat|peryton|manticore|bruin|thing|shade|mourner/.test(String(name || '').toLowerCase());
}

export function takeFodder(bag, id) {
  if (!bag || !(bag[id] > 0)) return false;
  bag[id]--;
  if (bag[id] <= 0) delete bag[id];
  return true;
}
