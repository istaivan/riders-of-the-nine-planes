// ============================================================================
// THE ROSTER — the 4X data layer, and it was already written. v5.49.
//
// ── WHAT WAS ASKED, AND WHAT WAS FOUND ────────────────────────────────────
// The mid-to-late game problem was put plainly: as the armies and the lists of
// cities and resources get big, "that starts being a database... just like any
// 4X strategy". The roadmap wrote up what such a layer needs — entities with
// stable ids and one home, indexes rather than scans, a turn journal, and
// self-describing records.
//
// `c/wire.c` has been all of that since it was written, and it was in NO
// PACKAGE until v5.48:
//
//   `wire_spawn / wire_clear`      entities with ids, in one place
//   `wire_get_<field> / set_<field>`  sixteen typed fields, by index
//   `wire_of_house(h)`             an INDEX, not a scan
//   `wire_with_flag(f)`            another one
//   `wire_digest()`                a cheap key for "has anything changed"
//   `wire_offset/width/type/namelen`  the records DESCRIBE THEMSELVES, so a
//                                  save format can be generated rather than
//                                  hand-maintained
//   `wire_f2u / wire_u2f`          exact float bits, so a number that crosses
//                                  the wire comes back as the same number
//
// Struct-of-arrays, 28 bytes a rider, 256 of them, and it carries three of its
// own proofs — `wire_agrees`, `wire_offsets_agree`, `wire_mount_roundtrip` —
// all passing, none ever run outside a harness.
//
// ── WHAT THIS MODULE IS FOR ───────────────────────────────────────────────
// Not to replace the game's objects today. The point of a data layer is that
// things move INTO it one at a time, and the first thing to move is the one
// that already hurts: every question about "who is on this plane / in this
// house / carrying this" is currently a walk over an array, and there are
// thirty-five houses now and there will be more.
//
// So: a table, with the same answers whether or not the module loaded, and the
// indexes that make the late game affordable.
// ============================================================================

import { pickModule } from './polyglot.js';

function wire() {
  const m = pickModule('c_module', 'clang', 'c');
  return m && typeof m.wire_spawn === 'function' ? m : null;
}

export function backend() { return wire() ? 'c' : 'twin'; }

/**
 * A HOUSE ID AS A SMALL INTEGER.
 *
 * The C table keys houses by uint16, and the game keys them by string
 * (`h3`, `you`, a cadet stamp). Same house must hash the same way every
 * time so `ofHouse` can answer without walking the party.
 */
export function houseNum(id) {
  if (id == null || id === '') return 0;
  const s = String(id);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return (h % 65521) + 1;
}

/**
 * THE SIXTEEN FIELDS, in the order `c/wire.c` declares them.
 *
 * Read out of the module itself when it is there — the records describe
 * themselves, which is the whole reason a generated save format is possible —
 * and mirrored here so the twin has the same shape.
 */
export const FIELDS = [
  'id', 'house', 'mount', 'locomotion', 'arcana', 'x', 'y', 'destx', 'desty',
  'hp', 'momentum', 'nerve', 'standing', 'gear', 'flags', 'seed',
];

/** What the module says its own record looks like. For the save format. */
export function schema() {
  const m = wire();
  if (!m) {
    return FIELDS.map((name, i) => ({ name, index: i, offset: i * 2, width: 2, type: 1 }));
  }
  const n = m.wire_field_count();
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({
      name: FIELDS[i] || `field${i}`,
      index: i,
      offset: m.wire_offset(i),
      width: m.wire_width(i),
      type: m.wire_type(i),
    });
  }
  return out;
}

/** How many riders the table can hold. */
export function capacity() {
  const m = wire();
  if (m) {
    const n = m.wire_roster_cap();
    if (n > 0) return n;
  }
  return 256;
}

// ---------------------------------------------------------------------------
// THE TWIN — a struct-of-arrays table, kept always.
// ---------------------------------------------------------------------------

let rows = [];
let byHouse = new Map();        // the INDEX, maintained on write
let byFlag = new Map();

function reindex() {
  byHouse = new Map();
  byFlag = new Map();
  rows.forEach((r, i) => {
    if (!r || !r.alive) return;
    if (!byHouse.has(r.house)) byHouse.set(r.house, []);
    byHouse.get(r.house).push(i);
    for (let b = 0; b < 16; b++) {
      const bit = 1 << b;
      if (!(r.flags & bit)) continue;
      if (!byFlag.has(bit)) byFlag.set(bit, []);
      byFlag.get(bit).push(i);
    }
  });
}

/** Empty it. A new world is a new roster. */
export function clear() {
  const m = wire();
  if (m) m.wire_clear();
  rows = [];
  byHouse = new Map();
  byFlag = new Map();
}

/** How many rows there are. */
export function count() {
  const m = wire();
  if (m) {
    const n = m.wire_count();
    if (n >= 0) return n;
  }
  return rows.length;
}

/** How many are still alive. */
export function alive() {
  const m = wire();
  if (m) {
    const n = m.wire_alive();
    if (n >= 0) return n;
  }
  return rows.filter((r) => r && r.alive).length;
}

/**
 * PUT SOMEBODY IN THE TABLE. Returns their index, or -1 when it is full.
 *
 * The index IS the identity as far as everything downstream is concerned,
 * which is the point: one home for each entity, and everybody else holds a
 * number rather than a copy.
 */
export function spawn(seed, house, x, y) {
  const m = wire();
  if (m) {
    const i = m.wire_spawn(seed >>> 0, house | 0, x | 0, y | 0);
    if (i >= 0) return i;
    return -1;
  }
  if (rows.length >= capacity()) return -1;
  const i = rows.length;
  rows.push({
    id: i, house: house | 0, mount: 0, locomotion: 0, arcana: 0,
    x: x | 0, y: y | 0, destx: x | 0, desty: y | 0,
    hp: 10, momentum: 0, nerve: 0, standing: 0, gear: 0, flags: 0,
    seed: seed >>> 0, alive: true,
  });
  reindex();
  return i;
}

/** Read one field of one row. */
export function get(i, field) {
  const m = wire();
  if (m) {
    const fn = m[`wire_get_${field}`];
    if (typeof fn === 'function') {
      const v = fn(i | 0);
      if (v !== undefined && v !== null) return v;
    }
  }
  const r = rows[i | 0];
  return r ? (r[field] | 0) : -1;
}

/** Write one field of one row. Returns whether it took. */
export function set(i, field, v) {
  const m = wire();
  if (m) {
    const fn = m[`wire_set_${field}`];
    if (typeof fn === 'function') {
      const okv = fn(i | 0, v | 0);
      if (okv >= 0) {
        // The twin is kept in step so an index built here stays true.
        const r0 = rows[i | 0];
        if (r0) { r0[field] = v | 0; if (field === 'house' || field === 'flags') reindex(); }
        return true;
      }
      return false;
    }
  }
  const r = rows[i | 0];
  if (!r) return false;
  r[field] = v | 0;
  if (field === 'house' || field === 'flags') reindex();
  return true;
}

// ---------------------------------------------------------------------------
// THE INDEXES — the reason a data layer exists at all
// ---------------------------------------------------------------------------

/**
 * HOW MANY RIDERS THIS HOUSE HAS.
 *
 * `lordFor(planeId)` walks every lord; the coalition walks all of them twice;
 * `favourContextFor` walks the party once per retainer. All fine at nine
 * houses and quadratic at ninety. This is the shape those want to become.
 */
export function ofHouse(house) {
  const m = wire();
  if (m) {
    const n = m.wire_of_house(house | 0);
    if (n >= 0) return n;
  }
  const idx = byHouse.get(house | 0);
  return idx ? idx.length : 0;
}

/** How many carry this flag. */
export function withFlag(flag) {
  const m = wire();
  if (m) {
    const n = m.wire_with_flag(flag >>> 0);
    if (n >= 0) return n;
  }
  const idx = byFlag.get(flag >>> 0);
  return idx ? idx.length : 0;
}

/** The rows of one house, as indices. Twin only — the C returns a count. */
export function rowsOfHouse(house) {
  return (byHouse.get(house | 0) || []).slice();
}

/**
 * A CHEAP KEY FOR "HAS ANYTHING CHANGED".
 *
 * The roadmap asked for a turn journal so the chronicle, the powergraph and
 * the atlas read one history instead of each recomputing. A digest is the
 * first half of that: cheap to take, and if it has not moved, nothing that
 * depends on the roster needs rebuilding.
 */
export function digest() {
  const m = wire();
  if (m) {
    const n = m.wire_digest();
    if (n !== undefined && n !== null) return n >>> 0;
  }
  let h = 2166136261;
  for (const r of rows) {
    if (!r) continue;
    for (const f of FIELDS) h = Math.imul(h ^ ((r[f] | 0) + 1), 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Exact float bits, so a number that crosses the wire is the same number. */
export function floatBits(f) {
  const m = wire();
  if (m && typeof m.wire_f2u === 'function') return m.wire_f2u(f) >>> 0;
  const b = new DataView(new ArrayBuffer(4));
  b.setFloat32(0, f, true);
  return b.getUint32(0, true);
}

export function bitsToFloat(u) {
  const m = wire();
  if (m && typeof m.wire_u2f === 'function') return m.wire_u2f(u >>> 0);
  const b = new DataView(new ArrayBuffer(4));
  b.setUint32(0, u >>> 0, true);
  return b.getFloat32(0, true);
}

/** One line for the graft page. */
export function rosterLine() {
  const s = schema();
  return `the roster is kept in ${backend() === 'c' ? 'C' : 'JavaScript'}: `
       + `${alive()} of ${capacity()}, ${s.length} fields a row`;
}

export function selfCheck() {
  const out = [];
  clear();

  // The schema describes itself, and it is the same shape on both sides.
  const s = schema();
  if (s.length !== FIELDS.length) out.push(`${s.length} fields against ${FIELDS.length} names`);
  if (s[0].name !== 'id') out.push('the first field is not the id');
  if (new Set(s.map((f) => f.name)).size !== s.length) out.push('two fields share a name');
  for (const f of s) {
    if (f.width <= 0) out.push(`${f.name} has no width`);
    if (f.offset < 0) out.push(`${f.name} is at a negative offset`);
  }

  // --- SPAWN AND READ ----------------------------------------------------
  if (count() !== 0) out.push('a cleared roster is not empty');
  if (alive() !== 0) out.push('a cleared roster has somebody alive in it');
  const a = spawn(1, 3, 10, 20);
  if (a < 0) out.push('nobody could be put in an empty roster');
  if (count() !== 1) out.push(`one spawn made ${count()} rows`);
  if (get(a, 'house') !== 3) out.push('the house did not stick');
  if (get(a, 'x') !== 10 || get(a, 'y') !== 20) out.push('the position did not stick');

  // Writing, and reading it back.
  if (!set(a, 'hp', 42)) out.push('a field could not be written');
  if (get(a, 'hp') !== 42) out.push('a written field did not read back');
  if (set(999, 'hp', 1)) out.push('a row that does not exist was written');
  if (get(999, 'hp') !== -1) out.push('a row that does not exist read as something');

  if (houseNum('h1') === 0 || houseNum('') !== 0) out.push('houseless is not 0');
  if (houseNum('h1') !== houseNum('h1')) out.push('houseNum is not stable');
  if (houseNum('h1') === houseNum('h2')) out.push('two houses hashed to the same cell');

  // --- THE INDEXES, which are the whole point ---------------------------
  clear();
  for (let i = 0; i < 5; i++) spawn(i, 1, i, 0);
  for (let i = 0; i < 3; i++) spawn(i, 2, i, 1);
  if (ofHouse(1) !== 5) out.push(`house 1 has ${ofHouse(1)} riders, not 5`);
  if (ofHouse(2) !== 3) out.push(`house 2 has ${ofHouse(2)} riders, not 3`);
  if (ofHouse(9) !== 0) out.push('a house with nobody in it has somebody');
  if (rowsOfHouse(1).length !== 5) out.push('the row index disagrees with the count');

  // And the index is MAINTAINED, not recomputed on read. Move somebody and
  // both houses must be right immediately.
  const moved = rowsOfHouse(1)[0];
  set(moved, 'house', 2);
  if (ofHouse(1) !== 4 || ofHouse(2) !== 4) {
    out.push(`after a transfer the houses read ${ofHouse(1)} and ${ofHouse(2)}`);
  }

  // Flags.
  clear();
  const f1 = spawn(1, 1, 0, 0);
  const f2 = spawn(2, 1, 1, 0);
  set(f1, 'flags', 1);
  set(f2, 'flags', 3);
  if (withFlag(1) !== 2) out.push(`${withFlag(1)} carry flag 1, not 2`);
  if (withFlag(2) !== 1) out.push(`${withFlag(2)} carry flag 2, not 1`);
  if (withFlag(4) !== 0) out.push('a flag nobody carries has somebody');

  // --- THE DIGEST -------------------------------------------------------
  clear();
  spawn(1, 1, 0, 0);
  const d1 = digest();
  const d2 = digest();
  if (d1 !== d2) out.push('the digest changed without the roster changing');
  set(0, 'hp', 99);
  if (digest() === d1) out.push('the digest did not notice a change');
  clear();
  if (digest() === d1) out.push('an emptied roster digests the same as a full one');

  // --- FLOAT BITS, exactly ----------------------------------------------
  for (const v of [0, 1, -1, 0.5, 3.14159, -273.15, 1e-8, 1e8]) {
    const back = bitsToFloat(floatBits(v));
    if (Math.abs(back - v) > Math.abs(v) * 1e-6 + 1e-12) {
      out.push(`${v} did not survive the round trip (came back ${back})`);
    }
  }
  if (floatBits(0) !== 0) out.push('zero does not have zero bits');

  // --- THE CAP IS A CAP -------------------------------------------------
  clear();
  const cap = capacity();
  let made = 0;
  for (let i = 0; i < cap + 5; i++) if (spawn(i, 1, 0, 0) >= 0) made += 1;
  if (made !== cap) out.push(`the roster took ${made} riders with a cap of ${cap}`);
  if (spawn(1, 1, 0, 0) >= 0) out.push('a full roster took another');

  clear();
  return out;
}

export default { spawn, get, set, ofHouse, withFlag, digest, schema, selfCheck };
