// ============================================================================
// THE OSTLERS' ALMANAC — the marginalia.
//
// ── WHAT THIS IS ───────────────────────────────────────────────────────────
// A non-infringing homage to the whole run of TSR's two house magazines, from
// the earliest issues onward — and specifically to the parts that were NOT the
// main prose: the cartoon page, the reader letters, the small ads, the
// footnotes, the editorial asides, and the recurring obsessions of the people
// who wrote them.
//
// Nothing here quotes, names or reproduces anything from those magazines. What
// is borrowed is the REGISTER — the specific comic voice those pages had:
//
//   · The new-monster article that is forty per cent stat-block and sixty per
//     cent grievance with how the last one was received.
//   · The economics piece on merchant guilds, tariffs and caravan bonds that
//     nobody asked for and that is secretly the best thing in the issue.
//   · The CAVALIER: a knightly class written with such rigid strictures that
//     the strictures became the joke. It had to charge. It could not retreat.
//     It had to go for the biggest thing in the room. It cared enormously about
//     lineage and horsemanship and it would tell you about both.
//     This game is, structurally, that joke taken seriously — so the Code below
//     is both a homage and an actual mechanic.
//   · The cartoon page, where the recurring gag was always, in the end, that it
//     is a fundamentally ridiculous thing to sit on a monster.
//
// ── HOW IT SURFACES ────────────────────────────────────────────────────────
//   THE CODE      — swearable strictures with real mechanical teeth (game.js)
//   THE ALMANAC   — deadpan mount entries, one rotated in per plane
//   THE TARIFF    — merchant-guild schedule of fees, surfaced by the Bureau
//   THE PANELS    — ASCII gag strips, on their own attract page
//   LOCAL PRIDE   — the Nine talking about themselves, and others about them
// ============================================================================

// ---------------------------------------------------------------------------
// I. THE CAVALIER'S CODE
//
// Sworn at a Guild Seat. Each stricture is a real constraint with a real score
// bonus, and each is written the way the original strictures were written: as
// though the author could not imagine anyone objecting.
// ---------------------------------------------------------------------------
export const CODE = [
  {
    id: 'never_retreat', name: 'The Stricture Of Advance',
    text: 'A cavalier does not withdraw. Having chosen a heading, one keeps it.',
    gloss: 'Break your heading fewer than 9 times on a plane.',
    bonus: 250,
    check: (run) => (run.headingBreaks || 0) < 9,
  },
  {
    id: 'greatest_first', name: 'The Stricture Of Precedence',
    text: 'A cavalier engages the most formidable adversary present. To do '
        + 'otherwise is to imply a preference, which is vulgar.',
    gloss: 'If a warden stands on the plane, fell it before taking the portal.',
    bonus: 400,
    check: (run) => !run.wardenPresent || run.wardenFelled,
  },
  {
    id: 'at_the_gallop', name: 'The Stricture Of Career',
    text: 'Magic taken at a walk is a confession. One casts at speed or one '
        + 'does not cast.',
    gloss: 'Never cast below speed 3 on this plane.',
    bonus: 300,
    check: (run) => (run.slowCasts || 0) === 0,
  },
  {
    id: 'the_beast_first', name: 'The Stricture Of The Stable',
    text: 'The mount eats before the rider, is groomed before the rider, and '
        + 'is spoken of before the rider. This is not sentiment. It is rank.',
    gloss: 'Do not let your mount drop below a quarter of its health.',
    bonus: 300,
    check: (run) => !run.mountCritical,
  },
  {
    id: 'no_hiding', name: 'The Stricture Of The Open Field',
    text: 'A cavalier does not skulk. Concealment is for persons with '
        + 'something to conceal, and they are usually merchants.',
    gloss: 'Spend no turn stationary on this plane.',
    bonus: 350,
    check: (run) => (run.stalledTurns || 0) === 0,
  },
  {
    id: 'lineage', name: 'The Stricture Of Provenance',
    text: 'One rides what one’s house rode. Novelty in a stable is a symptom.',
    gloss: 'Clear the plane on the mount you arrived with.',
    bonus: 200,
    check: (run) => !run.swappedMount,
  },

  // ═══════════════════════════════════════════════════════════════════════
  // THE WITHHELD SIX (v1.95)
  //
  // The Code has always had twelve Strictures. The Guild teaches six. These
  // are the others, struck from the Register at the first Unmaking because
  // each one asks a cavalier to do the very thing the Guild had ruled was
  // the cause of it.
  //
  // They are not heresies. They are STRICTURES — sworn the same way, scored
  // the same way, written in the same voice by the same author, who is still
  // unable to imagine anyone objecting. That is what makes them frightening:
  // the Guild did not lose an argument with a rebel. It lost one with itself,
  // and then filed the loss.
  //
  // Each contradicts exactly one taught Stricture. A Rider carrying all
  // twelve is carrying the contradiction, which is the whole point.
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'long_sight', name: 'The Stricture Of The Long Sight', withheld: true,
    contradicts: 'greatest_first',
    text: 'One engages what one can see, not merely what one can reach. The '
        + 'eye has precedence over the arm; it arrives first.',
    gloss: 'Fell a foe at four tiles or more with the Sunspear.',
    bonus: 300,
    check: (run) => (run.longKills || 0) > 0,
  },
  {
    id: 'made_ground', name: 'The Stricture Of The Made Ground', withheld: true,
    contradicts: 'no_hiding',
    text: 'The field is not given to a cavalier. It is made by one. A wall '
        + 'raised is not concealment; it is an opinion, expressed in ice.',
    gloss: 'Raise a Rimewall and take the portal without it being broken.',
    bonus: 300,
    check: (run) => (run.wallsRaised || 0) > 0 && !run.wallBroken,
  },
  {
    id: 'short_road', name: 'The Stricture Of The Short Road', withheld: true,
    contradicts: 'never_retreat',
    text: 'A heading is a promise to arrive, not a promise about the route. '
        + 'The dark is a road. It is simply not a road one discusses.',
    gloss: 'Nightstep at least twice on this plane.',
    bonus: 250,
    check: (run) => (run.nightsteps || 0) >= 2,
  },
  {
    id: 'green_hour', name: 'The Stricture Of The Green Hour', withheld: true,
    contradicts: 'the_beast_first',
    text: 'The beast is not a relic to be honoured. It is alive, and living '
        + 'things are owed repair. Grooming is not surgery.',
    gloss: 'Mend the mount while it stands below half health.',
    bonus: 300,
    check: (run) => (run.criticalMends || 0) > 0,
  },
  {
    id: 'patient_fire', name: 'The Stricture Of The Patient Fire', withheld: true,
    contradicts: 'at_the_gallop',
    text: 'Not every answer must be given at the gallop. Fire that waits is '
        + 'still fire, and it has the advantage of having been thought about.',
    gloss: 'Kill with a Pyre Seed that ripened after you had ridden on.',
    bonus: 350,
    check: (run) => (run.seedKills || 0) > 0,
  },
  {
    id: 'ninth_point', name: 'The Stricture Of The Ninth Point', withheld: true,
    contradicts: 'lineage',
    text: 'What unmakes a plane can be asked, once, to unmake what is on it '
        + 'instead. One does not inherit this. One decides it.',
    gloss: 'Empty a plane with a single Ninefold Answer.',
    bonus: 500,
    check: (run) => !!run.ninefoldCleared,
  },
];

/** The six the Guild will admit to. */
export const TAUGHT_CODE = CODE.filter((c) => !c.withheld);
/** The six it struck from the Register. */
export const WITHHELD_CODE = CODE.filter((c) => c.withheld);

/** A fresh per-plane tally for Code adjudication. */
export function freshCodeRun() {
  return {
    headingBreaks: 0, slowCasts: 0, stalledTurns: 0,
    swappedMount: false, mountCritical: false,
    // the Withheld Six keep their own tally
    longKills: 0, wallsRaised: 0, wallBroken: false, nightsteps: 0,
    criticalMends: 0, seedKills: 0, ninefoldCleared: false,
    wardenPresent: false, wardenFelled: false,
  };
}

/** Judge the sworn strictures. Returns { kept, broken, score }. */
export function adjudicate(sworn, run) {
  const kept = [], broken = [];
  let score = 0;
  for (const id of sworn || []) {
    const st = CODE.find((c) => c.id === id);
    if (!st) continue;
    if (st.check(run)) { kept.push(st); score += st.bonus; }
    else broken.push(st);
  }
  return { kept, broken, score };
}

// ---------------------------------------------------------------------------
// II. THE ALMANAC — mount entries, in the voice of a monster-article author
//     who has been asked to tone it down and has declined.
// ---------------------------------------------------------------------------
export const ALMANAC = [
  'On the Steppe Courser: "Reliable" is a word owners use about a horse they '
  + 'have stopped looking at. It has carried more riders to the Ninth than every '
  + 'winged thing in this Almanac combined. Correspondence on this point is closed.',

  'On winged mounts generally: the Guild reminds members that a mount which can '
  + 'fly can also decline to land, and that the schedule of fees for retrieval '
  + 'from altitude was revised upward last quarter for excellent reasons.',

  'On the Ember Nightmare: burns constantly. Burns the saddle, the barding, the '
  + 'stall, the adjacent stall, and once — memorably — the stable’s fire '
  + 'insurance documentation.',

  'On the Rime Elk: the antlers are not decorative and are not, whatever the '
  + 'Bureau’s form 12-B asserts, "removable for transport".',

  'On the Cloud Pegasus: builds speed magnificently and stops badly. Three of '
  + 'the four recorded fatalities were walls. The fourth was a different wall.',

  'On the Quivering Mount: several correspondents have written to ask whether '
  + 'it is alive. It has written back.',

  'On the Rust-Muzzle Mule: do not stable it in plate. Do not stable it near '
  + 'plate. Do not, as one member did, stable it IN a suit of plate.',

  'On the Cockatrice Cob: an excellent ride and a superb deterrent. Members are '
  + 'reminded that the deterrent does not distinguish between thieves and the '
  + 'member’s own family.',

  'On the Warhorse Emeritus: deaf, which the young riders find comic, right up '
  + 'until the horn sounds and it is the only animal on the field that does not '
  + 'flinch.',

  'On mount nomenclature: the Guild deprecates the practice of naming a mount '
  + 'after oneself. It is undignified, it confuses the register, and in the case '
  + 'of Ostler Vance it led directly to a duel with a horse.',

  'On the Tariff Drake: levies a duty on every plane crossed and remits it to '
  + 'itself. Three separate committees have found this irregular. The Drake has '
  + 'outlasted all three committees.',

  'On riding at speed: a cavalier at full career is, by the Guild’s own '
  + 'actuarial tables, safer than a cavalier standing still. The tables are '
  + 'correct and nobody believes them.',

  'On the practice of dismounting to fight: the Guild has no position on this '
  + 'because the Guild has never needed one. Nobody who does it writes in.',

  'On mounts of the Nine: provincial stock, undersized, unfashionable, and '
  + 'responsible for every stanchion ever loosened. Draw your own conclusions; '
  + 'the metropolitan chapters have drawn theirs and been wrong for nine '
  + 'centuries.',

  'On the Void Behemoth: it was at the bottom before the Seal. It permits a '
  + 'saddle. The Guild has elected not to enquire into why.',

  'On horsemanship examinations: the practical component was abolished in the '
  + 'ninth year of the current Registrar, following an incident, and replaced '
  + 'with a written paper, following the incident’s aftermath.',
];

// ---------------------------------------------------------------------------
// III. THE TARIFF — the merchant-guild economics article, as a fee schedule.
// ---------------------------------------------------------------------------
export const TARIFF = [
  ['Quarterage, per plane entered', 'assessed at the border, payable at the far side'],
  ['Bridle-duty', 'levied on the bridle, not the mount; a distinction with a history'],
  ['Provenance certification', 'one fee to certify, one to certify the certificate'],
  ['Caravan bond', 'refundable, in principle, at a window that has never been open'],
  ['Hoofprint levy', 'four per mount, or six for the Deep Loom Spider, pro rata'],
  ['Retrieval from altitude', 'revised upward last quarter; see the Almanac'],
  ['Stabling, per night', 'plus a surcharge if the mount is on fire, which is common'],
  ['Late-filing penalty', 'compounds daily, and predates the invention of the day'],
  ['Searchers’ audit', 'the audit is free; the searchers are not'],
  ['Appeal, lodging of', 'lodged at the appropriate window'],
  ['Appeal, hearing of', 'the appropriate window is not currently designated'],
  ['Fee for the schedule of fees', 'itemised overleaf, and on the overleaf’s overleaf'],
];

// ---------------------------------------------------------------------------
// IV. THE PANELS — the cartoon page.
//
// Two- and three-beat gag strips, drawn in ASCII, in the tradition of the
// magazine back pages where the joke was always ultimately that it is absurd
// to sit on a monster. Rendered by drawPanelsSplash() in game.js.
// ---------------------------------------------------------------------------
export const PANELS = [
  {
    title: 'AT THE REQUISITION WINDOW',
    beats: [
      ['A rider, hopeful.', 'I should like a mount.'],
      ['The clerk, without looking up.', 'Form 12-B. In triplicate.'],
      ['Later. Much later. The rider has aged.', 'I have brought the triplicate.'],
      ['The clerk, still not looking up.', 'The form was superseded. Form 12-C.'],
    ],
  },
  {
    title: 'THE STRICTURE OF ADVANCE',
    beats: [
      ['Two cavaliers, facing a very large thing.', 'We should withdraw.'],
      ['The other, consulting a small book.', 'We are not permitted to withdraw.'],
      ['The very large thing, politely.', 'I could withdraw, if it helps.'],
      ['Both cavaliers, in unison.', 'It does not help. It is not the same.'],
    ],
  },
  {
    title: 'A NOTE ON THE RUST-MUZZLE MULE',
    beats: [
      ['A stablehand, proudly.', 'She has eaten nothing all week.'],
      ['The ostler, looking around.', 'Where is the east wing.'],
    ],
  },
  {
    title: 'LOCAL PRIDE',
    beats: [
      ['A metropolitan ostler.', 'And you are from… the Nine? How charming.'],
      ['The rider, evenly.', 'Yes.'],
      ['The ostler.', 'Nine whole planes. However do you fill the time.'],
      ['The rider.', 'We hold up your ceiling.'],
    ],
  },
  {
    title: 'HORSEMANSHIP, PRACTICAL COMPONENT',
    beats: [
      ['The examiner.', 'Demonstrate a controlled halt.'],
      ['The candidate, at full career, receding.', 'I AM DEMONSTRATING'],
      ['The examiner, writing.', 'Pass. Regrettably.'],
    ],
  },
  {
    title: 'THE QUIVERING MOUNT',
    beats: [
      ['A buyer, cautiously.', 'Is it… alive?'],
      ['The seller.', 'It is a very good question.'],
      ['The mount.', 'It is a rude question.'],
    ],
  },
  {
    title: 'ON PROVENANCE',
    beats: [
      ['A cavalier, at length, about lineage.', '…and my house has ridden greys for nine generations.'],
      ['A second cavalier.', 'What happened in the tenth?'],
      ['The first, after a pause.', 'We are IN the tenth.'],
    ],
  },
  {
    title: 'THE APPROPRIATE WINDOW',
    beats: [
      ['A rider.', 'Which window is the appropriate window?'],
      ['A clerk.', 'That is a matter for the appropriate window.'],
      ['The rider.', 'Which is?'],
      ['The clerk, closing the shutter.', 'Not this one.'],
    ],
  },
];

// ---------------------------------------------------------------------------
// V. LOCAL PRIDE — the Nine on the subject of themselves, and the Outer
//    Eighteen on the subject of the Nine. Rotated into arrival banners.
// ---------------------------------------------------------------------------
export const HOME_PRIDE = [
  'Nine planes. Small ones. Ours.',
  'You will not find better grazing in the whole multiverse, and people have looked.',
  'Everyone here can name all nine. Elsewhere they cannot name one.',
  'The Guild chapter here is older than the Guild. This is disputed, locally, with heat.',
  'They say the Nine are a backwater. They say it from further out than we can see.',
  'Nine planes, nine stanchions, one very tired local chapter.',
  'A rider of the Nine can ride anything. There is not much choice at home.',
];

export const OUTER_CONDESCENSION = [
  'Somebody asks which of the Nine you are from, and does not wait for the answer.',
  'They have heard of the Nine here. They think it is a kind of cheese.',
  'The chapter house here has a map of the multiverse. The Nine are under the frame.',
  'A metropolitan ostler admires your horse in the way one admires a well-kept pony.',
  'Nobody out here has ever needed to know what a stanchion is.',
  'The Guild here files the Nine under "provincial: minor". The folder is thin.',
  'They ask, kindly, whether you would like a real mount. The kindness is the worst part.',
];

// ---------------------------------------------------------------------------
export function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }
