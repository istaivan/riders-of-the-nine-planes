// ============================================================================
// MOUNTTRAITS — V1226_FLYING_MOUNTS (Riders 12.26).
// Single source of truth for mount flight, hover, wing type, altitude, stoop
// charge bonus, moat immunity, and anti-flyer counters across battlefield,
// tactics, fieldcraft, hillvigour, fortwater, fieldmounts, and siege.
// ============================================================================
import { MOUNTS } from './data.js';
import { evasionOf, overrunning } from './skywords.js';   // V1229_SKY_WORDS - the Dusk-Bat evades the bows; the Hippocampus's overrun is not caught
import { flightOf as dragonFlightOf } from './dragons.js';   // V1246_FLYING_DRAGONS - researched flying dragon species

export const MARK = 'V1226_FLYING_MOUNTS';

const BY_ID = new Map();
for (const m of MOUNTS) {
  if (!m || !m.id) continue;
  BY_ID.set(m.id.toLowerCase(), m);
  if (m.name) BY_ID.set(m.name.toLowerCase(), m);
}

const GROUND_DEFAULT = Object.freeze({
  mountId: null,
  flight: false,
  hover: false,
  wings: null,
  altitude: 0,
  stoop: 1.0,
  moatImmune: false,
  flyTags: Object.freeze([]),
});

// Walking drakes/wyrms/manticore unstamped from fallback regex so unstamped names stay grounded (wyvern/dragon remain for airborne beasts).
const FLY_NAME_RE = /\b(roc|griffon|gryphon|hippogriff|pegasus|peryton|wyvern|dragon|giantbat|djinn)\b/i;

function pickCandidates(u) {
  if (!u || typeof u === 'string') return u ? [u] : [];
  const f = u.fig || {};
  return [
    u.mountId,
    typeof u.mount === 'string' ? u.mount : (u.mount && u.mount.id),
    f.mountId,
    typeof f.mount === 'string' ? f.mount : (f.mount && f.mount.id),
    u.id,
    f.id,
    u.species,
    f.species,
    f.job,
    f.name,
    u.job,
    u.name,
  ];
}

/** Resolve the catalog entry in MOUNTS for an id, mount record, or unit object. */
export function mountEntryOf(ref) {
  if (!ref) return null;
  if (typeof ref === 'object' && ref.id && BY_ID.has(String(ref.id).toLowerCase()) && ref.gait != null) {
    return ref;
  }
  for (const c of pickCandidates(ref)) {
    if (!c) continue;
    const hit = BY_ID.get(String(c).trim().toLowerCase());
    if (hit) return hit;
  }
  return null;
}

/** Return normalized mount trait record { mountId, flight, hover, wings, altitude, stoop, moatImmune, flyTags }. */
// V1227_OWN_MOUNT - A wing DRAWN on a winged body flies: the sprite family the painter chose (spriteranks) is read too, so
// the picture and the fight agree. Derived directly on each call without a WeakMap cache, so live mountId/_sprite changes apply at once.
const FLY_FAMILY = new Set(['winged-horse', 'winged-stag', 'gryphon', 'bat', 'roc']);
const FAMILY_FLYER = Object.freeze({ mountId: null, flight: true, hover: false, wings: 'feathered', altitude: 2.2, stoop: 1.25, moatImmune: true, flyTags: Object.freeze(['winged']) });
const famOf = (u) => (u && u._sprite && u._sprite.spec && u._sprite.spec.mounted && u._sprite.spec.mount) || '';
// V1232_EDGE_HOVER - the edge beasts that leave the ground by their own form (12.32: the Oculant Tyrant floats; none is winged)
const EDGE_HOVER = Object.freeze({ oculant: Object.freeze({ mountId: null, flight: false, hover: true, wings: null, altitude: 1.2, stoop: 1.0, moatImmune: true, flyTags: Object.freeze(['floats']) }) });
let EDGE_HOVER_ON = true;
export function setEdgeHover(v) { EDGE_HOVER_ON = !!v; return EDGE_HOVER_ON; }
/** The edge beast a unit is, when its form leaves the ground (monsterstage's own rule: id/type/outsider, then the name). */
export function edgeHoverOf(u) {
  if (!EDGE_HOVER_ON || !u || typeof u !== 'object') return null;
  const f = u.fig || u, id = f.id || f.type || f.outsider || null;
  if (id && EDGE_HOVER[id]) return EDGE_HOVER[id];
  if (f.glyph === '\u0398' || /oculant/i.test(String(f.name || ''))) return EDGE_HOVER.oculant;
  return null;
}
export function traitsOf(ref) {
  if (!ref) return GROUND_DEFAULT;
  let v = traitsRaw(ref);
  if (typeof ref === 'object' && !v.flight && !v.hover && FLY_FAMILY.has(famOf(ref))) v = FAMILY_FLYER;
  if (typeof ref === 'object' && !v.flight && !v.hover) { const eh = edgeHoverOf(ref); if (eh) v = eh; }   // V1232_EDGE_HOVER
  return v;
}
function traitsRaw(ref) {
  const entry = mountEntryOf(ref);
  if (entry) {
    return {
      mountId: entry.id,
      flight: !!entry.flight,
      hover: !!entry.hover,
      wings: entry.wings || null,
      altitude: Number(entry.altitude) || 0,
      stoop: Number(entry.stoop) || 1.0,
      moatImmune: !!(entry.moatImmune || entry.flight || entry.hover),
      flyTags: Array.isArray(entry.flyTags) ? entry.flyTags : [],
    };
  }
  const df = dragonFlightOf(ref);
  if (df) return df;   // V1246_FLYING_DRAGONS - wyvern, amphiptere, true dragon fly; drake/wyrm/lindworm stay grounded
  const f = (typeof ref === 'object' && ref.fig) || {};
  const kind = f.kind != null ? f.kind : (typeof ref === 'object' ? ref.kind : null);
  const label = String(f.job || f.species || f.name || (typeof ref === 'string' ? ref : ref.job || ref.name || ''));
  const explicitFly = Boolean(
    typeof ref === 'object' && (
      ref.flight || ref.fly || f.flight || f.fly || f.wings || kind === 2 || kind === 'flyers'
    )
  );
  if (explicitFly || FLY_NAME_RE.test(label)) {
    return {
      mountId: null,
      flight: true,
      hover: false,
      wings: f.wings || 'feathered',
      altitude: Number(f.altitude || (typeof ref === 'object' && ref.altitude) || 2.2),
      stoop: Number(f.stoop || (typeof ref === 'object' && ref.stoop) || 1.25),
      moatImmune: true,
      flyTags: ['winged'],
    };
  }
  return GROUND_DEFAULT;
}

/** Resolve effective mount traits for a unit with an optional army/rider fallback mount id. */
export function resolveUnitMount(u, fallbackMountId = null) {
  const own = traitsOf(u);
  if (own.mountId || own.flight || own.hover) return own;
  if (fallbackMountId) return traitsOf(fallbackMountId);
  return GROUND_DEFAULT;
}

export function isFlyingUnit(u) {
  return !!traitsOf(u).flight;
}

export function isHoverUnit(u) {
  return !!traitsOf(u).hover;
}

/** Smooth hovering/wing-beat vertical lift in field units for render offsets (0 for ground units). */
export function altitudeOf(u, t = 0) {
  const tr = traitsOf(u);
  if (!tr.flight && !tr.hover) return 0;
  const phase = ((t || 0) * 3.1) + (((u && u.i) || 0) * 1.7);
  const bob = Math.sin(phase) * 0.12;
  const base = tr.altitude > 0 ? tr.altitude : (tr.hover ? 0.45 : 2.2);
  return Math.max(0.15, base + bob);
}

/** Dive/stoop melee bonus when an airborne unit strikes a ground target. */
export function stoopBonus(att, def) {
  const tr = traitsOf(att);
  if (!tr.flight || isFlyingUnit(def)) return 1;
  const speedRatio = att && att.speedShown != null
    ? Math.max(0, Math.min(1, att.speedShown / 4.8))
    : (att && (att.order === 'attack' || att.order === 'move') ? 0.85 : 0.45);
  return 1 + Math.max(0, (tr.stoop || 1.25) - 1) * (0.45 + 0.55 * speedRatio);
}

/** True if the unit clears wet/dry moats and burning fluids by flight or hover. */
export function moatImmune(u) {
  const tr = traitsOf(u);
  return !!(tr.flight || tr.hover || tr.moatImmune);
}

/** Anti-flyer counter multiplier when non-flyers shoot or brace against airborne targets. */
export function flyerCounterMultiplier(att, def, inMelee = true) {
  if (!isFlyingUnit(def) || isFlyingUnit(att)) return 1;
  const f = (att && att.fig) || {};
  const txt = `${f.job || ''} ${f.name || ''} ${att && att.role || ''}`;
  const isRanged = !inMelee || !!f.ranged || /\b(archer|bow|crossbow|sling|rifle|musket|shot|arbalester)\b/i.test(txt);
  if (isRanged) return 1.18 * evasionOf(def);   // V1229_SKY_WORDS - "impossible to catch": the Dusk-Bat takes half
  const isBracedSpear = !!(att && (att.square || /\b(spear|pike|halberd|glaive)\b/i.test(txt)));
  if (isBracedSpear) return overrunning(def) ? 0.90 : 1.12;   // V1229_SKY_WORDS - "unstoppable once it runs": the points do not catch it
  return 0.90;
}

export function selfCheck() {
  const problems = [];
  if (MOUNTS.length !== 96) problems.push(`expected 96 MOUNTS, got ${MOUNTS.length}`);
  let flyers = 0, hovers = 0;
  for (const m of MOUNTS) {
    if (typeof m.flight !== 'boolean' || typeof m.hover !== 'boolean' || typeof m.moatImmune !== 'boolean') {
      problems.push(`${m.id}: missing explicit flight/hover/moatImmune booleans`);
    }
    if (m.flight) flyers++;
    if (m.hover) hovers++;
  }
  // V1227_DRAKES_WALK: 7 walking drakes/wyrms + marque manticore unstamped from 24 flyers -> 16 flyers remain (djinn keeps flight+hover).
  if (flyers < 15) problems.push(`expected >= 15 flyers, got ${flyers}`);
  if (hovers < 3) problems.push(`expected >= 3 hoverers, got ${hovers}`);
  if (isFlyingUnit('courser') || moatImmune('courser')) problems.push('courser should not fly or ignore moats');
  for (const fid of ['pegasus', 'griffon', 'roc', 'djinn', 'hippocampus']) {
    if (!isFlyingUnit(fid) || !moatImmune(fid)) problems.push(`${fid} did not resolve as flying + moatImmune`);
  }
  for (const gid of ['wardrake', 'tariff', 'consignment', 'escrowdrake', 'writwyrm', 'clockdrake', 'firedwyrm', 'marque']) {
    if (isFlyingUnit(gid) || moatImmune(gid)) problems.push(`${gid} should walk grounded (not fly or ignore moats)`);
  }
  for (const raw of ['feral drake', 'ash wyrm', 'iron manticore']) {
    if (isFlyingUnit({ fig: { name: raw } })) problems.push(`unstamped ${raw} label should not fly via FLY_NAME_RE`);
  }
  if (!isHoverUnit('djinn') || !isFlyingUnit('djinn') || !moatImmune('djinn')) {
    problems.push('djinn should retain levitating flight + hover + moatImmune');
  }
  if (!isFlyingUnit({ _sprite: { spec: { mounted: true, mount: 'roc' } } })) {
    problems.push('winged sprite family (roc) should fly via FLY_FAMILY');
  }
  const mutU = { mountId: 'courser' };
  if (isFlyingUnit(mutU)) problems.push('courser unit should start grounded');
  mutU.mountId = 'roc';
  if (!isFlyingUnit(mutU)) problems.push('mutated mountId should update without stale WeakMap cache');
  if (isFlyingUnit('shallowscob') || !moatImmune('shallowscob')) problems.push('shallowscob should hover-skim moats without flight');
  if (!(altitudeOf('roc', 0) > 2)) problems.push('roc altitude should be > 2');
  const atkFly = { mountId: 'griffon', order: 'attack', fig: {} };
  const groundFoot = { fig: { kind: 0, name: 'foot' } };
  const bow = { fig: { kind: 4, ranged: true, name: 'archers' } };
  if (!(stoopBonus(atkFly, groundFoot) > 1.2)) problems.push('griffon stoopBonus too low');
  if (!(flyerCounterMultiplier(bow, atkFly, false) > 1.1)) problems.push('ranged anti-flyer counter missing');
  return problems;
}
