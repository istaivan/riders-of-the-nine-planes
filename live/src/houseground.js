// ============================================================================
// HOUSE GROUND — the cadastre files do a job in play, not just on splash.
//
// Claude filed .tld / .doi / .ndc / .dxf as attract-page thumbs (drawThumb
// reads the PNG atlas; `form: '.dxf'` is a label). This module is the
// caller those formats never had:
//
//   TLD / DOI / QOI / SCR  →  the floor you ride on
//   NDC tithe cube         →  what a holding actually yields
//   DXF cadastral sheet    →  the parcel plate drawn on the HUD
//
// Fail-soft: if glue, pax or a decoder is late, the existing webp floor
// and the formula tithe answer. The page never 404s for a house file.
// ============================================================================

const PAX = './polyasset/cadastre/bundle.pax';

const GROUND = {
  verdure: 'terrain-ledger.tld',
  ember:   'lith-slag.doi',
  rime:    'lith-ice.scr',
  umbra:   'lith-void.doi',
  aether:  'lith-brass.qoi',
};

const FAMILIES = ['verdure', 'ember', 'rime', 'umbra', 'aether'];

const cache = {
  ground: {},   // arcana -> HTMLCanvasElement
  from: {},     // arcana -> 'tld'|'doi'|...|'twin'
  tithe: null,  // decoded cube or null
  plate: null,  // { lines, circles, polys }
};

function pa() {
  return (typeof window !== 'undefined' && window.polyasset) || null;
}

function toCanvas(decoded) {
  if (!decoded || !decoded.rgba) return null;
  const c = document.createElement('canvas');
  c.width = decoded.width;
  c.height = decoded.height;
  const ctx = c.getContext('2d');
  ctx.putImageData(new ImageData(decoded.rgba, decoded.width, decoded.height), 0, 0);
  return c;
}

async function loadGround(arcana, house) {
  const api = pa();
  if (!api || !api.packedStill) return;
  try {
    const r = await api.packedStill(house, PAX);
    if (r && r.ok && r.canvas) {
      cache.ground[arcana] = r.canvas;
      cache.from[arcana] = r.from || house.split('.').pop();
      return;
    }
    if (r && r.decoded) {
      const c = toCanvas(r.decoded);
      if (c) { cache.ground[arcana] = c; cache.from[arcana] = r.from || 'house'; }
    }
  } catch (_) { /* twin / formula answers */ }
}

async function loadTithe() {
  const api = pa();
  if (!api || !api.packedMember || !api.ready) return;
  try {
    await api.ready;
    const buf = await api.packedMember('tithe.ndc', PAX);
    if (!window.decodeNDC) return;
    cache.tithe = window.decodeNDC(buf);
  } catch (_) { cache.tithe = null; }
}

async function loadPlate() {
  const api = pa();
  if (!api || !api.packedMember) return;
  try {
    await api.ready;
    const buf = await api.packedMember('cadastral-sheet.dxf', PAX);
    if (!window.decodeDXF) return;
    cache.plate = window.decodeDXF(buf);
  } catch (_) { cache.plate = null; }
}

let primed = false;
export function primeHouseGround() {
  if (primed) return;
  primed = true;
  const go = () => {
    for (const [arc, house] of Object.entries(GROUND)) loadGround(arc, house);
    loadTithe();
    loadPlate();
  };
  const api = pa();
  if (api && api.ready) api.ready.then(go, go);
  else setTimeout(go, 80);
}

export function groundCanvas(arcana) {
  return cache.ground[arcana] || null;
}

export function groundFrom(arcana) {
  return cache.from[arcana] || '';
}

/** Tithe cube is plane(9) × family(5) × measure(3). Measure 0 is yield. */
export function titheCell(depth, arcana, measure = 0) {
  const c = cache.tithe;
  if (!c || !c.cells || !c.dims || c.dims.length < 3) return null;
  const p = Math.abs(depth | 0) % (c.dims[0].size || 9);
  let f = FAMILIES.indexOf(arcana);
  if (f < 0) f = 0;
  f = f % (c.dims[1].size || 5);
  const m = (measure | 0) % (c.dims[2].size || 3);
  const idx = (p * (c.dims[1].size || 5) + f) * (c.dims[2].size || 3) + m;
  const v = c.cells[idx];
  return typeof v === 'number' && isFinite(v) ? v : null;
}

export function cadastralPaths() {
  return cache.plate;
}
