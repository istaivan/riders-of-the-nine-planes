// ============================================================================
// THE TRADE — changing mounts is the biggest decision in the game, and until
// v2.31 it happened in one keypress with no confirmation at all.
//
// The report was exact: "it feels too instantaneous although the conversation
// log records it... as a central game plot point it's too smoothly
// instantaneous."
//
// That is a UI complaint on the surface and a DESIGN complaint underneath. The
// Bond (see ROADMAP.md, ⚕ THE BOND) makes rider and beast one life-force: your
// maximum vitality IS your mount's constitution. Trading mounts is therefore
// the single most consequential act available, and it was costing less
// deliberation than drinking from a spring — which at least asks y/n.
//
// So: a comparison, then a confirmation.
//
// WHAT THIS FILE HOLDS
//   quoteTrade()      the full price INCLUDING the wounded-beast surcharge
//   compareMounts()   the rows, each judged better / worse / not-judged
//   grumbleFor()      what the trainer says about your animal's condition
//   callingAt()       v6.94 — rarely, this mount is Meant for a follower

//
// THE JUDGEMENT RULE, which is the only subtle thing here: **not every
// difference is an improvement, and the pane must not pretend otherwise.**
// Life-force, momentum ceiling and spell power are strictly comparable, so
// they take green and red. Arcanum is NOT — rime is not "better" than ember,
// it is opposed to different things — and gait is a playstyle, not a rating. A
// pane that painted those green would be lying with colour, which is worse
// than not colouring them at all.
// ============================================================================

import { mayMount, shortName } from './elevation.js';

/** Rows the pane refuses to judge, because they are kind rather than quality. */
const UNJUDGED = new Set(['arcanum', 'gait', 'home']);

const GAIT_NOTE = {
  even: 'steady — a point of speed every stride',
  surge: 'slow off the mark, then devastating',
  burst: 'quick to gallop, low ceiling',
  grind: 'never loses more than a point in a turn',
};

// ---------------------------------------------------------------------------
// THE SURCHARGE
//
// "if the existing mount is badly wounded at a trader maybe he charges to heal
// the mount back up for his own use as a surcharge more expensive than just
// the swap price of the mount."
//
// The reasoning is the trainer's, and it is sound: he is taking your animal
// into HIS stable. A blown, cut-about beast is not worth what a sound one is,
// and he is not absorbing that. So the wound is billed to you.
//
// It scales with how badly you have used her, and it is deliberately steep —
// arriving at a trainer on a half-dead mount should hurt, because riding one
// into the ground and swapping out of the consequences is exactly the move
// this surcharge exists to price.
// ---------------------------------------------------------------------------

/** 0 (sound) .. 1 (all but dead). */
export function hurtOf(g) {
  if (!g || !g.player) return 0;
  const max = Math.max(1, g.player.hpMax | 0);
  const cur = Math.max(0, g.player.hp | 0);
  return Math.min(1, Math.max(0, 1 - cur / max));
}

/**
 * Price the whole transaction.
 *
 * `swap` is the mount's own keep. `surcharge` is the healing the trainer will
 * do on the beast you are leaving behind. He does not do it for free and he
 * does not do it for your benefit.
 */
export function quoteTrade(g, offer) {
  const swap = Math.max(0, offer && offer.cost | 0);
  const hurt = hurtOf(g);
  // Below a tenth of a wound he waves it off — nobody bills for a scratch, and
  // a surcharge that fires on every single trade stops being a signal.
  const billable = hurt < 0.1 ? 0 : hurt;
  const surcharge = Math.round(billable * (8 + swap * 0.9));
  return {
    swap,
    hurt,
    surcharge,
    total: swap + surcharge,
    band: hurt < 0.1 ? 'sound' : hurt < 0.35 ? 'marked' : hurt < 0.65 ? 'used' : 'ruined',
  };
}

// ---------------------------------------------------------------------------
// THE GRUMBLING
//
// "with him or her grumbling about it in ways that have some variation each
// time."
//
// TWO RULES held throughout:
//
//   1. HE GRUMBLES ABOUT THE ANIMAL, NOT ABOUT YOU. A trainer who insults the
//      rider is a quest-giver being rude. A trainer who looks past you at the
//      horse's hocks and winces is a horseman, and that is a far better
//      character for one line of text.
//   2. IT VARIES WITH THE DAMAGE. The same grumble at a scratch and at a
//      near-death is the game not looking at its own state.
// ---------------------------------------------------------------------------

const GRUMBLES = {
  marked: [
    'Hm. She has been knocked about a little. That is a few days of poultice.',
    'Nothing that will not mend. It is still my straw she mends on.',
    'A cut here, a cut there. I will have to look at that shoulder.',
    'She is sound enough. Sound ENOUGH. I have had better through that gate.',
    'Some of that will scar. Buyers notice scars.',
  ],
  used: [
    'Look at the state of her hocks.',
    'You have ridden the good out of this one. That comes back slowly or not at all.',
    'She is blown. Properly blown. That is a fortnight of my feed before she works.',
    'Wind gone, legs filled. I know exactly what this cost her and so do you.',
    'That is a lot of horse to put back together, cavalier.',
    'She has been galloped on hard ground. You can hear it.',
  ],
  ruined: [
    'What have you DONE to this animal.',
    'She should not be standing. That is not a compliment to you, it is one to her.',
    'I will take her. I will not pretend I am pleased. Look at her.',
    'This is not a trade, it is a rescue, and rescues are billed.',
    'Another mile and I would be paying the knacker, not you.',
    'She carried you to my door on nothing at all. Remember that, wherever you are going next.',
  ],
};

/**
 * Pick a grumble. Varies by band and by a seed so the same trainer does not
 * say the same thing twice in a session.
 */
export function grumbleFor(band, seed) {
  const pool = GRUMBLES[band];
  if (!pool || !pool.length) return null;
  const s = (seed >>> 0) || 1;
  // Small deterministic mix — the same shared 32-bit mixer idea used across
  // the grafts, cut down to what one index needs.
  let h = s ^ 2246822519;
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h ^= h >>> 13;
  return pool[(h >>> 0) % pool.length];
}

// ---------------------------------------------------------------------------
// THE CALLING — v6.94.
//
// The first time a humanoid takes a seat is the day they become a cavalier.
// Trainers know this. Once in a while, looking past the rider at the people
// who came with them, an ostler sees it on one of them and will not put the
// beast under the cavalier. He says so. Rarely — a calling that fired at
// every rail would not be a calling.
//
// He still judges the ANIMAL. "Meant for you" is about whose hands she wants,
// not about the follower's manners.
// ---------------------------------------------------------------------------

/** In a hundred rails, with someone eligible standing there. */
export const MEANT_RATE = 8;

export const MEANT_LINES = [
  'This mount is Meant for you.',
  'I have been keeping her for a calling. It is this one.',
  'The first seat is not chosen. It is seen.',
  'Look at her. Then look at him. I will not put her under the cavalier.',
  'Every rider has a day. This is his.',
];

function mix32(s) {
  let h = (s >>> 0) || 1;
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return (h ^ (h >>> 16)) >>> 0;
}

function mixStr(h, s) {
  const t = String(s || '');
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0;
  return h;
}

/**
 * Rarely, this offer is a calling for someone in the riding who has never
 * sat a horse. Pure. Same seed, same party, same answer.
 */
export function callingAt(party, offer, seed) {
  const eligible = [];
  for (const c of party || []) {
    if (!c || !c.alive) continue;
    if (c.mount) continue;
    if (!mayMount(c).ok) continue;
    eligible.push(c);
  }
  if (!eligible.length) return null;
  let h = mix32(seed | 0);
  h = mixStr(h, (offer && (offer.id || offer.name)) || '');
  if ((h % 100) >= MEANT_RATE) return null;
  const who = eligible[h % eligible.length];
  const line = MEANT_LINES[(h >>> 8) % MEANT_LINES.length];
  return { who, line, name: shortName(who) || who.name };
}

// ---------------------------------------------------------------------------
// THE COMPARISON
// ---------------------------------------------------------------------------

/**
 * Build the rows for the pane.
 *
 * `judge` is one of 'better' | 'worse' | 'same' | null, where null means THIS
 * ROW IS NOT A CONTEST — see the judgement rule at the top of this file.
 *
 * Rows come back in deliberate order: life-force first because the Bond makes
 * it the loudest fact on the screen, then the two other measurable things,
 * then the unjudged character of the animal, then the tack warning.
 */
export function compareMounts(g, cur, next) {
  const rows = [];
  const lvl = Math.max(1, g && g.level | 0 || 1);

  const push = (key, label, a, b, opts) => {
    opts = opts || {};
    let judge = null;
    if (!UNJUDGED.has(key) && typeof a === 'number' && typeof b === 'number') {
      judge = b > a ? 'better' : b < a ? 'worse' : 'same';
    }
    rows.push({
      key, label,
      cur: opts.curText != null ? opts.curText : a,
      next: opts.nextText != null ? opts.nextText : b,
      delta: (typeof a === 'number' && typeof b === 'number') ? b - a : null,
      judge,
      loud: !!opts.loud,
      note: opts.note || null,
    });
  };

  // 1. LIFE-FORCE. The Bond: the beast's constitution is the ceiling on the
  //    pair's vitality, so this row is not a stat, it is how long you both
  //    live. It is drawn loud for that reason.
  const curLife = (cur.hp | 0) + (lvl - 1) * 6;
  const nextLife = (next.hp | 0) + (lvl - 1) * 6;
  push('life', 'LIFE-FORCE', curLife, nextLife, {
    loud: true,
    note: 'you and the beast share one pool',
  });

  push('mom', 'momentum ceiling', cur.momMax | 0, next.momMax | 0, {
    note: 'how fast you may ever be going',
  });
  push('pow', 'spell power', (cur.spellPow | 0) + (lvl - 1), (next.spellPow | 0) + (lvl - 1));

  // 2. NOT A CONTEST. Kind, not quality.
  push('arcanum', 'arcanum', null, null, {
    curText: cur.arcana || '—', nextText: next.arcana || '—',
    note: 'neither is better — they are opposed to different things',
  });
  push('gait', 'gait', null, null, {
    curText: cur.gait || '—', nextText: next.gait || '—',
    note: GAIT_NOTE[next.gait] || null,
  });

  return rows;
}

/**
 * The tack warning.
 *
 * A real and previously SILENT consequence: barding is kept per-mount id, so
 * riding away on a new beast leaves every fitted piece behind on the old one.
 * The game has never once said so. That is precisely the sort of thing the
 * "too instantaneous" report was about — the trade was not just fast, it was
 * hiding a cost.
 */
/**
 * WHAT HAPPENS TO THE TACK, told before the trade rather than after.
 *
 * v5.52 — AND IT NO LONGER GOES OUT ON THE HORSE. This function used to say
 * "four fitted pieces stay with her", which was honest disclosure of a rule
 * that was simply harsh: the Nine Points are a project a player assembles over
 * whole planes, and losing the lot for changing mounts made a trade a
 * punishment for having done the work. A saddle is not part of a horse.
 *
 * What it must still say is the EXCEPTION, because there is one and it is not
 * new: sworn and cursed tack comes off at a Guild Seat and nowhere else. That
 * rule predates this change by many versions and a trade does not suspend it,
 * so the pane names the pieces that will ride out of the yard on her — before
 * the player says yes, which is the whole point of this pane existing.
 */
export function tackWarning(g, next) {
  if (!g || typeof g.currentBarding !== 'function') return null;
  const worn = (g.currentBarding() || {}).worn || {};
  const fitted = Object.keys(worn).filter((k) => worn[k]);
  const n = fitted.length;
  if (!n) return null;
  const atSeat = typeof g.atSeatNow === 'function' ? g.atSeatNow() : false;
  const stuck = atSeat ? []
    : fitted.filter((k) => worn[k] && (worn[k].sworn || worn[k].cursed))
      .map((k) => worn[k].name || 'a fitted piece');
  const coming = n - stuck.length;
  const nextWorn = ((g.bardingByMount || {})[next.id] || {}).worn || {};
  const already = Object.keys(nextWorn).filter((k) => nextWorn[k]).length;

  let line;
  if (!coming) {
    line = `${stuck.join(', ')} cannot come off here — ${n === 1 ? 'it rides' : 'they ride'} `
      + 'out on her. Settle that at a Guild Seat.';
  } else {
    line = `${coming} fitted piece${coming === 1 ? '' : 's'} come${coming === 1 ? 's' : ''} `
      + `off and back to you. The ${next.name} `
      + (already ? `has ${already} of its own.` : 'goes out bare.');
    if (stuck.length) {
      line += `  (${stuck.join(', ')} will not — sworn tack comes off at a Seat.)`;
    }
  }
  return { leaving: coming, recovered: coming, stuck, already, line };
}

// ---------------------------------------------------------------------------
// SELF-CHECKS
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];

  // A sound mount must never be surcharged, or the "he waves off a scratch"
  // rule is not actually implemented.
  const sound = { player: { hp: 40, hpMax: 40 }, level: 1 };
  if (quoteTrade(sound, { cost: 20 }).surcharge !== 0) {
    problems.push('a sound mount is being surcharged');
  }

  // A ruined mount MUST cost more than the swap, which is the whole point of
  // the mechanic as it was asked for: "more expensive than just the swap
  // price of the mount".
  const ruined = { player: { hp: 2, hpMax: 40 }, level: 1 };
  const q = quoteTrade(ruined, { cost: 20 });
  if (!(q.total > 20)) problems.push('a ruined mount costs no more than a sound one');
  if (q.band !== 'ruined') problems.push('band misreported for a near-dead mount');

  // Monotonic: worse condition must never be cheaper.
  let last = -1;
  for (let hp = 40; hp >= 1; hp -= 3) {
    const t = quoteTrade({ player: { hp, hpMax: 40 }, level: 1 }, { cost: 20 }).total;
    if (t < last) { problems.push('surcharge is not monotonic in damage'); break; }
    last = t;
  }

  // Every band must have grumbles, and they must actually vary.
  for (const band of ['marked', 'used', 'ruined']) {
    const seen = new Set();
    for (let i = 0; i < 60; i++) seen.add(grumbleFor(band, i * 7919 + 3));
    if (seen.size < 3) problems.push(`${band} grumbles barely vary (${seen.size})`);
    if (seen.has(null) || seen.has(undefined)) problems.push(`${band} has an empty grumble`);
  }
  if (grumbleFor('sound', 1) !== null) problems.push('a sound mount draws a grumble');

  // THE JUDGEMENT RULE, asserted rather than trusted: arcanum and gait must
  // come back unjudged even when everything else is comparable.
  const a = { hp: 30, momMax: 5, spellPow: 2, arcana: 'ember', gait: 'even', name: 'A' };
  const b = { hp: 44, momMax: 4, spellPow: 3, arcana: 'rime', gait: 'grind', name: 'B', id: 'b' };
  const rows = compareMounts({ level: 3 }, a, b);
  for (const r of rows) {
    if (UNJUDGED.has(r.key) && r.judge !== null) {
      problems.push(`${r.key} is being judged and must not be`);
    }
    if (!UNJUDGED.has(r.key) && r.judge === null) {
      problems.push(`${r.key} should be judged and is not`);
    }
  }
  const life = rows.find((r) => r.key === 'life');
  if (!life || !life.loud) problems.push('life-force is not the loud row');
  if (!life || life.delta !== 14) problems.push('life-force delta is wrong');
  const mom = rows.find((r) => r.key === 'mom');
  if (!mom || mom.judge !== 'worse') problems.push('a lower momentum ceiling is not marked worse');

  // Level must lift BOTH sides equally — a comparison that grew with level on
  // one side only would silently favour whichever mount you already had.
  const r1 = compareMounts({ level: 1 }, a, b).find((r) => r.key === 'life');
  const r9 = compareMounts({ level: 9 }, a, b).find((r) => r.key === 'life');
  if (r1.delta !== r9.delta) problems.push('level skews the life-force comparison');

  // v6.94 — A CALLING IS RARE, FIXED, AND ONLY FOR A FIRST SEAT.
  {
    const lad = { id: 'lad', name: 'Lad', job: 'Retainer', alive: true, blooded: 4 };
    if (callingAt([], { id: 'courser' }, 1)) problems.push('an empty riding drew a calling');
    if (callingAt([{ ...lad, mount: { id: 'cob' } }], { id: 'courser' }, 1)) {
      problems.push('a man already horsed drew a calling');
    }
    if (callingAt([{ id: 'g', name: 'Green', alive: true, blooded: 0 }], { id: 'courser' }, 1)) {
      problems.push('an unblooded runner drew a calling');
    }
    let hits = 0;
    let who = null;
    let line = null;
    for (let s = 0; s < 400; s++) {
      const c = callingAt([lad], { id: 'courser' }, s);
      if (c) { hits += 1; who = c.who; line = c.line; }
    }
    if (hits < 8 || hits > 80) problems.push(`a calling was not rare: ${hits}/400`);
    if (who !== lad) problems.push('the calling named the wrong man');
    if (!line || MEANT_LINES.indexOf(line) < 0) problems.push('the calling said nothing in the ostler\'s mouth');
    const a = callingAt([lad], { id: 'courser' }, 42);
    const b = callingAt([lad], { id: 'courser' }, 42);
    if (JSON.stringify(a) !== JSON.stringify(b)) problems.push('a calling re-rolled on a second look');
  }

  return problems;
}
