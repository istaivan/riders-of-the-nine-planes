// tools/v1224_harness.mjs - 12.24 (Claude Fable 5.2) gates. Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1224_harness.mjs
// V1224_STEEP - THE GROUND AS STEEP AS MEDIEVAL 1, COMMANDED BY THE OVERLAND MAP (steepground.js)
//  0. the self-checks; the wiring (an open March field is steepened, a fortified scene is not; the eye, the hidden marks, the click)
//  1. THE OVERLAND COMMANDS: the same seed on six neighbourhoods - a plain rolls by under a man; a lone mountain square is a steep
//     hill; a range beside you is many men tall with a SHEER face (past 45 degrees); the measured table is printed
//  2. THE SEED IS SUBORDINATE: two seeds on one neighbourhood differ nearly everywhere, by less than the terrain's roughness, and the
//     range side is the high side under both
//  3. A LOCALE IS SUBORDINATE TOO: the real locales.lay over steep ground keeps the range side high under every formation
//  4. THE PACE: on the real makeField and slopeFactor a company crawls up a face and paces a gentle slope exactly as 12.23 did
//  5. A HILL HIDES, THE EYE RIDES, A CLICK LANDS, on the real project / unproject
//  6. THE FIGHT STILL ENDS: a real field beside a range fought by the real advanceTactical, steep on and off; the times printed
// V1224_FEET - no troops swimming in the ground (Douglas: the Spiracle error)
//  7. the feet stand on the surface AS DRAWN: on the mesh the real paintRelief painted, drawnHeight at every mesh corner is that
//     corner's height, and between corners it lies between them; the gap to the finer true ground (what a figure standing on the true
//     height would have sunk or floated by) is measured and printed
// V1224_SEAT - cut and fill under buildings
// V1224_LEAN / the reusable contact test
//  9. tools/surface_contact.mjs: houses and siege engines on a slope fail as they lie and pass on their pads (under a real locale); every
//     mark of three companies stands exactly on the drawn surface; a body's lean is the slope under it, clamped
//  8. a house on a mountainside: its pad is level (what was a slope of several units across the footprint is under a hand's breadth),
//     cut uphill and filled downhill by like amounts, the ground a skirt away untouched; the sampler and the fight read the terrace
import fs from 'node:fs';
import { installDom } from './domstub.mjs';
installDom();
const S = await import('../live/src/steepground.js');
const R = await import('../live/src/fieldrelief.js');
const BF = await import('../live/src/battlefield.js');
const BG = await import('../live/src/battleground.js');
const LOC = await import('../live/src/locales.js');
const { OW_W, OW_H } = await import('../live/src/overworld.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1224 harness');
const grid = (fill, put) => { const g = Array.from({ length: OW_H }, () => new Array(OW_W).fill(fill)); for (const [x, y, id] of put || []) g[y][x] = id; return g; };
const column = (x, id) => Array.from({ length: OW_H }, (_, y) => [x, y, id]);
const CX = 30, CY = 20;
const steepOver = (tiles, seed = 7) => { const march = { tiles }; return S.steepen(BG.reachGround(march, CX, CY, seed), march, CX, CY, seed); };
const rangeOf = (g) => { let lo = 99, hi = -99; for (let x = -24; x <= 24; x++) for (let z = -30; z <= 30; z++) { const y = g.at(x, z).h * S.HMAX; lo = Math.min(lo, y); hi = Math.max(hi, y); } return hi - lo; };
const RANGE_EAST = grid('plains', [...column(32, 'mountain'), ...column(33, 'mountain')]);   // a range two squares east of the battle's square
const RANGE_NORTH = grid('plains', Array.from({ length: OW_W }, (_, x) => [x, 21, 'mountain']));   // a range one square up the field

// 0
{
  const p = S.selfCheck().concat(R.selfCheck());
  const src = fs.readFileSync('live/src/game.js', 'utf8');
  const wired = ['STEEP.steepen(reach, this.march', 'STEEP.carry(laid, ground)', 'STEEP.rideCam(c3.bf, c3.cam)', 'STEEP.hidden(bf, c3.cam', 'STEEP.pickGround(c3.bf',
    'RELIEFG.drawnHeight(bf, c3.cam, wx, wz)', 'STEEP.seat(gr, bf.steadings', 'STEEP.seat(bfC.ground, bfC.civil.list'].filter((w) => !src.includes(w));
  if (!p.length && !wired.length) ok('0 self-checks clean; wired: an open March field is steepened (a fortified scene keeps 12.23\'s ground), a locale carries it, the eye rides, hidden marks are skipped, a click lands on the slope, feet on the drawn surface, pads under steadings and houses');
  else fail('0 self', JSON.stringify({ p, wired }));
}

// 1
{
  const cases = [['a plain', grid('plains')], ['hill country', grid('hills')], ['a lone hill square', grid('plains', [[31, 20, 'hills']])], ['a lone mountain square', grid('plains', [[31, 20, 'mountain']])],
    ['a range beside you', grid('plains', column(32, 'mountain'))], ['the edge of a massif', grid('plains', [...column(31, 'mountain'), ...column(32, 'mountain'), ...column(33, 'mountain')])]];
  const rows = cases.map(([name, tiles]) => { const g = steepOver(tiles); const st = S.steepestGrade(g, S.HMAX); return { name, men: rangeOf(g) / 1.4, deg: st.degrees, grade: st.grade }; });
  const by = Object.fromEntries(rows.map((r) => [r.name, r]));
  const line = rows.map((r) => `${r.name} ${r.men.toFixed(1)} men / ${r.deg.toFixed(0)} deg`).join('; ');
  if (by['a plain'].men < 1 && by['a lone mountain square'].men > 5 && by['a range beside you'].men > 9 && by['a range beside you'].grade > S.SHEER && by['the edge of a massif'].men > 14
    && by['a lone hill square'].men < by['a lone mountain square'].men && by['a lone mountain square'].men < by['a range beside you'].men)
    ok(`1 the overland commands (height range of the field, steepest slope): ${line} - 12.23's whole field was ~1.2 men`);
  else fail('1 overland', line);
}

// 2
{
  const a = steepOver(RANGE_EAST, 7), b = steepOver(RANGE_EAST, 4242);
  let differ = 0, n = 0, worst = 0, eastHigh = 0, rowsN = 0;
  for (let z = -28; z <= 28; z += 4) {
    rowsN++; if (a.at(22, z).h > a.at(-22, z).h + 0.3 && b.at(22, z).h > b.at(-22, z).h + 0.3) eastHigh++;
    for (let x = -22; x <= 22; x += 4) { n++; const d = Math.abs(a.at(x, z).h - b.at(x, z).h) * S.HMAX; if (d > 1e-4) differ++; worst = Math.max(worst, d); }
  }
  if (differ > n * 0.9 && worst < 2 * S.ROUGH.mountain && eastHigh === rowsN)
    ok(`2 the seed is subordinate: two seeds differ at ${differ}/${n} points, by at most ${worst.toFixed(2)} field units (a mountain's roughness is ${S.ROUGH.mountain}), and under both the range side stands high on all ${rowsN} rows`);
  else fail('2 seed', JSON.stringify({ differ, n, worst, eastHigh, rowsN }));
}

// 3
{
  const under = steepOver(RANGE_EAST, 7);
  let kept = 0, total = 0; const lost = [];
  for (const f of LOC.FORMATIONS || []) {
    const laid = S.carry(LOC.lay(under, { formation: f, planeId: 'material', family: 'material', seed: 7 }), under);
    if (laid.locale && laid.locale.laws && laid.locale.laws.drift) continue;
    total++;
    let east = 0, west = 0, k = 0;
    for (let z = -24; z <= 24; z += 6) { east += laid.heightAt(22, z); west += laid.heightAt(-22, z); k++; }
    if ((east - west) / k > 8 && laid.steep && typeof laid.paceOnGrade === 'function') kept++; else lost.push(`${f.name} ${((east - west) / k).toFixed(1)}`);
  }
  if (total > 3 && kept === total) ok(`3 a locale is subordinate: under all ${total} formations of the real locales.lay the range side still stands more than 8 field units over the plain side, and the laid ground stays steep`);
  else fail('3 locale', JSON.stringify({ kept, total, lost }));
}

// 4
{
  const scene = { kind: 'host', scale: 'host', left: [{ men: 900, name: 'foot', job: 'foot' }], right: [{ men: 900, name: 'foot', job: 'foot' }] };
  const ground = steepOver(RANGE_EAST, 7);
  const bf = BF.makeField(scene, 7, ground);
  const u = bf.left[0];
  const gradeEast = (x) => (S.fieldHeight(bf, x + 1.2, 0) - S.fieldHeight(bf, x, 0)) / 1.2;
  let face = null, best = 0, gentle = null;
  for (let x = -22; x <= 22; x += 0.5) { const g = gradeEast(x); if (g > best) { best = g; face = x; } if (!gentle && g > 0.05 && g < 0.4) gentle = { x, g }; }
  // slopeFactor is the pace on the grade x the pace of the terrain underfoot: divide the terrain's share out with a level twin of the ground
  const paceAt = (x, heading) => { u.ax = x; u.az = 0; const level = Object.assign({}, bf, { ground: { at: () => ground.at(x, 0) } }); return BF.slopeFactor(bf, u, heading) / BF.slopeFactor(level, u, heading); };
  const up = paceAt(face, Math.PI / 2), down = paceAt(face + 1.2, -Math.PI / 2), gentlePace = gentle ? paceAt(gentle.x, Math.PI / 2) : NaN;
  if (best > S.SHEER && up <= 0.2 && down < 0.75 && gentle && Math.abs(gentlePace - (1 - gentle.g * 0.9)) < 1e-6 && Math.abs(bf.g.relief - S.HMAX) < 1e-6)
    ok(`4 the pace, on the real makeField and slopeFactor: up the face (grade ${best.toFixed(2)}, ${(Math.atan(best) * 180 / Math.PI).toFixed(0)} deg) a company crawls at ${up.toFixed(2)} of its pace, down it ${down.toFixed(2)}; on a gentle grade of ${gentle.g.toFixed(2)} it paces ${gentlePace.toFixed(2)} - 12.23's own line`);
  else fail('4 pace', JSON.stringify({ best, up, down, gentle, gentlePace, relief: bf.g.relief }));
}

// 5
{
  const ground = steepOver(RANGE_NORTH, 7), bf = { ground, g: { relief: S.HMAX, manH: 1.4 } };
  const cam = S.rideCam(bf, { x: 0, z: -24, h: 7.6, heading: 0, pitch: 0.42, zoom: 1 });
  const behind = S.hidden(bf, cam, 0, S.fieldHeight(bf, 0, 29) + 1.4, 29), open = S.hidden(bf, cam, 0, S.fieldHeight(bf, 0, -6) + 1.4, -6);
  const onSlope = S.rideCam(bf, { x: 0, z: 10, h: 7.6, heading: 0, pitch: 0.42, zoom: 1 });
  const want = { x: 3, z: 6 }, y = S.fieldHeight(bf, want.x, want.z), p = BF.project(want.x, y, want.z, cam, 2400, 800);   // a fine grid: project rounds to whole cells
  const hit = p ? S.pickGround(bf, cam, p.sx, p.sy, 2400, 800, BF.unproject) : null, flat = p ? BF.unproject(p.sx, p.sy, cam, 2400, 800, 0) : null;
  const miss = hit ? Math.hypot(hit.wx - want.x, hit.wz - want.z) : 99, flatMiss = flat ? Math.hypot(flat.wx - want.x, flat.wz - want.z) : 99;
  if (behind && !open && onSlope.h > 7.6 + 5 && onSlope.eye0 === 7.6 && miss < 1.5 && flatMiss > miss * 3)
    ok(`5 a hill hides a company behind the range and not one on the open plain; the eye rides ${(onSlope.h - 7.6).toFixed(1)} up the mountainside; a click on the slope lands ${miss.toFixed(2)} from where it was aimed (the old level-ground answer: ${flatMiss.toFixed(1)} away)`);
  else fail('5 view', JSON.stringify({ behind, open, eye: onSlope.h, miss, flatMiss }));
}

// 6
{
  const run = (steep) => {
    const was = S.steepOn(); S.setSteep(steep);
    const scene = { kind: 'host', scale: 'host', left: [{ men: 900, name: 'foot', job: 'foot' }, { men: 500, name: 'archers', job: 'archer' }, { men: 300, name: 'lancers', job: 'lancer', kind: 1 }],
      right: [{ men: 900, name: 'foot', job: 'foot' }, { men: 500, name: 'archers', job: 'archer' }, { men: 300, name: 'lancers', job: 'lancer', kind: 1 }] };
    const march = { tiles: grid('plains', [...column(31, 'mountain'), [30, 22, 'hills'], [29, 22, 'hills']]) };
    const bf = BF.makeField(scene, 9001, S.steepen(BG.reachGround(march, CX, CY, 9001), march, CX, CY, 9001));
    S.setSteep(was);
    let t = 0; const dt = 0.05;
    while (!bf.resolved && t < 1500) { BF.advanceTactical(bf, dt); t += dt; }
    const men = (arr) => arr.reduce((n, u) => n + Math.max(0, u.men | 0), 0);
    return { ended: !!bf.resolved, t, left: men(bf.left), right: men(bf.right), relief: bf.g.relief };
  };
  const on = run(true), off = run(false);
  if (on.ended && off.ended && on.relief > 20 && off.relief < 3)
    ok(`6 the fight still ends, by the real advanceTactical: steep (relief ${on.relief.toFixed(0)}) in ${on.t.toFixed(0)} s, ${on.left} v ${on.right} left standing; 12.23's ground (relief ${off.relief.toFixed(1)}) in ${off.t.toFixed(0)} s, ${off.left} v ${off.right}`);
  else fail('6 fight', JSON.stringify({ on, off }));
}

// 7
{
  const ground = steepOver(RANGE_NORTH, 7), bf = { ground, g: { relief: S.HMAX, manH: 1.4 } };
  const cam = S.rideCam(bf, { x: 0, z: -24, h: 7.6, heading: 0, pitch: 0.42, zoom: 1 });
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  const quads = R.paintRelief(ctx, 0, 0, 1000, 500, bf, cam, BF.project, 125, 38, 'verdure');
  const V = bf._reliefMesh && bf._reliefMesh.V;
  let corners = 0, cornerOff = 0, between = 0, outside = 0, sunk = 0, worstGap = 0;
  if (V) for (let i = 0; i < V.length - 1; i += 2) for (let j = 0; j < V[i].length - 1; j += 3) {
    const a = V[i][j], b = V[i][j + 1], c = V[i + 1][j + 1], d = V[i + 1][j];
    const atCorner = R.drawnHeight(bf, cam, a.x, a.z); corners++; if (atCorner == null || Math.abs(atCorner - a.y) > 1e-6) { cornerOff++; if (cornerOff < 4) console.log('     corner', i, j, a.y, atCorner); }
    const mx = (a.x + b.x + c.x + d.x) / 4, mz = (a.z + b.z + c.z + d.z) / 4, mid = R.drawnHeight(bf, cam, mx, mz);
    if (mid == null) continue;
    between++; if (mid < Math.min(a.y, b.y, c.y, d.y) - 1e-6 || mid > Math.max(a.y, b.y, c.y, d.y) + 1e-6) outside++;
    const gap = Math.abs(S.fieldHeight(bf, mx, mz) - mid); worstGap = Math.max(worstGap, gap); if (gap > 0.35) sunk++;
  }
  const moved = R.drawnHeight(bf, Object.assign({}, cam, { x: cam.x + 1 }), 0, 0);
  if (quads > 200 && V && corners > 100 && cornerOff === 0 && between > 100 && outside === 0 && moved === null)
    ok(`7 feet on the drawn surface: at all ${corners} sampled mesh corners drawnHeight is the corner's own height, at ${between} quad middles it lies between its corners; the true ground there differs from the drawn by up to ${worstGap.toFixed(2)} field units (${(worstGap / 1.4 * 100).toFixed(0)} % of a man; ${sunk} middles past a quarter of a man) - what a figure stood on the true height would have sunk or floated by; a moved camera gets no stale answer`);
  else fail('7 feet', JSON.stringify({ quads, corners, cornerOff, between, outside, moved }));
}

// 8
{
  const ground = steepOver(grid('plains', column(32, 'mountain')), 7), bf = { ground, g: { relief: S.HMAX, manH: 1.4 } };
  const px = S.SQUARE * 1.2, r = 2.8;
  const before = { up: ground.heightAt(px + r, 0), down: ground.heightAt(px - r, 0), far: ground.heightAt(px + r + S.PAD_SKIRT + 1, 3) };
  const n = S.seat(ground, [{ x: px, z: 0, r }]);
  const after = { up: ground.heightAt(px + r * 0.9, 0), down: ground.heightAt(px - r * 0.9, 0), mid: ground.heightAt(px, 0), far: ground.heightAt(px + r + S.PAD_SKIRT + 1, 3) };
  const cut = before.up - after.up, fill = after.down - before.down, tilt = Math.abs(after.up - after.down);
  const sampler = Math.abs(ground.at(px, 0).h * S.HMAX - after.mid), fight = Math.abs(S.fieldHeight(bf, px, 0) - after.mid);
  if (n === 1 && before.up - before.down > 3 && tilt < 0.1 && cut > 1 && fill > 1 && Math.abs(after.far - before.far) < 1e-6 && sampler < 1e-3 && fight < 1e-3)
    ok(`8 cut and fill: a house's pad on a mountainside sloped ${(before.up - before.down).toFixed(1)} field units across its footprint; seated, it tilts ${tilt.toFixed(2)} - cut ${cut.toFixed(1)} uphill, filled ${fill.toFixed(1)} downhill; the ground beyond the skirt is untouched; the sampler and the fight read the terrace`);
  else fail('8 seat', JSON.stringify({ n, before, after, cut, fill, tilt, sampler, fight }));
}

// 9 - THE SURFACE-CONTACT TEST (tools/surface_contact.mjs), one rule for houses, engines and troops; and a locale under a pad
{
  const C = await import('./surface_contact.mjs');
  const CIVIL = await import('../live/src/civilbuildings.js');
  const under = steepOver(grid('plains', column(32, 'mountain')), 7);
  const ground = S.carry(LOC.lay(under, { formation: (LOC.FORMATIONS || [])[1], planeId: 'material', family: 'material', seed: 7 }), under);   // a locale laid over it, as the game does
  const scene = { kind: 'host', scale: 'host', left: [{ men: 900, name: 'foot', job: 'foot' }, { men: 400, name: 'archers', job: 'archer' }], right: [{ men: 900, name: 'foot', job: 'foot' }] };
  const bf = BF.makeField(scene, 7, ground);
  const heightAt = (x, z) => S.fieldHeight(bf, x, z);
  const houses = [{ id: 'civil-farmhouse', x: 13, z: 4 }, { id: 'civil-windmill', x: 17, z: -9 }, { id: 'civil-granary', x: 15, z: 14 }];   // on the range's slope
  const engines = [{ kind: 'tower', x: 12, z: -2 }, { kind: 'trebuchet', x: 16, z: 9 }];
  const footOf = (b) => (CIVIL.KINDS[b.id] || {}).foot || 1.5;
  const before = C.contactReport(heightAt, C.bodiesOfBuildings(heightAt, houses, footOf).concat(C.bodiesOfEngines(heightAt, engines)));
  const seated = S.seat(ground, houses.map((b) => ({ x: b.x, z: b.z, r: footOf(b) + 0.8 })).concat(engines.map((e) => ({ x: e.x, z: e.z, r: 1.6 + 0.8 }))));
  const after = C.contactReport(heightAt, C.bodiesOfBuildings(heightAt, houses, footOf).concat(C.bodiesOfEngines(heightAt, engines)));
  // troops: put the companies on the slope, paint the real mesh, stand every mark where the painter stands it (the drawn surface)
  bf.left[0].ax = 12; bf.left[0].az = -14; bf.left[1].ax = 6; bf.left[1].az = 10; bf.right[0].ax = 14; bf.right[0].az = 20;
  const cam = S.rideCam(bf, { x: 6, z: -30, h: 7.6, heading: 0.15, pitch: 0.42, zoom: 1 });
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  R.paintRelief(ctx, 0, 0, 1000, 500, bf, cam, BF.project, 125, 38, 'verdure');
  const drawnAt = (x, z) => { const d = R.drawnHeight(bf, cam, x, z); return d != null ? d : heightAt(x, z); };
  const marks = C.bodiesOfMarks(bf.units, BF.markOffset, drawnAt);
  const onDrawn = C.contactReport(drawnAt, marks);                                  // against the surface the eye sees: must be exact
  const onTrue = C.contactReport(heightAt, marks.map((m) => Object.assign({}, m, { tolerance: 0.5 })));   // against the true ground: within the mesh's own gap
  const slope = S.slopeAt(bf, 12, -14, 1.2), MODELS = await import('../live/src/monstermodels.js');
  const lean = MODELS.leanOf([0.9, -0.03]), level = MODELS.leanOf([0.01, 0]);
  if (before.bad.length >= 4 && seated === 5 && after.bad.length === 0 && marks.length > 5 && onDrawn.bad.length === 0 && onDrawn.worstSunk.sunk < 1e-9 && onTrue.bad.length === 0
    && slope && lean && Math.abs(lean[0] - MODELS.LEAN_MAX) < 1e-9 && lean[1] === 0 && level === null)
    ok(`9 surface contact, one rule for every body: on a range's slope under a real locale ${before.bad.length} of ${before.count} houses and engines stood sunk or hanging as they lay (worst sunk ${before.worstSunk.sunk.toFixed(1)} field units: ${before.worstSunk.name}); on their pads ${after.bad.length} (worst ${Math.max(after.worstSunk.sunk, after.worstFloat.float).toFixed(2)}); ${marks.length} marks of three companies stand exactly on the drawn surface and within ${Math.max(onTrue.worstSunk.sunk, onTrue.worstFloat.float).toFixed(2)} of the true ground; a body there leans with a grade of ${Math.hypot(slope[0], slope[1]).toFixed(2)}, clamped to ${MODELS.LEAN_MAX}`);
  else fail('9 contact', JSON.stringify({ before: before.bad.length, seated, after: after.bad, marks: marks.length, drawnBad: onDrawn.bad.length, trueBad: onTrue.bad.slice(0, 3), slope, lean, level }));
}

console.log(bad ? `v1224 FAILED ${bad} / OK ${okN}` : `v1224 OK ${okN}`);
process.exit(bad ? 1 : 0);
