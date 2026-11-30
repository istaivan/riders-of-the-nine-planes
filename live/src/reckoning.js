// ============================================================================
// THE RECKONING — the flow that carries a backstory from crawl to coda.
//
// ── THE PROBLEM THIS SOLVES ─────────────────────────────────────────────────
// Rolling an origin and a provenance is decoration unless the run does
// something with them. A backstory that never comes back is a costume. So the
// run now has a THREAD with three beats and a shape:
//
//     PROLOGUE   depth 1      the crawl: who you are, whose horse that is
//     PRESSING   depth 3–7    it comes back. "The King wants his mount back."
//     CODA       the Seal     it resolves, one way or the other
//
// ── HOW IT IS PACED ─────────────────────────────────────────────────────────
// Each provenance carries a `claim` weight (0–5). Pressure accrues with depth
// and with the things that make a rider conspicuous — felling a warden,
// loosening a stanchion — because a claimant does not come for a nobody, he
// comes for someone the heralds have started naming. When pressure crosses a
// threshold the beat fires as an overlay, using the same proven pattern as
// the in-saddle command plates: set an object, any key dismisses.
//
// ── THE WIRE INTO THE GREAT GAME ────────────────────────────────────────────
// A claim is not narration. When it is pressed, the CLAIMANT is a real lord
// out of `greatgame.js`, and pressing costs the board: the claimant gains
// power and favour (they have publicly asserted a right and been seen to),
// and their nearest rival loses ground, exactly as every other influence
// event in that system works. Your horse is a move in the 4X you are not
// playing.
//
// ── AND IT CAN ROLL NOTHING ─────────────────────────────────────────────────
// `claim: 0` — NO STRINGS ATTACHED — never fires a pressing, and its coda
// says so plainly. That is not a missing feature. It is the control case that
// lets the other nineteen mean something.
//
// Additive: no rule, stat, or cost changes. The thread narrates and nudges
// the Great Game, which was already moving on its own.
// ============================================================================

export const RECKONING_DIR = 'polyasset/reckoning/';
export const PROLOGUE_DIR = 'polyasset/prologue/';

// provenance id -> the scene that comes for you, and what it costs the board.
export const PRESSINGS = {
  godstable: { file: 'steward-arrives', title: 'A STEWARD ARRIVES',
    body: 'He does not accuse. He asks, very politely, where you got it, and '
        + 'writes the answer down. He has asked before, on other planes, and '
        + 'the book is nearly full.' },
  soldtwice: { file: 'second-receipt', title: 'A SECOND RECEIPT',
    body: 'A woman produces a bill of sale in the same hand as yours, for the '
        + 'same beast, dated eleven days earlier. She is not angry. She is '
        + 'already at the Seat filing.' },
  seconded: { file: 'writ-replevin', title: 'WRIT OF REPLEVIN',
    body: 'The review has concluded. It concluded some time ago. The beast is '
        + 'Guild property and a clerk has been sent the distance of four '
        + 'planes to say so to your face.' },
  warprize: { file: 'false-blazon', title: 'BLAZONED WRONGLY',
    body: 'A herald cries your arms at the Seat with one charge altered. It is '
        + 'not an error. Both houses that lost this beast are watching to see '
        + 'whether you correct him.' },
  'olderthanpapers': { file: 'old-groom', title: 'AN OLD GROOM',
    body: 'He puts a hand on its neck without asking and it lets him. He says '
        + 'a name. The beast turns its head. He says nothing else and will not '
        + 'meet your eye.' },
  'tyrant-mares': { file: 'bloodline-claimed', title: 'THE STUD BOOK',
    body: 'The line is documented back nine generations to a stable everyone '
        + 'agreed to stop mentioning. Somebody kept the book, and somebody has '
        + 'now read it aloud.' },
  wavehorse: { file: 'water-calls', title: 'THE WATER CALLS',
    body: 'It stands at the shallows and will not be led. Something under the '
        + 'surface is patient about this in a way that animals are not.' },
  eightgait: { file: 'true-name', title: 'A NAME SPOKEN',
    body: 'A scholar counts the gaits aloud, gets to eight, and says a word '
        + 'that is not in the Almanac. The beast answers to it. You did not.' },
  salvage: { file: 'muster-summons', title: 'THE MUSTER',
    body: 'A summons arrives for a beast of this description, by its old '
        + 'muster-number, to a war that has not stopped since you found it '
        + 'loose on that field.' },
  bequest: { file: 'heir-contests', title: 'THE HEIR',
    body: 'The knight had a daughter. She does not dispute that he gave it to '
        + 'you. She disputes that it was his to give.' },
  'outran-sun': { file: 'sun-remembers', title: 'THE SUN REMEMBERS',
    body: 'The sealed record is opened by someone with the standing to open '
        + 'it. What was in it is now a matter the Order considers its own.' },
  debt: { file: 'debt-called', title: 'THE COLLATERAL',
    body: 'The debt was never yours. The collateral, unfortunately, is under '
        + 'you, and the creditor has finally found which plane it is on.' },
  itchose: { file: 'order-relic', title: 'A RELIC, THEY SAY',
    body: 'The Order rules that a beast which chooses is not a beast but an '
        + 'instrument of the Seal, and instruments are not privately held.' },
  badstar: { file: 'pattern-noticed', title: 'A CLERK NOTICES',
    body: 'The withdrawn almanac for the night it was foaled has surfaced in '
        + 'an audit. A junior clerk has drawn a line between two facts and is '
        + 'pleased with himself.' },
  changeling: { file: 'night-claim', title: 'QUIETLY, AT NIGHT',
    body: 'Someone comes for it in the dark, without a writ, and leaves when '
        + 'you wake. Nothing is taken. The point was that they could have.' },
  stranded: { file: 'water-calls', title: 'THE GATE THAT CLOSED',
    body: 'It stands facing where the gate was, at the hour the gate used to '
        + 'open, and something on the far side is still trying.' },
  'papers-lost': { file: 'papers-found', title: 'THE PAPERS, FOUND',
    body: 'The Bureau has located the file it did not admit losing. It is '
        + 'thinner than it should be, and what is missing is the part that '
        + 'said the beast was yours.' },
  atlaw: { file: 'rival-presses', title: 'THE LOSING PARTY',
    body: 'They cannot appeal the judgment. They can, and do, mention it to a '
        + 'lord who dislikes your patron, at a dinner, lightly.' },
  nightmare: { file: 'night-claim', title: 'IT STILL FOLLOWS',
    body: 'You saddled it to stop it appearing where you slept. It has begun '
        + 'appearing there again, saddled, while you are awake.' },
  // claim 0 — the control case. Never fires.
  nostrings: null,
};

// ---------------------------------------------------------------------------
// THE CHOICE — a pressing is not a slide, it is a fork with teeth on both sides.
//
//   YIELD   You give the beast up at the next Seat. The claimant is satisfied
//           and SAYS SO publicly, which is worth something: his people ride
//           with you a while out of plain courtesy, and the board moves his
//           way. You keep your skin and lose your horse's name.
//   REFUSE  His posse is already on the plane. They come now. Survive it and
//           the ones who were only ever following orders are IMPRESSED —
//           somebody rides out of that fight on your side.
//
// Both outcomes give and take. That is the entire point: this is a game about
// a bureaucracy, and in a bureaucracy compliance is cheap and expensive in
// different currencies than defiance is.
// ---------------------------------------------------------------------------

/** The posse. Scaled by claim weight, drawn from the plane's own roster. */
export const POSSE = {
  count: (claim, depth) => Math.max(2, Math.round(claim * 0.9 + depth * 0.4)),
  // preferred types, in order; the caller falls back to the plane roster
  types: ['brigand', 'tollman', 'auditor', 'chainwarden', 'clerkwraith'],
  scale: 1.15,      // they are picked men
};

/** Who rides out of it with you, by branch. */
export const ESCORT = {
  yield: ['herald', 'underclerk', 'quartermaster'],
  refuse: ['outrider', 'sergeant', 'houndmaster', 'pikeman'],
};

export const CHOICE = {
  prompt: 'Y — YIELD THE BEAST     R — REFUSE',
  yield: {
    log: 'You agree to yield the beast at the next Seat. It is written down.',
    favour: 12, power: 10,
    note: 'The claimant is satisfied, and is seen to be satisfied.',
  },
  refuse: {
    log: 'You refuse. The clerk writes that down too, and steps well back.',
    favour: -6, power: -4,
    note: 'A claim refused in the open is a claim the whole March hears about.',
  },
};

// ---------------------------------------------------------------------------
// GEAR — the other half of the fork. Tabletop has always paid out a claim in
// kit: a sword pressed on you to buy your silence, or a fetter you cannot get
// off. Both branches give and take, in objects as well as in favour.
//
// The boon items are real `makeItem` rolls, re-stamped with a name that says
// where they came from. The curses are minted here because the kit system had
// no notion of a cursed item before this — `cursed: true` items refuse to
// come off outside a Guild Seat, and carry negative bonuses openly.
// ---------------------------------------------------------------------------

export const THREAD_GEAR = {
  // YIELD — he is generous in victory, and generosity is a kind of receipt.
  yield: {
    boon: { slotType: 'charm', prefix: 'Composition',
      note: 'Given "in composition of the matter". Accepting it is, legally, '
          + 'an admission — which is why it is so good.' },
    curse: {
      name: 'the Bond of Composition', glyph: '&', color: '#8a7f6a',
      slotType: 'charm', kind: 'charm', cursed: true,
      bonuses: { mom: -1 },
      note: 'A settlement carries terms. It rides heavier than it looks and '
          + 'a Seat is the only place it comes off.',
    },
  },
  // REFUSE — you kept the beast. The claimant keeps his temper, and his clerk.
  refuse: {
    boon: { slotType: 'weapon', prefix: 'Contested',
      note: 'Taken off the field after the claim was refused. Nobody has '
          + 'asked for it back, which is not the same as it being yours.' },
    curse: {
      name: 'the Ball and Writ', glyph: '0', color: '#6a6f78',
      slotType: 'shoes', kind: 'shoes', cursed: true,
      bonuses: { mom: -2, ac: 1 },
      note: 'A refused claim is not a closed claim. The clerk fixes the writ '
          + 'to your stirrup and the iron with it. Heavy, and it does not '
          + 'come off on the road.',
    },
  },
};

export const CODAS = {
  yielded: { title: 'THE BEAST IS YIELDED',
    body: 'You hand over the reins at a Seat, before witnesses, and sign where '
        + 'the clerk indicates. The file closes cleanly. Everyone behaves '
        + 'extremely well and it is the worst afternoon of your life.' },
  held: { title: 'THE CLAIM FAILS',
    body: 'The claim is heard and dismissed on a technicality nobody expected '
        + 'to matter. The beast is yours in law as well as in fact. The '
        + 'claimant congratulates you and means about half of it.' },
  unresolved: { title: 'THE MATTER IS ADJOURNED',
    body: 'The Seal breaks before the claim is heard. The file remains open, '
        + 'which in this Guild is a kind of immortality.' },
  none: { title: 'NOBODY CAME',
    body: 'You bought a horse. You rode it across nine planes and broke the '
        + 'Seal on it, and at no point did anyone appear to say it was theirs. '
        + 'The papers were simply in order. It does happen.' },
};

/** Fresh thread state for a run. */
export function freshThread(origin) {
  const claim = (origin && origin.provenance && origin.provenance.claim) || 0;
  return {
    claim,
    pressure: 0,
    shown: { prologue: false, pressing: false, coda: false },
    claimantId: null,
    outcome: null,
  };
}

/** Conspicuousness raises pressure. A claimant comes for a name, not a nobody. */
export const PRESSURE = { plane: 1, warden: 3, stanchion: 4, secret: 0.5, stair: 2 };

export function addPressure(thread, kind, magnitude = 1) {
  if (!thread || !thread.claim) return thread;
  thread.pressure += (PRESSURE[kind] || 1) * magnitude;
  return thread;
}

/** Does the pressing fire now? Higher claim = comes sooner. */
export function pressingDue(thread, depth) {
  if (!thread || !thread.claim) return false;
  if (thread.shown.pressing) return false;
  if (depth < 3) return false;                 // never before the third plane
  const threshold = 14 - thread.claim * 1.6;   // claim 5 -> 6, claim 1 -> 12.4
  return thread.pressure >= threshold;
}

export function sceneFor(origin) {
  const id = origin && origin.provenance && origin.provenance.id;
  return (id && PRESSINGS[id]) || null;
}

export function codaFor(thread) {
  if (!thread || !thread.claim) return CODAS.none;
  if (!thread.shown.pressing) return CODAS.unresolved;
  return thread.outcome === 'yielded' ? CODAS.yielded : CODAS.held;
}
