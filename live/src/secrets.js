// ============================================================================
// HIDDEN WALLS & EASTER-EGG POWERUPS
//
// Scattered through every plane are SECRET BLOCKS — walls that look almost
// ordinary but shatter when a rider CHARGES into them at speed (a cast-charge,
// or a fast ride that reins up against the obstacle). A gentle bump does
// nothing; you must hit them with real momentum. Behind them: a wide array of
// hidden rewards, many tied to very specific circumstances.
//
// The reward pool is layered:
//  - COMMON drops (essence, hp, momentum surge, score) — the bread and butter.
//  - CONDITIONAL eggs — only offered when the moment is right (a specific mount,
//    plane, low HP, a full-speed hit, no companion, a pacifist streak, deep
//    dives, graze-hunters, the small hours, and more).
//  - RARE relics — powerful, always a treat, gated behind low base odds.
//
// resolveShatter() inspects the full circumstance snapshot and returns ONE
// reward descriptor { id, kind, title, log, color, ... }. The game applies it.
// ============================================================================

// A reward's `kind` tells the game how to apply it:
//   'essence' | 'heal' | 'momentum' | 'score' | 'xp'   -> instant stat grants
//   'buff'    -> a timed buff (see buff field) toggled on player.buffs
//   'relic'   -> permanent passive picked up (see relic field)
//   'trap'    -> the rare cursed vault (a wink; small sting + comedic log)
//
// Conditional eggs carry a `when(ctx)` predicate. ctx is the shatter snapshot:
//   { mountId, planeId, depth, level, hp, hpMax, momentum, momMax, hitSpeed,
//     maxSpeed, companionAlive, kills, killsThisPlane, grazes, essence,
//     blocksBroken, hour, facing, portalOpen, missionType }

// ---- CONDITIONAL / CIRCUMSTANCE-TIED EGGS (checked first, in order) ----
// Each entry: { id, weight, when, reward(ctx) -> descriptor }. Higher weight =
// more likely among the eligible conditional eggs. Very specific eggs are rare
// and delightful precisely because they almost never line up.
export const CONDITIONAL_EGGS = [
  // Three hollow walls in one journey: the gaze settles.
  {
    id: 'farseer', weight: 3,
    when: (c) => (c.blocksBroken || 0) >= 3,
    reward: () => ({
      id: 'farseer', kind: 'relic', relic: 'hawkeye', color: '#ffe08a',
      title: 'RELIC: Hawkeye Martingale',
      log: 'The Hawkeye Martingale — look names what it sees, and sees farther.',
    }),
  },
  // Slam a wall at absolute TOP speed — the "perfect wall break."
  {
    id: 'flatout', weight: 5,
    when: (c) => c.hitSpeed >= c.maxSpeed && c.maxSpeed >= 4,
    reward: () => ({
      id: 'flatout', kind: 'relic', relic: 'trailblazer', color: '#ffd76a',
      title: 'RELIC: Trailblazer\u2019s Bit',
      log: 'A FLAT-OUT wall-break! Behind it: the Trailblazer\u2019s Bit — +1 max SPEED, forever.',
    }),
  },
  // Break a wall while on the very brink of death.
  {
    id: 'lastgasp', weight: 6,
    when: (c) => c.hp <= Math.ceil(c.hpMax * 0.2),
    reward: (c) => ({
      id: 'lastgasp', kind: 'heal', amount: Math.round(c.hpMax * 0.85), color: '#7cff9b',
      title: 'HIDDEN SPRING',
      log: 'On the brink, the shattered block weeps a HIDDEN SPRING — a great surge of vigor!',
    }),
  },
  // Ride alone (companion has fallen) — the Guild pities the lone rider.
  {
    id: 'lonerider', weight: 4,
    when: (c) => !c.companionAlive,
    reward: () => ({
      id: 'lonerider', kind: 'buff', buff: 'ward', duration: 12, color: '#9fd0ff',
      title: 'LONE RIDER\u2019S WARD',
      log: 'Riding alone, you loose a LONE RIDER\u2019S WARD — 12 rounds of halved damage.',
    }),
  },
  // Fire-plane on the fire mount: kindred combustion.
  {
    id: 'kindredflame', weight: 4,
    when: (c) => c.mountId === 'nightmare' && c.planeId === 'fire',
    reward: () => ({
      id: 'kindredflame', kind: 'buff', buff: 'pyre', duration: 10, color: '#ff8a3c',
      title: 'KINDRED FLAME',
      log: 'The Ember Nightmare on the Ember Wastes — KINDRED FLAME! Spells blaze doubled for 10 rounds.',
    }),
  },
  // Frost mount on the frost plane: the elk knows this cold.
  {
    id: 'homeground', weight: 4,
    when: (c) => c.mountId === 'elk' && c.planeId === 'frost',
    reward: () => ({
      id: 'homeground', kind: 'relic', relic: 'frostplate', color: '#bfe9ff',
      title: 'RELIC: Rimeplate Barding',
      log: 'Home ground! The Rime Elk unearths RIMEPLATE BARDING — permanent +18 max HP.',
    }),
  },
  // Pegasus, riding upward, wings catching the loft.
  {
    id: 'updraft', weight: 3,
    when: (c) => c.mountId === 'pegasus' && c.facing === 'up',
    reward: () => ({
      id: 'updraft', kind: 'momentum', amount: 99, color: '#eaf6ff',
      title: 'UPDRAFT CACHE',
      log: 'The Cloud Pegasus climbs into a hidden UPDRAFT — instantly slammed to full SPEED!',
    }),
  },
  // Umbral mount in the shadow plane: the peryton finds its own kind of loot.
  {
    id: 'umbralcache', weight: 3,
    when: (c) => c.mountId === 'peryton' && c.planeId === 'shadow',
    reward: (c) => ({
      id: 'umbralcache', kind: 'essence', amount: 8 + c.depth, color: '#c39bff',
      title: 'UMBRAL CACHE',
      log: `A shadow-hoard spills open — ${8 + c.depth} essence, no questions asked.`,
    }),
  },
  // Dread Hippogriff, the war-mount, cracks an armory.
  {
    id: 'warcache', weight: 3,
    when: (c) => c.mountId === 'dread',
    reward: () => ({
      id: 'warcache', kind: 'relic', relic: 'warspur', color: '#e8c268',
      title: 'RELIC: War-Spur',
      log: 'The Dread Hippogriff kicks in an ARMORY wall — the War-Spur: +2 spell power, forever.',
    }),
  },
  // PACIFIST streak: crossed a plane hurting no one yet.
  {
    id: 'pacifist', weight: 6,
    when: (c) => c.killsThisPlane === 0 && c.depth >= 1,
    reward: () => ({
      id: 'pacifist', kind: 'relic', relic: 'olive', color: '#b6e388',
      title: 'RELIC: Olive-Branch Charm',
      log: 'A PACIFIST\u2019s reward! The Olive-Branch Charm: +40% essence from every kill hereafter.',
    }),
  },
  // GRAZE HUNTER: you live for the near-miss.
  {
    id: 'grazelord', weight: 5,
    when: (c) => c.grazes >= 6,
    reward: () => ({
      id: 'grazelord', kind: 'relic', relic: 'wingtip', color: '#66e0ff',
      title: 'RELIC: Wingtip Sigil',
      log: 'For a true GRAZE-HUNTER: the Wingtip Sigil — residual charge lasts one round longer.',
    }),
  },
  // DEEP DIVER: far into the multiverse.
  {
    id: 'deepdive', weight: 4,
    when: (c) => c.depth >= 4,
    reward: (c) => ({
      id: 'deepdive', kind: 'score', amount: 500 + c.depth * 100, color: '#ffd76a',
      title: 'DEEP-VAULT HOARD',
      log: `Deep-plane treasure vault! +${500 + c.depth * 100} score from ages of forgotten spoils.`,
    }),
  },
  // THE SMALL HOURS: a wink to whoever is playing at 2-4am.
  {
    id: 'nightowl', weight: 8,
    when: (c) => c.hour >= 2 && c.hour < 4,
    reward: () => ({
      id: 'nightowl', kind: 'relic', relic: 'nightowl', color: '#c9b3ff',
      title: 'RELIC: Owl of the Small Hours',
      log: 'Riding at this ungodly hour, you free the OWL OF THE SMALL HOURS: sees secrets from 3 tiles. Go to bed.',
    }),
  },
  // PROSPEROUS: you\u2019re sitting on a fortune — the vault self-selects for greed.
  {
    id: 'midas', weight: 3,
    when: (c) => c.essence >= 30,
    reward: (c) => ({
      id: 'midas', kind: 'score', amount: c.essence * 15, color: '#ffd76a',
      title: 'MIDAS ALCOVE',
      log: `The wall recognises a wealthy rider — a MIDAS ALCOVE grants +${c.essence * 15} score!`,
    }),
  },
  // FIRST BREAK ever this run: an onboarding gift.
  {
    id: 'firstbreak', weight: 10,
    when: (c) => c.blocksBroken === 0,
    reward: () => ({
      id: 'firstbreak', kind: 'buff', buff: 'haste', duration: 8, color: '#8fe0ff',
      title: 'FIRST SECRET!',
      log: 'Your FIRST hidden wall! A rush of HASTE — momentum won\u2019t bleed for 8 rounds.',
    }),
  },
  // THE JACKPOT: shatter several blocks in one run.
  {
    id: 'collector', weight: 4,
    when: (c) => c.blocksBroken >= 5,
    reward: () => ({
      id: 'collector', kind: 'relic', relic: 'divining', color: '#ffd76a',
      title: 'RELIC: Divining Bridle',
      log: 'Master WALL-BREAKER! The Divining Bridle reveals ALL secret walls on every plane.',
    }),
  },
  // VETERAN: seasoned rider who has climbed the levels.
  {
    id: 'veteran', weight: 4,
    when: (c) => c.level >= 5,
    reward: () => ({
      id: 'veteran', kind: 'buff', buff: 'empower', duration: 14, color: '#ff9d5c',
      title: 'VETERAN\u2019S CACHE',
      log: 'A cache that answers only to seasoned riders — 14 rounds of EMPOWERED spellcraft.',
    }),
  },
  // FULL VIGOR: break a wall at perfect, untouched health — a "no-hit" wink.
  {
    id: 'pristine', weight: 5,
    when: (c) => c.hp >= c.hpMax,
    reward: () => ({
      id: 'pristine', kind: 'buff', buff: 'ward', duration: 16, color: '#9fd0ff',
      title: 'PRISTINE RELIQUARY',
      log: 'Unscathed, you earn a PRISTINE RELIQUARY — 16 long rounds of halved damage.',
    }),
  },
  // COURSER LOYALTY: still riding the humble starting horse this deep.
  {
    id: 'loyalcourser', weight: 4,
    when: (c) => c.mountId === 'courser' && c.depth >= 2,
    reward: () => ({
      id: 'loyalcourser', kind: 'relic', relic: 'trailblazer', color: '#d9c9a3',
      title: 'RELIC: Trailblazer\u2019s Bit',
      log: 'Loyalty to the humble Courser is rewarded — the Trailblazer\u2019s Bit: +1 max SPEED, forever.',
    }),
  },
  // BRINK OF THE PORTAL: crack a wall while the exit stands open.
  {
    id: 'gatekeeper', weight: 4,
    when: (c) => c.portalOpen,
    reward: (c) => ({
      id: 'gatekeeper', kind: 'score', amount: 200 + c.depth * 50, color: '#66e0ff',
      title: 'GATEKEEPER\u2019S HOARD',
      log: `The portal blazes and a GATEKEEPER\u2019S HOARD spills free — +${200 + c.depth * 50} score.`,
    }),
  },
  // THE WITCHING NOON: a wink for the midday player (noon-1pm).
  {
    id: 'highnoon', weight: 6,
    when: (c) => c.hour === 12,
    reward: () => ({
      id: 'highnoon', kind: 'momentum', amount: 99, color: '#ffd76a',
      title: 'HIGH-NOON DRAUGHT',
      log: 'At the stroke of HIGH NOON the block bursts — instant full SPEED, cavalier!',
    }),
  },
  // EMBER-BORN: any fire-plane break rewards heat-forged spellwork.
  {
    id: 'emberborn', weight: 3,
    when: (c) => c.planeId === 'fire',
    reward: () => ({
      id: 'emberborn', kind: 'buff', buff: 'pyre', duration: 8, color: '#ff8a3c',
      title: 'EMBER-FORGED SIGIL',
      log: 'The Ember Wastes forge a fiery sigil — spells blaze DOUBLED for 8 rounds.',
    }),
  },
  // BUTCHER: a rider who has felled a great host.
  {
    id: 'butcher', weight: 3,
    when: (c) => c.kills >= 25,
    reward: () => ({
      id: 'butcher', kind: 'relic', relic: 'warspur', color: '#e8c268',
      title: 'RELIC: War-Spur',
      log: 'A hoard for a proven BUTCHER of foes — the War-Spur: +2 spell power, forever.',
    }),
  },
];

// ---- COMMON REWARD POOL (weighted; used when no conditional egg fires, or as
// the fallback). Keeps the everyday break satisfying without a jackpot. ----
export const COMMON_REWARDS = [
  // v3.78 - COIN AND GOODS. A hollow wall used to pay in essence, hitpoints,
  // momentum, score, XP and buffs - everything except the two things a player
  // actually spends. Coin is the mundane currency (v2.21) and had never once
  // come out of a cache; a THEMED ITEM is what makes an ember cache feel
  // different from a rime one, and `makeItem` has been able to produce them
  // by slot and depth since v1.99.
  //
  // Weighted high on purpose: these are the drops that change what a player
  // can DO next, where a buff changes what they can do for eight rounds.
  { id: 'coin-s', weight: 22, make: (c) => {
      const n = 4 + Math.floor((c.depth | 0) * 1.5) + Math.floor(Math.random() * 9);
      return { kind: 'coin', amount: n, color: '#e8c268',
               title: 'A PURSE', log: `A purse in the wall. ${n} coin.` };
    } },
  { id: 'goods-s', weight: 18, make: (c) => ({
      // The plane's own arcanum decides what kind of thing it is, so a cache
      // on the Kiln Floor is not a cache in the Rime Wold with a new label.
      kind: 'themed', color: '#9fd0ff', title: 'A CACHE',
      log: 'Something was walled up in here on purpose.' }) },
  { id: 'essence-s', weight: 20, make: (c) => ({
      kind: 'essence', amount: 2 + Math.floor(c.depth / 2), color: '#8fd6c8',
      title: 'ESSENCE SHARD', log: 'A hidden cache of ESSENCE shards spills out.' }) },
  { id: 'heal-s', weight: 16, make: (c) => ({
      kind: 'heal', amount: 10 + c.depth * 2, color: '#7cff9b',
      title: 'HEALING FONT', log: 'A hidden HEALING FONT restores your vigor.' }) },
  { id: 'mom-s', weight: 14, make: () => ({
      kind: 'momentum', amount: 3, color: '#e8c268',
      title: 'GALLOP GEYSER', log: 'A GALLOP GEYSER erupts — a burst of raw SPEED!' }) },
  { id: 'score-s', weight: 14, make: (c) => ({
      kind: 'score', amount: 60 + c.depth * 20, color: '#ffd76a',
      title: 'GLINTING HOARD', log: `A GLINTING HOARD — +${60 + c.depth * 20} score.` }) },
  { id: 'xp-s', weight: 12, make: (c) => ({
      kind: 'xp', amount: 4 + c.depth, color: '#c9b3ff',
      title: 'INSIGHT CRYSTAL', log: 'An INSIGHT CRYSTAL floods you with hard-won XP.' }) },
  { id: 'shield-s', weight: 9, make: () => ({
      kind: 'buff', buff: 'ward', duration: 8, color: '#9fd0ff',
      title: 'AEGIS SHARD', log: 'An AEGIS SHARD wraps you — 8 rounds of halved damage.' }) },
  { id: 'power-s', weight: 8, make: () => ({
      kind: 'buff', buff: 'empower', duration: 8, color: '#ff9d5c',
      title: 'EMPOWERMENT EMBER', log: 'An EMPOWERMENT EMBER — +3 spell power for 8 rounds.' }) },
  { id: 'haste-s', weight: 8, make: () => ({
      kind: 'buff', buff: 'haste', duration: 7, color: '#8fe0ff',
      title: 'QUICKSILVER VIAL', log: 'A QUICKSILVER VIAL — 7 rounds where your momentum won\u2019t bleed.' }) },
  { id: 'keen-s', weight: 7, make: () => ({
      kind: 'buff', buff: 'keen', duration: 10, color: '#ffe08a',
      title: 'KEEN EYE', log: 'KEEN EYE — 10 rounds. Look names what would otherwise be a silhouette.' }) },
  { id: 'seeking-s', weight: 7, make: () => ({
      kind: 'buff', buff: 'seeking', duration: 10, color: '#9fd8ff',
      title: 'SEEKING', log: 'SEEKING — 10 rounds. Look and search find hollow walls farther out.' }) },
  { id: 'farsight-s', weight: 6, make: () => ({
      kind: 'buff', buff: 'farsight', duration: 10, color: '#cfe0ff',
      title: 'FARSIGHT', log: 'FARSIGHT — 10 rounds. Your gaze travels farther along a heading.' }) },
  { id: 'font-s', weight: 6, make: (c) => ({
      kind: 'heal', amount: Math.round(c.hpMax * 0.5), color: '#7cff9b',
      title: 'DEEP WELL', log: 'A DEEP WELL of restorative water — half your health restored!' }) },
  { id: 'coffer-s', weight: 6, make: (c) => ({
      kind: 'essence', amount: 5 + c.depth, color: '#8fd6c8',
      title: 'HIDDEN COFFER', log: `A HIDDEN COFFER cracks open — ${5 + c.depth} essence spills out.` }) },
  { id: 'fodder-s', weight: 8, make: () => ({
      kind: 'fodder', food: Math.random() < 0.4 ? 'tripe' : (Math.random() < 0.5 ? 'hay' : 'guild_biscuit'),
      title: 'A SACK', log: 'A waxed sack falls out of the wall. The saddlebag takes it.' }) },
  { id: 'kit-s', weight: 7, make: () => ({
      kind: 'kit', color: '#e8c268',
      title: 'A PIECE OF THE KIT',
      log: 'A fastening falls out of the wall — one of the Eighteen Points.' }) },
  { id: 'tin-s', weight: 5, make: () => ({
      kind: 'relic', relic: 'tinning', color: '#c9a86a',
      title: 'TINNING KIT',
      log: 'A TINNING KIT — offal becomes a tripe ration, anywhere. The Guild kitchen will also do it.' }) },
  { id: 'trove-s', weight: 5, make: (c) => ({
      kind: 'score', amount: 120 + c.depth * 30, color: '#ffd76a',
      title: 'ANCIENT TROVE', log: `An ANCIENT TROVE glitters — +${120 + c.depth * 30} score.` }) },
  { id: 'surge-s', weight: 5, make: (c) => ({
      kind: 'xp', amount: 8 + c.depth * 2, color: '#c9b3ff',
      title: 'MEMORY SURGE', log: 'A MEMORY SURGE — a flood of battle-wisdom (bonus XP).' }) },
  // The rare cursed vault: a comedic little sting, never fatal.
  { id: 'trap-s', weight: 3, make: (c) => ({
      kind: 'trap', amount: Math.min(8, Math.max(1, Math.round(c.hp * 0.12))), color: '#ff5566',
      title: 'DUST & COBWEBS', log: 'The block was hollow but for cobwebs and a puff of choking dust. Ah well.' }) },
];

function pickWeighted(list, rng, mapWeight) {
  let total = 0;
  for (const it of list) total += mapWeight(it);
  let r = rng.getUniform() * total;
  for (const it of list) {
    r -= mapWeight(it);
    if (r <= 0) return it;
  }
  return list[list.length - 1];
}

// Decide the reward for one shattered secret block given the circumstances.
// `rng` is ROT.RNG. Returns a fully-realized descriptor for the game to apply.
export function resolveShatter(rng, ctx) {
  // Collect the conditional eggs whose circumstance is currently satisfied.
  const eligible = CONDITIONAL_EGGS.filter((e) => {
    try { return e.when(ctx); } catch { return false; }
  });

  // If any special circumstance is live, there is a strong (but not certain)
  // chance the wall yields that bespoke egg rather than a common drop.
  if (eligible.length && rng.getUniform() < 0.72) {
    const egg = pickWeighted(eligible, rng, (e) => e.weight);
    const desc = egg.reward(ctx);
    desc.special = true;
    if (!desc.id) desc.id = egg.id;
    return desc;
  }

  // v3.78 - AND A DECENT CHANCE OF NOTHING AT ALL.
  //
  // Every cache paying out is every cache being worth breaking, which makes
  // breaking them a chore rather than a gamble. A wall that yields dust is
  // what gives the one that yields a purse its weight - and it is the honest
  // reading of the fiction, because these are hollow walls, not chests.
  //
  // Deliberately AFTER the conditional eggs: a circumstance you engineered
  // still pays. It is only the ordinary wall that can be empty.
  if (rng.getUniform() < 0.28) {
    const dust = EMPTY_LINES[Math.floor(rng.getUniform() * EMPTY_LINES.length)];
    return { kind: 'nothing', id: 'empty', special: false, color: '#7f8a96',
             title: null, log: dust };
  }

  // Otherwise a satisfying common reward.
  const pick = pickWeighted(COMMON_REWARDS, rng, (r) => r.weight);
  const desc = pick.make(ctx);
  desc.id = pick.id;
  desc.special = false;
  return desc;
}

/** What an empty wall says. Never the same sentence twice in a row. */
export const EMPTY_LINES = [
  'The wall comes apart on nothing at all. Somebody was here first.',
  'Dust, a smell of old rope, and no more than that.',
  'Hollow, and empty. The two are not the same and today they were.',
  'A cavity the size of a saddlebag, with nothing in it.',
  'It opens on a space that has been empty a very long time.',
  'Rubble. The Guild would say that is what most of them are.',
];

// Human-readable one-liners describing each permanent relic (for the HUD list).
export const RELIC_INFO = {
  trailblazer: { name: 'Trailblazer\u2019s Bit', note: '+1 max SPEED' },
  frostplate:  { name: 'Rimeplate Barding', note: '+18 max HP' },
  warspur:     { name: 'War-Spur', note: '+2 spell power' },
  olive:       { name: 'Olive-Branch Charm', note: '+40% kill essence' },
  wingtip:     { name: 'Wingtip Sigil', note: 'residual charge +1 round' },
  nightowl:    { name: 'Owl of the Small Hours', note: 'sense secrets @3 tiles' },
  divining:    { name: 'Divining Bridle', note: 'reveals all secret walls' },
  hawkeye:     { name: 'Hawkeye Martingale', note: 'look names what it sees, farther' },
  tinning:     { name: 'Tinning Kit', note: 'offal becomes a tripe ration' },
};
