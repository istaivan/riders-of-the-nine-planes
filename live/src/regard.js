// ============================================================================
// REGARD — towns remember the road, folk remember the fight, houses
// remember their own kit on your back.
//
// Favour already moves the Great Game. This is the local half: a town
// is grateful if the thing on their road is gone, cold if you paid it
// off and left it standing, and they notice when you wear what was
// owed to their lord. Inverse of every courtesy is the same number,
// signed the other way.
// ============================================================================

import { realmOwner, siteForFaction } from './overworld.js';
import { HOUSE_WORDS } from './folk.js';
import { KERNEL } from './rider-kernel.js';

export function houseMatch(itemHouse, faction) {
  if (!itemHouse || !faction) return false;
  const a = String(itemHouse).toLowerCase();
  const names = [faction.name, faction.id].filter(Boolean).map((s) => String(s).toLowerCase());
  if (names.some((n) => a === n || a.includes(n) || n.includes(a))) return true;
  const stem = String(faction.name || '').replace(/^(house |the |order of )/i, '').split(/\s+/)[0].toLowerCase();
  return stem.length > 2 && a.includes(stem);
}

export function carriedItems(g) {
  const out = [];
  const pack = g.kit && g.kit.pack;
  if (pack) {
    for (let i = 0; i < pack.length; i++) {
      if (pack[i]) out.push({ it: pack[i], where: 'pack', idx: i });
    }
  }
  const worn = g.kit && g.kit.worn;
  if (worn) {
    for (const slot of Object.keys(worn)) {
      if (worn[slot]) out.push({ it: worn[slot], where: 'worn', slot });
    }
  }
  return out;
}

export function owedToHouse(g, faction) {
  return carriedItems(g).filter((row) => houseMatch(row.it.house, faction));
}

export function pullCarried(g, row) {
  if (!row || !row.it || !g.kit) return null;
  if (row.where === 'pack') {
    const at = g.kit.pack.indexOf(row.it);
    if (at < 0) return null;
    return g.kit.pack.splice(at, 1)[0];
  }
  if (row.where === 'worn' && g.kit.worn && g.kit.worn[row.slot] === row.it) {
    const it = g.kit.worn[row.slot];
    g.kit.worn[row.slot] = null;
    return it;
  }
  return null;
}

export function nearbyTowns(march, x, y, radius = 8) {
  if (!march || !march.objects) return [];
  const out = [];
  for (const o of march.objects) {
    if (o.gone || (o.kind !== 'town' && o.kind !== 'city')) continue;
    const d = Math.max(Math.abs(o.x - x), Math.abs(o.y - y));
    if (d <= radius) out.push(o);
  }
  const owner = realmOwner(march, x, y);
  const site = owner ? siteForFaction(march, owner) : null;
  if (site && !out.includes(site) && !site.gone) out.push(site);
  return out;
}

export function openThreatInRealm(march, site) {
  if (!march || !site || !site.faction) return null;
  return (march.objects || []).find((o) =>
    o.kind === 'guardian' && !o.gone && !o.used
    && realmOwner(march, o.x, o.y) === site.faction.id) || null;
}

export function addRegard(site, n) {
  if (!site) return 0;
  site.regard = Math.max(-8, Math.min(8, (site.regard | 0) + (n | 0)));
  return site.regard;
}

// ---------------------------------------------------------------------------
// ALLEGIANCE — they think about coming over, then they do. Inverse: they
// think about leaving, then they go. A Guild Seat does not flip.
// ---------------------------------------------------------------------------
export const LEAN_JOIN = 4;
export const JOIN_AT = 6;
export const LEAN_LEAVE = 0;
export const LEAVE_AT = -3;

/**
 * Twin of csharp/Catalog.ClientelaBand and go/regard.go.
 *  2 join, 1 lean-join, 0 none, -1 lean-leave, -2 leave.
 * The house keeps one number; JS still mutates the site.
 */
export function clientelaBand(regard, seated) {
  const n = regard | 0;
  if (n >= JOIN_AT) return seated ? 2 : 1;
  if (n >= LEAN_JOIN) return 1;
  if (n <= LEAVE_AT) return -2;
  if (n <= LEAN_LEAVE) return -1;
  return 0;
}

export function isClient(site) {
  return !!(site && site.liege === 'you');
}

/**
 * v6.96 — THEY DO NOT WAIT FOR YOU TO SIT DOWN.
 *
 * A follower with rank may claim a hall as YOUR tenant the moment you
 * hit Y — faster than the cavalier finishes the greeting. The town
 * still holds of the riding; the rank resolver counts a tenant town
 * as a client, so the aggregate Great Game standing is the same.
 */
export const TENANT_LINES = [
  '{name} is already at the table. "{town} holds of you," they say, before you have sat down.',
  '{name} does not wait for the greeting. The hall is yours — as their tenant.',
  'You were still taking off your gloves. {name} had the writ named.',
];

export function followerRankWeight(c) {
  if (!c || c.alive === false) return 0;
  let n = c.rung | 0;
  if (c.kind === 'lord' || c.job === 'lord') n += 4;
  if (c.promoted || /_p$/.test(c.id || '')) n += 2;
  if (c.called) n += 1;
  if (c.peerTitle) n += 2;
  return n;
}

export function isRankedFollower(c) {
  return followerRankWeight(c) >= 2;
}

function mix32(s) {
  let h = (s >>> 0) || 1;
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * Who jumps in, or null. Pure. Highest rank goes first; chance scales
 * with their weight. Already-yours halls are left alone.
 */
export function tenantSnatch(party, site, seed) {
  if (!site || isClient(site) || site.kind !== 'city') return null;
  const ranked = (party || []).filter(isRankedFollower);
  if (!ranked.length) return null;
  ranked.sort((a, b) => followerRankWeight(b) - followerRankWeight(a));
  const who = ranked[0];
  const chance = Math.min(55, 10 + followerRankWeight(who) * 7);
  let h = mix32((seed | 0) ^ (((site.x | 0) * 31 + (site.y | 0) * 17) >>> 0));
  const key = String(who.id || who.name || '');
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  if ((h % 100) >= chance) return null;
  const line = TENANT_LINES[(h >>> 8) % TENANT_LINES.length]
    .replace('{name}', who.name || 'your officer')
    .replace('{town}', site.name || 'the town');
  return { who, line, chance };
}

export function canFlip(site) {
  return !!(site && site.kind === 'city' && site.faction);
}

export function playerHouse(ascent) {
  if (!ascent) return null;
  const held = !!(ascent.holdings && ascent.holdings.length);
  const towns = !!(ascent.clients && ascent.clients.length);
  if (!held && !ascent.emperor && !towns) return null;
  return {
    id: 'you',
    name: ascent.houseName || 'a hedge riding',
    arms: ascent.arms || null,
  };
}

/**
 * Advance lean → join / leave from current regard.
 * Returns { event, line } or null. Mutates site.
 */
export function tickAllegiance(site, ascent, sway) {
  if (!canFlip(site)) return null;
  if (!site.homeFaction) site.homeFaction = site.faction;
  const n = site.regard | 0;
  const yours = isClient(site);
  const canSway = sway == null
    ? !!(ascent && ((ascent.holdings && ascent.holdings.length) || ascent.emperor || (ascent.clients && ascent.clients.length)))
    : !!sway;
  const house = playerHouse(ascent) || (canSway && ascent
    ? { id: 'you', name: ascent.houseName || 'a hedge riding', arms: ascent.arms || null }
    : null);
  const name = site.name || (site.faction && site.faction.name) || 'the town';

  if (!yours) {
    if (n >= JOIN_AT && site.lean === 'join') {
      if (!canSway || !house) {
        return { event: 'lean-join', line: `${name} is well disposed. A town does not come over to a riding that small.` };
      }
      if (ascent && !ascent.houseName) ascent.houseName = house.name;
      site.liege = 'you';
      site.lean = null;
      site.faction = house;
      return { event: 'join', line: `${name} comes over. The writ on the gate is yours.` };
    }
    if (n >= LEAN_JOIN && site.lean !== 'join') {
      site.lean = 'join';
      site.leanGiftDay = -1;
      return { event: 'lean-join', line: canSway
        ? `${name} is talking about your writ. They have not come over. Not yet.`
        : `${name} is well disposed. They have not asked anything of you.` };
    }
    if (n < LEAN_JOIN && site.lean === 'join') {
      site.lean = null;
      return { event: 'unlean', line: `${name} has stopped talking about your writ.` };
    }
    return null;
  }

  // Yours.
  if (n <= LEAVE_AT && site.lean === 'leave') {
    const home = site.homeFaction || site.faction;
    site.liege = null;
    site.lean = null;
    site.faction = home;
    return { event: 'leave', line: `${name} takes your arms down. They have gone back.` };
  }
  if (n <= LEAN_LEAVE && site.lean !== 'leave') {
    site.lean = 'leave';
    site.leanGiftDay = -1;
    return { event: 'lean-leave', line: `${name} is talking about the old lord. The gate has not changed. Not yet.` };
  }
  if (n > LEAN_LEAVE && site.lean === 'leave') {
    site.lean = null;
    return { event: 'unlean', line: `${name} has stopped packing. They stay.` };
  }
  return null;
}

/**
 * While they are only THINKING of coming over they press a lesser gift —
 * not the writ, a purse. Once a March day. Inverse: they withhold.
 */
export function leanGiftDue(site, day) {
  if (!site || site.kind !== 'city') return null;
  const d = day | 0;
  if (site.lean === 'join') {
    if ((site.leanGiftDay | 0) === d) return null;
    site.leanGiftDay = d;
    const rot = Math.abs((site.regard | 0) + (site.x | 0) + d) % 3;
    if (rot === 0) return { kind: 'essence', n: 2, line: 'They have not come over. They send two essence ahead of the thought.' };
    if (rot === 1) return { kind: 'coin', n: 4, line: 'Four coin, pressed into your hand. The gate is still theirs.' };
    return { kind: 'item', line: 'A small thing from the hall, not the hall itself.' };
  }
  if (site.lean === 'leave') {
    if ((site.leanGiftDay | 0) === d) return { kind: 'withhold', n: 0, line: '' };
    site.leanGiftDay = d;
    return { kind: 'withhold', n: 0, line: 'The larder is closed. They are packing, not giving.' };
  }
  return null;
}

/** Essence + coin at two-for-one. The Guild still prefers essence. */
export function purseOf(g) {
  return (g.essence | 0) + Math.floor((g.coin | 0) / 2);
}

/** Rich enough that a hall will discuss a sale. */
export function isWealthy(g) {
  return (g.essence | 0) >= 36 || purseOf(g) >= 48;
}

export function spendPurse(g, need) {
  let left = need | 0;
  if (left <= 0) return true;
  const takeE = Math.min(g.essence | 0, left);
  left -= takeE;
  const takeC = left * 2;
  if ((g.coin | 0) < takeC) return false;
  g.essence = (g.essence | 0) - takeE;
  g.coin = (g.coin | 0) - takeC;
  return true;
}

/**
 * How a hall takes gold. Twin of go/regard.go.
 * Nine tempers, nine landings. A heavy purse usually buys the gate.
 * Two in a hundred are insulted by any offer and always draw.
 *
 * Landings, warm to cold:
 *   join-warm  eager, the gate is glad
 *   join       bought
 *   join-cold  bought, and they resent it
 *   lean       keep the gold, do not flip the writ
 *   haggle     gold back, they name more
 *   refuse     gold back, no offence
 *   refuse-cold gold back, they think less of you
 *   insult     gold back, the hall turns, no riders
 *   attack     gold back, they draw
 */
export const BRIBE_VERDICTS = [
  'join-warm', 'join', 'join-cold', 'lean', 'haggle',
  'refuse', 'refuse-cold', 'insult', 'attack',
];

export const BRIBE_TEMPERS = [
  { id: 'venal', until: 16 },
  { id: 'mercenary', until: 32 },
  { id: 'practical', until: 50 },
  { id: 'ordinary', until: 66 },
  { id: 'cautious', until: 78 },
  { id: 'proud', until: 88 },
  { id: 'honour', until: 94 },
  { id: 'scrupulous', until: 98 },
  { id: 'insane', until: 100 },
];

// Cumulative cutoffs per landing, mid then huge. 100 falls to attack.
const BRIBE_BANDS = {
  venal:      { mid: [72, 90, 95, 97, 98, 99, 99, 99], huge: [90, 98, 99, 99, 99, 99, 99, 99] },
  mercenary:  { mid: [50, 82, 90, 94, 96, 98, 99, 99], huge: [78, 95, 98, 99, 99, 99, 99, 99] },
  practical:  { mid: [28, 64, 78, 86, 90, 96, 98, 99], huge: [55, 88, 94, 97, 98, 99, 99, 99] },
  ordinary:   { mid: [14, 48, 66, 78, 84, 94, 97, 99], huge: [36, 78, 90, 94, 96, 98, 99, 99] },
  cautious:   { mid: [6, 28, 44, 62, 74, 90, 96, 98], huge: [18, 58, 76, 86, 90, 96, 98, 99] },
  proud:      { mid: [2, 16, 30, 46, 58, 78, 88, 94], huge: [8, 42, 64, 76, 82, 92, 96, 98] },
  honour:     { mid: [0, 6, 14, 28, 40, 70, 84, 94], huge: [2, 22, 40, 55, 64, 86, 93, 97] },
  scrupulous: { mid: [0, 2, 6, 14, 24, 58, 78, 92], huge: [0, 8, 18, 32, 44, 78, 90, 96] },
  insane:     { mid: [0, 0, 0, 0, 0, 0, 0, 0], huge: [0, 0, 0, 0, 0, 0, 0, 0] },
};

/**
 * V1186_UNPROMISED — `lean` steps the hashed temper one rung: -1 toward venal
 * (a hall known greedy), +1 toward scrupulous (a hall known just or proud).
 * An insane hall never steps. With no lean the hash alone decides, as before.
 */
export function bribeTemper(site, lean = 0) {
  const key = `${(site && site.name) || ''}|${(site && site.x) | 0}|${(site && site.y) | 0}|${(site && site.faction && site.faction.id) || ''}`;
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const r = h % 100;
  let idx = BRIBE_TEMPERS.length - 1;
  for (let i = 0; i < BRIBE_TEMPERS.length; i++) {
    if (r < BRIBE_TEMPERS[i].until) { idx = i; break; }
  }
  if (lean && BRIBE_TEMPERS[idx].id !== 'insane') {
    idx = Math.max(0, Math.min(BRIBE_TEMPERS.length - 2, idx + (lean > 0 ? 1 : -1)));
  }
  return { id: BRIBE_TEMPERS[idx].id, roll: r };
}

/** huge = twice the listed price on the table. */
export function bribeVerdict(temper, size, salt) {
  const id = (temper && temper.id) || 'ordinary';
  const bands = (BRIBE_BANDS[id] || BRIBE_BANDS.ordinary)[size === 'huge' ? 'huge' : 'mid'];
  const roll = (salt >>> 0) % 100;
  for (let i = 0; i < bands.length; i++) {
    if (roll < bands[i]) return BRIBE_VERDICTS[i];
  }
  return 'attack';
}

/**
 * v6.81 — A LORD AT THE GATE IS THE WRIT.
 * v6.82 — A SEAT WEIGHS A YOUNG WRIT.
 * v6.93 — A LORD IS A WEIGHT, NOT A TRUMP.
 *
 * A cavalier demanding a town alone is a low chance — haughty, and the
 * hall knows it. A sworn lord whose composition is not odious to that
 * town is a huge weight toward Yes, especially when the hall is
 * NEUTRAL. A lord the town's politics already hate is not enough, and
 * may be worse than going alone. The Great Game standing still tilts
 * the cutoff. None draw; a stall is lean.
 *
 * DEMAND_JOIN: no oath. Rows green (0 established, 1 settling, 2 novice).
 * Columns scale (0 chapter, 1 town, 2 seat, 3 capital).
 * Twin of go/regard.go.
 */
export const PRESS_SCALE = { chapter: 0, town: 1, seat: 2, capital: 3 };
export const PRESS_SCALE_NAME = ['chapter house', 'town', 'seat', 'capital'];
export const DEMAND_JOIN = [
  [40, 26, 18, 12],
  [28, 18, 12, 8],
  [20, 12, 8, 6],
];
/** Kept as the 3-arg shortcut: a plain (not odious) oath, no Game tilt. */
export const LORD_PRESS_JOIN = [
  [90, 76, 68, 62],
  [78, 68, 62, 58],
  [70, 62, 58, 56],
];
export const LORD_WEIGHT = 50;
export const LORD_KIN_EXTRA = 8;
export const ODIOUS_PENALTY = 28;
export const FEUD_KIND = 'at feud with';

/** How large the hall is, for the oath table. A house town is a seat. */
export function pressScaleOf(site) {
  if (!site) return PRESS_SCALE.town;
  if (site.isCapital || site.size === 'capital') return PRESS_SCALE.capital;
  if (site.size === 'seat' || site.kind === 'city') return PRESS_SCALE.seat;
  if (site.size === 'town' || (site.population | 0) >= 2) return PRESS_SCALE.town;
  return PRESS_SCALE.chapter;
}

function swornHits(s, withId, withName) {
  if (!s) return false;
  const id = String(s.id || s.lordId || '');
  const name = String(s.name || '');
  const wid = withId != null ? String(withId) : '';
  const wnm = withName != null ? String(withName) : '';
  if (wid && (id === wid || name === wid)) return true;
  if (wnm && (name === wnm || id === wnm)) return true;
  if (wnm && name && houseMatch(name, { id: wid, name: wnm })) return true;
  return false;
}

function relsOf(fac) {
  return (fac && fac.relations) || [];
}

/**
 * How the sworn retinue sits with this hall.
 *   1 kin     same house, or married / cadet / sworn to them
 *   0 plain   no association — a neutral town, the usual case
 *  -1 odious  at feud with the town's house, or with its natal house
 *
 * One hated lord in the composition is enough. Twin of go/regard.go PressFit.
 */
export function pressFit(sworn, site, greatGame) {
  const list = sworn || [];
  if (!list.length) return { fit: 0, why: 'none', odious: 0, kin: 0 };
  const town = site && (site.faction || site.homeFaction);
  const home = site && site.homeFaction;
  const lords = (greatGame && greatGame.lords) || [];
  const facOf = (s) => {
    const lord = lords.find((l) => l && (l.id === (s.id || s.lordId) || l.name === s.name));
    return (lord && lord.faction) || null;
  };
  let odious = 0, kin = 0;
  for (const s of list) {
    if (!s) continue;
    const sf = facOf(s);
    const bags = [town, home, sf].filter(Boolean);
    let hated = false;
    let allied = false;
    for (const fac of bags) {
      for (const r of relsOf(fac)) {
        if (!r) continue;
        const hits = swornHits(s, r.with, r.withName)
          || (sf && (sf.id === r.with || sf.name === r.withName));
        if (!hits) continue;
        if (r.kind === FEUD_KIND) hated = true;
        else allied = true;
      }
    }
    if (town && (town.id === (s.id || s.lordId) || town.name === s.name)) allied = true;
    if (home && (home.id === (s.id || s.lordId) || home.name === s.name)) allied = true;
    if (hated) odious += 1;
    else if (allied) kin += 1;
  }
  if (odious) return { fit: -1, why: 'odious', odious, kin };
  if (kin) return { fit: 1, why: 'kin', odious: 0, kin };
  return { fit: 0, why: 'plain', odious: 0, kin: 0 };
}

/**
 * v9.44 — THE HOUSE'S CLOUT, as points on the press.
 *
 * Was the MAX of power, lands and clients (+ a little host), so a baron's
 * lands added nothing his power did not already say, and the whole of it
 * capped at 18. Douglas: lands held must be recognized at their proper
 * weight, faction size must raise the chance "by the Right Amount", and a
 * missing bodyguard must never be the lock. So clout is a SUM of five
 * parts, each capped so no single one runs away, the retinue ONE of them:
 *
 *   lands     6 a parcel held, to 16   (the claim itself)
 *   clients   3 a client town, to 8    (towns already come over)
 *   power     1 per 6, to 10           (the house's sheet)
 *   sworn     1 per 10 sworn power, to 6
 *   host      1 per 4 in the host, to 6 (bodyguard, retinue, muster)
 *
 * Total capped at PRESS_CLOUT_MAX; the cut itself at PRESS_CUT_MAX, so even
 * an almost-Emperor's press is likelier, never certain.
 */
export const PRESS_CLOUT_MAX = 36;
export const PRESS_CUT_MAX = 95;
export const ODIOUS_CLOUT_MAX = 8;
export function pressClout(ascent, host) {
  const as = ascent || {};
  const swornPower = (as.swornLords || []).reduce((n, s) => n + ((s && s.power) | 0), 0);
  const parts = {
    lands: Math.min(16, ((as.holdings || []).length) * 6),
    clients: Math.min(8, ((as.clients || []).length) * 3),
    power: Math.min(10, Math.floor((as.power | 0) / 6)),
    sworn: Math.min(6, Math.floor(swornPower / 10)),
    host: Math.min(6, Math.floor((host | 0) / 4)),
  };
  const total = Math.min(PRESS_CLOUT_MAX,
    parts.lands + parts.clients + parts.power + parts.sworn + parts.host);
  return { total, parts };
}

/** The Great Game standing, as points on the press (see pressClout). */
export function pressGameTilt(ascent, host) {
  return pressClout(ascent, host).total;
}

/**
 * Join cutoff out of 100.
 * `extra`: { sworn, fit, game }. A 3-arg call is a plain oath, no Game tilt.
 */
export function lordPressJoinAt(green, scale, regard, extra) {
  const g = Math.max(0, Math.min(2, green | 0));
  const s = Math.max(0, Math.min(3, scale | 0));
  const ex = extra || {};
  const sworn = ex.sworn !== false;
  const fit = ex.fit | 0;
  // v9.44 — clout counts in full, except behind an odious oath: a hall that
  // hates the lord you brought is not talked round by the size of your house.
  const game = Math.max(0, Math.min(sworn && fit < 0 ? ODIOUS_CLOUT_MAX : PRESS_CLOUT_MAX, ex.game | 0));
  let cut = DEMAND_JOIN[g][s] | 0;
  if (sworn) {
    if (fit < 0) cut = Math.max(1, cut - ODIOUS_PENALTY);
    else cut += LORD_WEIGHT + (fit > 0 ? LORD_KIN_EXTRA : 0);
  }
  cut += Math.max(-12, Math.min(8, regard | 0));
  cut += game;
  return Math.max(1, Math.min(PRESS_CUT_MAX, cut));
}

export function lordPressVerdict(salt, green, scale, regard, extra) {
  const cut = lordPressJoinAt(green, scale, regard, extra);
  const roll = (salt >>> 0) % 100;
  if (roll >= cut) return 'lean';
  const warmAt = Math.max(0, cut - 7);
  const joinAt = Math.max(warmAt, cut - 1);
  if (roll < warmAt) return 'join-warm';
  if (roll < joinAt) return 'join';
  return 'join-cold';
}

/**
 * Gold, or the writ. `ctx` is { green, scale, regard, fit, game }.
 * A sworn oath uses the lord table (fit and Game included). A demand
 * without an oath uses the same table with sworn:false. Gold without
 * an oath still uses the temper bands, including insane halls that draw.
 */
export function townPressVerdict(temper, size, salt, sworn, ctx) {
  if (sworn) {
    return lordPressVerdict(salt,
      ctx && ctx.green, ctx && ctx.scale, ctx && ctx.regard, ctx);
  }
  if (ctx && ctx.demand) {
    return lordPressVerdict(salt,
      ctx.green, ctx.scale, ctx.regard, Object.assign({}, ctx, { sworn: false }));
  }
  return bribeVerdict(temper, size, salt);
}

// ---------------------------------------------------------------------------
// v7.01 — THE ESSENCE LADDER
// ---------------------------------------------------------------------------

/** Base ask for the first essence gift at a gate — the old flat price. */
export const ESSENCE_GIFT_BASE = 4;

/**
 * v7.01 — WHAT THE HALL ASKS FOR ESSENCE, AGAIN.
 *
 * The old gate gift was a flat 4 forever, so the gate was a vending
 * machine: favour at a fixed exchange rate, and no amount of essence
 * could ever take a hall. Now the ask climbs +50% each time, rounded
 * up — 4, 6, 9, 14, 21, 32, 48 — until the sum laid on the table
 * crosses the hall's price and the hall comes over outright.
 * Pure: count in, ask out.
 */
export function essenceAsk(n) {
  let ask = ESSENCE_GIFT_BASE;
  for (let i = 0; i < Math.max(0, n | 0); i++) ask = Math.ceil(ask * 1.5);
  return ask;
}

/** A lord's price in essence, rated by their standing on the board. */
export function essenceLordPrice(lord) {
  return Math.ceil(Math.max(6, ((lord && lord.power) | 0) || 8) * 1.5);
}

/** True when the essence laid on the table has bought the hall outright. */
export function essenceTakes(paid, price) {
  return price != null && ((price | 0) > 0) && ((paid | 0) >= (price | 0));
}

/** Price in essence-equivalent to buy a house town outright. */
export function townPrice(site) {
  if (!site || (site.kind !== 'city' && site.kind !== 'town') || isClient(site)) return null;
  if ((site.bribeAsk | 0) > 0) return site.bribeAsk | 0;
  if (site.lean === 'join') return 16;
  if ((site.regard | 0) < 0 || site.lean === 'leave') return 32;
  return 24;
}

/** Price to buy a plane sitting. The third is cheaper — that is House Major. */
export function planePrice(ascent, site) {
  if (site && (site.bribeAsk | 0) > 0) return site.bribeAsk | 0;
  if (site && site.faction && (site.faction.bribeAsk | 0) > 0) return site.faction.bribeAsk | 0;
  const n = (ascent && ascent.holdings && ascent.holdings.length) | 0;
  if (n === 0) return 48;
  if (n === 1) return 36;
  if (n === 2) return 28;
  return 40;
}

export function folkLean(f, seated) {
  if (!f || f.kind === 'lord') return null;
  if (f.retained) {
    if ((f.grudge | 0) >= 4) return { event: 'leave', line: `${f.name} takes their leave. The road is theirs again.` };
    if ((f.grudge | 0) >= 2) return { event: 'lean-leave', line: `${f.name} has started talking about the road again.` };
    return null;
  }
  if ((f.impressed | 0) >= 4 && (f.grudge | 0) < 2) {
    if (!seated) return null;
    return { event: 'lean-join', line: `${f.name} is thinking of your writ.` };
  }
  return null;
}

/**
 * A nest, a war-band, or a red column of revenge.
 * v10.99 — a nest clear is gratitude. `skip` drops the column's own town.
 * nest +5 clears grateful and the lean. revenge +3 clears grateful.
 * A band is the road's old slay, and does not by itself make a town grateful.
 */
export function noteClearance(march, x, y, how, skip) {
  const towns = nearbyTowns(march, x, y, 9);
  const delta = how === 'nest' ? 5 : how === 'revenge' ? 3 : how === 'band' ? 2 : 0;
  const marked = [];
  for (const t of towns) {
    if (typeof skip === 'function' && skip(t)) continue;
    addRegard(t, delta);
    if (!t.deeds) t.deeds = [];
    t.deeds.push(how);
    marked.push(t);
  }
  return { towns: marked, delta };
}

/** Credit every nearby town. `how` is slay / pay / fail / return / keep. */
export function noteRoadDeed(march, x, y, how) {
  const towns = nearbyTowns(march, x, y, 9);
  const delta = how === 'slay' ? 2 : how === 'pay' ? 1 : how === 'fail' ? -1 : how === 'return' ? 3 : how === 'keep' ? -2 : 0;
  const marked = [];
  for (const t of towns) {
    addRegard(t, delta);
    if (!t.deeds) t.deeds = [];
    t.deeds.push(how);
    marked.push(t);
  }
  return { towns: marked, delta };
}

export function regardMood(site, march) {
  const n = site ? (site.regard | 0) : 0;
  const threat = openThreatInRealm(march, site);
  if (threat && n <= 0) return { id: 'watched', n, threat };
  if (n >= 3) return { id: 'grateful', n, threat };
  if (n >= 1) return { id: 'warm', n, threat };
  if (n <= -3) return { id: 'cold', n, threat };
  if (n < 0) return { id: 'wary', n, threat };
  return { id: 'plain', n, threat };
}

export function regardLine(site, march, seated) {
  const name = (site && (site.name || (site.faction && site.faction.name))) || 'the town';
  if (isClient(site) && site.lean === 'leave') {
    return `${name} is yours, and talking about the old lord.`;
  }
  if (isClient(site)) {
    return `${name} rides under you. The gate bears your arms.`;
  }
  if (site && site.lean === 'join') {
    return seated
      ? `${name} is talking about your writ. They have not come over.`
      : `${name} is well disposed.`;
  }
  const m = regardMood(site, march);
  switch (m.id) {
    case 'watched':
      return `The road to ${name} is still watched. They have not forgotten.`;
    case 'grateful':
      return `${name} is grateful. The thing on their road is gone, and they say so.`;
    case 'warm':
      return `${name} has heard what you did on the road.`;
    case 'cold':
      return `${name} has not forgiven the road. The welcome is thin.`;
    case 'wary':
      return `${name} received you, and counted what you did not do.`;
    default:
      return '';
  }
}

export function impressNearby(folk, x, y, amount, reason) {
  if (!folk || !folk.length) return 0;
  let n = 0;
  for (const f of folk) {
    if (f.retained) continue;
    const d = Math.max(Math.abs((f.x | 0) - x), Math.abs((f.y | 0) - y));
    if (d > 7) continue;
    f.impressed = (f.impressed | 0) + amount;
    if (reason) f.sawDeed = reason;
    n++;
  }
  return n;
}

export function sourNearby(folk, x, y, amount, reason) {
  if (!folk || !folk.length) return 0;
  let n = 0;
  for (const f of folk) {
    if (f.retained) continue;
    const d = Math.max(Math.abs((f.x | 0) - x), Math.abs((f.y | 0) - y));
    if (d > 7) continue;
    f.grudge = (f.grudge | 0) + amount;
    if (reason) f.sawDeed = reason;
    n++;
  }
  return n;
}

/**
 * Who likes this deed, and who does not. Twin of go/regard.go NoticeSign.
 *  +1 impressed, −1 grudging, 0 indifferent.
 */
export function folkSign(f, deed) {
  if (!f || !deed) return 0;
  const kind = deed.kind || '';
  const glory = kind === 'feat' || kind === 'errand-kept' || kind === 'quest-kept';
  const fail = kind === 'errand-broke' || kind === 'quest-broke';
  if (!glory && !fail) return 0;
  if (f.kind === 'rival') return glory ? -1 : 1;
  if (f.kind === 'lord') {
    const word = HOUSE_WORDS[f.house];
    const theirs = !!(deed.house && (
      houseMatch(deed.house, { name: word, id: String(f.house) })
      || houseMatch(deed.house, { name: f.name, id: f.id })
    ));
    if (theirs) return glory ? 1 : -1;
    if (f.covetous && glory) return -1;
    return glory ? 1 : -1;
  }
  return glory ? 1 : -1;
}

/**
 * Folk and towns notice a feat, a finished errand, or a kept/broken promise.
 * Nearby people take a side. Towns move regard. Inverse of every courtesy.
 */
export function noticeDeed(folk, march, x, y, deed) {
  if (!deed) return { warmed: 0, cooled: 0, towns: [], townDelta: 0 };
  const amount = Math.max(1, deed.amount | 0);
  const reason = deed.reason || deed.kind;
  let warmed = 0;
  let cooled = 0;
  for (const f of folk || []) {
    if (f.retained) continue;
    const d = Math.max(Math.abs((f.x | 0) - x), Math.abs((f.y | 0) - y));
    if (d > 8) continue;
    const s = folkSign(f, deed);
    if (s > 0) {
      f.impressed = (f.impressed | 0) + amount;
      f.sawDeed = reason;
      warmed += 1;
    } else if (s < 0) {
      f.grudge = (f.grudge | 0) + amount;
      f.sawDeed = reason;
      cooled += 1;
    }
  }
  const townDelta = deed.kind === 'feat' ? 1
    : (deed.kind === 'errand-kept' || deed.kind === 'quest-kept') ? 2
    : (deed.kind === 'errand-broke' || deed.kind === 'quest-broke') ? -2
    : 0;
  const towns = nearbyTowns(march, x, y, 9);
  if (townDelta) {
    for (const t of towns) addRegard(t, townDelta);
  }
  return { warmed, cooled, towns, townDelta };
}

/**
 * Twin of go/regard.go NoticeAct. What the road DOES, not how it feels.
 * purse / join / power advance you. posse / seize / bounty come for you.
 */
export function noticeAct(deed, out, seated) {
  const kind = (deed && deed.kind) || '';
  const glory = kind === 'feat' || kind === 'errand-kept' || kind === 'quest-kept';
  const fail = kind === 'errand-broke' || kind === 'quest-broke';
  const warmed = (out && out.warmed) | 0;
  const cooled = (out && out.cooled) | 0;
  return {
    purse: glory,
    join: glory && warmed > 0,
    power: !!(glory && seated),
    posse: fail || (glory && cooled >= 2),
    seize: !!(seated && (fail || (glory && cooled >= 2))),
    bounty: fail || (glory && cooled >= 1),
    defer: !!(deed && deed.defer),
  };
}

export function noticeLine(out, deed) {
  if (!out) return '';
  const both = (out.warmed | 0) > 0 && (out.cooled | 0) > 0;
  if (both) return 'The folk noticed. Not all of them kindly.';
  if ((out.warmed | 0) > 0) {
    if (deed && deed.kind === 'feat') return 'Word of the saddle is already on the road.';
    if (deed && (deed.kind === 'errand-kept' || deed.kind === 'quest-kept')) {
      return 'They saw you keep your word.';
    }
    return 'The folk noticed, and they are well disposed.';
  }
  if ((out.cooled | 0) > 0) {
    if (deed && (deed.kind === 'errand-broke' || deed.kind === 'quest-broke')) {
      return 'Someone on this road heard the date pass.';
    }
    return 'Someone on this plane did not want to hear that.';
  }
  if ((out.towns || []).length && out.townDelta) {
    return out.townDelta > 0
      ? 'A hall nearby will have heard.'
      : 'A hall nearby will have heard, and not kindly.';
  }
  return '';
}

/**
 * v10.84 — a toll-warden is what the red stone does.
 *
 * The red ☗ on a March is not a beast with a missing bestiary entry. A house
 * posts it on a stretch its writ still runs. It shuts the tile. The same three
 * numbers the resolvers already use are the whole story: a toll in essence,
 * a mount speed that rides it down, and a set-to whose charge is the kernel's.
 * Hover, look, and the fight read this account. Nothing here is a second rule.
 */
export function guardianRiderFrom(mount, spellPow, essence) {
  const raw = mount && mount.momMax;
  const mom = raw | 0;
  return {
    mom,
    fightMom: raw ? mom : 5,
    spellPow,
    essence: essence | 0,
  };
}

export function guardianSetTo(fightMom, spellPow, threshold) {
  const momentum = fightMom | 0;
  const pow = spellPow || 1;
  const need = ((threshold | 0) || 5) * 3;
  const dmg = KERNEL.charge_damage(momentum, pow, 1, 0);
  const clears = dmg >= need;
  const hurt = Math.max(2, need - dmg);
  return { momentum, pow, need, dmg, clears, hurt };
}

export function guardianAccount(march, guardian, rider, opts = null) {
  const g = guardian || {};
  const post = opts && opts.post ? opts.post : null;   // V1248_WARDEN_POSTS
  const toll = post && post.toll != null ? (post.toll | 0) : (g.toll | 0);
  const threshold = g.threshold | 0;
  const towns = nearbyTowns(march, g.x | 0, g.y | 0, 9);
  const town = towns[0] || null;
  const townLabel = town
    ? (town.name || (town.faction && town.faction.name) || 'the nearest town')
    : null;
  const rideMom = rider && rider.mom != null ? rider.mom | 0 : null;
  const fightMom = rider && rider.fightMom != null ? rider.fightMom | 0 : rideMom;
  const essence = rider && rider.essence != null ? rider.essence | 0 : null;
  const setTo = fightMom == null ? null : guardianSetTo(fightMom, rider && rider.spellPow, threshold);
  const canRide = rideMom != null && rideMom >= threshold;
  const canPay = essence != null && essence >= toll;
  const title = (post && post.holder === 'nest')
    ? `${post.species || 'beast'} toll-post`
    : (townLabel ? `toll-warden of ${townLabel}` : 'toll-warden of the open road');
  const brief = `☗ ${title.charAt(0).toUpperCase()}${title.slice(1)}.`;
  const posted = (post && post.holder === 'nest')
    ? `A nearby nest mans this red toll-post (${post.garrisonDesc}). The tile stays shut until you deal with them.`
    : (townLabel
      ? `${townLabel} posts this red warden on the stretch its writ still runs${post ? ` (${post.garrisonDesc})` : ''}. The tile stays shut until you deal with them.`
      : `No hall within hearing claims this stretch${post ? ` (${post.garrisonDesc})` : ''}. The red warden still shuts the tile.`);
  // v10.84 — the hover names the branch you are on. Ride beats pay, as the resolver does.
  let passage;
  if (rideMom == null) {
    passage = `They take ${toll} essence and step aside, or a mount of speed ${threshold} or better rides them down.`;
  } else if (canRide) {
    passage = `Riding onto them tramples the warden: your mount is speed ${rideMom}, and ${threshold} is enough. Had you been slower, the toll would be ${toll} essence.`;
  } else if (canPay) {
    passage = `You hold ${essence} essence. They take ${toll} and step aside. A mount of speed ${threshold} would ride them down; yours is ${rideMom}.`;
  } else {
    passage = `They want ${toll} essence or a mount of speed ${threshold}. Yours is speed ${rideMom} and you hold ${essence}. Neither opens the tile. Go around, or set to.`;
  }
  const fight = (post && post.isMiniSiege)
    ? `F storms the toll-post (mini-siege: ${post.fortKindId}, ${post.garrisonDesc}, ${post.limit}s clock; your mount's momentum drives the opening shock).`
    : (!setTo
      ? `F sets to. The charge must clear ${((threshold | 0) || 5) * 3}. A short charge throws you and they stay.`
      : setTo.clears
        ? `F sets to. Your charge is ${setTo.dmg}, and ${setTo.need} breaks them.`
        : `F sets to. Your charge is ${setTo.dmg}; ${setTo.need} breaks them. Short, they throw you for ${setTo.hurt} and stay.`);
  const hearing = !towns.length
    ? 'No hall is close enough to hear. The tile is still shut.'
    : towns.length === 1
      ? `${townLabel} hears what you do. Clearing the road is remembered. Buying it is noted. Failing it is not forgotten.`
      : `${towns.length} halls are within hearing, ${townLabel} nearest. Clearing the road is remembered. Buying it is noted. Failing it is not forgotten.`;
  const lines = [posted, passage, fight, hearing];
  return {
    title, brief, detail: lines.join(' '), lines,
    toll, threshold, townLabel, canRide, canPay, setTo,
    post,
    blocked: passage,
  };
}

export function selfCheck() {
  const problems = [];
  const tally = (green, scale, extra) => {
    let joins = 0, leans = 0, other = 0;
    for (let s = 0; s < 100; s++) {
      const v = lordPressVerdict(s, green, scale, 0, extra);
      if (v === 'join' || v === 'join-warm' || v === 'join-cold') joins += 1;
      else if (v === 'lean') leans += 1;
      else other += 1;
    }
    return { joins, leans, other };
  };
  const established = tally(0, 0);
  if (established.joins < 85) {
    problems.push(`an established oath at a chapter joined only ${established.joins}/100`);
  }
  if (established.other) {
    problems.push('a sworn lord\'s press must not refuse, insult, or draw');
  }
  const demandSeat = lordPressJoinAt(2, 2, 0, { sworn: false });
  const lordSeat = lordPressJoinAt(2, 2, 0, { sworn: true, fit: 0 });
  if (!(lordSeat >= demandSeat + 40)) {
    problems.push(`a lord at a neutral seat was not a huge Yes (${lordSeat} vs demand ${demandSeat})`);
  }
  const odiousSeat = lordPressJoinAt(0, 2, 0, { sworn: true, fit: -1 });
  const demandEstSeat = lordPressJoinAt(0, 2, 0, { sworn: false });
  if (!(odiousSeat <= demandEstSeat)) {
    problems.push('an odious lord still beat demanding the seat alone');
  }
  if (odiousSeat > 20) {
    problems.push(`an odious lord at a seat was still likely: ${odiousSeat}`);
  }
  const noviceSeat = tally(2, 2);
  if (noviceSeat.other) {
    problems.push('a seat must not draw on a young writ; it stalls');
  }
  if (noviceSeat.joins !== lordSeat) {
    problems.push(`a green novice at a seat joined ${noviceSeat.joins}/100 — want ${lordSeat}`);
  }
  const kin = lordPressJoinAt(2, 2, 0, { sworn: true, fit: 1 });
  if (!(kin > lordSeat)) problems.push('kin of the hall was not warmer than a stranger oath');
  const game = lordPressJoinAt(2, 2, 0, { sworn: true, fit: 0, game: 8 });
  if (!(game > lordSeat)) problems.push('the Great Game standing did not tilt the press');
  {
    const feudTown = {
      faction: { id: 'them', name: 'House Them',
        relations: [{ kind: FEUD_KIND, with: 'h', withName: 'Hesk' }] },
    };
    const fit = pressFit([{ id: 'h', name: 'Hesk' }], feudTown, null);
    if (fit.fit !== -1) problems.push('a feud with the sworn lord was not odious');
    const plain = pressFit([{ id: 'h', name: 'Hesk' }],
      { faction: { id: 'them', name: 'House Them' } }, null);
    if (plain.fit !== 0) problems.push('a stranger oath at a neutral hall was not plain');
    const same = pressFit([{ id: 'them', name: 'House Them' }],
      { faction: { id: 'them', name: 'House Them' } }, null);
    if (same.fit !== 1) problems.push('the town\'s own lord was not kin');
  }
  if (pressScaleOf({ kind: 'city' }) !== PRESS_SCALE.seat) {
    problems.push('a house town is not a seat on the press table');
  }
  if (pressScaleOf({ isCapital: true }) !== PRESS_SCALE.capital) {
    problems.push('a capital is not a capital on the press table');
  }
  if (townPressVerdict({ id: 'insane' }, 'huge', 0, true) === 'attack') {
    problems.push('an oath still let an insane hall draw');
  }
  if (townPressVerdict({ id: 'insane' }, 'huge', 0, false) !== 'attack') {
    problems.push('gold at an insane hall must still draw when no lord stands there');
  }
  const tiltBare = pressGameTilt({ power: 8, holdings: [{ }], swornLords: [] }, 2);
  const tiltHouse = pressGameTilt({
    power: 80, holdings: [{}, {}, {}, {}, {}],
    swornLords: [{ power: 80 }],
  }, 24);
  if (!(tiltHouse > tiltBare)) problems.push('a greater house did not weigh more on the press');
  // v9.44 — CLOUT BY THE RIGHT AMOUNT (Douglas, 2026-10-13).
  {
    const bare = lordPressJoinAt(2, 2, 0, { sworn: false });
    const baron = { power: 12, holdings: [{}], swornLords: [] };
    const baronAlone = lordPressJoinAt(2, 2, 0, { sworn: false, game: pressGameTilt(baron, 1) });
    if (!(baronAlone >= bare + 6)) problems.push(`a landed baron pressing alone weighed no more than a stranger (${baronAlone} vs ${bare})`);
    const house = { power: 44, holdings: [{}, {}, {}], clients: [{}], swornLords: [] };
    const houseAlone = lordPressJoinAt(0, 2, 0, { sworn: false, game: pressGameTilt(house, 1) });
    if (!(houseAlone >= 40)) problems.push(`a three-parcel house pressing a seat alone stood at only ${houseAlone}`);
    if (!(houseAlone > baronAlone)) problems.push('a larger house was not likelier than a baron');
    const great = { power: 400, holdings: new Array(30).fill({}), clients: new Array(30).fill({}), swornLords: [{ power: 900 }] };
    if (lordPressJoinAt(0, 0, 8, { sworn: true, fit: 1, game: pressGameTilt(great, 900) }) > PRESS_CUT_MAX) problems.push('an almost-Emperor\'s press became certain');
    const lone = pressClout(house, 0), guarded = pressClout(house, 24);
    if (!(guarded.total > lone.total)) problems.push('a retinue did not count at all');
    if (!(guarded.parts.host < guarded.total / 2)) problems.push('the retinue is more than half of a landed house\'s clout');
    const odious = lordPressJoinAt(0, 2, 0, { sworn: true, fit: -1, game: pressGameTilt(great, 900) });
    if (odious > 20) problems.push(`clout carried an odious oath to ${odious}`);
  }

  // v6.96 — A RANKED FOLLOWER MAY SNATCH THE HALL AS YOUR TENANT.
  {
    const site = { kind: 'city', name: 'Quickford', x: 3, y: 4, faction: { id: 'them' } };
    if (tenantSnatch([], site, 1)) problems.push('an empty riding snatched a hall');
    if (tenantSnatch([{ id: 'w', name: 'Walker', alive: true, rung: 0 }], site, 1)) {
      problems.push('a walker with no rank snatched a hall');
    }
    if (tenantSnatch([{ id: 's', name: 'Serj', alive: true, promoted: true }],
      { ...site, liege: 'you' }, 1)) {
      problems.push('they snatched a hall that was already yours');
    }
    const serj = { id: 's', name: 'Serj', alive: true, promoted: true, rung: 3 };
    let hits = 0;
    for (let s = 0; s < 200; s++) if (tenantSnatch([serj], site, s)) hits += 1;
    if (hits < 10 || hits > 140) problems.push(`a ranked snatch was not a chance: ${hits}/200`);
    const a = tenantSnatch([serj], site, 42);
    const b = tenantSnatch([serj], site, 42);
    if (!!a !== !!b || (a && a.who !== serj)) {
      problems.push('a tenant snatch re-rolled on a second look');
    }
    if (!isRankedFollower(serj)) problems.push('a promoted serjeant is not ranked');
    if (isRankedFollower({ id: 'w', alive: true, rung: 0 })) {
      problems.push('a walker counted as ranked');
    }
    // v7.01 — the essence ladder is pure and honest.
    const asks = [0, 1, 2, 3, 4, 5, 6].map((n) => essenceAsk(n));
    if (asks.join(',') !== '4,6,9,14,21,32,48') {
      problems.push(`the essence ladder drifted: ${asks.join(',')}`);
    }
    if (essenceAsk(-3) !== 4) problems.push('a negative gift count broke the ladder');
    if (essenceLordPrice({ power: 10 }) !== 15) problems.push('a power-10 lord was priced wrong');
    if (essenceLordPrice({ power: 2 }) !== 9) problems.push('a small lord was priced below the floor');
    if (essenceLordPrice(null) !== 12) problems.push('no lord at all priced wrong');
    if (essenceTakes(19, null) || essenceTakes(19, 0)) {
      problems.push('a hall with no price was taken by essence');
    }
    if (!essenceTakes(33, 32) || essenceTakes(31, 32)) {
      problems.push('the essence takeover threshold is not the price');
    }
  }
  // v10.84 — a toll-warden is what the red stone does
  {
    const march = {
      objects: [
        { kind: 'city', name: 'Hesk Ford', x: 4, y: 4, faction: { id: 'h', name: 'House Hesk' } },
        { kind: 'guardian', x: 5, y: 5, toll: 7, threshold: 4 },
      ],
    };
    const slow = guardianAccount(march, march.objects[1], guardianRiderFrom({ momMax: 3 }, 1, 2));
    const said = slow.brief + ' ' + slow.detail;
    if (!slow.lines || slow.lines.length < 4) problems.push('a toll-warden says too little');
    if (/undefined/i.test(said)) problems.push('a toll-warden tooltip has a hole');
    if (!said.includes('Hesk Ford') || !said.includes('7')) problems.push('the hover omits the town or the toll');
    if (slow.canRide || slow.canPay) problems.push('a slow, poor rider opened the tile');
    if (!slow.setTo || slow.setTo.need !== 12) problems.push('the set-to need drifted from threshold times 3');
    if (slow.setTo.dmg !== KERNEL.charge_damage(3, 1, 1, 0)) problems.push('the set-to charge is not the kernel charge');
    if (slow.setTo.hurt !== Math.max(2, 12 - slow.setTo.dmg)) problems.push('the throw is not the fight hurt');
    const fast = guardianAccount(march, march.objects[1], guardianRiderFrom({ momMax: 4 }, 1, 0));
    if (!fast.canRide) problems.push('speed equal to the threshold did not ride the warden down');
    const rich = guardianAccount(march, march.objects[1], guardianRiderFrom({ momMax: 1 }, 1, 7));
    if (!rich.canPay || rich.canRide) problems.push('the toll did not open the tile for a rider who holds it');
    const lone = guardianAccount({ objects: [] }, { kind: 'guardian', x: 1, y: 1, toll: 3, threshold: 2 }, null);
    if (/undefined/i.test(lone.detail) || !/no hall/i.test(lone.detail)) problems.push('a warden with no hall had no story');
    const other = guardianAccount(march, { kind: 'guardian', x: 8, y: 8, toll: 11, threshold: 6 }, guardianRiderFrom({ momMax: 3 }, 1, 2));
    if (other.detail === slow.detail) problems.push('two wardens told the same story');
  }
  const near = { kind: 'city', name: 'Nearhall', x: 4, y: 4, faction: { id: 'h' }, regard: 0 };
  const own = { kind: 'city', name: 'Ownhall', x: 5, y: 4, faction: { id: 'own' }, regard: 0 };
  const box = { objects: [near, own] };
  const nestHear = noteClearance(box, 4, 4, 'nest', null);
  if (nestHear.delta !== 5 || nestHear.towns.length !== 2) problems.push('a nest clear did not reach both halls');
  if (regardMood(near).id !== 'grateful') problems.push('one nest clear did not make a town grateful');
  if ((near.regard | 0) < 4) problems.push('one nest clear did not reach the lean');
  const bare = lordPressJoinAt(2, 2, 0, { sworn: false });
  const lifted = lordPressJoinAt(2, 2, near.regard, { sworn: false });
  if (!(lifted > bare)) problems.push('gratitude did not raise the press');
  near.regard = 0; own.regard = 0;
  const rev = noteClearance(box, 4, 4, 'revenge', (t) => t.faction && t.faction.id === 'own');
  if (rev.delta !== 3 || rev.towns.includes(own) || !rev.towns.includes(near)) problems.push('a reprisal credited its own town');
  if (regardMood(near).id !== 'grateful') problems.push('a broken reprisal did not make the other town grateful');
  if ((own.regard | 0) !== 0) problems.push('the column\'s own town was thanked');
  return problems;
}
