// ============================================================================
// ELEVATION — a retainer gets a name, then a horse, then a title.
//
// v4.77, and it corrects something this project got wrong in writing: it has
// been said here that only the cavalier rides. That was never the design. THE
// WHOLE POINT OF A RETINUE IS THAT PEOPLE COME UP THROUGH IT — a runner who
// gets a horse under him is how the world makes new cavaliers, and a cavalier
// who has never made one is a cavalier with no legacy.
//
// Three steps, and each is a different kind of event:
//
//   1. A NAME.     Everybody has one. "Footman" is a job, not a man, and the
//                  first companion in the game has been going by his job
//                  since v0.84. He has a name now, and so does everyone.
//   2. A HORSE.    Give him a mount and he stops being infantry. He can wear
//                  tack (see `trickle.js` — barding is surplus to a man on
//                  foot and kit to a man on a horse), he keeps up on the
//                  march, and he can be named the way YOUR mount is named.
//   3. A TITLE.    Mounted, blooded, and holding his own command, he is a
//                  cavalier. He leaves — that is what elevation MEANS — and
//                  the world gets one more rider who owes his start to you.
//
// ── AND HE LEAVES. THAT IS THE POINT, NOT A BUG ───────────────────────────
// A retainer elevated to cavalier does not stay as a slightly better retainer.
// He takes his squad and rides, and he enters the field of houses as a lord
// who counts you a friend. You are trading a good sergeant for a friendly
// power on a board where every other power is trying to combine against you —
// which, at the Assize, is worth more than any sergeant.
//
// The player who works this out is playing the Great Game. The player who
// hoards their best people is playing a smaller game and will notice, around
// the fifth plane, that they are alone.
// ============================================================================

import { pronOf } from './gender.js';   // v11.03 — pronOf: the one sex fact speaks
import { folkName } from './folk.js';
import { nameSex, settleSex } from './gender.js';   // v10.97 — one sex
import { ROUTE, nameMount, callHer } from './naming.js';
import { isOfficer, squadOf, SQUAD_MIN } from './squads.js';
import { sortKit } from './trickle.js';
import { standingOf, STANDING, COIN_PER_ESSENCE, COIN_PER_ESSENCE_BUYING } from './coinage.js';

// ---------------------------------------------------------------------------
// 1. A NAME
// ---------------------------------------------------------------------------

/**
 * Give a retainer a personal name, once.
 *
 * Idempotent, and it never overwrites — a name arrived at in play outranks one
 * the generator would make up, which is the same rule `naming.js` applies to
 * mounts and for the same reason.
 */
export function personalName(who, seed) {
  if (!who) return null;
  // v10.97 — the name is forged for the sex she already is. A name that
  // already exists keeps its words. When it unambiguously says a sex, that
  // sex is the one stored.
  if (who.given) {
    const said = nameSex(who.given);
    if (said && who.sex !== said) who.sex = said;
    else if (who.sex !== 'm' && who.sex !== 'f' && who.sex !== 'x') settleSex(who, seed | 0);
    return who.given;
  }
  if (who.sex !== 'm' && who.sex !== 'f' && who.sex !== 'x') settleSex(who, seed | 0);
  const sex = who.sex === 'm' || who.sex === 'f' ? who.sex : undefined;
  who.given = folkName(seed | 0, hashId(who.id), sex);
  return who.given;
}

function hashId(id) {
  let h = 2166136261;
  for (let i = 0; i < String(id || '').length; i++) {
    h = Math.imul(h ^ String(id).charCodeAt(i), 16777619) >>> 0;
  }
  return h % 997;
}

/**
 * What to call somebody, in one place.
 *
 * `Wat Longtally, Footman` — the name first, because he is a person who does a
 * job and not a job that happens to be occupied.
 */
export function callHim(who) {
  if (!who) return 'nobody';
  if (!who.given) return who.name || 'a retainer';
  return `${who.given}, ${who.name || who.job || 'retainer'}`;
}

/** Short form for a crowded pane: just the given name. */
export function shortName(who) {
  if (!who) return '';
  if (who.given) return String(who.given).split(' ')[0];
  return who.name || who.job || '';
}

// ---------------------------------------------------------------------------
// 2. A HORSE
// ---------------------------------------------------------------------------

/** A retainer may be horsed once he is worth horsing. */
export const MOUNT_AT_BLOODED = 3;

/**
 * v6.83 — A COB IS A HORSE. Not a war-mount. Enough.
 * Keep is 6 essence. A man who has saved his wages can meet it.
 */
export const COB = {
  id: 'cob', name: 'a cob', glyph: '\u03d9', color: '#c9b89a',
  arcana: 'verdure', hp: 22, momMax: 4, spellPow: 0, cost: 6, tier: 0,
  gait: 'even', blurb: 'A stout workhorse. Not a war-mount. Enough.',
};
export const COB_KEEP = 6;

/**
 * What the horse does for HIM, not for you.
 *
 * Infantry become cavalry: a little more bite, a little more blood, and they
 * keep up. Named beasts (a trainer's offer) sit harder than a cob.
 */
export function mountSeat(who) {
  const m = who && who.mount;
  if (!m) return { atk: 0, hp: 0, read: 0 };
  const mom = (m.momMax | 0) || 4;
  const hp = (m.hp | 0) || 22;
  return {
    atk: 1 + Math.floor(mom / 3),
    hp: 2 + Math.floor(hp / 12),
    read: 1,
  };
}

function scripRate(who) {
  const s = standingOf(who);
  if (s === STANDING.commons) return COIN_PER_ESSENCE_BUYING;
  return COIN_PER_ESSENCE;
}

/**
 * How much keep a retainer can lay on a rail, in essence.
 * Essence first; coin converts at his standing (commons 3:1, stirrup 2:1).
 */
export function retainerKeep(who) {
  if (!who) return 0;
  return (who.essence | 0) + Math.floor((who.purse | 0) / scripRate(who));
}

/** Spend keep. Essence first, then coin. Returns false if he is short. */
export function spendRetainerKeep(who, need) {
  if (!who) return false;
  let left = need | 0;
  if (left <= 0) return true;
  const takeE = Math.min(who.essence | 0, left);
  who.essence = (who.essence | 0) - takeE;
  left -= takeE;
  if (left <= 0) return true;
  const takeC = left * scripRate(who);
  if ((who.purse | 0) < takeC) {
    who.essence = (who.essence | 0) + takeE;
    return false;
  }
  who.purse = (who.purse | 0) - takeC;
  return true;
}

/**
 * Fat coin becomes a little Guild scrip. A man who is going to buy a horse
 * has to think in essence, and this is how he learns.
 */
export function bankScrip(who) {
  if (!who) return 0;
  if ((who.purse | 0) < 12 || (who.essence | 0) >= 8) return 0;
  const rate = scripRate(who);
  who.purse = (who.purse | 0) - rate;
  who.essence = (who.essence | 0) + 1;
  return 1;
}

/**
 * He has the fights and the keep: he buys a cob. PURE — returns what WOULD
 * happen; the caller spends and mounts. Chance is high: a blooded man with
 * money in hand wants a horse more than he wants another afternoon on foot.
 */
export function tickBuyCob(who, roll) {
  const none = { ok: false, why: '', keep: 0, mount: null };
  if (!who || !who.alive) return { ...none, why: 'no one' };
  if (who.mount) return { ...none, why: 'already up' };
  const gate = mayMount(who);
  if (!gate.ok) return { ...none, why: gate.why };
  const keep = COB_KEEP;
  if (retainerKeep(who) < keep) {
    return { ...none, why: `${shortName(who)} has ${retainerKeep(who)} keep and a cob is ${keep}` };
  }
  if (((roll | 0) % 100) >= 78) return { ...none, why: 'not this rail' };
  return { ok: true, why: '', keep, mount: Object.assign({}, COB) };
}

/**
 * HOW FORWARD A MAN IS ABOUT A HORSE HE CAN AFFORD. v7.08.
 *
 * Not a stat — a reading of the ones he already has. A man who has been in a
 * lot of fights, who holds a command, who the ostler has already said the
 * beast was meant for, and who is carrying his own money, walks up to a rail
 * differently than the runner behind him does.
 */
export function sauce(who) {
  if (!who || !who.alive || who.mount) return 0;
  let s = Math.min(10, who.blooded | 0);
  if (who.promoted) s += 4;
  if (who.called) s += 4;
  if (who.officer || isOfficer(who)) s += 2;
  // A faithless man is in it for himself, which at a horse-rail is not a
  // failing — it is exactly the thing that makes him step in front of you.
  if (who.faithless) s += 3;
  return s;
}

/**
 * HE BUYS HER BEFORE YOU HAVE SAID A WORD. v7.08.
 *
 * The same shape as the ambitious follower who claims a parcel at the town
 * hall before the cavalier gets to the table: your people are PLAYERS, not
 * inventory, and the strongest way to say so is to let one of them want a
 * thing enough to take it while you are still deciding.
 *
 * PURE — returns what WOULD happen; the caller spends and mounts. He must be
 * able to lay the WHOLE price himself, which is the honest bar: a man who
 * needs your help to buy her has not taken her off you, he has asked.
 */
export function tickSaucyBuy(party, cost, roll) {
  const none = { ok: false, who: null, cost: cost | 0, why: '' };
  const price = Math.max(1, cost | 0);
  let best = null;
  for (const who of (party || [])) {
    if (!who || !who.alive || who.mount) continue;
    if (!mayMount(who).ok) continue;
    if (retainerKeep(who) < price) continue;
    const s = sauce(who);
    if (!best || s > best.s) best = { who, s };
  }
  if (!best) return { ...none, why: 'nobody at your back can lay that price' };
  // Rare, and it climbs with how forward he is: a green man never does it, a
  // blooded faithless serjeant with a purse does it about one rail in six.
  const chance = Math.min(17, 1 + best.s);
  if (((roll | 0) % 100) >= chance) return { ...none, why: 'he thinks better of it' };
  return { ok: true, who: best.who, cost: price, why: '' };
}

export function mayMount(who) {
  if (!who || !who.alive) return { ok: false, why: 'he is in no state to ride' };
  if (who.mount) return { ok: false, why: `${shortName(who)} already has a horse` };
  if ((who.blooded | 0) < MOUNT_AT_BLOODED) {
    return {
      ok: false,
      why: `${shortName(who)} has been in ${who.blooded | 0} fights. `
         + `Put him on a horse now and you will lose the horse.`,
    };
  }
  return { ok: true, why: '' };
}

/**
 * Put a retainer on a mount.
 *
 * The tack he was carrying as SURPLUS becomes kit the moment he is up — that
 * transition is not special-cased anywhere, it simply falls out of
 * `trickle.js`'s `canUse`, which asks whether he has a horse. A player who has
 * been handing him barding for five planes gets the payoff in one action.
 */
export function mountRetainer(who, mount) {
  const gate = mayMount(who);
  if (!gate.ok) return { ok: false, why: gate.why, wearing: [] };
  if (!mount) return { ok: false, why: 'there is no horse to give', wearing: [] };
  who.mount = mount;
  const seat = mountSeat(who);
  if (!(who._mountHp | 0) && seat.hp) {
    who.hpMax = (who.hpMax | 0) + seat.hp;
    who.maxhp = who.hpMax;
    who.hp = Math.min(who.hpMax, (who.hp | 0) + seat.hp);
    who._mountHp = seat.hp;
  }
  const { worn } = sortKit(who);
  const wearing = Object.keys(worn).filter((s) => /chanfron|crinet|peytral|flanchards|crupper|caparison|shoes|stirrups|saddle/.test(s));
  return {
    ok: true,
    why: '',
    wearing,
    line: wearing.length
      ? `${shortName(who)} is up. The tack you have been giving ${pronOf(who).him} for months `
        + `was never surplus — ${pronOf(who).he} was waiting for this.`
      : `${shortName(who)} is up, riding bareback on a borrowed halter, and grinning.`,
  };
}

/**
 * A retainer may name his own mount, and it is a RETAINER-route name — which
 * `answering.js` scores as the strongest bond and the strongest homing in the
 * table. His horse comes back to him. That is not a coincidence.
 */
export function retainerNamesMount(who, seed, turn) {
  if (!who || !who.mount) return null;
  const r = nameMount(who.mount, ROUTE.retainer, seed, turn, shortName(who));
  return r.ok ? { name: r.name, line: `${shortName(who)} calls her ${callHer(who.mount)}.` } : null;
}

// ---------------------------------------------------------------------------
// 3. A TITLE
// ---------------------------------------------------------------------------

export const ELEVATION = {
  blooded: 8,     // fights survived
  squad: SQUAD_MIN,
};

/**
 * Is this retainer ready to be made a cavalier?
 *
 * Three conditions, and every one of them is something the player DID rather
 * than something they bought: he is horsed, he is blooded, and he holds a real
 * command. A man with a title and no unit is the thing `squads.js` already
 * refuses to let garrison a parcel, and the same rule applies here.
 */
export function readyToRide(who, muster) {
  const miss = [];
  if (!who || !who.alive) return { ready: false, missing: ['he is dead'], line: '' };
  if (!who.mount) miss.push('he has no horse');
  if ((who.blooded | 0) < ELEVATION.blooded) {
    miss.push(`${who.blooded | 0} of ${ELEVATION.blooded} fights`);
  }
  if (!isOfficer(who)) miss.push('he holds no command');
  else if (squadOf(who, muster).length < ELEVATION.squad) miss.push('his squad is too thin');
  return {
    ready: !miss.length,
    missing: miss,
    line: miss.length
      ? `${shortName(who)}: ${miss.join(', ')}.`
      : `${shortName(who)} is ready. ${pronOf(who).He} has a horse, a name, and men who follow ${pronOf(who).him}.`,
  };
}

/**
 * Make him a cavalier. HE LEAVES, and he takes his squad.
 *
 * Returns the new house to add to the field and the people who went with him.
 * PURE about randomness — the caller supplies the seed for his arms.
 */
export function elevate(who, muster, seed) {
  const gate = readyToRide(who, muster);
  if (!gate.ready) return { ok: false, why: gate.line, house: null, left: [] };

  const left = squadOf(who, muster);
  const house = {
    id: `house-${who.id}`,
    name: `${(who.given || who.name || 'the').split(' ')[0]}'s Company`,
    power: 6 + Math.min(10, left.length * 2) + Math.floor((who.blooded | 0) / 4),
    // He counts you a friend, and `interregnum.js` reads exactly this field to
    // keep a house out of a coalition. The reward for elevating somebody is
    // one fewer enemy on a board where everybody combines.
    pact: true,
    favour: 12,
    raisedBy: 'you',
    generation: 1,
    weight: 0,
  };
  who.alive = false;         // gone from your muster, not dead
  who.elevated = true;
  return {
    ok: true,
    why: '',
    house,
    left,
    line: `${callHim(who)} is a cavalier. ${pronOf(who).He} took ${left.length} with ${pronOf(who).him} and `
        + `${left.length === 1 ? 'that man' : 'those men'} went gladly. `
        + `${house.name} is on the board, and it is on your side.`,
  };
}

/** Everyone in the party who could be elevated right now. */
export function elevatable(party, muster) {
  const out = [];
  for (const c of (party || [])) {
    if (!c || !c.alive) continue;
    if (readyToRide(c, muster).ready) out.push(c);
  }
  return out;
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];

  // EVERYBODY GETS A NAME, AND KEEPS THE ONE THEY HAVE.
  const foot = { id: 'footman', name: 'Footman', job: 'Retainer', alive: true, blooded: 0 };
  const n1 = personalName(foot, 12345);
  if (!n1) problems.push('the footman got no name');
  if (personalName(foot, 999) !== n1) problems.push('a second naming overwrote the first');
  if (!/,/.test(callHim(foot))) problems.push('the long form does not give name and job');
  if (callHim(foot).indexOf(n1) !== 0) problems.push('the job is printed before the man');
  if (!shortName(foot)) problems.push('there is no short form for a crowded pane');
  const other = { id: 'sergeant', name: 'Shield-Sergeant', job: 'Guard' };
  personalName(other, 12345);
  if (other.given === foot.given) problems.push('two retainers share a name from one seed');
  if (callHim(null) !== 'nobody') problems.push('nobody is not called nobody');

  // HE BUYS HER OFF YOU AT THE RAIL (v7.08). A green man never does; a
  // blooded, promoted, faithless man with the whole price in his purse does
  // it about one rail in six — and never on credit.
  {
    const green = { id: 'g', name: 'green', alive: true, blooded: 0, purse: 4000, essence: 400 };
    const bold = {
      id: 'b', name: 'bold', alive: true, blooded: 9, promoted: true,
      faithless: true, purse: 4000, essence: 400,
    };
    const broke = { id: 'k', name: 'broke', alive: true, blooded: 9, promoted: true };
    if (sauce(green) >= sauce(bold)) problems.push('a green runner is as forward as a promoted serjeant');
    if (sauce({ id: 'z', mount: {} }) !== 0) problems.push('a man already up was still shopping');
    if (tickSaucyBuy([green], 20, 0).ok) problems.push('an unblooded runner bought a warhorse');
    if (tickSaucyBuy([broke], 20, 0).ok) problems.push('a man bought a horse he could not pay for');
    if (!tickSaucyBuy([bold], 20, 0).ok) problems.push('the boldest man never once stepped in front');
    let took = 0;
    for (let r = 0; r < 100; r++) if (tickSaucyBuy([bold], 20, r).ok) took++;
    if (took < 4 || took > 25) problems.push(`a bold man took the rail ${took} times in a hundred`);
    let greenTook = 0;
    for (let r = 0; r < 100; r++) if (tickSaucyBuy([green], 20, r).ok) greenTook++;
    if (greenTook) problems.push('a green runner took the rail at all');
    // The one who steps up is the FORWARD one, not merely the first in the row.
    const picked = tickSaucyBuy([green, bold], 20, 0);
    if (!picked.ok || picked.who !== bold) problems.push('the rail was taken by the wrong man');
  }

  // A GREEN MAN IS NOT HORSED.
  if (mayMount(foot).ok) problems.push('an unblooded retainer was given a horse');
  foot.blooded = MOUNT_AT_BLOODED;
  if (!mayMount(foot).ok) problems.push('a blooded retainer was refused a horse');

  // AND HIS TACK STOPS BEING SURPLUS THE MOMENT HE IS UP.
  const saddle = { name: 'saddle', slotType: 'saddle', bonuses: { mom: 2 } };
  foot.held = [saddle];
  if (!sortKit(foot).surplus.length) problems.push('tack was not surplus to a man on foot');
  const up = mountRetainer(foot, { name: 'a cob' });
  if (!up.ok) problems.push(`the mounting failed: ${up.why}`);
  if (up.wearing.indexOf('saddle') < 0) problems.push('he did not put on the saddle he was carrying');
  if (sortKit(foot).surplus.length) problems.push('tack is still surplus to a mounted man');
  if (!mountRetainer(foot, { name: 'another' }).why) problems.push('he was given a second horse');

  // v6.83 — HE BUYS THE HORSE WITH HIS OWN KEEP.
  {
    const lad = { id: 'lad', name: 'Lad', job: 'Retainer', alive: true,
      blooded: MOUNT_AT_BLOODED, purse: 18, essence: 0 };
    if (retainerKeep(lad) < COB_KEEP) problems.push('eighteen coin should meet a cob');
    const want = tickBuyCob(lad, 0);
    if (!want.ok) problems.push(`a blooded lad with keep could not buy a cob: ${want.why}`);
    if (!spendRetainerKeep(lad, want.keep)) problems.push('he could not lay the keep down');
    const bought = mountRetainer(lad, want.mount);
    if (!bought.ok) problems.push(`the cob did not take him: ${bought.why}`);
    if (!lad.mount || lad.mount.id !== 'cob') problems.push('he is not on a cob');
    if (!(mountSeat(lad).atk >= 1)) problems.push('a cob adds no bite');
    if (!(lad._mountHp > 0)) problems.push('a cob added no blood');
    const green = { id: 'g', name: 'Green', alive: true, blooded: 0, purse: 40, essence: 10 };
    if (tickBuyCob(green, 0).ok) problems.push('an unblooded man bought a cob');
    const broke = { id: 'b', name: 'Broke', alive: true, blooded: 5, purse: 0, essence: 0 };
    if (tickBuyCob(broke, 0).ok) problems.push('a man with no keep bought a cob');
  }

  // HE NAMES HER HIMSELF, AND IT IS THE RETAINER ROUTE.
  const named = retainerNamesMount(foot, 77, 3);
  if (!named) problems.push('the retainer could not name his own horse');
  else if ((foot.mount.given.route | 0) !== ROUTE.retainer) {
    problems.push('a retainer-given name was filed under the wrong route');
  }
  if (retainerNamesMount({ id: 'x' }, 1, 1)) problems.push('a man with no horse named one');

  // ELEVATION NEEDS ALL THREE, AND SAYS WHICH IS MISSING.
  const r1 = readyToRide(foot, []);
  if (r1.ready) problems.push('a retainer with no command was made a cavalier');
  if (!r1.missing.length) problems.push('the refusal did not say what was missing');
  foot.blooded = ELEVATION.blooded;
  foot.promoted = true;
  const muster = [
    { id: 'm1', alive: true, squadOf: 'footman', job: 'Spear' },
    { id: 'm2', alive: true, squadOf: 'footman', job: 'Bill' },
  ];
  const r2 = readyToRide(foot, muster);
  if (!r2.ready) problems.push(`a complete retainer was refused: ${r2.line}`);
  if (elevatable([foot], muster).length !== 1) problems.push('the ready man is not listed');

  // AND HE LEAVES, WITH HIS PEOPLE, AS A FRIENDLY POWER.
  const e = elevate(foot, muster, 5);
  if (!e.ok) problems.push(`elevation failed: ${e.why}`);
  if (!e.house) problems.push('elevation produced no house');
  else {
    if (!e.house.pact) problems.push('the man you raised did not count you a friend');
    if ((e.house.power | 0) <= 0) problems.push('his company has no power at all');
    if (e.house.raisedBy !== 'you') problems.push('the house does not record who raised it');
  }
  if (e.left.length !== 2) problems.push('his squad did not go with him');
  if (foot.alive) problems.push('an elevated retainer is still on your muster');
  if (!foot.elevated) problems.push('the elevation was not recorded on the man');
  if (!/cavalier/.test(e.line)) problems.push('nothing was said when he rode away');

  // AND IT CANNOT HAPPEN TWICE.
  if (elevate(foot, muster, 5).ok) problems.push('a departed man was elevated again');

  return problems;
}
