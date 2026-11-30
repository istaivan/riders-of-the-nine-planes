// ============================================================================
// WONDERS HARNESS — works of the age, through the real play paths. v9.62.
//
//   node --import ./tools/register_hooks.mjs tools/wonders_harness.mjs
//
// Douglas, 2026-10-13: wonders procedural and fit to each run's history,
// never Sid Meier clones; every effect faction-wide or broader and tied to
// the game's systems; rarely a faction-wide resistance; a rising wonder
// frightens rivals into agents and coalitions. wonders.js holds the rules
// and its self-check; this harness holds the wiring.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, ENEMIES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const WONDERS = await import('../live/src/wonders.js');
const { PROOF_CAP } = await import('../live/src/proof.js');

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

/** A town that is yours, stood in. */
function ownTown(g) {
  const R = regionsOf(g.reach, 'reach');
  g.regionId = R[0].id; g.march = null; g.enterMarch(true);
  const c = g.march.objects.find((o) => o.kind === 'city' && o.faction);
  g.takeTown(c, null);
  g.townSite = c;
  return c;
}

console.log('wonders harness');
{
  const sc = WONDERS.selfCheck();
  if (sc.length) fail('0 self-check', sc.join('; ')); else ok('0 wonders.js self-check');
}

// ---- 1. your hall opens the Works; the masons propose from this run ------------
const g = boot(9621);
g.state = 'march';
const town = ownTown(g);
if (g.chronicle) { g.chronicle.stamp('march', 'Pressed Heskford with Hesk.'); g.chronicle.stamp('greatgame', 'The Order of Starnock yields Corran Ford.'); }
g.coin = 400;
g._season = 9;
g.enterHall();
if (!g.worksOpen) fail('1 hall', `your own hall at ${town.name} did not open the Works`);
else {
  const cands = g.worksOpen.cands;
  const house = (g.ascent && g.ascent.houseName) || 'your house';
  const fit = cands.filter((c) => c.name.includes(town.name) || /Heskford|Corran Ford|Starnock|Hesk/.test(c.name) || c.name.includes(house) || /^The [A-Z][a-z]+(-[a-z]+)? /.test(c.name)).length;
  if (cands.length !== 3) fail('1 hall', `${cands.length} proposals`);
  else if (fit < 2) fail('1 hall', `proposals do not carry the run: ${cands.map((c) => c.name).join(' / ')}`);
  else {
    try { g.drawWorks(); ok(`1 your hall at ${town.name} opens the Works: ${cands.map((c) => `"${c.name}" (${c.effect})`).join(', ')}`); }
    catch (e) { fail('1 hall', 'drawWorks threw ' + e.message); }
  }
}

// ---- 2. break ground; a season of work; waiting without materials --------------
{
  const coin0 = g.coin;
  g.worksKey('1');
  const w = g.activeWork('you');
  if (!w) fail('2 begin', 'pressing 1 broke no ground');
  else if (g.coin !== coin0 - 15) fail('2 begin', `ground cost ${coin0 - g.coin}`);
  else {
    ok(`2 ground broken on ${w.name}; ${w.required} seasons of ${Object.entries(w.needs).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
    g.stores = {}; g.coin = 0;
    g.worksSeason();
    const idle = w.progress | 0;
    g.stores = { grain: 50, iron: 50, salt: 50, parchment: 50, remounts: 0 }; g.coin = 200;
    g.worksSeason();
    if (idle !== 0) fail('2 work', 'the work advanced with nothing to take');
    else if (!((w.progress | 0) >= 1)) fail('2 work', 'the work did not advance on its materials');
    else if (!((g.stores.grain | 0) < 50 || (g.stores.iron | 0) < 50 || (g.stores.salt | 0) < 50 || (g.stores.parchment | 0) < 50)) fail('2 work', 'the work took nothing from the stores');
    else ok(`2 idle without materials; on them, ${w.progress}/${w.required}, drawn from stores and purse`);
    // ---- 3. the fear moment; then it stands ------------------------------------
    const gg = g.greatGame;
    const coal0 = gg.playerCoalition | 0;
    let s = 0;
    while (!w.done && s++ < 40) { g._season++; g.stores = { grain: 50, iron: 50, salt: 50, parchment: 50, remounts: 0 }; g.coin = 200; g.worksSeason(); }
    if (!w.done) fail('3 stands', 'never finished');
    else if ((gg.playerCoalition | 0) !== coal0 + 1) fail('3 fear', `playerCoalition ${coal0} -> ${gg.playerCoalition}`);
    else ok(`3 ${w.name} stands after ${s + 1} more seasons; at three quarters the halls talked (playerCoalition +1)`);
  }
}

// ---- 4. every boon, read where the systems already look -------------------------
{
  const h = boot(9622);
  h.state = 'march';
  ownTown(h);
  const add = (effect, extra = {}) => h.wonders.push(Object.assign({ id: `t:${effect}`, name: `T ${effect}`, effect, holder: 'you', holderName: 'you', done: true, progress: 1, required: 1, needs: {}, line: '' }, extra));
  const move0 = h.marchMoveCap();
  const site = h.march.objects.find((o) => o.kind === 'city' && o.faction && o.liege !== 'you');
  const tilt0 = site ? h.townPressCtx(site).game : 0;
  const imp = { arcana: 'rime', name: 'a rime thing' };
  const p = h.player; p.hp = p.hpMax = 999;
  const blow0 = h.proofBlow(40, imp, false);
  add('mounts'); add('renown'); add('proof', { arcana: 'rime', pct: 55 }); add('harvest'); add('sinews', { pct: 10 });
  const move1 = h.marchMoveCap();
  const tilt1 = site ? h.townPressCtx(site).game : 0;
  const blow1 = h.proofBlow(40, imp, false);
  const power0 = h.ascent.power | 0, grain0 = (h.stores && h.stores.grain) | 0;
  h.worksSeason();
  h.sinewsSeason && (() => { try { h.sinewsSeason(); } catch (_) {} })();
  const me = h.greatGame.playerLord;
  const bits = [];
  if (!(move1 === move0 + 1)) bits.push(`march ${move0}->${move1}`);
  if (site && !(tilt1 > tilt0)) bits.push(`press tilt ${tilt0}->${tilt1}`);
  if (!(blow1 < blow0) || blow1 < Math.round(40 * (100 - 60) / 100)) bits.push(`proof blow ${blow0}->${blow1}`);
  if (!((h.ascent.power | 0) > power0)) bits.push('renown paid no power');
  if (!(((h.stores && h.stores.grain) | 0) > grain0)) bits.push('harvest filled no store');
  if (me && !((me.wonderEdge | 0) >= 15)) bits.push(`field edge ${me && me.wonderEdge}`);
  if (bits.length) fail('4 boons', bits.join('; '));
  else ok(`4 boons: march ${move0}->${move1}, press +${tilt1 - tilt0}, a rime blow ${blow0}->${blow1} (cap above the coat's ${PROOF_CAP}%), power and grain paid, field edge +${me ? me.wonderEdge : '?'}%`);
}

// ---- 5. a rival raises its own, is feared, and the coalition comes --------------
{
  const r = boot(9623);
  const gg = r.greatGame;
  const rich = gg.lords.filter((l) => l && !l.isPlayer).sort((a, b) => (b.holdings.size | 0) - (a.holdings.size | 0))[0];
  // The rule wants a LANDED house (three holdings). At boot nobody is, so the
  // harness grows one from unclaimed regions, as a few seasons of war would.
  // The gate itself is pinned by wonders.js's self-check (rivalBegins).
  for (const id of (gg.map && gg.map.regions ? gg.map.regions.keys() : [])) {
    if (rich.holdings.size >= 3) break;
    if (!gg.lords.some((l) => l && l.holdings && l.holdings.has && l.holdings.has(id))) rich.holdings.add(id);
  }
  let w = null, s = 8;
  for (; s < 120 && !w; s++) { r._season = s; rich.chest = 500; r.worksSeason(); w = r.activeWork(rich.id); }
  if (!w) fail('5 rival', `${rich.name} (${rich.holdings.size} holdings) never broke ground`);
  else {
    const power0 = rich.power | 0;
    let feared = false;
    for (let i = 0; i < 40 && !w.done; i++) { r._season++; rich.chest = 500; r.worksSeason(); if (w.feared && !feared) feared = true; }
    if (!w.done) fail('5 rival', `${w.name} never finished`);
    else if (!feared) fail('5 rival', 'no fear moment');
    else if (/its seat|undefined|null/.test(w.name)) fail('5 rival', `a placeholder in the name: "${w.name}"`);
    else ok(`5 ${rich.name} broke ground on "${w.name}" in season ${s - 1}, was feared, stands (power ${power0} -> ${rich.power} through the coalition and the work)`);
  }
}

// ---- 6. agents wreck both ways ---------------------------------------------------
{
  const q = boot(9624);
  q.state = 'march';
  ownTown(q);
  const gg = q.greatGame;
  const foe = gg.lords.find((l) => l && !l.isPlayer);
  q.wonders.push({ id: 'rw', name: 'The Rival Spire', effect: 'renown', holder: foe.id, holderName: foe.name, progress: 8, required: 12, needs: {}, done: false, line: 'x', why: 'y' });
  q.wonders.push({ id: 'pw', name: 'Your Causeway', effect: 'sinews', pct: 10, holder: 'you', holderName: 'you', progress: 8, required: 12, needs: {}, done: false, line: 'x', why: 'y' });
  q.agents = [{ id: 'a1', cls: 'saboteur', name: 'Vane the Late', skill: 9, depth: 3, wage: 0, on: foe.name, kind: 'wreck', done: 0 }];
  foe.power = 1; foe._wardens = 0;
  let s = 10;
  while ((q.wonders[0].progress | 0) === 8 && s < 40) { q._season = s++; q.coin = 99; q.agentsSeason(); if (!q.agents.length) q.agents = [{ id: 'a1', cls: 'saboteur', name: 'Vane the Late', skill: 9, depth: 3, wage: 0, on: foe.name, kind: 'wreck', done: 0 }]; }
  const rivalLost = 8 - (q.wonders[0].progress | 0);
  for (const l of gg.lords) if (l && !l.isPlayer) { l.favour = -9; l.chest = 300; l.power = 120; }
  q.agents = [];
  for (let t = 10; t < 80 && (q.wonders[1].progress | 0) === 8; t++) { q._season = t; q.agentsSeason(); }
  const mineLost = 8 - (q.wonders[1].progress | 0);
  if (!(rivalLost > 0)) fail('6 wreck', 'your saboteur never touched the rival wonder');
  else if (!(mineLost > 0)) fail('6 wreck', 'no rival saboteur ever reached your rising wonder');
  else ok(`6 wrecks both ways: yours undid ${rivalLost} of The Rival Spire; theirs undid ${mineLost} of Your Causeway`);
}

// ---- 7. the save ---------------------------------------------------------------
{
  const st = JSON.parse(JSON.stringify(g.serializeRun()));
  const r = boot(9621);
  r._restoreRun(st);
  const back = (r.wonders || []).find((w) => w.holder === 'you' && w.done);
  delete st.wonders;
  const o = boot(9621);
  o._restoreRun(st);
  if (!back) fail('7 save', 'a raised wonder did not survive the save');
  else if (!Array.isArray(o.wonders) || o.wonders.length) fail('7 save', 'an older save did not restore no wonders');
  else ok(`7 the save keeps ${back.name}; an older save restores none`);
}

console.log(problems.length ? `WONDERS HARNESS: ${problems.length} problem(s)` : 'WONDERS HARNESS: all held');
process.exit(problems.length ? 1 : 0);
