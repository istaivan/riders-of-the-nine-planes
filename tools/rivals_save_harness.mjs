// ============================================================================
// RIVALS SAVE HARNESS — WP4: the rivals roster in the save. v9.94.
//
//   node --import ./tools/register_hooks.mjs tools/rivals_save_harness.mjs
//
// The roster was the last Great Game actor a save dropped: reload and every
// rider on the road was re-rolled to their spawn tile, unwounded, unread.
// The save now carries `rivalsCo` — the roster's eight mutable columns
// through the C codec's format (c/codec.c: R9NP header, delta + zigzag +
// varint columns, FNV-1a over the payload), mirrored byte-for-byte by a JS
// twin in rivals.js so this harness proves the round trip without wasm.
// Mount, locomotion, arcana, nerve and gear re-derive from the spawn seed
// in rivalsBegin; the columns carry what play changed.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const RIV = await import('../live/src/rivals.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {}; g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  guard = 0;
  while (g.cutscene && guard++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  return g;
}

function toMarch(g) {
  const R = regionsOf(g.reach, 'reach');
  g.regionId = R[0].id; g.march = null; g.enterMarch(true);
  g.state = 'march';
}

const snap = (g) => RIV.rivalsAll().map((r) => ({
  i: r.i, x: r.x, y: r.y, name: r.name, seen: r.seen,
  hp: RIV.rivalsRead(r.i, g) ? RIV.rivalsRead(r.i, g).hp : 0,
  standing: RIV.rivalsStanding(r.i),
}));

console.log('rivals save harness');

// ---- 0. the codec twin round-trips columns, and refuses a corrupt blob -------
{
  let threw = null;
  try {
    const cols = [
      [3, 4, 4, 900], [10, 9, 9, -2], [3, 4, 5, 6], [10, 10, 11, 11],
      [40, 38, 38, 1], [0, 2, 2, 0], [-300, -299, 0, 32767], [67, 67, 67, 3],
    ];
    const b64 = RIV.rivalsEncodeCo(cols);
    if (typeof b64 !== 'string' || !b64.length) throw new Error('encode returned nothing');
    const back = RIV.rivalsDecodeCo(b64);
    if (!back || back.length !== 8) throw new Error('decode lost the columns');
    for (let c = 0; c < 8; c++) for (let r = 0; r < 4; r++) {
      if (back[c][r] !== cols[c][r]) throw new Error(`col ${c} row ${r}: ${back[c][r]} !== ${cols[c][r]}`);
    }
    const bad = b64.slice(0, 8) + (b64[8] === 'A' ? 'B' : 'A') + b64.slice(9);
    if (RIV.rivalsDecodeCo(bad) !== null) throw new Error('a flipped byte decoded anyway (checksum slept)');
    if (RIV.rivalsDecodeCo('not a blob') !== null) throw new Error('garbage decoded');
    if (RIV.rivalsDecodeCo(null) !== null) throw new Error('null decoded');
  } catch (e) { threw = e; }
  if (threw) fail('0 codec', threw.message);
  else ok('0 the JS codec twin round-trips 8 columns byte-exact and refuses corruption');
}

// ---- 1. a save on the March carries the roster as it stands ------------------
const g = boot(9941);
toMarch(g);
const n0 = RIV.rivalsCount();
if (!n0) fail('1 roster', 'no rivals took the road on seed 9941');
for (let i = 0; i < 6; i++) { try { g.stepMarchRivals(); } catch (_) {} }
// Play changes the roster in ways a re-roll cannot reproduce: rider 0 is
// wounded, marked up in standing, and standing somewhere spawn never put
// them. (The twin is the backing headless; its setters are the roster's.)
if (n0) {
  RIV.TWIN.setHp(0, 7);
  RIV.TWIN.setStanding(0, 42);
  RIV.TWIN.setX(0, (g.march.x | 0) + 3); RIV.TWIN.setY(0, g.march.y | 0);
}
const before = snap(g);
const saved = g.serializeRun();
if (!saved.rivalsCo || typeof saved.rivalsCo !== 'string') fail('1 save', 'serializeRun carries no rivalsCo');
else if (!saved.rivalsMarch) fail('1 save', 'serializeRun carries no rivalsMarch key');
else ok(`1 the save carries rivalsCo (${saved.rivalsCo.length} chars for ${n0} riders) keyed to this March`);

// ---- 2. a fresh run restored from that save stands where they stood ----------
{
  let threw = null;
  try {
    const g2 = boot(9941);
    // A real reload is a fresh page: the roster singleton starts empty.
    // (In one process it would otherwise still hold rider 0's wounds and
    // the check would pass against its own leftover state.)
    RIV.rivalsClear();
    const okk = g2.deserializeRun(JSON.parse(JSON.stringify(saved)));
    if (!okk) throw new Error('deserializeRun refused the save');
    if (g2.state !== 'march' && !g2.march) { toMarch(g2); }
    // March entry spawns the riders (enterMarch -> spawnMarchFolk); a
    // restore that lands beside the March still walks that door.
    if (RIV.rivalsCount() === 0 && g2.march) g2.spawnMarchRivals();
    const after = snap(g2);
    if (after.length !== before.length) throw new Error(`roster ${before.length} before, ${after.length} after`);
    let moved = 0;
    for (let i = 0; i < before.length; i++) {
      const a = before[i], b = after[i];
      if (a.x !== b.x || a.y !== b.y) moved++;
      if (a.hp !== b.hp) throw new Error(`rider ${i} hp ${a.hp} -> ${b.hp}`);
      if (a.standing !== b.standing) throw new Error(`rider ${i} standing ${a.standing} -> ${b.standing}`);
      if (a.name !== b.name) throw new Error(`rider ${i} renamed "${a.name}" -> "${b.name}"`);
    }
    if (moved) throw new Error(`${moved} rider(s) teleported on reload`);
  } catch (e) { threw = e; }
  if (threw) fail('2 restore', threw.message + '\n' + threw.stack);
  else ok('2 reload stands every rider where they stood, at their hp, standing and name');
}

// ---- 3. an older save (no rivalsCo) restores untouched ------------------------
{
  let threw = null;
  try {
    const old = JSON.parse(JSON.stringify(saved));
    delete old.rivalsCo; delete old.rivalsMarch;
    const g3 = boot(9941);
    if (!g3.deserializeRun(old)) throw new Error('an older save was refused');
  } catch (e) { threw = e; }
  if (threw) fail('3 old save', threw.message);
  else ok('3 a save without rivalsCo restores as before (additive)');
}

if (problems.length) { console.log(`rivals save harness: ${problems.length} problem(s)`); process.exit(1); }
console.log('rivals save harness: the roster rides the save');
