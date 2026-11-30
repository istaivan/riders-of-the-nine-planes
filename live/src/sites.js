// ============================================================================
// THE LIE OF THE LAND — v11.68. Where a wall is built, and what the ground
// does for it.
//
// Douglas, 2026-10-22: "get me the stuff where the nest-humanoids are actually
// smart about terrain and their stockade arc … abuts AGAINST rock formations,
// you can ride up around them but it's slow because topologically the path is
// steep to the outflank in the back. do all variations of that from all the
// total war maps you can find online in a noninfringing way. and then do it
// again for walled towns that are at a smartly chosen geographic feature.
// back-justify the topology of the entire planes to situate towns at hard
// defensible positions (for the most part)".
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// A siege's wall ran the whole width of the field and on past its ends "as
// ditch and bank" (siege.js segAt), so nothing could ever go round it, and the
// ground behind a fort was whatever the locale laid. A nest stood on any open
// square the camp's dice found; a town on any passable square the March's.
//
// ── WHAT THIS IS ──────────────────────────────────────────────────────────
// A catalogue of SITES: the shapes of ground people choose to wall, each read
// off the real March around a square (siteOf), each laid on the siege's field
// (layGround) so the wall closes only the open front and the ground does the
// rest — rock that a company can climb round, slowly; a drop it must go down
// and come up again; water to wade; mire off a causeway; a thicket. The field
// already slows the climb (battlefield.slopeFactor); terrainPace adds what the
// slope alone cannot say (scrambling on rock, wading, mire, thicket). One
// table for both sides: a nest, a rider's town, a rival's town and a wright's
// fort all read the same function.
//
// ── WHERE THE IDEAS COME FROM (ideas only; no names, maps or assets taken) ─
// The Total War series' siege and settlement maps, as their makers and players
// describe them: fortresses built into mountainsides so the defenders' height
// and firepower tell (Warhammer III's siege notes); terraced hill castles where
// the attacker climbs tier after tier and moves slower uphill (Shogun 2); hill
// forts and river towns (Thrones of Britannia); chokepoints at forest roads and
// river crossings, barricades that funnel (Attila). And the archaeology the
// stockade arc of 11.59 already leaned on: the Oxford Hillforts Atlas sorts
// forts by their ground — contour, promontory (inland and coastal), spur,
// cliff or scarp, hillslope, level, marsh; Historic England describes the
// promontory fort as a naturally defended site closed by ramparts across a
// spur's neck, and the coastal kind as a "cliff castle". Every name below is
// this game's.
// ============================================================================

/** The kinds of ground beyond a wall's ends and behind its back. */
const GROUNDS = {
  rock: 'rock that rises steeply, to be climbed slowly',
  drop: 'a steep drop, to be gone down and climbed again',
  water: 'water a company can wade, slowly',
  deep: 'deep water, all but closed to a company',
  mire: 'mire, slow going for everybody',
  wood: 'a thicket, slow going',
};

/**
 * The sites. `half`: how much of the field's width the wall closes (the rest is the ground's).
 * `arc`: how far the wall bows toward the attacker in its middle. `flank`/`back`: the ground beyond
 * the wall's ends and behind the plaza. `front`: what the approach is ('glacis' climbs to the wall,
 * 'causeway' is mire but for the road to the gate). `hold`: what the ground adds to a guard that
 * meets a host without a field (the walls' own figure is townwalls.guardBonus). `high`: the fort
 * stands on a height its flanks fall from.
 */
export const SITES = [
  { id: 'scarp', name: 'under the scarp', half: 0.55, arc: 2.2, flank: 'rock', back: 'rock', front: null, hold: 3,
    why: 'The wall runs from rock to rock and the scarp is its back. Round the shoulders the going is steep and slow.' },
  { id: 'tiers', name: 'up the terraces', half: 0.6, arc: 1.4, flank: 'rock', back: 'rock', front: 'glacis', hold: 4,
    why: 'The hold climbs the slope in terraces with the rock behind it. Every pace toward the wall is uphill.' },
  { id: 'gorge', name: 'across the gorge', half: 0.42, arc: 0.4, flank: 'rock', back: null, front: null, hold: 4,
    why: 'A wall across the floor of a gorge. The cliffs are its flanks; the way round is over the tops, and it is long.' },
  { id: 'saddle', name: 'on the col', half: 0.38, arc: 0.8, flank: 'rock', back: 'drop', front: null, hold: 3, high: true,
    why: 'A wall across the col between two peaks. Rock rises either side of it, and behind it the ground falls away.' },
  { id: 'spur', name: 'on the spur', half: 0.4, arc: 1.2, flank: 'drop', back: 'drop', front: null, hold: 3, high: true,
    why: 'The ridge narrows to a neck and the wall closes it. On every other side the spur falls steeply.' },
  { id: 'crown', name: 'on the crown of the hill', half: 0.85, arc: 2.6, flank: 'drop', back: 'drop', front: 'glacis', hold: 3, high: true,
    why: 'A ring on the hilltop, following its line. Whoever comes at it climbs the whole way.' },
  { id: 'mesa', name: 'on the table', half: 0.7, arc: 0.6, flank: 'drop', back: null, front: 'glacis', hold: 4, high: true,
    why: 'The wall stands on the rim of a flat-topped height. The climb to the rim is the first wall.' },
  { id: 'point', name: 'on the point', half: 0.38, arc: 1.6, flank: 'water', back: 'water', front: null, hold: 2,
    why: 'Two waters meet at the point and the wall closes the neck between them. The flanks are water, waded slowly.' },
  { id: 'bend', name: 'in the bend of the river', half: 0.5, arc: 1.0, flank: 'water', back: 'water', front: null, hold: 2,
    why: 'The river loops round three sides; the wall closes the fourth. Round it is a wade under the walls.' },
  { id: 'headland', name: 'on the headland', half: 0.36, arc: 1.4, flank: 'deep', back: 'deep', front: null, hold: 4, high: true,
    why: 'Deep water on three sides under a short cliff, and a wall across the neck. There is no going round it.' },
  { id: 'mere', name: 'in the mere', half: 0.75, arc: 0.6, flank: 'mire', back: 'mire', front: 'causeway', hold: 3,
    why: 'The hold stands in standing water and the only firm way to it is the causeway to its gate.' },
  { id: 'thicket', name: 'behind the thicket', half: 0.6, arc: 1.0, flank: 'wood', back: 'wood', front: null, hold: 1,
    why: 'A wood grown thick round its back and flanks. A company can go round, and it comes out late and strung out.' },
  { id: 'level', name: 'on open ground', half: 1, arc: 0, flank: null, back: null, front: null, hold: 0,
    why: 'Nothing here helps the wall. It runs all the way round.' },
];
export const SITE_BY_ID = Object.fromEntries(SITES.map((s) => [s.id, s]));
export const LEVEL = SITE_BY_ID.level;

// ---------------------------------------------------------------------------
// READING THE MARCH
// ---------------------------------------------------------------------------

const ROCK = (t) => t === 'mountain';
const HIGH = (t) => t === 'hills' || t === 'mountain';
const WET = (t) => t === 'water' || t === 'ford' || t === 'swamp';
const DEEP = (t) => t === 'water';
const N4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // N E S W
const N8 = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];

/**
 * Which site this square is, read off the 5x5 of the March around it. The order matters: a gorge
 * is also rock on one side, a point is also wet. Returns a site record (LEVEL when nothing fits).
 */
export function siteOf(tiles, x, y) {
  if (!tiles || !tiles[y]) return LEVEL;
  const at = (dx, dy) => { const row = tiles[(y | 0) + dy]; return row ? row[(x | 0) + dx] : null; };
  const here = at(0, 0);
  const c4 = N4.map(([dx, dy]) => at(dx, dy));
  const c8 = N8.map(([dx, dy]) => at(dx, dy));
  let mtn = 0, high = 0, wet = 0, deep = 0, wood = 0, swamp = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    if (!dx && !dy) continue;
    const t = at(dx, dy);
    if (ROCK(t)) mtn++;
    if (HIGH(t)) high++;
    if (WET(t)) wet++;
    if (DEEP(t)) deep++;
    if (t === 'forest') wood++;
    if (t === 'swamp') swamp++;
  }
  const hillHere = here === 'hills';
  // rock on two opposite sides
  if ((ROCK(c4[0]) && ROCK(c4[2])) || (ROCK(c4[1]) && ROCK(c4[3]))) return hillHere ? SITE_BY_ID.saddle : SITE_BY_ID.gorge;
  // water on three sides: a headland over deep water, a bend in a river
  const wet4 = c4.map(WET);
  const wetSides = wet4.filter(Boolean).length;
  if (wetSides >= 3) return deep >= 10 ? SITE_BY_ID.headland : SITE_BY_ID.bend;
  // two waters meeting at the corner
  for (let i = 0; i < 4; i++) if (wet4[i] && wet4[(i + 1) % 4]) return SITE_BY_ID.point;
  // standing in the mere
  if (here === 'swamp' || swamp + (wet - swamp) * 0.5 >= 11) return SITE_BY_ID.mere;
  // rock behind: an arc of peaks on one side
  const rock8 = c8.map(ROCK);
  if (rock8.filter(Boolean).length >= 3 && c4.some(ROCK)) {
    // there must be a way to come at it: some side neither high nor wet
    if (c4.some((t) => !HIGH(t) && !WET(t))) return hillHere ? SITE_BY_ID.tiers : SITE_BY_ID.scarp;
  }
  if (hillHere && !c8.some(ROCK)) {
    const nHigh = c8.filter(HIGH).length;
    if (nHigh >= 6) return SITE_BY_ID.mesa;
    // the ridge runs on from one side only: a spur (checked before the crown, which a spur also is)
    const runs = c4.filter((t, i) => HIGH(t) && !HIGH(c4[(i + 2) % 4])).length;
    if (runs === 1 && nHigh <= 4) return SITE_BY_ID.spur;
    if (nHigh <= 1) return SITE_BY_ID.crown;
  }
  if (here === 'forest' ? wood >= 7 : wood >= 11) return SITE_BY_ID.thicket;
  void mtn; void high;
  return LEVEL;
}

/** How often a camp's people take the best-held of the squares they scout (game.raiseNest); the rest pitch at the first. */
export const NEST_SENSE = 0.8;

/** How strongly the ground holds a wall here, 0 (open) to 1. */
export function siteScore(tiles, x, y) {
  return Math.min(1, siteOf(tiles, x, y).hold / 4);
}

/** What the ground adds to a guard that meets a host without a field. */
export function guardLift(site) {
  return (site && site.hold) | 0;
}

/** The line a card or a herald says about it. */
export function siteLine(site) {
  const s = site || LEVEL;
  return s.id === 'level' ? '' : `${s.name}: ${s.why}`;
}

// ---------------------------------------------------------------------------
// THE GROUND ON THE FIELD
// ---------------------------------------------------------------------------

/**
 * The siege's ground with the site laid over it. `geo`: { s, WX, wallZ, plazaDepth, face } in the
 * field's own paces, s the defender's sign along z, WX the wall's half-width. The rock rises from the
 * wall's very ends (the wall meets it), runs a little forward of the wall line, and wraps behind the
 * plaza when the back is rock: a horseshoe the wall closes. New flags only (rock, wade, deep, mire,
 * thicket): a field laid without a site samples exactly as it did.
 */
export function layGround(under, site, geo) {
  const S = site || LEVEL;
  if (S.id === 'level' || !geo) return under;
  const s = geo.s || 1, WX = geo.WX || 12, WZ = geo.wallZ || 8, PD = geo.plazaDepth || 8, FACE = geo.face || 2;
  const backZ = WZ + PD + 4;
  const base = (x, z) => (under && under.at ? under.at(x, z) : { h: 0.33, water: false, wood: false, road: false });
  // V1225_FORT_ON_SLOPE - on steep ground the overland's squares already ARE the hill, the drop and the shore: the site lays only what
  // the ground IS (its flags) and keeps water low; the heights stay the ground's own.
  const steep = !!(under && under.steep), wetH = steep ? 0.3 / 26 : 0;
  const flagsOf = (kind, h0, past) => {
    if (kind === 'rock') return { h: h0, rock: past > 0.25 };
    if (kind === 'drop') return { h: h0, drop: true };
    if (kind === 'water') return past > 0.8 ? { h: Math.min(h0, wetH), water: true, wade: true } : { h: h0 };
    if (kind === 'deep') return past > 0.6 ? { h: Math.min(h0, wetH), water: true, deep: true } : { h: h0 };
    if (kind === 'mire') return past > 0.5 ? { h: Math.min(h0, wetH), water: true, mire: true } : { h: h0 };
    if (kind === 'wood') return past > 0.5 ? { h: h0, wood: true, thicket: true } : { h: h0 };
    return { h: h0 };
  };
  const groundOf = (kind, h0, past) => {
    if (steep) return flagsOf(kind, h0, past);
    if (kind === 'rock') return { h: Math.max(h0, Math.min(0.97, 0.56 + past * 0.17)), rock: past > 0.25 };
    if (kind === 'drop') return { h: Math.max(0.24, 0.74 - past * 0.2), drop: true };
    if (kind === 'water') return past > 0.8 ? { h: 0.12, water: true, wade: true } : { h: Math.min(h0, 0.24) };
    if (kind === 'deep') return past > 0.6 ? { h: 0.08, water: true, deep: true } : { h: Math.max(h0, 0.7) };
    if (kind === 'mire') return past > 0.5 ? { h: 0.19, water: true, mire: true } : { h: Math.min(h0, 0.3) };
    if (kind === 'wood') return past > 0.5 ? { h: Math.max(0.3, h0), wood: true, thicket: true } : { h: h0 };
    return { h: h0 };
  };
  const at = (x, z) => {
    const g = base(x, z);
    const u = s * z, ax = Math.abs(x);
    let out = { h: g.h, water: !!g.water, wood: !!g.wood, road: !!g.road, void: !!g.void };
    const lift = (h) => { if (!steep && h > out.h) out.h = h; };   // V1225: no lifts on steep ground
    // the fort on its height, and the neck that leads to it
    if (S.high) {
      if (ax <= WX + 0.5 && u > WZ - 2) lift(0.74);
      if (S.flank === 'drop' && u <= WZ - 2 && ax <= WX + 1 && S.front !== 'glacis') lift(0.7);   // the neck stays high
    }
    // the approach climbs to the wall
    if (S.front === 'glacis' && u > WZ - 16 && u <= WZ && ax <= WX + 2) {
      lift(0.24 + Math.max(0, Math.min(1, (u - (WZ - 16)) / (16 - FACE))) * 0.52);
      if (u > WZ - 2) lift(0.76);
    }
    if (S.front === 'glacis' && u > WZ - 2 && ax <= WX) lift(0.76);   // the fort stands on the top it climbs to
    // off the causeway, the mere
    if (S.front === 'causeway' && u > WZ - 18 && u <= WZ - FACE && Math.abs(x - (geo.gateX || 0)) > 3) {
      out = Object.assign(out, { h: steep ? Math.min(out.h, wetH) : 0.19, water: true, mire: true, wood: false });
    }
    // beyond the wall's ends
    const past = ax - WX;
    if (S.flank && past > 0 && u > WZ - 7) out = Object.assign(out, groundOf(S.flank, out.h, past));
    // behind the plaza
    const behind = u - backZ;
    if (S.back && behind > 0 && (ax <= WX + 4 || S.flank === S.back)) out = Object.assign(out, groundOf(S.back, out.h, behind));
    return out;
  };
  return Object.assign({}, under || {}, { at, site: S, siteGeo: { s, WX, wallZ: WZ, backZ } });
}

/**
 * The pace the ground itself sets, beyond its slope: scrambling on rock, wading, mire, a thicket.
 * Read by battlefield.slopeFactor for every company, both sides. 1 wherever no site was laid.
 */
export const PACE = { rock: 0.5, wade: 0.45, deep: 0.22, mire: 0.55, thicket: 0.68 };
export function terrainPace(sample) {
  if (!sample) return 1;
  let k = 1;
  if (sample.rock) k *= PACE.rock;
  if (sample.deep) k *= PACE.deep;
  else if (sample.wade) k *= PACE.wade;
  if (sample.mire) k *= PACE.mire;
  if (sample.thicket) k *= PACE.thicket;
  if (sample.pace > 0) k *= sample.pace;   // V1220_CONFORM - a sample's own pace: the neck ditch's scramble (fortconform.DITCH_PACE)
  return k;
}

// ---------------------------------------------------------------------------
// BACK-JUSTIFYING THE MARCH: the country grew up round its towns
// ---------------------------------------------------------------------------

/** FNV-1a with a final mix (an unmixed FNV clusters: locales.js, v11.53). Never the run's stream. */
export function siteHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0;
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x846ca68b) >>> 0; h ^= h >>> 16;
  return h >>> 0;
}

/** Share of towns the country is shaped round. "For the most part": the rest keep the open ground they stand on. */
export const JUSTIFY_SHARE = 0.85;

/**
 * Shape the ground round one town so it stands at a defensible site, in the direction the country
 * already leans: peaks behind it where the land is high, water at its corner where water is near,
 * a crown where it stands among low hills, else a scarp. Writes only cells that are not roads, not
 * an object's square and not water turned to rock; returns { site, cells: [[x,y,was],…] } so the
 * caller can undo it when the March would lose a way through. `free(x, y)` says a cell may change.
 */
export function justifyTown(tiles, x, y, h, free) {
  const H = tiles.length, W = H ? tiles[0].length : 0;
  const inside = (cx, cy) => cx >= 1 && cy >= 1 && cx < W - 1 && cy < H - 1;
  const now = siteOf(tiles, x, y);
  if (now.id !== 'level') return { site: now, cells: [], natural: true };
  if (((h >>> 0) % 1000) / 1000 >= JUSTIFY_SHARE) return { site: now, cells: [], natural: true };
  const cells = [];
  const set = (cx, cy, t) => {
    if (!inside(cx, cy) || !free(cx, cy)) return false;
    const was = tiles[cy][cx];
    if (was === t || was === 'road' || was === 'water' || was === 'unmade') return false;
    cells.push([cx, cy, was]);
    tiles[cy][cx] = t;
    return true;
  };
  // which way the country leans, out to three squares
  const lean = N4.map(([dx, dy]) => {
    let hi = 0, wt = 0;
    for (let k = 1; k <= 3; k++) {
      for (let side = -1; side <= 1; side++) {
        const cx = x + dx * k + (dy ? side : 0), cy = y + dy * k + (dx ? side : 0);
        const t = tiles[cy] && tiles[cy][cx];
        if (HIGH(t)) hi += t === 'mountain' ? 2 : 1;
        if (WET(t)) wt += 1;
      }
    }
    return { hi, wt };
  });
  const byHigh = lean.map((l, i) => [l.hi, i]).sort((a, b) => b[0] - a[0] || ((h >>> (a[1] * 3)) & 7) - ((h >>> (b[1] * 3)) & 7));
  const byWet = lean.map((l, i) => [l.wt, i]).sort((a, b) => b[0] - a[0]);
  const hereT = tiles[y][x];
  const lowAround = N8.filter(([dx, dy]) => !HIGH(tiles[y + dy] && tiles[y + dy][x + dx])).length;
  let wanted;
  if (byWet[0][0] >= 2) {
    // water at its corner: the two wettest neighbouring sides go to water's edge (a ford where a road must pass)
    const a = byWet[0][1];
    const b = (lean[(a + 1) % 4].wt >= lean[(a + 3) % 4].wt) ? (a + 1) % 4 : (a + 3) % 4;
    for (const i of [a, b]) {
      const [dx, dy] = N4[i];
      if (!set(x + dx, y + dy, 'ford')) set(x + dx * 2, y + dy * 2, 'ford');
    }
    wanted = 'point';
  } else if (hereT !== 'hills' && lowAround >= 7 && byHigh[0][0] >= 1 && byHigh[0][0] <= 3) {
    set(x, y, 'hills');
    wanted = 'crown';
  } else {
    // peaks behind it, on the side the land already rises
    const i = byHigh[0][1];
    const [dx, dy] = N4[i];
    const px = dy ? 1 : 0, py = dx ? 1 : 0;   // across that side
    set(x + dx, y + dy, 'mountain');
    set(x + dx + px, y + dy + py, 'mountain');
    set(x + dx - px, y + dy - py, 'mountain');
    set(x + dx * 2, y + dy * 2, 'mountain');
    wanted = hereT === 'hills' ? 'tiers' : 'scarp';
  }
  const got = siteOf(tiles, x, y);
  return { site: got, cells, natural: false, wanted };
}

/** Put back what justifyTown changed (the March lost a way through). */
export function undoJustify(tiles, res) {
  if (!res || !res.cells) return;
  for (let k = res.cells.length - 1; k >= 0; k--) {
    const [cx, cy, was] = res.cells[k];
    tiles[cy][cx] = was;
  }
}

// ---------------------------------------------------------------------------
// SELF-CHECK
// ---------------------------------------------------------------------------

function grid(fill = 'plains') { return Array.from({ length: 9 }, () => new Array(9).fill(fill)); }

export function selfCheck() {
  const problems = [];
  const at = (g, x, y, t) => { g[y][x] = t; return g; };
  // every site but level reads off a neighbourhood made for it
  const cases = {
    scarp: () => { const g = grid(); for (const [x, y] of [[3, 3], [4, 3], [5, 3], [4, 2]]) at(g, x, y, 'mountain'); return g; },
    tiers: () => { const g = grid(); for (const [x, y] of [[3, 3], [4, 3], [5, 3], [4, 2]]) at(g, x, y, 'mountain'); at(g, 4, 4, 'hills'); return g; },
    gorge: () => { const g = grid(); at(g, 4, 3, 'mountain'); at(g, 4, 5, 'mountain'); return g; },
    saddle: () => { const g = grid(); at(g, 3, 4, 'mountain'); at(g, 5, 4, 'mountain'); at(g, 4, 4, 'hills'); return g; },
    spur: () => { const g = grid(); at(g, 4, 4, 'hills'); at(g, 4, 3, 'hills'); at(g, 4, 2, 'hills'); return g; },
    crown: () => { const g = grid(); at(g, 4, 4, 'hills'); return g; },
    mesa: () => { const g = grid(); for (let y = 2; y <= 6; y++) for (let x = 2; x <= 6; x++) at(g, x, y, 'hills'); return g; },
    point: () => { const g = grid(); at(g, 4, 3, 'water'); at(g, 5, 4, 'water'); return g; },
    bend: () => { const g = grid(); at(g, 4, 3, 'ford'); at(g, 5, 4, 'ford'); at(g, 4, 5, 'ford'); return g; },
    headland: () => { const g = grid('water'); at(g, 4, 4, 'plains'); at(g, 3, 4, 'plains'); at(g, 2, 4, 'plains'); return g; },
    mere: () => { const g = grid(); at(g, 4, 4, 'swamp'); return g; },
    thicket: () => { const g = grid('forest'); at(g, 4, 4, 'plains'); return g; },
  };
  for (const id of Object.keys(cases)) {   // V1168_HUNT_ROUTE (battery) — scope_check.py does not follow a destructured loop
    const got = siteOf(cases[id](), 4, 4).id;
    if (got !== id) problems.push(`a ${id} read as ${got}`);
  }
  if (siteOf(grid(), 4, 4).id !== 'level') problems.push('open ground read as a site');
  if (SITES.length !== 13 || SITES.some((s) => !s.why || !s.name)) problems.push('a site has no words');
  // the ground on the field: rock past the wall's end, climbable and slow; nothing changed inside a level field
  const flat = { at: () => ({ h: 0.33, water: false, wood: false, road: false }) };
  const geo = { s: 1, WX: 12, wallZ: 8, plazaDepth: 8, face: 2 };
  const sc = layGround(flat, SITE_BY_ID.scarp, geo);
  const shoulder = sc.at(16, 8), inside = sc.at(0, 12), behind = sc.at(0, 26);
  if (!(shoulder.h > 0.85) || !shoulder.rock) problems.push('the scarp does not rise past the wall\'s end');
  if (inside.rock || inside.h > 0.5) problems.push('the scarp filled the fort');
  if (!behind.rock) problems.push('the scarp is not the fort\'s back');
  if (layGround(flat, LEVEL, geo) !== flat) problems.push('open ground was relaid');
  if (!(terrainPace(shoulder) < 0.6) || terrainPace(inside) !== 1) problems.push('rock is not slow going, or the bowl is');
  const pt = layGround(flat, SITE_BY_ID.point, geo).at(-18, 10);
  if (!pt.water || !pt.wade) problems.push('the point has no water off its flank');
  const cr = layGround(flat, SITE_BY_ID.crown, geo);
  if (!(cr.at(0, 6).h > cr.at(0, -6).h + 0.2)) problems.push('the crown is not a climb');
  const mr = layGround(flat, SITE_BY_ID.mere, Object.assign({ gateX: 0 }, geo));
  if (!mr.at(9, 0).mire || mr.at(0, 0).mire) problems.push('the mere has no causeway, or no mire off it');
  // back-justifying: a town on open ground gets a site, and the change can be undone
  const g = grid();
  for (const [x, y] of [[4, 1], [4, 0]]) at(g, x, y, 'hills');
  const before = JSON.stringify(g);
  const res = justifyTown(g, 4, 4, 5, () => true);
  if (res.site.id === 'level') problems.push(`a town on open ground was not given a site (${res.wanted})`);
  undoJustify(g, res);
  if (JSON.stringify(g) !== before) problems.push('undoing a justification left the ground changed');
  const roadG = grid('road');
  justifyTown(roadG, 4, 4, 5, () => true);
  if (roadG.some((row, cy) => row.some((t, cx) => t !== 'road' && !(cx === 4 && cy === 4)))) problems.push('a road was built over');
  const skip = justifyTown(grid(), 4, 4, Math.floor(0.95 * 1000), () => true);
  if (skip.cells.length) problems.push('the share of open towns was not kept');
  return problems;
}
