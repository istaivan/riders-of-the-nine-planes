// tools/v1212_civil_harness.mjs - V1212_CIVIL_BUILDINGS (12.12, Claude Opus 5.5). Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1212_civil_harness.mjs
// Aura's six civil bodies on the Total War field (docs/AURA_CIVIL_BUILDINGS.md section 4.5's gates): every body is a manifest row on
// disk at the doctrine's building scale; a siege puts the granary and the shrine INSIDE the circuit and the farm and the windmill
// outside; a beast's WIDE blow through the real siege.tick lands on a house (beastdamage.COLLATERAL) and fire takes the timber; a
// plane's cavern tiles hold no farmsteads; nothing a field fights with moves.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as CIVIL from '../live/src/civilbuildings.js';
import * as SIEGE from '../live/src/siege.js';
import * as BD from '../live/src/beastdamage.js';
import * as SCALE from '../live/src/scaledoctrine.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1212 civil harness');
const rows = JSON.parse(fs.readFileSync(path.join(ROOT, 'live/polyasset/models/models.json'), 'utf8')).models;

// 0. self-check
{ const p = CIVIL.selfCheck(); if (p.length) fail('0 selfCheck', p.join('; ')); else ok('0 civilbuildings.selfCheck clean'); }

// 1. every body is Aura's manifest row, on disk, at the manifest's stature and inside the doctrine's building band
{
  const bads = [];
  for (const [id, K] of Object.entries(CIVIL.KINDS)) {
    const r = rows[id];
    if (!r || !fs.existsSync(path.join(ROOT, 'live/polyasset/models', r.file))) { bads.push(`${id} not on disk`); continue; }
    if (r.height !== K.men) bads.push(`${id} ${K.men} men vs manifest ${r.height}`);
    if (!SCALE.check('building', K.men).ok) bads.push(`${id}: ${SCALE.check('building', K.men).why}`);
  }
  const inManifest = Object.keys(rows).filter((k) => k.startsWith('civil-'));
  if (bads.length || inManifest.length !== CIVIL.IDS.length) fail('1 bodies', `${bads.join('; ')} manifest ${inManifest.length}`);
  else ok(`1 all ${CIVIL.IDS.length} civil bodies on disk at the manifest's stature, inside the building band: ${CIVIL.IDS.map((id) => `${id.slice(6)} ${CIVIL.KINDS[id].men}`).join(', ')}`);
}

const mk = (side, i, x, z, men, extra = {}) => Object.assign({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.6 }, fig: { name: 'men', men }, order: 'hold', frontW: 4 }, extra);
const siegeField = (level, beastId) => {
  const left = [mk('left', 0, 0, -30, 400)], right = [mk('right', 1, 0, 40, 100)];
  const NAMES = { maulwyrm: 'the Maulwyrm', uncolossus: 'the Un-Colossus' };
  if (beastId) left.push(mk('left', 9, 0, -2, 1, { fig: { name: NAMES[beastId], id: beastId }, men0: 1, men: 1, marks0: 1, marks: 1 }));
  const bf = { seed: 7, g: { extentX: 24, lineZ: 15, relief: 1, contact: 2.4 }, left, right, units: left.concat(right), corpses: [], tacticalTime: 0, siegeOpts: {}, ground: { source: 'reach', at: () => ({ h: 0.3 }) } };
  const S = SIEGE.makeSiege(bf, { level, defender: 'right', engines: { ram: 0, ladders: 0, onager: 0 }, limit: 9999 });
  bf.siege = S;
  return { bf, S };
};

// 2. a siege: granary and shrine INSIDE the circuit (defender's side of the wall), farmhouse and windmill outside; the capital's ring in the citadel
{
  const { bf, S } = siegeField(2);
  CIVIL.ensure(bf, { wallAt: SIEGE.wallAt, capital: true });
  const s = S.s || 1;
  const inside = (b) => s * b.z > s * (s * SIEGE.wallAt(S, b.x));
  const where = bf.civil.list.map((b) => `${b.id.slice(6)} ${inside(b) ? 'in' : 'out'}`);
  const want = { granary: true, shrine: true, townring: true, farmhouse: false, windmill: false };
  const wrong = bf.civil.list.filter((b) => want[b.id.slice(6)] != null && inside(b) !== want[b.id.slice(6)]);
  if (!wrong.length && bf.civil.list.length >= 5) ok(`2 a capital's siege: ${where.join(', ')}`);
  else fail('2 siege placement', `${where.join(', ')} (wall s ${s})`);
}

// 3. a maulwyrm's breath that goes WIDE, through the REAL siege.tick: lands on the granary set where a wide breath falls, and fire takes it
{
  const { bf, S } = siegeField(1, 'maulwyrm');
  const beast = bf.left.find((u) => u.i === 9);
  const wz = SIEGE.wallAt(S, beast.ax); beast.az = S.s * wz - S.s * 1.5; beast.vz = beast.az;
  CIVIL.ensure(bf, { wallAt: SIEGE.wallAt });
  bf.civil.list = [{ id: 'civil-granary', x: beast.ax + 3, z: S.s * wz + S.s * 2, hp: 2, hp0: 2, stuff: 'timber', burning: 0, razed: false, why: 'harness', yaw: 0 }];
  const hit0 = BD.WALL.maulwyrm.hit; BD.WALL.maulwyrm.hit = 0;   // every breath wide (the roll is the siege's own)
  let t = 0; const dt = 1 / 30;
  try { while (t < 40 && !bf.civil.list[0].razed) { SIEGE.tick(bf, dt); bf.tacticalTime = (bf.tacticalTime || 0) + dt; t += dt; } } finally { BD.WALL.maulwyrm.hit = hit0; }
  const g = bf.civil.list[0], L = bf.civil.ledger;
  if (L.hits > 0 && L.burnt.includes('civil-granary') && g.razed) ok(`3 maulwyrm breaths all wide: ${L.hits} landed on the granary, it burned and came down at ${t.toFixed(1)} s (walls untouched: ${S.segs.filter((x) => x.breached).length} breaches)`);
  else fail('3 collateral', `hits ${L.hits} burnt ${L.burnt} razed ${g.razed} hp ${g.hp.toFixed(2)} t ${t.toFixed(1)}`);
}

// 4. true blows land on the wall exactly as before: no house is touched when the breath is true
{
  const { bf, S } = siegeField(1, 'maulwyrm');
  const beast = bf.left.find((u) => u.i === 9);
  const wz = SIEGE.wallAt(S, beast.ax); beast.az = S.s * wz - S.s * 1.5; beast.vz = beast.az;
  CIVIL.ensure(bf, { wallAt: SIEGE.wallAt });
  bf.civil.list = [{ id: 'civil-granary', x: beast.ax, z: S.s * wz + S.s * 2, hp: 2, hp0: 2, stuff: 'timber', burning: 0, razed: false, why: 'harness', yaw: 0 }];
  const hit0 = BD.WALL.maulwyrm.hit; BD.WALL.maulwyrm.hit = 1;
  let t = 0; const dt = 1 / 30;
  try { while (t < 20) { SIEGE.tick(bf, dt); bf.tacticalTime += dt; t += dt; } } finally { BD.WALL.maulwyrm.hit = hit0; }
  if (bf.civil.ledger.hits === 0 && bf.civil.list[0].hp === 2) ok(`4 true breaths strike the wall only (${(S.ledger.beast.maulwyrm || {}).volleys | 0} breaths, the granary untouched)`);
  else fail('4 true blows', `house hits ${bf.civil.ledger.hits}`);
}

// 5. where farmsteads stand: open country and the Reach have them, a plane's cavern tiles do not; and no house sits in the lines' span
{
  const g = (source) => ({ source, at: (x, z) => ({ h: 0.2 + Math.max(0, x) * 0.01 }) });
  const counts = ['reach', 'geodesy', 'noise', 'plane'].map((src) => [src, CIVIL.planFor({ seed: 11, g: { extentX: 24, lineZ: 15 }, ground: g(src) }).length]);
  const inLines = [];
  for (let seed = 1; seed <= 40; seed++) for (const b of CIVIL.planFor({ seed, g: { extentX: 24, lineZ: 15 }, ground: g('noise') })) if (Math.abs(b.x) < 24 * 0.7) inLines.push(`${seed}:${b.id}`);
  const plane = counts.find(([s]) => s === 'plane')[1];
  if (plane === 0 && counts.filter(([s]) => s !== 'plane').every(([, n]) => n >= 3 && n <= 7) && !inLines.length) ok(`5 houses by ground: ${counts.map(([s, n]) => `${s} ${n}`).join(', ')}; 40 open fields, none inside the lines' span`);
  else fail('5 ground', `${JSON.stringify(counts)} in lines ${inLines.slice(0, 5).join(' ')}`);
}

// 6. the paint passes are wired in order: far houses before the siege walls, near houses after the falling men; nothing moves a unit
{
  const src = fs.readFileSync(path.join(ROOT, 'live/src/game.js'), 'utf8');
  const iFar = src.indexOf("'far', this._civilSplit"), iWalls = src.indexOf('c3.bf.wallsPainted = this.paintSiegeWalls(ctx');
  const iFall = src.indexOf('this.paintFallingMen(ctx, c3, top, cols, rows, cellW, cellH);   // V1141_SPRITE_RANKS'), iNear = src.indexOf("'near', this._civilSplit");
  const { bf } = siegeField(2);
  const before = JSON.stringify(bf.units.map((u) => [u.ax, u.az, u.men]));
  CIVIL.ensure(bf, { wallAt: SIEGE.wallAt }); CIVIL.tick(bf, 1);
  const same = before === JSON.stringify(bf.units.map((u) => [u.ax, u.az, u.men]));
  if (iFar > 0 && iFar < iWalls && iNear > iFall && same) ok('6 far houses paint before the walls, near houses after the falling men; placing and burning moved no unit');
  else fail('6 wiring', `far ${iFar} walls ${iWalls} fall ${iFall} near ${iNear} units same ${same}`);
}

console.log(bad ? `v1212 civil harness FAILED ${bad} (ok ${okN})` : `v1212 civil harness OK ${okN}`);
process.exit(bad ? 1 : 0);
