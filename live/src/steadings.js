// ============================================================================
// THE STEADINGS — v11.75. What stands on a field that nobody is fighting for.
//
// Douglas, 2026-10-22: "we might just have some noncombatant creature-made or
// man-made structures like just windmills and ordinary farm houses. so you
// would feel free then to use the internet to pick a wide array of
// noncombatant structures for inspiration and yet keeping our aesthetic for
// how they render"; "welcome to use any oriental buildings too, or middle
// eastern or central asian"; "stay consistent with the in-universe lore and
// technology level which is vaguely medieval".
//
// ── WHERE THE IDEAS COME FROM (ideas only; nothing taken) ─────────────────
// The English agricultural record: tithe barns (the church's tenth of the
// harvest, under a cruck roof), post-mills and tower-mills, dovecotes that
// began as a lord's privilege, granaries on staddle-stones, sheepfolds,
// charcoal clamps in the coppice, fish weirs, hermitages and wayside crosses,
// packhorse bridges, lime kilns, shielings on the summer hill. The caravan
// world: the caravanserai with its one gate and its court; the ger (yurt)
// camp; the noria lifting river water on a wheel; the qanat's line of shafts
// across dry ground; the badgir, a wind-catching tower over a house; the
// pigeon towers of a dry plain, mud-brick and ringed; the yakhchal, a domed
// ice-house; the ovoo, a cairn of stones and offerings on a pass; the stupa;
// a tea pavilion; a stilt granary over wet ground; the dyked terrace. Every
// one of them is drawn here in code page 437, a few rows of glyphs standing
// on the ground, in an ink that stays under the armies' own.
//
// ── WHAT THIS IS ──────────────────────────────────────────────────────────
// A CATALOGUE of steadings, each with the ground it wants (by water, on a
// hill, in a wood, on the plain, anywhere) and the planes it belongs to (an
// arcana, a plane's own id, or all). `lay` reads a field's ground in its
// quiet zones (behind the two lines and out on the wings, never where the
// lines deploy or close), picks what the ground asks for from what the plane
// allows, and stands up to three. `overlay` draws them, row by row, on the
// ground's own height. A line for the log says what is there.
//
// Pure presentation, and pure: a steading never decides a fight.
// ============================================================================

import { project } from './battlefield.js';

const B = '█', T = '▀', U = '▄', L = '▌', R = '▐', S1 = '░', S2 = '▒', S3 = '▓';
const HOUSE = '⌂', CLUB = '♣', OMEGA = 'Ω', PHI = 'φ', CAP = '∩', TRI = '▲', THETA = 'Θ';
const V = '│', HZ = '─', X = '┼', DV = '║', DH = '═', DX = '╬';

/**
 * The catalogue. rows: top to bottom, each a string of cells half a pace wide and half a pace tall. where:
 * 'water' (within two paces of the fluid), 'hill' (ground over 0.62), 'wood', 'plain' (open ground), 'any'.
 * planes: 'all', or a list of arcana and plane ids.
 */
export const STEADINGS = [
  // ── the farmed country ──
  { id: 'longhouse', name: 'a longhouse', where: 'plain', planes: ['verdure', 'rime'], ink: '#a08860', says: 'byre at one end, hearth at the other',
    rows: ['  ' + U + U + U + U + U + '  ', ' ' + U + B + B + B + B + B + U + ' ', ' ' + B + HOUSE + B + B + HOUSE + B + B + ' '] },
  { id: 'tithebarn', name: 'a tithe barn', where: 'plain', planes: ['verdure'], ink: '#9a8050', says: 'the church’s tenth of the harvest under a cruck roof',
    rows: ['   ' + U + U + U + U + U + U + '   ', ' ' + U + B + B + B + B + B + B + B + U + ' ', ' ' + B + B + B + DX + DX + B + B + B + B + ' ', ' ' + B + B + B + B + B + B + B + B + B + ' '] },
  { id: 'postmill', name: 'a post-mill', where: 'hill', planes: ['verdure', 'aether'], ink: '#c0a878', says: 'its sails set to the wind',
    rows: ['  \\ ' + V + ' /  ', '   ' + X + '   ', '  / ' + V + ' \\  ', '   ' + L + B + R + '   ', '   ' + U + B + U + '   '] },
  { id: 'towermill', name: 'a tower-mill', where: 'hill', planes: ['verdure', 'ember', 'rime'], ink: '#b0a090', says: 'stone to the cap, sails over the fields',
    rows: ['   \\' + V + '/   ', '   ' + HZ + X + HZ + '   ', '   /' + V + '\\   ', '   ' + L + B + R + '   ', '   ' + L + B + R + '   ', '  ' + L + B + B + B + R + '  '] },
  { id: 'watermill', name: 'a watermill', where: 'water', planes: ['verdure', 'rime', 'aether'], ink: '#8a8a70', says: 'its wheel turning in the race',
    rows: ['  ' + U + U + U + U + '    ', ' ' + B + HOUSE + B + B + ' ' + THETA + ' ', ' ' + B + B + B + B + HZ + X + HZ] },
  { id: 'dovecote', name: 'a dovecote', where: 'plain', planes: ['verdure'], ink: '#c0b8a8', says: 'a lord’s round tower of birds',
    rows: ['  ' + TRI + '  ', ' ' + L + B + R + ' ', ' ' + L + '°' + R + ' ', ' ' + L + B + R + ' '] },
  { id: 'granary', name: 'a granary on staddle-stones', where: 'plain', planes: ['verdure', 'rime'], ink: '#a89868', says: 'lifted on mushroom stones against the rats',
    rows: [' ' + U + U + U + U + U + ' ', ' ' + B + B + B + B + B + ' ', ' ' + T + ' ' + T + ' ' + T + ' '] },
  { id: 'hayricks', name: 'a row of hayricks', where: 'plain', planes: ['verdure'], ink: '#c8b060', says: 'the summer’s cut, thatched',
    rows: [' ' + CAP + '  ' + CAP + '  ' + CAP + ' ', S2 + S2 + S2 + ' ' + S2 + S2 + S2 + ' ' + S2 + S2 + S2] },
  { id: 'sheepfold', name: 'a sheepfold', where: 'hill', planes: ['verdure', 'rime'], ink: '#9a9a8a', says: 'a dry-stone ring on the hill',
    rows: [' ' + S2 + S2 + S2 + S2 + S2 + ' ', S2 + ' ' + '°' + ' ' + '°' + ' ' + S2, ' ' + S2 + S2 + ' ' + S2 + S2 + ' '] },
  { id: 'charcoal', name: 'a charcoal clamp', where: 'wood', planes: ['verdure', 'umbra'], ink: '#605850', says: 'the burner’s mound, smoking slow',
    rows: ['  °  ', ' ' + S1 + S2 + S1 + ' ', S2 + S3 + S3 + S3 + S2] },
  { id: 'beeboles', name: 'bee-boles in a wall', where: 'wood', planes: ['verdure'], ink: '#b0a070', says: 'skeps in their niches',
    rows: [S2 + CAP + S2 + CAP + S2 + CAP + S2, S2 + S2 + S2 + S2 + S2 + S2 + S2] },
  { id: 'cross', name: 'a wayside cross', where: 'any', planes: ['verdure', 'rime'], ink: '#b8b0a0', says: 'where the roads meet',
    rows: [' ' + X + ' ', ' ' + V + ' ', ' ' + V + ' ', S2 + S2 + S2] },
  { id: 'hermitage', name: 'a hermit’s cell', where: 'hill', planes: ['verdure', 'umbra', 'rime'], ink: '#9a9088', says: 'one window, one door, one voice at the hours',
    rows: ['  ' + U + U + '  ', ' ' + B + HOUSE + B + ' ', ' ' + B + B + B + ' '] },
  { id: 'shieling', name: 'a shieling', where: 'hill', planes: ['verdure', 'rime'], ink: '#8a9078', says: 'the summer hut of the hill-herds',
    rows: [' ' + U + U + U + ' ', ' ' + S2 + HOUSE + S2 + ' '] },
  { id: 'fishweir', name: 'a fish weir', where: 'water', planes: ['verdure', 'rime', 'umbra'], ink: '#8a7a5a', says: 'stakes and wattle across the stream',
    rows: [V + ' ' + V + ' ' + V + ' ' + V, S1 + S1 + S1 + S1 + S1 + S1 + S1] },
  { id: 'ferry', name: 'a ferry landing', where: 'water', planes: 'all', ink: '#8a7a60', says: 'the rope slack across the water',
    rows: [HZ + HZ + HZ + HZ + HZ + HZ + HZ, ' ' + B + B + B + '   '] },
  { id: 'packbridge', name: 'a packhorse bridge', where: 'water', planes: ['verdure', 'rime', 'ember'], ink: '#a09888', says: 'one arch, parapets to the knee',
    rows: [S2 + S2 + S2 + S2 + S2 + S2 + S2, ' ' + B + ' ' + CAP + ' ' + B + ' '] },
  { id: 'limekiln', name: 'a lime kiln', where: 'hill', planes: ['verdure', 'ember'], ink: '#b0a898', says: 'burning the hill into mortar',
    rows: ['  °  ', ' ' + S3 + S3 + S3 + ' ', S3 + S3 + CAP + S3 + S3] },
  // ── the caravan country ──
  { id: 'gercamp', name: 'a ger camp', where: 'plain', planes: ['verdure', 'rime', 'aether'], ink: '#d0c8b0', says: 'felt tents of the herding people, smoke at the crown',
    rows: [' ' + CAP + '   ' + CAP + ' ', S2 + S2 + S2 + ' ' + S2 + S2 + S2, '    ' + CAP + '  ', '   ' + S2 + S2 + S2 + ' '] },
  { id: 'caravanserai', name: 'a caravanserai', where: 'plain', planes: 'all', ink: '#b8a888', says: 'one gate, a court, and stalls for forty camels',
    rows: [T + T + T + T + T + T + T + T + T, B + '       ' + B, B + '   ' + CAP + '   ' + B, B + B + B + B + DX + B + B + B + B] },
  { id: 'noria', name: 'a noria', where: 'water', planes: ['verdure', 'ember', 'aether'], ink: '#a09070', says: 'a great wheel lifting the river to the fields',
    rows: ['  \\' + V + '/  ', '  ' + HZ + THETA + HZ + '  ', '  /' + V + '\\  ', ' ' + S2 + S2 + S2 + S2 + S2 + ' '] },
  { id: 'qanat', name: 'a line of qanat shafts', where: 'plain', planes: ['ember', 'aether', 'verdure'], ink: '#b09870', says: 'the water runs under the dry ground, shaft by shaft',
    rows: [CAP + '   ' + CAP + '   ' + CAP + '   ' + CAP] },
  { id: 'badgir', name: 'a house with a wind-catcher', where: 'plain', planes: ['ember', 'aether'], ink: '#c0a880', says: 'the tower drinks the wind and cools the rooms',
    rows: ['  ' + L + DV + R + '  ', '  ' + L + B + R + '  ', ' ' + U + B + B + B + U + ' ', ' ' + B + HOUSE + B + B + B + ' '] },
  { id: 'pigeontower', name: 'a pigeon tower', where: 'plain', planes: ['ember', 'aether', 'verdure'], ink: '#b8a080', says: 'mud-brick, ringed, a thousand nesting holes for the fields’ manure',
    rows: ['  ' + CAP + '  ', ' ' + S3 + '°' + S3 + ' ', ' ' + S3 + '°' + S3 + ' ', ' ' + S3 + S3 + S3 + ' '] },
  { id: 'icehouse', name: 'an ice-house', where: 'plain', planes: ['rime', 'ember', 'aether'], ink: '#c8d0d8', says: 'a dome over a pit, winter kept for summer',
    rows: ['  ' + CAP + '  ', ' ' + S2 + S3 + S2 + ' ', S2 + S3 + S3 + S3 + S2] },
  { id: 'ovoo', name: 'an ovoo', where: 'hill', planes: ['rime', 'verdure', 'umbra', 'aether'], ink: '#b0b8c0', says: 'a cairn on the pass, hung with offerings; walk round it three times',
    rows: ['  ' + V + '  ', ' ' + TRI + TRI + TRI + ' ', TRI + TRI + TRI + TRI + TRI] },
  { id: 'stupa', name: 'a stupa', where: 'any', planes: ['aether', 'verdure'], ink: '#d8d0c0', says: 'a dome, a spire, and silence',
    rows: ['  ' + V + '  ', '  ' + CAP + '  ', ' ' + S2 + S3 + S2 + ' ', S2 + S2 + S2 + S2 + S2] },
  { id: 'teahouse', name: 'a tea pavilion', where: 'any', planes: ['aether', 'verdure'], ink: '#c0b090', says: 'open on four sides to the view',
    rows: [' ' + T + T + T + T + T + ' ', ' ' + V + '   ' + V + ' ', ' ' + S2 + S2 + S2 + S2 + S2 + ' '] },
  { id: 'stiltgranary', name: 'a granary on stilts', where: 'water', planes: ['verdure', 'rime', 'umbra'], ink: '#a89060', says: 'over the wet ground, out of the flood',
    rows: [' ' + U + U + U + U + U + ' ', ' ' + B + B + B + B + B + ' ', ' ' + V + '  ' + V + '  ' + V + ' '] },
  { id: 'terrace', name: 'a dyked terrace', where: 'water', planes: ['verdure', 'aether'], ink: '#8aa070', says: 'the slope stepped and flooded for the crop',
    rows: [S1 + S1 + S1 + S1 + S1 + S1 + S1 + S1, ' ' + S2 + S2 + S2 + S2 + S2 + S2 + ' ', '  ' + S3 + S3 + S3 + S3 + '  '] },
  // ── the exotic planes' own ──
  { id: 'glasskiln', name: 'a glass-kiln', where: 'any', planes: ['ember'], ink: '#d08040', says: 'where the Wastes’ sand is fired to glass',
    rows: ['  °  ', ' ' + S3 + CAP + S3 + ' ', S3 + S3 + S3 + S3 + S3] },
  { id: 'slagsmelter', name: 'a slag-smelter', where: 'hill', planes: ['ember'], ink: '#b06030', says: 'drawing the metal out of the slag',
    rows: ['  ' + DV + '  ', ' ' + S3 + S3 + S3 + ' ', S3 + S3 + OMEGA + S3 + S3] },
  { id: 'ashshrine', name: 'an ash-shrine', where: 'plain', planes: ['ember'], ink: '#c09070', says: 'to whatever the Wastes are exhaling',
    rows: ['  ' + PHI + '  ', ' ' + S2 + S2 + S2 + ' '] },
  { id: 'dryingracks', name: 'drying racks', where: 'water', planes: ['rime'], ink: '#b8c0c8', says: 'the catch hung in the cold',
    rows: [DH + DH + DH + DH + DH + DH + DH, V + ' ' + V + ' ' + V + ' ' + V] },
  { id: 'sledgeshed', name: 'a sledge-shed', where: 'plain', planes: ['rime'], ink: '#a0a8b0', says: 'runners up on the wall for the thaw',
    rows: [' ' + U + U + U + U + U + ' ', ' ' + B + B + B + B + B + ' '] },
  { id: 'lanternshrine', name: 'a lantern-shrine', where: 'any', planes: ['umbra'], ink: '#9080c0', says: 'one lamp against the dark, kept lit by somebody',
    rows: ['  ' + CAP + '  ', ' ' + L + '°' + R + ' ', ' ' + S2 + S2 + S2 + ' '] },
  { id: 'bonekiln', name: 'a bone-kiln', where: 'hill', planes: ['umbra'], ink: '#a0a090', says: 'the dead burnt to ash for the fields',
    rows: ['  °  ', ' ' + S3 + S3 + S3 + ' ', S3 + OMEGA + S3 + OMEGA + S3] },
  { id: 'mirehut', name: 'a mire-hut on stilts', where: 'water', planes: ['umbra'], ink: '#788070', says: 'over the black water, lamp in the window',
    rows: [' ' + U + U + U + ' ', ' ' + B + HOUSE + B + ' ', ' ' + V + ' ' + V + ' '] },
  { id: 'latticeloom', name: 'a lattice-loom', where: 'plain', planes: ['aether'], ink: '#c8c080', says: 'weaving the thin places into cloth',
    rows: [' ' + X + X + X + X + X + ' ', ' ' + DV + '   ' + DV + ' ', ' ' + S2 + S2 + S2 + S2 + S2 + ' '] },
  { id: 'cistern', name: 'a thin-water cistern', where: 'plain', planes: ['aether'], ink: '#b0b8c8', says: 'a dome over what pools here',
    rows: ['  ' + CAP + '  ', ' ' + S2 + S3 + S2 + ' ', ' ' + S3 + S3 + S3 + ' '] },
  { id: 'cogshrine', name: 'a cog-shrine', where: 'any', planes: ['cog_yards', 'cog_engine', 'cog_governor'], ink: '#c09050', says: 'to the mechanism, by those who keep it',
    rows: ['  ' + THETA + '  ', ' ' + S3 + S3 + S3 + ' '] },
  { id: 'chainwinch', name: 'a chain-winch', where: 'hill', planes: ['under_chains', 'under_head'], ink: '#a0a0a8', says: 'where a link is taken up a notch',
    rows: ['  ' + THETA + '  ', ' ' + DV + DH + DV + ' ', S3 + S3 + S3 + S3 + S3] },
  { id: 'saltpans', name: 'salt pans', where: 'water', planes: ['salt_shallows', 'salt_drowned'], ink: '#d0d0c0', says: 'the old sea boiled down in squares',
    rows: [S1 + S1 + S1 + ' ' + S1 + S1 + S1, S1 + S1 + S1 + ' ' + S1 + S1 + S1] },
];
export const STEADING_BY_ID = Object.fromEntries(STEADINGS.map((s) => [s.id, s]));

/** How many a field stands at most, how far apart, how far in from the field's edge. */
export const LAY = { most: 3, apart: 7, margin: 2 };

function hash2(ix, iz, seed) {
  let h = Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263) + Math.imul(seed | 0, 1274126177);
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Whether a steading belongs to this plane. */
export function belongs(st, planeId, arcana) {
  if (st.planes === 'all') return true;
  return st.planes.includes(arcana) || st.planes.includes(planeId);
}

/** What the ground is at a point, for the catalogue: 'water' (fluid within two paces), 'hill', 'wood', 'plain', or null (on the fluid, rock, mire, a drop). */
export function groundKind(ground, x, z) {
  const s = ground.at(x, z);
  if (!s || s.water || s.rock || s.drop || s.mire || s.void) return null;
  for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) { const n = ground.at(x + dx, z + dz); if (n && n.water) return 'water'; }
  if ((s.lay != null ? s.lay : s.h) > 0.62) return 'hill';   // V1224_STEEP - what the ground IS is the terrain's lay
  if (s.wood) return 'wood';
  return 'plain';
}

/** The quiet zones: behind each line and out on the wings, never where the lines stand or close. */
function quiet(g, x, z) {
  const ex = (g.extentX || 24) - LAY.margin, ez = (g.extentZ || 30) - LAY.margin, lz = (g.lineZ || 15) + 3;
  if (Math.abs(x) > ex || Math.abs(z) > ez) return false;
  return Math.abs(z) >= lz || Math.abs(x) >= ex * 0.6;
}

/**
 * LAY the steadings of a field. Candidates on a lattice of the quiet zones, in a hashed order; each takes the
 * first catalogue entry (in a hashed order of its own) that fits the ground and the plane; none within LAY.apart
 * of another; at most LAY.most. Returns [{ id, name, x, z, h, ink, rows, says, dir }].
 */
export function lay(ground, g, planeId, arcana, seed) {
  if (!ground || typeof ground.at !== 'function') return [];
  const G = g || {};
  const allowed = STEADINGS.filter((s) => belongs(s, planeId, arcana));
  if (!allowed.length) return [];
  const cands = [];
  const ex = (G.extentX || 24), ez = (G.extentZ || 30);
  for (let z = -ez; z <= ez; z += 3) for (let x = -ex; x <= ex; x += 3) if (quiet(G, x, z)) cands.push({ x, z, k: hash2(x, z, seed | 0) });
  cands.sort((a, b) => a.k - b.k);
  const out = [];
  const want = 1 + Math.floor(hash2(1, 1, seed | 0) * LAY.most);   // one to three
  for (const c of cands) {
    if (out.length >= want) break;
    if (out.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < LAY.apart)) continue;
    let kind = null;
    try { kind = groundKind(ground, c.x, c.z); } catch (_) { kind = null; }
    if (!kind) continue;
    const order = allowed.slice().sort((a, b) => hash2(a.id.length * 31 + a.rows.length, c.x * 7 + c.z, seed | 0) - hash2(b.id.length * 31 + b.rows.length, c.x * 7 + c.z, seed | 0));
    const pick = order.find((s) => s.where === kind || (s.where === 'any' && kind !== 'water'));
    if (!pick) continue;
    const s = ground.at(c.x, c.z);
    const dir = Math.abs(c.z) >= Math.abs(c.x) ? (c.z > 0 ? 'beyond the far line' : 'behind your own line') : (c.x > 0 ? 'out on the right' : 'out on the left');
    out.push({ id: pick.id, name: pick.name, x: c.x, z: c.z, h: s ? s.h : 0.33, ink: pick.ink, rows: pick.rows, says: pick.says, dir, kind });
  }
  return out;
}

/** The line for the log. */
export function line(laid) {
  if (!laid || !laid.length) return null;
  const parts = laid.map((s) => `${s.name} ${s.dir}`);
  return `THE STEADINGS: ${parts.join('; ')}. ${laid[0].says.charAt(0).toUpperCase()}${laid[0].says.slice(1)}.`;
}

/** THE PICTURE. Each row of glyphs stands half a pace over the one below, on the ground's own height. */
export function overlay(bf, cam, W, H) {
  const laid = bf && bf.steadings;
  if (!laid || !laid.length) return [];
  const relief = (bf.g && bf.g.relief) || 1;
  const out = [];
  for (const s of laid) {
    const rows = s.rows, n = rows.length;
    const base = s.h * relief + 0.05;
    for (let r = 0; r < n; r++) {
      const row = rows[r], w = row.length;
      const y = base + (n - 1 - r) * 0.5;
      for (let c = 0; c < w; c++) {
        const ch = row[c];
        if (ch === ' ') continue;
        // V1224_TEXT_CONFORM - each column of the picture stands on the ground under that column (steep ground; else the middle's height)
        const colX = s.x + (c - (w - 1) / 2) * 0.5;
        const colBase = bf.ground && bf.ground.steep ? bf.ground.at(colX, s.z).h * relief + 0.05 : base;
        const p = project(colX, colBase + (n - 1 - r) * 0.5, s.z, cam, W, H);
        if (!p) continue;
        out.push({ sx: p.sx, sy: p.sy, depth: Math.max(0.05, p.depth - 2.6 - 0.3), ch, ink: s.ink });
      }
    }
  }
  return out;
}

export function selfCheck() {
  const p = [];
  const ids = new Set();
  for (const s of STEADINGS) {
    if (ids.has(s.id)) p.push(`${s.id} twice`); ids.add(s.id);
    if (!s.rows.length || s.rows.some((r) => typeof r !== 'string' || !r.length)) p.push(`${s.id} has no rows`);
    if (!['water', 'hill', 'wood', 'plain', 'any'].includes(s.where)) p.push(`${s.id} wants ground that is not in the catalogue`);
    if (s.planes !== 'all' && !Array.isArray(s.planes)) p.push(`${s.id} has no planes`);
  }
  if (STEADINGS.length < 40) p.push(`only ${STEADINGS.length} steadings`);
  const g = { extentX: 24, extentZ: 30, lineZ: 15, relief: 1.7 };
  const ground = { at: (x, z) => ({ h: z > 20 ? 0.7 : 0.4, water: x < -20, wood: false, road: false }) };
  const laid = lay(ground, g, 'material', 'verdure', 7);
  if (!laid.length) p.push('nothing laid on a plain field');
  if (laid.some((s) => Math.abs(s.z) < 18 && Math.abs(s.x) < 13)) p.push('a steading stands where the lines deploy');
  if (laid.some((s) => !belongs(STEADING_BY_ID[s.id], 'material', 'verdure'))) p.push('a steading of another plane was laid');
  const same = lay(ground, g, 'material', 'verdure', 7);
  if (JSON.stringify(same.map((s) => [s.id, s.x, s.z])) !== JSON.stringify(laid.map((s) => [s.id, s.x, s.z]))) p.push('lay is not deterministic');
  const cells = overlay({ steadings: laid, g }, { x: 0, z: -14, h: 4, heading: 0, pitch: 0.4, fov: 1.0 }, 80, 24);
  if (!cells.length) p.push('the steadings did not draw');
  if (!line(laid) || !/THE STEADINGS/.test(line(laid))) p.push('no line for the log');
  return p;
}
