// mountcards.js - V1209_MOUNT_CARDS: a painted 2D card per mount (Riders 12.09, brief s5.6b).
//
// The audit (2026-11-13): MOUNTS has 96 rows; 16 carry a bespoke `portrait` webp. The other 80 fell through
// game.mountArt() to AURA_MOUNT[arcana:gait] - EIGHT family plates - so a Brass Dray, a Null Roc and a Cloud
// Pegasus (all aether:even) shared one pegasus picture, and the 80 heraldic assets/gen/mount-<id>.png cards
// sat unreachable behind that plate. Douglas: "redundant images that don't relate to their text description".
//
// This paints a card per mount at runtime from what the row SAYS it is: the silhouette class arcscenes.classOf
// derives from id+name (the same six classes the arc scenes and the Unmaking skeleton use, so the card, the
// cutscene and the death agree on what the beast is), the mount's own colour and arcana tint, its glyph and
// name. game.getImg('card:mount:<id>') returns the canvas (complete/naturalWidth stamped like every cached
// picture), and game.mountArt() asks for it before the family plate. Bespoke portraits still win; Steam
// extras still win over those. Additive: AURA_MOUNT and assets/gen stay as they were.
import { MOUNTS, PLANES } from './data.js';
import { classOf, paintMount, CLASSES } from './arcscenes.js';

export const MARK = 'V1209_MOUNT_CARDS';
export const SCHEME = 'card:mount:';
export const CARD_W = 128, CARD_H = 128;

const ARCANA_TINT = {
  verdure: '#2f6b3a', ember: '#8a3a1e', rime: '#2c5f80', gold: '#8a7124', iron: '#4a4f58',
  salt: '#6f7f86', umbra: '#3b2a52', void: '#1a1230', aether: '#4c5f9a', material: '#5d5242',
};

/** A `portrait` that is itself a shared AURA_MOUNT family plate (assets/gen/aura-mount-*) is not a portrait of THIS mount. */
export function isBespoke(m) { return !!(m && ((m.portrait && !/assets\/gen\/aura-mount-/.test(m.portrait)) || (typeof RASTER !== 'undefined' && RASTER.has(m.id)))); }   // V1211_RASTER_PANES
// V1211_RASTER_PANES - the 80 carded mounts now have a painted bust each (assets/mount-<id>.webp, sliced from five briefed contact sheets,
// each cell written from the row's own name/arcana/colour and bound to it by position). They are bespoke now; the runtime card stays the fallback.
export const RASTER = new Set(['stagbeetle', 'salamander', 'naga', 'aurochs', 'roc', 'colossus', 'djinn', 'behemoth', 'tuftbeak', 'rustmuzzle', 'yondercat', 'quivering', 'delveshark', 'cockatricecob', 'destrier', 'regnant', 'sable', 'palfrey', 'tourney', 'emeritus', 'caravan', 'tariff', 'bondedroc', 'consignment', 'kelpie', 'marque', 'ninthrider', 'slade', 'unmaking', 'aurelsown', 'veshsown', 'firstridden', 'gildedgrey', 'exchangebay', 'vaulthorse', 'escrowdrake', 'auditsteed', 'writwyrm', 'shallowscob', 'drownedgrey', 'trenchhorse', 'saltkelpie', 'tidebull', 'brinenaga', 'yardengine', 'pistoncourser', 'governorsteed', 'brassdray', 'clockdrake', 'flywheelmare', 'ashmare', 'kilnhound', 'slagbeast', 'firedwyrm', 'mournsteed', 'clinkercolt', 'hushmare', 'chordhorse', 'betweenbeast', 'restsable', 'nullroc', 'chordling_m', 'chainhorse', 'nailmare', 'undermost_m', 'gallowsgrey', 'lastlink', 'firstsaddle', 'steppeking', 'ninefoldgrey', 'localpride', 'homeward', 'ostlerspride', 'ninthhorse', 'unridden', 'firstmare', 'lastcavalier', 'thingbeneath', 'ninthstanchion', 'thelongway']);
export function portraitOf(m) { return m && RASTER.has(m.id) ? `assets/mount-${m.id}.webp` : (m ? m.portrait : null); }
const isBespoke0 = isBespoke;
export { isBespoke0 as isBespokeRow };
export function cardKey(m) { return m && m.id ? SCHEME + m.id : null; }
export function isCardKey(path) { return typeof path === 'string' && path.startsWith(SCHEME); }
export function mountOfKey(path) {
  if (!isCardKey(path)) return null;
  const id = path.slice(SCHEME.length);
  return MOUNTS.find((m) => m.id === id) || null;
}

function hexRgb(hex) {
  const h = String(hex || '#888888').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shade(hex, k, a = 1) {
  const [r, g, b] = hexRgb(hex).map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
  return `rgba(${r},${g},${b},${a})`;
}

/** Paint one mount's card into ctx at (0,0) size W x H. Headless-safe: every call is a plain 2D primitive. */
export function paintCard(ctx, m, W = CARD_W, H = CARD_H) {
  if (!ctx || !m) return false;
  const cls = classOf(m);
  const tint = ARCANA_TINT[m.arcana] || ARCANA_TINT.material;
  const col = m.color || '#d9c9a3';
  // plate: arcana field, darker at the foot
  const g = ctx.createLinearGradient ? ctx.createLinearGradient(0, 0, 0, H) : null;
  if (g && g.addColorStop) { g.addColorStop(0, shade(tint, 1.25)); g.addColorStop(1, shade(tint, 0.55)); ctx.fillStyle = g; }
  else ctx.fillStyle = tint;
  ctx.fillRect(0, 0, W, H);
  // inner frame in the mount's own colour
  ctx.strokeStyle = shade(col, 1.1, 0.9); ctx.lineWidth = Math.max(2, W / 42);
  ctx.strokeRect(ctx.lineWidth, ctx.lineWidth, W - ctx.lineWidth * 2, H - ctx.lineWidth * 2);
  // ground line the beast stands on
  const groundY = H * 0.74;
  ctx.fillStyle = shade(tint, 0.4, 0.8); ctx.fillRect(W * 0.1, groundY, W * 0.8, Math.max(1, H * 0.012));
  // the beast: the arc scenes' class silhouette, facing right, lit volume (never a Fable body here - a card is a glyph)
  paintMount(ctx, cls, W * 0.5, groundY, H * 0.3, col, { facing: 1, body: false, t: 0 });
  // glyph top-left, class tag top-right
  ctx.fillStyle = shade(col, 1.35, 0.95);
  ctx.font = `bold ${Math.round(H * 0.14)}px monospace`; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
  ctx.fillText(String(m.glyph || '?'), W * 0.07, H * 0.06);
  ctx.font = `${Math.round(H * 0.085)}px sans-serif`; ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.fillText(cls.toUpperCase(), W * 0.93, H * 0.08);
  // name band
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, H * 0.8, W, H * 0.2);
  ctx.fillStyle = '#f2ead8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const name = String(m.name || m.id);
  let px = Math.round(H * 0.11);
  ctx.font = `bold ${px}px sans-serif`;
  while (px > 7 && ctx.measureText && ctx.measureText(name).width > W * 0.92) { px--; ctx.font = `bold ${px}px sans-serif`; }
  ctx.fillText(name, W / 2, H * 0.9);
  return true;
}

/** Build the card as a canvas that game.getImg can cache (complete + naturalWidth like a decoded picture). */
export function buildCard(m, W = CARD_W, H = CARD_H) {
  if (typeof document === 'undefined' || !m) return null;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  paintCard(ctx, m, W, H);
  c.complete = true; c.naturalWidth = W; c.naturalHeight = H;
  return c;
}

/** Which mounts the cards serve: every row WITHOUT a bespoke portrait (the 80 at 12.09). */
export function cardedMounts(mounts = MOUNTS) { return mounts.filter((m) => m && !isBespoke(m)); }   // 80 + the 6 plate-portraits at 12.09

/** Harness ctx: counts primitives so a blank card is a number that fails. */
export function countingCtx() {
  const counts = { total: 0 };
  const target = {
    createLinearGradient() { return { addColorStop() {} }; },
    measureText(s) { return { width: String(s == null ? '' : s).length * 7 }; },
  };
  return new Proxy(target, {
    get(t, k) {
      if (k === 'counts') return counts;
      if (k in t) return t[k];
      if (['fillStyle', 'strokeStyle', 'lineWidth', 'font', 'textAlign', 'textBaseline', 'globalAlpha', 'lineCap', 'lineJoin'].includes(k)) return undefined;
      return () => { counts.total++; counts[k] = (counts[k] | 0) + 1; };
    },
    set() { return true; },
  });
}

export function selfCheck() {
  const problems = [];
  const carded = cardedMounts();
  if (carded.length + MOUNTS.filter(isBespoke).length !== MOUNTS.length) problems.push('mountcards: carded + bespoke != MOUNTS');
  const seen = {};
  for (const m of carded) {
    const ctx = countingCtx();
    try { paintCard(ctx, m); } catch (e) { problems.push(`mountcards: ${m.id} threw ${e.message}`); continue; }
    if (ctx.counts.total < 12) problems.push(`mountcards: ${m.id} drew ${ctx.counts.total} primitives`);
    seen[classOf(m)] = (seen[classOf(m)] | 0) + 1;
  }
  for (const c of CLASSES) if (!seen[c] && carded.some((m) => classOf(m) === c)) problems.push(`mountcards: class ${c} never painted`);
  if (mountOfKey(SCHEME + 'courser') !== MOUNTS[0] && MOUNTS[0].id === 'courser') problems.push('mountcards: key does not resolve courser');
  if (buildCard(MOUNTS[0]) !== null && typeof document === 'undefined') problems.push('mountcards: built a canvas with no document');
  void PLANES;
  return problems;
}
