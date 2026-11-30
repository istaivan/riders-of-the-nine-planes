// ============================================================================
// ORIGINS — who you were before the saddle, and where the beast came from.
//
// ── WHY THIS EXISTS (the plot, not the tech) ────────────────────────────────
// The Guild will not issue a saddle on a handshake. It requires FORM A, an
// attestation of origin — kind, degree, and where you were whelped — and
// FORM B, provenance for the beast. The whole game is already a bureaucracy
// that believes an unfiled event did not occur; of course it wants to know
// what you are and whose horse that is.
//
// Which turns the oldest roguelike table in the world — roll your species,
// roll your class, roll your birth — into paperwork, which is funnier and,
// for this game, truer.
//
// ── THE PLAIN SLOTS ARE LOAD-BEARING ────────────────────────────────────────
// Both tables can roll "nothing much", on purpose:
//
//   · NOWHERE IN PARTICULAR — an origin with no hook in it.
//   · NO STRINGS ATTACHED   — a mount with clean papers and no claimant.
//
// A table that cannot roll the boring result is lying, and a game where every
// backstory is portentous has no way to make portent land. The Registrar
// prefers these files. They close.
//
// Non-infringing: the mount stories are drawn from the general mythic and
// tabletop tradition of remarkable horses — a god's stable, a wave-horse, a
// beast that outran the sun — and written fresh as house material. No named
// creature, text, or property from any source is used.
// ============================================================================

export const ATTESTATION_DIR = 'polyasset/attestation/';
export const PROVENANCE_DIR = 'polyasset/provenance/';

// ---------------------------------------------------------------------------
// FORM A — kind, degree, whelping.
// ---------------------------------------------------------------------------

export const KINDS = [
  { id: 'human', name: 'Human', file: 'kind-human',
    note: 'The Guild’s default, and it will remind you.' },
  { id: 'ashling', name: 'Ashling', file: 'kind-ashling',
    note: 'Ember in the blood. Warm to the touch, poor in winter.' },
  { id: 'stonewrought', name: 'Stonewrought', file: 'kind-stonewrought',
    note: 'Made, or descended from something made. The Bureau is unsure and files both.' },
  { id: 'thornborn', name: 'Thornborn', file: 'kind-thornborn',
    note: 'Verdure-kin. Heals slow in the cold and fast in the green.' },
  { id: 'rimeling', name: 'Rimeling', file: 'kind-rimeling',
    note: 'Rime-kin. Sleeps badly indoors.' },
  { id: 'duskborn', name: 'Duskborn', file: 'kind-duskborn',
    note: 'Umbra-touched. The Order keeps a list; you are on it.' },
  { id: 'fenkin', name: 'Fen-kin', file: 'kind-fenkin',
    note: 'Marsh-blooded. Three generations off the water and still nobody sits near you.' },
  { id: 'brasskin', name: 'Brasskin', file: 'kind-brasskin',
    note: 'Aether-worked. A Bureau experiment that reached adulthood and filed for status.' },
];

// `weight` is rarity — LARGER is more common. `stature` is how high-born the
// degree is (0 at the bottom, 12 at the top); the wanted higher origins are
// real but rare, the ordinary ones (bonded, soldier, foundling) dominate the
// roll exactly as they dominate the world. v6.50 — before this, a Mercer-Get
// and a Whelped-Out-Of-Nothing came up at the same rate, which any Registrar
// will tell you is a table that has stopped believing its own forms.
export const DEGREES = [
  // ── COMMON: the low and the ordinary are the ones you actually meet. ──────
  { id: 'guildbred', name: 'Guild-bred', file: 'deg-guildbred', weight: 32, stature: 3,
    note: 'Raised in the stables. Knows every form and hates every one.' },
  { id: 'clerk', name: 'A Clerk’s Get', file: 'deg-clerk', weight: 28, stature: 4,
    note: 'You can read a tariff. This is rarer than courage and worth more.' },
  { id: 'attainted', name: 'Attainted', file: 'deg-attainted', weight: 12, stature: 6,
    note: 'Your house held arms until it did not. The blazon survives; the land did not.' },
  { id: 'bonded', name: 'Bonded', file: 'deg-bonded', weight: 46, stature: 1,
    note: 'Sold into service and rode out of it. The bond is discharged. Mostly.' },
  { id: 'soldier', name: 'A Soldier’s Get', file: 'deg-soldier', weight: 40, stature: 3,
    note: 'Camp-born. You were taught the gallop before the alphabet.' },
  { id: 'foundling', name: 'Foundling', file: 'deg-foundling', weight: 26, stature: 0,
    note: 'Left at a Seat with a blanket and no paper. The Guild finds this irregular.' },
  { id: 'unregistered', name: 'Unregistered', file: 'deg-unregistered', weight: 12, stature: 2,
    note: 'No file exists. You are, administratively, a rumour.' },
  // ── RARE: the higher origins exist, exactly as the player asked. A high
  //    birth is a story, not a default — you meet more bonded men than heirs,
  //    and the roll now says so. Each is displayed and each weighs on the
  //    player's standing and their reception in every hall. ────────────────
  { id: 'patrician', name: 'A Merchant-Patrician’s Get', file: 'deg-patrician', weight: 9, stature: 6,
    note: 'Your family can read the tariffs and own more than half the cloth they name. The Guild writes to you with a full stop, not an exclamation.' },
  { id: 'knightly', name: 'Knightly Get', file: 'deg-knightly', weight: 8, stature: 7,
    note: 'Arms in the family and a tarnished claim to land behind them. A hall knows the weight of your name before it hears your voice.' },
  { id: 'younger-noble', name: 'Cadet of a House', file: 'deg-younger-noble', weight: 5, stature: 9,
    note: 'A second son: the arms are yours to borrow and the land is not. Seats seat you, and the older sons watch politely.' },
  { id: 'heir', name: 'The Heir of a House', file: 'deg-heir', weight: 3, stature: 12,
    note: 'Somebody expects you back, with the whole house behind it. They let a first-born ride with a Guild saddle and the Almanac does not know what to file.' },
];

// Whelping also carries `weight` (rarity) and a small `stature` bump — where
// you were born is a little of how the world reads you, never more than the
// degree.
export const WHELPINGS = [
  { id: 'march', name: 'On the March', file: 'born-march', hook: true, weight: 30, stature: 1,
    note: 'Between planes, in a cart. Your papers name a road, not a place.' },
  { id: 'moongate', name: 'Under a Moongate', file: 'born-moongate', hook: true, weight: 14, stature: 2,
    note: 'Both moons open. Everyone present agrees it means something and nobody agrees what.' },
  { id: 'escheat', name: 'In Escheat', file: 'born-escheat', hook: true, weight: 16, stature: 2,
    note: 'On land with no heir, which made you the Guild’s problem from the first hour.' },
  { id: 'snarl', name: 'In the Snarl', file: 'born-snarl', hook: true, weight: 18, stature: 1,
    note: 'Verdant, and it did not want to let you out.' },
  { id: 'nowhere', name: 'Nowhere In Particular', file: 'born-nowhere', hook: false, weight: 34, stature: 1,
    note: 'A town. A year. Nothing followed you out of it. The Registrar prefers these.' },
  { id: 'capital', name: 'In The Capital’s Quarter', file: 'born-capital', hook: false, weight: 7, stature: 2,
    note: 'Raised in the better quarter, where the gates are staffed and the gutters are not. The Ostlers can hear the address in your vowels.' },
  { id: 'seat', name: 'In The Halls Of A Seat', file: 'born-seat', hook: true, weight: 5, stature: 3,
    note: 'Sat at a great house’s table before you could reach it. You know which knife, and which lord, which is a rare and watchful sort of knowing.' },
];

// ---------------------------------------------------------------------------
// FORM B — provenance. `claim` drives the Reckoning; 0 means nobody comes.
// ---------------------------------------------------------------------------

export const PROVENANCES = [
  { id: 'godstable', name: 'Out Of A God’s Stable', file: 'prov-godstable', claim: 5,
    note: 'You took it from a stall you should not have opened, and you still '
        + 'do not know whose it was. Somebody does.' },
  { id: 'eightgait', name: 'The Eight-Gaited', file: 'prov-eightgait', claim: 4,
    note: 'It moves in more gaits than a beast has legs for. Three scholars '
        + 'have asked to count them and two have been paid to stop.' },
  { id: 'wavehorse', name: 'The Wave-Horse', file: 'prov-wavehorse', claim: 4,
    note: 'Came out of water and has never once drunk from a trough. It will '
        + 'go back if it is let.' },
  { id: 'outran-sun', name: 'It Outran The Sun', file: 'prov-outran-sun', claim: 3,
    note: 'Once, and briefly, and there were witnesses. The record is sealed '
        + 'and the seal is the problem.' },
  { id: 'bequest', name: 'A Dying Bequest', file: 'prov-bequest', claim: 3,
    note: 'Given to you by a knight with an hour left and no witnesses that '
        + 'a court would accept.' },
  { id: 'atlaw', name: 'Won At Law', file: 'prov-atlaw', claim: 2,
    note: 'You have the judgment in writing. The losing party has a longer memory.' },
  { id: 'tyrant-mares', name: 'Bred From The Tyrant’s Mares', file: 'prov-tyrant-mares', claim: 4,
    note: 'The line is documented, which is the trouble. Somebody kept the stud book.' },
  { id: 'itchose', name: 'It Chose You', file: 'prov-itchose', claim: 2,
    note: 'It walked out of the line and stood at your shoulder. The Guild has '
        + 'no form for this and resents being asked.' },
  { id: 'salvage', name: 'Battlefield Salvage', file: 'prov-salvage', claim: 3,
    note: 'Loose on a field with its rider elsewhere. Salvage is a legal term '
        + 'and you are not the only one who knows it.' },
  { id: 'badstar', name: 'Foaled Under A Bad Star', file: 'prov-badstar', claim: 2,
    note: 'The almanac for that night was withdrawn from circulation.' },
  { id: 'debt', name: 'Payment For A Debt Not Yours', file: 'prov-debt', claim: 3,
    note: 'Someone else’s debt, settled with a beast. The someone else is alive.' },
  { id: 'olderthanpapers', name: 'Older Than Its Papers', file: 'prov-olderthanpapers', claim: 4,
    note: 'The papers say nine years. Its teeth say otherwise and its scars '
        + 'say considerably otherwise.' },
  { id: 'soldtwice', name: 'Sold Twice', file: 'prov-soldtwice', claim: 5,
    note: 'By the same man, in the same month, to you and to somebody else. '
        + 'He has left the plane.' },
  { id: 'nightmare', name: 'The One That Follows', file: 'prov-nightmare', claim: 3,
    note: 'You did not acquire it. It began appearing where you slept and '
        + 'eventually you saddled it rather than keep waking.' },
  { id: 'stranded', name: 'Ferried And Cannot Go Home', file: 'prov-strandled', claim: 2,
    note: 'Brought through a gate that has since closed. It watches the sky '
        + 'in the direction the gate was.' },
  { id: 'seconded', name: 'Guild Property, Seconded', file: 'prov-seconded', claim: 4,
    note: 'It is not yours. It is issued to you, pending review, and the '
        + 'review has been pending for some time.' },
  { id: 'changeling', name: 'Not The Beast You Bought', file: 'prov-changeling', claim: 3,
    note: 'The one you paid for was smaller, calmer, and a different colour. '
        + 'You have said nothing.' },
  { id: 'warprize', name: 'A War Prize, Twice Taken', file: 'prov-warprize', claim: 4,
    note: 'Taken from a lord who took it from a lord. Both houses still blazon it.' },
  { id: 'papers-lost', name: 'The Bureau Lost The Papers', file: 'prov-papers-lost', claim: 2,
    note: 'Provenance impeccable and entirely unproveable. The Bureau will '
        + 'not admit the loss and cannot confirm the beast.' },
  { id: 'nostrings', name: 'No Strings Attached', file: 'prov-nostrings', claim: 0,
    note: 'You bought a horse. The papers are clean, the seller is alive and '
        + 'pleasant, and nobody is coming. Ride it.' },
];

// ---------------------------------------------------------------------------
// The roll. Deterministic from the run seed, so a journey always had the
// past it had.
// ---------------------------------------------------------------------------

function hash32(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * A weighted pick off a table. LARGER `weight` is COMMONER. Pure and
 * deterministic — same h, same entry, forever — so a journey keeps the past
 * it had.
 */
export function pickWeighted(list, h, shift) {
  const n = h >>> shift;
  let total = 0;
  for (const it of list) total += (it && it.weight) || 1;
  let at = n % total;
  for (const it of list) {
    const w = (it && it.weight) || 1;
    if (at < w) return it;
    at -= w;
  }
  return list[list.length - 1];
}

export function rollOrigin(runSeed, mountId) {
  const h = hash32(`origin:${runSeed}:${mountId || ''}`);
  const kind = KINDS[(h >>> 2) % KINDS.length];
  const degree = pickWeighted(DEGREES, h, 9);
  const whelping = pickWeighted(WHELPINGS, h, 17);
  const prov = pickWeighted(PROVENANCES, h, 23);
  return { kind, degree, whelping, provenance: prov, seedHash: h };
}

/** One line for the file screen / HUD. */
export function originLine(o) {
  if (!o) return '';
  return `${o.kind.name} · ${o.degree.name} · whelped ${o.whelping.name}`;
}

/**
 * HOW HIGH-BORN, 0–15. Degree dominates; the whelping is a small bump. This
 * is the single number the world reads when it decides how to take you.
 */
export function originStature(o) {
  if (!o) return 0;
  const d = o.degree && o.degree.stature;
  const w = o.whelping && o.whelping.stature;
  return Math.max(0, Math.min(15, (d | 0) + (w | 0)));
}

/**
 * What high birth is WORTH at the threshold — a modest, felt, not-dominating
 * head start. Low origins get nothing; the heir gets a real one.
 * `coin` is mundane silver, `essence` is the Guild's metal.
 */
export function birthWealth(o) {
  const s = originStature(o);
  if (s >= 11) return { coin: 40, essence: 8 };   // the heir: a purse already
  if (s >= 8)  return { coin: 22, essence: 4 };   // a cadet: the family allowance
  if (s >= 5)  return { coin: 10, essence: 2 };   // knightly / attainted: some metal
  return { coin: 0, essence: 0 };
}

/**
 * How high birth reads on the political scale (what the Great Game and the
 * arrears ledger count as standing). Small enough not to decide a run.
 */
export function standingSeed(o) {
  const s = originStature(o);
  if (s >= 12) return 40;
  if (s >= 9)  return 25;
  if (s >= 6)  return 12;
  if (s >= 3)  return 0;
  return 0;
}

/**
 * One sentence for beginThread: how the world takes you on arrival, by how
 * high you were born. This is the "affect interactions" — a hall reads a
 * name before it reads a face.
 */
export function receptionLine(o) {
  const s = originStature(o);
  if (s >= 12) return 'The Ostlers send word ahead. There is a note of your name on more than one seat, and not all of them are for you.';
  if (s >= 9)  return 'More than one hall knows your family before it knows you. The welcome is careful, which is its own kind of honour.';
  if (s >= 6)  return 'Your name carries a little weight here. A clerk who does not know you still files you politely.';
  if (s >= 3)  return 'You are taken for a rider. Nobody looks twice, which is exactly how you like it.';
  return 'You arrive the way you were whelped: unremarked. The Guild prefers it that way.';
}

// ---------------------------------------------------------------------------
// SELF-CHECK — the higher origins are real, the ordinary ones dominate, the
// roll is pure, and high birth weighs on standing and reception.
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];

  // EVERY DEGREE AND WHELPING HAS A WEIGHT AND A STATURE.
  for (const d of DEGREES) {
    if (!(d.weight > 0)) problems.push(`degree ${d.id} has no weight`);
    if (typeof d.stature !== 'number') problems.push(`degree ${d.id} has no stature`);
  }
  for (const w of WHELPINGS) {
    if (!(w.weight > 0)) problems.push(`whelping ${w.id} has no weight`);
    if (typeof w.stature !== 'number') problems.push(`whelping ${w.id} has no stature`);
  }

  // THE HIGHER ORIGINS EXIST IN THE TABLE.
  for (const id of ['patrician', 'knightly', 'younger-noble', 'heir']) {
    if (!DEGREES.some((d) => d.id === id)) problems.push(`missing higher degree ${id}`);
  }
  for (const id of ['capital', 'seat']) {
    if (!WHELPINGS.some((w) => w.id === id)) problems.push(`missing higher whelping ${id}`);
  }

  // WEIGHTING IS PURE AND DETERMINISTIC.
  for (let s = 0; s < 40; s++) {
    const a = rollOrigin(s, 'm1');
    const b = rollOrigin(s, 'm1');
    if (a.degree.id !== b.degree.id || a.whelping.id !== b.whelping.id) {
      problems.push(`rollOrigin is not pure at seed ${s}`);
      break;
    }
  }

  // ORDINARY OUTWEIGHS RARE: over the whole table, the low degrees must
  // dominate the higher ones — that is the player's complaint, now fixed the
  // right way (rare-but-real, not absent).
  let common = 0, high = 0;
  for (let s = 0; s < 4000; s++) {
    const id = rollOrigin(s * 7919, 'q').degree.id;
    if (/heir|younger-noble|knightly|patrician/.test(id)) high++;
    else common++;
  }
  if (!(common > high)) problems.push('the higher origins are not rarer than the ordinary ones');
  if (high < 1) problems.push('the higher origins never roll at all');

  // HIGH BIRTH MEANS MORE STANDING AND A PURSE; LOW BIRTH MEANS NEITHER.
  const heir = { degree: { stature: 12 }, whelping: { stature: 3 } };
  const pawn = { degree: { stature: 1 }, whelping: { stature: 1 } };
  if (!(originStature(heir) > originStature(pawn))) problems.push('stature ladder is flat');
  if (!(birthWealth(heir).coin > 0)) problems.push('the heir got no purse');
  if (birthWealth(pawn).coin !== 0 || birthWealth(pawn).essence !== 0) {
    problems.push('a low birth arrived with a purse');
  }
  if (!(standingSeed(heir) > standingSeed(pawn))) problems.push('high birth did not seed standing');
  if (standingSeed(pawn) !== 0) problems.push('low birth seeded standing');
  if (!/seat/.test(receptionLine(heir))) problems.push('a high reception was not given');
  if (!/unremarked/.test(receptionLine(pawn))) problems.push('a low reception was not given');
  if (!/Mercer/.test('') && !DEGREES.some((d) => d.weight < 10)) problems.push('no rarity gradient in the degrees');

  return problems;
}
