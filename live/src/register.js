// ============================================================================
// THE OSTLERS' REGISTER — what the Guild remembers about you between journeys.
//
// Everything else in this game is per-run and seeded. This is the one ledger
// that PERSISTS: lifetime totals, and the set of mounts the Guild has seen fit
// to enter against your name. A first-timer is offered six horses. A rider with
// a long entry in the Register is offered forty-eight.
//
// Kept deliberately in the Guild's voice, because the Guild would absolutely
// keep a ledger like this and would absolutely be smug about it.
// ============================================================================

import { persistGet, persistSet } from './persist.js';
import { considerSteam } from './steamach.js';

const KEY = 'ridernineplanes:register:v1';

const BLANK = {
  // lifetime tallies
  journeys: 0,          // runs begun
  planesRidden: 0,      // planes entered, ever
  deepestPlane: 0,      // furthest plane reached (1..9)
  wardensFelled: 0,
  stanchionsLoosened: 0,
  sealsBroken: 0,       // times the Ninth was actually struck
  secretsShattered: 0,
  essenceSpent: 0,      // the merchant-guild measure
  topSpeed: 0,          // highest momentum ever held
  kills: 0,
  bestScore: 0,
  listsCarried: 0,      // courses carried in the Lists, deeds people repeat
  mountsRidden: [],     // ids ever ridden
  unlocked: [],         // mount ids entered against your name
  highestRung: 0,       // v2.43 — furthest ascent rung any journey reached (§2g)
  highestPeer: null,    // v2.52 — furthest peerage title any journey reached
  sawStair: false,      // v3.02 — the long stair has been met on a ride
  heraldAge: 0,         // v3.25 — 0 is 12th-c natal; the tree adds the rest
  worldRides: 0,        // journeys since the last world-history fold
};

export function loadRegister() {
  try {
    const raw = persistGet(KEY);
    if (!raw) return Object.assign({}, BLANK, { mountsRidden: [], unlocked: [] });
    const r = JSON.parse(raw);
    return Object.assign({}, BLANK, r, {
      mountsRidden: Array.isArray(r.mountsRidden) ? r.mountsRidden : [],
      unlocked: Array.isArray(r.unlocked) ? r.unlocked : [],
    });
  } catch (_) {
    return Object.assign({}, BLANK, { mountsRidden: [], unlocked: [] });
  }
}

export function saveRegister(reg) {
  try { persistSet(KEY, JSON.stringify(reg)); } catch (_) { /* private mode */ }
  try { considerSteam(reg); } catch (_) { /* honour is additive, never blocking */ }
  return reg;
}

/**
 * Fold the uncommitted World's disclosure back to a first ride.
 * The Hall, saved Journeys, mount unlocks, and Mount Masteries stay.
 * Twin of the ]]W then Y sequence — not a menu item.
 */
export function foldWorldHistory(reg) {
  const r = reg || loadRegister();
  r.highestRung = 0;
  r.highestPeer = null;
  r.sawStair = false;
  r.heraldAge = 0;
  r.worldRides = 0;
  return saveRegister(r);
}

/**
 * Zero the Guild's columns: journeys, planes, top speed, and the rest.
 * Mounts already entered, the World, and Mount Masteries stay.
 * Twin of the ]]S then TALLY sequence.
 */
export function resetRegisterStats(reg) {
  const r = reg || loadRegister();
  r.journeys = 0;
  r.planesRidden = 0;
  r.deepestPlane = 0;
  r.wardensFelled = 0;
  r.stanchionsLoosened = 0;
  r.sealsBroken = 0;
  r.secretsShattered = 0;
  r.essenceSpent = 0;
  r.topSpeed = 0;
  r.kills = 0;
  r.bestScore = 0;
  r.listsCarried = 0;
  r.mountsRidden = [];
  return saveRegister(r);
}

// ---------------------------------------------------------------------------
// UNLOCK CONDITIONS
//
// Each is a plain predicate over the Register plus the count of MOUNT MASTERY
// achievements. Every one of them is a thing you can decide to go and do, and
// every one of them is stated on the Register page so nothing is a mystery.
// ---------------------------------------------------------------------------
export const CONDITIONS = {
  masteries: (n) => ({
    id: `masteries${n}`, text: `earn ${n} Mount Masteries`,
    test: (r, m) => m >= n,
    progress: (r, m) => [Math.min(m, n), n],
  }),
  deepest: (n) => ({
    id: `deepest${n}`, text: `reach Plane ${n}`,
    test: (r) => r.deepestPlane >= n,
    progress: (r) => [Math.min(r.deepestPlane, n), n],
  }),
  wardens: (n) => ({
    id: `wardens${n}`, text: `fell ${n} wardens`,
    test: (r) => r.wardensFelled >= n,
    progress: (r) => [Math.min(r.wardensFelled, n), n],
  }),
  stanchions: (n) => ({
    id: `stanchions${n}`, text: `loosen ${n} stanchions`,
    test: (r) => r.stanchionsLoosened >= n,
    progress: (r) => [Math.min(r.stanchionsLoosened, n), n],
  }),
  secrets: (n) => ({
    id: `secrets${n}`, text: `shatter ${n} hidden walls`,
    test: (r) => r.secretsShattered >= n,
    progress: (r) => [Math.min(r.secretsShattered, n), n],
  }),
  spent: (n) => ({
    id: `spent${n}`, text: `spend ${n} essence with the Guild`,
    test: (r) => r.essenceSpent >= n,
    progress: (r) => [Math.min(r.essenceSpent, n), n],
  }),
  speed: (n) => ({
    id: `speed${n}`, text: `hold speed ${n} at least once`,
    test: (r) => r.topSpeed >= n,
    progress: (r) => [Math.min(r.topSpeed, n), n],
  }),
  journeys: (n) => ({
    id: `journeys${n}`, text: `begin ${n} journeys`,
    test: (r) => r.journeys >= n,
    progress: (r) => [Math.min(r.journeys, n), n],
  }),
  variety: (n) => ({
    id: `variety${n}`, text: `ride ${n} different mounts`,
    test: (r) => (r.mountsRidden || []).length >= n,
    progress: (r) => [Math.min((r.mountsRidden || []).length, n), n],
  }),
  seal: () => ({
    id: 'seal', text: 'strike the Ninth Stanchion',
    test: (r) => r.sealsBroken >= 1,
    progress: (r) => [Math.min(r.sealsBroken, 1), 1],
  }),
};

/**
 * Re-check every gated mount against the Register. Returns the ids newly
 * entered, so the game can announce them.
 */
export function refreshUnlocks(reg, mounts, masteryCount) {
  const have = new Set(reg.unlocked);
  const fresh = [];
  for (const m of mounts) {
    if (!m.unlock || have.has(m.id)) continue;
    if (m.unlock.test(reg, masteryCount)) { have.add(m.id); fresh.push(m.id); }
  }
  reg.unlocked = Array.from(have);
  if (fresh.length) saveRegister(reg);
  return fresh;
}

/** Is this mount available to be drawn / offered / bought? */
export function isAvailable(reg, mount) {
  if (!mount.unlock) return true;
  return (reg.unlocked || []).includes(mount.id);
}

// ---------------------------------------------------------------------------
// The Guild's own summary of your standing, which it will give you unasked.
// ---------------------------------------------------------------------------
export function standing(reg, mountTotal) {
  const n = (reg.unlocked || []).length;
  const pct = mountTotal ? n / mountTotal : 0;
  if (reg.journeys === 0) return 'No entry. The Guild has not heard of you.';
  if (pct < 0.05) return 'Entered, provisionally, in pencil.';
  if (pct < 0.20) return 'A name the stable-hands now recognise.';
  if (pct < 0.40) return 'Cleared for the better animals.';
  if (pct < 0.65) return 'The Guild has stopped asking for references.';
  if (pct < 0.90) return 'A rider of standing. The Bureau has a folder.';
  return 'The Register is open to you entire. Nobody is pleased about it.';
}
