// ============================================================================
// THE SECOND BESTIARY — weird monsters, recast to this plot.
//
// Same four veins as the kitchen ordinance. The glass never names the
// sources. Glyphs are strange on purpose. No generated art: glyphOnly.
//
//   assay  — walking tithes, helpful filings, soft things that kill
//   march  — sack-thieves, wall-tithes, hall fools, sitting trees
//   folio  — backwards brigands, polite umbrellas, farrier's grief
//   zine   — wandering tables, percentile beasts, boxed text that bites
//   delve  — sitting summons, late-stamp hounds, the plane that tidies
// ============================================================================

import { DELVE_BEASTS } from './delve.js';
import { JEST_BEASTS_EXTRA } from './jest_extra.js';

export const BEAST_VEINS = ['assay', 'march', 'folio', 'zine', 'delve'];

/** Merge into ENEMIES. Keys must not collide with the founding roster. */
export const JEST_BEASTS = {
  // ---- ASSAY -------------------------------------------------------------
  tithewalks:    { name: 'the Tithe That Walks',     glyph: '¢', color: '#ffe08a', hp: 10, atk: 4, xp: 8,  essence: 6, arcana: 'aether', glyphOnly: true, quirk: 'stealcoin', vein: 'assay' },
  helpfulfiling: { name: 'the Helpful Filing',       glyph: '☺', color: '#c9d4de', hp: 22, atk: 3, xp: 18, essence: 4, arcana: 'aether', glyphOnly: true, quirk: 'healhit', vein: 'assay' },
  grasswrit:     { name: 'the Hare With a Writ',     glyph: 'æ', color: '#c9b89a', hp: 8,  atk: 9, xp: 12, essence: 3, arcana: 'verdure', glyphOnly: true, vein: 'assay' },
  softkills:     { name: 'the Soft That Kills',      glyph: '◉', color: '#e8d8c0', hp: 6,  atk: 7, xp: 9,  essence: 2, arcana: 'umbra', glyphOnly: true, quirk: 'explode', vein: 'assay' },
  kindlight:     { name: 'the Kind Light',           glyph: '☼', color: '#ffe08a', hp: 9,  atk: 8, xp: 11, essence: 4, arcana: 'aether', glyphOnly: true, conductive: true, quirk: 'explode', vein: 'assay' },
  emptyharness:  { name: 'the Empty Harness',        glyph: '▣', color: '#b8c0c8', hp: 20, atk: 6, xp: 13, essence: 3, arcana: 'verdure', glyphOnly: true, vein: 'assay' },
  fieldfiled:    { name: 'the Field-Filed Man',      glyph: '¥', color: '#c9a86a', hp: 16, atk: 5, xp: 8, essence: 2, arcana: 'verdure', glyphOnly: true, rooted: true, vein: 'assay' },
  chapterdoll:   { name: 'the Chapter Doll',         glyph: '¶', color: '#c96a8f', hp: 7,  atk: 6, xp: 7,  essence: 2, arcana: 'umbra', glyphOnly: true, vein: 'assay' },
  tackdummy:     { name: 'the Tack-Room Dummy',      glyph: '†', color: '#9c8f7a', hp: 18, atk: 4, xp: 8,  essence: 1, arcana: 'verdure', glyphOnly: true, vein: 'assay' },
  unfiledspill:  { name: 'the Unfiled Spill',        glyph: '≈', color: '#8fd694', hp: 14, atk: 5, xp: 9,  essence: 3, arcana: 'verdure', glyphOnly: true, quirk: 'drain', vein: 'assay' },
  overstamped:   { name: 'the Over-Stamped',         glyph: '※', color: '#e8c268', hp: 28, atk: 8, xp: 16, essence: 5, arcana: 'aether', glyphOnly: true, vein: 'assay' },
  screamsheet:   { name: 'the Receipt That Screams', glyph: '!', color: '#ff8a8a', hp: 12, atk: 7, xp: 10, essence: 3, arcana: 'umbra', glyphOnly: true, ranged: true, vein: 'assay' },
  hoardforms:    { name: 'the Hoard of Forms',       glyph: 'Ξ', color: '#ffd76a', hp: 36, atk: 10, xp: 22, essence: 7, arcana: 'aether', glyphOnly: true, vein: 'assay' },
  stablestands:  { name: 'the Stable-Rat Who Stands',glyph: 'ř', color: '#8a6a4a', hp: 11, atk: 6, xp: 8,  essence: 2, arcana: 'verdure', glyphOnly: true, vein: 'assay' },
  strucktwice:   { name: 'the Name Struck Twice',    glyph: '‡', color: '#c39bff', hp: 32, atk: 11, xp: 24, essence: 8, arcana: 'umbra', glyphOnly: true, quirk: 'drain', vein: 'assay' },
  livingstatue:  { name: 'the Ordinance in Stone',   glyph: '⌂', color: '#8a8a92', hp: 40, atk: 9, xp: 20, essence: 5, arcana: 'rime', glyphOnly: true, vein: 'assay' },
  eyeonastick:   { name: 'the Clerk With One Eye Out', glyph: 'ø', color: '#c39bff', hp: 15, atk: 8, xp: 12, essence: 4, arcana: 'umbra', glyphOnly: true, ranged: true, vein: 'assay' },
  unwrites:      { name: 'the Clerk Who Unwrites',   glyph: '⌫', color: '#9fb0c0', hp: 18, atk: 6, xp: 14, essence: 5, arcana: 'aether', glyphOnly: true, quirk: 'drain', vein: 'assay' },
  gascloud:      { name: 'the Unlabelled Cloud',     glyph: '≋', color: '#7f8f6a', hp: 8,  atk: 5, xp: 7,  essence: 2, arcana: 'verdure', glyphOnly: true, quirk: 'explode', conductive: true, vein: 'assay' },
  batsworn:      { name: 'the Sworn Bat',            glyph: 'ƀ', color: '#6a5a4a', hp: 6,  atk: 5, xp: 5,  essence: 1, arcana: 'umbra', glyphOnly: true, swarm: true, vein: 'assay' },
  maelificlerk:  { name: 'the Maelific Clerk',       glyph: 'ℳ', color: '#c96a8f', hp: 24, atk: 9, xp: 17, essence: 6, arcana: 'umbra', glyphOnly: true, vein: 'assay' },
  fuzzward:      { name: 'the Fuzz-Ward',            glyph: '◍', color: '#e8d0e0', hp: 5,  atk: 8, xp: 10, essence: 3, arcana: 'aether', glyphOnly: true, quirk: 'explode', vein: 'assay' },
  coinpile:      { name: 'a pile that is not a pile', glyph: '¤', color: '#ffe08a', hp: 9,  atk: 5, xp: 9,  essence: 7, arcana: 'aether', glyphOnly: true, quirk: 'stealcoin', vein: 'assay' },
  kitchenooze:   { name: 'the Kitchen Ooze',         glyph: '♨', color: '#c9a86a', hp: 16, atk: 4, xp: 8,  essence: 2, arcana: 'ember', glyphOnly: true, vein: 'assay' },
  protocolbeast: { name: 'the Protocol',             glyph: '§', color: '#e8c268', hp: 20, atk: 7, xp: 13, essence: 4, arcana: 'aether', glyphOnly: true, vein: 'assay' },

  // ---- MARCH -------------------------------------------------------------
  sackthief:     { name: 'the Sack-Thief',           glyph: 'ϱ', color: '#8fd694', hp: 7,  atk: 3, xp: 6,  essence: 2, arcana: 'verdure', glyphOnly: true, quirk: 'stealfood', vein: 'march' },
  walltithe:     { name: 'the Wall-Tithe',           glyph: '▣', color: '#8a8a92', hp: 22, atk: 6, xp: 14, essence: 3, arcana: 'rime', glyphOnly: true, quirk: 'eatwall', vein: 'march' },
  hallfool:      { name: 'the Hall Fool',            glyph: '♪', color: '#ffd76a', hp: 12, atk: 8, xp: 11, essence: 3, arcana: 'aether', glyphOnly: true, quirk: 'hostile', vein: 'march' },
  unheaded:      { name: 'the Unheaded Rider',       glyph: 'ȹ', color: '#c9b89a', hp: 16, atk: 7, xp: 10, essence: 2, arcana: 'umbra', glyphOnly: true, mounted: true, vein: 'march' },
  sittingtree:   { name: 'the Sitting Tree',         glyph: '♣', color: '#5f8f3a', hp: 30, atk: 9, xp: 16, essence: 4, arcana: 'verdure', glyphOnly: true, rooted: true, ranged: true, vein: 'march' },
  handunder:     { name: 'the Hand Under the Road',  glyph: 'ʖ', color: '#6a4a3a', hp: 18, atk: 6, xp: 12, essence: 3, arcana: 'umbra', glyphOnly: true, quirk: 'pull', vein: 'march' },
  chestcollects: { name: 'the Chest That Collects',  glyph: '■', color: '#c9a86a', hp: 20, atk: 7, xp: 13, essence: 5, arcana: 'aether', glyphOnly: true, quirk: 'stealcoin', vein: 'march' },
  titheslug:     { name: 'the Tithe-Slug',           glyph: '∼', color: '#8fd694', hp: 14, atk: 4, xp: 8,  essence: 2, arcana: 'verdure', glyphOnly: true, quirk: 'drain', vein: 'march' },
  questionwalks: { name: 'the Question That Walks',  glyph: '?', color: '#8ce8d8', hp: 11, atk: 6, xp: 12, essence: 5, arcana: 'aether', glyphOnly: true, conductive: true, vein: 'march' },
  batman:        { name: 'the Bat-That-Is-Also-A-Man', glyph: 'ƀ', color: '#6a5a7a', hp: 13, atk: 7, xp: 9, essence: 2, arcana: 'umbra', glyphOnly: true, vein: 'march' },
  assizecow:     { name: 'the Assize Cow',           glyph: 'ö', color: '#c9b89a', hp: 14, atk: 3, xp: 5,  essence: 1, arcana: 'verdure', glyphOnly: true, quirk: 'stealfood', vein: 'march' },
  tithesheep:    { name: 'the Tithe-Sheep',          glyph: 'š', color: '#e8e0d4', hp: 8,  atk: 2, xp: 4,  essence: 1, arcana: 'verdure', glyphOnly: true, vein: 'march' },
  manyeyes:      { name: 'the Clerk With Too Many Eyes', glyph: '⁂', color: '#c39bff', hp: 19, atk: 8, xp: 15, essence: 5, arcana: 'umbra', glyphOnly: true, ranged: true, vein: 'march' },
  almostwarden:  { name: 'the Almost-Warden',        glyph: 'Ω', color: '#ff7ad9', hp: 34, atk: 11, xp: 22, essence: 6, arcana: 'umbra', glyphOnly: true, vein: 'march' },
  insectlevy:    { name: 'the Insect Levy',          glyph: '※', color: '#8fd694', hp: 6,  atk: 4, xp: 5,  essence: 1, arcana: 'verdure', glyphOnly: true, swarm: true, vein: 'march' },
  brineserpent:  { name: 'the Brine That Coils',     glyph: '§', color: '#5fb8cc', hp: 28, atk: 9, xp: 16, essence: 4, arcana: 'rime', glyphOnly: true, conductive: true, vein: 'march' },
  fileddead:     { name: 'the Filed Dead',           glyph: '†', color: '#c0c8d0', hp: 24, atk: 8, xp: 14, essence: 4, arcana: 'umbra', glyphOnly: true, vein: 'march' },
  twoheads:      { name: 'the Argument With Two Heads', glyph: '¥', color: '#c9a86a', hp: 26, atk: 8, xp: 15, essence: 3, arcana: 'verdure', glyphOnly: true, quirk: 'hostile', vein: 'march' },
  oneeye:        { name: 'the One-Eyed Levy',        glyph: 'Θ', color: '#8a8a92', hp: 30, atk: 10, xp: 17, essence: 4, arcana: 'ember', glyphOnly: true, vein: 'march' },
  nineneck:      { name: 'the Nine-Necked Tithe',    glyph: '₪', color: '#8fd694', hp: 40, atk: 8, xp: 24, essence: 6, arcana: 'verdure', glyphOnly: true, vein: 'march' },
  unhorsedbones: { name: 'the Unhorsed Bones',       glyph: '%', color: '#d8d0c4', hp: 10, atk: 5, xp: 6,  essence: 1, arcana: 'umbra', glyphOnly: true, vein: 'march' },
  stoneharpy:    { name: 'the Stone That Sings',     glyph: '♫', color: '#8a8a92', hp: 18, atk: 7, xp: 12, essence: 3, arcana: 'rime', glyphOnly: true, ranged: true, vein: 'march' },
  silvercoil:    { name: 'the Silver Coil',          glyph: 'S', color: '#c0c8d0', hp: 22, atk: 9, xp: 14, essence: 4, arcana: 'aether', glyphOnly: true, conductive: true, vein: 'march' },
  roadgator:     { name: 'the Ditch-Jaw',            glyph: '≈', color: '#5f8f3a', hp: 20, atk: 8, xp: 11, essence: 2, arcana: 'verdure', glyphOnly: true, quirk: 'pull', vein: 'march' },
  hallcat:       { name: 'the Hall Cat',             glyph: 'c', color: '#c9a86a', hp: 6,  atk: 4, xp: 4,  essence: 1, arcana: 'aether', glyphOnly: true, vein: 'march' },
  firstlizard:   { name: 'the First-Road Lizard',    glyph: 'z', color: '#8fd694', hp: 9,  atk: 5, xp: 6,  essence: 2, arcana: 'verdure', glyphOnly: true, vein: 'march' },
  foodamulet:    { name: 'the Amulet Gone Wrong',    glyph: 'ö', color: '#c39bff', hp: 15, atk: 6, xp: 10, essence: 3, arcana: 'aether', glyphOnly: true, quirk: 'hostile', vein: 'march' },

  // ---- FOLIO -------------------------------------------------------------
  backbrigand:   { name: 'the Backwards Brigand',    glyph: 'b', color: '#d98f5a', hp: 14, atk: 5, xp: 16, essence: 3, arcana: 'verdure', glyphOnly: true, quirk: 'healhit', vein: 'folio' },
  politeumb:     { name: 'the Polite Umbrella',      glyph: '☂', color: '#8ce8d8', hp: 10, atk: 3, xp: 8,  essence: 4, arcana: 'aether', glyphOnly: true, vein: 'folio' },
  macesnail:     { name: 'the Mace-Snail',           glyph: 'ϐ', color: '#c9a86a', hp: 18, atk: 8, xp: 12, essence: 3, arcana: 'rime', glyphOnly: true, vein: 'folio' },
  grassmouth:    { name: 'the Grass That Is a Mouth',glyph: '♣', color: '#6f9e4a', hp: 16, atk: 7, xp: 11, essence: 3, arcana: 'verdure', glyphOnly: true, rooted: true, quirk: 'pull', vein: 'folio' },
  almostcousin:  { name: 'the Almost-Warden\'s Cousin', glyph: '◉', color: '#c39bff', hp: 8, atk: 4, xp: 9, essence: 3, arcana: 'umbra', glyphOnly: true, quirk: 'explode', vein: 'folio' },
  farriergrief:  { name: 'the Farrier\'s Grief',     glyph: '⚙', color: '#b8c0c8', hp: 14, atk: 5, xp: 13, essence: 4, arcana: 'ember', glyphOnly: true, quirk: 'drain', vein: 'folio' },
  unstamping:    { name: 'the Unstamping',           glyph: '◌', color: '#9fb0c0', hp: 16, atk: 6, xp: 14, essence: 5, arcana: 'aether', glyphOnly: true, quirk: 'drain', vein: 'folio' },
  clearparcel:   { name: 'the Clear Parcel',         glyph: '□', color: '#cfefff', hp: 24, atk: 6, xp: 15, essence: 4, arcana: 'rime', glyphOnly: true, vein: 'folio' },
  ceilingcollects:{ name: 'the Ceiling That Collects', glyph: '▀', color: '#5b4a7a', hp: 20, atk: 7, xp: 13, essence: 3, arcana: 'umbra', glyphOnly: true, quirk: 'pull', vein: 'folio' },
  floorfiles:    { name: 'the Floor That Files You', glyph: '▄', color: '#4a3f37', hp: 22, atk: 7, xp: 14, essence: 3, arcana: 'umbra', glyphOnly: true, quirk: 'pull', vein: 'folio' },
  stalactite:    { name: 'the Stalactite With Opinions', glyph: '▼', color: '#9c8f7a', hp: 8, atk: 9, xp: 8, essence: 2, arcana: 'rime', glyphOnly: true, rooted: true, vein: 'folio' },
  pagemoth:      { name: 'the Page-Moth',            glyph: 'ɱ', color: '#dfeaf0', hp: 5,  atk: 3, xp: 6,  essence: 3, arcana: 'aether', glyphOnly: true, quirk: 'drain', vein: 'folio' },
  quietguest:    { name: 'the Quiet Guest',          glyph: '¸', color: '#8a6a4a', hp: 4,  atk: 6, xp: 7,  essence: 2, arcana: 'umbra', glyphOnly: true, quirk: 'drain', vein: 'folio' },
  saddlegrub:    { name: 'the Saddle-Grub',          glyph: '·', color: '#6a4a2a', hp: 3,  atk: 4, xp: 5,  essence: 1, arcana: 'verdure', glyphOnly: true, quirk: 'stealfood', vein: 'folio' },
  lockbites:     { name: 'the Lock That Bites',      glyph: '⌂', color: '#8a8a92', hp: 10, atk: 8, xp: 9,  essence: 3, arcana: 'aether', glyphOnly: true, vein: 'folio' },
  doorjelly:     { name: 'the Door-Jelly',           glyph: '░', color: '#cfe8d0', hp: 12, atk: 5, xp: 8,  essence: 2, arcana: 'verdure', glyphOnly: true, vein: 'folio' },
  hoodtightens:  { name: 'the Hood That Tightens',   glyph: '∩', color: '#4a3a5a', hp: 11, atk: 7, xp: 10, essence: 3, arcana: 'umbra', glyphOnly: true, quirk: 'pull', vein: 'folio' },
  cloakwasnot:   { name: 'the Cloak That Was Not',   glyph: '∩', color: '#5b4a7a', hp: 17, atk: 8, xp: 13, essence: 4, arcana: 'umbra', glyphOnly: true, vein: 'folio' },
  linenrides:    { name: 'the Linen That Rides',     glyph: '≈', color: '#e8e0d4', hp: 13, atk: 6, xp: 9,  essence: 2, arcana: 'aether', glyphOnly: true, vein: 'folio' },
  mossforgets:   { name: 'the Moss That Forgets You',glyph: '˜', color: '#6f9e4a', hp: 8,  atk: 4, xp: 11, essence: 4, arcana: 'verdure', glyphOnly: true, quirk: 'drain', rooted: true, vein: 'folio' },
  treecollects:  { name: 'the Tree That Collects Riders', glyph: '♠', color: '#3f6b35', hp: 32, atk: 9, xp: 18, essence: 5, arcana: 'verdure', glyphOnly: true, rooted: true, quirk: 'pull', vein: 'folio' },
  rosedrinks:    { name: 'the Rose That Drinks',     glyph: '❀', color: '#c96a8f', hp: 10, atk: 6, xp: 9,  essence: 3, arcana: 'verdure', glyphOnly: true, quirk: 'drain', vein: 'folio' },
  smallopinion:  { name: 'the Small Opinion',        glyph: '✧', color: '#8ce8d8', hp: 7,  atk: 8, xp: 10, essence: 4, arcana: 'aether', glyphOnly: true, ranged: true, vein: 'folio' },
  ideamoth:      { name: 'the Idea-Moth',            glyph: 'ÿ', color: '#c39bff', hp: 6,  atk: 5, xp: 10, essence: 4, arcana: 'aether', glyphOnly: true, quirk: 'drain', vein: 'folio' },
  thoughtmole:   { name: 'the Thought-Mole',         glyph: 'm', color: '#8a6a4a', hp: 8,  atk: 4, xp: 8,  essence: 3, arcana: 'umbra', glyphOnly: true, quirk: 'drain', vein: 'folio' },
  stickymonk:    { name: 'the Sticky Monk',          glyph: '‡', color: '#c9b89a', hp: 16, atk: 5, xp: 9,  essence: 2, arcana: 'verdure', glyphOnly: true, quirk: 'pull', vein: 'folio' },
  sporerecruits: { name: 'the Spore That Recruits',  glyph: '˚', color: '#a8e05f', hp: 12, atk: 4, xp: 10, essence: 3, arcana: 'verdure', glyphOnly: true, vein: 'folio' },
  mushroomcalls:{ name: 'the Mushroom That Calls the Hall', glyph: '♠', color: '#c9d8ff', hp: 8, atk: 2, xp: 7, essence: 2, arcana: 'umbra', glyphOnly: true, rooted: true, quirk: 'hostile', vein: 'folio' },
  needlebat:     { name: 'the Needle-Bat',           glyph: 'ƚ', color: '#6a5a4a', hp: 5,  atk: 6, xp: 6,  essence: 2, arcana: 'umbra', glyphOnly: true, quirk: 'drain', vein: 'folio' },
  roadurchin:    { name: 'the Road-Urchin',          glyph: '*', color: '#c9a86a', hp: 9,  atk: 7, xp: 8,  essence: 2, arcana: 'ember', glyphOnly: true, vein: 'folio' },
  goldbadger:    { name: 'the Gold-Badger',          glyph: 'ɣ', color: '#ffd76a', hp: 20, atk: 9, xp: 15, essence: 6, arcana: 'aether', glyphOnly: true, quirk: 'stealcoin', vein: 'folio' },
  marchshark:    { name: 'the March-Shark',          glyph: '≎', color: '#8a8a92', hp: 28, atk: 11, xp: 18, essence: 4, arcana: 'verdure', glyphOnly: true, quirk: 'eatwall', vein: 'folio' },
  hornedowl:     { name: 'the Horned Owl That Is Also a Bear', glyph: 'Ω', color: '#b89a6a', hp: 24, atk: 9, xp: 14, essence: 3, arcana: 'verdure', glyphOnly: true, vein: 'folio' },
  almostwhere:   { name: 'the Almost-Where',         glyph: '∅', color: '#b39ddb', hp: 16, atk: 8, xp: 13, essence: 4, arcana: 'umbra', glyphOnly: true, vein: 'folio' },
  dogelsewhere:  { name: 'the Dog That Files Elsewhere', glyph: 'ð', color: '#c9b89a', hp: 12, atk: 6, xp: 10, essence: 3, arcana: 'aether', glyphOnly: true, vein: 'folio' },
  glancetaxes:   { name: 'the Beast Whose Glance Taxes', glyph: '¤', color: '#6a8f5a', hp: 26, atk: 7, xp: 16, essence: 5, arcana: 'verdure', glyphOnly: true, ranged: true, quirk: 'drain', vein: 'folio' },
  flaskleech:    { name: 'the Flask-Leech',          glyph: '¸', color: '#c96a8f', hp: 4,  atk: 5, xp: 6,  essence: 2, arcana: 'rime', glyphOnly: true, quirk: 'drain', vein: 'folio' },

  // ---- ZINE --------------------------------------------------------------
  wanderingtable:{ name: 'the Wandering Table',      glyph: '⊞', color: '#c9a86a', hp: 18, atk: 6, xp: 12, essence: 4, arcana: 'aether', glyphOnly: true, vein: 'zine' },
  typoencounter: { name: 'the Encounter That Was a Typo', glyph: '¿', color: '#9fb0c0', hp: 9, atk: 9, xp: 11, essence: 3, arcana: 'umbra', glyphOnly: true, quirk: 'explode', vein: 'zine' },
  percentilebeast:{ name: 'the Percentile Beast',    glyph: '%', color: '#e8c268', hp: 13, atk: 7, xp: 10, essence: 3, arcana: 'aether', glyphOnly: true, vein: 'zine' },
  errata:        { name: 'the Errata',               glyph: '※', color: '#dfeaf0', hp: 11, atk: 5, xp: 9,  essence: 4, arcana: 'aether', glyphOnly: true, quirk: 'healhit', vein: 'zine' },
  stapledhorror: { name: 'the Stapled Horror',       glyph: '‡', color: '#8a6a4a', hp: 20, atk: 7, xp: 12, essence: 3, arcana: 'verdure', glyphOnly: true, vein: 'zine' },
  lettercol:     { name: 'the Lettercol',            glyph: '¶', color: '#c9a86a', hp: 16, atk: 8, xp: 13, essence: 4, arcana: 'aether', glyphOnly: true, ranged: true, quirk: 'hostile', vein: 'zine' },
  crudzinel:     { name: 'the Crudzine Elemental',   glyph: '▒', color: '#6a5a3a', hp: 22, atk: 6, xp: 11, essence: 3, arcana: 'ember', glyphOnly: true, vein: 'zine' },
  mimeostain:    { name: 'the Mimeograph Stain',     glyph: '░', color: '#c96a8f', hp: 10, atk: 5, xp: 8,  essence: 3, arcana: 'umbra', glyphOnly: true, conductive: true, vein: 'zine' },
  collating:     { name: 'the Collating Horror',     glyph: '☰', color: '#8a6a4a', hp: 24, atk: 7, xp: 14, essence: 4, arcana: 'verdure', glyphOnly: true, vein: 'zine' },
  deadline:      { name: 'the Deadline',             glyph: '⌛', color: '#ff8a3c', hp: 15, atk: 10, xp: 16, essence: 5, arcana: 'ember', glyphOnly: true, quirk: 'drain', vein: 'zine' },
  locelemental:  { name: 'the Letter-of-Comment',    glyph: '✉', color: '#d9c9a3', hp: 12, atk: 6, xp: 10, essence: 3, arcana: 'aether', glyphOnly: true, ranged: true, vein: 'zine' },
  fanzinedrake:  { name: 'the Folio Drake',          glyph: '¥', color: '#c9a86a', hp: 28, atk: 9, xp: 17, essence: 5, arcana: 'ember', glyphOnly: true, vein: 'zine' },
  critfumble:    { name: 'the Critical Fumble',      glyph: '↯', color: '#ff8a8a', hp: 8,  atk: 8, xp: 9,  essence: 2, arcana: 'ember', glyphOnly: true, quirk: 'explode', vein: 'zine' },
  randenc:       { name: 'the Random Encounter',     glyph: '?', color: '#c9d4de', hp: 14, atk: 7, xp: 11, essence: 3, arcana: 'aether', glyphOnly: true, vein: 'zine' },
  wanderingchk:  { name: 'the Wandering Check',      glyph: '⚀', color: '#e8c268', hp: 10, atk: 6, xp: 8,  essence: 2, arcana: 'aether', glyphOnly: true, vein: 'zine' },
  saveordidnt:   { name: 'the Save That Didn\'t',    glyph: '✗', color: '#c96a8f', hp: 13, atk: 9, xp: 12, essence: 3, arcana: 'umbra', glyphOnly: true, vein: 'zine' },
  boxedtext:     { name: 'the Boxed Text',           glyph: '▣', color: '#c9a86a', hp: 16, atk: 4, xp: 9,  essence: 3, arcana: 'aether', glyphOnly: true, rooted: true, vein: 'zine' },
  modulewalks:   { name: 'the Module That Walks',    glyph: '▤', color: '#8a7434', hp: 30, atk: 8, xp: 18, essence: 5, arcana: 'aether', glyphOnly: true, vein: 'zine' },
  mapkey:        { name: 'the Map Key',              glyph: '⚷', color: '#e8c268', hp: 11, atk: 5, xp: 10, essence: 4, arcana: 'aether', glyphOnly: true, vein: 'zine' },
  roamingrumor:  { name: 'the Roaming Rumor',        glyph: '…', color: '#9fb0c0', hp: 7,  atk: 5, xp: 8,  essence: 3, arcana: 'umbra', glyphOnly: true, vein: 'zine' },
  unpainted:     { name: 'the Unpainted Miniature',  glyph: '♙', color: '#c0c8d0', hp: 9,  atk: 6, xp: 7,  essence: 2, arcana: 'rime', glyphOnly: true, vein: 'zine' },
  dicebite:      { name: 'the Dice That Bite',       glyph: '⚄', color: '#ffd76a', hp: 6,  atk: 8, xp: 9,  essence: 3, arcana: 'ember', glyphOnly: true, swarm: true, vein: 'zine' },
  tohitaclark:   { name: 'To-Hit-A-Clerk',           glyph: '†', color: '#c9a86a', hp: 12, atk: 7, xp: 10, essence: 3, arcana: 'aether', glyphOnly: true, vein: 'zine' },
  alignlang:     { name: 'the Alignment Language',   glyph: '☰', color: '#c39bff', hp: 14, atk: 5, xp: 11, essence: 4, arcana: 'aether', glyphOnly: true, quirk: 'hostile', vein: 'zine' },
  leveljoke:     { name: 'the Level Drain That Was a Joke', glyph: '↓', color: '#8a8a92', hp: 15, atk: 6, xp: 13, essence: 4, arcana: 'umbra', glyphOnly: true, quirk: 'drain', vein: 'zine' },
  letterhack:    { name: 'the Letterhack',           glyph: '✎', color: '#c9a86a', hp: 11, atk: 6, xp: 9,  essence: 3, arcana: 'aether', glyphOnly: true, ranged: true, vein: 'zine' },
  dittobeast:    { name: 'the Ditto Beast',          glyph: '▦', color: '#c96a8f', hp: 13, atk: 5, xp: 9,  essence: 3, arcana: 'umbra', glyphOnly: true, swarm: true, vein: 'zine' },
};

Object.assign(JEST_BEASTS, DELVE_BEASTS);

// ===========================================================================
// THE TENTH-FOLD (v6.40) — ~1,040 extra beasts from tools/gen_jest_extra.mjs
// (assay / march / folio / zine each x10), in the same surreal voice, with
// stats cloned from their own vein. Merged BEFORE BEAST_COUNT is taken so
// every counter and the self-check see the whole second bestiary.
// ===========================================================================
for (const id of Object.keys(JEST_BEASTS_EXTRA)) {
  if (Object.prototype.hasOwnProperty.call(JEST_BEASTS, id)) {
    throw new Error('tenth-fold second bestiary collides: ' + id);
  }
}
Object.assign(JEST_BEASTS, JEST_BEASTS_EXTRA);

export const BEAST_COUNT = Object.keys(JEST_BEASTS).length;

export function beastCount() { return BEAST_COUNT; }

export function beastsForVein(vein) {
  return Object.entries(JEST_BEASTS).filter(([, e]) => e.vein === vein);
}

export function beastsForArcana(arc) {
  return Object.keys(JEST_BEASTS).filter((id) => JEST_BEASTS[id].arcana === arc);
}

export function pickJestBeast(rng, ctx = {}) {
  const bag = rng && typeof rng === 'function' ? rng : Math.random;
  const arc = ctx.arcana;
  const keys = arc ? beastsForArcana(arc) : Object.keys(JEST_BEASTS);
  const use = keys.length ? keys : Object.keys(JEST_BEASTS);
  return use[Math.floor(bag() * use.length) % use.length];
}

export function beastSelfCheck() {
  const ids = Object.keys(JEST_BEASTS);
  if (new Set(ids).size !== ids.length) return 'duplicate beast id';
  for (const v of BEAST_VEINS) {
    const n = beastsForVein(v).length;
    if (n < 20) return `vein ${v} only ${n}`;
  }
  if (BEAST_COUNT < 80) return `catalog short (${BEAST_COUNT})`;
  for (const [id, e] of Object.entries(JEST_BEASTS)) {
    const g = e.glyph == null ? '' : String(e.glyph);
    if ([...g].length !== 1) return `glyph ${id}`;
    if (!e.glyphOnly) return `art ${id}`;
  }
  return '';
}
