// ============================================================================
// WOUNDS - V1223_WOUNDS (Riders 12.23, Claude Opus 5.5). THE DAMAGED LOOK, PROPORTIONAL, FOR EVERY KIND OF BODY ON THE FIELD.
//
// Douglas, 2026-11-14: "the notional bloodyness or damagedness is the total mass ... divided by their integer figures proportionally";
// "do it for other troop types where theres thousands but not as much as the levies ... the fancy 3D model type of troop types too ...
// which means doing it for monster enemies too". One rule for all of them, from what the field already keeps: killMarks holds
// marks = ceil(marks0 x men / men0), so every mark but the LAST is whole and the last holds markFill = marks0 x men / men0 - (marks - 1)
// of its share. The partial mark's body - an old sprite man, one of Aura's 3D bodies or mounts, a squad's monster - shows blood in
// proportion to its loss (1 - fill); a SINGLE-BODY unit (an Edge beast, any marks0 <= 1) bleeds by its whole hurt (1 - men / men0).
// The splashes are seeded by the unit and the mark, so a wound stays where it was and only spreads as the loss grows - never a flicker.
// THE MASS (mass.js) carries the same rule in figures: a card's standing figures and its one bloody figure.
// ============================================================================

export const MARK = 'V1223_WOUNDS';
let ON = true;
export function setWounds(v) { ON = !!v; return ON; }

export const SPLASHES = 5;          // the most splashes on one body
export const MIN_SHOWN = 0.05;      // a loss under this shows nothing

/** The share of mark k still alive (1 for every whole mark; the last mark's fill). */
export function markFill(u, k) {
  if (!u || !(u.men0 > 0)) return 1;
  const marks0 = Math.max(1, u.marks0 || 1), marks = Math.max(0, u.marks | 0);
  if (k < marks - 1) return 1;
  return Math.max(0, Math.min(1, (marks0 * Math.max(0, u.men)) / u.men0 - (marks - 1)));
}
/** How bloodied mark k's body looks, 0..1: a single body by its whole hurt; a mark by its own share's loss. */
export function woundOf(u, k) {
  if (!u || !(u.men0 > 0)) return 0;
  if ((u.marks0 || 1) <= 1) return Math.max(0, Math.min(1, 1 - Math.max(0, u.men) / u.men0));
  return 1 - markFill(u, k);
}

/** Seeded splashes over a body h tall standing at (px, py) - the same places each frame; ceil(amount x SPLASHES) of them. */
export function paintBlood(ctx, px, py, h, amount, seed) {
  if (!ctx || !(amount >= MIN_SHOWN) || !(h > 2)) return 0;
  let s = (seed >>> 0) || 1;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const n = Math.min(SPLASHES, Math.ceil(amount * SPLASHES));
  ctx.save();
  for (let i = 0; i < SPLASHES; i++) {
    const x = px + (rnd() - 0.5) * h * 0.36, y = py - h * (0.25 + rnd() * 0.6), r = h * (0.04 + rnd() * 0.05), dark = rnd() < 0.4;
    if (i >= n) continue;   // the same draw of the dice for every splash, so a body's wounds never move as more appear
    ctx.globalAlpha = 0.55 + 0.25 * amount;
    ctx.fillStyle = dark ? '#4a0808' : '#8c1414';
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, rnd() * Math.PI, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  return n;
}

/** After the field drew mark k of unit u (a body h tall at its feet px, py): its wounds. */
export function after(ctx, u, k, px, py, h) {
  if (!ON || !u) return 0;
  const a = woundOf(u, k);
  if (!(a >= MIN_SHOWN)) return 0;
  return paintBlood(ctx, px, py, h, a, Math.imul((u.i | 0) + 1, 73856093) ^ Math.imul((k | 0) + 1, 19349663) ^ (u.side === 'left' ? 0x9e37 : 0x79b9));
}

export function selfCheck() {
  const p = [];
  const u = { men0: 1000, marks0: 10, marks: 10, men: 1000, i: 3, side: 'left' };
  if (markFill(u, 9) !== 1 || woundOf(u, 9) !== 0) p.push('a whole unit bleeds');
  u.men = 950; u.marks = Math.ceil(10 * 0.95);
  if (markFill(u, 0) !== 1 || Math.abs(markFill(u, 9) - 0.5) > 1e-9 || Math.abs(woundOf(u, 9) - 0.5) > 1e-9) p.push('the last mark is not half dead at 950/1000');
  const beast = { men0: 1, marks0: 1, marks: 1, men: 0.3 };
  if (Math.abs(woundOf(beast, 0) - 0.7) > 1e-9) p.push('a single body does not bleed by its hurt');
  const calls = [];
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { calls.push(k); }), set: (t, k, v) => { t[k] = v; return true; } });
  const n1 = paintBlood(ctx, 0, 0, 40, 0.4, 7), c1 = calls.filter((c) => c === 'ellipse').length;
  calls.length = 0; const n2 = paintBlood(ctx, 0, 0, 40, 0.9, 7), c2 = calls.filter((c) => c === 'ellipse').length;
  if (!(n1 === 2 && n2 === 5 && c1 === 2 && c2 === 5)) p.push(`splashes ${n1}/${c1}, ${n2}/${c2}`);
  return p;
}
