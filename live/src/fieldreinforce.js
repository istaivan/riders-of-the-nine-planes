// ============================================================================
// FIELDREINFORCE — V1249_FIELD_REINFORCE (Riders 12.49, Gemini 4 Neon).
//
// Douglas, 2026-11-19:
//   1. Rare interplanar portaling-in during live Total War battles — both
//      friendly captains/allies (DAWNBREACH) and hostile houses/forces
//      (DUSKBREACH) — drawn ONLY from real Great Game factions/holdings/regard,
//      never invented or made up.
//   2. Ordinary Total War edge-of-map reinforcements marching onto the field
//      from their true overland compass bearing for armies, towns, and forts
//      that are logically nearby on the March map.
//   3. A circular/oval animated interplanar portal rendered in 3D field space
//      with multi-layered vortex rings, spiral ribbons, plane-arcana corona,
//      ground threshold reflection, shockwaves, and directional sparks.
//   4. Refusing to return a house's owed gear increases enemy portaling-in by
//      those wronged parties, accompanied by humorous replevin dialogue naming
//      the actual refused gear piece.
//
// Master knob: setFieldReinforce(false) restores 12.48 parity (no mid-battle
// spawns). Pure module: game.js passes snapshots & commits aftermath cleanly.
// ============================================================================

import { PLANES, ARCANA } from './data.js';
import { WING, FORM } from './battle.js';
import * as UNITS from './unittypes.js';

export const MARK = 'V1249_FIELD_REINFORCE';

let ON = true;
export function setFieldReinforce(v) { ON = !!v; return ON; }
export function fieldReinforceOn() { return ON; }

// Tunable, transparent constants
export const EDGE_ARMY_RADIUS = 10;     // overland March tiles for nearby marching armies
export const EDGE_TOWN_RADIUS = 6;      // overland March tiles for nearby town/fort sorties
export const PORTAL_FRIEND_BASE = 0.12; // rare friendly interplanar Dawnbreach base odds
export const PORTAL_FOE_BASE = 0.11;    // rare enemy interplanar Duskbreach base odds
export const PORTAL_NEAR_BONUS = 0.04;  // per nearby portal/rift on map (up to 3)
export const GEAR_GRUDGE_BONUS = 0.16;  // extra Duskbreach odds per refused piece of gear (capped)
export const GEAR_GRUDGE_CAP = 0.45;    // max extra odds from gear refusals
export const PORTAL_OMEN_SECS = 2.6;    // shimmering formation before aperture pops open
export const PORTAL_OPEN_SECS = 4.4;    // full swirling vortex while troops march out
export const PORTAL_CLOSE_SECS = 1.4;   // collapse pinch-off
export const EDGE_DUST_SECS = 3.8;      // marching dust trail at map edge

const PLANE_BY_ID = new Map((PLANES || []).map((p) => [p.id, p]));

function hashU32(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

function makeRng(seed) {
  let s = ((seed | 0) ^ 0x4f1bbcdc) >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

function planeInfo(planeId) {
  const p = planeId ? PLANE_BY_ID.get(planeId) : null;
  const arcKey = (p && p.arcana) || 'aether';
  const arc = ARCANA[arcKey] || ARCANA.aether || { color: '#c39bff', name: 'Aether' };
  return {
    id: (p && p.id) || planeId || 'material',
    name: (p && p.name) || 'a distant plane',
    arcana: arcKey,
    color: (p && p.color) || arc.color || '#c39bff',
  };
}

function otherPlaneOf(holdings, currentPlaneId) {
  const list = Array.isArray(holdings) ? holdings
    : (holdings && typeof holdings[Symbol.iterator] === 'function' ? Array.from(holdings) : []);
  for (const h of list) {
    const pid = typeof h === 'string' ? h : (h && (h.planeId || h.id));
    if (pid && pid !== currentPlaneId && PLANE_BY_ID.has(pid)) return planeInfo(pid);
  }
  return null;
}

// ---------------------------------------------------------------------------
// HUMOROUS GEAR-GRUDGE DIALOGUE (wronged parties portaling in to collect!)
// ---------------------------------------------------------------------------

const GEAR_QUIPS_OWN = [
  (who, item) => `"IS THAT OUR ${item.toUpperCase()} YOU ARE WEARING?!" ${who} tears open a Duskbreach: "We tracked it across two planes by the polish alone!"`,
  (who, item) => `${who} bursts through a violet-black rift: "Take off ${item} before you bleed on it, thief — planar fuller's earth is ruinous!"`,
  (who, item) => `"Our quartermaster swore he spotted ${item} on this plane!" ${who} portals in waving a writ of replevin in one hand and a pike in the other.`,
  (who, item) => `${who} rips open a Duskbreach solely to collect: "We did not come for the war. We came for ${item}. Also, kill him."`,
  (who, item) => `"You walked out of our hall wearing ${item} without even signing the receipt!" ${who} pours out of the rift in full battle order.`,
  (who, item) => `${who} steps through a crackling Duskbreach: "My aunt left ${item} to the house in her will! Tell the enemy line to step aside — we have priority!"`,
];

const GEAR_QUIPS_CRASHING = [
  (who, item) => `"We weren't even invited to this battle — we tracked ${item} here!" ${who} crashes the field through a violet-black Duskbreach!`,
  (who, item) => `${who} tears open an unscheduled Duskbreach: "Pardon the interruption, everyone — that cavalier still owes us ${item}, and the interest just compounded!"`,
  (who, item) => `"Hold the flank, whoever you are — that's our ${item} on the rider!" ${who} portals in mid-clash with a bailiff and three hundred spears.`,
];

export function gearGrudgeLine(who, itemName, isMainFoe, seed) {
  const item = itemName && String(itemName).trim() ? String(itemName).trim() : 'our house arms';
  const pool = isMainFoe ? GEAR_QUIPS_OWN : GEAR_QUIPS_OWN.concat(GEAR_QUIPS_CRASHING);
  const idx = hashU32(`gearquip:${who}:${item}:${seed | 0}`) % pool.length;
  return pool[idx](who, item);
}

// ---------------------------------------------------------------------------
// COMPASS EDGE GEOMETRY (overland (dx, dy) -> Total War perimeter entry)
// ---------------------------------------------------------------------------

/** Map an overland offset (dx, dy) relative to the battle square to a cardinal map edge & world spawn point. */
export function edgeEntryFor(dx, dy, extentX = 24, extentZ = 30, slotIdx = 0) {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  const jitter = ((slotIdx % 3) - 1) * 4.5;
  let edge, sx, sz, heading, label;
  if (ax >= ay) {
    if (dx >= 0) {
      edge = 'east'; label = 'THE EAST';
      sx = extentX + 3.5; sz = clamp(jitter * 1.4, -extentZ * 0.45, extentZ * 0.45);
      heading = -Math.PI / 2;
    } else {
      edge = 'west'; label = 'THE WEST';
      sx = -(extentX + 3.5); sz = clamp(jitter * 1.4, -extentZ * 0.45, extentZ * 0.45);
      heading = Math.PI / 2;
    }
  } else if (dy < 0) {
    edge = 'north'; label = 'THE NORTH';
    sx = clamp(jitter * 1.8, -extentX * 0.55, extentX * 0.55); sz = extentZ + 3.5;
    heading = Math.PI;
  } else {
    edge = 'south'; label = 'THE SOUTH';
    sx = clamp(jitter * 1.8, -extentX * 0.55, extentX * 0.55); sz = -(extentZ + 3.5);
    heading = 0;
  }
  return { edge, label, x: Math.round(sx * 10) / 10, z: Math.round(sz * 10) / 10, heading };
}

/** Pick an upright portal placement point respecting siege walls & field extents. */
export function portalSpotFor(side, flank, siege, extentX = 24, extentZ = 30, roll = 0.5) {
  const sign = side === 'left' ? 1 : -1;
  const lat = (roll < 0.5 ? -1 : 1) * clamp(extentX * 0.52, 8, 16);
  if (siege) {
    const s = siege.s || 1;
    const isDef = side === siege.defender;
    const wz = typeof siege.wallZ === 'function' ? siege.wallZ(0) : 8;
    if (isDef) {
      // Friendly/enemy defenders portaling in appear inside the court behind the walls
      const pz = s * (wz + 6.5);
      const px = clamp((roll - 0.5) * Math.min(12, (siege.X || 18) * 0.7), -10, 10);
      return { x: Math.round(px * 10) / 10, z: Math.round(pz * 10) / 10, heading: s > 0 ? Math.PI : 0 };
    }
    // Attackers portaling into a siege open outside the curtain on the besieging flank
    const pz = s * (wz - 13.5);
    const px = lat;
    return { x: Math.round(px * 10) / 10, z: Math.round(pz * 10) / 10, heading: s > 0 ? 0 : Math.PI };
  }
  if (flank) {
    const pz = sign * (extentZ * 0.12);
    return { x: Math.round(lat * 10) / 10, z: Math.round(pz * 10) / 10, heading: lat > 0 ? -Math.PI * 0.45 : Math.PI * 0.45 };
  }
  const pz = -sign * clamp(extentZ * 0.56, 12, 18);
  const px = clamp((roll - 0.5) * 14, -10, 10);
  return { x: Math.round(px * 10) / 10, z: Math.round(pz * 10) / 10, heading: side === 'left' ? 0 : Math.PI };
}

// ---------------------------------------------------------------------------
// 100% REAL, NON-FABRICATED CANDIDATE COLLECTION
// ---------------------------------------------------------------------------

/**
 * Inspect the live Great Game, March overland map, and gear-refusal ledger to
 * gather genuine candidate reinforcement waves (never invented/made-up).
 *
 * ctx: {
 *   seed, planeId, playerSide ('left'|'right'), foeName, foeLordId,
 *   lords, ascent, march, marchKey, caravans, at: {x, y},
 *   portalsNear, activeRelief, gearRefusals, owedByLord (Map/obj lordId -> [itemName]),
 *   isSiege, isWardenPost, excludeCaravanId, wrightsHeld (fn(o)=>bool),
 *   outlawed, accuserIds (Set), forcePortal (optional test/tour override)
 * }
 */
export function planFieldReinforcements(ctx = {}) {
  if (!ON || !ctx) return [];
  const seed = (ctx.seed | 0) || 1;
  const rng = makeRng(seed ^ 0x249c1e5);
  const pSide = ctx.playerSide === 'right' ? 'right' : 'left';
  const fSide = pSide === 'left' ? 'right' : 'left';
  const currentPlane = ctx.planeId || 'material';
  const lords = Array.isArray(ctx.lords) ? ctx.lords.filter(Boolean) : [];
  const ascent = ctx.ascent || {};
  const outlawed = !!ctx.outlawed;
  const accuserIds = ctx.accuserIds instanceof Set ? ctx.accuserIds : new Set(ctx.accuserIds || []);
  const owedByLord = ctx.owedByLord || {};
  const swornSet = new Set((ascent.swornLords || []).map((s) => s && (s.id || s.name)).filter(Boolean));
  const byId = new Map(lords.map((l) => [String(l.id), l]));
  const byName = new Map(lords.map((l) => [String(l.name), l]));

  const relationOf = (lord) => {
    if (!lord || lord.isPlayer || lord.ruined) return 'neutral';
    const isMainFoe = (ctx.foeLordId != null && String(lord.id) === String(ctx.foeLordId))
      || (ctx.foeName && lord.name === ctx.foeName);
    const grudge = (lord.gearGrudge | 0) + ((owedByLord[lord.id] || []).length > 0 ? 1 : 0);
    const fav = lord.favour | 0;
    const isAccuser = accuserIds.has(String(lord.id));
    if (isMainFoe) return 'foe';
    if (grudge > 0 && !lord.pact) return 'foe';
    if (lord.blamesPlayer || isAccuser || fav <= -4) return 'foe';
    if (!outlawed && (lord.pact || swornSet.has(lord.id) || swornSet.has(lord.name) || fav >= 5)) return 'friend';
    return 'neutral';
  };

  const out = [];
  const seenSources = new Set();

  // =========================================================================
  // 1. OVERLAND EDGE-OF-MAP REINFORCEMENTS (logically nearby on the March!)
  // =========================================================================
  const m = ctx.march || ((ctx.caravans || ctx.marchObjects) ? { objects: ctx.marchObjects || [] } : null);
  const at = ctx.at && ctx.at.x != null ? ctx.at : (m && m.x != null ? { x: m.x | 0, y: m.y | 0 } : null);
  const edgeRadius = ctx.isWardenPost ? 3 : EDGE_ARMY_RADIUS;
  const townRadius = ctx.isWardenPost ? 0 : EDGE_TOWN_RADIUS;
  let edgeCount = 0;

  if (m && at) {
    const key = ctx.marchKey || m.bookKey || null;
    // 1a. Real marching armies in `caravans` on the same March within overland reach
    for (const c of (ctx.caravans || m.caravans || [])) {
      if (!c || c.gone) continue;
      if (ctx.excludeCaravanId && c.id === ctx.excludeCaravanId) continue;
      if (key && c.march && c.march !== key) continue;
      if (c.kind && c.kind !== 'friendly_army' && c.kind !== 'rival_army') continue;
      const dx = (c.x | 0) - (at.x | 0), dy = (c.y | 0) - (at.y | 0);
      const dist = Math.hypot(dx, dy);
      if (dist <= 0.1 || dist > edgeRadius) continue;

      let side = null, lord = null, reason = '';
      if (c.kind === 'friendly_army') {
        if (outlawed) continue;
        side = pSide;
        reason = 'nearby allied column on the March';
      } else {
        lord = byId.get(String(c.owner != null ? c.owner : c.lordId)) || byName.get(String(c.ownerName || c.name)) || null;
        const rel = lord ? relationOf(lord) : 'neutral';
        if (rel === 'friend') {
          side = pSide;
          reason = lord.pact ? 'sworn pact host marching nearby' : `friendly house (favour ${lord.favour | 0}) nearby on the March`;
        } else if (rel === 'foe') {
          side = fSide;
          reason = (lord && (lord.gearGrudge | 0) > 0)
            ? 'wronged house marching nearby'
            : (lord && lord.blamesPlayer) ? 'bitter rival nearby on the March'
            : 'hostile house column nearby on the March';
        }
      }
      if (!side) continue;
      const srcKey = `caravan:${c.id}`;
      if (seenSources.has(srcKey)) continue;
      seenSources.add(srcKey);
      const rawMen = Math.max(40, (c.men | 0) || Math.round(((c.strength | 0) || 10) * 18));
      const men = Math.min(2400, rawMen);
      out.push({
        id: `edge:caravan:${c.id}`,
        mode: 'edge',
        side,
        name: c.ownerName || (lord && lord.name) || 'Allied Column',
        lordId: lord ? lord.id : null,
        caravanId: c.id,
        arms: c.arms || (lord && lord.arms) || null,
        color: c.color || (side === pSide ? '#8fd694' : '#ff6666'),
        men,
        kind: (c.kind === 'friendly_army' || men < 300) ? WING.horse : WING.foot,
        dx, dy, dist: Math.round(dist * 10) / 10,
        arriveAt: Math.round(clamp(7.5 + dist * 2.1, 8, 30) * 10) / 10,
        reason,
        slotIdx: edgeCount++,
        arrived: false,
      });
      if (edgeCount >= 3) break;
    }

    // 1b. Real nearby held / allied / hostile towns & forts on this March
    if (townRadius > 0 && edgeCount < 3) {
      const heldFn = typeof ctx.wrightsHeld === 'function' ? ctx.wrightsHeld : (o) => o && o.liege === 'you';
      const towns = (m.objects || [])
        .filter((o) => o && !o.gone && (o.kind === 'town' || o.kind === 'city'))
        .map((o) => ({ o, dx: (o.x | 0) - (at.x | 0), dy: (o.y | 0) - (at.y | 0), dist: Math.hypot((o.x | 0) - (at.x | 0), (o.y | 0) - (at.y | 0)) }))
        .filter((x) => x.dist >= 1 && x.dist <= townRadius)
        .sort((a, b) => a.dist - b.dist);

      for (const { o, dx, dy, dist } of towns) {
        if (edgeCount >= 3) break;
        let side = null, lord = null, men = 0, name = o.name || 'a nearby town', arms = null, reason = '';
        if (heldFn(o)) {
          const garrison = Math.max(0, (o.garrisonStrength | 0) || (o.garrison ? 2 : 0)) + Math.floor((o.watch | 0) / 4);
          if (garrison <= 0 && !(o.wallStage > 0)) continue;
          side = pSide;
          men = clamp(60 + garrison * 35 + ((o.wallStage | 0) * 25), 75, 420);
          name = `garrison of ${o.name || 'your town'}`;
          arms = ascent.arms || null;
          reason = `your garrison riding out from ${o.name}`;
        } else if (o.faction) {
          lord = byName.get(String(o.faction.name)) || byId.get(String(o.faction.id)) || null;
          const rel = lord ? relationOf(lord) : 'neutral';
          if (rel === 'friend' && lord) {
            side = pSide;
            men = clamp(Math.round(UNITS.menOfHouse(lord.power | 0) * 0.08), 80, 600);
            name = `${lord.name} (${o.name})`;
            arms = lord.arms || o.faction.arms || null;
            reason = `allied garrison marching from ${o.name}`;
          } else if (rel === 'foe' && lord) {
            side = fSide;
            men = clamp(Math.round(UNITS.menOfHouse(lord.power | 0) * 0.08), 80, 600);
            name = `${lord.name} (${o.name})`;
            arms = lord.arms || o.faction.arms || null;
            reason = `hostile garrison marching from ${o.name}`;
          }
        }
        if (!side || men <= 0) continue;
        const srcKey = `town:${o.x},${o.y}`;
        if (seenSources.has(srcKey)) continue;
        seenSources.add(srcKey);
        out.push({
          id: `edge:town:${o.x},${o.y}`,
          mode: 'edge',
          side,
          name,
          lordId: lord ? lord.id : null,
          arms,
          color: side === pSide ? '#8fd694' : '#e87878',
          men,
          kind: WING.foot,
          dx, dy, dist: Math.round(dist * 10) / 10,
          arriveAt: Math.round(clamp(9.5 + dist * 2.5, 10, 32) * 10) / 10,
          reason,
          slotIdx: edgeCount++,
          arrived: false,
        });
      }
    }
  }

  // =========================================================================
  // 2. RARE INTERPLANAR PORTALING-IN (Dawnbreach & Duskbreach)
  // =========================================================================
  // Roadside 180s toll-posts do not trigger grand interplanar portals unless forced or wronged gear grudge burns hot
  const portalsNear = Math.max(0, Math.min(3, ctx.portalsNear | 0));
  const forcePortal = ctx.forcePortal || null; // optional { friend?, foe? } for deterministic harnesses/tours

  // 2a. FRIENDLY DAWNBREACH — real captains, holdings on another plane, sworn lords, or high-favour allies
  const friendPool = [];
  if (ctx.activeRelief && (ctx.activeRelief.survivors | 0) > 0 && ctx.activeRelief.fate !== 'lost') {
    const r = ctx.activeRelief;
    const pOther = otherPlaneOf(ascent.holdings, currentPlane) || planeInfo('material');
    friendPool.push({
      weight: 4,
      name: `Captain of ${r.from || 'your garrison'}`,
      houseName: ascent.houseName || 'your house',
      lordId: 'you',
      arms: ascent.arms || null,
      men: clamp((r.survivors | 0) * 35, 90, 420),
      kind: WING.horse,
      fromPlane: pOther,
      reason: `active relief column from ${r.from || pOther.name}`,
      flank: true,
      bonusChance: 0.35,
    });
  }
  for (const h of (ascent.holdings || [])) {
    if (!h || !h.planeId || h.planeId === currentPlane) continue;
    const gar = (h.garrisonStrength | 0);
    if (gar < 2) continue;
    const pInfo = planeInfo(h.planeId);
    friendPool.push({
      weight: 2 + Math.min(3, gar),
      name: `Captain of ${h.planeName || pInfo.name}`,
      houseName: ascent.houseName || 'your house',
      lordId: 'you',
      arms: ascent.arms || null,
      men: clamp(gar * 32, 80, 450),
      kind: WING.horse,
      fromPlane: pInfo,
      reason: `your garrison captain portaling in from ${pInfo.name}`,
      flank: true,
      bonusChance: 0,
    });
  }
  if (!outlawed) {
    for (const l of lords) {
      if (relationOf(l) !== 'friend') continue;
      const pOther = otherPlaneOf(l.holdings, currentPlane)
        || (l.faction && l.faction.plane && l.faction.plane !== currentPlane ? planeInfo(l.faction.plane) : null);
      if (!pOther) continue;
      const fav = l.favour | 0;
      friendPool.push({
        weight: (l.pact ? 4 : 2) + Math.max(0, fav - 4),
        name: `${l.name} Vanguard`,
        houseName: l.name,
        lordId: l.id,
        arms: l.arms || (l.faction && l.faction.arms) || null,
        men: clamp(Math.round(UNITS.menOfHouse(l.power | 0) * 0.12), 100, 750),
        kind: WING.horse,
        fromPlane: pOther,
        reason: l.pact ? `sworn ally portaling from ${pOther.name}` : `friendly house (favour ${fav}) portaling from ${pOther.name}`,
        flank: !!(l.pact || fav >= 8),
        bonusChance: l.pact ? 0.04 : 0,
      });
    }
  }

  if (friendPool.length && (!ctx.isWardenPost || (forcePortal && forcePortal.friend))) {
    const totalW = friendPool.reduce((n, x) => n + x.weight, 0);
    let pickR = rng() * totalW, chosen = friendPool[0];
    for (const cand of friendPool) { pickR -= cand.weight; if (pickR <= 0) { chosen = cand; break; } }
    const chance = clamp(PORTAL_FRIEND_BASE + portalsNear * PORTAL_NEAR_BONUS + (chosen.bonusChance || 0), 0.05, 0.72);
    const rolled = rng();
    if ((forcePortal && forcePortal.friend) || rolled < chance) {
      out.push({
        id: `portal:dawn:${chosen.lordId}:${chosen.fromPlane.id}`,
        mode: 'portal',
        breach: 'dawn',
        side: pSide,
        name: chosen.name,
        houseName: chosen.houseName,
        lordId: chosen.lordId,
        arms: chosen.arms,
        color: '#ffd76a',
        men: chosen.men,
        kind: chosen.kind,
        fromPlaneId: chosen.fromPlane.id,
        fromPlaneName: chosen.fromPlane.name,
        fromArcana: chosen.fromPlane.arcana,
        fromColor: chosen.fromPlane.color,
        flank: !!chosen.flank,
        arriveAt: Math.round((12 + rng() * 14) * 10) / 10,
        reason: chosen.reason,
        portalRoll: Math.round(rolled * 1000) / 1000,
        portalChance: Math.round(chance * 1000) / 1000,
        arrived: false,
      });
    }
  }

  // 2b. ENEMY DUSKBREACH — genuinely hostile Great Game houses on another plane,
  //     boosted sharply when the player refused to return pieces of their gear!
  const foePool = [];
  for (const l of lords) {
    if (relationOf(l) !== 'foe') continue;
    const pOther = otherPlaneOf(l.holdings, currentPlane)
      || (l.faction && l.faction.plane && l.faction.plane !== currentPlane ? planeInfo(l.faction.plane) : null);
    if (!pOther) continue;
    const owedList = (Array.isArray(l.owedItems) ? l.owedItems : []).concat(owedByLord[l.id] || []);
    const uniqueOwed = Array.from(new Set(owedList.filter(Boolean)));
    const grudge = Math.max(l.gearGrudge | 0, uniqueOwed.length);
    const isMainFoe = (ctx.foeLordId != null && String(l.id) === String(ctx.foeLordId))
      || (ctx.foeName && l.name === ctx.foeName);
    const fav = l.favour | 0;
    const hostility = (l.blamesPlayer ? 3 : 0) + (accuserIds.has(String(l.id)) ? 3 : 0) + Math.max(0, -fav) + grudge * 5;
    foePool.push({
      weight: Math.max(1, 1 + hostility),
      name: grudge > 0 ? `${l.name} Replevin Column` : `${l.name} Breach-Guard`,
      houseName: l.name,
      lordId: l.id,
      arms: l.arms || (l.faction && l.faction.arms) || null,
      men: clamp(Math.round(UNITS.menOfHouse(l.power | 0) * (grudge > 0 ? 0.14 : 0.11)), 90, 720),
      kind: grudge > 0 ? WING.horse : WING.foot,
      fromPlane: pOther,
      grudge,
      owedItem: uniqueOwed[0] || null,
      isMainFoe,
      flank: grudge > 0 || hostility >= 6,
      reason: grudge > 0
        ? `wronged house (${grudge} refused piece${grudge === 1 ? '' : 's'} of gear) portaling from ${pOther.name}`
        : `hostile house (favour ${fav}) portaling from ${pOther.name}`,
    });
  }

  const maxGrudge = foePool.reduce((mx, x) => Math.max(mx, x.grudge | 0), 0);
  if (foePool.length && (!ctx.isWardenPost || maxGrudge > 0 || (forcePortal && forcePortal.foe))) {
    // Prefer wronged gear-grudge parties when selecting who portals in
    const totalW = foePool.reduce((n, x) => n + x.weight, 0);
    let pickR = rng() * totalW, chosen = foePool[0];
    for (const cand of foePool) { pickR -= cand.weight; if (pickR <= 0) { chosen = cand; break; } }
    // Global gearRefusals also slightly raises enemy portal chance if any wronged party is in the pool
    const grudgeCount = chosen.grudge > 0 ? chosen.grudge : (ctx.gearRefusals > 0 && maxGrudge > 0 ? 1 : 0);
    const grudgeBoost = Math.min(GEAR_GRUDGE_CAP, grudgeCount * GEAR_GRUDGE_BONUS);
    const chance = clamp(PORTAL_FOE_BASE + portalsNear * PORTAL_NEAR_BONUS + grudgeBoost, 0.05, 0.78);
    const rolled = rng();
    if ((forcePortal && forcePortal.foe) || rolled < chance) {
      const quip = chosen.grudge > 0
        ? gearGrudgeLine(chosen.houseName, chosen.owedItem, chosen.isMainFoe, seed)
        : null;
      out.push({
        id: `portal:dusk:${chosen.lordId}:${chosen.fromPlane.id}`,
        mode: 'portal',
        breach: 'dusk',
        side: fSide,
        name: chosen.name,
        houseName: chosen.houseName,
        lordId: chosen.lordId,
        arms: chosen.arms,
        color: '#c39bff',
        men: chosen.men,
        kind: chosen.kind,
        fromPlaneId: chosen.fromPlane.id,
        fromPlaneName: chosen.fromPlane.name,
        fromArcana: chosen.fromPlane.arcana,
        fromColor: chosen.fromPlane.color,
        grudge: chosen.grudge,
        owedItem: chosen.owedItem,
        dialogue: quip,
        flank: !!chosen.flank,
        arriveAt: Math.round((13 + rng() * 15) * 10) / 10,
        reason: chosen.reason,
        portalRoll: Math.round(rolled * 1000) / 1000,
        portalChance: Math.round(chance * 1000) / 1000,
        arrived: false,
      });
    }
  }

  return out;
}

// ---------------------------------------------------------------------------
// LIVE TACTICAL TICK — omens, arrivals, morale ripple, HUD banners
// ---------------------------------------------------------------------------

/**
 * Advance scheduled battlefield reinforcements during live Total War ticks.
 * helpers: { spawnUnits(bf, wave, spot), pushLog(text, color), synth(name, vol), intel }
 */
export function tickReinforcements(bf, dt, helpers = {}) {
  if (!ON || !bf || bf.resolved) return 0;
  const list = bf.reinforcements;
  if (!Array.isArray(list) || !list.length) return 0;
  const now = bf.tacticalTime || 0;
  const g = bf.g || { extentX: 24, extentZ: 30 };
  const extX = g.extentX || 24, extZ = g.extentZ || 30;
  let spawned = 0;

  if (!Array.isArray(bf.portals)) bf.portals = [];
  if (!Array.isArray(bf.edgeEntries)) bf.edgeEntries = [];
  if (!Array.isArray(bf.reinforceBanners)) bf.reinforceBanners = [];

  for (const w of list) {
    if (!w || w.arrived) continue;

    // Resolve world spawn spot once so omen & arrival share the exact coordinate
    if (!w.spot) {
      if (w.mode === 'portal') {
        const r = (hashU32(`${bf.seed}:${w.id}`) % 1000) / 1000;
        w.spot = portalSpotFor(w.side, w.flank, bf.siege, extX, extZ, r);
      } else {
        w.spot = edgeEntryFor(w.dx || 0, w.dy || 0, extX, extZ, w.slotIdx | 0);
      }
    }

    // 1. Portal Omen (shimmer begins PORTAL_OMEN_SECS before units emerge)
    if (w.mode === 'portal' && !w.omenSpawned && now >= Math.max(0.2, w.arriveAt - PORTAL_OMEN_SECS)) {
      w.omenSpawned = true;
      bf.portals.push({
        id: w.id,
        breach: w.breach || (w.side === 'left' ? 'dawn' : 'dusk'),
        side: w.side,
        x: w.spot.x,
        z: w.spot.z,
        heading: w.spot.heading || 0,
        fromPlaneName: w.fromPlaneName || 'another plane',
        fromArcana: w.fromArcana || 'aether',
        fromColor: w.fromColor || (w.breach === 'dawn' ? '#ffd76a' : '#c39bff'),
        name: w.houseName || w.name,
        born: now,
        openAt: w.arriveAt,
        closeAt: w.arriveAt + PORTAL_OPEN_SECS,
        endAt: w.arriveAt + PORTAL_OPEN_SECS + PORTAL_CLOSE_SECS,
      });
      if (typeof helpers.pushLog === 'function') {
        if (w.breach === 'dawn') {
          helpers.pushLog(`A golden seam shimmers over the field — a Dawnbreach opens from ${w.fromPlaneName}!`, '#ffd76a');
        } else if ((helpers.intel | 0) > 0 || w.grudge > 0) {
          helpers.pushLog(`Outriders cry warning: the air twists violet-black — a Duskbreach is tearing open from ${w.fromPlaneName}!`, '#c39bff');
        }
      }
      if (typeof helpers.synth === 'function') {
        try { helpers.synth('warp-in', 0.45); } catch (_) {}
      }
    }

    // 2. Arrival moment!
    if (now >= w.arriveAt) {
      w.arrived = true;
      w.arrivedAt = now;
      if (w.mode === 'edge') {
        bf.edgeEntries.push({
          id: w.id, side: w.side, edge: w.spot.edge, label: w.spot.label,
          x: w.spot.x, z: w.spot.z, heading: w.spot.heading,
          name: w.name, born: now, endAt: now + EDGE_DUST_SECS,
        });
      }
      const added = typeof helpers.spawnUnits === 'function' ? helpers.spawnUnits(bf, w, w.spot) : [];
      w.spawnedUnits = added || [];
      spawned += (added ? added.length : 0);

      // Morale ripple ("Banners on the Ridge"): lifts friends, shakes foes
      const friends = w.side === 'left' ? (bf.left || []) : (bf.right || []);
      const foes = w.side === 'left' ? (bf.right || []) : (bf.left || []);
      const lift = w.mode === 'portal' && w.flank ? 0.11 : 0.08;
      const shock = w.mode === 'portal' && w.flank ? 0.10 : 0.06;
      for (const u of friends) if (u && !u.broken && u.men > 0 && !w.spawnedUnits.includes(u) && u.morale != null) u.morale = Math.min(1.3, u.morale + lift);
      for (const u of foes) if (u && !u.broken && u.men > 0 && u.morale != null) u.morale = Math.max(0.05, u.morale - shock);

      // Clear heraldic banner + battle log + humorous gear-grudge dialogue!
      let headline, sub, ink;
      if (w.mode === 'portal') {
        const isDawn = w.breach === 'dawn';
        headline = isDawn
          ? `THE DAWNBREACH OPENS · ${w.name.toUpperCase()}`
          : `THE DUSKBREACH TEARS OPEN · ${w.name.toUpperCase()}`;
        sub = w.dialogue
          ? w.dialogue
          : `${w.men.toLocaleString()} portal in from ${w.fromPlaneName} (${w.reason})`;
        ink = isDawn ? '#ffd76a' : (w.grudge > 0 ? '#ff6b9d' : '#c39bff');
        if (typeof helpers.pushLog === 'function') {
          if (w.dialogue) {
            helpers.pushLog(w.dialogue, '#ff6b9d');
            helpers.pushLog(`THE DUSKBREACH: ${w.name} (${w.men.toLocaleString()} men) pours out of the portal from ${w.fromPlaneName}!`, '#c39bff');
          } else if (isDawn) {
            helpers.pushLog(`THE DAWNBREACH: ${w.name} (${w.men.toLocaleString()} men) rides through a glowing portal from ${w.fromPlaneName} to reinforce you!`, '#ffd76a');
          } else {
            helpers.pushLog(`THE DUSKBREACH: ${w.name} (${w.men.toLocaleString()} men) portals onto the field from ${w.fromPlaneName}!`, '#c39bff');
          }
        }
        if (typeof helpers.synth === 'function') {
          try { helpers.synth(isDawn ? 'herald-call' : 'foe-roar', 0.6); } catch (_) {}
        }
      } else {
        const friendly = w.side === 'left';
        headline = `${friendly ? 'REINFORCEMENTS' : 'ENEMY REINFORCEMENTS'} FROM ${w.spot.label}`;
        sub = `${w.name} (${w.men.toLocaleString()} men) marches onto the field — ${w.reason}`;
        ink = friendly ? '#8fd694' : '#ff7766';
        if (typeof helpers.pushLog === 'function') {
          helpers.pushLog(`${headline}: ${w.name} (${w.men.toLocaleString()} men) arrives from ${w.spot.label.toLowerCase()}!`, ink);
        }
        if (typeof helpers.synth === 'function') {
          try { helpers.synth(friendly ? 'banner-flutter' : 'war-declared', 0.5); } catch (_) {}
        }
      }

      bf.reinforceBanners.push({
        headline, sub, ink, mode: w.mode, breach: w.breach || null,
        born: now, endAt: now + (w.dialogue ? 7.5 : 5.5),
      });
    }
  }

  // Prune expired animations cleanly
  bf.portals = bf.portals.filter((p) => now <= (p.endAt || 0));
  bf.edgeEntries = bf.edgeEntries.filter((e) => now <= (e.endAt || 0));
  bf.reinforceBanners = bf.reinforceBanners.filter((b) => now <= (b.endAt || 0));
  return spawned;
}

// ---------------------------------------------------------------------------
// IMPRESSIVE 3D-PROJECTED OVAL/CIRCULAR PORTAL & EDGE ENTRY PAINTER
// ---------------------------------------------------------------------------

/**
 * Paint active circular/oval interplanar portals in 3D projected battlefield space.
 * Multi-layered: ground runic threshold ellipse, glowing upright oval vortex core,
 * plane-arcana outer corona, counter-rotating glyph/tick rings, logarithmic spiral
 * vortex ribbons, arrival shockwave ring, volumetric particles, and world label.
 */
export function paintFieldPortals(ctx, bf, cam, project, cols, rows, cellW, cellH, top) {
  if (!ctx || !bf || !cam || typeof project !== 'function') return 0;
  const portals = bf.portals || [];
  const edges = bf.edgeEntries || [];
  const now = bf.tacticalTime || 0;
  const relief = (bf.g && bf.g.relief) || 1;
  const gh = (x, z) => (bf.ground && typeof bf.ground.at === 'function' ? bf.ground.at(x, z).h * relief : 0);
  const toScreen = (x, y, z) => {
    const p = project(x, y, z, cam, cols, rows);
    if (!p || p.depth < 1.0) return null;
    return { x: p.sx * cellW + cellW * 0.5, y: top + (p.sy + 1) * cellH, depth: p.depth };
  };

  let drawn = 0;

  // --- A. Upright Circular / Oval Interplanar Portals (Dawnbreach & Duskbreach) ---
  for (const pt of portals) {
    if (now < pt.born || now > pt.endAt) continue;
    const h0 = gh(pt.x, pt.z);
    // Compute lifecycle envelope `openK` in 0..1
    let openK = 1, phase = 'open';
    if (now < pt.openAt) {
      phase = 'omen';
      const u = clamp((now - pt.born) / Math.max(0.1, pt.openAt - pt.born), 0, 1);
      openK = u * u * (3 - 2 * u); // smoothstep dilation
    } else if (now > pt.closeAt) {
      phase = 'close';
      const u = clamp((now - pt.closeAt) / Math.max(0.1, pt.endAt - pt.closeAt), 0, 1);
      openK = 1 - u * u;
    }

    const base = toScreen(pt.x, h0, pt.z);
    const center = toScreen(pt.x, h0 + 2.35, pt.z);
    const topPt = toScreen(pt.x, h0 + 4.7, pt.z);
    if (!base || !center || !topPt) continue;

    // Project lateral extent perpendicular to camera so the oval reads clearly at any angle
    const camRightX = Math.cos(cam.heading || 0);
    const camRightZ = -Math.sin(cam.heading || 0);
    const sidePt = toScreen(pt.x + camRightX * 2.05, h0 + 2.35, pt.z + camRightZ * 2.05);
    const ryFull = Math.max(18, Math.min(135, Math.abs(base.y - topPt.y) * 0.5));
    const rxFull = sidePt ? Math.max(13, Math.min(105, Math.abs(sidePt.x - center.x))) : ryFull * 0.72;
    const rx = Math.max(2, rxFull * (phase === 'omen' ? (0.15 + 0.85 * openK) : openK));
    const ry = Math.max(4, ryFull * (phase === 'omen' ? (0.35 + 0.65 * openK) : openK));

    const isDawn = pt.breach === 'dawn';
    const coreC = isDawn ? '#fffbe6' : '#080312';
    const midC = isDawn ? '#ffd76a' : '#7b2cff';
    const rimC = isDawn ? '#ff9d2e' : '#ff3a7a';
    const arcC = pt.fromColor || (isDawn ? '#88e8ff' : '#c39bff');
    const burstAge = now - pt.openAt;

    ctx.save();

    // 1. Ground runic threshold circle & warm/violet terrain spill light
    const grRx = rxFull * (1.25 + 0.12 * Math.sin(now * 5));
    const grRy = grRx * 0.30;
    const gGrad = ctx.createRadialGradient(base.x, base.y, grRx * 0.1, base.x, base.y, grRx * 1.45);
    gGrad.addColorStop(0, isDawn ? 'rgba(255,235,160,0.68)' : 'rgba(180,85,255,0.65)');
    gGrad.addColorStop(0.55, isDawn ? 'rgba(255,165,60,0.28)' : 'rgba(255,50,120,0.25)');
    gGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.88 * openK;
    ctx.fillStyle = gGrad;
    ctx.beginPath(); ctx.ellipse(base.x, base.y, grRx * 1.45, grRy * 1.45, 0, 0, Math.PI * 2); ctx.fill();

    // Outer & inner etched ground sigil ellipses
    ctx.strokeStyle = arcC;
    ctx.lineWidth = Math.max(1.2, ryFull * 0.028);
    ctx.beginPath(); ctx.ellipse(base.x, base.y, grRx, grRy, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = midC;
    ctx.lineWidth = Math.max(1, ryFull * 0.02);
    ctx.beginPath(); ctx.ellipse(base.x, base.y, grRx * 0.72, grRy * 0.72, 0, 0, Math.PI * 2); ctx.stroke();

    // Arrival shockwave expanding across the ground right as troops step through
    if (burstAge >= 0 && burstAge < 1.4) {
      const sp = burstAge / 1.4;
      ctx.globalAlpha = (1 - sp) * 0.9;
      ctx.strokeStyle = isDawn ? '#fff2b0' : '#ff66aa';
      ctx.lineWidth = Math.max(1.5, (1 - sp) * 4.5);
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, grRx * (0.8 + sp * 2.4), grRy * (0.8 + sp * 2.4), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Outer atmospheric halo around the upright oval aperture
    ctx.globalAlpha = 0.72 * openK;
    const haloR = Math.max(rx, ry) * 1.55;
    const halo = ctx.createRadialGradient(center.x, center.y, Math.min(rx, ry) * 0.4, center.x, center.y, haloR);
    halo.addColorStop(0, isDawn ? 'rgba(255,240,175,0.75)' : 'rgba(165,70,255,0.75)');
    halo.addColorStop(0.5, isDawn ? 'rgba(255,155,40,0.32)' : 'rgba(220,35,120,0.32)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.ellipse(center.x, center.y, rx * 1.65, ry * 1.55, 0, 0, Math.PI * 2); ctx.fill();

    // 3. Clipped Upright Oval Portal Interior — deep vortex gradient + rotating spiral ribbons
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(center.x, center.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();

    ctx.globalAlpha = 0.94 * openK;
    const innerG = ctx.createRadialGradient(center.x, center.y, Math.min(rx, ry) * 0.08, center.x, center.y, Math.max(rx, ry));
    if (isDawn) {
      innerG.addColorStop(0, '#ffffff');
      innerG.addColorStop(0.32, coreC);
      innerG.addColorStop(0.68, midC);
      innerG.addColorStop(0.88, arcC);
      innerG.addColorStop(1, rimC);
    } else {
      innerG.addColorStop(0, '#05010a');
      innerG.addColorStop(0.45, '#1d0838');
      innerG.addColorStop(0.76, midC);
      innerG.addColorStop(0.91, rimC);
      innerG.addColorStop(1, arcC);
    }
    ctx.fillStyle = innerG;
    ctx.fillRect(center.x - rx - 2, center.y - ry - 2, rx * 2 + 4, ry * 2 + 4);

    // 7 animated logarithmic spiral vortex arms swirling inside the portal
    const spin = now * (isDawn ? 2.8 : -3.4);
    for (let arm = 0; arm < 7; arm++) {
      const a0 = spin + (arm * Math.PI * 2) / 7;
      ctx.beginPath();
      for (let st = 0; st <= 14; st++) {
        const frac = st / 14;
        const ang = a0 + frac * 2.4 * (isDawn ? 1 : -1);
        const px = center.x + Math.cos(ang) * rx * frac * 0.96;
        const py = center.y + Math.sin(ang) * ry * frac * 0.96;
        if (st === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = arm % 2 === 0 ? arcC : (isDawn ? '#ffffff' : '#ff66bb');
      ctx.globalAlpha = (isDawn ? 0.55 : 0.65) * openK;
      ctx.lineWidth = Math.max(1.1, ryFull * 0.032);
      ctx.stroke();
    }

    // Inner bright core pulse (or event horizon pupil for Duskbreach)
    ctx.globalAlpha = 0.85 * openK;
    ctx.fillStyle = isDawn ? '#ffffff' : '#090212';
    const pulse = 0.22 + 0.05 * Math.sin(now * 9);
    ctx.beginPath(); ctx.ellipse(center.x, center.y, rx * pulse, ry * pulse, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 4. Counter-Rotating Concentric Runic Rim Rings & Orbiting Nodes
    ctx.globalAlpha = 0.95 * openK;
    ctx.strokeStyle = rimC;
    ctx.lineWidth = Math.max(2, ryFull * 0.055);
    ctx.beginPath(); ctx.ellipse(center.x, center.y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();

    ctx.strokeStyle = arcC;
    ctx.lineWidth = Math.max(1.2, ryFull * 0.028);
    ctx.beginPath(); ctx.ellipse(center.x, center.y, rx * 1.13, ry * 1.10, 0, 0, Math.PI * 2); ctx.stroke();

    // Orbiting runic nodes + radial ticks around the oval rim
    const nNodes = 12;
    for (let k = 0; k < nNodes; k++) {
      const a = now * (k % 2 ? -1.9 : 1.5) + (k * Math.PI * 2) / nNodes;
      const nx = center.x + Math.cos(a) * rx * 1.07;
      const ny = center.y + Math.sin(a) * ry * 1.05;
      const nx2 = center.x + Math.cos(a) * rx * 1.22;
      const ny2 = center.y + Math.sin(a) * ry * 1.18;
      ctx.strokeStyle = k % 2 ? midC : arcC;
      ctx.lineWidth = Math.max(1.1, ryFull * 0.025);
      ctx.beginPath(); ctx.moveTo(nx, ny); ctx.lineTo(nx2, ny2); ctx.stroke();
      ctx.fillStyle = k % 3 === 0 ? '#ffffff' : (isDawn ? '#ffe484' : '#ff85cc');
      ctx.beginPath(); ctx.arc(nx, ny, Math.max(1.6, ryFull * 0.036), 0, Math.PI * 2); ctx.fill();
    }

    // 5. Volumetric Sparks & Energy Motes streaming from/into the portal
    const seedP = hashU32(pt.id);
    for (let s = 0; s < 16; s++) {
      const ph = ((now * 0.85 + ((seedP + s * 97) % 100) / 100) % 1);
      const ang = ((seedP + s * 53) % 360) * (Math.PI / 180) + now * (isDawn ? 0.6 : -0.9);
      const rad = isDawn ? (0.4 + ph * 1.15) : (1.55 - ph * 1.15);
      const sx = center.x + Math.cos(ang) * rx * rad;
      const sy = center.y + Math.sin(ang) * ry * rad - (isDawn ? ph * ryFull * 0.45 : 0);
      ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.9 * openK;
      ctx.fillStyle = s % 3 === 0 ? '#ffffff' : (s % 2 === 0 ? arcC : rimC);
      const rDot = Math.max(1.3, ryFull * 0.034 * (1 - ph * 0.4));
      ctx.beginPath(); ctx.arc(sx, sy, rDot, 0, Math.PI * 2); ctx.fill();
    }

    // 6. Crisp World-Space Portal Label above the aperture
    if (openK > 0.35) {
      const labelY = center.y - ry * 1.26 - 6;
      const tag = `${isDawn ? 'DAWNBREACH' : 'DUSKBREACH'} · ${String(pt.fromPlaneName || '').toUpperCase()}`;
      ctx.globalAlpha = Math.min(0.95, openK);
      ctx.font = 'bold 10px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      const tw = ctx.measureText(tag).width + 12;
      ctx.fillStyle = 'rgba(8,6,16,0.78)';
      ctx.fillRect(center.x - tw / 2, labelY - 13, tw, 15);
      ctx.strokeStyle = isDawn ? '#ffd76a' : '#c39bff';
      ctx.lineWidth = 1;
      ctx.strokeRect(center.x - tw / 2, labelY - 13, tw, 15);
      ctx.fillStyle = isDawn ? '#ffe998' : '#e6ccff';
      ctx.fillText(tag, center.x, labelY - 1);
    }

    ctx.restore();
    drawn++;
  }

  // --- B. Edge-of-Map Overland Reinforcement Dust Plumes & Entry Marker ---
  for (const ed of edges) {
    if (now < ed.born || now > ed.endAt) continue;
    const p = clamp((now - ed.born) / Math.max(0.1, ed.endAt - ed.born), 0, 1);
    const h0 = gh(ed.x, ed.z);
    const scr = toScreen(ed.x, h0 + 0.5, ed.z);
    if (!scr) continue;
    ctx.save();
    for (let k = 0; k < 5; k++) {
      const ox = (k - 2) * 14 * (1 + p * 0.5);
      const oy = -p * 18 - (k % 2) * 6;
      ctx.globalAlpha = (1 - p) * 0.32;
      ctx.fillStyle = '#c8b48c';
      ctx.beginPath();
      ctx.arc(scr.x + ox, scr.y + oy, 8 + p * 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    drawn++;
  }

  return drawn;
}

/** Draw crisp Total War reinforcement arrival toast banner(s) in the battlefield HUD. */
export function paintReinforceBanners(ctx, bf, W, top) {
  if (!ctx || !bf || !Array.isArray(bf.reinforceBanners) || !bf.reinforceBanners.length) return 0;
  const now = bf.tacticalTime || 0;
  const active = bf.reinforceBanners.filter((b) => now >= b.born && now <= b.endAt);
  if (!active.length) return 0;
  // Sit cleanly below siege/river/locale/pause bars so nothing ever overlaps!
  const baseY = top + (bf.siege || bf.river ? 76 : 62);
  let y = baseY;
  ctx.save();
  for (const b of active.slice(-2)) {
    const fade = now > b.endAt - 0.8 ? clamp((b.endAt - now) / 0.8, 0, 1) : clamp(0.85 + (now - b.born) * 0.6, 0, 1);
    ctx.globalAlpha = 0.94 * fade;
    ctx.font = 'bold 11px "Courier New", monospace';
    const w1 = ctx.measureText(b.headline).width;
    ctx.font = '10px "Courier New", monospace';
    // Wrap long humorous dialogue cleanly to 2 lines if needed
    const maxW = Math.min(W - 48, 660);
    const subLines = [];
    const words = String(b.sub || '').split(' ');
    let cur = '';
    for (const wd of words) {
      const test = cur ? `${cur} ${wd}` : wd;
      if (ctx.measureText(test).width > maxW - 24 && cur) { subLines.push(cur); cur = wd; }
      else cur = test;
    }
    if (cur) subLines.push(cur);
    const boxW = Math.min(maxW, Math.max(w1, ...subLines.map((ln) => ctx.measureText(ln).width)) + 28);
    const boxH = 22 + subLines.length * 13;
    const bx = (W - boxW) / 2;
    ctx.fillStyle = 'rgba(10,8,18,0.88)';
    ctx.fillRect(bx, y, boxW, boxH);
    ctx.strokeStyle = b.ink || '#ffd76a';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(bx, y, boxW, boxH);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.fillStyle = b.ink || '#ffd76a';
    ctx.fillText(b.headline, W / 2, y + 5);
    ctx.font = '10px "Courier New", monospace';
    ctx.fillStyle = '#e8eef5';
    subLines.forEach((ln, idx) => ctx.fillText(ln, W / 2, y + 19 + idx * 13));
    y += boxH + 6;
  }
  ctx.restore();
  return active.length;
}

/** Paint portal circles & directional edge-entry chevrons on the battlefield minimap. */
export function paintMinimapReinforcements(ctx, bf, P, now = 0) {
  if (!ctx || !bf || typeof P !== 'function') return 0;
  let n = 0;
  for (const pt of bf.portals || []) {
    if (now < pt.born || now > pt.endAt) continue;
    const p = P(pt.x, pt.z);
    const isDawn = pt.breach === 'dawn';
    const r = 4.5 + 1.8 * Math.sin(now * 8);
    ctx.save();
    ctx.strokeStyle = isDawn ? '#ffd76a' : '#d28aff';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(p.px, p.py, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = isDawn ? 'rgba(255,235,160,0.45)' : 'rgba(195,120,255,0.45)';
    ctx.fill();
    ctx.restore();
    n++;
  }
  for (const ed of bf.edgeEntries || []) {
    if (now < ed.born || now > ed.endAt) continue;
    const p = P(ed.x, ed.z);
    const pulse = 0.6 + 0.4 * Math.sin(now * 10);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = ed.side === 'left' ? '#8fd694' : '#ff6666';
    ctx.beginPath();
    ctx.arc(p.px, p.py, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    n++;
  }
  return n;
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------

export function selfCheck() {
  const problems = [];
  // 1. Nothing fabricated when world is empty
  const empty = planFieldReinforcements({ seed: 1, planeId: 'material', lords: [], ascent: {}, march: null, caravans: [] });
  if (empty.length !== 0) problems.push(`empty world fabricated ${empty.length} reinforcements`);

  // 2. Real overland nearby armies & towns -> exact compass edges
  const march = {
    w: 20, h: 20, bookKey: 'm0',
    objects: [{ kind: 'town', x: 13, y: 10, name: 'Oxmere', liege: 'you', garrisonStrength: 3, wallStage: 1 }],
  };
  const friendLord = { id: 'L1', name: 'House Aldren', favour: 8, pact: true, power: 40, holdings: new Set(['fire']) };
  const wrongedLord = { id: 'L2', name: 'House Vance', favour: -2, power: 36, holdings: new Set(['frost']), gearGrudge: 2, owedItems: ['the Sunplate Cuirass'] };
  const caravans = [
    { id: 'c1', kind: 'friendly_army', march: 'm0', x: 10, y: 6, ownerName: 'Sir Gareth', men: 260 },
    { id: 'c2', kind: 'rival_army', march: 'm0', x: 18, y: 18, owner: 'L2', ownerName: 'House Vance', men: 400 }, // dist 11.3 > 10: excluded!
  ];
  const planned = planFieldReinforcements({
    seed: 42, planeId: 'material', playerSide: 'left', foeLordId: 'L3',
    lords: [friendLord, wrongedLord], ascent: { houseName: 'House Rider', holdings: [{ planeId: 'nodes', planeName: 'Aetheric Nodes', garrisonStrength: 4 }] },
    march, marchKey: 'm0', caravans, at: { x: 10, y: 10 },
    portalsNear: 1, forcePortal: { friend: true, foe: true },
  });
  const edges = planned.filter((w) => w.mode === 'edge');
  const portals = planned.filter((w) => w.mode === 'portal');
  if (edges.length !== 2) problems.push(`expected 2 nearby edge waves (excluded far army), got ${edges.length}`);
  if (portals.length !== 2) problems.push(`expected 2 forced portal waves, got ${portals.length}`);
  const dusk = portals.find((w) => w.breach === 'dusk');
  if (!dusk || dusk.grudge !== 2 || !dusk.dialogue || !/Sunplate Cuirass/i.test(dusk.dialogue)) {
    problems.push(`wronged gear house did not portal with humorous item dialogue: ${JSON.stringify(dusk)}`);
  }
  // Verify compass bearing: (10,6) is north of (10,10); (13,10) is east of (10,10)
  const northE = edgeEntryFor(0, -4, 24, 30, 0);
  const eastE = edgeEntryFor(3, 0, 24, 30, 1);
  if (northE.edge !== 'north' || !(northE.z > 30)) problems.push(`north edge wrong: ${JSON.stringify(northE)}`);
  if (eastE.edge !== 'east' || !(eastE.x > 24)) problems.push(`east edge wrong: ${JSON.stringify(eastE)}`);

  // 3. Gear refusal strictly boosts enemy Duskbreach portal rate across 200 seeds
  let hitsClean = 0, hitsGrudge = 0;
  for (let s = 1; s <= 200; s++) {
    const baseCfg = { seed: s, planeId: 'material', playerSide: 'left', foeLordId: 'L2', ascent: {}, march: null, caravans: [], portalsNear: 0 };
    const w0 = planFieldReinforcements({ ...baseCfg, lords: [{ id: 'L2', name: 'House Vance', favour: -5, power: 30, holdings: new Set(['frost']), gearGrudge: 0 }] });
    const w1 = planFieldReinforcements({ ...baseCfg, lords: [{ id: 'L2', name: 'House Vance', favour: -5, power: 30, holdings: new Set(['frost']), gearGrudge: 2, owedItems: ['Silver Greaves'] }] });
    if (w0.some((x) => x.breach === 'dusk')) hitsClean++;
    if (w1.some((x) => x.breach === 'dusk')) hitsGrudge++;
  }
  if (!(hitsClean < 55 && hitsGrudge > hitsClean + 20)) {
    problems.push(`portal rarity/gear-boost wrong: clean=${hitsClean}/200 grudge=${hitsGrudge}/200`);
  }

  // 4. Knob off restores 12.48 (zero reinforcements)
  setFieldReinforce(false);
  const off = planFieldReinforcements({ seed: 42, planeId: 'material', lords: [friendLord, wrongedLord], march, caravans, at: { x: 10, y: 10 }, forcePortal: { friend: true, foe: true } });
  setFieldReinforce(true);
  if (off.length !== 0) problems.push('setFieldReinforce(false) still planned reinforcements');

  return problems;
}

export default {
  MARK, setFieldReinforce, fieldReinforceOn,
  planFieldReinforcements, tickReinforcements,
  paintFieldPortals, paintReinforceBanners, paintMinimapReinforcements,
  edgeEntryFor, portalSpotFor, gearGrudgeLine, selfCheck,
};
