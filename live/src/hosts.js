// ============================================================================
// THE HOSTS — v11.72. Armies on the March at their real size, in five tiers.
//
// Douglas, 2026-10-22: "it felt like, the game's development dodged out of
// having total war battles from small raid armies on the map, and maybe its
// because that feature is NOT broken BUT the raid armies are relatively small
// and we just haven't amped up higher Tiers of nominal red armies and orange
// armies trolling around. also this would mean green armies would scale up
// with feudal rank AND the size of your holdings AND the jealousy of the
// houses. Note that the other houses should be gunning for you fairly soon if
// you took the bait and crowned Emperor at the earliest point in the game, it
// shouldbe Risky to do it". His answers to the ledger's army questions are
// docs/DOUGLAS_DECISIONS_2026-10-22.md; every number below is one of them.
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// Outlaws of strength 6–17, a house's host at reprisalStrength(power), a warp
// vanguard of 8–15, friends of 6–10: road points, every meeting a CARAVANS
// .clash and never the field (only outlaws met at a river crossing opened
// one). The army-size scheme (docs/ARMY_SIZE_SCHEME.md) had given every house
// its men (unittypes.menOfHouse, 900 x the root of power) and left the March's
// armies waiting on §4.
//
// ── WHAT THIS IS ──────────────────────────────────────────────────────────
// Five tiers. A red army is a house's: it can send at most three fifths of
// its men, and what it sends grows with its JEALOUSY of the rider. An orange
// army (outlaws, a warp vanguard) has no house: it grows with the March's
// depth and the rider's rank, and never becomes a great host. A green army
// (friends) grows with the rider's rank and ground, and rallies harder the
// more the houses resent him. FIELD_MEN and up, a meeting is the field.
// Nothing here knows which house is the player's except through the inputs.
// ============================================================================

/** The five tiers (Douglas: 50 / 300 / 1.5k / 6k / 20k+). Men ranges, inclusive. */
export const TIERS = [
  { id: 'warband', name: 'a war-band', lo: 50, hi: 150 },
  { id: 'raid', name: 'a raid', lo: 200, hi: 600 },
  { id: 'host', name: 'a host', lo: 1000, hi: 3000 },
  { id: 'army', name: 'an army', lo: 4000, hi: 12000 },
  { id: 'great', name: 'a great host', lo: 15000, hi: 40000 },
];
export const TIER_BY_ID = Object.fromEntries(TIERS.map((t) => [t.id, t]));

/** A meeting with this many men or more is a Total War field; fewer stay the road clash (Douglas: ~200). */
export const FIELD_MEN = 200;
/** What share of its men a house will send onto the March at once. */
export const HOUSE_SEND = 0.6;
/** How far jealousy tilts a house toward its larger tiers. */
export const JEALOUSY_TILT = 3;
const BASE_WEIGHT = [5, 4, 2, 1, 0.5];

/** The tier a headcount falls in (the nearest below it; the smallest for fewer than a war-band). */
export function tierOf(men) {
  let t = TIERS[0];
  for (const x of TIERS) if ((men | 0) >= x.lo) t = x;
  return t;
}

/**
 * JEALOUSY of a house toward the rider, 0..1, from what the board already keeps:
 *   favour (to the rider) below zero, up to 0.35; blame, 0.15; the rider's rung against the Seat's five, up to 0.2;
 *   the rider's ground against the two houses' together, up to 0.2; an Emperor this house did not back, 0.4.
 */
export function jealousy({ favour = 0, blames = false, rung = 0, myGround = 0, theirGround = 0, emperor = false, backed = false, heat = 0 } = {}) {
  let j = 0;
  if (favour < 0) j += Math.min(0.35, -favour / 10 * 0.35);
  if (blames) j += 0.15;
  j += 0.2 * Math.max(0, Math.min(1, (rung | 0) / 5));
  const ground = (myGround | 0) + (theirGround | 0);
  if (ground > 0) j += 0.2 * (myGround | 0) / ground;
  if (emperor && !backed) j += 0.4 + Math.min(0.4, Math.max(0, heat | 0) / 150);   // V1192_MADE_AN_EXAMPLE — a fresh crown still warm
  return Math.max(0, Math.min(1, j));
}

/** Pick a tier from those open, by weight; `tilt` 0..1 leans toward the larger. `roll` 0..1. */
function pick(open, tilt, roll) {
  const w = open.map((t) => BASE_WEIGHT[TIERS.indexOf(t)] * Math.pow(1 + JEALOUSY_TILT * tilt, TIERS.indexOf(t)));
  const total = w.reduce((a, b) => a + b, 0);
  let n = (roll || 0) * total;
  for (let i = 0; i < open.length; i++) { n -= w[i]; if (n < 0) return open[i]; }
  return open[open.length - 1];
}
/** A headcount inside a tier, capped. */
function menIn(t, roll, cap) {
  const hi = Math.min(t.hi, cap == null ? t.hi : Math.max(t.lo, cap));
  return Math.round(t.lo + (hi - t.lo) * Math.max(0, Math.min(1, roll || 0)));
}

/**
 * A RED army: what a house of `houseMen` sends, leaning on its jealousy `j`. Two rolls. Returns { tier, men }.
 * Only tiers whose floor fits in HOUSE_SEND of the house are open; a house too small for a war-band sends its all.
 */
export function redHost(houseMen, j, rollTier, rollMen) {
  const cap = Math.max(1, Math.floor((houseMen | 0) * HOUSE_SEND));
  const open = TIERS.filter((t) => t.lo <= cap);
  if (!open.length) return { tier: TIERS[0], men: cap };
  const t = pick(open, j, rollTier);
  return { tier: t, men: menIn(t, rollMen, cap) };
}

/** An ORANGE army (outlaws, a warp vanguard): by the March's depth and the rider's rung; never a great host. */
export function orangeHost(depth, rung, rollTier, rollMen) {
  const lean = Math.max(0, Math.min(1, ((depth | 0) / 6 + (rung | 0) / 5) / 2));
  const open = TIERS.filter((t) => t.id !== 'great' && TIERS.indexOf(t) <= 1 + Math.floor(lean * 3));
  const t = pick(open, lean, rollTier);
  return { tier: t, men: menIn(t, rollMen) };
}

/** A GREEN army: friends by the rider's rank and ground, rallying with the houses' mean jealousy `threat`. */
export function greenHost(rung, holdings, threat) {
  const base = 60 * (1 + Math.max(0, rung | 0)) + 120 * Math.max(0, holdings | 0);
  const men = Math.round(base * (1 + JEALOUSY_TILT * Math.max(0, Math.min(1, threat || 0))));
  return { tier: tierOf(men), men };
}
/** Recruits a green army gives when met: two, and two more a tier. */
export function greenRecruits(tier) { return 2 + 2 * Math.max(0, TIERS.indexOf(tier)); }

/** THE EARLY CROWN: seasons until the coalition marches (the less he holds, the sooner). */
export function coalitionDue(holdings) { return (holdings | 0) <= 2 ? 1 : 2; }
/** The coalition host: three tenths of each member's men, together. */
export const COALITION_SHARE = 0.3;
export function coalitionMen(memberMen) { return Math.round((memberMen || []).reduce((n, m) => n + Math.max(0, m | 0), 0) * COALITION_SHARE); }

/** V1175_RISING_HOST — a rising's host is half the men its strength would raise as a house; a field won cuts it by three tenths. */
export const RISING_SHARE = 0.5;
export const RISING_CUT = 0.3;
export function risingMen(strength, menOfHouse) { return Math.max(TIERS[0].lo, Math.round(menOfHouse(Math.max(1, strength | 0), 1) * RISING_SHARE)); }

/** Road points for a column below FIELD_MEN, so the old clash reads a war-band as it read a band. */
export function roadStrength(men) { return Math.max(4, Math.round(Math.sqrt(Math.max(1, men | 0)) * 1.2)); }

export function selfCheck() {
  const problems = [];
  if (tierOf(120).id !== 'warband' || tierOf(450).id !== 'raid' || tierOf(2000).id !== 'host' || tierOf(9000).id !== 'army' || tierOf(30000).id !== 'great') problems.push('tierOf misreads');
  // jealousy: resentment, the rider's rise, an unbacked crown
  const calm = jealousy({ favour: 5 }), sore = jealousy({ favour: -10, blames: true, rung: 4, myGround: 6, theirGround: 2 }), crown = jealousy({ emperor: true, backed: false, rung: 5 });
  if (!(calm < 0.05) || !(sore > 0.6) || !(crown >= 0.6) || jealousy({ emperor: true, backed: true, rung: 5 }) >= crown) problems.push('jealousy does not read the board');
  // red: a small house cannot send a great host; a jealous one sends larger on the same rolls
  const small = Array.from({ length: 50 }, (_, i) => redHost(4000, 1, i / 50, 0.5));
  if (small.some((h) => h.men > 2400)) problems.push('a house sent more than three fifths of its men');
  const meanTier = (j) => Array.from({ length: 100 }, (_, i) => TIERS.indexOf(redHost(60000, j, i / 100, 0.5).tier)).reduce((a, b) => a + b, 0) / 100;
  if (!(meanTier(1) > meanTier(0) + 1)) problems.push('jealousy did not enlarge the hosts');
  if (!Array.from({ length: 100 }, (_, i) => redHost(60000, 1, i / 100, 0.5).tier.id).includes('great')) problems.push('a jealous great house never sent a great host');
  // orange: never a great host; deeper and richer draws larger
  if (Array.from({ length: 100 }, (_, i) => orangeHost(9, 5, i / 100, 0.9).tier.id).includes('great')) problems.push('outlaws formed a great host');
  // green: rank, ground and the houses' jealousy
  if (!(greenHost(4, 6, 0).men > greenHost(0, 0, 0).men) || !(greenHost(2, 2, 1).men > greenHost(2, 2, 0).men)) problems.push('green does not grow with rank, ground and threat');
  if (coalitionDue(1) !== 1 || coalitionDue(5) !== 2) problems.push('the early crown is not sooner for the landless');
  if (coalitionMen([10000, 20000]) !== 9000) problems.push('the coalition is not three tenths');
  return problems;
}
