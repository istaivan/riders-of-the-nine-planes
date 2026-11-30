// ============================================================================
// THE COMMONS — the pack is everybody's. v5.47.
//
// ── WHY THIS IS THE RIGHT ANSWER TO A BROKEN VERB ─────────────────────────
// `(G)ive` does not work. Rather than repair a verb nobody enjoyed using, the
// pack becomes COMMUNAL: a retainer who is hurt goes into it and drinks,
// without being told to, the way a company on the road actually shared its
// supplies. Nothing is handed over. Things are simply used up, and you find
// out afterwards.
//
// That is a better feature than the one it replaces, and the contrast is the
// point: the ONE thing you cannot do is hand a specific man a specific potion.
// You can only stock the pack and live with what the company does with it. A
// player who wants a particular retainer kept alive has to keep the pack full
// enough that he gets one — which is a supply problem, and supply problems are
// interesting in a way that an inventory verb is not.
//
// ── AND THE HOARDERS ──────────────────────────────────────────────────────
// Some of them squirrel potions away against a bad day, and they are MORE
// likely to do it the more of that kind you are carrying — because a man
// looking at a bag with eleven phials in it reasons, correctly, that nobody
// will miss one. So a large stock is not purely a safety margin: it is also a
// temptation, and the company will quietly convert some of it into private
// reserves you cannot draw on.
//
// It is not theft and it is not punished. A hoarder drinks his own stash when
// he is nearly dead, which is often the difference between losing him and not.
// ============================================================================

/** What the commons recognises, and what each is FOR. */
export const COMMON_KINDS = [
  { id: 'heal', name: 'a healing draught', of: 'blood',
    match: /heal|draught|tonic|cordial|elixir|phial|potion|salve|poultice|mend|physic|balm/i,
    at: 0.45,                    // drunk when this far down
    note: 'Nobody asks. He drinks it and gets back in the line.' },
  { id: 'fodder', name: 'fodder', of: 'horse',
    match: /tripe|fodder|oats|hay|provender|feed|mash|bran/i,
    at: 0.55,
    note: 'A horse that has not eaten is a horse you are about to be walking beside.' },
  { id: 'food', name: 'rations', of: 'belly',
    match: /ration|bread|cheese|meat|victual|hardtack|pottage|salt pork/i,
    at: 0.70,
    note: 'Hungry men are slow men, and slow men are the ones you leave behind.' },
];

export const COMMON_BY_ID = Object.fromEntries(COMMON_KINDS.map((k) => [k.id, k]));

/**
 * How much one item heals, read from whatever model the item uses.
 *
 * This game has spelled healing three different ways across four systems:
 * a phial carries `use.heal`, a consumable carries `effects: [['heal', n]]`,
 * and older items carry a bare `heal`/`hp` field. The effects array is the
 * truth for victuals and draughts (v2.21), so it is read first.
 */
export function healOf(item) {
  if (!item) return 0;
  for (const [kind, v] of (item.effects || [])) {
    if (kind === 'heal') return v | 0;
  }
  const n = (item.use && item.use.heal) | 0 || (item.heal | 0) || (item.hp | 0) || 0;
  return n > 0 ? n : 0;
}

/**
 * Which kind of common good this item is, or null.
 *
 * The name is tried first — a field ration is food by its name — and then
 * the EFFECT is asked, because "a green tonic" says nothing about healing
 * to a name matcher, and the one thing a company cares about is whether it
 * mends a man. Anything with a heal effect is a healing draught even if its
 * name never met the word. (v6.35b — the green tonic sat in the pack for
 * two versions because "tonic" was not in the list and nobody asked the
 * item what it did.)
 */
export function kindOf(item) {
  if (!item) return null;
  const s = `${item.name || ''} ${item.id || ''} ${item.kind || ''} ${item.slot || ''}`;
  for (const k of COMMON_KINDS) if (k.match.test(s)) return k;
  if (healOf(item) > 0) return COMMON_BY_ID.heal;
  return null;
}

/** Everything in the pack of one kind. */
export function stockOf(pack, kindId) {
  return (pack || []).filter((it) => {
    const k = kindOf(it);
    return k && k.id === kindId;
  });
}

// ---------------------------------------------------------------------------
// DRINKING
// ---------------------------------------------------------------------------

/**
 * WHO NEEDS SOMETHING OUT OF THE PACK, in the order they should get it.
 *
 * Worst-off first, and that ordering is the whole ethic of the thing: the pack
 * is not shared equally, it is shared by need. Two men at half and one at a
 * tenth means the one at a tenth drinks.
 *
 * Pure. Returns `[{ who, kind, frac }]` and takes nothing out of anything.
 */
export function whoNeeds(company, pack, opts = {}) {
  const out = [];
  for (const who of company || []) {
    if (!who || !who.alive) continue;
    const max = Math.max(1, who.hpMax != null ? who.hpMax : (who.maxhp | 0) || 1);
    const frac = Math.max(0, (who.hp | 0)) / max;
    const heal = COMMON_BY_ID.heal;
    if (frac <= heal.at && stockOf(pack, 'heal').length) {
      out.push({ who, kind: heal, frac });
    }
    // A mount is fed from the same pack, and the tripe is for the horse rather
    // than the man — which is why `of` exists on the kind at all.
    if (who.mount && !opts.noFodder) {
      const m = who.mount;
      const mmax = Math.max(1, (m.hpMax | 0) || (m.maxhp | 0) || 10);
      const mfrac = Math.max(0, (m.hp | 0)) / mmax;
      const fod = COMMON_BY_ID.fodder;
      if ((mfrac <= fod.at || m.hungry) && stockOf(pack, 'fodder').length) {
        out.push({ who, kind: fod, frac: mfrac, forMount: true });
      }
    }
  }
  return out.sort((a, b) => a.frac - b.frac);
}

/**
 * HOW MUCH ONE DRAUGHT IS WORTH.
 *
 * Reads whatever the item happens to carry — this game has spelled healing
 * three different ways across four systems — and never returns nothing, since
 * a potion that heals zero is an item nobody would have picked up.
 */
export function worthOfDraught(item) {
  if (!item) return 0;
  const h = healOf(item);
  if (h > 0) return h;
  const n = (item.power | 0) || 0;
  return n > 0 ? n : 8;
}

/**
 * THE COMPANY HELPS ITSELF. Returns what happened, and mutates.
 *
 * `budget` caps how many things are used in one tick, so a company that walks
 * into an ambush at low health does not drain the entire pack in one frame.
 * Two is deliberate: enough to save somebody, not enough to be a rout.
 */
export function drinkRound(company, pack, opts = {}) {
  const events = [];
  if (!Array.isArray(pack)) return events;
  const budget = opts.budget == null ? 2 : opts.budget | 0;
  const needs = whoNeeds(company, pack, opts);
  let used = 0;

  for (const need of needs) {
    if (used >= budget) break;
    const stock = stockOf(pack, need.kind.id);
    if (!stock.length) continue;
    const it = stock[0];
    const at = pack.indexOf(it);
    if (at < 0) continue;
    pack.splice(at, 1);
    used += 1;

    if (need.forMount) {
      const m = need.who.mount;
      const mmax = Math.max(1, (m.hpMax | 0) || (m.maxhp | 0) || 10);
      m.hp = Math.min(mmax, (m.hp | 0) + worthOfDraught(it));
      m.hungry = false;
      events.push({ who: need.who, item: it, kind: need.kind, forMount: true });
    } else {
      const max = Math.max(1, need.who.hpMax != null ? need.who.hpMax : need.who.maxhp | 0);
      need.who.hp = Math.min(max, (need.who.hp | 0) + worthOfDraught(it));
      events.push({ who: need.who, item: it, kind: need.kind });
    }
  }
  return events;
}

// ---------------------------------------------------------------------------
// HOARDING
// ---------------------------------------------------------------------------

/**
 * THE CHANCE HE PUTS ONE BY, per tick, as a percentage.
 *
 * Rises with the stock, because a man looking at a bag with eleven phials in
 * it reasons — correctly — that nobody will miss one. It is capped, and it
 * falls to nothing when the pack is nearly empty, because taking the last
 * potion from a company that has none is not squirrelling, it is desertion,
 * and nobody in your retinue is that person.
 *
 * `nerve` shifts it: a steady man hoards less. It is read off whatever the
 * person carries rather than demanded, because four systems in this game have
 * a word for the same idea.
 */
export const HOARD_FLOOR = 3;      // the stock below which nobody takes any
export const HOARD_CAP = 22;       // and the most likely anybody ever is

export function hoardChance(who, stock) {
  const n = (stock | 0);
  if (n <= HOARD_FLOOR) return 0;
  const greed = Math.min(HOARD_CAP, (n - HOARD_FLOOR) * 3);
  const nerve = (who && ((who.nerve | 0) || (who.bond | 0) / 4)) | 0;
  return Math.max(0, Math.min(HOARD_CAP, greed - Math.floor(nerve / 3)));
}

/**
 * THE COMPANY QUIETLY PUTS SOME BY. Mutates; returns what was squirrelled.
 *
 * `roll` is a function returning 0..99, so the caller owns the randomness and
 * a harness can drive it.
 */
export function hoardRound(company, pack, roll, opts = {}) {
  const took = [];
  if (!Array.isArray(pack)) return took;
  const budget = opts.budget == null ? 1 : opts.budget | 0;
  for (const who of company || []) {
    if (!who || !who.alive) continue;
    if (took.length >= budget) break;
    // Only the kinds worth hoarding. Nobody hides rations under their coat.
    for (const kind of COMMON_KINDS) {
      if (kind.id === 'food') continue;
      const stock = stockOf(pack, kind.id);
      if (!hoardChance(who, stock.length)) continue;
      if (roll() >= hoardChance(who, stock.length)) continue;
      const it = stock[0];
      const at = pack.indexOf(it);
      if (at < 0) continue;
      pack.splice(at, 1);
      who.stash = who.stash || [];
      who.stash.push(it);
      took.push({ who, item: it, kind });
      break;
    }
  }
  return took;
}

/**
 * AND HE DRINKS HIS OWN, when it is nearly over.
 *
 * This is what makes hoarding a feature rather than a leak. A man at a
 * tenth of his health reaches into his own coat, and the potion he took out
 * of the pack three planes ago is the reason he is still standing.
 */
export const DESPERATE_AT = 0.22;

export function drinkStash(company) {
  const events = [];
  for (const who of company || []) {
    if (!who || !who.alive || !who.stash || !who.stash.length) continue;
    const max = Math.max(1, who.hpMax != null ? who.hpMax : (who.maxhp | 0) || 1);
    if ((who.hp | 0) / max > DESPERATE_AT) continue;
    const it = who.stash.shift();
    who.hp = Math.min(max, (who.hp | 0) + worthOfDraught(it));
    events.push({ who, item: it });
  }
  return events;
}

/** What the company is sitting on, for the pane. */
export function stashCount(company) {
  let n = 0;
  for (const who of company || []) n += (who && who.stash ? who.stash.length : 0);
  return n;
}

/** One line for the log when the company helps itself. */
export function drinkLine(ev) {
  if (!ev) return '';
  if (ev.forMount) {
    const m = ev.who.mount;
    return `${ev.who.name} feeds ${(m && m.name) || 'his horse'} out of the pack.`;
  }
  return `${ev.who.name} takes ${ev.item.name || 'a draught'} out of the pack and `
       + 'drinks it. Nobody asked.';
}

export function selfCheck() {
  const out = [];

  // The vocabulary must actually recognise the things the game calls them.
  if (!kindOf({ name: 'Healing Draught' })) out.push('a healing draught is not recognised');
  if (!kindOf({ name: 'tripe' })) out.push('tripe is not fodder');
  if (!kindOf({ name: 'oats' })) out.push('oats are not fodder');
  if (kindOf({ name: 'a longsword' })) out.push('a sword read as something to drink');
  if (kindOf(null)) out.push('nothing read as something');
  const k = kindOf({ name: 'Salve of Mending' });
  if (!k || k.id !== 'heal') out.push('a salve is not healing');

  // --- DRINKING ----------------------------------------------------------
  const potion = () => ({ name: 'Healing Draught', heal: 10 });
  {
    const pack = [potion(), potion(), potion()];
    const hurt = { name: 'A', alive: true, hp: 2, hpMax: 20 };
    const fine = { name: 'B', alive: true, hp: 20, hpMax: 20 };
    const evs = drinkRound([fine, hurt], pack);
    if (!evs.length) out.push('a man at a tenth of his health drank nothing');
    if (evs[0] && evs[0].who !== hurt) out.push('the healthy man drank first');
    if (hurt.hp !== 12) out.push(`the draught healed to ${hurt.hp}, not 12`);
    if (pack.length !== 2) out.push('the pack did not lose the potion');
    if (fine.hp !== 20) out.push('a man at full health drank anyway');
  }
  // WORST OFF FIRST. The whole ethic of a communal pack.
  {
    const pack = [potion()];
    const bad = { name: 'bad', alive: true, hp: 1, hpMax: 20 };
    const mid = { name: 'mid', alive: true, hp: 8, hpMax: 20 };
    drinkRound([mid, bad], pack, { budget: 1 });
    if (bad.hp === 1) out.push('the worst-off man did not get the only potion');
    if (mid.hp !== 8) out.push('the middling man drank the only potion');
  }
  // The budget really caps it, or one bad turn empties the bag.
  {
    const pack = [potion(), potion(), potion(), potion(), potion()];
    const many = [1, 2, 3, 4, 5].map((i) => ({ name: 'm' + i, alive: true, hp: 1, hpMax: 20 }));
    const evs = drinkRound(many, pack);
    if (evs.length > 2) out.push(`${evs.length} potions went in one tick — no budget`);
    if (pack.length !== 3) out.push('the pack lost more than the budget allowed');
  }
  // THE HORSE EATS FROM THE SAME PACK.
  {
    const pack = [{ name: 'tripe', heal: 6 }];
    const rider = {
      name: 'R', alive: true, hp: 20, hpMax: 20,
      mount: { name: 'Grey', hp: 2, hpMax: 20 },
    };
    const evs = drinkRound([rider], pack);
    if (!evs.length) out.push('a starving horse was not fed');
    if (evs[0] && !evs[0].forMount) out.push('the tripe went to the man');
    if (rider.mount.hp !== 8) out.push(`the horse healed to ${rider.mount.hp}, not 8`);
    if (rider.hp !== 20) out.push('the rider ate the tripe himself');
  }
  // A dead man drinks nothing, and an empty pack breaks nothing.
  {
    const pack = [];
    const evs = drinkRound([{ name: 'D', alive: false, hp: 0, hpMax: 20 }], pack);
    if (evs.length) out.push('a corpse helped itself');
    if (drinkRound(null, null).length) out.push('nothing at all threw or acted');
  }

  // --- HOARDING ----------------------------------------------------------
  // Nobody takes from a nearly-empty pack. That is the rule that makes this
  // a quirk rather than a leak.
  if (hoardChance({}, 0) !== 0) out.push('somebody hoarded from an empty pack');
  if (hoardChance({}, HOARD_FLOOR) !== 0) out.push('somebody hoarded the last few');
  if (hoardChance({}, HOARD_FLOOR + 1) <= 0) out.push('a full pack tempted nobody at all');
  // And it rises with the stock, which is the reported ask.
  let last = -1, rises = 0;
  for (let n = 0; n <= 40; n++) {
    const c = hoardChance({}, n);
    if (c < last) out.push(`the temptation fell as the stock rose, at ${n}`);
    if (c > last) rises += 1;
    last = c;
  }
  if (rises < 3) out.push('the stock barely changes the temptation');
  if (hoardChance({}, 999) > HOARD_CAP) out.push('the temptation is uncapped');
  // A steady man hoards less.
  if (hoardChance({ nerve: 30 }, 20) >= hoardChance({ nerve: 0 }, 20)) {
    out.push('nerve bought nothing');
  }

  {
    const pack = Array.from({ length: 14 }, potion);
    const who = { name: 'H', alive: true, hp: 20, hpMax: 20 };
    const took = hoardRound([who], pack, () => 0);   // roll 0 always succeeds
    if (!took.length) out.push('nobody put anything by from a pack of fourteen');
    if (!who.stash || who.stash.length !== 1) out.push('the stash did not take it');
    if (pack.length !== 13) out.push('the pack did not lose it');
    if (stashCount([who]) !== 1) out.push('the stash count is wrong');
    // And a roll of 99 never succeeds.
    const pack2 = Array.from({ length: 14 }, potion);
    const w2 = { name: 'I', alive: true, hp: 20, hpMax: 20 };
    if (hoardRound([w2], pack2, () => 99).length) out.push('a bad roll still hoarded');
  }

  // AND HE DRINKS IT WHEN IT MATTERS, which is what makes it a feature.
  {
    const who = { name: 'J', alive: true, hp: 2, hpMax: 20, stash: [potion()] };
    const evs = drinkStash([who]);
    if (!evs.length) out.push('a dying man did not reach into his own coat');
    if (who.hp !== 12) out.push(`the stash healed to ${who.hp}, not 12`);
    if (who.stash.length !== 0) out.push('the stash was not spent');
    const ok2 = { name: 'K', alive: true, hp: 19, hpMax: 20, stash: [potion()] };
    if (drinkStash([ok2]).length) out.push('a healthy man drank his own reserve');
  }

  // The line names the person and never says undefined.
  const line = drinkLine({ who: { name: 'Toby' }, item: { name: 'a draught' }, kind: COMMON_BY_ID.heal });
  if (!/Toby/.test(line)) out.push('the line does not name who drank');
  if (/undefined/.test(line)) out.push('the line has a hole in it');
  if (drinkLine(null) !== '') out.push('nothing produced a line');

  return out;
}

export default { drinkRound, hoardRound, drinkStash, kindOf, selfCheck };
