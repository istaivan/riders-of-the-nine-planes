// ============================================================================
// WARDEN POSTS — V1248_WARDEN_POSTS (Riders 12.48, Gemini 4 Neon).
// Closes ROADMAP V1219_SOON_WARDEN_POSTS on Douglas's four explicit answers
// (2026-11-14, at the 12.22 seal):
//   1. Riding a warden down STAYS a free pass.
//   2. Wardens REPOST after some seasons while the house's writ runs, unless
//      you hold the nearest town.
//   3. The toll and the garrison SCALE with the posting house's power.
//   4. A real mini-siege only PAST A DEPTH (SIEGE_DEPTH = 2) — shallow
//      Marches keep the quick set-to charge check.
//
// Pure & deterministic. One function reads the posting house / nest / outlaws
// for hover, look, toll payment, quick set-to, and the 180s mini-fort siege.
// Master knob: setWardenPosts(false) restores exact 12.47 behavior.
// ============================================================================
import { nearbyTowns } from './regard.js';
import * as NC from './nestclaim.js';
import * as RENOWN from './renown.js';
import * as CNG from './cognomen.js';

export const MARK = 'V1248_WARDEN_POSTS';
export const SIEGE_DEPTH = 2;          // depth < 2 (first shallow March) keeps the quick set-to; depth >= 2 storms a real mini-fort
export const POST_LIMIT = 180;         // short mini-siege clock (3 minutes vs 600s for full sieges)
export const REPOST_SEASONS = 3;       // seasons before a cleared post reposts while the posting house's writ still runs
export const TOLL_INCOME_LOSS = 2;     // per-season board toll power lost when a house's post is broken
export const WRIT_FAVOUR_LOSS = 2;     // favour lost with the posting house for breaking its writ
export const POST_KINDS = ['palisade', 'blockhouse', 'ringfort', 'redoubt', 'bastle'];

let _on = true;
export function setWardenPosts(on) { _on = !!on; }
export function wardenPostsOn() { return _on; }

function hashStr(s) {
  let h = 2166136261 >>> 0;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

function cheb(ax, ay, bx, by) {
  return Math.max(Math.abs((ax | 0) - (bx | 0)), Math.abs((ay | 0) - (by | 0)));
}

function findLordForFaction(lords, faction) {
  if (!Array.isArray(lords) || !faction) return null;
  const fid = faction.id != null ? String(faction.id) : null;
  const fname = faction.name ? String(faction.name).toLowerCase() : null;
  for (const l of lords) {
    if (!l || l.isPlayer || l.ruined) continue;
    if (fid && ((l.faction && String(l.faction.id) === fid) || String(l.id) === fid)) return l;
    if (fname && l.name && String(l.name).toLowerCase() === fname) return l;
    if (fname && l.faction && l.faction.name && String(l.faction.name).toLowerCase() === fname) return l;
  }
  return null;
}

function nearestLiveNest(march, x, y, radius = 6) {
  let best = null, bd = Infinity;
  for (const n of NC.liveNests(march)) {
    const d = cheb(x, y, n.x, n.y);
    if (d <= radius && d < bd) { bd = d; best = n; }
  }
  return best ? { nest: best, dist: bd } : null;
}

/** Deterministic stage-1 toll-post fort kind id from fortcraft.js. */
export function fortKindFor(march, guardian) {
  const depth = (march && march.depth) | 0;
  const gx = (guardian && guardian.x) | 0;
  const gy = (guardian && guardian.y) | 0;
  return POST_KINDS[hashStr(`warden-post:${depth}:${gx},${gy}`) % POST_KINDS.length];
}

/** Scale factor from a posting house's real board power (monotonic; ~1.0 at power 10, ~1.5 at 30, ~2.0 at 80). */
export function powerScale(power) {
  const p = Math.max(1, Number(power) || 1);
  return 0.72 + Math.min(1.65, Math.sqrt(p) / 7);
}

/**
 * Who posts this red warden, what its scaled toll and garrison are, and whether F opens a mini-siege.
 * One function read by hover/look, toll payment, quick set-to, and the mini-fort siege.
 */
export function postOf(march, guardian, lords = null) {
  const g = guardian || {};
  const depth = Math.max(1, (march && march.depth) | 0);
  const baseToll = Math.max(1, g.toll | 0);
  const gx = g.x | 0, gy = g.y | 0;
  const towns = nearbyTowns(march, gx, gy, 9);
  const town = towns[0] || null;
  const townDist = town ? cheb(gx, gy, town.x, town.y) : Infinity;
  const townLabel = town ? (town.name || (town.faction && town.faction.name) || 'the nearest town') : null;
  const nearNest = nearestLiveNest(march, gx, gy, 6);
  const inRed = !!(march && march.realm && march.realm[gy] && NC.isRed(march.realm[gy][gx]));

  let holder = 'outlaws';
  let lord = null;
  let nestObj = null;
  let species = null;
  let power = Math.max(8, 6 + depth * 4);
  let holderName = 'the road-outlaws';

  if (nearNest && (inRed || nearNest.dist < townDist)) {
    holder = 'nest';
    nestObj = nearNest.nest;
    species = (nestObj.nest && nestObj.nest.species) || 'goblins';
    power = Math.max(10, (nestObj.nest && nestObj.nest.strength) | 0 || (12 + depth * 5));
    holderName = (nestObj.nest && nestObj.nest.name) || `${species} raiders`;
  } else if (town && town.faction && town.liege !== 'you') {
    const found = findLordForFaction(lords, town.faction);
    if (found) {
      holder = 'house';
      lord = found;
      power = Math.max(1, found.power | 0);
      holderName = found.name || town.faction.name || townLabel;
    } else if (!lords) {
      holder = 'house';
      power = Math.max(12, 10 + depth * 5);
      holderName = town.faction.name || townLabel;
    }
  }

  let toll = baseToll;
  if (_on) {
    if (holder === 'house' && lord) {
      toll = Math.max(baseToll, Math.round(baseToll * powerScale(lord.power)));
    } else if (holder === 'nest') {
      toll = Math.max(baseToll, Math.round(baseToll * (0.9 + Math.min(0.85, power / 90))));
    }
  }

  let garrisonMen;
  if (holder === 'house') {
    garrisonMen = Math.max(24, Math.min(260, Math.round((28 + depth * 12) * powerScale(power))));
  } else if (holder === 'nest') {
    garrisonMen = Math.max(28, Math.min(220, Math.round(30 + depth * 14 + power * 0.6)));
  } else {
    garrisonMen = Math.max(24, Math.min(160, 26 + depth * 12));
  }

  const isMiniSiege = _on && depth >= SIEGE_DEPTH;
  const fortKindId = fortKindFor(march, g);
  const title = holder === 'nest'
    ? `${species} toll-post`
    : (townLabel ? `toll-post of ${townLabel}` : 'outlaw toll-post');
  const garrisonDesc = holder === 'nest'
    ? `${garrisonMen} ${species} behind ${fortKindId} works`
    : holder === 'house'
      ? `${garrisonMen} men of ${holderName}`
      : `${garrisonMen} road-outlaws`;

  return {
    holder,
    lord,
    town,
    townLabel,
    nestObj,
    species,
    power,
    baseToll,
    toll,
    garrisonMen,
    depth,
    isMiniSiege,
    fortKindId,
    limit: POST_LIMIT,
    holderName,
    title,
    garrisonDesc,
  };
}

/**
 * Convert the rider's mount top momentum into an opening charge shock factor (1.00 .. 1.45)
 * for storming a toll-post mini-fort.
 */
export function openingShockOf(mount) {
  const mom = Math.max(0, (mount && mount.momMax) | 0);
  return 1 + Math.min(0.45, mom * 0.045);
}

/**
 * Build a synthetic lord record for open-road outlaw or nest-held toll-posts so
 * `openSiege` can raise their garrison on the real siege engine.
 */
export function syntheticLordFor(post, guardian) {
  if (post && post.lord) return post.lord;
  const gx = (guardian && guardian.x) | 0, gy = (guardian && guardian.y) | 0;
  const power = Math.max(6, Math.round((post && post.power) || 12));
  if (post && post.holder === 'nest') {
    return {
      id: `warden-nest:${post.species || 'beasts'}:${gx},${gy}`,
      name: post.holderName || `${post.species || 'beast'} toll-post`,
      power,
      holdings: new Set(['post']),
      captains: [],
    };
  }
  return {
    id: `warden-outlaws:${gx},${gy}`,
    name: 'the road-outlaws',
    power,
    holdings: new Set(['road']),
    captains: [],
  };
}

/**
 * Book a cleared toll-post ONCE (idempotent via guardian._booked):
 *  - Marks cleared & schedules seasonal repost (unless nearest town is later held by player)
 *  - Posting house loses road toll income & WRIT_FAVOUR_LOSS favour
 *  - Computes Renown deed ('post') & credits cognomen ('post' -> Portitorum Terror)
 */
export function bookFall(guardian, post, opts = {}) {
  if (!guardian || guardian._booked) return { booked: false };
  const P = post || postOf(opts.march, guardian, opts.lords || null);
  guardian._booked = true;
  guardian.used = true;
  guardian.gone = true;
  const season = (opts.season | 0) || 0;
  const stagger = (((guardian.x | 0) + (guardian.y | 0)) & 1);
  guardian.repostSeason = season + REPOST_SEASONS + stagger;
  guardian.postHolder = P.holder;
  guardian.postLordId = P.lord ? P.lord.id : null;

  let tollLoss = 0;
  let favourDelta = 0;
  if (_on && P.holder === 'house' && P.lord) {
    tollLoss = TOLL_INCOME_LOSS;
    favourDelta = -WRIT_FAVOUR_LOSS;
    if (opts.greatGame && typeof opts.greatGame.accrue === 'function') {
      opts.greatGame.accrue(P.lord, -TOLL_INCOME_LOSS);
    }
    P.lord.power = Math.max(1, (P.lord.power | 0) - 1);
    P.lord.favour = (P.lord.favour | 0) + favourDelta;
  }

  let deed = 0;
  try {
    const beastKind = P.holder === 'nest' && P.species ? CNG.kindOfSpecies(P.species) : null;
    deed = RENOWN.deedOf('post', beastKind ? { kind: beastKind, men: P.garrisonMen } : {});
  } catch (_) { deed = 0; }

  let cognomens = [];
  if (_on && opts.ascent) {
    try {
      cognomens = CNG.creditKills(opts.ascent, 'post', 1, opts.rng || Math.random, opts.where || P.townLabel || null);
    } catch (_) { cognomens = []; }
  }

  return {
    booked: true,
    holder: P.holder,
    lordName: P.lord ? P.lord.name : P.holderName,
    tollLoss,
    favourDelta,
    deed,
    cognomens,
    repostSeason: guardian.repostSeason,
  };
}

/**
 * Seasonal check across all Marches in `marches`: cleared wardens repost once
 * `season >= g.repostSeason` while the posting house's writ still runs,
 * UNLESS the player holds the nearest town (`town.liege === 'you'`).
 */
export function repostSeason(marches, season, lords = []) {
  if (!_on) return [];
  const s = season | 0;
  const seen = new Set();
  const events = [];
  for (const m of (marches || [])) {
    if (!m || seen.has(m) || !Array.isArray(m.objects)) continue;
    seen.add(m);
    for (const g of m.objects) {
      if (!g || g.kind !== 'guardian' || !g.gone || g.repostSeason == null) continue;
      if (s < (g.repostSeason | 0)) continue;
      const towns = nearbyTowns(m, g.x | 0, g.y | 0, 9);
      const town = towns[0] || null;
      // Douglas's ruling: if you hold the nearest town, the house's writ no longer runs here
      if (town && town.liege === 'you') {
        g.repostSeason = null;
        continue;
      }
      if (g.postHolder === 'house') {
        const alive = (town && town.faction && findLordForFaction(lords, town.faction))
          || (g.postLordId && (lords || []).find((l) => l && !l.isPlayer && !l.ruined && String(l.id) === String(g.postLordId)));
        if (!alive) { g.repostSeason = null; continue; }
        g.gone = false; g.used = false; g._booked = false; g.repostSeason = null;
        const where = town && town.name ? ` near ${town.name}` : '';
        events.push({ march: m, guardian: g, town, lord: alive, line: `${alive.name} has reposted its toll-warden on the road${where}.` });
      } else if (g.postHolder === 'nest') {
        const near = nearestLiveNest(m, g.x | 0, g.y | 0, 6);
        if (!near) { g.repostSeason = null; continue; }
        g.gone = false; g.used = false; g._booked = false; g.repostSeason = null;
        const sp = (near.nest.nest && near.nest.nest.species) || 'beasts';
        events.push({ march: m, guardian: g, town, nest: near.nest, line: `The ${sp} have re-manned their toll-post along the road.` });
      } else {
        g.gone = false; g.used = false; g._booked = false; g.repostSeason = null;
        events.push({ march: m, guardian: g, town, line: 'Outlaws have raised a new toll-bar on the open road.' });
      }
    }
  }
  return events;
}

export function selfCheck() {
  const p = [];
  const was = _on;
  setWardenPosts(true);
  try {
    const weakLord = { id: 'h1', name: 'House Small', faction: { id: 'h1', name: 'House Small' }, power: 10, favour: 2 };
    const bigLord = { id: 'h2', name: 'House Great', faction: { id: 'h2', name: 'House Great' }, power: 90, favour: 2 };
    const mShallow = { depth: 1, objects: [{ kind: 'city', name: 'Smallford', x: 5, y: 5, faction: weakLord.faction }, { kind: 'guardian', x: 6, y: 5, toll: 5, threshold: 3 }] };
    const mDeepWeak = { depth: 3, objects: [{ kind: 'city', name: 'Smallford', x: 5, y: 5, faction: weakLord.faction }, { kind: 'guardian', x: 6, y: 5, toll: 5, threshold: 3 }] };
    const mDeepBig = { depth: 3, objects: [{ kind: 'city', name: 'Greatford', x: 5, y: 5, faction: bigLord.faction }, { kind: 'guardian', x: 6, y: 5, toll: 5, threshold: 3 }] };
    const pSh = postOf(mShallow, mShallow.objects[1], [weakLord]);
    const pDw = postOf(mDeepWeak, mDeepWeak.objects[1], [weakLord]);
    const pDb = postOf(mDeepBig, mDeepBig.objects[1], [bigLord]);
    if (pSh.isMiniSiege) p.push('shallow March (depth 1) should keep quick set-to');
    if (!pDw.isMiniSiege || !pDb.isMiniSiege) p.push('deep March (depth 3) did not open mini-siege');
    if (!(pDb.toll > pDw.toll)) p.push(`toll did not scale with house power (${pDw.toll} vs ${pDb.toll})`);
    if (!(pDb.garrisonMen > pDw.garrisonMen)) p.push(`garrison did not scale with house power (${pDw.garrisonMen} vs ${pDb.garrisonMen})`);
    // Open road -> outlaws; nest-held -> nest beasts
    const mOpen = { depth: 3, objects: [{ kind: 'guardian', x: 20, y: 20, toll: 4, threshold: 3 }] };
    const pOpen = postOf(mOpen, mOpen.objects[0], [weakLord]);
    if (pOpen.holder !== 'outlaws') p.push(`open-road guardian was ${pOpen.holder}, not outlaws`);
    const mNest = { depth: 3, objects: [{ kind: 'nest', x: 10, y: 10, nest: { id: 'n1', species: 'ogres', strength: 40, name: 'Crag Den' } }, { kind: 'guardian', x: 12, y: 10, toll: 4, threshold: 3 }] };
    const pNest = postOf(mNest, mNest.objects[1], [weakLord]);
    if (pNest.holder !== 'nest' || pNest.species !== 'ogres') p.push(`nest-held guardian was ${pNest.holder}/${pNest.species}`);
    // Idempotent booking + seasonal repost + held-town suppression
    const gObj = mDeepBig.objects[1];
    const asc = {};
    let accrued = 0;
    const gg = { accrue(_l, v) { accrued += v; } };
    const b1 = bookFall(gObj, pDb, { season: 2, greatGame: gg, ascent: asc, rng: () => 0.1 });
    const b2 = bookFall(gObj, pDb, { season: 2, greatGame: gg, ascent: asc, rng: () => 0.1 });
    if (!b1.booked || b2.booked) p.push('bookFall was not idempotent');
    if (accrued !== -TOLL_INCOME_LOSS || bigLord.favour !== 0) p.push(`bookFall ledger wrong: accrued=${accrued} fav=${bigLord.favour}`);
    // Reposts when season reaches repostSeason and town is still rival's
    const early = repostSeason([mDeepBig], (gObj.repostSeason | 0) - 1, [bigLord]);
    if (early.length || !gObj.gone) p.push('reposted too early');
    const due = repostSeason([mDeepBig], gObj.repostSeason, [bigLord]);
    if (due.length !== 1 || gObj.gone) p.push('did not repost when house writ still ran');
    // Never reposts when player holds nearest town
    bookFall(gObj, pDb, { season: 10, greatGame: gg, ascent: asc, rng: () => 0.9 });
    mDeepBig.objects[0].liege = 'you';
    const held = repostSeason([mDeepBig], (gObj.repostSeason | 0) + 5, [bigLord]);
    if (held.length || !gObj.gone) p.push('reposted despite player holding the nearest town');
    // Knob OFF restores 12.47 behavior
    setWardenPosts(false);
    const pOff = postOf(mDeepBig, { kind: 'guardian', x: 6, y: 5, toll: 5, threshold: 3 }, [bigLord]);
    if (pOff.isMiniSiege || pOff.toll !== 5) p.push(`knob OFF drifted: siege=${pOff.isMiniSiege} toll=${pOff.toll}`);
  } finally {
    setWardenPosts(was);
  }
  return p;
}
