// ============================================================================
// COLOUR CYCLING — animation with no frames, and the reason ILBM exists here.
//
// v4.20. `live/polyasset/ilbm.js` has had a working CRNG decoder since v3.66.
// It decoded nothing, because there were no ILBM files in the project and the
// polyasset glue **never loaded it at all** — the script was not in the list.
// A decoder no page can reach is dead code with a self-check attached.
//
// ── WHAT COLOUR CYCLING IS, AND WHY IT IS WORTH THIS MUCH TROUBLE ─────────
// A palette range rotates on a clock. Water flows, embers gutter, frost
// crawls, dust drifts — and there are **no extra frames**. One image, a handful
// of palette indices, and a rate. Mark Ferrari's cycling landscapes are still
// passed around forty years later because nothing since does this, and nothing
// since does it because everything since assumed truecolour and threw the
// palette away.
//
// A game that draws its world out of an indexed palette can have it back for
// the cost of one decoder and this file.
//
// ── LOAD-BEARING, NOT A THUMBNAIL ─────────────────────────────────────────
// The playbook's test: *if you deleted the decoder, would any NUMBER or any
// DECISION change?* Cycling is a SURFACE rather than a number, which is the
// second-strongest position — "a surface the player looks at for a long time,
// long enough that a missing decode would be noticed". So it goes under the
// two longest looks in the newest content:
//
//   THE LISTS   the tilt's sand, with the dust a horse threw up still moving
//               while you decide where to put the lance.
//   THE MARCH   the Standing Mire, the Ash Flats and the Rime Wold — the three
//               biomes whose whole character is that they MOVE. Riding across
//               a still swamp and one where the water is visibly creeping are
//               different experiences, and it costs one palette range.
//
// ── AND IT ADMITS WHEN IT HAS NOT LANDED ──────────────────────────────────
// Same rule as the Honour page's Revenue figure: a fallback that hides itself
// is worse than no fallback. `sourceOf()` reports `ilbm` or `flat`, and the
// caller may say so. A page that prints a flat fill under a heading claiming a
// cycling decode is lying about its own machinery.
// ============================================================================

import * as vault from './vault.js';

/** Every ground we ship as a cycling ILBM, and its flat twin colour. */
export const CYCLING = {
  'lists-sand':     { file: 'assets/gen/lists-sand.iff',     flat: '#b09a72' },
  'cycle-mire':     { file: 'assets/gen/cycle-mire.iff',     flat: '#3c4a3c' },
  'cycle-ashflat':  { file: 'assets/gen/cycle-ashflat.iff',  flat: '#4c4644' },
  'cycle-rimewold': { file: 'assets/gen/cycle-rimewold.iff', flat: '#7e94ac' },
  // v4.75 - the other five. The Reach had eight biomes and three of them
  // moved; the rest were a flat tint, which is the difference between a place
  // and a swatch. The vault paid for these: 441 files became 1, so adding
  // nine more no longer argues with itch's ceiling.
  'cycle-downs':     { file: 'assets/gen/cycle-downs.iff',     flat: '#6e9c6c' },
  'cycle-gloam':     { file: 'assets/gen/cycle-gloam.iff',     flat: '#4a4068' },
  'cycle-saltmarch': { file: 'assets/gen/cycle-saltmarch.iff', flat: '#7f8a86' },
  'cycle-cogwaste':  { file: 'assets/gen/cycle-cogwaste.iff',  flat: '#7a5a3c' },
  'cycle-thinland':  { file: 'assets/gen/cycle-thinland.iff',  flat: '#6a5490' },
  // v5.61 - D4, the Bone Kilns: the first PLANE grounds that move. The
  // CRNG rate inside each file is the plane's own weather rate
  // (PLANES[].weather.rate x 16384) - see tools/gen_cycling.py.
  'cycle-kilnash':   { file: 'assets/gen/cycle-kilnash.iff',   flat: '#2a2426' },
  'cycle-kilnheat':  { file: 'assets/gen/cycle-kilnheat.iff',  flat: '#33222a' },
  'cycle-clinker':   { file: 'assets/gen/cycle-clinker.iff',   flat: '#241c22' },
  // v5.72 - D4 second family: the Singing Void. Trunk ids are
  // void_hush / void_chord / void_between (the briefing guessed
  // void_note / void_floor; the table wins).
  'cycle-voidhush':    { file: 'assets/gen/cycle-voidhush.iff',    flat: '#141a2a' },
  'cycle-voidchord':   { file: 'assets/gen/cycle-voidchord.iff',   flat: '#182238' },
  'cycle-voidbetween': { file: 'assets/gen/cycle-voidbetween.iff', flat: '#101628' },
  'cycle-portal':      { file: 'assets/gen/cycle-portal.iff',      flat: '#102038' },
  // v6.31 - D4, the Salt Reaches and the Cog Wastes. Rates are the
  // planes' own weather (salt-spray 0.24, cold rain 0.30, pressure 0.12,
  // spark-fall 0.22, steam 0.28, over-run 0.20) x 16384, and the reversed
  // flags say which way it runs - rain and sparks fall, steam rises.
  'cycle-saltspray':  { file: 'assets/gen/cycle-saltspray.iff',  flat: '#1c3a44' },
  'cycle-coldrain':   { file: 'assets/gen/cycle-coldrain.iff',   flat: '#16303c' },
  'cycle-pressure':   { file: 'assets/gen/cycle-pressure.iff',   flat: '#0f2029' },
  'cycle-sparkfall':  { file: 'assets/gen/cycle-sparkfall.iff',  flat: '#33301f' },
  'cycle-steam':      { file: 'assets/gen/cycle-steam.iff',      flat: '#3a2a18' },
  'cycle-overrun':    { file: 'assets/gen/cycle-overrun.iff',    flat: '#2b1f12' },
  // v6.47 - D4, the last two families still: the gilded (gold-leaf drift /
  // ticker-tide / ledger-dust) and the under (chain glint / duskfall /
  // quench). Rates are the planes' own weather x 16384.
  'cycle-gildedleaf': { file: 'assets/gen/cycle-gildedleaf.iff', flat: '#3a3018' },
  'cycle-gildedticker': { file: 'assets/gen/cycle-gildedticker.iff', flat: '#342b16' },
  'cycle-gildedvault':  { file: 'assets/gen/cycle-gildedvault.iff',  flat: '#2e251a' },
  'cycle-underchain': { file: 'assets/gen/cycle-underchain.iff', flat: '#1a1024' },
  'cycle-underdusk':  { file: 'assets/gen/cycle-underdusk.iff',  flat: '#160c20' },
  'cycle-underquench':{ file: 'assets/gen/cycle-underquench.iff', flat: '#120a18' },
};

/** Which March biome uses which cycling ground. Others stay still. */
export const BIOME_GROUND = {
  mire: 'cycle-mire',
  ashflat: 'cycle-ashflat',
  rimewold: 'cycle-rimewold',
  // v4.75 - all eight Reach biomes now have ground that moves. `selfCheck`
  // asserts the cover is total, so a ninth biome cannot be added without
  // either a ground or a deliberate note that it is meant to stand still.
  downs: 'cycle-downs',
  gloam: 'cycle-gloam',
  saltmarch: 'cycle-saltmarch',
  cogwaste: 'cycle-cogwaste',
  thinland: 'cycle-thinland',
};

/** Which PLANE draws a cycling ground under its floor tiles. v5.61 -
 *  D4, the Bone Kilns; v5.72 the Singing Void; v6.31 the Salt Reaches
 *  and the Cog Wastes. Other planes stay still; their floorTile PNG is
 *  already the twin, so a missing decode costs exactly the old look. */
export const PLANE_GROUND = {
  kiln_yard: 'cycle-kilnash',
  kiln_fires: 'cycle-kilnheat',
  kiln_slag: 'cycle-clinker',
  void_hush: 'cycle-voidhush',
  void_chord: 'cycle-voidchord',
  void_between: 'cycle-voidbetween',
  salt_shallows: 'cycle-saltspray',
  salt_drowned: 'cycle-coldrain',
  salt_trench: 'cycle-pressure',
  cog_yards: 'cycle-sparkfall',
  cog_engine: 'cycle-steam',
  cog_governor: 'cycle-overrun',
  // v6.47 - D4's last slice. The gilded and the under were the only outer
  // families left still; now every plane in the late game has ground that
  // moves, and the cover is total across the six outer families.
  gilded_approach: 'cycle-gildedleaf',
  gilded_exchange: 'cycle-gildedticker',
  gilded_vaults: 'cycle-gildedvault',
  under_chains: 'cycle-underchain',
  under_head: 'cycle-underdusk',
  under_most: 'cycle-underquench',
};

const state = new Map();   // name -> { img, canvas, ctx, at, tried }

function polyasset() {
  return (typeof window !== 'undefined' && window.polyasset) ? window.polyasset : null;
}

/**
 * `ilbm.js` assigns its api onto `window.polyasset` rather than onto `window`
 * itself — which is right, and is also the kind of detail that produces a
 * silently-null decoder if the caller guesses. Checked here in one place.
 */
function ilbmApi() {
  const pa = polyasset();
  if (!pa || typeof pa.decodeILBM !== 'function') return null;
  if (typeof pa.cycle !== 'function' || typeof pa.paint !== 'function') return null;
  return { decode: pa.decodeILBM, cycle: pa.cycle, paint: pa.paint };
}

/**
 * Ask for a ground. Returns immediately — the fetch happens once, in the
 * background, and until it lands `canvasFor` gives back null and the caller
 * paints its flat twin. Nothing in this file may ever block a frame.
 */
export function request(name) {
  if (!CYCLING[name] || state.has(name)) return;
  const st = { img: null, canvas: null, ctx: null, at: -1, tried: true };
  state.set(name, st);
  const api = ilbmApi();
  if (!api || typeof fetch !== 'function') return;
  // THE VAULT FIRST, and this one matters more than the sprites do. Every
  // other generated asset reaches the screen through `getImg`, which v4.75
  // taught about the vault in one place. This file is the ONE consumer that
  // fetches a generated path by hand, so a packager that omitted the loose
  // `.iff` would have taken the cycling grounds away and left a flat colour
  // behind — no error, no 404 in the console anybody would read, just the
  // best-looking thing in the game quietly gone. That is precisely the shape
  // of defect this project has now found six times. It is wired, not trusted.
  const bytes = vault.bytesOf(CYCLING[name].file.slice('assets/gen/'.length));
  const arrive = bytes
    ? Promise.resolve(bytes)
    : fetch(CYCLING[name].file)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((buf) => new Uint8Array(buf));
  arrive
    .then((raw) => {
      const img = api.decode(raw);
      if (!img || !img.ranges || !img.ranges.length) return;   // no cycling: not worth it
      st.img = img;
      if (typeof document !== 'undefined') {
        st.canvas = document.createElement('canvas');
        st.canvas.width = img.width;
        st.canvas.height = img.height;
        st.ctx = st.canvas.getContext('2d');
      }
    })
    .catch(() => { /* the flat twin answers; see sourceOf */ });
}

/**
 * Re-ask for every ground that has not landed.
 *
 * The vault arrives asynchronously, and the grounds are requested on the first
 * frame that wants one — so on a packaged build the first request can miss the
 * vault AND find no loose file. `game.js` calls this once the vault opens.
 */
export function rerequest() {
  for (const name of Object.keys(CYCLING)) {
    const st = state.get(name);
    if (st && !st.img) { state.delete(name); request(name); }
  }
}

/** `ilbm` when the decode landed and is cycling, `flat` otherwise. */
export function sourceOf(name) {
  const st = state.get(name);
  return (st && st.img) ? 'ilbm' : 'flat';
}

/** The flat twin colour, for the caller's fallback fill. */
export function flatOf(name) {
  return (CYCLING[name] && CYCLING[name].flat) || '#3a3f46';
}

/**
 * A canvas of this ground with its palette rotated to time `t` (seconds), or
 * null if the decode has not landed.
 *
 * REPAINTED AT MOST ONCE PER PALETTE STEP. Rotating the palette is cheap;
 * repainting 4,096 pixels sixty times a second for a change nobody can see is
 * not. The step is derived from the range's own rate, so a fast ember
 * repaints more often than slow frost — which is the file telling us how often
 * it wants to be looked at.
 */
export function canvasFor(name, t) {
  const st = state.get(name);
  if (!st || !st.img || !st.ctx) return null;
  const api = ilbmApi();
  if (!api) return null;
  const hz = Math.max(0.5, (st.img.ranges[0] && st.img.ranges[0].hz) || 6);
  const step = Math.floor(t * hz);
  if (step !== st.at) {
    st.at = step;
    const pal = api.cycle(st.img, t);
    const painted = api.paint(st.img, pal);
    st.ctx.putImageData(
      new ImageData(painted.rgba, painted.width, painted.height), 0, 0);
  }
  return st.canvas;
}

/** How many palette entries this ground actually moves. For the making-of. */
export function movingColours(name) {
  const st = state.get(name);
  if (!st || !st.img) return 0;
  return (st.img.ranges || []).reduce((n, r) => n + (r.high - r.low + 1), 0);
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];

  // EVERY GROUND HAS A FLAT TWIN. A ground with no fallback is a ground that
  // disappears when the fetch fails, which is the one outcome a fail-soft
  // decoder path must never produce.
  for (const [name, def] of Object.entries(CYCLING)) {
    if (!def.file) problems.push(`${name} names no file`);
    if (!/^#[0-9a-f]{6}$/i.test(def.flat || '')) {
      problems.push(`${name} has no flat twin colour`);
    }
    if (!/\.iff$/.test(def.file || '')) problems.push(`${name} is not an ILBM`);
  }

  // EVERY BIOME GROUND POINTS AT ONE THAT EXISTS.
  for (const [biome, ground] of Object.entries(BIOME_GROUND)) {
    if (!CYCLING[ground]) problems.push(`the ${biome} uses "${ground}", which is not shipped`);
  }
  for (const [plane, ground] of Object.entries(PLANE_GROUND)) {
    if (!CYCLING[ground]) problems.push(`plane ${plane} uses "${ground}", which is not shipped`);
  }

  // AND IT REPORTS HONESTLY BEFORE ANYTHING HAS LOADED.
  if (sourceOf('lists-sand') !== 'flat') {
    problems.push('a ground claimed a decode before anything was fetched');
  }
  if (canvasFor('lists-sand', 0) !== null) {
    problems.push('a ground handed back a canvas it does not have');
  }
  if (!/^#/.test(flatOf('nothing-like-this'))) {
    problems.push('an unknown ground had no fallback colour at all');
  }

  // ASKING FOR A GROUND THAT DOES NOT EXIST MUST NOT THROW. This runs on a
  // render path; an exception here is a black screen.
  let threw = null;
  try { request('nothing-like-this'); canvasFor('nothing-like-this', 1); }
  catch (e) { threw = e; }
  if (threw) problems.push(`asking for an unknown ground threw: ${threw.message}`);

  return problems;
}
