// ============================================================================
// PROOF — resistances to attack types, worn and forged. v9.50.
//
// Douglas, 2026-10-13: "all the player's followers and the same for enemies
// and rivals should be on that ascending attempt to get resistances to
// attack types in their gear choices in the mid to late game", fed by "the
// fancy resource collection by towns and forging and manufacture chains ...
// artisans ... Great Persons", and "in rare cases Wonders of the world
// granting a resistance buff to everyone in a faction".
//
// The word is PROOF, as a harness was "proof against shot": the game already
// spends "ward" on armour class and on the Ward buff. A blow carries a TYPE:
// its manner (steel or shot) and, when the striker has one, its arcana. A
// piece of gear may be proof against one type, as a flat bonus key
// (`pf_ember: 12` means 12% off an ember blow), so it merges, saves and
// displays through the kit's existing bonus machinery for free.
//
// ONE function decides every blow — rider, follower and foe alike — and ONE
// function decides a house's forged proof — the player's towns and a
// rival's alike. Nothing here is random except through the rng it is given.
// Pure: no game state, no DOM.
// ============================================================================

export const MANNERS = ['steel', 'shot'];
export const ARCANA_TYPES = ['ember', 'verdure', 'rime', 'umbra', 'aether'];
export const PROOF_TYPES = [...MANNERS, ...ARCANA_TYPES];
export const PROOF_KEY = Object.fromEntries(PROOF_TYPES.map((t) => [t, `pf_${t}`]));

/** No coat is proof against everything: the cap on any one type, in %. */
export const PROOF_CAP = 50;
/** A faction-wide grant (a rare wonder) may lift the cap a little. */
export const PROOF_CAP_WONDER = 60;

/** What a blow is, for proof: its manner, then its arcana if it has one. */
export function blowTypes(striker, ranged) {
  const out = [ranged ? 'shot' : 'steel'];
  const a = striker && striker.arcana;
  if (a && ARCANA_TYPES.includes(a)) out.push(a);
  return out;
}

/** A wearer's proof, per type, from a kit-bonus total (or any bonus bag). */
export function proofOf(bonuses, extra) {
  const out = {};
  for (const t of PROOF_TYPES) {
    const v = ((bonuses && bonuses[PROOF_KEY[t]]) | 0) + ((extra && extra[t]) | 0);
    if (v > 0) out[t] = v;
  }
  return out;
}

/**
 * THE ONE BLOW RULE. The best proof that answers any of the blow's types
 * takes its share off — not the sum: a coat proof against steel AND ember
 * meets an ember sword with its better half, never both. Never below 1.
 */
export function proofedDamage(dmg, types, proof, cap = PROOF_CAP) {
  const d = Math.max(1, dmg | 0);
  let best = 0, by = null;
  for (const t of types || []) {
    const v = Math.min(cap, (proof && proof[t]) | 0);
    if (v > best) { best = v; by = t; }
  }
  if (!best) return { dmg: d, pct: 0, by: null };
  return { dmg: Math.max(1, Math.round(d * (100 - best) / 100)), pct: best, by };
}

/**
 * THE ASCENT. How likely a piece found or forged at this depth is proof, and
 * how much. Nothing on the first roads (proof is a mid-to-late concern);
 * climbing from depth 5 to about a third of all gear by depth 16.
 */
export function proofChance(depth) {
  const d = depth | 0;
  if (d < 5) return 0;
  return Math.min(0.34, (d - 4) * 0.028);
}
export function proofAmount(depth, roll01) {
  const d = depth | 0;
  const lo = 6 + Math.min(14, Math.floor(d / 2));
  const span = 6 + Math.min(12, Math.floor(d / 3));
  return Math.min(PROOF_CAP, lo + Math.floor((roll01 || 0) * span));
}

/**
 * Roll proof onto a piece: { pf_<type>: n } or null. `against` (an arcana or
 * manner) is what the maker was answering — a forge working emberglass, a
 * foe who has heard what you ride — and is chosen two times in three.
 */
export function rollProof(rng, depth, opts = {}) {
  const r = typeof rng === 'function' ? rng : () => 0.5;
  const force = !!opts.force;
  if (!force && r() >= proofChance(depth)) return null;
  let type = opts.against && PROOF_TYPES.includes(opts.against) && r() < 0.67
    ? opts.against
    : PROOF_TYPES[Math.floor(r() * PROOF_TYPES.length) % PROOF_TYPES.length];
  if (opts.only && PROOF_TYPES.includes(opts.only)) type = opts.only;
  return { [PROOF_KEY[type]]: proofAmount(Math.max(5, depth | 0), r()) };
}

/**
 * FOES ASCEND TOO. A foe met at this depth, by a rider of this rung, wears
 * proof with the item rule's own chance, lifted by the rider's fame (rung
 * 0..5: word travels), and aimed at the rider's own arcana — they have heard
 * what you ride. Deterministic in its rng. Returns a proof map or null.
 */
export function foeProof(rng, depth, rung, riderArcana) {
  const r = typeof rng === 'function' ? rng : () => 0.5;
  // fame lifts it, but never onto the first roads: proof is mid-to-late
  if (!(proofChance(depth) > 0)) return null;
  const chance = Math.min(0.45, proofChance(depth) + Math.max(0, rung | 0) * 0.02);
  if (r() >= chance) return null;
  const bag = rollProof(r, depth, { force: true, against: riderArcana });
  return proofOf(bag);
}

/** The bonus keys of a piece, as "proof ember 14%" words for the kit plate. */
export function describeProof(bonuses) {
  const bits = [];
  for (const t of PROOF_TYPES) {
    const v = (bonuses && bonuses[PROOF_KEY[t]]) | 0;
    if (v > 0) bits.push(`proof ${t} ${v}%`);
  }
  return bits;
}

/**
 * How much a follower values a piece's proof, in the same coin as worthOf:
 * proof against the plane's own arcana (what he is about to be hit with) is
 * worth most; steel next; anything else a little. This is the "ascending
 * attempt in their gear choices".
 */
export function proofWorth(bonuses, planeArcana) {
  let w = 0;
  for (const t of PROOF_TYPES) {
    const v = (bonuses && bonuses[PROOF_KEY[t]]) | 0;
    if (!v) continue;
    w += t === planeArcana ? v * 0.6 : t === 'steel' ? v * 0.4 : v * 0.15;
  }
  return w;
}

// ---------------------------------------------------------------------------
// FORGED PROOF — towns, artisans, houses
// ---------------------------------------------------------------------------

/**
 * What a town's forge can make proof against: the arcana of every rare it
 * WORKS, when a Forge (or Siege works) stands. `rares` are towncraft rare
 * defs (each with `arcana: [...]`); 'all' rares give steel. Pure.
 */
export function forgeProofTypes(rares, improvements) {
  const imp = new Set(improvements || []);
  if (!imp.has('forge') && !imp.has('siege-works')) return [];
  const out = new Set();
  for (const r of rares || []) {
    if (!r || !r.arcana) continue;
    for (const a of r.arcana) {
      if (a === 'all') out.add('steel');
      else if (ARCANA_TYPES.includes(a)) out.add(a);
    }
  }
  return [...out].sort();
}

/**
 * A HOUSE'S PROOF EDGE in the field — the player's company and a rival's
 * host through the SAME function. Each type the house forges that answers
 * the arcana of the ground its foe holds is +6% on every wing, to +18%.
 */
export const EDGE_PER = 6;
export const EDGE_CAP = 18;
export function proofEdge(forged, foeArcana) {
  const mine = new Set(forged || []);
  let n = 0;
  for (const a of new Set(foeArcana || [])) if (mine.has(a)) n++;
  return Math.min(EDGE_CAP, n * EDGE_PER);
}
export function edgeStrength(strength, edgePct) {
  const s = strength | 0;
  if (!(edgePct > 0)) return s;
  return Math.max(s, Math.round(s * (100 + edgePct) / 100));
}

/**
 * A RIVAL LEARNS. From the sixth season on, a house that lost a field may,
 * once a season, set its smiths to the arcana that beat it. Returns the new
 * learned list (never longer than three). Deterministic in its rng.
 */
export function learnProof(learned, season, lostTo, rng) {
  const list = [...(learned || [])];
  if ((season | 0) < 6 || !lostTo || !ARCANA_TYPES.includes(lostTo)) return list;
  if (list.includes(lostTo) || list.length >= 3) return list;
  const r = typeof rng === 'function' ? rng : () => 0;
  if (r() < 0.5) list.push(lostTo);
  return list;
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
function lcg(seed) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

/**
 * A private, seeded generator. Proof never draws from the shared ROT.RNG:
 * a seeded harness keeps every item, foe and battle it had before v9.50,
 * and only the proof itself is new.
 */
export function seededRng(seed) { return lcg((seed >>> 0) ^ 0x9e3779b9); }
export function hashKey(s) {
  let h = 2166136261 >>> 0;
  const str = String(s);
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

export function selfCheck() {
  const problems = [];
  // the one blow rule
  const ember = blowTypes({ arcana: 'ember' }, false);
  if (ember.join() !== 'steel,ember') problems.push(`an ember sword reads ${ember}`);
  if (blowTypes(null, true).join() !== 'shot') problems.push('a plain arrow is not shot');
  const coat = proofOf({ pf_steel: 10, pf_ember: 30, hp: 4 });
  const hit = proofedDamage(20, ember, coat);
  if (hit.dmg !== 14 || hit.by !== 'ember') problems.push(`best-of not applied: ${JSON.stringify(hit)}`);
  if (proofedDamage(20, ['shot'], coat).dmg !== 20) problems.push('steel proof answered an arrow');
  if (proofedDamage(1, ember, { ember: 50 }).dmg !== 1) problems.push('a blow fell below one');
  if (proofedDamage(100, ['steel'], { steel: 95 }).dmg !== 50) problems.push('proof is not capped');
  if (proofedDamage(100, ['steel'], { steel: 95 }, PROOF_CAP_WONDER).dmg !== 40) problems.push('a wonder does not lift the cap');
  // the ascent
  if (proofChance(1) !== 0 || proofChance(4) !== 0) problems.push('proof appears on the first roads');
  if (!(proofChance(16) > proofChance(8) && proofChance(8) > 0)) problems.push('proof does not ascend with depth');
  if (proofChance(60) > 0.34) problems.push('proof is too common late');
  {
    const r = lcg(7); let n = 0, aimed = 0;
    for (let i = 0; i < 2000; i++) {
      const b = rollProof(r, 14, { against: 'rime' });
      if (b) { n++; if (b.pf_rime) aimed++; }
    }
    const rate = n / 2000;
    if (Math.abs(rate - proofChance(14)) > 0.04) problems.push(`proof roll rate ${rate} vs ${proofChance(14)}`);
    if (!(aimed > n * 0.6)) problems.push(`a maker answering rime made rime proof ${aimed}/${n}`);
  }
  // foes ascend, and fame draws better-armed foes
  {
    const count = (rung) => { const r = lcg(11); let n = 0; for (let i = 0; i < 2000; i++) if (foeProof(r, 12, rung, 'umbra')) n++; return n; };
    if (!(count(4) > count(0))) problems.push('a famous rider does not meet better-proofed foes');
    const r = lcg(3); for (let i = 0; i < 50; i++) if (foeProof(r, 2, 5, 'ember')) { problems.push('a foe on the first roads wore proof'); break; }
  }
  // followers want proof against the plane
  if (!(proofWorth({ pf_rime: 20 }, 'rime') > proofWorth({ pf_ember: 20 }, 'rime'))) problems.push('a follower does not prefer the plane\'s proof');
  // forges, and one edge for both sides
  const forged = forgeProofTypes([{ arcana: ['ember'] }, { arcana: ['all'] }], ['granary', 'forge']);
  if (forged.join() !== 'ember,steel') problems.push(`a forge on emberglass + tollstones made ${forged}`);
  if (forgeProofTypes([{ arcana: ['ember'] }], ['granary']).length) problems.push('a town with no forge made proof');
  if (proofEdge(['ember', 'rime'], ['ember', 'ember', 'verdure']) !== EDGE_PER) problems.push('the edge counted a type twice or missed one');
  if (proofEdge(ARCANA_TYPES, ARCANA_TYPES) !== EDGE_CAP) problems.push('the edge is not capped');
  if (edgeStrength(10, 12) !== 11 || edgeStrength(10, 0) !== 10) problems.push('edge strength is off');
  // rivals learn, late, and only so far
  if (learnProof([], 3, 'ember', () => 0).length) problems.push('a rival learned proof before mid-game');
  if (learnProof([], 8, 'ember', () => 0).join() !== 'ember') problems.push('a beaten rival did not learn');
  if (learnProof(['ember', 'rime', 'umbra'], 9, 'aether', () => 0).length !== 3) problems.push('a rival learned past three');
  if (describeProof({ pf_umbra: 9 }).join() !== 'proof umbra 9%') problems.push('proof is not described');
  return problems;
}
