// ---------------------------------------------------------------------------
// NESTS — the barbarians' camps, villages and lairs on the March (v10.86).
//
// Douglas, 2026-10-16 07:58: "we should probably have barbarian / natives (of
// a wide array of humanoid species) nests or villages to attack / the lairs of
// the bandit armies ... their spoils should be fairly good gold and then if we
// have armies the item and armor booty from these nests / lairs / small
// dungeons should go to improve the low ranking footsoldiers on mass scale,
// and a scheme then for down-selling the less-good gear and comparison to get
// gold in our coffers should be implemented. that also means everybody else
// is doing it too! all the other factions." And: "the behavior of these nests
// should be like the red-color barbarians in civ1 through civ3".
//
// What the Civ barbarian does, and what a nest does here:
//
//   a camp stands in country nobody holds     a nest is placed away from every
//                                             town, and a new one rises in
//                                             country you have not scouted
//   it puts out units on a clock              a war-band leaves every few days,
//                                             a third to all of the nest's men
//   they march on the nearest city            a band makes for the nearest town;
//                                             if the rider is close, for the rider
//   they sack what they reach                 a band that beats a town's guard
//                                             takes coin from its holder, and
//                                             carries it home to the hoard
//   a camp destroyed pays out gold            a nest stormed pays its gold and
//                                             its hoard, and its booty
//   everyone fights them                      a rival house whose towns stand on
//                                             the March razes a nest it can beat
//
// Every fight is caravans.clash, the one rule the reprisal column and the
// road already use. Booty is dressed onto the lowest-ranked soldiers first,
// one piece a man before anyone gets a second, by the artificers' worth
// (specialty.worthOf) and the artificers' rates: what a man takes off sells
// at half its worth, a piece nobody needs at six-tenths. One scale for both.
// ---------------------------------------------------------------------------

import { pronOf } from './gender.js';   // v11.03 — pronOf: the one sex fact speaks
import { canUse } from './trickle.js';
import { worthOf } from './specialty.js';
import { wear, isMountSlotType } from './kit.js';
import { rankOfAny } from './companions.js';
import { placeWord } from './onomasty.js';
import { byId } from './fortcraft.js';   // V1159_RED_FORTS — the catalogue kind a place already is

/** The rates the artificers sell at (specialty.issue): the man's old piece, and a piece nobody needs. */
export const SELL_DISPLACED = 0.5;
export const SELL_SURPLUS = 0.6;

/**
 * The peoples who keep nests. `form` is what the place is: a bandit army's
 * lair, a village of natives, a den, or a barrow (a small dungeon). `arcana`
 * is where they are found most; 'all' anywhere. `str` adds to the nest's
 * strength, `gold` multiplies its purse, `booty` adds pieces.
 */
export const SPECIES = [
  { id: 'brigands',   name: 'brigand',      plural: 'brigands',      form: 'lair',    word: 'Lair',      glyph: 'b', ink: '#ff5a4a', arcana: 'all',     str: 2, gold: 1.25, booty: 1 },
  { id: 'reavers',    name: 'reaver',       plural: 'reavers',       form: 'lair',    word: 'Hold',      glyph: 'R', ink: '#ff4040', arcana: 'all',     str: 4, gold: 1.3,  booty: 1 },
  { id: 'goblins',    name: 'goblin',       plural: 'goblins',       form: 'den',     word: 'Warren',    glyph: 'g', ink: '#ff6a3a', arcana: 'verdure', str: 0, gold: 0.9,  booty: 0 },
  { id: 'hobgoblins', name: 'hobgoblin',    plural: 'hobgoblins',    form: 'village', word: 'War-camp',  glyph: 'h', ink: '#ff4a2a', arcana: 'ember',   str: 3, gold: 1.0,  booty: 2 },
  { id: 'kobolds',    name: 'kobold',       plural: 'kobolds',       form: 'barrow',  word: 'Tunnels',   glyph: 'k', ink: '#ff7a4a', arcana: 'ember',   str: -1, gold: 1.1, booty: 0 },
  { id: 'gnolls',     name: 'gnoll',        plural: 'gnolls',        form: 'village', word: 'Kraal',     glyph: 'G', ink: '#ff5030', arcana: 'verdure', str: 2, gold: 0.9,  booty: 1 },
  { id: 'bugbears',   name: 'bugbear',      plural: 'bugbears',      form: 'den',     word: 'Den',       glyph: 'B', ink: '#ff3a3a', arcana: 'umbra',   str: 4, gold: 0.9,  booty: 1 },
  { id: 'ogres',      name: 'ogre',         plural: 'ogres',         form: 'village', word: 'Steading',  glyph: 'O', ink: '#ff3030', arcana: 'rime',    str: 6, gold: 1.2,  booty: 1 },
  { id: 'lizardfolk', name: 'lizardman',    plural: 'lizardfolk',    form: 'village', word: 'Mire-town', glyph: 'l', ink: '#ff6050', arcana: 'verdure', str: 1, gold: 0.8,  booty: 1 },
  { id: 'troglodytes', name: 'troglodyte',  plural: 'troglodytes',   form: 'barrow',  word: 'Grotto',    glyph: 't', ink: '#ff5a5a', arcana: 'umbra',   str: 1, gold: 1.0,  booty: 1 },
  { id: 'boggarts',   name: 'boggart',      plural: 'boggarts',      form: 'village', word: 'Bog-hall',  glyph: 'q', ink: '#ff6a5a', arcana: 'verdure', str: 0, gold: 0.8,  booty: 0 },
  { id: 'hillclans',  name: 'hill-clansman', plural: 'hill-clans',   form: 'village', word: 'Hill-fort', glyph: 'c', ink: '#ff4a4a', arcana: 'rime',    str: 3, gold: 1.0,  booty: 2 },
  { id: 'beastmen',   name: 'beastman',     plural: 'beastmen',      form: 'den',     word: 'Herdstone', glyph: 'M', ink: '#ff3a2a', arcana: 'umbra',   str: 3, gold: 0.9,  booty: 1 },
  { id: 'cinderfolk', name: 'cinder-man',   plural: 'cinderfolk',    form: 'village', word: 'Ash-camp',  glyph: 'f', ink: '#ff5a20', arcana: 'ember',   str: 2, gold: 1.1,  booty: 1 },
  { id: 'rimefolk',   name: 'rime-raider',  plural: 'rimefolk',      form: 'village', word: 'Ice-hall',  glyph: 'r', ink: '#ff5070', arcana: 'rime',    str: 2, gold: 1.1,  booty: 1 },
  { id: 'gloamkin',   name: 'gloamkin',     plural: 'gloamkin',      form: 'barrow',  word: 'Barrow',    glyph: 'w', ink: '#ff4a6a', arcana: 'umbra',   str: 2, gold: 1.3,  booty: 2 },
  { id: 'skyreavers', name: 'sky-reaver',   plural: 'sky-reavers',   form: 'lair',    word: 'Eyrie',     glyph: 'y', ink: '#ff5a6a', arcana: 'aether',  str: 3, gold: 1.2,  booty: 1 },
  { id: 'deserters',  name: 'deserter',     plural: 'deserters',     form: 'lair',    word: 'Camp',      glyph: 'd', ink: '#ff4a3a', arcana: 'all',     str: 1, gold: 1.0,  booty: 3 },
];
export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

/** What each form is called in a sentence. */
export const FORM_WORDS = { lair: 'bandit lair', village: 'native village', den: 'den', barrow: 'barrow (a small dungeon)' };

/**
 * V1159_RED_FORTS — the flavor of walls on places the red peoples already keep.
 * Nothing here adds a people, moves a camp, or plants a fort on a band in the open.
 * Human red, already written: the hill-clans' hill-fort and the reavers' hold are the
 * stone castrum, and deep that same place is a walled cite — the real red city at the
 * center of their red ground. Deserters keep the marching camp their word already names.
 * Brigands keep a palisade. Gnolls, kobolds, boggarts and the rest keep the timber or
 * earth of the kraal, the tunnel mouth, the bog-hall. A band is men, and has no fort.
 */
export const RED_FORT = {
  lair: ['palisade', 'boma'],
  den: ['ringfort', 'longhousevillage'],
  village: ['gord', 'boma', 'longhousevillage'],
  barrow: ['ringfort', 'gord'],
};
export const SPECIES_FORT = {
  hillclans: ['castrum'],
  reavers: ['castrum'],
  deserters: ['marchcamp'],
  brigands: ['palisade'],
  gnolls: ['boma', 'gord'],
  kobolds: ['ringfort'],
  boggarts: ['boma', 'palisade'],
  hobgoblins: ['ringfort', 'gord'],
  ogres: ['gord', 'longhousevillage'],
  goblins: ['ringfort', 'palisade'],
  lizardfolk: ['boma', 'crannog'],
  bugbears: ['ringfort', 'boma'],        // V1192 — the seven unmapped, from the same tier-1 kinds
  troglodytes: ['ringfort'],
  beastmen: ['boma'],
  cinderfolk: ['gord', 'palisade'],
  rimefolk: ['gord', 'longhousevillage'],
  gloamkin: ['ringfort', 'gord'],
  skyreavers: ['palisade'],
};
/** V1208_FORT_VARIETY - the gamut must REACH the nests: each red people keeps its first kind (its flavour, as V1159 wrote) and adds kinds
 *  of OTHER FORMS true to its culture, so a month of nest sieges shows rings, rectangles, towers, contours, stars, mottes - not rings.
 *  Tier-1/2 kinds only (siegeLevelOf keeps the stockade/fort reading). A nest with `plan` set names its own kind outright. */
export const SPECIES_FORT_WIDE = {
  hillclans: ['castrum', 'hillfort', 'promontory', 'oppidum', 'broch'],
  reavers: ['castrum', 'shorefort', 'trelleborg', 'burh', 'towerhouse'],
  deserters: ['marchcamp', 'redoubt', 'sconce', 'blockhouse', 'wagenburg'],
  brigands: ['palisade', 'wagenburg', 'motte', 'bastle', 'blockhouse'],
  gnolls: ['boma', 'gord', 'pa', 'promontory'],
  kobolds: ['ringfort', 'hollowhill', 'warren', 'bastle'],
  boggarts: ['boma', 'palisade', 'crannog', 'hollowhill'],
  hobgoblins: ['ringfort', 'gord', 'towerhouse', 'castrum', 'peel'],
  ogres: ['gord', 'longhousevillage', 'motte', 'broch'],
  goblins: ['ringfort', 'palisade', 'warren', 'pa', 'wagenburg'],
  lizardfolk: ['boma', 'crannog', 'pukara', 'tulou'],
  bugbears: ['ringfort', 'boma', 'broch', 'nuraghe'],
  troglodytes: ['ringfort', 'warren', 'cliffdwelling', 'nuraghe'],
  beastmen: ['boma', 'pa', 'thornwall', 'promontory'],
  cinderfolk: ['gord', 'palisade', 'kasbah', 'ribat', 'emberforge'],
  rimefolk: ['gord', 'longhousevillage', 'rimehold', 'icewall', 'trelleborg'],
  gloamkin: ['ringfort', 'gord', 'hollowhill', 'stonecircle', 'shadowkeep'],
  skyreavers: ['palisade', 'rockfortress', 'cloudmonastery', 'martello'],
};
export function fortOf(nest) {
  const n = nest || {};
  const sp = SPECIES_BY_ID[n.species] || SPECIES[0];
  if (n.plan && byId(n.plan)) { const k = byId(n.plan); return { kind: k, name: k.name, castrum: k.id === 'castrum' || k.id === 'cite' || k.id === 'marchcamp' }; }   // V1208_FORT_VARIETY
  // the human reds keep V1159's signature at the shallow depths (the hill-fort IS the castrum; deserters keep their marching camp)
  // and widen from depth 2 - the deep red city (cite, depth 4+) is unchanged below. Monster nests widen at every depth.
  const human = sp.id === 'hillclans' || sp.id === 'reavers' || sp.id === 'deserters';
  let ids = (human && (n.depth | 0) <= 1) ? (SPECIES_FORT[sp.id] || RED_FORT.lair)
    : (SPECIES_FORT_WIDE[sp.id] || SPECIES_FORT[sp.id] || RED_FORT[n.form] || RED_FORT[sp.form] || RED_FORT.lair);
  ids = ids.filter((id) => byId(id));   // a kind the catalogue lacks is skipped, never a blank
  if (!ids.length) ids = RED_FORT.lair;
  if ((sp.id === 'hillclans' || sp.id === 'reavers') && (n.depth | 0) >= 4) ids = ['cite'];
  let h = 2166136261;
  for (const ch of String(n.id || sp.id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const kind = byId(ids[(h >>> 0) % ids.length]);
  return { kind, name: kind ? kind.name : 'a camp', castrum: !!(kind && (kind.id === 'castrum' || kind.id === 'cite' || kind.id === 'marchcamp')) };
}

/** V1163_NEST_LEVEL — timber and earth are a stockade. A castrum or a cite is a fort. Read as townwalls.siegeLevel reads a stage. */
const SIEGE_LEVEL = { cite: 2, castrum: 2, pukara: 2, hirajiro: 2, wengcheng: 3, hwaseong: 3, kremlin: 3, doublewall: 3, concentric: 3, theodosian: 3 };
export function siegeLevelOf(kind) {
  const id = kind && (kind.id || kind);
  return SIEGE_LEVEL[id] || 1;
}

/**
 * Where a people who are not already a stone city might rarely throw a palisade.
 * Measured kinds, not a rule that they always fortify:
 *   point — two waters meet at a corner. Amnya I on the Lower Ob (Piezonka, Schreiber
 *     et al., Antiquity 2023): hunter-gatherers, ditch and palisade across a promontory
 *     above a marshy river, late 7th millennium BC. The open camp beside it (Amnya II)
 *     was not fortified.
 *   neck — impassable ground on two opposite sides, or water against a drop. The
 *     Theopetra cave mouth (Kyparissi-Apostolika; thermoluminescence ~24–22 ka) is a
 *     stone heap across an entrance, read as a barrier to cold and animals, and the
 *     date is disputed as "the oldest structure." A neck in this terrain is the same
 *     idea: one wall across the only way.
 * A stone settlement wall (Tell es-Sultan, PPNA, Kenyon, ~8000 BC) is the other end,
 * and it is the red city's cite, not this stockade. Tel Hreiz's boulder seawall
 * (Galili et al. 2019) held back the sea; it is not drawn here.
 * Returns 'point', 'neck', or null. One in eight of the squares that are a choke.
 */
export function chokeOf(tiles, x, y) {
  if (!tiles) return null;
  const at = (dx, dy) => { const row = tiles[(y | 0) + dy]; return row ? row[(x | 0) + dx] : null; };
  const here = at(0, 0);
  if (!here || here === 'water' || here === 'mountain' || here === 'unmade') return null;
  const wet = (t) => t === 'water' || t === 'ford';
  const shut = (t) => t === 'mountain' || t === 'unmade';
  const N = at(0, -1), S = at(0, 1), E = at(1, 0), W = at(-1, 0);
  if ((wet(N) && wet(E)) || (wet(N) && wet(W)) || (wet(S) && wet(E)) || (wet(S) && wet(W))) return 'point';
  if ((shut(N) && shut(S)) || (shut(E) && shut(W))) return 'neck';
  if ((wet(N) && shut(S)) || (wet(S) && shut(N)) || (wet(E) && shut(W)) || (wet(W) && shut(E))) return 'neck';
  return null;
}
export function rareStockade(nest, tiles, x, y) {
  const where = chokeOf(tiles, x, y);
  if (!where) return null;
  if (fortOf(nest || {}).castrum) return null;
  let h = 2166136261;
  for (const ch of `${(nest && nest.id) || ''}:${x | 0},${y | 0}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return ((h >>> 0) % 8 === 0) ? where : null;
}
export function stockadeLine(where) {
  return where === 'point' ? 'a palisade, thrown across the point above the water'
    : where === 'neck' ? 'a palisade, thrown across the neck' : null;
}

function mix(a, b, c) {
  let h = ((a >>> 0) ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (b >>> 0), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (c >>> 0), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}
export function nestRng(seed) {
  // scrambled first: a raw LCG's first draw on neighbouring seeds sits in one narrow band
  let s = mix(seed >>> 0, 0x6e57, 0x9a) || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

/** How many nests a March holds at most: more the deeper you ride. */
export function nestCap(depth) {
  return 2 + Math.min(3, Math.floor(Math.max(0, depth | 0) / 3));
}

/** A people for a nest, weighted to the plane's arcana (three in four), else anyone. */
export function speciesFor(h, arcana) {
  const local = SPECIES.filter((s) => s.arcana === arcana || s.arcana === 'all');
  const pool = local.length > 2 && mix(h, 1, 3) % 4 !== 0 ? local : SPECIES;
  return pool[mix(h, 2, 5) % pool.length];
}

/** A nest's fighting strength, on the road's scale (riderStrength, reprisalStrength). */
export function nestStrength(depth, sp, h) {
  return Math.max(4, 6 + 3 * Math.max(0, depth | 0) + ((sp && sp.str) | 0) + (mix(h, 3, 7) % 5));
}

/** Its gold: fairly good, against a caravan's 10..48. The hoard is what it took. */
export function nestGold(nest) {
  const n = nest || {};
  const sp = SPECIES_BY_ID[n.species] || SPECIES[0];
  return Math.round((40 + 15 * Math.max(0, n.depth | 0) + 2 * (n.strength | 0)) * sp.gold) + Math.max(0, n.hoard | 0);
}

/**
 * What booty is: "item and armor booty", war gear a footsoldier can wear.
 * A piece outside these slots is taken only when the war gear runs short.
 */
export const BOOTY_SLOTS = ['head', 'body', 'wield', 'shield', 'legs', 'feet', 'arms', 'hands'];

/** Gather `want` pieces from an item maker, war gear first. */
export function gatherBooty(want, make) {
  const gear = [], other = [];
  for (let i = 0; i < want * 12 && gear.length < want; i++) {
    let it = null;
    try { it = make(); } catch (_) { it = null; }
    if (!it || !it.slotType || isMountSlotType(it.slotType)) continue;
    (BOOTY_SLOTS.includes(it.slotType) ? gear : other).push(it);
  }
  return gear.concat(other).slice(0, want);
}

/** How many pieces of booty it gives. */
export function bootyCount(nest) {
  const n = nest || {};
  const sp = SPECIES_BY_ID[n.species] || SPECIES[0];
  // en masse: a strong nest arms a lot of men, a piece for every four of its strength
  return 2 + Math.floor(Math.max(0, n.strength | 0) / 4) + (sp.booty | 0);
}

/** A whole nest, from a seed. `x`, `y` are where it stands. */
export function makeNest(seed, depth, arcana, x, y, day) {
  const h = mix(seed, x * 131 + y, depth | 0);
  const sp = speciesFor(h, arcana);
  const place = placeWord(mix(h, 9, 11));
  const strength = nestStrength(depth, sp, h);
  return {
    id: `nest:${x},${y}:${h % 99991}`,
    species: sp.id,
    form: sp.form,
    name: `${place} ${sp.word}`,
    depth: depth | 0,
    strength,
    hoard: 0,
    born: day | 0,
    cadence: 3 + (mix(h, 4, 13) % 3),
    nextBand: (day | 0) + 1 + (mix(h, 5, 17) % 3),
    bands: [],
    seq: 0,
    razed: false,
  };
}

/** A war-band out of a nest: a third of its men to all of them. */
export function bandFrom(nest, day, roll) {
  const r = Math.max(0, Math.min(1, Number(roll) || 0));
  const strength = Math.max(3, Math.round((nest.strength | 0) * (1 / 3 + (2 / 3) * r)));
  nest.seq = (nest.seq | 0) + 1;
  return { id: `${nest.id}:b${nest.seq}`, strength, born: day | 0, coin: 0, target: null };
}

/**
 * Where a band goes, Civ-fashion: the rider if within `sight`, else the
 * nearest town by steps. `towns` is [{x, y, name, key}].
 */
export function bandTarget(band, rider, towns, sight = 5) {
  if (rider && Math.abs(rider.x - band.x) + Math.abs(rider.y - band.y) <= sight) {
    return { kind: 'rider', x: rider.x, y: rider.y };
  }
  let best = null, bd = Infinity;
  for (const t of towns || []) {
    const d = Math.abs(t.x - band.x) + Math.abs(t.y - band.y);
    if (d < bd || (d === bd && best && String(t.key || t.name) < String(best.key || best.name))) { bd = d; best = t; }
  }
  return best ? { kind: 'town', x: best.x, y: best.y, name: best.name, key: best.key || best.name } : null;
}

/** A town's guard against a band, on the same scale: its size, its garrison, its holder's power. */
export function townGuard(size, garrison, power, walls = 0) {
  const base = size === 'capital' ? 16 : size === 'seat' ? 12 : size === 'chapter' ? 5 : 8;
  // v11.04 — glaze-shard walls: an Edge piece fired into the wall-tops (edgepieces.js)
  return base + (garrison ? 4 : 0) + Math.min(10, Math.floor(Math.max(0, power | 0) / 8)) + Math.max(0, walls | 0);
}

/** What a band takes from a town it beats: up to its strength and ten, never more than there is. */
export function sackTake(bandStrength, purse) {
  return Math.max(0, Math.min(Math.max(0, purse | 0), 10 + (bandStrength | 0)));
}

/** A rival house's strength against a nest. */
export function houseStrength(power) {
  return 6 + Math.floor(Math.max(0, power | 0) / 4);
}

/**
 * DRESS THE FOOT. `soldiers` are the men in the line (not officers);
 * `booty` the wearable pieces. The lowest-ranked man who can use a piece
 * and is improved by it takes it; nobody takes a second piece while any
 * other man who could use it has none from this haul. What he takes off is
 * sold at SELL_DISPLACED; a piece nobody is improved by at SELL_SURPLUS.
 *
 * Returns { equipped: [{ who, item, displaced, gain }], sold: [{ item, coin,
 * why: 'displaced' | 'surplus', who }], coin, comparisons: [string] }.
 * Mutates the soldiers' kits. Pure otherwise.
 */
export function dressTheFoot(soldiers, booty) {
  const out = { equipped: [], sold: [], coin: 0, comparisons: [] };
  const men = (soldiers || []).filter((c) => c && c.alive !== false);
  const taken = new Map();
  const items = (booty || []).filter(Boolean).slice()
    .sort((a, b) => (worthOf(b) - worthOf(a)) || String(a.name).localeCompare(String(b.name)));
  const sitting = (who, slotType) => {
    const worn = (who.kit && who.kit.worn) || {};
    let best = null;
    for (const w of Object.values(worn)) if (w && w.slotType === slotType && (!best || worthOf(w) > worthOf(best))) best = w;
    return best;
  };
  for (const it of items) {
    let pick = null, pickKey = null;
    if (it.slotType && !isMountSlotType(it.slotType)) {
      for (const who of men) {
        if (!canUse(who, it)) continue;
        const now = sitting(who, it.slotType);
        const gain = worthOf(it) - (now ? worthOf(now) : 0);
        if (gain <= 0) continue;
        if (now && (now.sworn || now.cursed)) continue;
        // fewest pieces from this haul, then the lowest rank, then the poorest in that slot
        const key = [taken.get(who) | 0, rankOfAny(who) | 0, now ? worthOf(now) : 0, -gain];
        if (!pickKey || lexLess(key, pickKey)) { pick = { who, now, gain }; pickKey = key; }
      }
    }
    if (pick) {
      const who = pick.who;
      if (!who.kit) who.kit = { pack: [], worn: {} };
      if (!who.kit.worn) who.kit.worn = {};
      const slotId = pick.now ? Object.keys(who.kit.worn).find((k) => who.kit.worn[k] === pick.now) : null;
      const w = wear(who.kit, it, slotId || undefined);
      if (w && w.ok) {
        taken.set(who, (taken.get(who) | 0) + 1);
        out.equipped.push({ who, item: it, displaced: w.displaced || null, gain: pick.gain });
        const was = w.displaced;
        out.comparisons.push(was
          ? `${who.name || 'a soldier'}: ${it.name} (${worthOf(it)}) over ${was.name} (${worthOf(was)})`
          : `${who.name || 'a soldier'}: ${it.name} (${worthOf(it)}), where ${pronOf(who).he} had nothing`);
        if (was) {
          const coin = Math.max(1, Math.round(worthOf(was) * SELL_DISPLACED));
          out.sold.push({ item: was, coin, why: 'displaced', who });
          out.coin += coin;
        }
        continue;
      }
    }
    const coin = Math.max(1, Math.round(worthOf(it) * SELL_SURPLUS));
    out.sold.push({ item: it, coin, why: 'surplus', who: null });
    out.coin += coin;
  }
  return out;
}

/** True when `a` sorts before `b`, element by element. */
function lexLess(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
}

/** The haul in one sentence, for the log. */
export function haulLine(nest, gold, dress, kept) {
  const sp = SPECIES_BY_ID[nest.species] || SPECIES[0];
  const bits = [`¤${gold} in gold`];
  if (dress.equipped.length) {
    const men = new Set(dress.equipped.map((e) => e.who)).size;
    bits.push(`${dress.equipped.length} piece${dress.equipped.length === 1 ? '' : 's'} put on ${men} of your foot`);
  }
  if (kept) bits.push(`${kept} into your pack`);
  if (dress.sold.length) bits.push(`${dress.sold.length} lesser piece${dress.sold.length === 1 ? '' : 's'} sold for ¤${dress.coin}`);
  return `The ${sp.plural} of ${nest.name} are broken. Spoils: ${bits.join('; ')}.`;
}

/** V1160_NEST_PILLAGE — the owner a nest band passes to the wrights' one burn. Never a house id. */
export function pillageOwner(nest) {
  return `nest:${(nest && nest.id) || 'band'}`;
}

export function selfCheck() {
  const problems = [];
  if (SPECIES.length < 16) problems.push(`only ${SPECIES.length} peoples keep nests`);
  const rfGn = fortOf({ id: 'nest:gnoll', species: 'gnolls', form: 'village' });
  const rfKo = fortOf({ id: 'nest:kobold', species: 'kobolds', form: 'barrow' });
  const rfBo = fortOf({ id: 'nest:boggart', species: 'boggarts', form: 'village' });
  const rfHi = fortOf({ id: 'nest:hill', species: 'hillclans', form: 'village', depth: 1 });
  const rfDeep = fortOf({ id: 'nest:hill', species: 'hillclans', form: 'village', depth: 5 });
  const rfRe = fortOf({ id: 'nest:reave', species: 'reavers', form: 'lair', depth: 1 });
  const rfDe = fortOf({ id: 'nest:des', species: 'deserters', form: 'lair' });
  if (!rfGn.kind || rfGn.kind.id === 'castrum' || rfGn.kind.id === 'cite') problems.push('a gnoll kraal reads as a city');
  if (!rfKo.kind || rfKo.kind.id === 'castrum') problems.push('a kobold mouth reads as a castrum');
  if (!rfBo.kind || rfBo.kind.id === 'castrum') problems.push('a boggart hall reads as a castrum');
  if (!rfHi.kind || rfHi.kind.id !== 'castrum') problems.push('the hill-fort is not the castrum');
  if (!rfDeep.kind || rfDeep.kind.id !== 'cite') problems.push('a deep hill-fort is not the red city');
  if (!rfRe.kind || rfRe.kind.id !== 'castrum') problems.push('the reaver hold is not the castrum');
  if (!rfDe.kind || rfDe.kind.id !== 'marchcamp') problems.push('deserters do not keep their marching camp');
  if (siegeLevelOf(rfHi.kind) !== 2 || siegeLevelOf(rfDeep.kind) !== 2) problems.push('a castrum or a cite is not a fort on the field');
  if (siegeLevelOf(rfGn.kind) !== 1 || siegeLevelOf(rfDe.kind) !== 1) problems.push('a kraal or a marching camp is not a stockade on the field');
  if (fortOf({ id: 'nest:gnoll', species: 'gnolls', form: 'village' }).kind.id !== rfGn.kind.id) problems.push('a nest fort moved');
  const rfCorner = [];
  for (let rfY = 0; rfY < 5; rfY++) rfCorner[rfY] = ['grass', 'grass', 'grass', 'grass', 'grass'];
  rfCorner[1][2] = 'water'; rfCorner[2][3] = 'water';
  if (chokeOf(rfCorner, 2, 2) !== 'point') problems.push('two waters meeting is not a point');
  if (rareStockade({ id: 'x', species: 'hillclans', depth: 1 }, rfCorner, 2, 2)) problems.push('a hill-fort threw a makeshift stockade');
  if (rareStockade({ id: 'x', species: 'gnolls' }, rfCorner, 0, 0)) problems.push('a stockade on open ground');
  const rfNeck = rfCorner.map((row) => row.slice());
  rfNeck[1][2] = 'mountain'; rfNeck[2][3] = 'grass'; rfNeck[3][2] = 'mountain';
  if (chokeOf(rfNeck, 2, 2) !== 'neck') problems.push('a pass between peaks is not a neck');
  let rfThrew = 0;
  for (let rfI = 0; rfI < 40; rfI++) if (rareStockade({ id: 'nest:' + rfI, species: 'gnolls' }, rfCorner, 2, 2)) rfThrew++;
  if (rfThrew < 1 || rfThrew > 12) problems.push(`the choke stockade fired ${rfThrew} times in 40, not rarely`);
  if (new Set(SPECIES.map((s) => s.id)).size !== SPECIES.length) problems.push('two peoples share an id');
  for (const f of ['lair', 'village', 'den', 'barrow']) {
    if (!SPECIES.some((s) => s.form === f)) problems.push(`no people keeps a ${f}`);
  }
  // deterministic, and the scale holds
  const a = makeNest(7, 3, 'ember', 10, 12, 4), b = makeNest(7, 3, 'ember', 10, 12, 4);
  if (JSON.stringify(a) !== JSON.stringify(b)) problems.push('a nest moved between two makings');
  const shallow = makeNest(1, 1, 'verdure', 5, 5, 0), deep = makeNest(1, 9, 'verdure', 5, 5, 0);
  if (!(deep.strength > shallow.strength)) problems.push('a deep nest is not stronger');
  if (!(nestGold(shallow) >= 49)) problems.push(`a shallow nest pays only ¤${nestGold(shallow)}, under a rich caravan`);
  if (nestGold({ ...shallow, hoard: 30 }) !== nestGold(shallow) + 30) problems.push('the hoard is not paid out');
  // a band is a third to all of the nest
  const lo = bandFrom({ ...a }, 5, 0), hi = bandFrom({ ...a }, 5, 1);
  if (lo.strength > Math.ceil(a.strength / 3) + 1 || hi.strength !== a.strength) problems.push('a band is not a third to all');
  // Civ: the rider when close, else the nearest town
  const band = { x: 10, y: 10 };
  const towns = [{ x: 20, y: 10, name: 'Far' }, { x: 12, y: 11, name: 'Near' }];
  if ((bandTarget(band, { x: 30, y: 30 }, towns) || {}).name !== 'Near') problems.push('a band did not make for the nearest town');
  if ((bandTarget(band, { x: 11, y: 12 }, towns) || {}).kind !== 'rider') problems.push('a band ignored a rider in sight');
  if (sackTake(10, 5) !== 5 || sackTake(4, 100) !== 14) problems.push('a sack takes more than there is, or no limit');
  // dress: the bare low man first, one piece a man, the rest sold at the artificers' rates
  const helm = (n, ac) => ({ name: n, slotType: 'head', bonuses: { ac } });
  const lowA = { id: 'footman', name: 'Low A', job: 'Retainer', rung: 0, alive: true, kit: { pack: [], worn: {} } };
  const lowB = { id: 'footman', name: 'Low B', job: 'Retainer', rung: 0, alive: true, kit: { pack: [], worn: {} } };
  const high = { id: 'serjeant', name: 'High', job: 'Retainer', rung: 4, alive: true, kit: { pack: [], worn: {} } };
  const old = helm('old cap', 1);
  wear(lowB.kit, old);
  wear(high.kit, helm('good helm', 5));   // so the hat is nobody's gain, and the steel is the low man's
  const d = dressTheFoot([high, lowA, lowB], [helm('iron helm', 4), helm('steel helm', 6), helm('bad hat', 0)]);
  const got = new Map(d.equipped.map((e) => [e.who.name, e.item.name]));
  if (got.get('Low A') !== 'steel helm') problems.push(`the bare low man did not take the best piece (${got.get('Low A')})`);
  if (got.get('Low B') !== 'iron helm') problems.push(`the second low man did not take the next (${got.get('Low B')})`);
  if (got.has('High')) problems.push('a higher man was dressed while the low line still wanted');
  const oldSold = d.sold.find((s) => s.item === old);
  if (!oldSold || oldSold.coin !== Math.max(1, Math.round(worthOf(old) * SELL_DISPLACED))) problems.push('the displaced cap was not sold at the artificers\' half');
  const hat = d.sold.find((s) => s.item.name === 'bad hat');
  if (!hat || hat.why !== 'surplus' || hat.coin !== Math.max(1, Math.round(worthOf(hat.item) * SELL_SURPLUS))) problems.push('the piece nobody wanted was not sold at six-tenths');
  if (d.coin !== d.sold.reduce((n, s) => n + s.coin, 0)) problems.push('the sale does not add up');
  if (!d.comparisons.length || !/over old cap/.test(d.comparisons.join(' '))) problems.push('the comparison is not said');
  // booty is war gear first
  let n = 0;
  const pool = [{ name: 'ring', slotType: 'finger' }, { name: 'saddle', slotType: 'saddle' }, helm('cap', 1)];
  const got2 = gatherBooty(2, () => Object.assign({}, pool[n++ % pool.length]));
  if (got2.some((it) => it.slotType !== 'head')) problems.push(`booty took ${got2.map((i) => i.slotType).join(',')} before war gear`);
  const none = dressTheFoot([], [helm('lonely helm', 3)]);
  if (none.equipped.length || none.sold.length !== 1) problems.push('with no army the booty did not sell');
  const rfOwn = pillageOwner({ id: 'nest:1,2:3' });
  if (rfOwn === 'you' || rfOwn.indexOf('nest:') !== 0) problems.push('a nest band borrows a house id');
  return problems;
}
