// ============================================================================
// FIELDMOUNTS - V1221_FIELD_MOUNTS (Riders 12.21, Claude Opus 5.5). Aura's item 2 (12.11): THE 3D MOUNTS OFF THE PANES.
//
// Douglas, 2026-11-13: "make the 3D total war battle representations the cavaliers would ride OFF the better 2D panes as a corrected
// extrapolation, so when a retinue guy or gal gets one of these they look correct riding around". Aura's recipe (AURA_BREADCRUMB_v12_11,
// its 12.12 item 2): for each of the 80 panes, the `mount-<class>` kit body (a per-mount body where one exists) + a tint sampled once
// from the pane (tools/mountpalette.py -> mountpalette.js) + the pane's one read as a decal; the `troop-horse` body seated at 0.74 h.
//
// On the Great Field a horseman's man is drawn as: the mount's 3D body, tinted; Aura's seated troop-horse rider in the unit's livery,
// hips at SEAT of the mount's height and feet hanging HANG of his own below (the cutscene's own seat, arcscenes.paintRider, so the two
// agree); then the mount's touches (spriteranks.mountFamilyOf: flame, horn, antlers, ghost) as the decal. The rider's OWN wing rides the
// rider's own mount (its class by arcscenes.classOf, its body by arcscenes.bodyFor, its tint from its pane); every other horse company
// rides the beast its sprite family names (horse, wolf, winged horse ... -> a kit class), in a natural coat.
// Until the 3D bodies are loaded (and always headless) paintMan returns false and the field draws its sprites exactly as before.
// ============================================================================
import { classOf, bodyFor, yawOf, isAliasBody } from './arcscenes.js';   // V1229_MOUNT_FACING; V1231_ALIAS_BODIES
import { MOUNT_RAMP } from './mountramp.js';   // V1229_CARD_RAMP - each card's tonal ramp
import * as WINGRIG from './wingrig.js';   // V1229_WING_RIG - Aura's winged body in its beat frame
import * as TRUEB from './truebodies.js';   // V1230_TRUE_BODIES - the winged mounts' own bodies, by their cards
import * as TAILSTRIKE from './tailstrike.js';   // V1235_TAIL_POSE
import * as TAILSPIKES from './tailspikes.js';   // V1235_TAIL_POSE - the manticore snaps its tail as it looses
import * as KIT from '../polyasset/forms/bodykit.js';   // V1235_TAIL_POSE - the pose names live on the shelf
import { MOUNT_PALETTE } from './mountpalette.js';
import { mountFamilyOf } from './spriteranks.js';
import { altitudeOf } from './mounttraits.js';   // V1226_FLYING_MOUNTS
import * as GEST from './gesturecore.js';   // V1239_POSE_MOUNTS - the cores' encoded postures, on the mount's own body

export const MARK = 'V1221_FIELD_MOUNTS';
let ON = true;
/** The knob: off is 12.20's sprites exactly. */
export function setFieldMounts(v) { ON = !!v; return ON; }
export function fieldMountsOn() { return ON; }

export const RIDER_ID = 'troop-horse';
export const SEAT = 0.74;            // the rider's hips at this share of the mount's height (V1210_RIDER_SEAT, Aura's troop-horse spec)
export const HANG = 0.42 * 0.75;     // the feet hang this share of the rider's height below his hips (arcscenes.paintRider)
export const RIDER_OF_MOUNT = 0.9;   // the seated rider's height against the mount's (arcscenes.paintRider: h * 0.9)
export const TINT_VALUE = 200;       // a pane's coat is mostly its shadow: a DARK coat is tinted by its HUE at this value, so no body goes black
export const GHOST_ALPHA = 0.62;

/** A sprite family (spriteranks) -> Aura's kit class. */
export const FAMILY_CLASS = Object.freeze({
  horse: 'horse', 'winged-horse': 'winged', 'winged-stag': 'winged', gryphon: 'winged', bat: 'winged', roc: 'winged',
  stag: 'beast', wolf: 'beast', boar: 'beast', cat: 'beast', spider: 'beast', beetle: 'beast', bear: 'beast', elephant: 'beast', aurochs: 'beast',
  drake: 'drake', wyrm: 'drake', lizard: 'drake', salamander: 'drake', naga: 'drake',
  construct: 'construct', engine: 'construct', eldritch: 'eldritch', void: 'eldritch', ghost: 'eldritch',
});
/** Natural coats for the companies' horses: bay, chestnut, grey, black, dun - one per company, by its index. */
export const COATS = Object.freeze(['#7a4a2a', '#8a5a32', '#9a948c', '#2e2a26', '#a88a5a']);

/** A dark colour lifted to its hue at TINT_VALUE (its brightest channel scaled up to v); a colour already that bright is kept. */
export function tintOf(hex, v = TINT_VALUE) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return null;
  const n = parseInt(m[1], 16), ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255], top = Math.max(1, ...ch), to = Math.max(v, top);
  return '#' + ch.map((c) => Math.max(0, Math.min(255, Math.round((c * to) / top))).toString(16).padStart(2, '0')).join('');
}

/** Any colour the field hands us (a tincture object {hex, fur, base}, #rgb, #rrggbb, rgb()) as #rrggbb, or null - paintCore's tint takes six hex digits only. */
export function hex6(c) {
  if (c && typeof c === 'object') c = c.fur ? c.base : (c.hex || c.base);   // a heraldic tincture object, painted as heraldry paints it
  const s = String(c || '').trim();
  let m = /^#([0-9a-f]{6})$/i.exec(s); if (m) return '#' + m[1].toLowerCase();
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s); if (m) return ('#' + m[1] + m[1] + m[2] + m[2] + m[3] + m[3]).toLowerCase();
  m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s); if (m) return '#' + [m[1], m[2], m[3]].map((v) => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('');
  return null;
}
/** What the painter met (bounded): the liveries it was handed, raw -> used; men drawn in 3D. A probe reads it; nothing decides on it. */
export const stats = { drawn: 0, liveries: {} };
/** A livery as a CSS colour: a tincture object -> its hex (heraldry's fur ? base : hex); any colour string as it is (a name stays a name). */
export function cssOf(c) { return c && typeof c === 'object' ? hex6(c) : (c || null); }

// V1229_CARD_RAMP - the rider's own mount on a KIT body wears its card's palette (its luminance through the card's ramp) instead of one
// multiplied colour; a per-mount body keeps its own colours, a company's horse its natural coat. Knob: setCardRamp(false) = 12.28.
let RAMP_ON = true;
export function setCardRamp(v) { RAMP_ON = !!v; return RAMP_ON; }
export function cardRampOn() { return RAMP_ON; }
const RAMPS = new Map();
/** A mount's card ramp as { key, rgb: [[r, g, b] ...] } darkest first, or null. */
export function rampOf(id) {
  if (!id) return null;
  if (RAMPS.has(id)) return RAMPS.get(id);
  const R = MOUNT_RAMP[id];
  const r = R && R.stops && R.stops.length >= 2 ? { key: id, rgb: R.stops.map((h) => { const n = parseInt(String(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }) } : null;
  RAMPS.set(id, r);
  return r;
}
/** V1229_WING_RIG - does Aura's rigged body draw this unit's wings (skyanim's 2D wings then step aside)? */
export function drawsWings(u) { return ON && WINGRIG.drawsWings(u); }
/** The mount a unit's men ride: { cls, id, body, tint, accent, touches, own, pane }; cached on the unit by its sprite spec and mount. */
export function mountOf(u, spec, ownMount = null) {
  if (!u || !spec || !spec.mounted) return null;
  const key = `${spec.key || ''}|${ownMount ? ownMount.id : ''}|${(u && u.mountId) || ''}|${TRUEB.trueBodiesOn() ? 'T' : ''}`;   // V1230_TRUE_BODIES
  if (u._fm && u._fm.key === key && u._fm.v.body) return u._fm.v;
  let v;
  if (ownMount) {
    const cls = classOf(ownMount), pal = MOUNT_PALETTE[ownMount.id] || null, fam = mountFamilyOf(ownMount) || {};
    const body = bodyFor(cls, ownMount.id), own = (body === 'mount-' + ownMount.id && !isAliasBody(body)) || TRUEB.isTrue(body);   // V1231_ALIAS_BODIES - an alias wears its card's colours, as a kit body   // a per-mount body is painted in its own colours; V1230_TRUE_BODIES - so is a true body (its card's)
    // the tint: none on a per-mount body; else the pane's SAMPLED coat lifted to its hue (it is mostly shadow); else the mount's own
    // designed colour (MOUNTS.color) as given; else a bay
    v = { cls, id: ownMount.id, body, tint: own ? null : pal ? tintOf(pal.coat) : (hex6(ownMount.color) || COATS[0]), accent: pal ? pal.accent : null,
      touches: { flame: !!fam.flame, horn: !!fam.horn, antlers: !!fam.antlers, ghost: !!fam.ghost }, own: true, pane: !!pal };
  } else {
    const fam = spec.mount || 'horse', cls = FAMILY_CLASS[fam] || classOf(fam);
    const t = spec.mountTouches || {};
    const tb = TRUEB.bodyForUnit(u, fam);   // V1230_TRUE_BODIES - a company's beast on its own body: its mountId's card, else its family's
    v = { cls, id: null, body: tb || bodyFor(cls, null), tint: tb ? null : COATS[Math.abs(u.i | 0) % COATS.length], accent: null,   // a natural coat, as it is (a black horse stays black)
      touches: { flame: !!t.flame, horn: !!t.horn, antlers: !!t.antlers, ghost: !!t.ghost }, own: false, pane: false };
  }
  u._fm = { key, v };
  return v;
}

/** The decal: the pane's one read over the mount's head and back (flame, horn, antlers), in its accent. Returns the marks drawn. */
export function paintDecal(ctx, fm, x, top, Hm, t = 0, k = 0) {
  const T = fm && fm.touches;
  if (!ctx || !T || !(T.flame || T.horn || T.antlers)) return 0;
  const ink = fm.accent || (T.flame ? '#ff7a2a' : '#efe6cf');
  const s = Math.max(1, Hm * 0.06);
  let n = 0;
  ctx.save();
  ctx.lineCap = 'round';
  if (T.flame) {   // the mane alight: three tongues that flicker
    for (let i = -1; i <= 1; i++) {
      const fl = 0.7 + 0.3 * Math.sin(t * 9 + k * 1.7 + i * 2.1);
      ctx.fillStyle = ink; ctx.globalAlpha = 0.85;
      const b = top + Hm * (1 - SEAT);   // the mount's back line (the seat): the mane and the croup alight
      ctx.beginPath(); ctx.moveTo(x + i * s * 1.6 - s * 0.6, b);
      ctx.quadraticCurveTo(x + i * s * 1.6, b - s * 3.2 * fl, x + i * s * 1.6 + s * 0.6, b); ctx.fill(); n++;
    }
  }
  if (T.horn) { ctx.strokeStyle = ink; ctx.globalAlpha = 1; ctx.lineWidth = Math.max(1, s * 0.5); ctx.beginPath(); ctx.moveTo(x, top + Hm * 0.06); ctx.lineTo(x, top - s * 2.6); ctx.stroke(); n++; }
  if (T.antlers) {
    ctx.strokeStyle = ink; ctx.globalAlpha = 1; ctx.lineWidth = Math.max(1, s * 0.4);
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x + sd * s * 0.5, top + Hm * 0.06); ctx.lineTo(x + sd * s * 1.8, top - s * 2.2);
      ctx.moveTo(x + sd * s * 1.2, top - s * 0.8); ctx.lineTo(x + sd * s * 2.6, top - s * 1.2); ctx.stroke(); n++;
    }
  }
  ctx.restore();
  return n;
}

/**
 * One mounted man at his projected feet (x, y); hPx is one man's height on screen there. MM is the model painter
 * (monstermodels: isReady, entryFor, paintCore). False - nothing drawn - until the mount's body is loaded: the field draws its sprite.
 */
// V1235_BODY_FACING - the knob (off = 12.34: every body faces straight across the field by its side)
let FACING_ON = true;
export function setBodyFacing(v) { FACING_ON = !!v; return FACING_ON; }

// V1226_FIXES_MOUNT_SCALE / V1227_FIELDMOUNT_ORDER_AND_SLOPE
// V1239_POSE_MOUNTS - the mount's body in its postures: gesturecore's DEFORM (the crude cores' encoded postures)
// on the high-detail mount body, by the mount family's plan and the wing's own beat. The wings already pose
// (wingrig), the tail poses (V1235); this is the body between them. Off = 12.38 (the body stands still).
let MOUNTPOSE = true;
export function setMountPose(v) { MOUNTPOSE = !!v; return MOUNTPOSE; }
export function mountPoseOn() { return MOUNTPOSE; }
export const FAMILY_PLAN = Object.freeze({ winged: 'winged', drake: 'serpent', serpent: 'serpent', wyrm: 'serpent' });
/** The mount body's deformation now: { rot, sx, sy, dy, plan, gesture, k } or null at rest. GEST is gesturecore. */
export function mountDeform(u, fm, t, GEST) {
  if (!MOUNTPOSE || !u || !GEST || !GEST.deformOf) return null;
  const cls = (fm && fm.cls) || '';
  const plan = FAMILY_PLAN[cls] || (((fm && fm.body) || '').includes('winged') || u._skyLifted ? 'winged' : 'quad');
  const T = GEST.TIMING[plan] || GEST.TIMING.quad;
  let g = null, k = 0;
  const loose = u.loosedAt == null ? Infinity : (t || 0) - u.loosedAt;
  if (loose >= 0 && loose < T.D) { g = plan === 'winged' ? 'dive' : plan === 'serpent' ? 'strike' : 'pounce'; k = GEST.envelope(T, loose); }
  else if (u.inCombat && u.clashTimer > 0) { const tt = u.clashTimer % T.period; if (tt < T.D) { g = plan === 'winged' ? 'dive' : plan === 'serpent' ? 'strike' : 'pounce'; k = GEST.envelope(T, tt); } }
  else if (u._skyLifted) { g = 'dive'; k = 0.35; }   // aloft and coming: pitched a little over, always
  if (!g || !(k > 0.01)) return null;
  return Object.assign({ plan, gesture: g, k }, GEST.deformOf(g, k));
}

export function paintMan(ctx, MM, fm, x, y, hPx, cam, u, livery, t = 0, k = 0, scale = 1) {
  if (!ON || !ctx || !fm || !fm.body || !MM || !MM.isReady || !MM.isReady() || !(hPx > 0)) return false;
  if (MM.loaded) {
    const mountIn = MM.loaded(fm.body), riderIn = MM.loaded(RIDER_ID);
    if (!mountIn || !riderIn) return false;
  }
  const sc = (scale > 0 && Number.isFinite(scale)) ? scale : 1;
  const flyAlt = (u && u._skyLifted) ? 0 : altitudeOf(u, t);
  if (flyAlt > 0) y -= flyAlt * hPx * sc * 0.28;   // V1227_SKY - the field lifts a flyer itself now; fallback air lift scales by showScale after !ON
  const e = MM.entryFor(fm.body);
  const Hm = hPx * sc * ((e && e.height) || 1.6);
  // V1235_BODY_FACING - the body faces where its unit faces (u.heading, the field's own atan2(dx, dz), turned as it wheels, charges
  // and runs), seen from where the camera is (cam.heading + PI). A unit with no heading keeps 12.34's side facing; at deploy the two
  // are equal (measured: 0.000000 rad), so nothing moves until a unit turns.
  const face = (FACING_ON && u && Number.isFinite(u.heading)) ? u.heading : ((u && u.dir < 0) ? Math.PI : 0);
  const heading = ((cam && cam.heading) || 0) + Math.PI - face;
  const pitch = (cam && cam.pitch) || 0.6;
  const alpha = fm.touches && fm.touches.ghost ? GHOST_ALPHA : 1;
  const frontLift = 0.09 + Math.min(0.22, (u && u._frontRise) || 0);   // V1226_FRONT_EDGES
  const camHeading = cam && cam.heading;
  const body = TRUEB.isTrue(fm.body) ? TRUEB.bodyFor(fm.body, u, k, t) : WINGRIG.bodyFor(MM, fm.body, u, k, t);   // V1229_WING_RIG - a winged body in the frame its mark is in (fold on the ground); V1230_TRUE_BODIES - a true body's own frames
  const ramp = RAMP_ON && fm.own && fm.id && fm.tint ? rampOf(fm.id) : null;   // V1229_CARD_RAMP - the card's palette on Aura's form
  let tailPose = null;   // V1235_TAIL_POSE - the drawn tail shows the strike, or the manticore's snap as the spikes leave
  const shown = u ? TAILSTRIKE.poseOf(u, t) : null;
  if (shown && KIT.TAIL_POSES) {
    if (shown.name === 'sweep') tailPose = Object.assign({}, KIT.TAIL_POSES.sweep, { phase: shown.phase });
    else if (shown.name === 'slapL') tailPose = KIT.TAIL_POSES.lashL;
    else if (shown.name === 'slapR') tailPose = KIT.TAIL_POSES.lashR;
    else if (shown.name === 'lash') tailPose = Object.assign({}, KIT.TAIL_POSES.rest, { wave: shown.phase, amp: 14 });
    else tailPose = KIT.TAIL_POSES.rest;
  } else if (u && TAILSPIKES.hasTailSpikes(u) && KIT.TAIL_POSES) {
    const loosed = (t || 0) - (u.loosedAt == null ? -9 : u.loosedAt);
    tailPose = loosed >= 0 && loosed < 0.6 ? KIT.TAIL_POSES.snap : KIT.TAIL_POSES.rest;
  }
  const mDef = mountDeform(u, fm, t, GEST);   // V1239_POSE_MOUNTS - the body in its posture; the rider seated through it
  if (!MM.paintCore(ctx, body, x, y, Hm, { heading: heading - yawOf(fm.body), pitch, tint: ramp ? null : fm.tint, ramp, alpha, slope: u && u._groundSlope, camHeading, frontLift, tailPose, rot: mDef ? mDef.rot : 0, sx: mDef ? mDef.sx : 1, sy: mDef ? mDef.sy : 1, dy: mDef ? mDef.dy : 0 })) return false;   // V1229_MOUNT_FACING - the body turned to its rider's way
  const Hr = Hm * RIDER_OF_MOUNT, feetY = y - SEAT * Hm + HANG * Hr + (mDef ? mDef.dy * Hm : 0);
  const lv = hex6(livery) || '#c9a86a';
  if (Object.keys(stats.liveries).length < 16) stats.liveries[String(livery)] = lv;
  MM.paintCore(ctx, RIDER_ID, x, feetY, Hr, { heading: heading - (MM.modelYaw ? MM.modelYaw(RIDER_ID) : 0), pitch, tint: lv, slope: u && u._groundSlope, camHeading, frontLift, rot: mDef ? mDef.rot * 0.7 : 0 });   // V1232_MODEL_FACING - the rider faces where his mount faces (he sat sideways); V1239_POSE_MOUNTS - and leans with its posture
  stats.drawn++;
  paintDecal(ctx, fm, x, y - Hm, Hm, t, k);
  return true;
}

export function selfCheck() {
  const p = [];
  if (tintOf('#271734') !== '#9658c8') p.push(`tintOf keeps the hue at value: ${tintOf('#271734')}`);
  const calls = [];
  const MM = { isReady: () => true, entryFor: () => ({ height: 1.6 }), paintCore: (c, id, x, y, H, o) => { calls.push({ id, x, y, H, o }); return true; } };
  const ctx = new Proxy({}, { get: (tt, kk) => (kk in tt ? tt[kk] : () => {}), set: (tt, kk, vv) => { tt[kk] = vv; return true; } });
  const u = { i: 2, dir: 1 };
  const fm = mountOf(u, { mounted: true, mount: 'horse', key: 'h' });
  if (!fm || fm.cls !== 'horse') p.push('a horse company does not ride a horse');
  else {
    const f2 = Object.assign({}, fm, { body: fm.body || 'mount-horse' });
    if (!paintMan(ctx, MM, f2, 100, 200, 20, { heading: 0, pitch: 0.6 }, u, '#336699')) p.push('paintMan drew nothing with a ready painter');
    const m = calls[0], r = calls[1];
    if (!m || !r || m.H !== 32 || r.id !== RIDER_ID || Math.abs(r.y - (200 - SEAT * 32 + HANG * 32 * RIDER_OF_MOUNT)) > 1e-9 || r.o.tint !== '#336699') p.push('the rider is not seated at 0.74 h in his livery');
    if (paintMan(ctx, { isReady: () => false }, f2, 0, 0, 10, {}, u, '#fff')) p.push('a painter not ready still drew');
  if (hex6({ hex: '#1F3C88' }) !== '#1f3c88' || hex6({ fur: true, base: '#ffffff', hex: '#000000' }) !== '#ffffff') p.push('hex6 does not read a tincture');
  if (hex6('#abc') !== '#aabbcc' || hex6('rgb(10, 20, 255)') !== '#0a14ff' || hex6('#336699') !== '#336699' || hex6('gold') !== null) p.push('hex6 does not normalise a livery');
  }
  return p;
}
