// ============================================================================
// FACES — a drawn face for every follower, and no two alike. v8.30.
//
// Douglas, 2026-09-19: *"facial variation appropriate to the attributes and
// species and such of the player's followers when their party picture is
// clicked … they're like identical faces right now of different colours.
// wildly vary that by gender etc."*
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// `visage.js` gave a follower the AURA plate of its SCHOOL (every chirurgeon
// the chirurgeon, every guard the pikeman) or one of 72 station panels. Two
// footmen were the same picture. Nothing about the person — sex, kind, age,
// temper, the fights survived, the horse — reached the face.
//
// ── THE LOOK ──────────────────────────────────────────────────────────────
// A follower rolls a LOOK once (`rollLook`): sex, kind (origins.js KINDS —
// human, ashling, stonewrought, thornborn, rimeling, duskborn, fen-kin,
// brasskin), skin and hair from the kind's palettes, hair style, eyes,
// brows, nose, mouth, beard (sex and kind decide the odds), a mark. The look
// is kept on the companion so the save keeps the face. Age (planes served),
// scars (fights survived) and the job's headgear are read at draw time, so a
// veteran greys and a promoted man gets his helm without a new roll.
//
// ── THE PAINTER ───────────────────────────────────────────────────────────
// Pixel art on an offscreen canvas, 48 × 56 cells at 2px — the SNES menu-
// portrait register the drawn panels already aim for — built from layers:
// head shape (by kind), ears (the kind's), skin, hair back, eyes, brows,
// nose, mouth, beard, hair front, marks (ember flecks, frost, cracks, fins,
// plates), headgear. Deterministic in the look, cached by key. Pure: game.js
// hands it a canvas factory.
// ============================================================================

import { KINDS } from './origins.js';

export const SEXES = ['f', 'm', 'x'];

/** Palettes by kind: skins and hairs. */
export const KIND_LOOK = {
  human:        { skins: ['#f1c9a5', '#e0ac82', '#c68a5c', '#a86c44', '#7d4d2e', '#5a3721'], hairs: ['#2b1c12', '#4a2f1b', '#7a4b26', '#a3702e', '#d9b56a', '#c8443a', '#8a8a8a', '#e6e2d8'], ears: 'round' },
  ashling:      { skins: ['#d9a07a', '#c2825a', '#a8623f', '#8a4a2c'], hairs: ['#e07a3c', '#ff9a4a', '#b8412c', '#3a2418'], ears: 'round', mark: 'embers', eyeInk: '#ffb060' },
  stonewrought: { skins: ['#9a9a92', '#7f8480', '#b8b0a0', '#6c6a66'], hairs: ['#4a4a4a', '#2e2e2e', '#8a8478', '#b3a48a'], ears: 'flat', mark: 'cracks', eyeInk: '#c9d4de' },
  thornborn:    { skins: ['#9fc47a', '#7fa860', '#b8cf8a', '#5f8a48'], hairs: ['#2f5a2a', '#4f7a2e', '#8fb34a', '#3b2a1a'], ears: 'leaf', mark: 'leaves', eyeInk: '#d8f0a0' },
  rimeling:     { skins: ['#dfe9f2', '#c7d8e8', '#aac3d8', '#e9f2f8'], hairs: ['#e9f4ff', '#b8d8f0', '#7fa8c8', '#4a6a88'], ears: 'point', mark: 'frost', eyeInk: '#9fd8ff' },
  duskborn:     { skins: ['#8a7aa0', '#6f5f88', '#5a4a70', '#a898b8'], hairs: ['#1a1428', '#2c2040', '#4a3a6a', '#000000'], ears: 'point', mark: 'dusk', eyeInk: '#c39bff' },
  fenkin:       { skins: ['#8faa8a', '#6f8a6a', '#a8b890', '#587a58'], hairs: ['#2f3a2a', '#4a5a3a', '#6a7a4a', '#1f2a1f'], ears: 'fin', mark: 'gills', eyeInk: '#b8e0a0' },
  brasskin:     { skins: ['#c8a860', '#b89040', '#e0c078', '#a07830'], hairs: ['#3a2a10', '#7a5a1a', '#d8b060', '#e8d8a0'], ears: 'plate', mark: 'rivets', eyeInk: '#ffe08a' },
};

export const HAIR_STYLES = ['cropped', 'bowl', 'long', 'braid', 'tail', 'shaved', 'crest', 'curls', 'bun', 'wild'];
export const EYE_SHAPES = ['round', 'narrow', 'wide', 'heavy'];
export const NOSES = ['straight', 'broad', 'hooked', 'snub', 'broken'];
export const MOUTHS = ['line', 'smile', 'frown', 'set', 'open'];
export const BEARDS = ['none', 'stubble', 'short', 'full', 'moustache', 'goatee', 'braided'];
export const BROWS = ['flat', 'arched', 'heavy', 'thin'];

function mix(seed, a, b) {
  let x = (seed >>> 0) ^ Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263);
  x = Math.imul(x ^ (x >>> 15), 2246822519) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 3266489917) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

/** Sex from the writing when the writing says (the roster's blurbs do), else the roll. */
export function sexOfText(text, roll) {
  const t = String(text || '');
  const she = (t.match(/\b(she|her|hers|herself)\b/gi) || []).length;
  const he = (t.match(/\b(he|him|his|himself)\b/gi) || []).length;
  if (she > he) return 'f';
  if (he > she) return 'm';
  const r = roll % 100;
  return r < 46 ? 'f' : r < 94 ? 'm' : 'x';
}

/**
 * ROLL A LOOK. `seed` is the follower's identity; `def` the roster entry
 * (blurb/join decide sex when they name it); `hint.kind` forces a kind.
 */
export function rollLook(seed, def = {}, hint = {}) {
  const r = (n) => mix(seed, n, 97);
  const sex = hint.sex || sexOfText(`${def.blurb || ''} ${def.join || ''}`, r(1));
  let kind = hint.kind;
  if (!kind) {
    const k = r(2) % 100;
    // humans are the Guild's default; the rest share the remainder, with the plane's arcana tilting it
    const tilt = hint.arcana === 'ember' ? 'ashling' : hint.arcana === 'rime' ? 'rimeling' : hint.arcana === 'umbra' ? 'duskborn' : hint.arcana === 'verdure' ? 'thornborn' : hint.arcana === 'aether' ? 'brasskin' : null;
    if (k < 52) kind = 'human';
    else if (tilt && k < 70) kind = tilt;
    else kind = KINDS[r(3) % KINDS.length].id;
  }
  if (!KIND_LOOK[kind]) kind = 'human';
  const pal = KIND_LOOK[kind];
  const beardRoll = r(9) % 100;
  const beard = sex === 'm' ? (beardRoll < 30 ? 'none' : BEARDS[1 + (r(10) % (BEARDS.length - 1))])
    : sex === 'x' ? (beardRoll < 70 ? 'none' : BEARDS[1 + (r(10) % 3)])
      : (kind === 'stonewrought' && beardRoll < 20 ? 'short' : 'none');
  return {
    sex, kind,
    skin: pal.skins[r(4) % pal.skins.length],
    hair: pal.hairs[r(5) % pal.hairs.length],
    hairStyle: HAIR_STYLES[r(6) % HAIR_STYLES.length],
    eyes: EYE_SHAPES[r(7) % EYE_SHAPES.length],
    eyeInk: pal.eyeInk || ['#3a2a1a', '#2a4a6a', '#3f6a3a', '#6a4a2a', '#4a4a4a'][r(8) % 5],
    brows: BROWS[r(11) % BROWS.length],
    nose: NOSES[r(12) % NOSES.length],
    mouth: MOUTHS[r(13) % MOUTHS.length],
    beard,
    jaw: 0.8 + ((r(14) % 40) / 100),          // 0.8 narrow … 1.2 broad
    width: 0.85 + ((r(15) % 30) / 100),
    mark: pal.mark || (r(16) % 100 < 12 ? 'mole' : null),
    markSide: r(17) % 2 ? 1 : -1,
    freckles: sex !== 'm' ? r(18) % 100 < 30 : r(18) % 100 < 12,
  };
}

/** Headgear by job, drawn on top. */
export function headgearOf(job) {
  const j = String(job || '').toLowerCase();
  if (/guard|bulwark|lancer|officer|serjeant|sergeant/.test(j)) return 'helm';
  if (/healer|physician|chirurgeon|white mage/.test(j)) return 'cap';
  if (/mage|magus|seeker|warden/.test(j)) return 'hood';
  if (/bureau|clerk|herald/.test(j)) return 'coif';
  if (/archer|scout|hunter/.test(j)) return 'band';
  return 'none';
}

/** A cache key: the look plus the read-at-draw bits. */
export function faceKey(look, who) {
  const age = Math.min(6, Math.floor(((who && who.planesServed) | 0) / 3));
  const scars = Math.min(3, Math.floor(((who && who.blooded) | 0) / 4));
  return `${look.sex}|${look.kind}|${look.skin}|${look.hair}|${look.hairStyle}|${look.eyes}|${look.brows}|${look.nose}|${look.mouth}|${look.beard}|${look.jaw.toFixed(2)}|${look.width.toFixed(2)}|${look.mark}|${look.markSide}|${look.freckles ? 1 : 0}|a${age}|s${scars}|${headgearOf(who && who.job)}`;
}

// ---------------------------------------------------------------------------
// THE PAINTER
// ---------------------------------------------------------------------------
export const FACE_W = 48, FACE_H = 56, PX = 2;

function shade(hex, k) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '#888888');
  if (!m) return hex;
  const f = (h) => Math.max(0, Math.min(255, Math.round(parseInt(h, 16) * k)));
  return `rgb(${f(m[1])},${f(m[2])},${f(m[3])})`;
}

/**
 * Paint the face. `makeCanvas(w, h)` returns a canvas-like with getContext.
 * Returns the canvas, or null when there is no 2D context (a harness).
 */
export function paintFace(look, who, makeCanvas) {
  const cv = makeCanvas ? makeCanvas(FACE_W * PX, FACE_H * PX) : null;
  const ctx = cv && cv.getContext ? cv.getContext('2d') : null;
  if (!ctx) return null;
  const px = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x) * PX, Math.round(y) * PX, Math.max(1, Math.round(w)) * PX, Math.max(1, Math.round(h)) * PX); };
  const age = Math.min(6, Math.floor(((who && who.planesServed) | 0) / 3));
  const scars = Math.min(3, Math.floor(((who && who.blooded) | 0) / 4));
  const gear = headgearOf(who && who.job);
  const cx = FACE_W / 2;
  const hw = Math.round(11 * look.width);           // half-width of the head
  const top = 8, chin = 44;
  const skin = look.skin, dark = shade(skin, 0.72), light = shade(skin, 1.15);
  const hair = age >= 5 ? '#c9c9c9' : age >= 3 ? shade(look.hair, 1.35) : look.hair;
  // background: a soft square in the kind's hair ink
  px(0, 0, FACE_W, FACE_H, shade(look.hair, 0.25));
  px(2, 2, FACE_W - 4, FACE_H - 4, shade(look.hair, 0.18));
  // neck and shoulders
  px(cx - 5, chin - 2, 10, 8, dark);
  px(cx - 16, chin + 5, 32, 8, shade(look.hair, 0.35));
  // hair back (long styles)
  if (['long', 'wild', 'braid', 'tail'].includes(look.hairStyle)) {
    px(cx - hw - 3, top + 4, hw * 2 + 6, look.hairStyle === 'long' ? 34 : 26, hair);
    if (look.hairStyle === 'wild') for (let i = 0; i < 6; i++) px(cx - hw - 5 + i * 5, top + 2 + (i % 2) * 3, 3, 4, hair);
  }
  // the head, by kind: humans oval; stonewrought blocky; fen-kin narrow; brasskin angular
  const jaw = look.jaw;
  for (let y = top; y <= chin; y++) {
    const t = (y - top) / (chin - top);
    let w;
    if (look.kind === 'stonewrought') w = hw - (t > 0.85 ? (t - 0.85) * 30 : 0) - (t < 0.1 ? (0.1 - t) * 20 : 0);
    else if (look.kind === 'brasskin') w = hw - Math.abs(t - 0.45) * 6 - (t > 0.8 ? (t - 0.8) * 22 : 0);
    else w = hw * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.42) / 0.62, 2))) * (t > 0.6 ? (1 - (t - 0.6) * (1.2 - jaw) * 0.9) : 1);
    if (w < 2) w = 2;
    px(cx - w, y, w * 2, 1, skin);
    if (y > top + 3 && y < chin - 2) { px(cx - w, y, 1, 1, dark); px(cx + w - 1, y, 1, 1, dark); }
    if (y < top + 8) px(cx - w + 2, y, w * 2 - 4, 1, light);
  }
  // ears by kind
  const ey = top + 16;
  const ear = (side) => {
    const x = side < 0 ? cx - hw - 3 : cx + hw;
    switch (KIND_LOOK[look.kind].ears) {
      case 'point': px(x, ey - 4, 3, 8, skin); px(side < 0 ? x - 1 : x + 3, ey - 7, 1, 4, skin); break;
      case 'leaf': px(x, ey - 5, 3, 9, '#7fa860'); px(side < 0 ? x - 2 : x + 3, ey - 8, 2, 5, '#5f8a48'); break;
      case 'fin': px(x, ey - 6, 3, 12, shade(skin, 0.9)); px(side < 0 ? x - 2 : x + 3, ey - 3, 2, 8, '#587a58'); break;
      case 'plate': px(x, ey - 4, 3, 8, '#8a6a20'); px(x + 1, ey - 2, 1, 4, '#ffe08a'); break;
      case 'flat': px(x, ey - 2, 3, 5, dark); break;
      default: px(x, ey - 3, 3, 7, skin); px(x + 1, ey - 1, 1, 3, dark);
    }
  };
  ear(-1); ear(1);
  // eyes
  const eyY = top + 15;
  const eyeW = look.eyes === 'wide' ? 5 : look.eyes === 'narrow' ? 5 : 4;
  const eyeH = look.eyes === 'narrow' ? 1 : look.eyes === 'wide' ? 3 : 2;
  const eyeOff = Math.round(hw * 0.45);
  for (const sd of [-1, 1]) {
    const x = cx + sd * eyeOff - Math.floor(eyeW / 2);
    px(x, eyY, eyeW, eyeH, look.kind === 'duskborn' ? '#1a1428' : '#f4f0e8');
    px(x + (sd < 0 ? 1 : eyeW - 3), eyY, 2, eyeH, look.eyeInk);
    if (look.eyes === 'heavy') px(x, eyY - 1, eyeW, 1, dark);
    // brows
    const by = eyY - (look.brows === 'arched' ? 3 : 2);
    px(x - 1, by, eyeW + 2, look.brows === 'heavy' ? 2 : 1, look.brows === 'thin' ? shade(hair, 0.8) : hair);
    if (look.brows === 'arched') px(x + (sd < 0 ? eyeW : -1), by + 1, 1, 1, hair);
  }
  if (age >= 2) { for (const sd of [-1, 1]) px(cx + sd * (eyeOff + 3), eyY + 3, 2, 1, dark); }   // crow's feet
  // nose
  const nY = eyY + 4;
  switch (look.nose) {
    case 'broad': px(cx - 2, nY, 4, 5, dark); px(cx - 3, nY + 4, 6, 1, dark); break;
    case 'hooked': px(cx, nY, 1, 3, dark); px(cx + 1, nY + 2, 1, 3, dark); px(cx - 1, nY + 5, 3, 1, dark); break;
    case 'snub': px(cx - 1, nY + 2, 2, 2, dark); px(cx - 2, nY + 4, 4, 1, dark); break;
    case 'broken': px(cx, nY, 1, 2, dark); px(cx - 1, nY + 2, 1, 2, dark); px(cx - 2, nY + 4, 4, 1, dark); break;
    default: px(cx, nY, 1, 5, dark); px(cx - 1, nY + 4, 3, 1, dark);
  }
  // mouth
  const mY = nY + 8;
  const lip = shade(skin, 0.6);
  switch (look.mouth) {
    case 'smile': px(cx - 3, mY, 6, 1, lip); px(cx - 4, mY - 1, 1, 1, lip); px(cx + 3, mY - 1, 1, 1, lip); break;
    case 'frown': px(cx - 3, mY, 6, 1, lip); px(cx - 4, mY + 1, 1, 1, lip); px(cx + 3, mY + 1, 1, 1, lip); break;
    case 'set': px(cx - 4, mY, 8, 1, lip); px(cx - 4, mY + 1, 8, 1, shade(skin, 0.85)); break;
    case 'open': px(cx - 2, mY, 4, 2, '#3a1a1a'); px(cx - 3, mY - 1, 6, 1, lip); break;
    default: px(cx - 3, mY, 6, 1, lip);
  }
  // beard
  if (look.beard !== 'none') {
    const b = hair;
    if (look.beard === 'stubble') { for (let i = 0; i < 14; i++) px(cx - 6 + (i * 5) % 12, mY + 2 + (i % 3) * 2, 1, 1, shade(b, 0.8)); }
    if (look.beard === 'short' || look.beard === 'full' || look.beard === 'braided') {
      const h = look.beard === 'short' ? 5 : 9;
      px(cx - hw + 3, mY + 2, hw * 2 - 6, h, b);
      px(cx - 3, mY, 6, 1, lip);
      if (look.beard === 'braided') { px(cx - 1, mY + 2 + h, 2, 6, b); px(cx - 2, mY + 4 + h, 4, 1, '#c9a86a'); }
    }
    if (look.beard === 'moustache' || look.beard === 'goatee') { px(cx - 5, mY - 2, 10, 2, b); }
    if (look.beard === 'goatee') { px(cx - 2, mY + 2, 4, 6, b); }
  }
  // hair front / top
  const ht = top - 1;
  switch (look.hairStyle) {
    case 'shaved': px(cx - hw + 1, ht + 1, hw * 2 - 2, 3, shade(skin, 0.9)); break;
    case 'crest': px(cx - 2, ht - 6, 4, 12, hair); px(cx - hw + 1, ht + 2, hw * 2 - 2, 2, shade(skin, 0.9)); break;
    case 'bowl': px(cx - hw - 1, ht, hw * 2 + 2, 9, hair); break;
    case 'bun': px(cx - hw + 1, ht, hw * 2 - 2, 6, hair); px(cx - 3, ht - 5, 6, 5, hair); break;
    case 'curls': for (let i = 0; i < 9; i++) px(cx - hw - 1 + i * Math.round(hw / 4), ht - 2 + (i % 2) * 2, 4, 6, hair); px(cx - hw, ht + 2, hw * 2, 5, hair); break;
    case 'cropped': px(cx - hw + 1, ht, hw * 2 - 2, 6, hair); break;
    case 'tail': px(cx - hw + 1, ht, hw * 2 - 2, 6, hair); px(cx + hw - 2, ht + 6, 4, 18, hair); break;
    case 'braid': px(cx - hw + 1, ht, hw * 2 - 2, 7, hair); px(cx - hw - 2, ht + 7, 3, 24, hair); for (let i = 0; i < 6; i++) px(cx - hw - 2, ht + 9 + i * 4, 3, 1, shade(hair, 0.7)); break;
    default: px(cx - hw + 1, ht, hw * 2 - 2, 7, hair); px(cx - hw + 3, ht + 7, hw - 2, 3, hair);   // long: a fringe
  }
  // marks by kind
  switch (look.mark) {
    case 'embers': for (let i = 0; i < 7; i++) px(cx - hw + 4 + (i * 7) % (hw * 2 - 8), top + 10 + (i * 5) % 22, 1, 1, i % 2 ? '#ff9a4a' : '#ffd76a'); break;
    case 'cracks': px(cx + look.markSide * 5, top + 8, 1, 10, shade(skin, 0.5)); px(cx + look.markSide * 6, top + 14, 2, 1, shade(skin, 0.5)); break;
    case 'leaves': px(cx - hw + 2, top + 2, 3, 2, '#5f8a48'); px(cx + hw - 5, top + 3, 3, 2, '#8fb34a'); break;
    case 'frost': for (let i = 0; i < 5; i++) px(cx + look.markSide * (hw - 4), top + 12 + i * 3, 2, 1, '#e9f4ff'); break;
    case 'dusk': px(cx - eyeOff - 3, eyY + 2, eyeW + 4, 1, '#2c2040'); px(cx + eyeOff - eyeW + 1, eyY + 2, eyeW + 4, 1, '#2c2040'); break;
    case 'gills': for (let i = 0; i < 3; i++) px(cx + look.markSide * (hw - 3), top + 20 + i * 3, 2, 1, '#3a5a3a'); break;
    case 'rivets': px(cx - hw + 3, top + 6, 1, 1, '#ffe08a'); px(cx + hw - 4, top + 6, 1, 1, '#ffe08a'); px(cx, chin - 4, 1, 1, '#ffe08a'); break;
    case 'mole': px(cx + look.markSide * 4, mY - 3, 1, 1, shade(skin, 0.5)); break;
    default: break;
  }
  if (look.freckles) for (let i = 0; i < 8; i++) px(cx - 6 + (i * 3) % 12, nY + (i % 3), 1, 1, shade(skin, 0.8));
  // scars, from fights survived
  for (let i = 0; i < scars; i++) {
    const sx = cx + (i % 2 ? 1 : -1) * (3 + i * 3);
    px(sx, eyY - 5 + i * 4, 1, 7, shade(skin, 0.6));
  }
  // headgear by job
  switch (gear) {
    case 'helm': px(cx - hw - 1, ht - 2, hw * 2 + 2, 8, '#9fb0c0'); px(cx - hw - 1, ht + 6, hw * 2 + 2, 1, '#6a7a88'); px(cx - 1, ht - 5, 2, 4, '#c9d4de'); break;
    case 'cap': px(cx - hw + 1, ht - 1, hw * 2 - 2, 5, '#e6e2d8'); px(cx - hw + 1, ht + 4, hw * 2 - 2, 1, '#8fd694'); break;
    case 'hood': px(cx - hw - 2, ht - 3, hw * 2 + 4, 12, '#4a3a6a'); px(cx - hw - 2, ht + 9, 3, 30, '#4a3a6a'); px(cx + hw - 1, ht + 9, 3, 30, '#4a3a6a'); break;
    case 'coif': px(cx - hw - 1, ht, hw * 2 + 2, 4, '#cfc6a8'); px(cx - hw - 1, ht + 4, 2, 24, '#cfc6a8'); px(cx + hw - 1, ht + 4, 2, 24, '#cfc6a8'); break;
    case 'band': px(cx - hw, ht + 4, hw * 2, 2, '#8a6a4a'); break;
    default: break;
  }
  return cv;
}

/** The look in words, for the sheet. */
export function lookLine(look, who) {
  if (!look) return '';
  const kind = (KINDS.find((k) => k.id === look.kind) || { name: look.kind }).name;
  const age = Math.min(6, Math.floor(((who && who.planesServed) | 0) / 3));
  const ageWord = age >= 5 ? 'grey' : age >= 3 ? 'greying' : age >= 1 ? 'seasoned' : 'young';
  const sex = look.sex === 'f' ? 'a woman' : look.sex === 'm' ? 'a man' : 'a person';
  const hairWord = look.hairStyle === 'shaved' ? 'a shaved head' : `${look.hairStyle} hair`;
  return `${kind}, ${sex}, ${ageWord} · ${hairWord}, ${look.eyes} eyes, ${look.nose} nose${look.beard !== 'none' ? `, ${look.beard === 'none' ? '' : look.beard} beard` : ''}`;
}

// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  const looks = new Set();
  for (let i = 0; i < 60; i++) looks.add(faceKey(rollLook(i * 7919 + 1, {}), { planesServed: 0 }));
  if (looks.size < 55) problems.push(`sixty rolls gave only ${looks.size} faces`);
  const sexes = { f: 0, m: 0, x: 0 };
  for (let i = 0; i < 200; i++) sexes[rollLook(i * 31 + 7, {}).sex]++;
  if (!(sexes.f > 60 && sexes.m > 60 && sexes.x > 0)) problems.push(`sex split ${JSON.stringify(sexes)}`);
  if (rollLook(3, { blurb: 'Hits only what comes to her.' }).sex !== 'f') problems.push('the roster says she');
  if (rollLook(3, { blurb: 'Does not mend himself.' }).sex !== 'm') problems.push('the roster says he');
  const kinds = new Set();
  for (let i = 0; i < 300; i++) kinds.add(rollLook(i * 97 + 5, {}).kind);
  if (kinds.size < 7) problems.push(`only ${kinds.size} kinds seen`);
  if (rollLook(4, {}, { kind: 'rimeling' }).kind !== 'rimeling') problems.push('a forced kind');
  let bearded = 0;
  for (let i = 0; i < 100; i++) if (rollLook(i * 13 + 1, {}, { sex: 'f', kind: 'human' }).beard !== 'none') bearded++;
  if (bearded > 0) problems.push('human women do not roll beards');
  const l = rollLook(9, {});
  const cv = paintFace(l, { planesServed: 7, blooded: 8, job: 'Guard' }, () => null);
  if (cv !== null) problems.push('no canvas means null');
  if (faceKey(l, { planesServed: 0 }) === faceKey(l, { planesServed: 12 })) problems.push('age must change the key');
  if (headgearOf('Guard') !== 'helm' || headgearOf('Healer') !== 'cap' || headgearOf('Retainer') !== 'none') problems.push('headgear');
  if (!lookLine(l, {})) problems.push('look line');
  return problems;
}
