// ---------------------------------------------------------------------------
// ONOMASTY — the name forge for towns and people (v10.86).
//
// Douglas, 2026-10-16: "increase the name list of both the towns and the
// people by a factor of 16:1 and maybe in conjunction with that make the
// compounding of names way more complex".
//
// Before this module a dozen small lists did the naming, each on its own:
// folk.js (152 firsts x 144 seconds), heraldry's rulers (12 given names a set,
// 12 epithets) and house stems (20), the inn (24 x 12), stepchildren (12),
// vassals (12 x 12), settlers (20 x 16 syllables), and the towns of the March,
// the country and the deep, which all wore `<house stem> <one of 7 or 9
// words>`. Measured in `_out/probes/probe_namespace_old_v1086.mjs`.
//
// Every one of those lists stays where it was and is still drawn from. This
// module is what the callers reach for the rest of the time, and it COMPOUNDS:
//
//   a given name is two Old English / Norman themes fused (Ald + ric, Ead +
//   gyth), or a plain word for the neutral set (Sloe, Tarn);
//   a byname is one of six forms: a patronymic (FitzAldric, Osricson, verch
//   Godwin), where they are from (of Thornhythe), where they live (of the Low
//   Causeway), their trade (the Lorimer), a nickname (Crook-Shank), or a
//   quality (the Unhurried);
//   a town is a head and a tail fused (Bly + thwaite), and may carry a
//   qualifier before (Nether, Chipping) or after (Magna, under Edge), or be
//   somebody's (Hulme's Folly); a house's town keeps the house stem first so
//   the map still says whose it is.
//
// Pure and deterministic: every function takes a 32-bit hash and returns the
// same name for it, so a save that stored no name gets the same one back.
// The self-check proves each space is at least sixteen times the old one.
// ---------------------------------------------------------------------------

import { doubleNamePools } from './farther.js'; // V1181_FARTHER

// v10.98 — the one mixer, shared with the thing forge.
export function mix(a, b, c) {
  let h = ((a >>> 0) ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (b >>> 0), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (c >>> 0), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}
const uniq = (a) => [...new Set(a)];
const at = (list, h) => list[(h >>> 0) % list.length];

/**
 * Fuse two parts into one word the way English place and personal names
 * fuse: a doubled letter at the seam is spoken once (Wulf + frith =
 * Wulfrith), and two vowels meeting lose the first (Ire + ard = Irard).
 */
export function fuse(a, b) {
  const head = String(a), tail = String(b).toLowerCase();
  if (!head) return tail.charAt(0).toUpperCase() + tail.slice(1);
  const x = head[head.length - 1].toLowerCase(), y = tail[0];
  if (x === y) return head + tail.slice(1);
  if ('aeiou'.includes(x) && 'aeiou'.includes(y)) {
    // Every vowel at the seam goes, or Bea + een speaks as Beeen.
    let s = head;
    while (s.length > 1 && 'aeiou'.includes(s[s.length - 1].toLowerCase())) s = s.slice(0, -1);
    return s + tail;
  }
  return head + tail;
}

// ---------------------------------------------------------------------------
// PEOPLE
// ---------------------------------------------------------------------------

/** First themes of a two-theme given name. */
export const PROTO = uniq([
  'Ald', 'Ael', 'Al', 'Ash', 'Bal', 'Ber', 'Bran', 'Brun', 'Cad', 'Cen',
  'Col', 'Cuth', 'Cyn', 'Dun', 'Ead', 'Ed', 'Eld', 'Elf', 'Eor', 'Fen',
  'Frid', 'Gar', 'Gis', 'God', 'Gund', 'Hal', 'Har', 'Here', 'Hild', 'Hroth',
  'Hun', 'Ing', 'Isen', 'Kel', 'Leof', 'Mar', 'Mer', 'Mod', 'Nor', 'Ord',
  'Os', 'Rad', 'Ric', 'Ros', 'Sae', 'Sig', 'Stan', 'Sun', 'Tor', 'Thur',
  'Ulf', 'Wal', 'Wig', 'Wil', 'Win', 'Wulf', 'Wyn', 'Bea', 'Ecg', 'Frith',
  'Gold', 'Helm', 'Aed', 'Ama', 'Bert', 'Cor', 'Dor', 'Ever', 'Gal', 'Ivo',
  'Lan', 'Mal', 'Per', 'Rom', 'Ser', 'Tam', 'Ves', 'Ys',
]);

/** Second themes that make a man's name. */
export const DEUT_M = uniq([
  'ric', 'red', 'wald', 'wulf', 'stan', 'gar', 'mund', 'bert', 'win', 'here',
  'helm', 'ward', 'frith', 'mer', 'noth', 'bald', 'brand', 'ard', 'wine', 'sige',
  'heard', 'ran', 'ion', 'an', 'en', 'ol', 'ac', 'ick', 'el', 'as',
  'orn', 'ar', 'ast', 'ulf', 'ulph', 'mod', 'van', 'ard', 'ens', 'ot',
  'ery', 'ric', 'dred', 'with', 'old', 'oc', 'ulf', 'gest',
]);

/** Second themes that make a woman's name. */
export const DEUT_F = uniq([
  'wen', 'wyn', 'hild', 'gyth', 'burh', 'flaed', 'ith', 'a', 'ia', 'is',
  'ette', 'elle', 'ine', 'wenna', 'dis', 'run', 'ild', 'swith', 'thryth', 'gifa',
  'wara', 'lin', 'ora', 'ana', 'essa', 'ys', 'ella', 'ise', 'eth', 'ynne',
  'ona', 'ilde', 'auda', 'oda', 'iva', 'enna', 'ira', 'aud', 'ive', 'ota',
  'ele', 'een', 'ota', 'wise', 'lyn', 'ice',
]);

/** A plain word somebody answers to, man or woman alike. */
export const NEUTRAL = uniq([
  'Ash', 'Brack', 'Cinder', 'Dray', 'Fen', 'Grey', 'Harrow', 'Lark', 'Quill', 'Rue',
  'Slate', 'Wren', 'Sloe', 'Tarn', 'Moss', 'Sedge', 'Flint', 'Rowan', 'Hazel', 'Teal',
  'Rook', 'Kite', 'Finch', 'Merle', 'Briar', 'Thorn', 'Heath', 'Linden', 'Alder', 'Bracken',
  'Ember', 'Frost', 'Rime', 'Shale', 'Tallow', 'Wick', 'Gorse', 'Burr', 'Cobble', 'Dunn',
  'Garnet', 'Jet', 'Kestrel', 'Larch', 'Marl', 'Nettle', 'Onyx', 'Pike', 'Reed', 'Sable',
  'Tansy', 'Umber', 'Vetch', 'Wold', 'Yew', 'Birch', 'Clove', 'Dusk', 'Elder', 'Fallow',
  'Gale', 'Holm', 'Ivy', 'Juniper', 'Knot', 'Loam', 'Mallow', 'Nightjar', 'Oriel', 'Pewter',
  'Quince', 'Rush', 'Sorrel', 'Thistle', 'Ochre', 'Vane', 'Weld', 'Yarrow', 'Bell', 'Corrie',
  'Dale', 'Embry', 'Flax', 'Glass', 'Hob', 'Ingle', 'Jay', 'Keel', 'Ling', 'Mead',
]);

/** Who the man sits beside: his trade, as a byname. */
export const TRADES = uniq([
  'Farrier', 'Ostler', 'Lorimer', 'Saddler', 'Spurrier', 'Cutler', 'Armourer', 'Bowyer', 'Fletcher', 'Stringer',
  'Cooper', 'Turner', 'Joiner', 'Sawyer', 'Weaver', 'Tucker', 'Fuller', 'Mercer', 'Chandler', 'Tanner',
  'Glazier', 'Tiler', 'Thatcher', 'Mason', 'Carter', 'Miller', 'Brewer', 'Baker', 'Butcher', 'Vintner',
  'Taverner', 'Fishmonger', 'Smith', 'Wheeler', 'Dyer', 'Roper', 'Shearer', 'Crier', 'Sexton', 'Ferryman',
  'Tinker', 'Clerk', 'Reeve', 'Bailiff', 'Herald', 'Falconer', 'Huntsman', 'Forester', 'Warrener', 'Shepherd',
  'Drover', 'Swineherd', 'Gooseherd', 'Hayward', 'Woodward', 'Collier', 'Charcoaler', 'Potter', 'Skinner', 'Furrier',
  'Barber', 'Leech', 'Scrivener', 'Limner', 'Binder', 'Parchmenter', 'Chapman', 'Pedlar', 'Wainwright', 'Cartwright',
  'Shipwright', 'Plowright', 'Ropemaker', 'Netmaker', 'Basketmaker', 'Candlemaker', 'Bellfounder', 'Lampwright', 'Salter', 'Spicer',
  'Draper', 'Hosier', 'Glover', 'Girdler', 'Pinner', 'Needler', 'Hatter', 'Cordwainer', 'Cobbler', 'Lanternman',
]);

/** A quality, as `the <quality>`. */
export const QUALITIES = uniq([
  'Quiet', 'Patient', 'Late', 'Courteous', 'Lesser', 'Younger', 'Elder', 'Unbudging', 'Short', 'Cold',
  'Unread', 'Unhorsed', 'Punctual', 'Undersigned', 'Unappealed', 'Provincial', 'Unhurried', 'Thrifty', 'Careful', 'Fair',
  'Bold', 'Grim', 'Hale', 'Lame', 'Lean', 'Loud', 'Meek', 'Mild', 'Plain', 'Proud',
  'Quick', 'Rash', 'Sly', 'Stout', 'Tall', 'Wary', 'Wise', 'Young', 'Old', 'Pious',
  'Lucky', 'Unlucky', 'Sober', 'Thirsty', 'Honest', 'Twice-Wed', 'Unwed', 'Widowed', 'Unforgiving', 'Forgiven',
  'Saddle-Sore', 'Well-Shod', 'Ill-Shod', 'Footsore', 'Sleepless', 'Early', 'Grey', 'Fallow', 'Remembered', 'Forgotten',
  'Thrice-Sworn', 'Unsworn', 'Foresworn', 'Pardoned', 'Absent', 'Unannounced', 'Overdue', 'Prompt', 'Lettered', 'Unlettered',
  'Merry', 'Dour', 'Ruddy', 'Pale', 'Swarthy', 'Freckled', 'Bald', 'Shaggy', 'Lanky', 'Squat',
  'Gentle', 'Hard', 'Unready', 'Ready', 'Steadfast', 'Fickle', 'Unbowed', 'Penniless', 'Moneyed', 'Indebted',
]);

/** The first half of a nickname: how the thing is. */
export const NICK_A = uniq([
  'Grey', 'Iron', 'Red', 'Crook', 'Long', 'Short', 'Bent', 'Black', 'White', 'Cold',
  'Fair', 'Fell', 'Stout', 'Thin', 'Wry', 'Quick', 'Slow', 'Half', 'Sharp', 'Silver',
  'Copper', 'Tin', 'Oak', 'Salt', 'Stone', 'Bright', 'Hollow', 'Broad', 'Lean', 'Loud',
  'Soft', 'Hard', 'Odd', 'Wide', 'Old', 'Green', 'Two', 'Nine', 'Lantern', 'Ink',
  'Wax', 'Lead', 'Glass', 'Burnt', 'Split', 'Bare', 'Mud', 'Brass',
]);
/** The second half of a nickname: which part of him it is. */
export const NICK_B = uniq([
  'Hand', 'Beard', 'Back', 'Foot', 'Eye', 'Tooth', 'Jaw', 'Shank', 'Brow', 'Heart',
  'Tongue', 'Coat', 'Cloak', 'Spur', 'Shield', 'Knee', 'Neck', 'Fist', 'Nose', 'Ear',
  'Mane', 'Rein', 'Boot', 'Cap', 'Hood', 'Purse', 'Penny', 'Thumb', 'Cheek', 'Lip',
  'Skull', 'Rib', 'Blade', 'Lance', 'Hoof', 'Finger', 'Belly', 'Elbow', 'Saddle', 'Stirrup',
]);

/** `of the <adj> <feature>`: where in a town somebody lives. */
export const PLACE_ADJ = uniq([
  'Low', 'High', 'Ash', 'Cold', 'Salt', 'Long', 'Grey', 'Nine', 'Green', 'Rime',
  'Ember', 'Iron', 'Stone', 'Old', 'Broken', 'Bent', 'Quiet', 'Bell', 'Mill', 'Kiln',
  'Crooked', 'Narrow', 'Wide', 'Deep', 'Upper', 'Nether', 'Willow', 'Thorn', 'Chalk', 'Clay',
  'Red', 'Black', 'White', 'Hollow', 'Sunken', 'Drowned', 'Burnt', 'New', 'Lesser', 'Outer',
]);
export const PLACE_FEATURE = uniq([
  'Ford', 'Gate', 'Wells', 'Stair', 'Hollow', 'Road', 'Bridge', 'Yard', 'Lane', 'Cross',
  'Mere', 'Fen', 'Moor', 'Hill', 'Wood', 'Field', 'Bank', 'Wharf', 'Market', 'Tower',
  'Chapel', 'Barrow', 'Weir', 'Sound', 'Downs', 'Combe', 'Heath', 'Holt', 'Tarn', 'Garth',
  'Steading', 'Fold', 'Brook', 'Rise', 'Dyke', 'Causeway', 'Pound', 'Close', 'Row', 'Stables',
]);

/** Second themes that make a name for anyone: Ashling, Corrow. */
export const DEUT_N = uniq([
  'in', 'el', 'an', 'ey', 'ow', 'yn', 'is', 'o', 'y', 'er',
  'et', 'at', 'ock', 'ling', 'kin', 'wy', 'ith', 'ell',
]);

/** The two-theme given name for a set: 'm', 'f', or 'n'. A plain word one time in three for 'n'. */
export function compoundGiven(h, set) {
  if (set === 'n') {
    if ((h >>> 5) % 3 === 0) return at(NEUTRAL, h);
    return fuse(at(PROTO, h >>> 3), at(DEUT_N, mix(h, 0x6e, 7)));
  }
  return fuse(at(PROTO, h >>> 3), at(set === 'f' ? DEUT_F : DEUT_M, mix(h, 0x61, 7)));
}

/**
 * A given name. `curated` is the caller's own list, kept in use: one draw in
 * four still comes from it, so the names a player has met keep turning up.
 */
export function givenName(h, set, curated) {
  const s = set === 'm' || set === 'f' || set === 'n' ? set : at(['m', 'f', 'm', 'f', 'n'], mix(h, 0x5e7, 3));
  if (curated && curated.length && mix(h, 0xc0, 5) % 4 === 0) return at(curated, mix(h, 0xc1, 9));
  return compoundGiven(mix(h, 0x9a, 11), s);
}

/** The six forms a byname takes. */
export const BYNAME_FORMS = ['patronymic', 'from', 'dwells', 'trade', 'nickname', 'quality'];

/**
 * A byname, in one of the six forms. `set` decides son or daughter on a
 * patronymic. `curated` is the caller's own list, still drawn one time in
 * four.
 */
export function byname(h, set, curated) {
  if (curated && curated.length && mix(h, 0xb0, 5) % 4 === 0) return at(curated, mix(h, 0xb1, 9));
  const form = BYNAME_FORMS[mix(h, 0xb2, 13) % BYNAME_FORMS.length];
  const k = mix(h, 0xb3, 17);
  if (form === 'patronymic') {
    const father = compoundGiven(k, 'm');
    const way = (k >>> 7) % 3;
    if (set === 'f') return way === 0 ? `verch ${father}` : `${father}sdaughter`;
    return way === 0 ? `Fitz${father}` : way === 1 ? `ap ${father}` : `${father}son`;
  }
  if (form === 'from') return `of ${placeWord(k)}`;
  if (form === 'dwells') return `of the ${at(PLACE_ADJ, k)} ${at(PLACE_FEATURE, k >>> 9)}`;
  if (form === 'trade') return `the ${at(TRADES, k)}`;
  if (form === 'nickname') return `${at(NICK_A, k)}-${at(NICK_B, k >>> 9)}`;
  return `the ${at(QUALITIES, k)}`;
}

/** Man, woman or either, from a hash, when the caller does not say. */
export function setFor(h) {
  return at(['m', 'f', 'm', 'f', 'n'], mix(h, 0x5e7, 3));
}

/** A whole person: given name and byname. */
export function personName(h, set, curatedGiven, curatedBy) {
  const s = set === 'm' || set === 'f' || set === 'n' ? set : setFor(h);
  return `${givenName(mix(h, 1, 0x1d), s, curatedGiven)} ${byname(mix(h, 2, 0x2e), s, curatedBy)}`;
}

// ---------------------------------------------------------------------------
// TOWNS
// ---------------------------------------------------------------------------

/** The first half of a fused place name. The settlers' twenty come first. */
export const HEADS = uniq([
  'Ash', 'Bram', 'Cold', 'Dun', 'Elm', 'Fen', 'Gar', 'Hal', 'Ire', 'Kes',
  'Lan', 'Mor', 'Nor', 'Oak', 'Pell', 'Rook', 'Sal', 'Thorn', 'Wend', 'Yar',
  'Alder', 'Ald', 'Bar', 'Beck', 'Birch', 'Black', 'Bly', 'Bourn', 'Brack', 'Brad',
  'Brom', 'Burn', 'Carl', 'Chal', 'Clay', 'Crane', 'Crow', 'Dal', 'Dar', 'Deep',
  'Dray', 'East', 'Eg', 'Ember', 'Ever', 'Fair', 'Far', 'Fern', 'Flax', 'Flint',
  'Fox', 'Frost', 'Glen', 'Gold', 'Gorse', 'Grim', 'Grey', 'Ham', 'Hare', 'Hart',
  'Hazel', 'Heath', 'Hen', 'Holly', 'Horn', 'Hun', 'Ick', 'Ken', 'Kirk', 'Knap',
  'Lang', 'Lark', 'Lea', 'Lin', 'Long', 'Lud', 'Marl', 'Mark', 'Mel', 'Mill',
  'Moss', 'Nether', 'New', 'Ock', 'Old', 'Ox', 'Pen', 'Pike', 'Quen', 'Rad',
  'Rams', 'Raven', 'Red', 'Rime', 'Ross', 'Rush', 'Rye', 'Salt', 'Sand', 'Sed',
  'Shep', 'Silver', 'Skel', 'Sloe', 'Stain', 'Stan', 'Stock', 'Stone', 'Strat', 'Sud',
  'Swan', 'Tad', 'Tarn', 'Thack', 'Thurl', 'Tor', 'Twy', 'Ul', 'Wal', 'War',
  'Wat', 'Wel', 'West', 'Whit', 'Wil', 'Win', 'Wold', 'Wolf', 'Wy', 'Yew',
]);

/** The second half of a fused place name. The settlers' sixteen come first. */
export const TAILS = uniq([
  'ford', 'stead', 'wick', 'hold', 'mere', 'ton', 'by', 'well', 'gate', 'combe',
  'hithe', 'ley', 'brook', 'thorpe', 'field', 'stow', 'bury', 'borough', 'caster', 'chester',
  'den', 'don', 'dale', 'ham', 'hurst', 'ing', 'ington', 'kirk', 'leigh', 'low',
  'minster', 'more', 'ness', 'over', 'port', 'shaw', 'side', 'stone', 'thwaite', 'wardine',
  'worth', 'wood', 'wold', 'bourne', 'burn', 'haven', 'holm', 'sey', 'stoke', 'cott',
  'bridge', 'cliff', 'cross', 'dean', 'fold', 'garth', 'land', 'marsh', 'moor', 'pool',
  'stall', 'mouth', 'hope', 'howe', 'keld', 'beck', 'wark', 'wich', 'ridge', 'thwait',
]);

/** A word that follows a house stem: `Vael Ford`. The March's seven and the country's seven come first. */
export const TOWN_ENDS = uniq([
  'Ford', 'Gate', 'March', 'Hold', 'Wick', 'Burgh', 'Staithe',
  'Steading', 'Garth', 'Croft', 'Fold', 'Market', 'Meadow',
  'Bridge', 'Cross', 'Mere', 'Mill', 'Moor', 'Heath', 'Hill', 'Holt', 'Hythe', 'Keep',
  'Landing', 'Lea', 'Marsh', 'Minster', 'Mouth', 'Ness', 'Pool', 'Port', 'Reach', 'Rest',
  'Rise', 'Row', 'Scar', 'Shaw', 'Stead', 'Stoke', 'Stow', 'Tarn', 'Thorpe', 'Tor',
  'Town', 'Wall', 'Water', 'Weir', 'Well', 'Wells', 'Wold', 'Wood', 'Yard', 'Barrow',
  'Beck', 'Brook', 'Burn', 'Combe', 'Dale', 'Dean', 'Down', 'Downs', 'End', 'Fell',
  'Field', 'Grange', 'Green', 'Grove', 'Haven', 'Head', 'Hollow', 'Hope', 'Howe', 'Hurst',
  'Knoll', 'Lane', 'Leigh', 'Lodge', 'Lynch', 'Mead', 'Mire', 'Mount', 'Nook', 'Orchard',
  'Pound', 'Quay', 'Ridge', 'Ring', 'Sands', 'Side', 'Slade', 'Spring', 'Stair', 'Stile',
  'Stone', 'Strand', 'Street', 'Tower', 'Vale', 'Warren', 'Wharf', 'Wych', 'Acre', 'Bank',
  'Bourne', 'Castle', 'Chase', 'Close', 'Common', 'Court', 'Dyke', 'Edge', 'Fen', 'Firth',
  'Foss', 'Gill', 'Hall', 'Ham', 'Harbour', 'Knap', 'Lees', 'Moss', 'Pike', 'Rigg',
  'Shore', 'Spital', 'Tye', 'Causeway', 'Fair', 'Cote', 'Bury',
]);

/** What a town says before itself: `Nether Ashby`. */
export const TOWN_PRE = uniq([
  'Upper', 'Nether', 'Great', 'Little', 'Long', 'High', 'Low', 'Old', 'East', 'West',
  'North', 'South', 'King\'s', 'Bishop\'s', 'Market', 'Castle', 'Steeple', 'Chipping', 'Cold', 'Over',
]);
/** What a town says after itself: `Ashby Magna`. */
export const TOWN_POST = uniq([
  'Magna', 'Parva', 'Cross', 'End', 'Green', 'Major', 'Minor', 'Regis', 'Abbas', 'Without',
  'Within', 'on the Water', 'under Edge', 'in the Fen', 'by the Mere', 'on the Hill', 'in the Marsh', 'upon Tarn', 'St Wend', 'Episcopi',
]);
/** What a town is when it is somebody's: `Hulme's Folly`. */
export const TOWN_REST = uniq([
  'Rest', 'Hollow', 'Cross', 'Well', 'Ford', 'Folly', 'Lee', 'Reach', 'Landing', 'End',
  'Mill', 'Barrow', 'Bridge', 'Steading', 'Garth', 'Croft', 'Hope', 'Leap', 'Stand', 'Fall',
  'Delight', 'Venture', 'Luck', 'Penny', 'Bargain', 'Acre', 'Gift', 'Fancy', 'Return', 'Haven',
  'Wake', 'Watch',
]);

/** The words a deep town ends with. The nine Galleries words come first. */
export const DEEP_ENDS = uniq([
  'Delve', 'Undercroft', 'Warren', 'Deepgate', 'Hollow', 'Gallery', 'Sump', 'Vault', 'Hold',
  'Adit', 'Shaft', 'Stope', 'Pit', 'Drift', 'Level', 'Seam', 'Lode', 'Crypt', 'Cellar',
  'Catacomb', 'Grotto', 'Cavern', 'Hall', 'Deeps', 'Under', 'Mine', 'Workings', 'Sett', 'Burrow',
  'Den', 'Lair', 'Cistern', 'Well', 'Throat', 'Gullet', 'Maw', 'Cleft', 'Chasm', 'Rift',
  'Fissure', 'Fault', 'Bore', 'Sink', 'Swallet', 'Pothole', 'Undermarket', 'Lowgate', 'Nethergate', 'Underhold',
  'Downstair', 'Longstair', 'Deepstair', 'Winze', 'Sough', 'Heading', 'Crosscut', 'Chamber', 'Chambers', 'Galleries',
  'Vaults', 'Cellars', 'Pits', 'Rooms', 'Tunnels', 'Tunnel', 'Passage', 'Stair', 'Steps', 'Drop',
  'Plunge', 'Cut', 'Trench', 'Delf', 'Quarry', 'Hole', 'Dark', 'Gloom', 'Murk', 'Hush',
  'Echo', 'Bell', 'Chapel', 'Ossuary', 'Charnel', 'Barrow', 'Tomb', 'Kiln', 'Forge', 'Furnace',
  'Smelt', 'Flue', 'Vent', 'Spring', 'Pool', 'Mere', 'Lake', 'Sea', 'Run', 'Sluice',
  'Culvert', 'Drain', 'Conduit', 'Aqueduct', 'Reservoir', 'Font', 'Basin', 'Bowl', 'Cup', 'Crucible',
  'Anvil', 'Bellows', 'Lantern', 'Lampway', 'Candlestair', 'Wick', 'Cresset', 'Hearth', 'Ember', 'Cinder',
  'Clinker', 'Slag', 'Spoil', 'Tip', 'Heap', 'Mound', 'Knoll', 'Root', 'Roots', 'Taproot',
  'Footing', 'Foundation', 'Plinth', 'Keel', 'Hull', 'Belly', 'Gut', 'Heart', 'Marrow', 'Core',
  'Pith', 'Kernel', 'Seed', 'Nest', 'Hive', 'Comb', 'Cell', 'Cells', 'Cloister', 'Crossing',
]);
/** What the dark says of a deep town: `the Drowned Gallery`. */
export const DEEP_ADJ = uniq([
  'Lower', 'Upper', 'Drowned', 'Hollow', 'Long', 'Low', 'Deep', 'Black', 'Blind', 'Silent',
  'Weeping', 'Dry', 'Old', 'Sealed', 'Broken', 'Sunken', 'Narrow', 'Bright', 'Ninth', 'Last',
]);

/** One fused place word: `Blythwaite`. Never two words. */
export function placeWord(h) {
  return fuse(at(HEADS, h), at(TAILS, mix(h, 0x7a, 19)));
}

/**
 * A town's name. With `stem` (a house's name, `Vael`) the stem stays first so
 * the map says whose the town is; without one the town is a fused place word
 * that may carry a qualifier before or after, or be somebody's.
 */
export function townName(h, stem) {
  const k = mix(h, 0x70, 23);
  const form = k % 16;
  if (stem) {
    if (form < 7) return `${stem} ${at(TOWN_ENDS, k >>> 5)}`;
    if (form < 10 && stem.length <= 6) return fuse(stem, at(TAILS, k >>> 5));
    if (form < 12) return `${at(TOWN_PRE, k >>> 5)} ${stem} ${at(TOWN_ENDS, k >>> 11)}`;
    if (form < 14) return `${stem} ${at(TOWN_ENDS, k >>> 5)} ${at(TOWN_POST, k >>> 13)}`;
    if (form < 15) return `${stem}'s ${at(TOWN_REST, k >>> 5)}`;
    return `${stem} ${at(TOWN_ENDS, k >>> 5)}`;
  }
  const base = placeWord(k >>> 4);
  if (form < 8) return base;
  if (form < 11) return `${at(TOWN_PRE, k >>> 9)} ${base}`;
  if (form < 14) return `${base} ${at(TOWN_POST, k >>> 9)}`;
  return `${compoundGiven(k >>> 2, at(['m', 'f', 'n'], k >>> 21))}'s ${at(TOWN_REST, k >>> 9)}`;
}

/** A deep town's name, the house stem kept first when there is one. */
export function deepName(h, stem) {
  const k = mix(h, 0xde, 29);
  const s = stem || placeWord(k >>> 7);
  const form = k % 8;
  if (form < 4) return `${s} ${at(DEEP_ENDS, k >>> 3)}`;
  if (form < 6) return `${s} ${at(DEEP_ADJ, k >>> 3)} ${at(DEEP_ENDS, k >>> 9)}`;
  if (form < 7) return `the ${at(DEEP_ENDS, k >>> 3)} of ${s}`;
  return `${s}'s ${at(DEEP_ENDS, k >>> 3)}`;
}

/** A road's name, for a vassal's `of the <road> road`. */
export function roadWord(h) {
  return placeWord(mix(h, 0x40ad, 31));
}

// ---------------------------------------------------------------------------
// HOUSES
// ---------------------------------------------------------------------------

/** The first half of a house stem: dark, old, a little grand. */
export const STEM_HEADS = uniq([
  'Vael', 'Corr', 'Ash', 'Dun', 'Rime', 'Thorn', 'Black', 'High', 'Ember', 'Gloam',
  'Star', 'Ferrow', 'Nettle', 'Oaken', 'Whit', 'Raven', 'Mourn', 'Brass', 'Sunder', 'Iron',
  'Grey', 'Cold', 'Stag', 'Wolf', 'Hawk', 'Crow', 'Ulm', 'Ves', 'Kar', 'Mar',
  'Hal', 'Bel', 'Tor', 'Ard', 'Gal', 'Dray', 'Fell', 'Holl', 'Lorn', 'Morn',
  'Night', 'Silver', 'Stone', 'Storm', 'Winter', 'Ever', 'Wyr', 'Yarl',
]);
/** The second half of a house stem. */
export const STEM_TAILS = uniq([
  'grave', 'castle', 'hold', 'vale', 'spur', 'march', 'lin', 'wood', 'nock', 'hallow',
  'mere', 'brand', 'combe', 'gate', 'wicket', 'hal', 'more', 'ley', 'helm', 'mont',
  'crest', 'fell', 'wyn', 'garde', 'ward', 'ric', 'mark', 'stane', 'thorne', 'wold',
]);

doubleNamePools({ // V1181_FARTHER
  PROTO, DEUT_M, DEUT_F, NEUTRAL, TRADES, QUALITIES, NICK_A, NICK_B,
  PLACE_ADJ, PLACE_FEATURE, DEUT_N, HEADS, TAILS, TOWN_ENDS, TOWN_PRE,
  TOWN_POST, TOWN_REST, DEEP_ENDS, DEEP_ADJ, STEM_HEADS, STEM_TAILS,
});

/**
 * A house stem from a hash. `curated` is heraldry's own twenty; one draw in
 * four still comes from them.
 */
export function houseStem(h, curated) {
  if (curated && curated.length && mix(h, 0x45, 3) % 4 === 0) return at(curated, mix(h, 0x46, 5));
  return fuse(at(STEM_HEADS, h), at(STEM_TAILS, mix(h, 0x47, 7)));
}

/** A 32-bit hash from one `rng()` draw: one draw, so a caller's sequence is unchanged. */
export function hashFromDraw(r) {
  return Math.floor((Number(r) || 0) * 4294967296) >>> 0;
}

// ---------------------------------------------------------------------------
// THE SPACES — how many different names each generator can give.
// ---------------------------------------------------------------------------

/** Distinct outputs of a generator, enumerated over the pools it fuses. */
function distinct(list) { return new Set(list).size; }

export function spaces() {
  const givM = distinct(PROTO.flatMap((p) => DEUT_M.map((d) => fuse(p, d))));
  const givF = distinct(PROTO.flatMap((p) => DEUT_F.map((d) => fuse(p, d))));
  const givN = distinct(NEUTRAL.concat(PROTO.flatMap((p) => DEUT_N.map((d) => fuse(p, d)))));
  const place = distinct(HEADS.flatMap((a) => TAILS.map((b) => fuse(a, b))));
  const by = givM * 3 + givM * 2 + place + PLACE_ADJ.length * PLACE_FEATURE.length
    + TRADES.length + NICK_A.length * NICK_B.length + QUALITIES.length;
  const stemTown = TOWN_ENDS.length * (1 + TOWN_PRE.length + TOWN_POST.length) + TAILS.length + TOWN_REST.length;
  const deepStem = DEEP_ENDS.length * (3 + DEEP_ADJ.length);
  const stems = distinct(STEM_HEADS.flatMap((a) => STEM_TAILS.map((b) => fuse(a, b))));
  return { givM, givF, givN, place, by, person: (givM + givF + givN) * by, stemTown, deepStem, stems,
    epithet: by, road: place };
}

// The old spaces, counted from the lists by `_out/probes/probe_namespace_old_v1086.mjs`.
export const OLD_SPACES = {
  folk: 21888, rulerGiven: 12, epithet: 12, inn: 288, stems: 20, child: 12,
  vassal: 144, settlers: 320, townEnds: 7, deepEnds: 9,
};

export function selfCheck() {
  const problems = [];
  const S = spaces(), O = OLD_SPACES;
  const want = (label, now, old) => { if (now < old * 16) problems.push(`${label}: ${now} names, short of 16 x ${old}`); };
  want('a person', S.person, O.folk);
  want('a ruler\'s given name (one set)', Math.min(S.givM, S.givF, S.givN), O.rulerGiven);
  want('an epithet', S.epithet, O.epithet);
  want('the inn', S.person, O.inn);
  want('a house stem', S.stems, O.stems);
  want('a stepchild', S.givM + S.givF, O.child);
  want('a vassal', S.givM * S.road, O.vassal);
  want('a settlers\' town', S.place, O.settlers);
  want('a house town', S.stemTown, O.townEnds);
  want('a deep town', S.deepStem, O.deepEnds);
  if (TOWN_ENDS.length < O.townEnds * 16) problems.push(`the town ends alone are ${TOWN_ENDS.length}, short of ${O.townEnds * 16}`);
  if (DEEP_ENDS.length < O.deepEnds * 16) problems.push(`the deep ends alone are ${DEEP_ENDS.length}, short of ${O.deepEnds * 16}`);

  // Deterministic, and every name reads as a name.
  const seen = { person: new Set(), town: new Set() };
  for (let i = 0; i < 4096; i++) {
    const h = mix(i, 0x51, 0x17);
    const p = personName(h);
    if (p !== personName(h)) { problems.push('a person\'s name moved between two asks'); break; }
    const t = townName(h);
    const ts = townName(h, 'Vael');
    const d = deepName(h, 'Vael');
    for (const n of [p, t, ts, d]) {
      if (!/^[A-Za-z]/.test(n) || /\s\s|undefined|NaN/.test(n) || /([a-z])\1\1/.test(n)) { problems.push(`a malformed name: "${n}"`); break; }
    }
    if (!ts.includes('Vael') || !d.includes('Vael')) problems.push(`a house town lost its stem: "${ts}" / "${d}"`);
    seen.person.add(p); seen.town.add(t);
  }
  if (seen.person.size < 4000) problems.push(`4096 people gave only ${seen.person.size} different names`);
  if (seen.town.size < 3600) problems.push(`4096 towns gave only ${seen.town.size} different names`);
  for (const set of ['m', 'f', 'n']) {
    const g = givenName(12345, set);
    if (!/^[A-Z][a-z']+$/.test(g)) problems.push(`a ${set} given name is not one word: "${g}"`);
  }
  if (!/^[A-Z][a-z]+$/.test(placeWord(7))) problems.push(`a place word is not one word: "${placeWord(7)}"`);
  if (fuse('Wulf', 'frith') !== 'Wulfrith' || fuse('Ire', 'ard') !== 'Irard' || fuse('Ash', 'by') !== 'Ashby') {
    problems.push('the seam does not fuse the way names fuse');
  }
  // The curated lists still win their quarter.
  let curated = 0;
  for (let i = 0; i < 400; i++) if (givenName(i * 7919, 'm', ['Zzcurated']) === 'Zzcurated') curated++;
  if (curated < 60 || curated > 140) problems.push(`the caller's own list was drawn ${curated} in 400, not about a quarter`);
  // A daughter is never somebody's son.
  for (let i = 0; i < 400; i++) {
    const b = byname(i * 104729, 'f');
    if (/son$|^Fitz|^ap /.test(b)) { problems.push(`a daughter was named "${b}"`); break; }
  }
  return problems;
}
