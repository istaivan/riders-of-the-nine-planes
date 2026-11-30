// ============================================================================
// THE COVETOUS EYE — powerful people notice what you are wearing.
//
// v2.10. The oldest table-top truth there is: the moment a player straps on
// something good, somebody important wants it. Not because the item is a
// number, but because gear is POLITICS. A mail shirt is a statement about who
// armed you, who let you keep it, and whose father was buried in one like it.
//
// The lineage this draws on, honestly named (paleontological clues, per the
// house doctrine — a reader should be able to date each pretext):
//
//   1974-78  the referee's "a man in fine robes approaches" — rank as threat
//   1975     the cursed-item bait-and-swap, and the merchant who will not
//            take no for an answer
//   1978-81  heraldry and reaction rolls: WEARING the wrong colours is an act
//   1981     the patron's gift that is really a debt (the classic hook)
//   1984-89  courtly intrigue supplements: standing, insult, the public refusal
//   1989-95  the duel-bait challenge; the bounty that follows a refusal
//   2000s    provenance and legalism — "by what right do you hold it?"
//
// None of these are about the item's stats. They are about what happens NEXT,
// which is why every outcome here lands in the Great Game rather than in the
// kit screen.
//
// WIDE NET, deliberately: a pretext can attach to ANY item — worn armour,
// wielded steel, a ring, a light, the mount's own barding and tack, a wand or
// a staff, even a writ in the pack. If it can be carried, it can be wanted.
// ============================================================================

import { tincturePhrase, principalCoat } from './heraldry.js';

/** What kind of thing is this, for the purposes of somebody wanting it? */
export const ITEM_CLASSES = {
  ARMOUR: 'armour',
  BLADE: 'blade',
  TRINKET: 'trinket',
  LIGHT: 'light',
  TACK: 'tack',
  DEVICE: 'device',
  WRIT: 'writ',
};

const MOUNT_TYPES = new Set([
  'chanfron', 'crinet', 'peytral', 'flanchards', 'crupper',
  'caparison', 'shoes', 'stirrups', 'saddle',
]);
const ARMOUR_TYPES = new Set(['body', 'head', 'legs', 'feet', 'hands', 'arms', 'shield', 'cloak', 'waist']);
const TRINKET_TYPES = new Set(['finger', 'neck', 'wrist']);

/** Classify an item without needing the game object. */
export function classOf(item) {
  if (!item) return null;
  if (item.device) return ITEM_CLASSES.DEVICE;
  const t = item.slotType;
  if (!t) return ITEM_CLASSES.WRIT;
  if (MOUNT_TYPES.has(t)) return ITEM_CLASSES.TACK;
  if (t === 'wield' || t === 'hold') return ITEM_CLASSES.BLADE;
  if (t === 'light') return ITEM_CLASSES.LIGHT;
  if (ARMOUR_TYPES.has(t)) return ITEM_CLASSES.ARMOUR;
  if (TRINKET_TYPES.has(t)) return ITEM_CLASSES.TRINKET;
  return ITEM_CLASSES.ARMOUR;
}

/**
 * How much does this item ASK to be noticed? 0..100.
 *
 * Deliberately not the same as how good it is. A plain but unique thing with a
 * house stamp is more politically legible than a slightly better anonymous
 * one, which is the whole reason heraldry existed.
 */
export function conspicuity(item) {
  if (!item) return 0;
  let n = 0;
  const b = item.bonuses || {};
  for (const k of ['hp', 'mom', 'pow', 'ac', 'dmg', 'look', 'light', 'essence', 'graze']) {
    n += Math.abs(b[k] | 0) * 4;
  }
  if (item.relic) n += 34;          // a named relic is a rumour with straps
  if (item.unique) n += 22;
  if (item.house) n += 16;          // somebody's arms are on it
  if (item.plane) n += 8;           // and everyone knows where that is from
  if (item.sworn) n += 12;          // sworn goods are matters of record
  // A DEVICE is a notable object on its own — the Guild lends wands and staves
  // and keeps a ledger of them, which is the whole premise of the lien pretext.
  // At the old weight of 10 a plain wand scored 14, under every floor on the
  // table, so the lien could never once have fired on the class it was written
  // for. The pretext was right; the weight was wrong.
  if (item.device) n += 24;
  if (item.note) n += 4;
  return Math.max(0, Math.min(100, n));
}

// ---------------------------------------------------------------------------
// THE PLOT ARRAY. Twelve pretexts, which is the same twelve the spell ring
// uses — a ring, not a list, and the game reuses that number on purpose.
//
// Each carries:
//   wants     which item classes the pretext can even attach to
//   floor     the conspicuity below which nobody bothers
//   line      what is actually said, out loud, in front of witnesses
//   yield / refuse / bargain — power & favour deltas for the CLAIMANT, the
//   consequence tag the game acts on, and what the March hears about it.
// ---------------------------------------------------------------------------
export const COVET = [
  {
    id: 'prior',
    era: '1974',
    title: 'THE PRIOR CLAIM',
    rank: 'grandee',
    wants: ['armour', 'blade', 'trinket', 'tack'],
    floor: 28,
    line: (it) => `"Nice ${it}. That's mine, by the way."`,
    aside: 'He does not raise his voice. He does not have to.',
    yield: { power: 10, favour: 14, tag: 'obliged',
      note: 'He takes it back as though it had merely been mislaid.' },
    refuse: { power: -5, favour: -10, tag: 'posse',
      note: 'A grandee contradicted in the open must do something about it.' },
    bargain: { power: 4, favour: 5, tag: 'lien',
      note: 'You may wear it. It remains, in the ledger, his.' },
  },
  {
    id: 'provenance',
    era: '2000s',
    title: 'THE QUESTION OF PROVENANCE',
    rank: 'registrar',
    wants: ['armour', 'blade', 'trinket', 'device', 'writ', 'light'],
    floor: 22,
    line: (it) => `"Where did you get that ${it}?"`,
    aside: 'The clerk beside her has already begun writing.',
    yield: { power: 6, favour: 8, tag: 'record',
      note: 'You answer fully. It goes in the Register, and the Register remembers.' },
    refuse: { power: -3, favour: -7, tag: 'audit',
      note: 'Silence is also an answer, and is also written down.' },
    bargain: { power: 3, favour: 4, tag: 'record',
      note: 'You answer partly. She notes the shape of the gap.' },
  },
  {
    id: 'purchase',
    era: '1975',
    title: 'THE OFFER YOU DO NOT REFUSE',
    rank: 'merchant',
    wants: ['armour', 'blade', 'trinket', 'device', 'light', 'tack'],
    floor: 24,
    line: (it) => `"Name your price for the ${it}. I am not accustomed to hearing no."`,
    aside: 'Two of his people drift, without hurry, to the doorway.',
    yield: { power: 5, favour: 10, tag: 'purse',
      note: 'He pays well, and makes sure the room sees him pay well.' },
    refuse: { power: -4, favour: -8, tag: 'bounty',
      note: 'He smiles, and buys something else instead: your name, from a clerk.' },
    bargain: { power: 3, favour: 6, tag: 'purse',
      note: 'You sell him the second-best thing you carry. Honour is served.' },
  },
  {
    id: 'heraldry',
    era: '1978',
    title: 'THE WRONG COLOURS',
    rank: 'lord',
    wants: ['armour', 'tack', 'light'],
    floor: 18,
    line: (it, lord) => {
      const arms = lord && (lord.arms || (lord.faction && lord.faction.arms));
      const colours = tincturePhrase(arms);
      const coat = principalCoat(arms);
      const extra = coat && coat.chargeName ? `, and something like ${coat.chargeName}` : '';
      return `"You are wearing ${colours}${extra} on that ${it}. That is ours."`;
    },
    // v5.47: THIS WAS THE ONE ENTRY IN TWELVE WITH NO ASIDE, and the scene
    // drew it unguarded — a TypeError out of the render loop and a black
    // screen. The drawer is fixed too, but the field was always meant to be
    // here: every other claim has one, and the aside is where the pretext
    // stops being a rule and becomes a person.
    aside: 'Nobody in the room looks at the device. They are all looking at you.',
    yield: { power: 8, favour: 12, tag: 'obliged',
      note: 'You strip the device off in front of him. It is correctly done.' },
    refuse: { power: -6, favour: -9, tag: 'posse',
      note: 'To keep wearing them now is to claim them.' },
    bargain: { power: 6, favour: 9, tag: 'retained',
      note: 'He grants you the colours — which makes you, in a small way, his.' },
  },
  {
    id: 'grave',
    era: '1978',
    title: 'THE GRAVE-CLAIM',
    rank: 'lady',
    wants: ['armour', 'blade', 'trinket'],
    floor: 30,
    line: (it) => `"That ${it} was buried with my father."`,
    aside: 'She says it evenly, which is worse than if she had not.',
    yield: { power: 7, favour: 18, tag: 'grace',
      note: 'You hand it over. She does not thank you, and never forgets it.' },
    refuse: { power: -8, favour: -12, tag: 'feud',
      note: 'Now it is not a claim. Now it is a feud with a date on it.' },
    bargain: { power: 4, favour: 11, tag: 'oath',
      note: 'You swear to return it at the Reckoning. She holds you to the day.' },
  },
  {
    id: 'lien',
    era: '2000s',
    title: 'THE GUILD LIEN',
    rank: 'registrar',
    wants: ['device', 'light', 'writ', 'blade'],
    floor: 20,
    line: (it) => `"The Guild lends the ${it}. The Guild does not give it."`,
    aside: 'She produces the lending-writ before you can ask to see it.',
    yield: { power: 9, favour: 10, tag: 'record',
      note: 'Returned in good order, and noted as returned in good order.' },
    refuse: { power: -5, favour: -11, tag: 'audit',
      note: 'Retention against a lien is a matter the Guild pursues slowly.' },
    bargain: { power: 5, favour: 7, tag: 'lien',
      note: 'The lending is extended. Extensions are recorded, and recorded again.' },
  },
  {
    id: 'gift',
    era: '1981',
    title: 'THE GIFT THAT BINDS',
    rank: 'lord',
    wants: ['armour', 'blade', 'trinket', 'device', 'tack'],
    floor: 16,
    line: (it) => `"Keep the ${it}. Only remember who let you keep it."`,
    aside: 'This is the most expensive thing anyone will hand you today.',
    yield: { power: 11, favour: 16, tag: 'obliged',
      note: 'You accept, and the debt is now a fact about you.' },
    refuse: { power: -2, favour: -5, tag: 'cool',
      note: 'Refusing a gift is a way of saying you expect to owe nobody.' },
    bargain: { power: 6, favour: 9, tag: 'retained',
      note: 'You accept it as a loan. He allows the fiction, and keeps the debt.' },
  },
  {
    id: 'duel',
    era: '1989',
    title: 'DRAW IT, THEN',
    rank: 'champion',
    wants: ['blade', 'device'],
    floor: 26,
    line: (it) => `"Draw the ${it}. I want to see it used."`,
    aside: 'The ring of people forms itself without anyone stepping back.',
    yield: { power: 3, favour: -4, tag: 'shame',
      note: 'You do not draw. The circle opens again, slowly, and lets you out.' },
    refuse: { power: -7, favour: 6, tag: 'duel',
      note: 'You refuse HIM, not the crowd — and the crowd notices which.' },
    bargain: { power: 2, favour: 8, tag: 'wager',
      note: 'First blood, at the Reckoning, wagered and witnessed.' },
  },
  {
    id: 'kindlie',
    era: '1975',
    title: 'THE KIND LIE',
    rank: 'merchant',
    wants: ['trinket', 'device', 'blade', 'light'],
    floor: 20,
    line: (it) => `"That ${it} is cursed, you know. Let me take it off your hands."`,
    aside: 'He is lying, and he is comfortable being caught at it.',
    yield: { power: 6, favour: 2, tag: 'fleeced',
      note: 'He has it for a song, and everyone present now knows your judgement.' },
    refuse: { power: -3, favour: 4, tag: 'cool',
      note: 'You keep it. He shrugs like a man who has lost nothing.' },
    bargain: { power: 2, favour: 7, tag: 'purse',
      note: 'You make him say the price out loud, in front of witnesses.' },
  },
  {
    id: 'stricture',
    era: '1984',
    title: 'THE STRICTURE',
    rank: 'registrar',
    wants: ['blade', 'device', 'armour'],
    floor: 22,
    line: (it) => `"The Code forbids that ${it} outside a Reckoning."`,
    aside: 'She is right, which is the difficulty.',
    yield: { power: 8, favour: 9, tag: 'record',
      note: 'You case it. Compliance is cheap and is remembered as cheap.' },
    refuse: { power: -6, favour: -8, tag: 'audit',
      note: 'To go armed against the Code is to invite the Code to notice you.' },
    bargain: { power: 4, favour: 6, tag: 'oath',
      note: 'Peace-bonded until the Reckoning. The knot is sealed and initialled.' },
  },
  {
    id: 'sentiment',
    era: '1984',
    title: 'MY DAUGHTER MADE THAT',
    rank: 'lady',
    wants: ['tack', 'armour', 'light', 'trinket'],
    floor: 14,
    line: (it) => `"My daughter made that ${it}. I would know her work anywhere."`,
    aside: 'She has not asked for anything. That is what makes it hard.',
    yield: { power: 4, favour: 20, tag: 'grace',
      note: 'You give it back to the house that made it. Word travels fast and kindly.' },
    refuse: { power: -1, favour: -3, tag: 'cool',
      note: 'You keep it, and she says of course, of course, and means it less each time.' },
    bargain: { power: 3, favour: 14, tag: 'oath',
      note: 'You promise it comes home when you are done with it. She writes the date.' },
  },
  {
    id: 'bounty',
    era: '1995',
    title: 'SEEN WEARING IT',
    rank: 'grandee',
    wants: ['armour', 'blade', 'trinket', 'device', 'tack', 'light', 'writ'],
    floor: 34,
    line: (it) => `"You have been seen in that ${it}. That was the mistake, not the taking."`,
    aside: 'He is not making a claim. He is telling you what is already in motion.',
    yield: { power: 9, favour: 6, tag: 'obliged',
      note: 'You put it away. Whatever is coming may now be called off, or may not.' },
    refuse: { power: -4, favour: -6, tag: 'bounty',
      note: 'The price stands, and now it stands publicly.' },
    bargain: { power: 5, favour: 8, tag: 'purse',
      note: 'You buy the bounty out. Bought bounties have a way of being re-issued.' },
  },
];

export const COVET_BY_ID = Object.fromEntries(COVET.map((c) => [c.id, c]));

/** Everything that could ever want this item. */
export function pretextsFor(item) {
  const cls = classOf(item);
  const con = conspicuity(item);
  return COVET.filter((c) => c.wants.includes(cls) && con >= c.floor);
}

/**
 * Pick a pretext for this item, deterministically from `rng`.
 * Returns null when nothing on the table can be bothered — which is the
 * common case, and should be: a claim every time you equip is a tax, not a
 * story.
 */
export function pickPretext(item, rng) {
  const pool = pretextsFor(item);
  if (!pool.length) return null;
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

/** The short noun the claimant uses, so the line reads like speech. */
export function shortName(item) {
  if (!item) return 'thing';
  const n = String(item.name || 'thing')
    .replace(/^(the|a|an)\s+/i, '')
    .replace(/\s*\(.*\)$/, '');
  return n.length > 30 ? n.slice(0, 29) + '…' : n;
}

/**
 * Resolve a claim into deltas the Great Game can apply.
 *
 * `choice` is 'yield' | 'refuse' | 'bargain'. Returns the claimant's power and
 * favour change, the consequence tag, and whether the item leaves you.
 */
export function resolve(pretext, choice) {
  const c = pretext && pretext[choice];
  if (!c) return null;
  return {
    id: pretext.id,
    choice,
    power: c.power | 0,
    favour: c.favour | 0,
    tag: c.tag,
    note: c.note,
    // Only yielding actually costs you the object. Bargains, by design, let
    // you keep the thing and pay in obligation instead — which is the more
    // interesting currency and the one the Great Game can act on.
    surrender: choice === 'yield' && pretext.id !== 'gift' && pretext.id !== 'duel',
  };
}

/**
 * What the RIVALS think. A public transaction moves more than two people:
 * a lord who yields ground is a lord whose rivals gain, and a rider who
 * defies one house is briefly interesting to every other house.
 *
 * Returns a small delta applied to every lord who is NOT the claimant.
 */
export function rivalEcho(outcome) {
  if (!outcome) return { power: 0, favour: 0 };
  switch (outcome.tag) {
    case 'posse':
    case 'feud':
    case 'duel':
      // Open defiance of one house is a recommendation to its enemies.
      return { power: 0, favour: 3 };
    case 'obliged':
    case 'retained':
      // Being visibly owned by one house cools every other house on you.
      return { power: 1, favour: -2 };
    case 'grace':
      // Generosity travels further than the house it was shown to.
      return { power: 0, favour: 2 };
    case 'bounty':
      return { power: 1, favour: -1 };
    default:
      return { power: 0, favour: 0 };
  }
}

/** Human-readable consequence, for the log and the Chronicle. */
export const TAG_TEXT = {
  obliged: 'You are, from today, obliged.',
  posse:   'His people will be looking for you.',
  lien:    'It is yours to wear and his to own.',
  record:  'It is in the Register now.',
  audit:   'The Guild has opened something with your name on it.',
  purse:   'Coin now, consequences later.',
  bounty:  'There is a price on what you are carrying.',
  retained: 'You ride, in some small way, for his house.',
  feud:    'This one will not be settled at a table.',
  oath:    'You have given your word, with a date attached.',
  grace:   'That will be remembered kindly, which is rarer than coin.',
  duel:    'It will be settled with steel, and witnessed.',
  wager:   'The wager is entered and the stakes are public.',
  shame:   'The circle saw you decline. Circles talk.',
  fleeced: 'You were had, in public, for a song.',
  cool:    'Nothing happens today. Today is not the point.',
};

// ============================================================================
// THE OTHER HALF OF THE TABLE — GRATITUDE, AND THE QUESTS IT IMPLIES
//
// Covetousness alone is a world where every powerful person is a toll booth.
// The variants got this right long before the official line did: the same
// reaction table that produces "that's mine" produces "you brought it back."
// An heirloom recognised is a door opening, not closing.
//
// Lineage, again named honestly — the unofficial branches this leans on:
//
//   mid-90s variant boom  quest items with a named owner and a named home,
//                         so an object could be OWED somewhere
//   late-90s              uniques who want one specific thing, and remember
//                         whether they got it
//   2000s roguelike forks reputation as a per-faction number, and the
//                         standing-gate: some doors only open above a score
//   2010s                 the "restore the lost thing" arc as the small quest
//                         that quietly carries the large plot
//
// The rule that keeps this from being a vending machine: gratitude pays in
// STANDING and access, rarely in objects. Favour is the currency the Great
// Game already runs on, so a returned amulet moves the strategic layer — the
// thing the player actually cares about by hour two.
// ============================================================================

export const GRATITUDE = [
  {
    id: 'heirloom', era: 'mid-90s', title: 'THE THING THAT CAME HOME',
    wants: ['trinket', 'armour', 'blade'],
    line: (it) => `"You brought the ${it} back. Do you know how long it has been gone?"`,
    aside: 'She turns it over twice and does not look up.',
    power: 2, favour: 24, tag: 'grace',
    note: 'A house that has recovered an heirloom says so, loudly, for years.',
  },
  {
    id: 'maker', era: 'late-90s', title: 'THE MAKER RECOGNISED',
    wants: ['tack', 'light', 'armour', 'device'],
    line: (it) => `"I made that ${it}. I never learned where it went."`,
    aside: 'The hands go out before the sentence is finished.',
    power: 1, favour: 16, tag: 'grace',
    note: 'You will not pay for work at this forge again.',
  },
  {
    id: 'debt', era: '1981', title: 'THE DEBT DISCHARGED',
    wants: ['armour', 'blade', 'trinket', 'device', 'tack', 'light', 'writ'],
    line: (it) => `"You could have kept the ${it}. Everyone expected you to."`,
    aside: 'He had already written off both the object and your character.',
    power: 3, favour: 20, tag: 'grace',
    note: 'An obligation is closed, and the closing is witnessed.',
  },
  {
    id: 'proof', era: '2000s', title: 'THE PROVENANCE ESTABLISHED',
    wants: ['device', 'writ', 'blade', 'trinket'],
    line: (it) => `"So the ${it} IS what it was said to be. The Register was wrong."`,
    aside: 'A clerk is already correcting an entry made before you were born.',
    power: 4, favour: 14, tag: 'record',
    note: 'The Guild is grateful the way institutions are: on paper, forever.',
  },
  {
    id: 'mercy', era: '2010s', title: 'THE THING NOT TAKEN',
    wants: ['armour', 'blade', 'trinket', 'tack', 'light'],
    line: (it) => `"You had every right to that ${it}, and you left it lying."`,
    aside: 'Nobody present can quite explain why that lands as hard as it does.',
    power: 1, favour: 18, tag: 'grace',
    note: 'Restraint reads, at a distance, as strength.',
  },
];

export const GRATITUDE_BY_ID = Object.fromEntries(GRATITUDE.map((g) => [g.id, g]));

export function gratitudeFor(item, rng) {
  const cls = classOf(item);
  const pool = GRATITUDE.filter((g) => g.wants.includes(cls));
  if (!pool.length) return null;
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

// ---------------------------------------------------------------------------
// AUTOQUESTS. Generated from the object in your hands, not from a quest board.
//
// Every one is a PROMISE WITH A DATE, because a promise without one is just
// flavour text. The date is a Great Game turn, so the strategic layer is the
// clock — miss it and the standing you were promised goes the other way.
// ---------------------------------------------------------------------------

export const QUEST_KINDS = {
  RETURN:   'return',    // bring it to the house it came from
  BEAR:     'bear',      // carry it to the Reckoning and present it
  WITHHOLD: 'withhold',  // keep it out of a rival's hands until the date
  PROVE:    'prove',     // establish its provenance in the Register
  RECOVER:  'recover',   // its mate is out there; fetch it
  DELIVER:  'deliver',   // take it to a named seat, no questions asked
};

const QUEST_TEXT = {
  return:   { verb: 'Return',   blurb: (n, h) => `Return ${n} to ${h}.` },
  bear:     { verb: 'Bear',     blurb: (n) => `Bear ${n} to the Reckoning and present it.` },
  withhold: { verb: 'Withhold', blurb: (n, h) => `Keep ${n} out of ${h}'s hands.` },
  prove:    { verb: 'Prove',    blurb: (n) => `Establish the provenance of ${n} in the Register.` },
  recover:  { verb: 'Recover',  blurb: (n) => `Find the mate of ${n}. They were made as a pair.` },
  deliver:  { verb: 'Deliver',  blurb: (n, h) => `Carry ${n} to ${h} and put it in their hand.` },
};

/** Which quests can an item plausibly generate? Never all six. */
export function questKindsFor(item) {
  if (!item) return [];
  const cls = classOf(item);
  const out = [];
  if (item.house || item.unique || item.relic) out.push(QUEST_KINDS.RETURN);
  if (cls === ITEM_CLASSES.TRINKET || cls === ITEM_CLASSES.BLADE) out.push(QUEST_KINDS.RECOVER);
  if (cls === ITEM_CLASSES.DEVICE || cls === ITEM_CLASSES.WRIT) out.push(QUEST_KINDS.PROVE);
  if (item.sworn) out.push(QUEST_KINDS.BEAR);
  out.push(QUEST_KINDS.DELIVER);
  if (conspicuity(item) >= 40) out.push(QUEST_KINDS.WITHHOLD);
  return out;
}

/**
 * Mint a quest. `turn` is the Great Game turn it was taken on; `span` is how
 * many turns the promisee is willing to wait.
 */
export function makeQuest(item, lord, kind, turn, span = 12) {
  if (!item || !kind) return null;
  const t = QUEST_TEXT[kind];
  if (!t) return null;
  const house = (lord && lord.name) || 'the Guild';
  const name = shortName(item);
  return {
    id: `q-${kind}-${item.uid || name}-${turn}`,
    kind,
    itemUid: item.uid || null,
    itemName: item.name || name,
    itemClass: classOf(item),
    itemHouse: item.house || null,
    lordId: lord ? lord.id : null,
    house,
    taken: turn | 0,
    due: (turn | 0) + span,
    blurb: t.blurb(item.name || name, house),
    verb: t.verb,
    state: 'open',        // open | kept | broken
    // Standing at stake, both ways. Keeping a promise is worth more than
    // breaking one costs — otherwise the optimal play is to promise nothing,
    // and a game whose optimal play is silence is a worse game.
    reward: { power: 2, favour: 18 },
    penalty: { power: -1, favour: -12 },
  };
}

/** Has the clock run out on this one? */
export function questOverdue(q, turn) {
  return !!q && q.state === 'open' && (turn | 0) > (q.due | 0);
}

/**
 * Does this item satisfy this quest?
 *
 * RECOVER is the odd one: it wants the MATE, so the same object never closes
 * it — it must be a different object of the same class from the same house.
 * Everything else wants the exact thing, by uid.
 */
export function questSatisfiedBy(q, item) {
  if (!q || q.state !== 'open' || !item) return false;
  if (q.kind === QUEST_KINDS.RECOVER) {
    if (!item.uid || item.uid === q.itemUid) return false;
    if (classOf(item) !== q.itemClass) return false;
    return !!item.house && item.house === q.itemHouse;
  }
  return !!item.uid && item.uid === q.itemUid;
}

/** Open quests this item would close, so the game can offer the moment. */
export function questsClosedBy(quests, item) {
  if (!Array.isArray(quests)) return [];
  return quests.filter((q) => questSatisfiedBy(q, item));
}

/**
 * EVERY FIELD THE SCENE DRAWS. Kept beside the table rather than in the
 * drawer, because the drawer is the thing that crashes and the table is the
 * thing that is wrong.
 */
export const DRAWN_FIELDS = ['id', 'title', 'line', 'aside', 'yield', 'refuse', 'bargain'];

/**
 * v5.47 — AND THIS MODULE HAD NO SELF-CHECK AT ALL.
 *
 * Which is exactly why a claim could sit in the table missing a field the
 * scene draws unguarded, and reach a player as a BLACK SCREEN in the middle
 * of THE WRONG COLOURS. Twelve pretexts, one of them short an `aside`, and
 * nothing in the tree ever asked.
 *
 * Both halves are fixed and both were needed: a guarded drawer alone would
 * have silently omitted a line nobody noticed was missing, and a checked
 * table alone would do nothing about the next unguarded caller.
 */
export function selfCheck() {
  const problems = [];

  if (!Array.isArray(COVET) || COVET.length < 8) {
    problems.push(`only ${COVET && COVET.length} claims — the table has emptied`);
    return problems;
  }

  const ids = new Set();
  for (const q of COVET) {
    if (ids.has(q.id)) problems.push(`two claims share the id ${q.id}`);
    ids.add(q.id);

    for (const f of DRAWN_FIELDS) {
      if (q[f] == null || q[f] === '') {
        problems.push(`the ${q.id || '(unnamed)'} claim has no ${f} — the scene draws it`);
      }
    }

    // The line is a FUNCTION and it is handed a real lord. It must survive one
    // with nothing on him, because a fallen house has no arms and is still
    // entitled to want things back.
    if (typeof q.line === 'function') {
      for (const lord of [null, undefined, {}, { arms: null }, { faction: {} },
        { arms: {} }, { faction: { arms: {} } }]) {
        let said = null;
        try { said = q.line('a sword', lord); } catch (e) {
          problems.push(`${q.id}'s line threw on a bare lord: ${e.message}`);
          break;
        }
        if (typeof said !== 'string' || !said.length) {
          problems.push(`${q.id}'s line returned ${typeof said} rather than words`);
          break;
        }
        if (said.includes('undefined') || said.includes('[object')) {
          problems.push(`${q.id}'s line says "${said.slice(0, 60)}" — a hole in the sentence`);
          break;
        }
      }
    }

    // Every outcome must move something and say why, or answering a claim is
    // a keypress with no consequence.
    for (const k of ['yield', 'refuse', 'bargain']) {
      const o = q[k];
      if (!o) continue;
      if (!o.note) problems.push(`${q.id}.${k} has no note — nothing is said about it`);
      if (!o.tag) problems.push(`${q.id}.${k} has no tag — nothing HAPPENS`);
      if (!(o.power || o.favour)) problems.push(`${q.id}.${k} moves neither power nor favour`);
    }
    // Yielding and refusing must not be the same deal, or the choice is a
    // keypress. They need NOT always favour yielding: `duel` pays -4 favour
    // for handing the thing over and +6 for refusing, because refusing a
    // challenge by fighting it is the honourable answer, and `kindlie` is a
    // milder version of the same. The first cut of this check called both of
    // those bugs. They are the two most interesting entries in the table.
    if (q.yield && q.refuse) {
      const same = (q.yield.favour | 0) === (q.refuse.favour | 0)
                && (q.yield.power | 0) === (q.refuse.power | 0);
      if (same) problems.push(`${q.id}: yielding and refusing cost exactly the same`);
    }
  }

  // Every tag a claim can produce must be one the game knows how to perform.
  const tags = new Set();
  for (const q of COVET) {
    for (const k of ['yield', 'refuse', 'bargain']) if (q[k] && q[k].tag) tags.add(q[k].tag);
  }
  if (tags.size < 6) problems.push(`only ${tags.size} distinct consequences across the table`);

  // AND MOST CLAIMS MUST STILL REWARD YIELDING, or the whole system teaches
  // the player to say no every time and the pretexts stop being pressure.
  // A minority that pay better for defiance is the SPICE; a majority would be
  // a different game.
  const defiant = COVET.filter(
    (q) => q.yield && q.refuse && (q.refuse.favour | 0) > (q.yield.favour | 0)).length;
  if (defiant > COVET.length / 2) {
    problems.push(`${defiant} of ${COVET.length} claims pay better for refusing — `
      + 'saying no is now the default and a claim is not a claim');
  }
  if (defiant === 0) {
    problems.push('every single claim rewards yielding — there is no reason to '
      + 'ever weigh one, which is the same flatness from the other side');
  }

  return problems;
}
