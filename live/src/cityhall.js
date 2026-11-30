// ============================================================================
// THE CITY HALL — specialists, great people and governors. v8.74.
//
// Douglas, 2026-10-13: *"we have not yet allowed civ 4 things but from
// 4/5/6/7 roll into artisans and administrators and governors whether-or-not-
// theyre a Great Person in the sense of civ 4 onward."*
//
// What each Civilization brought, and what it is here:
//
//   Civ IV   SPECIALISTS — a citizen taken off the land to work as a priest,
//            artist, merchant… — and GREAT PERSON POINTS they earn, which
//            become a Great Person at a threshold that rises each time.
//   Civ V    specialists in buildings; Great Works.
//   Civ VI   GOVERNORS — a named person assigned to a city, ESTABLISHING
//            over turns before the bonus takes.
//   Civ VII  specialists in the urban districts; a town versus a city.
//
// Here a client town may set souls aside as
//   ARTISANS        — they work the town's craft: with an artificer every two
//                     artisans add a piece a season to the workshop; without
//                     one each makes ¤2 of small goods. CRAFT points.
//   ADMINISTRATORS  — each raises the share of its works and its craft the
//                     town SENDS by five points (to +20) and keeps a roll of
//                     parchment. ADMIN points.
// v8.75 — SLANTED SPECIALISTS: a town whose ground leans to a profession
// (townground.slantOf) may also set souls aside AS that profession:
//   BARDS  (a bardic town) — their songs, written down: parchment. SONG points.
//   MAGI   (a mage town of its own arcanum) — essence for the rider. LORE.
// A GREAT BARD doubles the parchment of the town's bards; a GREAT MAGUS
// doubles its magi's essence. One cap for every specialist: half the souls.
// Specialists do not work the land (townworks `working`), and no more than
// half a town's souls can be spared. Each specialist earns a point a season;
// at GREAT_AT (then ×1.5 each time) the town gives you a GREAT PERSON:
//   a GREAT ARTISAN   — the workshop rises a grade (or master artificers set
//                       up where there were none);
//   a GREAT ADMINISTRATOR — the town sends ten points more, for good.
// A GOVERNOR is one of your own people — an officer, or a follower of
// serjeant's rung or better — posted to the town (`governs`). After two
// seasons ESTABLISHING they add ten points to the share and two ADMIN points a
// season. A governor is a person: recalled, they ride with you again.
//
// Pure. country.townYield prices the town with `hallOf(c)`; game.js books the
// season's points (`hallSeason`) and the great persons it returns.
// ============================================================================

export const SPECIALIST_IDS = ['artisan', 'administrator'];
export const SPECIALIST_WORD = { artisan: 'artisans', administrator: 'administrators', bard: 'bards', magus: 'magi' };
/** v8.75 — the specialist a town's profession slant allows, or null. */
export const SLANT_SPECIALIST = { bard: 'bard', verdure: 'magus', ember: 'magus', rime: 'magus', umbra: 'magus', aether: 'magus' };
export function slantSpecialistOf(c) {
  const id = c && c.slant && c.slant.id;
  return (id && SLANT_SPECIALIST[id]) || null;
}
export const ADMIN_STEP = 0.05;          // a share point per administrator, ×5
export const ADMIN_CAP = 0.20;
export const GREAT_ADMIN_SHARE = 0.10;
export const GOVERNOR_SHARE = 0.10;
export const GOVERNOR_SEASONS = 2;       // seasons to establish
export const SHARE_CAP = 0.85;           // a town keeps something whoever governs it
export const GREAT_AT = 24;
export const KIND_OF = { artisan: 'craft', administrator: 'admin', bard: 'song', magus: 'lore' };

/**
 * v9.00 -- WHAT A TOWN'S PROFESSION HALL DOES WHEN YOU USE IT (H on the
 * city screen), once a season per town. The descriptor is pure; game.js
 * pays the coin and applies the kind: heal (the rider mended), essence
 * (a magus lesson), xp (drills under the yard's master), grade (the
 * workshop raised one grade). v10.79 — the fee is not a great person.
 */
export function hallActionOf(c) {
  const id = c && c.slant && c.slant.id;
  if (!id) return null;
  if (id === 'bard') return { id: 'songs', label: 'hear the songs', cost: 6, kind: 'heal', amount: 5 };
  if (id === 'chirurgy') return { id: 'care', label: "the chirurgeons' care", cost: 10, kind: 'heal', amount: 12 };
  if (id === 'cavalier') return { id: 'drills', label: 'drills at the yard', cost: 8, kind: 'xp', amount: 8 };
  if (id === 'smith') return { id: 'grade', label: 'raise the workshop a grade', cost: 20, kind: 'grade', amount: 1 };
  return { id: 'lesson', label: 'a lesson of the tower', cost: 8, kind: 'essence', amount: 4 };   // the five mage slants
}

/** The most souls a town can spare from the land. */
export function maxSpecialists(population) {
  return Math.floor(Math.max(0, population | 0) / 2);
}

/** The specialists a row asks for, clamped to what its souls allow. */
export function specialistsOf(c) {
  const want = (c && c.specialists) || {};
  const cap = maxSpecialists(c && c.population);
  const out = { artisan: 0, administrator: 0, bard: 0, magus: 0 };
  const slantId = slantSpecialistOf(c);
  let left = cap;
  for (const id of SPECIALIST_IDS.concat(slantId ? [slantId] : [])) {
    const n = Math.max(0, Math.min(left, want[id] | 0));
    out[id] = n;
    left -= n;
  }
  return out;
}

/** Is the governor established? */
export function governorEstablished(c, season) {
  const g = c && c.governor;
  if (!g) return false;
  return ((season | 0) - (g.since | 0)) >= GOVERNOR_SEASONS;
}

/**
 * WHAT THE HALL DOES TO A TOWN'S PRICE. Returns
 * { working, specialists, shareBonus, share (of the base 0.5), artisanPieces,
 *   artisanCoin, parchment, governor: { name, established, seasonsLeft } }.
 * `baseShare` is country.WORKS_SHARE; `hasArtificer` whether its workshop exists.
 */
export function hallOf(c, baseShare = 0.5, hasArtificer = false, season = null) {
  const pop = Math.max(1, (c && c.population | 0) || 1);
  const sp = specialistsOf(c);
  const nSpec = sp.artisan + sp.administrator + sp.bard + sp.magus;
  const greats = (c && c.greats) || [];
  const song = greats.some((g) => g.kind === 'song');
  const lore = greats.some((g) => g.kind === 'lore');
  const est = season == null ? !!(c && c.governor && c.governor.established) : governorEstablished(c, season);
  const admin = Math.min(ADMIN_CAP, sp.administrator * ADMIN_STEP);
  const great = ((c && c.greatShare) || 0);
  const gov = c && c.governor && est ? GOVERNOR_SHARE : 0;
  const share = Math.min(SHARE_CAP, baseShare + admin + great + gov);
  return {
    working: Math.max(0, pop - nSpec),
    specialists: sp,
    share,
    shareBonus: share - baseShare,
    artisanPieces: hasArtificer ? Math.floor(sp.artisan / 2) : 0,
    artisanCoin: hasArtificer ? 0 : sp.artisan * 2,
    parchment: sp.administrator + sp.bard * (song ? 2 : 1),
    essence: sp.magus * (lore ? 2 : 1),
    governor: c && c.governor ? {
      name: c.governor.name, established: est,
      seasonsLeft: est ? 0 : Math.max(0, GOVERNOR_SEASONS - ((season | 0) - (c.governor.since | 0))),
    } : null,
  };
}

/** The points needed for the town's NEXT great person of a kind. */
export function greatThreshold(c, kind) {
  const n = ((c && c.greats) || []).filter((g) => g.kind === kind).length;
  return Math.round(GREAT_AT * Math.pow(1.5, n));
}

/**
 * ONE SEASON OF THE HALL. Mutates `c.gpp` (craft / admin points) and returns
 * the great persons born: [{ kind: 'craft' | 'admin' }]. The caller applies
 * them (`applyGreat`) — a Great Artisan needs the town's ground to found a
 * workshop, which the game has.
 */
export function hallSeason(c, season) {
  if (!c) return [];
  const sp = specialistsOf(c);
  if (!c.gpp) c.gpp = { craft: 0, admin: 0 };
  c.gpp.craft = (c.gpp.craft | 0) + sp.artisan;
  c.gpp.admin = (c.gpp.admin | 0) + sp.administrator + (governorEstablished(c, season) ? 2 : 0);
  c.gpp.song = (c.gpp.song | 0) + sp.bard;
  c.gpp.lore = (c.gpp.lore | 0) + sp.magus;
  if (c.governor && governorEstablished(c, season)) c.governor.established = true;
  const born = [];
  for (const kind of ['craft', 'admin', 'song', 'lore']) {
    const need = greatThreshold(c, kind);
    if ((c.gpp[kind] | 0) >= need) {
      c.gpp[kind] -= need;
      born.push({ kind });
    }
  }
  return born;
}

/**
 * A GREAT PERSON TAKES UP THEIR WORK. `spec` is the town's artificer (or null);
 * `foundWorkshop()` returns a fresh artificer for the town's ground when it had
 * none. Mutates `c`; returns the line to say.
 */
export function applyGreat(c, born, foundWorkshop, GRADES) {
  if (!c.greats) c.greats = [];
  if (born.kind === 'song') {
    c.greats.push({ kind: 'song' });
    return `A GREAT BARD rises in ${c.name}: every bard's songs are written twice over, and the parchment doubles.`;
  }
  if (born.kind === 'lore') {
    c.greats.push({ kind: 'lore' });
    return `A GREAT MAGUS rises in ${c.name}: the town's magi draw twice the essence from its ground.`;
  }
  if (born.kind === 'admin') {
    c.greatShare = Math.round(((c.greatShare || 0) + GREAT_ADMIN_SHARE) * 100) / 100;
    c.greats.push({ kind: 'admin' });
    return `A GREAT ADMINISTRATOR rises in ${c.name}: the town sends ${Math.round(GREAT_ADMIN_SHARE * 100)} points more of what it makes, for good.`;
  }
  let spec = c.artificer;
  if (!spec) {
    spec = foundWorkshop ? foundWorkshop() : null;
    if (!spec) { c.greats.push({ kind: 'craft' }); return `A GREAT ARTISAN rises in ${c.name}, and finds no craft the ground will feed.`; }
    const masters = GRADES.find((g) => g.id === 'masters');
    Object.assign(spec, { grade: 'masters', tier: masters.tier, price: masters.price, line: `${masters.name} — ${spec.craft}, known for ${spec.base.name}` });
    c.artificer = spec;
    c.greats.push({ kind: 'craft' });
    return `A GREAT ARTISAN founds master ${spec.craft} in ${c.name}, known for ${spec.base.name}.`;
  }
  const i = GRADES.findIndex((g) => g.id === spec.grade);
  const next = GRADES[Math.min(GRADES.length - 1, Math.max(1, i + 1))];
  Object.assign(spec, { grade: next.id, tier: next.tier, price: next.price, line: `${next.name} — ${spec.craft}, known for ${spec.base.name}` });
  c.greats.push({ kind: 'craft' });
  return `A GREAT ARTISAN raises ${c.name}'s ${spec.craft} to ${next.name}.`;
}

/** Who may govern: an officer, or a follower of serjeant's rung (3) or better, alive and not posted. */
export function canGovern(f) {
  // an officer as squads.isOfficer knows one (promoted, or an `_p` id), or a follower of serjeant's rung
  const officer = !!(f && (f.promoted || /_p$/.test(f.id || '') || f.officer));
  return !!(f && f.alive !== false && !f.detachedTo && !f.governs && (officer || (f.rung | 0) >= 3));
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------
export function selfCheck() {
  const problems = [];
  // half the souls at most
  const c = { name: 'Testwick', population: 10, specialists: { artisan: 9, administrator: 9 } };
  const sp = specialistsOf(c);
  if (sp.artisan + sp.administrator !== 5) problems.push(`a town of 10 spared ${sp.artisan + sp.administrator} specialists`);
  // administrators raise the share, capped; the governor waits to establish
  const h = hallOf({ population: 20, specialists: { administrator: 10 } }, 0.5, false, 0);
  if (Math.abs(h.share - 0.7) > 1e-9) problems.push(`ten administrators give a share of ${h.share}`);
  const g0 = hallOf({ population: 10, governor: { name: 'Odo', since: 5 } }, 0.5, false, 6);
  const g1 = hallOf({ population: 10, governor: { name: 'Odo', since: 5 } }, 0.5, false, 7);
  if (g0.share !== 0.5 || g0.governor.seasonsLeft !== 1 || Math.abs(g1.share - 0.6) > 1e-9) problems.push(`the governor: ${g0.share}/${g0.governor.seasonsLeft} then ${g1.share}`);
  const capped = hallOf({ population: 40, specialists: { administrator: 20 }, greatShare: 0.3, governor: { name: 'x', since: 0 } }, 0.5, false, 9);
  if (capped.share > SHARE_CAP) problems.push('the share ran past its cap');
  // artisans feed the workshop, or make small goods without one
  if (hallOf({ population: 10, specialists: { artisan: 4 } }, 0.5, true).artisanPieces !== 2) problems.push('four artisans did not add two pieces');
  if (hallOf({ population: 10, specialists: { artisan: 4 } }, 0.5, false).artisanCoin !== 8) problems.push('four artisans without a workshop did not make ¤8');
  // great persons: points accrue, a person is born at the threshold, the next one costs more
  const t = { name: 'Greatwick', population: 12, specialists: { artisan: 6 } };
  let born = [];
  for (let s = 0; s < 4; s++) born = born.concat(hallSeason(t, s));
  if (born.length !== 1 || born[0].kind !== 'craft' || t.gpp.craft !== 0) problems.push(`four seasons of six artisans: ${JSON.stringify(born)} gpp ${JSON.stringify(t.gpp)}`);
  t.greats = [{ kind: 'craft' }];
  if (greatThreshold(t, 'craft') !== 36) problems.push('the second great artisan does not cost more');
  const GR = [{ id: 'none', tier: 0, price: 1, name: 'none' }, { id: 'workshop', tier: 1, price: 0.5, name: 'a workshop' }, { id: 'journeymen', tier: 2, price: 0.25, name: 'journeymen' }, { id: 'masters', tier: 3, price: 0, name: 'master artificers' }, { id: 'legend', tier: 4, price: 0, name: 'a legend' }];
  const town = { name: 'X', artificer: { grade: 'workshop', tier: 1, price: 0.5, craft: 'saddlers', base: { name: 'a saddle' } } };
  applyGreat(town, { kind: 'craft' }, null, GR);
  if (town.artificer.grade !== 'journeymen') problems.push('a great artisan did not raise the workshop');
  const bare = { name: 'Y' };
  applyGreat(bare, { kind: 'craft' }, () => ({ craft: 'farriers', base: { name: 'shoes' } }), GR);
  if (!bare.artificer || bare.artificer.grade !== 'masters') problems.push('a great artisan did not found masters');
  applyGreat(bare, { kind: 'admin' }, null, GR);
  if (bare.greatShare !== 0.1) problems.push('a great administrator did not raise the share');
  // who may govern
  if (canGovern({ rung: 2 }) || !canGovern({ rung: 3 }) || !canGovern({ promoted: true, rung: 0 }) || !canGovern({ id: 'x_p', rung: 0 }) || canGovern({ rung: 5, governs: 'k' })) problems.push('canGovern');
  // v8.75 — slanted specialists: only where the slant allows, same cap, priced
  const bt = { name: 'Songwick', population: 12, slant: { id: 'bard' }, specialists: { bard: 4, magus: 3 } };
  const bsp = specialistsOf(bt);
  if (bsp.bard !== 4 || bsp.magus !== 0) problems.push(`a bardic town's specialists: ${JSON.stringify(bsp)}`);
  const bh = hallOf(bt, 0.5, false, 0);
  if (bh.working !== 8 || bh.parchment !== 4 || bh.essence !== 0) problems.push(`bards priced: working ${bh.working}, parchment ${bh.parchment}, essence ${bh.essence}`);
  const mt = { name: 'Hexwick', population: 12, slant: { id: 'rime' }, specialists: { magus: 3 } };
  if (hallOf(mt, 0.5, false, 0).essence !== 3) problems.push('magi did not send essence');
  const plain = { name: 'Plainwick', population: 12, specialists: { bard: 4 } };
  if (specialistsOf(plain).bard !== 0) problems.push('an unslanted town kept bards');
  // v9.00 -- every slant has a hall door, and a plain town has none
  if (!hallActionOf({ slant: { id: 'bard' } }) || hallActionOf({ slant: { id: 'rime' } }).kind !== 'essence' || hallActionOf({}) !== null) problems.push('hallActionOf');
  const gt = { name: 'Greatsong', population: 24, slant: { id: 'bard' }, specialists: { bard: 12 }, gpp: { craft: 0, admin: 0 } };
  let gborn = [];
  for (let s = 0; s < 2; s++) gborn = gborn.concat(hallSeason(gt, s));
  if (!gborn.some((g) => g.kind === 'song')) problems.push('no great bard was born');
  applyGreat(gt, { kind: 'song' }, null, GR);
  if (hallOf(gt, 0.5, false, 0).parchment !== 24) problems.push('a great bard did not double the parchment');
  return problems;
}
