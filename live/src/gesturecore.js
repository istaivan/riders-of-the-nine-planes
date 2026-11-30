// ============================================================================
// GESTURECORE - V1212_GESTURE_CORES (Riders 12.12, Claude Opus 5.5). The posed 3D "sprite sheet".
//
// Aura (12.10 post-seal, docs/AURA_GESTURE_CORES.md) left twenty featureless mannequins in live/polyasset/models/
// (`core-<plan>-<pose>.glb`): every creature that moves on the Total War field is one of a handful of BODY PLANS,
// and every plan has two or more posed cores. A creature's own textured model is its IDENTITY sprite. The field
// never animates a model: it draws the identity at rest, and when the creature strikes it cross-fades from the
// identity into the plan's STRIKE core (tinted to the creature, scaled to the creature) and back. Two sprites,
// one lerp. One Human `sword` core serves a hobgoblin, a wraith and a lizardman alike; colour, height and the
// plan's timing decide who it is. A new species costs one identity model and one PLAN row, never an animation.
//
// WHAT THIS FILE IS: the tables (plan per creature, gesture per attack, core per plan+gesture, timing per plan)
// and `pose(u, now, cast, bf)`, which reads ONLY state the field already writes:
//   u.loosedAt        battlefield.rangedTick, when a volley is loosed          -> the volley gesture (throw, dive, surge...)
//   u._lesserAt       beastfx.noteContact, a nest monster's contact beat       -> the melee gesture (lunge, slam...)
//   u.inCombat/clashTimer  battlefield's melee                                 -> the melee gesture, once per plan period
//   u._wallBlowAt     beastsiege.aim, an Edge Beast's blow at the wall (12.12) -> the plan's wall gesture
//   u._beastWallMark  beastsiege.aim; === siege.gate                           -> the Un-Colossus LEANS on the gate (held, 50 %)
//   u.ax/u.az         sampled frame to frame                                   -> the walk (human, slight)
// pose() returns null when the creature is at rest: the painter then draws exactly what 12.11 drew. A field of
// men never reaches this file (monsterstage.cast() is null for men), so a men-only field is byte-identical.
//
// HOW IT DRAWS: monstermodels.paintPose (12.12) draws the layers this file returns through the one offscreen
// renderer and a second sprite cache; a core that has not loaded yet degrades to the identity with the pose's
// own lift/stretch, never to nothing. Never load-bearing: no WebGL -> the 12.06 2D body stands.
// ============================================================================

export const MARK = 'V1212_GESTURE_CORES';

/** The twenty cores Aura generated (manifest ids). Every id this file can return is one of these. */
export const CORE_IDS = [
  'core-human-walk', 'core-human-charge', 'core-human-sword', 'core-human-poleaxe', 'core-human-throw', 'core-human-bow',
  'core-human-brace', 'core-human-fall', 'core-brute-stomp', 'core-brute-slam', 'core-slight-throw', 'core-slight-scurry',
  'core-bestial-lunge', 'core-quad-crouch', 'core-quad-pounce', 'core-serpent-coil', 'core-serpent-strike',
  'core-winged-dive', 'core-blob-surge', 'core-colossus-lean',
];

/**
 * The plans. `walk`: the locomotion core (mirrored on alternate strides), `wind`: an anticipation core passed through
 * on the way to the strike (quad crouch, serpent coil), `strikes`: gesture -> core. 'self' is a plan with no core: the
 * identity sprite itself is posed by lift and stretch (the Oculant's eye, a wisp).
 */
export const PLANS = {
  human:    { walk: 'core-human-walk', run: 'core-human-charge', fall: 'core-human-fall',
              strikes: { sword: 'core-human-sword', poleaxe: 'core-human-poleaxe', throw: 'core-human-throw', bow: 'core-human-bow', brace: 'core-human-brace', charge: 'core-human-charge' } },
  brute:    { strikes: { stomp: 'core-brute-stomp', slam: 'core-brute-slam' } },
  slight:   { walk: 'core-slight-scurry', strikes: { throw: 'core-slight-throw' } },
  bestial:  { strikes: { lunge: 'core-bestial-lunge' } },
  quad:     { wind: 'core-quad-crouch', strikes: { pounce: 'core-quad-pounce', crouch: 'core-quad-crouch' } },
  serpent:  { wind: 'core-serpent-coil', strikes: { strike: 'core-serpent-strike' } },
  winged:   { strikes: { dive: 'core-winged-dive' } },
  blob:     { strikes: { surge: 'core-blob-surge' } },
  colossus: { strikes: { lean: 'core-colossus-lean' } },
  self:     { strikes: {} },
};

/** The rest stature of each plan in men (= scaledoctrine.PLAN_TALL; 'self' has no core). A core is drawn at the
 *  species' height times (core's manifest height / this), so a crouch is lower than a pounce and a poleaxe raised higher. */
export const PLAN_TALL = { human: 1.8, brute: 2.8, slight: 1.15, bestial: 2.0, quad: 1.9, serpent: 3.2, winged: 2.4, blob: 2.0, colossus: 4.5, self: 1 };

/** Which plan a creature is, by its stage id (an Edge id, a nest species) or its bestiary kind. docs/AURA_GESTURE_CORES.md §1. */
export const PLAN_OF = {
  // the Edge Beasts
  oculant: 'self', maulwyrm: 'serpent', hoarlevian: 'serpent', pyrelisk: 'quad', graveregal: 'colossus', uncolossus: 'colossus', outsider: 'colossus',
  // bestiary kinds (monsterstage.KIND_ATTACK keys + kobold)
  hobgoblin: 'human', lizard: 'human', cinder: 'human', rime: 'human', gloam: 'human', wraith: 'human', clerk: 'human',
  goblin: 'slight', kobold: 'slight', boggart: 'slight',
  ogre: 'brute', bugbear: 'brute',
  gnoll: 'bestial', beastman: 'bestial', troglodyte: 'bestial',
  wolf: 'quad', beast: 'quad',
  vine: 'serpent', sky: 'winged', jelly: 'blob', construct: 'colossus', wisp: 'self',
  // nest species whose bestiary kind is not their body ('beastmen' reads as the generic 'beast')
  beastmen: 'bestial', kobolds: 'slight', skyreavers: 'winged',
};

/** The attack's own gesture, by the name monsterstage already gives it. A name the plan has no core for falls to the plan's default. */
export const GESTURE_OF = {
  'the spear': 'throw', 'the hex': 'throw', 'the spit': 'throw', 'the cinder': 'throw', 'the rime': 'throw', 'the gloom': 'throw',
  'the chill': 'throw', 'the dart': 'throw', 'the paper': 'throw',
  'the club': 'slam', 'the grab': 'stomp', 'the bite': 'lunge', 'the stench': 'lunge', 'the gore': 'lunge', 'the lash': 'strike',
  'the stone': 'dive', 'the splash': 'surge', 'the rush': 'pounce', 'the bolt': 'lean', 'the hurl': 'lean', 'the breath': 'strike',
  'the bulk': 'lean',
};
/** The plan's own blow when the attack names nothing it can pose: melee first, then the loose. */
export const DEFAULT_GESTURE = {
  human: { melee: 'sword', volley: 'throw' }, brute: { melee: 'slam', volley: 'stomp' }, slight: { melee: 'throw', volley: 'throw' },
  bestial: { melee: 'lunge', volley: 'lunge' }, quad: { melee: 'pounce', volley: 'crouch' }, serpent: { melee: 'strike', volley: 'strike' },
  winged: { melee: 'dive', volley: 'dive' }, blob: { melee: 'surge', volley: 'surge' }, colossus: { melee: 'lean', volley: 'lean' },
  self: { melee: 'pulse', volley: 'pulse' },
};

/**
 * The biomechanics, as timing (docs/AURA_GESTURE_CORES.md §1 last column). D: seconds, a: share spent reaching the strike,
 * h: share held at the strike, ease: how the strike is reached ('out' quick then settle, 'in' coil then release, 'snap').
 * period: how often a plan strikes while it stands in the press (the melee has no per-blow event; this is the press's beat).
 * Human 0.6 s; brute mass first (anticipation 2 frames, impact 1, recovery 4); slight half the human times; colossus twice.
 */
export const TIMING = {
  human:    { D: 0.6, a: 0.35, h: 0.15, ease: 'out', period: 1.1 },
  brute:    { D: 1.0, a: 0.43, h: 0.14, ease: 'in', period: 1.6 },
  slight:   { D: 0.3, a: 0.35, h: 0.10, ease: 'out', period: 0.8 },
  bestial:  { D: 0.6, a: 0.45, h: 0.10, ease: 'in', period: 1.0 },
  quad:     { D: 0.8, a: 0.40, h: 0.15, ease: 'in', period: 1.3 },
  serpent:  { D: 0.8, a: 0.40, h: 0.10, ease: 'in', period: 1.4 },
  winged:   { D: 0.9, a: 0.60, h: 0.10, ease: 'in', period: 1.6 },
  blob:     { D: 0.9, a: 0.50, h: 0.00, ease: 'out', period: 1.5 },
  colossus: { D: 1.2, a: 0.40, h: 0.20, ease: 'in', period: 2.0 },
  self:     { D: 0.6, a: 0.30, h: 0.10, ease: 'out', period: 1.2 },
};
export const WALK_CYCLE = 0.6;     // seconds: walk core, then the mirrored walk core
export const WALK_MIX = 0.55;      // how strongly the walk core shows over a walking identity at the stride's peak (a knob, not a switch)
export const LEAN_HOLD = 0.5;      // the Un-Colossus at the gate: the lean core cross-faded 50 % with its own body

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
/** The ease the plan reaches its strike with. */
export function ease(kind, x) {
  x = clamp01(x);
  if (kind === 'in') return x * x * x;                  // the coil: slow, then all at once
  if (kind === 'snap') return x < 0.5 ? 0 : 1;
  return 1 - (1 - x) * (1 - x);                         // 'out': quick, then settle
}

/** The plan of a stage cast (monsterstage.cast) - by its id, then its kind; an Edge Beast with no row is a colossus. */
export function planOf(cast) {
  if (!cast) return null;
  const id = String(cast.id || ''), kind = String(cast.kind || '');
  if (cast.plan && PLANS[cast.plan]) return cast.plan;   // V1243_EVERY_BEAST - the body's own plan
  if (PLAN_OF[id]) return PLAN_OF[id];
  if (kind && kind !== 'edge' && kind !== 'nest' && PLAN_OF[kind]) return PLAN_OF[kind];
  return cast.edge ? 'colossus' : 'quad';
}

/** The gesture of an attack for a plan: the attack's own name if the plan has a core for it, else the plan's default. */
export function gestureOf(plan, attack, mode) {
  const P = PLANS[plan] || PLANS.self;
  const want = attack && GESTURE_OF[attack.name];
  if (want && (P.strikes[want] || plan === 'self')) return want;
  const d = DEFAULT_GESTURE[plan] || DEFAULT_GESTURE.self;
  return mode === 'volley' ? d.volley : d.melee;
}

/** The core manifest id for a plan's gesture, or null ('self', or a gesture the plan cannot pose). */
export function coreFor(plan, gesture) {
  const P = PLANS[plan];
  return (P && P.strikes && P.strikes[gesture]) || null;
}

/** Strike weight k (0..1) at t seconds into a gesture with timing T: rise, hold, fall back to rest. */
export function envelope(T, t) {
  const u = t / T.D;
  if (!(u >= 0) || u >= 1) return 0;
  if (u < T.a) return ease(T.ease, u / T.a);
  if (u < T.a + T.h) return 1;
  return 1 - smooth((u - T.a - T.h) / Math.max(1e-6, 1 - T.a - T.h));
}

/** Frame-to-frame motion of a unit: true while its anchor moved in the last 0.15 s of field time. Writes u._gMove. */
export function noteMotion(u, now) {
  if (!u) return false;
  const m = u._gMove || (u._gMove = { x: u.ax, z: u.az, t: now, at: -9 });
  if (now !== m.t) {
    if (Math.hypot((u.ax || 0) - (m.x || 0), (u.az || 0) - (m.z || 0)) > 1e-3) m.at = now;
    m.x = u.ax; m.z = u.az; m.t = now;
  }
  return now - m.at < 0.15;
}

/** Which gesture is live on u at `now`, and how far into it: { gesture, t, mode, hold } or null. */
export function activeGesture(u, now, cast, plan, bf, mark = 0) {
  const T = TIMING[plan] || TIMING.self;
  // the Un-Colossus with its shoulder to the gate: held, not struck (V1210_BEAST_SIEGE aims 'gate')
  const S = bf && bf.siege;
  if (u._beastWallMark && S && S.gate && u._beastWallMark === S.gate && !S.gate.broken && PLANS[plan] && PLANS[plan].strikes.lean) {
    return { gesture: 'lean', t: T.D * T.a, mode: 'wall', hold: LEAN_HOLD };
  }
  const since = (at) => (at == null ? Infinity : now - at);
  const atk = cast && cast.attack;
  const wall = since(u._wallBlowAt);
  if (wall >= 0 && wall < T.D) return { gesture: gestureOf(plan, atk, 'volley'), t: wall, mode: 'wall' };
  const loose = since(u.loosedAt);
  if (atk && atk.mode === 'volley' && loose >= 0 && loose < T.D) return { gesture: gestureOf(plan, atk, 'volley'), t: loose, mode: 'volley' };
  const beat = since(u._lesserAt);
  if (beat >= 0 && beat < T.D) return { gesture: gestureOf(plan, atk && atk.mode === 'melee' ? atk : null, 'melee'), t: beat, mode: 'melee' };
  if (u.inCombat && u.clashTimer > 0) {
    const t = (u.clashTimer + ((mark | 0) * 0.137) % T.period) % T.period;   // the marks of one squad do not strike in lockstep
    if (t < T.D) return { gesture: gestureOf(plan, atk && atk.mode === 'melee' ? atk : null, 'melee'), t, mode: 'melee' };
  }
  return null;
}

/**
 * The pose of a staged creature at `now`, or null at rest (the painter then draws 12.11's identity sprite unchanged).
 * Returns { plan, gesture, k, layers: [{ core: id|null, alpha, flip, dy, sx, sy, rot, pivot, ratio }] } - at most two
 * layers, drawn in order; `core: null` is the creature's own identity sprite. dy is in units of the body's height
 * (negative is up), ratio scales a core against the species' height by the core's own manifest height.
 */
/** V1238_POSE_ON_IDENTITY - what each gesture's core posture does to a body, encoded as the identity sprite's own
 *  deformation at the strike's peak (rot about the middle in radians, sx/sy stretch, dy in body heights). Read from
 *  the cores themselves: a lunge leans long, a slam comes down, a crouch coils low, a dive pitches over its mark.
 *  pose() interpolates by the strike envelope k; monstermodels.paintPose applies it to the high-detail identity. */
export const DEFORM = Object.freeze({
  sword: { rot: 0.18, sx: 1.06, sy: 0.97, dy: 0.02 }, poleaxe: { rot: 0.22, sx: 1.05, sy: 0.96, dy: 0.02 },
  throw: { rot: 0.12, sx: 1.04, sy: 0.98, dy: 0.01 }, bow: { rot: 0.06, sx: 1.02, sy: 0.99, dy: 0 },
  brace: { rot: 0, sx: 1.04, sy: 0.94, dy: 0.03 }, charge: { rot: 0.20, sx: 1.10, sy: 0.97, dy: -0.02 },
  stomp: { rot: 0.04, sx: 1.08, sy: 0.90, dy: 0.04 }, slam: { rot: 0.16, sx: 1.05, sy: 0.92, dy: 0.03 },
  lunge: { rot: 0.24, sx: 1.14, sy: 0.94, dy: -0.03 }, pounce: { rot: 0.18, sx: 1.12, sy: 0.95, dy: -0.04 },
  crouch: { rot: 0.06, sx: 1.06, sy: 0.82, dy: 0.05 }, strike: { rot: 0.20, sx: 1.10, sy: 0.95, dy: -0.02 },
  dive: { rot: 0.34, sx: 1.04, sy: 0.96, dy: 0.02 }, surge: { rot: 0, sx: 1.18, sy: 0.86, dy: 0.03 },
  lean: { rot: 0.12, sx: 1.02, sy: 0.98, dy: 0.01 }, pulse: { rot: 0, sx: 1.08, sy: 1.08, dy: -0.02 },
});
/** The identity's deformation for a gesture at envelope k (the wind-up core's own deform at half strength). */
export function deformOf(gesture, k, windGesture = null, windK = 0) {
  const D = DEFORM[gesture] || DEFORM.lean, W = windGesture ? (DEFORM[windGesture] || null) : null;
  const mix = (a, b, t) => a + (b - a) * t;
  let base = { rot: D.rot * k, sx: mix(1, D.sx, k), sy: mix(1, D.sy, k), dy: D.dy * k };
  if (W && windK > 0) base = { rot: mix(W.rot * windK, base.rot, k), sx: mix(mix(1, W.sx, windK), base.sx, k), sy: mix(mix(1, W.sy, windK), base.sy, k), dy: mix(W.dy * windK, base.dy, k) };
  return base;
}

export function pose(u, now, cast, bf, heights, mark = 0) {
  if (!u || !cast) return null;
  const plan = planOf(cast);
  const T = TIMING[plan] || TIMING.self;
  const P = PLANS[plan] || PLANS.self;
  const g = activeGesture(u, now, cast, plan, bf, mark);
  const moving = noteMotion(u, now);
  const ratioOf = (id) => {
    const e = heights && heights[id];
    const h = typeof e === 'number' ? e : (e && e.height);   // a manifest row ({ height }) or a bare number
    return h ? Math.max(0.6, Math.min(1.4, h / (PLAN_TALL[plan] || h))) : 1;
  };
  const flipped = false;   // the renderer already turns every body to its foe (monstermodels heading); a mirror is the walk's own
  if (g) {
    const k = g.hold != null ? g.hold : envelope(T, g.t);
    const core = coreFor(plan, g.gesture);
    const L = (id, alpha, extra = {}) => Object.assign({ core: id, alpha: clamp01(alpha), flip: flipped, dy: 0, sx: 1, sy: 1, rot: 0, pivot: 'feet', ratio: id ? ratioOf(id) : 1 }, extra);
    // the plan's own lift and stretch (applied to every layer, so a missing core still shows the blow)
    // a pounce is a leap: the body leaves the ground when the crouch has coiled (half the rise) and lands ON the bite (end of the hold),
    // its middle on the parabola between (the ballistic lerp THE TOSS uses); a dive comes down from above onto its mark
    const leap = (g.t / T.D - T.a / 2) / (T.a / 2 + T.h);
    const lift = plan === 'winged' ? -0.9 * (g.hold != null ? 0 : (1 - k) * Math.min(1, g.t / (T.D * T.a)))
      : (plan === 'quad' && g.gesture === 'pounce' && leap > 0 && leap < 1 ? -0.3 * 4 * leap * (1 - leap) : 0);
    const sx = plan === 'blob' ? 1 + 0.6 * Math.sin(Math.PI * k) : (plan === 'self' ? 1 + 0.12 * k : 1);
    const sy = plan === 'blob' ? 1 - 0.4 * Math.sin(Math.PI * k) : (plan === 'self' ? 1 - 0.08 * k : (plan === 'brute' ? 1 - 0.06 * k : 1));
    const shape = { dy: lift, sx, sy };
    if (!core) return { plan, gesture: g.gesture, k, mode: g.mode, deform: deformOf(g.gesture, k), layers: [L(null, 1, shape)] };   // V1238_POSE_ON_IDENTITY
    // with an anticipation core (quad crouch, serpent coil): rest -> wind over the first half of the rise, wind -> strike over the second
    const u01 = g.hold != null ? T.a : g.t / T.D;
    if (P.wind && P.wind !== core && u01 < T.a) {
      const half = T.a / 2;
      if (u01 < half) { const s = ease(T.ease, u01 / half); return { plan, gesture: g.gesture, k, mode: g.mode, deform: deformOf(g.gesture, 0, P.wind === 'core-quad-crouch' ? 'crouch' : 'crouch', s), layers: [L(null, Math.min(1, 2 * (1 - s)), shape), L(P.wind, Math.min(1, 2 * s), shape)] }; }   // V1238_POSE_ON_IDENTITY - coiling first
      const s = ease(T.ease, (u01 - half) / half);
      return { plan, gesture: g.gesture, k, mode: g.mode, deform: deformOf(g.gesture, s, 'crouch', 1 - s), layers: [L(P.wind, Math.min(1, 2 * (1 - s)), shape), L(core, Math.min(1, 2 * s), shape)] };   // V1238_POSE_ON_IDENTITY
    }
    // the solid cross-fade: the identity below at min(1, 2(1-k)), the strike core above at min(1, 2k) - never see-through at mid-fade
    return { plan, gesture: g.gesture, k, mode: g.mode, deform: deformOf(g.gesture, k), layers: [L(null, Math.min(1, 2 * (1 - k)), shape), L(core, Math.min(1, 2 * k), shape)] };   // V1238_POSE_ON_IDENTITY
  }
  if (moving) {
    // the walk: identity with a stride bob; where the plan has a walk core it shows on the stride's peak, mirrored each stride
    const cyc = ((now + (mark | 0) * 0.19) % WALK_CYCLE) / WALK_CYCLE;               // 0..1 over two strides
    const stride = Math.abs(Math.sin(Math.PI * 2 * cyc));       // 0 at the planted moments, 1 at each stride's peak
    const bob = -0.035 * stride;
    const base = { core: null, alpha: 1, flip: false, dy: bob, sx: 1, sy: 1 - 0.02 * stride, rot: 0, pivot: 'feet', ratio: 1 };
    if (!P.walk) return { plan, gesture: 'walk', k: stride, mode: 'walk', layers: [base] };
    const mirrored = cyc >= 0.5;                                 // walk <-> mirrored walk = a cycle
    return { plan, gesture: 'walk', k: stride, mode: 'walk', layers: [base, { core: P.walk, alpha: clamp01(WALK_MIX * stride), flip: mirrored, dy: bob, sx: 1, sy: 1, rot: 0, pivot: 'feet', ratio: ratioOf(P.walk) }] };
  }
  return null;
}

/** The core ids a set of stage casts will need (to warm them with the identities when a field opens). */
export function coresFor(casts) {
  const out = new Set();
  for (const c of casts || []) {
    if (!c) continue;
    const plan = planOf(c), P = PLANS[plan];
    if (!P) continue;
    for (const id of Object.values(P.strikes)) out.add(id);
    if (P.wind) out.add(P.wind);
    if (P.walk) out.add(P.walk);
    if (c.edge) out.add(FALL_CORE);   // an Edge Beast tosses men: THE TOSS draws the fall core
  }
  return Array.from(out);
}

/** THE TOSS: a tossed man is the human fall core, tumbling (beastfx.paintTossed asks; the capsule stands when this says false). */
export const FALL_CORE = 'core-human-fall';

export function selfCheck() {
  const p = [];
  const known = new Set(CORE_IDS);
  for (const [plan, P] of Object.entries(PLANS)) {
    for (const [g, id] of Object.entries(P.strikes)) if (!known.has(id)) p.push(`${plan}.${g} names ${id}, not a core`);
    for (const k of ['walk', 'run', 'fall', 'wind']) if (P[k] && !known.has(P[k])) p.push(`${plan}.${k} names ${P[k]}, not a core`);
    if (!TIMING[plan]) p.push(`${plan} has no timing`);
    if (!(PLAN_TALL[plan] > 0)) p.push(`${plan} has no stature`);
  }
  const used = new Set();
  for (const P of Object.values(PLANS)) { Object.values(P.strikes).forEach((id) => used.add(id)); ['walk', 'run', 'fall', 'wind'].forEach((k) => P[k] && used.add(P[k])); }
  for (const id of CORE_IDS) if (!used.has(id)) p.push(`${id} is in no plan`);
  for (const [k, plan] of Object.entries(PLAN_OF)) if (!PLANS[plan]) p.push(`${k} -> unknown plan ${plan}`);
  // every plan's both defaults are poseable (a core, or 'self' which poses the identity)
  for (const [plan, d] of Object.entries(DEFAULT_GESTURE)) for (const m of ['melee', 'volley']) if (plan !== 'self' && !coreFor(plan, d[m])) p.push(`${plan} default ${m} '${d[m]}' has no core`);
  // the envelope rises, holds and falls back to rest
  for (const [plan, T] of Object.entries(TIMING)) {
    const ks = [0, 0.25, 0.5, 0.75, 0.999].map((x) => envelope(T, x * T.D));
    const peak = envelope(T, (T.a + T.h / 2) * T.D);
    if (!(peak > 0.99)) p.push(`${plan} never reaches its strike`);
    if (!(ks[4] < 0.05)) p.push(`${plan} does not return to rest (${ks[4].toFixed(2)})`);
    if (envelope(T, T.D) !== 0 || envelope(T, -0.01) !== 0) p.push(`${plan} strikes outside its duration`);
  }
  // a gnoll's contact beat: rest -> lunge -> rest over its 0.6 s, through the solid cross-fade
  const gnoll = { id: 'gnolls', kind: 'gnoll', attack: { mode: 'melee', name: 'the bite' } };
  const u = { ax: 0, az: 0, _lesserAt: 1.0 };
  const a = pose(u, 1.0, gnoll, null), b = pose(u, 1.3, gnoll, null), c = pose(u, 1.62, gnoll, null);
  if (!a || !b || b.plan !== 'bestial' || b.gesture !== 'lunge') p.push('a gnoll contact is not a lunge');
  else {
    if (!(b.k > a.k)) p.push('the lunge does not rise');
    if (c !== null) p.push('the lunge does not return to rest after 0.6 s');
    if (b.layers[1].core !== 'core-bestial-lunge') p.push('the lunge layer is not the bestial core');
  }
  // the walk alternates the mirror (a cycle) for a plan with a walk core; a plan without one only bobs
  const gob = { id: 'goblins', kind: 'goblin', attack: { mode: 'volley', name: 'the dart' } };
  const w = { ax: 0, az: 0 };
  noteMotion(w, 0); w.ax = 0.2; const w1 = pose(w, 0.15, gob, null); w.ax = 0.4; const w2 = pose(w, 0.45, gob, null);
  if (!w1 || !w2 || w1.layers[1].core !== 'core-slight-scurry' || w1.layers[1].flip === w2.layers[1].flip) p.push('the scurry is not a mirrored cycle');
  // the Un-Colossus at the gate holds the lean at 50 %
  const gate = { broken: false };
  const col = pose({ ax: 0, az: 0, _beastWallMark: gate }, 3, { id: 'uncolossus', edge: true, attack: { mode: 'volley', name: 'the hurl' } }, { siege: { gate } });
  if (!col || col.gesture !== 'lean' || Math.abs(col.k - LEAN_HOLD) > 1e-9) p.push('the colossus does not lean on the gate');
  // a creature standing still and quiet is at rest: null, and the painter draws 12.11's body
  if (pose({ ax: 0, az: 0 }, 5, gnoll, null) !== null) p.push('a quiet gnoll was posed');
  if (pose(null, 0, gnoll, null) !== null || pose({ ax: 0, az: 0 }, 0, null, null) !== null) p.push('no unit or no cast must pose nothing');
  return p;
}
