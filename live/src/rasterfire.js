// ---------------------------------------------------------------------------
// RASTERFIRE — the raster fireball, for the great field (v10.92).
//
// Douglas, 2026-10-17: "in a tasteful way, incorporate raster fireball effects
// for magic that hearken to fireballs in 1994 X-wing and tie fighters
// explosions, note that naptha throwers explosions had this rasterization too"
// — "in total war battles" — "not limited to standard yellow fireballs ...
// correct alterations for the magic types different colors".
//
// The look of a 1994 software-rendered explosion, built from first principles
// rather than copied: a blob of CHUNKY square pixels; a white-hot core banding
// out through the fire's colours to smoke; ordered (Bayer 2x2) dither between
// the bands, because a 256-colour screen had no gradient; a ragged edge that
// flickers frame to frame; then, as it cools, the bands slide inward, holes
// open and it breaks into drifting chunks. One painter, a palette per source:
// each arcana its own fire, and naphtha its own.
// ---------------------------------------------------------------------------

/** Core to smoke, six bands each. */
export const PALETTES = {
  ember:   ['#ffffff', '#fff3a0', '#ffc23a', '#ff7a1a', '#c8381a', '#4a2a22'],
  naphtha: ['#ffffff', '#fff7b0', '#ffd23a', '#ff8a1a', '#e0401a', '#33261f'],
  rime:    ['#ffffff', '#e6fbff', '#9fe6ff', '#4aa8e8', '#2a5aa8', '#28324a'],
  umbra:   ['#f3e8ff', '#d4a8ff', '#a060e8', '#6a2ab8', '#30104a', '#100616'],
  aether:  ['#ffffff', '#e8f8ff', '#b8e8ff', '#7ac8ff', '#3a7ad8', '#26304a'],
  verdure: ['#ffffff', '#eaffc0', '#a8f06a', '#5ac83a', '#2a7a2a', '#1c281a'],
  wildfire: ['#f4ffe8', '#d6ff6a', '#7dff2a', '#3fbf1a', '#1a6b12', '#10240e'],
};

const BAYER = [[0, 0.5], [0.75, 0.25]];

function h3(a, b, c) {
  let h = ((a | 0) * 374761393 + (b | 0) * 668265263 + (c | 0) * 2147483647) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Which palette a source wears. */
export function paletteFor(kind) {
  if (PALETTES[kind]) return PALETTES[kind];
  if (/naphtha|siphon|grenado|sun|void/.test(String(kind))) return PALETTES.naphtha;
  return PALETTES.ember;
}

/**
 * The cells of one frame: [{x, y, band}] in pixels relative to the centre.
 * `R` the full radius in screen pixels, `p` 0..1 through the explosion's life,
 * `seed` an integer for this one blast. Pure, so the self-check can count it.
 */
export function fireballCells(R, p, seed) {
  const out = [];
  const px = Math.max(2, Math.round(R / 7));
  const grow = Math.min(1, p * 2.2);
  const r = R * (0.25 + 0.75 * grow);
  const cool = Math.max(0, (p - 0.35) / 0.65);
  const frame = Math.floor(p * 14);
  const n = Math.ceil(r / px);
  for (let iy = -n; iy <= n; iy++) {
    for (let ix = -n; ix <= n; ix++) {
      const dx = ix * px, dy = iy * px;
      const d = Math.hypot(dx, dy * 1.15) / Math.max(1, r);
      if (d > 1) continue;
      const noise = h3(ix, iy, (seed | 0) + frame * 31);
      if (d > 0.68 && noise < (d - 0.68) / 0.32) continue;            // the ragged, flickering rim
      if (cool > 0.45 && noise < (cool - 0.45) * 1.5) continue;        // it breaks up as it cools
      const band = d * 3.6 + cool * 2.4 + (noise - 0.5) * 0.9 + BAYER[iy & 1][ix & 1] - 0.25;
      out.push({ x: dx - px / 2, y: dy - px / 2 - cool * R * 0.25, band: Math.max(0, Math.min(5, Math.floor(band))), px });
    }
  }
  // chunks flung out as it cools: debris pixels on their own arcs
  if (p > 0.15) {
    const flung = R >= 48 ? 16 : 6;
    for (let k = 0; k < flung; k++) {
      const a = h3(k, 7, seed | 0) * Math.PI * 2;
      const far = R * (0.6 + 1.1 * p) * (0.7 + 0.5 * h3(k, 9, seed | 0));
      out.push({ x: Math.cos(a) * far - px / 2, y: Math.sin(a) * far * 0.6 - px / 2 + p * p * R * 0.5, band: Math.min(5, 2 + Math.floor(p * 4)), px });
    }
  }
  return out;
}

/** Paint one frame of a raster fireball centred on (cx, cy). */
export function paintFireball(ctx, cx, cy, R, p, kind, seed) {
  if (!ctx || !(R > 0) || p < 0 || p > 1) return 0;
  const pal = paletteFor(kind);
  const cells = fireballCells(R, p, seed);
  ctx.save();
  ctx.globalAlpha = p > 0.82 ? Math.max(0, 1 - (p - 0.82) / 0.18) : 1;
  for (const c of cells) {
    ctx.fillStyle = pal[c.band];
    ctx.fillRect(Math.round(cx + c.x), Math.round(cy + c.y), c.px, c.px);
  }
  ctx.restore();
  return cells.length;
}

export function selfCheck() {
  const problems = [];
  for (const [k, pal] of Object.entries(PALETTES)) {
    if (pal.length !== 6 || pal.some((c) => !/^#[0-9a-f]{6}$/i.test(c))) problems.push(`the ${k} palette is malformed`);
  }
  if (paletteFor('void_naphtha') !== PALETTES.naphtha || paletteFor('rime') !== PALETTES.rime || paletteFor('??') !== PALETTES.ember) problems.push('the palettes are not chosen by source');
  if (paletteFor('wildfire') !== PALETTES.wildfire) problems.push('wildfire was painted as ordinary fire');
  const big = fireballCells(64, 0.45, 4), small = fireballCells(28, 0.45, 4);
  if (!(big.length > small.length)) problems.push('a wildfire-sized blast is not larger');
  const early = fireballCells(40, 0.1, 3), mid = fireballCells(40, 0.4, 3), late = fireballCells(40, 0.95, 3);
  if (!(mid.length > early.length)) problems.push('the fireball does not grow');
  if (!(late.length < mid.length)) problems.push('the fireball does not break up as it cools');
  const coreHot = mid.filter((c) => Math.hypot(c.x, c.y) < 8).every((c) => c.band <= 2);
  if (!coreHot) problems.push('the core is not hot');
  const lateHot = late.filter((c) => c.band <= 1).length;
  if (lateHot > late.length * 0.2) problems.push('the dying fireball is still white-hot');
  if (JSON.stringify(fireballCells(30, 0.5, 9)) !== JSON.stringify(fireballCells(30, 0.5, 9))) problems.push('a frame is not deterministic');
  let fills = 0;
  const stub = { save() {}, restore() {}, fillRect() { fills++; }, set fillStyle(_) {}, set globalAlpha(_) {} };
  if (paintFireball(stub, 0, 0, 30, 0.5, 'umbra', 2) !== fills || !fills) problems.push('the painter did not paint its cells');
  return problems;
}
