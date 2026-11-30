// beastfx.js - V1210_BEAST_FX (Riders 12.10, 12.08 §6b carried). THE TOSS and the Tier-1 wall effects; canvas only, never load-bearing.
//
// Douglas (2026-11-13): the Mûmakil of the Battle for Middle-earth games - "the Mumakil could toss soldiers large distances ... goring
// things and sending them in the air" - as the model for an Edge Beast closing on a company. Stale-internet sheet (BFME 1/2, 2004/06,
// and the Pelennor sequence it quotes): the beast WALKS THROUGH and the trample is the attack; men are flung continuously along its path,
// low forward-and-outward launches (30-60 deg), a clear hang at the top, 2-3 end-over-end tumbles, apogee ~1-1.5 beast-heights, distance
// 3-5 beast-lengths, no bounce, a dust puff, the field LITTERED along a line afterwards; survivors scatter and re-form (our flinch).
// What reads as scale is the men's ARCS and the littered line, not the beast's height - the kaiju clause's companion.
//
// NUMBERS come from beastdamage.TOSS and beastdamage.menLost; THE TOSS does not change how many die - killMarks still kills them - only
// where their corpse lands and what the eye sees on the way. `flingMarks(bf, u, n, beast)` is the wrapper; battlefield calls it in the
// melee where a company's partner is an Edge Beast, and in the beast's volley landing for a contact-style beast.
import * as BD from './beastdamage.js';
import * as STAGE from './monsterstage.js';
import * as MODELS from './monstermodels.js';   // V1212_GESTURE_CORES - THE TOSS's man is the human fall core when the renderer is up
import { FALL_CORE } from './gesturecore.js';
import * as BEASTFORMS from './beastforms.js';   // V1243_TOSS_SQUAD - which walking bodies throw, and what share
import * as SKYRUNS from './skyruns.js';         // V1243_TOSS_BUDGET / V1243_TOSS_AWE
import { isFlyingUnit } from './mounttraits.js';
/** V1243_TOSS_SQUAD - at most this many men in the air per body of a throwing squad; its bodies' throws this far apart (seconds). */
export const SQUAD_AIR = 1, SQUAD_STAGGER = 0.18, SQUAD_SPREAD = 0.35;
/** The unit that throws the men it kills: an Edge Beast (all of them, 12.10), or a walking body with a toss share. */
export function tosserOf(u) {
  let c = null;
  try { c = STAGE.cast(u); } catch (_) { c = null; }
  if (!c) return null;
  return c.edge || BEASTFORMS.tossShareOf(c) > 0 ? c : null;
}
function throwsOf(bf, n, share) { const x = n * share, k = Math.floor(x); return k + (rnd(bf, 0, 1) < x - k ? 1 : 0); }

export const MARK = 'V1210_BEAST_FX';
const G = 9.2;                           // field gravity, man-lengths/s^2 (tuned for 1.4-2.2 s flights)
const MAX_PARTICLES = 160;

/** Is fx on? Off headless (no document) and when the field prefers glyphs. */
export function prefersFx(bf) {
  if (typeof document === 'undefined') return false;
  if (bf && bf.g && bf.g.noFx) return false;
  return true;
}

/** The Edge Beast id of a unit, or null (monsterstage's cast). */
export function beastOf(u) {
  let c = null;
  try { c = STAGE.cast(u); } catch (_) { c = null; }
  return c && c.edge ? c : null;
}

function rnd(bf, a, b) { const r = (bf && typeof bf.rand === 'function') ? bf.rand() : Math.random(); return a + (b - a) * r; }

/**
 * Kill `n` men of `u` by the beast `beast` (a unit) - the same men killMarks would kill - but the ones within the airborne cap leave as
 * TOSSED MEN: particles that fly a ballistic arc away from the beast and lay their corpse where they land. Returns how many went airborne.
 * `kill(bf, u, n)` is battlefield's own killMarks, handed in to avoid a cycle.
 */
export function flingMarks(bf, u, n, beast, kill) {
  if (!(n > 0) || !u || u.men <= 0) return 0;
  const cast = tosserOf(beast);   // V1243_TOSS_SQUAD - an Edge Beast, or a walking squad that throws
  const fx = prefersFx(bf) && !!cast;
  if (!fx) { kill(bf, u, n); return 0; }
  bf.tossed = bf.tossed || [];
  const airborneNow = bf.tossed.filter((p) => p.beast === beast.i && !p.landed).length;
  const squad = !cast.edge, heads = Math.max(1, Math.min(12, cast.heads | 0));
  let airborne, gores;
  if (!squad) ({ airborne, gores } = BD.tossCount(n, airborneNow));   // an Edge Beast: every man within its cap, as 12.10
  else {
    const thrown = throwsOf(bf, n, BEASTFORMS.tossShareOf(cast));   // a squad throws its share of the men it kills
    const room = Math.max(0, Math.min(BD.TOSS.airborneCap, heads * SQUAD_AIR) - airborneNow);
    airborne = SKYRUNS.shownFor(bf, Math.min(thrown, room), airborneNow);   // V1243_TOSS_BUDGET
    gores = Math.floor(airborne / BD.TOSS.goreEvery);
  }
  const before = bf.corpses ? bf.corpses.length : 0;
  kill(bf, u, n);                                       // the number is unchanged; the corpses are laid where the men stood...
  const laid = bf.corpses ? bf.corpses.slice(before) : [];
  const menTall = cast.menTall || 6;
  const now = bf.tacticalTime || 0;
  const bx = beast.ax, bz = beast.az;
  // every man killed within the cap flies; a MARK that fell carries its corpse with it, a man beyond the marks that fell is a LOOSE
  // man (the field draws ~5 men per mark - he flies and leaves only dust); the marks' accounting is killMarks's, untouched
  const g = u.g || { file: 0.9, rank: 0.6 };
  let pushed = 0;
  for (let i = 0; i < airborne; i++) {
    const body = squad ? (i + (airborneNow | 0)) % heads : 0;   // V1243_TOSS_SQUAD - each throw is one body's, along the squad's front
    const lag = squad ? body * SQUAD_STAGGER : 0;
    const ox = squad ? bx + (body - (heads - 1) / 2) * SQUAD_SPREAD : bx;
    const c = laid[i] || null;
    const gore = i < gores;
    const sx = c ? c.x : u.ax + (rnd(bf, -1, 1)) * g.file * 2, sz = c ? c.z : u.az + (rnd(bf, -1, 1)) * g.rank * 2;
    if (!isFinite(sx) || !isFinite(sz)) continue;
    // ...and the tossed ones are picked up again and carried: launch away from the beast, forward of its path, the tusk-hook a fan
    let ang = Math.atan2(sz - bz, sx - ox);
    if (!isFinite(ang) || (sz === bz && sx === bx)) ang = (u.dir || 1) > 0 ? Math.PI / 2 : -Math.PI / 2;
    ang += rnd(bf, -0.6, 0.6);
    const lengths = BD.flingLengths(menTall, gore) * rnd(bf, 0.8, 1.15);
    const T = gore ? BD.TOSS.goreSeconds : rnd(bf, BD.TOSS.flightSeconds[0], BD.TOSS.flightSeconds[1]);
    const vy = gore ? G * T * 0.5 * 1.25 : G * T * 0.5;      // apogee at T/2; a gore goes higher and nearly straight up
    const dist = gore ? lengths * 0.5 : lengths;
    const p = {
      beast: beast.i, side: u.side, unit: u.i, ink: c ? c.ink : (u.side === 'left' ? '#6d3326' : '#3f4b5c'),
      x0: sx, z0: sz, x1: sx + Math.cos(ang) * dist, z1: sz + Math.sin(ang) * dist,
      born: now + lag, T, vy, gore, tumbles: Math.round(rnd(bf, BD.TOSS.tumbles[0], BD.TOSS.tumbles[1])), landed: false, corpse: c,
    };
    bf.tossed.push(p); pushed++;
    if (c) { c.born = now + lag + T; c.x = p.x1; c.z = p.z1; }   // the fall frames play where he LANDS, when he lands
  }
  if (pushed && isFlyingUnit(beast)) SKYRUNS.onToss(bf, beast, u, now);   // V1243_TOSS_AWE - a winged thrower is seen
  if (bf.tossed.length > MAX_PARTICLES) bf.tossed.splice(0, bf.tossed.length - MAX_PARTICLES);
  // a company that loses >= 25% to one toss volley takes a one-beat flinch
  if (u.men0 && n / u.men0 >= BD.TOSS.flinchAt) u._flinchUntil = now + 0.8;
  return squad ? pushed : bf.tossed.filter((p) => p.born === now && p.beast === beast.i).length;
}

/** Where a tossed man is at time `now`: { x, y (man-lengths up), z, k (0..1), rot } or null when done. */
export function tossedAt(p, now) {
  const k = Math.max(0, Math.min(1, (now - p.born) / p.T));
  if (k >= 1 && !p.landed) p.landed = true;
  const t = k * p.T;
  const y = Math.max(0, p.vy * t - 0.5 * G * t * t);
  return { x: p.x0 + (p.x1 - p.x0) * k, z: p.z0 + (p.z1 - p.z0) * k, y, k, rot: p.tumbles * Math.PI * 2 * k, land: k >= 1 };
}

/** Advance and sweep the tossed men; returns the live count. Called from the field tick (cheap). */
export function tick(bf, now) {
  if (!bf || !bf.tossed) return 0;
  for (let i = bf.tossed.length - 1; i >= 0; i--) {
    const p = bf.tossed[i];
    if (now - p.born > p.T + 0.8) bf.tossed.splice(i, 1);   // a beat of dust after landing, then the corpse mark takes over
  }
  return bf.tossed.length;
}

/**
 * Draw THE TOSS. `project(x, y, z)` -> { px, py, depth } or null (the field's own camera, handed in); `manPx(depth)` -> a man's height in px.
 * Draws: a shrinking ground shadow, the tumbling man (a rotated capsule in the side's ink), and a landing puff for 0.5 s.
 */
/** V1229_SKY_MASS - a clump of a levy mass in the air: a knot of up to five tumbling figures about one point. Returns 1 when drawn. */
function paintKnot(ctx, p, a, project, H) {
  const body = project(a.x, a.y, a.z);
  if (!body) return 0;
  const n = Math.max(2, Math.min(5, p.clump | 0)), h = H * 0.72;
  for (let i = 0; i < n; i++) {
    const ang = i * 2.4 + a.rot * 0.35, r = h * (i ? 0.34 : 0.08);
    const x = body.px + Math.cos(ang) * r, y = body.py + Math.sin(ang) * r * 0.6, rot = a.rot + i * 1.3;
    if (MODELS.paintCore(ctx, FALL_CORE, x, y + h * 0.45, h, { rot, tint: p.ink || null })) continue;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = p.ink || '#6d3326';
    ctx.fillRect(-h * 0.1, -h * 0.4, h * 0.2, h * 0.56);
    ctx.beginPath(); ctx.arc(0, -h * 0.5, h * 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  return 1;
}
export function paintTossed(ctx, bf, now, project, manPx) {
  if (!ctx || !bf || !bf.tossed || !bf.tossed.length) return 0;
  let drawn = 0;
  ctx.save();
  for (const p of bf.tossed) {
    if (now < p.born) continue;   // V1243_TOSS_SQUAD - his throw has not begun
    const a = tossedAt(p, now);
    const ground = project(a.x, 0, a.z);
    if (!ground) continue;
    const H = Math.max(3, manPx(ground.depth));
    if (!a.land) {
      // shadow shrinks with height
      const sh = Math.max(0.25, 1 - a.y / 9);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath(); ctx.ellipse(ground.px, ground.py, H * 0.22 * sh, H * 0.08 * sh, 0, 0, Math.PI * 2); ctx.fill();
      if (p.clump > 1 && paintKnot(ctx, p, a, project, H)) { drawn++; continue; }   // V1229_SKY_MASS - a clump of the crowd, not a man
      const body = project(a.x, a.y, a.z) || ground;
      if (MODELS.paintCore(ctx, FALL_CORE, body.px, body.py + H * 0.45, H, { rot: a.rot * (p.gore ? 0.6 : 1), tint: p.ink || null })) { drawn++; continue; }   // V1212_GESTURE_CORES - the fall core tumbles; the capsule below stands until it is in
      ctx.save();
      ctx.translate(body.px, body.py);
      ctx.rotate(a.rot * (p.gore ? 0.6 : 1));
      ctx.fillStyle = p.ink || '#6d3326';
      // a man: capsule torso + head, limbs loose (two short strokes)
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-H * 0.12, -H * 0.42, H * 0.24, H * 0.62, H * 0.1) : ctx.rect(-H * 0.12, -H * 0.42, H * 0.24, H * 0.62); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -H * 0.52, H * 0.11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = p.ink || '#6d3326'; ctx.lineWidth = Math.max(1, H * 0.07);
      ctx.beginPath(); ctx.moveTo(-H * 0.1, -H * 0.3); ctx.lineTo(-H * 0.34, -H * 0.1); ctx.moveTo(H * 0.1, -H * 0.3); ctx.lineTo(H * 0.3, -H * 0.42); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-H * 0.06, H * 0.2); ctx.lineTo(-H * 0.22, H * 0.46); ctx.moveTo(H * 0.06, H * 0.2); ctx.lineTo(H * 0.26, H * 0.4); ctx.stroke();
      ctx.restore();
    } else {
      const age = now - p.born - p.T;
      if (age < 0.5) {
        const r = H * (0.25 + age * 0.9);
        ctx.fillStyle = `rgba(160,140,110,${0.35 * (1 - age / 0.5)})`;
        ctx.beginPath(); ctx.ellipse(ground.px, ground.py, r, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    drawn++;
  }
  ctx.restore();
  return drawn;
}

// ---- TIER 1 wall effects - drawn over a 'beast' siege flight (siege.js already draws its glyph; this is the picture around it) ----
/** Draw the effect for a beast flight at interpolation k (0..1). `at(x, y, z)` projects to screen. <= 40 canvas calls each. */
export function paintBeastFlight(ctx, f, k, at, hPx) {
  if (!ctx || !f || f.kind !== 'beast') return false;
  const a = at(f.x0, 0.9, f.z0), b = at(f.x1, 0.9, f.z1);
  if (!a || !b) return false;
  ctx.save();
  const id = f.beast;
  if (id === 'oculant' || id === 'pyrelisk') {
    // a lidless-eye lance: core line + two haloes; the pyrelisk's thickens with its streak
    const w = Math.max(1.5, hPx * (0.08 + (id === 'pyrelisk' ? Math.min(0.2, (f.streak | 0) * 0.04) : 0)));
    for (const [lw, col] of [[w * 3.2, id === 'pyrelisk' ? 'rgba(255,215,106,0.18)' : 'rgba(176,122,224,0.18)'], [w * 1.8, id === 'pyrelisk' ? 'rgba(255,215,106,0.4)' : 'rgba(176,122,224,0.4)'], [w, '#ffffff']]) {
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
    }
    if (k > 0.6) { ctx.fillStyle = id === 'pyrelisk' ? 'rgba(255,140,60,0.5)' : 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(b.px, b.py, hPx * 0.25 * (k - 0.6) / 0.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (id === 'maulwyrm' || id === 'hoarlevian') {
    // a cone of 14 tongues from the mouth to the course, fire or frost
    const n = 14, fire = id === 'maulwyrm';
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), spread = (t - 0.5) * hPx * 1.6 * k;
      const ex = a.px + (b.px - a.px) * k, ey = a.py + (b.py - a.py) * k + spread * 0.35;
      ctx.strokeStyle = fire ? `rgba(255,${120 + Math.round(100 * t)},40,${0.55 - 0.3 * Math.abs(t - 0.5)})` : `rgba(${190 + Math.round(60 * t)},${230},255,${0.5 - 0.3 * Math.abs(t - 0.5)})`;
      ctx.lineWidth = Math.max(1, hPx * 0.06);
      ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.quadraticCurveTo(a.px + (ex - a.px) * 0.5 + spread * 0.5, a.py + (ey - a.py) * 0.5, ex, ey); ctx.stroke();
    }
  } else if (id === 'graveregal') {
    // a hurled grave-slab with a tumbling shadow
    const x = a.px + (b.px - a.px) * k, y = a.py + (b.py - a.py) * k - hPx * 2.2 * 4 * k * (1 - k);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(a.px + (b.px - a.px) * k, a.py + (b.py - a.py) * k, hPx * 0.3, hPx * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(x, y); ctx.rotate(k * Math.PI * 1.5); ctx.fillStyle = '#6f7a5a'; ctx.fillRect(-hPx * 0.28, -hPx * 0.18, hPx * 0.56, hPx * 0.36); ctx.restore();
  } else if (id === 'uncolossus') {
    // dust rings at the foot of the gate; the gate shakes (the caller jitters the wall sprite 3 frames on 'gate')
    const r = hPx * (0.4 + 1.6 * k);
    ctx.strokeStyle = `rgba(170,150,120,${0.5 * (1 - k)})`; ctx.lineWidth = Math.max(1, hPx * 0.08);
    ctx.beginPath(); ctx.ellipse(b.px, b.py, r, r * 0.35, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  return true;
}

/** Breach burst: rubble dots + a dust column that drifts with the wind. `at` projects; wind in [-1, 1]. */
export function paintBreachBurst(ctx, at, x, z, age, hPx, wind = 0) {
  if (!ctx || age > 2.5) return false;
  const p = at(x, 0.5, z); if (!p) return false;
  ctx.save();
  const k = age / 2.5;
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2, d = hPx * (0.3 + 1.4 * Math.sqrt(k));
    ctx.fillStyle = `rgba(120,110,95,${0.8 * (1 - k)})`;
    ctx.fillRect(p.px + Math.cos(ang) * d - 1.5, p.py - Math.abs(Math.sin(ang)) * d * 0.5 * (1 - k) - 1.5, 3, 3);
  }
  ctx.fillStyle = `rgba(190,175,150,${0.35 * (1 - k)})`;
  ctx.beginPath(); ctx.ellipse(p.px + wind * hPx * 2 * k, p.py - hPx * 2.2 * k, hPx * (0.5 + k), hPx * (0.8 + 1.2 * k), 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return true;
}

// ---- TIER 2 - lesser monsters, LESSER visuals, against troops and walls alike ------------------------------------------------
// Keyed off the data already in monsterstage.KIND_ATTACK: a volley carries its `name` ('the dart', 'the hex', ...), a melee contact
// its cast id. Each effect <= 20 canvas calls; a kind with no effect falls to the generic arc exactly as 12.07 drew it.
export const LESSER_VOLLEY = {
  'the dart': 'dart', 'the spear': 'spear', 'the hex': 'hex', 'the spit': 'javelin', 'the cinder': 'embers', 'the rime': 'frost',
  'the gloom': 'drain', 'the stone': 'dive', 'the chill': 'wail', 'the bolt': 'piston', 'the spark': 'drain', 'the paper': 'writ', 'the splash': 'engulf',
};
export const LESSER_CONTACT = { gnoll: 'lunge', wolf: 'rush', ogre: 'thump', bugbear: 'swing', beastman: 'slash', troglodyte: 'stench', vine: 'lash', beast: 'rush' };

/** Draw the Tier-2 effect for a nest volley `v` at interpolation k. Returns false when the kind has none (the generic arc stands). */
export function paintLesserVolley(ctx, v, k, at, hPx) {
  const fx = v && LESSER_VOLLEY[v.name];
  if (!ctx || !fx) return false;
  const a = at(v.x0, 0.9, v.z0), b = at(v.x1, 0.9, v.z1);
  if (!a || !b) return false;
  const x = a.px + (b.px - a.px) * k, y = a.py + (b.py - a.py) * k;
  const arcY = y - hPx * 1.6 * 4 * k * (1 - k);
  ctx.save();
  switch (fx) {
    case 'dart': ctx.strokeStyle = v.ink || '#9a9'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - hPx * 0.18, arcY + hPx * 0.06); ctx.lineTo(x + hPx * 0.18, arcY - hPx * 0.06); ctx.stroke(); break;   // a thin dart
    case 'spear': ctx.strokeStyle = v.ink || '#c9a86a'; ctx.lineWidth = Math.max(1, hPx * 0.06); ctx.beginPath(); ctx.moveTo(x - hPx * 0.35, arcY + hPx * 0.12); ctx.lineTo(x + hPx * 0.35, arcY - hPx * 0.12); ctx.stroke();
      if (k > 0.85) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(b.px, b.py, hPx * 0.2, 0, Math.PI * 2); ctx.fill(); } break;   // the shield-wall glint on landing
    case 'hex': ctx.fillStyle = `rgba(90,220,110,${0.25 + 0.2 * Math.sin(k * 30)})`; ctx.beginPath(); ctx.ellipse(b.px, b.py - hPx * 0.5, hPx * 1.2, hPx * 0.7, 0, 0, Math.PI * 2); ctx.fill(); break;   // the green flicker over the company
    case 'javelin': ctx.strokeStyle = v.ink || '#8fb'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - hPx * 0.25, arcY + hPx * 0.1); ctx.lineTo(x + hPx * 0.25, arcY - hPx * 0.1); ctx.lineTo(x + hPx * 0.12, arcY - hPx * 0.02); ctx.stroke(); break;   // a barbed head
    case 'embers': for (let i = 0; i < 7; i++) { const t = (i + 1) / 8; ctx.fillStyle = `rgba(255,${120 + i * 15},40,${0.7 * (1 - Math.abs(t - k))})`; ctx.fillRect(a.px + (b.px - a.px) * t * k - 1, (a.py + (b.py - a.py) * t * k) - hPx * 1.2 * 4 * t * k * (1 - t * k) - 1, 2.5, 2.5); } break;   // orange motes
    case 'frost': for (let i = 0; i < 6; i++) { ctx.fillStyle = `rgba(220,240,255,${0.6 * (1 - k * 0.5)})`; ctx.fillRect(x + (i - 3) * hPx * 0.12, y - hPx * 0.3 + Math.sin(i * 2.1 + k * 9) * hPx * 0.2, 2, 2); } break;   // white motes
    case 'drain': ctx.strokeStyle = 'rgba(220,220,255,0.45)'; ctx.lineWidth = 1; if (ctx.setLineDash) ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(a.px, a.py - hPx * 0.4); ctx.lineTo(b.px, b.py - hPx * 0.4); ctx.stroke(); break;   // a thin pale thread; the company dims
    case 'dive': { const sy = b.py - hPx * 4 * (1 - k); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(b.px, b.py, hPx * 0.5 * (0.4 + 0.6 * k), hPx * 0.16, 0, 0, Math.PI * 2); ctx.fill();   // the wing-shadow first
      ctx.strokeStyle = v.ink || '#ccd'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(b.px - hPx * 0.4, sy - hPx * 0.2); ctx.lineTo(b.px, sy); ctx.lineTo(b.px + hPx * 0.4, sy - hPx * 0.2); ctx.stroke(); break; }   // then the sprite drops
    case 'wail': ctx.strokeStyle = `rgba(170,170,190,${0.5 * (1 - k)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(a.px, a.py - hPx * 0.4, hPx * 2.5 * k + 0.01, hPx * 1.1 * k + 0.01, 0, 0, Math.PI * 2); ctx.stroke(); break;   // a grey ring expands
    case 'piston': ctx.fillStyle = v.ink || '#c0b090'; ctx.beginPath(); ctx.arc(x, arcY, Math.max(1.5, hPx * 0.1), 0, Math.PI * 2); ctx.fill();
      if (k > 0.85) { ctx.strokeStyle = 'rgba(255,230,160,0.6)'; ctx.beginPath(); ctx.moveTo(b.px - hPx * 0.3, b.py); ctx.lineTo(b.px + hPx * 0.3, b.py); ctx.stroke(); } break;   // a heavy bolt, a strike line
    case 'writ': ctx.translate(x, arcY); ctx.rotate(Math.sin(k * 12) * 0.6); ctx.fillStyle = '#eee6c8'; ctx.fillRect(-hPx * 0.14, -hPx * 0.1, hPx * 0.28, hPx * 0.2); break;   // a paper flutters; the company waits for its stamp
    case 'engulf': ctx.fillStyle = 'rgba(120,200,160,0.3)'; ctx.beginPath(); ctx.ellipse(k < 0.8 ? x : b.px, k < 0.8 ? arcY : b.py - hPx * 0.3, hPx * (0.3 + 0.5 * k), hPx * (0.25 + 0.3 * k), 0, 0, Math.PI * 2); ctx.fill(); break;   // a translucent blob slides over the front rank
    default: ctx.restore(); return false;
  }
  ctx.restore();
  return true;
}

/** Draw a Tier-2 melee contact effect `fx` (LESSER_CONTACT) at the contact point, age 0..0.6 s. */
export function paintLesserContact(ctx, fx, at, x, z, age, hPx, facing = 1) {
  if (!ctx || !fx || age > 0.6) return false;
  const p = at(x, 0.4, z); if (!p) return false;
  const k = age / 0.6;
  ctx.save();
  switch (fx) {
    case 'lunge': ctx.strokeStyle = `rgba(255,230,200,${0.7 * (1 - k)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.px - facing * hPx * 1.2 * (1 - k), p.py); ctx.lineTo(p.px, p.py); ctx.stroke();
      if (k > 0.5) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(p.px, p.py - hPx * 0.3, hPx * 0.12, 0, Math.PI * 2); ctx.fill(); } break;   // a dash + a bite flash
    case 'rush': for (let i = 0; i < 4; i++) { ctx.strokeStyle = `rgba(200,200,200,${0.5 * (1 - k)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.px - facing * hPx * (0.4 + i * 0.3), p.py + (i - 1.5) * hPx * 0.14); ctx.lineTo(p.px - facing * hPx * (0.1 + i * 0.3) * (1 - k), p.py + (i - 1.5) * hPx * 0.14); ctx.stroke(); } break;   // a wave of dash streaks
    case 'thump': for (let i = 1; i <= 2; i++) { ctx.strokeStyle = `rgba(170,150,120,${0.5 * (1 - k)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(p.px, p.py, hPx * (0.4 + 1.2 * k) * i * 0.6, hPx * (0.14 + 0.4 * k) * i * 0.6, 0, 0, Math.PI * 2); ctx.stroke(); } break;   // ground thump rings
    case 'swing': ctx.strokeStyle = `rgba(200,190,170,${0.8 * (1 - k)})`; ctx.lineWidth = Math.max(1.5, hPx * 0.08); ctx.beginPath(); ctx.arc(p.px, p.py - hPx * 0.4, hPx * 0.6, Math.PI * (1.1 + 0.6 * k), Math.PI * (1.4 + 0.6 * k)); ctx.stroke();
      if (k > 0.6) { ctx.fillStyle = `rgba(170,150,120,${0.4 * (1 - k)})`; ctx.beginPath(); ctx.ellipse(p.px, p.py, hPx * 0.5, hPx * 0.18, 0, 0, Math.PI * 2); ctx.fill(); } break;   // a short heavy arc, a dust puff
    case 'slash': ctx.strokeStyle = `rgba(220,60,60,${0.9 * (1 - k)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.px - hPx * 0.3, p.py - hPx * 0.7); ctx.lineTo(p.px + hPx * 0.3, p.py - hPx * 0.2); ctx.stroke(); break;   // a red short slash
    case 'stench': ctx.fillStyle = `rgba(150,180,90,${0.25 * (1 - k)})`; ctx.beginPath(); ctx.ellipse(p.px, p.py - hPx * 0.4 - hPx * 0.6 * k, hPx * (0.5 + 0.8 * k), hPx * (0.3 + 0.4 * k), 0, 0, Math.PI * 2); ctx.fill(); break;   // a green cloud rises
    case 'lash': ctx.strokeStyle = `rgba(90,160,70,${0.9 * (1 - k)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.px - facing * hPx * 1.2, p.py - hPx * 0.2); ctx.quadraticCurveTo(p.px - facing * hPx * 0.4, p.py - hPx * (1.2 - k), p.px, p.py - hPx * 0.3 * k); ctx.stroke(); break;   // a whip arc
    default: ctx.restore(); return false;
  }
  ctx.restore();
  return true;
}

/** Record a contact beat for a nest monster in melee (battlefield calls it; at most one per 0.8 s per unit). */
export function noteContact(bf, monsterU, foeU, now) {
  if (!monsterU || !foeU || beastOf(monsterU)) return false;   // an Edge Beast tosses instead
  let c = null; try { c = STAGE.cast(monsterU); } catch (_) { c = null; }
  const fx = c && (LESSER_CONTACT[c.id] || LESSER_CONTACT[String(c.id).replace(/men$/, 'man').replace(/s$/, '')] || LESSER_CONTACT[c.kind]);   // V1212_NEST_CONTACT - a warband's id is its species
  if (!fx || !prefersFx(bf)) return false;
  if (monsterU._lesserAt != null && now - monsterU._lesserAt < 0.8) return false;
  monsterU._lesserAt = now;
  (bf.lesser || (bf.lesser = [])).push({ fx, x: (monsterU.ax + foeU.ax) / 2, z: (monsterU.az + foeU.az) / 2, born: now, facing: monsterU.dir || 1 });
  if (bf.lesser.length > 60) bf.lesser.splice(0, bf.lesser.length - 60);
  return true;
}

/** Sweep contact beats older than 0.6 s. */
export function sweepLesser(bf, now) {
  if (!bf || !bf.lesser) return 0;
  for (let i = bf.lesser.length - 1; i >= 0; i--) if (now - bf.lesser[i].born > 0.6) bf.lesser.splice(i, 1);
  return bf.lesser.length;
}

function countingCtx() {
  const counts = { total: 0 };
  return new Proxy({ roundRect() { counts.total++; } }, {
    get(t, k) { if (k === 'counts') return counts; if (k in t) return t[k]; if (['fillStyle', 'strokeStyle', 'lineWidth', 'globalAlpha'].includes(k)) return undefined; return () => { counts.total++; }; },
    set() { return true; },
  });
}

export function selfCheck() {
  const p = [];
  const at = (x, y, z) => ({ px: x * 10, py: 100 - y * 10 - z, depth: 10 });
  for (const id of Object.keys(BD.WALL)) {
    const c = countingCtx();
    if (!paintBeastFlight(c, { kind: 'beast', beast: id, x0: 0, z0: 0, x1: 5, z1: 0, streak: 2 }, 0.7, at, 20)) p.push(`${id} flight did not paint`);
    else if (c.counts.total < 4 || c.counts.total > 60) p.push(`${id} flight drew ${c.counts.total} calls (want 4..60)`);
  }
  const c2 = countingCtx(); paintBreachBurst(c2, at, 0, 0, 0.5, 20, 0.3); if (c2.counts.total < 10) p.push('breach burst too thin');
  // Tier 2: every volley name and every contact kind draws, each within 20 calls; a man's arrow falls through (false)
  for (const name of Object.keys(LESSER_VOLLEY)) {
    const c = countingCtx();
    if (!paintLesserVolley(c, { name, x0: 0, z0: 0, x1: 4, z1: 0, ink: '#abc' }, 0.9, at, 20)) p.push(`Tier 2 volley '${name}' did not paint`);
    else if (c.counts.total > 20) p.push(`Tier 2 volley '${name}' drew ${c.counts.total} calls (cap 20)`);
  }
  if (paintLesserVolley(countingCtx(), { name: 'the arrow', x0: 0, z0: 0, x1: 4, z1: 0 }, 0.5, at, 20) !== false) p.push("a man's arrow must fall to the generic arc");
  for (const fx of new Set(Object.values(LESSER_CONTACT))) {
    const c = countingCtx();
    if (!paintLesserContact(c, fx, at, 1, 1, 0.4, 20, 1)) p.push(`Tier 2 contact '${fx}' did not paint`);
    else if (c.counts.total > 20) p.push(`Tier 2 contact '${fx}' drew ${c.counts.total} calls (cap 20)`);
  }
  // V1212_NEST_CONTACT - a warband in the press has its beat, not only a lone creature
  if (typeof document !== 'undefined') {
    const wb = { ax: 0, az: 0, dir: 1, species: 'gnolls', fig: { job: 'wing', name: 'gnolls' }, men: 40, men0: 40 }, foe = { ax: 0, az: 2, men: 50 };
    const b2 = { g: {}, lesser: [] };
    if (!noteContact(b2, wb, foe, 1) || b2.lesser[0].fx !== 'lunge') p.push('a gnoll warband in the press has no contact beat');
  }
  // a toss: 14 particles fly away from the beast and land beyond their launch
  const bf = { corpses: [], tacticalTime: 0, g: {} };
  const kill = (b, u, n) => { for (let i = 0; i < n; i++) b.corpses.push({ x: 2 + i * 0.1, z: 5, side: 'right', unit: 1, ink: '#333' }); u.men -= n; };
  const beast = { i: 9, ax: 0, az: 5, fig: { name: 'the Un-Colossus' } };
  const u = { men: 120, men0: 120 };
  const saveDoc = typeof document;
  const n = flingMarks(bf, u, 14, beast, kill);
  if (saveDoc === 'undefined') { if (n !== 0 || u.men !== 106) p.push('headless: flingMarks must just kill (no particles)'); }
  else {
    if (n !== 14 || u.men !== 106) p.push(`flingMarks: ${n} airborne, ${u.men} men (want 14, 106)`);
    const far = bf.tossed.filter((q) => Math.hypot(q.x1 - 0, q.z1 - 5) > Math.hypot(q.x0 - 0, q.z0 - 5) + 3).length;
    if (far < 12) p.push(`only ${far}/14 landed well beyond the beast`);
    const relaid = bf.tossed.filter((q) => q.corpse).every((q) => q.corpse.x === q.x1 && q.corpse.z === q.z1);
    if (!relaid) p.push('a tossed mark should lay its corpse where it lands');
    const a = tossedAt(bf.tossed[0], bf.tossed[0].T / 2); if (!(a.y > 1)) p.push('no apogee at mid-flight');
  }
  return p;
}
