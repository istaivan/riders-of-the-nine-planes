// ============================================================================
// SKYFIGHT - V1227_SKY (Riders 12.27, Claude Fable 5.2). What a flying wing DOES on the field.
//
// Douglas, 2026-11-14: "the longstanding deficit that the player has flying mounts, why aren't everybody's mounts capable of flight doing
// flight-sensible things at all in total war battles"; "youre going to have to decide what those attacks are, can they blow up fort
// emplacements ... can they strafe infantry with breath weapons". 12.26 (Hydrogen) stamped the 96 mounts and gave a flyer its ground
// rules: the grade, the moat and the wall are nothing to it, and it stoops in a charge. MEASURED in 12.27: no unit on any real field
// carried a mount, so the rider's own wing on a Roc still fought as a horse. This module is the rest of the ask:
//
//   THE OWN WING   mountOwnWing: the rider's own wing fights on the mount it is drawn on
//   THE ARMS       armsOf: what a flyer fights with, read from the mount's own words in data.js (never a new invented stat) -
//                  BREATH (a drake, a wyrm, the djinn), TALONS (a roc, a griffon, a hippogriff, the peryton, the bat, the manticore),
//                  or only the rider's lance from above; its weight from the mount's own hp against the stable's middle
//   OVERFLY        overflies: a flyer on the move is not caught in the press it passes over (it must come down to fight: an attack)
//   TEAR           in a siege an attacking flyer goes at the nearest live emplacement and tears it down from above
//   STRAFE         a flying breather that passes over a company on the ground burns it along its pass; the breath is spent and comes back
//   CONE           a walking breather (drake or wyrm) sweeps a forward cone ~3 paces ahead along its heading when closing or in contact
//   IN THE AIR     liftPx / paintShadow / paintBreath: the picture off the ground, its shadow under it, and forward cone flames on the ground
//
// The counters are already in the fight and are left as they are: massed bows (mounttraits.flyerCounterMultiplier, tactics RPS_RANGED),
// a braced spear hedge, and the emplacements themselves (fortemplacements: a wall ballista's antiFlyer). Knob: setSky(false) = 12.26.
// ============================================================================
import { MOUNTS } from './data.js';
import { traitsOf, isFlyingUnit, mountEntryOf, altitudeOf } from './mounttraits.js';
import { damageEmplacement } from './fortemplacements.js';
import { heraldWaits, flinch, overrunning } from './skywords.js';   // V1229_OVERRUN
import * as TERROR from './skyterror.js';   // V1230_SKY_TERROR - the crowd answers by its nerve
import * as SKYRUNS from './skyruns.js';   // V1243_TOSS_BUDGET / V1243_TOSS_AWE
import { armsOf as dragonArmsOf, grabSpecOf as dragonGrabSpecOf } from './dragons.js';   // V1246_FLYING_DRAGONS
import { isMass, menPerFigure } from './mass.js';   // V1229_SKY_MASS - a levy of thousands is a crowd: the talons take clumps of it   // V1229_SKY_WORDS - the Tourney griffon's herald; a flinch the field reads

export const MARK = 'V1227_SKY';
let ON = true;
let CONE_ON = true;
let EXACT_LIFT = true;   // V1246_PROJECTION_ALIGN - exact continuous world-to-pixel lift (off = 12.45 hPx quantization)
let SKY_OCC = true;      // V1247_SKY_OCCLUSION - airborne units test hill occlusion & screen bounds at airborne altitude (off = 12.46)
/** The knob: off is 12.26's flyers exactly (ground rules only). */
export function setSky(v) { ON = !!v; return ON; }
export function skyOn() { return ON; }
/** Ground breath cone knob (while setSky is on): lets grounded breathers burn forward cones independently if needed. */
export function setGroundCone(v) { CONE_ON = !!v; return CONE_ON; }
export function groundConeOn() { return CONE_ON; }
export function setExactLift(v) { EXACT_LIFT = !!v; return EXACT_LIFT; }
export function exactLiftOn() { return EXACT_LIFT; }
export function setSkyOcclusion(v) { SKY_OCC = !!v; return SKY_OCC; }
export function skyOcclusionOn() { return SKY_OCC; }
export function skyAltitudeOf(u, t) { return (ON && SKY_OCC && u) ? altitudeOf(u, t) : 0; }   // V1247_SKY_ALT_EXPORT

export const TEAR_REACH = 3.2;      // field units: over the work
export const TEAR_RATE = 5;         // an emplacement's hp a second under a talon wing at full strength (a turret sconce is 24 hp)
export const NOTICE = 34;           // how far off an attacking flyer picks out a live emplacement
export const STRAFE_REACH = 2.6;    // field units either side of the pass
export const STRAFE_SHARE = 0.010;  // of the company's first strength a second under the breath (a pass of a second and a half: 1.5 %)
export const CONE_REACH = 3.4;      // field units (~3 paces, covers contact reach): forward range of a ground breather's cone
export const CONE_COS = 0.7;        // cosine of cone half-angle (~45 deg each side, ~90 deg forward arc along heading)
export const CONE_SHARE = 0.015;    // of the company's first strength a second caught in a ground breather's cone
export const BREATH_FOR = 3;        // seconds of breath in one drawing
export const BREATH_BACK = 9;       // seconds to draw it all again
export const MAN = 1.6;             // field units to a man (scaledoctrine.MAN)

const STRAFE_MORALE_HIT = 0.02;     // morale loss a second under overhead breath
const CONE_MORALE_HIT = 0.03;       // morale loss a second under close ground breath
const CLOSING_SPEED = 0.15;         // speed threshold counting a moving ground unit as closing on its foe
const MORALE_FLOOR = 0.05;          // breath shock never zeroes morale by itself
const BREATH_LINGER = 0.3;          // seconds breath marks remain visible after a burning tick

const BREATH_WORDS = /(?:drake|wyrm|djinn|\bdragons?)/i;
const BREATH_BLURB = /breathes? fire|comes out as fire/i;
const TALON_WORDS = /roc\b|griffon|gryphon|hippogriff|peryton|bat\b|manticore/i;
// V1228_TALON_GRAB - THE TALON GRAB. Which mounts seize men, how many, how often and how they let them go: read from each mount's own
// words in data.js (the reason is beside every row). per = men one flyer of the wing takes in a clean grab; every = seconds between
// grabs; style: 'hurl' flung far, 'drop' carried up the climb and let fall, 'gore' hooked straight up (antlers), 'colour' it goes for
// the man with the colour (a double blow to the company's nerve), 'silent' no wind before it (the company does not see it come).
// NOT here, by their words: the Cavern Dusk-Bat ("paper-boned": it lifts no one, it bites and is gone); the pegasi, the Last Cavalier's
// Mount and Aurel's Own (horses with wings: hooves, the lance from above); the Tidal Hippocampus (it "swims through solid air": the
// surge); the void hoverers and the Cinder Djinn (no talons in their words; the djinn breathes); the Shallows Cob (it walks on water).
export const TALON_GRAB = Object.freeze({
  peryton:   Object.freeze({ per: 1, every: 3.5, style: 'gore',   why: '"a stag-winged shadow-beast. Fast and fierce": it hooks a man up on its antlers, and often' }),
  dread:     Object.freeze({ per: 1, every: 4.5, style: 'hurl',   why: '"Talon and hoof": the forefeet seize, the hind hooves kick him clear' }),
  griffon:   Object.freeze({ per: 2, every: 4.5, style: 'drop',   why: '"Stoops from height. Momentum keeps climbing while it dives": taken at the bottom of the stoop, let go at the top of the climb' }),
  tourney:   Object.freeze({ per: 2, every: 4.5, style: 'drop',   why: 'a griffon ("Retired champion"): the same stoop and drop, done for an audience' }),
  sable:     Object.freeze({ per: 2, every: 4.5, style: 'colour', why: '"Holds rank over the rider, technically, and has read the regulation": it takes the man with the colour' }),
  roc:       Object.freeze({ per: 3, every: 5.5, style: 'hurl',   why: '"Wings that make their own weather. The sky gets out of the way": the greatest talons in the stable, men flung far' }),
  bondedroc: Object.freeze({ per: 3, every: 5.5, style: 'hurl',   why: 'a roc ("Flies anyway")' }),
  nullroc:   Object.freeze({ per: 3, every: 5.5, style: 'silent', why: '"Wings that displace nothing": no wind before it, so the company does not see it come' }),
});
export const GRAB_REACH = 3.4;      // field units: a wing over or against the company. V1228_GRAB_REACH - MEASURED: companies in melee hold
                                    // their centres 3.17-3.22 apart, so 2.4 never fired in a real field; 3.4 = CONE_REACH, the same contact
export const GRAB_SHARE = 0.01;     // V1228_GRAB_SHARE - of the company's FIRST strength, per man a talon takes, a grab (roc 3 %, griffon 2 %)
export const GRAB_MORALE = 0.04;    // morale a grab takes from the company that watched it ('colour' x2, 'silent' x1.5)
export const GRAB_SHOWN_CAP = 14;   // airborne men drawn at once per wing (THE TOSS's own cap); the rest die where they stood
const GRAB_STAGGER = 0.14;          // V1243_TOSS_BUDGET - seconds between one wing's talons in one grab
const GRAB_G = 9.2;                 // THE TOSS's gravity (beastfx G, man-lengths/s^2): the carried men fall on the same physics
let GRAB_ON = true;
export function setGrab(v) { GRAB_ON = !!v; return GRAB_ON; }
export function grabOn() { return GRAB_ON; }
// V1229_SKY_MASS - against a levy MASS the grab takes CLUMPS (each a figure's worth of the crowd); the crowd's nerve takes it x1.5
export const MASS_NERVE = 1.5;
export const MASS_RECOIL = 1.6;    // seconds of the field's slow on the crowd that watched
let MASS_ON = true;
export function setSkyMass(v) { MASS_ON = !!v; return MASS_ON; }
export function skyMassOn() { return MASS_ON; }
const GRAB_LINES = Object.freeze({
  hurl: 'A great flyer seizes men from the ranks in its talons and flings them away over the field.',
  drop: 'A griffon stoops, takes men from the ranks, climbs, and lets them fall.',
  gore: 'An antlered flyer hooks men up out of the ranks and tosses them.',
  colour: 'The hippogriff takes the man with the colour; the company watches its standard carried off.',
  silent: 'Men vanish from the ranks into the air with no wind before it - the company never saw it come.',
});
const MID_HP = (() => { const hs = MOUNTS.map((m) => +m.hp || 0).filter((h) => h > 0).sort((a, b) => a - b); return hs.length ? hs[hs.length >> 1] : 1; })();
const BREATH_INK = Object.freeze({ ember: '#ff7a2a', rime: '#bfe9ff', umbra: '#b39ddb', aether: '#d8f4ff', verdure: '#a4e86a', brine: '#7fd4c8', silt: '#d8c9a8', gale: '#e8f0ff', marrow: '#efe6cf', gilt: '#ffe07a' });
const LANCE = Object.freeze({ breath: false, talons: false, tear: 0.45, weight: 1, ink: '#ff7a2a', what: 'the lance from above' });
const BREATH_DEFAULT = Object.freeze({ breath: true, talons: false, tear: 0.8, weight: 1, ink: '#ff7a2a', what: 'its breath' });
const ARMS = new Map();

function customArms(ref) {
  if (!ref) return LANCE;
  const da = dragonArmsOf(ref);   // V1246_FLYING_DRAGONS - true dragon/amphiptere breath; wyvern talons
  if (da) return da;
  if (typeof ref === 'string') return BREATH_WORDS.test(ref) ? BREATH_DEFAULT : LANCE;
  if (typeof ref !== 'object') return LANCE;
  const f = ref.fig || null;
  const explicitBreath = ref.breath === true || (f && f.breath === true);
  // Check mount/species descriptors, and include kind-2 flyer wing names without false-matching foot soldier surnames.
  const flyerKind = !!(f && (f.kind === 2 || f.kind === 'flyers'));
  const riderKind = !!(f && (f.kind === 1 || f.kind === 5));
  const words = [
    ref.species, ref.mount, ref.mountId,
    f && f.species, f && f.mount, f && f.mountId,
    flyerKind && f.name, flyerKind && f.job, flyerKind && ref.name,
    (flyerKind || riderKind) && ref.id, (flyerKind || riderKind) && f.id,
  ].filter(Boolean).join(' ');
  const breath = explicitBreath || BREATH_WORDS.test(words);
  const talons = !breath && TALON_WORDS.test(words);
  if (!breath && !talons) return LANCE;
  const arcana = ref.arcana || (f && f.arcana);
  return Object.freeze({
    breath, talons,
    tear: talons ? 1 : 0.8,
    weight: 1,
    ink: BREATH_INK[arcana] || '#ff7a2a',
    what: breath ? 'its breath' : 'talon and beak',
  });
}

/** What a flyer or breather fights with: { breath, talons, tear (its share of TEAR_RATE), weight, ink, what }. Read from mount data or breather traits. */
export function armsOf(ref) {
  const m = mountEntryOf(ref);
  if (!m) return customArms(ref);
  let a = ARMS.get(m.id);
  if (!a) {
    const words = `${m.id} ${m.name}`;
    const breath = BREATH_WORDS.test(words) || BREATH_BLURB.test(String(m.blurb || ''));
    const talons = !breath && TALON_WORDS.test(words);
    a = Object.freeze({
      breath, talons,
      tear: talons ? 1 : breath ? 0.8 : 0.45,
      weight: Math.max(0.6, Math.min(1.6, (+m.hp || MID_HP) / MID_HP)),
      ink: BREATH_INK[m.arcana] || '#ff7a2a',
      what: breath ? 'its breath' : talons ? 'talon and beak' : 'the lance from above',
    });
    ARMS.set(m.id, a);
  }
  if (ref && typeof ref === 'object' && !a.breath && (ref.breath === true || (ref.fig && ref.fig.breath === true))) {
    return Object.freeze({ ...a, breath: true, talons: false, tear: Math.max(a.tear, 0.8), what: 'its breath' });
  }
  return a;
}

/** THE OWN WING: the rider's own wing (the left's commander, when it is a mounted wing) fights on the rider's mount. Returns the unit or null. */
export function mountOwnWing(bf, mount, archetypeOf) {
  if (!bf || !mount || !mount.id) return null;
  const own = (bf.left || []).find((u) => u && u.isCommander);
  if (!own) return null;
  const arch = typeof archetypeOf === 'function' ? archetypeOf(own.fig) : null;
  const mounted = arch ? (arch.id === 'horse' || arch.id === 'flyers' || arch.id === 'lord') : !!(own.fig && (own.fig.kind === 1 || own.fig.kind === 2 || own.fig.kind === 5));
  if (!mounted) return null;
  own.mount = mount.id;
  own.vigour = undefined;   // battlefield.vigourFor reads it again: a wing on a flyer has a flyer's hill vigour
  return own;
}

const aliveU = (u) => !!(u && u.men > 0 && !u.broken && !u.withdrawn && !u.routed);
function carry(u, x) {
  u._skyCarry = (u._skyCarry || 0) + Math.max(0, x);
  const n = Math.floor(u._skyCarry);
  u._skyCarry -= n;
  return n;
}

/** OVERFLY: is one of these two a flyer on the move, passing over the other on the ground? Then they do not catch each other in melee. */
export function overflies(a, b) {
  if (!ON || !a || !b) return false;
  const fa = isFlyingUnit(a), fb = isFlyingUnit(b);
  if (fa === fb) return false;
  const fl = fa ? a : b, gr = fa ? b : a;
  if (fl.order !== 'move' && !overrunning(fl)) return false;   // an attack, a hold, a rout: it is down among them; V1229_OVERRUN - not while it overruns
  if (gr.order === 'attack' && gr.targetUnit === fl && fl._tearAt != null && (fl._tearAt + 0.5) > (fl._skyNow || 0)) return false;   // caught low over the works
  return true;
}

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function enemiesOf(bf, u) {
  if (u.side === 'left' && Array.isArray(bf.right)) return bf.right;
  if (u.side === 'right' && Array.isArray(bf.left)) return bf.left;
  return (bf.units || []).filter((f) => f && f.side !== u.side);
}

function clampToField(bf, x, z) {
  const g = bf && bf.g;
  const ex = g && Number.isFinite(g.extentX) && g.extentX > 0 ? g.extentX : 0;
  const ez = g && Number.isFinite(g.extentZ) && g.extentZ > 0 ? g.extentZ : 0;
  return {
    x: ex > 0 && Number.isFinite(x) ? clamp(x, -ex, ex) : x,
    z: ez > 0 && Number.isFinite(z) ? clamp(z, -ez, ez) : z,
  };
}

function enforceFlyerBounds(u, bf) {
  if (!u || !bf || !bf.g || u.order === 'rout' || u.order === 'withdraw') return;
  if (Number.isFinite(u.ax) && Number.isFinite(u.az)) {
    const p = clampToField(bf, u.ax, u.az);
    u.ax = p.x; u.az = p.z;
  }
  if (u._skySteer && Number.isFinite(u.targetX) && Number.isFinite(u.targetZ)) {
    const tp = clampToField(bf, u.targetX, u.targetZ);
    u.targetX = tp.x; u.targetZ = tp.z;
  }
}

function unitHeadingVec(u) {
  const fallback = (u && (u.dir < 0 || (u.dir == null && u.side === 'right'))) ? Math.PI : 0;
  const h = (u && Number.isFinite(u.heading)) ? u.heading : fallback;
  return { hx: Math.sin(h), hz: Math.cos(h) };
}

function unitScreenDir(u) {
  if (u && Number.isFinite(u.heading)) {
    const c = Math.cos(u.heading);
    if (Math.abs(c) > 0.25) return c >= 0 ? 1 : -1;
  }
  return (u && (u.dir < 0 || (u.dir == null && u.side === 'right'))) ? -1 : 1;
}

function ensureBreath(u) {
  if (u._breathLeft == null || !Number.isFinite(u._breathLeft)) u._breathLeft = BREATH_FOR;
  else u._breathLeft = clamp(u._breathLeft, 0, BREATH_FOR);
  if (u._breathLeft <= 0) u._breathCooling = true;
  else if (u._breathLeft >= BREATH_FOR) u._breathCooling = false;
}

function spendBreath(u, step) {
  u._breathLeft = clamp(u._breathLeft - step, 0, BREATH_FOR);
  if (u._breathLeft <= 0) u._breathCooling = true;
}

function rechargeBreath(u, step) {
  if (u._breathLeft < BREATH_FOR) {
    u._breathLeft = clamp(u._breathLeft + step * (BREATH_FOR / BREATH_BACK), 0, BREATH_FOR);
  }
  if (u._breathLeft >= BREATH_FOR) u._breathCooling = false;
}

function applyBreathBurn(target, share, weight, strength, step, moraleHit, H) {
  if (!aliveU(target)) return 0;
  const baseMen = target.men0 > 0 ? target.men0 : target.men;
  const raw = carry(target, share * weight * strength * baseMen * step);
  const k = Math.min(raw, Math.max(0, target.men));
  if (k > 0 && typeof H.kill === 'function') H.kill(target, k);
  if (target.morale != null && target.morale > MORALE_FLOOR) target.morale = Math.max(MORALE_FLOOR, target.morale - moraleHit * step);   // V1228_MORALE_ONLY_FALLS - never lifts a broken company
  return k;
}

function ledgerOf(bf) {
  if (!bf.skyLedger) bf.skyLedger = { strafed: 0, passes: 0, coned: 0, blasts: 0 };
  if (bf.skyLedger.grabbed == null) { bf.skyLedger.grabbed = 0; bf.skyLedger.grabs = 0; bf.skyLedger.denied = 0; }   // V1228_TALON_GRAB
  if (bf.skyLedger.coned == null) bf.skyLedger.coned = 0;
  if (bf.skyLedger.blasts == null) bf.skyLedger.blasts = 0;
  return bf.skyLedger;
}

function isClosingOrInContact(u) {
  if (!u || u.order === 'rout' || u.order === 'withdraw') return false;
  if (u.inCombat) return true;
  if (u.order === 'attack' || u.order === 'move') return true;
  const v = Math.hypot(u.vx || 0, u.vz || 0);
  return (u.speedShown || 0) > CLOSING_SPEED || v > CLOSING_SPEED;
}

/** V1228_TALON_GRAB - a talon flyer over or against a company on the ground seizes men and lets them go (see TALON_GRAB). */
function tickGrab(bf, u, A, strength, now, say, H) {
  if (!GRAB_ON || !A.talons) return 0;
  const me = mountEntryOf(u);
  const D = (me && TALON_GRAB[me.id]) || dragonGrabSpecOf(u);   // V1246_FLYING_DRAGONS - SRD wyvern talons grab
  if (!D || u.order === 'rout' || u.order === 'withdraw') return 0;
  if (u._grabAt != null && now - u._grabAt < D.every) return 0;
  let tgt = null, td = Infinity;
  for (const f of enemiesOf(bf, u)) {
    if (!aliveU(f) || isFlyingUnit(f)) continue;
    const d = Math.hypot(f.ax - u.ax, f.az - u.az);
    if (d < td) { td = d; tgt = f; }
  }
  if (!tgt || !(td <= GRAB_REACH)) return 0;
  if (me && heraldWaits(u, me.id, now, say)) return 0;   // V1229_SKY_WORDS - "still expects a herald, and waits for one"
  const _grabWas = u._grabAt;   // V1243_NO_STOOP
  u._grabAt = now; u._grabOn = tgt;
  const led = ledgerOf(bf);
  const braced = !!(tgt.square || (tgt.fig && (tgt.fig.square || tgt.fig.form === 3)));
  if (braced && u._noStoopBraced) { u._grabAt = _grabWas; return 0; }   // V1243_NO_STOOP - a skilled wing does not stoop on braced points
  if (braced) {   // a hedge of points: no man is lifted, and the flyers that stooped on it are hurt
    const hurt = Math.min(u.men | 0, Math.max(1, Math.round((u.men | 0) * 0.04)));
    if (hurt > 0 && typeof H.kill === 'function') H.kill(u, hurt);
    led.denied++; u._grabMode = 'denied';
    say('sky:grab:denied', 'A flying wing stoops on braced points and comes away bloodied, its talons empty.');
    return 1;
  }
  const firstMen = tgt.men0 > 0 ? tgt.men0 : (tgt.men | 0);   // V1228_GRAB_SHARE - a share of the target, as every other sky blow
  const n = Math.min(tgt.men | 0, Math.max(1, Math.round(D.per * GRAB_SHARE * firstMen * strength * TERROR.preyOf(tgt, now))));   // V1230_SKY_TERROR - men lying flat are prey
  if (!(n > 0)) return 0;
  const before = bf.corpses ? bf.corpses.length : 0;
  if (typeof H.kill === 'function') H.kill(tgt, n);
  const laid = bf.corpses ? bf.corpses.slice(before) : [];
  bf.tossed = bf.tossed || [];
  const up = bf.tossed.filter((p) => p && p.flyer === u.i && !p.landed).length;
  const crowd = MASS_ON && isMass(tgt);   // V1229_SKY_MASS
  const shown = SKYRUNS.shownFor(bf, crowd ? Math.max(0, Math.min(GRAB_SHOWN_CAP - up, Math.ceil(n / Math.max(1, menPerFigure(tgt)))))
    : Math.max(0, Math.min(n, GRAB_SHOWN_CAP - up)), up);   // V1243_TOSS_BUDGET - drawn, not dead: the dead are n either way
  const clump = crowd && shown > 0 ? Math.max(1, Math.round(n / shown)) : 1;   // men a flying knot stands for
  const away = (u.side === 'left' ? 1 : -1);   // carried off toward the flyer's own side of the field, over the foe's rear for a hurl
  for (let i = 0; i < shown; i++) {
    const c = laid[i] || null;
    const sx = c ? c.x : tgt.ax + ((i % 5) - 2) * 0.4, sz = c ? c.z : tgt.az + ((i % 3) - 1) * 0.3;
    if (!Number.isFinite(sx) || !Number.isFinite(sz)) continue;
    const gore = D.style === 'gore';
    const T = D.style === 'drop' ? 3.0 : gore ? 2.6 : 2.2;     // a drop is carried high (apogee G T^2 / 8 = 10 man-lengths at 3 s)
    const vy = gore ? GRAB_G * T * 0.5 * 1.25 : GRAB_G * T * 0.5;
    const dist = D.style === 'drop' ? 1.5 : gore ? 1.2 : (4 + 8 * (A.weight || 1));   // a hurl: 4 + 8 x the mount's weight, man-lengths
    const ang = (D.style === 'drop' || gore) ? (i * 2.4) : Math.atan2(-away, 0) + ((i % 5) - 2) * 0.18;
    const x1 = sx + Math.cos(ang) * dist * (D.style === 'drop' || gore ? 0.6 : 0.35), z1 = sz + Math.sin(ang) * dist;
    const p = { beast: null, flyer: u.i, side: tgt.side, unit: tgt.i, ink: c ? c.ink : (tgt.side === 'left' ? '#6d3326' : '#3f4b5c'),
      x0: sx, z0: sz, x1, z1, born: now, T, vy, gore, tumbles: gore ? 2 : 3, landed: false, corpse: c, grab: D.style, clump };   // V1229_SKY_MASS
    bf.tossed.push(p);
    p.born = now + i * GRAB_STAGGER;   // V1243_TOSS_BUDGET - a wing is many talons: its men leave a moment apart
    if (c) { c.born = p.born + T; c.x = x1; c.z = z1; }   // the fall frames play where he lands, when he lands
  }
  if (bf.tossed.length > 160) bf.tossed.splice(0, bf.tossed.length - 160);
  const hit = GRAB_MORALE * (D.style === 'colour' ? 2 : D.style === 'silent' ? 1.5 : 1) * (crowd ? MASS_NERVE : 1);   // V1229_SKY_MASS
  if (tgt.morale != null && tgt.morale > MORALE_FLOOR) tgt.morale = Math.max(MORALE_FLOOR, tgt.morale - hit);   // V1228_MORALE_ONLY_FALLS
  flinch(tgt, now + (crowd ? MASS_RECOIL : D.style === 'silent' ? 1.4 : 0.9));   // V1229_SKY_MASS - the crowd recoils longer   // V1229_SKY_WORDS - MEASURED: nothing read _flinchUntil; now the field's own slow
  led.grabbed += n; led.grabs++; u._grabMode = D.style;
  if (D.style === 'colour' && !tgt._colourTaken) { tgt._colourTaken = now; led.colours = (led.colours | 0) + 1; }   // V1231_COLOUR_TAKEN - its standard is gone
  if (crowd) { led.clumps = (led.clumps | 0) + shown; led.crowdGrabs = (led.crowdGrabs | 0) + 1; }   // V1229_SKY_MASS
  if (crowd) TERROR.onGrab(bf, u, tgt, now, say, flinch);   // V1230_SKY_TERROR - to ground, scattering, or panic, by its nerve
  SKYRUNS.onToss(bf, u, tgt, now);   // V1243_TOSS_AWE - the field sees it
  say('sky:grab:' + D.style, GRAB_LINES[D.style]);
  return 1;
}

function tickFlyer(bf, u, A, strength, step, now, S, say, H) {
  let acted = 0;
  u._skyNow = now;
  enforceFlyerBounds(u, bf);
  // TEAR - the attacker's flyers at the defender's works
  if (S && u.side === S.attacker && S.emplacements && S.emplacements.length && u.order !== 'rout' && u.order !== 'withdraw') {
    let best = null, bd = Infinity;
    for (const em of S.emplacements) {
      if (!em || em.down) continue;
      const d = Math.hypot(em.x - u.ax, em.z - u.az);
      if (d < bd) { bd = d; best = em; }
    }
    if (best && bd <= TEAR_REACH) {
      const dmg = TEAR_RATE * A.tear * A.weight * strength * step;
      damageEmplacement(bf, S, best, dmg, { fire: A.breath ? 2 : 0, say: (k, t) => say(k, t) });
      u._tearAt = now; u._tearOn = best; acted++;
      S.ledger = S.ledger || {}; S.ledger.skyTear = (S.ledger.skyTear || 0) + dmg;
      say('sky:tear', `A flying wing comes down on the works along the wall and tears at ${best.name} with ${A.what}.`);
      if (best.down && u._skySteer) { u._skySteer = false; u._siegeSteer = false; u.order = 'hold'; u.targetX = null; u.targetZ = null; }
    } else if (best && bd <= NOTICE && !u._playerOrder && !u.inCombat) {
      const tp = clampToField(bf, best.x, best.z);
      u.order = 'move'; u.targetUnit = null; u.targetX = tp.x; u.targetZ = tp.z;
      u._siegeSteer = true; u._skySteer = true; u._orderSince = now;
    } else if (!best && u._skySteer) { u._skySteer = false; u._siegeSteer = false; }
  }
  // STRAFE - a flying breather on the move over a company on the ground
  if (A.breath) {
    ensureBreath(u);
    let under = null, ud = Infinity;
    if (u.order === 'move' && !u._breathCooling && u._breathLeft > 0 && Number.isFinite(u.ax) && Number.isFinite(u.az)) {
      for (const f of enemiesOf(bf, u)) {
        if (!aliveU(f) || isFlyingUnit(f)) continue;
        const d = Math.hypot(f.ax - u.ax, f.az - u.az);
        if (d < ud) { ud = d; under = f; }
      }
    }
    if (under && ud <= STRAFE_REACH) {
      spendBreath(u, step); u._breathAt = now; u._breathOn = under; u._breathMode = 'strafe';
      const n = applyBreathBurn(under, STRAFE_SHARE, A.weight, strength, step, STRAFE_MORALE_HIT, H);
      const led = ledgerOf(bf);
      led.strafed += n;
      if (u._strafing !== under) { u._strafing = under; led.passes++; }
      acted++;
      say('sky:strafe', 'A breathing mount passes low along a company and burns the length of it.');
    } else {
      u._strafing = null;
      rechargeBreath(u, step);
    }
  }
  acted += tickGrab(bf, u, A, strength, now, say, H);   // V1228_TALON_GRAB
  return acted;
}

function tickGroundCone(bf, u, A, strength, step, now, say, H) {
  if (!CONE_ON || !A.breath) return 0;
  ensureBreath(u);
  if (!isClosingOrInContact(u) || u._breathCooling || !(u._breathLeft > 0) || !Number.isFinite(u.ax) || !Number.isFinite(u.az)) {
    u._coning = null;
    rechargeBreath(u, step);
    return 0;
  }
  const { hx, hz } = unitHeadingVec(u);
  const hits = [];
  let nearest = null, nd = Infinity;
  for (const f of enemiesOf(bf, u)) {
    if (!aliveU(f) || overflies(f, u)) continue;
    const dx = f.ax - u.ax, dz = f.az - u.az;
    const d = Math.hypot(dx, dz);
    if (!Number.isFinite(d) || d > CONE_REACH) continue;
    if (d > 0.05 && (dx * hx + dz * hz) / d < CONE_COS) continue;
    hits.push(f);
    if (d < nd) { nd = d; nearest = f; }
  }
  if (!hits.length) {
    u._coning = null;
    rechargeBreath(u, step);
    return 0;
  }
  spendBreath(u, step);
  u._breathAt = now; u._breathOn = nearest; u._breathMode = 'cone';
  const led = ledgerOf(bf);
  for (const f of hits) {
    led.coned += applyBreathBurn(f, CONE_SHARE, A.weight, strength, step, CONE_MORALE_HIT, H);
  }
  if (u._coning !== nearest) { u._coning = nearest; led.blasts++; }
  say('sky:cone', 'A walking breather sweeps a forward cone of fire into the company ahead.');
  return 1;
}

/**
 * One step of the sky and breath fight, after the field's step. H: { kill(u, n), say(key, line) }. Returns what acted.
 * Flyers run TEAR (siege works) + overhead STRAFE (flying breathers); grounded breathers (drakes/wyrms) run CONE ahead along heading.
 */
export function tick(bf, step, H = {}) {
  if (!ON || !bf || bf.resolved || !bf.units || !(step > 0)) return 0;
  const now = bf.tacticalTime || 0, S = bf.siege || null;
  const say = typeof H.say === 'function' ? H.say : () => {};
  let acted = 0;
  for (const u of bf.units) {
    if (!aliveU(u)) continue;
    const A = armsOf(u);
    const flying = isFlyingUnit(u);
    if (!flying && !A.breath) continue;
    const rawStr = u.men0 > 0 ? u.men / u.men0 : 1;
    const strength = Math.max(0.25, Number.isFinite(rawStr) ? rawStr : 1);
    acted += flying
      ? tickFlyer(bf, u, A, strength, step, now, S, say, H)
      : tickGroundCone(bf, u, A, strength, step, now, say, H);
  }
  return acted;
}

/** IN THE AIR: how many pixels above its ground point a flyer is drawn, hPx being one man's height on screen there. 0 on the ground. */
export function liftPx(u, t, hPx) {
  if (!ON || !u || !(hPx > 0)) return 0;
  const alt = altitudeOf(u, t);
  return alt > 0 ? (alt / MAN) * hPx : 0;
}
/** V1246_PROJECTION_ALIGN - continuous projection lift agreeing with battlefield.project (falls back to liftPx when knob off). */
export function exactLiftPx(u, t, hPx, projLiftFn) {
  if (!ON || !u || !(hPx > 0)) return 0;
  const alt = altitudeOf(u, t);
  if (!(alt > 0)) return 0;
  if (EXACT_LIFT && typeof projLiftFn === 'function') {
    const px = projLiftFn(alt);
    if (px > 0 && Number.isFinite(px)) return px;
  }
  return (alt / MAN) * hPx;
}
/** The shadow a flyer leaves on the ground under it: smaller and fainter the higher it flies. */
export function paintShadow(ctx, x, yGround, hPx, lift) {
  if (!ctx || !(hPx > 0) || !(lift > 0)) return false;
  const k = 1 / (1 + lift / (hPx * 3));
  ctx.save();
  ctx.globalAlpha = 0.34 * k;
  ctx.fillStyle = '#05070a';
  ctx.beginPath();
  ctx.ellipse(x, yGround, hPx * 0.46 * k, hPx * 0.13 * k, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return true;
}
/** The breath, while it is being loosed: airborne strafers arc flecks down to the ground; ground breathers paint a forward flame cone. Returns marks drawn. */
export function paintBreath(ctx, u, now, x, y, yGround, hPx) {
  if (!ON || !ctx || !u || u._breathAt == null || !(hPx > 0)) return 0;
  const age = now - u._breathAt;
  if (age < -0.05 || age > BREATH_LINGER) return 0;
  const A = armsOf(u), dirSign = unitScreenDir(u);
  const onGround = !isFlyingUnit(u) || !(yGround - y > hPx * 0.12);
  let n = 0;
  ctx.save();
  ctx.fillStyle = A.ink;
  if (onGround) {
    // Ground breather forward cone: outer flame wedge, bright core tongue, and streaming embers spanning ~CONE_REACH.
    const reachPx = Math.min(hPx * 2.2, (CONE_REACH / MAN) * hPx * 0.85);
    const mx = x + dirSign * hPx * 0.20, my = yGround - hPx * 0.36;
    const farX = x + dirSign * reachPx, farY = yGround - hPx * 0.24;
    const spread = hPx * 0.42 + Math.sin(now * 27 + (u.i | 0)) * hPx * 0.02;
    ctx.globalAlpha = 0.32;
    ctx.beginPath();
    ctx.moveTo(mx, my - hPx * 0.06);
    ctx.lineTo(farX, farY - spread);
    ctx.lineTo(farX + dirSign * hPx * 0.12, farY);
    ctx.lineTo(farX, farY + spread);
    ctx.lineTo(mx, my + hPx * 0.06);
    ctx.closePath();
    ctx.fill(); n++;
    ctx.globalAlpha = 0.54;
    ctx.beginPath();
    ctx.moveTo(mx, my - hPx * 0.03);
    ctx.lineTo(x + dirSign * reachPx * 0.65, farY - spread * 0.52);
    ctx.lineTo(x + dirSign * reachPx * 0.72, farY);
    ctx.lineTo(x + dirSign * reachPx * 0.65, farY + spread * 0.52);
    ctx.lineTo(mx, my + hPx * 0.03);
    ctx.closePath();
    ctx.fill(); n++;
    for (let i = 1; i <= 7; i++) {
      const f = i / 7;
      const fan = Math.sin(i * 2.3 + now * 21 + (u.i | 0)) * (spread * 0.75) * f;
      ctx.globalAlpha = 0.88 - f * 0.52;
      ctx.beginPath();
      ctx.arc(mx + (farX - mx) * f, my + (farY - my) * f + fan, Math.max(1, hPx * (0.04 + 0.08 * f)), 0, Math.PI * 2);
      ctx.fill(); n++;
    }
  } else {
    const ahead = dirSign * hPx * 0.5;
    for (let i = 1; i <= 7; i++) {
      const f = i / 7, wob = Math.sin(now * 23 + i * 1.9 + (u.i | 0)) * hPx * 0.06;
      ctx.globalAlpha = 0.85 - f * 0.5;
      ctx.beginPath();
      ctx.arc(x + ahead * f + wob, y - hPx * 0.3 + (yGround - y + hPx * 0.3) * f, Math.max(1, hPx * (0.05 + 0.11 * f)), 0, Math.PI * 2);
      ctx.fill(); n++;
    }
  }
  ctx.restore();
  return n;
}

export function selfCheck() {
  const p = [];
  if (!armsOf('wardrake').breath || armsOf('wardrake').talons) p.push('the war-drake does not breathe');
  if (!armsOf('clockdrake').breath) p.push('the clockwork drake, which breathes fire on the quarter-hour, does not breathe');
  if (!armsOf('writwyrm').breath) p.push('the writ-wyrm does not breathe');
  if (!armsOf('djinn').breath) p.push('the djinn does not breathe');
  if (!armsOf({ fig: { kind: 2, name: 'dragon' } }).breath) p.push('a kind-2 dragon flyer does not carry breath');
  if (!armsOf({ mount: 'pegasus', fig: { kind: 2, breath: true } }).breath) p.push('a pegasus-breather fixture does not carry breath');
  if (!armsOf('roc').talons || armsOf('roc').breath) p.push('the roc has no talons');
  if (!armsOf('dread').talons) p.push('the hippogriff has no talons');
  if (armsOf('pegasus').breath || armsOf('pegasus').talons) p.push('the pegasus is armed with more than its rider');
  if (armsOf('courser') !== LANCE && (armsOf('courser').breath || armsOf('courser').talons)) p.push('a courser has a flyer\'s arms');
  if (armsOf({ fig: { kind: 0, name: 'Drake' } }).breath) p.push('an unmounted soldier named Drake falsely breathes fire');
  // the own wing
  const bf = { left: [{ i: 0, side: 'left', isCommander: true, fig: { kind: 5 }, men: 100, men0: 100, ax: 0, az: 0 }], right: [] };
  const roc = MOUNTS.find((m) => m.id === 'roc');
  const own = mountOwnWing(bf, roc, null);
  if (!own || own.mount !== 'roc' || !isFlyingUnit(own)) p.push('the rider\'s own wing on a Roc does not fly');
  const bf2 = { left: [{ i: 0, side: 'left', isCommander: true, fig: { kind: 0 }, men: 100, men0: 100 }], right: [] };
  if (mountOwnWing(bf2, roc, null)) p.push('a wing on foot was mounted');
  // airborne flying breathers: overfly, strafe, and field/breath bounds
  const fly = { i: 1, side: 'left', mount: 'djinn', fig: { kind: 5 }, men: 100, men0: 100, ax: 0, az: 0, order: 'move' };
  const dragon = { i: 4, side: 'left', fig: { kind: 2, name: 'dragon' }, men: 80, men0: 80, ax: 0, az: 0, order: 'move' };
  const foe = { i: 2, side: 'right', fig: { kind: 0, name: 'foot' }, men: 200, men0: 200, ax: 0, az: 1, order: 'hold', morale: 1 };
  if (!isFlyingUnit(fly) || !overflies(fly, foe)) p.push('a flying djinn on the move is caught by the foot under it');
  if (!isFlyingUnit(dragon) || !overflies(dragon, foe)) p.push('a kind-2 flying dragon on the move is caught by the foot under it');
  fly.order = 'attack';
  if (overflies(fly, foe)) p.push('an attacking flyer is not down among them');
  fly.order = 'move';
  const field = { units: [fly, foe], left: [fly], right: [foe], tacticalTime: 1, g: { extentX: 24, extentZ: 30 } };
  let dead = 0;
  for (let k = 0; k < 40; k++) { field.tacticalTime += 0.05; tick(field, 0.05, { kill: (uu, n) => { dead += n; uu.men -= n; } }); }
  if (!(dead > 0) || !(fly._breathLeft < BREATH_FOR) || fly._breathLeft < 0) p.push(`a flying breather over a company burnt nobody (${dead}) or broke breath bounds`);
  const dragonFoe = { i: 10, side: 'right', fig: { kind: 0, name: 'foot' }, men: 200, men0: 200, ax: 0, az: 1, order: 'hold', morale: 1 };
  const dragonField = { units: [dragon, dragonFoe], left: [dragon], right: [dragonFoe], tacticalTime: 1, g: { extentX: 24, extentZ: 30 } };
  let dragonDead = 0;
  for (let k = 0; k < 40; k++) { dragonField.tacticalTime += 0.05; tick(dragonField, 0.05, { kill: (uu, n) => { dragonDead += n; uu.men -= n; } }); }
  if (!(dragonDead > 0) || !(dragon._breathLeft < BREATH_FOR)) p.push(`a kind-2 dragon flyer over a company burnt nobody (${dragonDead}) or spent no breath`);
  const oobFly = { i: 9, side: 'left', mount: 'djinn', fig: { kind: 5 }, men: 100, men0: 100, ax: 40, az: -45, order: 'move', _breathLeft: 99 };
  tick({ units: [oobFly], left: [oobFly], right: [], tacticalTime: 1, g: { extentX: 24, extentZ: 30 } }, 0.05, {});
  if (oobFly.ax !== 24 || oobFly.az !== -30 || oobFly._breathLeft !== BREATH_FOR) p.push('flyer spatial or breath bounds were not clamped');
  // grounded walking wardrake: stays on the ground, burns infantry ahead in cone, spares behind & out-of-range
  const drake = { i: 5, side: 'left', mount: 'wardrake', fig: { kind: 5 }, men: 100, men0: 100, ax: 0, az: 0, heading: 0, dir: 1, order: 'attack' };
  const ahead = { i: 6, side: 'right', fig: { kind: 0, name: 'foot' }, men: 200, men0: 200, ax: 0, az: 2.5, order: 'hold', morale: 1 };
  const behind = { i: 7, side: 'right', fig: { kind: 0, name: 'foot' }, men: 200, men0: 200, ax: 0, az: -2.0, order: 'hold', morale: 1 };
  const far = { i: 8, side: 'right', fig: { kind: 0, name: 'foot' }, men: 200, men0: 200, ax: 0, az: 6.0, order: 'hold', morale: 1 };
  if (isFlyingUnit(drake)) p.push('a walking wardrake still claims flight');
  if (overflies(drake, ahead)) p.push('a walking wardrake overflies foot');
  const groundField = { units: [drake, ahead, behind, far], left: [drake], right: [ahead, behind, far], tacticalTime: 1 };
  let coneDead = 0;
  for (let k = 0; k < 40; k++) { groundField.tacticalTime += 0.05; tick(groundField, 0.05, { kill: (uu, n) => { coneDead += n; uu.men -= n; } }); }
  if (!(coneDead > 0) || ahead.men >= 200 || !(drake._breathLeft < BREATH_FOR) || drake._breathMode !== 'cone') {
    p.push(`a walking wardrake did not burn foot ahead (${coneDead})`);
  }
  if (behind.men !== 200 || far.men !== 200) p.push('the wardrake forward cone burnt a company behind or past 3 paces');
  const holdDrake = { i: 11, side: 'left', mount: 'wardrake', fig: { kind: 5 }, men: 100, men0: 100, ax: 0, az: 0, heading: 0, dir: 1, order: 'hold', inCombat: false, speedShown: 0 };
  const idleTarget = { i: 12, side: 'right', fig: { kind: 0, name: 'foot' }, men: 200, men0: 200, ax: 0, az: 2.0, order: 'hold', morale: 1 };
  tick({ units: [holdDrake, idleTarget], left: [holdDrake], right: [idleTarget], tacticalTime: 1 }, 0.05, { kill: (uu, n) => { uu.men -= n; } });
  if (idleTarget.men !== 200) p.push('a grounded drake holding still out of combat loosed its breath');
  setGroundCone(false);
  const coneMuted = groundConeOn();
  const mutedTick = tick({ units: [drake, ahead], left: [drake], right: [ahead], tacticalTime: 4 }, 0.05, {});
  setGroundCone(true);
  if (coneMuted || mutedTick !== 0 || !groundConeOn()) p.push('ground breath cone did not follow setGroundCone knob');
  // siege tear, liftPx, knob, and paintBreath canvas geometry (both grounded cone & overhead strafe)
  const S = { attacker: 'left', time: 0, emplacements: [{ kind: 'wall_ballista', name: 'a wall-walk ballista', x: 0, z: 0.5, hp: 20, hp0: 20, down: false }] };
  const talon = { i: 3, side: 'left', mount: 'roc', fig: { kind: 5 }, men: 100, men0: 100, ax: 0, az: 0, order: 'hold' };
  const field2 = { units: [talon], left: [talon], right: [], tacticalTime: 1, siege: S };
  for (let k = 0; k < 200 && !S.emplacements[0].down; k++) { field2.tacticalTime += 0.05; tick(field2, 0.05, {}); }
  if (!S.emplacements[0].down) p.push('a roc over a wall ballista did not tear it down in ten seconds');
  setSky(false);
  const skyMuted = skyOn();
  const lifted = liftPx(talon, 0, 40);
  setSky(true);
  if (skyMuted || !skyOn() || lifted !== 0 || !(liftPx(talon, 0, 40) > 40)) p.push('the lift does not follow the knob, or a roc is not drawn more than a man high off the ground');
  if (liftPx(drake, 0, 40) !== 0 || liftPx(foe, 0, 40) !== 0) p.push('a walking drake or man on foot is drawn in the air');
  if (!(liftPx(fly, 0, 40) > 0)) p.push('a levitating djinn is not drawn above the ground');
  let lines = 0, arcs = 0, fills = 0;
  const mockCtx = {
    save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {},
    lineTo() { lines++; }, arc() { arcs++; }, fill() { fills++; },
  };
  const coneMarks = paintBreath(mockCtx, drake, groundField.tacticalTime, 100, 200, 200, 40);
  if (!(coneMarks > 0) || lines === 0 || arcs === 0 || fills < 3) p.push('paintBreath did not draw the walking wardrake forward cone');
  const airMarks = paintBreath(mockCtx, fly, field.tacticalTime, 100, 140, 200, 40);
  if (!(airMarks > 0)) p.push('paintBreath did not draw an airborne flying breather strafe');
  if (paintBreath(mockCtx, drake, groundField.tacticalTime + 1, 100, 200, 200, 40) !== 0) p.push('paintBreath did not fade after BREATH_LINGER');
  // V1228_TALON_GRAB - a roc against foot seizes men (honest numbers, THE TOSS records); a paper-boned bat never grabs; braced points
  // deny it; the antlered peryton gores; setGrab(false) is 12.27
  {
    const mk = (i, side, mount, men, extra = {}) => Object.assign({ i, side, mount, fig: { kind: mount ? 5 : 0, name: mount || 'foot' }, men, men0: men, ax: 0, az: side === 'left' ? 0 : 1, order: side === 'left' ? 'attack' : 'hold', morale: 1 }, extra);
    const run = (mount, foeExtra = {}, secs = 12) => {
      const a = mk(20, 'left', mount, 24), f = mk(21, 'right', null, 300, foeExtra);
      const fb = { units: [a, f], left: [a], right: [f], tacticalTime: 0 };
      const H = { kill: (uu, n) => { uu.men = Math.max(0, uu.men - n); } };
      for (let k = 0; k < secs * 20; k++) { fb.tacticalTime += 0.05; tick(fb, 0.05, H); }
      return { a, f, fb, led: fb.skyLedger || {} };
    };
    const r = run('roc');
    if (!(r.led.grabbed > 0) || r.f.men !== 300 - r.led.grabbed || !(r.fb.tossed || []).some((p) => p.flyer === 20 && p.grab === 'hurl')) p.push(`a roc wing against foot did not seize and fling men honestly (grabbed ${r.led.grabbed}, foot ${r.f.men})`);
    if (!(r.f.morale < 1)) p.push('a company that watched its men carried off lost no nerve');
    const bat = run('giantbat');
    if (bat.led.grabbed) p.push('the paper-boned Dusk-Bat lifted a man');
    const sq = run('roc', { square: true });
    if (sq.led.grabbed || !(sq.led.denied > 0) || !(sq.a.men < 24)) p.push('braced points did not deny the grab and bloody the flyer');
    const per = run('peryton');
    if (!(per.fb.tossed || []).some((p) => p.gore)) p.push('the antlered peryton did not gore');
    setGrab(false); const off = run('roc'); setGrab(true);
    if (off.led.grabbed || !grabOn()) p.push('setGrab(false) did not restore 12.27');
    for (const id of Object.keys(TALON_GRAB)) if (!MOUNTS.find((m) => m.id === id)) p.push(`TALON_GRAB names a mount the stable lacks: ${id}`);
  }
  void traitsOf;
  return p;
}
