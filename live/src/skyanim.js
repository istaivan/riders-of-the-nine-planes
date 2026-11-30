// skyanim.js - V1228_SKY_ANIM (Riders 12.28, Claude Opus 5.5, 2026-11-15): how a flyer MOVES and how its wings SIT. Canvas only.
//
// Douglas, 2026-11-15: the stills showed no flyer "flapping wings or attacking"; "take cues from ... open source flight sim[s]", "build
// animation model grafts"; then "align [the wing shape] with clues ... from their cross-indexed 2D unit card from the mount selections";
// "procedurally connect their wings with procedural connectors to their mount torso"; "for the 5 missing ones from the 17, train their
// 5 imaginary procedurals off guesses from the aggregate of the 12"; "build improvised 3D skeletons of all 17 from their cards ... take
// the 3D creature models as an aggregate from everything Aura gave you, as the interpolation source".
//
// THE MOTION (public technique, written fresh): a sine beat, the two wings mirrored, each mark its own phase and a +-12 % rate (a Godot
// 4.5 procedural bird); climb hard, glide in spells (a FlyingHome devlog, a Niagara bird study); bank into a turn with a wobble (a
// Three.js boids flight sim); the stoop at a grab; marks under 6 px skip the beat (the Godot devlog's LOD).
// THE SKELETONS (SKELETONS below): one per mount, improvised - joints as fractions of the mount body AS DRAWN. The body proportions are
// MEASURED from Aura's GLBs (_out/claude-v1228/measure_bodies.py, logs/bodies.txt: 66 models): the mount kit's back line averages 0.73
// of its height; mount-winged's is 0.67 and its top profile has NO wing peak (the kit was modelled wingless - why it reads as a horse);
// Aura's winged creature 'sky' carries its back at 0.89 (the bird-front proportion the eagle-fronted mounts take for a future rig).
// The LOOKS are read off each mount's card (assets/mount-<id>.webp, looked at: _out/claude-v1228/flyer_cards.png, hover_cards.png).
// The five without wings in their words get IMAGINED appendages (guess: true), sized from the aggregate of the twelve looks.
// When Aura's rigged bodies land (docs/AURA_FIRST_WING_SKELETONS.md) a body with its own 'flap' clip draws its own wings and this layer
// steps aside for it.
import { traitsOf, isFlyingUnit, mountEntryOf } from './mounttraits.js';
import { armsOf } from './skyfight.js';
import { auraShow } from './scaledoctrine.js';

export const MARK = 'V1228_SKY_ANIM';
let ON = true;
export function setSkyAnim(v) { ON = !!v; return ON; }
export function skyAnimOn() { return ON; }

// MEASURED body proportions of the models the field draws (logs/bodies.txt): back = the top of the back line / height; tall = the
// model's height in men (models.json). The wing root and its connector sit at the withers, on that back line.
export const BODY = Object.freeze({
  'mount-winged': { back: 0.67, tall: 1.7 }, 'mount-horse': { back: 0.74, tall: 1.6 }, 'mount-beast': { back: 0.90, tall: 1.8 },
  'mount-drake': { back: 0.58, tall: 1.5 }, 'mount-eldritch': { back: 0.70, tall: 1.7 }, 'mount-kelpie': { back: 0.76, tall: 1.6 },
});
export const KIT_BACK = 0.73;   // the aggregate of the mount kit, for a body this table does not name

// The twelve, from their cards. span = wing span in drawn-mount heights; prim = primaries (feathered) or fingers (membrane); hold =
// how high the wings sit at rest (+ raised, - folded low), as the card shows them; body = the coat the connector is drawn in.
// The five, IMAGINED from the aggregate of the twelve (mean span 1.39, mean 5.4 primaries, mean alpha 0.87), in their cards' colours,
// in forms their own words allow: none of them has a wing in its words.
const L = (o) => Object.freeze(o);
export const SKELETONS = Object.freeze({
  pegasus:      L({ kind: 'feathered', body: '#eef4fb', base: '#f4f8ff', edge: '#a8e6ff', span: 1.45, prim: 6, hold: 0.35, alpha: 0.95, card: 'white horse, great wings raised high, cyan-edged' }),
  peryton:      L({ kind: 'feathered', body: '#24142e', base: '#2a1838', edge: '#b07ae0', span: 1.25, prim: 5, hold: -0.25, alpha: 0.95, glow: '#b07ae0', card: 'violet-black stag, glowing antlers, dark wings folded low' }),
  dread:        L({ kind: 'feathered', body: '#8a3a1c', base: '#7a3c18', edge: '#e0a040', span: 1.30, prim: 5, hold: 0.05, alpha: 0.95, card: 'golden eagle head, red-gold barding, brown-gold wing' }),
  giantbat:     L({ kind: 'membrane', body: '#1c2230', base: '#2a2238', edge: '#36d0d6', span: 1.30, prim: 4, hold: 0.30, alpha: 0.92, card: 'dark bat-hound, purple membrane with a cyan rim, raised' }),
  griffon:      L({ kind: 'feathered', body: '#b07a1a', base: '#9a6418', edge: '#e8b830', span: 1.35, prim: 5, hold: 0.10, alpha: 0.95, card: 'gold lion-eagle' }),
  roc:          L({ kind: 'feathered', body: '#2b374c', base: '#2b374c', edge: '#8fc4f0', span: 1.55, prim: 6, hold: 0.15, alpha: 0.95, bolt: '#bfe6ff', card: 'storm-blue plumage veined with lightning' }),
  sable:        L({ kind: 'feathered', body: '#2f2d32', base: '#2f2d32', edge: '#8a8a90', span: 1.30, prim: 5, hold: 0.05, alpha: 0.95, card: 'charcoal plumage, silver collar and chevron' }),
  tourney:      L({ kind: 'feathered', body: '#704b29', base: '#704b29', edge: '#d8b060', span: 1.30, prim: 5, hold: 0.10, alpha: 0.95, card: 'tawny griffon, blue-and-gold tabard' }),
  bondedroc:    L({ kind: 'feathered', body: '#2b364f', base: '#2b364f', edge: '#8aa0c8', span: 1.50, prim: 6, hold: 0.10, alpha: 0.95, card: 'blue-grey roc, silver cuff' }),
  aurelsown:    L({ kind: 'feathered', body: '#ce964e', base: '#ce964e', edge: '#ffe6a0', span: 1.45, prim: 6, hold: 0.30, alpha: 0.92, glow: '#ffd27a', card: 'glowing moon-gold horse' }),
  nullroc:      L({ kind: 'feathered', body: '#8eaee5', base: '#8eaee5', edge: '#dfeaff', span: 1.50, prim: 6, hold: 0.10, alpha: 0.55, card: 'pale ice-blue, wispy, translucent' }),
  lastcavalier: L({ kind: 'feathered', body: '#704f2b', base: '#704f2b', edge: '#c9a040', span: 1.40, prim: 5, hold: 0.20, alpha: 0.95, card: 'golden barding, red plume' }),
  hippocampus:  L({ kind: 'fins', guess: true, body: '#2fae94', base: '#2fae94', edge: '#8ff0d6', span: 0.83, prim: 5, hold: -0.10, alpha: 0.75, card: 'teal sea-horse, scaled coil; "swims through solid air": pectoral fins, not wings' }),
  djinn:        L({ kind: 'smoke', guess: true, body: '#5a2a16', base: '#5a2a16', edge: '#ff7a2a', span: 1.25, prim: 3, hold: 0.20, alpha: 0.60, card: 'ember horse veined with fire; "not ridden so much as negotiated with": smoke trails' }),
  betweenbeast: L({ kind: 'ghost', guess: true, body: '#6e86c8', base: '#6e86c8', edge: '#dfe8ff', span: 1.39, prim: 5, hold: 0.10, alpha: 0.40, card: 'blue-grey lightning horse; "between two places": the wings of both places, half there' }),
  chordling_m:  L({ kind: 'ribbon', guess: true, body: '#7a6ee8', base: '#7a6ee8', edge: '#e6e0ff', span: 2.20, prim: 5, hold: 0, alpha: 0.70, card: 'violet wave-maned horse; "everywhere along its own length": a standing ribbon' }),
  shallowscob:  L({ kind: 'spray', guess: true, body: '#2f6e6a', base: '#bfe9ff', edge: '#c99a50', span: 0.55, prim: 5, hold: 0, alpha: 0.80, card: 'teal-grey cob flecked with gold; "walks on water": spray at the hooves, no wings' }),
});

/** Wing beats a second by the body: membrane flutters, a heavy feathered body beats slow and deep; a fin ripples, smoke drifts. */
export function beatRate(tr, weight, kind) {
  if (kind === 'fins') return 1.6;
  if (kind === 'smoke' || kind === 'ribbon') return 0.5;
  if ((tr && tr.wings === 'membrane') || kind === 'membrane') return 3.4;
  return Math.max(0.8, 2.0 - 1.0 * Math.max(0, (weight || 1) - 0.6));
}
const hash01 = (a, b) => { let h = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h % 10000) / 10000; };

/** The improvised skeleton of the mount a unit sits (by its stable id; a kind-2 flyer with no id borrows a look from its arms). */
export function skeletonOf(u) {
  const me = mountEntryOf(u);
  if (me && SKELETONS[me.id]) return SKELETONS[me.id];
  const tr = traitsOf(u);
  if (!tr || !tr.flight || !tr.wings || tr.wings === 'levitate') return null;
  const A = armsOf(u) || {};
  return { kind: tr.wings === 'membrane' ? 'membrane' : 'feathered', body: A.ink || '#8a8a90', base: A.ink || '#8a8a90', edge: '#f0f0f0', span: 1.39, prim: 5, hold: 0.1, alpha: 0.87, guess: true };
}

/** The pose of one mark at time t: { beat -1..1, glide 0..1, bank rad, rate, kind } or null when it has no air-appendage. */
export function wingPose(u, k, t) {
  if (!ON || !u) return null;
  const tr = traitsOf(u);
  if (!tr || (!tr.flight && !tr.hover)) return null;
  const S = skeletonOf(u);
  if (!S) return null;
  const A = armsOf(u) || {};
  const jitter = 0.88 + 0.24 * hash01(u.i, k);
  let rate = beatRate(tr, A.weight, S.kind) * jitter;
  const phase0 = hash01(k, u.i) * Math.PI * 2;
  const sinceGrab = u._grabAt != null ? t - u._grabAt : Infinity;
  let glide = 0;
  if (sinceGrab >= 0 && sinceGrab < 0.35) glide = 1;
  else if (sinceGrab >= 0.35 && sinceGrab < 1.2) rate *= 1.6;
  else if (u.order === 'move' || u.order === 'attack') {
    const spell = Math.sin(t * 0.55 + phase0);
    glide = spell > 0.55 ? Math.min(1, (spell - 0.55) / 0.25) : 0;
  } else rate *= 0.8;
  const beat = Math.sin(t * rate * Math.PI * 2 + phase0) * (1 - glide) + glide * 0.35;
  const h = u.heading != null ? u.heading : 0;
  const dh = u._animHeading != null ? Math.atan2(Math.sin(h - u._animHeading), Math.cos(h - u._animHeading)) : 0;
  u._animHeading = h;
  u._animBank = Math.max(-0.35, Math.min(0.35, (u._animBank || 0) * 0.85 + dh * 2.5));
  return { beat, glide, bank: u._animBank + 0.04 * Math.sin(t * 1.3 + phase0), rate, kind: S.kind, t, phase0 };
}

/** The stoop: the share of its lift a flyer is drawn at - 1, dipping to 0.35 at a grab and climbing back over 1.2 s. */
export function liftScale(u, t) {
  if (!ON || !u || u._grabAt == null) return 1;
  const s = t - u._grabAt;
  if (s < 0 || s > 1.2) return 1;
  return s < 0.35 ? 1 - 0.65 * (s / 0.35) : 0.35 + 0.65 * ((s - 0.35) / 0.85);
}

/** The withers on screen: y of the wing root over the mark's feet (x, y), from the body's measured back line and the drawn scale. */
export function withersY(y, hPx, bodyId = 'mount-winged') {
  const B = BODY[bodyId] || { back: KIT_BACK, tall: 1.6 };
  const show = (() => { try { return auraShow(); } catch (_) { return 1 / 3; } })();
  return y - B.back * B.tall * show * hPx;
}

function shoulder(ctx, S, x, ry, mH, s, tipY) {   // THE CONNECTOR: the shoulder mass from the torso's back line to the wing's leading edge
  ctx.fillStyle = S.body;
  ctx.beginPath();
  ctx.moveTo(x + s * mH * 0.05, ry + mH * 0.08);
  ctx.quadraticCurveTo(x + s * mH * 0.16, ry - mH * 0.10 + (tipY - ry) * 0.12, x + s * mH * 0.34, ry - mH * 0.04 + (tipY - ry) * 0.18);
  ctx.lineTo(x + s * mH * 0.30, ry + mH * 0.10);
  ctx.closePath();
  ctx.fill();
}

// V1235_WINGS_VIEW - the knob (off = 12.34: the wings always spread across the screen, as if seen from behind)
let VIEW_ON = true;
export function setWingsView(v) { VIEW_ON = !!v; return VIEW_ON; }
// V1247_WINGS_DEPTH - split 2D procedural wings into far (-1, behind body) and near (+1, in front of body, lower) passes by view angle
let DEPTH_ON = true;
export function setWingsDepth(v) { DEPTH_ON = !!v; return DEPTH_ON; }
export function wingsDepthOn() { return DEPTH_ON; }
/** V1235_WINGS_VIEW - how much of the span shows from a view angle (0 = seen from behind or in front: all of it; side-on: 0.22). */
export function viewFore(view) { return (!VIEW_ON || !Number.isFinite(view)) ? 1 : Math.max(0.22, Math.abs(Math.cos(view))); }
/** Draw one mark's air-appendage. (x, y) = feet as drawn (lifted); hPx = a man's height there. Returns strokes.
 *  V1235_WINGS_VIEW / V1247_WINGS_DEPTH - view = cam.heading - face; only = 0 both (12.46), -1 far/behind pass, +1 near/front pass. */
export function paintWings(ctx, u, k, t, x, y, hPx, view, only = 0) {
  if (!ON || !ctx || !(hPx > 0)) return 0;
  const pose = wingPose(u, k, t);
  if (!pose) return 0;
  const S = skeletonOf(u);
  const mH = hPx * (BODY['mount-winged'].tall) * (() => { try { return auraShow(); } catch (_) { return 1 / 3; } })();   // the drawn mount's height
  const ry0 = withersY(y, hPx);
  const span = mH * S.span * viewFore(view);   // V1235_WINGS_VIEW - side-on, the wings point at and away from the camera
  const lod = hPx < 6;
  const beat = lod ? 0.2 : pose.beat;
  const lift = (beat + S.hold) * span * 0.5;
  const split = !!(DEPTH_ON && VIEW_ON && only && Number.isFinite(view));
  const sinV = Number.isFinite(view) ? Math.sin(view) : 0;
  const cosV = Number.isFinite(view) ? Math.cos(view) : 1;
  const oblique = Math.abs(sinV) >= 0.15;
  if (only > 0 && (!split || !oblique || S.kind === 'ribbon')) return 0;
  ctx.save();
  ctx.globalAlpha = S.alpha;
  ctx.lineWidth = Math.max(0.6, mH * 0.035);
  ctx.strokeStyle = 'rgba(10,12,16,0.5)';
  let drawn = 0;
  if (S.glow) { ctx.shadowColor = S.glow; ctx.shadowBlur = Math.max(2, mH * 0.25); }
  // V1247_WINGS_DEPTH: loop anatomical wings wSide (-1 left, +1 right); in camera frame rx = wSide*cos(view), rz = wSide*sin(view) (negative rz = nearer)
  for (const wSide of [-1, 1]) {
    const isNear = oblique && (wSide * sinV < 0);
    if (split && oblique && S.kind !== 'ribbon' && (isNear !== (only > 0))) continue;
    const s = (DEPTH_ON && VIEW_ON && Number.isFinite(view) && S.kind !== 'ribbon') ? ((wSide * cosV) >= 0 ? 1 : -1) : wSide;
    const depth = (DEPTH_ON && VIEW_ON && oblique && S.kind !== 'ribbon') ? (isNear ? 1 : -1) * Math.abs(sinV) * mH * 0.10 : 0;
    const ry = ry0 + depth;
    const tipX = x + s * span, tipY = ry - lift - s * pose.bank * span * 0.45;
    const wrX = x + s * span * 0.45, wrY = ry - lift * 0.55 - s * pose.bank * span * 0.2;
    if (S.kind === 'feathered' || S.kind === 'membrane' || S.kind === 'ghost') {
      const reps = S.kind === 'ghost' ? 2 : 1;
      for (let r = 0; r < reps; r++) {
        const dx = r ? s * mH * 0.18 : 0, dy = r ? -mH * 0.12 : 0;   // the ghost: both places' wings, half there
        if (S.kind !== 'ghost') shoulder(ctx, S, x, ry, mH, s, tipY);
        ctx.fillStyle = S.base;
        ctx.beginPath();
        ctx.moveTo(x + s * mH * 0.30 + dx, ry - mH * 0.02 + dy);
        ctx.lineTo(wrX + dx, wrY + dy);
        ctx.lineTo(tipX + dx, tipY + dy);
        if (S.kind === 'membrane') {
          for (let f = 1; f <= S.prim; f++) {
            const fx = x + s * span * (1 - f * 0.18) + dx, fy = ry + mH * 0.30 - lift * (1 - f * 0.2) * 0.4 + dy;
            ctx.quadraticCurveTo(fx + s * span * 0.07, fy - mH * 0.14, fx, fy);
          }
        } else {
          for (let f = 1; f <= S.prim; f++) {
            const fx = tipX - s * span * f * (0.6 / S.prim) + dx, fy = tipY + mH * (0.16 + f * 0.05) + dy;
            ctx.lineTo(fx + s * span * 0.04, fy - mH * 0.08);
            ctx.lineTo(fx, fy);
          }
        }
        ctx.lineTo(x + s * mH * 0.30 + dx, ry + mH * 0.12 + dy);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = S.edge; ctx.beginPath(); ctx.moveTo(x + s * mH * 0.30 + dx, ry - mH * 0.02 + dy); ctx.lineTo(wrX + dx, wrY + dy); ctx.lineTo(tipX + dx, tipY + dy); ctx.stroke();   // the leading edge in the card's edge colour
        ctx.strokeStyle = 'rgba(10,12,16,0.5)';
        if (S.bolt && !lod) { ctx.strokeStyle = S.bolt; ctx.beginPath(); ctx.moveTo(wrX, wrY + mH * 0.05); ctx.lineTo((wrX + tipX) / 2 - s * mH * 0.06, (wrY + tipY) / 2 + mH * 0.12); ctx.lineTo((wrX + tipX) / 2 + s * mH * 0.08, (wrY + tipY) / 2 + mH * 0.04); ctx.lineTo(tipX - s * span * 0.1, tipY + mH * 0.14); ctx.stroke(); ctx.strokeStyle = 'rgba(10,12,16,0.5)'; }   // the Tempest's veins
        drawn++;
      }
    } else if (S.kind === 'fins') {   // pectoral fins rippling along their rays, swept back from the torso's side
      ctx.fillStyle = S.base;
      ctx.beginPath(); ctx.moveTo(x + s * mH * 0.18, ry + mH * 0.05);
      for (let f = 0; f <= S.prim; f++) {
        const a = f / S.prim, wave = Math.sin(pose.t * pose.rate * Math.PI * 2 + pose.phase0 + a * 2.2) * mH * 0.12;
        ctx.lineTo(x + s * (mH * 0.18 + span * (0.4 + 0.6 * Math.sin(a * Math.PI))), ry - lift * 0.3 + a * mH * 0.55 + wave);
      }
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = S.edge; ctx.stroke(); drawn++;
    } else if (S.kind === 'smoke') {   // three smoke wisps per side, drifting, lit at the edge
      for (let w = 0; w < S.prim; w++) {
        const d = Math.sin(pose.t * 0.9 + w * 1.7 + s) * mH * 0.15;
        ctx.strokeStyle = w === 0 ? S.edge : S.base; ctx.lineWidth = Math.max(1, mH * (0.12 - w * 0.03));
        ctx.beginPath(); ctx.moveTo(x + s * mH * 0.15, ry);
        ctx.bezierCurveTo(x + s * span * 0.4, ry - lift - mH * 0.3 + d, x + s * span * 0.8, ry - lift * 0.5 + d, x + s * span * (0.9 + w * 0.08), ry + mH * 0.2 + d);
        ctx.stroke(); drawn++;
      }
    } else if (S.kind === 'spray') {   // spray at the hooves where it walks the water's skin
      ctx.fillStyle = w0(S, s); for (let d = 0; d < S.prim; d++) { const a = d / S.prim; ctx.beginPath(); ctx.arc(x + s * span * (0.3 + a), y - mH * (0.15 + 0.3 * Math.sin(a * Math.PI + pose.t * 3)), Math.max(0.8, mH * 0.03), 0, Math.PI * 2); ctx.fill(); }
      drawn++;
    } else if (S.kind === 'ribbon' && s === 1) {   // one standing ribbon along its length, its wave fixed in space, its phase slow
      ctx.strokeStyle = S.base; ctx.lineWidth = Math.max(1, mH * 0.12);
      ctx.beginPath();
      for (let i = 0; i <= 16; i++) { const a = i / 16; const px = x - span * 0.5 + span * a, py = ry - mH * 0.1 + Math.sin(a * Math.PI * 3 + pose.t * 0.8) * mH * 0.18; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.stroke(); ctx.strokeStyle = S.edge; ctx.lineWidth = Math.max(0.5, mH * 0.03); ctx.stroke(); drawn += 2;
    }
  }
  ctx.restore();
  return drawn;
}
function w0(S, s) { return s < 0 ? S.base : S.edge; }   // the Cob's spray: water on one side, its gold flecks on the other

export function selfCheck() {
  const p = [];
  const mk = (mount, kind = 5) => ({ i: 3, side: 'left', mount, fig: { kind }, men: 120, men0: 120, order: 'hold', heading: 0 });
  const roc = mk('roc'), bat = mk('giantbat'), djinn = mk('djinn'), hippo = mk('hippocampus'), foot = { i: 6, side: 'right', fig: { kind: 0, name: 'foot' }, men: 300, men0: 300, order: 'hold' };
  if (Object.keys(SKELETONS).length !== 17) p.push(`SKELETONS holds ${Object.keys(SKELETONS).length} mounts, not the 17 that fly or hover`);
  if (Object.values(SKELETONS).filter((S) => S.guess).length !== 5) p.push('the five imagined appendages are not marked as guesses');
  if (!wingPose(roc, 0, 1) || !wingPose(djinn, 0, 1) || wingPose(foot, 0, 1) !== null) p.push('a roc and the djinn have an air-appendage, a man on foot does not');
  if (!(beatRate(traitsOf(bat), 0.6) > beatRate(traitsOf(roc), 0.81))) p.push('a membrane bat does not beat faster than a roc');
  { const a = wingPose(roc, 0, 2).beat, b = wingPose(roc, 1, 2).beat; if (Math.abs(a - b) < 1e-6) p.push('two marks of one wing beat in unison'); }
  { roc._grabAt = 5; if (!(liftScale(roc, 5.35) < 0.4) || liftScale(roc, 6.5) !== 1 || wingPose(roc, 0, 5.1).glide !== 1) p.push('the stoop at a grab: the lift does not dip and recover, or the wings are not held'); roc._grabAt = null; }
  if (!(withersY(100, 30) < 100 && withersY(100, 30) > 100 - 30)) p.push('the withers are not on the mount\'s back between its feet and a man\'s height');
  let strokes = 0;
  const ctx = { save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() { strokes++; }, quadraticCurveTo() { strokes++; }, bezierCurveTo() { strokes++; }, arc() { strokes++; }, closePath() {}, fill() {}, stroke() {} };
  if (paintWings(ctx, roc, 0, 1, 100, 100, 30) < 2 || paintWings(ctx, hippo, 0, 1, 100, 100, 30) < 2 || paintWings(ctx, foot, 0, 1, 100, 100, 30) !== 0 || !(strokes > 20)) p.push('paintWings did not draw a roc\'s wings and the hippocampus\'s fins, or drew on a man on foot');
  {   // V1235_WINGS_VIEW - side-on the drawn span is at most 0.3 of the span seen from behind; from behind and with no view it is 12.34's
    const ext = (view) => { let lo = 1e9, hi = -1e9; const c = { save() {}, restore() {}, beginPath() {}, closePath() {}, fill() {}, stroke() {}, arc() {},
      moveTo(px) { lo = Math.min(lo, px); hi = Math.max(hi, px); }, lineTo(px) { lo = Math.min(lo, px); hi = Math.max(hi, px); },
      quadraticCurveTo(a, b, px) { lo = Math.min(lo, px); hi = Math.max(hi, px); }, bezierCurveTo(a, b, c2, d, px) { lo = Math.min(lo, px); hi = Math.max(hi, px); } };
      paintWings(c, roc, 0, 1, 100, 100, 30, view); return hi - lo; };
    const back = ext(0), none = ext(undefined), side = ext(Math.PI / 2), front = ext(Math.PI);
    if (!(back > 0) || Math.abs(back - none) > 1e-9 || Math.abs(front - back) > 1e-9 || !(side <= 0.35 * back)) p.push(`V1235_WINGS_VIEW: span behind ${back}, none ${none}, front ${front}, side ${side}`);
    setWingsView(false); const offSide = ext(Math.PI / 2); setWingsView(true);
    if (Math.abs(offSide - back) > 1e-9) p.push('setWingsView(false) did not restore the 12.34 span side-on');
  }
  setSkyAnim(false); const off = wingPose(roc, 0, 1); const offOn = skyAnimOn(); setSkyAnim(true);
  if (off !== null || offOn || !skyAnimOn()) p.push('setSkyAnim(false) did not hide the wings');
  return p;
}
