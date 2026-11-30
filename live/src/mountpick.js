// ============================================================================
// MOUNT PICK — v10.96: "Pick Specific Animal", a nobleman's privilege.
//
// Douglas, 2026-10-17: "add a Pick Specific Animal toggle but to have it
// enable in PAUSE menu you have to make it to owning at least one Parcel
// (Baron) in the most recent game where you either died at the end of the
// game or saved the Journey. so if someone continues a Journey they ALSO can
// have the Pick Specific Animal toggle. but the cute idea is to have it exist
// only in the Pause menu and then on any subsequent time theyre in the Title
// Screen if it's toggled, then clicking on a specific animal in the Title
// screen really DOES select THAT animal to start the game with" — "and put a
// small-size text explanation below the toggle when it appears in the PAUSE
// menu WITH the preconditions" — "the present default is randomness but
// becoming a Noblemen lets you pick a mount in any new game start (if toggle
// is on)" — "and obviously higher ranks than Baron also grant it".
//
// What it remembers, in its own small store (not the options, not a save):
//   noble    — whether the MOST RECENT game that ended (death, the Seat, or
//              breaking off) or was SAVED as a Journey held a parcel or any
//              rank from Baron up. The latest record wins, both ways: a later
//              landless game takes the privilege back until you rise again.
//   how      — 'ended' or 'saved', for the explanation line.
//   enabled  — the toggle itself, which stays set across games.
//
// A Journey continued from the file screen is a game in its own right: if it
// holds a parcel (or a title) now, the toggle is there for it too, whatever
// the record says.
//
// Pure apart from the persist calls; one function decides for the pause menu
// and the title screen alike (`mayPick`).
// ============================================================================

import { persistGet, persistSet } from './persist.js';

const KEY = 'ridernineplanes:mountpick';
/** The rank number of a Baron in ascent.js RUNG (rider 0, retained 1, seated 2). */
const BARON_RUNG = 2;

/** Is this ascent noble enough: a parcel held, or a rank from Baron up (the throne included)? */
export function isNoble(ascent) {
  if (!ascent) return false;
  const parcels = (ascent.holdings || []).length;
  return parcels >= 1 || (ascent.rung | 0) >= BARON_RUNG || !!ascent.emperor;
}

/** The stored record, with safe defaults when nothing was ever written or it will not parse. */
export function loadPick() {
  try {
    const raw = persistGet(KEY);
    if (!raw) return { noble: false, how: null, enabled: false };
    const o = JSON.parse(raw);
    return { noble: !!o.noble, how: o.how === 'saved' || o.how === 'ended' ? o.how : null, enabled: !!o.enabled };
  } catch (_) {
    return { noble: false, how: null, enabled: false };
  }
}

function savePick(rec) {
  persistSet(KEY, JSON.stringify({ noble: !!rec.noble, how: rec.how || null, enabled: !!rec.enabled }));
}

/**
 * A game ended or a Journey was saved: this is now the most recent game, so
 * its nobility replaces whatever the record said. The toggle's own setting is
 * kept — it simply does nothing while the record is not noble.
 */
export function recordGame(ascent, how) {
  const rec = loadPick();
  rec.noble = isNoble(ascent);
  rec.how = how === 'saved' ? 'saved' : 'ended';
  savePick(rec);
  return rec;
}

/**
 * May the player pick their mount? The record of the most recent ended or
 * saved game, OR a continued Journey that is noble right now.
 */
export function mayPick(rec, continuedAscent) {
  return !!(rec && rec.noble) || (continuedAscent ? isNoble(continuedAscent) : false);
}

/** Flip the toggle. Refused (returns false, nothing written) when the player may not pick. */
export function toggle(continuedAscent) {
  const rec = loadPick();
  if (!mayPick(rec, continuedAscent)) return false;
  rec.enabled = !rec.enabled;
  savePick(rec);
  return true;
}

/** Is a title-screen click on an animal a real pick right now? */
export function pickActive(continuedAscent) {
  const rec = loadPick();
  return !!rec.enabled && mayPick(rec, continuedAscent);
}

/** The small explanation under the toggle in the pause menu, preconditions included. */
export function explainLines(rec, continuedAscent) {
  const may = mayPick(rec, continuedAscent);
  const lines = [];
  if (!may) {
    lines.push('Locked. Earned by holding a parcel (Baron) or any higher rank in the most');
    lines.push('recent game you ended or saved as a Journey; a continued Journey that holds one counts too.');
  } else {
    const why = (rec && rec.noble)
      ? `Earned: your most recent ${rec.how === 'saved' ? 'saved Journey' : 'game'} held a parcel or a title.`
      : 'Earned: this continued Journey holds a parcel or a title.';
    lines.push(why);
    lines.push('When on, clicking an animal on the title screen starts your next game on THAT animal;');
    lines.push('off, the draw stays random. A later landless game you end or save locks it again.');
  }
  return lines;
}

// ---------------------------------------------------------------------------
// SELF-CHECK — pure parts only (the persist store is not touched here).
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  if (isNoble(null)) problems.push('no ascent counted as noble');
  if (isNoble({ holdings: [], rung: 1 })) problems.push('an esquire counted as noble');
  if (!isNoble({ holdings: [{}], rung: 0 })) problems.push('a parcel did not count');
  if (!isNoble({ holdings: [], rung: 4 })) problems.push('a higher rank without a parcel did not count');
  if (!isNoble({ holdings: [], emperor: true })) problems.push('the throne did not count');
  if (mayPick({ noble: false }, null)) problems.push('a landless record allowed the pick');
  if (!mayPick({ noble: false }, { holdings: [{}] })) problems.push('a noble continued Journey was refused');
  if (!mayPick({ noble: true }, { holdings: [] })) problems.push('a noble record was refused');
  if (!explainLines({ noble: false }, null).some((l) => /Baron/.test(l))) problems.push('the locked explanation omits the precondition');
  return problems;
}
