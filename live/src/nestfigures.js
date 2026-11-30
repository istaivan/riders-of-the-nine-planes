// ============================================================================
// NEST FIGURES — v11.92 (V1192_NEST_FIGURES). The nest peoples' own forms.
//
// Douglas (2026-10-21, ROADMAP pinboard V1159_SOON_NEST_FIGURES): the
// individual soldiers of the nonhuman nest peoples should be their own
// forms in a Total War battle, not the human company mesh; the human
// peoples (brigands, reavers, hill-clans, deserters, cinderfolk, rimefolk —
// the red city among them) stay on the human forms.
//
// The survey corrected the premise: nest bands never reach a battlefield
// (they clash as numbers); the one nest→field road is the non-lopsided nest
// siege. Species is threaded nest → wing → fig → unit at four existing
// passthroughs (game.js openNestSiege/openSiege, cutaway wingFigure,
// battlefield buildSide), and read here as u.species. The painters below are
// called from Game.paintArticulatedSoldiers on BOTH paint paths (sprite
// sheet first, articulated skeleton as fallback): scale rides the projected
// height, wings/tail paint behind the body, ears/horns over the helm.
// Allegiance colour never moves: livery stays the house's; only the
// silhouette is the people's own. Nothing here draws from the seeded stream.
// ============================================================================

import { SPECIES, SPECIES_BY_ID } from './nests.js';

export const MARK = 'V1192_NEST_FIGURES';

/** Every people exactly one class; humans keep the human mesh untouched. */
export const SPECIES_CLASS = {
  kobolds: 'small', goblins: 'small', boggarts: 'small', gloamkin: 'small',
  gnolls: 'hunched', bugbears: 'hunched', beastmen: 'hunched', hobgoblins: 'hunched',
  ogres: 'tall',
  lizardfolk: 'tailed', troglodytes: 'tailed',
  skyreavers: 'winged',
  brigands: 'human', reavers: 'human', hillclans: 'human',
  deserters: 'human', cinderfolk: 'human', rimefolk: 'human',
};

const SCALE = { small: 0.72, hunched: 1.02, tall: 1.45, tailed: 0.95, winged: 1.0, human: 1.0 };
const WIDTH = { small: 0.9, hunched: 1.12, tall: 1.2, tailed: 1.0, winged: 1.0, human: 1.0 };

export function classOf(speciesId) {
  return SPECIES_CLASS[speciesId] || 'human';
}

/** Height multiplier for a field unit (1 for men; safe on anything). */
export function scaleOf(u) {
  return SCALE[classOf(u && u.species)] || 1;
}

/** Breadth multiplier (glyph-cell width on the far field). */
export function widthOf(u) {
  return WIDTH[classOf(u && u.species)] || 1;
}

/** The form to paint for a unit, or null for the human mesh as-is. */
export function formOf(u) {
  const id = u && u.species;
  if (!id) return null;
  const cls = classOf(id);
  if (cls === 'human') return null;
  const sp = SPECIES_BY_ID[id] || {};
  return { id, cls, scale: SCALE[cls] || 1, ink: sp.ink || '#c9a86a', glyph: sp.glyph || null };
}

/** Wings and tail, behind the body. py is the feet; phase drives the sway. */
export function paintBack(ctx, form, px, py, hPx, wPx, facing, phase) {
  if (!form || !(hPx >= 10)) return;
  const f = facing || 1;
  if (form.cls === 'winged') {
    const sy = py - hPx * 0.72;
    const flap = Math.sin(phase || 0) * hPx * 0.05;
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = form.ink;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(px, sy);
      ctx.lineTo(px + s * wPx * 1.15, sy - hPx * 0.36 + flap * s);
      ctx.lineTo(px + s * wPx * 0.3, sy + hPx * 0.1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (form.cls === 'tailed') {
    const hipY = py - hPx * 0.42;
    const sway = Math.sin(phase || 0) * hPx * 0.06;
    ctx.save();
    ctx.strokeStyle = form.ink;
    ctx.lineWidth = Math.max(1, hPx * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px - f * wPx * 0.15, hipY);
    ctx.quadraticCurveTo(px - f * wPx * 0.85, hipY + hPx * 0.18,
      px - f * wPx * 1.0, py - hPx * 0.04 + sway);
    ctx.stroke();
    ctx.restore();
  }
}

/** Ears and horns over the helm. (cx, cy) is the head centre, r its radius. */
export function paintHead(ctx, form, cx, cy, r, facing) {
  if (!form || !(r >= 2.5)) return;
  const f = facing || 1;
  ctx.save();
  if (form.cls === 'small') {
    ctx.fillStyle = form.ink;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * r * 0.55, cy - r * 0.55);
      ctx.lineTo(cx + s * r * 1.25, cy - r * 1.7);
      ctx.lineTo(cx + s * r * 0.95, cy - r * 0.25);
      ctx.closePath();
      ctx.fill();
    }
  } else if (form.cls === 'hunched') {
    // the mane first (a wedge down the back of the head), then horn arcs
    ctx.fillStyle = form.ink;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(cx - f * r * 0.4, cy - r * 1.05);
    ctx.lineTo(cx - f * r * 1.35, cy + r * 0.9);
    ctx.lineTo(cx - f * r * 0.15, cy + r * 1.05);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#d8c9a8';
    ctx.lineWidth = Math.max(0.8, r * 0.16);
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + s * r * 0.72, cy - r * 0.72, r * 0.42, Math.PI * 1.05, Math.PI * 1.85);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function selfCheck() {
  const problems = [];
  const ids = SPECIES.map((s) => s.id);
  for (const id of ids) {
    if (!SPECIES_CLASS[id]) problems.push(`species ${id} has no figure class`);
  }
  for (const id of Object.keys(SPECIES_CLASS)) {
    if (!SPECIES_BY_ID[id]) problems.push(`figure class names no people: ${id}`);
  }
  const humans = Object.keys(SPECIES_CLASS).filter((id) => SPECIES_CLASS[id] === 'human').sort();
  const wantHumans = ['brigands', 'cinderfolk', 'deserters', 'hillclans', 'reavers', 'rimefolk'];
  if (humans.join(',') !== wantHumans.join(',')) problems.push(`the human mesh changed hands: ${humans.join(',')}`);
  if (formOf({ species: 'brigands' }) !== null) problems.push('a brigand was given a nonhuman form');
  if (formOf({}) !== null || formOf(null) !== null) problems.push('a speciesless unit was given a form');
  if (scaleOf({ species: 'ogres' }) !== 1.45) problems.push('an ogre is not tall');
  if (scaleOf({ species: 'kobolds' }) !== 0.72) problems.push('a kobold is not small');
  if (!formOf({ species: 'skyreavers' }) || formOf({ species: 'skyreavers' }).cls !== 'winged') problems.push('a sky-reaver lost its wings');
  // the painters must not throw on a recording-free stub at field sizes
  const stub = { save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, arc() {}, closePath() {}, fill() {}, stroke() {} };
  try {
    for (const id of ids) {
      const fm = formOf({ species: id });
      if (!fm) continue;
      paintBack(stub, fm, 100, 100, 40, 17, 1, 0.7);
      paintHead(stub, fm, 100, 70, 6, 1);
    }
  } catch (e) { problems.push('a figure painter threw: ' + String((e && e.message) || e)); }
  return problems;
}
