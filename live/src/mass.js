// ============================================================================
// MASS - V1223_MASS (Riders 12.23, Claude Opus 5.5). THE MASS: A LEVY DRAWN AS A MARCHING CROWD, NOT AS MEN. ROADMAP V1212_SOON_MASS.
//
// Douglas, 2026-11-13/14: peasants notional, never 1:1 CPU-heavy; photoreal from a public-domain crowd (he chose CC0 re-enactors at a
// north-European medieval market: tools/masscard.py, live/src/massdata.js quote the source); "uniformly marching in ranks"; "keep the old
// low-tech animations for troops on the peasant mass ... in a hybrid with the photorealism"; and the legs "half-rastered ... like a skin
// that goes over their procedural locomotion" so nobody says "the bottom of the peasants looks like something from an Atari 800".
//
// One CARD per mark (the field already draws a mark per point, MARKS_MAX 18 - the count is never touched, only the picture). A card is
// RANKS x FILES figures, drawn back to front; each figure is THREE layers:
//   1 the unit's OLD sprite cell (spriteranks: its walk, fight and fall cycle, its facing) - the low-tech locomotion;
//   2 a LEG SKIN cut from the same figure's own cloth (masscard.py), clipped to that cell's legs and shaded by them - hose and boots;
//   3 the PHOTO TORSO above (head and shoulders, relief-lit, desaturated, tinted to the livery).
// THE DAMAGE, IN SIXTEENTHS: state = ceil(16 x men / men0); a figure whose FIXED removal order is past the living share is left out (the
// rank behind shows through); a dark scatter of the fallen at the foot; smoke rising from the newest holes. Cached per (state, sprite
// cell, size, livery): at most a few hundred renders a field, one drawImage a mark a frame after that.
// THE BUBBLING: the unit's real losses each frame (men0 - men, the count killMarks takes) become dips, puffs and red flecks on its
// cards - at most BUBBLE_CAP live a mark.
// THE ESSENCE BLAST ON A MASS: a spell mark that lands on a mass's mark CARVES it - a crater whose outline is fractal noise seeded by the
// blast itself (x, z, landing time, arcana: never two alike), the rim scorched in the arcana's colour, the fallen scattered outward; it
// stays until the mark's state changes again.
// Headless, or before the atlas loads: paintMark returns false and the field draws its sprites exactly as before.
// ============================================================================
import { ATLAS, TILE, RANKS, FILES, COUNT, FIGURES } from './massdata.js';
import * as LOOK from './levypeople.js';   // V1237_LEVY_PEOPLE - a nonhuman crowd's heads, ears and marks; the beasts' mark is drawn as their form

export const MARK = 'V1223_MASS';
let ON = true;
/** The knob: off is 12.22's sprites exactly. */
export function setMass(v) { ON = !!v; return ON; }
export function massOn() { return ON; }

export const MASS_MIN = 500;        // a levy of this many men or more is drawn as a mass
export const FIG_REL = 0.45;        // a figure's height against a man's on the field (a mark is thousands: they are far and many)
export const BUBBLE_CAP = 6;        // live bubbling marks per card
export const BUBBLE_LIFE = 0.6;     // seconds
const SIZE_STEP = 6;                // px: the size buckets a card is cached at
const CACHE_CAP = 240;

const ARCANA_INK = { ember: '#ff7a2a', fire: '#ff7a2a', rime: '#bfe9ff', frost: '#bfe9ff', umbra: '#a070ff', shadow: '#a070ff', aether: '#9fd8ff', verdure: '#8fd694' };

export const stats = { cards: 0, builds: 0, hits: 0, bubbles: 0, craters: 0 };
let atlas = null;
/** The atlas image (the game loads it; a harness may hand in any drawable with width/height). */
export function setAtlas(img) { atlas = img; cache.clear(); order.length = 0; return atlas; }
export function loadAtlas() {
  if (atlas || typeof Image === 'undefined') return atlas;
  try { const im = new Image(); im.src = ATLAS; atlas = im; } catch (_) { atlas = null; }
  return atlas;
}
export function ready() { return !!(atlas && (atlas.width > 0 || atlas.naturalWidth > 0) && (atlas.complete !== false)); }

/** Is this unit a MASS: a levy (card kind 4, or a levy's job) of MASS_MIN men or more? */
export function isMass(u) {
  if (!u || !u.fig) return false;
  const f = u.fig, job = `${f.job || ''} ${f.name || ''}`;
  const levy = (f.kind | 0) === 4 || /levy|peasant|militia|pitchfork|fyrd|rabble/i.test(job);
  return levy && (u.men0 | 0) >= MASS_MIN;
}
/** The depletion state, 0..16 (16: whole) - kept for the roadmap's sixteenths; the card itself counts figures (figuresOf). */
export function stateOf(u) {
  if (!u || !(u.men0 > 0)) return 0;
  return Math.max(0, Math.min(16, Math.ceil((16 * Math.max(0, u.men)) / u.men0)));
}
/** How many of a card's figures stand at a sixteenths state. */
export function aliveAt(state) { return Math.round((COUNT * Math.max(0, Math.min(16, state))) / 16); }
/**
 * V1223_WOUNDS - PROPORTIONAL (Douglas: "the notional bloodyness or damagedness is the total mass ... divided by their integer figures
 * proportionally like if theres 50 figures and you have 250,000 people, one is bloody when 5,000 are dead"). Each figure is a fixed share:
 * men0 / (marks0 x COUNT). killMarks keeps marks = ceil(marks0 x men / men0), so every mark but the last is whole and the last holds
 * fill = marks0 x men / men0 - (marks - 1) of its share: its card stands ceil(COUNT x fill) figures, and the weakest of them (the next
 * in the fixed order) is BLOODY once half its own share is dead. When the last card empties, killMarks removes the mark that moment.
 */
export function figuresOf(u, k) {
  if (!u || !(u.men0 > 0) || !(u.marks0 > 0)) return { standing: COUNT, bloody: false };
  const marks = Math.max(0, u.marks | 0);
  if (k < marks - 1) return { standing: COUNT, bloody: false };
  const fill = Math.max(0, Math.min(1, (u.marks0 * Math.max(0, u.men)) / u.men0 - (marks - 1)));
  const part = COUNT * fill, standing = Math.max(0, Math.min(COUNT, Math.ceil(part - 1e-9)));
  return { standing, bloody: standing > 0 && standing - part >= 0.5 };
}
/** Is a figure (by its fixed removal order) still standing when `n` of the card's figures stand? The lowest orders fall first. */
export function standing(fig, n) { return fig.order >= COUNT - n; }
/** The men one figure stands for in this unit (the user's "one is bloody when 5,000 are dead"). */
export function menPerFigure(u) { return u && u.men0 > 0 ? u.men0 / Math.max(1, (u.marks0 || 1) * COUNT) : 0; }

/** The card's layout at figure height fh: each figure's foot point and scale, back rank first. */
export function layout(fh) {
  const sx = fh * 0.42, dy = fh * 0.24;
  const out = FIGURES.map((f) => {
    const k = 0.86 + 0.047 * f.rank;
    return { f, x: sx * (f.file + 0.5 + (f.rank % 2) * 0.5), y: fh * 1.05 + dy * f.rank, h: fh * k };
  });
  out.sort((a, b) => a.f.rank - b.f.rank || a.f.file - b.f.file);
  return { list: out, w: sx * (FILES + 1), h: fh * 1.05 + dy * (RANKS - 1) + 4 };
}

const cache = new Map(), order = [];
function canvasOf(w, h) {
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
}
/** Build one card: every standing figure as sprite cell + leg skin + photo torso, tinted torsos, the fallen at the foot. */
function build(nStand, bloody, sheet, cell, fh, tint, SPRITES, look = null) {
  const L = layout(fh);
  const c = canvasOf(L.w, L.h), x = c.getContext('2d');
  const tw = TILE.w, tt = TILE.torso, tl = TILE.legs;
  const fallen = COUNT - nStand;
  for (let i = 0; i < Math.min(14, fallen); i++) {   // the fallen, a dark scatter at the foot (fixed by the figure's place)
    const p = L.list[(i * 7) % L.list.length];
    x.fillStyle = 'rgba(28,20,16,0.55)'; x.beginPath(); x.ellipse(p.x, L.h - 2 - (i % 3), p.h * 0.18, p.h * 0.05, 0, 0, Math.PI * 2); x.fill();
  }
  for (const p of L.list) {
    if (!standing(p.f, nStand)) continue;
    const hh = p.h, ww = hh * 0.46 * (look ? look.broad : 1), top = p.y - hh;   // V1237_LEVY_PEOPLE - the stonewrought broad
    // 1 - the old sprite cell: the low-tech locomotion
    if (sheet && SPRITES) SPRITES.blitMan(x, sheet, cell, p.x, p.y, hh);
    // 2 - the leg skin, clipped to the cell's own legs and shaded by them
    if (sheet && SPRITES) {
      const lc = canvasOf(ww * 1.4, hh), lx = lc.getContext('2d');
      SPRITES.blitMan(lx, sheet, cell, lc.width / 2, hh, hh);
      lx.globalCompositeOperation = 'source-in';
      lx.drawImage(atlas, p.f.tile * tw, tt, tw, tl, 0, hh * 0.5, lc.width, hh * 0.5);
      lx.globalCompositeOperation = 'destination-out'; lx.fillRect(0, 0, lc.width, hh * 0.5);   // the skin is for the legs only
      lx.globalCompositeOperation = 'multiply'; lx.globalAlpha = 0.35;   // the cell's shading over the skin (0.55 greyed the hose)
      try { lx.filter = 'grayscale(1) brightness(1.5)'; } catch (_) { /* no filter: the skin flat */ }
      SPRITES.blitMan(lx, sheet, cell, lc.width / 2, hh, hh);
      try { lx.filter = 'none'; } catch (_) { /* none */ }
      lx.globalAlpha = 1; lx.globalCompositeOperation = 'source-over';
      x.drawImage(lc, p.x - lc.width / 2, p.y - hh);
    }
    // 3 - the photo torso above, tinted to the livery
    const tc = canvasOf(ww, hh * 0.55), tx = tc.getContext('2d');
    tx.drawImage(atlas, p.f.tile * tw, 0, tw, tt, 0, 0, tc.width, tc.height);
    if (tint && !look) { tx.globalCompositeOperation = 'multiply'; tx.fillStyle = tint; tx.fillRect(0, 0, tc.width, tc.height); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(atlas, p.f.tile * tw, 0, tw, tt, 0, 0, tc.width, tc.height); }
    if (look) {   // V1237_LEVY_PEOPLE - the head (rows 1-18 of the 44) in the people's own skin, the livery below it
      const headH = Math.round(tc.height * LOOK.HEAD_ROWS);
      tx.globalCompositeOperation = 'multiply';
      if (tint) { tx.fillStyle = tint; tx.fillRect(0, headH, tc.width, tc.height - headH); }
      tx.fillStyle = liftTint(look.skins[p.f.tile % look.skins.length]) || '#ffffff'; tx.fillRect(0, 0, tc.width, headH);
      tx.globalCompositeOperation = 'destination-in'; tx.drawImage(atlas, p.f.tile * tw, 0, tw, tt, 0, 0, tc.width, tc.height);
    }
    x.drawImage(tc, p.x - ww / 2, top - hh * 0.02);
    if (look) LOOK.paintHead(x, look, p.x, top + hh * 0.099, ww * 0.234 / look.broad, hh * 0.1125, p.f.tile, 0);   // V1237_LEVY_PEOPLE - ears and the kind's mark (centre and size measured on the tile)
    if (bloody && p.f.order === COUNT - nStand) {   // V1223_WOUNDS - the next to fall, half its share dead: bloody
      x.fillStyle = 'rgba(150,18,18,0.75)';
      for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(p.x + (i - 1) * ww * 0.18, top + hh * (0.3 + 0.12 * i), ww * 0.12, hh * 0.05, 0.4 * i, 0, Math.PI * 2); x.fill(); }
    }
  }
  stats.builds++;
  return { canvas: c, w: L.w, h: L.h, list: L.list };
}
function liftTint(hex) {   // a livery, lifted 20 % toward white so the multiply tints and never blackens (measured: 45 % washed the crowd out)
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return null;
  const v = parseInt(m[1], 16);
  return '#' + [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((c) => Math.round(c + (255 - c) * 0.2).toString(16).padStart(2, '0')).join('');
}

/** Fractal crater outline: a ring of points whose radii are seeded noise, refined twice by midpoint displacement. */
export function craterOutline(seed, r) {
  let s = (seed >>> 0) || 1;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  let pts = [];
  const n = 10;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const rr = r * (0.7 + 0.45 * rnd()); pts.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.6]); }
  for (let pass = 0; pass < 2; pass++) {
    const next = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, k = 1 + (rnd() - 0.5) * (pass ? 0.25 : 0.45);
      next.push(a, [mx * k, my * k]);
    }
    pts = next;
  }
  return pts;
}
export function seedOf(m) {
  let h = 2166136261 >>> 0;
  for (const v of [Math.round(m.x * 100), Math.round(m.z * 100), Math.round((m.land || m.born || 0) * 1000), ...(String(m.arcana || '')).split('').map((c) => c.charCodeAt(0))]) { h ^= v & 0xffffffff; h = Math.imul(h, 16777619) >>> 0; }
  return h;
}

/** The unit's losses this frame become bubbles on its cards (once a frame a unit). */
function bubbleTick(u, now) {
  if (u._massT === now) return;
  u._massT = now;
  const prev = u._massMen == null ? u.men : u._massMen;
  u._massMen = u.men;
  const lost = Math.max(0, prev - u.men);
  const B = u._massBubbles || (u._massBubbles = []);
  for (let i = B.length - 1; i >= 0; i--) if (now - B[i].born > BUBBLE_LIFE) B.splice(i, 1);
  if (!(lost > 0)) return;
  const perFig = Math.max(1, u.men0 / Math.max(1, (u.marks0 || u.marks || 1) * COUNT));
  let n = Math.round(lost / perFig + (u._massCarry || 0));
  u._massCarry = (lost / perFig + (u._massCarry || 0)) - n;
  const marks = Math.max(1, u.marks || 1);
  let s = ((u.i | 0) * 2654435761 + Math.round(now * 1000)) >>> 0;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  while (n-- > 0) {
    const k = Math.floor(rnd() * marks);
    if (B.filter((b) => b.k === k).length >= BUBBLE_CAP) continue;
    B.push({ k, fx: rnd(), fy: rnd(), born: now }); stats.bubbles++;
    u._massBubbleN = (u._massBubbleN || 0) + 1;
  }
}

/**
 * One mark of a mass at its projected feet (px, py); hPx is a man's height on screen there. sheet/cell: the unit's sprite sheet and
 * this mark's cell (the field's own); livery: a CSS colour; mark: { wx, wz } its place on the field; manH: a man's height in field units.
 */
export function paintMark(ctx, u, k, px, py, hPx, sheet, cell, livery, now, bf, SPRITES, mark = null, manH = 1.6) {
  if (!ON || !ctx || !u || !isMass(u) || !ready() || !(hPx > 0)) return false;
  if (LOOK.isBeastMark(u, k)) return false;   // V1237_LEVY_PEOPLE - the beasts' mark is drawn as their own form by the sprite path
  bubbleTick(u, now);
  const F = figuresOf(u, k), state = F.standing;   // V1223_WOUNDS - the card's figures, proportional to its share of the dead
  const fh = Math.max(SIZE_STEP, Math.round((hPx * FIG_REL) / SIZE_STEP) * SIZE_STEP);
  const tint = liftTint(livery);
  const look = LOOK.lookOf(u.fig && u.fig.levyGear && u.fig.levyGear.people);   // V1237_LEVY_PEOPLE
  const key = `${state}|${F.bloody ? 1 : 0}|${cell ? cell.col : 0}|${cell ? cell.facing : 0}|${fh}|${tint || ''}|${look ? look.id : ''}`;
  let card = cache.get(key);
  if (!card) {
    card = build(state, F.bloody, sheet, cell || { col: 0, facing: 0 }, fh, tint, SPRITES, look);
    cache.set(key, card); order.push(key);
    while (order.length > CACHE_CAP) cache.delete(order.shift());
  } else stats.hits++;
  const x0 = px - card.w / 2, y0 = py - card.h + 4;
  // THE ESSENCE BLAST ON A MASS: a landed spell mark on this mark carves its card
  const C = u._massCraters || (u._massCraters = {});
  if (mark && bf && bf.spellMarks) {
    for (const m of bf.spellMarks) {
      if (!(now >= (m.land || 0)) || m._massSeen && m._massSeen[`${u.i}:${k}`]) continue;
      const d = Math.hypot(m.x - mark.wx, m.z - mark.wz);
      if (d > (m.radius || 3) + 0.6) continue;
      (m._massSeen || (m._massSeen = {}))[`${u.i}:${k}`] = true;
      const ppu = hPx / manH;
      C[k] = { seed: seedOf(m), cx: card.w / 2 + (m.x - mark.wx) * ppu, cy: card.h * 0.6, r: Math.min(card.w * 0.45, (m.radius || 3) * ppu * 0.6), ink: m.ink || ARCANA_INK[m.arcana] || '#ffd76a', state };
      stats.craters++;
    }
  }
  const cr = C[k];
  if (cr && Math.abs(cr.state - state) > 3) delete C[k];   // the crater stays until the card has lost several more figures
  if (C[k]) {
    const cc = canvasOf(card.w, card.h), cx = cc.getContext('2d');
    cx.drawImage(card.canvas, 0, 0);
    const pts = craterOutline(C[k].seed, C[k].r);
    cx.globalCompositeOperation = 'destination-out'; cx.beginPath();
    pts.forEach(([a, b], i) => (i ? cx.lineTo(C[k].cx + a, C[k].cy + b) : cx.moveTo(C[k].cx + a, C[k].cy + b))); cx.closePath(); cx.fill();
    cx.globalCompositeOperation = 'source-over'; cx.strokeStyle = C[k].ink; cx.globalAlpha = 0.8; cx.lineWidth = Math.max(1, fh * 0.06); cx.stroke();
    cx.fillStyle = 'rgba(20,14,10,0.6)';
    for (let i = 0; i < pts.length; i += 3) { const [a, b] = pts[i]; cx.beginPath(); cx.ellipse(C[k].cx + a * 1.25, C[k].cy + b * 1.25, fh * 0.08, fh * 0.03, 0, 0, Math.PI * 2); cx.fill(); }
    ctx.drawImage(cc, x0, y0);
  } else ctx.drawImage(card.canvas, x0, y0);
  stats.cards++;
  // smoke from the newest holes (the figures that fell last), rising
  const alive = state;
  if (alive < COUNT && card.list) {
    const newest = card.list.filter((p) => !standing(p.f, state) && p.f.order >= COUNT - alive - 3);
    ctx.save();
    for (let i = 0; i < Math.min(2, newest.length); i++) {
      const p = newest[i], rise = ((now * 9 + i * 5 + k * 3) % 18);
      ctx.globalAlpha = 0.35 * (1 - rise / 18); ctx.fillStyle = '#9a948c';
      ctx.beginPath(); ctx.arc(x0 + p.x, y0 + p.y - p.h * 0.6 - rise, Math.max(1.5, fh * 0.12), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // the bubbling: a dip, a puff, a red fleck
  const B = u._massBubbles;
  if (B && B.length) {
    ctx.save();
    for (const b of B) {
      if (b.k !== (k % Math.max(1, u.marks || 1))) continue;
      const age = (now - b.born) / BUBBLE_LIFE, bx = x0 + b.fx * card.w, by = y0 + card.h * (0.35 + b.fy * 0.45);
      ctx.globalAlpha = 0.7 * (1 - age); ctx.fillStyle = 'rgba(20,14,10,1)'; ctx.beginPath(); ctx.ellipse(bx, by, fh * 0.12, fh * 0.05, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d8d2c8'; ctx.beginPath(); ctx.arc(bx, by - fh * (0.15 + age * 0.4), fh * 0.08 * (1 + age), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a01818'; ctx.fillRect(bx + fh * 0.05, by - fh * 0.08, Math.max(1, fh * 0.05), Math.max(1, fh * 0.05));
    }
    ctx.restore();
  }
  return true;
}

export function selfCheck() {
  const p = [];
  if (FIGURES.length !== COUNT || COUNT !== RANKS * FILES) p.push('the card is not RANKS x FILES figures');
  const orders = FIGURES.map((f) => f.order).sort((a, b) => a - b);
  if (orders.some((o, i) => o !== i)) p.push('the removal order is not a permutation');
  if (aliveAt(16) !== COUNT || aliveAt(8) !== COUNT / 2 || aliveAt(0) !== 0) p.push('aliveAt');
  if (FIGURES.filter((f) => standing(f, COUNT / 2)).length !== COUNT / 2) p.push('a card with half its figures standing does not stand half');
  { const u = { men0: 250000, marks0: 18, marks: 18, men: 250000 }; const per = menPerFigure(u);   // the user's example, at war scale
    u.men = 250000 - per * 0.6; u.marks = Math.ceil(u.marks0 * u.men / u.men0); const a = figuresOf(u, u.marks - 1);
    u.men = 250000 - per * 1.0001; u.marks = Math.ceil(u.marks0 * u.men / u.men0); const b = figuresOf(u, u.marks - 1);
    if (!(a.standing === COUNT && a.bloody && b.standing === COUNT - 1 && !b.bloody && figuresOf(u, 0).standing === COUNT)) p.push(`proportional wounds: ${JSON.stringify({ per, a, b })}`); }
  if (!(stateOf({ men0: 1000, men: 1000 }) === 16 && stateOf({ men0: 1000, men: 500 }) === 8 && stateOf({ men0: 1000, men: 1 }) === 1)) p.push('stateOf');
  const a = craterOutline(seedOf({ x: 1, z: 2, land: 3.1, arcana: 'ember' }), 10), b = craterOutline(seedOf({ x: 1, z: 2, land: 3.1, arcana: 'ember' }), 10), c = craterOutline(seedOf({ x: 1, z: 2, land: 3.2, arcana: 'ember' }), 10);
  if (JSON.stringify(a) !== JSON.stringify(b)) p.push('the same blast carved two craters');
  if (JSON.stringify(a) === JSON.stringify(c)) p.push('two blasts carved the same crater');
  if (!isMass({ fig: { kind: 4 }, men0: 5000 }) || isMass({ fig: { kind: 4 }, men0: 100 }) || isMass({ fig: { kind: 0, job: 'foot' }, men0: 5000 })) p.push('isMass');
  return p;
}
