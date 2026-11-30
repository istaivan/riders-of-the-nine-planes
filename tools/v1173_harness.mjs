// ============================================================================
// v11.73 harness — The Nest's Own Men (Claude, 2026-10-22). docs/DOUGLAS_DECISIONS_2026-10-22.md.
//
//   0. screens VERSION is 11.73 or later;
//   1. unittypes' self-check: the nest dice (a third each of 5 / 8 / 15 a point; 1 in 50 at 40 + 3d8);
//   2. a nest's siege: the nest's own warband against what the rider has with him, not his whole house;
//   3. the siege clock is 600 s;
//   4. the deeds, rescaled: a deed's power on the board is the new table's, through the game's own path.
//
//   node --import ./tools/register_hooks.mjs tools/v1173_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { VERSION } = await import('../live/src/screens.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');
const UNITS = await import('../live/src/unittypes.js');
const SIEGE = await import('../live/src/siege.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('v11.73 harness');
const [vMaj, vMin] = String(VERSION).split('.').map((s) => parseInt(s, 10));
if (!(vMaj > 11 || (vMaj === 11 && vMin >= 73))) fail('0 version', `screens VERSION is ${VERSION}`);
else ok('0 screens VERSION ' + VERSION);
{
  const p = UNITS.selfCheck();
  const tally = { 5: 0, 8: 0, 15: 0, rare: 0 };
  for (let i = 0; i < 5000; i++) { const x = UNITS.nestMenPerPoint(Math.imul(i + 7, 40503) >>> 0); if (x >= 43) tally.rare++; else tally[x]++; }
  if (p.length) fail('1 self', p.join('; '));
  else ok(`1 unittypes self-check; the nest dice over 5,000 nests: ${tally[5]} at 5 a point, ${tally[8]} at 8, ${tally[15]} at 15, ${tally.rare} (1 in ${Math.round(5000 / Math.max(1, tally.rare))}) at 40 + 3d8`);
}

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
  g.cutscene = null;
  g.movesMade = 600;
  claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
  g.greatGame.seatPlayer(g.ascent);
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'march';
  return g;
}

// ---- 2. a nest's siege ----
{
  const g = boot(11740);
  const m = g.march;
  let spot = null;
  for (let y = 4; y < m.h - 4 && !spot; y++) for (let x = 4; x < m.w - 4 && !spot; x++) {
    if (m.tiles[y][x] === 'plains' && !(m.objects || []).some((o) => o && Math.abs(o.x - x) + Math.abs(o.y - y) < 3)) spot = { x, y };
  }
  const N = { id: 'nest:h1173:probe', species: 'gnolls', name: 'Probe Kraal', bands: [], strength: 10, nextBand: 99999, seq: 0, form: 'village', depth: 1 };
  const o = { kind: 'nest', x: spot.x, y: spot.y, nest: N, name: N.name };
  m.objects.push(o);
  const per = g.nestMenPer(N);
  const want = UNITS.menOfNest(N.strength, per);
  const opened = g.openNestSiege(o);
  const bf = g.cut3d && g.cut3d.bf;
  const S = bf && bf.siege;
  const side = (s) => (s === 'left' ? bf.left : bf.right).reduce((n, u) => n + (u.men0 | 0), 0);
  const theirs = S ? side(S.defender) : 0, mine = S ? side(S.attacker) : 0;
  const house = UNITS.menOfHouse(g.greatGame.playerLord.power | 0, 1);
  if (!opened || !S) fail('2 open', 'the nest\'s siege did not open');
  else if (!(theirs >= want * 0.65 && theirs <= want * 1.05)) fail('2 nest', `the kraal fielded ${theirs} for a warband of ${want} (${per} a point)`);
  else if (!(mine < house * 0.5)) fail('2 company', `the rider brought ${mine} against a house of ${house}`);
  else ok(`2 a kraal of strength ${N.strength} at ${per} men a point fields its own ${theirs} (warband ${want}, the levy turned out by the ground); the rider brings his company of ${mine}, not his house of ${house.toLocaleString()}`);
  try { g.closeGreatField(); } catch (_) { /* closed */ }
}

// ---- 3. the clock ----
{
  if (SIEGE.LIMIT !== 600) fail('3 clock', `siege.LIMIT is ${SIEGE.LIMIT}`);
  else ok('3 the siege clock is 600 s');
}

// ---- 4. the deeds ----
{
  const g = boot(11741);
  const gg = g.greatGame;
  const own = [...(gg.playerLord.holdings || [])][0] || 'material';
  const gains = {};
  for (const k of ['clear', 'warden', 'stanchion', 'seal', 'jest', 'march', 'secret']) {
    const p0 = g.ascent.power | 0;
    const infl = g.boardDeed(k, own);
    gains[k] = infl ? infl.gain : null;
    void p0;
  }
  const want = { clear: 1, warden: 3, stanchion: 5, seal: 12, jest: 2, march: 1, secret: 1 };
  const bad = Object.keys(want).filter((k) => gains[k] !== want[k]);
  if (bad.length) fail('4 deeds', `gains ${JSON.stringify(gains)}`);
  else ok(`4 the deeds on today's board: clear ${gains.clear}, warden ${gains.warden}, stanchion ${gains.stanchion}, seal ${gains.seal}, jest ${gains.jest}, march ${gains.march}, secret ${gains.secret}`);
}

console.log(problems.length ? `v11.73 harness: ${problems.length} problem(s)` : 'v11.73 harness: a nest fights with its own men, a siege has its hour, and a deed is worth today\'s board');
process.exit(problems.length ? 1 : 0);
