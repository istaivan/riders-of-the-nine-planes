// ============================================================================
// THE WRITS OF PASSAGE — v11.75. Four writs, each four times the last.
//
// Douglas, 2026-10-22: "let's have scrolls of phase door, and teleport, and
// word of recall, but all three of these even at the lowest are very
// expensive to buy and go by a factor of 4 compared to each in how far you can
// teleport away and a scroll (writ) of phase plane is even 4x more than the
// 3rd one in this list"; "stay with the name of Writ rather than scroll".
//
// ── WHAT THIS IS ──────────────────────────────────────────────────────────
// The pack already reads writs (r), and the victuals are the consumables the
// shops stock (victuals.js: a def with effects, stocked by tier and arcana).
// These four are consumables of the form 'writ' with one effect, ['phase',
// id], that game.phaseRider carries out where the rider stands:
//
//   PHASE DOOR    three leagues (or paces) — a step through the near wall
//   TELEPORT      twelve
//   WORD OF RECALL forty-eight, and always HOME: the nearest town of yours on
//                 this March, else the way you came in; on a plane, the
//                 square you arrived on
//   PHASE PLANE   through to the next plane, from wherever you stand
//
// The price goes by FACTOR at every step and the reach with it; the cheapest
// is dear (a war-band's whole baggage is twelve coin and a few). A writ is
// sold only where things hum: the Reliquary and the Grey Market, and not
// every day. Pure: data, and a self-check.
// ============================================================================

export const FACTOR = 4;
export const BASE_COIN = 48;
export const BASE_REACH = 3;
/** The two Teleport variants: about a sixteenth of the Phase Door writ (Douglas), the same as each other. */
export const VARIANT_COIN = Math.max(1, Math.round(BASE_COIN / 16));

export const WRITS_OF_PASSAGE = [
  { id: 'writ_phase_door', phase: 'door', form: 'writ', arcana: null, tier: 3, coin: BASE_COIN,
    name: 'a Writ of Phase Door', glyph: '?', color: '#9fd8ff', reach: BASE_REACH,
    effects: [['phase', 'door']], note: 'A step through the near wall of the world. Three leagues, or paces.' },
  { id: 'writ_teleport', phase: 'teleport', form: 'writ', arcana: null, tier: 3, coin: BASE_COIN * FACTOR,
    name: 'a Writ of Teleport', glyph: '?', color: '#c39bff', reach: BASE_REACH * FACTOR,
    effects: [['phase', 'teleport']], note: 'Twelve leagues, or paces, in a direction the writ chooses.' },
  // the two VARIANTS of Teleport (Douglas: "some whimsy would ensue"): about a sixteenth of the least of the others,
  // the same as each other, and unpredictable as to which March, and so which plane, they take you to
  { id: 'writ_teleport_friendly', phase: 'friendly', form: 'writ', arcana: null, tier: 3, coin: VARIANT_COIN,
    name: 'a Writ of Teleport to Friendly', glyph: '?', color: '#8fd694', reach: Infinity, variant: 'teleport',
    effects: [['phase', 'friendly']], note: 'To a town of yours, on this plane or another. If you are in trouble when you read it, the town is too: you arrive inside the walls as a host comes on, and the Unmaking may be at the lip.' },
  { id: 'writ_teleport_enemy', phase: 'enemy', form: 'writ', arcana: null, tier: 3, coin: VARIANT_COIN,
    name: 'a Writ of Teleport to Enemy', glyph: '?', color: '#ff5566', reach: Infinity, variant: 'teleport',
    effects: [['phase', 'enemy']], note: 'Outside an enemy town, on this plane or another. Kinder than it sounds: your reserves are drawn to you from your garrisons, and ride with you into the next field.' },
  { id: 'writ_recall', phase: 'recall', form: 'writ', arcana: null, tier: 3, coin: BASE_COIN * FACTOR * FACTOR,
    name: 'a Writ of Word of Recall', glyph: '?', color: '#ffd76a', reach: BASE_REACH * FACTOR * FACTOR,
    effects: [['phase', 'recall']], note: 'Home: the nearest town of yours, or the way you came in. Forty-eight leagues of it.' },
  { id: 'writ_phase_plane', phase: 'plane', form: 'writ', arcana: null, tier: 3, coin: BASE_COIN * FACTOR * FACTOR * FACTOR,
    name: 'a Writ of Phase Plane', glyph: '?', color: '#ff8a3c', reach: Infinity,
    effects: [['phase', 'plane']], note: 'Through to the next plane, from wherever you stand. The dearest paper there is.' },
];
export const WRIT_BY_PHASE = Object.fromEntries(WRITS_OF_PASSAGE.map((w) => [w.phase, w]));

/** The chain Douglas priced: each four times the last in coin and reach; the variants stand beside Teleport. */
export const CHAIN = ['door', 'teleport', 'recall', 'plane'];

/** Which writ a shop lays out today: the cheaper the commoner (door 8, teleport 4, each variant 3, recall 2, plane 1), from one roll in 0..1. */
export function pickWrit(roll) {
  const w = { door: 8, teleport: 4, friendly: 3, enemy: 3, recall: 2, plane: 1 };
  const total = WRITS_OF_PASSAGE.reduce((n, x) => n + (w[x.phase] || 1), 0);
  let r = Math.max(0, Math.min(0.999, roll || 0)) * total;
  for (const x of WRITS_OF_PASSAGE) { r -= (w[x.phase] || 1); if (r < 0) return x; }
  return WRITS_OF_PASSAGE[WRITS_OF_PASSAGE.length - 1];
}

/** The chance a shop that deals in them has one out today. */
export const STOCK_CHANCE = 0.6;
export const SELLERS = ['reliquary', 'greymarket'];

export function selfCheck() {
  const p = [];
  for (let i = 1; i < CHAIN.length; i++) {
    const a = WRIT_BY_PHASE[CHAIN[i - 1]], b = WRIT_BY_PHASE[CHAIN[i]];
    if (!a || !b) { p.push(`the chain is missing ${CHAIN[i]}`); continue; }
    if (b.coin !== a.coin * FACTOR) p.push(`${b.id} is not ${FACTOR}x the price of ${a.id}`);
    if (i < 3 && b.reach !== a.reach * FACTOR) p.push(`${b.id} does not reach ${FACTOR}x ${a.id}`);
  }
  if (WRIT_BY_PHASE.plane.coin !== WRIT_BY_PHASE.recall.coin * FACTOR) p.push('phase plane is not 4x word of recall');
  if (WRITS_OF_PASSAGE.some((w) => /scroll/i.test(w.name) || !/^a Writ of /.test(w.name))) p.push('a writ is not named a Writ');
  if (WRIT_BY_PHASE.door.coin < 40) p.push('the cheapest of the chain is cheap');
  const F = WRIT_BY_PHASE.friendly, E = WRIT_BY_PHASE.enemy;
  if (!F || !E || F.coin !== E.coin || F.coin * 16 > WRIT_BY_PHASE.door.coin || F.coin < 1) p.push('the variants are not a sixteenth of the Phase Door writ, the same as each other');
  const counts = { door: 0, teleport: 0, friendly: 0, enemy: 0, recall: 0, plane: 0 };
  for (let i = 0; i < 1500; i++) counts[pickWrit(i / 1500).phase]++;
  if (!(counts.door > counts.teleport && counts.teleport > counts.friendly && counts.friendly === counts.enemy && counts.friendly > counts.recall && counts.recall > counts.plane && counts.plane > 0)) p.push('the shop does not lay out the cheaper writ oftener');
  return p;
}
