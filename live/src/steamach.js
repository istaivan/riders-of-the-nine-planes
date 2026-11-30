// ============================================================================
// STEAM CAREER HONOUR — a short roll Valve can take, beside Mount Masteries.
//
// Mount feats stay in achievements.js (one per saddle). Steamworks wants a
// curated set with 256×256 icons and API names. The same ids are the
// Steamworks names. fire() stores the honour locally, then asks the desktop
// host to activate that id when Steam is up. The toast still happens if
// Steam is absent. Do not invent a second vocabulary.
//
// Do not put this list on splash. The in-game Hall already shows honour.
// ============================================================================

import { persistGet, persistSet } from './persist.js';

export const STEAM_ACHS = [
  { id: 'FIRST_CHARGE', name: 'The First Charge', desc: 'Enter your first plane.', icon: 'charge', hidden: false },
  { id: 'A_NAME_IN_THE_REGISTER', name: 'A Name in the Register', desc: 'Begin a named journey.', icon: 'register', hidden: false },
  { id: 'SIX_SADDLES', name: 'Six Saddles', desc: 'Have six mounts entered against your name.', icon: 'charge', hidden: false },
  { id: 'NINE_PLANES', name: 'Nine Planes', desc: 'Reach the ninth plane.', icon: 'nine', hidden: false },
  { id: 'THE_SEAL', name: 'The Ninth', desc: 'Strike the Seal.', icon: 'nine', hidden: false },
  { id: 'A_STANCHION_LOOSENED', name: 'A Stanchion Loosened', desc: 'Loosen a stanchion.', icon: 'stanchion', hidden: false },
  { id: 'HOLLOW_WALL', name: 'Hollow Wall', desc: 'Shatter a secret wall.', icon: 'wall', hidden: false },
  { id: 'THE_LISTS', name: 'The Lists', desc: 'Carry a course in the Lists.', icon: 'lists', hidden: false },
  { id: 'THE_LONG_STAIR', name: 'The Long Stair', desc: 'Meet the long stair.', icon: 'stair', hidden: true },
  { id: 'THE_ASCENT', name: 'The Ascent', desc: 'Rise one rung of the cavalier\'s ascent.', icon: 'crown', hidden: false },
  { id: 'SEATED', name: 'Seated', desc: 'Take a seat of peerage.', icon: 'crown', hidden: false },
  { id: 'CAREER_SPEED', name: 'Career Speed', desc: 'Hold SPEED 8 or more.', icon: 'comet', hidden: false },
  { id: 'A_WARDEN_FELLED', name: 'A Warden Felled', desc: 'Fell a warden.', icon: 'warden', hidden: false },
  { id: 'THE_COUNTER', name: 'The Counter', desc: 'Spend 100 essence at the houses.', icon: 'coin', hidden: false },
  { id: 'MASTER_CAVALIER', name: 'Master-Cavalier', desc: 'Earn six Mount Masteries.', icon: 'charge', hidden: false },
  { id: 'THE_COMPANY', name: 'The Company', desc: 'Ride with a follower.', icon: 'company', hidden: false },
  { id: 'A_PARCEL_HELD', name: 'A Parcel Held', desc: 'Hold a parcel of ground.', icon: 'crown', hidden: false },
  { id: 'THE_STABLES', name: 'The Stables', desc: 'Have twenty-four mounts entered against your name.', icon: 'charge', hidden: false },
  { id: 'DEEP_DESCENT', name: 'Deep Descent', desc: 'Reach the eighteenth plane.', icon: 'portal', hidden: false },
  { id: 'UNTOUCHED', name: 'Untouched', desc: 'Clear a plane without taking a hit.', icon: 'wall', hidden: false },
  { id: 'THE_MARCH', name: 'The March', desc: 'Ride the Interplanar March.', icon: 'stair', hidden: false },
  { id: 'A_WORD_AT_THE_HALL', name: 'A Word at the Hall', desc: 'Hold an audience with a lord.', icon: 'register', hidden: false },
  { id: 'THE_HALL_OF_RIDERS', name: 'The Hall of Riders', desc: 'Place a score in the Hall.', icon: 'register', hidden: false },
  // V1155_HONOURS — the deeds since v10.85 (25), and the exotics' first sightings (5)
  { id: 'THE_WRIGHTS', name: 'The Wrights', desc: 'Raise a band of wrights at a town of yours.', icon: 'stanchion', hidden: false },
  { id: 'THE_WATER_MEADOW', name: 'The Water-Meadow', desc: 'See a work of your wrights grow a stage.', icon: 'stanchion', hidden: false },
  { id: 'THE_WARDED_WAY', name: 'The Warded Way', desc: 'Ward a stretch of road against the Unmaking.', icon: 'wall', hidden: false },
  { id: 'A_LEY_NODE', name: 'A Ley-Node', desc: 'Raise a leystone beside a shrine or an obelisk.', icon: 'portal', hidden: false },
  { id: 'THE_STOCKADE', name: 'The Stockade', desc: 'Raise a freestanding fort on the March.', icon: 'wall', hidden: false },
  { id: 'THE_FORTRESS', name: 'The Fortress', desc: 'Raise a fort to a fortress.', icon: 'wall', hidden: false },
  { id: 'THE_GATE_IS_DOWN', name: 'The Gate Is Down', desc: 'Take a rival house\'s fort by storm.', icon: 'warden', hidden: false },
  { id: 'THE_WALLS_HELD', name: 'The Walls Held', desc: 'Hold a fort of yours against a rival host.', icon: 'wall', hidden: false },
  { id: 'FORM_S9', name: 'Form S-9', desc: 'Besiege anything on the Brass Bureau and wait for the stamp.', icon: 'register', hidden: true },
  { id: 'A_VERY_SURPRISED_FISH', name: 'A Very Surprised Fish', desc: 'See a stone leave an onager and arrive as something else.', icon: 'comet', hidden: true },
  { id: 'THE_FAR_BANK', name: 'The Far Bank', desc: 'Force a river crossing against a host.', icon: 'stair', hidden: false },
  { id: 'THE_BANK_HELD', name: 'The Bank Held', desc: 'Hold a river bank against a host that must cross to you.', icon: 'stair', hidden: false },
  { id: 'THE_TIDE', name: 'The Tide', desc: 'Fight on the Salt\'s dry riverbed when the tide comes in.', icon: 'portal', hidden: true },
  { id: 'HIGH_GROUND', name: 'High Ground', desc: 'Win a field fought on a ridge, a mesa or a crater\'s rim.', icon: 'nine', hidden: false },
  { id: 'THE_SHORE', name: 'The Shore', desc: 'Fight on a shoreline, the sea on your flank.', icon: 'portal', hidden: false },
  { id: 'UNDER_THE_ROOF', name: 'Under the Roof', desc: 'Fight a field under the Caverns\' stalactites.', icon: 'nine', hidden: true },
  { id: 'UNOPPOSED', name: 'Unopposed', desc: 'Be crowned without a house rising against your claim.', icon: 'crown', hidden: false },
  { id: 'THE_HOUSES_HAVE_FORMED', name: 'The Houses Have Formed', desc: 'Ride five hundred moves: the Seat may be pressed.', icon: 'crown', hidden: false },
  { id: 'THE_STALLS', name: 'The Stalls', desc: 'Choose a beast from an ostler with several in the stalls.', icon: 'charge', hidden: false },
  { id: 'THE_LINE_GOES_ON', name: 'The Line Goes On', desc: 'See an heir of your house take up the saddle.', icon: 'company', hidden: false },
  { id: 'A_BLOODWRIT', name: 'A Bloodwrit', desc: 'File a Bloodwrit at the Customs and take ground under it.', icon: 'lists', hidden: false },
  { id: 'THE_ALEPH', name: 'The Aleph', desc: 'Look upon the Aleph of the Nine Planes.', icon: 'nine', hidden: false },
  { id: 'WELL_TURNED_OUT', name: 'Well Turned Out', desc: 'Take the field with your company in a coat of arms.', icon: 'company', hidden: false },
  { id: 'A_CLEAN_SIEGE', name: 'A Clean Siege', desc: 'Take a fort losing less than a tenth of the men you brought.', icon: 'warden', hidden: false },
  { id: 'THE_LONG_ROAD', name: 'The Long Road', desc: 'Ride two thousand moves in one journey.', icon: 'stair', hidden: false },
  { id: 'MOONMILK_SHOWN', name: 'Moonmilk', desc: 'See moonmilk for the first time.', icon: 'portal', hidden: true },
  { id: 'WYRMGLASS_SHOWN', name: 'Wyrmglass', desc: 'See wyrmglass for the first time.', icon: 'comet', hidden: true },
  { id: 'GLOAMTHREAD_SHOWN', name: 'Gloamthread', desc: 'See gloamthread for the first time.', icon: 'stair', hidden: true },
  { id: 'THUNDERBRASS_SHOWN', name: 'Thunderbrass', desc: 'See thunderbrass for the first time.', icon: 'coin', hidden: true },
  { id: 'GREENAMBER_SHOWN', name: 'Greenamber', desc: 'See greenamber for the first time.', icon: 'stanchion', hidden: true },
  { id: 'FORTY_EIGHT_HORSES', name: 'Forty-Eight Horses', desc: 'Have forty-eight mounts entered against your name.', icon: 'charge', hidden: false },
  { id: 'A_TOWNS_WALLS', name: "A Town's Walls", desc: 'Raise the walls of a town of yours.', icon: 'stockade', hidden: false },
  { id: 'A_CIRCUIT_TAKEN', name: 'A Circuit Taken', desc: 'Take a circuit of a fortified town.', icon: 'charge', hidden: false },   // V1159_TOWN_PAGES
];

export const STEAM_BY_ID = Object.fromEntries(STEAM_ACHS.map((a) => [a.id, a]));

const KEY = 'ridernineplanes:steam-achs';

export function loadSteamAchs() {
  try {
    const raw = persistGet(KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch (_) {
    return new Set();
  }
}

export function saveSteamAchs(set) {
  persistSet(KEY, JSON.stringify([...set]));
}

let unlocked = loadSteamAchs();
const listeners = [];

export function onSteamUnlock(fn) { listeners.push(fn); }

/**
 * V1184_HONOURS_REACH_STEAM — fire() tells the host once, at the instant an honour is
 * earned, and never again (`unlocked.has(id)` returns first). An honour earned with
 * Steam closed, offline, or before the client had come up stayed local for good.
 * The roll already earned is offered to the host once a sitting; Steam's own
 * SetAchievement ignores one it already holds.
 */
export function resendSteam() {
  let n = 0;
  try {
    const desk = (typeof window !== 'undefined' && window.dpsDesktop) ? window.dpsDesktop : null;
    if (!desk || typeof desk.steamAchieve !== 'function') return 0;
    for (const id of unlocked) if (STEAM_BY_ID[id]) { desk.steamAchieve(id); n++; }
  } catch (_) { /* the host is optional */ }
  return n;
}
if (typeof window !== 'undefined' && window.dpsDesktop && typeof setTimeout === 'function') setTimeout(resendSteam, 4000);

export function steamUnlocked() { return unlocked; }

function fire(id) {
  if (unlocked.has(id)) return false;
  const def = STEAM_BY_ID[id];
  if (!def) return false;
  unlocked.add(id);
  saveSteamAchs(unlocked);
  try {
    const desk = (typeof window !== 'undefined' && window.dpsDesktop) ? window.dpsDesktop : null;
    if (desk && typeof desk.steamAchieve === 'function') desk.steamAchieve(id);
  } catch (_) { /* a missing host must not eat the toast */ }
  for (const fn of listeners) {
    try { fn(def); } catch (_) { /* toast must not throw */ }
  }
  return true;
}

/**
 * Read the Register (and a few live extras) and unlock whatever is now due.
 * Safe to call often; each id fires once.
 */
export function considerSteam(reg, extra) {
  const R = reg || {};
  extra = extra || {};
  if ((R.journeys | 0) >= 1) fire('A_NAME_IN_THE_REGISTER');
  if ((R.planesRidden | 0) >= 1) fire('FIRST_CHARGE');
  if ((R.deepestPlane | 0) >= 9) fire('NINE_PLANES');
  if ((R.deepestPlane | 0) >= 18) fire('DEEP_DESCENT');
  if ((R.sealsBroken | 0) >= 1) fire('THE_SEAL');
  if ((R.stanchionsLoosened | 0) >= 1) fire('A_STANCHION_LOOSENED');
  if ((R.secretsShattered | 0) >= 1) fire('HOLLOW_WALL');
  if ((R.listsCarried | 0) >= 1) fire('THE_LISTS');
  if (R.sawStair) fire('THE_LONG_STAIR');
  if ((R.highestRung | 0) >= 1) fire('THE_ASCENT');
  const peer = String(R.highestPeer || '').toLowerCase();
  if (peer && peer !== 'none' && peer !== 'null') fire('SEATED');
  if ((R.topSpeed | 0) >= 8) fire('CAREER_SPEED');
  if ((R.wardensFelled | 0) >= 1) fire('A_WARDEN_FELLED');
  if ((R.essenceSpent | 0) >= 100) fire('THE_COUNTER');
  const entered = Array.isArray(R.unlocked) ? R.unlocked.length : 0;
  if (entered >= 6) fire('SIX_SADDLES');
  if (entered >= 24) fire('THE_STABLES');
  if (entered >= 48) fire('FORTY_EIGHT_HORSES');
  if ((extra.masteries | 0) >= 6) fire('MASTER_CAVALIER');
  if (extra.company) fire('THE_COMPANY');
  if (extra.parcel) fire('A_PARCEL_HELD');
  if (extra.untouched) fire('UNTOUCHED');
  if (extra.march) fire('THE_MARCH');
  if (extra.audience) fire('A_WORD_AT_THE_HALL');
  if (extra.hall) fire('THE_HALL_OF_RIDERS');
  // V1155_HONOURS — the deeds, by the events the game notes (noteSteamEvent) and the Register's counts
  const DEEDS = {
    wrights: 'THE_WRIGHTS', workGrown: 'THE_WATER_MEADOW', warded: 'THE_WARDED_WAY', leystone: 'A_LEY_NODE', stockade: 'THE_STOCKADE', fortress: 'THE_FORTRESS',
    siegeTaken: 'THE_GATE_IS_DOWN', siegeHeld: 'THE_WALLS_HELD', formS9: 'FORM_S9', transmuted: 'A_VERY_SURPRISED_FISH', riverCrossed: 'THE_FAR_BANK', bankHeld: 'THE_BANK_HELD',
    tide: 'THE_TIDE', highGround: 'HIGH_GROUND', shore: 'THE_SHORE', roof: 'UNDER_THE_ROOF', unopposed: 'UNOPPOSED', housesFormed: 'THE_HOUSES_HAVE_FORMED', stalls: 'THE_STALLS',
    heir: 'THE_LINE_GOES_ON', bloodwrit: 'A_BLOODWRIT', aleph: 'THE_ALEPH', coat: 'WELL_TURNED_OUT', cleanSiege: 'A_CLEAN_SIEGE', longRoad: 'THE_LONG_ROAD',
    moonmilk: 'MOONMILK_SHOWN', wyrmglass: 'WYRMGLASS_SHOWN', gloamthread: 'GLOAMTHREAD_SHOWN', thunderbrass: 'THUNDERBRASS_SHOWN', greenamber: 'GREENAMBER_SHOWN',
    townWall: 'A_TOWNS_WALLS', townCircuit: 'A_CIRCUIT_TAKEN',
  };
  for (const [k, id] of Object.entries(DEEDS)) if (extra[k]) fire(id);
  if ((R.movesMade | 0) >= 500) fire('THE_HOUSES_HAVE_FORMED');
  if ((R.movesMade | 0) >= 2000) fire('THE_LONG_ROAD');
  return unlocked;
}

export function noteSteamEvent(name, payload, reg) {
  const extra = payload || {};
  extra[name] = true;
  return considerSteam(reg, extra);
}

export function selfCheck() {
  const problems = [];
  if (STEAM_ACHS.length !== 56) problems.push(`expected 56 career honours (54 + the two of v11.59), got ${STEAM_ACHS.length}`);   // V1159_TOWN_PAGES
  const ids = new Set();
  for (const a of STEAM_ACHS) {
    if (!/^[A-Z][A-Z0-9_]+$/.test(a.id)) problems.push(`bad Steam API name ${a.id}`);
    if (ids.has(a.id)) problems.push(`duplicate ${a.id}`);
    ids.add(a.id);
    if (!a.name || !a.desc) problems.push(`${a.id} missing name/desc`);
    if (a.name.length > 64) problems.push(`${a.id} name too long for Steamworks`);
    if (a.desc.length > 128) problems.push(`${a.id} desc too long for Steamworks`);
  }
  const saved = new Set(unlocked);
  unlocked = new Set();
  considerSteam({ journeys: 1, planesRidden: 1 });
  if (!unlocked.has('FIRST_CHARGE')) problems.push('FIRST_CHARGE did not fire');
  if (!unlocked.has('A_NAME_IN_THE_REGISTER')) problems.push('A_NAME_IN_THE_REGISTER did not fire');
  unlocked = saved;
  return problems;
}
