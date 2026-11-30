// tailspikes.js - V1234_TAIL_SPIKES: the Letter-of-Marque Manticore looses its tail spikes.
//
// Douglas, 2026-11-16: "build out that capability and those spikes are like spanish jinete javelins in medieval total war 1";
// "in keeping with that one AD&D statement that manticores fire spikes".
//
// The lore, confirmed (our own lore names no tail attack; the marque's blurb only jokes "a tail that is also licensed"):
//   - SRD 3.5 manticore: "With a snap of its tail, a manticore can loose a volley of six spikes as a standard action."
//   - 5e SRD manticore: it carries twenty-four tail spikes; used spikes regrow when it finishes a long rest.
// So on the field a marque wing carries 24 spikes, looses them six at a time, and they do NOT regrow inside a battle
// (a battle is no long rest): each field starts the quiver full, four volleys in all.
//
// How they fly, like a jinete's javelins (MTW): through the field's own volley loop, as the field's own javelin - kind
// 'javelin' (drawn as a javelin by the glyph field and the canvas), the javelin's reach (3.5 contacts), the javelin's bite
// (0.01 of the men aimed at, through the same rps, flyer and cover factors every shot meets) - so one rule serves the bow,
// the javelin and the spike, for both sides alike (any wing whose mount is the marque). Loosed on the move or at the halt,
// never once the wing is locked in melee (a jinete throws, then closes). Six darts fly a volley; the kill rides the first,
// as every volley's does.
//
// Not yet (12.34 midpoint): the spikes leaving from a drawn tail tip (the tail rig is owed); a skirmish AI that keeps
// the wing at javelin range and wheels away as MTW's jinetes do (the wing keeps its cavalry orders today).

import { mountEntryOf } from './mounttraits.js';

export const SPIKES = Object.freeze({
  mounts: Object.freeze(['marque']),   // the mounts whose own tail looses spikes
  perVolley: 6,                        // SRD 3.5: "a volley of six spikes"
  quiver: 24,                          // 5e SRD: "twenty-four tail spikes"
  reach: 3.5,                          // contacts: the field javelin's own (battlefield.shotRange)
  frac: 0.01,                          // the field javelin's own bite (battlefield's volley loop)
  reload: 2.6,                         // seconds: the field's own shooter reload
  ink: '#efe3c4',                      // bone
});

let ON = true;
/** The knob: off = 12.33 (no wing looses spikes). */
export function setTailSpikes(v) { ON = !!v; return ON; }

// V1246_TAIL_TIP (T3) - measured via KIT.tipOf(THREE, builtManticoreSnap): snapped tail tip sits at [0, 0.919, -0.181] in unit mount space
export const TAIL_TIP_SNAP = Object.freeze({ x: 0, y: 0.919, z: -0.181 });
let TIP_ON = true;
export function setTailTip(v) { TIP_ON = !!v; return TIP_ON; }
export function tailTipOn() { return TIP_ON; }

/** World-space origin of a manticore tail spike from the snapped tail tip (rotated by unit heading, elevated above back). */
export function tipOrigin(u, ox, oz, g) {
  const bx = (u && u.vx != null ? u.vx : (u && u.ax) || 0) + (ox || 0);
  const bz = (u && u.vz != null ? u.vz : (u && u.az) || 0) + (oz || 0);
  const manH = (g && g.manH) || 1.4;
  if (!TIP_ON || !u) return { x0: bx, z0: bz, y0: manH };
  const h = Number.isFinite(u.heading) ? u.heading : (u.dir < 0 ? Math.PI : 0);
  const mountScale = manH * 1.6 * 0.35;
  const rx = TAIL_TIP_SNAP.x * Math.cos(h) + TAIL_TIP_SNAP.z * Math.sin(h);
  const rz = -TAIL_TIP_SNAP.x * Math.sin(h) + TAIL_TIP_SNAP.z * Math.cos(h);
  return {
    x0: bx + rx * mountScale,
    z0: bz + rz * mountScale,
    y0: TAIL_TIP_SNAP.y * manH * 1.45,
  };
}

/** True when this wing rides a mount whose tail looses spikes. */
export function hasTailSpikes(u) {
  if (!ON || !u) return false;
  const e = mountEntryOf(u);
  return !!(e && SPIKES.mounts.includes(e.id));
}

/** Spikes left in the wing's quiver (a new field starts it full). */
export function spikesLeft(u) {
  return u && u._spikes != null ? u._spikes : SPIKES.quiver;
}

/**
 * The volley a spiked wing can loose now, in the shape battlefield's stage volley takes, or null:
 * not a spiked mount, locked in melee, or fewer than a volley's spikes left.
 */
export function volleyOf(u) {
  if (!hasTailSpikes(u) || u.inCombat || spikesLeft(u) < SPIKES.perVolley) return null;
  return {
    style: 'arc', glyph: '/', ink: SPIKES.ink, kind: 'javelin',
    naphtha: false, wildfire: false, name: 'tail spikes', variant: 'spike',
    reach: SPIKES.reach, frac: SPIKES.frac, reload: SPIKES.reload, still: false,
    darts: SPIKES.perVolley, spikes: true,
  };
}

/**
 * V1234_SPIKE_SKIRMISH - a marque wing with a volley's spikes left skirmishes as the field's shooters do (stands off at the
 * javelin's reach, looses, and closes once the quiver is spent), as MTW's jinetes throw before they charge.
 */
export function skirmishes(u) {
  return hasTailSpikes(u) && spikesLeft(u) >= SPIKES.perVolley;
}

/** Called by the volley loop when a spike volley has been loosed: the quiver falls by a volley. */
export function spent(u, now) {
  if (!u) return;
  u._spikes = spikesLeft(u) - SPIKES.perVolley;
  (u._spikeLog || (u._spikeLog = [])).push({ t: now, inCombat: !!u.inCombat });
}
