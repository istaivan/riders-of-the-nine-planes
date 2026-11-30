// ============================================================================
// THE BURNING SCRIPT — v11.71. Six more jobs for the Seal's script, and why.
//
// Douglas, 2026-10-22: "find six new completely different things for Malbolge
// to do in the game and increase the number of Malbolge lines to a factor of
// six … Let the stanchions be part of a web of reasons why the other five
// applications exist yet at the same time the five Malbolge usages should
// still diverge sharply".
//
// ── THE ROOT: TWO FACTS ABOUT THE STANCHIONS ──────────────────────────────
// The Seal's stanchions are cut in a script that re-enciphers itself as it is
// read (seals.js; it IS Malbolge, which overwrites every cell it executes).
//   (a) It cannot be copied: whoever holds the words does not hold the thing.
//   (b) A second reading says what nobody knows in advance.
// Every job below exists because of one of those, and each does a different
// KIND of work with what the machine prints:
//
//   1 THE AUGURS (b)     a spent seal's burnt stanchion, read again, is graded
//                        by how legible it still is; the grade picks the omen.
//                        Chaos made into a choice.
//   2 THE WRIGHTS' PLANS (a)  the men who raised the stanchions became the
//                        first fort-wrights and kept each kind's plan in the
//                        script, to be shown once and never stolen. A plan is
//                        a DRAWING the machine prints row by row; read fresh
//                        before a siege, the engines know where to strike.
//                        A picture, and knowledge spent by reading it.
//   3 THE MANIFESTOS (a) only the Seal writes in the script, so a pretender
//                        forges it to borrow the Seal's authority. The rising
//                        proclaims the fresh reading; the villages hear the
//                        burnt one, and the more of it that is still legible,
//                        the more of them come. A RATE.
//   4 THE TARIFF (a)     the Bureau of the Seal keeps the Ostlers' Guild's
//                        surcharges in the script so no clerk can amend a
//                        figure; the guild reads its rates off the machine's
//                        digits. NUMBERS.
//   5 THE PAPERS (a)     the Guild seals a horse's papers in the script: a
//                        forger can copy the words, not the machine. Forged
//                        papers run another horse's program and print another
//                        horse's name. AUTHENTICATION.
//   6 THE ORDO (b)       the Assize sits for as long as its ordo takes to
//                        burn: the machine's step count over the reading is
//                        the length of the sitting, and a burnt ordo burns
//                        for a length nobody can predict. DURATION.
//
// ── READING, AND READING AGAIN ────────────────────────────────────────────
// A sequence's k-th reading is that sequence burnt k times (each run's `after`
// is the program the machine left). Only the COUNT of readings is kept on the
// journey; the burnt text is recomputed from the stored programs, so a save is
// a handful of numbers and the machine stays the only thing that knows what
// a burnt reading says.
// ============================================================================
import { runMalbolge } from './malbolge.js';
import { OMENS, PLANS, MANIFESTOS, ORDO, TARIFF, PAPERS, PROGRAM_COUNT } from './burning-ciphers.js';

/** Instructions one program may take before it is called hung (seals.BUDGET). */
export const BUDGET = 20000;

/** A fresh state for one journey: how many times each sequence has been read. */
export function newBurningState() { return { reads: {} }; }

/** Run one pass over a sequence: what it printed, its steps, and the burnt sequence it leaves. */
function pass(progs) {
  const parts = [], raw = [], after = [];
  let steps = 0, halted = 0;   // V1171_SOUNDNESS — how many parts still halt cleanly
  for (const prog of progs || []) {
    let r = null;
    try { r = runMalbolge(prog, { budget: BUDGET, churnWidth: 0 }); } catch (_) { r = null; }
    if (!r) { parts.push(''); raw.push(''); after.push(prog); continue; }
    steps += r.steps | 0;
    parts.push(r.halted === 1 ? (r.text || '') : '');   // a program that does not halt cleanly says nothing (seals.js's rule)
    if (r.halted === 1) halted++;
    raw.push(r.text || '');                             // but whatever it printed before it hung was heard
    after.push(r.after || prog);
  }
  return { parts, raw, steps, after, sound: (progs || []).length ? halted / progs.length : 0 };
}

/** V1171_SOUNDNESS — the share of a sequence's parts that still halt cleanly when it is run. 0..1. */
export function soundOf(progs) { return pass(progs).sound; }

/** Everything a sequence prints in one pass, hung programs included, printable only: what a listener hears. */
export function heard(progs) {
  return pass(progs).raw.join(' ').replace(/[^\x20-\x7e]/g, '').replace(/\s+/g, ' ').trim();
}

/**
 * Read `progs` under `key`: burnt once for every earlier reading, then read. Returns
 * { parts (one string a program), text, steps, nth (0 = fresh) } and counts the reading.
 */
export function read(key, progs, state, opts = {}) {
  const nth = state && state.reads ? (state.reads[key] | 0) : 0;
  // V1171_BURN_CACHE — where the sequence has burnt to, kept in memory beside the counts (never saved)
  const cache = state && state.reads ? (state._burnt || (Object.defineProperty(state, '_burnt', { value: {}, enumerable: false, writable: true }), state._burnt)) : null;
  const hit = cache && cache[key];
  let seq = progs || [];
  if (hit && hit.nth === nth) seq = hit.seq;
  else for (let k = 0; k < nth; k++) seq = pass(seq).after;
  const r = pass(seq);
  if (state && state.reads && !opts.peek) { state.reads[key] = nth + 1; if (cache) cache[key] = { nth: nth + 1, seq: r.after }; }
  const clean = (s) => String(s || '').replace(/[^\x20-\x7e]/g, '');
  return { parts: r.parts.map(clean), text: r.parts.map(clean).join(opts.join == null ? ' ' : opts.join).replace(/\s+/g, ' ').trim(),
    heard: r.raw.map(clean).join(' ').replace(/\s+/g, ' ').trim(), steps: r.steps, nth, sound: r.sound };
}

/** How much of a reading is still words: letters and spaces over the length the fresh text had. 0..1. */
export function legibility(text, freshLength) {
  const t = String(text || '');
  const good = (t.match(/[A-Za-z ,.:;'-]/g) || []).length;
  return Math.max(0, Math.min(1, good / Math.max(1, freshLength | 0 || t.length)));
}

// ---- 1. the augurs --------------------------------------------------------
export const GRADES = ['clear', 'clouded', 'dark'];
/** V1171_SOUNDNESS — the grade of a burnt stanchion by how much of it still holds together (measured quartiles 71 / 86 / 100). */
export function gradeOf(sound) { return sound >= 0.95 ? 'clear' : sound >= 0.7 ? 'clouded' : 'dark'; }
/** The omen for a seal and a grade, read from the augurs' book (which burns too). */
export function omen(planeId, grade, state) {
  const book = OMENS[planeId];
  const progs = book && book[grade];
  if (!progs) return null;
  return Object.assign({ grade }, read(`omen:${planeId}:${grade}`, progs, state));
}

// ---- 2. the wrights' plans ------------------------------------------------
const PLAN_BY_ID = new Map(PLANS.map((p) => [p.id, p]));
export const PLAN_ROWS = 32, PLAN_COLS = 38;
/** The plan's drawing as the machine prints it: PLAN_ROWS strings of PLAN_COLS, with its caption. Null if no plan. */
export function plan(kindId, state) {
  const p = PLAN_BY_ID.get(kindId);
  if (!p) return null;
  // V1171_BURN_CACHE — a plan burnt once is what it is: unrolled again it shows the same burnt drawing
  const views = state && state.reads ? (state._planViews || (Object.defineProperty(state, '_planViews', { value: {}, enumerable: false, writable: true }), state._planViews)) : null;
  if (views && views[kindId] && (state.reads[`plan:${kindId}`] | 0) >= 2) {
    state.reads[`plan:${kindId}`] = (state.reads[`plan:${kindId}`] | 0) + 1;
    return Object.assign({}, views[kindId], { fresh: false });
  }
  const cap = read(`plan-caption:${kindId}`, p.caption, state);
  const body = read(`plan:${kindId}`, p.rows, state, { join: '' });
  const rows = Array.from({ length: PLAN_ROWS }, () => ' '.repeat(PLAN_COLS));
  body.parts.forEach((row, i) => { if (p.top + i < PLAN_ROWS) rows[p.top + i] = (row + ' '.repeat(PLAN_COLS)).slice(0, PLAN_COLS); });
  const view = { rows, caption: cap.text, fresh: body.nth === 0, steps: body.steps + cap.steps };
  if (views && body.nth >= 1) views[kindId] = view;   // V1171_BURN_CACHE
  return view;
}
/** What a plan read fresh gives a siege's engines: they strike where the plan says the wall is thin. */
export const PLAN_EDGE = 1.25;

// ---- 3. the manifestos ----------------------------------------------------
export const MANIFESTO_COUNT = MANIFESTOS.length;
/** Read manifesto `n`: the fresh reading is the proclamation; every later one is what the villages hear. */
export function manifesto(n, state) {
  const i = ((n | 0) % MANIFESTOS.length + MANIFESTOS.length) % MANIFESTOS.length;
  const fresh = read(`manifesto:${i}`, MANIFESTOS[i], null);   // its length, unburnt (not counted)
  const r = read(`manifesto:${i}`, MANIFESTOS[i], state);
  return Object.assign({ index: i, legible: legibility(r.heard, fresh.text.length) }, r);   // r.sound: V1171_SOUNDNESS
}
/** How a heard manifesto moves a rising's strength: x0.9 when none of it holds together, x1.1 when all of it does. */
export function manifestoSway(sound) { return 0.9 + 0.2 * Math.max(0, Math.min(1, sound)); }   // V1171_SOUNDNESS

// ---- 4. the tariff --------------------------------------------------------
let TARIFF_CACHE = null;
/** The Guild's surcharges as the Bureau's machine prints them: { stage: { pct, flat } }. Read once, never burnt. */
export function tariff() {
  if (TARIFF_CACHE) return TARIFF_CACHE;
  const out = {};
  const text = read('tariff', TARIFF, null, { join: ' ' }).text;
  for (const m of text.matchAll(/([a-z]+):(\d+)\+(\d+)/g)) out[m[1]] = { pct: +m[2], flat: +m[3] };
  TARIFF_CACHE = out;
  return out;
}
/** A stage's surcharge on a mount from the machine's tariff; `fallback` when the stage is not in it. */
export function surcharge(stage, cost, fallback) {
  const t = tariff()[stage];
  if (!t) return typeof fallback === 'function' ? fallback() : (fallback | 0);
  return Math.ceil((cost | 0) * t.pct / 100) + t.flat;
}

// ---- 5. the papers --------------------------------------------------------
/** tools/gen_burning.py's ASCII fold: what the machine could print of a name. */
const FOLD = { '’': "'", '‘': "'", '“': '"', '”': '"', '—': '-', '–': '-', '…': '...', '~': '-', '}': ')' };
export function fold(s) {
  return String(s || '').replace(/[‘’“”–—…~}]/g, (c) => FOLD[c]).normalize('NFKD').replace(/[^\x00-\x7f]/g, '');
}
/**
 * Read a horse's papers. A forgery is another saddle's papers run in their place, so the machine prints that
 * horse's name: `forgedFrom` is the mount whose papers the forger had. Returns { text, ok, names }.
 */
export function papers(mount, forgedFrom) {
  const id = forgedFrom || (mount && mount.id);
  const progs = PAPERS[id];
  if (!progs || !mount) return { text: '', ok: false, names: null };
  const r = read(`papers:${id}`, progs, null);
  const m = /papers for (.+?):/.exec(r.text);
  const names = m ? m[1] : null;
  return { text: r.text, ok: names === fold(mount.name), names };
}
/** The saddle a forger would have papers for: a deterministic other mount. */
export function forgerSource(mountId, salt) {
  const ids = Object.keys(PAPERS).filter((k) => k !== mountId);
  if (!ids.length) return null;
  let h = 2166136261;
  for (const ch of `${mountId}:${salt}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return ids[h % ids.length];
}

// ---- 6. the ordo ----------------------------------------------------------
/** Steps of the machine for one board turn of the Assize's sitting. */
export const ORDO_STEPS_PER_TURN = 2400;   // V1171_SOUNDNESS — the fresh ordo burns 2,348: one turn
/** Read the ordo for a sitting: how many board turns the houses sit (1..6) and the steps it burned for. */
export function ordoSitting(state) {
  const r = read('ordo', ORDO.flat(), state);
  return { steps: r.steps, turns: Math.max(1, Math.min(6, Math.ceil(r.steps / ORDO_STEPS_PER_TURN))), text: r.text, nth: r.nth };
}

export { PROGRAM_COUNT };

export function selfCheck() {
  const problems = [];
  const st = newBurningState();
  // the plans: every plan prints a drawing of the right shape, fresh once, burnt after
  const first = PLANS[0];
  const p1 = plan(first.id, st), p2 = plan(first.id, st);
  if (!p1 || p1.rows.length !== PLAN_ROWS || !p1.rows.every((r) => r.length === PLAN_COLS)) problems.push('a plan did not print a 38 x 32 drawing');
  else if (!p1.fresh || p2.fresh) problems.push('a plan read twice was fresh twice');
  else if (!/[#OH@]/.test(p1.rows.join(''))) problems.push('a fresh plan drew no wall, tower, gate or keep');
  else if (p1.rows.join('') === p2.rows.join('')) problems.push('a burnt plan drew the same as the fresh one');
  if (!/^Plan of /.test(p1 && p1.caption)) problems.push('a plan has no caption');
  // the augurs: three grades, an omen each
  if (gradeOf(1) !== 'clear' || gradeOf(0.8) !== 'clouded' || gradeOf(0.5) !== 'dark') problems.push('the grades are wrong');
  const om = omen('material', 'clear', st);
  if (!om || !/steppe/i.test(om.text)) problems.push('the Material clear omen did not read');
  // the manifestos: fresh is a proclamation; heard, it is less legible
  const m1 = manifesto(3, st);
  if (!(m1.legible > 0.95) || m1.sound !== 1) problems.push(`a manifesto proclaimed fresh was not whole (${m1.legible} / ${m1.sound})`);
  const heardSound = Array.from({ length: MANIFESTO_COUNT }, (_, n) => { const s = newBurningState(); manifesto(n, s); return manifesto(n, s).sound; });
  if (!heardSound.some((x) => x < 1)) problems.push('no burnt manifesto lost a part');
  if (!(manifestoSway(0) < 1 && manifestoSway(1) > 1)) problems.push('the sway does not run both ways');
  // the tariff: the guild's two rates, from the machine
  const t = tariff();
  if (!t.quarterage || t.quarterage.pct !== 35 || t.quarterage.flat !== 2 || !t.entryfine || t.entryfine.pct !== 25) problems.push('the tariff did not read 35+2 / 25+1');
  if (surcharge('quarterage', 10, 0) !== Math.ceil(10 * 0.35) + 2) problems.push('the surcharge is not the guild\'s');
  // the papers: true papers name their horse, forged name another
  const ids = Object.keys(PAPERS);
  const mount = { id: ids[0], name: null };
  const own = papers(mount, null); mount.name = own.names;
  const forged = papers(mount, forgerSource(mount.id, 1));
  if (!own.names || !papers(mount, null).ok) problems.push('true papers did not name their horse');
  if (forged.ok || !forged.names) problems.push('forged papers passed');
  // the ordo: a sitting of 1..6 turns; read again, the burnt ordo burns differently
  const o1 = ordoSitting(st), o2 = ordoSitting(st);
  if (!(o1.turns >= 1 && o1.turns <= 6) || !/doors are barred/.test(o1.text)) problems.push('the ordo did not read');
  if (o1.steps === o2.steps) problems.push('a burnt ordo burned for exactly the fresh length');
  return problems;
}
