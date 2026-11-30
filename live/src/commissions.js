// ============================================================================
// COMMISSIONS — work that comes to you because of who rides with you.
//
// v4.30, and it is the third half of the retinue-magic report:
//
//   *"let them randomly cast these spells in a way that solves auto-quests the
//    cavalier can't solve on their own, also this means other NPCs know his
//    -team- has the weird spells so some new work comes the cavalier's way!
//    and let that work scale with social rank"*
//
// ── WHY THIS IS THE INTERESTING HALF ──────────────────────────────────────
// Giving followers spells makes the party stronger. Making the WORLD NOTICE
// makes the party a REPUTATION, and a reputation is the only thing in this
// game that turns into station. It is also the exact shape of the ascent
// ladder the design has been building toward since v3.30: you stop being a
// rider who does things and become a rider whom things are brought to.
//
// The chain is:
//
//   a follower's school solves something the cavalier could not
//        -> somebody sees it, or hears of it
//             -> a COMMISSION arrives, addressed to the school and not to you
//                  -> taking it raises standing, which raises the rank
//                       -> which raises the class of commission that arrives
//
// The last arrow is what "scale with social rank" means, and it has to be
// real: a hedge-rider gets asked to find a lost mule and a marcher-lord gets
// asked to certify a border. Same schools, different worlds.
//
// ── AND THE OBSTACLES ARE REAL OBSTACLES ──────────────────────────────────
// "Auto-quests the cavalier can't solve on their own" is the load-bearing
// clause. A commission that the rider could have done anyway is flavour. Each
// one below names an OBSTACLE that the cavalier's own six spells cannot touch:
// a sealed writ (no lane will open it), a beast that will not be fought (no
// charge helps), a name struck from a roll (nothing physical restores it), a
// dark that is not darkness. The school is the key, and without the right
// person in the riding the commission simply cannot be taken.
// ============================================================================

/**
 * THE RANKS a commission can be pitched at, low to high.
 *
 * Mirrors `RUNGS` in folk.js and the ascent's own ladder. The point of the
 * ladder here is that the SAME school is asked for very different things.
 */
export const BANDS = ['hedge', 'sworn', 'household', 'seated', 'lordly'];

export function bandForRung(rung) {
  const n = Math.max(0, rung | 0);
  if (n >= 5) return 'lordly';
  if (n >= 4) return 'seated';
  if (n >= 3) return 'household';
  if (n >= 1) return 'sworn';
  return 'hedge';
}

/**
 * THE BOOK OF COMMISSIONS.
 *
 * Keyed by SCHOOL, then banded by rank. `obstacle` is the thing the cavalier
 * cannot do; `solves` is what the school does about it; `worth` scales.
 */
export const BOOK = {
  chirurgy: [
    { band: 'hedge', title: 'the drover’s hand',
      obstacle: 'A crush injury nobody in the parish can set.',
      solves: 'She takes the hurt into herself, as she always does.',
      worth: { coin: 4, standing: 2 } },
    { band: 'sworn', title: 'the winter ward',
      obstacle: 'Half a hamlet down with the same thing and no licensed hand within four days’ ride.',
      solves: 'Four nights of it, and she is a fortnight recovering.',
      worth: { coin: 9, standing: 5 } },
    { band: 'household', title: 'the heir',
      obstacle: 'A house’s only child, and the Guild physician has already been paid to fail.',
      solves: 'She does it anyway, and somebody powerful now owes somebody powerless.',
      worth: { coin: 18, standing: 9, favour: 2 } },
    { band: 'seated', title: 'the sworn body',
      obstacle: 'A lord who cannot be seen to be ill, and cannot be seen to be treated.',
      solves: 'Quietly, at night, with no entry made anywhere.',
      worth: { coin: 30, standing: 12, favour: 4 } },
    { band: 'lordly', title: 'the assize’s own',
      obstacle: 'The Assize wants a surgeon who will not talk, for a patient who does not exist.',
      solves: 'She does not ask. That is the qualification.',
      worth: { coin: 55, standing: 18, favour: 6 } },
  ],
  precedent: [
    { band: 'hedge', title: 'the disputed hedge',
      obstacle: 'Two farmers, one boundary, and a writ nobody present can read.',
      solves: 'He reads it aloud in the correct forms and the argument stops.',
      worth: { coin: 3, standing: 3 } },
    { band: 'sworn', title: 'the struck name',
      obstacle: 'A name struck from a roll. No charge, no blade and no fire puts it back.',
      solves: 'He cites the precedent that says it was never lawfully struck.',
      worth: { coin: 7, standing: 6 } },
    { band: 'household', title: 'the sealed writ',
      obstacle: 'A writ sealed against opening, on a door that cannot be broken.',
      solves: 'He does not open it. He establishes that it does not apply.',
      worth: { coin: 15, standing: 10, favour: 2 } },
    { band: 'seated', title: 'the contested descent',
      obstacle: 'Two houses, one seat, and both genealogies are true.',
      solves: 'He finds the third genealogy, which is older and worse for everybody.',
      worth: { coin: 26, standing: 14, favour: 4 } },
    { band: 'lordly', title: 'the border certified',
      obstacle: 'A border nobody has surveyed since the Seal, and two armies waiting on the answer.',
      solves: 'He certifies it. Armies go home because of a piece of paper.',
      worth: { coin: 48, standing: 22, favour: 7 } },
  ],
  lamplight: [
    { band: 'hedge', title: 'the lost lane',
      obstacle: 'A track that is on no map and that three people have failed to find.',
      solves: 'He finds it in the dark, which is the only condition it shows in.',
      worth: { coin: 3, standing: 2 } },
    { band: 'sworn', title: 'the false wall',
      obstacle: 'A cellar a hand’s breadth shorter inside than out.',
      solves: 'He holds the lamp up and stops pretending it is a wall.',
      worth: { coin: 8, standing: 4 } },
    { band: 'household', title: 'the buried yard',
      obstacle: 'A chapter house that has lost its own undercroft.',
      solves: 'It was never lost. It was simply never lit.',
      worth: { coin: 16, standing: 8, favour: 1 } },
    { band: 'seated', title: 'the dark that is not darkness',
      obstacle: 'A stretch of a plane where light arrives and nothing is revealed.',
      solves: 'He walks into it with the long lamp and walks out again.',
      worth: { coin: 28, standing: 13, favour: 3 } },
    { band: 'lordly', title: 'the ninth stanchion’s shadow',
      obstacle: 'Something the Assize will not name is standing where nobody can see it.',
      solves: 'He sees it. He is not thanked, and he is paid a great deal.',
      worth: { coin: 50, standing: 20, favour: 6 } },
  ],
  ironwork: [
    { band: 'hedge', title: 'the lame team',
      obstacle: 'Four beasts, all shod wrong by the same man.',
      solves: 'He reshoes them cold, which should not be possible.',
      worth: { coin: 4, standing: 2 } },
    { band: 'sworn', title: 'the ford crossing',
      obstacle: 'A ford that eats shoes, and a train that has to cross it.',
      solves: 'He shoes the whole train for it before they set out.',
      worth: { coin: 9, standing: 4 } },
    { band: 'household', title: 'the household’s stable',
      obstacle: 'Forty horses and a farrier who has just been dismissed for cause.',
      solves: 'A week of it. The house notices who fixed the thing quietly.',
      worth: { coin: 17, standing: 8, favour: 2 } },
    { band: 'seated', title: 'the barding of a hall',
      obstacle: 'Tack for a hall’s riding, and nobody within a plane who can work the plate.',
      solves: 'He works it. Slowly, and it will outlast the hall.',
      worth: { coin: 29, standing: 12, favour: 3 } },
    { band: 'lordly', title: 'the imperial train',
      obstacle: 'A train that must not stop, and cannot be stopped to be shod.',
      solves: 'He does it moving. Nobody has done that since the Seal.',
      worth: { coin: 52, standing: 19, favour: 6 } },
  ],
  beastspeech: [
    { band: 'hedge', title: 'the thing in the fold',
      obstacle: 'Something is taking lambs and it will not be fought.',
      solves: 'She talks to it. It leaves. Nobody enjoys watching this.',
      worth: { coin: 4, standing: 3 } },
    { band: 'sworn', title: 'the emptied kennels',
      obstacle: 'A house’s hounds have all gone silent and will not eat.',
      solves: 'She asks them why, and then tells the house, who wish she had not.',
      worth: { coin: 8, standing: 5 } },
    { band: 'household', title: 'the beast on the road',
      obstacle: 'Something large sitting across a trade road that no charge has shifted.',
      solves: 'It was waiting to be asked. That is all it was ever waiting for.',
      worth: { coin: 16, standing: 9, favour: 2 } },
    { band: 'seated', title: 'the hall’s own',
      obstacle: 'A lord’s mount that will not be ridden by the lord.',
      solves: 'She finds out what it thinks of him, and does not repeat all of it.',
      worth: { coin: 27, standing: 13, favour: 4 } },
    { band: 'lordly', title: 'the drove of the ninth',
      obstacle: 'Something is moving between planes and nobody can say what it wants.',
      solves: 'She rides out to meet it. She comes back.',
      worth: { coin: 51, standing: 21, favour: 6 } },
  ],
  hedgecraft: [
    { band: 'hedge', title: 'the souring well',
      obstacle: 'A well gone bad in a way that is not chemistry.',
      solves: 'Whatever came out of the satchel that morning turned out to fit.',
      worth: { coin: 3, standing: 2 } },
    { band: 'sworn', title: 'the clinging weather',
      obstacle: 'Weather that has stopped over one field and will not move on.',
      solves: 'He unpicks it. He could not do it again and says so.',
      worth: { coin: 7, standing: 4 } },
    { band: 'household', title: 'the locked season',
      obstacle: 'An orchard that has not changed since the Seal.',
      solves: 'One cantrip, correctly guessed, on the third attempt.',
      worth: { coin: 14, standing: 7, favour: 1 } },
    { band: 'seated', title: 'the hall’s bad year',
      obstacle: 'Everything a house owns is going wrong at once and no ward reads.',
      solves: 'He improvises for a fortnight. Most of it works.',
      worth: { coin: 25, standing: 11, favour: 3 } },
    { band: 'lordly', title: 'the unpicking',
      obstacle: 'Something the Chancery wove and can no longer undo.',
      solves: 'He undoes it with a scrap of hedge-magic and is never thanked in writing.',
      worth: { coin: 46, standing: 18, favour: 5 } },
  ],
  plainsong: [
    { band: 'hedge', title: 'the long haul',
      obstacle: 'A carting crew that cannot make the pass before the light goes.',
      solves: 'He sings them over it. They arrive, and do not know why.',
      worth: { coin: 3, standing: 2 } },
    { band: 'sworn', title: 'the failing muster',
      obstacle: 'A muster losing men faster than it can swear them.',
      solves: 'Three nights of airs and the desertions stop.',
      worth: { coin: 8, standing: 5 } },
    { band: 'household', title: 'the funeral',
      obstacle: 'A house that cannot be got through a burial without a fight breaking out.',
      solves: 'He holds the room with one long note. Nobody swings.',
      worth: { coin: 15, standing: 9, favour: 2 } },
    { band: 'seated', title: 'the treaty table',
      obstacle: 'Two houses at a table who will not sit while the other is speaking.',
      solves: 'He plays under both of them until they forget to be angry.',
      worth: { coin: 27, standing: 12, favour: 4 } },
    { band: 'lordly', title: 'the coronation air',
      obstacle: 'A seating that everyone present intends to disrupt.',
      solves: 'One air, unbroken, for the whole of it. It is remembered for a century.',
      worth: { coin: 49, standing: 20, favour: 6 } },
  ],
};

/**
 * WHAT WORK IS AVAILABLE, given who actually rides with you and how high you
 * have climbed.
 *
 * `schools` — the set of traditions present in the riding. Without the person,
 * the commission does not appear at all: it is addressed to the SCHOOL, and a
 * commission you cannot possibly take is not an opportunity, it is a taunt.
 */
export function offersFor(schools, rung, seen = []) {
  const band = bandForRung(rung);
  const bandIdx = BANDS.indexOf(band);
  const have = schools instanceof Set ? schools : new Set(schools || []);
  const done = new Set(seen);
  const out = [];
  for (const school of have) {
    const list = BOOK[school];
    if (!list) continue;
    for (const c of list) {
      const idx = BANDS.indexOf(c.band);
      // Your own band, and the one below — a lord is still offered household
      // work, at a discount in standing, because the world does not re-sort
      // itself the instant you are seated.
      if (idx > bandIdx || idx < bandIdx - 1) continue;
      const id = `${school}:${c.title}`;
      if (done.has(id)) continue;
      out.push(Object.assign({}, c, {
        id, school,
        beneath: idx < bandIdx,
        worth: idx < bandIdx
          ? { coin: Math.max(1, Math.round(c.worth.coin * 0.5)),
              standing: Math.max(1, Math.round(c.worth.standing * 0.4)),
              favour: c.worth.favour }
          : c.worth,
      }));
    }
  }
  return out;
}

/**
 * ONE OFFER, chosen deterministically. The world brings work at intervals; it
 * does not hand you a menu.
 */
export function drawOffer(schools, rung, seen, roll) {
  const list = offersFor(schools, rung, seen);
  if (!list.length) return null;
  return list[Math.abs(roll | 0) % list.length];
}

/** How the messenger puts it. The school is named; you are not, yet. */
export function heraldedAs(offer, riderName) {
  if (!offer) return '';
  const who = riderName || 'a rider';
  return `They did not ask for ${who}. They asked whether the riding with the `
       + `${offer.school} in it had come this way. — ${offer.title}: ${offer.obstacle}`;
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];

  // EVERY SCHOOL IN THE BOOK COVERS THE WHOLE LADDER. A school with only
  // hedge work stops mattering the moment you are seated, which is the exact
  // opposite of "let that work scale with social rank".
  for (const [school, list] of Object.entries(BOOK)) {
    const bands = new Set(list.map((c) => c.band));
    for (const b of BANDS) {
      if (!bands.has(b)) problems.push(`${school} has no ${b} work`);
    }
    for (const c of list) {
      if (!c.obstacle) problems.push(`${school}/${c.title} names no obstacle`);
      if (!c.solves) problems.push(`${school}/${c.title} says nothing about how`);
      if (!(c.worth.coin > 0) || !(c.worth.standing > 0)) {
        problems.push(`${school}/${c.title} pays nothing`);
      }
    }
    // And the ladder must actually climb.
    const byBand = BANDS.map((b) => list.find((c) => c.band === b));
    for (let i = 1; i < byBand.length; i++) {
      if (!(byBand[i].worth.coin > byBand[i - 1].worth.coin)) {
        problems.push(`${school} pays no better at ${BANDS[i]} than at ${BANDS[i - 1]}`);
      }
      if (!(byBand[i].worth.standing > byBand[i - 1].worth.standing)) {
        problems.push(`${school} is worth no more standing at ${BANDS[i]}`);
      }
    }
  }

  // NO PERSON, NO WORK. A commission addressed to a school you do not have is
  // a taunt, and must not be offered at all.
  if (offersFor([], 3).length) problems.push('work arrived for a riding with nobody in it');
  if (offersFor(['chirurgy'], 3).some((o) => o.school !== 'chirurgy')) {
    problems.push('work arrived for a school not present in the riding');
  }

  // AND IT SCALES. A hedge-rider is asked to set a hand; a lord is asked for
  // something the Assize will not put in writing.
  {
    const low = offersFor(['chirurgy'], 0);
    const high = offersFor(['chirurgy'], 5);
    if (!low.length || !high.length) problems.push('a school offered nothing at some rank');
    else {
      const lowBest = Math.max(...low.map((o) => o.worth.coin));
      const highBest = Math.max(...high.map((o) => o.worth.coin));
      if (!(highBest > lowBest * 3)) {
        problems.push(`lordly work pays ${highBest} against a hedge-rider's ${lowBest}`);
      }
      if (low.some((o) => o.band === 'lordly')) {
        problems.push('a hedge-rider was offered the Assize’s own work');
      }
    }
  }

  // THE BAND BELOW IS STILL OFFERED, AND AT A DISCOUNT. The world does not
  // re-sort itself the instant you are seated.
  {
    const seated = offersFor(['precedent'], 4);
    const beneath = seated.filter((o) => o.beneath);
    if (!beneath.length) problems.push('a seated rider was offered nothing beneath them');
    else {
      const raw = BOOK.precedent.find((c) => c.title === beneath[0].title);
      if (!(beneath[0].worth.standing < raw.worth.standing)) {
        problems.push('work beneath your station paid full standing');
      }
    }
  }

  // WORK ALREADY DONE DOES NOT COME BACK.
  {
    const first = offersFor(['lamplight'], 2);
    const again = offersFor(['lamplight'], 2, [first[0].id]);
    if (again.some((o) => o.id === first[0].id)) problems.push('a finished commission was offered again');
  }

  // A DRAW IS DETERMINISTIC AND ALWAYS REAL.
  {
    const a = drawOffer(['ironwork'], 3, [], 7);
    const b = drawOffer(['ironwork'], 3, [], 7);
    if (!a || a.id !== b.id) problems.push('the same roll drew different work');
    if (drawOffer([], 3, [], 1) !== null) problems.push('an empty riding drew work anyway');
    if (!heraldedAs(a, 'you')) problems.push('a commission arrived unannounced');
    if (!/school|precedent|ironwork|chirurgy|lamplight/.test(heraldedAs(a, 'you'))) {
      problems.push('the messenger did not name the school');
    }
  }

  // AND THE BANDS MAP CLEANLY OFF THE RUNG LADDER.
  if (bandForRung(0) !== 'hedge') problems.push('a plain cavalier is not a hedge-rider');
  if (bandForRung(9) !== 'lordly') problems.push('the top of the ladder is not lordly');
  for (let r = 0; r < 9; r++) {
    if (BANDS.indexOf(bandForRung(r)) > BANDS.indexOf(bandForRung(r + 1))) {
      problems.push(`the band went DOWN between rung ${r} and ${r + 1}`);
    }
  }
  return problems;
}
