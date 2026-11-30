// ============================================================================
// THE FIELD — a pitched battle you can walk past. v5.49.
//
// ── THE SCALE SHIFT, WHICH IS THE WHOLE IDEA ──────────────────────────────
// A battle on a roguelike map looks like a horde of retainers round a
// cavalier, and it is nothing of the kind. **Each tile is a company or
// larger.** The same glyphs the player has been reading as "a man" mean
// something two orders of magnitude bigger here, and that reversal is the
// point of putting a battle on the plane at all.
//
// So it is COMPACT: six to ten tiles a side, not hundreds of figures. A wing
// is a tile. `battle.js` already thinks in wings, and it turns out that is
// exactly the right granularity to draw.
//
// ── AND THE CAVALIER IS UNLUCKY ENOUGH TO WALK NEXT TO IT ─────────────────
// This is the situation the whole thing is for. A rung-nothing rider, out on
// an errand of his own, comes round a fold in the ground and there are four
// thousand men in it.
//
// It is NOT HIS FIGHT and the game must be emphatic about that:
//
//   · He cannot win it. Twelve retainers against a company is not a fight, it
//     is an accident, and the numbers say so before he does anything.
//   · He can WATCH, which is worth something — a battle seen is a battle you
//     know the shape of, and the Great Game pays for that.
//   · He can SKIRT it, which costs him ground and is almost always right.
//   · He can be CAUGHT by it, if he lingers where a wing is going.
//   · And he can INTERVENE, which at his weight means picking a moment rather
//     than a side: one charge into an already-breaking flank is the only
//     contribution a dozen riders can make to four thousand men.
//
// The danger of standing beside it is deliberately out of all proportion to
// anything else on the plane. A company is not a monster. It does not notice
// him, and that is what makes it dangerous.
// ============================================================================

import { WINGS, FORMATIONS, WING, FORM, holdsGround, armyLine } from './battle.js';

/** How a wing shows on the map, by kind. One tile, one company. */
export const WING_GLYPH = ['#', '%', 'V', 'T', 'i', '@'];

/** And how large a company is, so the numbers on the tile mean something. */
export const COMPANY = 120;

/** How close is too close. */
export const CAUGHT_AT = 1;
export const SEEN_AT = 8;

/**
 * LAY A BATTLE ON THE GROUND.
 *
 * Two lines facing each other with a gap between, which is what a field looks
 * like before anybody moves. Returns `{ tiles, mid, w, h }` where every tile
 * is one wing.
 */
export function layOut(attacker, defender, at, opts = {}) {
  const tiles = [];
  const cx = at && at.x != null ? at.x | 0 : 0;
  const cy = at && at.y != null ? at.y | 0 : 0;
  const gap = opts.gap == null ? 3 : opts.gap | 0;

  const place = (army, side, row) => {
    const n = (army || []).length;
    const start = cx - Math.floor(n / 2);
    (army || []).forEach((w, i) => {
      tiles.push({
        side,
        kind: w.kind | 0,
        form: w.form | 0,
        strength: Math.max(1, w.strength | 0),
        men: (w.men | 0) > 0 ? (w.men | 0) : Math.max(1, w.strength | 0) * COMPANY,   // v11.06 — the house's own men (unittypes.js)
        x: start + i,
        y: row,
        glyph: WING_GLYPH[w.kind | 0] || '?',
        broken: false,
        // A reserve stands BEHIND the line, which is what a reserve is.
        reserve: (w.form | 0) === FORM.reserve,
      });
    });
  };
  place(attacker, 'attacker', cy - gap);
  place(defender, 'defender', cy + gap);
  // The reserves step back a row, so the shape reads at a glance.
  for (const t of tiles) {
    if (!t.reserve) continue;
    t.y += t.side === 'attacker' ? -1 : 1;
  }
  const xs = tiles.map((t) => t.x);
  const ys = tiles.map((t) => t.y);
  return {
    tiles,
    mid: { x: cx, y: cy },
    w: xs.length ? Math.max(...xs) - Math.min(...xs) + 1 : 0,
    h: ys.length ? Math.max(...ys) - Math.min(...ys) + 1 : 0,
  };
}

/** How far the rider is from the nearest wing. */
export function distanceTo(field, x, y) {
  if (!field || !field.tiles.length) return Infinity;
  let best = Infinity;
  for (const t of field.tiles) {
    const d = Math.max(Math.abs(t.x - (x | 0)), Math.abs(t.y - (y | 0)));
    if (d < best) best = d;
  }
  return best;
}

/** Which wing is nearest, or null. */
export function nearestWing(field, x, y) {
  if (!field) return null;
  let best = null, bd = Infinity;
  for (const t of field.tiles) {
    const d = Math.max(Math.abs(t.x - (x | 0)), Math.abs(t.y - (y | 0)));
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}

/**
 * WHAT A RIDER CAN DO ABOUT IT.
 *
 * Ordered by what he should probably do, which is not the same as what he
 * will. Every option carries its own honest description of the odds, because
 * the one thing this scene must not do is let somebody wander in thinking it
 * is an encounter.
 */
export function optionsFor(field, who, x, y) {
  const d = distanceTo(field, x, y);
  const out = [];
  if (d > SEEN_AT) return out;

  const mine = ((who && who.retinue) || 0) + 1;
  const theirs = field.tiles.reduce((a, t) => a + t.men, 0);

  out.push({
    id: 'skirt', label: 'Go round it', can: true,
    why: `${theirs.toLocaleString()} men. You have ${mine}. Going round costs `
       + 'you a day and nothing else.',
  });
  out.push({
    id: 'watch', label: 'Watch from here', can: d >= 2,
    why: d >= 2
      ? 'A battle seen is a battle whose shape you know. Somebody will pay for that.'
      : 'You are too close to watch. You are IN it.',
  });

  // The one contribution a dozen riders can make to four thousand men.
  const breaking = field.tiles.filter((t) => t.broken || t.strength <= 2);
  out.push({
    id: 'charge', label: 'Charge a breaking flank', can: d <= 3 && breaking.length > 0,
    why: breaking.length
      ? `${breaking.length} wing${breaking.length === 1 ? ' is' : 's are'} going. `
        + 'A dozen riders at the right moment is worth more than a hundred at the wrong one.'
      : 'Nothing is breaking. A charge into a formed line is a way of dying tidily.',
  });
  return out;
}

/**
 * THE DANGER OF STANDING BESIDE IT, as a percentage per turn.
 *
 * Out of all proportion to anything else on the plane, and it should be. A
 * company does not notice him — that is exactly what makes it dangerous.
 */
export function peril(field, x, y) {
  const d = distanceTo(field, x, y);
  if (!isFinite(d) || d > SEEN_AT) return 0;
  if (d <= CAUGHT_AT) return 85;
  if (d <= 2) return 45;
  if (d <= 3) return 22;
  if (d <= 5) return 8;
  return 2;
}

/** What being caught by a wing costs. It is not a fight. */
export function trampleDamage(wing) {
  if (!wing) return 0;
  // Scaled off the company, not off a creature's hit dice. Being ridden over
  // by three hundred horse is not an encounter with a difficulty rating.
  const base = Math.max(6, Math.round(Math.sqrt(wing.men || COMPANY) * 1.6));
  return (wing.kind | 0) === WING.horse || (wing.kind | 0) === WING.siege
    ? Math.round(base * 1.5) : base;
}

/** One line, said once, when the rider first sees it. */
export function sightingLine(field) {
  if (!field || !field.tiles.length) return '';
  const men = field.tiles.reduce((a, t) => a + t.men, 0);
  const sides = new Set(field.tiles.map((t) => t.side)).size;
  return `There are ${men.toLocaleString()} men in the fold of the ground ahead, `
       + `in ${sides === 2 ? 'two lines facing each other' : 'a line'}. `
       + 'Every shape you can see is a company.';
}

/** And the second line, which is the one that lands. */
export function scaleLine(field, who) {
  const mine = ((who && who.retinue) || 0) + 1;
  const one = field && field.tiles.length ? field.tiles[0].men : COMPANY;
  return `The nearest single mark on that field is ${one.toLocaleString()} men. `
       + `You are ${mine}.`;
}

/** How the field reads on the map legend. */
export function legend() {
  return WINGS.map((w, i) => `${WING_GLYPH[i]} ${w.name}`).join('  ');
}

export function selfCheck() {
  const out = [];

  if (WING_GLYPH.length !== WINGS.length) {
    out.push(`${WING_GLYPH.length} glyphs for ${WINGS.length} kinds of wing`);
  }
  if (new Set(WING_GLYPH).size !== WING_GLYPH.length) out.push('two wings share a glyph');
  if (COMPANY < 20) out.push('a company is too small to be a scale shift');

  const army = (n, kind, form) => Array.from({ length: n }, (_, i) => ({
    kind: kind == null ? WING.foot : kind, form: form == null ? FORM.line : form,
    arcana: 0, strength: 5 + i,
  }));

  // --- IT IS COMPACT. Six to ten tiles a side, not hundreds of figures.
  const f = layOut(army(4), army(4), { x: 40, y: 40 });
  if (f.tiles.length !== 8) out.push(`${f.tiles.length} tiles for eight wings`);
  if (f.w > 12 || f.h > 12) out.push(`the field is ${f.w}x${f.h} — that is not compact`);
  if (f.tiles.some((t) => t.men < COMPANY)) out.push('a tile holds fewer men than a company');

  // Two lines FACING, with a gap. A battle that starts already merged is a
  // brawl, and the shape is what tells the player what they are looking at.
  const atk = f.tiles.filter((t) => t.side === 'attacker');
  const def = f.tiles.filter((t) => t.side === 'defender');
  if (!atk.length || !def.length) out.push('a field with only one side on it');
  if (Math.min(...def.map((t) => t.y)) <= Math.max(...atk.map((t) => t.y))) {
    out.push('the two sides are not facing each other across a gap');
  }

  // A reserve stands behind its own line.
  const withRes = layOut(
    army(2).concat([{ kind: WING.foot, form: FORM.reserve, arcana: 0, strength: 9 }]),
    army(2), { x: 20, y: 20 });
  const res = withRes.tiles.find((t) => t.reserve);
  const line = withRes.tiles.filter((t) => t.side === 'attacker' && !t.reserve);
  if (!res) out.push('a reserve was not laid out');
  else if (res.y >= Math.min(...line.map((t) => t.y))) {
    out.push('the reserve is not behind the line');
  }

  // --- DISTANCE AND PERIL ------------------------------------------------
  const near = nearestWing(f, 40, 40);
  if (!near) out.push('nothing is nearest to the middle of a field');
  if (distanceTo(f, 40, 40) > 4) out.push('standing in the middle is not close');
  if (distanceTo(f, 400, 400) < 100) out.push('a long way away is not far');
  if (distanceTo(null, 0, 0) !== Infinity) out.push('a field that does not exist has a distance');

  // The danger falls off, and standing IN it is very bad indeed.
  let last = 101;
  for (let d = 0; d <= 10; d++) {
    const p = peril(f, 40 + d, 40 - 3);
    if (p > last) out.push(`peril rose with distance at ${d}`);
    last = p;
  }
  if (peril(f, 40, 40 - 3) < 50) out.push('standing on top of a company is survivable');
  if (peril(f, 400, 400) !== 0) out.push('a battle a long way off is still dangerous');
  // And it is out of proportion — that is the point.
  if (peril(f, 41, 40 - 3) < 20) out.push('standing beside four thousand men is a mild risk');

  // Being ridden over is not an encounter.
  const horse = { kind: WING.horse, men: COMPANY * 3 };
  const foot = { kind: WING.foot, men: COMPANY * 3 };
  if (trampleDamage(horse) <= trampleDamage(foot)) out.push('horse trample no harder than foot');
  if (trampleDamage(foot) < 6) out.push('being ridden over by a company is a scratch');
  if (trampleDamage(null) !== 0) out.push('nothing trampled somebody');

  // --- WHAT HE CAN DO ----------------------------------------------------
  const opts = optionsFor(f, { retinue: 11 }, 44, 40);
  if (!opts.length) out.push('a rider beside a battle has nothing he can do');
  const skirt = opts.find((o) => o.id === 'skirt');
  if (!skirt || !skirt.can) out.push('going round is not always available — it must be');
  if (!/men/.test(skirt.why)) out.push('going round does not say what the odds are');
  // The numbers must be in front of him BEFORE he chooses.
  if (!/\d/.test(skirt.why)) out.push('the odds are not given as numbers');
  const charge = opts.find((o) => o.id === 'charge');
  if (charge && charge.can) out.push('a charge was offered against an unbroken line');
  // And it becomes available when something is going.
  f.tiles[0].broken = true;
  const opts2 = optionsFor(f, { retinue: 11 }, 41, 40 - 3);
  const charge2 = opts2.find((o) => o.id === 'charge');
  if (!charge2 || !charge2.can) out.push('a breaking flank offered no charge');
  // Far away there is nothing to decide.
  if (optionsFor(f, {}, 400, 400).length) out.push('a battle over the horizon offered options');

  // --- AND THE SCALE IS SAID OUT LOUD ------------------------------------
  const s1 = sightingLine(f);
  if (!/company/i.test(s1)) out.push('the sighting does not say the tiles are companies');
  if (!/\d/.test(s1)) out.push('the sighting gives no number');
  const s2 = scaleLine(f, { retinue: 11 });
  if (!/12/.test(s2)) out.push('the scale line does not count the rider and his people');
  if (/undefined|NaN/.test(s1 + s2)) out.push('a hole in the sighting');
  if (sightingLine(null) !== '') out.push('no field produced a sighting');
  if (!legend().includes('foot')) out.push('the legend does not name the wings');

  return out;
}

export default { layOut, peril, optionsFor, sightingLine, distanceTo, selfCheck };
