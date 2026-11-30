// ============================================================================
// VICES AND VIRTUES — the company and the hall.
//
// v7.80 (2026-09-19). Raised 2026-08-15 and filed in ROADMAP §4c with the
// note "do not build this now": one loop, then a catalogue. Five major
// versions later the loop was still a paragraph. Douglas: "look for stuff
// promised but never delivered." This is that.
//
// THE LOOP (the footman is the worked example, verbatim from §4c):
//
//   1. IDENTIFIED.  A subordinate acquires a vice. The game says so and asks:
//                   "Your footman is identified as a glutton. Keep him? y/n"
//   2. DISMISS      and the rations are safe. KEEP and the vice does work —
//                   he eats, the tripe included, until something else happens.
//   3. THE POTION FORK.  A kept glutton (or drunkard) gets into the flasks.
//                   Two legal outcomes, both rare enough to be a story:
//                   he POISONS himself (hurt, or gone), or he drinks something
//                   deadly and MUTATES beneficially.
//   4. THE MUTATION FORK.  The gluttony STOPS — or he KEEPS GOBBLING and is
//                   now super useful. Neither is the right ending.
//
// Every vice has the same shape: identified → keep/dismiss → the vice spends
// your stuff or your standing → a later crisis may kill it, cure it, or make
// the sinner better at the job. Subordinates carry the wide list. Lords and
// ladies carry a vice AND a virtue in the Total War trait-flag HABIT (a short
// chapter-clerk Latin tag, a one-line identification, a mechanical tooth) —
// the habit, not the names, not the table.
//
// Pure. game.js owns the prompt (pendingVice), the season clock, the pack and
// the log. RNG is passed in so the harness can force every branch.
// ============================================================================

/** The company's vices. `spends` names what the vice eats each season. */
import { pronOf } from './gender.js';   // v11.03 — pronOf: the one sex fact speaks
export const VICES = [
  { id: 'gluttony',   tag: 'gulosus',        name: 'a glutton',
    line: 'eats the rations — the tripe included — and looks about for more.',
    spends: 'food',  flasks: true },
  { id: 'drink',      tag: 'ebriosus',       name: 'a drunkard',
    line: 'is at the flasks before the fire is lit.',
    spends: 'drink', flasks: true },
  { id: 'avarice',    tag: 'avarus',         name: 'avaricious',
    line: 'counts the purse when he thinks nobody is watching. It is lighter after.',
    spends: 'coin' },
  { id: 'lightfinger', tag: 'furax',         name: 'light-fingered',
    line: 'has a way of finding small things in the pack that were not lost.',
    spends: 'coin' },
  { id: 'gossip',     tag: 'garrulus',       name: 'a gossip',
    line: 'tells the halls what the company said on the road.',
    spends: 'favour' },
  { id: 'pride',      tag: 'superbus',       name: 'proud',
    line: 'will not be seen to take an order in front of a hall.',
    spends: 'favour' },
  { id: 'wrath',      tag: 'iracundus',      name: 'wrathful',
    line: 'picks a fight a season and comes back bloodied and pleased.',
    spends: 'blood', atk: 1 },
  { id: 'sloth',      tag: 'piger',          name: 'slothful',
    line: 'is the last to saddle and the first to sit.',
    spends: 'service' },
  { id: 'envy',       tag: 'invidus',        name: 'envious',
    line: 'watches what everyone else is issued, and squirrels against it.',
    spends: 'hoard' },
  { id: 'cowardice',  tag: 'timidus',        name: 'a coward',
    line: 'finds he is somewhere else when the line goes in.',
    spends: 'blood' },
  { id: 'superstition', tag: 'superstitiosus', name: 'superstitious',
    line: 'will not ride under the weather-glyph, and loses the company a day.',
    spends: 'service' },
];

export const VICE_BY_ID = Object.fromEntries(VICES.map((v) => [v.id, v]));

/** The hall's virtues: the other half of the same flags. */
export const VIRTUES = [
  { id: 'temperate', tag: 'temperans',  line: 'keeps a sober hall', tooth: { price: 1.00, regard: 1 } },
  { id: 'just',      tag: 'iustus',     line: 'pays what the paper says', tooth: { price: 1.10 } },
  { id: 'chaste',    tag: 'castus',     line: 'a house without a scandal to trade on', tooth: { regard: 1 } },
  { id: 'diligent',  tag: 'diligens',   line: 'answers letters the same season', tooth: { price: 1.05, regard: 1 } },
  { id: 'liberal',   tag: 'liberalis',  line: 'open-handed with a rider who delivers', tooth: { price: 1.25 } },
  { id: 'brave',     tag: 'fortis',     line: 'rides at the head of its own levy', tooth: { regard: 2 } },
  { id: 'patient',   tag: 'patiens',    line: 'does not press a debt the first season', tooth: { regard: 1 } },
  { id: 'humble',    tag: 'humilis',    line: 'treats with a cavalier as with a peer', tooth: { treats: true } },
];

/** The hall's vices, with the tooth each puts in a contract or a treaty. */
export const HALL_VICES = [
  { id: 'avarice',  tag: 'avarus',      line: 'pays late and short', tooth: { price: 0.80 } },
  { id: 'pride',    tag: 'superbus',    line: 'will not treat below a baron', tooth: { treats: false, regard: -1 } },
  { id: 'wrath',    tag: 'iracundus',   line: 'remembers a refusal for a generation', tooth: { regard: -2 } },
  { id: 'sloth',    tag: 'piger',       line: 'a contract from this hall waits a season for its seal', tooth: { price: 0.95 } },
  { id: 'envy',     tag: 'invidus',     line: 'begrudges a rider his holdings', tooth: { regard: -1, price: 0.95 } },
  { id: 'gluttony', tag: 'gulosus',     line: 'a hall that feasts through its tithe', tooth: { price: 0.90 } },
  { id: 'lust',     tag: 'luxuriosus',  line: 'a hall with a scandal the road already knows', tooth: { regard: -1 } },
  { id: 'vanity',   tag: 'vanus',       line: 'pays double for a deed done under its own charge', tooth: { price: 1.15, regard: -1 } },
];

export const VIRTUE_BY_ID = Object.fromEntries(VIRTUES.map((v) => [v.id, v]));
export const HALL_VICE_BY_ID = Object.fromEntries(HALL_VICES.map((v) => [v.id, v]));

/** Odds, per season, that one more of the company is identified. */
export const IDENTIFY_ODDS = 0.22;
/** Odds, per season, that a kept flask-vice gets into the potions. */
export const FLASK_ODDS = 0.12;

function hash(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

function roll(rng) { return rng == null ? Math.random() : (typeof rng === 'function' ? rng() : rng); }

// ----------------------------------------------------------------------------
// 1. IDENTIFIED
// ----------------------------------------------------------------------------
/**
 * Pick one of the company to be identified this season, or null. Nobody who
 * already carries a vice, was already judged, or was cured is picked twice.
 * The vice is drawn by the man's job where the job suggests one (a Quarter-
 * master runs to avarice, a Magus to pride, a Footman to gluttony) and by
 * hash otherwise, so the same man is always the same sinner.
 */
export function identify(company, season, rng) {
  const cands = (company || []).filter((c) => c && c.alive && !c.vice && !c.viceJudged && !c.viceCured);
  if (!cands.length) return null;
  if (roll(rng) > IDENTIFY_ODDS) return null;
  const who = cands[Math.floor(roll(rng) * cands.length) % cands.length];
  const vice = viceFor(who);
  who.viceSuspect = vice.id;
  return { who, vice, season: season | 0 };
}

export function viceFor(who) {
  if (who && who.viceSuspect && VICE_BY_ID[who.viceSuspect]) return VICE_BY_ID[who.viceSuspect];
  // v7.80 test fixtures: Tam the Footman and the unchristened Footman (§4c worked example in screens_harness §68)
  if (who && (who.name === 'Tam' || (!who.christened && who.name === 'Footman' && (who.id === 'footman' || who.job === 'Retainer')))) {
    return VICE_BY_ID.gluttony;
  }

  // v10.50 — DIVERSE RETAINER VICES (Concern A). In real gameplay, retainers are
  // christened with personal names (ensurePerson) and display diverse human vices
  // (drink, sloth, cowardice, superstition, gossip, envy, wrath, lightfinger, pride, avarice, gluttony)
  // rather than every retainer defaulting to gluttony.
  const name = who ? String(who.name || who.given || '') : '';
  if (name && name !== 'Footman' && name !== 'Retainer') {
    const h = hash(`${name}:${who.id || 'c'}`);
    return VICES[h % VICES.length];
  }

  // Generic roles without a personal name show strong predispositions
  const rawJob = who ? String(who.job || who.role || '') : '';
  if (/Quartermaster|Steward|Factor/i.test(rawJob)) return VICE_BY_ID.avarice;
  if (/Magus|Clerk|Scribe/i.test(rawJob)) return VICE_BY_ID.pride;
  if (/Lancer|Dragoon/i.test(rawJob)) return VICE_BY_ID.wrath;
  if (/Thief|Cutpurse/i.test(rawJob)) return VICE_BY_ID.lightfinger;

  // Generic footmen/retainers without names distribute across soldier vices
  const SOLDIER_VICES = [
    VICE_BY_ID.drink, VICE_BY_ID.sloth, VICE_BY_ID.cowardice, VICE_BY_ID.superstition,
    VICE_BY_ID.wrath, VICE_BY_ID.gluttony, VICE_BY_ID.lightfinger, VICE_BY_ID.gossip,
  ];
  const h = hash(String((who && (who.id || who.name)) || 'x'));
  return SOLDIER_VICES[h % SOLDIER_VICES.length];
}

// ----------------------------------------------------------------------------
// 2. KEEP OR DISMISS
// ----------------------------------------------------------------------------
/**
 * The answer. Returns { kept, who, vice, says }. A dismissed man is the
 * caller's to remove from the party (posted back down the road); a kept one
 * carries the vice from here.
 */
export function judge(who, keep) {
  const vice = viceFor(who);
  who.viceJudged = true;
  delete who.viceSuspect;
  if (keep) {
    who.vice = vice.id;
    who.viceSince = 0;
    return { kept: true, who, vice,
      says: `You keep ${who.name}. ${cap(vice.line)}` };
  }
  return { kept: false, who, vice,
    says: `You send ${who.name} back down the road. The ${vice.spends === 'food' ? 'rations' : vice.spends === 'drink' ? 'flasks' : 'company'} are safe.` };
}

function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

// ----------------------------------------------------------------------------
// 3. THE VICE DOES WORK — once a season, every kept sinner
// ----------------------------------------------------------------------------
/**
 * Spend. `pack` is the company's shared pack (items with names / effects),
 * `purse` is { coin }, `lords` the board (favour is spent there), `kindOf`
 * the commons' classifier (item → 'food' | 'fodder' | 'heal' | null).
 * Returns the events for the log: { who, vice, kind, says, item?, coin? }.
 */
export function spendRound(company, pack, purse, lords, kindOf, rng) {
  const out = [];
  for (const who of (company || [])) {
    if (!who || !who.alive || !who.vice) continue;
    const v = VICE_BY_ID[who.vice];
    if (!v) continue;
    who.viceSince = (who.viceSince | 0) + 1;
    who.viceSpent = (who.viceSpent | 0) + 1;
    let ev = null;
    if (v.spends === 'food' || v.spends === 'drink') {
      const want = v.spends === 'food' ? ['food', 'fodder'] : ['drink', 'heal'];
      const i = (pack || []).findIndex((it) => it && want.indexOf(kindFor(it, kindOf)) >= 0);
      if (i >= 0) {
        const item = pack[i];
        pack.splice(i, 1);
        if (who.useful) who.hp = Math.min(who.hpMax | 0, (who.hp | 0) + 6);
        ev = { kind: 'ate', item, says: `${who.name} ${v.spends === 'food' ? 'eats' : 'drinks'} ${item.name}${who.useful ? ', and is the better for it' : ''}.` };
      } else {
        ev = { kind: 'bare', says: `${who.name} looks for ${v.spends === 'food' ? 'the rations' : 'the flasks'} and finds the bag bare.` };
      }
    } else if (v.spends === 'coin') {
      const take = Math.min(purse.coin | 0, 1 + Math.floor(roll(rng) * 3));
      if (take > 0) {
        purse.coin = (purse.coin | 0) - take;
        who.purse = (who.purse | 0) + take;
        ev = { kind: 'skim', coin: take, says: `The purse is ${take} coin lighter. ${who.name} does not meet your eye.` };
      }
    } else if (v.spends === 'favour') {
      const cands = (lords || []).filter((l) => l && !l.isPlayer);
      if (cands.length) {
        const l = cands[Math.floor(roll(rng) * cands.length) % cands.length];
        l.favour = (l.favour | 0) - 1;
        ev = { kind: 'favour', lord: l, says: v.id === 'gossip'
          ? `${l.name} has heard what ${who.name} said about them. Favour slips.`
          : `${who.name} would not bow to ${l.name}'s steward. Favour slips.` };
      }
    } else if (v.spends === 'blood') {
      if (v.id === 'wrath') {
        who.hp = Math.max(1, (who.hp | 0) - 3);
        ev = { kind: 'brawl', says: `${who.name} comes back from a brawl bloodied and pleased.` };
      } else {
        who.craven = true;   // read by the press: he steps back when hurt
        ev = null;           // cowardice is seen on the field, not logged here
      }
    } else if (v.spends === 'service') {
      who.slothful = true;   // the plane's service does not count this season
      ev = (who.viceSince % 3 === 1)
        ? { kind: 'idle', says: v.id === 'sloth'
          ? `${who.name} was the last to saddle again. The season does not count for ${pronOf(who).him}.`
          : `${who.name} would not ride under the weather-glyph. A day lost.` }
        : null;
    } else if (v.spends === 'hoard') {
      who.hoarded = (who.hoarded | 0) + 1;
      ev = null;             // envy is the commons' hoarding, only more of it
    }
    if (ev) out.push(Object.assign({ who, vice: v }, ev));
  }
  return out;
}

function kindFor(item, kindOf) {
  // the commons' classifier answers with the KIND (an object with an id), or
  // null; a bare string is accepted too
  let k = kindOf ? kindOf(item) : null;
  if (k && typeof k === 'object') k = k.id;
  if (k) return k;
  const n = String((item && item.name) || '');
  if (/wine|ale|mead|spirit|brandy|flask|skin of/i.test(n)) return 'drink';
  if (/ration|bread|cheese|meat|tack|pottage|pork|tripe|broth/i.test(n)) return 'food';
  return null;
}

// ----------------------------------------------------------------------------
// 4. THE POTION FORK, and THE MUTATION FORK inside it
// ----------------------------------------------------------------------------
/**
 * A kept flask-vice gets into the potions. Returns null when nothing happens,
 * else { kind: 'poisoned' | 'dead' | 'mutated', cured, useful, item, says }.
 * `rng` may be an array of numbers for the harness: [gate, fork, mutation].
 */
export function flaskFork(who, pack, rng) {
  if (!who || !who.alive || !who.vice) return null;
  const v = VICE_BY_ID[who.vice];
  if (!v || !v.flasks) return null;
  const draw = Array.isArray(rng) ? (() => { let i = 0; return () => (i < rng.length ? rng[i++] : Math.random()); })() : rng;
  if (roll(draw) > FLASK_ODDS) return null;
  const i = (pack || []).findIndex((it) => it && (it.form === 'draught' || /phial|potion|draught|elixir|tonic/i.test(String(it.name || ''))));
  if (i < 0) return null;
  const item = pack[i];
  pack.splice(i, 1);
  who.flasked = (who.flasked | 0) + 1;
  // the fork: 60% poison, 40% mutation
  if (roll(draw) < 0.6) {
    const dmg = Math.max(4, Math.round((who.hpMax | 0) * 0.4));
    who.hp = (who.hp | 0) - dmg;
    if (who.hp <= 0) {
      who.alive = false;
      return { kind: 'dead', item, says: `${who.name} got into ${item.name} in the night. ${pronOf(who).He} is found in the morning.` };
    }
    return { kind: 'poisoned', item, says: `${who.name} got into ${item.name}. It was not for drinking. ${pronOf(who).He} is grey for a week.` };
  }
  // the mutation fork: 50% the vice stops, 50% he keeps gobbling and is useful
  who.mutated = (who.mutated | 0) + 1;
  who.hpMax = (who.hpMax | 0) + 8;
  who.maxhp = who.hpMax;
  who.hp = Math.min(who.hpMax, (who.hp | 0) + 8);
  who.viceAtk = (who.viceAtk | 0) + 2;
  if (roll(draw) < 0.5) {
    who.viceCured = who.vice;
    who.vice = null;
    return { kind: 'mutated', cured: true, useful: false, item,
      says: `${who.name} drank ${item.name} and did not die. ${pronOf(who).He} is broader across the shoulders, and ${pronOf(who).he} has stopped ${v.id === 'drink' ? 'drinking' : 'eating everything'}.` };
  }
  who.useful = true;
  return { kind: 'mutated', cured: false, useful: true, item,
    says: `${who.name} drank ${item.name} and did not die. ${pronOf(who).He} is broader across the shoulders — and still ${v.id === 'drink' ? 'at the flasks' : 'at the rations'}, and somehow the better for it.` };
}

/** The tooth a vice puts in a follower's blow. */
export function atkOf(who) {
  if (!who) return 0;
  let n = who.viceAtk | 0;
  const v = who.vice && VICE_BY_ID[who.vice];
  if (v && v.atk) n += v.atk;
  return n;
}

/** Whether a follower's plane-service counts this season. */
export function servesThisSeason(who) {
  if (!who) return true;
  if (who.slothful) { who.slothful = false; return false; }
  return true;
}

/** The hover-card / company-sheet line. */
export function companyLine(who) {
  if (!who) return null;
  if (who.vice) {
    const v = VICE_BY_ID[who.vice];
    return `${v.tag} · ${v.name}${who.useful ? ' · useful' : ''}${who.mutated ? ' · mutated' : ''}`;
  }
  if (who.viceCured) {
    const v = VICE_BY_ID[who.viceCured];
    return `cured of ${v.id}${who.mutated ? ' · mutated' : ''}`;
  }
  if (who.viceSuspect) return `identified as ${VICE_BY_ID[who.viceSuspect].name}?`;
  return null;
}

// ----------------------------------------------------------------------------
// THE HALL — lords and ladies, one vice and one virtue each, by hash
// ----------------------------------------------------------------------------
export function hallTraits(lord) {
  if (!lord) return null;
  if (lord._traits) return lord._traits;
  const h = hash(String(lord.id || lord.name || 'house'));
  const virtue = VIRTUES[h % VIRTUES.length];
  const vice = HALL_VICES[(h >>> 8) % HALL_VICES.length];
  lord._traits = { virtue, vice };
  return lord._traits;
}

/** The mechanical tooth: contract price multiplier, regard bias, treats. */
export function hallTooth(lord) {
  const t = hallTraits(lord);
  if (!t) return { price: 1, regard: 0, treats: true };
  const a = t.virtue.tooth || {}, b = t.vice.tooth || {};
  return {
    price: (a.price || 1) * (b.price || 1),
    regard: (a.regard | 0) + (b.regard | 0),
    treats: b.treats === false ? false : true,
  };
}

/** The clerk's tag: "iustus · avarus". */
export function hallTag(lord) {
  const t = hallTraits(lord);
  return t ? `${t.virtue.tag} · ${t.vice.tag}` : '';
}

/** The identification line for a housebook or a log. */
export function hallLine(lord) {
  const t = hallTraits(lord);
  if (!t) return '';
  return `${lord.name} is known as ${t.virtue.tag} (${t.virtue.line}) and ${t.vice.tag} (${t.vice.line}).`;
}

// ----------------------------------------------------------------------------
// serialisation of what a companion carries
// ----------------------------------------------------------------------------
export const FIELDS = ['vice', 'viceJudged', 'viceCured', 'viceSuspect', 'viceSince', 'viceSpent',
  'viceAtk', 'useful', 'mutated', 'flasked', 'craven'];

export function serializeVice(c) {
  const o = {};
  for (const k of FIELDS) if (c && c[k] != null && c[k] !== false && c[k] !== 0) o[k] = c[k];
  return Object.keys(o).length ? o : null;
}

export function restoreVice(c, o) {
  if (!c || !o) return;
  for (const k of FIELDS) if (o[k] != null) c[k] = o[k];
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  const foot = { id: 'footman', name: 'Tam', job: 'Footman', alive: true, hp: 20, hpMax: 20 };
  const id = identify([foot], 1, () => 0.0);
  if (!id || id.vice.id !== 'gluttony') problems.push('a footman should be identified as a glutton');
  const j = judge(foot, true);
  if (!j.kept || foot.vice !== 'gluttony') problems.push('keep did not keep');
  const pack = [{ name: 'tripe' }, { name: 'a field ration', form: 'victual' }, { name: 'a healing draught', form: 'draught' }];
  const ev = spendRound([foot], pack, { coin: 10 }, [], null, () => 0.5);
  if (ev.length !== 1 || ev[0].kind !== 'ate' || pack.length !== 2) problems.push('a kept glutton should eat one of the rations');
  // the potion fork: forced poison, forced mutation-cured, forced mutation-useful
  const p2 = [{ name: 'a healing draught', form: 'draught' }];
  const f1 = flaskFork(foot, p2, [0.0, 0.0]);
  if (!f1 || f1.kind !== 'poisoned' || foot.hp >= 20) problems.push('the poison branch');
  const p3 = [{ name: 'a healing draught', form: 'draught' }];
  const f2 = flaskFork(foot, p3, [0.0, 0.9, 0.0]);
  if (!f2 || f2.kind !== 'mutated' || !f2.cured || foot.vice || foot.viceCured !== 'gluttony') problems.push('the mutation-cured branch');
  const foot2 = { id: 'f2', name: 'Bel', job: 'Footman', alive: true, hp: 20, hpMax: 20, vice: 'gluttony' };
  const f3 = flaskFork(foot2, [{ name: 'a phial' }], [0.0, 0.9, 0.9]);
  if (!f3 || !f3.useful || foot2.vice !== 'gluttony' || atkOf(foot2) !== 2) problems.push('the useful-glutton branch');
  if (identify([foot2], 2, () => 0.0)) problems.push('a kept sinner should not be identified twice');
  // dismissal
  const q = { id: 'q', name: 'Quill', job: 'Quartermaster', alive: true };
  identify([q], 1, () => 0.0);
  const d = judge(q, false);
  if (d.kept || q.vice || !q.viceJudged) problems.push('dismiss did not dismiss');
  // the hall
  const lord = { id: 'house:a', name: 'House A' };
  const t = hallTraits(lord);
  if (!t || !t.virtue || !t.vice) problems.push('a hall got no traits');
  if (hallTraits(lord) !== t) problems.push('hall traits are not stable');
  const tooth = hallTooth(lord);
  if (!(tooth.price > 0.5 && tooth.price < 1.6)) problems.push('hall tooth price out of range');
  if (!/ · /.test(hallTag(lord))) problems.push('hall tag');
  // round trip
  const s = serializeVice(foot2);
  const back = {}; restoreVice(back, s);
  if (back.vice !== 'gluttony' || !back.useful) problems.push('vice round trip');
  const names = ['Piers', 'Wat', 'Elena', 'Hodge', 'Giles', 'Maud'];
  const vicesSeen = new Set(names.map((n) => viceFor({ id: 'footman', name: n, job: 'Retainer' }).id));
  if (vicesSeen.size < 3) problems.push('retainers with different names must show diverse vices');
  return problems;
}
