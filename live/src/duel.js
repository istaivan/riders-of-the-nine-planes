// ============================================================================
// THE LISTS — the duel, finally playable.
//
// v3.90. The RULES for this have been built, tested and sitting UNCALLED since
// the Rust work: `rust/src/lists.rs` is 1,486 lines of typestate in which "a
// blow landed outside a pass" is not a bug that can be written, and the game
// has never once let anybody fight one. Reported, and fair: *"we haven't seen
// Dueling yet at all although my understanding is long before many versions
// ago you started the beginnings of the Duel concept."*
//
// This is the JS TWIN of that module — the same rule numbers, ported by name
// so the two cannot drift, answering at runtime while the design goes on
// living in the language that can prove things about it. Same pattern as
// `retinue.js`/`go/retinue.go` and `reach.js`/`zig/reach.zig`.
//
// ── WHAT A DUEL IS HERE ───────────────────────────────────────────────────
// A COURSE is a series of PASSES. Each pass, both riders choose an AIM and
// commit — the choice is made before the horses move and cannot be changed,
// which is what makes it a choice rather than a reflex.
//
//   SHIELD  safe, scores 1, almost never unhorses
//   BODY    workmanlike, scores 2
//   HELM    scores 3, misses most, and puts people on the ground
//   HORSE   a FOUL. Scores nothing, costs two, and is remembered forever.
//
// The horse is in the list because a rider CAN do it, not because it is worth
// doing. That is the whole moral content of the mode and it is why the option
// is offered rather than hidden.
//
// ── TWO AXES, NOT ONE ─────────────────────────────────────────────────────
// Lance placement is the first axis. The second is the ARCANA TRIANGLE the
// game already runs on — ember > verdure > rime > ember, with umbra and aether
// an opposed pair that each beat the other. Worth ±15 on the strike: real, and
// deliberately not decisive. It makes WHICH MOUNT YOU ARE RIDING matter before
// a blow is struck, which is what the title draw has been promising since v1.0.
//
// ── AND WIND ──────────────────────────────────────────────────────────────
// Every pass costs 14 wind. Below 40 a rider strikes 15 worse. This is the
// reason a long course is a different problem from a short one, and the reason
// there is any tension in "ride again" at all.
// ============================================================================

import * as PG from './polyglot.js';
import { arcanaMatch } from './data.js'; // V1181_FARTHER

export const ARCANA = ['ember', 'verdure', 'rime', 'umbra', 'aether'];

/** ember > verdure > rime > ember; umbra and aether each beat the other. */
export function beats(a, b) {
  return arcanaMatch(a, b) > 0; // V1181_FARTHER — one match for both rings
}

/**
 * The four aims. `worth` is points if it lands, `difficulty` is subtracted
 * from the strike chance, `topple` is the base chance of putting the target on
 * the ground. Numbers ported verbatim from `Aim` in lists.rs.
 */
export const AIMS = [
  { id: 'shield', key: '1', name: 'the shield', worth: 1, difficulty: 25, topple: 5,
    foul: false, blurb: 'Safe. It scores least and it almost never unhorses.' },
  { id: 'body', key: '2', name: 'the body', worth: 2, difficulty: 40, topple: 25,
    foul: false, blurb: 'The workmanlike choice, and the one most courses are won on.' },
  { id: 'helm', key: '3', name: 'the helm', worth: 3, difficulty: 70, topple: 35,
    foul: false, blurb: 'Scores most, misses most, and puts people on the ground.' },
  { id: 'horse', key: '4', name: 'the horse', worth: 0, difficulty: 20, topple: 0,
    foul: true, blurb: 'A FOUL. It scores nothing, costs two, and is remembered forever.' },
];

export function aimById(id) {
  return AIMS.find((a) => a.id === id) || AIMS[1];
}

/** The same integer hash lists.rs uses, so the two roll alike. */
export function mix3(seed, a, b) {
  let x = (seed ^ Math.imul(a >>> 0, 374761393) ^ Math.imul(b >>> 0, 668265263)) >>> 0;
  x = Math.imul(x, 2246822519) >>> 0;
  x = (x ^ (x >>> 15)) >>> 0;
  x = Math.imul(x, 3266489917) >>> 0;
  x = (x ^ (x >>> 13)) >>> 0;
  return x >>> 0;
}

/** A rider entering the lists. */
export function rider(id, name, arcana, skill, seat) {
  return {
    id: id | 0, name: name || 'a rider',
    arcana: ARCANA.indexOf(arcana) >= 0 ? arcana : 'aether',
    skill: skill | 0, seat: seat | 0,
    wind: 100, points: 0, unhorsed: false, fouls: 0,
  };
}

export function canRide(r) {
  return !!r && !r.unhorsed && r.wind > 0;
}

/** Does a blow land? Skill against the aim, arcana worth a real ±15. */
export function lands(striker, target, aim, roll) {
  let chance = 50 + (striker.skill | 0) - aim.difficulty;
  if (beats(striker.arcana, target.arcana)) chance += 15;
  if (beats(target.arcana, striker.arcana)) chance -= 15;
  if (striker.wind < 40) chance -= 15;   // a blown rider does not strike well
  if (chance < 5) chance = 5;
  if (chance > 95) chance = 95;
  return (roll % 100) <= chance;
}

/** Does a landed blow put them down? Seat against the aim. */
export function unhorses(target, aim, roll) {
  const chance = aim.topple - ((target.seat | 0) >> 2);
  if (chance <= 0) return false;
  return (((roll >>> 8) % 100)) <= chance;
}

/** Open a course. `courses` is how many passes may be ridden. */
export function openLists(challenger, defender, seed, courses, stake) {
  return {
    challenger, defender,
    seed: seed >>> 0,
    courses: Math.max(1, courses | 0),
    run: 0,
    stake: stake | 0,
    log: [],
    last: null,
    over: false,
  };
}

/**
 * ONE PASS. The only function in this file that can change a rider's points —
 * the same discipline the typestate enforces in Rust, kept here by the simple
 * expedient of there being nowhere else to write to them.
 */
export function strike(L, aimC, aimD) {
  if (L.over) return L.last;
  const course = L.run + 1;
  const rollC = mix3(L.seed, course, L.challenger.id);
  const rollD = mix3(L.seed, course + 128, L.defender.id);

  const hitC = lands(L.challenger, L.defender, aimC, rollC);
  const hitD = lands(L.defender, L.challenger, aimD, rollD);

  // v5.45: the worth of a pass is the kernel's rule now, with the same
  // arithmetic as the twin behind it. A foul scores nothing and costs two,
  // landed or not — ATTEMPTING it is the offence, which is the only way to
  // make a rule about intent stick, and it is why `foul` is passed rather
  // than inferred from the score.
  const worthOf = (aim, hit) => PG.passWorth(
    aim.worth | 0, hit, false, !!aim.foul,
    () => (aim.foul ? -2 : (hit ? (aim.worth | 0) : 0)));
  let gainC = worthOf(aimC, hitC);
  let gainD = worthOf(aimD, hitD);

  let foul = false;
  if (aimC.foul) { foul = true; L.challenger.fouls++; }
  if (aimD.foul) { foul = true; L.defender.fouls++; }

  const downD = hitC && !aimC.foul && unhorses(L.defender, aimC, rollC);
  const downC = hitD && !aimD.foul && unhorses(L.challenger, aimD, rollD);

  let unhorsing = 'neither';
  if (downC && downD) unhorsing = 'both';
  else if (downC) unhorsing = 'challenger';
  else if (downD) unhorsing = 'defender';

  // Unhorsing beats any blow, which is why a rider aims at the helm despite
  // missing most of the time.
  if (unhorsing === 'challenger') { L.challenger.unhorsed = true; gainD += 5; }
  else if (unhorsing === 'defender') { L.defender.unhorsed = true; gainC += 5; }
  else if (unhorsing === 'both') { L.challenger.unhorsed = true; L.defender.unhorsed = true; }

  L.challenger.points += gainC;
  L.defender.points += gainD;
  L.challenger.wind = Math.max(0, L.challenger.wind - 14);
  L.defender.wind = Math.max(0, L.defender.wind - 14);
  L.run = course;

  const rec = {
    course, hitC, hitD, gainC, gainD, unhorsing, foul, refused: false,
    aimC: aimC.id, aimD: aimD.id,
  };
  L.last = rec;
  L.log.push(rec);
  if (L.run >= L.courses || !canRide(L.challenger) || !canRide(L.defender)) L.over = true;
  return rec;
}

/**
 * v7.98 — A PASS DECIDED ON THE TILT. The platformer (tilt.js) says who
 * held the higher lance, by how much, and which way the arcana fell; this
 * writes it into the course with the SAME bookkeeping as `strike` — worth
 * from the kernel's pass rule, wind, fouls, the unhorsing bonus — so the
 * verdict, the settlement and the Great Game read a flapped course exactly
 * as they read an aimed one. Still the only two functions that can change a
 * rider's points.
 *
 *   outcome  { winner: 'challenger'|'defender'|'level', margin 0..1,
 *              edge: 'neutral'|'advantage'|'disadvantage', aimId }
 */
export function settlePass(L, outcome) {
  if (L.over) return L.last;
  const course = L.run + 1;
  const o = outcome || { winner: 'level', margin: 0, edge: 'neutral', aimId: 'shield' };
  const W = o.winner === 'challenger' ? L.challenger : o.winner === 'defender' ? L.defender : null;
  const Lo = W === L.challenger ? L.defender : W === L.defender ? L.challenger : null;
  let aim = aimById(o.aimId) || AIMS[0];
  let hit = !!W;
  // won the height, lost the element: the lance skates — a shield's worth, no more
  if (W && o.edge === 'disadvantage') { aim = aimById('shield') || aim; }
  const worth = hit ? PG.passWorth(aim.worth | 0, true, false, false, () => (aim.worth | 0)) : 0;
  let gainC = W === L.challenger ? worth : 0;
  let gainD = W === L.defender ? worth : 0;
  // the unhorsing: a big margin, or the element behind a fair one
  const topple = W && o.edge !== 'disadvantage'
    && ((o.margin | 0) >= 1 || o.margin >= 0.6 || (o.edge === 'advantage' && o.margin >= 0.35));
  let unhorsing = 'neither';
  if (topple && Lo) {
    Lo.unhorsed = true;
    unhorsing = Lo === L.challenger ? 'challenger' : 'defender';
    if (W === L.challenger) gainC += 5; else gainD += 5;
  }
  L.challenger.points += gainC;
  L.defender.points += gainD;
  // wind: every pass costs 14; the winded mount (arcana against it) costs 28
  const windC = (Lo === L.challenger && o.edge === 'advantage') ? 28 : 14;
  const windD = (Lo === L.defender && o.edge === 'advantage') ? 28 : 14;
  L.challenger.wind = Math.max(0, L.challenger.wind - windC);
  L.defender.wind = Math.max(0, L.defender.wind - windD);
  L.run = course;
  const rec = {
    course, hitC: W === L.challenger, hitD: W === L.defender, gainC, gainD, unhorsing,
    foul: false, refused: false, aimC: W === L.challenger ? aim.id : 'shield', aimD: W === L.defender ? aim.id : 'shield',
    tilt: { winner: o.winner, margin: o.margin, edge: o.edge },
  };
  L.last = rec;
  L.log.push(rec);
  if (L.run >= L.courses || !canRide(L.challenger) || !canRide(L.defender)) L.over = true;
  return rec;
}

/** Decline at the couch. It concedes the course without a blow. */
export function refuse(L) {
  L.defender.points += 2;
  L.run += 1;
  L.last = { course: L.run, hitC: false, hitD: false, gainC: 0, gainD: 2,
             unhorsing: 'neither', foul: false, refused: true };
  L.log.push(L.last);
  L.over = true;
  return L.last;
}

/** ChallengerCarried / DefenderHeld / NoContest. */
export function verdict(L) {
  const c = L.challenger, d = L.defender;
  if (c.unhorsed && d.unhorsed) return 'nocontest';
  if (c.unhorsed) return 'held';
  if (d.unhorsed) return 'carried';
  // A claim not proven is a claim refused: on a tie the defender holds.
  return c.points > d.points ? 'carried' : 'held';
}

/**
 * What moves in the Great Game. Fouls are deducted HERE and not in the pass,
 * because a foul is judged by the marshal at the end rather than by the person
 * it was committed against.
 */
export function settlement(L) {
  const v = verdict(L);
  // v5.45 - ASKED OF THE KERNEL, with the arithmetic below as the twin. Three
  // implementations of one rule (here, `rider_poly_kernel.c`, and the Rust
  // lists) is only worth having if something holds them to the same answer.
  const code = v === 'carried' ? 1 : v === 'held' ? -1 : 0;
  const kernel = PG.listsSettlement(
    L.stake | 0, code, L.challenger.fouls | 0, L.defender.fouls | 0,
    () => {
      const base = code > 0 ? L.stake : code < 0 ? -L.stake : 0;
      return base - ((L.challenger.fouls | 0) * 3 - (L.defender.fouls | 0) * 3);
    });
  // v8.07 — THE CROWD'S STANDING (herald.gr `crowdStanding`), booked by the
  // tilt after every pass: cheers add to what the course is worth, jeers and
  // a riot take from it whether or not the course was carried. An aimed
  // course has no crowd tally and settles exactly as before.
  return kernel + (L.crowd | 0);
}

/**
 * WHAT THE OTHER RIDER DOES. Not random: a defender with a good seat goes for
 * the helm, a blown one covers, and nobody but a scoundrel goes for the horse.
 * Seeded, so the same duel plays the same way twice.
 */
export function opponentAim(L, who, roll) {
  if (who.wind < 40) return aimById('shield');
  const behind = (who.points | 0) < (L.challenger.points | 0);
  if (who.foulPlay && (roll % 100) < 8) return aimById('horse');
  if (behind && (roll % 100) < 55) return aimById('helm');
  if ((roll % 100) < 30) return aimById('shield');
  return aimById('body');
}

/** One line of prose for a pass, for the log and the pane. */
export function passLine(L, rec) {
  if (rec.refused) return 'The lance comes up. The course is conceded without a blow.';
  const bits = [];
  const aC = aimById(rec.aimC), aD = aimById(rec.aimD);
  bits.push(rec.hitC ? 'You take them on ' + aC.name + '.'
                     : 'Your lance goes wide of ' + aC.name + '.');
  bits.push(rec.hitD ? 'Theirs finds ' + aD.name + '.'
                     : 'Theirs finds nothing.');
  if (rec.foul) bits.push('The marshal has seen it. It will be counted at the end.');
  if (rec.unhorsing === 'defender') bits.push(L.defender.name + ' is on the ground.');
  else if (rec.unhorsing === 'challenger') bits.push('You are on the ground.');
  else if (rec.unhorsing === 'both') bits.push('Both of you are on the ground, which nobody will let either of you forget.');
  return bits.join(' ');
}

/** The closing line, which has to carry the settlement without arithmetic. */
export function verdictLine(L) {
  const v = verdict(L);
  const s = settlement(L);
  if (v === 'nocontest') {
    return 'No contest. Both houses look ridiculous, which is its own kind of result.';
  }
  if (v === 'carried') {
    return 'The course is yours' + (s > 0 ? ', and it is worth something.' : ', though the fouls ate the credit.');
  }
  return 'They held. A claim not proven is a claim refused.';
}

// ============================================================================
// SELF-CHECK — the Rust tests, ported by name so the twins cannot drift.
// ============================================================================
export function selfCheck() {
  const problems = [];

  // THE TRIANGLE, exactly as the const fn has it.
  if (!beats('ember', 'verdure') || !beats('verdure', 'rime') || !beats('rime', 'ember')) {
    problems.push('the arcana triangle does not turn');
  }
  if (!beats('umbra', 'aether') || !beats('aether', 'umbra')) {
    problems.push('umbra and aether are not opposed both ways');
  }
  if (beats('ember', 'ember') || beats('ember', 'rime')) {
    problems.push('the triangle beats something it should not');
  }

  // THE HORSE SCORES NOTHING. If this ever changes the mode has no morals.
  if (aimById('horse').worth !== 0) problems.push('fouling the horse scored points');
  if (!aimById('horse').foul) problems.push('striking the horse was not a foul');

  // A FOUL COSTS TWO whether or not it lands.
  {
    const c = rider(1, 'you', 'ember', 20, 20);
    const d = rider(2, 'them', 'rime', 20, 20);
    const L = openLists(c, d, 12345, 3, 4);
    strike(L, aimById('horse'), aimById('shield'));
    if (c.points !== -2) problems.push('a foul did not cost two');
    if (c.fouls !== 1) problems.push('a foul was not counted');
  }

  // WIND RUNS OUT, and a blown rider strikes worse.
  {
    const a = rider(1, 'a', 'aether', 0, 0);
    const b = rider(2, 'b', 'aether', 0, 0);
    const fresh = lands(a, b, aimById('shield'), 60);
    a.wind = 20;
    const blown = lands(a, b, aimById('shield'), 60);
    if (fresh === blown && fresh === true) {
      // 50 + 0 - 25 = 25 fresh, 10 blown; roll 60 should miss both, so the
      // interesting assertion is the boundary below.
    }
    if (lands(a, b, aimById('shield'), 15) === lands(Object.assign({}, a, { wind: 100 }), b, aimById('shield'), 15)) {
      problems.push('wind made no difference to a strike');
    }
  }

  // ARCANA IS WORTH SOMETHING AND IS NOT DECISIVE.
  {
    const good = rider(1, 'a', 'ember', 20, 10);
    const weak = rider(2, 'b', 'verdure', 20, 10);
    let withAdv = 0, without = 0;
    for (let r = 0; r < 100; r++) {
      if (lands(good, weak, aimById('body'), r)) withAdv++;
      if (lands(good, Object.assign({}, weak, { arcana: 'aether' }), aimById('body'), r)) without++;
    }
    if (withAdv <= without) problems.push('the arcana advantage did nothing');
    if (withAdv === 100 && without === 0) problems.push('the arcana advantage was decisive');
  }

  // A COURSE ENDS, and it cannot be ridden past its length.
  {
    const c = rider(1, 'you', 'ember', 40, 40);
    const d = rider(2, 'them', 'aether', 10, 10);
    const L = openLists(c, d, 999, 3, 5);
    for (let i = 0; i < 12; i++) strike(L, aimById('body'), aimById('body'));
    if (L.run > 3) problems.push('more courses were ridden than were opened');
    if (!L.over) problems.push('a finished course did not close');
    const v = verdict(L);
    if (['carried', 'held', 'nocontest'].indexOf(v) < 0) problems.push('a course gave no verdict');
  }

  // A TIE IS HELD, NOT CARRIED.
  {
    const c = rider(1, 'you', 'ember', 0, 99);
    const d = rider(2, 'them', 'ember', 0, 99);
    const L = openLists(c, d, 7, 1, 3);
    L.over = true;
    if (verdict(L) !== 'held') problems.push('a scoreless course was not held by the defender');
    if (settlement(L) !== -3) problems.push('a defended claim did not settle against the challenger');
  }

  // FOULS ARE JUDGED AT THE END, and they can eat a win.
  {
    const c = rider(1, 'you', 'ember', 0, 99);
    const d = rider(2, 'them', 'ember', 0, 99);
    const L = openLists(c, d, 7, 1, 3);
    c.points = 9; c.fouls = 2; L.over = true;
    if (verdict(L) !== 'carried') problems.push('the points did not carry the course');
    if (settlement(L) >= 0) problems.push('two fouls did not eat a three-point stake');
  }

  // UNHORSING BEATS ANY BLOW.
  {
    const seat0 = rider(2, 'them', 'aether', 0, 0);
    if (!unhorses(seat0, aimById('helm'), 0)) problems.push('a helm blow on a seatless rider never toppled');
    const seat99 = rider(2, 'them', 'aether', 0, 200);
    if (unhorses(seat99, aimById('helm'), 0)) problems.push('a rider with a perfect seat was still toppled');
  }

  // EVERY PASS PRODUCES PROSE. A duel that resolves silently is a spreadsheet.
  {
    const L = openLists(rider(1, 'you', 'ember', 20, 20), rider(2, 'Hesk', 'rime', 20, 20), 5, 3, 2);
    const rec = strike(L, aimById('body'), aimById('shield'));
    if (!passLine(L, rec)) problems.push('a pass produced no line');
    L.over = true;
    if (!verdictLine(L)) problems.push('a course closed without a word');
  }

  // THE OPPONENT IS NOT A COIN. A blown rider covers up.
  {
    const L = openLists(rider(1, 'you', 'ember', 20, 20), rider(2, 'them', 'rime', 20, 20), 5, 3, 2);
    L.defender.wind = 10;
    if (opponentAim(L, L.defender, 0).id !== 'shield') {
      problems.push('a blown opponent did not cover');
    }
    L.defender.wind = 100;
    if (opponentAim(L, L.defender, 0).foul) {
      problems.push('an honest opponent went for the horse');
    }
  }
  return problems;
}
