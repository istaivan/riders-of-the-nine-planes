// tools/v1212_gesture_harness.mjs - V1212_GESTURE_CORES (12.12, Claude Opus 5.5). Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1212_gesture_harness.mjs
// Aura's twenty gesture cores on the Total War field (docs/AURA_GESTURE_CORES.md section 3 harness list), driven through the
// REAL field code: battlefield.rangedTick looses, beastfx.noteContact beats, siege.tick + beastsiege.aim lean on the gate.
// Node has no WebGL: these gates prove the pose each creature WOULD be drawn in and that nothing else moved; the pixels are the
// browser tour's (tools/v1212_gesture_tour.js).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as G from '../live/src/gesturecore.js';
import * as STAGE from '../live/src/monsterstage.js';
import * as MODELS from '../live/src/monstermodels.js';
import * as BFX from '../live/src/beastfx.js';
import * as BF from '../live/src/battlefield.js';
import * as SIEGE from '../live/src/siege.js';
import * as BEAST from '../live/src/beastsiege.js';
import * as SCALE from '../live/src/scaledoctrine.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1212 gesture harness');

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'live/polyasset/models/models.json'), 'utf8'));
MODELS.useManifest(manifest);
const rows = manifest.models;

// 0. module self-checks
for (const [name, M] of [['gesturecore', G], ['monstermodels', MODELS], ['beastfx', BFX], ['beastsiege', BEAST]]) {
  const p = M.selfCheck(); if (p.length) fail(`0 ${name}`, p.join('; ')); else ok(`0 ${name}.selfCheck clean`);
}

// 1. every core the plans name is a manifest row with its .glb on disk, and every one of the twenty is used
{
  const missing = G.CORE_IDS.filter((id) => !rows[id] || !fs.existsSync(path.join(ROOT, 'live/polyasset/models', rows[id].file)));
  if (missing.length) fail('1 cores on disk', missing.join(' ')); else ok(`1 all ${G.CORE_IDS.length} cores are manifest rows with their .glb on disk`);
  const inManifest = Object.keys(rows).filter((id) => id.startsWith('core-'));
  const extra = inManifest.filter((id) => !G.CORE_IDS.includes(id));
  if (extra.length) fail('1 unknown cores', `${extra.join(' ')} in the manifest but in no plan`); else ok(`1 the manifest's ${inManifest.length} core rows are exactly the plans' cores`);
}

// 2. every creature the stage can cast has a plan, and both its blows (melee, volley) a core (or 'self', which poses the identity)
{
  const castOf = (row) => {
    if (row.kind === 'edge') return STAGE.cast({ fig: { job: 'outsider', name: { oculant: 'the Oculant Tyrant', maulwyrm: 'the Maulwyrm', hoarlevian: 'the Hoar-Leviathan', pyrelisk: 'the Pyrelisk', graveregal: 'the Grave-Regal', uncolossus: 'the Un-Colossus' }[row.id], heads: 1 }, men: 1, men0: 1 });
    if (row.kind === 'nest') return STAGE.cast({ species: row.id, fig: { job: 'wing', name: row.id }, men: 40, men0: 40 });
    const NAME = { cinder: 'a cinder-man', rime: 'a rime-raider', gloam: 'gloamkin', sky: 'a sky-reaver', lizard: 'a lizardman' };   // the bestiary's own words
    return STAGE.cast({ fig: { job: 'adjunct', name: NAME[row.id] || row.id, glyph: '?' }, men: 4, men0: 4 });
  };
  const lines = [], holes = [];
  for (const row of STAGE.plan()) {
    const c = castOf(row);
    if (!c) { holes.push(`${row.id}: no cast`); continue; }
    const plan = G.planOf(c);
    if (!G.PLANS[plan]) { holes.push(`${row.id}: plan ${plan}`); continue; }
    const mode = c.attack && c.attack.mode === 'volley' ? 'volley' : 'melee';
    const gest = G.gestureOf(plan, c.attack, mode);
    const core = G.coreFor(plan, gest);
    if (!core && plan !== 'self') holes.push(`${row.id}: ${plan}.${gest} has no core`);
    lines.push(`${row.id}=${plan}.${gest}`);
  }
  if (holes.length) fail('2 plans', holes.join('; ')); else ok(`2 ${lines.length} stage ids each pose: ${lines.join(' ')}`);
  const beastmen = castOf({ kind: 'nest', id: 'beastmen' });
  if (G.planOf(beastmen) !== 'bestial') fail('2 beastmen', `plan ${G.planOf(beastmen)} (kind ${beastmen && beastmen.kind})`); else ok(`2 beastmen are bestial though the bestiary reads their kind as '${beastmen.kind}'`);
}

// 3. scale: each core drawn at (species height x core height / plan stature) stays inside the 0.6..1.4 the pose clamps to
{
  const out = [];
  for (const id of G.CORE_IDS) {
    const plan = id.split('-')[1];
    const r = rows[id].height / G.PLAN_TALL[plan];
    if (r < 0.6 || r > 1.4) out.push(`${id} ${r.toFixed(2)}`);
  }
  const doctrine = Object.entries(SCALE.PLAN_TALL).filter(([p, v]) => G.PLAN_TALL[p] !== v);
  if (out.length) fail('3 ratios', out.join(' ')); else ok('3 every core sits within 0.6-1.4 of its plan stature (no clamp needed)');
  if (doctrine.length) fail('3 doctrine', `gesturecore PLAN_TALL disagrees with scaledoctrine: ${doctrine.map(([p]) => p).join(' ')}`); else ok('3 gesturecore PLAN_TALL is scaledoctrine.PLAN_TALL (one scale)');
}

// field fixtures (the v1210 harness's shape)
const mk = (side, i, x, z, men, extra = {}) => Object.assign({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, files: 5, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.6 }, fig: { name: 'men', men }, order: 'hold', frontW: 4 }, extra);
const fieldOf = (left, right) => ({ seed: 7, g: { extentX: 24, lineZ: 15, relief: 1, contact: 2.4, attrition: true }, left, right, units: left.concat(right), corpses: [], volleys: [], tacticalTime: 0, tick: 0 });

// 4. a goblin warband looses through the REAL rangedTick -> its pose is the slight throw, rising then falling inside 0.3 s
{
  const gob = mk('left', 0, 0, 0, 30, { species: 'goblins', fig: { job: 'wing', name: 'goblins' } });
  const foe = mk('right', 1, 0, 6, 100);
  const bf = fieldOf([gob], [foe]);
  let t = 0; const dt = 1 / 30;
  while (gob.loosedAt == null && t < 8) { BF.rangedTick(bf, dt); t += dt; bf.tacticalTime = t; }
  const cast = STAGE.cast(gob);
  if (gob.loosedAt == null) fail('4 goblin loose', `no volley in 8 s (cast ${cast && cast.id}, volleys ${bf.volleys.length})`);
  else {
    const at = gob.loosedAt;
    const ks = [0, 0.05, 0.12, 0.2, 0.31].map((d) => { const p = G.pose(gob, at + d, cast, bf, rows); return p ? +p.k.toFixed(2) : null; });
    const p1 = G.pose(gob, at + 0.12, cast, bf, rows);
    const rises = ks[1] > ks[0] || ks[2] > ks[1];
    if (p1 && p1.plan === 'slight' && p1.gesture === 'throw' && p1.layers[1].core === 'core-slight-throw' && rises && ks[4] === null)
      ok(`4 goblins loosed '${cast.attack.name}' at ${at.toFixed(2)} s via rangedTick -> slight.throw k ${ks.join(' ')} (null = back at rest)`);
    else fail('4 goblin pose', `pose ${p1 && p1.plan}.${p1 && p1.gesture} layers ${p1 && p1.layers.map((l) => l.core).join(',')} k ${ks.join(' ')}`);
  }
}

// 5. a gnoll in the press: the REAL noteContact stamps the beat -> bestial lunge (coil ease-in, then release); a quiet gnoll is null
{
  const gn = mk('left', 0, 0, 0, 40, { species: 'gnolls', fig: { job: 'wing', name: 'gnolls' } });
  const foe = mk('right', 1, 0, 2, 100);
  const bf = fieldOf([gn], [foe]);
  const doc = globalThis.document; globalThis.document = doc || {};   // beastfx.prefersFx wants a document (the browser has one)
  const noted = BFX.noteContact(bf, gn, foe, 2.0);
  if (!doc) delete globalThis.document;
  const cast = STAGE.cast(gn);
  const ks = [0, 0.1, 0.2, 0.3, 0.45, 0.59].map((d) => { const p = G.pose(gn, 2.0 + d, cast, bf, rows); return p ? +p.k.toFixed(2) : null; });
  const quiet = G.pose(mk('left', 5, 9, 9, 40, { species: 'gnolls', fig: { job: 'wing', name: 'gnolls' } }), 2.2, cast, bf, rows);
  const coil = ks[1] < 0.2 && ks[2] < ks[3];
  if (noted && gn._lesserAt === 2.0 && coil && ks[3] >= 0.99 && ks[5] < 0.1 && quiet === null) ok(`5 gnoll contact beat at 2.00 s -> lunge k ${ks.join(' ')} (coil, strike, release); a quiet gnoll is not posed`);
  else fail('5 gnoll lunge', `noted ${noted} _lesserAt ${gn._lesserAt} k ${ks.join(' ')} quiet ${quiet && quiet.gesture}`);
}

// 6. a wolf pounce passes through the crouch (the wind core) and its body rises on the parabola, highest at the strike
{
  const wolf = mk('left', 0, 0, 0, 4, { fig: { job: 'adjunct', name: 'a wolf', glyph: 'w' }, inCombat: true, clashTimer: 0.0001 });
  const cast = STAGE.cast(wolf);
  const T = G.TIMING.quad;
  const seq = [0.05, 0.2, 0.36, 0.54, 0.7].map((u) => { wolf.clashTimer = u * T.D + 1e-6; const p = G.pose(wolf, 10 + u, cast, null, rows, 0); return p && { cores: p.layers.map((l) => (l.core || 'id').replace('core-quad-', '')).join('>'), dy: +p.layers[0].dy.toFixed(3), k: +p.k.toFixed(2) }; });
  const sawCrouch = seq.some((s) => s && s.cores.includes('crouch')), sawPounce = seq.some((s) => s && s.cores.includes('pounce'));
  // the leap: grounded while it coils, airborne between, landed ON the bite (k = 1 at the hold), apex mid-leap
  const coiled = seq[0], mid = seq[2], bite = seq[3];
  if (sawCrouch && sawPounce && coiled.dy > -0.01 && mid.dy < -0.2 && bite.k >= 0.99 && Math.abs(bite.dy) < 0.06) ok(`6 wolf pounce: ${seq.map((s) => s ? `${s.cores}(k${s.k},dy${s.dy})` : 'rest').join(' ')} - leaps after the coil, lands on the bite`);
  else fail('6 wolf pounce', JSON.stringify(seq));
}

// 7. the Un-Colossus at the gate, through the REAL siege.tick + beastsiege.aim: _beastWallMark is the gate, _wallBlowAt stamped, lean held at 50 %
{
  const left = [mk('left', 0, 0, -30, 400)];
  const right = [mk('right', 1, 0, 40, 100)];
  const col = mk('left', 9, 0, -2, 1, { fig: { name: 'the Un-Colossus', id: 'uncolossus' }, men0: 1, men: 1, marks0: 1, marks: 1 });
  left.push(col);
  const bf = { seed: 7, g: { extentX: 24, lineZ: 15, relief: 1, contact: 2.4 }, left, right, units: left.concat(right), corpses: [], tacticalTime: 0, siegeOpts: {} };
  const S = SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 0, ladders: 0, onager: 0 }, limit: 9999 });
  if (S.gate) { col.ax = S.gate.x; col.vx = col.ax; }
  const wz = SIEGE.wallAt(S, col.ax); col.az = S.s * wz - S.s * 1.5; col.vz = col.az;
  let t = 0; const dt = 1 / 30;
  while (t < 6 && !(col._beastWallMark && S.gate && col._beastWallMark === S.gate)) { SIEGE.tick(bf, dt); t += dt; bf.tacticalTime = t; }
  bf.siege = S;
  const cast = STAGE.cast(col);
  const p = G.pose(col, bf.tacticalTime, cast, bf, rows);
  if (S.gate && col._beastWallMark === S.gate && col._wallBlowAt != null && p && p.gesture === 'lean' && Math.abs(p.k - G.LEAN_HOLD) < 1e-9 && p.layers[1].core === 'core-colossus-lean')
    ok(`7 Un-Colossus at the gate after ${t.toFixed(1)} s (gate hp ${S.gate.hp.toFixed(0)}): lean held at k ${p.k}, wall blow stamped at ${col._wallBlowAt.toFixed(2)} s`);
  else fail('7 colossus lean', `gate ${!!S.gate} mark=gate ${col._beastWallMark === S.gate} blow ${col._wallBlowAt} pose ${p && p.gesture} k ${p && p.k}`);
}

// 8. a maulwyrm's wall blow (its breath at a course) poses the serpent strike through the coil
{
  const w = mk('left', 9, 0, 0, 1, { fig: { name: 'the Maulwyrm', id: 'maulwyrm', job: 'outsider' }, men0: 1, men: 1, _wallBlowAt: 5.0 });
  const cast = STAGE.cast(w);
  const T = G.TIMING.serpent;
  const seq = [0.1, 0.3, 0.45, 0.7].map((u) => { const p = G.pose(w, 5.0 + u * T.D, cast, null, rows); return p ? p.layers.map((l) => (l.core || 'id').replace('core-serpent-', '')).join('>') : 'rest'; });
  if (seq.join(' ').includes('coil') && seq.join(' ').includes('strike')) ok(`8 maulwyrm wall blow: ${seq.join(' ')}`);
  else fail('8 maulwyrm', seq.join(' '));
}

// 9. men never reach the pose path: their cast is null, and in game.js the pose line sits inside `if (stageCast) {`
{
  const men = [mk('left', 0, 0, 0, 100), mk('left', 1, 0, 0, 50, { fig: { name: 'archers', kind: 4, ranged: true } }), mk('right', 2, 0, 0, 80, { species: 'reavers', fig: { name: 'reavers' } })];
  const staged = men.filter((u) => STAGE.cast(u));
  const src = fs.readFileSync(path.join(ROOT, 'live/src/game.js'), 'utf8');
  const iCast = src.indexOf('const stageCast = STAGE.cast(u);');
  const iIf = src.indexOf('if (stageCast) {', iCast);
  const iPose = src.indexOf('GESTURE.pose(u,', iCast);
  const iPaint = src.indexOf('if (MODELS.paint(ctx, stageCast', iCast);
  const iClose = src.indexOf('if (STAGE.paint(ctx, stageCast', iCast);
  if (!staged.length && iCast > 0 && iIf > iCast && iPose > iIf && iPose < iPaint && iPaint < iClose) ok('9 men (foot, archers, reavers) are never staged; the pose call sits inside `if (stageCast)` before MODELS.paint - a men-only field draws as 12.11');
  else fail('9 men', `staged ${staged.length}; offsets cast ${iCast} if ${iIf} pose ${iPose} paint ${iPaint} stage ${iClose}`);
}

// 10. THE TOSS asks for the fall core and keeps the capsule: headless the renderer is off, so the 12.10 capsule still draws
{
  const calls = { n: 0 };
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (['fillStyle', 'strokeStyle', 'lineWidth', 'globalAlpha'].includes(k) ? undefined : () => { calls.n++; })), set: () => true });
  const bf = { tossed: [{ x0: 0, z0: 0, x1: 4, z1: 0, born: 0, T: 1.6, vy: 7.4, tumbles: 2, ink: '#6d3326', landed: false }] };
  const drawn = BFX.paintTossed(ctx, bf, 0.8, (x, y, z) => ({ px: x * 10, py: 100 - y * 10, depth: 10 }), () => 20);
  const src = fs.readFileSync(path.join(ROOT, 'live/src/beastfx.js'), 'utf8');
  if (drawn === 1 && calls.n > 8 && src.includes('MODELS.paintCore(ctx, FALL_CORE')) ok(`10 THE TOSS: fall core asked first; headless the capsule drew (${calls.n} calls)`);
  else fail('10 toss', `drawn ${drawn} calls ${calls.n}`);
}

// 11. identity resolution, measured: which nest species find their own body in the manifest
{
  const species = ['kobolds', 'goblins', 'boggarts', 'gloamkin', 'gnolls', 'bugbears', 'beastmen', 'hobgoblins', 'ogres', 'lizardfolk', 'troglodytes', 'skyreavers'];
  const res = species.map((s) => `${s}->${MODELS.resolveId(s) || 'NONE'}`);
  const none = species.filter((s) => !MODELS.resolveId(s));
  if (none.length) fail('11 identities', `no body for: ${none.join(' ')} (${res.join(' ')})`); else ok(`11 every nest species resolves to a body: ${res.join(' ')}`);
}

// 12. cost: pose() per mark per frame
{
  const gn = mk('left', 0, 0, 0, 40, { species: 'gnolls', fig: { job: 'wing', name: 'gnolls' }, inCombat: true, clashTimer: 3 });
  const cast = STAGE.cast(gn);
  const N = 200000; const t0 = process.hrtime.bigint();
  for (let i = 0; i < N; i++) G.pose(gn, i * 0.016, cast, null, rows, i % 12);
  const us = Number(process.hrtime.bigint() - t0) / 1000 / N;
  if (us < 5) ok(`12 pose() costs ${us.toFixed(2)} us per mark (12 marks x 20 squads x 60 fps = ${(us * 12 * 20 * 60 / 1000).toFixed(1)} ms/s)`);
  else fail('12 cost', `${us.toFixed(2)} us per call`);
}

console.log(bad ? `v1212 gesture harness FAILED ${bad} (ok ${okN})` : `v1212 gesture harness OK ${okN}`);
process.exit(bad ? 1 : 0);
