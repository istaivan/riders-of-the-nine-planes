// ============================================================================
// BLINKFX - V1231_BLINK_DRAWN (Riders 12.31, Claude Opus 5.5). The Between-Beast's blink, drawn.
//
// 12.29 built the word ("Occupies the space between two places": on a long move it is suddenly further along it - skywords.tick keeps
// u._blinkFrom = { x, z, at }) but the field only showed the company jump. Now, for BLINK_SHOW seconds after a blink: a TEAR where it
// was (thin violet strokes of light standing in the air, closing as they fade), a faint thread of beam from there to where it is, and
// a ring opening where it came out. Drawn in the beam style of the hover's letters (thin, faint, a phosphor bloom), over the field.
// Knob: setBlinkDrawn(false) draws nothing. PURE: the caller hands in the projection (world x, z -> screen {x, y, man} px).
// ============================================================================
export const MARK = 'V1231_BLINK_DRAWN';
let ON = true;
export function setBlinkDrawn(v) { ON = !!v; return ON; }
export function blinkDrawnOn() { return ON; }

export const BLINK_SHOW = 0.9;   // seconds the tear stays open
export const INK = '#c9a8ff';

/** The blinks to draw now: [{ u, age, from }] (pure; a harness reads it). */
export function liveBlinks(bf, now) {
  const out = [];
  if (!ON || !bf) return out;
  for (const u of [].concat(bf.left || [], bf.right || [])) {
    const b = u && u._blinkFrom;
    if (!b || !Number.isFinite(b.x) || !Number.isFinite(b.z)) continue;
    const age = now - (b.at || 0);
    if (age >= 0 && age < BLINK_SHOW && u.men > 0) out.push({ u, age, from: b });
  }
  return out;
}

/** Draw every live blink. proj(x, z) -> { x, y, man } in canvas px (man: a man's height there), or null off screen. Returns the count. */
export function paint(ctx, bf, proj, now) {
  if (!ON || !ctx || typeof proj !== 'function') return 0;
  let n = 0;
  for (const { u, age, from } of liveBlinks(bf, now)) {
    const a = proj(from.x, from.z), b = proj(u.ax, u.az);
    if (!a) continue;
    const k = 1 - age / BLINK_SHOW, man = Math.max(6, a.man || 20);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    if ('shadowBlur' in ctx) { ctx.shadowBlur = 8; ctx.shadowColor = INK; }
    // the tear: five strokes standing where it was, closing toward the middle as it fades
    ctx.globalAlpha = 0.75 * k; ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      const x = a.x + i * man * 0.18 * k, h = man * (1.6 - Math.abs(i) * 0.3);
      ctx.moveTo(x, a.y); ctx.lineTo(x + Math.sin(i * 1.7 + age * 9) * 2, a.y - h);
    }
    ctx.stroke();
    if (b) {
      // the thread between the two places, and the ring where it came out
      ctx.globalAlpha = 0.35 * k; ctx.lineWidth = 1; ctx.setLineDash && ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y - man * 0.8); ctx.lineTo(b.x, b.y - man * 0.8); ctx.stroke();
      ctx.setLineDash && ctx.setLineDash([]);
      ctx.globalAlpha = 0.6 * k; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(b.x, b.y, man * (0.4 + 1.6 * (1 - k)), man * (0.12 + 0.4 * (1 - k)), 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    n++;
  }
  return n;
}

export function selfCheck() {
  const p = [];
  const u = { men: 50, ax: 10, az: 0, _blinkFrom: { x: 4, z: 0, at: 5 } };
  const bf = { left: [u], right: [] };
  if (liveBlinks(bf, 5.3).length !== 1 || liveBlinks(bf, 5 + BLINK_SHOW + 0.01).length !== 0 || liveBlinks(bf, 4.9).length !== 0) p.push('the tear is open at the wrong times');
  let strokes = 0;
  const ctx = { save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() { strokes++; }, stroke() {}, ellipse() { strokes++; }, setLineDash() {} };
  if (paint(ctx, bf, (x, z) => ({ x: x * 10, y: 100, man: 20 }), 5.3) !== 1 || !(strokes >= 6)) p.push('a live blink drew nothing');
  setBlinkDrawn(false); if (paint(ctx, bf, () => ({ x: 0, y: 0, man: 20 }), 5.3) !== 0) p.push('the knob off still draws'); setBlinkDrawn(true);
  return p;
}
