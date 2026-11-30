// ============================================================================
// IMPERIUM (v11.34, Claude) — the Imperial Seat as a history, not a finish line.
//
// Douglas, 2026-10-20: "Having the emperor get designated the FIRST TIME or at
// ALL is not ITSELF a LOSE CONDITION. its just that its a WIN CONDITION if the
// PLAYER (specifically!) ATTAINS it THEMSELVES." And: regnal numbers by given
// name across the whole save's history; "Fred II (2nd reign)" when a holder
// who lost the Seat and lived takes it again; an Emperors list with how long
// each reign and each interregnum lasted; a regnal number only for someone
// who holds or has held the Seat.
//
// Pure data and arithmetic; the game decides WHEN (board turns) and WHO.
//
// A PERSON is { key, given, style, set, epithet, houseId, houseName, isPlayer }.
// `key` is the person's identity (house id + generation of its head), so a
// second reign is the same key, while a namesake is a different key.
// ============================================================================

export function emptyImperium(turn = 0) {
  return {
    seat: null,                       // index into history of the reign in progress, or null
    history: [{ kind: 'interregnum', from: turn | 0, to: null, opening: true, reason: 'before the first Emperor' }],
    heads: {},                        // houseId -> { gen, given, style, set, epithet, since } (successions only)
    deposeStrikes: 0,
  };
}

const ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
  [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
export function roman(n) {
  let v = Math.max(1, n | 0), out = '';
  for (const [k, s] of ROMAN) while (v >= k) { out += s; v -= k; }
  return out;
}
export function ordinal(n) {
  const v = n | 0, t = v % 100;
  const suf = (t >= 11 && t <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[v % 10] || 'th';
  return `${v}${suf}`;
}

const sameName = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

/** The reign in progress, or null. */
export function currentReign(imp) {
  return imp && imp.seat != null ? imp.history[imp.seat] || null : null;
}

/** "Aldric II (2nd reign)" — the regnal number, and the reign count only past the first. */
export function regnalName(r) {
  if (!r) return '';
  return `${r.given} ${roman(r.regnal)}${(r.reignOf | 0) > 1 ? ` (${ordinal(r.reignOf)} reign)` : ''}`;
}
/** "Emperor Aldric II (2nd reign) of the Vaelstane Chapter" */
export function imperialStyle(r) {
  if (!r) return '';
  const title = r.set === 'f' ? 'Empress' : 'Emperor';
  return `${title} ${regnalName(r)}${r.houseName ? ` of ${r.houseName}` : ''}`;
}

function closeOpen(imp, turn) {
  const last = imp.history[imp.history.length - 1];
  if (last && last.to == null) last.to = Math.max(last.from | 0, turn | 0);
}

/**
 * Put a person on the Seat at `turn`. The regnal number counts EVERY earlier
 * reign under the same given name (their own included); the reign count counts
 * only this person's. Returns the new reign.
 */
export function crown(imp, person, turn, how = 'pressed') {
  if (!imp || !person) return null;
  const now = currentReign(imp);
  if (now && now.key === person.key) return now;            // already reigning
  if (now) { now.to = Math.max(now.from | 0, turn | 0); now.endedBy = `unseated by ${person.houseName || person.given}`; }
  else closeOpen(imp, turn);
  const past = imp.history.filter((h) => h.kind === 'reign');
  const reign = {
    kind: 'reign', from: turn | 0, to: null, how,
    key: person.key, given: person.given, style: person.style || null, set: person.set || 'm',
    epithet: person.epithet || null, houseId: person.houseId || null, houseName: person.houseName || null,
    isPlayer: !!person.isPlayer,
    regnal: 1 + past.filter((h) => sameName(h.given, person.given)).length,
    reignOf: 1 + past.filter((h) => h.key === person.key).length,
  };
  imp.history.push(reign);
  imp.seat = imp.history.length - 1;
  imp.deposeStrikes = 0;
  return reign;
}

/** The Seat falls empty at `turn`: the reign closes and an interregnum opens. */
export function vacate(imp, turn, reason) {
  const now = currentReign(imp);
  if (!now) return null;
  now.to = Math.max(now.from | 0, turn | 0);
  now.endedBy = reason || 'the Seat fell vacant';
  const gap = { kind: 'interregnum', from: turn | 0, to: null, reason: reason || 'the Seat fell vacant' };
  imp.history.push(gap);
  imp.seat = null;
  imp.deposeStrikes = 0;
  return gap;
}

/** Rows for the Emperors list, each with its length in turns (an open row runs to `now`). */
export function listRows(imp, now) {
  return ((imp && imp.history) || []).map((h) => {
    const to = h.to == null ? (now | 0) : (h.to | 0);
    const turns = Math.max(0, to - (h.from | 0));
    return h.kind === 'reign'
      ? { kind: 'reign', name: imperialStyle(h), regnal: regnalName(h), turns, from: h.from, to: h.to, open: h.to == null, isPlayer: h.isPlayer, endedBy: h.endedBy || null }
      : { kind: 'interregnum', name: h.opening ? 'Interregnum (before the first Emperor)' : 'Interregnum', turns, from: h.from, to: h.to, open: h.to == null, reason: h.reason || null };
  });
}

/** Pure data for the save; restore checks its shape and never trusts it blindly. */
export function serializeImperium(imp) { return imp ? JSON.parse(JSON.stringify(imp)) : null; }
export function restoreImperium(raw, turn = 0) {
  const imp = emptyImperium(turn);
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.history) || !raw.history.length) return imp;
  imp.history = raw.history.filter((h) => h && (h.kind === 'reign' || h.kind === 'interregnum'));
  if (!imp.history.length) return emptyImperium(turn);
  const s = raw.seat;
  imp.seat = (Number.isInteger(s) && imp.history[s] && imp.history[s].kind === 'reign' && imp.history[s].to == null) ? s : null;
  imp.heads = (raw.heads && typeof raw.heads === 'object') ? raw.heads : {};
  imp.deposeStrikes = raw.deposeStrikes | 0;
  return imp;
}

export function selfCheck() {
  const bad = [];
  if (roman(1) !== 'I' || roman(4) !== 'IV' || roman(14) !== 'XIV' || roman(1999) !== 'MCMXCIX') bad.push('roman numerals');
  if (ordinal(1) !== '1st' || ordinal(2) !== '2nd' || ordinal(3) !== '3rd' || ordinal(11) !== '11th' || ordinal(22) !== '22nd') bad.push('ordinals');
  const imp = emptyImperium(0);
  const fred = { key: 'a#0', given: 'Fred', set: 'm', houseId: 'a', houseName: 'House A' };
  const maud = { key: 'b#0', given: 'Maud', set: 'f', houseId: 'b', houseName: 'House B' };
  const fred2 = { key: 'c#3', given: 'Fred', set: 'm', houseId: 'c', houseName: 'House C' };
  const r1 = crown(imp, fred, 10);
  if (regnalName(r1) !== 'Fred I') bad.push(`first reign reads ${regnalName(r1)}`);
  crown(imp, maud, 30);
  vacate(imp, 45, 'the Empress died');
  const r3 = crown(imp, fred, 60);
  if (regnalName(r3) !== 'Fred II (2nd reign)') bad.push(`restored reign reads ${regnalName(r3)}`);
  const r4 = crown(imp, fred2, 90);
  if (regnalName(r4) !== 'Fred III') bad.push(`a namesake reads ${regnalName(r4)}`);
  if (imperialStyle(currentReign(imp)) !== 'Emperor Fred III of House C') bad.push('imperial style');
  const rows = listRows(imp, 100);
  const shape = rows.map((r) => `${r.kind[0]}${r.turns}`).join(',');
  if (shape !== 'i10,r20,r15,i15,r30,r10') bad.push(`list ${shape}`);
  if (!rows[rows.length - 1].open || rows[0].open) bad.push('open rows');
  const back = restoreImperium(JSON.parse(JSON.stringify(serializeImperium(imp))), 0);
  if (regnalName(currentReign(back)) !== 'Fred III' || back.history.length !== imp.history.length) bad.push('save round trip');
  if (currentReign(restoreImperium({ history: [{ kind: 'reign', given: 'X', to: 5 }], seat: 0 })) !== null) bad.push('a closed reign restored as current');
  return bad;
}
