// ============================================================================
// FLIGHT RECORDER (v11.32, Claude) — the moments worth replaying, kept in the
// player's own browser, handed over only when the player presses a key.
//
// Why: Douglas plays the itch build, so a bug seen there ("a Total War battle
// jumps the retinue on every new map") left no state an agent could load. A
// hunch about the cause is not a cause (house rule). The recorder keeps a
// short ring of REAL run states, each stamped with why it was taken — every
// battle and ceremony that opens, and every threshold autosave just before —
// so the exact moment can be restored in a muted probe and measured.
//
// What it is NOT: nothing is sent anywhere. The ring lives under one local key
// (kept out of Steam Cloud like the stall recorder), and the only way out is
// F8, which downloads a JSON file to the player's own machine.
//
// Size: a run state is the seed plus the run (the world is regrown from the
// seed), a few kilobytes; the ring keeps at most KEEP entries and MAX_CHARS.
// ============================================================================
import { persistGet, persistSet } from './persist.js';

export const KEY = 'rider.flightrec';
export const KEEP = 12;
export const MAX_CHARS = 1500000;

function readRing() {
  try {
    const raw = persistGet(KEY);
    const ring = raw ? JSON.parse(raw) : [];
    return Array.isArray(ring) ? ring : [];
  } catch (_) { return []; }
}

/**
 * Stamp one moment. `reason` is the kind of moment ('battle', 'ceremony',
 * 'threshold'); `facts` is whatever the caller knows about WHY it happened.
 * `state` is the run as the game itself serializes it. Never throws.
 */
export function record(reason, facts, state, version) {
  try {
    const ring = readRing();
    ring.push({ at: new Date().toISOString(), v: version || null, reason, facts: facts || {}, state: state || null });
    while (ring.length > KEEP) ring.shift();
    let text = JSON.stringify(ring);
    while (text.length > MAX_CHARS && ring.length > 1) { ring.shift(); text = JSON.stringify(ring); }
    persistSet(KEY, text);
    return ring.length;
  } catch (_) { return 0; }
}

export function entries() { return readRing(); }

/** The F8 download: the whole ring as one file, named by version and time. */
export function exportFile(version) {
  const ring = readRing();
  const body = JSON.stringify({ game: 'riders-of-the-nine-planes', v: version || null, exportedAt: new Date().toISOString(), entries: ring }, null, 1);
  try {
    if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) return { ok: false, n: ring.length, body };
    const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `rider-flightrec-v${version || 'x'}-${Date.now()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return { ok: true, n: ring.length };
  } catch (_) { return { ok: false, n: ring.length, body }; }
}

export function selfCheck() {
  const bad = [];
  const before = persistGet(KEY);
  try {
    persistSet(KEY, '[]');
    for (let i = 0; i < KEEP + 3; i++) record('threshold', { i }, { n: i }, 'test');
    const ring = entries();
    if (ring.length !== KEEP) bad.push(`ring keeps ${ring.length}, not ${KEEP}`);
    if (!ring.length || ring[ring.length - 1].facts.i !== KEEP + 2) bad.push('the newest moment is not last');
    if (ring[0] && ring[0].facts.i !== 3) bad.push('the oldest moments are not the ones dropped');
    persistSet(KEY, '{not json');
    if (entries().length !== 0) bad.push('a damaged ring does not read as empty');
    if (record('battle', {}, {}, 'test') !== 1) bad.push('a damaged ring is not replaced on the next record');
  } finally {
    persistSet(KEY, before == null ? '[]' : before);
  }
  return bad;
}
