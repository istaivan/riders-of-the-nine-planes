// ============================================================================
// THE AUDIENCE — where memory, rumour and standing all arrive at once.
//
// v3.46, and it is the roadmap's oldest unbuilt item: *"DIALOGUE — nobody can
// hold a conversation. One line and a y/n prompt is all there is, while
// `csharp/Audience.cs` and `Reply.cs` sit tested and uncalled. Build this
// first."* That was written at v2.20. Twenty-six versions later, this is it.
//
// ── WHY IT IS THE EARLY GREAT GAME ────────────────────────────────────────
// The design contract for the opening phase is that the cavalier can SEE the
// politics and cannot yet DO anything about them. That only works if seeing is
// interesting — and until now "seeing" was a single sentence and a y/n. A
// rider with no land, no company and no writ has exactly one instrument, and
// it is their mouth. This is that instrument.
//
// ── THE RULE THE WHOLE FILE ENFORCES ──────────────────────────────────────
//
//     A WITNESS BEATS A RUMOUR. EVERYTHING ELSE IS NEGOTIABLE.
//
// A lord who was there believes what they saw, whatever the heralds say. A lord
// who was NOT believes whatever reached them — and that is the opening the
// player has, because a rumour can be argued with and a memory cannot.
//
// ── THE TWIN ──────────────────────────────────────────────────────────────
// The rules are worked out and self-checked in `csharp/Audience.cs` and
// `csharp/Reply.cs` (LINQ joins over three disagreeing sources, a switch over
// a tuple for reception, records carrying their own provenance). This is the
// JS caller and byte-for-byte twin of those rules, in the house pattern: the
// other language holds the design, JS answers at runtime. The self-check below
// ports the C# checks by name so the two cannot drift.
//
// Three sources, and every line knows which one it came from, because a game
// that will not explain its own reactions teaches the player nothing.
// ============================================================================

export const SOURCE = {
  memory: 'memory',     // they were there
  rumour: 'rumour',     // they heard it from someone
  standing: 'standing', // your name precedes you
  blood: 'blood',       // what you are — KIN_ARCANA walking into the room
  nothing: 'nothing',
};

export const PROVENANCE = {
  memory: 'they were there',
  rumour: 'they heard it from someone',
  standing: 'your name precedes you',
  blood: 'what you are',
  nothing: 'nothing in particular',
};

export const RECEPTION = {
  cold: 'cold',
  correct: 'correct',
  warm: 'warm',
  wary: 'wary',
  hostile: 'hostile',
};

const RECEPTION_LINE = {
  hostile: 'The room goes quiet in the way that is not politeness.',
  cold: 'You are received. That is the whole of it.',
  wary: 'You are received, and watched.',
  correct: 'You are received correctly, which is neither a welcome nor a slight.',
  warm: 'You are received well, and the room notices that you are.',
};

export const ANSWER = {
  yield: 'yield',
  refuse: 'refuse',
  deflect: 'deflect',
  invoke: 'invoke',
  offer: 'offer',
  withdraw: 'withdraw',
  // v3.78 - the deals. Available to any lord who can actually decide, which
  // in practice means any lord at all: the difference the road makes is not
  // WHICH deals are on the table but how likely they are to be taken.
  pact: 'pact',
  tribute: 'tribute',
  service: 'service',
  demandLand: 'demandLand',
};

/** The four that are DEALS rather than answers to a demand. */
export const DEALS = new Set([ANSWER.pact, ANSWER.tribute, ANSWER.service,
                              ANSWER.demandLand]);

/**
 * HOW MUCH BETTER A DEAL GOES WHEN IT IS STRUCK ON THE ROAD.
 *
 * A lord in their hall has a chancellor at their elbow whose whole job is to
 * say "not on those terms" — and, more to the point, a hall full of people
 * watching them be seen to defer. Out riding there is nobody to consult and
 * nobody to perform for, and a decision made in the saddle is made by the
 * person who will have to live with it.
 *
 * Returns a multiplier on the standing a deal earns. Deliberately generous
 * enough to be worth crossing a plane for, and not so generous that a player
 * should never bother walking into a hall.
 */
export function roadBonus(a) {
  return (a && a.who && a.who.roaming) ? 1.5 : 1;
}

// ---------------------------------------------------------------------------
// 1. WHAT THEY THEMSELVES REMEMBER
// ---------------------------------------------------------------------------

/**
 * A folk's own traces, strongest grievance first.
 *
 * The game does not keep a formal roll per person, so this reads the fields
 * `folk.js` and `regard.js` already maintain. A memory is something that
 * happened BETWEEN you and them; anything else is hearsay and belongs below.
 */
export function tracesOf(who) {
  const out = [];
  if (!who) return out;
  const grudge = who.grudge | 0;
  const impressed = who.impressed | 0;
  const served = who.served | 0;
  if (grudge >= 3) {
    out.push({ kind: 'grudge', weight: -9 - grudge, age: grudge,
               note: who.grudgeNote || 'it was not a small thing' });
  } else if (grudge > 0) {
    out.push({ kind: 'grudge', weight: -4, age: 1,
               note: who.grudgeNote || 'a thing left standing' });
  }
  if (who.owed) {
    out.push({ kind: 'favour', weight: 6, age: 1, note: who.owed });
  }
  if (impressed >= 5) {
    out.push({ kind: 'deed', weight: impressed, age: 0,
               note: who.impressedNote || 'they saw it themselves' });
  }
  if (served > 0) {
    out.push({ kind: 'bond', weight: 5 + served, age: 0, note: 'wages, and time' });
  }
  if (!out.length && who.met) {
    out.push({ kind: 'goodwill', weight: impressed, age: 0, note: '' });
  }
  return out.sort((a, b) => a.weight - b.weight);
}

function remembered(t) {
  switch (t.kind) {
    case 'grudge':
      return t.age > 2
        ? `"I have not forgotten. Nor has anyone here." (${t.note})`
        : `"We have unfinished business." (${t.note})`;
    case 'bond':   return `"There is the small matter of what was sworn." (${t.note})`;
    case 'favour': return `"You will recall who you have to thank." (${t.note})`;
    case 'deed':   return `"Your name is on the roll. That is not nothing." (${t.note})`;
    case 'goodwill':
      return t.weight > 0
        ? '"You are welcome here, and you know it."'
        : '"You have been here before."';
    default:       return '"You have been here before."';
  }
}

function fromStanding(name, standing) {
  if (standing > 60) return `${name} has heard the name and rises. That is rarer than it sounds.`;
  if (standing > 20) return `${name} knows the name, and is content to be seen knowing it.`;
  if (standing > -10) return `${name} does not know you, and is not troubled by that.`;
  return `${name} knows exactly who you are, and had hoped not to.`;
}

/**
 * Does this dispatch concern something they witnessed themselves?
 *
 * The tell of a game that has not joined its sources is a lord repeating a
 * rumour about an event they personally attended. This is the guard.
 */
function isAbout(kind, witnessed) {
  if (kind === 'scandal') return witnessed.has('grudge');
  if (kind === 'record') return witnessed.has('deed');
  if (kind === 'holding') return witnessed.has('favour');
  return false;
}

// ---------------------------------------------------------------------------
// 2. RECEPTION — the tuple table, ported exactly
// ---------------------------------------------------------------------------

export function receive(regard, standing, misapprehension) {
  const s = standing | 0;
  const m = misapprehension | 0;
  if (regard == null) {
    if (s < -20) return RECEPTION.cold;
    if (s > 50) return RECEPTION.warm;
    return RECEPTION.correct;
  }
  const r = regard | 0;
  // A real grievance overrides any amount of fame.
  if (r <= -20) return RECEPTION.hostile;
  if (r < 0) return RECEPTION.wary;
  // Goodwill, but they have heard some strange things.
  if (r > 10 && m > 12) return RECEPTION.wary;
  if (r > 10) return RECEPTION.warm;
  return RECEPTION.correct;
}

// ---------------------------------------------------------------------------
// 3. HOLD THE AUDIENCE
// ---------------------------------------------------------------------------

/**
 * @param {object} who        the folk or lord being addressed
 * @param {object} ctx        { standing, dispatches, regard, carrying }
 *   standing    — the rider's renown
 *   dispatches  — [{ kind, magnitude, tell, what }] what has REACHED them
 *   regard      — their personal regard, or null if they have never met you
 *   carrying    — the best thing you are visibly carrying, or null
 */
export function holdAudience(who, ctx = {}) {
  const lines = [];
  const name = (who && who.name) || 'the hall';
  const traces = tracesOf(who);

  // 1. WHAT THEY REMEMBER. A witness beats a rumour, so this goes first and
  //    nothing below may contradict it.
  for (const t of traces.slice(0, 3)) {
    lines.push({ text: remembered(t), from: SOURCE.memory, weight: t.weight });
  }

  // 2. WHAT THEY HAVE HEARD — but only about things they did not witness.
  const witnessed = new Set(traces.map((t) => t.kind));
  const heard = (ctx.dispatches || [])
    .filter((d) => d && !isAbout(d.kind, witnessed))
    .sort((a, b) => Math.abs(b.magnitude | 0) - Math.abs(a.magnitude | 0))
    .slice(0, 2);
  for (const d of heard) {
    lines.push({ text: d.tell, from: SOURCE.rumour, weight: (d.magnitude | 0) / 2 });
  }

  // 3. And if they have nothing at all, they go on your standing.
  const standing = ctx.standing | 0;
  if (!lines.length) {
    lines.push({ text: fromStanding(name, standing), from: SOURCE.standing,
                 weight: Math.round(standing / 10) });
  }

  const regard = ctx.regard === undefined ? null : ctx.regard;
  // MISAPPREHENSION IS DISTORTION, NOT VOLUME.
  //
  // The first port summed the MAGNITUDES here, and the self-check caught it
  // immediately: a warm friend who had merely heard a lot about you came out
  // `wary` and then coveted your gear. Wrong quantity. Magnitude is how big
  // the news is; misapprehension is how far it has drifted from what actually
  // happened, which is what unsettles somebody who likes you. A dispatch that
  // does not say how distorted it is has not drifted at all.
  const misapprehension = (ctx.dispatches || [])
    .reduce((n, d) => n + Math.abs((d && d.distortion) | 0), 0);
  const reception = receive(regard, standing, misapprehension);

  // THE COVETOUS MOMENT. A lord who has heard you carry something good, and
  // who is not warm toward you, will ask for it.
  const holding = (ctx.dispatches || []).find((d) => d && d.kind === 'holding');
  const coveted = !!(holding && (holding.magnitude | 0) >= 10
    && (reception === RECEPTION.cold || reception === RECEPTION.wary
        || reception === RECEPTION.correct));

  if (ctx.kindLine) {
    lines.push({ text: ctx.kindLine, from: SOURCE.blood, weight: 0 });
  }

  return {
    who,
    name,
    reception,
    lines,
    coveted,
    demand: coveted ? (holding.what || ctx.carrying || 'the thing you carry') : null,
    mood: lines.reduce((n, l) => n + (l.weight | 0), 0),
    openingLine: RECEPTION_LINE[reception],
  };
}

// ---------------------------------------------------------------------------
// 4. WHAT MAY BE SAID
// ---------------------------------------------------------------------------

function allOptions(a) {
  const what = a.demand || 'the thing';
  return [
    { answer: ANSWER.yield, label: `Hand over ${what}.`, result: {
      here: 6, abroad: -4, losesItem: true, grudge: false, ends: true,
      says: '"It is yours." The room approves, and remembers.' } },
    { answer: ANSWER.refuse, label: `Refuse. ${what} is yours.`, result: {
      here: -12, abroad: 7, losesItem: false, grudge: true, ends: true,
      says: '"No." Nobody in the room has heard that here before.' } },
    { answer: ANSWER.deflect, label: 'Admire the hall at length.', result: {
      here: -2, abroad: 0, losesItem: false, grudge: false, ends: false,
      says: 'You talk about the roof beams. So does everyone else, eventually.' } },
    // INVOKING IS NOT FREE. A reply strictly better than every other is not a
    // choice, it is the answer, and the other five become decoration. Standing
    // on the record works, and marks you as somebody who has needed to.
    { answer: ANSWER.invoke, label: 'Cite what is on the roll.', result: {
      here: 4, abroad: -3, losesItem: false, grudge: false, ends: true,
      says: 'You cite the roll. It works, and it is noted that you needed it to.' } },
    // OFFERING IS NOT FREE EITHER, for the same reason invoking is not: the
    // self-check refuses any reply that is strictly better than the rest.
    // The cost that fits the fiction is the one a haggler always pays - word
    // gets round that you are a man who can be negotiated with, and the next
    // hall opens higher.
    { answer: ANSWER.offer, label: 'Propose something else.', result: {
      here: 2, abroad: -2, losesItem: false, grudge: false, ends: true,
      says: 'You propose an alternative. It is considered, and it is remembered '
          + 'that you proposed one.' } },
    // v3.78 - THE DEALS. A lord met ON THE ROAD gets the SAME diplomacy as one
    // met in their hall, because the alternative is that meeting them out
    // riding is worth less than not meeting them at all - and that is exactly
    // backwards. Finding a head of house on their own march should be the
    // BETTER opportunity.
    //
    // AND IT IS, because THE CHANCELLOR IS NOT WITH THEM. A lord in their hall
    // is a lord with a man at their elbow whose entire job is to say "not on
    // those terms". Out on the road there is nobody to consult, nobody to be
    // seen deferring to, and a decision made in the saddle is made by the
    // person who has to live with it. See `roadBonus` below: every deal below
    // is likelier to be taken when it is offered on the road.
    { answer: ANSWER.pact, label: 'Propose a pact: neither of us moves on the other.', result: {
      here: 5, abroad: -2, losesItem: false, grudge: false, ends: true,
      pact: true,
      says: 'A pact, sworn on nothing but the fact that you are both standing here.' } },
    { answer: ANSWER.tribute, label: 'Offer tribute — essence, coin, or a named weapon.', result: {
      here: 9, abroad: -5, losesItem: false, grudge: false, ends: false,
      tribute: true,
      says: 'You name what you will put on the table. The hall does not close over it.' } },
    { answer: ANSWER.service, label: 'Offer to ride for them, once.', result: {
      here: 11, abroad: 2, losesItem: false, grudge: false, ends: true,
      errand: true,
      says: 'One ride, one errand, and a name on a roll that had not carried it.' } },
    { answer: ANSWER.demandLand, label: 'Ask them to speak for a parcel.', result: {
      here: -4, abroad: 3, losesItem: false, grudge: false, ends: true,
      asksParcel: true,
      says: 'You ask for ground. They look at you differently, one way or the other.' } },
    { answer: ANSWER.withdraw, label: 'Take your leave.', result: {
      here: -1, abroad: 0, losesItem: false, grudge: false, ends: true,
      says: 'You take your leave. The conversation closes behind you.' } },
  ];
}

/**
 * What may be said, given the scene. Withdraw is ALWAYS available and never
 * free — no audience in this game may trap you, and none may be walked out of
 * for nothing.
 */
export function repliesFor(a, opts = {}) {
  const hasDeed = !!opts.hasDeed;
  return allOptions(a).filter((o) => {
    // You cannot refuse or yield what was not asked for.
    if ((o.answer === ANSWER.yield || o.answer === ANSWER.refuse) && !a.coveted) return false;
    // Citing the roll needs something on the roll.
    if (o.answer === ANSWER.invoke && !hasDeed) return false;
    // A hostile lord is past being talked around.
    if (o.answer === ANSWER.deflect && a.reception === RECEPTION.hostile) return false;
    // A DEAL needs somebody with the standing to make one, and a hostile
    // house will not treat at all. Everything else is on the table wherever
    // the meeting happens - a lord on the road is still the lord.
    if (DEALS.has(o.answer)) {
      if (!opts.canTreat) return false;
      if (a.reception === RECEPTION.hostile) return false;
      if (o.answer === ANSWER.demandLand && !opts.seated) return false;
    }
    return true;
  });
}

/** Saying something unavailable withdraws, so an audience cannot hang open. */
export function say(a, answer, opts = {}) {
  const list = repliesFor(a, opts);
  const found = list.find((o) => o.answer === answer)
    || allOptions(a).find((o) => o.answer === ANSWER.withdraw);
  const out = { answer: found.answer, label: found.label, ...found.result };
  // The chancellor is not here. See `roadBonus`.
  if (DEALS.has(out.answer)) {
    const b = roadBonus(a);
    if (b !== 1) {
      out.here = Math.round(out.here * b);
      out.onTheRoad = true;
      out.says += ' There is nobody at their elbow to say otherwise.';
    }
  }
  return out;
}

// ============================================================================
// SELF-CHECK — the C# checks, ported by name so the twins cannot drift.
// ============================================================================
export function selfCheck() {
  const problems = [];
  const D = (kind, magnitude, tell, what) => ({ kind, magnitude, tell, what });

  // A WITNESS BEATS A RUMOUR.
  {
    const who = { name: 'a lord', grudge: 4, met: true, grudgeNote: 'the gate' };
    const a = holdAudience(who, {
      standing: 30, regard: -25,
      dispatches: [D('scandal', 20, 'they say you were run off')],
    });
    if (a.lines[0].from !== SOURCE.memory) problems.push('a rumour spoke before a witness');
    if (a.lines.some((l) => l.from === SOURCE.rumour)) {
      problems.push('a lord repeated a rumour about a thing they witnessed');
    }
  }

  // A NON-WITNESS REPEATS THE RUMOUR.
  {
    const a = holdAudience({ name: 'a lord', met: false }, {
      standing: 10, regard: null,
      dispatches: [D('scandal', 20, 'they say you were run off')],
    });
    if (!a.lines.some((l) => l.from === SOURCE.rumour)) {
      problems.push('a lord who witnessed nothing repeated nothing');
    }
  }

  // STANDING ALONE STILL SPEAKS.
  {
    const a = holdAudience({ name: 'a lord' }, { standing: 70, regard: null, dispatches: [] });
    if (!a.lines.length) problems.push('a lord with nothing to go on said nothing at all');
    else if (a.lines[0].from !== SOURCE.standing) problems.push('an empty hall did not fall back on standing');
  }

  // A GRIEVANCE OUTRANKS FAME.
  if (receive(-30, 90, 0) !== RECEPTION.hostile) {
    problems.push('a real grievance was outweighed by fame');
  }
  // A STRANGER IS JUDGED ON REPUTATION ALONE.
  if (receive(null, -40, 0) !== RECEPTION.cold) problems.push('a bad name did not precede the rider');
  if (receive(null, 60, 0) !== RECEPTION.warm) problems.push('a good name did not precede the rider');
  // RUMOUR CAN UNSETTLE A FRIEND — but only DISTORTED rumour, not merely loud
  // rumour. This distinction is the one the first port got wrong.
  if (receive(20, 0, 20) !== RECEPTION.wary) problems.push('strange news did not unsettle a friend');
  if (receive(20, 0, 0) !== RECEPTION.warm) problems.push('undistorted news soured a friend');
  {
    const loud = holdAudience({ name: 'a friend', met: true, impressed: 20 }, {
      standing: 0, regard: 30,
      dispatches: [D('record', 40, 'they say you cleared a plane')],
    });
    if (loud.reception !== RECEPTION.warm) {
      problems.push('a lot of accurate news about you cost you a friend');
    }
    const twisted = holdAudience({ name: 'a friend', met: true, impressed: 20 }, {
      standing: 0, regard: 30,
      dispatches: [Object.assign(D('record', 8, 'they say something odd'), { distortion: 20 })],
    });
    if (twisted.reception !== RECEPTION.wary) {
      problems.push('badly distorted news did not unsettle a friend');
    }
  }

  // THE COVETOUS MOMENT FIRES — and A FRIEND DOES NOT COVET.
  {
    const cold = holdAudience({ name: 'a lord' }, {
      standing: 0, regard: null, dispatches: [D('holding', 14, 'they say you carry something', 'a relic')],
    });
    if (!cold.coveted) problems.push('a cool lord did not covet a thing worth coveting');
    if (cold.demand !== 'a relic') problems.push('the covetous moment lost the name of the thing');
    const warm = holdAudience({ name: 'a friend', met: true, impressed: 20 }, {
      standing: 0, regard: 30, dispatches: [D('holding', 14, 'they say you carry something', 'a relic')],
    });
    if (warm.coveted) problems.push('a friend coveted your gear');
  }

  // WHAT YOU ARE WALKS IN WITH YOU. A Duskborn is named; a human is not.
  {
    const dusk = holdAudience({ name: 'a hall' }, {
      standing: 10, regard: null, dispatches: [],
      kindLine: 'The Order has a list. You are on it, and the hall has a copy.',
    });
    if (!dusk.lines.some((l) => l.from === SOURCE.blood)) {
      problems.push('a Duskborn walked in and the hall said nothing about the blood');
    }
    const plain = holdAudience({ name: 'a hall' }, { standing: 10, regard: null, dispatches: [] });
    if (plain.lines.some((l) => l.from === SOURCE.blood)) {
      problems.push('a human was given a blood line the hall does not have');
    }
    const nothing = holdAudience({ name: 'a lord' }, {
      standing: 0, regard: null, dispatches: [D('holding', 2, 'they say you carry a stick', 'a stick')],
    });
    if (nothing.coveted) problems.push('a lord coveted something not worth wanting');
  }

  // EVERY LINE KNOWS ITS PROVENANCE.
  {
    const a = holdAudience({ name: 'a lord', grudge: 1 }, { standing: 5, regard: -3, dispatches: [] });
    for (const l of a.lines) {
      if (!PROVENANCE[l.from]) problems.push(`a line came from "${l.from}", which explains nothing`);
    }
  }

  // YOU CANNOT REFUSE WHAT WAS NOT ASKED.
  {
    const quiet = holdAudience({ name: 'a lord' }, { standing: 5, regard: 0, dispatches: [] });
    const rs = repliesFor(quiet, { hasDeed: true }).map((o) => o.answer);
    if (rs.includes(ANSWER.refuse) || rs.includes(ANSWER.yield)) {
      problems.push('you could refuse a demand nobody made');
    }
    // YOU CAN ALWAYS LEAVE.
    if (!rs.includes(ANSWER.withdraw)) problems.push('an audience with no way out');
  }

  // A DEED UNLOCKS A REPLY.
  {
    const a = holdAudience({ name: 'a lord' }, { standing: 5, regard: 0, dispatches: [] });
    const without = repliesFor(a, { hasDeed: false }).map((o) => o.answer);
    const withIt = repliesFor(a, { hasDeed: true }).map((o) => o.answer);
    if (without.includes(ANSWER.invoke)) problems.push('the roll was cited with nothing on it');
    if (!withIt.includes(ANSWER.invoke)) problems.push('a deed on the roll unlocked nothing');
  }

  // YOU CANNOT DEFLECT A HOSTILE LORD.
  {
    const a = holdAudience({ name: 'a lord', grudge: 9 }, { standing: 0, regard: -40, dispatches: [] });
    if (repliesFor(a, {}).some((o) => o.answer === ANSWER.deflect)) {
      problems.push('a hostile lord was talked around with small talk');
    }
  }

  // EVERY REPLY COSTS SOMETHING. The check that caught a free `invoke`.
  {
    const a = holdAudience({ name: 'a lord' }, {
      standing: 0, regard: null, dispatches: [D('holding', 14, 'they say you carry it', 'a relic')],
    });
    for (const o of repliesFor(a, { hasDeed: true })) {
      const r = o.result;
      const costs = r.here < 0 || r.abroad < 0 || r.losesItem || r.grudge;
      if (!costs) problems.push(`"${o.answer}" costs nothing — it is the answer, not a choice`);
      if (!r.says) problems.push(`"${o.answer}" says nothing`);
    }
  }

  // AN IMPOSSIBLE REPLY STILL RESOLVES.
  {
    const a = holdAudience({ name: 'a lord' }, { standing: 0, regard: 0, dispatches: [] });
    const out = say(a, ANSWER.refuse, {});
    if (!out || !out.ends) problems.push('an unavailable reply left the audience hanging open');
  }

  // A LORD MET ON THE ROAD GETS THE SAME DEALS, AND TAKES THEM BETTER.
  //
  // The alternative would be that catching a head of house out riding is worth
  // LESS than not meeting them at all, which is exactly backwards.
  {
    const inHall = holdAudience({ name: 'a lord', kind: 'lord' },
                                { standing: 20, regard: 5, dispatches: [] });
    const onRoad = holdAudience({ name: 'a lord', kind: 'lord', roaming: true },
                                { standing: 20, regard: 5, dispatches: [] });
    const hallDeals = repliesFor(inHall, { canTreat: true }).filter((o) => DEALS.has(o.answer));
    const roadDeals = repliesFor(onRoad, { canTreat: true }).filter((o) => DEALS.has(o.answer));
    if (!hallDeals.length) problems.push('a lord in their hall offered no deals at all');
    if (roadDeals.length !== hallDeals.length) {
      problems.push('a lord on the road was offered a different set of deals');
    }
    const hallPact = say(inHall, ANSWER.pact, { canTreat: true });
    const roadPact = say(onRoad, ANSWER.pact, { canTreat: true });
    if (!(roadPact.here > hallPact.here)) {
      problems.push('the chancellor being absent made no difference to the deal');
    }
    if (!roadPact.onTheRoad) problems.push('a road deal did not know it was one');
    if (roadBonus(inHall) !== 1) problems.push('a hall audience got the road bonus');
    // Somebody who cannot treat is offered no deals.
    if (repliesFor(onRoad, {}).some((o) => DEALS.has(o.answer))) {
      problems.push('a party who cannot treat was offered a pact');
    }
    // And a hostile house will not treat at all.
    const hostile = holdAudience({ name: 'a lord', kind: 'lord', grudge: 9, roaming: true },
                                 { standing: 0, regard: -40, dispatches: [] });
    if (repliesFor(hostile, { canTreat: true }).some((o) => DEALS.has(o.answer))) {
      problems.push('a hostile house sat down to terms');
    }
    // Asking for LAND needs somebody seated; a roaming lord can promise it
    // only if they are the kind who has any. The PLAYER being unseated is
    // the whole point of the talking point — that is the first parcel.
    if (repliesFor(onRoad, { canTreat: true, seated: false })
        .some((o) => o.answer === ANSWER.demandLand)) {
      problems.push('an unlanded party was asked to speak for a parcel');
    }
    if (!repliesFor(onRoad, { canTreat: true, seated: true })
        .some((o) => o.answer === ANSWER.demandLand)) {
      problems.push('a seated lord would not speak for a parcel');
    }
    const trib = say(onRoad, ANSWER.tribute, { canTreat: true, seated: true });
    if (trib.ends) problems.push('tribute closed the hall before a parcel could be asked');
    if (!trib.tribute) problems.push('tribute was not marked as tribute');
  }

  // AN AUDIENCE IS DETERMINISTIC.
  {
    const mk = () => holdAudience({ name: 'a lord', grudge: 2, impressed: 7 }, {
      standing: 33, regard: -5, dispatches: [D('record', 9, 'they say you cleared a plane')],
    });
    if (JSON.stringify(mk()) !== JSON.stringify(mk())) {
      problems.push('the same audience played differently twice');
    }
  }
  return problems;
}
