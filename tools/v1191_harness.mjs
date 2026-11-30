// tools/v1191_harness.mjs
// V1191_THE_REST_KEPT - the plain-OPEN plates of ledger V1190, kept: the
// moongate's gallop, the follower's point, the road at half, the reliefs'
// sight and hearing, the Bestiary recalled, the Bureau's card, the vault's
// recess, the pasture, the Unissued Case (sworn at last, and paid), the
// Threat Map's cells and the wake's ink (sets here; paint by eye). Plus the
// column log's [object Object], seen on the glass in the 11.90 ride.
// Gated groups stay Douglas's (twentyseven, first-survey/parcel-card,
// gate-network) and no polybrag number was touched.
//
//   node --import ./tools/register_hooks.mjs tools/v1191_harness.mjs
import { readFileSync } from 'fs';
import { installDom } from './domstub.mjs';
const dom = installDom();

const problems = [];
const check = (ok, msg) => {
  if (ok) console.log('  ok     ', msg);
  else { problems.push(msg); console.log('  FAIL   ', msg); }
};
const rd = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const gs = rd('../live/src/game.js');
const ls = rd('../live/src/look.js');
const SCR = await import('../live/src/screens.js');
const IP = await import('../live/src/inplay.js');
const PB = await import('../live/src/polybrag.js');
const LOOK = await import('../live/src/look.js');
const { CODE } = await import('../live/src/almanac.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');

const [maj, min] = String(SCR.VERSION).split('.').map(Number);
check(maj > 11 || (maj === 11 && min >= 90), '0 the version is 11.90 or later');
check(IP.MARK_REST === 'V1191_THE_REST_KEPT', '0b the rest-kept marker stands');

// ---- 1. arithmetic ------------------------------------------------------------
{
  const p = IP.selfCheck();
  check(p.length === 0, '1a inplay.selfCheck is clean' + (p.length ? ': ' + p.join('; ') : ''));
  check(PB.selfCheck().length === 0, '1b polybrag.selfCheck is still clean (the numbers were not touched)');
}

// ---- 2. the new keepers' calculators have callers ------------------------------
{
  const names = Object.keys(PB).filter((k) => /^(calc|check|is)[A-Z]/.test(k));
  const ip = rd('../live/src/inplay.js');
  const hold = rd('../live/src/holding.js');
  const called = names.filter((n) => new RegExp(`\\b${n}\\(`).test(gs.replace(/import \{[\s\S]*?\} from '\.\/polybrag\.js';/, ''))
    || new RegExp(`PB\\.${n}\\(`).test(ip) || new RegExp(`\\b${n}\\(`).test(hold.replace(/import \{[^}]*\} from '\.\/polybrag\.js';/, '')));
  console.log(`         ${called.length} of ${names.length} calculators are called from play`);
  check(called.length >= 51, `2a at least 51 calculators called (43 at v11.90), got ${called.length}`);
  for (const n of ['calcFollowerAttackBonus', 'calcRoadTravelCost', 'calcSteppeVisionBonus',
    'calcCavernAcousticListenRange', 'calcRecallAnatomyActive', 'checkBureauRequisition',
    'calcWithheldStrictureBonus', 'calcGrassGrazingVitality']) {
    check(called.includes(n), `2b ${n} has a caller`);
  }
  for (const a of ['INPLAY.gallopHeld(this, dir)', 'INPLAY.roadCost(this, x, y', 'INPLAY.roadSpent(this, cost)',
    'INPLAY.steppeReach(this)', 'INPLAY.clearEssence(this, cleared, depth1, CODE)',
    'INPLAY.armsColumn(this, volley)', 'INPLAY.requisition(this, site, plan)',
    'INPLAY.cavernPing(this, e)', 'INPLAY.threatCells(this)']) {
    check(gs.includes(a), `2c seam stands: ${a}`);
  }
  check((gs.match(/INPLAY\.gallopHeld\(this, dir\)/g) || []).length === 2, '2d the gallop holds at BOTH stride sites');
  check(ls.includes('INPLAY.recallBits(g, e, proto)'), '2e seam stands: look recalls the bestiary');
}

// ---- a live rider ---------------------------------------------------------------
function pressKey(key) {
  const d = globalThis.__riderDom;
  const ev = { key, code: key, preventDefault() {}, stopPropagation() {}, repeat: false, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false };
  for (const fn of (d.listeners && d.listeners.keydown) || []) fn(ev);
}
function boot() {
  const d = globalThis.__riderDom;
  d.resetListeners();
  const g = new Game(d.canvas);
  g.render = () => {}; g.loop = () => {};
  g.runSeed = 1191;
  g._noDeathCinematic = true;
  g.newRun(MOUNTS[0], { seed: 1191 });   // V1216_SEED_V1191 - the seed above, where newRun reads it (it overwrote runSeed from Date.now())
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  guard = 0;
  while (g.cutscene && guard++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.arrivalGrace = 0; g._justCrossed = false;
  return g;
}
const clearFoes = (g) => { g.enemies = []; g.folk = []; };
const foe = (g, x, y, over = {}) => {
  const e = Object.assign({ x, y, type: 'test', glyph: 't', color: '#fff', name: 'test foe', hp: 900, hpMax: 900, atk: 10, xp: 0, essence: 0,
    frozen: 0, conductive: false, arcana: null, charged: 0, chargeDmg: 0, chargeFromGraze: false, proof: null }, over);
  g.enemies.push(e); return e;
};
function strip(g, len = 14) {
  const p = g.player; const T = g.world.tiles;
  for (let i = -4; i <= len; i++) for (let j = -3; j <= 3; j++) {
    const x = p.x + i, y = p.y + j;
    if (T[y] && T[y][x] !== undefined && x > 0 && y > 0) { T[y][x] = 0; if (g.world.lith && g.world.lith[y]) g.world.lith[y][x] = null; if (g.world.secret && g.world.secret[y]) g.world.secret[y][x] = null; }
  }
  g.tricks = []; g.player.facing = 'right';
}

let g;
try {
  g = boot();
  check(g.state === 'play' && !!g.world, '3a a live plane under a live rider');
  const p = g.player;

  // -- 4. the gallop, unhindered while the gate carries her --
  clearFoes(g); strip(g);
  p.hazardImmune = 9; p.momentum = 0;
  g.playerMove('right'); g.playerMove('right'); g.playerMove('right');
  const built = p.momentum;
  g.playerMove('up');
  const turnedKept = p.momentum;
  check(built >= 2 && turnedKept > built, `4a the gallop rides through the turn (${built} -> ${turnedKept})`);
  delete p.hazardImmune;
  g.playerMove('up');
  g.playerMove('right');
  check(p.momentum === 1, `4b and bare, the next turn spills it as ever (momentum ${p.momentum})`);

  // -- 5. the pasture + the vault recess (stride-borne keepers) --
  strip(g); p.hp = 10;
  IP.onTurn(g);
  check(p.hp === 11 && IP.count(g, 'surface-verdant') >= 1, `5a verdant ground grazes a point back (hp ${p.hp}) on ${g.planeDef && g.planeDef.id}`);
  const packN = ((g.kit && g.kit.pack) || []).length;
  const artN = (g.foundArtifacts || []).length;
  g.world.vault = { cells: [[p.x, p.y]] };
  IP.onStride(g);
  const got = ((g.kit && g.kit.pack) || []).length > packN || (g.foundArtifacts || []).length > artN || ((g.loot || []).length > 0);
  check(got && IP.count(g, 'vault-plan') === 1, '5b the vault plan: standing in the room finds its recess, once');
  IP.onStride(g);
  check(IP.count(g, 'vault-plan') === 1, '5c and not twice');

  // -- 6. the column: arms lent, and a log with no object in it --
  strip(g); clearFoes(g);
  const lines = [];
  const origLog = g.pushLog.bind(g);
  g.pushLog = (t, c) => { lines.push(String(t)); return origLog(t, c); };
  g.ascent = g.ascent || {}; g.ascent.arms = { test: 1 };
  g.turns = 6;
  foe(g, p.x + 2, p.y);
  const foeHp = g.enemies[0].hp;
  g.columnAssist();
  check(g.enemies[0].hp < foeHp && IP.count(g, 'arms') >= 1, `6a arms lend the column its point a man (${foeHp} -> ${g.enemies[0].hp})`);
  const closes = lines.filter((l) => l.includes('column closes'));
  check(!lines.some((l) => l.includes('[object Object]')), '6b no [object Object] anywhere in the column log' + (closes.length ? `: "${closes[0]}"` : ' (no closes line this turn)'));
  g.pushLog = origLog;

  // -- 7. the reliefs: sight on the steppe, hearing in the dark --
  const reach = g.revealReach();
  const base = 5 + g.sightReach();
  check(reach === base + 2, `7a the Steppe relief: reveal ${reach} against ${base} bare on ${g.planeDef && g.planeDef.id}`);
  check(IP.cavernPing(g, { x: p.x + 2, y: p.y, hp: 3 }) === false, '7b no hearing trick on the open steppe');
  const cells = IP.threatCells(g);
  check(cells.length >= 3, `7c the Threat Map marks its cells (${cells.length} around the standing foe)`);

  // -- 8. the Bestiary, recalled on examination --
  clearFoes(g); strip(g);
  foe(g, p.x + 1, p.y, { type: 'imp', name: 'fen imp', arcana: 'ember', atk: 7 });
  g._ipRecalled = {};
  const seen0 = IP.count(g, 'bestiary');
  const d = LOOK.describeTile(g, p.x + 1, p.y);
  check(!!d && d.detail.includes('Rime answers it') && d.detail.includes('blow 7'), `8a examine recalls reach, blow and answer: "${d && d.detail}"`);
  check(IP.count(g, 'bestiary') === seen0 + 1, '8b and the plate tallies the beast once');

  // -- 9. the Unissued Case: sworn, judged, paid --
  g.toggleStricture(6);
  check((g.sworn || []).includes(CODE[6].id) && CODE[6].withheld === true, `9a a withheld stricture can be sworn (${CODE[6].id})`);
  let judged = true;
  try { g.judgeCode(); } catch (_) { judged = false; }
  check(judged, '9b the Code adjudicates a withheld oath without choking');
  const ess0 = g.essence | 0;
  const paid = IP.clearEssence(g, true, (g.depth | 0) + 1, CODE);
  check(paid > 0 && (g.essence | 0) === ess0 + paid, `9c a clear under the oath pays (+${paid} essence)`);

  // -- 10. the road at half (keeper arithmetic on a March-shaped stub) --
  const mg = { march: { tiles: [['road', 'plains']], works: {}, x: 0, y: 0 } };
  check(IP.roadCost(mg, 0, 0, 1) === 0.5 && IP.roadCost(mg, 1, 0, 2) === 2, '10a paved halves, plain ground does not');

  // -- 11. a short honest ride with everything live --
  clearFoes(g); strip(g);
  let threw = '';
  try { for (let i = 0; i < 24; i++) { g.playerMove(i % 3 === 2 ? 'down' : 'right'); if (g.state !== 'play') break; } } catch (err) { threw = String((err && err.message) || err); }
  check(!threw && g.state === 'play', '11a twenty-four strides with the rest kept, still riding' + (threw ? ': ' + threw : ''));
} catch (err) {
  problems.push('harness threw: ' + String((err && err.stack) || err).split('\n').slice(0, 3).join(' | '));
}

console.log(problems.length ? `\nV1191 FAILED: ${problems.length}\n - ` + problems.join('\n - ') : '\nV1191 OK');
if (problems.length) process.exit(1);
