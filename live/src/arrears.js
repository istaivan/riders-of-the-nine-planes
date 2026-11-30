// ============================================================================
// ARREARS — you may agree to anything. Paying is a separate problem. v5.43.
//
// ── THE RULE, AND WHY IT IS BETTER THAN THE ONE IT REPLACES ───────────────
// Until now, every agreement in this game was gated on the coin in your purse
// at the moment you made it. Not enough for a serjeant? He refuses. Not enough
// for the barding? The shop says no. That is a WALL, and a wall teaches the
// player one thing: go away and come back richer.
//
// The rule now is the one the period actually ran on:
//
//     NOBODY REFUSES AT THE POINT OF AGREEMENT. They agree, they follow you,
//     they hand over the goods — AND THEY EXPECT TO BE PAID. It is on the
//     cavalier to find the money before patience runs out.
//
// A wall becomes a clock, and a clock is a game. The refusal has not been
// removed; it has been MOVED, from the moment of hiring to the moment of not
// paying, where it is a story instead of a rejection. A retinue you cannot
// afford is the most interesting position a player can be in: it is exactly
// how real captains ended up sacking cities they had no orders to sack.
//
// ── AND IT IS NOT ONLY WAGES ──────────────────────────────────────────────
// Every agreement or contract the Great Game knows about takes credit the same
// way: a purchase, a dowry, a tribute, a ransom, a toll, a commission, a
// sponsorship, a mercenary's month. If two parties shake on it, one of them
// can be owed.
//
// ── AND CREDITORS ARE NOT INTERCHANGEABLE ─────────────────────────────────
// The thing that makes this a system rather than a counter is that being owed
// money does DIFFERENT THINGS to different people. A retainer grumbles, then
// soldiers badly, then goes — and the last of those takes his kit and his
// opinion of you with him. A lord owed tribute does not grumble at all; he
// takes a parcel. An ostler repossesses the horse, and he does it while you
// are asleep. Who you borrow from is a real decision.
//
// ── IMPARTIAL ─────────────────────────────────────────────────────────────
// This is not a punishment system aimed at the player. A rival house that
// cannot pay its retinue loses it, on the same clock, by the same rules — see
// `houseInArrears`. A strategic layer that only ever bills the player is a
// scoreboard with a grudge.
// ============================================================================

import { pickModule } from './polyglot.js';

/**
 * THE PERISTALTIC PAIRING — v5.44.
 *
 * The SCHEDULE half of this module (grace, souring, patience) is devolved to
 * `odin/arrears.odin`, which expresses it better than JavaScript can: the
 * tables are `[Obligation]T` enumerated arrays, so forgetting a kind's
 * patience is a compile error rather than an `undefined` at run time, and the
 * two invariants that make the schedule mean anything are folded into
 * `#assert` and decided by the compiler.
 *
 * The LEDGER half stays here, and should: creditors with names, consequences
 * that make a man walk off a map, a purse to debit. Odin has no business
 * knowing any of that.
 *
 * Everything below answers from the module when it is there and from the
 * arithmetic written out underneath when it is not — and
 * `tools/arrears_parity.mjs` drives both over the whole table so a drift in
 * either is a failure rather than a surprise.
 */
function odin() {
  const m = pickModule('odin_module', 'odin');
  return m && typeof m.ar_souring === 'function' ? m : null;
}

/** The kind index the Odin knows this obligation by. Order IS the wire. */
export function kindIndex(id) {
  return OBLIGATIONS.findIndex((k) => k.id === id);
}

/** How overdue something is, in words a player can act on. */
export const SOURING = [
  { at: 0, id: 'current', name: 'paid up' },
  { at: 1, id: 'owed', name: 'owed' },
  { at: 2, id: 'grumbling', name: 'grumbling' },
  { at: 3, id: 'sour', name: 'sour' },
  { at: 4, id: 'done', name: 'done waiting' },
];

/**
 * THE KINDS OF THING THAT CAN BE OWED.
 *
 * `grace` is how many turns of lateness pass before souring begins, and it is
 * the creditor's temperament rather than the size of the debt. `patience` is
 * how many souring steps they take before they ACT. `act` names what they do,
 * and the whole design is in that column: these are not four flavours of the
 * same penalty.
 */
export const OBLIGATIONS = [
  { id: 'wages', name: 'wages', grace: 8, patience: 4, act: 'walks',
    of: 'coin',
    note: 'A soldier will follow you unpaid for a while — longer than you would '
        + 'think, and much longer if he likes you. Then he goes, and he goes with '
        + 'his kit and his opinion of you.' },
  { id: 'purchase', name: 'a purchase on account', grace: 6, patience: 3, act: 'repossess',
    of: 'coin',
    note: 'The smith let you walk out with it. He knows exactly where you sleep.' },
  { id: 'remount', name: 'a horse on account', grace: 10, patience: 3, act: 'repossess',
    of: 'coin',
    note: 'An ostler will let a cavalier ride out owing. He will also take the '
        + 'beast back in the night, and he will not wake you to discuss it.' },
  { id: 'toll', name: 'a toll unpaid', grace: 3, patience: 2, act: 'bar',
    of: 'coin',
    note: 'The gate does not argue. It simply stops opening for you.' },
  { id: 'ransom', name: 'a ransom', grace: 12, patience: 4, act: 'shame',
    of: 'coin',
    note: 'A ransom unpaid is the one debt the whole board hears about. It is not '
        + 'the money; it is that you gave your word in front of witnesses.' },
  { id: 'tribute', name: 'tribute', grace: 4, patience: 2, act: 'seize',
    of: 'essence',
    note: 'A lord owed tribute does not grumble. He takes ground, and he is '
        + 'entitled to, and everybody agrees he is entitled to.' },
  { id: 'dowry', name: 'a settlement', grace: 16, patience: 4, act: 'annul',
    of: 'coin',
    note: 'A marriage settlement is a contract between HOUSES. Fail it and the '
        + 'contract fails, which is a thing lawyers do rather than soldiers.' },
  { id: 'commission', name: 'a commission', grace: 6, patience: 3, act: 'blacklist',
    of: 'coin',
    note: 'Take the work, take the advance, do not deliver, and the office that '
        + 'hired you stops hiring you. Offices talk to each other.' },
  { id: 'sponsorship', name: "a patron's stake", grace: 20, patience: 4, act: 'disown',
    of: 'coin',
    note: 'A patron who has staked you is the most patient creditor you will ever '
        + 'have and the worst one to disappoint. They are not owed money. They are '
        + 'owed being right about you.' },
  { id: 'mercenary', name: "a company's month", grace: 2, patience: 2, act: 'defect',
    of: 'coin',
    note: 'A hired company is not your retinue and never pretended to be. They are '
        + 'paid by the month, and there is always somebody else hiring.' },
];

export const OBLIGATION_BY_ID = Object.fromEntries(OBLIGATIONS.map((o) => [o.id, o]));

/** What a creditor DOES, once patience is gone. */
export const CONSEQUENCE = {
  walks: 'they leave, and take their kit',
  repossess: 'it is taken back',
  bar: 'the way is shut to you',
  shame: 'the board is told',
  seize: 'ground changes hands',
  annul: 'the contract fails',
  blacklist: 'the work dries up',
  disown: 'the stake is withdrawn',
  defect: 'they take the other offer',
};

/** A fresh ledger. Plain data, so it saves and loads without help. */
export function newLedger() {
  return { debts: [], seq: 0, paidEver: 0, walkedEver: 0 };
}

/**
 * ENTER INTO SOMETHING YOU CANNOT PAY FOR.
 *
 * Returns the debt. It NEVER refuses — that is the whole point — and a caller
 * that wants to know whether the player could actually afford it should look
 * at `amount` against their purse itself and say so in the flavour, not here.
 *
 * `owed` may be zero, and a zero debt is filed anyway: an agreement that has
 * been fully paid at the moment it was made is still an agreement, and the
 * ledger is the record of what you have promised as much as what you owe.
 */
export function pledge(ledger, spec) {
  if (!ledger) return null;
  const kind = OBLIGATION_BY_ID[spec && spec.kind] || OBLIGATION_BY_ID.purchase;
  const debt = {
    id: `d${ledger.seq += 1}`,
    kind: kind.id,
    to: (spec && spec.to) || 'somebody',
    toId: (spec && spec.toId) || null,
    amount: Math.max(0, (spec && spec.amount) | 0),
    paid: Math.max(0, (spec && spec.paid) | 0),
    of: (spec && spec.of) || kind.of,
    since: (spec && spec.turn) | 0,
    note: (spec && spec.note) || '',
    // Regard buys grace. Credit is reputational, and always has been.
    goodwill: Math.max(-40, Math.min(60, (spec && spec.goodwill) | 0)),
    soured: 0,
    settled: false,
    acted: false,
  };
  ledger.debts.push(debt);
  return debt;
}

/** What is still owed on one debt. */
export function outstanding(debt) {
  if (!debt || debt.settled) return 0;
  return Math.max(0, (debt.amount | 0) - (debt.paid | 0));
}

/** Everything still owed, in one currency. */
export function totalOwed(ledger, of) {
  if (!ledger) return 0;
  return ledger.debts.reduce(
    (a, d) => a + ((!of || d.of === of) ? outstanding(d) : 0), 0);
}

/**
 * HOW LONG THIS CREDITOR WILL WAIT.
 *
 * Grace from the kind, plus goodwill, plus a standing bonus. A rider whose
 * name is worth something is lent to for longer, which is the correct and
 * slightly unfair way credit has always worked.
 */
export function graceFor(debt, standing) {
  const kind = OBLIGATION_BY_ID[debt && debt.kind] || OBLIGATION_BY_ID.purchase;
  const m = odin();
  if (m) {
    const g = m.ar_grace(kindIndex(kind.id), (debt.goodwill | 0), standing | 0);
    if (g >= 0) return g;
  }
  const g = kind.grace
    + Math.floor((debt.goodwill | 0) / 12)
    + Math.floor(Math.max(0, standing | 0) / 40);
  return Math.max(1, g);
}

/**
 * WHICH SOURING BAND AN AGE FALLS IN — the distillate, in Odin or in the twin.
 *
 * Written as a function of AGE rather than read off the debt, because that is
 * the shape that can be devolved: no state, no strings, integers in and an
 * integer out.
 */
export function souringAt(kindId, age, goodwill, standing) {
  const k = OBLIGATION_BY_ID[kindId] || OBLIGATION_BY_ID.purchase;
  const m = odin();
  if (m) {
    const s = m.ar_souring(kindIndex(k.id), age | 0, goodwill | 0, standing | 0);
    if (s >= 0) return s;
  }
  const g = graceFor({ kind: k.id, goodwill: goodwill | 0 }, standing | 0);
  if ((age | 0) < g) return 0;
  const step = Math.max(2, Math.floor(g / 2));
  return Math.min(4, 1 + Math.floor(((age | 0) - g) / step));
}

/** The first age at which this creditor acts. What a HUD would want. */
export function dueAt(kindId, goodwill, standing) {
  const k = OBLIGATION_BY_ID[kindId] || OBLIGATION_BY_ID.purchase;
  const m = odin();
  if (m) {
    const d = m.ar_due_at(kindIndex(k.id), goodwill | 0, standing | 0);
    if (d >= 0) return d;
  }
  const g = graceFor({ kind: k.id, goodwill: goodwill | 0 }, standing | 0);
  const step = Math.max(2, Math.floor(g / 2));
  return k.patience <= 1 ? g : g + (k.patience - 1) * step;
}

/** Which side is answering the schedule. For the graft page. */
export function scheduleBackend() { return odin() ? 'odin' : 'twin'; }

/** Which souring band a debt is in, 0..4. */
export function souringOf(debt) {
  return Math.max(0, Math.min(4, (debt && debt.soured) | 0));
}

/** The word for it. */
export function souringName(debt) {
  return SOURING[souringOf(debt)].name;
}

/**
 * HAS THIS CREDITOR RUN OUT OF PATIENCE?
 *
 * `patience` is the souring BAND at which they act, not a count on top of it.
 * The first cut read `>= patience + 1`, and since souring is capped at 4 and
 * wages have patience 4, a serjeant could never actually leave: the debt aged
 * forever and nothing happened. Caught by the module's own check on the first
 * run, which is the only reason it is not in the shipped game.
 *
 * So: a mercenary company (patience 2) acts as soon as it is GRUMBLING, and a
 * patron (patience 4) waits until DONE WAITING. That is the difference between
 * them, and it is the whole reason to borrow from one rather than the other.
 */
export function outOfPatience(debt) {
  const kind = OBLIGATION_BY_ID[debt && debt.kind] || OBLIGATION_BY_ID.purchase;
  return souringOf(debt) >= kind.patience;
}

/**
 * PAY WHAT YOU CAN, DEAREST TEMPER FIRST.
 *
 * Not largest debt first and not oldest first: the debt that is about to cost
 * you something is the one to pay, and a player who hands over everything they
 * have should have it spent on the man who is about to walk rather than on the
 * patron who will wait another twenty turns.
 *
 * Pure. Returns `{ spent, cleared, calmed }` and mutates the ledger; the purse
 * is the caller's to debit, because only the caller knows where coin lives.
 */
export function payWhatYouCan(ledger, purse, of = 'coin') {
  const out = { spent: 0, cleared: [], calmed: [] };
  if (!ledger || (purse | 0) <= 0) return out;
  let left = purse | 0;

  const queue = ledger.debts
    .filter((d) => !d.settled && d.of === of && outstanding(d) > 0)
    .sort((a, b) => {
      const pa = OBLIGATION_BY_ID[a.kind].patience - souringOf(a);
      const pb = OBLIGATION_BY_ID[b.kind].patience - souringOf(b);
      if (pa !== pb) return pa - pb;              // closest to acting, first
      return outstanding(a) - outstanding(b);     // then the cheapest to clear
    });

  for (const d of queue) {
    if (left <= 0) break;
    const owed = outstanding(d);
    const pay = Math.min(left, owed);
    d.paid += pay;
    left -= pay;
    out.spent += pay;
    ledger.paidEver += pay;
    if (outstanding(d) === 0) {
      d.settled = true;
      d.soured = 0;
      out.cleared.push(d);
    } else if (pay > 0 && d.soured > 0) {
      // A PART PAYMENT BUYS TIME, and it must, or the only strategy is to
      // ignore everybody until you can clear somebody outright. Handing a
      // grumbling serjeant half his back pay is exactly what a captain in
      // this position did, and it worked.
      d.soured -= 1;
      out.calmed.push(d);
    }
  }
  return out;
}

/**
 * ONE TURN OF EVERYBODY'S PATIENCE.
 *
 * Returns `[{ debt, event }]` where event is 'sour' or 'act'. Pure with
 * respect to the world: it decides what happens and the caller performs it,
 * because a retainer walking off is a thing only the game can do.
 */
export function tickArrears(ledger, turn, standing) {
  const news = [];
  if (!ledger) return news;
  for (const d of ledger.debts) {
    if (d.settled || d.acted) continue;
    if (outstanding(d) <= 0) { d.settled = true; continue; }
    const age = (turn | 0) - (d.since | 0);
    const grace = graceFor(d, standing);
    if (age < grace) continue;
    // One step of souring per grace-length past the grace.
    // v5.44: asked of the pairing, so the module decides it when it is there.
    const want = souringAt(d.kind, age, d.goodwill | 0, standing | 0);
    if (want > d.soured) {
      d.soured = want;
      if (outOfPatience(d)) {
        d.acted = true;
        news.push({ debt: d, event: 'act' });
      } else {
        news.push({ debt: d, event: 'sour' });
      }
    }
  }
  return news;
}

/** What a debt is about to do, said out loud. */
export function threatLine(debt) {
  const kind = OBLIGATION_BY_ID[debt && debt.kind];
  if (!kind) return '';
  const left = kind.patience - souringOf(debt);
  if (left <= 0) return CONSEQUENCE[kind.act];
  return `${debt.to} is ${souringName(debt)} over ${kind.name} — `
       + `${outstanding(debt)} ${debt.of}`;
}

/**
 * THE MARK FOR A KIND OF DEBT.
 *
 * Drawn on a TALLY-STICK ground, which is not decoration: a split hazel tally
 * is what a medieval debt physically WAS, and the notches on it are the sum.
 * The number of notches is the kind's patience, so the stick itself says how
 * long this creditor waits.
 *
 * Null for an unknown kind rather than a default mark — same rule as
 * `tradeIcon`. A missing badge should look missing.
 */
export function owedIcon(kindId) {
  return OBLIGATION_BY_ID[kindId] ? `assets/gen/owed-${kindId}.png` : null;
}

/** The whole ledger in one line, for the strip. */
export function arrearsLine(ledger) {
  if (!ledger || !ledger.debts.length) return '';
  const live = ledger.debts.filter((d) => !d.settled && outstanding(d) > 0);
  if (!live.length) return 'you owe nobody anything';
  const coin = totalOwed(ledger, 'coin');
  const ess = totalOwed(ledger, 'essence');
  const worst = live.slice().sort((a, b) => souringOf(b) - souringOf(a))[0];
  const bits = [];
  if (coin) bits.push(`${coin} coin`);
  if (ess) bits.push(`${ess} essence`);
  return `owing ${bits.join(' and ')} to ${live.length}`
       + (souringOf(worst) >= 2 ? ` — ${worst.to} is ${souringName(worst)}` : '');
}

/**
 * WHAT A RETAINER THINKS OF BEING OWED.
 *
 * A number the rest of the game can act on without importing this whole file:
 * subtract it from bond, from morale, from whatever the caller keeps. Bounded,
 * because a man owed a fortune is not infinitely angrier than a man owed a lot.
 */
export function grudgeOf(ledger, whoId) {
  if (!ledger || !whoId) return 0;
  let g = 0;
  for (const d of ledger.debts) {
    if (d.settled || d.toId !== whoId) continue;
    g += souringOf(d) * 4 + Math.min(8, Math.floor(outstanding(d) / 25));
  }
  return Math.min(40, g);
}

/**
 * AND IT HAPPENS TO EVERYBODY ELSE TOO.
 *
 * A rival house's wage bill against what its ground pays. Returns how many
 * souring steps that house is in, so the Great Game can shed its retinue on
 * the same rules the player lives under.
 *
 * This is the impartiality clause and it is load-bearing: a debt system that
 * only ever bills the player is a punishment, and a debt system everybody
 * lives under is a world. A house that overextends loses its men to the same
 * arithmetic, and a player who notices that can wait for it to happen.
 */
export function houseInArrears(house) {
  if (!house) return 0;
  const bill = ((house.retinue && house.retinue.length) || 0) * 6
    + ((house.garrisons | 0) * 4);
  const income = (house.yield | 0) + Math.floor((house.power | 0) / 8);
  if (bill <= income) return 0;
  const short = bill - income;
  return Math.max(1, Math.min(4, Math.ceil(short / Math.max(4, Math.floor(bill / 4)))));
}

export function selfCheck() {
  const out = [];

  // Every kind must name a consequence that exists, or a debt comes due and
  // nothing happens - which is the failure this whole module is against.
  for (const k of OBLIGATIONS) {
    if (!CONSEQUENCE[k.act]) out.push(`${k.id} acts by "${k.act}" and nothing does that`);
    if (k.grace < 1) out.push(`${k.id} has no grace at all`);
    if (k.patience < 1) out.push(`${k.id} has no patience at all`);
    if (!k.note) out.push(`${k.id} has no reason written down`);
  }
  if (new Set(OBLIGATIONS.map((k) => k.id)).size !== OBLIGATIONS.length) {
    out.push('two obligations share an id');
  }
  // The consequences must be DIFFERENT, or this is one penalty in ten coats.
  if (new Set(OBLIGATIONS.map((k) => k.act)).size < 6) {
    out.push('the creditors all do much the same thing');
  }

  // THE RULE, asked of the function: pledging NEVER refuses, whatever the purse.
  const L = newLedger();
  const d = pledge(L, { kind: 'wages', to: 'a serjeant', toId: 's1', amount: 70, turn: 0 });
  if (!d) out.push('an agreement was refused for want of coin — the whole point');
  if (outstanding(d) !== 70) out.push('a debt did not record what was owed');
  if (totalOwed(L, 'coin') !== 70) out.push('the ledger does not total');
  if (souringOf(d) !== 0) out.push('a fresh debt is already sour');

  // Grace, then souring, then action - and not before.
  const grace = graceFor(d, 0);
  if (tickArrears(L, grace - 1, 0).length) out.push('a debt soured inside its grace');
  if (souringOf(d) !== 0) out.push('a debt inside grace has soured');
  let acted = false;
  for (let t = grace; t < grace + 60 && !acted; t++) {
    for (const ev of tickArrears(L, t, 0)) if (ev.event === 'act') acted = true;
  }
  if (!acted) out.push('a debt never came due, however long it was left');
  if (!d.acted) out.push('the creditor acted and the debt does not know it');

  // PART PAYMENT BUYS TIME. Without this the only strategy is to ignore
  // everybody until you can clear somebody outright.
  const L2 = newLedger();
  const d2 = pledge(L2, { kind: 'wages', to: 'a billman', toId: 'b1', amount: 100, turn: 0 });
  d2.soured = 2;
  const paid = payWhatYouCan(L2, 30);
  if (paid.spent !== 30) out.push('a part payment did not spend what it had');
  if (souringOf(d2) !== 1) out.push('a part payment bought no time at all');
  if (d2.settled) out.push('a part payment settled a debt it did not clear');
  const rest = payWhatYouCan(L2, 500);
  if (rest.spent !== 70) out.push(`clearing the rest spent ${rest.spent}, not 70`);
  if (!d2.settled) out.push('a fully paid debt is not settled');
  if (totalOwed(L2, 'coin') !== 0) out.push('a settled ledger still totals');

  // THE DEAREST TEMPER IS PAID FIRST. A player who hands over everything
  // should have it spent on the man about to walk, not the patient patron.
  const L3 = newLedger();
  const patron = pledge(L3, { kind: 'sponsorship', to: 'a patron', amount: 50, turn: 0 });
  const merc = pledge(L3, { kind: 'mercenary', to: 'a company', amount: 50, turn: 0 });
  merc.soured = 2;
  payWhatYouCan(L3, 50);
  if (outstanding(merc) !== 0) out.push('the company about to defect was not paid first');
  if (outstanding(patron) !== 50) out.push('the patient patron was paid over the angry company');

  // Currencies do not cross. Coin does not settle tribute.
  const L4 = newLedger();
  const trib = pledge(L4, { kind: 'tribute', to: 'a lord', amount: 40, turn: 0 });
  if (trib.of !== 'essence') out.push('tribute is not owed in essence');
  payWhatYouCan(L4, 100, 'coin');
  if (outstanding(trib) !== 40) out.push('coin paid off a debt owed in essence');
  payWhatYouCan(L4, 100, 'essence');
  if (outstanding(trib) !== 0) out.push('essence did not pay a debt owed in essence');

  // Standing and goodwill buy grace, and a stranger gets less than a friend.
  const cold = { kind: 'wages', goodwill: -30 };
  const warm = { kind: 'wages', goodwill: 50 };
  if (graceFor(warm, 0) <= graceFor(cold, 0)) out.push('goodwill bought no patience');
  if (graceFor(cold, 400) <= graceFor(cold, 0)) out.push('standing bought no credit');
  if (graceFor({ kind: 'wages', goodwill: -999 }, -999) < 1) {
    out.push('grace went to zero — somebody would act on the turn they agreed');
  }

  // A grudge is bounded and belongs to the right person.
  const L5 = newLedger();
  const g1 = pledge(L5, { kind: 'wages', to: 'A', toId: 'A', amount: 900, turn: 0 });
  g1.soured = 4;
  if (grudgeOf(L5, 'A') <= 0) out.push('a man owed nine hundred bears no grudge');
  if (grudgeOf(L5, 'B') !== 0) out.push('somebody else took the grudge');
  if (grudgeOf(L5, 'A') > 40) out.push('the grudge is unbounded');

  // AND IT IS IMPARTIAL. A house that overextends is in arrears by the same
  // arithmetic, with no player anywhere in the calculation.
  if (houseInArrears({ retinue: new Array(2), yield: 40, power: 100 }) !== 0) {
    out.push('a solvent house was reported in arrears');
  }
  const broke = houseInArrears({ retinue: new Array(40), garrisons: 6, yield: 2, power: 4 });
  if (broke <= 0) out.push('a house with forty men and no income is not in arrears');
  if (broke > 4) out.push('house arrears are unbounded');

  // The strip says something true, and something different when it is bad.
  const L6 = newLedger();
  if (arrearsLine(L6) !== '') out.push('an empty ledger said something');
  const q = pledge(L6, { kind: 'wages', to: 'Joe', toId: 'j', amount: 12, turn: 0 });
  if (!/12 coin/.test(arrearsLine(L6))) out.push('the strip does not name the sum');
  q.soured = 3;
  if (!/sour/.test(arrearsLine(L6))) out.push('the strip does not warn when it is bad');

  return out;
}

export default { newLedger, pledge, payWhatYouCan, tickArrears, arrearsLine, selfCheck };
