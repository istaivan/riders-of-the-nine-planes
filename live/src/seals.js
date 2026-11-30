// ============================================================================
// THE SEALS — nine planes, nine stanchions each, and not one word of it is
// stored anywhere in this game as characters.
//
// v5.52. `malbolge.js` shipped the MACHINE in v2.31 and the dev notes were
// honest that it had nothing to do: running Malbolge is easy, writing it is
// the hard part, and one twenty-character ward per plane is a demonstration
// rather than a system. This is the system.
//
// ── WHAT IS ACTUALLY STORED ───────────────────────────────────────────────
// `seal-ciphers.js` holds 623 Malbolge programs. Grep it for the word RIDER
// and you will not find it. Grep it for any word in any inscription in this
// game and you will not find that either. The text does not exist until a
// machine is run, and the only machine that can run it is the one in
// `malbolge.js`.
//
// A passage is a SEQUENCE of programs rather than one, because a single jump
// affords 117 instructions and a character costs about three — so forty
// characters is the ceiling for one program, and that is arithmetic rather
// than taste. It is also, conveniently, about the length of a line somebody
// would cut into stone, so the medium shaped the writing and the writing
// looks like what it is.
//
// ── AND READING IT COSTS SOMETHING ────────────────────────────────────────
// After every instruction Malbolge overwrites the cell it just executed with
// XLAT2 of that cell — and XLAT2 is a permutation of the printable range, so
// an executed program is still a VALID Malbolge program and it is a DIFFERENT
// one. The ward re-enciphers itself as it is read. That is not a metaphor
// borrowed by the fiction; it is the defining property of the language, and
// it is the reason this corpus is written in Malbolge instead of kept in a
// string table where it would be easier for everybody.
//
// So `readStanchion` runs the stored program the first time and the MUTATED
// program every time after, and what comes back the second time is whatever
// the burnt machine actually says — which nothing in this codebase knows in
// advance, including the person who wrote it. A stanchion read twice is
// spent. Nine of them hold a seal.
// ============================================================================
import { runMalbolge } from './malbolge.js';
import { SEAL_CIPHERS } from './seal-ciphers.js';

/** How many instructions one fragment may take before we call it hung. */
export const BUDGET = 20000;

/** Nine, and the fiction has said nine since v1.00. */
export const PER_SEAL = 9;

const BY_PLANE = new Map(SEAL_CIPHERS.map((p) => [p.id, p]));

/** Every plane that carries a seal. */
export function sealedPlanes() {
  return SEAL_CIPHERS.map((p) => p.id);
}

/** Whether this plane has stanchions to read at all. */
export function isSealed(planeId) {
  return BY_PLANE.has(planeId);
}

/** How many stanchions this plane's seal has. */
export function stanchionCount(planeId) {
  const p = BY_PLANE.get(planeId);
  return p ? p.stanchions.length : 0;
}

/**
 * A fresh reading state.
 *
 * It holds the PROGRAMS rather than the text, because that is the only thing
 * worth carrying: the text is derivable and the programs are not. A save file
 * that stored the passage would be a save file that had defeated the point.
 */
export function newSealState() {
  return { burnt: {} };
}

function keyOf(planeId, n) { return `${planeId}:${n | 0}`; }

/**
 * READ A STANCHION. This is the function that does the work.
 *
 * Returns `{ text, fresh, spent, steps, fragments }`:
 *   text      — what the stanchion said, this time
 *   fresh     — true if this was its first reading
 *   spent     — true if the machine has nothing left to say
 *   steps     — Malbolge instructions executed, which is a real number and is
 *               shown to the player because it is more interesting than a
 *               progress bar
 *
 * `state` is optional. Without one every reading is a first reading, which is
 * what a preview or an audit wants.
 */
export function readStanchion(planeId, n, state) {
  const plane = BY_PLANE.get(planeId);
  if (!plane) return { text: '', fresh: false, spent: true, steps: 0, fragments: 0 };
  const st = plane.stanchions[((n | 0) - 1) % plane.stanchions.length];
  if (!st) return { text: '', fresh: false, spent: true, steps: 0, fragments: 0 };

  const key = keyOf(planeId, n);
  const burnt = state && state.burnt ? state.burnt[key] : null;
  const progs = burnt || st.progs;
  const fresh = !burnt;

  const parts = [];
  const after = [];
  let steps = 0;
  let churn = [];
  for (const prog of progs) {
    let r;
    try { r = runMalbolge(prog, { budget: BUDGET, churnWidth: churn.length ? 0 : 40 }); }
    catch (e) { r = null; }
    if (!r) { after.push(prog); continue; }
    steps += r.steps | 0;
    if (r.churn && r.churn.length && !churn.length) churn = r.churn;
    // A fragment that will not halt cleanly says nothing rather than rubbish.
    // This is the rule `readWard` has followed since v2.31 and it is the right
    // one: a half-decrypted ward printing control codes at a player is worse
    // than a stanchion that has gone quiet.
    if (r.halted === 1 && r.text) parts.push(r.text);
    after.push(r.after || prog);
  }
  if (state && state.burnt) state.burnt[key] = after;

  // Only the printable survives. A burnt machine emits whatever it emits, and
  // some of that is control bytes — which are not a failure, they are what is
  // left of a sentence.
  const text = parts.join(' ').replace(/[^\x20-\x7e]+/g, '').replace(/\s+/g, ' ').trim();
  return {
    text,
    fresh,
    spent: !text,
    steps,
    churn,
    fragments: progs.length,
  };
}

/**
 * How much of this plane's seal has been read.
 *
 * The Chronicle wants this, and so does the tally page: a player who has read
 * six of the nine stanchions on the Rime has done something real and there was
 * no way to say so.
 */
export function readCount(planeId, state) {
  if (!state || !state.burnt) return 0;
  let n = 0;
  for (let i = 1; i <= stanchionCount(planeId); i++) {
    if (state.burnt[keyOf(planeId, i)]) n += 1;
  }
  return n;
}

/** Everything read anywhere. */
export function totalRead(state) {
  return state && state.burnt ? Object.keys(state.burnt).length : 0;
}

/** The first stanchion on this plane that has not been read yet, or 0. */
export function nextUnread(planeId, state) {
  for (let i = 1; i <= stanchionCount(planeId); i++) {
    if (!state || !state.burnt || !state.burnt[keyOf(planeId, i)]) return i;
  }
  return 0;
}

/**
 * The line the Chronicle prints. Terse on purpose: the passage itself is long
 * and the log is not where a long thing belongs.
 */
export function sealLine(planeId, state) {
  const total = stanchionCount(planeId);
  if (!total) return '';
  const read = readCount(planeId, state);
  if (!read) return `Nine stanchions here, and none of them read.`;
  if (read >= total) return `All nine stanchions read. The seal has told you everything it can.`;
  return `${read} of ${total} stanchions read.`;
}

/**
 * Wrap a passage for a pane. Plain greedy wrap — the passages are already cut
 * into short fragments by the compiler, so this rarely has to do much.
 */
export function wrapPassage(text, cols = 58) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (cur && cur.length + w.length + 1 > cols) { lines.push(cur); cur = w; }
    else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) lines.push(cur);
  return lines;
}

/** V1171_BURNING_SCRIPT — a stanchion's programs as cut (the augurs measure the burnt reading against these). */
export function stanchionProgs(planeId, n) {
  const plane = BY_PLANE.get(planeId);
  const st = plane && plane.stanchions[((n | 0) - 1) % plane.stanchions.length];
  return st ? st.progs : null;
}

/** V1171_BURNING_SCRIPT — the programs a read stanchion was left as, or null if it has not been read. */
export function burntProgs(planeId, n, state) {
  return state && state.burnt ? state.burnt[keyOf(planeId, n)] || null : null;
}

export function selfCheck() {
  const out = [];

  // NINE PLANES, NINE STANCHIONS. The fiction has said so since v1.00 and a
  // corpus that quietly carries eight somewhere would make a liar of it.
  if (SEAL_CIPHERS.length !== PER_SEAL) {
    out.push(`${SEAL_CIPHERS.length} sealed planes, not ${PER_SEAL}`);
  }
  for (const p of SEAL_CIPHERS) {
    if (p.stanchions.length !== PER_SEAL) {
      out.push(`${p.id} has ${p.stanchions.length} stanchions, not ${PER_SEAL}`);
    }
  }

  // THE MACHINE ACTUALLY SPEAKS. One stanchion is read for real here rather
  // than asserted about, because the whole claim of this module is that text
  // comes out of an execution — and a check that does not execute is checking
  // the shape of the data and not the claim.
  const first = readStanchion(SEAL_CIPHERS[0].id, 1);
  if (!first.text || first.text.length < 80) {
    out.push(`the first stanchion said ${first.text.length} characters, which is `
      + 'not a passage');
  }
  if (!/[A-Z]/.test(first.text)) out.push('the first stanchion said nothing legible');
  if (first.steps < 100) out.push(`only ${first.steps} Malbolge steps for a whole passage`);

  // AND READING IT BURNS IT. The second reading must differ from the first, or
  // the self-enciphering the whole design rests on is not happening.
  const st = newSealState();
  const a = readStanchion(SEAL_CIPHERS[0].id, 1, st);
  const b = readStanchion(SEAL_CIPHERS[0].id, 1, st);
  if (!a.fresh) out.push('the first reading was not fresh');
  if (b.fresh) out.push('the second reading claimed to be fresh');
  if (a.text === b.text && a.text) {
    out.push('a stanchion read twice said exactly the same thing — the program '
      + 'is not re-enciphering, which is the one property this design needs');
  }

  // THE COUNTERS FOLLOW THE READING.
  if (readCount(SEAL_CIPHERS[0].id, st) !== 1) out.push('reading one did not count as one');
  if (nextUnread(SEAL_CIPHERS[0].id, st) !== 2) out.push('the next unread is not the second');
  if (totalRead(st) !== 1) out.push('the total read is wrong');

  // AND AN UNSEALED PLANE IS REFUSED RATHER THAN GUESSED AT.
  const none = readStanchion('not-a-plane', 1);
  if (none.text) out.push('an unknown plane produced a passage');

  return out;
}

export default {
  readStanchion, newSealState, readCount, nextUnread, sealLine,
  stanchionCount, isSealed, wrapPassage, selfCheck,
};
