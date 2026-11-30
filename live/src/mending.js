import { raceRegen } from './races.js';
import { arcanaMatch } from './data.js'; // V1181_FARTHER

// ============================================================================
// MENDING — the pair mends as it rides, and so does everyone riding with them.
//
// v4.30. Two reports, one file.
//
//   *"make sure all the other followers when they join also regenerate like
//    the footman does or better according to their better quality of
//    abilities"*
//
//   *"you can now model the full regeneration rate with proper complexity of
//    the player-mount symbiosis per mount type and player char species"*
//
//   *"and in the foregoing they'd do that for any other rival cavalier they
//    follow"*
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// `tickRegen` in game.js, v2.38, and its own comment says what it is: the
// cheap version, one decision deep. That decision was the right one and is
// kept below —
//
//     IT ACCRUES FROM RIDING, NOT FROM WAITING.
//
// — because per-turn healing would make standing still optimal in a game whose
// whole identity is that standing still is death.
//
// What it did NOT do was everything else. `this.companion` mended at half.
// **Nobody else mended at all.** Not the Shield-Sergeant, not the Guild
// Physician — a HEALER who could not heal herself between fights — not the
// muster, and not one soul in any rival cavalier's retinue. A follower who
// took a wound on plane three carried it to plane nine.
//
// The roadmap named the missing half and it has been sitting there since
// v2.38: *"new-ground-only accrual, a per-plane cap, a `regen` bonus on tack,
// species rates, and unit-level recovery for troops."* All of it is here.
//
// ── THE MODEL ─────────────────────────────────────────────────────────────
//
//   rate = STRIDE × SYMBIOSIS × TACK × GROUND, capped per plane
//
//   STRIDE     what the rider is doing. 0 at a standstill, more at a gallop,
//              shaped by the mount's GAIT — a grind horse mends steadily and a
//              burst horse mends in the surges, which is the same character
//              their momentum curve already has.
//   SYMBIOSIS  the pair. Species against arcanum against gait: a Rimeling on a
//              rime mount is a closer animal than a Rimeling on an ember one,
//              and the game already teaches that triangle in combat, so it
//              costs the player nothing to learn it here.
//   TACK       the `regen` bonus the Nine Points can carry. Roadmap item, and
//              it gives barding a reason to exist outside a fight.
//   GROUND     new ground pays; ground you have already crossed pays less.
//              The anti-grind clause: pacing a corridor you have worn smooth
//              mends almost nothing.
//
// And a FOLLOWER mends at a fraction of the pair's rate set by what they ARE.
// The footman's half is now the FLOOR, not the only case: a Master-Sergeant
// mends better than a footman, a Guild Physician better again, and a Hedge-
// Chirurgeon mends everyone standing near her, which is what a healer is.
//
// ── AND IT IS NOT THE PLAYER'S PRIVILEGE ──────────────────────────────────
// `mendRetinue` takes ANY leader and ANY following. The player's riding is one
// caller; a rival cavalier's retinue is another. If the rule were player-only
// then a rival's household would arrive at every fight in whatever state its
// last fight left it, which is both wrong and — worse — quietly makes rivals
// easier the longer a run goes on.
// ============================================================================

/** The gait shapes the curve, not just the ceiling. */
export const GAIT_CURVE = {
  // [at a standstill, at a walk, at a gallop] — multipliers on the base.
  even:  [0.00, 1.00, 1.00],
  burst: [0.00, 0.70, 1.45],   // mends in the surges, badly in between
  grind: [0.00, 1.30, 0.85],   // the plodder mends steadily and never spikes
  surge: [0.00, 0.60, 1.60],
};

/** Base rate per turn, before everything else. The v2.38 numbers, kept. */
export const BASE_WALK = 0.05;
export const BASE_GALLOP = 0.10;

/**
 * THE SYMBIOSIS TABLE.
 *
 * A rider's kind has an arcanum in the blood; a mount has one in its nature.
 * `KIN_ARCANA` is that mapping, and it is the same five the whole game runs
 * on. Two humans are not a special case: the Guild's default is the default
 * here too, neither closer nor further from anything.
 */
export const KIN_ARCANA = {
  human: null,          // no lean either way, and it will remind you
  ashling: 'ember',
  stonewrought: 'aether',
  thornborn: 'verdure',
  rimeling: 'rime',
  duskborn: 'umbra',
  fenkin: 'verdure',
  brasskin: 'aether',
};

/** ember > verdure > rime > ember; umbra and aether each beat the other. */
export function beats(a, b) {
  return arcanaMatch(a, b) > 0; // V1181_FARTHER — one match for both rings
}

/**
 * HOW CLOSE THE PAIR IS, as a multiplier.
 *
 * SAME arcanum          1.35  the animal and the rider run on the same thing
 * rider's BEATS mount's 1.12  you can drive her, and she knows it
 * mount's BEATS rider's 0.85  she is stronger than you in the way that counts
 * unrelated             1.00
 * human (no arcanum)    1.00  the default, and it is a fine default
 *
 * Plus a small allowance for a mount ridden a long time — the Bond, which the
 * game already tracks, expressed as the thing a bond is FOR.
 */
export function symbiosis(kindId, mount, bondTurns) {
  const mine = KIN_ARCANA[kindId] || null;
  const theirs = (mount && mount.arcana) || null;
  let m = 1.0;
  if (mine && theirs) {
    if (mine === theirs) m = 1.35;
    else if (beats(mine, theirs)) m = 1.12;
    else if (beats(theirs, mine)) m = 0.85;
  }
  // A pair that has been together a long time mends better, to a ceiling.
  // 400 turns is most of a long run; +20% is felt and does not dominate.
  const bond = Math.max(0, Math.min(1, (bondTurns | 0) / 400));
  return m * (1 + 0.20 * bond);
}

const KIND_NAME = {
  human: 'Human', ashling: 'Ashling', stonewrought: 'Stonewrought',
  thornborn: 'Thornborn', rimeling: 'Rimeling', duskborn: 'Duskborn',
  fenkin: 'Fen-kin', brasskin: 'Brasskin',
};

const KIND_HALL = {
  duskborn: 'The Order has a list. You are on it, and the hall has a copy.',
  ashling: 'They feel the heat of you before you speak.',
  rimeling: 'The fire is built up, and nobody comments on why.',
  thornborn: 'Someone has put greenery on the table who would not have, otherwise.',
  fenkin: 'A chair is left empty beside you, as if by accident.',
  brasskin: 'A clerk is already making a note of you, which is the Bureau\'s idea of a greeting.',
  stonewrought: 'They look at you as if you were a filing that stood up.',
};

/** What a hall says when this kind walks in. Null for the Guild default. */
export function kindHallLine(kindId) {
  const id = String((kindId && kindId.id) || kindId || 'human');
  return KIND_HALL[id] || null;
}

/**
 * What the Register writes about this blood against this saddle.
 * The number is already in `symbiosis`; this is the sentence.
 */
export function kindRegisterLine(kindId, mount) {
  const id = String((kindId && kindId.id) || kindId || 'human');
  const name = KIND_NAME[id] || id;
  const arc = KIN_ARCANA[id] || null;
  if (!arc) {
    return `${name}. No lean. The Guild's default, and it will remind you.`;
  }
  const theirs = (mount && mount.arcana) || null;
  if (theirs === arc) {
    return `${name}: ${arc} in the blood. This saddle is the same metal. The bond will not fight you.`;
  }
  if (theirs && beats(arc, theirs)) {
    return `${name}: ${arc} in the blood. You can drive a ${theirs} beast, and she knows it.`;
  }
  if (theirs && beats(theirs, arc)) {
    return `${name}: ${arc} in the blood. A ${theirs} saddle is stronger than you in the way that counts.`;
  }
  return `${name}: ${arc} in the blood. ${theirs ? `A ${theirs} saddle is unrelated metal.` : 'The Ostlers file the lean against the saddle.'}`;
}

/** What the rider is doing, shaped by the mount's gait. */
export function stride(momentum, mount) {
  const mom = momentum | 0;
  const curve = GAIT_CURVE[(mount && mount.gait) || 'even'] || GAIT_CURVE.even;
  if (mom <= 0) return 0;
  const base = mom >= 3 ? BASE_GALLOP : BASE_WALK;
  return base * curve[mom >= 3 ? 2 : 1];
}

/**
 * THE `regen` BONUS ON TACK — the roadmap item that gives barding a reason to
 * exist outside a fight. Each point is a tenth more.
 */
export function tackBonus(worn) {
  let n = 0;
  for (const k of Object.keys(worn || {})) {
    const it = worn[k];
    if (it && it.bonuses && it.bonuses.regen) n += it.bonuses.regen | 0;
  }
  return 1 + n * 0.10;
}

/**
 * NEW GROUND PAYS. Ground already crossed pays a third.
 *
 * The anti-grind clause, and the reason it is not merely a cap: pacing a
 * corridor you have worn smooth should feel like what it is. `freshness` is
 * 1 for a tile never ridden and falls with every crossing.
 */
export function groundFactor(crossings) {
  const n = Math.max(0, crossings | 0);
  if (n <= 0) return 1;
  if (n === 1) return 0.6;
  if (n === 2) return 0.4;
  return 0.33;
}

/**
 * THE WHOLE RATE, for the pair, per turn.
 *
 * `ctx` = { momentum, mount, kindId, bondTurns, worn, crossings }
 */
export function pairRate(ctx = {}) {
  const s = stride(ctx.momentum, ctx.mount);
  if (s <= 0) return 0;
  return s
    * symbiosis(ctx.kindId, ctx.mount, ctx.bondTurns)
    * tackBonus(ctx.worn)
    * groundFactor(ctx.crossings)
    * raceRegen(ctx.kindId);
}

// ---------------------------------------------------------------------------
// THE FOLLOWING
// ---------------------------------------------------------------------------

/**
 * WHAT A FOLLOWER IS WORTH, as a share of the pair's rate.
 *
 * The footman's HALF is the floor, exactly as v2.38 specified — it says
 * without a word that the cavalier is the protagonist. Everything above it is
 * earned by what the follower actually is, which is the report: *"or better
 * according to their better quality of abilities."*
 *
 * By JOB, because a job is what somebody DOES and it is what the game already
 * shows on the Company page.
 */
export const JOB_SHARE = {
  Healer: 1.00,          // she mends people. Herself included, obviously.
  'White Mage': 1.15,
  Physician: 1.10,
  Loremaster: 0.75,
  Officer: 0.85,
  Veteran: 0.90,
  'Veteran Retainer': 0.80,
  Bulwark: 0.75,
  Guard: 0.65,
  Retainer: 0.50,        // THE FLOOR. The footman, as specified in v2.38.
  Beastward: 0.80,       // keeps animals alive for a living
  Smith: 0.70,
  Bureau: 0.55,
  Scout: 0.70,
  Seeker: 0.65,
  Thief: 0.60,
  Magus: 0.70,
  Bard: 0.75,
  Dragoon: 0.85,
  Lancer: 0.70,
};

/** A promoted follower mends better; a rung is a rung wherever it is read. */
export function followerShare(f) {
  if (!f) return 0.5;
  const base = JOB_SHARE[f.job] != null ? JOB_SHARE[f.job] : 0.5;
  const rung = Math.max(0, Math.min(7, f.rung | 0));
  const promoted = f.promoted ? 0.15 : 0;
  // A serjeant mends better than a drover. Half a point of share across the
  // whole ladder — real, and never enough to outrank what they DO.
  // v4.35b - and mastery tells here too: somebody who is genuinely good at
  // keeping themselves alive is the reason a household survives a bad plane.
  return base + promoted + rung * 0.06 + (f.mastery | 0) * 0.12;
}

/**
 * IS THERE A HEALER RIDING? A Chirurgeon mends everyone near her, which is
 * what a healer is for and what her blurb has always claimed:
 * *"Mends the rider every few rounds. Does not mend himself."* — the second
 * half of that was a v1.x limitation, and it stops being true here.
 */
export function healerBonus(following) {
  let best = 0;
  for (const f of following || []) {
    if (!f || !f.alive) continue;
    if (f.job === 'Healer') best = Math.max(best, 0.25);
    if (f.job === 'White Mage' || f.job === 'Physician') best = Math.max(best, 0.40);
  }
  return 1 + best;
}

/**
 * MEND A WHOLE RETINUE, whoever leads it.
 *
 * `pools` is a plain object the caller owns — the fractional carry per person,
 * kept outside so this function stays pure and so a rival's pools do not touch
 * the player's. Returns how many points of health were actually restored,
 * which is what a caller wants for a log line and what a test wants to assert.
 *
 * NOT THE PLAYER'S PRIVILEGE. A rival cavalier's household mends by exactly
 * this call, or their retinue arrives at every fight in whatever state the
 * last one left it — which quietly makes rivals easier the longer a run runs.
 */
export function mendRetinue(rate, following, pools, capLeft) {
  if (!(rate > 0) || !following || !following.length) return 0;
  const heal = healerBonus(following);
  let spent = 0;
  for (const f of following) {
    if (!f || !f.alive || !(f.hpMax > 0) || f.hp >= f.hpMax) continue;
    if (capLeft != null && spent >= capLeft) break;
    const key = f.id || f.name || 'anon';
    const share = followerShare(f) * heal * raceRegen(f.race);
    pools[key] = (pools[key] || 0) + rate * share;
    if (pools[key] >= 1) {
      const gain = Math.floor(pools[key]);
      pools[key] -= gain;
      const took = Math.min(gain, f.hpMax - f.hp);
      f.hp += took;
      spent += took;
    }
  }
  return spent;
}

/** The per-plane ceiling, so a long plane cannot heal an unlimited amount. */
export function planeCap(hpMax) {
  return Math.max(8, Math.round((hpMax | 0) * 1.5));
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  const even = { gait: 'even', arcana: 'rime' };

  // THE ONE DECISION THAT CANNOT BE RETROFITTED. Standing still must never pay.
  for (const gait of Object.keys(GAIT_CURVE)) {
    if (stride(0, { gait }) !== 0) problems.push(`a ${gait} mount mended at a standstill`);
  }
  if (!(stride(1, even) > 0)) problems.push('a walk mended nothing');
  if (!(stride(4, even) > stride(1, even))) problems.push('a gallop did not beat a walk');

  // THE GAIT SHAPES THE CURVE. A grinder mends best at a walk, a burster at
  // speed — the same character their momentum already has.
  if (!(stride(1, { gait: 'grind' }) > stride(1, { gait: 'burst' }))) {
    problems.push('a grinder did not out-mend a burster at a walk');
  }
  if (!(stride(4, { gait: 'burst' }) > stride(4, { gait: 'grind' }))) {
    problems.push('a burster did not out-mend a grinder at a gallop');
  }

  // SYMBIOSIS. Same arcanum is best; being out-matched by your own animal is
  // worst; a human is exactly neutral.
  const same = symbiosis('rimeling', { arcana: 'rime' }, 0);
  const over = symbiosis('rimeling', { arcana: 'ember' }, 0);   // rime beats ember
  const under = symbiosis('ashling', { arcana: 'rime' }, 0);    // rime beats ember
  const plain = symbiosis('human', { arcana: 'rime' }, 0);
  if (!(same > over && over > plain && plain > under)) {
    problems.push(`the symbiosis ladder is out of order: ${same}/${over}/${plain}/${under}`);
  }
  if (plain !== 1) problems.push('a human was not neutral');
  if (!kindHallLine('duskborn') || /Order/.test(kindHallLine('human') || '')) {
    problems.push('a Duskborn did not trouble the hall, or a human did');
  }
  if (!/same metal/.test(kindRegisterLine('rimeling', { arcana: 'rime' }))) {
    problems.push('a Rimeling on a rime saddle was not told the bond would not fight');
  }
  if (!/default/.test(kindRegisterLine('human', { arcana: 'ember' }))) {
    problems.push('a human was given a lean the table does not have');
  }
  if (!(symbiosis('rimeling', { arcana: 'rime' }, 400) > same)) {
    problems.push('a long bond was worth nothing');
  }
  if (symbiosis('rimeling', { arcana: 'rime' }, 99999) > same * 1.25) {
    problems.push('the bond bonus has no ceiling');
  }

  // EVERY KIND IS IN THE TABLE. A kind with no entry silently becomes human.
  for (const k of ['human', 'ashling', 'stonewrought', 'thornborn', 'rimeling',
                   'duskborn', 'fenkin', 'brasskin']) {
    if (!(k in KIN_ARCANA)) problems.push(`the ${k} has no arcanum in the blood`);
  }

  // TACK PAYS, and only when it says it does.
  if (tackBonus({}) !== 1) problems.push('bare tack gave a bonus');
  if (!(tackBonus({ body: { bonuses: { regen: 2 } } }) > 1)) {
    problems.push('a regen bonus on tack did nothing');
  }

  // NEW GROUND PAYS AND WORN GROUND DOES NOT. The anti-grind clause.
  if (groundFactor(0) !== 1) problems.push('fresh ground did not pay in full');
  if (!(groundFactor(0) > groundFactor(1) && groundFactor(1) > groundFactor(3))) {
    problems.push('pacing a corridor paid as well as riding new country');
  }

  // THE FOOTMAN'S HALF IS THE FLOOR, AND BETTER PEOPLE MEND BETTER. This is
  // the report, restated as an assertion.
  const footman = { job: 'Retainer', rung: 0 };
  if (Math.abs(followerShare(footman) - 0.5) > 1e-9) {
    problems.push(`the footman no longer mends at half (${followerShare(footman)})`);
  }
  const master = { job: 'Veteran Retainer', rung: 4, promoted: true };
  const healer = { job: 'Healer', rung: 2 };
  if (!(followerShare(master) > followerShare(footman))) {
    problems.push('a Master-Sergeant did not out-mend a footman');
  }
  if (!(followerShare(healer) > followerShare(footman))) {
    problems.push('a chirurgeon did not out-mend a footman');
  }
  if (followerShare({ job: 'Retainer' }) > 1.2) problems.push('a follower out-mends the cavalier');

  // A HEALER MENDS THE PEOPLE AROUND HER — including, at last, herself.
  if (healerBonus([]) !== 1) problems.push('an empty riding had a healer bonus');
  if (!(healerBonus([{ alive: true, job: 'Healer' }]) > 1)) {
    problems.push('a chirurgeon in the riding did nothing for anybody');
  }
  {
    const her = { id: 'h', alive: true, job: 'Healer', hp: 5, hpMax: 20 };
    const pools = {};
    let total = 0;
    for (let t = 0; t < 200; t++) total += mendRetinue(0.1, [her], pools);
    if (!(total > 0)) problems.push('a healer still could not mend herself');
  }

  // EVERYBODY MENDS, NOT JUST THE FIRST ONE. The actual reported defect.
  {
    const riding = [
      { id: 'a', alive: true, job: 'Retainer', hp: 4, hpMax: 20 },
      { id: 'b', alive: true, job: 'Guard', hp: 4, hpMax: 20 },
      { id: 'c', alive: true, job: 'Bulwark', hp: 4, hpMax: 20 },
    ];
    const pools = {};
    for (let t = 0; t < 400; t++) mendRetinue(0.1, riding, pools);
    for (const f of riding) {
      if (f.hp <= 4) problems.push(`${f.job} never mended at all`);
    }
    if (!(riding[2].hp >= riding[0].hp)) {
      problems.push('a Bulwark did not out-mend a Retainer over the same ride');
    }
  }

  // THE DEAD DO NOT MEND, and neither does anybody at full.
  {
    const dead = { id: 'd', alive: false, job: 'Guard', hp: 0, hpMax: 20 };
    const whole = { id: 'w', alive: true, job: 'Guard', hp: 20, hpMax: 20 };
    const pools = {};
    for (let t = 0; t < 100; t++) mendRetinue(0.5, [dead, whole], pools);
    if (dead.hp !== 0) problems.push('the dead mended');
    if (whole.hp !== 20) problems.push('somebody at full gained health');
  }

  // AND THE CAP HOLDS.
  {
    const hurt = [{ id: 'x', alive: true, job: 'Healer', hp: 1, hpMax: 200 }];
    const pools = {};
    let spent = 0;
    for (let t = 0; t < 500 && spent < 5; t++) spent += mendRetinue(1.0, hurt, pools, 5 - spent);
    if (spent > 5) problems.push(`the per-plane cap was exceeded by ${spent - 5}`);
    if (planeCap(30) < 8) problems.push('the cap floor is below a usable number');
  }

  // v6.50 — RACE MENDS. A Thornborn mends faster than a Human, a Human faster
  // than a Stonewrought, in exactly the way the blurb promises.
  {
    const ctx = (kindId) => ({ momentum: 4, mount: even, kindId });
    const thorn = pairRate(ctx('thornborn'));
    const human = pairRate(ctx('human'));
    const stone = pairRate(ctx('stonewrought'));
    if (thorn <= human || human <= stone) {
      problems.push(`race did not change the pair rate (${thorn}/${human}/${stone})`);
    }
  }
  {
    const pools = {};
    // Well above what either can cap in the window, so the DIFFERENCE shows.
    const thorn = { id: 't', alive: true, job: 'Retainer', race: 'thornborn', hp: 1, hpMax: 600 };
    const stone = { id: 's', alive: true, job: 'Retainer', race: 'stonewrought', hp: 1, hpMax: 600 };
    for (let t = 0; t < 900; t++) {
      mendRetinue(0.1, [thorn, stone], pools);
    }
    if (!(thorn.race === 'thornborn' && stone.race === 'stonewrought')) {
      problems.push('the race test did not set kinds');
    }
    if (!(thorn.hp > stone.hp)) {
      problems.push('a Thornborn follower did not out-mend a Stonewrought one');
    }
  }

  // THE WHOLE RATE IS A PRODUCT, and a zero anywhere is a zero.
  if (pairRate({ momentum: 0, mount: even, kindId: 'rimeling' }) !== 0) {
    problems.push('a standstill mended through the full model');
  }
  {
    const good = pairRate({ momentum: 4, mount: { gait: 'even', arcana: 'rime' },
                            kindId: 'rimeling', bondTurns: 200,
                            worn: { body: { bonuses: { regen: 2 } } }, crossings: 0 });
    const poor = pairRate({ momentum: 4, mount: { gait: 'even', arcana: 'ember' },
                            kindId: 'rimeling', bondTurns: 0, worn: {}, crossings: 5 });
    if (!(good > poor * 2)) {
      problems.push(`the model barely distinguishes a good pair from a poor one (${good} vs ${poor})`);
    }
  }
  return problems;
}
