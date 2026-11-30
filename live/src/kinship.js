// ============================================================================
// KINSHIP — the rare footman who is somebody's nephew, and everything that
// follows from it.
//
// v4.77. About one journey in forty, the man assigned to run beside your horse
// turns out to be related to a house. Nobody tells you at the start; you find
// out the first time a stipend arrives, or the first time somebody at a table
// looks at him a moment too long.
//
// ── WHY THIS IS NOT A STARTING BONUS ──────────────────────────────────────
// Because a boon with no teeth is a difficulty slider, and this one has teeth
// on both edges:
//
//   HE COMES WITH MONEY.        Noble kin are funded. It goes straight into
//                               the retinue purse and starts buying people
//                               before you have done anything to deserve it.
//   A STIPEND ARRIVES.          Coin, gear, or MEN — and the men may be sent
//                               to HIM to command or to YOU personally, which
//                               are different gifts and the sponsor chooses.
//   THE SPONSOR WILL NOT MOVE.  While he lives and is well used, that house
//                               does not join a coalition against you.
//
//   BUT YOUR STANDING IS PARTLY BORROWED, and borrowed standing is a fact
//   other houses can call in. They know exactly whose nephew is polishing
//   your stirrups.
//
//   AND IF HE DIES IN YOUR SERVICE, the sponsor is not disappointed. The
//   sponsor has a BLOOD CLAIM, which is not a policy disagreement and cannot
//   be settled with favour. The safest retainer in the game becomes the one
//   you cannot afford to spend.
//
// That is the whole design: the gift makes the early run easier and makes one
// specific death catastrophic, and the player who works out which retainer to
// keep out of the front rank has understood something the game never told
// them.
//
// ── AND IT INVERTS ────────────────────────────────────────────────────────
// Rise high enough and you outrank the house that was doing you a favour. The
// stipend does not stop; it changes meaning. What was patronage becomes a
// smaller house keeping in with a larger one, and the debt runs the other way.
// ============================================================================

/** How close the blood is. Order matters: closer is dearer and more dangerous. */
export const DEGREES = [
  {
    id: 'natural', name: 'natural child', closeness: 5,
    of: 'the acknowledged natural child of',
    note: 'Acknowledged, which is the expensive kind. He does not talk about it.',
  },
  {
    id: 'younger', name: 'younger sibling', closeness: 4,
    of: 'the youngest brother of',
    note: 'Sent to serve because there was nothing at home for a fourth son.',
  },
  {
    id: 'nephew', name: 'nephew', closeness: 3,
    of: 'the sister-son of',
    note: 'A sister-son, which in the halls is closer than a brother-son.',
  },
  {
    id: 'cousin', name: 'cousin', closeness: 2,
    of: 'a cousin of',
    note: 'Cousin enough to be owed something, distant enough to be sent away.',
  },
  {
    id: 'ward', name: 'former ward', closeness: 1,
    of: 'raised in the household of',
    note: 'No blood at all. Raised at their table, which the halls count as blood.',
  },
];

export const DEGREE_BY_ID = Object.fromEntries(DEGREES.map((d) => [d.id, d]));

/** One journey in forty. Rare enough to be a story, not a build. */
export const KINSHIP_ODDS = 40;

/**
 * Roll the kinship at the start of a journey. PURE — the caller supplies the
 * roll, so a harness can force both branches and nothing here is random.
 *
 * `houses` is the field of lords; the sponsor is drawn from the ones with real
 * power, because a footman related to a nobody is not a story.
 */
export function rollKinship(seed, houses = []) {
  const strong = houses.filter((h) => h && (h.power | 0) >= 12);
  if (!strong.length) return null;
  if ((seed % KINSHIP_ODDS) !== 0) return null;
  const degree = DEGREES[(seed >> 8) % DEGREES.length];
  const sponsor = strong[(seed >> 16) % strong.length];
  return {
    degree: degree.id,
    sponsorId: sponsor.id,
    sponsorName: sponsor.name || sponsor.house || 'the house',
    // Noble kin arrive funded. This lands in the retinue purse, not yours.
    purse: 40 + degree.closeness * 18,
    stipendsSent: 0,
    // Set when the kinsman dies in your service. It never clears.
    bloodClaim: false,
    known: false,       // whether YOU have been told yet
  };
}

/** Is this companion the kin? */
export function isKin(who, kin) {
  return !!(kin && who && who.kin === true);
}

/** The line the player finally reads, once. */
export function revealLine(who, kin) {
  if (!kin) return '';
  const d = DEGREE_BY_ID[kin.degree] || DEGREES[0];
  const name = (who && who.name) || 'your footman';
  return `${name} is ${d.of} ${kin.sponsorName}. ${d.note}`;
}

// ---------------------------------------------------------------------------
// THE STIPEND
// ---------------------------------------------------------------------------

/**
 * WHAT ARRIVES, AND TO WHOM.
 *
 * Three kinds, and the second axis is the interesting one: men may be sent to
 * the KINSMAN, to command himself, or to the CAVALIER, as a personal
 * retinue. A sponsor who sends men to his nephew is building his nephew; a
 * sponsor who sends them to you is buying you. Closer blood sends to the
 * kinsman; distant blood curries favour with the man in the saddle.
 */
export const STIPEND_KINDS = ['coin', 'gear', 'men'];

export function stipendDue(kin, planesDescended) {
  if (!kin || kin.bloodClaim) return false;
  const d = DEGREE_BY_ID[kin.degree] || DEGREES[0];
  // Closer blood remembers you more often. Every 4 planes at the closest,
  // every 8 at the most distant.
  const every = 9 - d.closeness;
  return planesDescended > 0 && (planesDescended % every) === 0;
}

/**
 * What this stipend IS. Pure; `roll` decides the kind, and the recipient
 * follows from the degree rather than from the roll — that is a rule about the
 * sponsor's character, not a coin toss.
 */
export function stipendOf(kin, roll, outranked = false) {
  if (!kin) return null;
  const d = DEGREE_BY_ID[kin.degree] || DEGREES[0];
  const kind = STIPEND_KINDS[roll % STIPEND_KINDS.length];
  // Close blood invests in the kinsman. Distant blood buys the cavalier.
  const to = d.closeness >= 3 ? 'kinsman' : 'cavalier';
  const scale = 1 + kin.stipendsSent * 0.15;
  const gift = {
    kind,
    to,
    // Once you outrank the sponsor the gift keeps coming and stops being a
    // favour: it is a smaller house keeping in with a larger one.
    tone: outranked ? 'courtesy' : 'patronage',
    coin: kind === 'coin' ? Math.round((30 + d.closeness * 12) * scale) : 0,
    men: kind === 'men' ? Math.min(3, 1 + Math.floor(d.closeness / 2)) : 0,
    gear: kind === 'gear' ? 1 + (d.closeness >= 4 ? 1 : 0) : 0,
  };
  gift.line = stipendLine(kin, gift);
  return gift;
}

function stipendLine(kin, g) {
  const who = g.to === 'kinsman' ? 'to your footman, by name' : 'to you, by name';
  const from = kin.sponsorName;
  if (g.tone === 'courtesy') {
    // v11.05 — my lady, when the rider is a woman (game sets kin.riderSex)
    if (g.kind === 'men') return `${from} sends ${g.men} more, ${who}. The rider who brought them called you "${kin.riderSex === 'f' ? 'my lady' : 'my lord'}" and meant it.`;
    if (g.kind === 'coin') return `${from} sends ${g.coin} in coin, ${who}, with the compliments of a house that used to be larger than yours.`;
    return `${from} sends gear ${who}. It is good gear, and it is a house keeping in with you.`;
  }
  if (g.kind === 'men') return `${from} sends ${g.men} ${g.men > 1 ? 'men' : 'man'}, ${who}. They were told whose they are before they were told where they were going.`;
  if (g.kind === 'coin') return `${from} sends ${g.coin} in coin, ${who}. No letter, which is itself a kind of letter.`;
  return `${from} sends gear ${who}, of a quality your muster has not seen.`;
}

// ---------------------------------------------------------------------------
// THE RAMIFICATIONS
// ---------------------------------------------------------------------------

/**
 * Does the sponsor stay out of a coalition against you?
 *
 * Only while the kinsman LIVES and there is no blood claim. `interregnum.js`
 * already honours `pact`; this is the same shape arriving from a different
 * direction, and deliberately so — a player who has learned what a pact does
 * has already learned this.
 */
export function sponsorStandsOff(kin, kinsmanAlive) {
  if (!kin || kin.bloodClaim) return false;
  return !!kinsmanAlive;
}

/**
 * THE LEVER. Other houses know whose nephew that is, and borrowed standing is
 * standing somebody else can talk about.
 *
 * Returns the points a rival may use against you at a parley or an assize —
 * a real cost, paid for a real benefit, and it grows with closeness because
 * the closer the blood the more obvious the leg-up.
 */
export function borrowedStanding(kin) {
  if (!kin) return 0;
  const d = DEGREE_BY_ID[kin.degree] || DEGREES[0];
  return d.closeness * 2;
}

/**
 * HE DIED IN YOUR SERVICE.
 *
 * Not a modifier. A blood claim: the sponsor's weight comes off your side of
 * every board and goes onto theirs, favour will not buy it back, and no pact
 * signed afterward covers it. This is the accurate ramification of accepting
 * the gift, and it is why the gift is worth having.
 */
export function kinsmanFell(kin) {
  if (!kin) return null;
  kin.bloodClaim = true;
  return {
    bloodClaim: true,
    line: `Word has gone to ${kin.sponsorName}. There is nothing to send now, and `
        + 'nothing they will accept. This is no longer about the Seat.',
  };
}

/** How the sponsor regards you, in one word, for the Great Game pane. */
export function sponsorStance(kin, kinsmanAlive, outranked = false) {
  if (!kin) return '';
  if (kin.bloodClaim) return 'blood claim';
  if (!kinsmanAlive) return 'waiting for word';
  return outranked ? 'courteous' : 'sponsoring';
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  const field = [
    { id: 'a', name: 'The Dunhallow Chapter', power: 20 },
    { id: 'b', name: 'The Mournhold Chapter', power: 14 },
    { id: 'c', name: 'a tiny house', power: 3 },
  ];

  // IT IS RARE, AND IT IS RARE THE SAME WAY EVERY TIME.
  let hits = 0;
  for (let s = 0; s < 4000; s++) if (rollKinship(s, field)) hits++;
  if (hits !== 100) problems.push(`kinship fired ${hits} times in 4000, wanted 100`);
  if (JSON.stringify(rollKinship(40, field)) !== JSON.stringify(rollKinship(40, field))) {
    problems.push('rollKinship is not pure');
  }
  if (rollKinship(0, [])) problems.push('a kinsman was related to nobody at all');
  if (rollKinship(0, [field[2]])) problems.push('the sponsor was a house with no power');

  const kin = rollKinship(0, field);
  if (!kin) { problems.push('the forced roll produced no kinship'); return problems; }

  // HE ARRIVES FUNDED, and it is real money.
  if (kin.purse <= 0) problems.push('a noble relative arrived with no money');
  if (kin.known) problems.push('the player was told at the start, which spoils it');
  if (kin.bloodClaim) problems.push('a fresh kinship already carried a blood claim');

  // THE SPONSOR STANDS OFF WHILE HE LIVES.
  if (!sponsorStandsOff(kin, true)) problems.push('the sponsor joined against you anyway');
  if (sponsorStandsOff(kin, false)) problems.push('a dead kinsman still restrained the sponsor');

  // AND THE STANDING IS BORROWED, WHICH COSTS.
  if (borrowedStanding(kin) <= 0) problems.push('borrowed standing is free, which is not borrowing');

  // STIPENDS ARRIVE ON A SCHEDULE THAT DEPENDS ON CLOSENESS.
  const close = { ...kin, degree: 'natural' };
  const far = { ...kin, degree: 'ward' };
  let nClose = 0, nFar = 0;
  for (let p = 1; p <= 24; p++) {
    if (stipendDue(close, p)) nClose++;
    if (stipendDue(far, p)) nFar++;
  }
  if (nClose <= nFar) problems.push('close blood does not remember you more often than distant');
  if (stipendDue(close, 0)) problems.push('a stipend arrived before the journey began');

  // CLOSE BLOOD BUILDS THE KINSMAN; DISTANT BLOOD BUYS THE CAVALIER.
  if (stipendOf(close, 2).to !== 'kinsman') problems.push('close blood did not invest in its own');
  if (stipendOf(far, 2).to !== 'cavalier') problems.push('distant blood did not court the rider');

  // ALL THREE KINDS OCCUR, AND MEN REALLY ARE MEN.
  const kinds = new Set();
  for (let r = 0; r < 6; r++) kinds.add(stipendOf(close, r).kind);
  if (kinds.size !== 3) problems.push(`only ${kinds.size} kinds of stipend can ever arrive`);
  const men = stipendOf(close, 2);
  if (men.kind === 'men' && men.men < 1) problems.push('a gift of men contained no men');
  for (let r = 0; r < 3; r++) {
    if (!stipendOf(close, r).line) problems.push('a stipend arrived with nothing said about it');
  }

  // OUTRANKING THE SPONSOR CHANGES THE MEANING, NOT THE FLOW.
  const proud = stipendOf(close, 0, true);
  if (proud.tone !== 'courtesy') problems.push('outranking the sponsor did not change the tone');
  if (proud.coin <= 0 && proud.men <= 0 && proud.gear <= 0) {
    problems.push('outranking the sponsor stopped the stipend, which it must not');
  }
  if (!/my lord|used to be larger|keeping in with/.test(proud.line + stipendOf(close, 2, true).line
      + stipendOf(close, 1, true).line)) {
    problems.push('the courteous stipend reads the same as the patronising one');
  }

  // AND THE DEATH IS TERMINAL.
  const doomed = rollKinship(0, field);
  const fell = kinsmanFell(doomed);
  if (!fell || !doomed.bloodClaim) problems.push('the kinsman died and nothing changed');
  if (sponsorStandsOff(doomed, true)) problems.push('a blood claim still restrained the sponsor');
  if (stipendDue(doomed, 4)) problems.push('a house with a blood claim kept sending gifts');
  if (sponsorStance(doomed, true) !== 'blood claim') problems.push('the pane does not show the claim');
  if (sponsorStance(kin, true, true) !== 'courteous') problems.push('the inverted stance is not shown');
  if (sponsorStance(null, true) !== '') problems.push('a run with no kinship still had a stance');

  // AND THE REVEAL SAYS WHOSE.
  const line = revealLine({ name: 'Wat' }, kin);
  if (!/Wat/.test(line) || !new RegExp(kin.sponsorName).test(line)) {
    problems.push('the reveal does not name both parties');
  }

  return problems;
}
