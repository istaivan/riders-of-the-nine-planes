// ============================================================================
// POWERS — what a magic item DOES, including the ones you are wearing.
//
// v3.82, and it closes a real complaint: magic items in this game had come to
// mean *things you drink*. A wand, a staff and a rod could be zapped; a potion
// could be drunk; and everything else magical — the ring, the cloak, the
// gorget, the barding, the sword you are actually holding — was a bag of
// PASSIVE NUMBERS. `z` only ever opened the PACK, so a worn item could not be
// invoked at all, and "use a magic item" quietly came to mean "use a
// consumable", which is a tiny corner of what magic items are for.
//
// ── THE RULE ──────────────────────────────────────────────────────────────
//
//     IF IT IS MAGICAL, IT DOES SOMETHING YOU CAN CHOOSE TO DO.
//
// A magical cloak is not merely +2 to a number. It is a cloak you can pull
// around yourself. That is the whole design here: every worn slot has a power
// appropriate to the thing that occupies it, and an item that is magical
// (unique, named, or carrying real bonuses) carries that power with charges.
//
// ── THE PIECE THAT MATTERS MOST: DOUBLING ─────────────────────────────────
// The interesting case, and the one asked about, is a piece that is BOTH
// armour and magic — a warded gorget, a cloak of the long stride. Those must
// not have to choose. They keep every passive bonus they had AND gain an
// activation, and the activation is drawn from what the piece IS: a shield
// braces, boots stride, a helm reveals, a ring spends. Armour that had to stop
// being armour to be magic would be a downgrade wearing a new name.
//
// ── AND IT COSTS ──────────────────────────────────────────────────────────
// Charges, and a cooldown, and for the strongest of them essence. A power with
// no cost is not a decision, and this game already learned that lesson twice
// (see `invoke` and `offer` in audience.js).
// ============================================================================

/**
 * What each worn slot can be made to do.
 *
 * Keyed by slot TYPE rather than by item, so a new item in an old slot
 * inherits a sensible power without anybody writing a table row for it — and
 * so the power always fits the thing: a shield braces, it does not blink.
 */
export const SLOT_POWERS = {
  cloak:  { id: 'blink', name: 'draw the cloak', charges: 3, cool: 8,
            kind: 'blink', range: 6,
            line: 'You draw the cloak about you and are somewhere else.' },
  shield: { id: 'brace', name: 'set the shield', charges: 4, cool: 6,
            kind: 'buff', buff: 'ward', duration: 6,
            line: 'You set the shield. The next few blows will find it first.' },
  feet:   { id: 'stride', name: 'lengthen the stride', charges: 4, cool: 6,
            kind: 'buff', buff: 'haste', duration: 6,
            line: 'The stride lengthens. Momentum stops bleeding out of you.' },
  head:   { id: 'reveal', name: 'read the ground', charges: 3, cool: 10,
            kind: 'reveal', range: 9,
            line: 'The helm reads the ground. What was hidden is simply there.' },
  finger: { id: 'spend', name: 'spend the ring', charges: 2, cool: 12,
            kind: 'blast', power: 9,
            line: 'The ring spends itself outward. Something gives.' },
  neck:   { id: 'ward', name: 'call on the gorget', charges: 3, cool: 9,
            kind: 'heal', amount: 12,
            line: 'The gorget answers, and closes what was open.' },
  wield:  { id: 'sunder', name: 'sunder with it', charges: 3, cool: 7,
            kind: 'blast', power: 13, needsFoe: true,
            line: 'You bring it round in the way it was made for.' },
  hold:   { id: 'flare', name: 'raise it', charges: 4, cool: 5,
            kind: 'reveal', range: 7,
            line: 'You raise it, and the dark gives a little ground.' },
  body:   { id: 'harden', name: 'harden the mail', charges: 2, cool: 14,
            kind: 'buff', buff: 'ward', duration: 10,
            line: 'The mail hardens. For a while very little of this will matter.' },
  arms:   { id: 'grip', name: 'set the vambrace', charges: 3, cool: 8,
            kind: 'buff', buff: 'empower', duration: 6,
            line: 'The vambrace sets. What you cast next will land heavier.' },
  hands:  { id: 'seize', name: 'close the gauntlet', charges: 3, cool: 8,
            kind: 'buff', buff: 'empower', duration: 5,
            line: 'The gauntlet closes. Your grip is not going to be the problem.' },
  waist:  { id: 'gird', name: 'cinch the belt', charges: 3, cool: 9,
            kind: 'heal', amount: 8,
            line: 'You cinch the belt and find you can stand up straighter.' },
  legs:   { id: 'vault', name: 'set the greaves', charges: 3, cool: 7,
            kind: 'buff', buff: 'haste', duration: 5,
            line: 'The greaves set. The ground comes past faster.' },
  wrist:  { id: 'turn', name: 'turn the bracer', charges: 3, cool: 8,
            kind: 'buff', buff: 'ward', duration: 5,
            line: 'The bracer turns, and so does the next thing aimed at you.' },
  light:  { id: 'kindle', name: 'kindle it', charges: 5, cool: 4,
            kind: 'reveal', range: 8,
            line: 'It kindles, and the plane admits to a little more of itself.' },
};

/** Mount barding gets powers too — the animal is half the kit. */
export const BARDING_POWERS = {
  chanfron: { id: 'toss', name: 'toss the head', charges: 3, cool: 7,
              kind: 'buff', buff: 'ward', duration: 5,
              line: 'The chanfron comes up. The mount takes the next one on the plate.' },
  crinet:   { id: 'arch', name: 'arch the neck', charges: 3, cool: 8,
              kind: 'buff', buff: 'empower', duration: 5,
              line: 'The crinet rings once and the beast decides it is not tired.' },
};

/**
 * IS THIS ITEM MAGICAL?
 *
 * Deliberately generous: unique, named, arcanum-touched, or carrying real
 * bonuses. The point of this file is that magic is not a separate category of
 * object — a good sword IS a magic item, and the game should let you use it as
 * one rather than only adding its numbers up.
 */
export function isMagical(it) {
  if (!it) return false;
  if (it.unique || it.artifactId || it.named) return true;
  if (it.arcana) return true;
  if (it.device) return true;
  const b = it.bonuses || {};
  return Object.keys(b).some((k) => Math.abs(b[k] | 0) >= 2);
}

/** The power a worn item carries, or null. */
export function powerOf(it, slotType) {
  if (!isMagical(it)) return null;
  const table = BARDING_POWERS[slotType] ? BARDING_POWERS : SLOT_POWERS;
  const base = table[slotType];
  if (!base) return null;
  // A unique piece is a little deeper than a merely good one.
  const bonus = it.unique || it.artifactId ? 2 : 0;
  return Object.assign({}, base, {
    charges: base.charges + bonus,
    slotType,
  });
}

/** Charges left on this item's power, initialising on first ask. */
export function chargesLeft(it, slotType) {
  const p = powerOf(it, slotType);
  if (!p) return 0;
  if (it.powerUsed === undefined) it.powerUsed = 0;
  return Math.max(0, p.charges - (it.powerUsed | 0));
}

export function onCooldown(it, turn) {
  return (it && it.powerCool | 0) > (turn | 0) ? (it.powerCool | 0) - (turn | 0) : 0;
}

/**
 * Spend a use. Returns { ok, why, power }.
 *
 * Refusals name the reason, because a magic item that simply does nothing when
 * you press the key is indistinguishable from a bug.
 */
export function invokePower(it, slotType, turn, essence) {
  const p = powerOf(it, slotType);
  if (!p) return { ok: false, why: 'There is nothing in it to call on.', power: null };
  const cool = onCooldown(it, turn);
  if (cool > 0) {
    return { ok: false, why: `It is not ready. ${cool} more.`, power: p };
  }
  if (chargesLeft(it, slotType) <= 0) {
    return { ok: false, why: 'It is spent. Whatever was in it has gone.', power: p };
  }
  const cost = p.kind === 'blast' ? 2 : 0;
  if (cost && (essence | 0) < cost) {
    return { ok: false, why: `That wants ${cost} essence and you have ${essence | 0}.`, power: p };
  }
  it.powerUsed = (it.powerUsed | 0) + 1;
  it.powerCool = (turn | 0) + p.cool;
  return { ok: true, why: p.line, power: p, cost };
}

/** One short line for the kit page, so a piece says what it can do. */
export function powerLine(it, slotType, turn) {
  const p = powerOf(it, slotType);
  if (!p) return '';
  const left = chargesLeft(it, slotType);
  const cool = onCooldown(it, turn);
  if (cool > 0) return `${p.name} — ${cool} to ready`;
  return `${p.name} — ${left}/${p.charges}`;
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];

  // EVERY WORN SLOT CAN DO SOMETHING. A slot with no power is a slot where
  // magic quietly stops existing, which is the whole complaint.
  const SLOT_TYPES = ['cloak', 'shield', 'feet', 'head', 'finger', 'neck',
                      'wield', 'hold', 'body', 'arms', 'hands', 'waist',
                      'legs', 'wrist', 'light'];
  for (const t of SLOT_TYPES) {
    if (!SLOT_POWERS[t]) { problems.push(`the ${t} slot has no power at all`); continue; }
    const p = SLOT_POWERS[t];
    if (!p.line || !p.name || !p.kind) problems.push(`the ${t} power is incomplete`);
    if (!(p.charges > 0) || !(p.cool > 0)) problems.push(`the ${t} power is free`);
  }

  // ARMOUR THAT IS ALSO MAGIC KEEPS BOTH. The doubling case, which is the
  // one that was asked about: it must not have to choose.
  const mail = { name: 'a warded hauberk', bonuses: { hp: 4, ward: 2 }, unique: true };
  const p = powerOf(mail, 'body');
  if (!p) problems.push('a magical hauberk carries no power');
  else {
    if (!mail.bonuses || (mail.bonuses.hp | 0) !== 4) {
      problems.push('gaining a power cost the armour its bonuses');
    }
    if (p.charges <= SLOT_POWERS.body.charges) {
      problems.push('a unique piece is no deeper than an ordinary one');
    }
  }

  // A PLAIN PIECE IS STILL PLAIN.
  if (powerOf({ name: 'a leather cap', bonuses: { hp: 1 } }, 'head')) {
    problems.push('an ordinary cap became a magic item');
  }
  if (!isMagical({ name: 'a good blade', bonuses: { pow: 3 } })) {
    problems.push('a genuinely good blade did not read as magical');
  }

  // IT COSTS, AND IT RUNS OUT, AND IT SAYS WHY.
  const cloak = { name: 'a cloak', unique: true };
  let turn = 0;
  const first = invokePower(cloak, 'cloak', turn, 99);
  if (!first.ok) problems.push(`a fresh cloak refused: ${first.why}`);
  const again = invokePower(cloak, 'cloak', turn, 99);
  if (again.ok) problems.push('a power fired twice in one turn with no cooldown');
  if (!/not ready/i.test(again.why)) problems.push('a cooling power did not say so');

  turn = 99;
  let spent = 0;
  for (let i = 0; i < 20; i++) {
    const r = invokePower(cloak, 'cloak', turn, 99);
    if (r.ok) spent++;
    turn += 100;
  }
  const exhausted = invokePower(cloak, 'cloak', turn, 99);
  if (exhausted.ok) problems.push('a power never ran out');
  else if (!/spent/i.test(exhausted.why)) problems.push('an exhausted power did not say so');
  if (spent < 1) problems.push('a power could not be used at all');

  // A BLAST WANTS ESSENCE, and refuses in words when there is none.
  const ring = { name: 'a ring', unique: true };
  const broke = invokePower(ring, 'finger', 500, 0);
  if (broke.ok) problems.push('a blast fired for free');
  else if (!/essence/i.test(broke.why)) problems.push('a blast refused without naming the cost');

  // AND THE KIT PAGE CAN SAY WHAT A PIECE DOES.
  if (!powerLine({ name: 'a cloak', unique: true }, 'cloak', 0)) {
    problems.push('a magical piece has no line for the kit page');
  }
  if (powerLine({ name: 'a cap' }, 'head', 0) !== '') {
    problems.push('a plain piece claimed a power on the kit page');
  }
  return problems;
}
