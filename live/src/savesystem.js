// ============================================================================
// SAVE SYSTEM — named slots, schema-versioned, with a migration framework.
//
// Same architecture as Life of Rixlor's `SaveSystem.js`: a per-slot payload
// under a prefixed key, a separate slot INDEX so the file-select screen can be
// drawn without deserialising every save, an explicit `schema` number, and a
// `_migrate()` seam so an old save can be brought forward rather than binned.
//
// ── WHAT IS ACTUALLY STORED ────────────────────────────────────────────────
// Not the world. The world is a pure function of (runSeed, depth) — that is
// what `generatePlane` and `generateMarch` are — so a save records the SEED and
// the run state and the plane is rebuilt on load. A save is therefore a couple
// of kilobytes rather than a couple of megabytes, and it can never desync from
// a generator change in a way that corrupts the tiles.
//
// The consequence, which is deliberate and roguelike-honest: a journey resumes
// at the START of the plane or March you saved on. Autosaves fire exactly
// there, so "continue" always means "back at the threshold you last crossed".
// ============================================================================

import { persistGet, persistSet, persistRemove } from './persist.js';

const SCHEMA_VERSION = 1;
const SLOT_PREFIX = 'ridernineplanes:save:';
const SLOT_INDEX_KEY = 'ridernineplanes:slot-index';
// Eight named journeys. SlotValid's schema argument coincidentally accepts 1–8;
// MAX_SLOTS is passed as that schema, so eight is the law's own ceiling.
export const MAX_SLOTS = 8;

class SaveSystem {
  // ---- the index ----------------------------------------------------------
  listSlots() {
    try {
      const raw = persistGet(SLOT_INDEX_KEY);
      if (!raw) return [];
      const idx = JSON.parse(raw);
      return Array.isArray(idx) ? idx : [];
    } catch (_) { return []; }
  }

  hasAny() { return this.listSlots().length > 0; }

  /** Slot rows padded out to MAX_SLOTS with nulls, for the file-select grid. */
  slotRows() {
    const idx = this.listSlots();
    const rows = [];
    for (let i = 0; i < MAX_SLOTS; i++) rows.push(idx[i] || null);
    return rows;
  }

  // ---- write --------------------------------------------------------------
  save(slotName, state, summary) {
    const payload = { schema: SCHEMA_VERSION, savedAt: new Date().toISOString(), state };
    try {
      persistSet(SLOT_PREFIX + slotName, JSON.stringify(payload));
      const idx = this.listSlots();
      const row = Object.assign({ name: slotName, savedAt: payload.savedAt }, summary || {});
      const at = idx.findIndex((s) => s.name === slotName);
      if (at >= 0) idx[at] = row;
      else idx.push(row);
      persistSet(SLOT_INDEX_KEY, JSON.stringify(idx.slice(0, MAX_SLOTS)));
      return true;
    } catch (e) {
      console.warn('[save] failed:', e && e.message);
      return false;
    }
  }

  // ---- read ---------------------------------------------------------------
  load(slotName) {
    try {
      const raw = persistGet(SLOT_PREFIX + slotName);
      if (!raw) return null;
      return this._migrate(JSON.parse(raw));
    } catch (_) { return null; }
  }

  erase(slotName) {
    try {
      persistRemove(SLOT_PREFIX + slotName);
      const idx = this.listSlots().filter((s) => s.name !== slotName);
      persistSet(SLOT_INDEX_KEY, JSON.stringify(idx));
      return true;
    } catch (_) { return false; }
  }

  /**
   * Bring an older payload forward. v1 is current; each future bump adds a
   * step here rather than invalidating anybody's journey.
   */
  _migrate(payload) {
    if (!payload || typeof payload !== 'object') return null;
    let p = payload;
    if (!p.schema) p = { schema: 1, savedAt: p.savedAt || null, state: p.state || p };
    // if (p.schema === 1) { ...bring to 2...; p.schema = 2; }
    if (p.schema > SCHEMA_VERSION) {
      console.warn('[save] slot is from a newer build; refusing to load.');
      return null;
    }
    return p;
  }
}

export const saves = new SaveSystem();

// ---------------------------------------------------------------------------
// NAME ENTRY — the Zelda-1 "REGISTER YOUR NAME" alphabet grid.
//
// Eight columns, because that is what reads correctly at this size, and the
// same three controls the original had: move, select, and a RETURN row.
// ---------------------------------------------------------------------------
export const NAME_GRID = [
  ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
  ['I', 'J', 'K', 'L', 'M', 'N', 'O', 'P'],
  ['Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X'],
  ['Y', 'Z', '0', '1', '2', '3', '4', '5'],
  ['6', '7', '8', '9', '-', '.', ',', '!'],
  ['←', ' ', '✓', '', '', '', '', ''],   // backspace, space, confirm
];

export const NAME_MAX = 8;
