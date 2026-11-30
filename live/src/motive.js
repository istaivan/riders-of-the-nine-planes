// ============================================================================
// WHY HE IS REALLY RIDING WITH YOU — v5.47.
//
// ── THE OPEN SECRET ───────────────────────────────────────────────────────
// You can hire everybody you meet. Everybody knows you can hire everybody you
// meet. It works because MOST PEOPLE WHO TAKE SERVICE HAVE THEIR OWN REASONS
// — more than half of them — and to a man with his own reasons the back pay is
// a formality he will quietly stop mentioning.
//
// That is the joke and it is also the design. `arrears.js` says nobody refuses
// at the point of agreement and the clock starts running; this says the clock
// usually does not go off, because the man watching it did not come for the
// money. A player who works this out is not exploiting anything. They have
// noticed something true about the world, which is the best kind of secret a
// game can have.
//
// ── AND THE MINORITY WHO DID COME FOR THE MONEY ───────────────────────────
// A strictly mercenary retainer, left unpaid long enough, does not walk off in
// a sulk. He waits for a bad moment, puts you on the ground, and takes what he
// is owed off your body. That is the risk, it is real, and it is deliberately
// **under a third at low rungs** — a novice cavalier can run on credit and
// mostly get away with it, and a great lord with a long ledger is a much
// better target and finds out that the rules changed while they were climbing.
//
// ── FORGIVENESS RUNS THROUGH THE NETWORK ──────────────────────────────────
// And it is not only his own opinion of you. A man forgives a debt much more
// readily when YOU HAVE BEEN GOOD TO HIS LORD, or to people he has dealt with.
// Favour is not held one-to-one in this world; it is held by houses and by
// the people in them, and a gift to a lord is a gift to everybody who owes
// that lord anything. That is what makes courting a house worth doing beyond
// the one man in front of you.
// ============================================================================

/**
 * WHY SOMEBODY TAKES SERVICE.
 *
 * `forgiving` is how readily the back pay stops mattering, 0..100. `turns` is
 * whether he is the sort to come for it — only the mercenary is, which is the
 * whole shape of the thing.
 */
import { pronOf } from './gender.js';   // v11.03 — pronOf: the one sex fact speaks
export const MOTIVES = [
  { id: 'coin', name: 'the wage', weight: 30, forgiving: 0, turns: true,
    tell: 'He asked what it paid before he asked where you were going.' },
  { id: 'passage', name: 'a way off this plane', weight: 16, forgiving: 70,
    tell: 'He does not care where you are going. He cares that it is away from here.' },
  { id: 'grudge', name: 'somebody he wants to meet again', weight: 14, forgiving: 75,
    tell: 'There is a house he keeps not mentioning, and he keeps not mentioning it.' },
  { id: 'name', name: 'a name of his own', weight: 12, forgiving: 65,
    tell: 'He wants to have been at something. Wages are not what he is here for.' },
  { id: 'watching', name: 'somebody told him to', weight: 9, forgiving: 80,
    tell: 'He is very interested in your business and not at all in his own pay.' },
  { id: 'debt', name: 'a debt of his own', weight: 8, forgiving: 85,
    tell: 'Somebody did him a turn once. You are how he is settling it.' },
  { id: 'devotion', name: 'you', weight: 6, forgiving: 95,
    tell: 'He decided something about you early and has not revisited it.' },
  { id: 'nowhere', name: 'nowhere else to be', weight: 5, forgiving: 60,
    tell: 'He had stopped walking anywhere in particular before you turned up.' },
];

export const MOTIVE_BY_ID = Object.fromEntries(MOTIVES.map((m) => [m.id, m]));

/** The share of people who are NOT simply in it for the wage. */
export function ulteriorShare() {
  const total = MOTIVES.reduce((a, m) => a + m.weight, 0);
  const coin = MOTIVE_BY_ID.coin.weight;
  return Math.round(((total - coin) / total) * 100);
}

/**
 * WHICH ONE HE IS. Fixed from his identity, so it never flickers.
 *
 * Not rolled per glance and not stored on first look: a player who reloads
 * should meet the same man. Everything the game needs is derivable from who he
 * is and which run this is.
 */
export function motiveOf(who, seed) {
  if (!who) return MOTIVE_BY_ID.coin;
  if (who.motive && MOTIVE_BY_ID[who.motive]) return MOTIVE_BY_ID[who.motive];
  let h = 2166136261 ^ ((seed | 0) >>> 0);
  const key = String(who.id || who.name || '');
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  const total = MOTIVES.reduce((a, m) => a + m.weight, 0);
  let n = h % total;
  for (const m of MOTIVES) {
    n -= m.weight;
    if (n < 0) return m;
  }
  return MOTIVES[MOTIVES.length - 1];
}

/**
 * FAVOUR THROUGH THE NETWORK.
 *
 * His own regard, plus what you have done for HIS LORD, plus what you have
 * done for people he has dealt with. The lord's share is the largest of the
 * three that are not his own, because in this world a retainer's standing is
 * his house's standing and a gift to the house is a gift to him.
 *
 * `ctx.lordFavour` and `ctx.circleFavour` are supplied by the caller, which
 * knows the Great Game; this module deliberately does not.
 */
export function networkFavour(who, ctx = {}) {
  if (!who) return 0;
  const own = (who.regard != null ? who.regard : (who.disposition | 0)) | 0;
  const lord = (ctx.lordFavour | 0);
  const circle = (ctx.circleFavour | 0);
  // V1184_READ_NEVER_WRITTEN — every gift is counted as `who.gifts` (game.js, eleven places) and this
  // read `who.gifted`, which nothing writes: kit given to a man never moved him. Five gifts is the ceiling.
  const gifts = Math.min(5, (who.gifted | 0) || (who.gifts | 0)) * 8 + (ctx.giftsToLord | 0) * 6;
  return own + Math.floor(lord * 0.6) + Math.floor(circle * 0.35) + gifts;
}

/**
 * WILL HE LET IT GO?
 *
 * `sour` is the arrears band, 0..4. Returns 0..100.
 *
 * The mercenary's floor is not zero: even a man who came for the wage will
 * overlook a season if you have been decent to his house. It is LOW, and that
 * is what keeps the risk real.
 */
export function forgiveness(who, seed, sour = 0, ctx = {}) {
  const m = motiveOf(who, seed);
  const fav = networkFavour(who, ctx);
  // Favour lifts everybody, and lifts the mercenary from almost nothing,
  // which is the only way he is ever forgiving at all.
  const lift = Math.max(-25, Math.min(45, Math.floor(fav / 2)));
  const base = m.forgiving + lift;
  // Being owed for a long time wears even a devoted man down.
  const worn = Math.max(0, (sour | 0) - 1) * 9;
  return Math.max(0, Math.min(100, base - worn));
}

/** Has he, in fact, stopped mentioning it? Deterministic per person per band. */
export function forgives(who, seed, sour = 0, ctx = {}) {
  const chance = forgiveness(who, seed, sour, ctx);
  if (chance >= 100) return true;
  if (chance <= 0) return false;
  let h = 2166136261 ^ ((seed | 0) >>> 0);
  const key = `${who && (who.id || who.name)}|${sour | 0}`;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  return (h % 100) < chance;
}

// ---------------------------------------------------------------------------
// AND THE ONES WHO COME FOR IT
// ---------------------------------------------------------------------------

/**
 * THE CHANCE HE AMBUSHES YOU FOR THE BACK PAY, as a percentage.
 *
 * Deliberately **under a third at low rungs**. A novice can run on credit and
 * mostly get away with it — that is what makes the open secret worth knowing —
 * and a great lord with a long ledger is a far better target, so the risk
 * climbs with your own station rather than with the debt alone.
 *
 * Only the mercenary ever does this. Everybody else walks, sulks, or simply
 * carries on, and that asymmetry is the point: the danger is not "unpaid
 * retainers", it is "the wrong unpaid retainer".
 */
export const AMBUSH_CAP_LOW = 30;      // the ceiling while you are nobody
export const AMBUSH_CAP = 62;          // and once you are worth robbing

export function ambushChance(who, seed, sour = 0, yourRung = 0, ctx = {}) {
  const m = motiveOf(who, seed);
  if (!m.turns) return 0;
  if ((sour | 0) < 3) return 0;                 // he waits until it is real
  if (forgives(who, seed, sour, ctx)) return 0;  // and until he has stopped excusing it
  const owed = Math.max(0, Math.min(20, (ctx.owed | 0) / 25));
  const raw = 10 + ((sour | 0) - 2) * 7 + owed;
  // The ceiling is the rung, and it is low while you are nobody.
  const cap = (yourRung | 0) <= 2
    ? AMBUSH_CAP_LOW
    : Math.min(AMBUSH_CAP, AMBUSH_CAP_LOW + ((yourRung | 0) - 2) * 6);
  return Math.max(0, Math.min(cap, Math.round(raw)));
}

/** What he is, in one line, for a player who has earned a look at him. */
export function motiveLine(who, seed, detail = 1) {
  const m = motiveOf(who, seed);
  if ((detail | 0) <= 0) return '';
  if ((detail | 0) === 1) return m.tell;
  return `${m.tell} ${pronOf(who).He} is here for ${m.name}.`;
}

// ---------------------------------------------------------------------------
// THE LORD'S OWN REASONS
//
// It is not only the retainer who has an angle. His LORD may have decided
// something about you — taken a liking, or, far more often, worked out a use
// for you. A house that wants a rider pointed at somebody will pay that
// rider's wages itself and never say so, and the retainer in front of you
// simply stops mentioning what he is owed because it is being settled
// elsewhere.
//
// That is the third source of forgiveness and the most interesting one,
// because the player never sees the transaction. They only notice that this
// particular man never asks.
// ---------------------------------------------------------------------------

export const LORD_ANGLES = [
  { id: 'none', name: 'nothing in particular', weight: 46, forgives: 0,
    tell: '' },
  { id: 'fondness', name: 'he simply likes you', weight: 12, forgives: 30,
    tell: 'His lord asked after you by name, which is not nothing.' },
  { id: 'pointing', name: 'a rider pointed at somebody', weight: 16, forgives: 45,
    tell: 'His lord has an enemy and you are going that way anyway.' },
  { id: 'watching', name: 'eyes where he cannot go', weight: 12, forgives: 40,
    tell: 'His lord wants to know what you find, and has not asked you to report.' },
  { id: 'proxy', name: 'a hand that is not his', weight: 9, forgives: 50,
    tell: 'There is something his lord wants done and cannot be seen doing.' },
  { id: 'debtOwed', name: 'a debt to somebody you helped', weight: 5, forgives: 55,
    tell: 'His lord owes somebody, and you turn out to be how it gets paid.' },
];

export const LORD_ANGLE_BY_ID = Object.fromEntries(LORD_ANGLES.map((a) => [a.id, a]));

/** What his lord wants out of you. Fixed per HOUSE, not per man. */
export function lordAngle(houseId, seed) {
  if (!houseId) return LORD_ANGLE_BY_ID.none;
  let h = 2166136261 ^ ((seed | 0) >>> 0);
  const key = String(houseId);
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  const total = LORD_ANGLES.reduce((a, x) => a + x.weight, 0);
  let n = h % total;
  for (const a of LORD_ANGLES) {
    n -= a.weight;
    if (n < 0) return a;
  }
  return LORD_ANGLE_BY_ID.none;
}

// ---------------------------------------------------------------------------
// ENTANGLEMENT — the actual cost of the open secret
//
// This is the thesis of the whole system, and it is worth saying plainly:
//
//     TAKING ON A LOT OF RETAINERS DOES NOT BANKRUPT YOU. IT SWEEPS YOU INTO
//     THEIR CONCERNS BEFORE YOU EVER RUN OUT OF MONEY.
//
// Every man with an ulterior reason brings that reason with him. The one who
// wants passage off this plane will steer you toward a stair. The one with a
// house he keeps not mentioning will find you standing in front of it. The one
// somebody sent is reporting, and what he reports has consequences you did not
// choose.
//
// So the failure mode of hiring everybody is not poverty. It is that your
// journey stops being yours. That is a much better cost than a number going
// down, and it is the reason the debt clock can afford to be forgiving.
//
// AND IT LIFTS YOU FAST. A rider with fifteen people behind them is somebody,
// whatever their own deeds say — which is exactly how it worked, and it is why
// the retinue is the quickest ladder in the game.
// ---------------------------------------------------------------------------

/** How entangled a company makes you, 0..100. */
export function entanglement(company, seed) {
  let n = 0;
  for (const who of company || []) {
    if (!who || !who.alive) continue;
    const m = motiveOf(who, seed);
    if (m.id === 'coin') continue;             // a wage-man drags nothing in
    // A stronger motive pulls harder. `forgiving` doubles as how much of his
    // own life he has brought along, which is not a coincidence: the man who
    // does not care about the money is the man who came for something else.
    n += 3 + Math.floor(m.forgiving / 22);
  }
  return Math.min(100, n);
}

/** Whose concerns you are now inside, worst first. For the pane. */
export function concernsOf(company, seed) {
  const by = new Map();
  for (const who of company || []) {
    if (!who || !who.alive) continue;
    const m = motiveOf(who, seed);
    if (m.id === 'coin') continue;
    const row = by.get(m.id) || { motive: m, who: [] };
    row.who.push(who);
    by.set(m.id, row);
  }
  return [...by.values()].sort((a, b) => b.who.length - a.who.length);
}

/**
 * WHAT A RETINUE IS WORTH TO YOUR OWN STANDING.
 *
 * Sublinear, because the twentieth man impresses nobody, but it starts fast:
 * five people behind you is the difference between a rider and a captain, and
 * that is felt immediately. This is the "lifts your status pretty fast" half
 * of the bargain, and it is why the entanglement is a price rather than a
 * punishment.
 */
export function standingFromRetinue(company) {
  const n = (company || []).filter((c) => c && c.alive).length;
  if (n <= 0) return 0;
  return Math.round(18 * Math.sqrt(n));
}

// ---------------------------------------------------------------------------
// AND THE LITTLE CHANCE HE IS SIMPLY BAD
//
// Separate from the wage-man's ambush, which is a grievance with arithmetic
// behind it. This is the other thing: once in a while somebody takes service
// with you intending harm, and no amount of paying them, courting their house
// or being decent changes it.
//
// It is ALWAYS non-zero and it is always small. That is the point of an
// unluckiness factor: it cannot be played around, only survived, and a player
// who never meets one has not been clever, they have been lucky.
// ---------------------------------------------------------------------------

/** The floor. Never zero, whatever anybody does. */
export const MALICE_FLOOR = 2;
export const MALICE_CAP = 11;

/**
 * THE UNLUCKINESS FACTORS.
 *
 * Every one is something the player cannot fully control, which is what makes
 * them luck rather than difficulty. Hiring in a bad place, hiring in a hurry,
 * hiring off a plane that grows unpleasant people.
 */
export const UNLUCK = [
  { id: 'crowd', name: 'hired in a rush', why: 'You took four people on in one '
    + 'afternoon and looked at none of them twice.' },
  { id: 'illomened', name: 'an ill-omened plane', why: 'This is not ground that '
    + 'grows helpful strangers.' },
  { id: 'desperate', name: 'hired out of desperation', why: 'You were in no '
    + 'position to be choosy and everybody present could see it.' },
  { id: 'nowitness', name: 'nobody vouched', why: 'No house, no herald, no '
    + 'third party. Just a handshake on a road.' },
];

export function maliceChance(who, seed, factors = []) {
  // The BASE sits one above the floor so that having a house behind him can
  // actually buy something without ever buying safety. The first cut started
  // at the floor, the discount was swallowed by the clamp, and the check
  // caught it: "having a lord to answer to bought nothing."
  let n = MALICE_FLOOR + 1;
  const set = new Set(factors || []);
  for (const f of UNLUCK) if (set.has(f.id)) n += 2;
  // A house behind him is worth something: a man with a lord to answer to is
  // a man who can be complained about.
  if (who && (who.houseId || who.ofHouse)) n -= 1;
  return Math.max(MALICE_FLOOR, Math.min(MALICE_CAP, n));
}

/** Is he, in fact, bad news? Fixed per person, so it cannot be re-rolled. */
export function isMalicious(who, seed, factors = []) {
  const chance = maliceChance(who, seed, factors);
  let h = 2166136261 ^ (((seed | 0) ^ 0x5bf03635) >>> 0);
  const key = String((who && (who.id || who.name)) || '');
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  return (h % 100) < chance;
}


export function selfCheck() {
  const out = [];

  // THE OPEN SECRET MUST BE TRUE: more than half have ulterior reasons.
  const share = ulteriorShare();
  if (share <= 50) {
    out.push(`only ${share}% ride for something other than the wage — the open `
      + 'secret is not a secret, it is a lie');
  }
  if (share >= 90) out.push(`${share}% are ulterior — nobody wants paying at all`);

  for (const m of MOTIVES) {
    if (!m.tell) out.push(`${m.id} has no tell — the player can never notice it`);
    if (!(m.weight > 0)) out.push(`${m.id} can never come up`);
    if (m.forgiving < 0 || m.forgiving > 100) out.push(`${m.id} forgives out of range`);
  }
  if (MOTIVES.filter((m) => m.turns).length !== 1) {
    out.push('more than one motive turns on you — the danger should be specific');
  }
  if (MOTIVE_BY_ID.coin.forgiving !== 0) out.push('the wage-man forgives on his own');

  // Fixed per person, and the whole table is reachable.
  const seen = new Set();
  for (let i = 0; i < 3000; i++) seen.add(motiveOf({ id: `m${i}` }, 4).id);
  if (seen.size !== MOTIVES.length) {
    out.push(`only ${seen.size} of ${MOTIVES.length} motives ever come up`);
  }
  const one = { id: 'steady' };
  const a = motiveOf(one, 4).id;
  for (let i = 0; i < 50; i++) {
    if (motiveOf(one, 4).id !== a) { out.push('a motive flickered'); break; }
  }
  // And an explicit motive is honoured over the roll.
  if (motiveOf({ id: 'x', motive: 'devotion' }, 1).id !== 'devotion') {
    out.push('an explicit motive was ignored');
  }

  // --- FORGIVENESS -------------------------------------------------------
  // Most of a crowd forgives; the wage-man mostly does not.
  const crowd = (sour, ctx) => {
    let yes = 0;
    for (let i = 0; i < 600; i++) if (forgives({ id: `f${i}` }, 9, sour, ctx)) yes += 1;
    return yes;
  };
  const easy = crowd(1, {});
  if (easy < 300) out.push(`only ${easy} of 600 forgave a mild debt — too harsh`);
  if (easy > 560) out.push(`${easy} of 600 forgave — nobody ever wants paying`);
  // And it wears down as the debt ages.
  if (crowd(4, {}) >= easy) out.push('a long debt is forgiven as readily as a short one');

  // A mercenary does not forgive unprompted, and DOES once you have been good
  // to his house — which is the network rule.
  const merc = { id: 'coin-man', motive: 'coin' };
  if (forgiveness(merc, 1, 1) > 20) out.push('the wage-man forgives too easily unprompted');
  const courted = forgiveness(merc, 1, 1, { lordFavour: 80, giftsToLord: 4 });
  if (courted <= forgiveness(merc, 1, 1)) out.push('being good to his lord bought nothing');

  // THE NETWORK: his lord counts for more than his acquaintances, and both
  // count for something.
  const base = networkFavour({ regard: 0 }, {});
  if (networkFavour({ regard: 0 }, { lordFavour: 50 }) <= base) out.push('a lord counts for nothing');
  if (networkFavour({ regard: 0 }, { circleFavour: 50 }) <= base) out.push('friends count for nothing');
  if (networkFavour({ regard: 0 }, { circleFavour: 50 })
      >= networkFavour({ regard: 0 }, { lordFavour: 50 })) {
    out.push('an acquaintance counts for as much as his own lord');
  }

  // --- THE AMBUSH --------------------------------------------------------
  // ONLY the mercenary, only once it is real, and UNDER A THIRD at low rungs.
  for (const m of MOTIVES) {
    if (m.turns) continue;
    if (ambushChance({ id: 'q', motive: m.id }, 1, 4, 9, { owed: 900 })) {
      out.push(`${m.id} ambushed for back pay — only the wage-man should`);
    }
  }
  if (ambushChance(merc, 1, 2, 0)) out.push('he came for you before the debt was real');
  let worst = 0;
  for (let rung = 0; rung <= 2; rung++) {
    for (let sour = 3; sour <= 4; sour++) {
      const c = ambushChance({ id: 'm', motive: 'coin' }, 1, sour, rung, { owed: 9999 });
      if (c > worst) worst = c;
    }
  }
  if (worst >= 33) out.push(`a low-rung rider risks ${worst}% — the ask was under a third`);
  if (worst === 0) out.push('a low-rung rider risks nothing at all — there is no danger');
  // And it climbs once you are worth robbing.
  const high = ambushChance({ id: 'm', motive: 'coin' }, 1, 4, 9, { owed: 9999 });
  if (high <= worst) out.push('a great lord is no better a target than a nobody');
  if (high > AMBUSH_CAP) out.push('the ambush chance is uncapped');
  // Forgiveness stops it outright.
  const kind = { id: 'm', motive: 'coin' };
  if (!ambushChance(kind, 1, 4, 9, { owed: 9999 })) {
    // fine — this particular man forgave; check the mechanism directly instead
    if (!forgives(kind, 1, 4, { lordFavour: 200 })) {
      out.push('a heavily-courted wage-man still would not forgive');
    }
  }

  // The tell says something and never leaks the mechanism.
  const line = motiveLine({ id: 'z' }, 3, 1);
  if (!line || /undefined/.test(line)) out.push('the tell is empty or broken');
  if (motiveLine({ id: 'z' }, 3, 0) !== '') out.push('level 0 told the player something');
  if (motiveLine({ id: 'z' }, 3, 2) === line) out.push('the fuller tell says no more');


  // --- THE LORD'S OWN ANGLE ----------------------------------------------
  const angles = new Set();
  for (let i = 0; i < 3000; i++) angles.add(lordAngle('h' + i, 5).id);
  if (angles.size !== LORD_ANGLES.length) {
    out.push(`only ${angles.size} of ${LORD_ANGLES.length} lord angles ever come up`);
  }
  if (lordAngle('h1', 5).id !== lordAngle('h1', 5).id) out.push('a lord angle flickered');
  if (lordAngle(null, 5).id !== 'none') out.push('a man with no house has a scheming lord');
  // Most houses want nothing in particular, or the world is all conspiracy.
  let plain = 0;
  for (let i = 0; i < 2000; i++) if (lordAngle('x' + i, 2).id === 'none') plain += 1;
  if (plain < 600) out.push(`only ${plain} of 2000 houses want nothing — all conspiracy`);
  if (plain > 1500) out.push('almost no house has an angle — the layer does nothing');
  for (const a of LORD_ANGLES) {
    if (a.id !== 'none' && !a.tell) out.push(`the ${a.id} angle has no tell`);
    if (a.id === 'none' && a.forgives) out.push('a lord with no angle still forgives');
  }

  // --- ENTANGLEMENT: the actual price of hiring everybody -----------------
  const wageMen = Array.from({ length: 12 }, (_, i) => ({ id: 'w' + i, alive: true, motive: 'coin' }));
  const others = Array.from({ length: 12 }, (_, i) => ({ id: 'o' + i, alive: true, motive: 'passage' }));
  if (entanglement(wageMen, 1) !== 0) out.push('a company of pure mercenaries entangled you');
  if (entanglement(others, 1) <= 0) out.push('a company of schemers entangled you in nothing');
  if (entanglement([], 1) !== 0) out.push('an empty company entangled you');
  if (entanglement(others, 1) > 100) out.push('entanglement is uncapped');
  // It RISES with the size of the company - the reported shape of the thing.
  if (entanglement(others.slice(0, 3), 1) >= entanglement(others, 1)) {
    out.push('a bigger retinue drags you into no more than a small one');
  }
  const c = concernsOf(others.concat(wageMen), 1);
  if (!c.length) out.push('nobody brought a concern');
  if (c.some((r) => r.motive.id === 'coin')) out.push('a wage-man was listed as a concern');

  // AND IT LIFTS YOU FAST, which is the other half of the bargain.
  if (standingFromRetinue([]) !== 0) out.push('an empty company lifted your standing');
  const five = standingFromRetinue(others.slice(0, 5));
  const solo = standingFromRetinue(others.slice(0, 1));
  if (five <= solo * 2) out.push('five people are barely better than one - not fast enough');
  // Sublinear: the twentieth man impresses nobody.
  const twenty = standingFromRetinue(Array.from({ length: 20 }, (_, i) => ({ id: 'z' + i, alive: true })));
  if (twenty >= five * 4) out.push('the twentieth man counts as much as the second');
  if (twenty <= five) out.push('a large retinue is worth no more than a small one');

  // --- AND THE LITTLE CHANCE HE IS JUST BAD ------------------------------
  // ALWAYS non-zero. That is the whole nature of an unluckiness factor.
  if (maliceChance({ houseId: 'h' }, 1, []) < MALICE_FLOOR) {
    out.push('somebody was guaranteed safe - there must always be a chance');
  }
  if (maliceChance({}, 1, ['crowd', 'illomened', 'desperate', 'nowitness']) > MALICE_CAP) {
    out.push('the malice chance is uncapped');
  }
  // And every factor really moves it.
  for (const f of UNLUCK) {
    if (maliceChance({}, 1, [f.id]) <= maliceChance({}, 1, [])) {
      out.push(`the ${f.id} factor changes nothing`);
    }
    if (!f.why) out.push(`the ${f.id} factor cannot explain itself`);
  }
  // A house behind him helps, but never to zero.
  if (maliceChance({ houseId: 'h' }, 1, []) >= maliceChance({}, 1, [])) {
    out.push('having a lord to answer to bought nothing');
  }
  // Rare, but real, over a crowd - and rarer than the ambush.
  let bad = 0;
  for (let i = 0; i < 2000; i++) if (isMalicious({ id: 'p' + i }, 3, [])) bad += 1;
  if (bad === 0) out.push('not one person in two thousand meant harm');
  if (bad > 120) out.push(`${bad} in 2000 meant harm - that is not a little chance`);
  // Fixed per person.
  const him = { id: 'fixed' };
  const v = isMalicious(him, 3, []);
  for (let i = 0; i < 30; i++) if (isMalicious(him, 3, []) !== v) { out.push('malice flickered'); break; }
  return out;
}

export default { motiveOf, forgives, ambushChance, motiveLine, selfCheck };
