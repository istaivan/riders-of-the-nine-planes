// ============================================================================
// COMBINING — two things in the pack that are better as one. v5.47.
//
// ── WHAT THIS IS FOR ──────────────────────────────────────────────────────
// A pack that only ever accumulates is a list. A pack where two entries can
// become a third is an INVENTORY: the player looks at what they are carrying
// and thinks about it, which is the whole difference.
//
// Three families, and each combines for a different reason:
//
//   POTIONS   two of a kind decant into one stronger phial, and the sum is
//             better than the parts — because carrying eight weak draughts is
//             a bookkeeping problem and carrying two strong ones is a
//             decision. The commons drinks the strongest first, so decanting
//             is also a way of aiming the pack at the man who is worst hurt.
//   FOOD      rations combine into a MEAL, which keeps longer and feeds the
//             horse as well. Bread and cheese are two items; supper is one.
//   RELICS    two magic items of the same arcana can be worked into one that
//             carries both charges. This is the dear one and it is meant to
//             be: it destroys two named things to make a third, and the game
//             says so before it does it.
//
// ── AND THE RULE THAT KEEPS IT HONEST ─────────────────────────────────────
// A combination must never be strictly worse than carrying the parts, and it
// must never be free. Potions gain a little and lose a slot; relics gain a
// lot and lose a name. `wouldLose()` says what is given up, and the pane shows
// it before the player commits — because an irreversible action the game did
// not warn about is a trap.
// ============================================================================

/** The three families, and how each combines. */
export const RECIPES = [
  {
    id: 'decant',
    name: 'decant',
    of: 'potions',
    verb: 'Decant',
    // Two of the same kind of draught.
    fits: (a, b) => sameDraught(a, b),
    note: 'Two phials into one, and the one is stronger than either.',
    make: (a, b) => ({
      id: `${a.id || 'phial'}+`,
      name: strongerName(a),
      kind: a.kind || 'potion',
      slot: a.slot || 'pack',
      // A LITTLE more than the sum, because the point of combining is that it
      // is worth doing. Not much more, because the point of a pack is that
      // space is a cost.
      heal: Math.round((worth(a) + worth(b)) * 1.15),
      combined: (a.combined | 0) + (b.combined | 0) + 2,
    }),
  },
  {
    id: 'victual',
    name: 'a meal',
    of: 'food',
    verb: 'Make up',
    fits: (a, b) => isFood(a) && isFood(b) && !(a === b),
    note: 'Two rations into a meal. It keeps better, and a horse will eat it.',
    make: (a, b) => ({
      id: 'meal',
      name: 'a made-up meal',
      kind: 'food',
      slot: 'pack',
      // A meal counts as fodder as well, which is the whole reason to make
      // one: `commons.js` will feed it to a hungry horse.
      heal: worth(a) + worth(b),
      fodder: true,
      combined: (a.combined | 0) + (b.combined | 0) + 2,
    }),
  },
  {
    id: 'work',
    name: 'work together',
    of: 'relics',
    verb: 'Work together',
    fits: (a, b) => isRelic(a) && isRelic(b) && arcanaOf(a) && arcanaOf(a) === arcanaOf(b),
    note: 'Two relics of one arcana into a single working. Both names are lost.',
    make: (a, b) => ({
      id: `worked-${arcanaOf(a)}`,
      name: `a worked ${arcanaOf(a)} relic`,
      kind: 'relic',
      slot: a.slot || 'trinket',
      arcana: arcanaOf(a),
      power: (a.power | 0) + (b.power | 0) + 1,
      charges: (a.charges | 0) + (b.charges | 0),
      worked: true,
      // The names are gone and the game remembers what they were, so the
      // Chronicle can say what was destroyed to make this.
      wasNamed: [a.name, b.name],
      combined: (a.combined | 0) + (b.combined | 0) + 2,
    }),
  },
];

export const RECIPE_BY_ID = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

// ---------------------------------------------------------------------------
// READING WHAT THINGS ARE
// ---------------------------------------------------------------------------

const HEAL_RX = /heal|draught|salve|poultice|mend|physic|balm|phial|elixir/i;
const FOOD_RX = /ration|bread|cheese|meat|victual|hardtack|pottage|salt pork|meal|tripe|oats/i;

export function worth(it) {
  if (!it) return 0;
  const n = (it.heal | 0) || (it.hp | 0) || (it.power | 0);
  return n > 0 ? n : 6;
}

export function isDraught(it) {
  if (!it) return false;
  return HEAL_RX.test(`${it.name || ''} ${it.id || ''} ${it.kind || ''}`);
}

export function isFood(it) {
  if (!it) return false;
  const s = `${it.name || ''} ${it.id || ''} ${it.kind || ''}`;
  return FOOD_RX.test(s) && !HEAL_RX.test(s);
}

export function isRelic(it) {
  if (!it) return false;
  const s = `${it.kind || ''} ${it.slot || ''} ${it.name || ''}`;
  return /relic|charm|token|rune|seal|trinket|device/i.test(s) || !!it.arcana;
}

export function arcanaOf(it) {
  if (!it) return null;
  if (it.arcana) return String(it.arcana);
  const m = String(it.name || '').match(/ember|verdure|rime|umbra|aether/i);
  return m ? m[0].toLowerCase() : null;
}

/** Two draughts of the same sort — by name where there is one, else by kind. */
function sameDraught(a, b) {
  if (!isDraught(a) || !isDraught(b) || a === b) return false;
  const key = (it) => String(it.baseName || it.name || it.id || '').toLowerCase()
    .replace(/\s*\(.*\)$/, '').replace(/^(greater|lesser|strong|weak)\s+/, '');
  return key(a) === key(b);
}

function strongerName(a) {
  const base = String(a.baseName || a.name || 'a draught')
    .replace(/^(greater|lesser|strong|weak)\s+/i, '');
  return `a greater ${base.replace(/^(a|an|the)\s+/i, '')}`;
}

// ---------------------------------------------------------------------------
// THE OFFER
// ---------------------------------------------------------------------------

/** Which recipe, if any, these two make. */
export function recipeFor(a, b) {
  if (!a || !b || a === b) return null;
  for (const r of RECIPES) {
    try { if (r.fits(a, b)) return r; } catch (_) { /* a bad item is not a recipe */ }
  }
  return null;
}

/**
 * EVERY PAIR IN THE PACK THAT WOULD COMBINE.
 *
 * Returns `[{ recipe, a, b, ai, bi, into }]`, dearest first, so a pane can
 * offer the most useful one without the player hunting. Pure: nothing is
 * consumed until `combine()`.
 */
export function offersIn(pack) {
  const out = [];
  const list = pack || [];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const r = recipeFor(list[i], list[j]);
      if (!r) continue;
      let into = null;
      try { into = r.make(list[i], list[j]); } catch (_) { continue; }
      if (!into) continue;
      out.push({ recipe: r, a: list[i], b: list[j], ai: i, bi: j, into });
    }
  }
  return out.sort((x, y) => worth(y.into) - worth(x.into));
}

/**
 * WHAT IS GIVEN UP. The warning, before the fact.
 *
 * An irreversible action the game did not warn about is a trap, and relics
 * are the one that stings: two named things stop existing.
 */
export function wouldLose(offer) {
  if (!offer) return '';
  if (offer.recipe.id === 'work') {
    return `${offer.a.name} and ${offer.b.name} both stop existing. This cannot be undone.`;
  }
  return 'Two entries become one. The slot is the saving.';
}

/**
 * DO IT. Mutates the pack, returns the new item or null.
 *
 * The higher index is spliced first so the lower one does not shift — the
 * classic way to remove two things from an array and get the wrong one.
 */
export function combine(pack, offer) {
  if (!Array.isArray(pack) || !offer) return null;
  const ai = pack.indexOf(offer.a);
  const bi = pack.indexOf(offer.b);
  if (ai < 0 || bi < 0 || ai === bi) return null;
  let into = null;
  try { into = offer.recipe.make(offer.a, offer.b); } catch (_) { return null; }
  if (!into) return null;
  const hi = Math.max(ai, bi), lo = Math.min(ai, bi);
  pack.splice(hi, 1);
  pack.splice(lo, 1);
  pack.splice(lo, 0, into);
  return into;
}

/** The line the pane shows for an offer. */
export function offerLine(offer) {
  if (!offer) return '';
  return `${offer.recipe.verb}: ${offer.a.name} + ${offer.b.name} → ${offer.into.name}`;
}

export function selfCheck() {
  const out = [];

  for (const r of RECIPES) {
    if (!r.verb || !r.note) out.push(`${r.id} cannot describe itself`);
    if (typeof r.fits !== 'function' || typeof r.make !== 'function') {
      out.push(`${r.id} is not a recipe`);
    }
  }
  if (new Set(RECIPES.map((r) => r.id)).size !== RECIPES.length) {
    out.push('two recipes share an id');
  }

  // --- POTIONS -----------------------------------------------------------
  const p = (n, h) => ({ id: 'heal', name: n || 'Healing Draught', heal: h || 10 });
  {
    const a = p(), b = p();
    const r = recipeFor(a, b);
    if (!r || r.id !== 'decant') out.push('two identical draughts do not decant');
    const into = r.make(a, b);
    if (worth(into) <= worth(a) + worth(b)) {
      out.push('decanting is not worth doing — the sum is no better than the parts');
    }
    if (worth(into) > (worth(a) + worth(b)) * 1.5) out.push('decanting is free value');
    if (!/greater/i.test(into.name)) out.push('the decanted phial is not named as stronger');
  }
  // Different draughts do NOT decant, and nothing combines with itself.
  if (recipeFor(p('Healing Draught'), p('Salve of Rime'))) {
    out.push('two unlike draughts decanted');
  }
  {
    const one = p();
    if (recipeFor(one, one)) out.push('an item combined with itself');
  }
  if (recipeFor(null, p())) out.push('nothing combined with something');

  // --- FOOD --------------------------------------------------------------
  {
    const a = { name: 'bread', heal: 3 };
    const b = { name: 'cheese', heal: 4 };
    const r = recipeFor(a, b);
    if (!r || r.id !== 'victual') out.push('bread and cheese do not make a meal');
    const meal = r.make(a, b);
    if (!meal.fodder) out.push('a meal cannot be fed to a horse — the whole reason to make one');
    if (worth(meal) !== 7) out.push(`the meal is worth ${worth(meal)}, not 7`);
  }

  // --- RELICS ------------------------------------------------------------
  {
    const a = { name: 'a rime charm', kind: 'relic', arcana: 'rime', power: 2, charges: 1 };
    const b = { name: 'a rime token', kind: 'relic', arcana: 'rime', power: 3, charges: 2 };
    const r = recipeFor(a, b);
    if (!r || r.id !== 'work') out.push('two relics of one arcana do not work together');
    const w = r.make(a, b);
    if (w.power <= a.power + b.power) out.push('working two relics gained nothing');
    if (w.charges !== 3) out.push('the charges did not carry across');
    if (!w.wasNamed || w.wasNamed.length !== 2) out.push('the lost names are not remembered');
    // And DIFFERENT arcana do not.
    const c = { name: 'an ember charm', kind: 'relic', arcana: 'ember', power: 2 };
    if (recipeFor(a, c)) out.push('two relics of different arcana were worked together');
    // An arcana-less relic does not combine with anything.
    if (recipeFor({ name: 'a plain charm', kind: 'relic' },
      { name: 'another charm', kind: 'relic' })) {
      out.push('two relics with no arcana were worked together');
    }
  }

  // --- THE PACK ----------------------------------------------------------
  {
    const pack = [p(), p(), { name: 'a longsword' }, { name: 'bread', heal: 3 },
      { name: 'cheese', heal: 4 }];
    const offers = offersIn(pack);
    if (offers.length < 2) out.push(`only ${offers.length} offers in a pack with two pairs`);
    if (offers[0] && worth(offers[0].into) < worth(offers[offers.length - 1].into)) {
      out.push('the offers are not dearest-first');
    }
    const before = pack.length;
    const made = combine(pack, offers[0]);
    if (!made) out.push('combining produced nothing');
    if (pack.length !== before - 1) out.push(`the pack went from ${before} to ${pack.length}`);
    if (pack.indexOf(made) < 0) out.push('the new item is not in the pack');
    if (pack.indexOf(offers[0].a) >= 0) out.push('the first part survived');
    if (pack.indexOf(offers[0].b) >= 0) out.push('the second part survived');
    // The sword is untouched.
    if (!pack.some((it) => it.name === 'a longsword')) out.push('the sword was consumed');
  }
  // THE SPLICE ORDER. Removing two entries by index is the classic way to
  // take out the wrong one, so it is asserted with the pair at the END.
  {
    const keep = { name: 'a shield' };
    const pack = [keep, p(), p()];
    const offers = offersIn(pack);
    combine(pack, offers[0]);
    if (pack[0] !== keep) out.push('splicing removed the wrong entry');
    if (pack.length !== 2) out.push('the splice left the pack the wrong length');
  }
  // Combining something not in the pack does nothing and breaks nothing.
  {
    const pack = [p()];
    const bogus = { recipe: RECIPE_BY_ID.decant, a: p(), b: p(), into: p() };
    if (combine(pack, bogus)) out.push('combined two things that were not in the pack');
    if (pack.length !== 1) out.push('a failed combine still changed the pack');
    if (combine(null, null)) out.push('combining nothing produced something');
  }

  // The warning must warn, and warn HARDER for the irreversible one.
  {
    const a = { name: 'a rime charm', kind: 'relic', arcana: 'rime', power: 2 };
    const b = { name: 'a rime token', kind: 'relic', arcana: 'rime', power: 2 };
    const o = { recipe: RECIPE_BY_ID.work, a, b, into: RECIPE_BY_ID.work.make(a, b) };
    const w = wouldLose(o);
    if (!/cannot be undone/i.test(w)) out.push('the relic warning does not say it is final');
    if (!w.includes(a.name) || !w.includes(b.name)) out.push('the warning does not name what is lost');
    const d = wouldLose({ recipe: RECIPE_BY_ID.decant, a: p(), b: p(), into: p() });
    if (d === w) out.push('decanting is warned about as sternly as destroying two relics');
    if (wouldLose(null) !== '') out.push('nothing produced a warning');
  }

  // And the line names both parts and the result, with no holes.
  {
    const a = p(), b = p();
    const line = offerLine({ recipe: RECIPE_BY_ID.decant, a, b, into: RECIPE_BY_ID.decant.make(a, b) });
    if (!/→/.test(line)) out.push('the offer line does not show the result');
    if (/undefined/.test(line)) out.push('the offer line has a hole in it');
  }

  return out;
}

export default { offersIn, combine, recipeFor, wouldLose, selfCheck };
