// ============================================================================
// OVERCHARGE (v11.35, Claude) — essence burned for speed you do not have.
//
// Douglas, 2026-10-20: unlock spending Essence "at a bad expensive loss, to do
// a charge that your galloping doesn't have enough potential energy for. That
// makes Essence have a Reason like its original definition as a Mana points
// analogue." Granted to every Great Game person: the rule is written against
// a PERSON ({ momentum, essence, rung }), not against the rider, so anyone
// who carries both momentum and essence uses the same price and the same
// door. Today that is the rider; heirs and cavalier retainers given a full
// rider's sheet (v11.37) carry their own purse and use it unchanged.
//
// THE PRICE = base(short) x rush(n) x (1 - station cut), rounded up.
//   base    10, 30, 60, 100 ... for 1, 2, 3, 4 speed short (10 x triangular).
//   rush    x1.6 for each earlier rush of THIS spell; the count halves on
//           every new plane, so it rises sharply in one fight and cools.
//   station rank eases it gently, a little more near the throne (a curve,
//           up to 30%); faction power up to 10% more; never past 40% off.
// ============================================================================

export const STEP = 10;
export const RUSH = 1.6;
export const RANK_CUT = 0.30;
export const POWER_CUT = 0.10;
export const CUT_CAP = 0.40;
export const TOP_WEIGHT = 19;      // the Emperor's weight on the peerage table
export const UNLOCK_RUNG = 1;      // 'retained': the rider has a following

export const GLYPH = '✦';          // Essence's own sign, everywhere it is counted

/** Has this person learned to burn essence for speed? */
export function unlocked(person) {
  return !!person && (person.rung | 0) >= UNLOCK_RUNG;
}

export function baseCost(short) {
  const d = Math.max(0, short | 0);
  return STEP * d * (d + 1) / 2;
}

export function rushFactor(rushes) {
  return Math.pow(RUSH, Math.max(0, rushes | 0));
}

/** 0..CUT_CAP: rank on a curve that steepens toward the throne, plus power. */
export function stationCut(weight, power) {
  const w = Math.max(0, Math.min(1, (weight | 0) / TOP_WEIGHT));
  const p = Math.max(0, Math.min(1, (power | 0) / 100));
  return Math.min(CUT_CAP, RANK_CUT * Math.pow(w, 1.8) + POWER_CUT * p);
}

/**
 * The quote for one cast. `need` is the spell's speed, `momentum` what the
 * person has, `rushes` how often they have already rushed THIS spell lately,
 * `weight` their peerage weight (0 for a cavalier), `power` their faction power.
 */
export function quote({ need, momentum, rushes = 0, weight = 0, power = 0 }) {
  const short = Math.max(0, (need | 0) - Math.floor(momentum || 0));
  if (!short) return null;
  const base = baseCost(short), rush = rushFactor(rushes), cut = stationCut(weight, power);
  return { short, base, rush, cut, rushes: rushes | 0, essence: Math.ceil(base * rush * (1 - cut)) };
}

/** Can this person pay this quote? */
export function affordable(person, q) {
  return !!q && (person && person.essence | 0) >= q.essence;
}

/** The hover line: the price, and where every part of it came from. */
export function describe(q, spellName) {
  if (!q) return '';
  const parts = [`${q.base}${GLYPH} for ${q.short} speed short`];
  if (q.rushes) parts.push(`x${q.rush.toFixed(2)} (rush ${q.rushes + 1} of ${spellName} lately)`);
  if (q.cut >= 0.005) parts.push(`-${Math.round(q.cut * 100)}% for your station`);
  return `Burn ${q.essence}${GLYPH} to cast ${spellName} without the speed: ${parts.join(', ')}. `
    + 'Essence is the planes\' own fuel; spent like this, most of it is lost.';
}

/** A new plane: every spell's rush count halves (floor). */
export function coolRushes(rushes) {
  const out = {};
  for (const [k, v] of Object.entries(rushes || {})) { const n = (v | 0) >> 1; if (n) out[k] = n; }
  return out;
}

/** Pay a quote from a person's purse; returns false and changes nothing if they cannot. */
export function pay(person, q, spellId, rushes) {
  if (!affordable(person, q)) return false;
  person.essence = (person.essence | 0) - q.essence;
  if (rushes) rushes[spellId] = (rushes[spellId] | 0) + 1;
  return true;
}

export function selfCheck() {
  const bad = [];
  if ([1, 2, 3, 4].map(baseCost).join() !== '10,30,60,100') bad.push('base costs');
  if (quote({ need: 3, momentum: 3 }) !== null) bad.push('a ready spell was quoted');
  const q0 = quote({ need: 3, momentum: 1 });
  if (!q0 || q0.essence !== 30) bad.push(`2 short, first rush, no station: ${q0 && q0.essence}`);
  const q2 = quote({ need: 3, momentum: 1, rushes: 2 });
  if (!q2 || q2.essence !== 77) bad.push(`third rush: ${q2 && q2.essence}`);
  const cuts = [0, 1, 11, 18, 19].map((w) => stationCut(w, 0));
  for (let i = 1; i < cuts.length; i++) if (cuts[i] < cuts[i - 1]) bad.push('station cut is not monotone');
  if (cuts[1] > 0.01 || cuts[2] < 0.08 || cuts[2] > 0.15 || cuts[3] < 0.24 || stationCut(19, 999) > CUT_CAP + 1e-9) bad.push(`station curve ${cuts.map((c) => c.toFixed(3))}`);
  const near = cuts[3] - cuts[2], early = cuts[2] - cuts[1];
  if (near / 7 <= early / 10) bad.push('the curve does not steepen toward the throne');
  const p = { essence: 40, momentum: 1, rung: 1 }, r = {};
  if (!pay(p, q0, 3, r) || p.essence !== 10 || r[3] !== 1) bad.push('pay');
  if (pay(p, q0, 3, r) || p.essence !== 10) bad.push('an unaffordable burn was paid');
  if (JSON.stringify(coolRushes({ 3: 3, 4: 1 })) !== '{"3":1}') bad.push('cooling');
  if (unlocked({ rung: 0 }) || !unlocked({ rung: 1 })) bad.push('unlock rung');
  if (!/Burn 77✦/.test(describe(q2, 'Chain Bolt')) || !/rush 3 of Chain Bolt/.test(describe(q2, 'Chain Bolt'))) bad.push('describe');
  return bad;
}
