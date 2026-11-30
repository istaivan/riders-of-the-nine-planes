// ============================================================================
// STALL TRACE — a console language and a dump an agent can fail.
//
// v2.88 and v3.14 froze the title on shuffle-select. F12 would not open.
// The game clock clamps dt at 50ms, so the stall never appeared in `dt`.
// This watch measures WALL time of update+render, counts ledger blits,
// and writes Rider Trace Language (`.rtl`) — one verb per line, k=v
// tokens, STALL/FAIL in capitals so a grep is a verdict.
//
// Need, not brag: the shelf (console.log, JSON, performance.now in dt)
// already lost twice. Tokenized lines + a budget a harness can replay
// is the job. Cite: flight-recorder traces; need vs brag.
// ============================================================================

export const STALL_BUDGET = {
  dtMs: 80,
  blit: 2,
  wipe: 0,
  bootChunkMs: 500,
};

const RING = 96;

function tok(k, v) {
  if (v == null || v === '') return '';
  const s = String(v).replace(/\s+/g, '_');
  return ` ${k}=${s}`;
}

export class StallWatch {
  constructor(opts = {}) {
    this.budget = { ...STALL_BUDGET, ...(opts.budget || {}) };
    this.speak = opts.console !== false;
    this.frames = [];
    this.stalls = [];
    this.n = 0;
    this.cur = null;
    this.seed = opts.seed || 0;
  }

  reset(seed) {
    this.frames = [];
    this.stalls = [];
    this.n = 0;
    this.cur = null;
    if (seed != null) this.seed = seed;
  }

  beginFrame(state) {
    this.cur = { n: ++this.n, state: state || '?', blit: 0, miss: 0, wipe: 0, boot: 0 };
  }

  blit() {
    if (this.cur) this.cur.blit++;
  }

  miss() {
    if (this.cur) this.cur.miss++;
  }

  wipe(count) {
    if (this.cur) this.cur.wipe += count | 0;
  }

  boot(ms) {
    if (this.cur) this.cur.boot = Math.max(this.cur.boot | 0, ms | 0);
  }

  endFrame(wallMs, state) {
    const f = this.cur || { n: ++this.n, blit: 0, miss: 0, wipe: 0, boot: 0 };
    f.dt = Math.round(wallMs);
    if (state) f.state = state;
    this.cur = null;
    this.frames.push(f);
    if (this.frames.length > RING) this.frames.shift();
    const hits = judgeFrame(f, this.budget);
    for (const h of hits) {
      this.stalls.push(h);
      if (this.speak && typeof console !== 'undefined' && console.warn) {
        console.warn(lineOf('STALL', h));
      }
    }
    return hits;
  }

  dump() {
    const lines = [
      'rtl 1',
      `run${tok('seed', this.seed)}`,
      `budget${tok('dt_ms', this.budget.dtMs)}${tok('blit', this.budget.blit)}${tok('wipe', this.budget.wipe)}${tok('boot_ms', this.budget.bootChunkMs)}`,
    ];
    for (const f of this.frames) {
      lines.push(
        `frame${tok('n', f.n)}${tok('dt_ms', f.dt)}${tok('state', f.state)}`
        + `${tok('blit', f.blit)}${tok('miss', f.miss)}${tok('wipe', f.wipe)}${tok('boot', f.boot)}`,
      );
    }
    for (const s of this.stalls) lines.push(lineOf('STALL', s));
    if (this.stalls.length) lines.push(`FAIL${tok('n', this.stalls.length)}`);
    else lines.push('ok');
    return lines.join('\n') + '\n';
  }
}

export function lineOf(verb, rec) {
  let s = verb;
  for (const k of Object.keys(rec)) s += tok(k, rec[k]);
  return s;
}

export function parseRtl(text) {
  const out = { version: 0, frames: [], stalls: [], fails: [], budget: {}, ok: false };
  const lines = String(text || '').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) continue;
    const parts = line.split(/\s+/);
    const verb = parts[0];
    const kv = {};
    for (let i = 1; i < parts.length; i++) {
      const eq = parts[i].indexOf('=');
      if (eq < 0) continue;
      const k = parts[i].slice(0, eq);
      const v = parts[i].slice(eq + 1);
      kv[k] = /^-?\d+$/.test(v) ? Number(v) : v;
    }
    if (verb === 'rtl') out.version = kv['1'] != null ? 1 : (Number(parts[1]) || 1);
    else if (verb === 'budget') out.budget = kv;
    else if (verb === 'frame') out.frames.push(kv);
    else if (verb === 'STALL') out.stalls.push(kv);
    else if (verb === 'FAIL') out.fails.push(kv);
    else if (verb === 'ok') out.ok = true;
  }
  return out;
}

export function judgeFrame(f, budget = STALL_BUDGET) {
  const hits = [];
  const n = f.n || 0;
  if ((f.dt | 0) > (budget.dtMs | 0)) {
    hits.push({ kind: 'dt_over', n, got: f.dt | 0, max: budget.dtMs, state: f.state });
  }
  if ((f.blit | 0) > (budget.blit | 0)) {
    hits.push({ kind: 'blit_over', n, got: f.blit | 0, max: budget.blit, state: f.state });
  }
  if ((f.wipe | 0) > (budget.wipe | 0)) {
    hits.push({ kind: 'wipe', n, got: f.wipe | 0, max: budget.wipe, state: f.state });
  }
  if ((f.boot | 0) > (budget.bootChunkMs | 0)) {
    hits.push({ kind: 'boot_over', n, got: f.boot | 0, max: budget.bootChunkMs, state: f.state });
  }
  return hits;
}

/**
 * The ledger policy that froze v2.88 / v3.14 when inverted.
 * decoded bitmaps stay; at most `maxBlit` conversions a frame.
 */
export function ledgerPolicy(cache, path, blitCount, maxBlit, opts = {}) {
  if (opts.wipeDecoded) {
    delete cache[path];
  }
  const hit = cache[path];
  if (hit && hit.ready) return { action: 'hit', blitCount, cache };
  if (blitCount >= maxBlit) return { action: 'queue', blitCount, cache };
  cache[path] = { ready: true };
  return { action: 'blit', blitCount: blitCount + 1, cache };
}

/** A boot that does every chunk on one frame is the v3.14 select stall. */
export function bootPolicy(chunksThisFrame, maxChunks) {
  if (chunksThisFrame > maxChunks) return { action: 'stall', chunksThisFrame };
  return { action: 'ok', chunksThisFrame };
}

/**
 * rot.js Cellular.connect on a 128×88 plane is the v3.24 60% hang.
 * The surveyor must join pockets in one flood, not per leftover cell.
 */
export function cavePolicy(useRotConnect, cells) {
  if (useRotConnect && (cells | 0) >= 80 * 50) return { action: 'stall', cells: cells | 0 };
  return { action: 'ok', cells: cells | 0 };
}

export function selfCheck() {
  const problems = [];
  const w = new StallWatch({ console: false, seed: 1 });
  w.beginFrame('title');
  for (let i = 0; i < 24; i++) w.blit();
  const bad = w.endFrame(1840, 'shuffle');
  if (!bad.length) problems.push('24 blits in 1840ms must STALL');
  if (!/STALL/.test(w.dump())) problems.push('dump must speak STALL');

  const w2 = new StallWatch({ console: false });
  w2.beginFrame('title');
  w2.blit();
  w2.blit();
  const good = w2.endFrame(16, 'title');
  if (good.length) problems.push('two blits at 16ms must pass');

  const parsed = parseRtl(w.dump());
  if (!parsed.stalls.length) problems.push('parse loses STALL');
  if (parsed.ok) problems.push('a stalling dump must not say ok');

  const cache = { 'a.png': { ready: true } };
  const wiped = ledgerPolicy({ ...cache }, 'a.png', 0, 2, { wipeDecoded: true });
  if (wiped.action !== 'blit') problems.push('wipe+draw must blit (the old bug)');
  const kept = ledgerPolicy({ 'a.png': { ready: true } }, 'a.png', 0, 2, {});
  if (kept.action !== 'hit') problems.push('decoded cache must hit');

  let bc = 0;
  const q = [];
  for (let i = 0; i < 24; i++) {
    const r = ledgerPolicy({}, 'm' + i + '.png', bc, 2);
    if (r.action === 'blit') bc = r.blitCount;
    else q.push(i);
  }
  if (bc !== 2 || q.length !== 22) problems.push('budget 2 must queue the rest');

  if (bootPolicy(5, 1).action !== 'stall') problems.push('five boot chunks one frame must stall');
  if (bootPolicy(1, 1).action !== 'ok') problems.push('one boot chunk must pass');
  if (cavePolicy(true, 128 * 88).action !== 'stall') problems.push('rot connect on 128x88 must stall');
  if (cavePolicy(false, 128 * 88).action !== 'ok') problems.push('joinPockets on 128x88 must pass');

  return problems;
}
