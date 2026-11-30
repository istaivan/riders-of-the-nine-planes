import { PG } from './polyglot.js';
import { rollProof, describeProof, seededRng, hashKey } from './proof.js';   // v9.50 — PROOF
import { pickJest } from './jests.js';
import {
  BASES_EXTRA,
  MOUNT_BASES_EXTRA,
  EGOS_EXTRA,
  PHIALS_EXTRA,
  WRITS_EXTRA,
  KIT_EXTRA_COUNTS,
} from './kit_extra.js';
import { gearCalled } from './thingnames.js';
import { twinSlotTable, twinList } from './farther.js'; // V1181_FARTHER

// ============================================================================
// THE KIT — eighteen points worn, a lettered pack, and what the First Rider
// left on the nail.
//
// The Guild calls it the Eighteen Points of the Kit: one ordinance per
// fastening. A cavalier is not dressed until the lamp is lit and the reins
// are in hand. The mount has nine — half as many, and not all barding:
// five plates, the cloth, the shoeing, the stirrups, and the seat.
// Listed on the same page, below the rider. Everything else is earned,
// looted, bought from the farrier, or filed for.
//
// The pack holds twenty-three letters. Wear, take off, drop, use. Bonuses
// only seek upward. A sworn piece will not come off except at a Guild Seat.
// ============================================================================

export const PACK_MAX = 23;
export const PACK_LETTERS = 'abcdefghijklmnopqrstuvw';

// Eighteen points. `type` is what an item asks to occupy; two-of slots share a type.
export const SLOTS = [
  { id: 'light',   letter: 'a', type: 'light',  pre: 'as light',          name: 'Light' },
  { id: 'finger1', letter: 'b', type: 'finger', pre: 'on left finger',    name: 'Left ring' },
  { id: 'finger2', letter: 'c', type: 'finger', pre: 'on right finger',   name: 'Right ring' },
  { id: 'neck1',   letter: 'd', type: 'neck',   pre: 'around the neck',   name: 'Gorget' },
  { id: 'neck2',   letter: 'e', type: 'neck',   pre: 'about the throat',  name: 'Pendant' },
  { id: 'body',    letter: 'f', type: 'body',   pre: 'on the body',       name: 'Body' },
  { id: 'head',    letter: 'g', type: 'head',   pre: 'on the head',       name: 'Head' },
  { id: 'legs',    letter: 'h', type: 'legs',   pre: 'on the legs',       name: 'Legs' },
  { id: 'feet',    letter: 'i', type: 'feet',   pre: 'on the feet',       name: 'Feet' },
  { id: 'hands',   letter: 'j', type: 'hands',  pre: 'on the hands',      name: 'Hands' },
  { id: 'arms',    letter: 'k', type: 'arms',   pre: 'on the arms',       name: 'Arms' },
  { id: 'shield',  letter: 'l', type: 'shield', pre: 'as shield',         name: 'Shield' },
  { id: 'cloak',   letter: 'm', type: 'cloak',  pre: 'about the body',    name: 'Cloak' },
  { id: 'waist',   letter: 'n', type: 'waist',  pre: 'about the waist',   name: 'Waist' },
  { id: 'wrist1',  letter: 'o', type: 'wrist',  pre: 'on left wrist',     name: 'Left wrist' },
  { id: 'wrist2',  letter: 'p', type: 'wrist',  pre: 'on right wrist',    name: 'Right wrist' },
  { id: 'wield',   letter: 'q', type: 'wield',  pre: 'wielded',           name: 'Wielded' },
  { id: 'hold',    letter: 'r', type: 'hold',   pre: 'held',              name: 'Held' },
];

export const SLOT_BY_ID = Object.fromEntries(SLOTS.map((s) => [s.id, s]));
export const SLOT_BY_LETTER = Object.fromEntries(SLOTS.map((s) => [s.letter, s]));

// Nine Points of the Saddle — half the rider's eighteen. Same kit page,
// lower half. Numbered 1–9 so a–r stay the rider and T/W/U do not collide.
// Five are barding. The rest are tack: cloth, how they are shod, stirrups, seat.
export const MOUNT_SLOTS = [
  { id: 'chanfron',   letter: '1', type: 'chanfron',   pre: 'on the head',       name: 'Chanfron' },
  { id: 'crinet',     letter: '2', type: 'crinet',     pre: 'along the neck',    name: 'Crinet' },
  { id: 'peytral',    letter: '3', type: 'peytral',    pre: 'across the chest',  name: 'Peytral' },
  { id: 'flanchards', letter: '4', type: 'flanchards', pre: 'on the flanks',     name: 'Flanchards' },
  { id: 'crupper',    letter: '5', type: 'crupper',    pre: 'over the croup',    name: 'Crupper' },
  { id: 'caparison',  letter: '6', type: 'caparison',  pre: 'as caparison',      name: 'Caparison' },
  { id: 'shoes',      letter: '7', type: 'shoes',      pre: 'as the shoeing',    name: 'Shoes' },
  { id: 'stirrups',   letter: '8', type: 'stirrups',   pre: 'as stirrups',       name: 'Stirrups' },
  { id: 'saddle',     letter: '9', type: 'saddle',     pre: 'as the saddle',     name: 'Saddle' },
];

export const MOUNT_SLOT_BY_ID = Object.fromEntries(MOUNT_SLOTS.map((s) => [s.id, s]));
export const MOUNT_SLOT_BY_LETTER = Object.fromEntries(MOUNT_SLOTS.map((s) => [s.letter, s]));

export function isMountSlotType(type) {
  return !!MOUNT_SLOT_BY_ID[type];
}

export function slotById(id) {
  return SLOT_BY_ID[id] || MOUNT_SLOT_BY_ID[id] || null;
}

export const WORN_ROW_COUNT = SLOTS.length + MOUNT_SLOTS.length;

const BASES = {
  light: [
    { kind: 'lamp',     name: 'a brass Guild lamp',     glyph: '~', color: '#ffe08a', bonuses: { light: 2, look: 1 } },
    { kind: 'lantern',  name: 'a plane-lantern',        glyph: '~', color: '#ffd76a', bonuses: { light: 3, look: 2 } },
    { kind: 'emberjar', name: 'an ember-jar',           glyph: '~', color: '#ff8a3c', bonuses: { light: 2, dmg: 1 } },
    { kind: 'coldlamp',  name: 'a cold-lamp',            glyph: '~', color: '#9fd8ff', bonuses: { light: 3, graze: 1 } },
    { kind: 'gloamwick', name: 'a gloam-wick',           glyph: '~', color: '#b39ddb', bonuses: { light: 2, look: 3 } },
    { kind: 'leylamp',   name: 'a ley-lamp',             glyph: '~', color: '#8ce8d8', bonuses: { light: 3, essence: 2 } },
    { kind: 'greenlamp', name: 'a verdure lamp',         glyph: '~', color: '#8fd694', bonuses: { light: 2, ac: 2 } },
    { kind: 'pitchbrand',name: 'a pitch brand',          glyph: '~', color: '#e07a3c', bonuses: { light: 2, dmg: 2 } },
    { kind: 'hoodlamp',  name: 'a hooded lamp',          glyph: '~', color: '#c9a86a', bonuses: { light: 1, hp: 6 } },
  ],
  finger: [
    { kind: 'signet',   name: 'a chapter signet',       glyph: '=', color: '#e8c268', bonuses: { essence: 1 } },
    { kind: 'band',     name: 'an ostler\'s band',      glyph: '=', color: '#c9a86a', bonuses: { hp: 4 } },
    { kind: 'sealring', name: 'a seal-ring',            glyph: '=', color: '#c39bff', bonuses: { pow: 1 } },
    { kind: 'ashring',   name: 'an ash ring',            glyph: '=', color: '#ff8a3c', bonuses: { dmg: 2 } },
    { kind: 'greenring', name: 'a green ring',           glyph: '=', color: '#8fd694', bonuses: { ac: 2 } },
    { kind: 'rimering',  name: 'a rime ring',            glyph: '=', color: '#9fd8ff', bonuses: { graze: 2 } },
    { kind: 'gloamring', name: 'a gloam ring',           glyph: '=', color: '#b39ddb', bonuses: { look: 2 } },
    { kind: 'leyring',   name: 'a ley ring',             glyph: '=', color: '#8ce8d8', bonuses: { essence: 2 } },
    { kind: 'ironring',  name: 'a plain iron ring',      glyph: '=', color: '#b8c0c8', bonuses: { hp: 8 } },
  ],
  neck: [
    { kind: 'gorget',   name: 'a riding gorget',        glyph: '"', color: '#b8c0c8', bonuses: { ac: 1, hp: 4 } },
    { kind: 'torque',   name: 'a house torque',         glyph: '"', color: '#e8c268', bonuses: { essence: 1, pow: 1 } },
    { kind: 'charm',    name: 'a bridle-charm',         glyph: '"', color: '#8fd694', bonuses: { mom: 1 } },
    { kind: 'emberchain',name: 'an ember chain',         glyph: '\"', color: '#ff8a3c', bonuses: { ac: 1, dmg: 2 } },
    { kind: 'greentorc', name: 'a verdure torc',         glyph: '\"', color: '#8fd694', bonuses: { ac: 3 } },
    { kind: 'rimecollar',name: 'a rime collar',          glyph: '\"', color: '#9fd8ff', bonuses: { ac: 1, graze: 2 } },
    { kind: 'gloamcord', name: 'a gloam cord',           glyph: '\"', color: '#b39ddb', bonuses: { look: 3 } },
    { kind: 'leypendant',name: 'a ley pendant',          glyph: '\"', color: '#8ce8d8', bonuses: { essence: 3 } },
  ],
  body: [
    { kind: 'coat',     name: 'a riding-coat',          glyph: '[', color: '#8a6a4a', bonuses: { hp: 8, ac: 1 } },
    { kind: 'cuirass',  name: 'a cavalier\'s cuirass',  glyph: '[', color: '#b8c0c8', bonuses: { hp: 14, ac: 2 } },
    { kind: 'barding',  name: 'a barding-vest',         glyph: '[', color: '#9c8f7a', bonuses: { hp: 10, mom: 1 } },
    { kind: 'scalecoat', name: 'a scale coat',           glyph: '[', color: '#b8c0c8', bonuses: { ac: 5, hp: 10 } },
    { kind: 'emberplate',name: 'ember-plate',            glyph: '[', color: '#ff8a3c', bonuses: { ac: 5, dmg: 3 } },
    { kind: 'barkmail',  name: 'bark-mail',              glyph: '[', color: '#8fd694', bonuses: { ac: 7 } },
    { kind: 'rimemail',  name: 'rime-mail',              glyph: '[', color: '#9fd8ff', bonuses: { ac: 5, graze: 3 } },
    { kind: 'gloamcoat', name: 'a gloam coat',           glyph: '[', color: '#b39ddb', bonuses: { ac: 4, look: 3 } },
    { kind: 'leyharness',name: 'a ley harness',          glyph: '[', color: '#8ce8d8', bonuses: { ac: 4, essence: 3 } },
    { kind: 'ridingcoat',name: 'a heavy riding coat',    glyph: '[', color: '#c9a86a', bonuses: { ac: 4, hp: 16 } },
  ],
  head: [
    { kind: 'burgonet',  name: 'a riding burgonet',     glyph: ']', color: '#b8c0c8', bonuses: { ac: 3, hp: 6 } },
    { kind: 'emberhelm2',name: 'an ember-plate helm',   glyph: ']', color: '#ff8a3c', bonuses: { ac: 2, dmg: 2 } },
    { kind: 'rimehelm',  name: 'a rime helm',           glyph: ']', color: '#9fd8ff', bonuses: { ac: 3, graze: 2 } },
    { kind: 'greencoif', name: 'a coif of bound withies', glyph: ']', color: '#8fd694', bonuses: { ac: 4 } },
    { kind: 'gloamhood', name: 'a gloaming hood',       glyph: ']', color: '#b39ddb', bonuses: { look: 3, ac: 1 } },
    { kind: 'leycircle', name: 'a ley circlet',         glyph: ']', color: '#8ce8d8', bonuses: { pow: 2, essence: 2 } },
    { kind: 'clerkcap',  name: 'an under-clerk cap',    glyph: ']', color: '#c9a86a', bonuses: { essence: 2, look: 1 } },
    { kind: 'listshelm', name: 'a helm off the sand',   glyph: ']', color: '#d7dee6', bonuses: { ac: 4, hp: 8 }, lore: 'Somebody lost a course in this. It was mended and sold.' },
    { kind: 'cap',      name: 'a chapter cap',          glyph: ']', color: '#6a5a3a', bonuses: { look: 1 } },
    { kind: 'farvisor', name: 'a far-seeing visor',     glyph: ']', color: '#dff4ff', bonuses: { sight: 2, ac: 1 } },   // V1155_SIGHT
    { kind: 'hawkcirclet', name: 'a hawk\'s circlet',  glyph: ']', color: '#e8c268', bonuses: { sight: 3 } },
    { kind: 'helm',     name: 'a riding helm',          glyph: ']', color: '#b8c0c8', bonuses: { ac: 1, hp: 4 } },
    { kind: 'circlet',  name: 'a plane-circlet',        glyph: ']', color: '#9fd8ff', bonuses: { pow: 1, look: 1 } },
    { kind: 'emberhelm', name: 'an ember helm',          glyph: ']', color: '#ff8a3c', bonuses: { ac: 3, dmg: 2 } },
    { kind: 'barkhood',  name: 'a bark hood',            glyph: ']', color: '#8fd694', bonuses: { ac: 4 } },
    { kind: 'rimehelm',  name: 'a rime helm',            glyph: ']', color: '#9fd8ff', bonuses: { ac: 3, graze: 2 } },
    { kind: 'gloamhood', name: 'a gloam hood',           glyph: ']', color: '#b39ddb', bonuses: { ac: 2, look: 3 } },
    { kind: 'leycirclet',name: 'a ley circlet',          glyph: ']', color: '#8ce8d8', bonuses: { ac: 2, essence: 3 } },
  ],
  legs: [
    { kind: 'emberchaus', name: 'ember chausses',       glyph: '{', color: '#ff8a3c', bonuses: { ac: 3, dmg: 1 } },
    { kind: 'rimechaus',  name: 'rime chausses',        glyph: '{', color: '#9fd8ff', bonuses: { ac: 3, graze: 2 } },
    { kind: 'barkgreave', name: 'bark greaves',         glyph: '{', color: '#8fd694', bonuses: { ac: 5 } },
    { kind: 'gloamhose',  name: 'gloam-cut hose',       glyph: '{', color: '#b39ddb', bonuses: { ac: 2, look: 2 } },
    { kind: 'leyhose',    name: 'ley-stitched hose',    glyph: '{', color: '#8ce8d8', bonuses: { ac: 2, essence: 2 } },
    { kind: 'chaps',    name: 'riding chaps',           glyph: '(', color: '#8a6a4a', bonuses: { hp: 4 } },
    { kind: 'greaves',  name: 'pair of greaves',        glyph: '(', color: '#b8c0c8', bonuses: { ac: 1, hp: 6 } },
    { kind: 'emberchaus',name: 'ember chausses',         glyph: '(', color: '#ff8a3c', bonuses: { ac: 3, dmg: 1 } },
    { kind: 'barkgreave',name: 'bark greaves',           glyph: '(', color: '#8fd694', bonuses: { ac: 4 } },
    { kind: 'rimegreave',name: 'rime greaves',           glyph: '(', color: '#9fd8ff', bonuses: { ac: 3, graze: 2 } },
    { kind: 'leygreave', name: 'ley greaves',            glyph: '(', color: '#8ce8d8', bonuses: { ac: 2, essence: 2 } },
  ],
  feet: [
    { kind: 'saltwader',  name: 'salt-march waders',    glyph: '(', color: '#9fd8ff', bonuses: { mom: 1, ac: 1 } },
    { kind: 'ashgreave',  name: 'ash-walker greaves',   glyph: '(', color: '#ff8a3c', bonuses: { ac: 3, dmg: 1 } },
    { kind: 'rootsandal', name: 'root-bound sandals',   glyph: '(', color: '#8fd694', bonuses: { mom: 2 } },
    { kind: 'gloamsole',  name: 'gloam-soles',          glyph: '(', color: '#b39ddb', bonuses: { mom: 1, look: 2 }, lore: 'The lamplighters wear these and do not say where they get them.' },
    { kind: 'leyshod',    name: 'ley-shod boots',       glyph: '(', color: '#8ce8d8', bonuses: { mom: 1, essence: 2 } },
    { kind: 'cogtread',   name: 'cog-waste treads',     glyph: '(', color: '#c9a86a', bonuses: { ac: 2, mom: 1 } },
    { kind: 'boots',    name: 'a pair of riding boots', glyph: ']', color: '#6a4a2a', bonuses: { mom: 1 } },
    { kind: 'spurs',    name: 'a pair of war-spurs',    glyph: ']', color: '#c9a86a', bonuses: { mom: 1, dmg: 1 } },
    { kind: 'emberboot', name: 'ember boots',            glyph: '(', color: '#ff8a3c', bonuses: { ac: 1, dmg: 1 } },
    { kind: 'barkboot',  name: 'bark boots',             glyph: '(', color: '#8fd694', bonuses: { ac: 3 } },
    { kind: 'rimeboot',  name: 'rime boots',             glyph: '(', color: '#9fd8ff', bonuses: { ac: 1, graze: 2 } },
    { kind: 'gloamboot', name: 'gloam boots',            glyph: '(', color: '#b39ddb', bonuses: { look: 2, ac: 1 } },
    { kind: 'leyboot',   name: 'ley boots',              glyph: '(', color: '#8ce8d8', bonuses: { mom: 1, essence: 1 } },
  ],
  hands: [
    { kind: 'bridleglove', name: 'bridle gloves',       glyph: '}', color: '#8a6a4a', bonuses: { mom: 1, graze: 1 } },
    { kind: 'emberguant',  name: 'ember gauntlets',     glyph: '}', color: '#ff8a3c', bonuses: { dmg: 3 } },
    { kind: 'rimeguant',   name: 'rime gauntlets',      glyph: '}', color: '#9fd8ff', bonuses: { ac: 2, graze: 2 } },
    { kind: 'withygrip',   name: 'withy grips',         glyph: '}', color: '#8fd694', bonuses: { ac: 3 } },
    { kind: 'clerkmitt',   name: 'filing-clerk mitts',  glyph: '}', color: '#c9a86a', bonuses: { essence: 2 }, lore: 'Ink to the second knuckle. The Bureau does not provide.' },
    { kind: 'leyglove',    name: 'ley-thread gloves',   glyph: '}', color: '#8ce8d8', bonuses: { pow: 2 } },
    { kind: 'gloves',   name: 'riding gloves',          glyph: '}', color: '#8a6a4a', bonuses: { graze: 1 } },
    { kind: 'gauntlets',name: 'a pair of gauntlets',    glyph: '}', color: '#b8c0c8', bonuses: { ac: 1, dmg: 1 } },
    { kind: 'embergaunt',name: 'ember gauntlets',        glyph: '(', color: '#ff8a3c', bonuses: { ac: 1, dmg: 3 } },
    { kind: 'barkglove', name: 'bark gloves',            glyph: '(', color: '#8fd694', bonuses: { ac: 3 } },
    { kind: 'rimegaunt', name: 'rime gauntlets',         glyph: '(', color: '#9fd8ff', bonuses: { ac: 1, graze: 3 } },
    { kind: 'leyglove',  name: 'ley gloves',             glyph: '(', color: '#8ce8d8', bonuses: { essence: 2, dmg: 1 } },
  ],
  arms: [
    { kind: 'bracers',  name: 'a pair of bracers',      glyph: '{', color: '#9c8f7a', bonuses: { ac: 1 } },
    { kind: 'vambrace', name: 'a charge-vambrace',      glyph: '{', color: '#e8c268', bonuses: { dmg: 1, mom: 1 } },
    { kind: 'emberbrace',name: 'ember bracers',          glyph: '(', color: '#ff8a3c', bonuses: { ac: 2, dmg: 2 } },
    { kind: 'barkbrace', name: 'bark bracers',           glyph: '(', color: '#8fd694', bonuses: { ac: 4 } },
    { kind: 'rimebrace', name: 'rime bracers',           glyph: '(', color: '#9fd8ff', bonuses: { ac: 2, graze: 2 } },
    { kind: 'gloambrace',name: 'gloam bracers',          glyph: '(', color: '#b39ddb', bonuses: { ac: 1, look: 3 } },
  ],
  shield: [
    { kind: 'buckler',  name: 'a buckler',              glyph: ')', color: '#c9a86a', bonuses: { ac: 1 } },
    { kind: 'heater',   name: 'a heater',               glyph: ')', color: '#b8c0c8', bonuses: { ac: 2, hp: 4 } },
    { kind: 'kite',     name: 'a kite of the chapter',  glyph: ')', color: '#e8c268', bonuses: { ac: 2, essence: 1 } },
    { kind: 'embershield',name: 'an ember shield',       glyph: ')', color: '#ff8a3c', bonuses: { ac: 4, dmg: 2 } },
    { kind: 'barkshield', name: 'a bark shield',         glyph: ')', color: '#8fd694', bonuses: { ac: 6 } },
    { kind: 'rimeshield', name: 'a rime shield',         glyph: ')', color: '#9fd8ff', bonuses: { ac: 4, graze: 3 } },
    { kind: 'gloamshield',name: 'a gloam shield',        glyph: ')', color: '#b39ddb', bonuses: { ac: 3, look: 3 } },
    { kind: 'leyshield',  name: 'a ley shield',          glyph: ')', color: '#8ce8d8', bonuses: { ac: 3, essence: 3 } },
    { kind: 'oakshield',  name: 'a plain oak shield',    glyph: ')', color: '#c9a86a', bonuses: { ac: 3, hp: 12 } },
  ],
  cloak: [
    { kind: 'cloak',    name: 'a riding cloak',         glyph: '(', color: '#4a3a5a', bonuses: { ac: 1, look: 1 } },
    { kind: 'duster',   name: 'a March duster',         glyph: '(', color: '#7a6a4a', bonuses: { hp: 6 } },
    { kind: 'mantle',   name: 'a house-mantle',         glyph: '(', color: '#c39bff', bonuses: { pow: 1, essence: 1 } },
    { kind: 'embercloak',name: 'an ember cloak',         glyph: '(', color: '#ff8a3c', bonuses: { ac: 1, dmg: 2 } },
    { kind: 'barkcloak', name: 'a bark cloak',           glyph: '(', color: '#8fd694', bonuses: { ac: 3 } },
    { kind: 'rimecloak', name: 'a rime cloak',           glyph: '(', color: '#9fd8ff', bonuses: { ac: 1, graze: 2 } },
    { kind: 'gloamcloak',name: 'a gloam cloak',          glyph: '(', color: '#b39ddb', bonuses: { look: 4 } },
    { kind: 'leycloak',  name: 'a ley cloak',            glyph: '(', color: '#8ce8d8', bonuses: { essence: 3, mom: 1 } },
  ],
  waist: [
    { kind: 'belt',     name: 'a sword-belt',           glyph: '-', color: '#6a4a2a', bonuses: { dmg: 1 } },
    { kind: 'sash',     name: 'a Guild sash',           glyph: '-', color: '#e8c268', bonuses: { essence: 1 } },
    { kind: 'emberbelt', name: 'an ember belt',          glyph: '(', color: '#ff8a3c', bonuses: { dmg: 2, hp: 4 } },
    { kind: 'barkbelt',  name: 'a bark belt',            glyph: '(', color: '#8fd694', bonuses: { ac: 3 } },
    { kind: 'rimebelt',  name: 'a rime belt',            glyph: '(', color: '#9fd8ff', bonuses: { graze: 3 } },
    { kind: 'leybelt',   name: 'a ley belt',             glyph: '(', color: '#8ce8d8', bonuses: { essence: 3 } },
  ],
  wrist: [
    { kind: 'cuff',     name: 'a leather cuff',         glyph: '=', color: '#8a6a4a', bonuses: { graze: 1 } },
    { kind: 'manacle',  name: 'a stanchion-manacle',    glyph: '=', color: '#8a8a92', bonuses: { ac: 1 } },
    { kind: 'emberband', name: 'an ember wristband',     glyph: '=', color: '#ff8a3c', bonuses: { dmg: 2 } },
    { kind: 'barkband',  name: 'a bark wristband',       glyph: '=', color: '#8fd694', bonuses: { ac: 2 } },
    { kind: 'rimeband',  name: 'a rime wristband',       glyph: '=', color: '#9fd8ff', bonuses: { graze: 2 } },
    { kind: 'gloamband', name: 'a gloam wristband',      glyph: '=', color: '#b39ddb', bonuses: { look: 2 } },
  ],
  wield: [
    { kind: 'crop',     name: 'a hunting crop',         glyph: '/', color: '#8a6a4a', bonuses: { mom: 1 } },
    { kind: 'saber',    name: 'a cavalry saber',        glyph: '|', color: '#c0c8d0', bonuses: { dmg: 2 } },
    { kind: 'lance',    name: 'a riding lance',         glyph: '\\', color: '#d9c9a3', bonuses: { dmg: 3, mom: 1 } },
    { kind: 'emberlance',name: 'an ember lance',         glyph: '/', color: '#ff8a3c', bonuses: { dmg: 7 } },
    { kind: 'barkspear', name: 'a bark spear',           glyph: '/', color: '#8fd694', bonuses: { dmg: 4, ac: 3 } },
    { kind: 'rimelance', name: 'a rime lance',           glyph: '/', color: '#9fd8ff', bonuses: { dmg: 5, graze: 3 } },
    { kind: 'gloamblade',name: 'a gloam blade',          glyph: '/', color: '#b39ddb', bonuses: { dmg: 5, look: 2 } },
    { kind: 'leylance',  name: 'a ley lance',            glyph: '/', color: '#8ce8d8', bonuses: { dmg: 4, essence: 3 } },
    { kind: 'warlance',  name: 'a plain war lance',      glyph: '/', color: '#c9a86a', bonuses: { dmg: 5, hp: 10 } },
    { kind: 'sabre',     name: 'a cavalry sabre',        glyph: '/', color: '#b8c0c8', bonuses: { dmg: 6, mom: 1 } },
    { kind: 'poleaxe',   name: 'a poleaxe',              glyph: '/', color: '#9c8f7a', bonuses: { dmg: 8, ac: -1 } },
  ],
  hold: [
    { kind: 'reins',    name: 'a pair of plain reins',  glyph: '~', color: '#8a6a4a', bonuses: { mom: 1 } },
    { kind: 'banner',   name: 'a house banner',         glyph: 'P', color: '#e8c268', bonuses: { essence: 1, pow: 1 } },
    { kind: 'bit',      name: 'a trailblazer\'s bit',   glyph: '~', color: '#ffd76a', bonuses: { mom: 1 } },
    { kind: 'emberhorn', name: 'an ember horn',          glyph: '?', color: '#ff8a3c', bonuses: { dmg: 2, look: 1 } },
    { kind: 'greenchart',name: 'a verdure chart',        glyph: '?', color: '#8fd694', bonuses: { ac: 2, look: 1 } },
    { kind: 'rimeglass', name: 'a rime glass',           glyph: '?', color: '#9fd8ff', bonuses: { graze: 2, look: 2 } },
    { kind: 'gloamlens', name: 'a gloam lens',           glyph: '?', color: '#b39ddb', bonuses: { look: 4 } },
    { kind: 'leytoken',  name: 'a ley token',            glyph: '?', color: '#8ce8d8', bonuses: { essence: 4 } },
    // ---- v2.24: LAUNCHERS ---------------------------------------------------
    // The missile lineage of the 1980s crawlers, reflavoured: a launcher plus
    // matching AMMO, each launcher multiplying its own ammo type. Held rather
    // than wielded, because a cavalier's hand is for the lance — which makes
    // "bow or shield" a real decision rather than a free slot.
    { kind: 'sling',    name: 'a leather sling',        glyph: '}', color: '#c9a86a',
      launcher: 'shot',  mult: 2, bonuses: { dmg: 1 } },
    { kind: 'huntbow',  name: 'a hunting bow',          glyph: '}', color: '#b89a6a',
      launcher: 'arrow', mult: 2, bonuses: { dmg: 2 } },
    { kind: 'warbow',   name: 'a war bow',              glyph: '}', color: '#d9a06a',
      launcher: 'arrow', mult: 3, bonuses: { dmg: 3 } },
    { kind: 'latch',    name: 'a latch-bow',            glyph: '}', color: '#b8c0c8',
      launcher: 'bolt',  mult: 3, bonuses: { dmg: 2, ac: 1 } },
    { kind: 'windlass', name: 'a windlass crossbow',    glyph: '}', color: '#9c8f7a',
      launcher: 'bolt',  mult: 4, bonuses: { dmg: 3 } },
    { kind: 'emberbow', name: 'an ember bow',           glyph: '}', color: '#ff8a3c',
      launcher: 'arrow', mult: 3, bonuses: { dmg: 4 } },
    { kind: 'rimebow',  name: 'a rime bow',             glyph: '}', color: '#9fd8ff',
      launcher: 'arrow', mult: 3, bonuses: { dmg: 2, graze: 2 } },
    // v6.38 — THE BLOWGUN. The fourth ammo kind (`dart`) had sat in AMMO
    // since v2.24 with `thrown: true` and no way to throw it, and no launcher
    // that took it — pure dormant. A blowgun is the Umoria classic that makes
    // darts a real missile line: quiet, cheap, and the weakest of the four,
    // which is exactly why the weakest ammo should be the one with no arc.
    { kind: 'blowgun', name: 'a blowgun',               glyph: '}', color: '#7a9a6a',
      launcher: 'dart',  mult: 1, bonuses: { dmg: 1 } },
    // ---- NAPHTHA THROWERS & INCENDIARY PROJECTORS ----
    { kind: 'pot_sling',      name: 'a leather pot-sling',      glyph: '}', color: '#ff6a20',
      launcher: 'quick_naphtha', mult: 3, naphtha: 'quick', bonuses: { dmg: 4 } },
    { kind: 'cheirosiphon',   name: 'a brass cheirosiphon',     glyph: '}', color: '#ffd700',
      launcher: 'siphon_fuel',   mult: 4, naphtha: 'siphon', bonuses: { dmg: 6 } },
    { kind: 'vitriol_mortar', name: 'a vitriol mortar',         glyph: '}', color: '#2ecc71',
      launcher: 'vitriol_grenado', mult: 3, naphtha: 'vitriol', bonuses: { dmg: 5 } },
    { kind: 'sun_projector',  name: 'a solar projector',       glyph: '}', color: '#fff59d',
      launcher: 'sun_naphtha',   mult: 5, naphtha: 'sun', bonuses: { dmg: 7 } },
    { kind: 'void_siphon',    name: 'a void siphon',            glyph: '}', color: '#b58fff',
      launcher: 'void_naphtha',  mult: 4, naphtha: 'void', bonuses: { dmg: 6 } },
  ],
};

const MOUNT_BASES = {
  chanfron: [
    { kind: 'chanfron', name: 'a leather chanfron',     glyph: ']', color: '#8a6a4a', bonuses: { ac: 1 } },
    { kind: 'chanfron', name: 'a steel chanfron',       glyph: ']', color: '#b8c0c8', bonuses: { ac: 2, hp: 4 } },
    { kind: 'chanfron', name: 'an ember chanfron',       glyph: ']', color: '#ff8a3c', bonuses: { ac: 2, dmg: 2 } },
    { kind: 'chanfron', name: 'a bark chanfron',         glyph: ']', color: '#8fd694', bonuses: { ac: 4 } },
    { kind: 'chanfron', name: 'a rime chanfron',         glyph: ']', color: '#9fd8ff', bonuses: { ac: 2, graze: 2 } },
    { kind: 'chanfron', name: 'a gloam chanfron',        glyph: ']', color: '#b39ddb', bonuses: { ac: 1, look: 3 } },
    { kind: 'chanfron', name: 'a ley chanfron',          glyph: ']', color: '#8ce8d8', bonuses: { ac: 1, essence: 3 } },
  ],
  crinet: [
    { kind: 'crinet',   name: 'a mail crinet',          glyph: '"', color: '#b8c0c8', bonuses: { ac: 1, hp: 4 } },
    { kind: 'crinet',   name: 'a plated crinet',        glyph: '"', color: '#c0c8d0', bonuses: { ac: 2 } },
    { kind: 'crinet',   name: 'an ember crinet',         glyph: ']', color: '#ff8a3c', bonuses: { ac: 2, dmg: 2 } },
    { kind: 'crinet',   name: 'a bark crinet',           glyph: ']', color: '#8fd694', bonuses: { ac: 4 } },
    { kind: 'crinet',   name: 'a rime crinet',           glyph: ']', color: '#9fd8ff', bonuses: { ac: 2, graze: 2 } },
    { kind: 'crinet',   name: 'a ley crinet',            glyph: ']', color: '#8ce8d8', bonuses: { ac: 1, essence: 3 } },
  ],
  peytral: [
    { kind: 'peytral',  name: 'a leather peytral',      glyph: '[', color: '#8a6a4a', bonuses: { hp: 8, ac: 1 } },
    { kind: 'peytral',  name: 'a plate peytral',        glyph: '[', color: '#b8c0c8', bonuses: { hp: 14, ac: 2 } },
    { kind: 'peytral',  name: 'an ember peytral',        glyph: ']', color: '#ff8a3c', bonuses: { ac: 3, dmg: 3 } },
    { kind: 'peytral',  name: 'a bark peytral',          glyph: ']', color: '#8fd694', bonuses: { ac: 6 } },
    { kind: 'peytral',  name: 'a rime peytral',          glyph: ']', color: '#9fd8ff', bonuses: { ac: 3, graze: 3 } },
    { kind: 'peytral',  name: 'a gloam peytral',         glyph: ']', color: '#b39ddb', bonuses: { ac: 2, look: 3 } },
    { kind: 'peytral',  name: 'a ley peytral',           glyph: ']', color: '#8ce8d8', bonuses: { ac: 2, essence: 3 } },
  ],
  flanchards: [
    { kind: 'flanchards', name: 'leather flanchards',   glyph: '{', color: '#8a6a4a', bonuses: { ac: 1, hp: 4 } },
    { kind: 'flanchards', name: 'steel flanchards',     glyph: '{', color: '#b8c0c8', bonuses: { ac: 2, hp: 6 } },
    { kind: 'flanchards', name: 'ember flanchards',      glyph: ']', color: '#ff8a3c', bonuses: { ac: 2, dmg: 2 } },
    { kind: 'flanchards', name: 'bark flanchards',       glyph: ']', color: '#8fd694', bonuses: { ac: 4 } },
    { kind: 'flanchards', name: 'rime flanchards',       glyph: ']', color: '#9fd8ff', bonuses: { ac: 2, graze: 2 } },
    { kind: 'flanchards', name: 'ley flanchards',        glyph: ']', color: '#8ce8d8', bonuses: { ac: 1, essence: 2 } },
  ],
  crupper: [
    { kind: 'crupper',  name: 'a leather crupper',      glyph: '(', color: '#8a6a4a', bonuses: { hp: 6 } },
    { kind: 'crupper',  name: 'a plated crupper',       glyph: '(', color: '#b8c0c8', bonuses: { hp: 8, ac: 1 } },
    { kind: 'crupper',  name: 'an ember crupper',        glyph: ']', color: '#ff8a3c', bonuses: { ac: 2, dmg: 1 } },
    { kind: 'crupper',  name: 'a bark crupper',          glyph: ']', color: '#8fd694', bonuses: { ac: 4 } },
    { kind: 'crupper',  name: 'a rime crupper',          glyph: ']', color: '#9fd8ff', bonuses: { ac: 2, graze: 2 } },
    { kind: 'crupper',  name: 'a gloam crupper',         glyph: ']', color: '#b39ddb', bonuses: { ac: 1, look: 2 } },
  ],
  caparison: [
    { kind: 'caparison', name: 'a chapter caparison',   glyph: '(', color: '#6a5a3a', bonuses: { ac: 1, look: 1 } },
    { kind: 'seercaparison', name: 'a seer\'s caparison', glyph: '(', color: '#dff4ff', bonuses: { sight: 2 } },   // V1155_SIGHT — the beast looks where you have not yet
    { kind: 'caparison', name: 'a house caparison',     glyph: '(', color: '#e8c268', bonuses: { essence: 1, hp: 4 } },
    { kind: 'caparison', name: 'an ember caparison',     glyph: '(', color: '#ff8a3c', bonuses: { dmg: 3 } },
    { kind: 'caparison', name: 'a verdure caparison',    glyph: '(', color: '#8fd694', bonuses: { ac: 3 } },
    { kind: 'caparison', name: 'a rime caparison',       glyph: '(', color: '#9fd8ff', bonuses: { graze: 3 } },
    { kind: 'caparison', name: 'a gloam caparison',      glyph: '(', color: '#b39ddb', bonuses: { look: 4 } },
    { kind: 'caparison', name: 'a ley caparison',        glyph: '(', color: '#8ce8d8', bonuses: { essence: 4 } },
  ],
  shoes: [
    { kind: 'shoes', name: 'a set of road-shoes',     glyph: ']', color: '#8a8a92', bonuses: { mom: 1 } },
    { kind: 'shoes', name: 'a set of charge-shoes',   glyph: ']', color: '#c9a86a', bonuses: { mom: 1, dmg: 1 } },
    { kind: 'shoes', name: 'a set of frost-caulks',   glyph: ']', color: '#bfe9ff', bonuses: { mom: 1, ac: 1 } },
    { kind: 'shoes', name: 'a set of ember-nails',    glyph: ']', color: '#ff8a3c', bonuses: { mom: 1, dmg: 1 } },
    { kind: 'shoes', name: 'a set of salt-cups',      glyph: ']', color: '#7fd0c4', bonuses: { mom: 1, look: 1 } },
    { kind: 'shoes', name: 'a set of cog-cleats',     glyph: ']', color: '#d9a441', bonuses: { mom: 1, graze: 1 } },
    { kind: 'shoes', name: 'a set of hush-felt',      glyph: ']', color: '#a8b8ff', bonuses: { look: 2 } },
    { kind: 'shoes', name: 'a set of nail-shoes',     glyph: ']', color: '#ff5fb0', bonuses: { ac: 1, pow: 1 } },
    { kind: 'shoes',    name: 'ember shoes',             glyph: ';', color: '#ff8a3c', bonuses: { dmg: 2, mom: 1 } },
    { kind: 'shoes',    name: 'bark shoes',              glyph: ';', color: '#8fd694', bonuses: { ac: 3 } },
    { kind: 'shoes',    name: 'rime shoes',              glyph: ';', color: '#9fd8ff', bonuses: { graze: 3 } },
    { kind: 'shoes',    name: 'ley shoes',               glyph: ';', color: '#8ce8d8', bonuses: { mom: 1, essence: 2 } },
  ],
  stirrups: [
    { kind: 'stirrups', name: 'a pair of chapter irons',   glyph: '=', color: '#8a6a4a', bonuses: { mom: 1 } },
    { kind: 'stirrups', name: 'a pair of tourney stirrups', glyph: '=', color: '#e8c268', bonuses: { mom: 1, dmg: 1 } },
    { kind: 'stirrups', name: 'a pair of closed cups',     glyph: '=', color: '#b8c0c8', bonuses: { ac: 1, hp: 4 } },
    { kind: 'stirrups', name: 'a pair of long-shanks',     glyph: '=', color: '#c9a86a', bonuses: { mom: 2 } },
    { kind: 'stirrups', name: 'ember stirrups',          glyph: '=', color: '#ff8a3c', bonuses: { dmg: 3 } },
    { kind: 'stirrups', name: 'bark stirrups',           glyph: '=', color: '#8fd694', bonuses: { ac: 3 } },
    { kind: 'stirrups', name: 'rime stirrups',           glyph: '=', color: '#9fd8ff', bonuses: { graze: 3 } },
    { kind: 'stirrups', name: 'ley stirrups',            glyph: '=', color: '#8ce8d8', bonuses: { mom: 1, essence: 2 } },
  ],
  saddle: [
    { kind: 'saddle',   name: 'a chapter saddle',       glyph: '~', color: '#8a6a4a', bonuses: { mom: 1 } },
    { kind: 'saddle',   name: 'a campaign saddle',      glyph: '~', color: '#6a4a2a', bonuses: { mom: 1, hp: 4 } },
    { kind: 'saddle',   name: 'a war-saddle',           glyph: '~', color: '#b8c0c8', bonuses: { mom: 1, dmg: 1, ac: 1 } },
    { kind: 'saddle',   name: 'an ember saddle',         glyph: '_', color: '#ff8a3c', bonuses: { ac: 1, dmg: 3 } },
    { kind: 'saddle',   name: 'a verdure saddle',        glyph: '_', color: '#8fd694', bonuses: { ac: 4 } },
    { kind: 'saddle',   name: 'a rime saddle',           glyph: '_', color: '#9fd8ff', bonuses: { ac: 1, graze: 3 } },
    { kind: 'saddle',   name: 'a gloam saddle',          glyph: '_', color: '#b39ddb', bonuses: { look: 3 } },
    { kind: 'saddle',   name: 'a ley saddle',            glyph: '_', color: '#8ce8d8', bonuses: { mom: 1, essence: 3 } },
  ],
};

// How they are shod follows the plane. The farrier will not put frost-caulks
// on the Steppe unless you bring your own.
const FAM_CODE = {
  material: 0, verdant: 1, frost: 2, salt: 3, fire: 4, kiln: 5,
  cog: 6, bureau: 7, gilded: 8, void: 9, nodes: 10, shadow: 11,
  under: 12, seal: 13, caverns: 14,
};

const PHIALS = [
  { kind: 'phial', name: 'a phial of vigor',     glyph: '!', color: '#8fd694', use: { heal: 18 } },
  { kind: 'phial', name: 'a phial of career',    glyph: '!', color: '#66e0ff', use: { enthusiasm: 10, mom: 2 } },
  { kind: 'phial', name: 'a phial of the gallop',glyph: '!', color: '#e8c268', use: { haste: 8 } },
];

const WRITS = [
  { kind: 'writ', name: 'a writ of unveiling', glyph: '?', color: '#cfe0ff', use: { seeking: 10 } },
  { kind: 'writ', name: 'a stipend-writ',      glyph: '?', color: '#e8c268', use: { essence: 5 } },
  { kind: 'writ', name: 'a score-writ',        glyph: '?', color: '#ffd76a', use: { score: 80 } },
];

const EGOS = [
  { tag: 'of the Gallop',      bonuses: { mom: 1 } },
  { tag: 'of the Seal',        bonuses: { pow: 1 } },
  { tag: 'of the Chapter',     bonuses: { hp: 6 } },
  { tag: 'of the First Charge',bonuses: { dmg: 1 } },
  { tag: 'Who Keeps Heading',  bonuses: { mom: 1, graze: 1 } },
  { tag: 'of the Head of the Nail', bonuses: { look: 1, pow: 1 } },
];

// ============================================================================
// THE TENTH-FOLD (v6.40) — the generated catalog merges in here.
//
// tools/gen_kit_extra.mjs emits kit_extra.js: ~1,350 new rider bases, ~600
// new mount bases, 59 egos, 27 phials and 27 writs. Every new base CLONES the
// stat template of an existing same-slot, same-family entry, so the wave is
// pure variety — the balance arithmetic is the balance arithmetic that
// shipped. Append-only: existing indices (shoe FAM_CODE lookups, the gratis
// tier-0 tack, plainTiers scans, startingKit's [0] picks) are untouched.
// ============================================================================
for (const slot of Object.keys(BASES_EXTRA)) BASES[slot].push(...BASES_EXTRA[slot]);
for (const slot of Object.keys(MOUNT_BASES_EXTRA)) MOUNT_BASES[slot].push(...MOUNT_BASES_EXTRA[slot]);
EGOS.push(...EGOS_EXTRA);
PHIALS.push(...PHIALS_EXTRA);
WRITS.push(...WRITS_EXTRA);
twinSlotTable(BASES); // V1181_FARTHER
twinSlotTable(MOUNT_BASES);
twinList(EGOS, 'tag', 'egos');
twinList(PHIALS, 'name', 'phials');
twinList(WRITS, 'name', 'writs');
// KIT_EXTRA_COUNTS imported so the generator's report stays reachable and a
// tree-shaker cannot drop the merge as "unused" — the push loops above do the
// real work; this line pins the import for audits that count it.
void KIT_EXTRA_COUNTS;

export const RELIC_ITEMS = {
  trailblazer: {
    slotType: 'hold', kind: 'bit', name: "the Trailblazer's Bit",
    glyph: '~', color: '#ffd76a', relic: 'trailblazer',
    bonuses: { mom: 1 }, note: '+1 max SPEED', unique: true,
  },
  frostplate: {
    slotType: 'body', kind: 'barding', name: 'the Rimeplate Barding',
    glyph: '[', color: '#bfe9ff', relic: 'frostplate',
    bonuses: { hp: 18, ac: 1 }, note: '+18 max HP', unique: true,
  },
  warspur: {
    slotType: 'feet', kind: 'spurs', name: 'the War-Spur',
    glyph: ']', color: '#e8c268', relic: 'warspur',
    bonuses: { pow: 2, mom: 1 }, note: '+2 spell power', unique: true,
  },
  olive: {
    slotType: 'neck', kind: 'charm', name: 'the Olive-Branch Charm',
    glyph: '"', color: '#8fd694', relic: 'olive',
    bonuses: { essence: 2 }, note: '+40% kill essence', unique: true,
  },
  wingtip: {
    slotType: 'cloak', kind: 'cloak', name: 'the Wingtip Sigil',
    glyph: '(', color: '#9fd8ff', relic: 'wingtip',
    bonuses: { graze: 2 }, note: 'residual charge +1 round', unique: true,
  },
  nightowl: {
    slotType: 'head', kind: 'circlet', name: 'the Owl of the Small Hours',
    glyph: ']', color: '#c39bff', relic: 'nightowl',
    bonuses: { look: 2 }, note: 'sense secrets @3 tiles', unique: true,
  },
  divining: {
    slotType: 'hold', kind: 'reins', name: 'the Divining Bridle',
    glyph: '~', color: '#ffe08a', relic: 'divining',
    bonuses: { look: 2 }, note: 'reveals all secret walls', unique: true,
  },
  hawkeye: {
    slotType: 'head', kind: 'helm', name: 'the Hawkeye Martingale',
    glyph: ']', color: '#ffe08a', relic: 'hawkeye',
    bonuses: { look: 3 }, note: 'look names what it sees, farther', unique: true,
  },
  tinning: {
    slotType: 'waist', kind: 'belt', name: 'a tinning kit',
    glyph: '-', color: '#c9a86a', relic: 'tinning',
    bonuses: {}, note: 'offal becomes a tripe ration', unique: true,
  },
};

let _uid = 1;
function uid() { return `kit-${Date.now().toString(36)}-${_uid++}`; }

function bag(rng) {
  return rng && typeof rng === 'function' ? rng : Math.random;
}

function pick(rng, arr) {
  return arr[Math.floor(bag(rng)() * arr.length) % arr.length];
}

function mergeBonus(a, b) {
  const out = Object.assign({}, a || {});
  for (const [k, v] of Object.entries(b || {})) out[k] = (out[k] | 0) + (v | 0);
  return out;
}

export function emptyWorn() {
  const w = {};
  for (const s of SLOTS) w[s.id] = null;
  return w;
}

export function emptyBardingWorn() {
  const w = {};
  for (const s of MOUNT_SLOTS) w[s.id] = null;
  return w;
}

export function emptyKit() {
  return { pack: [], worn: emptyWorn() };
}

export function emptyBarding() {
  return { worn: emptyBardingWorn() };
}

export function slotsForType(type) {
  const rider = SLOTS.filter((s) => s.type === type);
  if (rider.length) return rider;
  return MOUNT_SLOTS.filter((s) => s.type === type);
}

export function describeItem(it) {
  if (!it) return 'nothing';
  const bits = [];
  const b = it.bonuses || {};
  if (b.hp) bits.push(`+${b.hp} vigor`);
  if (b.mom) bits.push(`+${b.mom} SPEED`);
  if (b.pow) bits.push(`+${b.pow} spell`);
  if (b.ac) bits.push(`+${b.ac} ward`);
  if (b.dmg) bits.push(`+${b.dmg} charge`);
  if (b.look) bits.push(`+${b.look} gaze`);
  if (b.light) bits.push(`lamp ${b.light}`);
  if (b.essence) bits.push(`+${b.essence} essence`);
  if (b.graze) bits.push(`+${b.graze} graze`);
  for (const w of describeProof(b)) bits.push(w);   // v9.50
  if (it.use) {
    // v6.34 — the pack says what each one IS: a phial you quaff (q), a writ
    // you read (r). Before this the only verb hint in the whole pane was on
    // the right-hand side of a DEVICE row, so a '?' that did nothing when you
    // pressed r had nothing on screen saying r was the key for it.
    if (it.kind === 'phial') bits.push('quaff it (q)');
    if (it.kind === 'writ') bits.push('read it (r)');
    if (it.use.heal) bits.push(`drink +${it.use.heal} HP`);
    if (it.use.enthusiasm) bits.push(`writ of vigor ${it.use.enthusiasm}`);
    if (it.use.haste) bits.push(`haste ${it.use.haste}`);
    if (it.use.essence) bits.push(`clears ${it.use.essence} essence`);
    if (it.use.score) bits.push(`+${it.use.score} score`);
    if (it.use.seeking) bits.push('seeking');
  }
  if (it.sworn) bits.push('sworn — Seat to unfasten');
  if (it.note) bits.push(it.note);
  const pre = SLOTS.find((s) => s.type === it.slotType)
    || MOUNT_SLOTS.find((s) => s.type === it.slotType);
  const onSaddle = isMountSlotType(it.slotType) ? ' — on the saddle' : '';
  const where = pre ? pre.pre + onSaddle : 'in the pack';
  const head = bits.length
    ? `${it.name} (${where}). ${bits.join(' · ')}.`
    : `${it.name} (${where}).`;
  return it.lore ? `${head} ${it.lore}` : head;
}

export function packList(kit) {
  return (kit && kit.pack ? kit.pack : []).filter(Boolean);
}

export function wornList(kit) {
  return SLOTS.map((s) => ({ slot: s, item: kit && kit.worn ? kit.worn[s.id] : null }));
}

export function bardingList(barding) {
  return MOUNT_SLOTS.map((s) => ({
    slot: s,
    item: barding && barding.worn ? barding.worn[s.id] : null,
  }));
}

export function wornCount(kit) {
  return kit && kit.worn ? Object.values(kit.worn).filter(Boolean).length : 0;
}

export function bardingCount(barding) {
  return barding && barding.worn ? Object.values(barding.worn).filter(Boolean).length : 0;
}

export function addToPack(kit, item) {
  if (!kit || !item) return false;
  if (kit.pack.length >= PACK_MAX) return false;
  kit.pack.push(item);
  return true;
}

export function takeFromPack(kit, index) {
  if (!kit || index < 0 || index >= kit.pack.length) return null;
  return kit.pack.splice(index, 1)[0] || null;
}

export function freeSlotFor(kit, item) {
  const slots = slotsForType(item.slotType);
  if (!slots.length) return null;
  for (const s of slots) {
    if (!kit.worn[s.id]) return s.id;
  }
  return slots[0].id;
}

export function wear(kit, item, slotId) {
  if (!kit || !item || !item.slotType) return { ok: false, reason: 'That does not fasten.' };
  const id = slotId || freeSlotFor(kit, item);
  const slot = slotById(id);
  if (!slot || slot.type !== item.slotType) return { ok: false, reason: 'Wrong ordinance.' };
  const displaced = kit.worn[id] || null;
  if (displaced && displaced.sworn) {
    return { ok: false, reason: `${displaced.name} is sworn. A Seat must unfasten it.` };
  }
  kit.worn[id] = item;
  return { ok: true, displaced, slotId: id };
}

export function takeOff(kit, slotId, atSeat) {
  const it = kit && kit.worn ? kit.worn[slotId] : null;
  if (!it) return { ok: false, reason: 'Nothing there.' };
  if (it.sworn && !atSeat) {
    return { ok: false, reason: `${it.name} is sworn. Ride to a Guild Seat.` };
  }
  // A cursed item comes off exactly where a sworn one does — at a Seat, in
  // front of a clerk. The Reckoning fixes these to you (reckoning.js
  // THREAD_GEAR); the road is not where you get out of them.
  if (it.cursed && !atSeat) {
    return { ok: false, reason: `${it.name} will not come off on the road.` };
  }
  kit.worn[slotId] = null;
  return { ok: true, item: it };
}

export function kitBonuses(kit, barding) {
  const b = {
    hp: 0, mom: 0, pow: 0, ac: 0, dmg: 0, look: 0, light: 0,
    essence: 0, graze: 0, sight: 0, relics: {},   // V1155_SIGHT — sight: the far country, from the rider's gear and the mount's
  };
  const piles = [];
  if (kit && kit.worn) piles.push(kit.worn);
  if (barding && barding.worn) piles.push(barding.worn);
  for (const worn of piles) {
    for (const it of Object.values(worn)) {
      if (!it) continue;
      Object.assign(b, mergeBonus(b, it.bonuses));
      if (it.relic) b.relics[it.relic] = true;
    }
  }
  return b;
}

function stampItem(base, slotType, extra = {}) {
  return {
    uid: uid(),
    slotType,
    kind: base.kind,
    name: base.name,
    glyph: base.glyph,
    color: base.color,
    bonuses: Object.assign({}, base.bonuses || {}),
    use: base.use ? Object.assign({}, base.use) : null,
    // v2.24 — stampItem WHITELISTS fields, so anything new on a base is
    // silently dropped when it is stamped into an item. That is how the
    // launchers came out as ordinary held gear: `launcher` and `mult` were
    // never copied, so a war bow was a war bow with no bow in it.
    launcher: base.launcher || null,
    mult: base.mult || 0,
    naphtha: base.naphtha || extra.naphtha || null,
    relic: extra.relic || base.relic || null,
    unique: !!(extra.unique || base.unique),
    sworn: !!extra.sworn,
    cursed: !!(extra.cursed || base.cursed),
    jest: extra.jest || base.jest || null,
    once: !!(extra.once || base.once),
    returns: !!(extra.returns || base.returns),
    quirk: extra.quirk || base.quirk || null,
    lore: extra.lore || base.lore || '',
    house: extra.house || null,
    plane: extra.plane || null,
    note: extra.note || base.note || '',
  };
}

/** v8.30 — the base pool for a slot type (rider or mount), for the artificers. */
export function basePool(slotType) {
  return BASES[slotType] || MOUNT_BASES[slotType] || null;
}

/** v8.30 — stamp one base as a fresh item (specialty.js issues these). */
export function stampBase(base, slotType, extra = {}) {
  return base ? stampItem(base, slotType, extra) : null;
}

/**
 * v10.98 — the list's own name one time in four. The forge the rest.
 * The hash is the piece itself: its name, its kind, its slot, the depth and
 * the bonuses. It does not draw the shared rng, and it does not use the uid,
 * so a forge that restocks the same piece says the same name.
 * v10.98 — a called-name follows the piece, not the hour.
 * A called-name is not a bonus.
 */
export function bestowCall(it, depth) {
  if (!it || it.relic || it.unique || it.jest || it.artifactId) return it;
  if (String(it.name || '').includes(', called ')) return it;
  const h = hashKey([it.name, it.kind, it.slotType, depth | 0, JSON.stringify(it.bonuses || {})].join('|'));
  if ((h >>> 0) % 4 === 0) return it;
  const called = gearCalled(h);
  if (!called) return it;
  it.name = `${it.name}, called ${called}`;
  return it;
}

export function makeLauncherItem(kind) {
  const base = (BASES.hold || []).find((b) => b.kind === kind);
  if (!base) return null;
  return stampItem(base, 'hold');
}

export function makeRelicItem(id) {
  const def = RELIC_ITEMS[id];
  if (!def) return null;
  return stampItem(def, def.slotType, { relic: id, unique: true, note: def.note });
}

export function makeArtifactItem(art) {
  if (art && art.artifactId && art.slotType !== undefined) return art;
  const slotType = ['wield', 'hold', 'neck', 'finger', 'head'][(art && art.power | 0) % 5];
  const pool = BASES[slotType] || BASES.wield;
  const base = pool[((art && art.power) | 0) % pool.length];
  const it = stampItem(base, slotType, {
    unique: true,
    note: (art && art.note) || '',
  });
  it.name = (art && art.name) || it.name;
  it.bonuses = mergeBonus(it.bonuses, { dmg: 1 + ((art && art.tier) | 0), pow: (art && art.power) > 4 ? 1 : 0 });
  it.artifactId = art && art.id;
  return it;
}

export function makeConsumable(rng, depth) {
  if (bag(rng)() < 0.11 + Math.min(0.07, (depth || 0) * 0.004)) {
    const jest = pickJest(rng, { consumable: true });
    if (jest) return jest;
  }
  const r = bag(rng)();
  const pool = r < 0.55 ? PHIALS : WRITS;
  return bestowCall(stampItem(pick(rng, pool), null), depth);
}

export function makeItem(rng, depth, opts = {}) {
  // A second drawer: the kitchen ordinance and its cousins. Rare on the
  // first roads, commoner in the Grey Market and deeper planes.
  if (!opts.noJest) {
    const p = opts.jest
      ? 1
      : 0.045 + Math.min(0.10, (depth || 0) * 0.006) + (opts.grey ? 0.08 : 0);
    if (bag(rng)() < p) {
      const jest = pickJest(rng, { slotType: opts.slotType, found: opts.found });
      if (jest) return jest;
    }
  }
  const want = opts.slotType;
  let slotType = want;
  if (!slotType) {
    const mountish = bag(rng)() < 0.26;
    const types = mountish ? Object.keys(MOUNT_BASES) : Object.keys(BASES);
    slotType = types[Math.floor(bag(rng)() * types.length) % types.length];
  }
  const pool = MOUNT_BASES[slotType] || BASES[slotType];
  if (!pool) return makeConsumable(rng, depth);
  let base = pick(rng, pool);
  if (slotType === 'shoes') {
    const fam = String(opts.family || opts.plane || '').toLowerCase();
    const code = FAM_CODE[fam];
    if (code != null) {
      const idx = PG.shoeIndex(code) | 0;
      if (pool[idx] && bag(rng)() < 0.72) base = pool[idx];
    }
  }
  const it = stampItem(base, slotType, {
    house: opts.house || null,
    plane: opts.plane || null,
  });
  const scale = Math.max(0, Math.floor((depth || 0) / 4));
  if (scale) it.bonuses = mergeBonus(it.bonuses, { hp: scale * 2 });
  // v6.78 — SHOP STEEL MATCHES THE PLANE. A coat from the Steppe is a coat;
  // a coat from the Undermost has to stand up to what lives there.
  const hostile = opts.hostility | 0;
  if (hostile > 0) {
    const grade = Math.min(12, Math.floor((hostile + 1) / 2));
    const isArms = slotType === 'wield' || slotType === 'hold';
    const isMail = !isArms && (MOUNT_BASES[slotType] || /^(body|head|legs|feet|hands|arms|shield|cloak|waist)$/.test(slotType));
    it.bonuses = mergeBonus(it.bonuses, {
      hp: grade * 2,
      dmg: isArms ? Math.floor(grade / 2) : 0,
      ac: isMail ? Math.floor(grade / 3) : 0,
    });
    if (grade >= 6) {
      it.note = (it.note ? it.note + ' · ' : '') + 'forged against a hard plane';
    }
  }
  if (bag(rng)() < 0.28 + Math.min(0.25, (depth || 0) * 0.02) + Math.min(0.22, hostile * 0.018)) {
    const ego = pick(rng, EGOS);
    it.name = `${base.name} ${ego.tag}`;
    it.bonuses = mergeBonus(it.bonuses, ego.bonuses);
  }
  if (opts.house && bag(rng)() < 0.35) {
    it.name = `${base.name}, stamped ${opts.house}`;
    it.bonuses = mergeBonus(it.bonuses, { essence: 1 });
    it.house = opts.house;
  }
  if (opts.sworn || (bag(rng)() < 0.06 && (depth || 0) > 3)) {
    it.sworn = true;
    it.note = (it.note ? it.note + ' · ' : '') + 'sworn to the chapter';
  }
  // v9.50 — PROOF, mid-to-late: a piece found at depth may be proof against
  // a manner or an arcana (proof.js). Its own seeded draw, never the shared
  // rng, so every seeded harness keeps the items it had.
  const pf = rollProof(seededRng(hashKey(`${base.name}|${slotType}|${depth | 0}|${_uid}`)), depth | 0, { against: opts.proofAgainst });
  if (pf) it.bonuses = mergeBonus(it.bonuses, pf);
  return bestowCall(it, depth);
}

export function startingKit() {
  const kit = emptyKit();
  const lamp = stampItem(BASES.light[0], 'light');
  const reins = stampItem(BASES.hold[0], 'hold');
  const coat = stampItem(BASES.body[0], 'body');
  wear(kit, lamp, 'light');
  wear(kit, reins, 'hold');
  wear(kit, coat, 'body');
  return kit;
}

/**
 * THE TWO GRATIS PIECES — the chapter saddle and the chapter irons.
 *
 * v5.53a. These are the lowest tier of each table and they are what every
 * rider begins with: nobody is sent out of a chapter house on a bare horse.
 *
 * Named once and built here because two callers now want them — `newRun` and
 * the mercy in `swapMount` — and two lists of "the free tack" would be two
 * lists that drift. `GRATIS_SLOTS` is the same knowledge in the form a caller
 * needs to ask "does he have one of these already".
 */
export const GRATIS_SLOTS = ['saddle', 'stirrups'];

export function gratisTack(slotId) {
  return tackAtTier(slotId, 0);
}

/**
 * WHICH RUNGS OF A TACK TABLE A STABLE COULD PLAUSIBLY HAND OVER.
 *
 * v5.53a. Every base table runs workmanlike-first and then into the
 * ARCANA-FLAVOURED pieces — the ember saddle, the rime stirrups, the ley
 * caparison — which belong to the planes and to loot. A yard wall does not
 * have those, however fond of you the house is, and a stable that handed them
 * out would make the whole tack ladder pointless.
 *
 * AND THE TABLES DISAGREE ABOUT WHERE THAT LINE FALLS, which is the fault this
 * was written for: a caller asking for "tier 2" got a war-saddle from one
 * table and an EMBER CAPARISON from the next, because saddle has three plain
 * rungs and caparison has two. A tier index is not comparable across slots.
 *
 * So it is derived from the names rather than declared, and derived rather
 * than hand-listed because a hand-maintained count of which rungs are plain is
 * exactly the class of table this project has found silently wrong a dozen
 * times. Add a base tomorrow and this still knows.
 */
const ARCANA_WORDS = /\b(ember|verdure|rime|gloam|ley|bark)\b/i;

export function plainTiers(slotId) {
  const table = MOUNT_BASES[slotId];
  if (!table || !table.length) return 0;
  let n = 0;
  while (n < table.length && !ARCANA_WORDS.test(table[n].name || '')) n += 1;
  return Math.max(1, n);
}

/**
 * A base piece at a chosen rung of its table.
 *
 * It CLAMPS to the plain rungs rather than returning null: a caller asking for
 * a rung a slot does not have should get the best plain one that exists, so a
 * house being generous with a two-rung slot still gives something.
 */
export function tackAtTier(slotId, tier) {
  const table = MOUNT_BASES[slotId];
  if (!table || !table.length) return null;
  const ceiling = plainTiers(slotId) - 1;
  const i = Math.max(0, Math.min(ceiling, tier | 0));
  return stampItem(table[i], slotId);
}

export function startingBarding() {
  const b = emptyBarding();
  for (const slotId of GRATIS_SLOTS) {
    const it = gratisTack(slotId);
    if (it) wear(b, it, slotId);
  }
  return b;
}

/** Seat farrier: shoes or stirrups, shod for this plane if they have the nails. */
export function makeFarrierStock(rng, depth, opts = {}) {
  const want = bag(rng)() < 0.62 ? 'shoes' : 'stirrups';
  return makeItem(rng, depth, Object.assign({}, opts, { slotType: want }));
}

export function rollLoot(rng, depth, opts = {}) {
  const r = bag(rng)();
  if (r < 0.18) return makeConsumable(rng, depth);
  // v2.10 — DEVICES enter the loot table. Rarer than a phial and rarer than
  // gear, because a wand is a decision you get to make a handful of times per
  // run and that scarcity is the mechanic. Rods stay rarest of the three:
  // they never run out, so finding one changes a whole run's rhythm.
  if (r < 0.30) {
    const k = r < 0.235 ? 'wand' : r < 0.283 ? 'staff' : 'rod';
    return makeDevice(rng, depth, { kind: k });
  }
  return makeItem(rng, depth, opts);
}

export function serializeKit(kit) {
  if (!kit) return { pack: [], worn: {} };
  return {
    pack: kit.pack.slice(),
    worn: Object.assign({}, kit.worn),
  };
}

export function restoreKit(raw) {
  const kit = emptyKit();
  if (!raw) return kit;
  if (Array.isArray(raw.pack)) kit.pack = raw.pack.filter(Boolean);
  if (raw.worn) {
    for (const s of SLOTS) {
      kit.worn[s.id] = raw.worn[s.id] || null;
    }
  }
  return kit;
}

export function restoreBarding(raw) {
  const b = emptyBarding();
  if (raw && raw.worn) {
    for (const s of MOUNT_SLOTS) b.worn[s.id] = raw.worn[s.id] || null;
  }
  return b;
}

export function serializeBardingMap(map) {
  const out = {};
  for (const [id, b] of Object.entries(map || {})) {
    out[id] = { worn: Object.assign({}, (b && b.worn) || {}) };
  }
  return out;
}

export function restoreBardingMap(raw) {
  const out = {};
  for (const [id, b] of Object.entries(raw || {})) out[id] = restoreBarding(b);
  return out;
}

export function migrateRelicsToKit(relics, kit) {
  const k = kit || emptyKit();
  for (const id of Object.keys(relics || {})) {
    if (!relics[id]) continue;
    const it = makeRelicItem(id);
    if (!it) continue;
    const already = Object.values(k.worn).some((x) => x && x.relic === id)
      || k.pack.some((x) => x && x.relic === id);
    if (already) continue;
    const slot = freeSlotFor(k, it);
    if (slot && !k.worn[slot]) wear(k, it, slot);
    else addToPack(k, it);
  }
  return k;
}

// ============================================================================
// DEVICES — WANDS, STAVES AND RODS.  v2.10
//
// The three Umoria device classes, kept honestly distinct rather than collapsed
// into one "usable" bucket. The distinction is the whole design:
//
//   WAND   AIMED. You choose a direction and it goes that way. Finite charges.
//          The precision instrument — it can miss, which makes hitting good.
//   STAFF  USED. It happens around you, no aiming, no direction to get wrong.
//          Finite charges. The panic button and the utility tool.
//   ROD    ZAPPED. No charges at all — instead it goes cold and must recover.
//          Never runs out, never available twice in a row. The rhythm item.
//
// A device whose effect REACHES asks for a heading whatever its class — a
// wand always does, and a rod whose effect is a bolt (the aether lance) aims
// like a wand. Only an OMNI effect (nova, mend, blink, reveal) happens
// around you with nothing to aim.
//
// That third one is the one later games kept and earlier ones lacked, and it
// is the most interesting: a rod turns "do I have enough?" into "is it ready?",
// which is a question about TIMING rather than about hoarding. This game is
// about momentum, so the timing question suits it better than the hoarding one.
//
// Charges are deliberately NOT rechargeable by any shop. A wand is a wasting
// asset; spending the last charge should feel like a decision you made.
// ============================================================================

export const DEVICE_KINDS = { WAND: 'wand', STAFF: 'staff', ROD: 'rod' };

/** The verb each class answers to, Umoria-fashion. */
export const DEVICE_VERB = { wand: 'aim', staff: 'use', rod: 'zap' };

export const WANDS = [
  // v5.40 - THE OFFENSIVE HALF, which was three wands and a torch.
  //
  // A rider whose spells all cost their whole momentum needs something to
  // reach with that does not stop them, and the bow (v5.15) is only one
  // answer. These are the other: the arcana in a stick, spendable, and at
  // the top end spendable at a WHOLE ROOM.
  { kind: 'wand', name: 'a wand of the green lash', glyph: '-', color: '#8fd694',
    charges: [4, 9], effect: { kind: 'bolt', arcana: 'verdure', dmg: [5, 10], range: 8, snare: 2 },
    note: 'It holds them where they stand, which on a charge lane is the whole battle.' },
  { kind: 'wand', name: 'a wand of the aether needle', glyph: '-', color: '#8ce8d8',
    charges: [3, 7], effect: { kind: 'bolt', arcana: 'aether', dmg: [8, 14], range: 12, pierce: true },
    note: 'Longest reach in the case, and it does not stop at the first one.' },
  { kind: 'wand', name: 'a wand of the cinder-scatter', glyph: '-', color: '#ff8a3c',
    charges: [2, 6], effect: { kind: 'nova', arcana: 'ember', dmg: [6, 11], radius: 2 },
    note: 'A small room becomes a decision you have already made.' },
  { kind: 'wand', name: 'a wand of the shape unmade', glyph: '-', color: '#c39bff',
    charges: [2, 5], effect: { kind: 'polymorph', arcana: 'umbra', range: 7 },
    note: 'What it makes of them is not up to you. It is not always up to them either.' },
  { kind: 'wand', name: 'a wand of the lesser shaping', glyph: '-', color: '#b39ddb',
    charges: [3, 8], effect: { kind: 'polymorph', arcana: 'umbra', range: 6, downward: true },
    note: 'Safer, because it only ever makes something SMALLER. Mostly.' },
  { kind: 'wand', name: 'a wand of cinders', glyph: '-', color: '#ff8a3c',
    charges: [4, 9], effect: { kind: 'bolt', arcana: 'ember', dmg: [6, 11], range: 9 },
    note: 'Ember, in a straight line, for people who are standing in one.' },
  { kind: 'wand', name: 'a wand of the rime-lance', glyph: '-', color: '#bfe9ff',
    charges: [3, 8], effect: { kind: 'bolt', arcana: 'rime', dmg: [5, 9], range: 10, slow: 3 },
    note: 'It does less and it stops them doing anything. Trade accordingly.' },
  { kind: 'wand', name: 'a wand of unmaking', glyph: '-', color: '#c9a0ff',
    charges: [2, 5], effect: { kind: 'bolt', arcana: 'umbra', dmg: [9, 16], range: 7, pierce: true },
    note: 'It does not stop at the first thing. That is the point and the risk.' },
  { kind: 'wand', name: 'a wand of the long look', glyph: '-', color: '#cfe3f2',
    charges: [5, 12], effect: { kind: 'reveal', range: 12 },
    note: 'Not a weapon. Aiming it down a corridor is still the best idea you will have.' },
];

export const STAVES = [
  { kind: 'staff', name: 'a staff of the ember bloom', glyph: '_', color: '#ff8a3c',
    charges: [2, 6], effect: { kind: 'nova', arcana: 'ember', dmg: [9, 16], radius: 4 },
    note: 'Four tiles of everything. Count your own people before you press it.' },
  { kind: 'staff', name: 'a staff of the long unmaking', glyph: '_', color: '#c9a0ff',
    charges: [1, 4], effect: { kind: 'nova', arcana: 'umbra', dmg: [12, 22], radius: 5 },
    note: 'The heaviest thing a hand can carry. One or two uses, and a story afterwards.' },
  { kind: 'staff', name: 'a staff of the green quiet', glyph: '_', color: '#8fd694',
    charges: [3, 7], effect: { kind: 'nova', arcana: 'verdure', dmg: [4, 8], radius: 4, snare: 3 },
    note: 'Less killing than holding. A held field is a field you choose the shape of.' },
  { kind: 'staff', name: 'a staff of shapes', glyph: '_', color: '#b39ddb',
    charges: [1, 3], effect: { kind: 'polymorph', arcana: 'umbra', radius: 2 },
    note: 'Everything within two becomes something else. Including, once, a chair.' },
  { kind: 'staff', name: 'a staff of the rime nova', glyph: '_', color: '#bfe9ff',
    charges: [3, 7], effect: { kind: 'nova', arcana: 'rime', dmg: [5, 10], radius: 3 },
    note: 'Everything within three, at once, without asking which.' },
  { kind: 'staff', name: 'a staff of the far look', glyph: '_', color: '#9fd0ff',
    charges: [4, 10], effect: { kind: 'map', radius: 14 },
    note: 'The plane admits its shape. It does not admit what is standing on it.' },
  { kind: 'staff', name: 'a staff of parting', glyph: '_', color: '#c9a0ff',
    charges: [2, 6], effect: { kind: 'blink', dist: 7 },
    note: 'Away is a direction. Sometimes it is the only one left.' },
  { kind: 'staff', name: 'a staff of the second wind', glyph: '_', color: '#7ee787',
    charges: [3, 8], effect: { kind: 'mend', heal: [10, 20], mom: 2 },
    note: 'It gives the mount back its legs, which is worth more than the healing.' },
];

export const RODS = [
  { kind: 'rod', name: 'a rod of the rime crown', glyph: '/', color: '#9fd8ff',
    cool: 34, effect: { kind: 'nova', arcana: 'rime', dmg: [8, 14], radius: 3, slow: 3 },
    note: 'Never empty, and it buys you the three turns that decide a room.' },
  { kind: 'rod', name: 'a rod of the green wall', glyph: '/', color: '#8fd694',
    cool: 28, effect: { kind: 'nova', arcana: 'verdure', dmg: [3, 6], radius: 3, snare: 4 },
    note: 'Almost no damage. It decides where the fight happens, which is more.' },
  { kind: 'rod', name: 'a rod of the aether lance', glyph: '/', color: '#8ce8d8',
    cool: 26, effect: { kind: 'bolt', arcana: 'aether', dmg: [10, 17], range: 14, pierce: true },
    note: 'The longest reach in the game, on a count you can learn.' },
  { kind: 'rod', name: 'a rod of the beacon', glyph: '/', color: '#ffe08a',
    cool: 22, effect: { kind: 'reveal', range: 16 },
    note: 'Never empty. Never twice running. Learn the count and it is free forever.' },
  { kind: 'rod', name: 'a rod of the ember-toll', glyph: '/', color: '#ff8a3c',
    cool: 30, effect: { kind: 'nova', arcana: 'ember', dmg: [7, 13], radius: 2 },
    note: 'A rod pays no charges, only patience.' },
  { kind: 'rod', name: 'a rod of recall', glyph: '/', color: '#8ce8d8',
    cool: 46, effect: { kind: 'blink', dist: 10 },
    note: 'Long cold. Worth every turn of it, once.' },
];

export const ALL_DEVICES = [...WANDS, ...STAVES, ...RODS];

/**
 * WHAT THE SHAPING WANDS MAKE OF SOMEBODY - v5.40.
 *
 * Sentient, every one of them. That is the rule the whole feature turns on:
 * a retainer who is shaped does NOT stop being a person, they stop being a
 * person-shaped one. They keep their name, their rung, their squad and their
 * loyalty, and they lose the use of their hands - which for a Spear is a
 * disaster and for a Beastward is very nearly a promotion.
 *
 * That is why polymorph is worth having in a game about retinues rather than
 * a game about damage: it is a change to what somebody CAN DO, applied to
 * somebody you have been building for nine planes, and it is reversible at a
 * price. Turning a man into a frog and killing the frog would be a spell
 * about damage with extra steps.
 *
 * `tier` is roughly how much of a person it is: 0 is a small thing that
 * cannot fight, 2 is something that can. `downward: true` wands only ever
 * reach tier 0.
 */
export const BEAST_SHAPES = [
  { id: 'hare',    name: 'a hare',            glyph: 'r', color: '#c9a86a', tier: 0,
    atk: -3, mom: 3, ac: -2, note: 'Fast, useless in a line, and it knows both things.' },
  { id: 'raven',   name: 'a raven',           glyph: 'b', color: '#8b95a1', tier: 0,
    atk: -2, look: 4, ac: -2, note: 'Sees everything. Carries nothing. Comments.' },
  { id: 'hound',   name: 'a hound',           glyph: 'd', color: '#8a6a4a', tier: 1,
    atk: 1, mom: 2, ac: 0, note: 'Still fights, still follows, cannot hold a lance.' },
  { id: 'boar',    name: 'a boar',            glyph: 'q', color: '#9c8f7a', tier: 1,
    atk: 3, mom: 1, ac: 1, note: 'Better at the charge than most men and worse at everything else.' },
  { id: 'lynx',    name: 'a lynx',            glyph: 'f', color: '#c9b08a', tier: 1,
    atk: 2, mom: 2, graze: 2, note: 'Quiet. The Seekers claim this one is not an accident.' },
  { id: 'greathart', name: 'a great hart',    glyph: 'H', color: '#e8c268', tier: 2,
    atk: 2, mom: 4, ac: 2, note: 'Something the halls put on a banner, walking beside you and cross about it.' },
  { id: 'direwolf', name: 'a dire wolf',      glyph: 'W', color: '#b8c0c8', tier: 2,
    atk: 5, mom: 3, ac: 1, note: 'The wand does not ask whether you wanted this much.' },
  { id: 'bearsark', name: 'a bear',           glyph: 'B', color: '#8a6a4a', tier: 2,
    atk: 6, mom: -1, ac: 4, note: 'Slow, enormous, and entirely still your under-clerk.' },
];

export const BEAST_BY_ID = Object.fromEntries(BEAST_SHAPES.map((b) => [b.id, b]));

/** Which shapes a wand may reach. `downward` wands only make small things. */
export function shapesFor(downward) {
  return downward ? BEAST_SHAPES.filter((b) => b.tier === 0) : BEAST_SHAPES;
}


function rollRange(rng, [lo, hi]) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

/**
 * Mint a device. Deeper planes carry more charges, but never more than the
 * base allows — depth makes a wand last, it does not make it a different wand.
 */
export function makeDevice(rng, depth = 1, opts = {}) {
  if (!opts.noJest && bag(rng)() < 0.14) {
    const want = opts.kind === 'wand' || opts.kind === 'staff' || opts.kind === 'rod'
      ? opts.kind : true;
    const jest = pickJest(rng, { device: want });
    if (jest) return jest;
  }
  const pool = opts.kind === 'wand' ? WANDS
    : opts.kind === 'staff' ? STAVES
      : opts.kind === 'rod' ? RODS
        : ALL_DEVICES;
  const base = pool[Math.floor(rng() * pool.length) % pool.length];
  const it = {
    uid: `dev-${base.kind}-${Math.floor(rng() * 1e9).toString(36)}`,
    slotType: null,               // devices live in the pack, never in a slot
    device: base.kind,
    kind: base.kind,
    name: base.name,
    glyph: base.glyph,
    color: base.color,
    note: base.note,
    effect: Object.assign({}, base.effect),
    bonuses: {},
  };
  if (base.kind === DEVICE_KINDS.ROD) {
    it.cool = base.cool | 0;
    it.cold = 0;                  // turns remaining before it will answer
  } else {
    const bonus = Math.min(3, Math.floor((depth | 0) / 3));
    it.charges = rollRange(rng, base.charges) + bonus;
    it.maxCharges = it.charges;
  }
  return bestowCall(it, depth);
}

/** Is this device willing right now, and if not, why not? */
export function deviceReady(it) {
  if (!it || !it.device) return { ok: false, reason: 'That is not a device.' };
  if (it.device === DEVICE_KINDS.ROD) {
    return (it.cold | 0) > 0
      ? { ok: false, reason: `${it.name} is still cold. ${it.cold} more.` }
      : { ok: true };
  }
  return (it.charges | 0) > 0
    ? { ok: true }
    : { ok: false, reason: `${it.name} is spent. Nothing left in it.` };
}

/** Spend the cost of one use. Rods go cold; wands and staves lose a charge. */
export function spendDevice(it) {
  if (!it) return;
  if (it.device === DEVICE_KINDS.ROD) it.cold = it.cool | 0;
  else it.charges = Math.max(0, (it.charges | 0) - 1);
}

/**
 * Rods recover with the turn count, wherever they are — pack, floor, or a
 * saddlebag. A rod that only cooled while you watched it would reward staring.
 */
export function tickDevices(kit, turns = 1) {
  if (!kit || !kit.pack) return;
  for (const it of kit.pack) {
    if (it && it.device === DEVICE_KINDS.ROD && (it.cold | 0) > 0) {
      it.cold = Math.max(0, (it.cold | 0) - turns);
    }
  }
}

/** What the kit screen prints beside a device. */
export function deviceStatus(it) {
  if (!it || !it.device) return '';
  if (it.device === DEVICE_KINDS.ROD) {
    return (it.cold | 0) > 0 ? `cold ${it.cold}` : 'ready';
  }
  return `${it.charges | 0}/${it.maxCharges | 0}`;
}

// ---------------------------------------------------------------------------
// AMMO — v2.24.
//
// Ranged weapons imply ammunition, and ammunition is the half that makes them
// a decision: a war bow with four arrows is a war bow you are careful with.
//
// Ammo lives in the PACK with a count rather than in a slot, so it does not
// compete with armour for space on the body and so a quiver is a resource you
// watch rather than a thing you equip.
// ---------------------------------------------------------------------------

export const AMMO = {
  shot:  { id: 'shot',  name: 'sling shot',   glyph: '*', color: '#9c8f7a', dmg: 2, coin: 1 },
  arrow: { id: 'arrow', name: 'arrows',       glyph: '|', color: '#c9a86a', dmg: 3, coin: 2 },
  bolt:  { id: 'bolt',  name: 'bolts',        glyph: '|', color: '#b8c0c8', dmg: 4, coin: 3 },
  dart:  { id: 'dart',  name: 'darts',        glyph: '-', color: '#8fd694', dmg: 2, coin: 1, thrown: true },
  // ---- NAPHTHA MUNITIONS & INCENDIARY CHARGES ----
  quick_naphtha:   { id: 'quick_naphtha',   name: 'quick-naphtha pots',    glyph: 'ô', color: '#ff5522', dmg: 6,  coin: 4, aoe: 2, naphtha: true, variant: 'quick' },
  siphon_fuel:     { id: 'siphon_fuel',     name: 'siphon fire-charges',   glyph: '≈', color: '#ffaa00', dmg: 8,  coin: 6, aoe: 2, stream: true, naphtha: true, variant: 'siphon' },
  vitriol_grenado: { id: 'vitriol_grenado', name: 'vitriol grenadoes',     glyph: 'ò', color: '#2ecc71', dmg: 7,  coin: 5, aoe: 2, naphtha: true, variant: 'vitriol' },
  sun_naphtha:     { id: 'sun_naphtha',     name: 'sun-pitch casks',       glyph: '☼', color: '#fff59d', dmg: 10, coin: 8, aoe: 3, naphtha: true, variant: 'sun' },
  void_naphtha:    { id: 'void_naphtha',    name: 'void-naphtha phials',   glyph: '·', color: '#b58fff', dmg: 9,  coin: 7, aoe: 3, naphtha: true, variant: 'void' },
};

let _ammoUid = 1;

export function makeAmmo(kind, count) {
  const def = AMMO[kind];
  if (!def) return null;
  return {
    uid: `am${_ammoUid++}`,
    ammo: kind,
    name: `${def.name} (${count})`,
    baseName: def.name,
    glyph: def.glyph,
    color: def.color,
    count: count | 0,
    coin: def.coin * Math.max(1, count | 0),
    aoe: def.aoe || 0,
    naphtha: def.naphtha || false,
    variant: def.variant || null,
    stream: def.stream || false,
  };
}

/** The launcher currently held, if any. */
export function heldLauncher(kit) {
  const it = kit && kit.worn && kit.worn.hold;
  return (it && it.launcher) ? it : null;
}

/** Find matching ammo in the pack. Returns the index, or -1. */
export function findAmmo(kit, kind) {
  if (!kit || !kit.pack) return -1;
  return kit.pack.findIndex((it) => it && it.ammo === kind && (it.count | 0) > 0);
}

/**
 * Spend one round. Returns the damage, or 0 if there was nothing to loose.
 *
 * The launcher MULTIPLIES its own ammo — a war bow makes an arrow worth three
 * times what a hand throw would be, which is the whole reason to carry one and
 * the reason a mismatched pair is useless.
 */
export function loose(kit) {
  const bow = heldLauncher(kit);
  if (!bow) return { dmg: 0, why: 'You are holding nothing to shoot with.' };
  const def = AMMO[bow.launcher];
  if (!def) return { dmg: 0, why: 'That is not a launcher.' };
  if (bow.returns) {
    return {
      dmg: def.dmg * (bow.mult || 1), why: '', left: -1, kind: bow.launcher,
      aoe: def.aoe || 0, naphtha: def.naphtha || bow.naphtha || false,
      variant: def.variant || bow.naphtha || null, stream: def.stream || false,
    };
  }
  const i = findAmmo(kit, bow.launcher);
  if (i < 0) return { dmg: 0, why: `No ${def.name} left.` };
  const stack = kit.pack[i];
  stack.count -= 1;
  const dmg = def.dmg * (bow.mult || 1);
  if (stack.count <= 0) kit.pack.splice(i, 1);
  else stack.name = `${def.name} (${stack.count})`;
  return {
    dmg, why: '', left: stack.count > 0 ? stack.count : 0, kind: bow.launcher,
    aoe: def.aoe || 0, naphtha: def.naphtha || bow.naphtha || false,
    variant: def.variant || bow.naphtha || null, stream: def.stream || false,
  };
}
