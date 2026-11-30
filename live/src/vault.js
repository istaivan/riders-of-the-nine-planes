// ============================================================================
// THE ATELIER VAULT, READ SIDE — one fetch, 441 assets, and a directory you
// can ask questions of.
//
// v4.75. Written because the file count crossed itch's ~1000 ceiling and the
// release emitted one zip instead of three — and then written PROPERLY,
// because the first attempt was file-count theatre:
//
//     441 assets, 491 KB loose  ->  zipped: 520 KB. WORSE.
//
// A ZIP spends about ninety bytes an entry on local and central headers. Over
// 441 members that is 38.8 KB of pure overhead, which is more than the whole
// saving. The container was making the download bigger to make one number
// smaller, and a player would have paid for it.
//
// ── SO: ATL1 ──────────────────────────────────────────────────────────────
//
//     'ATL1' | ver | flags | dirLen u32 | count u32 | <zlib directory> | <payloads>
//
// The directory is ONE deflated JSON object — 5.5 KB for 441 members against a
// ZIP's 38.8 KB — and every payload is stored RAW, concatenated. Two
// consequences, both deliberate:
//
//   1. THE CONTAINER IS NOT BIGGER THAN ITS CONTENTS. 101.1% of the loose
//      bytes, all of it the directory. 440 fewer files for one per cent.
//   2. SERVING AN ASSET IS A SLICE, NOT A DECOMPRESSION. The page inflates
//      5.5 KB once at boot; after that every asset is a `subarray` and a Blob.
//      A per-member-deflate container would burn CPU on every sprite for bytes
//      it cannot get back, because PNG is already compressed.
//
// ── AND THE PART THAT IS NOT ABOUT SIZE AT ALL ────────────────────────────
// A directory on disk answers exactly one question: does this name exist. The
// vault's directory carries each member's KIND and GROUP, so the game can ask
// the questions it actually has —
//
//     every cycling ground · every road icon · every store mark · what kind is
//     this · how many enemy sprites are there
//
// — and a generator that adds a sixth store mark is picked up with no code
// change. `group('store')` is the whole point; the byte count is the excuse.
//
// ── FAIL-SOFT, ALWAYS ─────────────────────────────────────────────────────
// This is an OPTIMISATION and never a dependency. Every accessor answers null
// until the vault has landed, and `getImg` falls straight through to the loose
// file — which the packager only omits once it has confirmed the vault holds
// it. A build with no vault at all is a correct build that is merely larger.
// ============================================================================

const state = {
  ready: false,
  tried: false,
  settled: false,   // the open() attempt has finished, one way or the other
  waiting: [],      // callers parked until it has
  dir: null,        // name -> [offset, length, kind, group]
  bytes: null,      // Uint8Array of all payloads, concatenated
  urls: new Map(),  // name -> object URL, made once
  groups: null,     // group -> [name...]
};

export const VAULT_URL = 'assets/gen.pax';

/** MIME by extension, so a Blob URL is something the browser will render. */
const MIME = {
  png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml',
  iff: 'application/octet-stream', fbk: 'application/octet-stream',
  json: 'application/json',
};

function mimeOf(name) {
  const ext = String(name).split('.').pop().toLowerCase();
  return MIME[ext] || 'application/octet-stream';
}

async function inflate(bytes) {
  // zlib, not raw deflate — the writer uses `zlib.compress`. Native
  // DecompressionStream handles it; no library, nothing added to the file
  // count, which is the whole point of the exercise.
  if (typeof DecompressionStream !== 'function') return null;
  const ds = new DecompressionStream('deflate');
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function u32(b, i) {
  return ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
}

/**
 * Open the vault. Safe to call repeatedly; the fetch happens once.
 * Never throws — a vault that will not open is a vault the game does without.
 */
/**
 * HAS THE ATTEMPT FINISHED, whether or not it worked?
 *
 * v5.46. `isOpen()` conflates "not there" with "not yet", and a caller that
 * cannot tell those apart will fall back to a loose file that a packaged build
 * does not contain — which is exactly what shipped: dozens of 404s per load
 * for `assets/gen/mount-*.png`, every one of them a picture that IS in the
 * vault and was asked for a quarter of a second too early.
 */
export function settled() { return state.settled; }

/**
 * Run `cb` when the attempt has finished — at once if it already has.
 *
 * This is the whole repair. The old code raced: it asked for the loose path
 * and hung a single `onerror` retry off it, so if the vault had not landed by
 * the time that error arrived the image stayed broken FOREVER, because an
 * Image fires `error` once. Parking the caller cannot lose that race.
 */
export function whenReady(cb) {
  if (typeof cb !== 'function') return;
  if (state.settled) { cb(state.ready); return; }
  state.waiting.push(cb);
}

function settle(okay) {
  state.settled = true;
  const q = state.waiting;
  state.waiting = [];
  for (const cb of q) { try { cb(okay); } catch (_) { /* one bad caller is not the rest */ } }
  return okay;
}

export async function open(url) {
  if (state.tried) return state.ready;
  state.tried = true;
  try {
    const res = await fetch(url || VAULT_URL);
    if (!res.ok) return settle(false);
    const raw = new Uint8Array(await res.arrayBuffer());
    if (raw.length < 14) return settle(false);
    if (raw[0] !== 0x41 || raw[1] !== 0x54 || raw[2] !== 0x4c || raw[3] !== 0x31) {
      return settle(false);                          // not 'ATL1'
    }
    const dirLen = u32(raw, 6);
    const count = u32(raw, 10);
    const dirBytes = raw.subarray(14, 14 + dirLen);
    const json = await inflate(dirBytes);
    if (!json) return settle(false);
    const dir = JSON.parse(new TextDecoder().decode(json));
    if (Object.keys(dir).length !== count) return settle(false);
    state.dir = dir;
    state.bytes = raw.subarray(14 + dirLen);
    state.groups = null;
    state.ready = true;
    return settle(true);
  } catch (_) {
    return settle(false);
  }
}

export function isOpen() { return state.ready; }
export function size() { return state.ready ? Object.keys(state.dir).length : 0; }

/** Does the vault hold this? `name` is the bare filename, not a path. */
export function has(name) {
  return !!(state.ready && state.dir[name]);
}

/** The raw bytes of one member, or null. */
export function bytesOf(name) {
  if (!state.ready) return null;
  const e = state.dir[name];
  if (!e) return null;
  return state.bytes.subarray(e[0], e[0] + e[1]);
}

/**
 * A URL the browser can put in an `<img>`. Made once per member and kept —
 * revoking and remaking on every frame is how a page ends up allocating a
 * megabyte a second.
 */
export function urlOf(name) {
  if (!state.ready) return null;
  if (state.urls.has(name)) return state.urls.get(name);
  const b = bytesOf(name);
  if (!b) return null;
  const url = URL.createObjectURL(new Blob([b], { type: mimeOf(name) }));
  state.urls.set(name, url);
  return url;
}

/** `raster` | `vector` | `cycling` | `other`, or null if not held. */
export function kindOf(name) {
  if (!state.ready) return null;
  const e = state.dir[name];
  return e ? e[2] : null;
}

/**
 * EVERY MEMBER OF A GROUP. The capability a directory cannot offer.
 *
 * `group('store')` gives the five store marks; add a sixth to the generator
 * and it appears here with no code change. That is the difference between a
 * folder and an index.
 */
export function group(gid) {
  if (!state.ready) return [];
  if (!state.groups) {
    state.groups = {};
    for (const name of Object.keys(state.dir)) {
      const g = state.dir[name][3] || 'other';
      (state.groups[g] || (state.groups[g] = [])).push(name);
    }
    for (const g of Object.keys(state.groups)) state.groups[g].sort();
  }
  return state.groups[gid] ? state.groups[gid].slice() : [];
}

/** Every group name the vault knows. For the making-of page and for tests. */
export function groups() {
  if (!state.ready) return [];
  group('__prime');
  return Object.keys(state.groups).filter((g) => g !== '__prime').sort();
}

/** What the vault cost, for the making-of glass. */
export function report() {
  if (!state.ready) return null;
  let bytes = 0;
  for (const n of Object.keys(state.dir)) bytes += state.dir[n][1];
  return { members: size(), bytes, groups: groups().length };
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];

  // BEFORE IT LANDS, EVERY ACCESSOR ANSWERS SAFELY. This is the whole
  // fail-soft contract: a vault that has not arrived must be indistinguishable
  // from a vault that does not exist, and neither may throw on a render path.
  if (isOpen()) problems.push('the vault reported open before anything was fetched');
  if (has('anything.png')) problems.push('an unopened vault claimed to hold something');
  if (bytesOf('anything.png') !== null) problems.push('an unopened vault returned bytes');
  if (urlOf('anything.png') !== null) problems.push('an unopened vault returned a URL');
  if (kindOf('anything.png') !== null) problems.push('an unopened vault reported a kind');
  if (group('store').length) problems.push('an unopened vault returned a group');
  if (groups().length) problems.push('an unopened vault listed groups');
  if (report() !== null) problems.push('an unopened vault filed a report');
  if (size() !== 0) problems.push('an unopened vault had a size');

  // AND NONE OF THAT THREW. Checked explicitly, because these run inside
  // `getImg`, which runs inside a frame.
  let threw = null;
  try {
    has(null); bytesOf(undefined); urlOf(''); kindOf(0); group(null); groups();
  } catch (e) { threw = e; }
  if (threw) problems.push(`an accessor threw on rubbish: ${threw.message}`);

  // THE MIME TABLE COVERS WHAT THE VAULT ACTUALLY CARRIES. A Blob with the
  // wrong type is an image that silently will not render.
  for (const ext of ['png', 'svg', 'webp', 'iff']) {
    if (!MIME[ext]) problems.push(`the vault cannot type a .${ext}`);
  }
  if (mimeOf('a.svg') !== 'image/svg+xml') problems.push('an SVG would be served as the wrong type');
  if (mimeOf('a.PNG') !== 'image/png') problems.push('an upper-case extension was not recognised');
  if (mimeOf('nodots') === undefined) problems.push('a nameless extension had no fallback');

  return problems;
}
