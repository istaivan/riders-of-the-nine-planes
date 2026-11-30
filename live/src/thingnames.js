// ---------------------------------------------------------------------------
// THING NAMES — the same forge, for beasts, gear, and relics (v10.98).
//
// Douglas, 2026-10-16: the hybrid that names people should also name
// monsters, equipment, every item type, and named artifacts.
//
// Towns and people already compound in onomasty.js. This module is that
// compounding for the three lists that were still closed:
//   a unique's title was one of 20 prefixes and 19 suffixes;
//   a piece of gear took its epithet from six tags (the tenth-fold added
//   more tags, and the tags stay, because a tag is a bonus);
//   a procedural relic was "Relic" plus one of 16 affixes.
// The old list is still drawn one time in four. The seam is onomasty's fuse.
// A called-name does not change a bonus. An authored relic keeps its own name.
// ---------------------------------------------------------------------------

import { fuse, mix, placeWord } from './onomasty.js';
import { doubleNamePools } from './farther.js'; // V1181_FARTHER

const uniq = (a) => [...new Set(a)];
const at = (list, h) => list[(h >>> 0) % list.length];

/** First themes of a beast's name. */
export const MONSTER_HEAD = uniq([
  'Ald', 'Ash', 'Bram', 'Brine', 'Cinder', 'Cog', 'Dun', 'Ember', 'Fen', 'Flint',
  'Gilt', 'Gore', 'Harrow', 'Hoar', 'Ilex', 'Jut', 'Kern', 'Kiln', 'Lode', 'Lorn',
  'Mire', 'Nail', 'Null', 'Os', 'Pell', 'Pyre', 'Quern', 'Rime', 'Rook', 'Salt',
  'Soot', 'Tarn', 'Thorn', 'Ul', 'Vesper', 'Vetch', 'Wold', 'Wyrm', 'Yew', 'Ys',
]);

/** Second themes. Fused, they are one word: Cinder + maw = Cindermaw. */
export const MONSTER_TAIL = uniq([
  'maw', 'wight', 'ling', 'born', 'ghast', 'craw', 'spine', 'wick', 'clot', 'shank',
  'brand', 'worm', 'cob', 'kin', 'jaw', 'hide', 'claw', 'rift', 'vein', 'knot',
  'horn', 'tine', 'back', 'ward', 'eye', 'ash', 'ull', 'spit',
]);

/** What office the beast holds, after its name. */
export const MONSTER_ROLE = uniq([
  'Warden', 'Clerk', 'Maw', 'Hound', 'Wright', 'Shade', 'Mourner', 'Crawler',
  'Governor', 'Auditor', 'Stanchion', 'Ostler', 'Tithe', 'Drawer', 'Reeve',
  'Keeper', 'Marshal', 'Hunter', 'Wight', 'Knight', 'Herdsman', 'Tollman',
  'Factor', 'Bailiff',
]);

/** A maker's name, fused, for a piece that is called after someone. */
export const GEAR_A = uniq([
  'Ald', 'Ash', 'Ber', 'Bram', 'Brun', 'Cad', 'Cen', 'Cor', 'Dun', 'Ead',
  'Eld', 'Fen', 'Gar', 'God', 'Hal', 'Hart', 'Here', 'Ing', 'Ivo', 'Lan',
  'Leof', 'Mor', 'Ned', 'Orm', 'Os', 'Pell', 'Rad', 'Rolf', 'Sel', 'Sig',
  'Stan', 'Thur', 'Tor', 'Ul', 'Var', 'Wal', 'Wil', 'Wulf', 'Wyn', 'Ys',
]);
export const GEAR_B = uniq([
  'ric', 'red', 'wald', 'win', 'gar', 'mund', 'bert', 'helm', 'ward', 'frith',
  'bald', 'ard', 'wine', 'heard', 'orn', 'ulf', 'mod', 'ith', 'el', 'ic',
  'on', 'an', 'or', 'en',
]);

/** `called the Quiet`. */
export const GEAR_QUALITY = uniq([
  'Quiet', 'Patient', 'Late', 'Lesser', 'Elder', 'Unhurried', 'Thrifty', 'Fair',
  'Grim', 'Hale', 'Lean', 'Plain', 'Proud', 'Wary', 'Sober', 'Early', 'Steadfast',
  'Unbowed', 'Careful', 'Honest', 'Spare', 'True', 'Even', 'Hard', 'Mild',
  'Proven', 'Kept', 'Mended', 'Twice-Cut', 'Unpolished', 'Bright', 'Dull',
  'Heavy', 'Light', 'Narrow', 'Broad', 'Old', 'New', 'Sworn', 'Unsworn',
]);

/** `called Grey-Haft`. The two halves are the piece, not the person. */
export const GEAR_NICK_A = uniq([
  'Grey', 'Iron', 'Red', 'Long', 'Bent', 'Black', 'Cold', 'Fair', 'Thin', 'Sharp',
  'Oak', 'Salt', 'Bright', 'Hollow', 'Old', 'Split', 'Brass', 'Tin',
]);
export const GEAR_NICK_B = uniq([
  'Haft', 'Pommel', 'Edge', 'Nail', 'Bit', 'Rowel', 'Stitch', 'Seam',
  'Cantle', 'Throat', 'Bell', 'Cheek', 'Tree', 'Mouth', 'Tang', 'Fuller',
]);

/** The noun of a procedural relic. The authored relics are not in this list. */
export const RELIC_A = uniq([
  'Ald', 'Ash', 'Bram', 'Cinder', 'Dun', 'Ead', 'Fen', 'Gilt', 'Hal', 'Hoar',
  'Kiln', 'Lode', 'Os', 'Rime', 'Salt', 'Sig', 'Thorn', 'Wal', 'Wulf', 'Ys',
  'Cor', 'Ivo', 'Ned', 'Ul',
]);
export const RELIC_B = uniq([
  'ric', 'wald', 'win', 'mund', 'helm', 'frith', 'ard', 'wine', 'orn', 'ulf',
  'red', 'gar', 'bert', 'ward', 'ith', 'an',
]);
export const RELIC_NOUN = uniq([
  'Writ', 'Charge', 'Seal', 'Nail', 'Lamp', 'Bit', 'Keepsake', 'Ordinance',
  'Fastening', 'Stamp', 'Ledger', 'Spur', 'Bridle', 'Signet', 'Mantle',
  'Jar', 'Torque', 'Helm', 'Shoeing', 'Reliquary',
]);

doubleNamePools({ // V1181_FARTHER
  MONSTER_HEAD, MONSTER_TAIL, MONSTER_ROLE, GEAR_A, GEAR_B, GEAR_QUALITY,
  GEAR_NICK_A, GEAR_NICK_B, RELIC_A, RELIC_B, RELIC_NOUN,
});

/** The closed lists this forge had to beat by sixteen. Counted from the source. */
export const OLD_SPACES = {
  uniqueTitle: 20 * 19,
  gearEpithet: 6,
  relicAffix: 16,
};

/** A unique's compounded title: `Cindermaw Warden`. */
export function monsterTitle(h) {
  const k = mix(h, 0xb8, 13);
  const who = fuse(at(MONSTER_HEAD, k), at(MONSTER_TAIL, k >>> 7));
  const role = at(MONSTER_ROLE, mix(k, 0xb9, 3));
  return `${who} ${role}`;
}

/**
 * The old title one time in four, when the caller still has one.
 * Otherwise the compounded title.
 */
export function uniqueTitle(h, oldTitle) {
  if (((h >>> 0) % 4) === 0 && oldTitle) return String(oldTitle);
  return monsterTitle(h);
}

/** What a piece is called, beside its own name. No comma. No bonus. */
export function gearCalled(h) {
  const k = mix(h, 0xc4, 9);
  const form = k % 4;
  if (form === 0) return fuse(at(GEAR_A, k), at(GEAR_B, k >>> 8));
  if (form === 1) return `the ${at(GEAR_QUALITY, k)}`;
  if (form === 2) return placeWord(k);
  return `${at(GEAR_NICK_A, k)}-${at(GEAR_NICK_B, k >>> 8)}`;
}

/** A procedural relic's name. Not one of the authored relics. */
export function artifactName(h) {
  const k = mix(h, 0xa4, 11);
  const who = fuse(at(RELIC_A, k), at(RELIC_B, k >>> 7));
  const noun = at(RELIC_NOUN, k >>> 3);
  const form = k % 3;
  if (form === 0) return `the ${who} ${noun}`;
  if (form === 1) return `${who} ${noun} of ${placeWord(k >>> 5)}`;
  return `the ${at(GEAR_QUALITY, k)} ${noun}`;
}

/** The old `Relic …` one time in four. The forge the rest of the time. */
export function artifactTitle(h, oldName) {
  if (((h >>> 0) % 4) === 0 && oldName) return String(oldName);
  return artifactName(h);
}

function distinct(list) {
  return new Set(list).size;
}

export function spaces() {
  const titles = [];
  for (const a of MONSTER_HEAD) {
    for (const b of MONSTER_TAIL) {
      const who = fuse(a, b);
      for (const role of MONSTER_ROLE) titles.push(`${who} ${role}`);
    }
  }
  const gear = [];
  for (const a of GEAR_A) for (const b of GEAR_B) gear.push(fuse(a, b));
  for (const q of GEAR_QUALITY) gear.push(`the ${q}`);
  for (const a of GEAR_NICK_A) for (const b of GEAR_NICK_B) gear.push(`${a}-${b}`);
  const relics = [];
  for (const a of RELIC_A) {
    for (const b of RELIC_B) {
      const who = fuse(a, b);
      for (const n of RELIC_NOUN) {
        relics.push(`the ${who} ${n}`);
        relics.push(`${who} ${n}`);
      }
    }
  }
  for (const q of GEAR_QUALITY) for (const n of RELIC_NOUN) relics.push(`the ${q} ${n}`);
  return {
    uniqueTitle: distinct(titles),
    gearCalled: distinct(gear),
    artifactName: distinct(relics),
  };
}

const BAD = /undefined|NaN|\s\s|,,|([a-z])\1\1/;

export function selfCheck() {
  const problems = [];
  const S = spaces();
  const O = OLD_SPACES;
  const want = (label, now, old) => {
    if (now < old * 16) problems.push(`${label}: ${now} names, short of 16 x ${old}`);
  };
  want('a unique\'s title', S.uniqueTitle, O.uniqueTitle);
  want('a called-name', S.gearCalled, O.gearEpithet);
  want('a procedural relic', S.artifactName, O.relicAffix);

  if (uniqueTitle(4, 'Hollow Warden') !== 'Hollow Warden') problems.push('the old title lost its quarter');
  if (uniqueTitle(1, 'Hollow Warden') === 'Hollow Warden') problems.push('the forge handed back the old title');
  if (uniqueTitle(1, 'Hollow Warden') !== monsterTitle(1)) problems.push('the forge title moved');
  if (artifactTitle(4, 'Relic of the First Charge') !== 'Relic of the First Charge') problems.push('the old relic lost its quarter');
  if (artifactTitle(1, 'Relic of the First Charge').startsWith('Relic ')) problems.push('the forged relic is still Relic');

  const seen = new Set();
  for (let i = 0; i < 4096; i++) {
    const h = mix(i, 0x98, 0x17);
    const t = monsterTitle(h);
    const g = gearCalled(h);
    const a = artifactName(h);
    if (t !== monsterTitle(h) || g !== gearCalled(h) || a !== artifactName(h)) {
      problems.push('a name moved between two asks');
      break;
    }
    for (const n of [t, g, a]) {
      if (!n || BAD.test(n) || !/^[A-Za-z]/.test(n)) {
        problems.push(`a malformed name: "${n}"`);
        break;
      }
    }
    if (g.includes(',') || g.includes('called')) problems.push(`a called-name will not sit in a sentence: "${g}"`);
    seen.add(t);
  }
  if (seen.size < 3000) problems.push(`4096 beasts gave only ${seen.size} different titles`);
  return problems;
}
