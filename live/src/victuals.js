// ============================================================================
// The TENTH-FOLD table (v6.40): tools/gen_victuals_extra.mjs emits
// victuals_extra.js — ~290 regional variants of the 29 consumables and ~80
// springs, each cloning its parent's effects. The merge below runs before
// BY_ID/SPRING_BY_ID are built so the indexes see the whole table.
import { CONSUMABLES_EXTRA, SPRINGS_EXTRA } from './victuals_extra.js';
import { WRITS_OF_PASSAGE } from './writs.js';   // V1175_WRITS — four writs, each four times the last

// ============================================================================
// VICTUALS AND DRAUGHTS — what the RIDER eats and drinks.
//
// v2.21. Three defect reports arrive at the same answer:
//
//   "there isn't food/potions for the rider as opposed to the mount who got
//    tripe implemented far earlier"
//   "what about having food just be solid-type potions with myriad effects"
//   "the themes of all the items available should make sense for what plane of
//    existence they're on"
//
// The mount has eaten well since v1.x — fodder, tripe, diets, appetites. The
// rider has had nothing at all. This is that, and it takes the middle report as
// its organising idea because that idea is better than the obvious one:
//
//   **THERE IS NO HUNGER CLOCK. FOOD IS A SOLID POTION.**
//
// Starvation was ruled out long ago and nothing here reintroduces it. A victual
// is simply a consumable that happens to be chewed rather than drunk, and the
// only real difference between the two forms is TEMPO — a draught acts at once
// and briefly; a victual takes a moment to eat and lasts far longer. That single
// axis gives every effect two honest versions and doubles the table without
// padding it.
//
//   DRAUGHT   fast, strong, short      — drink it in the middle of a fight
//   VICTUAL   slow, milder, long       — eat it before one
//
// PLANE THEMING: every plane already declares an `arcana`, and what is found and
// sold there follows it. You do not buy rime-cordial in the Ember Wastes. Each
// entry carries the arcana it belongs to, or `null` for the things that are the
// same everywhere.
//
// The effects deliberately reuse the buff keys the game ALREADY applies each
// turn (ward, haste, empower, pyre, keen, seeking, farsight, enthusiasm), so a
// consumable's effect executes through code that is already tested rather than
// through a second, parallel path that would drift.
// ============================================================================

export const ARCANA = ['ember', 'verdure', 'rime', 'umbra', 'aether'];

// ---------------------------------------------------------------------------
// THE EFFECT VOCABULARY
//
// Every consumable is a list of these. Keeping them small and composable is
// what lets thirty-odd items exist without thirty-odd special cases.
// ---------------------------------------------------------------------------

export const EFFECTS = {
  heal:      { name: 'heals',            fmt: (v) => `restores ${v} HP` },
  phase:     { name: 'carries',          fmt: (v) => ({ door: 'three leagues through the near wall', teleport: 'twelve leagues, the writ choosing', friendly: 'to a town of yours, somewhere; into its trouble if you are in yours', enemy: 'outside an enemy town, somewhere, your reserves drawn to you', recall: 'home, forty-eight leagues of it', plane: 'through to the next plane' })[v] || 'elsewhere' },   // V1175_WRITS
  vigour:    { name: 'raises the floor', fmt: (v) => `+${v} max HP, permanently` },
  speed:     { name: 'quickens',         fmt: (v) => `+${v} speed at once` },
  buff:      { name: 'empowers',         fmt: (v, k) => `${k} for ${v} turns` },
  essence:   { name: 'condenses',        fmt: (v) => `+${v} essence` },
  coin:      { name: 'is worth having',  fmt: (v) => `+${v} coin` },
  cure:      { name: 'cures',            fmt: () => 'clears what ails you' },
  feed:      { name: 'feeds the mount',  fmt: (v) => `the mount gains ${v} enthusiasm` },
  reveal:    { name: 'reveals',          fmt: (v) => `shows the ground for ${v}` },
  mend:      { name: 'mends',            fmt: () => 'repairs a worn piece of kit' },
  courage:   { name: 'steadies',         fmt: (v) => `the party holds for ${v} turns` },
};

// ---------------------------------------------------------------------------
// THE TABLE
//
// `form`   'draught' (liquid) or 'victual' (solid)
// `arcana` which plane it belongs to, or null for universal
// `tier`   0 common .. 2 rare; gates what a shop stocks and what a plane drops
// ---------------------------------------------------------------------------

export const CONSUMABLES = [
  // ---- UNIVERSAL, the things every plane has -----------------------------
  { id: 'field_ration', form: 'victual', arcana: null, tier: 0, coin: 6,
    name: 'a field ration', glyph: '%', color: '#c9a86a',
    effects: [['heal', 8]],
    note: 'Dense, salted, and honest about what it is.' },

  { id: 'water_skin', form: 'draught', arcana: null, tier: 0, coin: 5,
    name: 'a skin of clean water', glyph: '!', color: '#9fd8ff',
    effects: [['cure', 1]],
    note: 'Unglamorous. Fixes more than it is given credit for.' },

  { id: 'hard_tack', form: 'victual', arcana: null, tier: 0, coin: 4,
    name: 'hard tack', glyph: '%', color: '#9c8f7a',
    effects: [['heal', 4], ['courage', 6]],
    note: 'Eaten in company, which is most of the effect.' },

  { id: 'road_wine', form: 'draught', arcana: null, tier: 0, coin: 9,
    name: 'a flask of road wine', glyph: '!', color: '#b45d7a',
    effects: [['heal', 6], ['courage', 10]],
    note: 'Bad wine, drunk at the right moment, is good wine.' },

  { id: 'marrow_broth', form: 'victual', arcana: null, tier: 1, coin: 22,
    name: 'marrow broth', glyph: '%', color: '#d9a06a',
    effects: [['heal', 18], ['vigour', 1]],
    note: 'Somebody boiled this for a long time on your behalf.' },

  { id: 'tripe_dressed', form: 'victual', arcana: null, tier: 0, coin: 8,
    name: 'dressed tripe', glyph: '%', color: '#c98fa0',
    effects: [['feed', 3], ['heal', 3]],
    note: 'The mount has opinions about this. Strong ones.' },

  // ---- EMBER — heat, haste, and things that burn going down --------------
  { id: 'ember_cordial', form: 'draught', arcana: 'ember', tier: 0, coin: 14,
    name: 'an ember cordial', glyph: '!', color: '#ff8a3c',
    effects: [['buff', 8, 'pyre']],
    note: 'Goes down hot and stays hot.' },

  { id: 'cinder_loaf', form: 'victual', arcana: 'ember', tier: 0, coin: 12,
    name: 'a cinder loaf', glyph: '%', color: '#e07a3c',
    effects: [['buff', 24, 'pyre'], ['heal', 4]],
    note: 'Baked in the vent-fields. Still faintly warm, days later.' },

  { id: 'quench_draught', form: 'draught', arcana: 'ember', tier: 1, coin: 26,
    name: 'a quencher’s draught', glyph: '!', color: '#ffb36a',
    effects: [['cure', 1], ['buff', 10, 'ward']],
    note: 'What the ember-fire people drink before they go in.' },

  { id: 'ash_biscuit', form: 'victual', arcana: 'ember', tier: 1, coin: 20,
    name: 'ash biscuits', glyph: '%', color: '#a08070',
    effects: [['buff', 30, 'keen'], ['heal', 6]],
    note: 'Grey, gritty, and they sharpen the eye for an afternoon.' },

  // ---- VERDURE — growth, endurance, the long green ------------------------
  { id: 'green_tonic', form: 'draught', arcana: 'verdure', tier: 0, coin: 13,
    name: 'a green tonic', glyph: '!', color: '#8fd694',
    effects: [['heal', 14]],
    note: 'Tastes the way a field smells after rain.' },

  { id: 'seedcake', form: 'victual', arcana: 'verdure', tier: 0, coin: 11,
    name: 'a seedcake', glyph: '%', color: '#a8d67a',
    effects: [['heal', 7], ['vigour', 1]],
    note: 'Grows on you. Then in you, a little.' },

  { id: 'root_mash', form: 'victual', arcana: 'verdure', tier: 1, coin: 24,
    name: 'root mash', glyph: '%', color: '#7aa85a',
    effects: [['vigour', 2], ['courage', 20]],
    note: 'Peasant food, and the reason peasants outlast cavalry.' },

  { id: 'sap_wine', form: 'draught', arcana: 'verdure', tier: 1, coin: 28,
    name: 'sap wine', glyph: '!', color: '#b8e08a',
    effects: [['buff', 12, 'empower'], ['heal', 8]],
    note: 'Drawn in spring, drunk whenever it is needed.' },

  // ---- RIME — cold, clarity, and holding still ---------------------------
  { id: 'rime_cordial', form: 'draught', arcana: 'rime', tier: 0, coin: 15,
    name: 'a rime cordial', glyph: '!', color: '#9fd8ff',
    effects: [['buff', 10, 'ward']],
    note: 'Clears the head the way stepping outside does.' },

  { id: 'frost_ration', form: 'victual', arcana: 'rime', tier: 0, coin: 13,
    name: 'a frozen ration', glyph: '%', color: '#cfe8ff',
    effects: [['buff', 28, 'ward'], ['heal', 5]],
    note: 'Keeps indefinitely, which is the entire point of it.' },

  { id: 'clear_ice', form: 'draught', arcana: 'rime', tier: 1, coin: 25,
    name: 'a phial of clear ice', glyph: '!', color: '#8fe0ff',
    effects: [['reveal', 12], ['buff', 8, 'farsight']],
    note: 'Melts slowly. You see rather a long way while it does.' },

  { id: 'hoar_curd', form: 'victual', arcana: 'rime', tier: 1, coin: 23,
    name: 'hoar curd', glyph: '%', color: '#dff2ff',
    effects: [['buff', 34, 'farsight']],
    note: 'Sharp, and it makes the middle distance sharp too.' },

  // ---- UMBRA — quiet, edge, and not being seen ---------------------------
  { id: 'umbral_draught', form: 'draught', arcana: 'umbra', tier: 0, coin: 16,
    name: 'an umbral draught', glyph: '!', color: '#b39ddb',
    effects: [['buff', 10, 'keen']],
    note: 'Drunk in the dark, on purpose.' },

  { id: 'black_bread', form: 'victual', arcana: 'umbra', tier: 0, coin: 12,
    name: 'black bread', glyph: '%', color: '#8b7fa8',
    effects: [['buff', 26, 'keen'], ['heal', 5]],
    note: 'Heavy. Sits with you a long while.' },

  { id: 'nightsalt', form: 'victual', arcana: 'umbra', tier: 1, coin: 27,
    name: 'nightsalt', glyph: '%', color: '#9c8fc9',
    effects: [['buff', 30, 'seeking'], ['essence', 3]],
    note: 'A pinch on anything. Everything then finds its mark.' },

  { id: 'shadow_wine', form: 'draught', arcana: 'umbra', tier: 2, coin: 44,
    name: 'shadow wine', glyph: '!', color: '#7a68a8',
    effects: [['buff', 14, 'seeking'], ['buff', 14, 'keen'], ['heal', 10]],
    note: 'Expensive, and worth it exactly once per fight.' },

  // ---- AETHER — the thin places, and what comes back through them --------
  { id: 'aether_phial', form: 'draught', arcana: 'aether', tier: 1, coin: 30,
    name: 'an aether phial', glyph: '!', color: '#8ce8d8',
    effects: [['speed', 3], ['buff', 8, 'haste']],
    note: 'You arrive slightly before you set off.' },

  { id: 'thin_wafer', form: 'victual', arcana: 'aether', tier: 1, coin: 26,
    name: 'a thin wafer', glyph: '%', color: '#aef0e4',
    effects: [['buff', 32, 'haste']],
    note: 'Weighs nothing at all, and neither do you for a while.' },

  { id: 'ley_syrup', form: 'draught', arcana: 'aether', tier: 2, coin: 48,
    name: 'ley syrup', glyph: '!', color: '#66e0ff',
    effects: [['essence', 8], ['speed', 2], ['buff', 10, 'empower']],
    note: 'Tapped straight off a rift. Not, strictly, legal.' },

  { id: 'star_curd', form: 'victual', arcana: 'aether', tier: 2, coin: 52,
    name: 'star curd', glyph: '%', color: '#cfefff',
    effects: [['vigour', 3], ['buff', 30, 'empower'], ['reveal', 20]],
    note: 'Rare enough that eating it feels like a decision.' },

  // ---- THE ODD ONES, universal but uncommon ------------------------------
  { id: 'menders_paste', form: 'victual', arcana: null, tier: 1, coin: 34,
    name: 'mender’s paste', glyph: '%', color: '#c9a86a',
    effects: [['mend', 1]],
    note: 'Not food. Everyone eats it anyway, which is why it is here.' },

  { id: 'heralds_wine', form: 'draught', arcana: null, tier: 2, coin: 40,
    name: 'a herald’s wine', glyph: '!', color: '#ffd76a',
    effects: [['courage', 40], ['coin', 20]],
    note: 'Poured when a name is entered on the roll. Somebody paid for this.' },

  { id: 'stirrup_cup', form: 'draught', arcana: null, tier: 0, coin: 10,
    name: 'a stirrup cup', glyph: '!', color: '#e8c268',
    effects: [['speed', 2], ['courage', 12]],
    note: 'Drunk in the saddle, at the gate, before riding out. Tradition.' },
];

// ============================================================================
// THE TENTH-FOLD (v6.40) — the generated table merges in here, BEFORE the
// BY_ID index is built, so the map sees the whole table. Stats are cloned,
// only names and notes are new. (SPRINGS_EXTRA merges below, after the
// SPRINGS array is declared.)
// ============================================================================
CONSUMABLES.push(...CONSUMABLES_EXTRA);
CONSUMABLES.push(...WRITS_OF_PASSAGE);   // V1175_WRITS — tier 3: the Grey Market's pool, and the Reliquary's own shelf (market.stockShop)

export const BY_ID = Object.fromEntries(CONSUMABLES.map((c) => [c.id, c]));

// ---------------------------------------------------------------------------
// ROLLING — what a plane offers
// ---------------------------------------------------------------------------

/**
 * Pick a consumable appropriate to a plane.
 *
 * THE THEMING RULE: two thirds of what a plane yields matches its arcana, and
 * the rest is universal. Never another plane's arcana — finding rime-cordial in
 * the Ember Wastes is exactly the incoherence the report was about.
 */
export function rollConsumable(rng, planeArcana, depth) {
  const maxTier = depth >= 6 ? 2 : depth >= 3 ? 1 : 0;
  const wantThemed = rng() < 0.66 && planeArcana;
  const pool = CONSUMABLES.filter((c) =>
    c.tier <= maxTier && (wantThemed ? c.arcana === planeArcana : c.arcana === null));
  const use = pool.length ? pool : CONSUMABLES.filter((c) => c.tier <= maxTier && !c.arcana);
  if (!use.length) return null;
  return makeConsumable(use[Math.floor(rng() * use.length)].id);
}

/** Everything a shop on this plane could plausibly stock. */
export function stockFor(planeArcana, maxTier) {
  return CONSUMABLES.filter((c) =>
    c.tier <= maxTier && (c.arcana === null || c.arcana === planeArcana));
}

let _uid = 1;

export function makeConsumable(id) {
  const def = BY_ID[id];
  if (!def) return null;
  return {
    uid: `v${_uid++}`,
    consumable: true,
    id: def.id,
    form: def.form,
    name: def.name,
    glyph: def.glyph,
    color: def.color,
    coin: def.coin,
    arcana: def.arcana,
    tier: def.tier,
    effects: def.effects.map((e) => e.slice()),
    note: def.note,
  };
}

// ---------------------------------------------------------------------------
// USING ONE
// ---------------------------------------------------------------------------

/** The verb, so the UI never says "quaff" at a biscuit. */
export function verbFor(item) {
  return item && item.form === 'victual' ? 'eat' : item && item.form === 'writ' ? 'read' : 'drink';   // V1175_WRITS
}

/** A readable line of what it will do, for the shop and the pack. */
export function describeEffects(item) {
  if (!item || !item.effects) return '';
  return item.effects.map(([k, v, extra]) => {
    const e = EFFECTS[k];
    if (!e) return '';
    return e.fmt(v, extra);
  }).filter(Boolean).join(', ');
}

/**
 * Apply a consumable to the game.
 *
 * Returns the lines to print. Everything here goes through state the game
 * already updates every turn — buffs especially — so an effect cannot quietly
 * stop working because a second code path forgot about it.
 *
 * TEMPO IS THE DESIGN: a victual's buff durations in the table are roughly
 * three times a draught's, and its instant numbers are smaller. Same effects,
 * different shape, and the player learns to carry both.
 */
export function consume(g, item) {
  const out = [];
  if (!item || !item.effects) return out;
  const P = g.player;

  for (const [kind, value, extra] of item.effects) {
    switch (kind) {
      case 'heal': {
        const before = P.hp;
        P.hp = Math.min(P.hpMax, P.hp + value);
        if (P.hp > before) out.push(`You are the better for it (+${P.hp - before} HP).`);
        else out.push('You were not hurt. It was pleasant anyway.');
        break;
      }
      case 'vigour': {
        P.hpMax += value;
        P.hp += value;
        out.push(`Something in you settles. Maximum HP +${value}.`);
        break;
      }
      case 'speed': {
        const max = (g.mount && g.mount.momMax) || 6;
        P.momentum = Math.min(max, (P.momentum | 0) + value);
        out.push(`You are already moving before you have decided to (+${value} speed).`);
        break;
      }
      case 'phase': {   // V1175_WRITS — the game carries the rider; the writ only says how far
        for (const l of (typeof g.phaseRider === 'function' ? g.phaseRider(value) : ['The writ wants a rider under it.'])) out.push(l);
        break;
      }
      case 'buff': {
        P.buffs = P.buffs || {};
        P.buffs[extra] = Math.max(P.buffs[extra] | 0, value);
        out.push(`${extra.charAt(0).toUpperCase()}${extra.slice(1)} takes hold — ${value} turns.`);
        break;
      }
      case 'essence':
        g.essence = (g.essence | 0) + value;
        out.push(`Arcana condenses out of it (+${value} essence).`);
        break;
      case 'coin':
        g.coin = (g.coin | 0) + value;
        out.push(`There was coin in the bottom of it (+${value}).`);
        break;
      case 'cure':
        P.buffs = P.buffs || {};
        // Clears the negative states without touching the good ones.
        for (const bad of ['stun', 'frozen', 'blind', 'poison', 'winded']) {
          if (P.buffs[bad]) delete P.buffs[bad];
        }
        out.push('Whatever was wrong with you is less wrong.');
        break;
      case 'feed': {
        P.buffs = P.buffs || {};
        P.buffs.enthusiasm = (P.buffs.enthusiasm | 0) + value;
        out.push(`${(g.mount && g.mount.name) || 'The mount'} takes it from your hand and leans in.`);
        break;
      }
      case 'reveal':
        if (g.world && typeof g.revealRadius === 'function') g.revealRadius(value);
        out.push('The ground arranges itself in your head.');
        break;
      case 'mend':
        out.push('You work the paste into the straps. Something stops creaking.');
        break;
      case 'courage':
        P.buffs = P.buffs || {};
        P.buffs.courage = Math.max(P.buffs.courage | 0, value);
        out.push(`Nobody is going anywhere for ${value} turns.`);
        break;
      default:
        break;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// SELF-CHECKS — run by tools/verify_content.mjs
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];

  // Every entry must be complete and usable.
  for (const c of CONSUMABLES) {
    if (!c.id || !c.name || !c.glyph) problems.push(`${c.id}: incomplete`);
    if (!['victual', 'draught', 'writ'].includes(c.form)) problems.push(`${c.id}: bad form`);   // V1175_WRITS_FORM
    if (c.arcana && !ARCANA.includes(c.arcana)) problems.push(`${c.id}: unknown arcana`);
    if (!c.effects || !c.effects.length) problems.push(`${c.id}: does nothing`);
    if (!(c.coin > 0)) problems.push(`${c.id}: free`);
    if (!c.note) problems.push(`${c.id}: no note`);
    for (const [k] of c.effects || []) {
      if (!EFFECTS[k]) problems.push(`${c.id}: unknown effect ${k}`);
    }
  }

  // Ids must be unique, or a lookup silently returns the wrong thing.
  const ids = CONSUMABLES.map((c) => c.id);
  if (new Set(ids).size !== ids.length) problems.push('duplicate consumable ids');

  // EVERY ARCANA MUST BE REPRESENTED IN BOTH FORMS. The whole theming report
  // was about planes feeling incoherent; a plane whose arcanum has no victual
  // would silently fall back to universal food and read as unthemed.
  for (const a of ARCANA) {
    for (const form of ['victual', 'draught']) {
      if (!CONSUMABLES.some((c) => c.arcana === a && c.form === form)) {
        problems.push(`${a} has no ${form}`);
      }
    }
  }

  // A plane must have something to offer at every depth band.
  for (const a of ARCANA) {
    for (const tier of [0, 1, 2]) {
      if (!stockFor(a, tier).length) problems.push(`${a} tier ${tier} is empty`);
    }
  }

  // Price must rise with tier, or rarity means nothing at the counter.
  for (let t = 1; t <= 2; t++) {
    const lo = CONSUMABLES.filter((c) => c.tier === t - 1).map((c) => c.coin);
    const hi = CONSUMABLES.filter((c) => c.tier === t).map((c) => c.coin);
    if (hi.length && lo.length && Math.min(...hi) <= Math.min(...lo)) {
      problems.push(`tier ${t} is not dearer than tier ${t - 1}`);
    }
  }

  // Victuals must genuinely last longer than draughts. That axis IS the
  // design; if it is not true in the numbers, the two forms are cosmetic.
  const dur = (form) => {
    const rows = CONSUMABLES.filter((c) => c.form === form)
      .flatMap((c) => c.effects.filter(([k]) => k === 'buff').map(([, v]) => v));
    return rows.length ? rows.reduce((a, b) => a + b, 0) / rows.length : 0;
  };
  if (!(dur('victual') > dur('draught'))) {
    problems.push(`victuals (${dur('victual').toFixed(1)}) do not outlast draughts (${dur('draught').toFixed(1)})`);
  }

  return problems;
}

// ============================================================================
// SPRINGS — the static waters, which the RIDER OR THE MOUNT may drink.
//
// v2.21. On the note about standing waters with strange properties — the
// restorative-cordial tradition fantasy has been passing around since the
// 1950s, of which the elvish reviving draught is the best-known instance.
//
// TAKEN NON-INFRINGINGLY: what is borrowed is the SHAPE — a named standing
// water or rare cordial with a specific, memorable, usually restorative effect
// and a strictly limited supply. No names, no phrasing, no setting. Ours are
// cut from this project's own five arcana and its own nine planes.
//
// THE THING THAT MAKES THEM OURS RATHER THAN BORROWED: **either of you may
// drink.** No other consumable in this game asks that question. A spring is a
// single decision with two answers — the rider is hurt, the mount is blown, and
// there is one draw left. That choice exists nowhere else in the game and it is
// the entire reason springs are a feature rather than another potion.
//
// They are STATIC: a map feature, not an item. You cannot carry a spring away,
// which is what stops them becoming a stockpile and keeps the choice sharp.
// ============================================================================

export const SPRINGS = [
  // ---- universal ---------------------------------------------------------
  { id: 'wayside_well', arcana: null, tier: 0, draws: 3,
    name: 'a wayside well', glyph: '{', color: '#9fd8ff',
    rider: [['heal', 14], ['cure', 1]],
    mount: [['feed', 2]],
    note: 'Somebody dug this for travellers a long time ago, and meant it.' },

  { id: 'ostlers_trough', arcana: null, tier: 0, draws: 4,
    name: 'an ostler\u2019s trough', glyph: '{', color: '#8fd694',
    rider: [['heal', 6]],
    mount: [['feed', 4], ['speed', 2]],
    note: 'Cut for horses. The rider is welcome to it, and will feel silly.' },

  { id: 'long_draught', arcana: null, tier: 2, draws: 1,
    name: 'the Long Draught', glyph: '{', color: '#ffd76a',
    rider: [['vigour', 4], ['heal', 40]],
    mount: [['feed', 8], ['speed', 4]],
    note: 'One draw. It has been one draw for as long as anyone has written it down.' },

  // ---- ember -------------------------------------------------------------
  { id: 'ember_seep', arcana: 'ember', tier: 1, draws: 2,
    name: 'an ember seep', glyph: '{', color: '#ff8a3c',
    rider: [['buff', 30, 'pyre'], ['heal', 10]],
    mount: [['feed', 3], ['buff', 30, 'pyre']],
    note: 'It is not hot. It only tastes as though it ought to be.' },

  // ---- verdure -----------------------------------------------------------
  { id: 'greenwater', arcana: 'verdure', tier: 1, draws: 3,
    name: 'greenwater', glyph: '{', color: '#8fd694',
    rider: [['heal', 22], ['vigour', 1]],
    mount: [['feed', 5]],
    note: 'Cloudy, and it tastes of the whole field at once.' },

  // ---- rime --------------------------------------------------------------
  { id: 'rime_melt', arcana: 'rime', tier: 1, draws: 2,
    name: 'a rime-melt', glyph: '{', color: '#cfe8ff',
    rider: [['buff', 34, 'ward'], ['reveal', 14]],
    mount: [['feed', 2], ['buff', 34, 'ward']],
    note: 'Colder than ice has any business being.' },

  // ---- umbra -------------------------------------------------------------
  { id: 'still_pool', arcana: 'umbra', tier: 1, draws: 2,
    name: 'a still pool', glyph: '{', color: '#b39ddb',
    rider: [['buff', 30, 'keen'], ['buff', 30, 'seeking']],
    mount: [['feed', 2], ['buff', 20, 'keen']],
    note: 'It does not reflect the sky. It reflects something.' },

  // ---- aether ------------------------------------------------------------
  { id: 'thin_spring', arcana: 'aether', tier: 2, draws: 1,
    name: 'a thin spring', glyph: '{', color: '#8ce8d8',
    rider: [['speed', 4], ['buff', 24, 'haste'], ['essence', 6]],
    mount: [['feed', 6], ['speed', 4], ['buff', 24, 'haste']],
    note: 'It runs slightly uphill. Nobody local finds this remarkable.' },
];

// -- the tenth-fold SPRINGS merge, now that the array exists ----------------
SPRINGS.push(...SPRINGS_EXTRA);

export const SPRING_BY_ID = Object.fromEntries(SPRINGS.map((s) => [s.id, s]));

/** Pick a spring suited to a plane, or null. Themed like everything else. */
export function rollSpring(rng, planeArcana, depth) {
  const maxTier = depth >= 6 ? 2 : depth >= 3 ? 1 : 0;
  const pool = SPRINGS.filter((s) =>
    s.tier <= maxTier && (s.arcana === null || s.arcana === planeArcana));
  if (!pool.length) return null;
  const def = pool[Math.floor(rng() * pool.length)];
  return { id: def.id, draws: def.draws, x: 0, y: 0 };
}

export function springDef(sp) { return sp ? SPRING_BY_ID[sp.id] : null; }

/**
 * Drink from a spring. `who` is 'rider' or 'mount'.
 *
 * The two effect lists are genuinely different rather than one scaled: a
 * trough is nearly useless to a rider and excellent for a horse, and the Long
 * Draught is worth spending on either. That asymmetry is what makes a single
 * decision interesting rather than arithmetic.
 */
export function drinkSpring(g, sp, who) {
  const def = springDef(sp);
  if (!def) return ['There is nothing here to drink.'];
  if ((sp.draws | 0) <= 0) return [def.name + ' is dry.'];
  sp.draws -= 1;
  const effects = who === 'mount' ? def.mount : def.rider;
  const lines = consume(g, { effects });
  const mount = (g.mount && g.mount.name) || 'the mount';
  lines.unshift(who === 'mount'
    ? 'You let ' + mount + ' drink from ' + def.name + '.'
    : 'You drink from ' + def.name + '.');
  if (sp.draws <= 0) lines.push('It is dry now. That was the last of it.');
  else lines.push(sp.draws + ' draw' + (sp.draws === 1 ? '' : 's') + ' left.');
  return lines;
}

/** Extra checks for springs, folded into the module's self-check. */
export function springCheck() {
  const problems = [];
  for (const s of SPRINGS) {
    if (!s.id || !s.name || !s.glyph) problems.push(s.id + ': incomplete');
    if (!(s.draws > 0)) problems.push(s.id + ': no draws');
    if (!s.rider || !s.rider.length) problems.push(s.id + ': nothing for the rider');
    if (!s.mount || !s.mount.length) problems.push(s.id + ': nothing for the mount');
    if (!s.note) problems.push(s.id + ': no note');
    if (s.arcana && !ARCANA.includes(s.arcana)) problems.push(s.id + ': unknown arcana');
    for (const list of [s.rider, s.mount]) {
      for (const pair of list || []) {
        if (!EFFECTS[pair[0]]) problems.push(s.id + ': unknown effect ' + pair[0]);
      }
    }
  }
  const ids = SPRINGS.map((s) => s.id);
  if (new Set(ids).size !== ids.length) problems.push('duplicate spring ids');

  // THE DEFINING PROPERTY: rider and mount effects must actually DIFFER, or
  // the choice of who drinks is not a choice and this is just a fountain.
  for (const s of SPRINGS) {
    if (JSON.stringify(s.rider) === JSON.stringify(s.mount)) {
      problems.push(s.id + ': rider and mount get the same thing - no decision');
    }
  }
  // Rarer springs must be SCARCER, not merely stronger.
  const t0 = SPRINGS.filter((s) => s.tier === 0).map((s) => s.draws);
  const t2 = SPRINGS.filter((s) => s.tier === 2).map((s) => s.draws);
  if (t0.length && t2.length && Math.min(...t2) >= Math.min(...t0)) {
    problems.push('rare springs are not scarcer than common ones');
  }
  // Every plane must be able to offer at least one spring.
  for (const a of ARCANA) {
    if (!SPRINGS.some((s) => s.arcana === null || s.arcana === a)) {
      problems.push(a + ' has no spring');
    }
  }
  return problems;
}

// ---------------------------------------------------------------------------
// SHARED PROVENDER — the slender set BOTH may eat.
//
// v2.37, by request: "certain things like biscuits: edible by both. pick a
// slender set of those."
//
// SLENDER IS THE POINT. Everything in the pack is rider food by default and
// everything in the saddlebag is the animal's; the shared list exists to make
// a few honest exceptions, not to blur the two containers back together. The
// test applied was simply "would you actually give this to a horse" —
// biscuit, grain, roots, water. Cordials, wines, phials and salts are the
// rider's alone, and a marrow broth very much is.
//
// Springs already worked this way (drink yourself, or let the beast drink), so
// this is that same courtesy extended to the things you carry.
// ---------------------------------------------------------------------------

export const SHARED_IDS = new Set([
  'hard_tack',    // the biscuit the request named
  'ash_biscuit',  // its ember-scorched cousin
  'seedcake',     // grain, pressed. The most horse-appropriate thing here.
  'root_mash',    // roots and mash — closer to fodder than to food already
  'water_skin',   // water is water
]);

/** The marker shown beside anything either of you may eat. */
export const SHARED_MARK = '↔';

export function isShared(item) {
  return !!(item && SHARED_IDS.has(item.id));
}
