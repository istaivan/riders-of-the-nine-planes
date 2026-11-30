// ============================================================================
// STATIC GAME DATA — planes, arcana, mounts, spells, enemy archetypes.
//
// Non-infringing, public-domain-flavored high fantasy. MOUNTS ARE THE
// CENTERPIECE: v0.75 takes the roster from 6 to 24 (4x) and the planes from
// 4 to 9 (the title finally means what it says).
//
// Flavor lineage (systems/tone only — no assets, names, text or code taken):
//   · Master of Magic (Simtex '95) — multiple planes, realms of magic, a deep
//     roster of *fantastic* mounts, magic nodes as map features.
//   · Dwarf Fortress — full-ASCII confidence, layered caverns, savage biomes,
//     beasts-as-mounts, procedurally generated history.
//   · Fire Emblem — mounted classes as identity + a rock-paper-scissors triangle.
//   · Umoria/Angband/UnAngband/Sil — diving as the meta-verb, plane "feelings",
//     vaults, uniques, named artifacts, ecology-by-depth.
//   · Hanjuku Hero — deadpan absurdity inside an epic frame (the Brass Bureau).
//   · One Way Heroics — the encroaching dark that forbids standing still.
// ============================================================================

import { CONDITIONS as UNLOCK_CONDITIONS } from './register.js';
import { JEST_BEASTS } from './beasts.js';
import { DRAGON_ENEMIES } from './dragons.js'; // V1246_FLYING_DRAGONS
import {
  FAR_ARCANA, FAR_ARCANA_ORDER, FAR_PLANES, FAR_PORTALS, FAR_TRAITS, FAR_ENEMIES,
} from './farther.js'; // V1181_FARTHER

// ---------------------------------------------------------------------------
// ARCANA — the Fire Emblem-style triangle that now colors every mount, plane
// and foe. EMBER beats VERDURE beats RIME beats EMBER. UMBRA and AETHER stand
// outside that ring in mutual opposition (the "anima vs. light" pair).
//
// Advantage = +25% charge damage and +1 effective momentum on the strike.
// Disadvantage = -20% charge damage. Neutral = unchanged.
// ---------------------------------------------------------------------------
export const ARCANA = {
  ember:   { id: 'ember',   name: 'Ember',   glyph: '✦', color: '#ff8a3c',
             beats: 'verdure', blurb: 'Living flame. Burns the green, drowns in rime.' },
  verdure: { id: 'verdure', name: 'Verdure', glyph: '❦', color: '#8fd694',
             beats: 'rime',    blurb: 'Root and horn. Cracks the ice, feeds the fire.' },
  rime:    { id: 'rime',    name: 'Rime',    glyph: '❄', color: '#bfe9ff',
             beats: 'ember',   blurb: 'Deep cold. Quenches flame, is split by root.' },
  umbra:   { id: 'umbra',   name: 'Umbra',   glyph: '☾', color: '#c39bff',
             beats: 'aether',  blurb: 'The long dark. It swallows light whole.' },
  aether:  { id: 'aether',  name: 'Aether',  glyph: '☼', color: '#e8c268',
             beats: 'umbra',   blurb: 'High air and brass. It burns the dark away.' },
};

Object.assign(ARCANA, FAR_ARCANA); // V1181_FARTHER
export const ARCANA_ORDER = ['ember', 'verdure', 'rime', 'umbra', 'aether', ...FAR_ARCANA_ORDER];

// Returns  1 = attacker has advantage, -1 = disadvantage, 0 = neutral.
export function arcanaMatch(attacker, defender) {
  if (!attacker || !defender || attacker === defender) return 0;
  const a = ARCANA[attacker], d = ARCANA[defender];
  if (!a || !d) return 0;
  if (a.beats === defender) return 1;
  if (d.beats === attacker) return -1;
  return 0;
}

/** What the lists may say about an edge. Speech only: the edge itself is arcanaMatch. */
export function arcanaRingLine(attacker, defender) { // V1182_FARREAD
  if (!attacker || !defender || attacker === defender) return '';
  const a = ARCANA[attacker], d = ARCANA[defender];
  if (!a || !d) return '';
  const far = (id) => FAR_ARCANA_ORDER.indexOf(id) >= 0;
  if (far(attacker) !== far(defender)) return 'The two rings do not meet.';
  if (a.beats === defender) return a.blurb;
  if (d.beats === attacker) return d.blurb;
  return '';
}

// ---------------------------------------------------------------------------
// THE PLANES — twenty-seven of them, in two very unequal halves.
//
// ── THE NINE (planes 1-9, `home: true`) ────────────────────────────────────
// The rider's home cluster. Nine little planes that share a Guild, a dialect,
// a set of grudges and a genuinely excellent local cheese. Everyone born in the
// Nine says "the Nine" as though it settles something. Nobody outside the Nine
// has heard of them, and the ones who have find it charming.
//
// They are, by any honest reckoning, a backwater. They are also where every one
// of the Seal's nine stanchions was driven, which the metropolitan chapters
// have spent nine centuries declining to find significant. The Nine were the
// head of the nail. The Outer Eighteen are merely its length.
//
// LOCAL PRIDE is the running joke and the running theme: the game keeps
// insisting the Nine are nothing, and keeps being wrong.
//
// ── THE OUTER EIGHTEEN (planes 10-27, `home: false`) ───────────────────────
// Six families of three, grander in every way that can be measured and several
// that cannot. This is where the Guild keeps its real offices, its real money
// and its real contempt.
//
// The original descent, in order. `depth` indexes straight into this
// table now (no modulo wrap until past the Ninth), so the run has a real ARC:
// a green beginning, four strange middles, a bureaucratic joke, a node-storm,
// and the Seal at the bottom.
//
// Each plane carries: its arcana, its terrain rasters, its glyph vocabulary,
// its foes, its props, a weather verb, and an Angband-style "feeling" line.
// ---------------------------------------------------------------------------
export const PLANES = [
  {
    id: 'material', home: true, stanchion: 1, name: 'The Material Steppe', arcana: 'verdure', depth: 1,
    floor: '#274b2e', floorGlyphs: ['"', "'", ',', '.', '`'],
    wall: '#5a4a33', wallGlyphs: ['♣', '▲', '#', '♠'],
    accent: '#8fd694', tint: '#0a1410',
    enemies: ['goblin', 'wolf', 'brigand', 'boarhound', 'fenbiter', 'seedspitter', 'thornwight'], density: 1.0,
    floorTile: 'assets/tile-material-grass.webp', wallTile: 'assets/tile-material-rock.webp',
    props: ['prop-dead-tree', 'prop-rune-shrine'],
    weather: { id: 'grasswind', name: 'grass-wind', glyph: '~', color: '#8fd694', rate: 0.10 },
    feeling: 'The grass lies flat. Something large came through here at speed.',
  },
  {
    id: 'fire', home: true, stanchion: 2, name: 'The Ember Wastes', arcana: 'ember', depth: 2,
    floor: '#6b2b1a', floorGlyphs: ['.', ',', '~', '˅', '°'],
    wall: '#8a2f16', wallGlyphs: ['▲', '♨', '#', '☈'],
    accent: '#ff8a3c', tint: '#1a0705',
    enemies: ['imp', 'magmahound', 'brigand', 'cinderling', 'ashcrawler', 'emberwasp', 'flarewisp'], density: 1.15,
    floorTile: 'assets/tile-fire-ash.webp', wallTile: 'assets/tile-fire-magma.webp',
    props: ['prop-brazier', 'prop-dead-tree'],
    weather: { id: 'ashfall', name: 'ash-fall', glyph: '°', color: '#ff8a3c', rate: 0.16 },
    feeling: 'Ash falls upward here. The Wastes are exhaling.',
  },
  {
    id: 'frost', home: true, stanchion: 3, name: 'The Rime Expanse', arcana: 'rime', depth: 3,
    floor: '#26485c', floorGlyphs: ['.', '*', '˖', '°', ','],
    wall: '#7fb8d6', wallGlyphs: ['❄', '▲', '#', '✷'],
    accent: '#bfe9ff', tint: '#05121a',
    enemies: ['wraith', 'frostwolf', 'goblin', 'rimeshade', 'hoarling', 'shiverfish', 'frostmoth', 'brinehound'], density: 1.1,
    floorTile: 'assets/tile-frost-snow.webp', wallTile: 'assets/tile-frost-ice.webp',
    props: ['prop-crystal-cluster', 'prop-rune-shrine'],
    weather: { id: 'whiteout', name: 'whiteout', glyph: '*', color: '#bfe9ff', rate: 0.20 },
    feeling: 'Your breath does not fog. The cold here is not weather.',
  },
  {
    id: 'shadow', home: true, stanchion: 4, name: 'The Umbral Reach', arcana: 'umbra', depth: 4,
    floor: '#2a2340', floorGlyphs: ['.', ':', '·', ',', '˚'],
    wall: '#5b4a7a', wallGlyphs: ['♆', '▲', '#', 'ᚼ'],
    accent: '#c39bff', tint: '#0a0714',
    enemies: ['wraith', 'imp', 'brigand', 'gloamstalker', 'gloamrat', 'duskmoth', 'sealbiter', 'slagshade'], density: 1.25,
    floorTile: 'assets/tile-shadow-void.webp', wallTile: 'assets/tile-shadow-obsidian.webp',
    props: ['prop-rune-shrine', 'prop-portal'],
    weather: { id: 'gloamdrift', name: 'gloam-drift', glyph: '·', color: '#c39bff', rate: 0.14 },
    feeling: 'Your shadow arrived before you did, and it is waiting.',
  },
  // ---- v0.75: five new planes ---------------------------------------------
  {
    id: 'verdant', home: true, stanchion: 5, name: 'The Verdant Snarl', arcana: 'verdure', depth: 5,
    floor: '#1e3d22', floorGlyphs: ['♧', '"', '§', ',', 'ᛉ'],
    wall: '#3f6b35', wallGlyphs: ['♠', '¥', '#', '⌠'],
    accent: '#a8e05f', tint: '#08160b',
    enemies: ['thornbeast', 'wolf', 'stranglevine', 'brigand', 'boarhound', 'fenbiter', 'seedspitter', 'thornwight', 'hedgewarden', 'reedstalker', 'rootlurker', 'gallowsvine', 'bogrider', 'greenmauler', 'briarknight', 'verdantlord'], density: 1.3,
    floorTile: 'assets/gen/tile-verdant-0.png', wallTile: 'assets/gen/tile-verdant-1.png',
    props: ['prop-dead-tree', 'prop-crystal-cluster'],
    weather: { id: 'sporefall', name: 'spore-fall', glyph: '˚', color: '#a8e05f', rate: 0.22 },
    feeling: 'The undergrowth is savage-tempered. It has opinions about riders.',
  },
  {
    id: 'caverns', home: true, stanchion: 6, name: 'The Sunless Caverns', arcana: 'umbra', depth: 6,
    floor: '#241f1c', floorGlyphs: ['.', '·', ',', '˷', ':'],
    wall: '#4a3f37', wallGlyphs: ['▲', '#', '⌂', '☗'],
    accent: '#9c8f7a', tint: '#080606',
    enemies: ['gloamstalker', 'deepcrawler', 'magmahound', 'rimeshade', 'gloamrat', 'duskmoth', 'sealbiter', 'slagshade'], density: 1.35,
    floorTile: 'assets/gen/tile-caverns-0.png', wallTile: 'assets/gen/tile-caverns-1.png',
    props: ['prop-crystal-cluster', 'prop-brazier'],
    weather: { id: 'miasma', name: 'miasma', glyph: '≈', color: '#7f8f6a', rate: 0.18 },
    feeling: 'Something down here has been digging for a very long time.',
  },
  {
    id: 'bureau', home: true, stanchion: 7, name: 'The Brass Bureau', arcana: 'aether', depth: 7,
    floor: '#3a3221', floorGlyphs: ['▤', '·', '≡', '.', '▦'],
    wall: '#8a7434', wallGlyphs: ['▓', '#', '☰', '⌸'],
    accent: '#e8c268', tint: '#12100a',
    enemies: ['clerkwraith', 'brigand', 'sealwarden', 'cinderling', 'clerkwisp', 'hushling', 'paperwraith', 'tallyfiend'], density: 1.2,
    floorTile: 'assets/gen/tile-bureau-0.png', wallTile: 'assets/gen/tile-bureau-1.png',
    props: ['prop-trainer-banner', 'prop-rune-shrine'],
    weather: { id: 'paperstorm', name: 'paper-storm', glyph: '▤', color: '#e8c268', rate: 0.24 },
    feeling: 'A plane of corridors, filed alphabetically. Somewhere, a stamp descends.',
  },
  {
    id: 'nodes', home: true, stanchion: 8, name: 'The Aetheric Nodes', arcana: 'aether', depth: 8,
    floor: '#1b2e42', floorGlyphs: ['˖', '·', '✧', '.', '°'],
    wall: '#6f8fd0', wallGlyphs: ['✷', '◈', '#', '▲'],
    accent: '#9fd8ff', tint: '#060c16',
    enemies: ['nodewisp', 'wraith', 'sealwarden', 'stranglevine', 'clerkwisp', 'hushling', 'paperwraith', 'tallyfiend'], density: 1.4,
    floorTile: 'assets/gen/tile-nodes-0.png', wallTile: 'assets/gen/tile-nodes-1.png',
    props: ['prop-rune-shrine', 'prop-crystal-cluster', 'prop-portal'],
    weather: { id: 'nodestorm', name: 'node-storm', glyph: '✧', color: '#9fd8ff', rate: 0.26 },
    feeling: 'Raw arcana pools in the low ground. Do not drink it. Riders have.',
  },
  {
    id: 'seal', home: true, stanchion: 9, name: 'The Ninth Seal', arcana: 'umbra', depth: 9,
    floor: '#1a1420', floorGlyphs: ['⌁', '·', '˚', '.', '⌇'],
    wall: '#6a3f6f', wallGlyphs: ['Ω', '▲', '#', '⛧'],
    accent: '#ff7ad9', tint: '#0d0410',
    enemies: ['sealwarden', 'gloamstalker', 'wraith', 'nodewisp', 'deepcrawler', 'gloamrat', 'duskmoth', 'sealbiter', 'slagshade'], density: 1.5,
    floorTile: 'assets/gen/tile-seal-0.png', wallTile: 'assets/gen/tile-seal-1.png',
    props: ['prop-portal', 'prop-rune-shrine'],
    weather: { id: 'unmaking', name: 'unmaking', glyph: '⌁', color: '#ff7ad9', rate: 0.30 },
    feeling: 'The floor of the multiverse. Below this there is only the thing it holds.',
  },

  // ═══════════════════════════════════════════════════════════════════════
  // THE OUTER EIGHTEEN — beyond the Nine.
  //
  // Six families of three. Everything out here is larger, older, better
  // funded and quietly convinced that the Nine are a rounding error.
  // ═══════════════════════════════════════════════════════════════════════

  // ---- THE GILDED MARCHES: the Guild's metropolitan heartland -----------
  {
    id: 'gilded_approach', name: 'The Gilded Approach', arcana: 'aether', depth: 10,
    home: false, family: 'gilded', outerRank: 1,
    floor: '#3d3520', floorGlyphs: ['\u00b7', '\u25ab', ',', '.', '\u2058'],
    wall: '#c2a03a', wallGlyphs: ['\u2593', '#', '\u2551', '\u2554'],
    accent: '#ffd76a', tint: '#141007',
    enemies: ['clerkwraith', 'brigand', 'nodewisp', 'sealwarden', 'tollman', 'gildhound', 'clerkwisp', 'hushling', 'paperwraith', 'tallyfiend', 'nodelurker', 'ledgerhound', 'auditor', 'gildedhusk', 'quorum', 'thinrider'], density: 1.42,
    floorTile: 'assets/gen/tile-gilded-0.png', wallTile: 'assets/gen/tile-gilded-1.png',
    props: ['prop-trainer-banner', 'prop-rune-shrine'],
    weather: { id: 'goldleaf', name: 'gold-leaf drift', glyph: '\u25ab', color: '#ffd76a', rate: 0.18 },
    feeling: 'Everything is paved. Somebody asks which of the Nine you are from, and smiles.',
  },
  {
    id: 'gilded_exchange', name: 'The Grand Exchange', arcana: 'aether', depth: 11,
    home: false, family: 'gilded', outerRank: 2,
    floor: '#453a24', floorGlyphs: ['\u2261', '\u00b7', '\u25a4', '.', '\u2059'],
    wall: '#d4b04a', wallGlyphs: ['\u2588', '#', '\u2560', '\u2569'],
    accent: '#ffe08a', tint: '#161208',
    enemies: ['clerkwraith', 'nodewisp', 'sealwarden', 'gloamstalker', 'auditor', 'tollman', 'gildhound', 'clerkwisp', 'hushling', 'paperwraith', 'tallyfiend', 'nodelurker', 'ledgerhound', 'gildedhusk', 'quorum', 'thinrider'], density: 1.48,
    floorTile: 'assets/gen/tile-gilded-2.png', wallTile: 'assets/gen/tile-gilded-3.png',
    props: ['prop-trainer-banner', 'prop-crystal-cluster'],
    weather: { id: 'tickertide', name: 'ticker-tide', glyph: '\u2261', color: '#ffe08a', rate: 0.26 },
    feeling: 'Nine centuries of mounts have been bought and sold here. None of them by you.',
  },
  {
    id: 'gilded_vaults', name: 'The Under-Vaults', arcana: 'aether', depth: 12,
    home: false, family: 'gilded', outerRank: 3,
    floor: '#2e2718', floorGlyphs: ['\u00b7', '\u25aa', '.', ',', '\u02d9'],
    wall: '#8a7434', wallGlyphs: ['\u2593', '\u2554', '#', '\u256c'],
    accent: '#e8c268', tint: '#0d0b05',
    enemies: ['sealwarden', 'clerkwraith', 'deepcrawler', 'wraith', 'auditor', 'tollman', 'clerkwisp', 'hushling', 'paperwraith', 'tallyfiend', 'nodelurker', 'ledgerhound', 'gildedhusk', 'quorum', 'thinrider'], density: 1.54,
    floorTile: 'assets/gen/tile-gilded-4.png', wallTile: 'assets/gen/tile-gilded-5.png',
    props: ['prop-rune-shrine', 'prop-portal'],
    weather: { id: 'dust', name: 'ledger-dust', glyph: '\u00b7', color: '#c2a03a', rate: 0.14 },
    feeling: 'The deeds to your home planes are down here somewhere, in a box, unread.',
  },

  // ---- THE SALT REACHES: a drowned multiverse ---------------------------
  {
    id: 'salt_shallows', name: 'The Salt Shallows', arcana: 'rime', depth: 13,
    home: false, family: 'salt', outerRank: 1,
    floor: '#1c3a44', floorGlyphs: ['\u2248', '~', '\u00b7', ',', '\u02dc'],
    wall: '#4f8390', wallGlyphs: ['\u2593', '\u25b2', '#', '\u2551'],
    accent: '#7fd0c4', tint: '#051216',
    enemies: ['rimeshade', 'frostwolf', 'stranglevine', 'wraith', 'brineghast', 'drownedcob', 'hoarling', 'shiverfish', 'frostmoth', 'brinehound', 'icewright', 'rimelancer', 'tidewarden', 'saltrevenant', 'frostrider'], density: 1.46,
    floorTile: 'assets/gen/tile-salt-0.png', wallTile: 'assets/gen/tile-salt-1.png',
    props: ['prop-crystal-cluster', 'prop-dead-tree'],
    weather: { id: 'saltspray', name: 'salt-spray', glyph: '\u2248', color: '#7fd0c4', rate: 0.24 },
    feeling: 'The tide went out a long age ago and has not been seen since.',
  },
  {
    id: 'salt_drowned', name: 'The Drowned Marches', arcana: 'rime', depth: 14,
    home: false, family: 'salt', outerRank: 2,
    floor: '#16303c', floorGlyphs: ['\u2248', '\u00b7', '~', '.', '\u2261'],
    wall: '#3f6f80', wallGlyphs: ['\u2588', '#', '\u2554', '\u25b2'],
    accent: '#8fd8e6', tint: '#040e14',
    enemies: ['rimeshade', 'deepcrawler', 'gloamstalker', 'nodewisp', 'drownedcob', 'brineghast', 'hoarling', 'shiverfish', 'frostmoth', 'brinehound', 'icewright', 'rimelancer', 'tidewarden', 'saltrevenant', 'frostrider'], density: 1.52,
    floorTile: 'assets/gen/tile-salt-2.png', wallTile: 'assets/gen/tile-salt-3.png',
    props: ['prop-crystal-cluster', 'prop-portal'],
    weather: { id: 'coldrain', name: 'cold rain', glyph: '\u2502', color: '#8fd8e6', rate: 0.30 },
    feeling: 'Roads run down into the water and keep going. Some are still signposted.',
  },
  {
    id: 'salt_trench', name: 'The Unlit Trench', arcana: 'rime', depth: 15,
    home: false, family: 'salt', outerRank: 3,
    floor: '#0f2029', floorGlyphs: ['\u00b7', '.', ',', '\u02d9', ':'],
    wall: '#2b4d5c', wallGlyphs: ['\u2593', '#', '\u25b2', '\u2551'],
    accent: '#5fb8cc', tint: '#03080c',
    enemies: ['deepcrawler', 'rimeshade', 'gloamstalker', 'sealwarden', 'trenchmaw', 'brineghast', 'hoarling', 'shiverfish', 'frostmoth', 'brinehound', 'icewright', 'rimelancer', 'tidewarden', 'saltrevenant', 'frostrider', 'floegolem', 'glacierborn', 'rimelord'], density: 1.58,
    floorTile: 'assets/gen/tile-salt-4.png', wallTile: 'assets/gen/tile-salt-5.png',
    props: ['prop-crystal-cluster', 'prop-rune-shrine'],
    weather: { id: 'pressure', name: 'pressure', glyph: '\u00b7', color: '#5fb8cc', rate: 0.12 },
    feeling: 'The weight of it. Even the horse understands the weight of it.',
  },

  // ---- THE COG WASTES: a plane somebody BUILT ---------------------------
  {
    id: 'cog_yards', name: 'The Cog Yards', arcana: 'ember', depth: 16,
    home: false, family: 'cog', outerRank: 1,
    floor: '#33301f', floorGlyphs: ['\u2550', '\u00b7', '\u253c', '.', '\u2534'],
    wall: '#96794a', wallGlyphs: ['\u2588', '\u2593', '#', '\u256c'],
    accent: '#d9a441', tint: '#100e07',
    enemies: ['cinderling', 'magmahound', 'clerkwraith', 'deepcrawler', 'cogwright', 'pistonhound', 'ashcrawler', 'emberwasp', 'flarewisp', 'forgehound', 'scoriad', 'slagbrute', 'fellrider'], density: 1.50,
    floorTile: 'assets/gen/tile-cog-0.png', wallTile: 'assets/gen/tile-cog-1.png',
    props: ['prop-brazier', 'prop-trainer-banner'],
    weather: { id: 'sparkfall', name: 'spark-fall', glyph: '\u00b7', color: '#ffb347', rate: 0.22 },
    feeling: 'Something enormous is turning under the floor, on schedule, as it has for ever.',
  },
  {
    id: 'cog_engine', name: 'The Engine Floor', arcana: 'ember', depth: 17,
    home: false, family: 'cog', outerRank: 2,
    floor: '#3a2a18', floorGlyphs: ['\u253c', '\u2550', '\u00b7', '\u2569', '.'],
    wall: '#b06a2c', wallGlyphs: ['\u2588', '#', '\u2560', '\u2593'],
    accent: '#ff9a3c', tint: '#130a05',
    enemies: ['magmahound', 'cinderling', 'imp', 'sealwarden', 'pistonhound', 'cogwright', 'ashcrawler', 'emberwasp', 'flarewisp', 'forgehound', 'scoriad', 'slagbrute', 'fellrider'], density: 1.56,
    floorTile: 'assets/gen/tile-cog-2.png', wallTile: 'assets/gen/tile-cog-3.png',
    props: ['prop-brazier', 'prop-rune-shrine'],
    weather: { id: 'steam', name: 'steam', glyph: '\u2248', color: '#ffb347', rate: 0.28 },
    feeling: 'You are inside the mechanism. The mechanism has not been told.',
  },
  {
    id: 'cog_governor', name: 'The Governor', arcana: 'ember', depth: 18,
    home: false, family: 'cog', outerRank: 3,
    floor: '#2b1f12', floorGlyphs: ['\u00b7', '\u2550', '.', '\u253c', ','],
    wall: '#c2521f', wallGlyphs: ['\u2588', '\u2593', '#', '\u2551'],
    accent: '#ff7a2c', tint: '#0e0704',
    enemies: ['magmahound', 'sealwarden', 'nodewisp', 'cinderling', 'governorcog', 'pistonhound', 'ashcrawler', 'emberwasp', 'flarewisp', 'forgehound', 'scoriad', 'cogwright', 'slagbrute', 'fellrider', 'bellowsfiend', 'pistonknight', 'emberlord'], density: 1.62,
    floorTile: 'assets/gen/tile-cog-4.png', wallTile: 'assets/gen/tile-cog-5.png',
    props: ['prop-brazier', 'prop-portal'],
    weather: { id: 'overrun', name: 'over-run', glyph: '\u2301', color: '#ff7a2c', rate: 0.20 },
    feeling: 'The part that decides how fast everything else goes. It is running hot.',
  },

  // ---- THE BONE KILNS: where dead planes are fired ----------------------
  {
    id: 'kiln_yard', name: 'The Ashing Yard', arcana: 'umbra', depth: 19,
    home: false, family: 'kiln', outerRank: 1,
    floor: '#2a2426', floorGlyphs: ['\u00b7', '.', ',', '\u02da', ':'],
    wall: '#6b5a5e', wallGlyphs: ['\u2593', '#', '\u25b2', '\u2620'],
    accent: '#cbb6bc', tint: '#0a0809',
    enemies: ['wraith', 'gloamstalker', 'deepcrawler', 'rimeshade', 'kilnwight', 'ashmourner', 'gloamrat', 'duskmoth', 'sealbiter', 'slagshade', 'hollowman', 'cinderghast', 'cryptwarden', 'kilnwraith', 'quenchghast', 'duskrider', 'shadeknight', 'gravecaller', 'nightmarcher', 'umbrallord', 'verdantlord'], density: 1.54,
    floorTile: 'assets/gen/tile-kiln-0.png', wallTile: 'assets/gen/tile-kiln-1.png',
    props: ['prop-dead-tree', 'prop-brazier'],
    weather: { id: 'boneash', name: 'bone-ash', glyph: '\u00b0', color: '#cbb6bc', rate: 0.26 },
    feeling: 'Planes come here when they stop. Yours is not on the manifest. Yet.',
  },
  {
    id: 'kiln_fires', name: 'The Long Kilns', arcana: 'umbra', depth: 20,
    home: false, family: 'kiln', outerRank: 2,
    floor: '#33222a', floorGlyphs: ['\u00b7', '\u02da', '.', ',', '\u2058'],
    wall: '#8a4a5a', wallGlyphs: ['\u2588', '#', '\u2593', '\u2668'],
    accent: '#e08a9c', tint: '#0e0508',
    enemies: ['gloamstalker', 'wraith', 'magmahound', 'sealwarden', 'kilnwight', 'slagcrawler', 'gloamrat', 'duskmoth', 'sealbiter', 'slagshade', 'hollowman', 'cinderghast', 'cryptwarden', 'kilnwraith', 'quenchghast', 'duskrider', 'shadeknight', 'gravecaller', 'nightmarcher', 'umbrallord', 'emberlord'], density: 1.60,
    floorTile: 'assets/gen/tile-kiln-2.png', wallTile: 'assets/gen/tile-kiln-3.png',
    props: ['prop-brazier', 'prop-rune-shrine'],
    weather: { id: 'kilnheat', name: 'kiln-heat', glyph: '\u2248', color: '#e08a9c', rate: 0.24 },
    feeling: 'A whole cosmology is being fired down the far end. It was somebody\u2019s.',
  },
  {
    id: 'kiln_slag', name: 'The Slag Fields', arcana: 'umbra', depth: 21,
    home: false, family: 'kiln', outerRank: 3,
    floor: '#241c22', floorGlyphs: ['\u00b7', '.', '\u02d9', ',', ':'],
    wall: '#5c3f52', wallGlyphs: ['\u2593', '\u25b2', '#', '\u26e7'],
    accent: '#b98fc4', tint: '#080509',
    enemies: ['deepcrawler', 'gloamstalker', 'sealwarden', 'wraith', 'slagcrawler', 'ashmourner', 'gloamrat', 'duskmoth', 'sealbiter', 'slagshade', 'hollowman', 'cinderghast', 'cryptwarden', 'kilnwraith', 'quenchghast', 'duskrider', 'shadeknight', 'gravecaller', 'nightmarcher', 'umbrallord', 'rimelord'], density: 1.66,
    floorTile: 'assets/gen/tile-kiln-4.png', wallTile: 'assets/gen/tile-kiln-5.png',
    props: ['prop-dead-tree', 'prop-portal'],
    weather: { id: 'clinker', name: 'clinker-fall', glyph: '\u25aa', color: '#b98fc4', rate: 0.18 },
    feeling: 'Everything that was ever a place, in a heap, cooling.',
  },

  // ---- THE SINGING VOID: the between ------------------------------------
  {
    id: 'void_hush', name: 'The Hush', arcana: 'aether', depth: 22,
    home: false, family: 'void', outerRank: 1,
    floor: '#141a2a', floorGlyphs: ['\u00b7', '\u02d9', '.', '\u2058', ' '],
    wall: '#4a5a8a', wallGlyphs: ['\u2591', '\u2592', '#', '\u2727'],
    accent: '#a8b8ff', tint: '#04060e',
    enemies: ['nodewisp', 'wraith', 'sealwarden', 'gloamstalker', 'hushthing', 'chordling', 'clerkwisp', 'hushling', 'paperwraith', 'tallyfiend', 'nodelurker', 'ledgerhound', 'auditor', 'gildedhusk', 'quorum', 'thinrider', 'vaultwarden', 'seamsplitter', 'interstitial', 'aetherlord', 'verdantlord'], density: 1.50,
    floorTile: 'assets/gen/tile-void-0.png', wallTile: 'assets/gen/tile-void-1.png',
    props: ['prop-rune-shrine', 'prop-portal'],
    weather: { id: 'hush', name: 'the hush', glyph: '\u00b7', color: '#a8b8ff', rate: 0.08 },
    feeling: 'No sound carries. Your own hoofbeats arrive a moment after you do.',
  },
  {
    id: 'void_chord', name: 'The Standing Chord', arcana: 'aether', depth: 23,
    home: false, family: 'void', outerRank: 2,
    floor: '#182238', floorGlyphs: ['\u2727', '\u00b7', '\u02d6', '.', '\u00b0'],
    wall: '#5f7fc0', wallGlyphs: ['\u2737', '\u25c8', '#', '\u2551'],
    accent: '#c9d8ff', tint: '#050914',
    enemies: ['nodewisp', 'sealwarden', 'rimeshade', 'wraith', 'chordling', 'hushthing', 'clerkwisp', 'hushling', 'paperwraith', 'tallyfiend', 'nodelurker', 'ledgerhound', 'auditor', 'gildedhusk', 'quorum', 'thinrider', 'vaultwarden', 'seamsplitter', 'interstitial', 'aetherlord', 'emberlord'], density: 1.58,
    floorTile: 'assets/gen/tile-void-2.png', wallTile: 'assets/gen/tile-void-3.png',
    props: ['prop-crystal-cluster', 'prop-rune-shrine'],
    weather: { id: 'chord', name: 'the chord', glyph: '\u2016', color: '#c9d8ff', rate: 0.22 },
    feeling: 'One note, held since before there were planes to hold it in.',
  },
  {
    id: 'void_between', name: 'The Between', arcana: 'aether', depth: 24,
    home: false, family: 'void', outerRank: 3,
    floor: '#101628', floorGlyphs: ['\u00b7', '.', ' ', '\u02d9', ' '],
    wall: '#3f4f80', wallGlyphs: ['\u2591', '#', '\u2592', '\u25c8'],
    accent: '#8fa8ff', tint: '#03050c',
    enemies: ['sealwarden', 'nodewisp', 'gloamstalker', 'deepcrawler', 'betweener', 'hushthing', 'clerkwisp', 'hushling', 'paperwraith', 'tallyfiend', 'nodelurker', 'ledgerhound', 'auditor', 'gildedhusk', 'quorum', 'thinrider', 'vaultwarden', 'seamsplitter', 'interstitial', 'aetherlord', 'rimelord'], density: 1.64,
    floorTile: 'assets/gen/tile-void-4.png', wallTile: 'assets/gen/tile-void-5.png',
    props: ['prop-portal', 'prop-rune-shrine'],
    weather: { id: 'nothing', name: 'nothing at all', glyph: ' ', color: '#8fa8ff', rate: 0.04 },
    feeling: 'There is no floor. You have simply agreed there is, and so has the horse.',
  },

  // ---- THE UNDERMOST: the Seal's true length ----------------------------
  {
    id: 'under_chains', name: 'The Chainworks', arcana: 'umbra', depth: 25,
    home: false, family: 'under', outerRank: 1,
    floor: '#1c1420', floorGlyphs: ['\u2301', '\u00b7', '.', '\u2307', ','],
    wall: '#7a4a80', wallGlyphs: ['\u03a9', '\u2593', '#', '\u26e7'],
    accent: '#ff8fe0', tint: '#0c0410',
    enemies: ['sealwarden', 'deepcrawler', 'gloamstalker', 'nodewisp', 'chainwarden', 'slagcrawler', 'gloamrat', 'duskmoth', 'sealbiter', 'slagshade', 'hollowman', 'cinderghast', 'cryptwarden', 'kilnwraith', 'quenchghast', 'duskrider', 'shadeknight', 'gravecaller', 'nightmarcher', 'umbrallord', 'verdantlord'], density: 1.70,
    floorTile: 'assets/gen/tile-under-0.png', wallTile: 'assets/gen/tile-under-1.png',
    props: ['prop-portal', 'prop-rune-shrine'],
    weather: { id: 'chain-brass', name: 'chain-brass', glyph: '\u2301', color: '#ff8fe0', rate: 0.16 },
    feeling: 'Chains as thick as roads, running up and away toward home.',
  },
  {
    id: 'under_head', name: 'The Head Of The Nail', arcana: 'umbra', depth: 26,
    home: false, family: 'under', outerRank: 2,
    floor: '#1a1020', floorGlyphs: ['\u2301', '.', '\u00b7', ',', '\u2307'],
    wall: '#8a3f90', wallGlyphs: ['\u03a9', '\u26e7', '#', '\u2593'],
    accent: '#ff7ad9', tint: '#0b0310',
    enemies: ['sealwarden', 'gloamstalker', 'wraith', 'deepcrawler', 'chainwarden', 'betweener', 'gloamrat', 'duskmoth', 'sealbiter', 'slagshade', 'hollowman', 'cinderghast', 'cryptwarden', 'kilnwraith', 'quenchghast', 'duskrider', 'shadeknight', 'gravecaller', 'nightmarcher', 'umbrallord', 'emberlord'], density: 1.76,
    floorTile: 'assets/gen/tile-under-2.png', wallTile: 'assets/gen/tile-under-3.png',
    props: ['prop-portal', 'prop-rune-shrine'],
    weather: { id: 'duskfall', name: 'dusk-fall', glyph: '\u00b7', color: '#ff7ad9', rate: 0.13 },
    feeling: 'From down here you can see it: every chain runs up to nine little planes.',
  },
  {
    id: 'under_most', name: 'The Undermost', arcana: 'umbra', depth: 27,
    home: false, family: 'under', outerRank: 3,
    floor: '#150c1a', floorGlyphs: ['\u2301', '\u2307', '.', '\u00b7', ' '],
    wall: '#9a3f70', wallGlyphs: ['\u26e7', '\u03a9', '#', '\u2588'],
    accent: '#ff5fb0', tint: '#09020c',
    enemies: ['sealwarden', 'deepcrawler', 'gloamstalker', 'nodewisp', 'wraith', 'chainwarden', 'betweener', 'trenchmaw', 'gloamrat', 'duskmoth', 'sealbiter', 'slagshade', 'hollowman', 'cinderghast', 'cryptwarden', 'kilnwraith', 'quenchghast', 'duskrider', 'shadeknight', 'gravecaller', 'nightmarcher', 'umbrallord', 'rimelord'], density: 1.84,
    floorTile: 'assets/gen/tile-under-4.png', wallTile: 'assets/gen/tile-under-5.png',
    props: ['prop-portal'],
    weather: { id: 'quench', name: 'quench', glyph: '\u2591', color: '#ff5fb0', rate: 0.11 },
    feeling: 'There is no omen for this one. Nobody has come back to write it.',
  },
  ...FAR_PLANES, // V1181_FARTHER

];

// ---------------------------------------------------------------------------
// THE MENAGERIE — 24 mounts (4x the founding six).
//
// `portrait` = a bespoke .webp. `sigil` = an index into the C/WASM heraldic
// rasterizer (tools/wasm/rider_kernel.c → rider_render_sigil_rgba), which
// paints a distinct arcane device for mounts that have no painted portrait.
//
// `gait` shapes HOW momentum accrues — the Fire Emblem "class identity" knob:
//   even    — +1 per consistent step (the classic curve)
//   surge   — slow to start, then +2 per step past momentum 2
//   burst   — +2 immediately, then +1 (fast off the mark, low ceiling)
//   grind   — +1 per step but NEVER loses more than 1 on a turn (heavy mounts)
// `home` = the plane whose stables breed it (trainers there stock it cheaper).
// ---------------------------------------------------------------------------
// V1226_FLYING_MOUNTS — explicit flight/hover/wings/altitude/stoop/moatImmune schema
export const MOUNTS = [
  // ---- TIER 0 — the mount you start with ----------------------------------
  { id: 'courser', name: 'Steppe Courser', glyph: 'Ϙ', color: '#d9c9a3', arcana: 'verdure',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 34, momMax: 5, spellPow: 2, cost: 0, tier: 0, gait: 'even', home: 'material',
    portrait: 'assets/mount-courser.webp',
    blurb: 'A hardy plains horse. Balanced and dependable.' },

  // ---- TIER 1 — the founding five, the classics ---------------------------
  { id: 'pegasus', name: 'Cloud Pegasus', glyph: 'Ψ', color: '#eaf6ff', arcana: 'aether',
    flight: true, hover: false, wings: 'feathered', altitude: 2.5, stoop: 1.28, moatImmune: true, flyTags: ['winged', 'sky'],
    hp: 28, momMax: 7, spellPow: 2, cost: 8, tier: 1, gait: 'burst', home: 'nodes',
    portrait: 'assets/mount-pegasus.webp',
    blurb: 'Winged steed. Builds blazing momentum fast.' },
  { id: 'nightmare', name: 'Ember Nightmare', glyph: 'Ϟ', color: '#ff8a3c', arcana: 'ember',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 26, momMax: 5, spellPow: 5, cost: 12, tier: 1, gait: 'burst', home: 'fire',
    portrait: 'assets/mount-nightmare.webp',
    blurb: 'A steed of living fire. Devastating spellwork, frail.' },
  { id: 'elk', name: 'Rime Elk', glyph: 'Ѧ', color: '#bfe9ff', arcana: 'rime',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 44, momMax: 4, spellPow: 3, cost: 10, tier: 1, gait: 'grind', home: 'frost',
    portrait: 'assets/mount-elk.webp',
    blurb: 'Antlered and armored. Slow to build, hard to fell.' },
  { id: 'peryton', name: 'Umbral Peryton', glyph: 'Ѫ', color: '#c39bff', arcana: 'umbra',
    flight: true, hover: false, wings: 'feathered', altitude: 2.4, stoop: 1.28, moatImmune: true, flyTags: ['winged', 'swoop'],
    hp: 30, momMax: 6, spellPow: 4, cost: 14, tier: 1, gait: 'even', home: 'shadow',
    portrait: 'assets/mount-peryton.webp',
    blurb: 'A stag-winged shadow-beast. Fast and fierce.' },
  { id: 'dread', name: 'Dread Hippogriff', glyph: 'Ѭ', color: '#e8c268', arcana: 'aether',
    flight: true, hover: false, wings: 'feathered', altitude: 2.5, stoop: 1.32, moatImmune: true, flyTags: ['winged', 'talon'],
    hp: 38, momMax: 6, spellPow: 4, cost: 18, tier: 1, gait: 'even', home: 'nodes',
    portrait: 'assets/mount-dread.webp',
    blurb: 'Talon and hoof. The prized war-mount of cavaliers.' },

  // ---- TIER 2 — the beast-stables (Dwarf Fortress register) ---------------
  { id: 'direwolf', name: 'Winterfang Direwolf', glyph: 'ϣ', color: '#cfe6f2', arcana: 'rime',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 30, momMax: 6, spellPow: 3, cost: 11, tier: 2, gait: 'burst', home: 'frost',
    portrait: 'assets/mount-direwolf.webp',
    blurb: 'Runs the pack down alone. Bites at the end of every charge.' },
  { id: 'warboar', name: 'Bristleback War-Boar', glyph: 'Ѩ', color: '#b98a5e', arcana: 'verdure',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 46, momMax: 4, spellPow: 2, cost: 9, tier: 2, gait: 'grind', home: 'verdant',
    portrait: 'assets/mount-warboar.webp',
    blurb: 'Low, wide, furious. Does not so much charge as arrive.' },
  { id: 'sabertooth', name: 'Glacier Sabertooth', glyph: 'Ϩ', color: '#dff1ff', arcana: 'rime',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 36, momMax: 6, spellPow: 3, cost: 15, tier: 2, gait: 'burst', home: 'frost',
    portrait: 'assets/mount-sabertooth.webp',
    blurb: 'Ambush-built. Its first stride is already full speed.' },
  { id: 'giantbat', name: 'Cavern Dusk-Bat', glyph: 'Ϯ', color: '#a98fc7', arcana: 'umbra',
    flight: true, hover: false, wings: 'membrane', altitude: 3.1, stoop: 1.3, moatImmune: true, flyTags: ['winged', 'agile'],
    hp: 24, momMax: 8, spellPow: 3, cost: 13, tier: 2, gait: 'burst', home: 'caverns',
    portrait: 'assets/mount-giantbat.webp',
    blurb: 'Paper-boned and impossible to catch. Highest ceiling in the stable.' },
  { id: 'giantspider', name: 'Deep Loom Spider', glyph: 'ϰ', color: '#9b7fbe', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 32, momMax: 5, spellPow: 4, cost: 16, tier: 2, gait: 'even', home: 'caverns',
    portrait: 'assets/mount-giantspider.webp',
    blurb: 'Eight legs never break stride. Turns without losing speed.' },
  { id: 'stagbeetle', name: 'Adamant Stag-Beetle', glyph: 'Ϫ', color: '#7fa86a', arcana: 'verdure',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 52, momMax: 3, spellPow: 3, cost: 17, tier: 2, gait: 'grind', home: 'verdant',
    sigil: 0,
    blurb: 'Chitin like a shield-wall. Slowest mount alive; also the last one standing.' },

  // ---- TIER 3 — the fantastic roster (Master of Magic register) -----------
  { id: 'unicorn', name: 'Verdant Unicorn', glyph: 'Ϥ', color: '#d9f5c9', arcana: 'verdure',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 34, momMax: 6, spellPow: 5, cost: 20, tier: 3, gait: 'even', home: 'verdant',
    portrait: 'assets/mount-unicorn.webp',
    blurb: 'The horn is a focus, not a weapon. Spellwork sings on it.' },
  { id: 'griffon', name: 'Crag Griffon', glyph: 'Ϭ', color: '#e0c07a', arcana: 'aether',
    flight: true, hover: false, wings: 'feathered', altitude: 2.8, stoop: 1.4, moatImmune: true, flyTags: ['winged', 'stoop'],
    hp: 38, momMax: 6, spellPow: 4, cost: 19, tier: 3, gait: 'surge', home: 'nodes',
    portrait: 'assets/mount-griffon.webp',
    blurb: 'Stoops from height. Momentum keeps climbing while it dives.' },
  { id: 'hippocampus', name: 'Tidal Hippocampus', glyph: 'ϧ', color: '#8fd8e6', arcana: 'rime',
    flight: true, hover: true, wings: 'levitate', altitude: 1.4, stoop: 1.18, moatImmune: true, flyTags: ['hover', 'airswimmer'],
    hp: 36, momMax: 7, spellPow: 4, cost: 21, tier: 3, gait: 'surge', home: 'frost',
    portrait: 'assets/mount-hippocampus.webp',
    blurb: 'Swims through solid air. Slow to start, unstoppable once it runs.' },
  { id: 'wardrake', name: 'Scoria War-Drake', glyph: 'Ϝ', color: '#ff7a44', arcana: 'ember',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [], // V1227_DRAKES_WALK
    hp: 42, momMax: 5, spellPow: 6, cost: 24, tier: 3, gait: 'surge', home: 'fire',
    portrait: 'assets/mount-wardrake.webp',
    blurb: 'A drake broken to the saddle. Every cast comes out as fire.' },
  { id: 'warelephant', name: 'Bastion War-Elephant', glyph: 'Ϣ', color: '#c9b79a', arcana: 'verdure',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 60, momMax: 4, spellPow: 3, cost: 23, tier: 3, gait: 'grind', home: 'verdant',
    portrait: 'assets/mount-warelephant.webp',
    blurb: 'A moving fortress. Tramples everything it does not simply ignore.' },
  { id: 'salamander', name: 'Magma Salamander', glyph: 'Ϡ', color: '#ff9a3c', arcana: 'ember',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 40, momMax: 5, spellPow: 5, cost: 22, tier: 3, gait: 'even', home: 'fire',
    sigil: 1,
    blurb: 'Swims the magma sea. Leaves a burning wake behind the charge.' },
  { id: 'naga', name: 'Gloamtide Naga', glyph: 'ϑ', color: '#7fd0c4', arcana: 'rime',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 34, momMax: 6, spellPow: 5, cost: 22, tier: 3, gait: 'even', home: 'caverns',
    sigil: 2,
    blurb: 'Coils rather than turns. Casts twice as cold from a standing start.' },
  { id: 'aurochs', name: 'Ironhide Aurochs', glyph: 'Ϥ', color: '#a08a63', arcana: 'verdure',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 56, momMax: 4, spellPow: 2, cost: 18, tier: 3, gait: 'grind', home: 'material',
    sigil: 3,
    blurb: 'Bred for the plough, kept for the charge. Refuses to be stopped.' },

  // ---- TIER 4 — the prized, the impossible, the ruinously expensive -------
  { id: 'roc', name: 'Tempest Roc', glyph: 'Ϧ', color: '#cfe0ff', arcana: 'aether',
    flight: true, hover: false, wings: 'feathered', altitude: 3.0, stoop: 1.35, moatImmune: true, flyTags: ['winged', 'storm'],
    hp: 44, momMax: 8, spellPow: 5, cost: 30, tier: 4, gait: 'surge', home: 'nodes',
    sigil: 4,
    blurb: 'Wings that make their own weather. The sky gets out of the way.' },
  { id: 'colossus', name: 'Brass Colossus', glyph: 'Ϥ', color: '#e8c268', arcana: 'aether',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 70, momMax: 3, spellPow: 4, cost: 32, tier: 4, gait: 'grind', home: 'bureau',
    sigil: 5,
    blurb: 'Requisitioned, in triplicate, from the Bureau itself. It never tires.' },
  { id: 'djinn', name: 'Cinder Djinn', glyph: 'Ϥ', color: '#ffb347', arcana: 'ember',
    flight: true, hover: true, wings: 'levitate', altitude: 1.6, stoop: 1.18, moatImmune: true, flyTags: ['hover', 'spirit'],
    hp: 32, momMax: 7, spellPow: 7, cost: 34, tier: 4, gait: 'burst', home: 'fire',
    sigil: 6,
    blurb: 'Not ridden so much as negotiated with. Strongest spellwork in the Planes.' },
  { id: 'behemoth', name: 'Void Behemoth', glyph: 'Ѭ', color: '#b58fff', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 64, momMax: 5, spellPow: 6, cost: 38, tier: 4, gait: 'surge', home: 'seal',
    sigil: 7,
    blurb: 'It was already at the bottom when the Seal was set. It remembers.' },

  // ═══════════════════════════════════════════════════════════════════════
  // THE REGISTER'S SECOND HALF — twenty-four mounts you must EARN.
  //
  // These are not for sale. They are ENTERED AGAINST YOUR NAME in the Ostlers'
  // Register (src/register.js) once you have done the specific thing the Guild
  // requires, and they persist between journeys. A first-timer is offered six
  // horses; a rider with a long entry is offered forty-eight.
  //
  // ── Flavour lineage ──────────────────────────────────────────────────────
  // Non-infringing homage to the whole TSR magazine corpus, and specifically to
  // its three most durable obsessions: the new-monster article that is 40%
  // stat-block and 60% grievance; the merchant-guild economics piece nobody
  // asked for; and the cartoon page, where every joke was ultimately about how
  // ridiculous it is to sit on a monster. Names, characters and text are all
  // this game's own; what is borrowed is the register.
  // ═══════════════════════════════════════════════════════════════════════

  // ---- TIER 5 — CURIOSITIES OF THE REGISTER -----------------------------
  // The new-monster-article tier. Each one is a footnote somebody fought for.
  { id: 'tuftbeak', name: 'Tuftbeak Bruin', glyph: 'Ϣ', color: '#b9915e', arcana: 'verdure',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 50, momMax: 5, spellPow: 4, cost: 0, tier: 5, gait: 'grind', home: 'verdant',
    unlock: { kind: 'masteries', n: 2 },
    blurb: 'Bear before, bird behind, furious throughout. Nobody will say who bred it.' },
  { id: 'rustmuzzle', name: 'Rust-Muzzle Mule', glyph: 'ϻ', color: '#a8763f', arcana: 'aether',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 42, momMax: 5, spellPow: 3, cost: 0, tier: 5, gait: 'even', home: 'caverns',
    unlock: { kind: 'secrets', n: 12 },
    blurb: 'Eats barding. Eats lances. Ate the requisition form for itself.' },
  { id: 'yondercat', name: 'Yonder-Cat', glyph: 'ϑ', color: '#9b7fbe', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 30, momMax: 7, spellPow: 5, cost: 0, tier: 5, gait: 'burst', home: 'shadow',
    unlock: { kind: 'variety', n: 8 },
    blurb: 'Is never quite where it is. Neither, while riding it, are you.' },
  { id: 'quivering', name: 'The Quivering Mount', glyph: 'ϴ', color: '#a8e05f', arcana: 'verdure',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 66, momMax: 3, spellPow: 4, cost: 0, tier: 5, gait: 'grind', home: 'caverns',
    unlock: { kind: 'journeys', n: 5 },
    blurb: 'Saddled under protest. Absorbs the first blow, and the saddle, and time.' },
  { id: 'delveshark', name: 'Delve-Shark', glyph: 'ϧ', color: '#8a7a5e', arcana: 'verdure',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 48, momMax: 6, spellPow: 4, cost: 0, tier: 5, gait: 'surge', home: 'caverns',
    unlock: { kind: 'deepest', n: 7 },
    blurb: 'Swims the ground. Surfaces beneath things. Surfaced beneath its own stable.' },
  { id: 'cockatricecob', name: 'Cockatrice Cob', glyph: 'ϗ', color: '#c9a86a', arcana: 'ember',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 34, momMax: 6, spellPow: 6, cost: 0, tier: 5, gait: 'even', home: 'fire',
    unlock: { kind: 'wardens', n: 2 },
    blurb: 'A fine ride. Do not dismount barefoot. The Guild is very firm about this.' },

  // ---- TIER 6 — THE CAVALIER'S OWN --------------------------------------
  // The tier that takes the old Cavalier strictures literally. Every one of
  // these has opinions about how you ought to be conducting yourself.
  { id: 'destrier', name: 'Destrier Of The Code', glyph: 'Ϛ', color: '#ffd76a', arcana: 'aether',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 52, momMax: 6, spellPow: 5, cost: 0, tier: 6, gait: 'surge', home: 'material',
    unlock: { kind: 'stanchions', n: 5 },
    blurb: 'Will not retreat. Will not be turned. Has never once been asked.' },
  { id: 'regnant', name: 'Barded Nightmare Regnant', glyph: 'Ϟ', color: '#ff7a44', arcana: 'ember',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 44, momMax: 7, spellPow: 8, cost: 0, tier: 6, gait: 'burst', home: 'fire',
    unlock: { kind: 'masteries', n: 6 },
    blurb: 'Crowned, barded, and entirely on fire. The barding is decorative.' },
  { id: 'sable', name: 'Sable Hippogriff Sergeant', glyph: 'Ϭ', color: '#cfd6de', arcana: 'aether',
    flight: true, hover: false, wings: 'feathered', altitude: 2.4, stoop: 1.3, moatImmune: true, flyTags: ['winged', 'talon'],
    hp: 48, momMax: 7, spellPow: 6, cost: 0, tier: 6, gait: 'even', home: 'nodes',
    unlock: { kind: 'wardens', n: 4 },
    blurb: 'Holds rank over the rider, technically, and has read the regulation.' },
  { id: 'palfrey', name: 'The Lance-Bearer\u2019s Palfrey', glyph: 'ϙ', color: '#e6e9ee', arcana: 'verdure',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 40, momMax: 8, spellPow: 5, cost: 0, tier: 6, gait: 'burst', home: 'material',
    unlock: { kind: 'speed', n: 8 },
    blurb: 'Insists on the formal passes. Will refuse a charge it considers unsporting.' },
  { id: 'tourney', name: 'Griffon Of The Tourney', glyph: 'ϒ', color: '#e0c07a', arcana: 'aether',
    flight: true, hover: false, wings: 'feathered', altitude: 2.5, stoop: 1.32, moatImmune: true, flyTags: ['winged', 'stoop'],
    hp: 46, momMax: 7, spellPow: 6, cost: 0, tier: 6, gait: 'surge', home: 'nodes',
    unlock: { kind: 'variety', n: 14 },
    blurb: 'Retired champion. Still expects a herald, and waits for one.' },
  { id: 'emeritus', name: 'Warhorse Emeritus', glyph: 'Ϩ', color: '#c9b79a', arcana: 'verdure',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 70, momMax: 5, spellPow: 5, cost: 0, tier: 6, gait: 'grind', home: 'material',
    unlock: { kind: 'journeys', n: 12 },
    blurb: 'Extremely old. Extremely good. Completely deaf, which helps enormously.' },

  // ---- TIER 7 — MERCHANT GUILD CONTRABAND -------------------------------
  // The economics-article tier. None of these are, strictly, yours.
  { id: 'caravan', name: 'Caravan Behemoth', glyph: 'Ϣ', color: '#b8a06a', arcana: 'verdure',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 82, momMax: 4, spellPow: 5, cost: 0, tier: 7, gait: 'grind', home: 'bureau',
    unlock: { kind: 'spent', n: 120 },
    blurb: 'Carries the goods, the guard, the ledger, and a grudge about the ledger.' },
  { id: 'tariff', name: 'Tariff Drake', glyph: 'Ϝ', color: '#ffb347', arcana: 'ember',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [], // V1227_DRAKES_WALK
    hp: 50, momMax: 6, spellPow: 8, cost: 0, tier: 7, gait: 'even', home: 'bureau',
    unlock: { kind: 'spent', n: 200 },
    blurb: 'Levies a duty on every plane crossed. Pays it to itself. Audited once.' },
  { id: 'bondedroc', name: 'Bonded Roc', glyph: 'Ϧ', color: '#dfe8ff', arcana: 'aether',
    flight: true, hover: false, wings: 'feathered', altitude: 2.8, stoop: 1.35, moatImmune: true, flyTags: ['winged', 'storm'],
    hp: 54, momMax: 9, spellPow: 6, cost: 0, tier: 7, gait: 'surge', home: 'nodes',
    unlock: { kind: 'deepest', n: 14 },
    blurb: 'Held in escrow against a debt nine centuries old. Flies anyway.' },
  { id: 'consignment', name: 'The Consignment Wyrm', glyph: 'ϥ', color: '#b58fff', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [], // V1227_DRAKES_WALK
    hp: 60, momMax: 6, spellPow: 8, cost: 0, tier: 7, gait: 'surge', home: 'shadow',
    unlock: { kind: 'wardens', n: 7 },
    blurb: 'Sale or return. It is aware of the terms and is running out the clock.' },
  { id: 'kelpie', name: 'Free-Port Kelpie', glyph: 'ϟ', color: '#7fd0c4', arcana: 'rime',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 44, momMax: 8, spellPow: 7, cost: 0, tier: 7, gait: 'burst', home: 'frost',
    unlock: { kind: 'secrets', n: 40 },
    blurb: 'Declares nothing. Carries a great deal. Has never been searched twice.' },
  { id: 'marque', name: 'Letter-Of-Marque Manticore', glyph: 'Ϡ', color: '#ff9a3c', arcana: 'ember',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [], // V1227_DRAKES_WALK
    hp: 56, momMax: 7, spellPow: 8, cost: 0, tier: 7, gait: 'even', home: 'fire',
    unlock: { kind: 'deepest', n: 18 },
    blurb: 'Licensed piracy, on four legs, with a tail that is also licensed.' },

  // ---- TIER 8 — THE SEALED STABLE ---------------------------------------
  // Nobody rides these until the Seal has been struck at least once.
  { id: 'ninthrider', name: 'The Ninth Rider\u2019s Mount', glyph: 'Ѭ', color: '#ff7ad9', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 66, momMax: 8, spellPow: 9, cost: 0, tier: 8, gait: 'surge', home: 'seal',
    unlock: { kind: 'seal' },
    blurb: 'It has been standing at the bottom, saddled, since before you were an idea.' },
  { id: 'slade', name: 'Slade Colossus', glyph: 'Ϥ', color: '#9aa4b0', arcana: 'aether',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 110, momMax: 4, spellPow: 7, cost: 0, tier: 8, gait: 'grind', home: 'under',
    unlock: { kind: 'seal' },
    blurb: 'Cut from the stuff the multiverse is floored with. Nothing has ever moved it.' },
  { id: 'unmaking', name: 'The Unmaking Steed', glyph: '⌁', color: '#ff5fb0', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 58, momMax: 9, spellPow: 10, cost: 0, tier: 8, gait: 'burst', home: 'under',
    unlock: { kind: 'stanchions', n: 20 },
    blurb: 'Leaves less behind it than was there. Including, slowly, itself.' },
  { id: 'aurelsown', name: 'Aurel\u2019s Own', glyph: '☉', color: '#ffe08a', arcana: 'aether',
    flight: true, hover: false, wings: 'feathered', altitude: 2.6, stoop: 1.28, moatImmune: true, flyTags: ['winged', 'sky'],
    hp: 62, momMax: 8, spellPow: 9, cost: 0, tier: 8, gait: 'even', home: 'nodes',
    unlock: { kind: 'masteries', n: 16 },
    portrait: 'assets/gen/aura-mount-aether-pegasus.png',
    blurb: 'The elder moon keeps one horse. It is out on loan, and the moon is patient.' },
  { id: 'veshsown', name: 'Vesh\u2019s Own', glyph: '☾', color: '#cfe0ff', arcana: 'rime',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 50, momMax: 10, spellPow: 8, cost: 0, tier: 8, gait: 'burst', home: 'void',
    unlock: { kind: 'masteries', n: 20 },
    blurb: 'The swift moon keeps one too, and is markedly less patient about it.' },
  { id: 'firstridden', name: 'The Thing That Was Ridden First', glyph: '⛧', color: '#e05fb0', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 90, momMax: 9, spellPow: 12, cost: 0, tier: 8, gait: 'surge', home: 'under',
    unlock: { kind: 'variety', n: 36 },
    blurb: 'Before there were saddles, somebody got on. This is what they got on.' },
  // ═══════════════════════════════════════════════════════════════════════
  // THE OUTER STABLES — forty-eight more, all earned.
  //
  // Everything past the home Nine keeps mounts too, and keeps them better
  // funded. These are entered against your name for deeper work: riding the
  // Outer, felling its wardens, and eventually going under the nail.
  // ═══════════════════════════════════════════════════════════════════════

  // ---- TIER 9 — GILDED STOCK (the metropolitan stables) ------------------
  { id: 'gildedgrey', name: 'Gilded Grey', glyph: 'ϙ', color: '#ffe08a', arcana: 'aether',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 46, momMax: 7, spellPow: 6, cost: 0, tier: 9, gait: 'even', home: 'gilded',
    unlock: { kind: 'deepest', n: 10 },
    blurb: 'Beautifully turned out. Has never once been ridden past the paving.' },
  { id: 'exchangebay', name: 'Exchange Bay', glyph: 'Ϙ', color: '#d4b04a', arcana: 'aether',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 44, momMax: 8, spellPow: 6, cost: 0, tier: 9, gait: 'burst', home: 'gilded',
    unlock: { kind: 'spent', n: 300 },
    blurb: 'Bought, sold, bought back, and now nominally yours pending settlement.' },
  { id: 'vaulthorse', name: 'Vault Horse', glyph: 'Ϩ', color: '#c2a03a', arcana: 'aether',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 64, momMax: 5, spellPow: 6, cost: 0, tier: 9, gait: 'grind', home: 'gilded',
    unlock: { kind: 'wardens', n: 9 },
    blurb: 'Kept below ground with the deeds. Has the temperament you would expect.' },
  { id: 'escrowdrake', name: 'Escrow Drake', glyph: 'Ϝ', color: '#ffd76a', arcana: 'ember',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [], // V1227_DRAKES_WALK
    hp: 52, momMax: 7, spellPow: 9, cost: 0, tier: 9, gait: 'surge', home: 'gilded',
    unlock: { kind: 'spent', n: 420 },
    blurb: 'Released on completion. Completion has been pending for two centuries.' },
  { id: 'auditsteed', name: 'Audit Steed', glyph: 'ϡ', color: '#e8c268', arcana: 'aether',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 48, momMax: 6, spellPow: 8, cost: 0, tier: 9, gait: 'even', home: 'gilded',
    unlock: { kind: 'journeys', n: 20 },
    blurb: 'Counts everything you kill and reports the total to somebody.' },
  { id: 'writwyrm', name: 'Writ Wyrm', glyph: 'ϥ', color: '#ffe9a3', arcana: 'aether',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [], // V1227_DRAKES_WALK
    hp: 54, momMax: 7, spellPow: 8, cost: 0, tier: 9, gait: 'surge', home: 'gilded',
    unlock: { kind: 'stanchions', n: 12 },
    blurb: 'Long, official, and technically a document.' },

  // ---- TIER 10 — SALT STOCK ---------------------------------------------
  { id: 'shallowscob', name: 'Shallows Cob', glyph: 'ϧ', color: '#7fd0c4', arcana: 'rime',
    flight: false, hover: true, wings: null, altitude: 0.4, stoop: 1.0, moatImmune: true, flyTags: ['skim', 'water'],
    hp: 50, momMax: 7, spellPow: 6, cost: 0, tier: 10, gait: 'even', home: 'salt',
    unlock: { kind: 'deepest', n: 13 },
    blurb: 'Walks on water in the literal, unimpressive, entirely practical sense.' },
  { id: 'drownedgrey', name: 'Drowned Grey', glyph: 'ϑ', color: '#5fb8cc', arcana: 'rime',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 56, momMax: 6, spellPow: 7, cost: 0, tier: 10, gait: 'grind', home: 'salt',
    unlock: { kind: 'secrets', n: 70 },
    blurb: 'Went down with the roads. Came back up with opinions about roads.' },
  { id: 'trenchhorse', name: 'Trench Horse', glyph: 'Ϯ', color: '#4f8390', arcana: 'rime',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 72, momMax: 5, spellPow: 7, cost: 0, tier: 10, gait: 'grind', home: 'salt',
    unlock: { kind: 'wardens', n: 12 },
    portrait: 'assets/gen/aura-mount-rime-destrier.png',
    blurb: 'Built for pressure. Everything above the trench feels weightless to it.' },
  { id: 'saltkelpie', name: 'Salt Kelpie', glyph: 'ϟ', color: '#8fd8e6', arcana: 'rime',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 46, momMax: 9, spellPow: 8, cost: 0, tier: 10, gait: 'burst', home: 'salt',
    unlock: { kind: 'variety', n: 44 },
    blurb: 'Faster in water than out of it, and there is more water than you think.' },
  { id: 'tidebull', name: 'Tide Bull', glyph: 'Ϣ', color: '#3f6f80', arcana: 'rime',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 78, momMax: 5, spellPow: 6, cost: 0, tier: 10, gait: 'grind', home: 'salt',
    unlock: { kind: 'journeys', n: 26 },
    blurb: 'Comes in twice a day whether or not you were expecting it.' },
  { id: 'brinenaga', name: 'Brine Naga', glyph: 'ϫ', color: '#7fd0c4', arcana: 'rime',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 52, momMax: 8, spellPow: 9, cost: 0, tier: 10, gait: 'surge', home: 'salt',
    unlock: { kind: 'masteries', n: 22 },
    blurb: 'Coils rather than turns, and has a great deal of coil to work with.' },

  // ---- TIER 11 — COG STOCK (things somebody built) -----------------------
  { id: 'yardengine', name: 'Yard Engine', glyph: 'Ϥ', color: '#d9a441', arcana: 'ember',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 68, momMax: 6, spellPow: 7, cost: 0, tier: 11, gait: 'grind', home: 'cog',
    unlock: { kind: 'deepest', n: 16 },
    blurb: 'Runs on schedule. Will not be hurried. Cannot, in fairness, be stopped.' },
  { id: 'pistoncourser', name: 'Piston Courser', glyph: 'Ϟ', color: '#ff9a3c', arcana: 'ember',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 48, momMax: 9, spellPow: 7, cost: 0, tier: 11, gait: 'burst', home: 'cog',
    unlock: { kind: 'speed', n: 10 },
    portrait: 'assets/gen/aura-mount-ember-courser.png',
    blurb: 'Two strokes and it is at full speed. Three and it is somewhere else.' },
  { id: 'governorsteed', name: 'Governor\u2019s Steed', glyph: 'Ϡ', color: '#ff7a2c', arcana: 'ember',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 58, momMax: 8, spellPow: 10, cost: 0, tier: 11, gait: 'surge', home: 'cog',
    unlock: { kind: 'wardens', n: 15 },
    blurb: 'Decides how fast the rest of the field is allowed to be.' },
  { id: 'brassdray', name: 'Brass Dray', glyph: 'Ϣ', color: '#96794a', arcana: 'aether',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 88, momMax: 4, spellPow: 6, cost: 0, tier: 11, gait: 'grind', home: 'cog',
    unlock: { kind: 'spent', n: 600 },
    blurb: 'A cart-horse of the mechanism. Hauls, and hauling is underrated.' },
  { id: 'clockdrake', name: 'Clockwork Drake', glyph: 'Ϝ', color: '#ffb347', arcana: 'ember',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [], // V1227_DRAKES_WALK
    hp: 54, momMax: 8, spellPow: 10, cost: 0, tier: 11, gait: 'even', home: 'cog',
    unlock: { kind: 'stanchions', n: 18 },
    blurb: 'Breathes fire precisely on the quarter-hour, and only then.' },
  { id: 'flywheelmare', name: 'Flywheel Mare', glyph: 'ϯ', color: '#d9a441', arcana: 'ember',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 56, momMax: 7, spellPow: 8, cost: 0, tier: 11, gait: 'surge', home: 'cog',
    unlock: { kind: 'masteries', n: 26 },
    blurb: 'Stores everything you put into her and gives it back at the worst moment.' },

  // ---- TIER 12 — KILN STOCK (fired, and still standing) ------------------
  { id: 'ashmare', name: 'Ash Mare', glyph: 'ϴ', color: '#cbb6bc', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 54, momMax: 7, spellPow: 8, cost: 0, tier: 12, gait: 'even', home: 'kiln',
    unlock: { kind: 'deepest', n: 19 },
    portrait: 'assets/gen/aura-mount-umbra-shade.png',
    blurb: 'Fired once, cooled badly, and improved by the experience.' },
  { id: 'kilnhound', name: 'Kiln Hound', glyph: 'ϩ', color: '#e08a9c', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 50, momMax: 9, spellPow: 8, cost: 0, tier: 12, gait: 'burst', home: 'kiln',
    unlock: { kind: 'secrets', n: 100 },
    blurb: 'Runs hot. Runs at anything. Has never been told what it is for.' },
  { id: 'slagbeast', name: 'Slag Beast', glyph: 'Ϫ', color: '#b98fc4', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 92, momMax: 5, spellPow: 8, cost: 0, tier: 12, gait: 'grind', home: 'kiln',
    unlock: { kind: 'wardens', n: 18 },
    blurb: 'Accreted from what was left of a dozen worlds. Still accreting.' },
  { id: 'firedwyrm', name: 'Fired Wyrm', glyph: 'ϥ', color: '#e08a9c', arcana: 'ember',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [], // V1227_DRAKES_WALK
    hp: 62, momMax: 8, spellPow: 11, cost: 0, tier: 12, gait: 'surge', home: 'kiln',
    unlock: { kind: 'journeys', n: 34 },
    blurb: 'Glazed. Ring it and it holds the note for an uncomfortable length of time.' },
  { id: 'mournsteed', name: 'Mourner\u2019s Steed', glyph: 'ϣ', color: '#cbb6bc', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 56, momMax: 7, spellPow: 10, cost: 0, tier: 12, gait: 'even', home: 'kiln',
    unlock: { kind: 'stanchions', n: 22 },
    blurb: 'Carries what is left of a plane, at a walk, indefinitely.' },
  { id: 'clinkercolt', name: 'Clinker Colt', glyph: 'ϧ', color: '#8a4a5a', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 48, momMax: 9, spellPow: 9, cost: 0, tier: 12, gait: 'burst', home: 'kiln',
    unlock: { kind: 'variety', n: 56 },
    blurb: 'Young, sharp-edged, and made of the bits that would not melt.' },

  // ---- TIER 13 — VOID STOCK (the between) --------------------------------
  { id: 'hushmare', name: 'Hush Mare', glyph: 'ϑ', color: '#a8b8ff', arcana: 'aether',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 50, momMax: 9, spellPow: 10, cost: 0, tier: 13, gait: 'burst', home: 'void',
    unlock: { kind: 'deepest', n: 22 },
    blurb: 'Makes no sound at all. Neither, while you are on it, do you.' },
  { id: 'chordhorse', name: 'Chord Horse', glyph: 'Ϩ', color: '#c9d8ff', arcana: 'aether',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 56, momMax: 8, spellPow: 11, cost: 0, tier: 13, gait: 'surge', home: 'void',
    unlock: { kind: 'masteries', n: 30 },
    blurb: 'Sounds one note continuously. It is the note the Void is built on.' },
  { id: 'betweenbeast', name: 'Between-Beast', glyph: '∅', color: '#8fa8ff', arcana: 'aether',
    flight: true, hover: true, wings: 'levitate', altitude: 1.2, stoop: 1.12, moatImmune: true, flyTags: ['hover', 'void'],
    hp: 60, momMax: 8, spellPow: 11, cost: 0, tier: 13, gait: 'even', home: 'void',
    unlock: { kind: 'wardens', n: 21 },
    blurb: 'Occupies the space between two places. Both places dispute this.' },
  { id: 'restsable', name: 'The Rest', glyph: 'ϵ', color: '#4a5a8a', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 66, momMax: 7, spellPow: 10, cost: 0, tier: 13, gait: 'grind', home: 'void',
    unlock: { kind: 'stanchions', n: 26 },
    blurb: 'A silence with legs. Written into the score deliberately.' },
  { id: 'nullroc', name: 'Null Roc', glyph: 'Ϧ', color: '#c9d8ff', arcana: 'aether',
    flight: true, hover: false, wings: 'feathered', altitude: 2.8, stoop: 1.35, moatImmune: true, flyTags: ['winged', 'void'],
    hp: 58, momMax: 10, spellPow: 10, cost: 0, tier: 13, gait: 'surge', home: 'void',
    unlock: { kind: 'speed', n: 11 },
    blurb: 'Wings that displace nothing, because there is nothing to displace.' },
  { id: 'chordling_m', name: 'Standing Wave', glyph: '‖', color: '#a8b8ff', arcana: 'aether',
    flight: true, hover: true, wings: 'levitate', altitude: 1.2, stoop: 1.12, moatImmune: true, flyTags: ['hover', 'void'],
    hp: 52, momMax: 9, spellPow: 12, cost: 0, tier: 13, gait: 'burst', home: 'void',
    unlock: { kind: 'journeys', n: 44 },
    blurb: 'Not travelling so much as already everywhere along its own length.' },

  // ---- TIER 14 — UNDER STOCK (below the nail) ----------------------------
  { id: 'chainhorse', name: 'Chain Horse', glyph: '⛓', color: '#ff8fe0', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 78, momMax: 7, spellPow: 11, cost: 0, tier: 14, gait: 'grind', home: 'under',
    unlock: { kind: 'deepest', n: 25 },
    blurb: 'One of the chains, in the shape of a horse, still doing its job.' },
  { id: 'nailmare', name: 'Nail-Head Mare', glyph: '⛧', color: '#ff5fb0', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 70, momMax: 9, spellPow: 12, cost: 0, tier: 14, gait: 'surge', home: 'under',
    unlock: { kind: 'wardens', n: 24 },
    blurb: 'Stood under the head of the nail for nine centuries, taking the weight.' },
  { id: 'undermost_m', name: 'The Undermost Thing', glyph: 'Ѭ', color: '#e05fb0', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 100, momMax: 7, spellPow: 13, cost: 0, tier: 14, gait: 'surge', home: 'under',
    unlock: { kind: 'stanchions', n: 30 },
    blurb: 'The bottom of everything, saddled. It does not object, which is worse.' },
  { id: 'gallowsgrey', name: 'Gallows Grey', glyph: 'ϙ', color: '#9a3f70', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 64, momMax: 9, spellPow: 12, cost: 0, tier: 14, gait: 'burst', home: 'under',
    unlock: { kind: 'variety', n: 70 },
    blurb: 'Carried nine riders down. Has carried none of them back.' },
  { id: 'lastlink', name: 'The Last Link', glyph: 'ϯ', color: '#ff8fe0', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 86, momMax: 6, spellPow: 12, cost: 0, tier: 14, gait: 'grind', home: 'under',
    unlock: { kind: 'masteries', n: 34 },
    blurb: 'When this one goes, the rest of the chain is a formality.' },
  { id: 'firstsaddle', name: 'The First Saddle', glyph: 'Ϛ', color: '#ffd76a', arcana: 'aether',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 74, momMax: 10, spellPow: 13, cost: 0, tier: 14, gait: 'even', home: 'under',
    unlock: { kind: 'seal' },
    blurb: 'Not a mount. The saddle. It has outlived every animal it was put on.' },

  // ---- TIER 15 — THE NINE'S OWN (local pride, vindicated) ----------------
  // The best mounts in the game are provincial stock. That is the whole point.
  { id: 'steppeking', name: 'Steppe-King', glyph: 'Ϙ', color: '#e8d9a3', arcana: 'verdure',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 72, momMax: 9, spellPow: 11, cost: 0, tier: 15, gait: 'even', home: 'material',
    unlock: { kind: 'variety', n: 60 },
    blurb: 'A plains horse. Just a plains horse. The best one there has ever been.' },
  { id: 'ninefoldgrey', name: 'The Ninefold Grey', glyph: 'ϙ', color: '#ffffff', arcana: 'verdure',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 80, momMax: 10, spellPow: 12, cost: 0, tier: 15, gait: 'even', home: 'material',
    unlock: { kind: 'masteries', n: 40 },
    blurb: 'Bred in the Nine, for the Nine, out of nine generations of stubbornness.' },
  { id: 'localpride', name: 'Local Pride', glyph: 'Ϣ', color: '#8fd694', arcana: 'verdure',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 76, momMax: 9, spellPow: 11, cost: 0, tier: 15, gait: 'grind', home: 'verdant',
    unlock: { kind: 'journeys', n: 60 },
    blurb: 'Named by a committee of nine, unanimously, after four days.' },
  { id: 'homeward', name: 'Homeward', glyph: 'Ϩ', color: '#bfe9ff', arcana: 'rime',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 70, momMax: 10, spellPow: 12, cost: 0, tier: 15, gait: 'burst', home: 'frost',
    unlock: { kind: 'stanchions', n: 34 },
    blurb: 'Knows the way back to the Nine from anywhere. Has demonstrated this.' },
  { id: 'ostlerspride', name: 'The Ostler\u2019s Pride', glyph: 'Ϭ', color: '#e8c268', arcana: 'aether',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 78, momMax: 10, spellPow: 13, cost: 0, tier: 15, gait: 'surge', home: 'bureau',
    unlock: { kind: 'wardens', n: 30 },
    blurb: 'The one the Guild keeps back, and denies keeping back.' },
  { id: 'ninthhorse', name: 'The Ninth Horse', glyph: '☉', color: '#ff7ad9', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 96, momMax: 11, spellPow: 15, cost: 0, tier: 15, gait: 'surge', home: 'seal',
    unlock: { kind: 'seal' },
    blurb: 'There were nine. Eight are accounted for. This is the other one.' },
  // ---- TIER 16 - THE UNRIDDEN -------------------------------------------
  // Six the Register lists but that nobody living has been on.
  { id: 'unridden', name: 'The Unridden', glyph: 'Ѫ', color: '#ffffff', arcana: 'aether',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 88, momMax: 11, spellPow: 14, cost: 0, tier: 16, gait: 'burst', home: 'void',
    unlock: { kind: 'masteries', n: 44 },
    blurb: 'Listed. Described. Measured. Never once sat upon.' },
  { id: 'firstmare', name: 'The First Mare', glyph: 'Ϙ', color: '#e8d9a3', arcana: 'verdure',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 84, momMax: 10, spellPow: 13, cost: 0, tier: 16, gait: 'even', home: 'material',
    unlock: { kind: 'variety', n: 80 },
    portrait: 'assets/gen/aura-mount-verdure-stag.png',
    blurb: 'Before there were nine planes there was a field, and she was in it.' },
  { id: 'lastcavalier', name: 'The Last Cavalier\u2019s Mount', glyph: 'Ϭ', color: '#ffd76a', arcana: 'aether',
    flight: true, hover: false, wings: 'feathered', altitude: 2.6, stoop: 1.28, moatImmune: true, flyTags: ['winged', 'sky'],
    hp: 90, momMax: 10, spellPow: 14, cost: 0, tier: 16, gait: 'surge', home: 'bureau',
    unlock: { kind: 'wardens', n: 36 },
    portrait: 'assets/gen/aura-mount-aether-pegasus.png',
    blurb: 'Still saddled. Still waiting at the rail. Nobody has told it.' },
  { id: 'thingbeneath', name: 'The Thing Beneath The Undermost', glyph: '⛧', color: '#e05fb0', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 120, momMax: 9, spellPow: 16, cost: 0, tier: 16, gait: 'surge', home: 'under',
    unlock: { kind: 'stanchions', n: 40 },
    blurb: 'There is a floor below the floor of the multiverse. This was on it.' },
  { id: 'ninthstanchion', name: 'The Ninth Stanchion Itself', glyph: 'Ω', color: '#ff7ad9', arcana: 'umbra',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 110, momMax: 8, spellPow: 16, cost: 0, tier: 16, gait: 'grind', home: 'seal',
    unlock: { kind: 'seal' },
    blurb: 'You pulled it out of the multiverse. It seems only fair to ride it.' },
  { id: 'thelongway', name: 'The Long Way Home', glyph: '☾', color: '#bfe9ff', arcana: 'rime',
    flight: false, hover: false, wings: null, altitude: 0, stoop: 1.0, moatImmune: false, flyTags: [],
    hp: 92, momMax: 12, spellPow: 14, cost: 0, tier: 16, gait: 'burst', home: 'material',
    unlock: { kind: 'journeys', n: 90 },
    blurb: 'Fifty-four planes out and fifty-four back. It knows the road.' }, // V1181_FARTHER_SAY
];

// Resolve each gated mount's `unlock` spec into a live condition object with a
// `test`, a `text` and a `progress` — so the Register page can show exactly how
// far off you are rather than being coy about it.
for (const m of MOUNTS) {
  if (!m.unlock || typeof m.unlock.kind !== 'string') continue;
  const make = UNLOCK_CONDITIONS[m.unlock.kind];
  m.unlock = make ? make(m.unlock.n) : null;
}

// Fast lookup, used constantly by the trainer / codex / achievement layers.
export const MOUNT_BY_ID = Object.fromEntries(MOUNTS.map((m) => [m.id, m]));

/**
 * Aura mount plates, by arcana × gait. v5.77.
 * A saddle with its own `portrait` still wins. These cover the rest of
 * that family so splash and play stop drawing a C-sigil / gen card for
 * every unpainted verdure-even, ember-burst, rime-grind, umbra-even,
 * aether-even/burst/surge. Aether grind (colossus, dray) keeps the gen card:
 * the plate is a star-horse, not a brass engine.
 */
export const AURA_MOUNT = {
  'verdure:even': 'assets/gen/aura-mount-verdure-stag.png',
  'ember:burst':  'assets/gen/aura-mount-ember-courser.png',
  'ember:even':   'assets/gen/aura-mount-ember-courser.png',
  'rime:grind':   'assets/gen/aura-mount-rime-destrier.png',
  'umbra:even':   'assets/gen/aura-mount-umbra-shade.png',
  'aether:even':  'assets/gen/aura-mount-aether-pegasus.png',
  'aether:burst': 'assets/gen/aura-mount-aether-pegasus.png',
  'aether:surge': 'assets/gen/aura-mount-aether-pegasus.png',
};

/** The cavalier's HUD plate for this saddle: arcana × gait. */
export function mountSubtypeOf(m) {
  if (!m) return null;
  return AURA_MOUNT[`${m.arcana || ''}:${m.gait || ''}`] || null;
}

/** The mounts anyone can be offered, with no Register entry required. */
export const BASE_MOUNTS = MOUNTS.filter((m) => !m.unlock);
/** The mounts that must be earned. */
export const UNLOCKABLE_MOUNTS = MOUNTS.filter((m) => m.unlock);

// ---------------------------------------------------------------------------
// GAIT CURVES — how much momentum a consistent stride adds, given current
// momentum. Single source of truth (mirrored in the C kernel + UE5).
// ---------------------------------------------------------------------------
export function gaitGain(gait, mom) {
  switch (gait) {
    case 'burst': return mom === 0 ? 2 : 1;
    case 'surge': return mom >= 2 ? 2 : 1;
    case 'grind': return 1;
    default:      return 1;   // 'even'
  }
}

// How much momentum is LOST on an inconsistent turn. 'grind' mounts are heavy:
// they shed speed reluctantly, which is their whole identity.
export function gaitLoss(gait, mom) {
  if (gait === 'grind') return Math.min(1, mom);
  return mom;   // everyone else loses the lot when they break heading
}

// ---------------------------------------------------------------------------
// ENEMIES — 7 founding archetypes plus 8 new ones for the five new planes.
// `arcana` feeds the triangle; `conductive` chains Chain Bolt.
// ---------------------------------------------------------------------------
export const ENEMIES = {
  goblin:      { name: 'goblin',        glyph: 'g', color: '#8fbf6f', hp: 8,  atk: 3, xp: 4,  essence: 1, arcana: 'verdure' },
  wolf:        { name: 'dire wolf',     glyph: 'w', color: '#b9a58a', hp: 10, atk: 4, xp: 5,  essence: 1, arcana: 'verdure' },
  brigand:     { name: 'brigand',       glyph: 'b', color: '#d98f5a', hp: 14, atk: 5, xp: 7,  essence: 2, arcana: 'verdure' },
  imp:         { name: 'ash imp',       glyph: 'i', color: '#ff9d5c', hp: 9,  atk: 5, xp: 6,  essence: 2, arcana: 'ember' },
  magmahound:  { name: 'magma hound',   glyph: 'h', color: '#ff6a3c', hp: 16, atk: 6, xp: 9,  essence: 3, arcana: 'ember' },
  wraith:      { name: 'wraith',        glyph: 'W', color: '#c39bff', hp: 12, atk: 6, xp: 8,  essence: 3, arcana: 'umbra', conductive: true },
  frostwolf:   { name: 'frost wolf',    glyph: 'f', color: '#bfe9ff', hp: 12, atk: 5, xp: 7,  essence: 2, arcana: 'rime' },
  // ---- v0.75 ----
  cinderling:  { name: 'cinderling',    glyph: 'c', color: '#ffb066', hp: 7,  atk: 4, xp: 5,  essence: 2, arcana: 'ember', swarm: true },
  rimeshade:   { name: 'rime shade',    glyph: 'r', color: '#9fd8ff', hp: 14, atk: 6, xp: 9,  essence: 3, arcana: 'rime',  conductive: true },
  gloamstalker:{ name: 'gloam stalker', glyph: 'S', color: '#a98fc7', hp: 18, atk: 7, xp: 12, essence: 4, arcana: 'umbra' },
  thornbeast:  { name: 'thorn beast',   glyph: 'T', color: '#a8e05f', hp: 20, atk: 6, xp: 11, essence: 3, arcana: 'verdure' },
  stranglevine:{ name: 'strangle-vine', glyph: 'v', color: '#7fa86a', hp: 16, atk: 5, xp: 9,  essence: 3, arcana: 'verdure', rooted: true },
  deepcrawler: { name: 'deep crawler',  glyph: 'd', color: '#9c8f7a', hp: 22, atk: 8, xp: 14, essence: 4, arcana: 'umbra' },
  clerkwraith: { name: 'under-clerk',   glyph: 'k', color: '#e8c268', hp: 15, atk: 5, xp: 10, essence: 5, arcana: 'aether' },
  nodewisp:    { name: 'node wisp',     glyph: 'o', color: '#9fd8ff', hp: 11, atk: 7, xp: 11, essence: 5, arcana: 'aether', conductive: true },
  sealwarden:  { name: 'seal warden',   glyph: 'Ω', color: '#ff7ad9', hp: 30, atk: 10, xp: 22, essence: 8, arcana: 'umbra' },
  // ---- v1.40: sixteen more, mostly for the Outer Eighteen ----------------
  // Wacky codepoints on purpose for the rarer things: the stranger the beast,
  // the stranger the glyph. A player who learns the alphabet learns the ecology.
  tollman:     { name: 'toll-man',      glyph: 'Ŧ', color: '#ffd76a', hp: 20, atk: 7,  xp: 13, essence: 6, arcana: 'aether' },
  auditor:     { name: 'the auditor',   glyph: 'Ƨ', color: '#e8c268', hp: 26, atk: 8,  xp: 16, essence: 9, arcana: 'aether' },
  gildhound:   { name: 'gild-hound',    glyph: 'ɣ', color: '#d4b04a', hp: 22, atk: 9,  xp: 15, essence: 5, arcana: 'aether' },
  brineghast:  { name: 'brine ghast',   glyph: 'ʒ', color: '#7fd0c4', hp: 24, atk: 8,  xp: 15, essence: 5, arcana: 'rime', conductive: true },
  drownedcob:  { name: 'drowned cob',   glyph: 'ɱ', color: '#5fb8cc', hp: 30, atk: 7,  xp: 16, essence: 5, arcana: 'rime' },
  trenchmaw:   { name: 'trench maw',    glyph: 'ʖ', color: '#4f8390', hp: 40, atk: 12, xp: 24, essence: 8, arcana: 'rime' },
  cogwright:   { name: 'cog-wright',    glyph: 'Θ', color: '#d9a441', hp: 28, atk: 9,  xp: 17, essence: 6, arcana: 'ember' },
  pistonhound: { name: 'piston hound',  glyph: 'ξ', color: '#ff9a3c', hp: 26, atk: 11, xp: 18, essence: 6, arcana: 'ember' },
  governorcog: { name: 'governor-cog',  glyph: 'Ѳ', color: '#ff7a2c', hp: 44, atk: 13, xp: 27, essence: 10, arcana: 'ember' },
  kilnwight:   { name: 'kiln wight',    glyph: 'Ѧ', color: '#e08a9c', hp: 30, atk: 10, xp: 19, essence: 7, arcana: 'umbra' },
  slagcrawler: { name: 'slag crawler',  glyph: 'ҫ', color: '#b98fc4', hp: 36, atk: 11, xp: 21, essence: 7, arcana: 'umbra' },
  ashmourner:  { name: 'ash mourner',   glyph: 'ӕ', color: '#cbb6bc', hp: 24, atk: 9,  xp: 17, essence: 6, arcana: 'umbra', conductive: true },
  hushthing:   { name: 'hush-thing',    glyph: 'ҩ', color: '#a8b8ff', hp: 22, atk: 12, xp: 20, essence: 8, arcana: 'aether' },
  chordling:   { name: 'chordling',     glyph: '‖', color: '#c9d8ff', hp: 18, atk: 10, xp: 17, essence: 8, arcana: 'aether', conductive: true, swarm: true },
  betweener:   { name: 'the betweener', glyph: '∅', color: '#8fa8ff', hp: 34, atk: 13, xp: 25, essence: 10, arcana: 'aether' },
  chainwarden: { name: 'chain warden',  glyph: '⛓', color: '#ff8fe0', hp: 48, atk: 15, xp: 32, essence: 12, arcana: 'umbra' },
  // ---- v1.66: the country, not the war. They flee. They do not hold Ω. ----
  hare:        { name: 'hare',          glyph: 'a', color: '#c9b89a', hp: 3,  atk: 0,  xp: 1,  essence: 0, arcana: 'verdure', benign: true, glyphOnly: true },
  hart:        { name: 'hart',          glyph: 'A', color: '#b89a6a', hp: 6,  atk: 0,  xp: 2,  essence: 0, arcana: 'verdure', benign: true, glyphOnly: true },
  dove:        { name: 'dove',          glyph: 'ø', color: '#d8d0c4', hp: 2,  atk: 0,  xp: 1,  essence: 0, arcana: 'aether',  benign: true, glyphOnly: true },
  // ==== v2.22 — THE GREAT EXPANSION ========================================
  // 35 enemies across 27 planes was barely one per plane. These 78 fill the
  // ladder out per arcanum and per region. Design rules are enforced by
  // zig/bestiary.zig at COMPILE TIME (see that file's `comptime` block) and
  // re-checked against this table by zig/verify-bestiary.mjs.

  // ---- VERDURE: the Material Steppe and the Verdant Reach -----------------
  boarhound:   { name: 'boarhound',      glyph: 'd', color: '#a8894f', hp: 12, atk: 5,  xp: 6,  essence: 1, arcana: 'verdure' },
  thornwight:  { name: 'thorn wight',    glyph: 't', color: '#6f9e4a', hp: 15, atk: 5,  xp: 8,  essence: 2, arcana: 'verdure' },
  hedgewarden: { name: 'hedge warden',   glyph: 'h', color: '#8fd694', hp: 20, atk: 6,  xp: 11, essence: 3, arcana: 'verdure' },
  reedstalker: { name: 'reed stalker',   glyph: 'r', color: '#7aa85a', hp: 13, atk: 7,  xp: 9,  essence: 2, arcana: 'verdure' },
  greenmauler: { name: 'green mauler',   glyph: 'M', color: '#5f8f3a', hp: 34, atk: 9,  xp: 20, essence: 5, arcana: 'verdure' },
  seedspitter: { name: 'seed spitter',   glyph: 's', color: '#b8e08a', hp: 9,  atk: 6,  xp: 7,  essence: 2, arcana: 'verdure', ranged: true },
  rootlurker:  { name: 'root lurker',    glyph: 'l', color: '#4f7a3a', hp: 24, atk: 7,  xp: 13, essence: 3, arcana: 'verdure' },
  briarknight: { name: 'briar knight',   glyph: 'K', color: '#8fbf6f', hp: 42, atk: 11, xp: 28, essence: 7, arcana: 'verdure' },
  fenbiter:    { name: 'fen biter',      glyph: 'f', color: '#6a8f5a', hp: 11, atk: 4,  xp: 5,  essence: 1, arcana: 'verdure' },
  gallowsvine: { name: 'gallows vine',   glyph: 'v', color: '#7f9e5a', hp: 28, atk: 8,  xp: 16, essence: 4, arcana: 'verdure' },

  // ---- EMBER: the Ember Wastes and the Cog Yards --------------------------
  cinderling:  { name: 'cinderling',     glyph: 'c', color: '#ff8a3c', hp: 7,  atk: 4,  xp: 4,  essence: 1, arcana: 'ember' },
  slagbrute:   { name: 'slag brute',     glyph: 'B', color: '#c9552a', hp: 30, atk: 9,  xp: 19, essence: 5, arcana: 'ember' },
  emberwasp:   { name: 'ember wasp',     glyph: 'y', color: '#ffb36a', hp: 8,  atk: 6,  xp: 6,  essence: 2, arcana: 'ember', ranged: true },
  forgehound:  { name: 'forge hound',    glyph: 'h', color: '#e07a3c', hp: 18, atk: 7,  xp: 11, essence: 3, arcana: 'ember' },
  cogwright:   { name: 'cogwright',      glyph: 'C', color: '#c9a86a', hp: 26, atk: 8,  xp: 15, essence: 4, arcana: 'ember', conductive: true },
  bellowsfiend:{ name: 'bellows fiend',  glyph: 'F', color: '#ff6a3c', hp: 38, atk: 11, xp: 25, essence: 6, arcana: 'ember' },
  ashcrawler:  { name: 'ash crawler',    glyph: 'a', color: '#a08070', hp: 10, atk: 5,  xp: 6,  essence: 1, arcana: 'ember' },
  pistonknight:{ name: 'piston knight',  glyph: 'P', color: '#d98f5a', hp: 46, atk: 12, xp: 31, essence: 8, arcana: 'ember', conductive: true },
  scoriad:     { name: 'scoriad',        glyph: 'o', color: '#ff9d5c', hp: 22, atk: 7,  xp: 13, essence: 3, arcana: 'ember' },
  flarewisp:   { name: 'flare wisp',     glyph: 'w', color: '#ffd76a', hp: 6,  atk: 7,  xp: 6,  essence: 2, arcana: 'ember', conductive: true },

  // ---- RIME: the Frost Marches and the Salt Shallows ----------------------
  hoarling:    { name: 'hoarling',       glyph: 'h', color: '#cfe8ff', hp: 9,  atk: 4,  xp: 5,  essence: 1, arcana: 'rime' },
  icewright:   { name: 'ice wright',     glyph: 'I', color: '#9fd8ff', hp: 24, atk: 7,  xp: 14, essence: 4, arcana: 'rime' },
  brinehound:  { name: 'brine hound',    glyph: 'd', color: '#8fbfd6', hp: 15, atk: 6,  xp: 9,  essence: 2, arcana: 'rime' },
  saltrevenant:{ name: 'salt revenant',  glyph: 'R', color: '#dff2ff', hp: 32, atk: 9,  xp: 21, essence: 5, arcana: 'rime' },
  floegolem:   { name: 'floe golem',     glyph: 'G', color: '#bfe9ff', hp: 44, atk: 10, xp: 29, essence: 7, arcana: 'rime' },
  shiverfish:  { name: 'shiverfish',     glyph: 'f', color: '#8fe0ff', hp: 8,  atk: 5,  xp: 5,  essence: 1, arcana: 'rime' },
  glacierborn: { name: 'glacierborn',    glyph: 'G', color: '#cfefff', hp: 50, atk: 12, xp: 34, essence: 9, arcana: 'rime' },
  frostmoth:   { name: 'frost moth',     glyph: 'm', color: '#e8f4ff', hp: 7,  atk: 5,  xp: 5,  essence: 2, arcana: 'rime', ranged: true },
  tidewarden:  { name: 'tide warden',    glyph: 'T', color: '#7fb8d6', hp: 28, atk: 8,  xp: 18, essence: 5, arcana: 'rime' },
  rimelancer:  { name: 'rime lancer',    glyph: 'L', color: '#a8d8f0', hp: 20, atk: 9,  xp: 15, essence: 4, arcana: 'rime' },

  // ---- UMBRA: the Shadow, the Caverns, the Seal, the Kiln -----------------
  gloamrat:    { name: 'gloam rat',      glyph: 'r', color: '#8b7fa8', hp: 6,  atk: 3,  xp: 3,  essence: 1, arcana: 'umbra' },
  duskmoth:    { name: 'dusk moth',      glyph: 'm', color: '#b39ddb', hp: 8,  atk: 5,  xp: 5,  essence: 2, arcana: 'umbra', ranged: true },
  cryptwarden: { name: 'crypt warden',   glyph: 'W', color: '#9c8fc9', hp: 26, atk: 8,  xp: 16, essence: 4, arcana: 'umbra' },
  shadeknight: { name: 'shade knight',   glyph: 'K', color: '#7a68a8', hp: 40, atk: 11, xp: 27, essence: 7, arcana: 'umbra' },
  hollowman:   { name: 'hollow man',     glyph: 'H', color: '#a89ac9', hp: 18, atk: 7,  xp: 11, essence: 3, arcana: 'umbra' },
  kilnwraith:  { name: 'kiln wraith',    glyph: 'W', color: '#c39bff', hp: 22, atk: 9,  xp: 15, essence: 4, arcana: 'umbra', conductive: true },
  slagshade:   { name: 'slag shade',     glyph: 's', color: '#8f7fa0', hp: 14, atk: 6,  xp: 8,  essence: 2, arcana: 'umbra' },
  gravecaller: { name: 'grave caller',   glyph: 'G', color: '#b39ddb', hp: 30, atk: 8,  xp: 20, essence: 6, arcana: 'umbra', ranged: true },
  nightmarcher:{ name: 'night marcher',  glyph: 'N', color: '#6f5f8f', hp: 48, atk: 12, xp: 33, essence: 8, arcana: 'umbra' },
  cinderghast: { name: 'cinder ghast',   glyph: 'g', color: '#a88fc9', hp: 16, atk: 7,  xp: 10, essence: 3, arcana: 'umbra' },
  sealbiter:   { name: 'seal biter',     glyph: 'b', color: '#9f8fbf', hp: 12, atk: 6,  xp: 7,  essence: 2, arcana: 'umbra' },
  quenchghast: { name: 'quench ghast',   glyph: 'q', color: '#c9a8e0', hp: 20, atk: 8,  xp: 13, essence: 4, arcana: 'umbra' },

  // ---- AETHER: the Bureau, the Nodes, the Gilded, the Void ----------------
  clerkwisp:   { name: 'clerk wisp',     glyph: 'w', color: '#8ce8d8', hp: 7,  atk: 4,  xp: 4,  essence: 2, arcana: 'aether', conductive: true },
  auditor:     { name: 'the auditor',    glyph: 'A', color: '#aef0e4', hp: 24, atk: 8,  xp: 16, essence: 5, arcana: 'aether' },
  tallyfiend:  { name: 'tally fiend',    glyph: 't', color: '#66e0ff', hp: 13, atk: 6,  xp: 9,  essence: 3, arcana: 'aether' },
  nodelurker:  { name: 'node lurker',    glyph: 'n', color: '#8fe0ff', hp: 17, atk: 7,  xp: 11, essence: 3, arcana: 'aether', conductive: true },
  gildedhusk:  { name: 'gilded husk',    glyph: 'H', color: '#ffd76a', hp: 28, atk: 8,  xp: 18, essence: 5, arcana: 'aether' },
  vaultwarden: { name: 'vault warden',   glyph: 'V', color: '#e8c268', hp: 42, atk: 11, xp: 29, essence: 8, arcana: 'aether' },
  hushling:    { name: 'hushling',       glyph: 'u', color: '#cfefff', hp: 9,  atk: 5,  xp: 6,  essence: 2, arcana: 'aether' },
  seamsplitter:{ name: 'seam splitter',  glyph: 'S', color: '#8ce8d8', hp: 34, atk: 10, xp: 24, essence: 6, arcana: 'aether', conductive: true },
  paperwraith: { name: 'paper wraith',   glyph: 'p', color: '#dfeaf0', hp: 11, atk: 6,  xp: 8,  essence: 3, arcana: 'aether' },
  interstitial:{ name: 'the interstitial', glyph: 'i', color: '#aef0e4', hp: 52, atk: 13, xp: 37, essence: 10, arcana: 'aether', conductive: true },
  quorum:      { name: 'a quorum',       glyph: 'Q', color: '#9fd8ff', hp: 20, atk: 9,  xp: 15, essence: 5, arcana: 'aether', ranged: true },
  ledgerhound: { name: 'ledger hound',   glyph: 'd', color: '#c9d4de', hp: 15, atk: 7,  xp: 10, essence: 3, arcana: 'aether' },

  // ---- THE HEAVIES: one apex per arcanum, deep planes only ----------------
  verdantlord: { name: 'the Verdant Lord',  glyph: 'V', color: '#5f8f3a', hp: 70, atk: 15, xp: 60, essence: 16, arcana: 'verdure' },
  emberlord:   { name: 'the Ember Lord',    glyph: 'E', color: '#ff5a2a', hp: 70, atk: 15, xp: 60, essence: 16, arcana: 'ember' },
  rimelord:    { name: 'the Rime Lord',     glyph: 'R', color: '#bfe9ff', hp: 70, atk: 15, xp: 60, essence: 16, arcana: 'rime' },
  umbrallord:  { name: 'the Umbral Lord',   glyph: 'U', color: '#7a68a8', hp: 70, atk: 15, xp: 60, essence: 16, arcana: 'umbra' },
  aetherlord:  { name: 'the Aether Lord',   glyph: 'A', color: '#8ce8d8', hp: 70, atk: 15, xp: 60, essence: 16, arcana: 'aether', conductive: true },

  // ---- THE MOUNTED: rivals gone bad, and they RIDE -----------------------
  // These are the ones that can keep up with you, which is the point.
  fellrider:   { name: 'a fell rider',   glyph: 'R', color: '#ff9a6a', hp: 26, atk: 9,  xp: 20, essence: 5, arcana: 'ember',   mounted: true },
  bogrider:    { name: 'a bog rider',    glyph: 'R', color: '#7aa85a', hp: 26, atk: 9,  xp: 20, essence: 5, arcana: 'verdure', mounted: true },
  frostrider:  { name: 'a frost rider',  glyph: 'R', color: '#9fd8ff', hp: 26, atk: 9,  xp: 20, essence: 5, arcana: 'rime',    mounted: true },  duskrider:   { name: 'a dusk rider',  glyph: 'R', color: '#b39ddb', hp: 26, atk: 9,  xp: 20, essence: 5, arcana: 'umbra',   mounted: true },
  thinrider:   { name: 'a thin rider',   glyph: 'R', color: '#8ce8d8', hp: 26, atk: 9,  xp: 20, essence: 5, arcana: 'aether',  mounted: true },

  // ---- v7.00 — THE OUTSIDERS: huge sentient monsters that are NOT in the
  // Great Game. Magical weight near the top of the peerage (rank 6-8:
  // ducal to near-imperial), but they hold nothing, vote for nothing, and
  // cannot be treated with. They are never on a planeDef.enemies list —
  // only the outsider spawn roll places them. `adjunct` names the lesser
  // kin that ride their wreck-host.
  oculant:     { name: 'the Oculant Tyrant',  glyph: 'Θ', color: '#b07ae0', hp: 88, atk: 9,  xp: 120, essence: 30, arcana: 'aether', outside: true, rank: 6, adjunct: 'oculyn',     conductive: true },
  maulwyrm:    { name: 'the Maulwyrm',        glyph: 'Ѧ', color: '#ff8a3c', hp: 96, atk: 10, xp: 130, essence: 32, arcana: 'ember',  outside: true, rank: 7, adjunct: 'wyrling' },
  hoarlevian:  { name: 'the Hoar-Leviathan',  glyph: 'Ҥ', color: '#bfe9ff', hp: 96, atk: 10, xp: 130, essence: 32, arcana: 'rime',   outside: true, rank: 7, adjunct: 'hoarling',  conductive: true },
  pyrelisk:    { name: 'the Pyrelisk',        glyph: 'Ψ', color: '#ffd76a', hp: 84, atk: 9,  xp: 115, essence: 28, arcana: 'ember',  outside: true, rank: 6, adjunct: 'lisket' },
  graveregal:  { name: 'the Grave-Regal',     glyph: '₲', color: '#a8e05f', hp: 88, atk: 9,  xp: 120, essence: 30, arcana: 'verdure', outside: true, rank: 6, adjunct: 'regalgrub', rooted: true },
  uncolossus:  { name: 'the Un-Colossus',     glyph: 'Ʊ', color: '#c0c0d8', hp: 110, atk: 11, xp: 150, essence: 36, arcana: 'umbra', outside: true, rank: 8, adjunct: 'unshard' },

  // Their wreck-host adjuncts — miniboss-level kin. Dangerous, but they
  // are the monster's retinue, not players either.
  oculyn:      { name: 'an oculyn',      glyph: 'θ', color: '#c9a0ff', hp: 22, atk: 7, xp: 18, essence: 6, arcana: 'aether',  outsideMinion: true, conductive: true },
  wyrling:     { name: 'a wyrling',      glyph: '₩', color: '#ffb08a', hp: 24, atk: 8, xp: 20, essence: 6, arcana: 'ember',   outsideMinion: true },
  hoarling:    { name: 'a hoarling',     glyph: 'ₔ', color: '#d4f0ff', hp: 24, atk: 8, xp: 20, essence: 6, arcana: 'rime',    outsideMinion: true, conductive: true },
  lisket:      { name: 'a lisket',       glyph: 'ψ', color: '#ffe08a', hp: 20, atk: 7, xp: 16, essence: 5, arcana: 'ember',   outsideMinion: true, swarm: true },
  regalgrub:   { name: 'a regal grub',   glyph: '₣', color: '#c0f08a', hp: 26, atk: 6, xp: 18, essence: 6, arcana: 'verdure', outsideMinion: true, rooted: true },
  unshard:     { name: 'an unshard',     glyph: 'ʊ', color: '#d8d8e8', hp: 28, atk: 9, xp: 24, essence: 8, arcana: 'umbra',   outsideMinion: true },
};

Object.assign(ENEMIES, FAR_ENEMIES); // V1181_FARTHER
for (const id of Object.keys(JEST_BEASTS)) {
  if (Object.prototype.hasOwnProperty.call(ENEMIES, id)) {
    throw new Error('second bestiary collides with the founding roster: ' + id);
  }
}
Object.assign(ENEMIES, JEST_BEASTS);
for (const [id, d] of Object.entries(DRAGON_ENEMIES)) {   // V1246_FLYING_DRAGONS - five researched winged dragon species
  if (Object.prototype.hasOwnProperty.call(ENEMIES, id)) throw new Error('flying dragon collides with roster: ' + id);
  ENEMIES[id] = d;
  for (const pid of d.planes || []) {
    const pl = PLANES.find((p) => p && p.id === pid);
    if (pl && Array.isArray(pl.enemies) && !pl.enemies.includes(id)) pl.enemies.push(id);
  }
}

// ===========================================================================
// THE TENTH-FOLD BESTIARY (v6.40) — ~1,900 extra beasts from
// tools/gen_roster_extra.mjs. Every one clones its stat tuple from an
// existing same-arcana entry (apexes excluded), glyphs are unique, and no
// art is requested — the art manifest falls them back to their glyphs.
// ===========================================================================
import { ENEMIES_EXTRA } from './roster_extra.js';
for (const id of Object.keys(ENEMIES_EXTRA)) {
  if (Object.prototype.hasOwnProperty.call(ENEMIES, id)) {
    throw new Error('tenth-fold bestiary collides with the roster: ' + id);
  }
}
Object.assign(ENEMIES, ENEMIES_EXTRA);

// The planes get arcana-matched extra spawns whose hp sits inside each
// plane's existing range, so difficulty per plane is untouched — a plane's
// ladder just has a lot more rungs to draw from.
for (const plane of PLANES) {
  const pool = plane.enemies || [];
  let lo = Infinity, hi = -Infinity;
  for (const id of pool) {
    const p = ENEMIES[id];
    if (p) { if (p.hp < lo) lo = p.hp; if (p.hp > hi) hi = p.hp; }
  }
  if (!isFinite(lo)) continue;
  const extra = Object.entries(ENEMIES_EXTRA)
    .filter(([, e]) => e.arcana === plane.arcana && e.hp >= lo && e.hp <= hi + 6)
    .map(([id]) => id);
  pool.push(...extra.slice(0, 14));
}

// ---------------------------------------------------------------------------
// SPELLS — power scales with the mount's MOMENTUM. Casting SPENDS all momentum,
// leaving the rider stationary and vulnerable: ride, strike, ride again.
// ---------------------------------------------------------------------------
export const SPELLS = {
  // ---- the founding three ------------------------------------------------
  1: { key: '1', name: 'Cinder Burst', minMom: 1, color: '#ff8a3c', arcana: 'ember',
       shape: 'charge-blast', stricture: 'never_retreat',
       desc: 'CHARGE forward (trampling foes), then a fiery AoE blast ahead.' },
  2: { key: '2', name: 'Frost Nova',   minMom: 2, color: '#bfe9ff', arcana: 'rime',
       shape: 'nova', stricture: 'no_hiding',
       desc: 'Hold ground: radial FREEZE burst around you. Your escape valve.' },
  3: { key: '3', name: 'Chain Bolt',   minMom: 1, color: '#66e0ff', arcana: 'aether',
       shape: 'charge-lance', stricture: 'greatest_first',
       desc: 'CHARGE-lance forward, then a piercing bolt down your facing.' },

  // ---- v1.40: three more, doubling the combat vocabulary -----------------
  // Each answers a shape the first three could not: behind you, beside you,
  // and everything-at-once. Between them the six cover the whole compass, so
  // there is now a right answer to every way a plane can go wrong.
  4: { key: '4', name: 'Verdant Snare', minMom: 2, color: '#a8e05f', arcana: 'verdure',
       shape: 'wake', stricture: 'the_beast_first',
       desc: 'Ride on and leave a ROOTING wake behind you. Rooted foes cannot follow.' },
  5: { key: '5', name: 'Umbral Cleave', minMom: 3, color: '#c39bff', arcana: 'umbra',
       shape: 'sweep', stricture: 'lineage',
       desc: 'A scything CLEAVE to both flanks as you pass. Wide, not deep.' },
  6: { key: '6', name: 'Sundering Charge', minMom: 5, color: '#ff7ad9', arcana: 'umbra',
       shape: 'sunder', stricture: 'at_the_gallop',
       desc: 'Everything, at once. Longest charge, biggest blast, shatters walls.' },

  // ══════════════════════════════════════════════════════════════════════
  // v1.95 — THE WITHHELD SIX.
  //
  // The Code has always had TWELVE Strictures. The Guild teaches six.
  //
  // The other six were struck from the Register at the first Unmaking,
  // because each one requires a cavalier to do something the Guild had
  // decided was the CAUSE. They were not forgotten — they were withheld,
  // which is a different and more bureaucratic thing, and the Guild keeps
  // excellent records of exactly what it will not tell you.
  //
  // Every withheld Stricture CONTRADICTS one that is taught. That is why
  // each of these spells feels like cheating, and why each is paired below
  // with the taught spell it argues against. A Rider who carries all twelve
  // is carrying the argument itself.
  //
  //   7  Sunspear      ⟂ Precedence     (kill without closing)
  //   8  Rimewall      ⟂ The Open Field (make cover)
  //   9  Nightstep     ⟂ Advance        (break heading on purpose)
  //  10  Quickening    ⟂ The Stable     (repair a mount instead of honouring it)
  //  11  Pyre Seed     ⟂ Career         (a trap is not an engagement)
  //  12  Ninefold Answer ⟂ Provenance   (the Unmaking's own shape, turned)
  // ══════════════════════════════════════════════════════════════════════
  7: { key: '7', name: 'Sunspear', minMom: 2, color: '#ffd76a', arcana: 'aether',
       shape: 'lance-far', withheld: true, stricture: 'long_sight',
       desc: 'A brass column that only bites at RANGE. Harmless up close.' },
  8: { key: '8', name: 'Rimewall', minMom: 2, color: '#9fd8ff', arcana: 'rime',
       shape: 'wall', withheld: true, stricture: 'made_ground',
       desc: 'Freeze a WALL across your facing. Cover you built yourself.' },
  9: { key: '9', name: 'Nightstep', minMom: 3, color: '#b58cff', arcana: 'umbra',
       shape: 'blink', withheld: true, stricture: 'short_road',
       desc: 'Step THROUGH the dark to open ground ahead. Heading be damned.' },
  10: { key: '0', name: 'Quickening', minMom: 1, color: '#8fd694', arcana: 'verdure',
       shape: 'mend', withheld: true, stricture: 'green_hour',
       desc: 'The green pays back. MEND the mount and shed what clings to it.' },
  11: { key: '-', name: 'Pyre Seed', minMom: 2, color: '#ff6a3c', arcana: 'ember',
       shape: 'seed', withheld: true, stricture: 'patient_fire',
       desc: 'Plant a fire that waits. It answers a few turns from now.' },
  12: { key: '=', name: 'Ninefold Answer', minMom: 6, color: '#f2f0ff', arcana: 'aether',
       shape: 'crown', withheld: true, stricture: 'ninth_point',
       desc: 'Every hostile on the plane, once, at the same instant.' },
};

// ---------------------------------------------------------------------------
// PLANAR TRAITS
//
// Non-infringing homage to the 1st-edition AD&D *Manual of the Planes*: the
// idea that a plane is not just a different backdrop but a different set of
// PHYSICAL LAWS, and that a traveller's first job is to read them. Four axes,
// each of which actually changes how the game plays rather than just how it
// reads:
//
//   GRAVITY  — what a stride is worth. Light gravity raises your momentum
//              ceiling; heavy gravity lowers it and blunts the gait curves.
//   TIME     — how many turns the plane takes for each of yours.
//   MAGIC    — enhanced / impeded / WILD. Wild magic re-rolls spell power.
//   MORPHIC  — how willing the terrain is to be broken. Feeds secret walls.
//
// Palladium's register comes in alongside it: LEY LINES and the rifts that
// open on their nexuses — a second, unreliable way to travel that the Guild
// does not sanction and cannot bill for.
// ---------------------------------------------------------------------------
export const GRAVITY = {
  normal:     { id: 'normal',     name: 'Normal Gravity',     momBonus: 0,  desc: 'A stride is worth a stride.' },
  light:      { id: 'light',      name: 'Light Gravity',      momBonus: 2,  desc: 'You carry further. Speed comes cheap here.' },
  heavy:      { id: 'heavy',      name: 'Heavy Gravity',      momBonus: -1, desc: 'The plane pulls. Every gallop is uphill.' },
  subjective: { id: 'subjective', name: 'Subjective Gravity', momBonus: 1,  desc: 'Down is a matter of conviction. Ride like you mean it.' },
};

export const TIMEFLOW = {
  normal:  { id: 'normal',  name: 'Normal Time',   extraFoeTurns: 0, desc: 'One turn for one turn.' },
  swift:   { id: 'swift',   name: 'Swift Time',    extraFoeTurns: 1, desc: 'The plane moves twice for each move of yours.' },
  slow:    { id: 'slow',    name: 'Slow Time',     extraFoeTurns: 0, slowFoes: true, desc: 'Everything here is late. Use it.' },
  erratic: { id: 'erratic', name: 'Erratic Time',  extraFoeTurns: 0, erratic: true, desc: 'Time here does not keep its appointments.' },
};

export const MAGIC_TRAIT = {
  normal:   { id: 'normal',   name: 'Normal Magic',   powBonus: 0,  desc: 'Spellwork behaves.' },
  enhanced: { id: 'enhanced', name: 'Enhanced Magic', powBonus: 2,  desc: 'The air itself wants to burn.' },
  impeded:  { id: 'impeded',  name: 'Impeded Magic',  powBonus: -2, desc: 'Casting here is like shouting underwater.' },
  wild:     { id: 'wild',     name: 'Wild Magic',     powBonus: 0, wild: true, desc: 'Nobody, including the plane, knows what will happen.' },
};

export const MORPHIC = {
  static:    { id: 'static',    name: 'Static',        secretMult: 0.5, desc: 'This plane does not consent to be rearranged.' },
  alterable: { id: 'alterable', name: 'Alterable',     secretMult: 1.0, desc: 'Ordinary stone, ordinary secrets.' },
  highly:    { id: 'highly',    name: 'Highly Morphic', secretMult: 2.0, desc: 'The walls are suggestions. Charge them.' },
};

// One trait-set per plane, keyed by plane id.
// The Nine are their own families; the Outer Eighteen share six.
export const PLANE_TRAITS = {
  material: { gravity: 'normal',     time: 'normal',  magic: 'normal',   morphic: 'alterable', ley: 1 },
  fire:     { gravity: 'normal',     time: 'swift',   magic: 'enhanced', morphic: 'highly',    ley: 2 },
  frost:    { gravity: 'heavy',      time: 'slow',    magic: 'impeded',  morphic: 'static',    ley: 1 },
  shadow:   { gravity: 'subjective', time: 'erratic', magic: 'normal',   morphic: 'alterable', ley: 2 },
  verdant:  { gravity: 'normal',     time: 'normal',  magic: 'enhanced', morphic: 'highly',    ley: 3 },
  caverns:  { gravity: 'heavy',      time: 'slow',    magic: 'impeded',  morphic: 'alterable', ley: 1 },
  bureau:   { gravity: 'normal',     time: 'slow',    magic: 'impeded',  morphic: 'static',    ley: 0 },
  nodes:    { gravity: 'light',      time: 'swift',   magic: 'wild',     morphic: 'highly',    ley: 4 },
  seal:     { gravity: 'subjective', time: 'erratic', magic: 'wild',     morphic: 'static',    ley: 3 },
  // ---- the Outer Eighteen ----
  gilded:   { gravity: 'normal',     time: 'slow',    magic: 'impeded',  morphic: 'static',    ley: 1 },
  salt:     { gravity: 'heavy',      time: 'slow',    magic: 'normal',   morphic: 'alterable', ley: 2 },
  cog:      { gravity: 'heavy',      time: 'swift',   magic: 'enhanced', morphic: 'static',    ley: 3 },
  kiln:     { gravity: 'normal',     time: 'erratic', magic: 'wild',     morphic: 'highly',    ley: 3 },
  void:     { gravity: 'light',      time: 'erratic', magic: 'wild',     morphic: 'highly',    ley: 5 },
  under:    { gravity: 'subjective', time: 'swift',   magic: 'enhanced', morphic: 'static',    ley: 4 },
  ...FAR_TRAITS, // V1181_FARTHER
};

// A plane id, a family id, or the plane object. Home ids are their own keys.
// Outer and farther ids resolve through the family, which is where the law sits.
export function familyKey(planeOrId) { // V1182_FARREAD
  if (planeOrId && typeof planeOrId === 'object') return planeOrId.family || planeOrId.id || 'material';
  const id = String(planeOrId || 'material');
  if (PLANE_TRAITS[id]) return id;
  const plane = PLANES.find((p) => p && p.id === id);
  return (plane && (plane.family || plane.id)) || id;
}

export function traitsFor(planeOrId) {
  // Traits belong to the FAMILY. The home Nine are each their own family; the
  // Outer Eighteen share six between them; the farther ring shares nine.
  const key = familyKey(planeOrId);
  const t = PLANE_TRAITS[key] || PLANE_TRAITS.material;
  return {
    gravity: GRAVITY[t.gravity], time: TIMEFLOW[t.time],
    magic: MAGIC_TRAIT[t.magic], morphic: MORPHIC[t.morphic],
    ley: t.ley,
  };
}

// ---------------------------------------------------------------------------
// THE TWO MOONS — and the gates that answer to them.
//
// Ultima II–V register: a pair of moons on different periods, and gates that
// open, close and CHANGE DESTINATION with the phase. Reading the sky is the
// mechanic; the gate is only the door.
//
// Eight phases each. A gate is OPEN when both moons show a phase whose indices
// sum to an even number — roughly half the time — and how far it throws you
// depends on the elder moon's phase.
// ---------------------------------------------------------------------------
export const MOONS = [
  { id: 'aurel', name: 'Aurel', glyph: '☉', color: '#e8c268', period: 8,  blurb: 'The elder moon. Sets the reach of a gate.' },
  { id: 'vesh',  name: 'Vesh',  glyph: '☾', color: '#9fd8ff', period: 11, blurb: 'The swift moon. Sets whether a gate opens at all.' },
];

export const PHASE_NAMES = [
  'New', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous',
  'Full', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent',
];

/** The phase index (0..7) of a moon at a given turn count. */
export function moonPhase(moon, turn) {
  return Math.floor(turn / moon.period) % 8;
}

export function moonPhases(turn) {
  return MOONS.map((m) => ({ moon: m, phase: moonPhase(m, turn), name: PHASE_NAMES[moonPhase(m, turn)] }));
}

/** Is a moongate passable right now? */
export function moongateOpen(turn) {
  const [a, v] = MOONS.map((m) => moonPhase(m, turn));
  return (a + v) % 2 === 0;
}

/**
 * How far a moongate throws you, in planes. The elder moon's phase decides:
 * new moon is a short hop, full moon is the deep descent every Angband player
 * has gambled on at least once.
 */
export function moongateReach(turn) {
  const a = moonPhase(MOONS[0], turn);
  return 1 + Math.floor(a / 2);      // 1..4 planes at a stride
}

// ---------------------------------------------------------------------------
// PORTAL STYLES — every plane opens and closes in its own idiom.
//
// A gate on the Ember Wastes should not look like a gate in the Brass Bureau.
// Each plane names an ANIMATION ROUTINE (drawn by drawTravelFeature() in
// game.js) and a two-colour scheme; `up` and `down` share the routine but run
// it in opposite directions, so a stair you are climbing reads differently
// from one you are diving into even at a glance.
//
//   ring     concentric rings                iris     an aperture
//   spiral   an arm winding in/out           columns  rising/falling bars
//   lattice  a woven grid that knits         shatter  fragments flying in/out
//   stamp    a descending seal (the Bureau)  nodearc  arcs jumping a gap
//   tear     a rip in the plane itself
// ---------------------------------------------------------------------------
export const PORTAL_STYLES = {
  material: { routine: 'ring',    down: '#8fd694', up: '#d9c9a3', speed: 1.0,
              flavour: 'The turf peels back in rings.' },
  fire:     { routine: 'shatter', down: '#ff8a3c', up: '#ffd76a', speed: 1.7,
              flavour: 'It opens the way a log opens in a fire.' },
  frost:    { routine: 'lattice', down: '#bfe9ff', up: '#eaf6ff', speed: 0.7,
              flavour: 'Frost knits a lattice, and the lattice is a door.' },
  shadow:   { routine: 'iris',    down: '#c39bff', up: '#9b7fbe', speed: 1.1,
              flavour: 'A pupil, widening. It was always there.' },
  verdant:  { routine: 'spiral',  down: '#a8e05f', up: '#7fa86a', speed: 0.9,
              flavour: 'Bramble winds itself open, grudgingly.' },
  caverns:  { routine: 'columns', down: '#9c8f7a', up: '#4a3f37', speed: 0.8,
              flavour: 'Stone teeth withdraw into the floor.' },
  bureau:   { routine: 'stamp',   down: '#e8c268', up: '#8a7434', speed: 1.3,
              flavour: 'A seal descends. The gate is now approved.' },
  nodes:    { routine: 'nodearc', down: '#9fd8ff', up: '#66e0ff', speed: 2.0,
              flavour: 'Raw arcana arcs the gap and holds it open.' },
  seal:     { routine: 'tear',    down: '#ff7ad9', up: '#6a3f6f', speed: 1.5,
              flavour: 'Not opened. Torn.' },
  // ---- the Outer Eighteen ----
  gilded:   { routine: 'stamp',   down: '#ffd76a', up: '#c2a03a', speed: 1.1,
              flavour: 'A gate that requires a receipt, and issues one.' },
  salt:     { routine: 'ring',    down: '#7fd0c4', up: '#5fb8cc', speed: 0.6,
              flavour: 'It opens like something surfacing.' },
  cog:      { routine: 'columns', down: '#ff9a3c', up: '#96794a', speed: 1.9,
              flavour: 'Shutters, on a cam, exactly on time.' },
  kiln:     { routine: 'shatter', down: '#e08a9c', up: '#6b5a5e', speed: 1.4,
              flavour: 'It cracks the way fired clay cracks.' },
  void:     { routine: 'iris',    down: '#c9d8ff', up: '#8fa8ff', speed: 0.8,
              flavour: 'The Between simply stops declining to be a door.' },
  under:    { routine: 'tear',    down: '#ff5fb0', up: '#8a3f90', speed: 1.7,
              flavour: 'Not opened. Torn, again, wider.' },
  ...FAR_PORTALS, // V1181_FARTHER
};

export function portalStyle(planeOrId) {
  const key = typeof planeOrId === 'string'
    ? planeOrId : (planeOrId && (planeOrId.family || planeOrId.id)) || 'material';
  return PORTAL_STYLES[key] || PORTAL_STYLES.material;
}

// ---------------------------------------------------------------------------
// HOME. The nine planes a rider from the Nine calls home, and the count of
// everything else. Used by the Almanac, the Atlas and a great deal of dialogue.
// ---------------------------------------------------------------------------
export const HOME_PLANE_COUNT = 9;
export const TOTAL_PLANE_COUNT = PLANES.length; // V1181_FARTHER — the table is the count
export function isHome(plane) { return !!(plane && plane.home); }
export function homePlanes() { return PLANES.filter((p) => p.home); }
export function outerPlanes() { return PLANES.filter((p) => !p.home); }
