// ============================================================================
// RIDER SEX HARNESS — v11.05. The rider can be a woman (Douglas, 2026-10-17:
// "the answer is yes"), and Edge pieces move among the houses.
//
//   1. ridersex.js self-check: an even draw, a seed repeats, a choice holds.
//   2. a new run with "a woman" chosen: the one fact on player and ascent; her
//      address is the woman's (cavalière), and her rank on the bar is too.
//   3. the save carries her; an older save (no field) restores a man.
//   4. the pause menu: R cycles the choice and its row takes a click.
//   5. a house carrying a piece loses it to whoever takes its ground — you,
//      through greatgame.seize, the one function every house uses — and a
//      friendly house may send you one.
//
//   node --import ./tools/register_hooks.mjs tools/ridersex_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const RIDERSEX = await import('../live/src/ridersex.js');
const EDGE = await import('../live/src/edgepieces.js');
const { feudalRankName } = await import('../live/src/ascent.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('rider sex harness');

{
  const s = RIDERSEX.selfCheck();
  if (s.length) fail('1 rules', s.join('; ')); else ok('1 ridersex.js self-check: an even draw, a seed repeats, a choice holds');
}

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null;
  return g;
}

// ---- 2. a woman, chosen ------------------------------------------------------------
while (RIDERSEX.loadMode() !== 'f') RIDERSEX.cycleMode();
const g = boot(11051);
{
  if (g.riderSex !== 'f' || g.ascent.sex !== 'f' || g.player.sex !== 'f') fail('2 fact', `rider ${g.riderSex}, ascent ${g.ascent.sex}, player ${g.player.sex}`);
  else ok('2 "a woman" chosen: the rider, her ground and her body carry one fact');
  const addr = g.playerAddress();
  if (!/cavalière/.test(addr.full) || /cavalier/.test(addr.full)) fail('2 address', `her address is "${addr.full}"`);
  else ok(`2 her address: "${addr.short}"`);
  g.debugElevate(); g.cutscene = null; g.heraldOffice = null;
  const rank = feudalRankName(g.ascent);
  const asMan = feudalRankName({ ...g.ascent, sex: 'm' });
  if (!rank) fail('2 rank', 'F10 left her without a rank');
  else if (rank === asMan && /Baron|Duke|Count|Earl|Emperor|Viscount|Graf|Marquess|King/.test(asMan)) fail('2 rank', `her rank on the bar is the man's: ${rank}`);
  else ok(`2 her rank on the bar: ${rank} (a man would be ${asMan})`);
}

// ---- 3. the save -------------------------------------------------------------------
{
  const st = g.serializeRun();
  if (st.riderSex !== 'f') fail('3 save', `the save carries ${st.riderSex}`);
  else ok('3 the save carries her');
  const g2 = boot(11052);
  try { g2.restoreRun ? g2.restoreRun(JSON.parse(JSON.stringify(st))) : g2._restoreRun(JSON.parse(JSON.stringify(st))); } catch (e) { fail('3 restore', String(e && e.message)); }
  if (g2.riderSex !== 'f' || g2.ascent.sex !== 'f') fail('3 restore', `restored as ${g2.riderSex}`);
  else ok('3 a restored Journey keeps her');
  const old = JSON.parse(JSON.stringify(st)); delete old.riderSex;
  const g3 = boot(11053);
  try { g3.restoreRun ? g3.restoreRun(old) : g3._restoreRun(old); } catch (e) { fail('3 old', String(e && e.message)); }
  if (g3.riderSex !== 'm') fail('3 old', `a pre-v11.05 Journey restored as ${g3.riderSex}`);
  else ok('3 a Journey saved before v11.05 keeps the man it always was');
}

// ---- 4. the pause menu ---------------------------------------------------------------
{
  // A fresh game: booting the restore checks' games above re-pointed the key
  // listeners at the last one booted (dom.resetListeners), so keys sent now
  // would reach that game, not g. Pausing is not what is under test (P is
  // guarded by modals in some states); the pause sheet's own rows and keys are.
  const gp = boot(11054);
  gp.state = 'play'; gp.render();
  gp.pauseGame();
  if (gp.state !== 'paused') fail('4 pause', `the state is ${gp.state}`);
  else {
    gp.render();
    const row = (gp._menuHits || []).find((h) => h && h.key === 'r');
    if (!row) fail('4 row', 'the rider\'s row is not on the pause sheet');
    else if (gp.menuKeyAt(row.x + row.w / 2, row.y + row.h / 2) !== 'r') fail('4 row', 'the rider\'s row is buried under something else');
    else ok('4 the pause sheet carries the rider\'s row, on top');
    const before = RIDERSEX.loadMode();
    pressKey('r');
    const after = RIDERSEX.loadMode();
    if (after === before) fail('4 cycle', 'R did not change the next rider');
    else if (gp.state !== 'paused') fail('4 stays', 'R resumed the game');
    else ok(`4 R cycles the next rider (${before} -> ${after}) and the pause stays`);
  }
}

// ---- 5. Edge pieces among the houses ---------------------------------------------------
{
  const gg = g.greatGame;
  const lords = (gg && gg.lords || []).filter((l) => l && !l.isPlayer);
  const carrying = lords.filter((l) => l.edgePurse && Object.keys(l.edgePurse).length).length;
  ok(`5 ${carrying} of ${lords.length} houses start carrying a piece (about one in eight)`);
  // a house that carries a piece loses it with its ground: through the one
  // seize. At turn 0 no house borders another (measured: 316 of 316 pairs off
  // the front), so the board is grown first; then every pair is tried.
  for (let i = 0; i < 160; i++) gg.step();
  const holders = (gg.lords || []).filter((l) => l && !l.isPlayer && l.holdings && l.holdings.size);
  let took = null, prey = null;
  for (const pr of holders) {
    if (took) break;
    for (const taker of holders) {
      if (taker === pr || took) continue;
      prey = pr;
      prey.edgePurse = { heartcoal: 1 };
      const had = (taker.edgePurse && taker.edgePurse.heartcoal) | 0;
      const p0 = taker.power;
      taker.power = (taker.power | 0) + 400;
      let res = false;
      try { res = gg.seize(taker, prey); } catch (_) { res = false; }
      taker.power = p0;
      if (res) took = { taker, had };
    }
  }
  if (!holders.length) fail('5 board', 'no house holds ground');
  else if (!took) fail('5 seize', `no house could take ${prey.name}'s ground through seize`);
  else if ((prey.edgePurse.heartcoal | 0) || ((took.taker.edgePurse && took.taker.edgePurse.heartcoal) | 0) !== took.had + 1) fail('5 seize', `the piece did not pass: prey ${JSON.stringify(prey.edgePurse)}, taker ${JSON.stringify(took.taker.edgePurse)}`);
  else {
    const note = (gg._edgeSpoils || []).find((x) => x.piece === 'heartcoal');
    if (!note) fail('5 note', 'the board did not note the piece for the game to say');
    else ok(`5 ${took.taker.name} takes ground off ${prey.name} through seize, and the heartcoal with it`);
  }
  // a friendly house sends you a piece within a few seasons
  // v11.53 — the friend is read off the LIVE board: consolidate replaces the lords array between here and the
  // seize above (measured), so a house captured earlier may no longer sit on it
  const friend = (gg.lords || []).find((l) => l && !l.isPlayer && !l.ruined && l.holdings && l.holdings.size) || lords[0];
  friend.edgePurse = { rootsap: 3 };
  friend.favour = 9;
  const purse0 = (g.edgePurse.rootsap | 0);
  let sent = 0;
  for (let s = 0; s < 24 && !sent; s++) {
    g._season = (g._season | 0) + 1;
    g.edgeSeason();
    sent = (g.edgePurse.rootsap | 0) - purse0;
  }
  if (sent !== 1) fail('5 gift', `a friend at favour 9 sent ${sent} vials in 24 seasons`);
  else ok(`5 ${friend.name}, a friend, sends you a vial of root-sap; it carries ${friend.edgePurse.rootsap} still`);
  // the player's purse is the board's player lord's purse
  if (gg.playerLord) {
    g.bindEdgePurse();
    if (gg.playerLord.edgePurse !== g.edgePurse) fail('5 bind', 'the board does not carry your purse');
    else ok('5 the board\'s seat for you carries your own purse');
  }
}

// leave the store as the default for other harnesses
while (RIDERSEX.loadMode() !== 'draw') RIDERSEX.cycleMode();

console.log(problems.length ? `rider sex: ${problems.length} problem(s)` : 'rider sex: all ok');
process.exit(problems.length ? 1 : 0);
