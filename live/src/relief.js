// ============================================================================
// RELIEF — the column that rides to you, and the one that rides at you. v9.20.
//
// Douglas, 2026-10-13: "when we have distributed like major holdings of towns
// and we are known to have gone to a super difficult plane of existence that
// might kill us, let there be reinforcements. also if our loyalty is shaky
// people will kill our reinforcements before they arrive ... we want that cool
// thing like 'your reinforcements will arrive in X turns' ... and a cool
// portal BAMFin when our reinforcements get in ... and the same when the bad
// guys do it to US ... maybe we get intel the bad guys are sending reinf too
// (sometimes)."
//
// THE FICTION. A house that holds ground keeps men on it. When word reaches
// those garrisons that their lord has ridden onto a plane that outclasses the
// company, a captain takes the readiest of them and rides — and arrives the
// way everything crosses between planes in this world, through a breach. Ours
// is the DAWNBREACH: a seam of morning light that splits the air, a ring of
// runes on the ground, riders dropping through. Theirs is the DUSKBREACH: the
// same tear, inside out, violet-black, pulling the light in.
//
// THE CATCH, which is the point. The road between a garrison and a plane runs
// through other people's country, and a house whose sworn men are dubious, who
// owes wages, who did no prep work, is a house whose relief can be sold. A
// column can be MAULED on the road (some arrive) or LOST (none do), and the
// news comes halfway: you learn it was coming, and then that it is not.
//
// Pure: nothing here touches the game. game.js asks, and applies the plan.
// v10.79 — the old deferral list is wired. Fog is scoutReport and a feint.
// Militia is considerRelief. Recall is the MARCHES row. A rival column is
// boardRelief. A March column is considerMarchRelief, ticked from endMarchDay.
// ============================================================================

export const RELIEF = {
  OUTCLASSED: 4,      // peril at which the holdings hear of it
  SHARE: 0.4,         // of the garrison pool a captain takes
  MIN_SIZE: 2,
  MAX_SIZE: 8,
  KEEP_PER_HOLDING: 1, // nobody strips a parcel to the last man
  COOLDOWN: 80,       // turns between reliefs
  FOE_PERIL: 3,       // peril at which the plane's masters may send theirs
  FOE_CHANCE: 0.24,   // per check, once eligible (V1148_BREACHES: was 0.18)
  FOE_CHECK: 10,      // turns between checks on one plane (V1148_BREACHES: was 12)
  FOE_HOST_CAP: 12,   // V1148_BREACHES — the most of the host that buys a breach's peril down
  THOROUGHFARE_BOOST: 1.5,   // V1148_BREACHES — a delve between the planes breaches more
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * HOW BADLY THE PLANE OUTCLASSES THE COMPANY. Depth counts double (each plane
 * is meaningfully harder), the difficulty setting counts once, and the rider's
 * level and the size of the host buy some of it back.
 */
export function perilOf({ depth = 0, diffIdx = 2, level = 1, host = 0 } = {}) {
  return (depth | 0) * 2 + ((diffIdx | 0) - 2) - Math.floor((level | 0) / 3) - Math.floor((host | 0) / 6);
}

export function outclassed(ctx) { return perilOf(ctx) >= RELIEF.OUTCLASSED; }

/**
 * V1148_BREACHES — the peril the plane's masters read before they send a
 * breach: perilOf with the host capped (a grown muster of thirty is not
 * standing round the rider; measured, it had shut breaches out of every
 * plane above depth 5). A thoroughfare delve is always eligible.
 */
export function foePerilOf(ctx = {}, thoroughfare = false) {
  const p = perilOf({ ...ctx, host: Math.min(RELIEF.FOE_HOST_CAP, ctx.host | 0) });
  return thoroughfare ? Math.max(RELIEF.FOE_PERIL, p) : p;
}

/**
 * WHO CAN BE SPARED. Every holding's garrison, less one man each; and a held
 * town that keeps a garrison lends two. The richest garrison is where the
 * captain rides from.
 */
export function poolOf(holdings = [], clients = []) {
  let men = 0;
  let from = null, fromMen = -1;
  for (const h of holdings || []) {
    if (!h) continue;
    const spare = Math.max(0, (h.garrisonStrength | 0) - RELIEF.KEEP_PER_HOLDING);
    men += spare;
    if (spare > fromMen) {
      fromMen = spare;
      from = { kind: 'holding', ref: h, name: `parcel ${h.designation || '?'}${h.planeName ? ` of ${h.planeName}` : ''}` };
    }
  }
  for (const c of clients || []) {
    if (!c) continue;
    const spare = (c.garrisonStrength | 0) ? Math.max(0, (c.garrisonStrength | 0) - 1) : (c.garrison ? 2 : 0);
    men += spare;
    if (spare > fromMen) { fromMen = spare; from = { kind: 'town', ref: c, name: c.name || 'a held town' }; }
  }
  return { men, from };
}

/**
 * HOW SOUND THE ROAD IS, 0..1. Prep work (a governor posted, a garrison
 * standing) and standing make it sounder; dubious sworn men, unpaid wages and
 * sworn vassals with grudges make it a road where a column can be sold.
 */
export function loyaltyOf({ standing = 0, dubious = 0, arrears = 0, prepped = false, vassals = [] } = {}) {
  let v = 0.62 + clamp(standing | 0, -10, 20) * 0.01;
  if (prepped) v += 0.12;
  v -= Math.min(5, dubious | 0) * 0.06;
  v -= Math.min(5, arrears | 0) * 0.07;
  for (const x of vassals || []) {
    if (!x) continue;
    const loyal = (x.loyalty | 0) - (x.grudge | 0) * 3;
    if (loyal <= 0) v -= 0.08; else if (loyal >= 8) v += 0.02;
  }
  return clamp(v, 0.05, 0.97);
}

/**
 * THE PLAN, decided when the captain rides — the simulation decides, the
 * news reports. `roll` is a 0..1 source (the game's seeded RNG).
 *   fate 'arrives' — all of them; 'mauled' — some; 'lost' — none.
 *   newsAt — turns after dispatch when a mauling or a loss is heard of.
 */
export function planRelief({ pool = 0, depth = 0, loyalty = 0.6, roll = Math.random } = {}) {
  if ((pool | 0) < RELIEF.MIN_SIZE) return null;
  const size = clamp(Math.floor(pool * RELIEF.SHARE), RELIEF.MIN_SIZE, RELIEF.MAX_SIZE);
  const eta = clamp(4 + (depth | 0), 5, 12);
  const risk = clamp((1 - loyalty) * 0.85, 0, 0.9);
  const u = roll();
  let fate = 'arrives', survivors = size;
  if (u < risk * 0.35) { fate = 'lost'; survivors = 0; }
  else if (u < risk) {
    fate = 'mauled';
    survivors = clamp(Math.ceil(size * (0.3 + roll() * 0.4)), 1, size - 1);
  }
  return { size, eta, fate, survivors, newsAt: fate === 'arrives' ? null : Math.max(1, Math.floor(eta / 2)) };
}

/**
 * THEIRS. On a plane that outclasses the company its masters may send more;
 * scouts may say so. `intel` rises with the outriders and lamplighters in the
 * company (0..3) — a warned rider sees the countdown, an unwarned one sees
 * the Duskbreach open.
 */
export function planFoeRelief({ peril = 0, depth = 0, intel = 0, roll = Math.random, boost = 1 } = {}) {
  if ((peril | 0) < RELIEF.FOE_PERIL) return null;
  if (roll() >= (RELIEF.FOE_CHANCE + Math.min(0.12, ((peril | 0) - RELIEF.FOE_PERIL) * 0.03)) * boost) return null;   // V1148_BREACHES — boost
  const size = clamp(2 + Math.floor(roll() * 2) + Math.floor((depth | 0) / 4), 2, 5);
  const eta = 4 + Math.floor(roll() * 4);
  const warned = roll() < 0.3 + clamp(intel | 0, 0, 3) * 0.15;
  if (!warned) return { size, eta, warned };
  const rep = scoutReport({ size, eta }, intel, roll);   // v10.30 — the report, not the truth
  return { size, eta, warned, saidSize: rep.saidSize, saidEta: rep.saidEta, feint: rep.feint };
}

/**
 * v10.30 — THE OUTRIDERS' REPORT, as good as the company's intel (0..3).
 * Returns { saidSize, saidEta, feint }: at intel 3 the report is the truth;
 * each step below widens the error on the count and the countdown, and from
 * intel 1 down a report can be a feint (nothing comes). Pure.
 */
export function scoutReport(plan, intel, roll = Math.random) {
  const err = 3 - clamp(intel | 0, 0, 3);
  const size = plan ? plan.size | 0 : 0, eta = plan ? plan.eta | 0 : 0;
  const saidSize = Math.max(1, size + Math.round((roll() * 2 - 1) * err));
  const saidEta = Math.max(1, eta + Math.round((roll() * 2 - 1) * Math.max(0, err - 1)));
  const feint = err >= 2 && roll() < 0.08 * (err - 1);
  return { saidSize, saidEta, feint };
}


/** The HUD line for a relief in flight. */
export function reliefLine(r) {
  if (!r) return '';
  const n = r.told && r.fate !== 'arrives' ? r.survivors : r.size;
  if (r.told && r.fate === 'lost') return '';
  return `RELIEF FROM ${String(r.from || 'your ground').toUpperCase()} · ${n} RIDER${n === 1 ? '' : 'S'} · ${Math.max(0, r.left | 0)} TURN${(r.left | 0) === 1 ? '' : 'S'}`;
}

export function foeLine(f) {
  if (!f || !f.warned) return '';
  // v10.30 — the outriders' word: their count, and their countdown (true elapsed, skewed start)
  const skew = f.saidEta != null && f.eta != null ? (f.saidEta | 0) - (f.eta | 0) : 0;
  return `ENEMY BREACH IN ${Math.max(0, (f.left | 0) + skew)} · ABOUT ${f.saidSize != null ? f.saidSize : f.size}`;
}

/**
 * v10.76 — CLIENT TOWN MILITIA RELIEF. When peril threatens, a held client
 * town with garrison or high population mobilizes local militia.
 */
export function militiaRelief(client, peril = 3) {
  if (!client) return null;
  const pop = client.population | 0;
  const hasGarrison = !!(client.garrisonStrength || client.garrison);
  if (!hasGarrison && pop < 2) return null;
  const size = clamp(Math.floor(pop / 3) + (hasGarrison ? 2 : 1), 2, 6);
  return {
    source: 'client_militia',
    from: client.name || 'a client town',
    size,
    militia: true,
    morale: hasGarrison ? 8 : 6,
    bonusPeril: Math.min(peril, 4),
  };
}

/**
 * v10.76 — MARCH RELIEF. When a column is pressed or outclassed on the
 * overworld March, nearest holding or client town dispatches a relief column.
 */
export function planMarchRelief(holdings = [], clients = [], { marchDay = 1, peril = 2 } = {}) {
  const pool = poolOf(holdings, clients);
  if (pool.men < RELIEF.MIN_SIZE) return null;
  const size = clamp(Math.floor(pool.men * RELIEF.SHARE), RELIEF.MIN_SIZE, RELIEF.MAX_SIZE);
  const etaDays = clamp(Math.ceil(5 - Math.min(3, peril)), 1, 4);
  return {
    size,
    etaDays,
    from: pool.from ? pool.from.name : 'the nearest holding',
    arrived: false,
  };
}

/**
 * v10.40 — A RECALL ORDER. Turn back an en-route relief column.
 * Returns { ok, recalled, returnedMen, line }.
 */
export function recallRelief(r) {
  if (!r || r.recalled || !(r.left > 0)) return { ok: false, line: 'No column on the road to recall.' };
  r.recalled = true;
  const returnedMen = Math.max(1, Math.round((r.size | 0) * 0.8));
  return {
    ok: true,
    recalled: true,
    returnedMen,
    line: `Recall dispatched: gallopers turn back the column. About ${returnedMen} of the ${r.size} return to their post.`,
  };
}

/**
 * v10.79 — a rival house sends riders by the player's own planRelief.
 * A weak house sends nobody. The record is what the MARCHES plate shows.
 */
export function boardRelief(name, power, against, roll, depth = 3) {
  if ((power | 0) < 12) return null;
  const plan = planRelief({
    pool: Math.max(0, Math.floor((power | 0) / 4)),
    depth: depth | 0,
    loyalty: 0.6,
    roll: roll || Math.random,
  });
  if (!plan) return null;
  return {
    from: name || 'a house', against: against || 'a neighbour',
    size: plan.size, survivors: plan.survivors, fate: plan.fate,
    eta: plan.eta, left: plan.eta, told: false, board: true,
  };
}

export function selfCheck() {
  const problems = [];
  // v10.30 — fog of war: perfect intel reports the truth; poor intel errs, and is sometimes fed a feint
  {
    let s = 7;
    const rng = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    let exactAt3 = true, wrongAt0 = 0, feints0 = 0, feints3 = 0;
    for (let i = 0; i < 300; i++) {
      const a = scoutReport({ size: 4, eta: 6 }, 3, rng);
      if (a.saidSize !== 4 || a.saidEta !== 6) exactAt3 = false;
      if (a.feint) feints3++;
      const b = scoutReport({ size: 4, eta: 6 }, 0, rng);
      if (b.saidSize !== 4 || b.saidEta !== 6) wrongAt0++;
      if (b.feint) feints0++;
    }
    if (!exactAt3 || feints3) problems.push('a company with full intel was told something untrue');
    if (!wrongAt0 || !feints0) problems.push(`a company with no intel always hears the truth (wrong ${wrongAt0}, feints ${feints0} of 300)`);
  }
  if (perilOf({ depth: 0, diffIdx: 2, level: 1, host: 0 }) >= RELIEF.OUTCLASSED) problems.push('the first plane outclasses a new rider');
  if (!outclassed({ depth: 4, diffIdx: 4, level: 3, host: 6 })) problems.push('a deep, severe plane does not outclass a small company');
  if (perilOf({ depth: 4, level: 12, host: 30 }) >= perilOf({ depth: 4, level: 1, host: 0 })) problems.push('level and host buy nothing back');
  const p = poolOf([{ designation: 'A', planeName: 'the Steppe', garrisonStrength: 6 }, { designation: 'B', garrisonStrength: 1 }], [{ name: 'Oxmere', garrison: true }]);
  if (p.men !== 5 + 0 + 2) problems.push(`the pool miscounts (${p.men})`);
  if (!p.from || !/parcel A/.test(p.from.name)) problems.push('the captain does not ride from the richest garrison');
  const sound = loyaltyOf({ standing: 10, prepped: true });
  const shaky = loyaltyOf({ standing: 0, dubious: 3, arrears: 2 });
  if (!(sound > shaky)) problems.push('prep and standing do not make the road sounder');
  if (shaky < 0.05 || sound > 0.97) problems.push('loyalty is not clamped');
  if (planRelief({ pool: 1 })) problems.push('one man is sent as a relief');
  let lost = 0, mauled = 0, arrives = 0;
  let s = 12345;
  const rng = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 400; i++) {
    const r = planRelief({ pool: 12, depth: 4, loyalty: 0.2, roll: rng });
    if (r.size > RELIEF.MAX_SIZE || r.size < RELIEF.MIN_SIZE) problems.push('size out of bounds');
    if (r.fate === 'lost') { lost++; if (r.survivors !== 0) problems.push('a lost column has survivors'); }
    if (r.fate === 'mauled') { mauled++; if (!(r.survivors >= 1 && r.survivors < r.size)) problems.push('a mauled column is whole or empty'); }
    if (r.fate === 'arrives') arrives++;
  }
  if (!lost || !mauled || !arrives) problems.push(`a shaky road does not show all three fates (${arrives}/${mauled}/${lost})`);
  let safeLoss = 0;
  for (let i = 0; i < 400; i++) if (planRelief({ pool: 12, depth: 4, loyalty: 0.97, roll: rng }).fate !== 'arrives') safeLoss++;
  if (safeLoss > 40) problems.push(`a sound road still loses ${safeLoss}/400`);
  let warned = 0, sent = 0;
  for (let i = 0; i < 2000; i++) {
    const f = planFoeRelief({ peril: 6, depth: 4, intel: 3, roll: rng });
    if (f) { sent++; if (f.warned) warned++; }
  }
  if (!sent) problems.push('a perilous plane never sends a foe relief');
  if (!(warned > 0 && warned < sent)) problems.push('intel is all or nothing');
  if (planFoeRelief({ peril: 1, roll: () => 0 })) problems.push('a gentle plane sends a foe relief');
  if (!/3 TURNS/.test(reliefLine({ from: 'parcel A', size: 4, left: 3 }))) problems.push('the HUD line does not count down');
  if (reliefLine({ from: 'x', size: 4, left: 3, told: true, fate: 'lost' })) problems.push('a lost relief still shows a countdown');
  const rc = recallRelief({ size: 6, left: 3 });
  if (!rc.ok || !rc.recalled || rc.returnedMen !== 5) problems.push('recallRelief');
  if (recallRelief({ size: 6, left: 0 }).ok) problems.push('arrived column recalled');
  const mr = militiaRelief({ name: 'Oxmere', population: 6, garrison: true });
  if (!mr || !mr.militia || mr.size < 2) problems.push('militiaRelief');
  const pmr = planMarchRelief([{ designation: 'A', garrisonStrength: 6 }], [], { peril: 3 });
  if (!pmr || pmr.size < 2 || pmr.etaDays > 4) problems.push('planMarchRelief');
  // v10.79 — a rival house sends riders by the same plan as the player's column
  if (boardRelief('Ox', 4, 'Vane', () => 0.5)) problems.push('a weak house sent a board relief');
  const br = boardRelief('Ox', 40, 'Vane', () => 0.99);
  if (!br || !br.board || br.size < 2 || br.against !== 'Vane' || br.fate !== 'arrives') problems.push('a house under attack sent no riders');
  return problems;
}
