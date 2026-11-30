// ============================================================================
// THE PROVOCATEUR'S SALE — v11.62.
//
// A stall or a shelf can carry a hidden provenance: a real house of this run,
// and the real beast or item already on that lot. Nothing here invents a house
// or a thing. No house in the run means no marked lot.
//
// Deceit falls as the town's regard rises and as the seller's own house likes
// the buyer, and falls again when a real person of the buyer's company is tied
// to that seller's house. A tie means the lot is not planted out of spite or
// for pay. An honest mistake is a separate, small chance. Friendship does not
// lower it. A mistake names no paymaster; returning the thing can settle it.
// Spite and pay cannot be settled that way: the owner's favour falls, and a
// writ can follow.
//
// One function for both sides. A rival house sold a hot horse is seen by the
// same seenWith the rider is.
// ============================================================================

export const DECEIT_BASE = 0.22;
export const MISTAKE_CHANCE = 0.03;

/** How often a lot is planted. Regard and favour are the town and the badge. */
export function deceitChance({ regard = 0, favour = 0, tied = false } = {}) {
  let p = DECEIT_BASE;
  p -= Math.max(-0.12, Math.min(0.12, (regard | 0) * 0.008));
  p -= Math.max(-0.10, Math.min(0.10, (favour | 0) * 0.012));
  if (tied) p *= 0.35;
  return Math.max(0.02, Math.min(0.45, p));
}

/** Friendship does not move this. */
export function mistakeChance() { return MISTAKE_CHANCE; }

/** A real lord who is not the buyer. Null when the run has none. */
export function ownerOf(lords, buyerId, rng) {
  const pool = (lords || []).filter((l) => l && l.id && l.name && String(l.id) !== String(buyerId) && !l.isPlayer);
  if (!pool.length) return null;
  const roll = typeof rng === 'function' ? rng() : 0;
  const i = Math.floor(roll * pool.length) % pool.length;
  return { houseId: pool[i].id, houseName: String(pool[i].name) };
}

/**
 * A real person of this company tied to the seller's house: their own badge,
 * a sponsoring house, the lord they answer to, or the officer they follow.
 */
export function webTie(people, sellerHouseId) {
  if (!sellerHouseId) return null;
  const id = String(sellerHouseId);
  const list = people || [];
  const ofHouse = (p) => p && (
    (p.houseId != null && String(p.houseId) === id)
    || (p.ofHouse != null && String(p.ofHouse) === id)
    || (p.sponsorHouse != null && String(p.sponsorHouse) === id)
    || (p.lordId != null && String(p.lordId) === id)
  );
  for (const p of list) {
    if (!p || p.alive === false || !p.name) continue;
    if (ofHouse(p)) return p;
    if (p.squadOf != null) {
      const boss = list.find((q) => q && (String(q.id) === String(p.squadOf) || q.name === p.squadOf));
      if (boss && ofHouse(boss)) return p;
    }
  }
  return null;
}

function whatOf(lot) {
  if (!lot) return '';
  if (lot.mount && lot.mount.name) return String(lot.mount.name);
  if (lot.name) return String(lot.name);
  return '';
}

/**
 * Mark a lot that already exists. `ctx`: { regard, favour, tied, buyerId, reignHouseId }.
 * Returns the provenance, or null when the roll misses or no real house exists.
 * A tie blocks spite and pay. It does not block a mistake.
 */
export function markLot(lot, lords, ctx, rng) {
  if (!lot || lot.provenance) return lot ? lot.provenance : null;
  const what = whatOf(lot);
  if (!what) return null;
  const r = typeof rng === 'function' ? rng : () => 0;
  const c = ctx || {};
  const mistake = r() < mistakeChance();
  if (!mistake && (c.tied || r() < (1 - deceitChance(c)))) return null;
  const owner = ownerOf(lords, c.buyerId, r);
  if (!owner) return null;
  let motive = 'mistake';
  let paymaster = null;
  if (!mistake) {
    if (r() < 0.5) {
      const payer = ownerOf(lords, owner.houseId, r);
      if (payer && String(payer.houseId) !== String(c.buyerId)) {
        motive = 'pay';
        paymaster = payer;
      } else motive = 'spite';
    } else motive = 'spite';
  }
  const ownerLord = (lords || []).find((l) => l && String(l.id) === String(owner.houseId));
  let from = null;
  if (lot.mount && c.reignHouseId != null && String(c.reignHouseId) === String(owner.houseId)) from = 'seat';
  else if (!lot.mount && ownerLord && (ownerLord.beaten || ownerLord.ruined)) from = 'fallen';
  const prov = {
    houseId: owner.houseId, houseName: owner.houseName, what,
    kind: lot.mount ? 'mount' : 'item',
    motive, from,
    paymasterId: paymaster ? paymaster.houseId : null,
    paymasterName: paymaster ? paymaster.houseName : null,
    known: false, heard: false,
  };
  lot.provenance = prov;
  return prov;
}

/** The buyer can hear it before the trouble: a scry, an agent, a friendly badge, a high regard. */
export function reveal(prov, { scry = false, agent = false, favour = 0, regard = 0 } = {}) {
  if (!prov) return false;
  if (scry || agent || (favour | 0) >= 4 || (regard | 0) >= 8) prov.known = true;
  return !!prov.known;
}

/** One line, or null when the buyer has not been told. A tie is named. */
export function shopLine(prov, tie) {
  if (tie && tie.name && (!prov || prov.motive !== 'mistake')) return `${tie.name} is known to this seller. The lot is what it says it is.`;
  if (!prov || !prov.known) return null;
  if (prov.from === 'seat') {
    return prov.motive === 'pay' && prov.paymasterName
      ? `${prov.paymasterName} paid to put the Seat's ${prov.what} here, out of ${prov.houseName}'s stud.`
      : `This is the Seat's own ${prov.what}, out of ${prov.houseName}'s stud.`;
  }
  if (prov.from === 'fallen') return `This was ${prov.houseName}'s ${prov.what}. That house has fallen.`;
  if (prov.motive === 'mistake') return `The seller did not know. This is ${prov.houseName}'s ${prov.what}.`;
  if (prov.motive === 'pay' && prov.paymasterName) return `${prov.paymasterName} paid to put ${prov.houseName}'s ${prov.what} in these hands.`;
  return `This was ${prov.houseName}'s ${prov.what}, sold to make trouble.`;
}

/**
 * The owner sees the buyer with the thing. One rule, both sides.
 * A mistake asks for the thing back and costs one favour. Spite or pay costs
 * three, and the caller may file a writ. Already heard: null.
 */
export function seenWith(lords, buyerId, prov) {
  if (!prov || prov.heard) return null;
  const owner = (lords || []).find((l) => l && String(l.id) === String(prov.houseId));
  if (!owner || !owner.name) return null;
  if (String(owner.id) === String(buyerId)) return null;
  prov.heard = true;
  const drop = prov.motive === 'mistake' ? 1 : 3;
  owner.favour = (owner.favour | 0) - drop;
  const how = prov.motive === 'mistake' ? 'return' : 'writ';
  const line = how === 'return'
    ? `${owner.name} knows the ${prov.what} for theirs. The seller did not. Returning it would settle it.`
    : `${owner.name} knows the ${prov.what} for theirs. Favour falls${prov.paymasterName ? `; ${prov.paymasterName} paid for the sale` : ''}.`;
  return { owner, buyerId, drop, how, line };
}

/** Give a mistake back. The owner's favour is restored by what the seeing cost, once. */
export function returnIt(lords, prov) {
  if (!prov || prov.motive !== 'mistake' || prov.returned) return null;
  const owner = (lords || []).find((l) => l && String(l.id) === String(prov.houseId));
  if (!owner) return null;
  prov.returned = true;
  const back = prov.heard ? 1 : 0;
  owner.favour = (owner.favour | 0) + back;
  return { owner, back, line: `${owner.name} has the ${prov.what} back. The mistake is settled.` };
}

export function selfCheck() {
  const problems = [];
  const lords = [
    { id: 'a', name: 'House Ash', favour: 6 },
    { id: 'b', name: 'House Birch', favour: 2 },
    { id: 'c', name: 'House Clay', favour: 0, isPlayer: true },
  ];
  if (ownerOf([], 'a', () => 0)) problems.push('a house was invented where there was none');
  if (ownerOf(lords, 'a', () => 0).houseId === 'c') problems.push('the player house was offered as an owner');
  const warm = deceitChance({ regard: 20, favour: 8, tied: true });
  const cold = deceitChance({ regard: -10, favour: -6, tied: false });
  if (!(warm < cold)) problems.push('regard, badge and a tie did not lower deceit');
  if (mistakeChance() !== MISTAKE_CHANCE) problems.push('the mistake chance moved');
  const people = [
    { id: 'p1', name: 'Mab', alive: true, houseId: 'b' },
    { id: 'p2', name: 'Ned', alive: true, squadOf: 'Mab' },
  ];
  const tie = webTie(people, 'b');
  if (!tie || tie.name !== 'Mab') problems.push('a real retainer tied to the badge was not named');
  if (webTie([{ name: 'ghost', alive: false, houseId: 'b' }], 'b')) problems.push('a dead retainer still tied the web');
  if (webTie(people, 'a')) problems.push('a tie was named for a house nobody belongs to');
  if (markLot({}, lords, {}, () => 0)) problems.push('an empty lot was given a provenance');
  const tiedLot = { name: 'the Birch Blade' };
  if (markLot(tiedLot, lords, { buyerId: 'you', tied: true, regard: 0, favour: 0 }, () => 0.5)) problems.push('a tied seller still planted a treachery');
  const mistakeLot = { name: 'the Birch Blade' };
  const forced = markLot(mistakeLot, lords, { buyerId: 'you' }, () => 0);
  if (!forced || forced.motive !== 'mistake' || forced.what !== 'the Birch Blade') problems.push('a forced mistake did not name the real item');
  if (!lords.some((l) => String(l.id) === String(forced && forced.houseId) && !l.isPlayer)) problems.push('a marked lot did not name a real house');
  const seatLot = { mount: { id: 'courser', name: 'Steppe Courser' }, name: 'Steppe Courser' };
  const seat = markLot(seatLot, lords, { buyerId: 'you', reignHouseId: 'a' }, () => 0);
  if (!seat || seat.from !== 'seat' || seat.kind !== 'mount') problems.push('the Seat\'s own stud was not named from the reigning house');
  const seen = seenWith(lords, 'you', forced);
  const expect = forced && forced.motive === 'mistake' ? 5 : 3;
  if (!seen || seen.owner.favour !== expect) problems.push('being seen did not cost favour');
  if (seenWith(lords, 'you', forced)) problems.push('a thing already seen was seen again');
  const mistake = { houseId: 'a', houseName: 'House Ash', what: 'the Birch Mare', motive: 'mistake', heard: true, kind: 'mount' };
  const before = lords[0].favour;
  const back = returnIt(lords, mistake);
  if (!back || lords[0].favour !== before + 1 || !mistake.returned) problems.push('returning a mistake did not restore the favour');
  if (returnIt(lords, mistake)) problems.push('a return settled twice');
  const rival = { houseId: 'b', houseName: 'House Birch', what: 'the Clay Courser', motive: 'spite', kind: 'mount' };
  if (seenWith(lords, 'b', rival)) problems.push('a house was seen with its own horse');
  const other = seenWith(lords, 'a', { houseId: 'b', houseName: 'House Birch', what: 'the Clay Courser', motive: 'pay', paymasterName: 'House Ash', kind: 'mount' });
  if (!other || other.how !== 'writ') problems.push('a rival was not seen by the same rule');
  const quiet = { known: false };
  if (reveal(quiet, { favour: 1, regard: 0 })) problems.push('a cold seller warned the buyer');
  if (!reveal(quiet, { agent: true })) problems.push('an agent on watch did not warn');
  if (!/Mab/.test(shopLine(null, tie) || '')) problems.push('the web did not name the person');
  if (seat && !/Seat/.test(shopLine(Object.assign({}, seat, { known: true }), null) || '')) problems.push('a known Seat stud was not said');
  return problems;
}

export default { deceitChance, mistakeChance, ownerOf, webTie, markLot, reveal, shopLine, seenWith, returnIt, selfCheck };
