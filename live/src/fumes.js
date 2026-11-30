// ============================================================================
// THE FUMES — v11.75. Where the plane breathes, the field shows it.
//
// Douglas, 2026-10-22: "if there are poisonous fumes make those elaborate
// colored animations".
//
// ── WHAT THIS IS ──────────────────────────────────────────────────────────
// geodesy.js says what a plane's fumes are (slag-smoke over molten glass,
// marsh-breath out of an Umbral mire, the Governor's steam from its vents,
// chokedamp lying in the Caverns' low ground) and which of them are poison.
// This module finds the SOURCES on a field (read once off the ground, since
// the ground does not move) and draws the PLUMES: columns of glyphs that
// rise, sway and cycle through the plane's own ring of inks, brightest at
// the source and spent at the top, every frame a function of the field's
// own clock and nothing else, so the picture is the same for everybody who
// watches the same second.
//
// It is presentation, like battlefield.js: nothing here decides anything.
// `fumesAt` is the one reading the fight may ask (is this pace in poison?),
// and nothing asks it yet (breadcrumb v11.75).
//
//   sources(bf)              the fume sources on this field, cached on it
//   overlay(bf, cam, W, H)   the plumes, as plot cells
//   fumesAt(bf, x, z)        the fumes a pace stands in, or null
// ============================================================================

import { project } from './battlefield.js';
import { fumeInk } from './geodesy.js';

/** How many sources a field will carry at most, how far a plume rises, how many cells make one. */
export const PLUME = { most: 36, cells: 7, climb: 2.6, step: 2 };

function hash2(ix, iz, seed) {
  let h = Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263) + Math.imul(seed | 0, 1274126177);
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Whether a sample of the ground is where this kind of fume comes from. */
function breathes(F, s, roll) {
  if (!s) return false;
  switch (F.where) {
    case 'fluid': return !!s.water;
    // V1224_STEEP - low ground and vents by the terrain's lay where the ground brings one (steep heights are not the old 0..1 standing)
    case 'mire': return !!(s.mire || (s.water && (s.lay != null ? s.lay : s.h) < 0.22));
    // low ground on steep ground is the field's own lowest: under 2.2 field units (0.085 of the steep range) - the plain's hollows and the mire.
    // MEASURED (12.24 battery, v1175 gate 4): by the terrain's lay alone a plain (0.36) was never low and no plume drew.
    case 'low': return !s.water && (s.lay != null ? s.h < 0.085 : s.h < 0.3);
    case 'vent': return !s.water && (s.lay != null ? s.lay : s.h) > 0.7 && roll < 0.35;
    default: return false;
  }
}

/**
 * THE SOURCES. The field is walked on a lattice of PLUME.step paces; a cell that breathes keeps a source with
 * probability `rate` (the fume's own), thinned by hash so a dense marsh does not smother the picture. Cached.
 */
export function sources(bf) {
  if (!bf) return [];
  if (bf.fumeSources) return bf.fumeSources;
  const G = bf.ground, F = G && G.fumes;
  const g = bf.g || {};
  const out = [];
  if (G && F && typeof G.at === 'function') {
    const ex = (g.extentX || 24) - 1, ez = (g.extentZ || 30) - 1;
    for (let z = -ez; z <= ez; z += PLUME.step) {
      for (let x = -ex; x <= ex; x += PLUME.step) {
        const roll = hash2(x * 2, z * 2, bf.seed | 0);
        let s = null;
        try { s = G.at(x, z); } catch (_) { s = null; }
        if (!breathes(F, s, roll)) continue;
        if (hash2(x * 2 + 1, z * 2 + 1, bf.seed | 0) > F.rate) continue;
        out.push({ x: x + (roll - 0.5) * 1.2, z: z + (hash2(x, z, 77) - 0.5) * 1.2, h: s.h, k: roll });
        if (out.length >= PLUME.most) break;
      }
      if (out.length >= PLUME.most) break;
    }
  }
  bf.fumeSources = out;
  return out;
}

/** THE PLUMES. */
export function overlay(bf, cam, W, H) {
  const G = bf && bf.ground, F = G && G.fumes;
  if (!F) return [];
  const srcs = sources(bf);
  if (!srcs.length) return [];
  const relief = (bf.g && bf.g.relief) || 1;
  const t = bf.tacticalTime || 0;
  const out = [];
  const n = F.glyphs.length;
  for (const s of srcs) {
    const base = s.h * relief + 0.1;
    for (let k = 0; k < PLUME.cells; k++) {
      // each cell of the plume is at its own phase up the column, and the phases climb with time
      const phase = (t * F.rise * 0.25 + k / PLUME.cells + s.k) % 1;
      const y = base + phase * PLUME.climb * F.rise;
      const x = s.x + Math.sin(t * 1.3 + k * 0.9 + s.k * 6.28) * F.sway * (0.3 + phase);
      const z = s.z + Math.cos(t * 0.7 + k * 0.6 + s.k * 3.1) * F.sway * 0.3 * phase;
      const p = project(x, y, z, cam, W, H);
      if (!p) continue;
      const glyph = F.glyphs[(k + Math.floor(t * 2 + s.k * n)) % n];
      out.push({ sx: p.sx, sy: p.sy, depth: Math.max(0.05, p.depth - 2.6 - 0.4 * phase), ch: glyph, ink: fumeInk(F, phase), poison: !!F.poison });
    }
  }
  return out;
}

/** The fumes a pace stands in (within a pace and a half of a source), or null. */
export function fumesAt(bf, x, z) {
  const G = bf && bf.ground, F = G && G.fumes;
  if (!F) return null;
  for (const s of sources(bf)) if (Math.hypot(s.x - x, s.z - z) <= 1.5) return F;
  return null;
}

export function selfCheck() {
  const p = [];
  const F = { id: 't', where: 'fluid', poison: true, glyphs: ['a', 'b'], inks: ['#1', '#2', '#3'], rise: 1, sway: 1, rate: 1 };
  const bf = { seed: 5, g: { extentX: 10, extentZ: 10, relief: 1 }, ground: { fumes: F, at: (x, z) => ({ h: 0.1, water: x < 0 }) }, tacticalTime: 0 };
  const s = sources(bf);
  if (!s.length || s.some((q) => q.x > 1)) p.push('sources did not come from the fluid side');
  if (bf.fumeSources !== s) p.push('sources are not cached');
  if (!fumesAt(bf, s[0].x, s[0].z) || fumesAt(bf, 9, 9)) p.push('fumesAt is wrong');
  const cam = { x: 0, z: -14, h: 4, heading: 0, pitch: 0.4, fov: 1.0 };
  const a = overlay(bf, cam, 80, 24); bf.tacticalTime = 1.1; const b = overlay(bf, cam, 80, 24);
  if (!a.length || !b.length) p.push('the plumes did not draw');
  if (a.length && b.length && a[0].ink === b[0].ink && a[0].sy === b[0].sy) p.push('the plumes do not move');
  if (a.some((c) => !c.poison)) p.push('a poison plume forgot it was poison');
  return p;
}
