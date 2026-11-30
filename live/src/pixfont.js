// ============================================================================
// THE ARCADE NUMERALS — a 5x7 pixel font, borrowed from Pac Wyrm III.
//
// PROVENANCE, because borrowing without saying so is how projects rot:
// this is the digit set from `Pac Wyrm III`'s `tools/build_sprites.py`
// (D:\DPS Phaser Projects\Pac Wyrm III Opus big guns June 2026), a hand-drawn
// clone of the Press Start 2P look rather than the font itself. That matters
// practically as well as legally — the artifact CSP forbids fetching a webfont,
// and a bitmap we draw ourselves has no such problem.
//
// THREE THINGS WERE BORROWED DELIBERATELY:
//
//   1. THE SLASHLESS ZERO. Pac Wyrm's table carries the note "plain zero --
//      the diagonal cross stroke is gone by decree". Press Start 2P and most
//      arcade faces slash the zero to tell it from O; in a field that is only
//      ever digits there is no O to confuse it with, and the slash just makes
//      the glyph noisy at small sizes.
//
//   2. THE ASPECT DISTORTION. Pac Wyrm draws score popups at DIGIT_W 0.336
//      against DIGIT_H 0.6 — that is 0.42 narrowed by a fifth, "so the squeeze
//      is universal". A 5x7 cell is naturally 0.71 wide per unit tall; squeezed
//      it reads at 0.56, which is what gives arcade scores their tall, tight,
//      slightly-wrong look. SQUEEZE below is that same 0.8.
//
//   3. THE TWO-PASS RENDER. A dark block is laid down one pixel proud of every
//      lit pixel, then the bright block on top. It costs a second pass and it
//      is why the numerals stay legible over any background — which is the
//      whole problem with drawing score text over a busy field.
//
// The punctuation glyphs at the end are NOT from Pac Wyrm, whose table is
// digits only. They are drawn here in the same idiom so a HUD row can say
// "1,240" or "+55" without falling back to a different typeface mid-number.
// Malbolge's own source is nearly all punctuation and is NOT covered — the
// listing keeps its monospace, and only its numerals use this.
// ============================================================================

/** 5 wide, 7 tall, one string per row. '1' is a lit pixel. */
export const GLYPHS = {
  // ---- the borrowed digits ------------------------------------------------
  '0': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  // ---- drawn here, in the same idiom, for HUD arithmetic ------------------
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ',': ['00000', '00000', '00000', '00000', '00110', '00100', '01000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

export const GW = 5;
export const GH = 7;
export const GAP = 1;

/** Pac Wyrm's 0.42 -> 0.336 narrowing, kept as the ratio it actually is. */
export const SQUEEZE = 0.8;

/** Width in pixels a string will occupy at a given pixel scale. */
export function pixWidth(text, scale) {
  const n = String(text).length;
  if (!n) return 0;
  return (n * (GW + GAP) - GAP) * scale * SQUEEZE;
}

/** Height in pixels at a given scale. */
export function pixHeight(scale) {
  return GH * scale;
}

/**
 * Draw a numeral string in the arcade face.
 *
 * `align` is 'left' | 'center' | 'right' and refers to x. Unknown characters
 * are skipped rather than substituted — a missing glyph should leave a hole
 * you notice, not a box that pretends to be a character.
 */
export function drawPixNumber(ctx, text, x, y, scale, opts) {
  opts = opts || {};
  const s = String(text);
  const color = opts.color || '#ffffff';
  const outline = opts.outline === null ? null : (opts.outline || 'rgba(20,16,28,0.92)');
  const sq = opts.squeeze == null ? SQUEEZE : opts.squeeze;
  const cw = scale * sq;                 // horizontal pixel size (squeezed)
  const ch = scale;                      // vertical pixel size (not squeezed)
  const advance = (GW + GAP) * cw;

  const total = (s.length * (GW + GAP) - GAP) * cw;
  let ox = x;
  if (opts.align === 'center') ox = x - total / 2;
  else if (opts.align === 'right') ox = x - total;

  ctx.save();
  if (opts.alpha != null) ctx.globalAlpha *= opts.alpha;

  // PASS 1 — the dark block, one pixel proud. This is what makes the numerals
  // survive being drawn over a lit field.
  if (outline) {
    ctx.fillStyle = outline;
    for (let i = 0; i < s.length; i++) {
      const rows = GLYPHS[s[i]];
      if (!rows) continue;
      const gx = ox + i * advance;
      for (let ry = 0; ry < GH; ry++) {
        for (let rx = 0; rx < GW; rx++) {
          if (rows[ry][rx] !== '1') continue;
          ctx.fillRect(gx + rx * cw - 1, y + ry * ch - 1, cw + 2, ch + 2);
        }
      }
    }
  }

  // PASS 2 — the bright block on top.
  ctx.fillStyle = color;
  for (let i = 0; i < s.length; i++) {
    const rows = GLYPHS[s[i]];
    if (!rows) continue;
    const gx = ox + i * advance;
    for (let ry = 0; ry < GH; ry++) {
      for (let rx = 0; rx < GW; rx++) {
        if (rows[ry][rx] !== '1') continue;
        ctx.fillRect(gx + rx * cw, y + ry * ch, Math.ceil(cw), Math.ceil(ch));
      }
    }
  }
  ctx.restore();
}

/** True when every character has a glyph — the caller's cue to use this face. */
export function pixCanRender(text) {
  const s = String(text);
  if (!s.length) return false;
  for (const ch of s) if (!GLYPHS[ch]) return false;
  return true;
}

// ---------------------------------------------------------------------------
// SELF-CHECKS
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];

  for (const [ch, rows] of Object.entries(GLYPHS)) {
    if (rows.length !== GH) problems.push(`'${ch}' is ${rows.length} rows, expected ${GH}`);
    for (const r of rows) {
      if (r.length !== GW) problems.push(`'${ch}' has a ${r.length}-wide row, expected ${GW}`);
      if (/[^01]/.test(r)) problems.push(`'${ch}' has a row that is not bits: ${r}`);
    }
  }

  for (const d of '0123456789') {
    if (!GLYPHS[d]) problems.push(`digit ${d} is missing`);
  }

  // THE SLASHLESS ZERO, asserted rather than trusted. The centre pixel of a
  // slashed zero is lit; ours must not be, or the borrowing silently undid
  // itself the next time somebody 'fixed' the table.
  const zero = GLYPHS['0'];
  if (zero[3][2] === '1') problems.push('the zero has grown its cross-stroke back');
  for (let ry = 1; ry <= 5; ry++) {
    if (zero[ry] !== '10001') problems.push(`the zero's row ${ry} is not a clean wall`);
  }

  // THE SQUEEZE must actually narrow. Pac Wyrm's ratio is 0.336/0.6 = 0.56
  // against a natural 5/7 = 0.714; if SQUEEZE ever reaches 1 the arcade look
  // is gone and nobody will know why.
  if (!(SQUEEZE > 0.5 && SQUEEZE < 1)) problems.push(`SQUEEZE ${SQUEEZE} is not a narrowing`);
  const natural = GW / GH;
  const got = (GW * SQUEEZE) / GH;
  if (Math.abs(got - 0.5714) > 0.02) {
    problems.push(`aspect is ${got.toFixed(3)}, Pac Wyrm's is 0.56`);
  }
  if (got >= natural) problems.push('the squeeze widens instead of narrowing');

  // Width maths must agree with what the renderer advances by.
  if (pixWidth('00', 4) !== (2 * 6 - 1) * 4 * SQUEEZE) problems.push('pixWidth disagrees with advance');
  if (pixWidth('', 4) !== 0) problems.push('an empty string has width');

  if (!pixCanRender('1,240')) problems.push('cannot render a comma-grouped score');
  if (pixCanRender('ABC')) problems.push('claims to render letters it does not have');

  return problems;
}
