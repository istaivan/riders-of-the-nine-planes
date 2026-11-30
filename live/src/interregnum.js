// ============================================================================
// THE INTERREGNUM — the throne is vacant, and you are not the only one who
// has noticed.
//
// v4.60, and it is the largest structural change to the Great Game since the
// Reach itself. Asked for: *"continue to deepen the mid to late game of the
// Great Game and the ultimate fight to become Emperor."*
//
// ── WHAT THE ENDGAME ACTUALLY WAS ─────────────────────────────────────────
// Two numbers and a keystroke.
//
//     canTakeTheSeat = holdings >= 5 && power >= 66 && you are the strongest
//
// Reach those, press `y`, and the run ends with "The Known Multiverse has an
// Emperor." There is no contest, no rival claim, no cost, and nothing you can
// lose. The most consequential act in the game was a threshold check.
//
// **And nobody opposed you.** `coalitionAgainst` — the one mechanism in
// `greatgame.js` that punishes a house for growing past what the age will
// carry — reads `!l.isPlayer`. It has never once fired at the player. The
// board's whole immune system was written to exclude the only participant who
// matters, so the late game was not merely thin, it was UNOPPOSED.
//
// ── WHAT AN INTERREGNUM IS ────────────────────────────────────────────────
// Real successions are not won by being large. They are won by assembling a
// CLAIM that other people will act on, and they are lost by assembling one so
// convincing that everybody else combines against you before you can press it.
// That tension is the game here, and it is the same tension the rest of Rider
// runs on: *momentum is what kills you.*
//
// ── THE FOUR ROADS ────────────────────────────────────────────────────────
// A claim is not one number. Four roads run to the Seat, each scored 0..100,
// each built by playing differently, and each with a cost the others do not
// have:
//
//   ELECTION     the Assize votes. Electors are lords whose favour you hold.
//                Built by DIPLOMACY, and the most fragile: favour moves.
//   CONQUEST     the throne follows the ground. Built by HOLDING PARCELS, and
//                the loudest — every parcel you take raises the coalition.
//   ACCLAMATION  the road, not the halls. Built by RENOWN and by deeds people
//                repeat, and it is the one road a landless rider can walk.
//   PRECEDENT    the paper. Letters patent, deeds entered on the roll, wards
//                read, a genealogy that survives being looked at. Slowest,
//                quietest, and the only road the coalition cannot easily
//                argue with.
//
// ── AND THE PRESSING IS A CONTEST ─────────────────────────────────────────
// You do not "reach 100 and win". You PRESS A CLAIM, at a moment you choose,
// and the Assize weighs it against every other claimant's — minus whatever the
// coalition has managed to say about you. Press too early and you are refused,
// which costs you standing and hardens the coalition. Press too late and
// somebody else has pressed theirs.
//
// **That is the ultimate fight**, and it is a fight you can lose.
// ============================================================================

/** The four roads, in the order they are always listed. */
export const ROADS = ['election', 'conquest', 'acclamation', 'precedent'];

export const ROAD_NAME = {
  election: 'Election',
  conquest: 'Conquest',
  acclamation: 'Acclamation',
  precedent: 'Precedent',
};

export const ROAD_NOTE = {
  election: 'The Assize votes. Electors are lords whose favour you hold — and '
          + 'favour moves, which makes this the fastest road and the most fragile.',
  conquest: 'The throne follows the ground. Every parcel is a point and a '
          + 'provocation; this is the road the coalition can see coming.',
  acclamation: 'The road, not the halls. Deeds people repeat. The only road a '
             + 'landless rider can walk, and the only one that does not need consent.',
  precedent: 'The paper. Patents, deeds entered on the roll, wards read. The '
           + 'slowest road, and the one the coalition cannot argue with.',
};

/** What each road is built from, for the page that explains itself. */
export const ROAD_BUILT_BY = {
  election: 'favour, held with lords who can vote',
  conquest: 'parcels, and being able to reach them',
  acclamation: 'renown, and deeds worth repeating',
  precedent: 'patents, wards read, and the roll',
};

/** A claim may be pressed at one of these. Any ONE is enough. */
export const PRESS_RULES = [
  { id: 'overwhelming', need: 'one road at 90', test: (s) => Object.values(s).some((v) => v >= 90) },
  { id: 'two-strong', need: 'two roads at 65', test: (s) => Object.values(s).filter((v) => v >= 65).length >= 2 },
  { id: 'broad', need: 'all four at 45', test: (s) => Object.values(s).every((v) => v >= 45) },
];

// ---------------------------------------------------------------------------
// SCORING A CLAIM
// ---------------------------------------------------------------------------

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));

/**
 * SCORE THE FOUR ROADS for one claimant.
 *
 * `c` = {
 *   electors, electorsNeeded,   // lords who would vote for them / the quorum
 *   parcels, boardParcels,      // ground held / ground there is
 *   renown, deeds,              // standing abroad / things people repeat
 *   patents, wards, generations // paper
 * }
 *
 * Deliberately NOT normalised against each other: the roads are different
 * lengths on purpose, and a claimant who is good at one should look good at
 * one rather than mediocre at four.
 */
export function scoreRoads(c = {}) {
  const quorum = Math.max(1, c.electorsNeeded | 0 || 5);
  const board = Math.max(1, c.boardParcels | 0 || 40);
  return {
    election: clamp(((c.electors | 0) / quorum) * 100),
    // The ground is scored against a THIRD of the board, not all of it —
    // nobody has ever held the multiverse, and a rule that demanded it would
    // make conquest a road nobody walks.
    conquest: clamp(((c.parcels | 0) / (board / 3)) * 100),
    acclamation: clamp((c.renown | 0) / 12 + (c.deeds | 0) * 6),
    precedent: clamp((c.patents | 0) * 14 + (c.wards | 0) * 9 + (c.generations | 0) * 11),
  };
}

/** The single number the Assize actually weighs. Best road, plus the rest. */
export function claimWeight(scores) {
  const vals = ROADS.map((r) => scores[r] | 0).sort((a, b) => b - a);
  // The best road carries it; the others are corroboration at a third each.
  // A claimant strong on one road beats one mediocre on four, which is how
  // successions have generally gone.
  return Math.round(vals[0] + (vals[1] + vals[2] + vals[3]) / 3);
}

/** Can this claim be pressed at all, and by which rule? */
export function pressable(scores) {
  for (const rule of PRESS_RULES) {
    if (rule.test(scores)) return rule;
  }
  return null;
}

/** The nearest rule, and what is still missing — so a refusal teaches. */
export function shortfall(scores) {
  let best = null;
  for (const rule of PRESS_RULES) {
    let gap;
    if (rule.id === 'overwhelming') {
      gap = 90 - Math.max(...ROADS.map((r) => scores[r] | 0));
    } else if (rule.id === 'two-strong') {
      const top = ROADS.map((r) => scores[r] | 0).sort((a, b) => b - a);
      gap = Math.max(0, 65 - top[0]) + Math.max(0, 65 - top[1]);
    } else {
      gap = ROADS.reduce((n, r) => n + Math.max(0, 45 - (scores[r] | 0)), 0);
    }
    if (!best || gap < best.gap) best = { rule, gap };
  }
  return best;
}

// ---------------------------------------------------------------------------
// THE COALITION
// ---------------------------------------------------------------------------

/**
 * HOW HARD THE FIELD IS COMBINING AGAINST A CLAIMANT.
 *
 * The mechanism `greatgame.js` has always had and has never pointed at the
 * player. It answers the question a runaway leader should be asking: *how many
 * of them have decided I am the problem?*
 *
 * `pact` and `favour` are the outs. A house you have sworn a pact with does
 * not join, and a house that owes you favour joins late and half-heartedly —
 * which makes the diplomacy that has existed since v3.46 matter at the one
 * moment it should matter most.
 */
export function coalitionAgainst(me, field = [], edgePressure = 0) {
  const members = [];
  let weight = 0;
  for (const l of field) {
    if (!l || l.id === me.id) continue;
    // A house too small to matter does not get a vote in a coalition either.
    if ((l.power | 0) < 8) continue;
    if (l.pact) continue;                       // sworn not to move on you
    // v4.60b — AND A HOUSE THAT HAS BEEN BEATEN IN THE LISTS IS OUT.
    //
    // The coalition has to be FIGHTABLE or it is weather. Three ways out, and
    // each is a different kind of play: swear a pact (diplomacy), hold enough
    // favour that they drag their feet (service), or put their champion on the
    // sand in front of witnesses (the Lists). The third is the one this game
    // has been building toward since v3.90 and never had a use for.
    if (l.beaten) continue;
    const owed = l.favour | 0;
    // The threshold: how far ahead of THEM you are. Nobody combines against
    // somebody they are beating.
    const ahead = (me.weight | 0) - (l.weight | 0);
    if (ahead < 12) continue;
    // Favour buys reluctance, not immunity.
    const reluctance = Math.max(0, Math.min(3, Math.floor(owed / 3)));
    const bite = Math.max(1, Math.round((l.power | 0) / 8) - reluctance);
    if (bite <= 0) continue;
    members.push({ id: l.id, name: l.name, bite, reluctant: reluctance > 0 });
    weight += bite;
  }
  // v8.61 — THE EDGE THREAT DIVERTS THE HOUSES. When the Edge presses upon
  // the realm (pressure >= 6), houses must look to their borders rather than
  // combine against you.
  if ((edgePressure | 0) >= 6) {
    const relief = Math.floor((edgePressure | 0) * 1.5);
    weight = Math.max(0, weight - relief);
  }
  return { members, weight };
}

/**
 * WHAT THE COALITION TAKES OFF A CLAIM AT THE CONTEST.
 *
 * Not a flat subtraction: a coalition argues against the road you are actually
 * walking. CONQUEST is easiest to argue against — everybody can see the ground
 * you took. PRECEDENT is hardest, because the paper says what it says.
 */
export const COALITION_BITE = {
  // V1177_BITE_SQUARED — Douglas, at the 11.77 ship gate. These rates are
  // applied ONCE (contestedWeight, from raw coalition strength). Through
  // 11.76 the same numbers were applied twice, so what the game actually
  // argued off was the square; the squares below preserve those outcomes
  // with honest composition. At the unsquared rates a united board argues
  // every capped claim to nothing (measured on the ascent arc: coalition
  // 195 vs a best-possible claim of ~140).
  conquest: 1.96,
  election: 1.0,
  acclamation: 0.64,
  precedent: 0.25,
};

export function contestedWeight(scores, coalitionWeight) {
  const best = ROADS.reduce((a, r) => ((scores[r] | 0) > (scores[a] | 0) ? r : a), ROADS[0]);
  const bite = (COALITION_BITE[best] || 1) * (coalitionWeight | 0);
  return { weight: Math.max(0, claimWeight(scores) - bite), argued: best, bite: Math.round(bite) };
}

// V1192_MADE_AN_EXAMPLE — the hearing is not the weighing. The plates print
// the weighing honestly (assizeVote, unchanged); what they cannot print is
// how the argument lands on the day. A deterministic hash roll (FNV-1a, the
// house's off-stream idiom — never ROT.RNG) moves a pressed claim by up to
// ARGUMENT_SWING either way, so a claim inside that band is a gamble and a
// heavy defeat can BACKFIRE: the Assize opens the claimant's books.
export const ARGUMENT_SWING = 10;
export const INCUMBENT_WEIGHT = 12;
export function pressHash(s) {
  let h = 2166136261 >>> 0;
  const t = String(s || '');
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0;
  return h;
}
export function argumentSwing(me, rivals) {
  const key = `assize:${(me && me.name) || ''}:${(me && me.pressSerial) | 0}:${claimWeight((me && me.scores) || {})}:${(rivals || []).length}`;
  return (pressHash(key) % (2 * ARGUMENT_SWING + 1)) - ARGUMENT_SWING;
}
/** The making of an example, as a chance in 100: worse defeats, likelier. */
export function backfireChance(margin, seated) {
  if ((margin | 0) > 0) return 0;
  const over = Math.abs(margin | 0);
  return Math.min(85, (over === 0 ? 15 : 25 + over) + (seated ? 10 : 0));
}
export function backfireRoll(me) {
  return pressHash(`backfire:${(me && me.name) || ''}:${(me && me.pressSerial) | 0}`) % 100;
}

/**
 * V1177_ONE_WEIGHING — a claim's EFFECTIVE weight: what it weighs after the
 * halls argue, computed the one way, for the rider, every rival, the AI that
 * decides whether to press, and every plate that prints a number. The input
 * coalition weight is RAW strength; the road's bite is applied here and
 * nowhere else.
 */
export function effectiveWeight(claim) {
  if (!claim || !claim.scores) return 0;
  return contestedWeight(claim.scores, claim.coalitionWeight | 0).weight;
}

// ---------------------------------------------------------------------------
// THE CONTEST
// ---------------------------------------------------------------------------

/**
 * V1178_VOTE_SEATS — the Assize's ballot. One weighing, the same number the
 * plates print (effective weight, after that claimant's own coalition).
 *
 * You carry the Seat only when your claim is strictly heavier than every
 * other claim the Assize can see. A tie is not enough. A claim the Assize
 * can hear (pressable, and not barred by a live council) that is level with
 * you or heavier takes the Seat: someone else is Emperor. A heavier claim
 * the Assize will not hear stops you and seats nobody.
 *
 * Returns { you, margin, weight, bite, argued, seat, runnerUp }.
 */
export function assizeVote(me, rivals = [], coalitionWeight = 0) {
  const mine0 = contestedWeight((me && me.scores) || {}, coalitionWeight | 0);
  // V1192_MADE_AN_EXAMPLE — incumbency is weight: dislodging a seated
  // Emperor (or holding as one) is heavier than arriving. Symmetric.
  const mine = { ...mine0, weight: mine0.weight + ((me && me.incumbent) ? INCUMBENT_WEIGHT : 0) };
  let bestAny = null, bestHeard = null;
  for (const r of rivals || []) {
    if (!r || !r.scores || (r.restoration && r.restoration.blocked)) continue;
    const theirs = contestedWeight(r.scores, r.coalitionWeight | 0);
    const w = theirs.weight + (r.incumbent ? INCUMBENT_WEIGHT : 0);
    if (!bestAny || w > bestAny.weight) bestAny = { who: r, weight: w };
    if (pressable(r.scores) && (!bestHeard || w > bestHeard.weight)) bestHeard = { who: r, weight: w };
  }
  const rivalWeight = bestAny ? bestAny.weight : 0;
  const margin = mine.weight - rivalWeight;
  const you = margin > 0;
  const seat = (!you && bestHeard && bestHeard.weight >= mine.weight) ? bestHeard.who : null;
  return {
    you, margin, weight: mine.weight, bite: mine.bite, argued: mine.argued,
    seat, runnerUp: bestAny ? bestAny.who : null,
    heard: bestHeard ? bestHeard.who : null, heardWeight: bestHeard ? bestHeard.weight : 0, rivalWeight,
  };
}

/**
 * PRESS A CLAIM. The Assize weighs everyone at once.
 *
 * Returns { won, refused, seat, by, margin, rival, says, cost }.
 *
 * `seat` is the house the vote crowned, when that house is not you.
 * Losing still costs standing and hardens the coalition. The difference
 * from a mere refusal: the heavier claim the Assize can hear is Emperor.
 */
export function pressClaim(me, rivals = [], coalition = { weight: 0 }) {
  // V1176_COUNCIL_CONTINUITY — the four roads cannot silently annul the council's live majority.
  if (me.restoration && me.restoration.blocked) return {
    won: false, refused: true, seat: null, by: null, margin: 0, rival: null,
    cost: { standing: 0, coalition: 0 }, says: me.restoration.says,
  };
  rivals = rivals.filter((r) => !(r.restoration && r.restoration.blocked));
  const rule = pressable(me.scores);
  if (!rule) {
    const near = shortfall(me.scores);
    return {
      won: false, refused: true, seat: null, by: null, margin: 0, rival: null,
      cost: { standing: 0, coalition: 0 },
      says: `The Assize will not hear it. ${near.rule.need} — and you are `
          + `${near.gap} short of that.`,
    };
  }
  const vote = assizeVote(me, rivals, coalition.weight | 0);
  // V1192_MADE_AN_EXAMPLE — the argument on the day. The plates weighed it
  // without this; a claim inside the swing band is a gamble, by design.
  const swing = argumentSwing(me, rivals);
  const swungWeight = vote.weight + swing;
  const margin = swungWeight - (vote.rivalWeight | 0);
  const you = margin > 0;
  const seat = (!you && vote.heard && (vote.heardWeight | 0) >= swungWeight) ? vote.heard : null;
  // V1192_WHOLE_MARGIN -- a weight after a coalition's bite can be fractional; the Assize speaks in whole numbers.
  // The decision above reads the raw margin; a margin that is not nought is never SAID as nought.
  const saidMargin = margin === 0 ? 0 : Math.max(1, Math.round(Math.abs(margin)));
  const swingSays = swing !== 0 ? ` The argument on the day moved it ${swing > 0 ? '+' : ''}${swing}.` : '';
  if (you) {
    const best = vote.runnerUp;
    return {
      won: true, refused: false, seat: null, by: rule.id, margin, rival: best, swing,
      backfire: false, parcels: 0,
      cost: { standing: 0, coalition: 0 },
      says: (best
        ? `Weighed against ${best.name}, and it carries by ${saidMargin}. `
          + `The Seat is entered under ${rule.need}.`
        : (coalition && (coalition.weight | 0) > 0   // V1167_HEARD_SHIELDS — no pretender is not nobody: the houses that combined still argued
          ? `No pretender stood against it. The houses that combined took ${vote.bite} off it, and it carried. The Seat is entered under ${rule.need}.`
          : `Nobody stood against it. The Seat is entered under ${rule.need}.`)) + swingSays,
    };
  }
  const how = margin < 0 ? `the heavier by ${saidMargin}` : 'level with yours, and a tie does not elect you';
  const over = saidMargin;
  const backfire = backfireRoll(me) < backfireChance(margin, !!seat);
  const parcels = backfire ? (over >= 35 ? 2 : 1) : 0;
  const exampleSays = backfire
    ? ` Daring to be ${(me && me.ruler) || 'Emperor'} on that weighing, the Assize opens your books — an example is made: ${parcels} parcel${parcels === 1 ? '' : 's'} escheated${seat ? ` to ${seat.name}` : ', to no house'}, and every elector who backed you withdraws a little.`
    : '';
  if (seat) {
    return {
      won: false, refused: false, seat, by: rule.id, margin, rival: seat, swing,
      backfire, parcels,
      cost: { standing: 12 + over, coalition: 3 },
      says: `${seat.name}'s claim is ${how}. You are refused. ${seat.name} is now Emperor.` + swingSays + exampleSays,
    };
  }
  // Heavier, and the Assize will not hear it. You are not Emperor either.
  return {
    won: false, refused: false, seat: null, by: rule.id, margin, rival: vote.runnerUp, swing,
    backfire, parcels,
    cost: { standing: 12 + over, coalition: 3 },
    says: (vote.runnerUp
      ? `${vote.runnerUp.name}'s claim is ${how}. The Assize will not hear it, and it will not seat you over it. You are refused.`
      : 'The hearing goes against you, which nobody quite explains.') + swingSays + exampleSays,
  };
}

/**
 * A RIVAL'S CLAIM, derived from what a lord actually has on the board.
 *
 * The point is that rivals walk DIFFERENT ROADS: a house with many parcels is
 * a conquest claim, one with many vassals is an election claim, one that is
 * old is a precedent claim. So the field is not four copies of you.
 */
export function rivalClaim(lord, board = {}, council = null) {   // V1196_THE_GROUND — `council` is ground.councilGround(); absent, the claim is as it always was
  const parcels = lord.holdings ? (lord.holdings.size != null ? lord.holdings.size
                                                             : lord.holdings.length) : 0;
  const vassals = (lord.vassals || []).length;
  return {
    id: lord.id,
    name: lord.name,
    scores: scoreRoads({
      electors: vassals + Math.max(0, Math.floor((lord.favour | 0) / 4)),
      electorsNeeded: board.quorum || 5,
      parcels,
      boardParcels: board.parcels || 40,
      renown: Math.round((lord.power | 0) * 6 * (council ? council.prestige : 1)),
      deeds: Math.floor((lord.power | 0) / 25),
      patents: Math.floor(vassals / 2),
      wards: (lord.research | 0) > 0 ? Math.floor((lord.research | 0) / 20) : 0,
      generations: (lord.generation | 0),
    }),
    coalitionWeight: 0,
  };
}

/**
 * HAS THE INTERREGNUM OPENED?
 *
 * The Seat cannot be sat in an age too young to carry it — that rule is
 * `peerage.js`'s and it stays. What opens the succession is somebody being
 * plausibly able to press: an age that permits it, and a field with a real
 * claimant in it.
 */
export function isOpen(era, ceiling, claims = []) {
  if ((ceiling | 0) < 19) return false;
  return claims.some((c) => claimWeight(c.scores) >= 60);
}

/** One line for a page: where a claimant stands. */
export function standingLine(claim) {
  const s = claim.scores;
  const best = ROADS.reduce((a, r) => ((s[r] | 0) > (s[a] | 0) ? r : a), ROADS[0]);
  return `${claim.name} — ${ROAD_NAME[best]} ${s[best] | 0}, weighing ${claimWeight(s)}`;
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];

  // FOUR ROADS, ALL EXPLAINED. A road with no note is a road nobody will walk
  // because nobody can tell what it is.
  for (const r of ROADS) {
    if (!ROAD_NAME[r]) problems.push(`${r} has no name`);
    if (!ROAD_NOTE[r]) problems.push(`${r} explains nothing about itself`);
    if (!ROAD_BUILT_BY[r]) problems.push(`${r} does not say what builds it`);
    if (COALITION_BITE[r] == null) problems.push(`${r} cannot be argued against`);
  }

  // AND THEY ARE GENUINELY DIFFERENT ROADS. If two are built from the same
  // thing they are one road with two names.
  if (new Set(Object.values(ROAD_BUILT_BY)).size !== ROADS.length) {
    problems.push('two roads are built from the same thing');
  }
  // The coalition must find some roads easier to argue with than others, or
  // choosing a road is not a choice.
  if (new Set(Object.values(COALITION_BITE)).size < 3) {
    problems.push('the coalition argues against every road identically');
  }
  if (!(COALITION_BITE.conquest > COALITION_BITE.precedent)) {
    problems.push('ground taken is no easier to argue against than paper');
  }

  // A BLANK CLAIMANT HAS NOTHING, AND CANNOT PRESS.
  {
    const blank = scoreRoads({});
    if (ROADS.some((r) => blank[r] !== 0)) problems.push('a claimant with nothing scored above zero');
    if (pressable(blank)) problems.push('a claim with nothing behind it could be pressed');
    const near = shortfall(blank);
    if (!near || !(near.gap > 0)) problems.push('a hopeless claim reported no shortfall');
    if (!near.rule.need) problems.push('the shortfall named no rule');
  }

  // EVERY ROAD CAN REACH THE TOP ON ITS OWN. A road that cannot win is
  // decoration, and this game has shipped enough of those.
  {
    const bigs = {
      election: scoreRoads({ electors: 9, electorsNeeded: 5 }),
      conquest: scoreRoads({ parcels: 20, boardParcels: 40 }),
      acclamation: scoreRoads({ renown: 900, deeds: 6 }),
      precedent: scoreRoads({ patents: 5, wards: 4, generations: 3 }),
    };
    for (const [road, s] of Object.entries(bigs)) {
      if ((s[road] | 0) < 90) problems.push(`${road} cannot reach 90 by being walked`);
      if (!pressable(s)) problems.push(`a claim overwhelming on ${road} could not be pressed`);
    }
  }

  // THE THREE PRESS RULES ARE ALL REACHABLE, and by different shapes.
  {
    const one = { election: 95, conquest: 0, acclamation: 0, precedent: 0 };
    const two = { election: 70, conquest: 70, acclamation: 0, precedent: 0 };
    const broad = { election: 50, conquest: 50, acclamation: 50, precedent: 50 };
    if ((pressable(one) || {}).id !== 'overwhelming') problems.push('one huge road did not press');
    if ((pressable(two) || {}).id !== 'two-strong') problems.push('two strong roads did not press');
    if ((pressable(broad) || {}).id !== 'broad') problems.push('four fair roads did not press');
    // And a near-miss on all three must still refuse.
    const nearly = { election: 44, conquest: 64, acclamation: 44, precedent: 44 };
    if (pressable(nearly)) problems.push('a claim short on every rule was pressable anyway');
  }

  // ONE STRONG ROAD BEATS FOUR MEDIOCRE ONES. The design decision, asserted.
  {
    const spike = { election: 95, conquest: 10, acclamation: 10, precedent: 10 };
    const flat = { election: 48, conquest: 48, acclamation: 48, precedent: 48 };
    if (!(claimWeight(spike) > claimWeight(flat))) {
      problems.push('a spiked claim did not beat a flat one');
    }
  }

  // THE COALITION FORMS AGAINST A LEADER — INCLUDING THE PLAYER, which is the
  // whole defect this file exists to fix.
  {
    const me = { id: 'you', weight: 120 };
    const field = [
      { id: 'a', name: 'A', power: 40, weight: 60, favour: 0 },
      { id: 'b', name: 'B', power: 30, weight: 55, favour: 0 },
      { id: 'c', name: 'C', power: 24, weight: 50, favour: 0 },
    ];
    const co = coalitionAgainst(me, field);
    if (co.members.length !== 3) problems.push(`only ${co.members.length} of 3 houses combined against a runaway`);
    if (!(co.weight > 0)) problems.push('a coalition of three weighed nothing');

    // A PACT KEEPS A HOUSE OUT. The diplomacy from v3.46, mattering at last.
    const withPact = coalitionAgainst(me, field.map((l, i) => (i === 0 ? Object.assign({}, l, { pact: true }) : l)));
    if (withPact.members.length !== 2) problems.push('a sworn pact did not keep a house out of the coalition');

    // AND SO DOES BEATING THEIR CHAMPION. The coalition must be fightable, or
    // it is weather rather than an opponent.
    const withBeaten = coalitionAgainst(me, field.map((l, i) => (i === 1 ? Object.assign({}, l, { beaten: true }) : l)));
    if (withBeaten.members.length !== 2) problems.push('beating a house in the Lists did not remove it from the coalition');

    // FAVOUR BUYS RELUCTANCE, NOT IMMUNITY.
    const withFavour = coalitionAgainst(me, field.map((l) => Object.assign({}, l, { favour: 9 })));
    if (withFavour.members.length !== 3) problems.push('favour bought immunity rather than reluctance');
    if (!(withFavour.weight < co.weight)) problems.push('favour did not soften the coalition at all');

    // AND NOBODY COMBINES AGAINST SOMEBODY THEY ARE BEATING.
    const small = coalitionAgainst({ id: 'you', weight: 20 }, field);
    if (small.members.length) problems.push('houses combined against somebody behind them');

    // AND THE EDGE PRESSURE WEAKENS COALITIONS.
    const withEdge = coalitionAgainst(me, field, 6);
    if (!(withEdge.weight < co.weight)) problems.push('edge pressure >= 6 did not reduce coalition weight');
  }

  // THE COALITION ARGUES AGAINST THE ROAD YOU WALKED.
  {
    const ground = { election: 10, conquest: 90, acclamation: 10, precedent: 10 };
    const paper = { election: 10, conquest: 10, acclamation: 10, precedent: 90 };
    const a = contestedWeight(ground, 20);
    const b = contestedWeight(paper, 20);
    if (a.argued !== 'conquest' || b.argued !== 'precedent') {
      problems.push('the coalition argued against the wrong road');
    }
    if (!(a.bite > b.bite)) problems.push('taking ground was no more arguable than paper');
    if (!(b.weight > a.weight)) problems.push('the paper claim did not survive better');
    // V1177_ONE_WEIGHING — the shared weighing is contestedWeight, by name.
    if (effectiveWeight({ scores: ground, coalitionWeight: 20 }) !== a.weight) {
      problems.push('effectiveWeight disagrees with contestedWeight');
    }
    if (effectiveWeight(null) !== 0 || effectiveWeight({}) !== 0) problems.push('a claim with no scores weighed something');
  }

  // PRESSING TOO EARLY IS REFUSED, AND SAYS WHAT IS MISSING.
  {
    const out = pressClaim({ scores: scoreRoads({}) }, [], { weight: 0 });
    if (out.won) problems.push('an empty claim won the throne');
    if (!out.refused) problems.push('an unpressable claim was heard anyway');
    if (!/short/i.test(out.says)) problems.push('a refusal did not say how short');
  }

  // PRESSING AND LOSING COSTS SOMETHING. A contest you cannot lose is a
  // threshold check with ceremony, which is what this replaced.
  {
    const me = { scores: { election: 95, conquest: 10, acclamation: 10, precedent: 10 } };
    const monster = { name: 'the field', scores: { election: 100, conquest: 100, acclamation: 100, precedent: 100 }, coalitionWeight: 0 };
    const out = pressClaim(me, [monster], { weight: 0 });
    if (out.won) problems.push('a weaker claim carried the day');
    if (out.refused) problems.push('a pressable claim was treated as unpressable');
    if (!(out.cost.standing > 0)) problems.push('losing a contest cost nothing');
    if (!(out.cost.coalition > 0)) problems.push('losing a contest did not harden the coalition');
    if (!/refused/i.test(out.says)) problems.push('a loss was not described as one');
    if (!out.seat || out.seat.name !== 'the field') problems.push('a lost vote seated nobody');
    if (!/now Emperor/i.test(out.says)) problems.push('a lost vote did not name the Emperor');
  }

  // V1178_VOTE_SEATS — the ceremony shortlist is not the ballot. A house it
  // leaves out, if heavier, takes the Seat. A tie does not elect you. A
  // claim the Assize will not hear cannot take the Seat, and neither can you
  // while it outweighs you.
  {
    const me = { id: 'you', name: 'You', scores: { election: 95, conquest: 10, acclamation: 10, precedent: 10 } };
    const loud = (id) => ({ id, name: id, scores: { election: 100, conquest: 100, acclamation: 100, precedent: 100 }, coalitionWeight: 120 });
    const quiet = { id: 'quiet', name: 'Quiet', scores: { election: 100, conquest: 50, acclamation: 50, precedent: 50 }, coalitionWeight: 0 };
    const five = ['a', 'b', 'c', 'd', 'e'].map(loud);
    const truncated = pressClaim(me, five, { weight: 0 });
    const full = pressClaim(me, five.concat([quiet]), { weight: 0 });
    if (!truncated.won) problems.push('the ceremony shortlist did not reproduce the false crown');
    if (full.won || !full.seat || full.seat.id !== 'quiet') problems.push(`the full vote did not seat Quiet (${full.seat && full.seat.id}, won ${full.won})`);
    const tieRival = { id: 'tie', name: 'Tie', scores: { election: 95, conquest: 10, acclamation: 10, precedent: 10 }, coalitionWeight: 0 };
    const tie = pressClaim(me, [tieRival], { weight: 0 });
    // V1192_MADE_AN_EXAMPLE — a level weighing is decided by the argument on the day, and says so.
    const tieSwing = argumentSwing(me, [tieRival]);
    if (tieSwing > 0 ? !tie.won : (tie.won || !tie.seat || tie.seat.id !== 'tie')) problems.push(`a tied vote was not decided by the argument (swing ${tieSwing}, won ${tie.won})`);
    const deaf = { id: 'deaf', name: 'Deaf', scores: { election: 89, conquest: 44, acclamation: 44, precedent: 44 }, coalitionWeight: 0 };
    const overDeaf = pressClaim(me, [deaf], { weight: 0 });
    if (overDeaf.won || overDeaf.seat) problems.push('a claim the Assize will not hear took the Seat, or you were seated over it');
    if (!/refused/i.test(overDeaf.says)) problems.push('being outweighed by an unheard claim was not a refusal');
    const blank = pressClaim({ scores: scoreRoads({}) }, [quiet], { weight: 0 });
    if (blank.won || blank.seat) problems.push('an unheard rider still seated somebody');
  }

  // AND WINNING IS POSSIBLE, WITH RIVALS ON THE BOARD.
  {
    const me = { scores: { election: 95, conquest: 60, acclamation: 40, precedent: 40 } };
    const weak = { name: 'a small house', scores: scoreRoads({ parcels: 2, boardParcels: 40 }), coalitionWeight: 0 };
    const out = pressClaim(me, [weak], { weight: 0 });
    if (!out.won) problems.push('a strong claim could not beat a small house');
    if (!(out.margin > 0)) problems.push('a win had no margin');
    if (!out.by) problems.push('a win named no rule');
  }

  // A BIG ENOUGH COALITION CAN ACTUALLY STOP YOU. If it cannot, it is scenery.
  {
    const me = { scores: { election: 95, conquest: 60, acclamation: 40, precedent: 40 } };
    const rival = { name: 'a rival', scores: { election: 60, conquest: 60, acclamation: 60, precedent: 60 }, coalitionWeight: 0 };
    const free = pressClaim(me, [rival], { weight: 0 });
    const opposed = pressClaim(me, [rival], { weight: 60 });
    if (!free.won) problems.push('an unopposed strong claim lost');
    if (opposed.won) problems.push('a coalition of sixty could not stop anybody');
  }

  // RIVALS WALK DIFFERENT ROADS FROM EACH OTHER.
  {
    const ground = rivalClaim({ id: 'g', name: 'G', holdings: new Set(['a', 'b', 'c', 'd', 'e', 'f']), power: 20, vassals: [] });
    const halls = rivalClaim({ id: 'h', name: 'H', holdings: new Set(['a']), power: 20, vassals: [1, 2, 3, 4, 5, 6, 7] });
    const bestOf = (c) => ROADS.reduce((a, r) => ((c.scores[r] | 0) > (c.scores[a] | 0) ? r : a), ROADS[0]);
    if (bestOf(ground) === bestOf(halls)) {
      problems.push('a house of ground and a house of vassals pressed the same road');
    }
    if (!standingLine(ground)) problems.push('a rival claim has no line for the page');
  }

  // THE INTERREGNUM DOES NOT OPEN IN AN AGE THAT CANNOT CARRY IT.
  {
    const strong = [{ name: 'x', scores: { election: 90, conquest: 90, acclamation: 90, precedent: 90 } }];
    if (isOpen(1, 11, strong)) problems.push('the succession opened in an age with no Emperor in it');
    if (!isOpen(5, 19, strong)) problems.push('the succession never opened at all');
    if (isOpen(5, 19, [{ name: 'y', scores: scoreRoads({}) }])) {
      problems.push('the succession opened with nobody able to press');
    }
  }

  // V1192_MADE_AN_EXAMPLE — close weighings move; heavy defeats are sometimes made examples of.
  {
    const close = { id: 'you', name: 'You', scores: { election: 95, conquest: 10, acclamation: 10, precedent: 10 } };
    const near = { id: 'near', name: 'Near', scores: { election: 92, conquest: 10, acclamation: 10, precedent: 10 }, coalitionWeight: 0 };
    let holds = 0, flips = 0, examples = 0, plain = 0;
    for (let srl = 0; srl < 80; srl++) {
      const o = pressClaim({ ...close, pressSerial: srl }, [near], { weight: 0 });
      if (o.won) holds++;
      else { flips++; if (o.backfire) examples++; else plain++; }
    }
    if (!holds || !flips) problems.push(`the argument never moved a close weighing (${holds} held, ${flips} flipped)`);
    if (!examples) problems.push('no defeat was ever made an example of');
    if (flips && !plain) problems.push('every loss backfired; a plain refusal is gone');
    const inc = assizeVote({ ...close, incumbent: true }, [near], 0);
    const arrived = assizeVote(close, [near], 0);
    if (inc.weight - arrived.weight !== INCUMBENT_WEIGHT) problems.push('incumbency did not weigh');
    if (backfireChance(5, false) !== 0 || !(backfireChance(-40, true) > backfireChance(-1, false))) problems.push('the example does not grow likelier with the overreach');
  }
  return problems;
}
