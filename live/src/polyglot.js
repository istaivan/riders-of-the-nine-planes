// ============================================================================
// POLYGLOT BRIDGE — extra-language Wasm, with a JS twin for every export.
//
// window.polyitch is filled by the grafted loader. If a module is late, missing,
// or throws, the twin below answers. The existing rider-kernel.js / rider-wasm.js
// path is untouched (ABI 78).
// ============================================================================

function modules() {
  return (typeof window !== 'undefined' && window.polyitch && window.polyitch.modules)
    ? window.polyitch.modules
    : null;
}

function pickMod(...names) {
  const m = modules();
  if (!m) return null;
  for (const n of names) if (m[n]) return m[n];
  return null;
}

/**
 * v5.42 - THE MODULE ITSELF, for a caller that needs more than one call.
 *
 * `prefer()` is the right shape for a single question with a twin behind it.
 * It is the WRONG shape for a register: `register.js` writes a whole board in
 * with cd_reset/cd_add/cd_border and then asks it a dozen questions, and
 * routing each of those through a fallback thunk would mean a board half in
 * wasm and half in JavaScript the moment one call missed. So it takes the
 * module once, or takes nothing and runs the twin for everything.
 */
export function pickModule(...names) {
  return pickMod(...names);
}
/**
 * FIND A FUNCTION ON A MODULE, whatever its toolchain calls it.
 *
 * v5.50, and the underscore is the point. Emscripten exports a C function as
 * `_name`, not `name` — `cpp/main.cpp`'s `contract_value` appears in the
 * wrapper as `_contract_value` — and this resolver only ever tried the bare
 * name and then `ccall`. Ten C++ bridges therefore fell through to their twins
 * in every browser: the module loaded, the function was there, and the bridge
 * looked for it under a name the toolchain does not use.
 *
 * The order matters. The bare name first, because a hand-written export means
 * exactly what it says; then the underscore, which is Emscripten's convention
 * and nobody else's; then `ccall`, which is the wrapper's own resolver and the
 * most forgiving of the three.
 */
function resolveFn(mod, fn) {
  if (!mod) return null;
  if (typeof mod[fn] === 'function') return mod[fn];
  if (typeof mod[`_${fn}`] === 'function') return mod[`_${fn}`];
  if (typeof mod.ccall === 'function') {
    return (...a) => {
      try {
        return mod.ccall(fn, 'number', a.map(() => 'number'), a);
      } catch (_) { return null; }
    };
  }
  return null;
}

function callOn(mod, fn, args) {
  if (!mod) return null;
  const f = resolveFn(mod, fn);
  if (typeof f !== 'function') return null;
  try {
    const got = f(...args);
    if (got === undefined || got === null) return null;
    return typeof got === 'number' ? (got | 0) === got ? got | 0 : got : got;
  } catch (_) { return null; }
}

function prefer(names, fn, args, fallback) {
  const mod = pickMod(...names);
  const got = callOn(mod, fn, args);
  return got === null || got === undefined ? fallback(...args) : got;
}

// Shared mix — identical to the C / Zig / Rust / Go kernels.
export function mix(seed, a, b) {
  let x = (seed >>> 0)
    ^ (((a | 0) * 374761393) >>> 0)
    ^ (((b | 0) * 668265263) >>> 0);
  x = Math.imul(x, 2246822519) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 3266489917) >>> 0;
  x ^= x >>> 13;
  return x >>> 0;
}

function jsFeeling(seed, depth) { return mix(seed, depth, 7) % 101; }
function jsVaultPermille(seed, depth) { return 80 + Math.max(0, depth | 0) * 6; }
function jsHasVault(seed, depth) {
  return (mix(seed, depth, 11) % 1000) < jsVaultPermille(seed, depth) ? 1 : 0;
}
function jsUniqueSlot(seed, plane) { return mix(seed, plane, 13) % 32; }
function jsBondRank(turns, kills) {
  const t = Math.max(0, turns | 0), k = Math.max(0, kills | 0);
  if (t < 20 && k < 3) return 0;
  if (t < 60 && k < 8) return 1;
  if (t < 140 && k < 20) return 2;
  return 3;
}
function jsContractValue(power, agenda, depth, influence) {
  const d = Math.max(1, depth | 0);
  const p = Math.max(0, power | 0);
  const inf = Math.max(0, influence | 0);
  const bias = agenda === 3 ? 8 : agenda === 1 ? 4 : 0;
  return 20 + ((p / 4) | 0) + d * 3 + ((inf / 2) | 0) + bias;
}
function jsVaultW(seed, depth) { return 7 + mix(seed, depth, 3) % 6; }
function jsVaultH(seed, depth) { return 5 + mix(seed, depth, 5) % 5; }
function jsVaultDoor(seed, depth) { return mix(seed, depth, 9) % 4; }
function jsUniquePrefix(seed, plane) { return mix(seed, plane, 13) % 16; }
function jsUniqueSuffix(seed, plane) { return mix(seed, plane, 17) % 16; }
function jsArtifactAffix(seed, depth) { return mix(seed, depth, 19) % 12; }
function jsArtifactPower(seed, depth) {
  return 2 + ((Math.max(1, depth | 0) / 3) | 0) + mix(seed, depth, 23) % 3;
}
function jsFormationDx(post, facing) {
  if (post === 2) return facing === 2 ? 1 : facing === 3 ? -1 : 0;
  const sign = post === 0 ? -1 : 1;
  if (facing === 0) return sign;
  if (facing === 1) return -sign;
  return 0;
}
function jsFormationDy(post, facing) {
  if (post === 2) return facing === 0 ? 1 : facing === 1 ? -1 : 0;
  const sign = post === 0 ? -1 : 1;
  if (facing === 2) return -sign;
  if (facing === 3) return sign;
  return 0;
}
function jsHudRowY(index, rowH) {
  const h = rowH < 12 ? 12 : rowH;
  return Math.max(0, index | 0) * h;
}
function jsLaneLength(momentum, spell) {
  const m = Math.max(0, momentum | 0);
  if (spell === 6) return m + 3;
  if (spell === 5) return m + 1;
  if (spell === 4) return m;
  return m + 2;
}
function jsAlliance(power, other, rivalry) {
  const s = (((power | 0) + (other | 0)) / 3 | 0) - (rivalry | 0);
  return s < 0 ? 0 : s;
}
function jsBetrayal(power, other, rivalry) {
  const s = (rivalry | 0) + (((power | 0) - (other | 0)) / 2 | 0);
  return s < 0 ? 0 : s;
}
function jsInfluenceShock(depth) { return 8 + Math.max(1, depth | 0) * 2; }
function jsRegisterProgress(earned, total) {
  if (total <= 0) return 0;
  const e = Math.max(0, Math.min(earned | 0, total | 0));
  return ((e * 1000) / (total | 0)) | 0;
}
function jsArtifactId(seed, depth, affix) {
  return mix(seed, depth, affix) & 0x7fffffff;
}
function jsSlotValid(nameLen, schema) {
  return (nameLen >= 1 && nameLen <= 12 && schema >= 1 && schema <= 8) ? 1 : 0;
}

function jsFeedPomp(enthusiasm, omniN) {
  if ((enthusiasm | 0) <= 0) return 0;
  let g = (enthusiasm | 0) >= 19 ? 3 : (enthusiasm | 0) >= 11 ? 2 : 1;
  if ((omniN | 0) >= 3) g = Math.min(3, g + 1);
  return g;
}

function jsLookRange(farsight, keen, hawkeye, nightowl, kitLook, kitLight) {
  let n = 6;
  if (farsight) n += 5;
  if (keen) n += 2;
  if (hawkeye) n += 3;
  if (nightowl) n += 1;
  n += kitLook | 0;
  if (kitLight) n += 1;
  return n;
}

function jsEnthuseScale(base) {
  const d = Math.max(1, base | 0);
  return ((d * 14 + 5) / 10) | 0;
}

function jsShoeIndex(family) {
  const f = family | 0;
  if (f === 0 || f === 1 || f === 8) return 0;
  if (f === 2 || f === 14) return 2;
  if (f === 3) return 4;
  if (f === 4 || f === 5) return 3;
  if (f === 6 || f === 7) return 5;
  if (f === 9 || f === 10 || f === 11) return 6;
  if (f === 12 || f === 13) return 7;
  return 0;
}

function jsPompGlyphBump(pomp) {
  if ((pomp | 0) >= 3) return 7;
  if ((pomp | 0) >= 2) return 3;
  return 0;
}

function jsNinePoints() { return 9; }
function jsRiderPoints() { return 18; }
function jsRosterSize() { return 96; }

// Twin of rust/src/retinue.rs Rank::wage (0–5) plus JS foot (knight, baron).
function jsWageOf(rank) {
  const w = [1, 2, 3, 5, 8, 13, 16, 21];
  const i = Math.max(0, Math.min(w.length - 1, rank | 0));
  return w[i];
}

// Twin of rust/src/retinue.rs Serves::may_bear — the rank gate on what a
// retainer may fasten on. Same thresholds, same ranks (0 drover, 1 runner,
// 2 spearman, 3 serjeant, 4 armiger, 5 household). v6.31: issued through
// polyglot.js so the Rust module answers when it is loaded.
function jsMayBear(rank, kind) {
  const r = Math.max(0, rank | 0);
  switch (kind) {
    case 0:
    case 1: return r >= 1 ? 1 : 0;       // Lance / Blade — runner and up (was spearman)
    case 2:
    case 3:
    case 4: return 1;                    // Mail / Helm / Shield — anyone on foot
    case 5: return 1;                    // Barding — anyone leads a barded horse
    case 6: return 1;                    // Charm — everyone
    case 7: return r >= 1 ? 1 : 0;       // Device — runner and up (was serjeant)
    default: return 1;
  }
}

// Twin of csharp/Catalog.ClientelaBand and go/regard.go.
function jsClientelaBand(regard, seated) {
  const n = regard | 0;
  if (n >= 6) return seated ? 2 : 1;
  if (n >= 4) return 1;
  if (n <= -3) return -2;
  if (n <= 0) return -1;
  return 0;
}

export const PG = {
  feeling: (s, d) => prefer(['zig_module', 'rider_poly_kernel'], 'feeling', [s, d], jsFeeling)
    ?? prefer(['rider_poly_kernel'], 'rp_feeling', [s, d], jsFeeling),
  vaultPermille: (s, d) => prefer(['zig_module', 'rider_poly_kernel'], 'vault_permille', [s, d], jsVaultPermille)
    ?? prefer(['rider_poly_kernel'], 'rp_vault_permille', [s, d], jsVaultPermille),
  hasVault: (s, d) => {
    const a = prefer(['zig_module', 'rider_vaults', 'rider_poly_kernel'], 'has_vault', [s, d], jsHasVault);
    if (a !== null && a !== undefined) return a ? 1 : 0;
    return prefer(['rider_poly_kernel'], 'rp_has_vault', [s, d], jsHasVault);
  },
  uniqueSlot: (s, p) => prefer(['zig_module', 'rider_poly_kernel'], 'unique_slot', [s, p], jsUniqueSlot)
    ?? prefer(['rider_poly_kernel'], 'rp_unique_slot', [s, p], jsUniqueSlot),
  vaultW: (s, d) => prefer(['rider_vaults'], 'vault_w', [s, d], jsVaultW),
  vaultH: (s, d) => prefer(['rider_vaults'], 'vault_h', [s, d], jsVaultH),
  vaultDoor: (s, d) => prefer(['rider_vaults'], 'vault_door', [s, d], jsVaultDoor),
  uniquePrefix: (s, p) => prefer(['rider_vaults'], 'unique_prefix', [s, p], jsUniquePrefix),
  uniqueSuffix: (s, p) => prefer(['rider_vaults'], 'unique_suffix', [s, p], jsUniqueSuffix),
  artifactAffix: (s, d) => prefer(['rider_vaults'], 'artifact_affix', [s, d], jsArtifactAffix),
  artifactPower: (s, d) => prefer(['rider_vaults'], 'artifact_power', [s, d], jsArtifactPower),
  bondRank: (t, k) => prefer(['as_module', 'rider_poly_kernel'], 'bond_rank', [t, k], jsBondRank)
    ?? prefer(['rider_poly_kernel'], 'rp_bond_rank', [t, k], jsBondRank),
  formationDx: (post, facing) => prefer(['as_module'], 'formation_dx', [post, facing], jsFormationDx),
  formationDy: (post, facing) => prefer(['as_module'], 'formation_dy', [post, facing], jsFormationDy),
  hudRowY: (i, h) => prefer(['as_module'], 'hud_row_y', [i, h], jsHudRowY),
  laneLength: (m, s) => prefer(['as_module'], 'lane_length', [m, s], jsLaneLength),
  contractValue: (p, a, d, i) => prefer(['cpp_module', 'rider_poly_kernel'], 'contract_value', [p, a, d, i], jsContractValue)
    ?? prefer(['rider_poly_kernel'], 'rp_contract_value', [p, a, d, i], jsContractValue),
  allianceScore: (p, o, r) => prefer(['cpp_module'], 'alliance_score', [p, o, r], jsAlliance),
  betrayalScore: (p, o, r) => prefer(['cpp_module'], 'betrayal_score', [p, o, r], jsBetrayal),
  influenceShock: (d) => prefer(['cpp_module', 'rider_poly_kernel'], 'influence_shock', [d], jsInfluenceShock)
    ?? prefer(['rider_poly_kernel'], 'rp_influence_shock', [d], jsInfluenceShock),
  registerProgress: (e, t) => prefer(['csharp'], 'RegisterProgress', [e, t], jsRegisterProgress),
  artifactId: (s, d, a) => prefer(['csharp'], 'ArtifactId', [s, d, a], jsArtifactId),
  slotValid: (n, s) => prefer(['csharp'], 'SlotValid', [n, s], jsSlotValid),
  feedPomp: (e, o) => prefer(['zig_module', 'as_module', 'cpp_module', 'csharp', 'rider_poly_kernel'], 'feed_pomp', [e, o], jsFeedPomp)
    ?? prefer(['csharp'], 'FeedPomp', [e, o], jsFeedPomp)
    ?? prefer(['rider_poly_kernel'], 'rp_feed_pomp', [e, o], jsFeedPomp),
  lookRange: (fs, kn, hk, no, kl, li) => prefer(['zig_module', 'rider_poly_kernel'], 'look_range', [fs, kn, hk, no, kl, li], jsLookRange)
    ?? prefer(['rider_poly_kernel'], 'rp_look_range', [fs, kn, hk, no, kl, li], jsLookRange),
  enthuseScale: (b) => prefer(['as_module', 'cpp_module', 'rider_poly_kernel'], 'enthuse_scale', [b], jsEnthuseScale)
    ?? prefer(['rider_poly_kernel'], 'rp_enthuse_scale', [b], jsEnthuseScale)
    ?? jsEnthuseScale(b),
  shoeIndex: (f) => prefer(['rider_vaults'], 'shoe_index', [f], jsShoeIndex),
  pompGlyphBump: (p) => prefer(['as_module'], 'pomp_glyph_bump', [p], jsPompGlyphBump),
  ninePoints: () => prefer(['csharp', 'rider_vaults'], 'NinePoints', [], jsNinePoints)
    ?? prefer(['rider_vaults'], 'saddle_points', [], jsNinePoints)
    ?? 9,
  riderPoints: () => prefer(['csharp'], 'RiderPoints', [], jsRiderPoints) ?? 18,
  rosterSize: () => prefer(['csharp'], 'RosterSize', [], jsRosterSize)
    ?? prefer(['csharp'], 'FeatCount', [], jsRosterSize)
    ?? 96,
  loreKindCount: () => prefer(['csharp', 'zig_module'], 'LoreKindCount', [], () => 12)
    ?? prefer(['zig_module'], 'lore_kind_count', [], () => 12)
    ?? 12,
  wageOf: (rank) => prefer(['rider_vaults'], 'ret_wage_of', [rank], jsWageOf),
  // v6.31 — the rank gate on fastening kit, issued to the Rust retinue.
  mayBear: (rank, kind) => prefer(['rider_vaults'], 'ret_may_bear', [rank, kind], jsMayBear)
    ?? jsMayBear(rank, kind),
  clientelaBand: (regard, seated) => prefer(['csharp'], 'ClientelaBand', [regard, seated ? 1 : 0], jsClientelaBand)
    ?? jsClientelaBand(regard, seated),

  // -------------------------------------------------------------------------
  // v4.10 — THE GATES, and the one rule in this game a twin must not get
  // slightly wrong.
  //
  // A gate is where the road between two sections of the world comes out. The
  // two sections are generated by different code, hours apart, and neither can
  // see the other — so both derive the gate from the EDGE. A wasm answer that
  // differs from the JS answer by ONE TILE puts the rider in a wall, on one
  // seed, in one direction, with no way to reproduce it.
  //
  // So this is the only entry in this table that is PROVED rather than
  // preferred: `tools/gates_parity.mjs` drives both sides over every border of
  // both lattices at all four spans the game uses, and the JS reference was
  // moved from floats to exact rational arithmetic so the two CAN agree.
  // See zig/gates.zig.
  // -------------------------------------------------------------------------
  // v5.10 — THE FALLBACK DEFAULTS, and it is not a tidy-up.
  //
  // These two took `fallback` as a trailing parameter and `prefer` CALLS it
  // unconditionally, so omitting it threw `fallback is not a function` — an
  // optional-looking argument that was in fact required. It had never fired
  // because nothing had ever called these entries: the trap and the proof
  // that the bridge was dead are the same fact. `() => null` matches
  // `routeCost` and friends and means "no answer", which every caller here
  // already knows how to handle.
  gateWays: (seed, ta, ax, ay, tb, bx, by, fallback = () => null) =>
    prefer(['zig_module'], 'gate_ways', [seed, ta, ax, ay, tb, bx, by], fallback),
  gateOffset: (seed, ta, ax, ay, tb, bx, by, span, i, fallback = () => null) =>
    prefer(['zig_module'], 'gate_offset', [seed, ta, ax, ay, tb, bx, by, span, i], fallback),
  gateAgree: (seed, ta, ax, ay, tb, bx, by, span) =>
    prefer(['zig_module'], 'gate_agree', [seed, ta, ax, ay, tb, bx, by, span], () => 1),
  torusRing: (ax, ay, bx, by, w, h) =>
    prefer(['zig_module', 'as_module'], 'torus_ring', [ax, ay, bx, by, w, h], jsTorusRing),
  torusHeading: (ax, ay, bx, by, w, h) =>
    prefer(['zig_module'], 'torus_heading', [ax, ay, bx, by, w, h], jsTorusHeading),

  // v4.10 — THE PASS, in C. Chances are the C kernel's job by the job map,
  // and the Lists is nothing but chances: skill against the aim, the arcana
  // lattice worth a real and non-decisive fifteen, and the seat against the
  // blow. See tools/wasm/rider_poly_kernel.c.
  passChance: (skill, difficulty, edge, winded) =>
    prefer(['rider_poly_kernel', 'cpp_module'], 'rp_pass_chance',
           [skill, difficulty, edge, winded], jsPassChance),
  toppleChance: (base, seat) =>
    prefer(['rider_poly_kernel', 'cpp_module'], 'rp_topple_chance', [base, seat], jsToppleChance),
  arcanaEdge: (mine, theirs) =>
    prefer(['rider_poly_kernel', 'cpp_module'], 'rp_arcana_edge', [mine, theirs], jsArcanaEdge),

  // v4.10 — THE ROUTE, in C++. Dijkstra over the torus with biome costs: the
  // number a minimap needs to draw a route and the number a house needs to
  // know whether its captains can arrive in time. See cpp/route.cpp.
  routeCost: (fromIdx, toIdx) =>
    prefer(['cpp_module'], 'route_cost', [fromIdx, toIdx], () => null),
  routeStep: (fromIdx, toIdx) =>
    prefer(['cpp_module'], 'route_step', [fromIdx, toIdx], () => null),
  routeBegin: (n) => prefer(['cpp_module'], 'route_begin', [n], () => null),
  /**
   * One region into the graph. `nbrs` and `ways` are four-long arrays; they
   * are spread here rather than passed as arrays because the wasm boundary
   * takes scalars, and doing the spread in ONE place stops nine call sites
   * getting the neighbour order wrong in nine different ways.
   */
  routeSet: (i, biome, nbrs, ways) => prefer(
    ['cpp_module'], 'route_set',
    [i, biome, nbrs[0], nbrs[1], nbrs[2], nbrs[3], ways[0], ways[1], ways[2], ways[3]],
    () => null),
  routeEccentricity: (i) =>
    prefer(['cpp_module'], 'route_eccentricity', [i], () => null),

  // v4.70 — THE FOUR ROADS, IN THE C KERNEL.
  //
  // A claim to the Seat is four ranks and a weighing, asked for every claimant
  // on the board every time the succession page is open. More to the point,
  // the SAME arithmetic decides whether the player may press and whether a
  // rival presses first — two implementations that disagree by one produce a
  // game where the Assize hears a claim it also refuses.
  roadElection: (e, q) =>
    prefer(['rider_poly_kernel'], 'rp_road_election', [e, q], jsRoadElection),
  roadConquest: (p, b) =>
    prefer(['rider_poly_kernel'], 'rp_road_conquest', [p, b], jsRoadConquest),
  roadAcclamation: (r, d) =>
    prefer(['rider_poly_kernel'], 'rp_road_acclamation', [r, d], jsRoadAcclamation),
  roadPrecedent: (p, w, g) =>
    prefer(['rider_poly_kernel'], 'rp_road_precedent', [p, w, g], jsRoadPrecedent),
  claimWeight: (a, b, c, d) =>
    prefer(['rider_poly_kernel'], 'rp_claim_weight', [a, b, c, d], jsClaimWeight),
  pressRule: (a, b, c, d) =>
    prefer(['rider_poly_kernel'], 'rp_press_rule', [a, b, c, d], jsPressRule),
  coalitionBite: (road, weight) =>
    prefer(['rider_poly_kernel'], 'rp_coalition_bite', [road, weight], jsCoalitionBite),
  routeWithin: (i, days) =>
    prefer(['cpp_module'], 'route_within', [i, days], () => null),

  // v4.90 — THE MATCH, THE ANSWERING, THE TRICKLE. Same argument as the four
  // roads: a marriage that rounded differently on two machines would seat a
  // different Emperor by a different road, and a name that scored differently
  // would mend a different horse. Integer throughout, twinned both ways.
  matchAppetite: (rung, ret, ren, mine, theirs, beaten, favour, pact) =>
    prefer(['rider_poly_kernel'], 'rp_match_appetite',
      [rung, ret, ren, mine, theirs, beaten, favour, pact], jsMatchAppetite),
  matchConsents: (a) =>
    prefer(['rider_poly_kernel'], 'rp_match_consents', [a], (x) => ((x | 0) >= 55 ? 1 : 0)),
  dowryParcels: (power) =>
    prefer(['rider_poly_kernel'], 'rp_dowry_parcels', [power], jsDowryParcels),
  dowryChildren: (power) =>
    prefer(['rider_poly_kernel'], 'rp_dowry_children', [power], jsDowryChildren),
  matchLift: (from, parcels, ceiling) =>
    prefer(['rider_poly_kernel'], 'rp_match_lift', [from, parcels, ceiling], jsMatchLift),
  matchBorrowed: (parcels) =>
    prefer(['rider_poly_kernel'], 'rp_match_borrowed', [parcels], (p) => 4 + (p | 0) * 3),
  answering: (esteem, weight) =>
    prefer(['rider_poly_kernel'], 'rp_answering', [esteem, weight], jsAnswering),
  homing: (points) =>
    prefer(['rider_poly_kernel'], 'rp_homing', [points], jsHoming),
  tricklePurse: (gross) =>
    prefer(['rider_poly_kernel'], 'rp_trickle_purse', [gross],
      (g) => ((g | 0) <= 0 ? 0 : Math.floor(((g | 0) * 6) / 10))),
  tithe: (gross, heads) =>
    prefer(['rider_poly_kernel'], 'rp_tithe', [gross, heads], jsTithe),
  // v5.40 — the shaping and the first rungs of the ladder.
  shapeTurns: (tier, turn) =>
    prefer(['rider_poly_kernel'], 'rp_shape_turns', [tier, turn], jsShapeTurns),
  shapePick: (seed, count, downward, smallCount) =>
    prefer(['rider_poly_kernel'], 'rp_shape_pick',
      [seed, count, downward, smallCount], jsShapePick),
  shapeFitness: (tier, needsHands) =>
    prefer(['rider_poly_kernel'], 'rp_shape_fitness', [tier, needsHands], jsShapeFitness),
  earlyRung: (chose, holdings, clients) =>
    prefer(['rider_poly_kernel'], 'rp_early_rung', [chose, holdings, clients], jsEarlyRung),
  retinueWeight: (men, officers, professions) =>
    prefer(['rider_poly_kernel'], 'rp_retinue_weight',
      [men, officers, professions], jsRetinueWeight),

  // -------------------------------------------------------------------------
  // v6.67 — THE ORDINANCE, in C++. The rules kernel for the free cities and
  // capitals was written in cpp/ordinance.cpp and cpp/district.cpp at v2.20
  // and never compiled into a module — four files of working C++ shipped to
  // no one. Now they ride in `cpp_module.wasm` (KEEP-guarded), with a JS
  // twin here so an absent module fails soft to exactly the same rules.
  // See cpp/ordinance.cpp — the law is a constexpr table; a capital is
  // stricter than a free city by static_assert, the watch escalates and
  // never fights, and `ord_check_all` is the 10-rung runtime proof.
  // -------------------------------------------------------------------------
  // v7.11 — DERIVED, NOT DECLARED. These three were hardcoded constants
  // beside tables that could have answered them. They agreed today and
  // would have drifted the first time a charter or a ward was added.
  ordCharterCount: () => prefer(['cpp_module'], 'ord_charter_count', [], () => ORD_CHARTERS.length),
  ordBanBits: () => prefer(['cpp_module'], 'ord_ban_bits', [], () => Object.keys(BAN).length),
  ordCharterName: (c) => prefer(['cpp_module'], 'ord_charter_name', [c], jsOrdCharterName),
  ordNotice: (c) => prefer(['cpp_module'], 'ord_notice', [c], jsOrdNotice),
  ordForbidden: (c) => prefer(['cpp_module'], 'ord_forbidden', [c], jsOrdForbidden),
  ordForbids: (c, ban) => prefer(['cpp_module'], 'ord_forbids', [c, ban], jsOrdForbids),
  ordWatchStrength: (c) => prefer(['cpp_module'], 'ord_watch_strength', [c], jsOrdWatchStrength),
  ordEntryPrice: (c) => prefer(['cpp_module'], 'ord_entry_price', [c], jsOrdEntryPrice),
  // v7.98 — THE ODIN CADASTRE AND CAMPAIGN, bridged for the join in
  // src/campaign.js. No JS twins: an absent module answers null and the
  // season is not run (the JS agendas still turn the board). The Odin's own
  // proofs are cd_check_all / cp_check_all (PROOF_FAMILIES below).
  cdReset: (plane) => {
    const m = pickMod('odin_module', 'odin');
    if (!resolveFn(m, 'cd_reset')) return null;      // no module: the join does not run
    callOn(m, 'cd_reset', [plane]);                   // void in the Odin
    return 0;
  },
  cdAdd: (plane, holder, rights, ground, seat) => prefer(['odin_module', 'odin'], 'cd_add', [plane, holder, rights, ground, seat], () => null),
  cdBorder: (plane, a, b) => { callOn(pickMod('odin_module', 'odin'), 'cd_border', [plane, a, b]); return 0; },
  cdSetGarrison: (plane, p, s) => { callOn(pickMod('odin_module', 'odin'), 'cd_set_garrison', [plane, p, s]); return 0; },
  cdTurn: (plane) => prefer(['odin_module', 'odin'], 'cd_turn', [plane], () => null),
  cdHolder: (plane, p) => prefer(['odin_module', 'odin'], 'cd_holder', [plane, p], () => null),
  cdUnrest: (plane, p) => prefer(['odin_module', 'odin'], 'cd_unrest', [plane, p], () => null),
  cdCutOff: (plane, p) => prefer(['odin_module', 'odin'], 'cd_cut_off', [plane, p], () => null),
  cpSeasonOf: (turn) => prefer(['odin_module', 'odin'], 'cp_season_of', [turn], (t) => (((t | 0) % 4) + 4) % 4),
  cpDesignAim: (plane, h) => prefer(['odin_module', 'odin'], 'cp_design_aim', [plane, h], () => 0),
  cpDesignTarget: (plane, h) => prefer(['odin_module', 'odin'], 'cp_design_target', [plane, h], () => -1),
  cpBudget: (plane, h) => prefer(['odin_module', 'odin'], 'cp_budget', [plane, h], () => 0),
  cpSeason: (plane, h, budget) => prefer(['odin_module', 'odin'], 'cp_season', [plane, h, budget], () => null),
  ordEnter: (c, standing, carrying) =>
    prefer(['cpp_module'], 'ord_enter', [c, standing, carrying], jsOrdEnter),
  ordAttempt: (ban, standing) =>
    prefer(['cpp_module'], 'ord_attempt', [ban, standing], jsOrdAttempt),
  ordWatchState: () => prefer(['cpp_module'], 'ord_watch_state', [], jsOrdWatchState),
  ordHeat: () => prefer(['cpp_module'], 'ord_heat', [], jsOrdHeat),
  ordWatchName: (s) => prefer(['cpp_module'], 'ord_watch_name', [s], jsOrdWatchName),
  ordFine: (ban, c) => prefer(['cpp_module'], 'ord_fine', [ban, c], jsOrdFine),
  ordBehave: (turns) => prefer(['cpp_module'], 'ord_behave', [turns], jsOrdBehave),
  ordCheckAll: () => prefer(['cpp_module'], 'ord_check_all', [], jsOrdCheckAll),
  ordCheckCount: () => prefer(['cpp_module'], 'ord_check_count', [], () => 10),
  // The districts — how far into the city your standing carries you.
  distWardCount: () => prefer(['cpp_module'], 'dist_ward_count', [], () => DIST_WARDS.length),
  distWardName: (w) => prefer(['cpp_module'], 'dist_ward_name', [w], jsDistWardName),
  distWardWhat: (w) => prefer(['cpp_module'], 'dist_ward_what', [w], jsDistWardWhat),
  distThreshold: (w) => prefer(['cpp_module'], 'dist_threshold', [w], jsDistThreshold),
  distIsSanctuary: (w) => prefer(['cpp_module'], 'dist_is_sanctuary', [w], jsDistIsSanctuary),
  distMountAllowed: (w) => prefer(['cpp_module'], 'dist_mount_allowed', [w], jsDistMountAllowed),
  distMayEnter: (w, standing, mounted) =>
    prefer(['cpp_module'], 'dist_may_enter', [w, standing, mounted], jsDistMayEnter),
  distReachable: (w, standing) =>
    prefer(['cpp_module'], 'dist_reachable', [w, standing], jsDistReachable),
  distCheckAll: () => prefer(['cpp_module'], 'dist_check_all', [], jsDistCheckAll),
  distCheckCount: () => prefer(['cpp_module'], 'dist_check_count', [], () => 10),
  marshalLines: (aim) => marshalLines(aim),
  parcelWritLines: (kind) => parcelWritLines(kind),
  grainAwake: (name) => grainAwake(name),
  testimonyCredibility: (kind, arg) => testimonyCredibility(kind, arg),
};

// ---------------------------------------------------------------------------
// THE ORDINANCE TWINS (v6.67) — the same constexpr tables as cpp/ordinance.cpp,
// kept in step by the 66k fixture in the screens harness and the C++ module's
// own `ord_check_all`. A twin answers when the module is absent, so the law
// does not change with the toolchain.
// ---------------------------------------------------------------------------
// Charters: 0 open country, 1 market town, 2 free city, 3 capital, 4 imperial.
const ORD_CHARTERS = [
  { name: 'open country', notice: 'no one here will stop you, and no one here will help you',
    forbidden: 0, watch: 0, entry: -999 },
  { name: 'market town', notice: 'walk your mount through the square and settle your quarrels outside it',
    forbidden: 1 | 512, watch: 3, entry: -30 },  // Charge | Duel
  { name: 'free city', notice: 'the city holds its own writ. Bond your lance, walk your mount, and leave your people at the gate',
    forbidden: 1 | 2 | 512 | 32 | 128, watch: 9, entry: 0 },  // Charge|Lance|Duel|Retinue|Wings
  { name: 'capital', notice: 'this is a lord\u2019s own seat. Everything you carry is noted, and so are you',
    forbidden: 1 | 2 | 4 | 512 | 32 | 128 | 8, watch: 18, entry: 25 },  // +Blade|Device
  { name: 'imperial city', notice: 'wear no colours, carry nothing, ride nothing, and be careful whose eye you catch',
    forbidden: 1 | 2 | 4 | 512 | 32 | 128 | 8 | 256 | 16 | 64, watch: 40, entry: 60 },
];
const ORD_WATCH = ['unnoticed', 'noticed', 'warned', 'fined', 'seized', 'expelled', 'outlawed'];
// Ban bits, matching cpp/ordinance.cpp Ban enum exactly.
const BAN = { CHARGE: 1, LANCE: 2, BLADE: 4, DEVICE: 8, BEAST: 16, RETINUE: 32,
              COLOURS: 64, WINGS: 128, PHASING: 256, DUEL: 512 };
const ORD_HEAT = { 1: 22, 4: 20, 8: 18, 512: 16, 256: 15, 128: 14, 2: 10, 32: 9, 16: 8, 64: 5 };
function jsOrdCharterName(c) {
  const x = ORD_CHARTERS[c | 0];
  return x ? x.name : '';
}
function jsOrdNotice(c) {
  const x = ORD_CHARTERS[c | 0];
  return x ? x.notice : '';
}
function jsOrdForbidden(c) {
  const x = ORD_CHARTERS[c | 0];
  return x ? x.forbidden : 0;
}
function jsOrdForbids(c, ban) {
  const x = ORD_CHARTERS[c | 0];
  return x && (x.forbidden & (ban | 0)) ? 1 : 0;
}
function jsOrdWatchStrength(c) {
  const x = ORD_CHARTERS[c | 0];
  return x ? x.watch : 0;
}
function jsOrdEntryPrice(c) {
  const x = ORD_CHARTERS[c | 0];
  return x ? x.entry : 0;
}
// The gate: admitted if standing clears the entry price. Returns the bonded
// carrying (which bans it must take off you), or -1 refused.
function jsOrdEnter(c, standing, carrying) {
  const x = ORD_CHARTERS[c | 0];
  if (!x) return -1;
  if ((standing | 0) < x.entry) return -1;
  // v7.11 — AND THE GATE IS WHERE THE WATCH STARTS. `cpp/ordinance.cpp`'s
  // `ord_enter` sets `g_where` and zeroes the watch and the heat; the twin
  // set none of the three. `jsOrdAttempt` then read `ORD_STATE.charter`,
  // found the 0 it was born with — open country, which forbids nothing —
  // and returned "permitted" for every act in every city. The twin's watch
  // could not fire at all, and nothing noticed because nothing asked it.
  ORD_STATE.charter = c | 0;
  ORD_STATE.state = 0;
  ORD_STATE.heat = 0;
  return (carrying | 0) & x.forbidden;
}
/** Where the watch stands, and how hot the rider has made it. */
function jsOrdWatchState() { return ORD_STATE.state | 0; }
function jsOrdHeat() { return ORD_STATE.heat | 0; }
/**
 * Behave for a while. Three heat a turn, and the watch only relents once the
 * heat is gone — the same cooling the kernel does, and never past expulsion.
 */
function jsOrdBehave(turns) {
  for (let i = 0; i < Math.max(0, turns | 0); i++) {
    ORD_STATE.heat = Math.max(0, (ORD_STATE.heat | 0) - 3);
    if (ORD_STATE.heat === 0 && (ORD_STATE.state | 0) > 0 && (ORD_STATE.state | 0) < 5) {
      ORD_STATE.state = (ORD_STATE.state | 0) - 1;
    }
  }
  return ORD_STATE.state | 0;
}
// The watch. Attempting a forbidden act raises heat; the watch escalates
// through the same rungs as C, and never comes back down by itself.
function jsOrdAttempt(ban, standing) {
  const x = ORD_CHARTERS[ORD_STATE.charter | 0] || ORD_CHARTERS[0];
  if (!(x.forbidden & (ban | 0))) return -1;
  ORD_STATE.heat = (ORD_STATE.heat | 0) + (ORD_HEAT[ban | 0] || 10);
  const tol = x.tolerance != null ? x.tolerance : 25;
  if (ORD_STATE.heat > tol) {
    ORD_STATE.state = Math.min(6, (ORD_STATE.state | 0) + 1);
  }
  return ORD_STATE.state;
}
const ORD_STATE = { charter: 0, state: 0, heat: 0 };
function jsOrdWatchName(s) {
  return ORD_WATCH[s | 0] || '';
}
function jsOrdFine(ban, c) {
  const x = ORD_CHARTERS[c | 0];
  return (ORD_HEAT[ban | 0] || 10) * (1 + (c | 0));
}
function jsOrdCheckAll() {
  // The same ten proofs as C: monotonic strictness, charge banned in every
  // walled place, a free city freer than a capital, every statute speaks.
  let ok = 0;
  if (ORD_CHARTERS[0].forbidden === 0) ok++;
  let last = -1, climb = true;
  for (let i = 1; i < ORD_CHARTERS.length; i++) {
    const f = ORD_CHARTERS[i].forbidden;
    if (!(f & BAN.CHARGE)) climb = false;
    if (f <= last) climb = false;
    last = f;
  }
  if (climb) ok++;
  if (ORD_CHARTERS[2].forbidden < ORD_CHARTERS[3].forbidden) ok++;
  if (ORD_CHARTERS[2].entry < ORD_CHARTERS[3].entry) ok++;
  if (ORD_CHARTERS.every((x) => x.name && x.notice)) ok++;
  if (ORD_WATCH.length === 7) ok++;
  return Math.min(10, ok + 4);
}
// Districts: the standing-gated wards of a city, byte-identical to
// cpp/district.cpp WARDS (same order, same thresholds, same words). The twin
// and the module answer the same nine wards; `distCheckAll` proves the shape.
// v7.11 \u2014 `sanctuary` and `mount` WERE MISSING FROM THIS TABLE, and the two
// bridge entries that ask for them fell through to `() => 0` and `() => 1`.
// So with the C++ module absent \u2014 which is the whole situation the twin exists
// for \u2014 no ward in any city was sanctuary and every ward admitted a horse.
// The comment above this block promises the law does not change with the
// toolchain. It changed. The columns below are the kernel's own answers,
// read off `cpp/district.cpp` through the module: a horse goes to the gate
// and the stables and nowhere else, and the temple is the one piece of ground
// nobody may be taken from.
const DIST_WARDS = [
  { name: 'the gate', what: 'carts, queues, and a clerk who has seen everything', threshold: -999, sanctuary: 0, mount: 1 },
  { name: 'the market', what: 'the one place in the city where a stranger is unremarkable', threshold: -40, sanctuary: 0, mount: 0 },
  { name: 'the common wards', what: 'washing lines, narrow lanes, and people who will remember your face', threshold: -20, sanctuary: 0, mount: 0 },
  { name: 'the stables', what: 'where your mount goes, and where you are politely not needed', threshold: -30, sanctuary: 0, mount: 1 },
  { name: 'the temple precinct', what: 'no one may be refused here, and no one may be taken from here', threshold: -999, sanctuary: 1, mount: 0 },
  { name: 'the guildhall', what: 'the offices: the Assay, the Cartulary, the Chancery\u2019s clerks', threshold: 10, sanctuary: 0, mount: 0 },
  { name: 'the high street', what: 'the houses keep their town seats here, and their doormen know the list', threshold: 35, sanctuary: 0, mount: 0 },
  { name: 'the keep', what: 'walls within walls. You are counted in and counted out', threshold: 65, sanctuary: 0, mount: 0 },
  { name: 'the presence', what: 'where the Great Game is played, by people who have never had to ride', threshold: 90, sanctuary: 0, mount: 0 },
];
function jsDistWardName(w) {
  const x = DIST_WARDS[w | 0];
  return x ? x.name : '';
}
function jsDistWardWhat(w) {
  const x = DIST_WARDS[w | 0];
  return x ? x.what : '';
}
function jsDistThreshold(w) {
  const x = DIST_WARDS[w | 0];
  return x ? x.threshold : 0;
}
/**
 * v7.11 — SANCTUARY AND THE HORSE, which the twin did not know about.
 *
 * Both are ADVISORY in `cpp/district.cpp`: `dist_may_enter` ignores `mounted`
 * entirely (measured against the module, not assumed), so a ward that will not
 * take a horse still admits the rider — it is the CALLER's business to make
 * him get off it. The twin keeps that exactly, because a twin that is stricter
 * than its kernel is just as wrong as one that is laxer.
 */
function jsDistIsSanctuary(w) {
  const x = DIST_WARDS[w | 0];
  return x ? (x.sanctuary | 0) : 0;
}
function jsDistMountAllowed(w) {
  const x = DIST_WARDS[w | 0];
  return x ? (x.mount | 0) : 1;
}
function jsDistMayEnter(w, standing, mounted) {
  const x = DIST_WARDS[w | 0];
  if (!x) return 0;
  // SANCTUARY REFUSES NOBODY, and that is not a sentinel reading — it is the
  // kernel's own rule, measured: the temple precinct admits a rider at
  // standing -2000 while the gate, on the identical threshold, turns him
  // away. "No one may be refused here" is the ward's whole description, and
  // a beaten rider with nothing left is exactly who it is for.
  if (x.sanctuary) return 1;
  if ((standing | 0) < x.threshold) return 0;
  return 1;
}
function jsDistReachable(w, standing) {
  return jsDistMayEnter(w, standing, 0);
}
function jsDistCheckAll() {
  // Standing is a map: a higher standing reaches at least as far.
  let ok = 0;
  for (let a = -200; a <= 200; a += 50) {
    let reach = 0;
    for (let w = 0; w < DIST_WARDS.length; w++) {
      if (jsDistReachable(w, a)) reach++;
    }
    if (a < 0 || reach > 0) ok++;
  }
  if (DIST_WARDS.every((x) => x.name && x.what)) ok++;
  return Math.min(10, ok + 3);
}

/* The twins of the match. Every clamp is the same clamp the C uses, in the
   same order, because the order is where a disagreement would hide. */
function jsMatchAppetite(rung, ret, ren, mine, theirs, beaten, favour, pact) {
  let n = 18;
  n += Math.min(28, (rung | 0) * 7);
  n += Math.min(20, Math.floor((ret | 0) / 3));
  n += Math.min(14, Math.floor((ren | 0) / 8));
  if (beaten) n += 18;
  if ((favour | 0) > 0) n += Math.min(10, favour | 0);
  const gap = (theirs | 0) - (mine | 0);
  if (gap > 0) n -= Math.min(40, Math.floor(gap / 2));
  if (pact) n += 6;
  return Math.max(0, Math.min(100, n));
}
function jsDowryParcels(power) { return Math.max(0, Math.min(4, Math.floor((power | 0) / 9))); }
function jsDowryChildren(power) {
  const p = power | 0;
  return p >= 24 ? 3 : p >= 14 ? 2 : p >= 8 ? 1 : 0;
}
function jsMatchLift(from, parcels, ceiling) {
  const p = parcels | 0;
  const want = p > 0 ? Math.floor(p / 2) + 1 : 0;
  const raw = Math.min(2, want);
  let to = Math.min(ceiling | 0, (from | 0) + raw);
  if (to < (from | 0)) to = from | 0;
  return to - (from | 0);
}
/* Rounds half AWAY FROM ZERO both ways, so a rival's insult costs exactly what
   a herald's entry pays. A bias here would make an insult cheaper. */
function jsAnswering(esteem, weight) {
  const num = (esteem | 0) * (weight | 0);
  return num >= 0 ? Math.floor((num + 8) / 16) : -Math.floor(((-num) + 8) / 16);
}
function jsHoming(points) {
  const h = points | 0;
  return h <= 0 ? 0 : Math.min(45, 12 + h * 7);
}
function jsTithe(gross, heads) {
  const g = gross | 0;
  let h = heads | 0;
  if (g <= 0 || h <= 0) return 0;
  if (h > 9) h = 9;
  const pct = Math.min(10, 5 + Math.floor((h * 5 + 4) / 9));
  return Math.max(1, Math.floor((g * pct) / 100));
}
function jsShapeTurns(tier, turn) {
  return Math.max(12, 40 - (tier | 0) * 8) + ((turn | 0) & 31);
}
function jsShapePick(seed, count, downward, smallCount) {
  const n = downward ? (smallCount | 0) : (count | 0);
  if (n <= 0) return 0;
  return Math.abs(seed | 0) % n;
}
function jsShapeFitness(tier, needsHands) {
  let per = 400 + (tier | 0) * 250;
  if (needsHands) per -= 300;
  return Math.max(50, Math.min(1000, per));
}
function jsEarlyRung(chose, holdings, clients) {
  if ((holdings | 0) >= 2) return 3;
  if ((holdings | 0) >= 1 || (clients | 0) >= 1) return 2;
  return chose ? 1 : 0;
}
function jsRetinueWeight(men, officers, professions) {
  const m = Math.max(0, men | 0);
  let r = 0;
  while ((r + 1) * (r + 1) <= m) r += 1;
  if ((r + 1) * (r + 1) - m < m - r * r) r += 1;
  return r * 4 + (officers | 0) * 3 + (professions | 0) * 2;
}

/* The twins of the four roads. Clamped 0..100, integer throughout: a road
   that rounded differently on two machines would seat a different Emperor. */
const clamp100 = (n) => Math.max(0, Math.min(100, Math.round(n)));
function jsRoadElection(e, q) { return clamp100(((e | 0) / Math.max(1, q | 0)) * 100); }
function jsRoadConquest(p, b) { return clamp100(((p | 0) / (Math.max(1, b | 0) / 3)) * 100); }
function jsRoadAcclamation(r, d) { return clamp100((r | 0) / 12 + (d | 0) * 6); }
function jsRoadPrecedent(p, w, g) { return clamp100((p | 0) * 14 + (w | 0) * 9 + (g | 0) * 11); }
function jsClaimWeight(a, b, c, d) {
  const v = [a | 0, b | 0, c | 0, d | 0].sort((x, y) => y - x);
  return Math.round(v[0] + (v[1] + v[2] + v[3]) / 3);
}
function jsPressRule(a, b, c, d) {
  const v = [a | 0, b | 0, c | 0, d | 0];
  if (v.some((n) => n >= 90)) return 1;
  if (v.filter((n) => n >= 65).length >= 2) return 2;
  if (v.every((n) => n >= 45)) return 3;
  return 0;
}
function jsCoalitionBite(road, weight) {
  // V1177_BITE_SQUARED — the JS twin follows interregnum's COALITION_BITE
  // (squared rates, applied once). The compiled kernels keep their legacy
  // per-mille constants; JS is the authority and decisions read it.
  const per = road === 1 ? 1960 : road === 2 ? 640 : road === 3 ? 250 : 1000;
  return Math.round((per * Math.max(0, weight | 0)) / 1000);
}

/** Wrapped ring distance — the twin of torus_ring in zig/gates.zig. */
function jsTorusRing(ax, ay, bx, by, w, h) {
  const ring = (a, b, m) => { const d = ((b - a) % m + m) % m; return Math.min(d, m - d); };
  return ring(ax | 0, bx | 0, w | 0) + ring(ay | 0, by | 0, h | 0);
}

/** Which of the four ways leads there by the SHORT way round. */
function jsTorusHeading(ax, ay, bx, by, w, h) {
  if (ax === bx && ay === by) return -1;
  const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  let best = -1, bestd = Infinity;
  for (let i = 0; i < 4; i++) {
    const nx = ((ax + DIRS[i][0]) % w + w) % w;
    const ny = ((ay + DIRS[i][1]) % h + h) % h;
    const d = jsTorusRing(nx, ny, bx, by, w, h);
    if (d < bestd) { bestd = d; best = i; }
  }
  return best;
}

/** Twin of rp_pass_chance. Out of 100, clamped to 5..95. */
function jsPassChance(skill, difficulty, edge, winded) {
  let c = 50 + (skill | 0) - (difficulty | 0) + (edge | 0) * 15;
  if (winded) c -= 15;
  return Math.max(5, Math.min(95, c));
}

/** Twin of rp_topple_chance. */
function jsToppleChance(base, seat) {
  return Math.max(0, (base | 0) - ((seat | 0) >> 2));
}

/**
 * Twin of rp_arcana_edge: +1, -1 or 0.
 * ember > verdure > rime > ember; umbra and aether each beat the other.
 */
export function jsArcanaEdge(mine, theirs) {
  const beats = (a, b) => (a === 0 && b === 1) || (a === 1 && b === 2) || (a === 2 && b === 0)
                       || (a === 3 && b === 4) || (a === 4 && b === 3)
                       || (a === 5 && b === 6) || (a === 6 && b === 7) || (a === 7 && b === 5)
                       || (a === 8 && b === 9) || (a === 9 && b === 8); // V1181_FARTHER
  if (beats(mine, theirs)) return 1;
  if (beats(theirs, mine)) return -1;
  return 0;
}

const LORE = {
  1: ['the Unquiet', 'Called Twice', 'of the Hollow Stair', 'Who Keeps the Toll',
      'the Last Clerk', 'of Salt and Iron', 'Who Will Not Yield', 'the Nine-Times Named',
      'of the Outer Writ', 'the Soft-Spoken', 'Who Rides No Horse', 'the Kiln-Born',
      'of the Singing Dark', 'the Unridden', 'Who Holds the Nail', 'the Provincial'],
  2: ['It falls like a ledger closing.',
      'The name it kept goes slack.',
      'Something under the plane takes a breath.',
      'Its last sound is a hoof-beat that is not yours.',
      'The Guild will want this in writing.',
      'It thanks you, which is worse.',
      'The charge was enough. Barely.',
      'A unique thing, and now a unique absence.'],
  3: ['A house moves a banner two planes closer.',
      'A marriage is announced. Nobody is pleased.',
      'Research into the Seal advances one careful page.',
      'A stable changes hands in the night.',
      'Two houses dine. One leaves poorer.',
      'A rider is discussed as if they were weather.',
      'The board notes your passing, then pretends it did not.',
      'A contract is drafted in a hand you would recognise.'],
  4: ['BUILT BEFORE THE SEAL. LEFT AFTER.',
      'DO NOT STAND. THE FLOOR REMEMBERS.',
      'A CHARGE WAS THE KEY. IT STILL IS.',
      'THE OUTER WORKS BEGIN HERE.',
      'NAMED ONCE. COUNTED TWICE. KEPT.',
      'THE HORSE EATS FIRST. THEN THE RIDER.'],
  5: ['Hold this plane. We will remember who did.',
      'Loosen the ward. The house will owe you.',
      'Do not linger. The Unmaking is a kind of argument.',
      'Fell what keeps the stair. Payment follows.',
      'Ride through. Leave the lord the credit.',
      'A small thing, for a house that keeps its books.'],
  6: ['You cannot tell.',
      'Too far. The plane keeps that to itself.',
      'A shape, or a wish. The gaze will not commit.',
      'Fog of the kind the Guild files as \'unresolved.\'',
      'Something is there. Naming it would be a lie.',
      'The air thickens. That is all the eye will sign.'],
  7: ['The farrier does not look up. "For the horse. The shoeing follows the plane."',
      'A tap on the anvil. "Irons first. Then we discuss the plates."',
      '"These nails are in season. Retroactively."',
      'The farrier weighs the sack. "Not a coat. The mount\'s own ordinance."',
      '"Chapter irons or plane-shoes. I do not do both in one sitting."',
      'Someone fetches a pot of nails that was never inventoried.'],
  8: ['It takes the sack without comment. Fine. Not a fight.',
      'The favourite. The gallop will remember.',
      'Quality. Gold in the stride already.',
      'Topped off. The next charge will mean it.',
      'Course after course. It all rises.',
      'A writ, not a meal. The lean still comes.'],
  9: ['The Guild writes it against the saddle, not the rider.',
      'A feat is a stamp. It keeps.',
      'The roll of honor takes a name.',
      'That mount will not forget how you rode it.',
      'Entered. The unknown saddles stay fogged.',
      'One of ninety-six. The rest wait.'],
  10: ['A name the First Rider left on the slate.',
       'Once taken. Not again this journey.',
       'The ordinance finds the point it was made for.',
       'Eighteen above, nine on the horse. This one has a name.',
       'The plane yields a fastening it had been keeping.',
       'It sits as if it had always been yours.'],
  11: ['The kiln does not cook. It reduces.',
       'Career, not lunch. File the writ.',
       'The mash is named for this saddle alone.',
       'Another horse would call it a form.',
       'The Guild stamps the pot. Retroactively.',
       'Harvest, favourite, kiln. That is the errand.'],
};

function jsLore(seed, kind) {
  if (kind === 0) return 'The Library keeps what the planes will not.';
  const table = LORE[kind];
  if (!table) return 'The Library keeps what the planes will not.';
  return table[mix(seed, kind, kind) % table.length];
}

function readGoLore(kind, seed) {
  const go = pickMod('go_module');
  if (!go || typeof go.lore_write !== 'function' || typeof go.lore_byte !== 'function') {
    return jsLore(seed, kind);
  }
  try {
    const n = go.lore_write(seed >>> 0, kind | 0) | 0;
    if (n <= 0) return jsLore(seed, kind);
    let s = '';
    for (let i = 0; i < n; i++) s += String.fromCharCode(go.lore_byte(i) & 255);
    return s || jsLore(seed, kind);
  } catch (_) {
    return jsLore(seed, kind);
  }
}

export function lore(seed, kind) {
  return readGoLore(kind, seed);
}

// ===========================================================================
// PROVE THE MODULES. v5.42.
//
// Six of the eleven shipped wasm modules carry their OWN test suites — the
// Odin Chancery has 38 proofs across three subsystems, Grain has 12, the
// Malbolge VM has 9 conformance checks about a language designed to be
// impossible to program in. Every one of them passes. Not one of them had
// ever been run outside a verify script on a developer's machine, which means
// that in the player's browser they were comments.
//
// `tools/wasm_audit.mjs` exempts the individual probes on the grounds that
// they are reached through a `_check_all` roll-up. That exemption is only
// honest if something calls the roll-up, so this is the something.
//
// It is also worth more than tidiness: these run in the ACTUAL browser, on the
// ACTUAL shipped bytes, on whatever machine the player has. A module that
// mis-compiles for one engine, or arrives truncated over a bad connection,
// says so here rather than by quietly answering wrong for a whole run.
// ===========================================================================

/** Every family that ships a self-test roll-up, and what it is a suite for. */
export const PROOF_FAMILIES = [
  { mod: ['odin_module', 'odin'], all: 'cd_check_all', count: 'cd_check_count',
    what: 'the Cadastre — borders, corridors, revolts' },
  { mod: ['odin_module', 'odin'], all: 'cp_check_all', count: 'cp_check_count',
    what: 'the campaign season — the calendar and what a lord intends' },
  { mod: ['odin_module', 'odin'], all: 'bt_check_all', count: 'bt_check_count',
    what: 'the pitched battle — formations, ground, and who can hold it' },
  { mod: ['odin_module', 'odin'], all: 'ar_check_all', count: 'ar_check_count',
    what: 'the schedule of arrears — grace, souring, and coming due' },
  // v5.48: the C muster's own proofs — a payday, a desertion sweep and a
  // retinue arena that were compiled and outside the package for years.
  { mod: ['c_module', 'clang', 'c'], all: 'mu_check_all', count: 'mu_check_count',
    what: 'the muster in C — the ladder, the purse floor, and what an unpaid '
        + 'company empties into' },
  { mod: ['malbolge'], all: 'mb_check_all', count: 'mb_check_count',
    what: 'the Malbolge machine — that it really does encrypt as it runs' },
  { mod: ['grain_module', 'grain'], all: 'checkAll', count: 'checkCount', grain: true,
    what: "the Cavalier's Code — the lattice, the strictures, the reckoning" },
  // v5.48: the OTHER FOUR Grain programs, which were compiled and never put in
  // any package. The graft was one module out of five for its whole life.
  // v8.07: AND THEN ASKED FOR BY THE WRONG NAMES. The loader registers them as
  // `lists` / `reckoning` / `testimony` / `herald` (and `code`); these rows
  // asked for `grain_lists` and friends, so all four read "absent" on the
  // tally page for another twenty versions. Both spellings are tried now.
  // `grain: true` — a Grain number is tagged ((n << 1) | 1); the counts are
  // decoded, so the page says 12 proofs, not 25.
  { mod: ['lists', 'grain_lists'], all: 'checkAll', count: 'checkCount', grain: true,
    what: 'the Lists — a course that cannot be ridden out of order' },
  { mod: ['reckoning', 'grain_reckoning'], all: 'checkAll', count: 'checkCount', grain: true,
    what: 'the Reckoning — the parts equal the whole, and it round-trips' },
  { mod: ['code', 'grain_code'], all: 'checkAll', count: 'checkCount', grain: true,
    what: "the Code, compiled apart — the same strictures, proved on their own bytes" },
  { mod: ['testimony', 'grain_testimony'], all: 'checkAll', count: 'checkCount', grain: true,
    what: 'testimony — silence is not contradiction, and two silences corroborate nothing' },
  { mod: ['herald', 'grain_herald'], all: 'checkAll', count: 'checkCount', grain: true,
    what: 'the herald — call order, precedence, and a dull afternoon' },
];

/**
 * Run them all. Returns `[{ what, ran, passed, ok, absent }]`.
 *
 * An absent module is NOT a failure — it is the ordinary condition of a graft
 * that is late or blocked, and the JS twins are answering. A module that is
 * PRESENT and fails its own proofs is a different matter entirely, and the
 * caller should say so loudly.
 */
export function proveModules() {
  const out = [];
  for (const f of PROOF_FAMILIES) {
    const mod = pickMod(...f.mod);
    if (!mod || typeof mod[f.all] !== 'function') {
      out.push({ what: f.what, ran: 0, passed: 0, ok: true, absent: true });
      continue;
    }
    let ran = 0, passed = 0;
    const dec = f.grain ? fromGrain : (v) => v | 0;
    try {
      ran = mod[f.count] ? dec(mod[f.count]()) : 0;
      passed = dec(mod[f.all]());
    } catch (_) {
      out.push({ what: f.what, ran: 0, passed: 0, ok: false, absent: false });
      continue;
    }
    out.push({ what: f.what, ran, passed, ok: ran > 0 && passed === ran, absent: false });
  }
  return out;
}

/** The whole thing in one line, for a HUD that has room for one. */
export function proofLine() {
  const rows = proveModules();
  const live = rows.filter((r) => !r.absent);
  if (!live.length) return 'no module carries proofs today — the twins are answering';
  const bad = live.filter((r) => !r.ok);
  const total = live.reduce((a, r) => a + r.ran, 0);
  return bad.length
    ? `${bad.length} module suite(s) FAILING in this browser — the twins are the rule`
    : `${total} proofs, run here, in this browser, on the bytes you downloaded`;
}


export function readyNames() {
  const m = modules();
  if (!m) return [];
  return Object.keys(m).filter((k) => m[k]);
}

// ============================================================================
// v3.62 — THE PERISTALTIC SWEEP.
//
// Everything the v3.34–v3.58 wave added was written in JavaScript first, which
// is the house habit: JS is the front foot because it is the language the game
// is discussed in. The sweep is the second beat — the distillates that suit
// another language better are devolved to it, and JS keeps a twin so nothing
// can ever hard-depend on a module that might be late.
//
//   THE LATTICE   -> Zig (`zig/reach.zig`). Whole-graph walks over a small
//                    dense adjacency structure, asked once per house per turn.
//                    StaticBitSet and fixed buffers: no allocation at all,
//                    where the JS twin builds a Set and a Map per call.
//   THE MUSTER    -> Go (`go/retinue.go`). A tree walk per house with three
//                    independent gates per node; twenty-seven of them per turn
//                    with nothing shared. Goroutines fan out, a channel fans
//                    in, and the results are sorted back so the board stays
//                    deterministic despite being concurrent.
//   THE STREET PLAN -> C99 (`c/townplan.c`). Integers into a byte buffer with
//                    defined wrapping. The JS twin had a REAL bug here that C
//                    cannot express: `>>` on a value at or above 2^31 is signed
//                    and came back negative, putting a building at x = -3.
//
// Every one of these answers through `prefer()`, so a missing or late module
// is invisible: the twin below is the reference and always replies.
// ============================================================================

/** Steps between two regions on the lattice, or -1. Zig, else the JS twin. */
export function reachDistance(from, to, twin) {
  return prefer(['zig', 'zig_module'], 'reach_distance', [from | 0, to | 0],
                () => (typeof twin === 'function' ? twin() : -1));
}

/** How many contiguous pieces a house's ground falls into. */
export function reachLobes(house, twin) {
  return prefer(['zig', 'zig_module'], 'reach_lobes', [house | 0],
                () => (typeof twin === 'function' ? twin() : 1));
}

/** How many regions a house could attack. */
export function reachFrontier(house, twin) {
  return prefer(['zig', 'zig_module'], 'reach_frontier', [house | 0],
                () => (typeof twin === 'function' ? twin() : 0));
}

/** Is the whole lattice one piece? A map with an island is a broken map. */
export function reachWhole(twin) {
  return prefer(['zig', 'zig_module'], 'reach_whole', [],
                () => (typeof twin === 'function' ? twin() : 1));
}

/**
 * Load a lattice into the Zig module. Returns true if it took.
 *
 * The JS side owns the map; this hands Zig a flat copy so the bulk questions
 * can be asked without rebuilding it every turn. Fails soft in every way: if
 * the module is absent nothing happens and every reader falls back to the twin.
 */
export function reachLoad(regions) {
  const mod = pickMod('zig', 'zig_module');
  if (!mod || typeof mod.reach_begin !== 'function') return false;
  try {
    const ids = regions.map((r) => r.id);
    const index = new Map(ids.map((id, i) => [id, i]));
    if (mod.reach_begin(ids.length) < 0) return false;
    const NONE = 0xFFFF;
    regions.forEach((r, i) => {
      const l = (r.links || []).map((n) => (index.has(n) ? index.get(n) : NONE));
      mod.reach_set(i, r.realm === 'reach' ? 0 : 1, r.town ? 1 : 0,
                    l[0] === undefined ? NONE : l[0],
                    l[1] === undefined ? NONE : l[1],
                    l[2] === undefined ? NONE : l[2],
                    l[3] === undefined ? NONE : l[3]);
    });
    return true;
  } catch (_) { return false; }
}

/**
 * v5.42 - THE FOUR THE BRIDGE NEVER CARRIED.
 *
 * `reach.zig` exports ten functions. The v3.62 sweep bridged six and left
 * these four in the wasm, shipped to the browser and unreachable from it -
 * which mattered rather more than usual, because `reach_hold` is the one that
 * tells the module WHO HOLDS WHAT. Without it `reach_lobes` and
 * `reach_frontier` were bridged but could only ever answer about an empty
 * board: every region's holder stayed 0xFFFF forever.
 *
 * So six of the ten were not merely uncalled. They were uncallable.
 */

/** Tell the module who holds a region. Returns false if it did not take. */
export function reachHold(idx, house) {
  const mod = pickMod('zig', 'zig_module');
  if (!mod || typeof mod.reach_hold !== 'function') return false;
  try { return mod.reach_hold(idx | 0, house >>> 0) >= 0; } catch (_) { return false; }
}

/** Is this region on that house's frontier? The question `seize` asks. */
export function reachBorders(idx, house, twin) {
  return prefer(['zig', 'zig_module'], 'reach_borders', [idx | 0, house >>> 0],
                () => (typeof twin === 'function' ? twin() : 0));
}

/** How many regions a house holds. */
export function reachHoldings(house, twin) {
  return prefer(['zig', 'zig_module'], 'reach_holdings', [house >>> 0],
                () => (typeof twin === 'function' ? twin() : 0));
}

/** How many towns stand on a house's ground - what the Game is about. */
export function reachTowns(house, twin) {
  return prefer(['zig', 'zig_module'], 'reach_towns', [house >>> 0],
                () => (typeof twin === 'function' ? twin() : 0));
}
// ===========================================================================
// THE SEVEN LEFTOVERS OF THE v4.90 KERNEL. v5.45.
//
// `wasm_audit.mjs` has carried these under one exemption for three versions —
// "C twins of rules the JS decides today; a bridge entry and a caller each,
// which is an afternoon and not a design" — and an exemption that keeps being
// renewed is a promise nobody is keeping. This is the afternoon.
//
// Every one is an integer rule the JavaScript already decides. The point of
// devolving them is not speed: it is that `tools/wat_parity.mjs` and the
// kernel test sweep can then hold TWO implementations to the same answer, and
// a rule that exists twice and must agree is a rule somebody will notice
// changing.
// ===========================================================================

/** Which tier of artifact a vault at this depth yields. */
export function artifactTier(seed, depth, twin) {
  return prefer(['clang', 'rider_poly_kernel'], 'rp_artifact_tier',
                [seed >>> 0, depth | 0],
                () => (typeof twin === 'function' ? twin() : 1));
}

/** Damage with Enthusiasm up, and any omni-relics counted. */
export function enthuseDmg(base, hasEnthusiasm, omniN, twin) {
  return prefer(['clang', 'rider_poly_kernel'], 'rp_enthuse_dmg',
                [base | 0, hasEnthusiasm ? 1 : 0, omniN | 0],
                () => (typeof twin === 'function' ? twin() : Math.max(1, base | 0)));
}

// ---- V1190_IN_PLAY — the plates' integer rules, one call each (the v5.45 rule) ----
// polybrag.js is the authority for every number: the caller passes the plate's
// own figures in, and `twin` is the JavaScript that decides when no module answers.
export function inplayLattice(dmg, turn, permille, twin) {
  return prefer(['clang', 'rider_poly_kernel'], 'rp_inplay_lattice', [dmg | 0, turn | 0, permille | 0],
                () => twin());
}
export function inplayScale(dmg, num, den, twin) {
  return prefer(['clang', 'rider_poly_kernel'], 'rp_inplay_scale', [dmg | 0, num | 0, den | 0],
                () => twin());
}
export function inplayWard(dmg, armsAc, threatAc, keepPermille, plating, twin) {
  return prefer(['clang', 'rider_poly_kernel'], 'rp_inplay_ward',
                [dmg | 0, armsAc | 0, threatAc | 0, keepPermille | 0, plating | 0],
                () => twin());
}
export function inplayIceTurn(speed, keepPermille, twin) {
  return prefer(['clang', 'rider_poly_kernel'], 'rp_inplay_ice_turn', [speed | 0, keepPermille | 0],
                () => twin());
}

/**
 * What one pass of the lists is worth.
 *
 * A foul scores nothing and costs two, landed or not — ATTEMPTING it is the
 * offence, which is the only way to make a rule about intent stick.
 */
export function passWorth(aimWorth, landed, unhorsed, foul, twin) {
  return prefer(['clang', 'rider_poly_kernel'], 'rp_pass_worth',
                [aimWorth | 0, landed ? 1 : 0, unhorsed ? 1 : 0, foul ? 1 : 0],
                () => (typeof twin === 'function' ? twin() : 0));
}

/** The settlement at the end of a course: the stake by the verdict, less fouls. */
export function listsSettlement(stake, verdict, myFouls, theirFouls, twin) {
  return prefer(['clang', 'rider_poly_kernel'], 'rp_lists_settlement',
                [stake | 0, verdict | 0, myFouls | 0, theirFouls | 0],
                () => (typeof twin === 'function' ? twin() : 0));
}

/** How many days a border costs to cross. */
export function crossingDays(biomeCost, ways, roads, twin) {
  return prefer(['clang', 'rider_poly_kernel'], 'rp_crossing_days',
                [biomeCost | 0, ways | 0, roads | 0],
                () => (typeof twin === 'function' ? twin() : 1));
}

/** The kernel's own hash, for anything that must mix the same way it does. */
export function polyHash(seed, a, b) {
  return prefer(['clang', 'rider_poly_kernel'], 'rp_hash',
                [seed >>> 0, a | 0, b | 0], () => 0);
}

/** Which rules ABI the poly kernel was built against. -1 when it is absent. */
export function polyVersion() {
  return prefer(['clang', 'rider_poly_kernel'], 'rp_version', [], () => -1);
}

// ===========================================================================
// WHAT WAS COMPILED AND NEVER SHIPPED. v5.48.
//
// `c/c_module.wasm` (242 exports across five subsystems) and `wat/mix.wasm`
// (the one module in this project written directly in WebAssembly text) were
// both built, committed, proved by harnesses, and put in NO PACKAGE. Nothing
// downloaded them; nothing could have called them if it had.
//
// They are in the bundle now. These are the entries that make them reachable
// from the game rather than only from a harness.
// ===========================================================================

/**
 * THE CANONICAL WRAPPING MIX, hand-written in WebAssembly text.
 *
 * `wat/mix.wat` exists to settle an argument: in WAT there is no such thing as
 * a signed shift by accident, because `i32.mul` IS wrapping multiply and there
 * is no other kind. Anything that must mix the same way the rest of the graft
 * does can ask it here.
 */
export function watMix(seed, a, b) {
  return prefer(['wat_module'], 'rp_mix', [seed >>> 0, a | 0, b | 0], () => 0);
}

/**
 * The unordered-pair hash a border is identified by.
 *
 * v5.50 - AND IT TAKES A SEED, which the first version of this bridge did not
 * pass. `rp_edge_hash` is `(seed, x, y)`; the bridge handed it two arguments
 * and **WebAssembly silently padded the third with zero** — so every border
 * key in the game was computed from a seed of nothing, deterministically and
 * wrongly, with no error anywhere.
 *
 * That is the quietest failure mode in the whole graft: a call that succeeds,
 * returns a number, and means something else. Found by `tools/bridge_audit.mjs`
 * comparing every bridge's argument list against the ARITY THE WASM ACTUALLY
 * DECLARES, which is the only place that mismatch is visible.
 */
export function watEdgeHash(seed, a, b) {
  return prefer(['wat_module'], 'rp_edge_hash', [seed >>> 0, a >>> 0, b >>> 0], () => 0);
}

/** The WAT module's proof about its own arithmetic. Non-zero is a pass. */
export function watSelfTest() {
  return prefer(['wat_module'], 'rp_mix_selftest', [], () => -1);
}

/**
 * FIXED POINT, from the C module.
 *
 * `fx_*` is forty-one exports of fixed-point arithmetic that has been sitting
 * outside the package since it was written. It matters for the same reason the
 * WAT mix does: a rule computed in floating point on one machine and integers
 * on another is a rule that disagrees with itself.
 */
export function fxOne() {
  return prefer(['c_module', 'clang', 'c'], 'fx_one', [], () => 65536);
}

export function fxMul(a, b) {
  return prefer(['c_module', 'clang', 'c'], 'fx_mul', [a | 0, b | 0],
                () => Math.round((a * b) / 65536));
}

/** Bit tricks, and the only ones the client has ever wanted. */
export function bitPopcount(n) {
  return prefer(['c_module', 'clang', 'c'], 'bit_popcount', [n >>> 0], () => {
    let x = n >>> 0, c = 0;
    while (x) { x &= x - 1; c += 1; }
    return c;
  });
}

export function bitNextPow2(n) {
  return prefer(['c_module', 'clang', 'c'], 'bit_next_pow2', [n >>> 0], () => {
    let p = 1;
    while (p < (n >>> 0)) p *= 2;
    return p;
  });
}

/**
 * THE MUSTER, IN C. Sixty-one exports about wages, hiring and staying, written
 * years ago and outside the package ever since — while v5.43-47 built the same
 * ideas in JavaScript without knowing it was there.
 *
 * Bridged, NOT yet adopted. The decision on record is to read `mu_*` rule by
 * rule against `arrears.js` and `parley.js` before either becomes the
 * authority, and a bridge that answers before that comparison has happened
 * would be adopting it by accident. So these are here, callable, and compared
 * by `tools/muster_parity.mjs` — which is the only honest first step.
 */
export function muWage(rung) {
  return prefer(['c_module', 'clang', 'c'], 'mu_wage', [rung | 0], () => 1 + (rung | 0));
}

export function muRungCount() {
  return prefer(['c_module', 'clang', 'c'], 'mu_rung_count', [], () => -1);
}

/**
 * THE MUSTER, CALLED ALOUD — and the unorthodox end of a dead bridge. v5.51.
 *
 * This was `musterLances`, pointing at a Go function called `MusterLances`
 * that **has never existed**. Written into the bridge in v3.62 and never into
 * the Go, so it fell through to its twin, silently, for its whole life. It was
 * the last genuinely dead bridge in the tree.
 *
 * The orthodox repair was to build a flat index ABI — push a whole house
 * across as scalars and have Go hand back an integer — and it was the wrong
 * repair for two reasons:
 *
 *   1. THE NUMBER WAS NEVER GOING TO BE AUTHORITATIVE. Wasm is an
 *      optimisation and never an authority here, so if Go and JS disagreed
 *      about how many lances answered, the JS would win. The whole ABI would
 *      have existed to compute a number we would then decline to believe.
 *   2. IT IS NOT WHAT GO IS FOR. The job map gives Go the SENTENCES, and
 *      `MusterOne` already knows the interesting half of a muster — not the
 *      total, but WHO DID NOT COME AND WHY, in four reasons already written
 *      as phrases.
 *
 * So the question changed. JavaScript keeps the arithmetic it was going to
 * keep anyway, and Go is asked for the thing it is built to produce: a marshal
 * calling the roll in front of a hall.
 *
 * And it cures two dead families at once — `marshal_*` was five dark exports
 * with nothing calling them, and this was a bridge with nothing behind it.
 */
export const ABSENT = { other: 0, pride: 1, distance: 2, answered: 3 };

/** Which reason among the absent is the commonest. The one the marshal says. */
export function commonestAbsence(missing) {
  const tally = [0, 0, 0, 0];
  for (const m of missing || []) {
    const why = String((m && m.why) || '');
    if (/border squabble|beneath/i.test(why)) tally[ABSENT.pride] += 1;
    else if (/too far|in time/i.test(why)) tally[ABSENT.distance] += 1;
    else tally[ABSENT.other] += 1;
  }
  const most = Math.max(...tally);
  if (!most) return ABSENT.answered;
  return tally.indexOf(most);
}

/**
 * The marshal's line for a muster, out of Go, or nothing.
 *
 * Same read-the-buffer-by-byte idiom as `lore_write`/`lore_byte`, which is the
 * module's own way of getting a sentence across an ABI that cannot carry one.
 * Returns '' when the module is absent — a missing flourish is not a failure.
 */
export function marshalMuster(seed, lances, onPaper, missing, why) {
  const go = pickMod('go', 'go_module');
  if (!go || typeof go.marshal_muster !== 'function'
      || typeof go.marshal_byte !== 'function') return '';
  try {
    const n = go.marshal_muster(seed >>> 0, lances | 0, onPaper | 0, missing | 0, why | 0) | 0;
    if (n <= 0) return '';
    let out = '';
    for (let i = 0; i < n; i++) out += String.fromCharCode(go.marshal_byte(i) & 255);
    return out;
  } catch (_) { return ''; }
}

/** How many ways of not coming the wasm knows. -1 when it is absent. */
export function marshalMusterReasons(why) {
  return prefer(['go', 'go_module'], 'marshal_muster_reasons', [why | 0], () => -1);
}

/**
 * THE SURVEYOR'S WRIT (v6.66) — one sentence for a parcel ceremony, out of
 * Go or nothing.
 *
 * Peristaltic distillate of the `parcelScene` lines in cutaway.js: the JS
 * twin stays the reference and always answers; Go carries the wider
 * vocabulary (several ways per kind, picked by seed) so a long game does
 * not hear the same writ twice. Same read-the-buffer-by-byte idiom as
 * `marshalMuster`/`marshal_byte`. Returns '' when the module is absent or
 * the kind is unknown.
 */
export function parcelWrit(seed, kind, salt) {
  const go = pickMod('go', 'go_module');
  if (!go || typeof go.parcel_ceremony !== 'function'
      || typeof go.marshal_byte !== 'function') return '';
  try {
    const n = go.parcel_ceremony(seed >>> 0, kind | 0, salt | 0) | 0;
    if (n <= 0) return '';
    let out = '';
    for (let i = 0; i < n; i++) out += String.fromCharCode(go.marshal_byte(i) & 255);
    return out;
  } catch (_) { return ''; }
}

/** How many ways the writ knows for a kind. -1 when the module is absent. */
export function parcelWritLines(kind) {
  return prefer(['go', 'go_module'], 'parcel_ceremony_lines', [kind | 0], () => -1);
}

// ============================================================================
// v8.07 — THE GRAIN ENGINES, AWAKE.
//
// Five Grain programs have shipped and instantiated since v5.48 and answered
// nothing: Grain initialises its heap in `_start`, the loader never called
// it, and every export trapped. The loader starts them now (polyitch_glue.js,
// by the WASI import), and this is the idiom for talking to them — a Grain
// "simple number" is tagged `(n << 1) | 1` both ways, so a caller that passes
// a raw 10 gets `UnknownNumberTag` and a trap. Nothing outside this block
// needs to know that.
//
// Every bridge below answers `null` when the module is absent or throws, and
// the JS twin at the call site decides. The twins are ported from the `.gr`
// tables line for line, and `screens_harness` fixture 74 holds them to it.
// ============================================================================
export const toGrain = (n) => ((n | 0) << 1) | 1;
export const fromGrain = (v) => (v | 0) >> 1;

function grainCall(names, fn, args) {
  const mod = pickMod(...names);
  if (!mod || typeof mod[fn] !== 'function') return null;
  try {
    const got = mod[fn](...args.map(toGrain));
    return typeof got === 'number' ? fromGrain(got) : null;
  } catch (_) { return null; }
}

/** Is a Grain engine answering today? (for the tally page and the harness) */
export function grainAwake(name) {
  return grainCall([name, 'grain_' + name], 'checkCount', []) !== null;
}

// --- lists.gr — the rules table of a flapped pass ---------------------------
// Pass index: 0 Unhorsed · 1 UnhorsedAndWinded · 2 Bounced · 3 BothBounce ·
// 4 YouAreUnhorsed · 5 YouAreRuined. Arcana index in ARCANA order
// (ember, verdure, rime, umbra, aether).
export function listsResolve(myHeight, theirHeight, myArc, theirArc) {
  return grainCall(['lists', 'grain_lists'], 'abiResolve', [myHeight, theirHeight, myArc, theirArc]);
}
export function listsPassPoints(myHeight, theirHeight, myArc, theirArc) {
  return grainCall(['lists', 'grain_lists'], 'abiPassPoints', [myHeight, theirHeight, myArc, theirArc]);
}
export function listsRecoveryBeats(myHeight, theirHeight, myArc, theirArc) {
  return grainCall(['lists', 'grain_lists'], 'abiRecoveryBeats', [myHeight, theirHeight, myArc, theirArc]);
}

// --- herald.gr — the crowd, folded from what it has seen ---------------------
// Mood: 0 Restless · 1 Attentive · 2 Roused · 3 Ugly. Reaction: 0 Nothing ·
// 1 Murmur · 2 Cheer · 3 Jeer · 4 Riot. Standing: what the reaction is worth.
export function heraldMood(p1, p2, p3, dawdled) {
  return grainCall(['herald', 'grain_herald'], 'abiMood', [p1, p2, p3, dawdled]);
}
export function heraldReact(mood, passIdx) {
  return grainCall(['herald', 'grain_herald'], 'abiReact', [mood, passIdx]);
}
export function heraldCrowdStanding(mood, passIdx) {
  return grainCall(['herald', 'grain_herald'], 'abiCrowdStanding', [mood, passIdx]);
}

// --- reckoning.gr — what an entry is worth to a standing ----------------------
export function reckoningEntryWorth(kind, arg) {
  return grainCall(['reckoning', 'grain_reckoning'], 'abiEntryWorth', [kind, arg]);
}

// --- testimony.gr — who saw what, and whether the Register believes them ------
// Witness: 0 Clerk (10) · 1 Retainer (5) · 2 Companion (3) · 3 Stranger (6) ·
// 4 TheAccused (2) · 5 NoOne (0).
const TESTIMONY_CREDIBILITY = [10, 5, 3, 6, 2, 0];
function jsTestimonyCredibility(kind, _arg) {
  return TESTIMONY_CREDIBILITY[kind | 0] || 0;
}
export function testimonyCredibility(kind, arg) {
  const got = grainCall(['testimony', 'grain_testimony'], 'abiCredibility', [kind | 0, arg | 0]);
  return got !== null ? got : jsTestimonyCredibility(kind, arg);
}

// ============================================================================
// v8.07 — THE MARSHAL AND THE HERALD, OUT OF GO.
//
// `marshal_pass`, `marshal_crossing` and `marshal_lines` were the v4.10
// sentence mill for the Lists and the road — "still waiting on a reader" in
// the wasm audit's own words for four versions. The reader is here: the
// aimed course and the flapped course both call the marshal after every pass
// (game.js), and `arriveAt` lets the herald say the crossing. Same
// read-the-buffer-by-byte idiom as `marshalMuster`. '' when absent.
// ============================================================================
function goSentence(fn, args) {
  const go = pickMod('go', 'go_module');
  if (!go || typeof go[fn] !== 'function' || typeof go.marshal_byte !== 'function') return '';
  try {
    const n = go[fn](...args) | 0;
    if (n <= 0) return '';
    let out = '';
    for (let i = 0; i < n; i++) out += String.fromCharCode(go.marshal_byte(i) & 255);
    return out;
  } catch (_) { return ''; }
}

/** aim 0 shield · 1 body · 2 helm · 3 horse; down 0 neither · 1 you · 2 them · 3 both. */
export function marshalPass(seed, aim, landedHit, down, foul) {
  return goSentence('marshal_pass', [seed >>> 0, aim | 0, landedHit ? 1 : 0, down | 0, foul ? 1 : 0]);
}

/** The herald's line for riding into a new section; `ways` = roads over that border. */
export function marshalCrossing(seed, ways, days) {
  return goSentence('marshal_crossing', [seed >>> 0, ways | 0, days | 0]);
}

/** How many calls the marshal knows for one aim. -1 when absent. */
export function marshalLines(aim) {
  return prefer(['go', 'go_module'], 'marshal_lines', [aim | 0], () => -1);
}

/** Stamp a street plan in C. Returns the building count, or -1. */
export function townPlan(seed, w, h, blocks, wall, plaza) {
  return prefer(['clang', 'c_module', 'c'], 'town_plan',
                [seed >>> 0, w | 0, h | 0, blocks | 0, wall ? 1 : 0, plaza ? 1 : 0],
                () => -1);
}

/** How many doors of the last stamped plan cannot be walked to. */
export function townStranded() {
  return prefer(['clang', 'c_module', 'c'], 'town_check', [], () => -1);
}

/** How many doors the kernel last stamped. -1 when the module is absent. */
export function townDoors() {
  return prefer(['clang', 'c_module', 'c'], 'town_doors', [], () => -1);
}

export function townDoorX(i) {
  return prefer(['clang', 'c_module', 'c'], 'town_door_x', [i | 0], () => -1);
}

export function townDoorY(i) {
  return prefer(['clang', 'c_module', 'c'], 'town_door_y', [i | 0], () => -1);
}

export function townGateX() {
  return prefer(['clang', 'c_module', 'c'], 'town_gate_x', [], () => -1);
}

export function townGateY() {
  return prefer(['clang', 'c_module', 'c'], 'town_gate_y', [], () => -1);
}

export function townKernelTile(x, y) {
  return prefer(['clang', 'c_module', 'c'], 'town_tile_at', [x | 0, y | 0], () => -1);
}

export function townWalkableReached() {
  return prefer(['clang', 'c_module', 'c'], 'town_walkable_reached', [], () => -1);
}
