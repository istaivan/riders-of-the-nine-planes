// ============================================================================
// AGENTS HARNESS — the Inn, the quiet hands, one mission rule. v9.56.
//
//   node --import ./tools/register_hooks.mjs tools/agents_harness.mjs
//
// Douglas, 2026-10-13: agents and spies of the Total War, Civ, Call to Power
// and Test of Time classes, met in town Inns, 8- and 16-bit style; one shared
// mission function for the player's agents and a rival's. agents.js holds
// the rules and its own self-check; this harness holds the wiring: the Inn
// door opens a plate with a bed and quiet people, hiring costs coin and
// takes the face off the table, orders are aimed at what is here, the
// season runs everyone's errands, a watcher finally WRITES `spiesOn` (read
// by disclosureOn since long before anything wrote it), rivals send theirs,
// wages are paid, and the save keeps it all.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const AGENTS = await import('../live/src/agents.js');
const { SERVICES: TOWN_SERVICES } = await import('../live/src/town.js');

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

/** Stand the game in a rival-held town, as the Inn sees it. */
function inRivalTown(g) {
  const R = regionsOf(g.reach, 'reach');
  for (const r of R) {
    g.regionId = r.id; g.march = null; g.enterMarch(true);
    for (const o of g.march.objects.filter((x) => x.kind === 'city' && x.faction)) {
      const lord = g.lordOfFaction(o.faction);
      if (lord && !lord.isPlayer) { g.townSite = o; return { o, lord }; }
    }
  }
  return null;
}

console.log('agents harness');

{
  const sc = AGENTS.selfCheck();
  if (sc.length) fail('0 self-check', sc.join('; ')); else ok('0 agents.js self-check');
}

// ---- 1. the Inn door opens the Inn ------------------------------------------------
{
  const inn = (TOWN_SERVICES || []).find((s) => s.id === 'inn');
  if (!inn || inn.opens !== 'openInn') fail('1 door', `the Inn opens ${inn && inn.opens}`);
  else ok('1 the Inn door opens the Inn plate');
}

const g = boot(9561);
const here = inRivalTown(g);
if (!here) fail('2 town', 'no rival-held town found');
else {
  g._season = 7;
  g.coin = 500;
  // ---- 2. the plate, the tables, the bed still there ---------------------------
  g.openInn();
  const tables = g.innTables();
  if (!g.innOpen) fail('2 plate', 'openInn did not open the plate');
  else if (tables.length < 2) fail('2 plate', `${tables.length} at the tables`);
  // V1175_FIXTURE — couriers are offered at the tables on purpose since v9.68 (game.innTables); no assertion against them
  else {
    try { g.drawInn(); ok(`2 the Inn at ${here.o.name} (held by ${here.lord.name}): ${tables.length} at the back tables, drawn`); }
    catch (e) { fail('2 plate', 'drawInn threw: ' + e.message); }
  }
  // ---- 3. hire: coin, the face leaves the table --------------------------------
  const watcher = tables.find((a) => a.cls === 'watcher') || tables[0];
  const idx = g.innRows().findIndex((r) => r.kind === 'offer' && r.a.id === watcher.id);
  g.innOpen.sel = idx;
  const coin0 = g.coin;
  g.innKey('Enter');
  const hired = (g.agents || []).find((a) => a.id === watcher.id);
  if (!hired) fail('3 hire', 'ENTER on a table face did not hire');
  else if (g.coin !== coin0 - watcher.fee) fail('3 hire', `paid ${coin0 - g.coin}, fee ${watcher.fee}`);
  else if (g.innTables().some((a) => a.id === watcher.id)) fail('3 hire', 'the hired face is still at the table');
  else ok(`3 hired ${hired.name} (${hired.cls}) for ${watcher.fee} coin; the face leaves the table`);
  // ---- 4. orders are aimed at what is here --------------------------------------
  if (hired) {
    hired.cls = 'watcher';
    const mineIdx = g.innRows().findIndex((r) => r.kind === 'mine' && r.a === hired);
    g.innOpen.sel = mineIdx;
    g.innKey('Enter');
    if (hired.kind !== 'watch' || hired.on !== here.lord.name) fail('4 orders', `orders were ${hired.kind} on ${hired.on}`);
    else ok(`4 ${hired.name} is set to watch ${hired.on} — aimed at the house that holds this town`);
    // ---- 5. a season: the watcher writes spiesOn, and disclosure rises ---------
    hired.skill = 9;
    here.lord.power = 1; here.lord._wardens = 0;
    const f = { name: here.lord.name, regard: -50 };
    const before = g.disclosureOn(f);
    let seasons = 0;
    while (!(g.spiesOn[here.lord.name] > 0) && seasons++ < 12) { g._season++; g.coin = 500; g.agentsSeason(); }
    const after = g.disclosureOn(f);
    if (!(g.spiesOn[here.lord.name] > 0)) fail('5 watch', `no eyes after ${seasons} seasons`);
    else if (!(after > before)) fail('5 watch', `disclosure ${before} -> ${after}`);
    else ok(`5 a watcher wrote spiesOn after ${seasons} season(s); disclosure on a hostile house ${before} -> ${after}`);
    // ---- 6. wages: an unpaid agent leaves --------------------------------------
    g.coin = 0; g._season++;
    g.agentsSeason();
    if ((g.agents || []).some((a) => a.id === hired.id)) fail('6 wages', 'an unpaid agent stayed');
    else ok('6 an unpaid agent finds other employment');
  }
  // ---- 7. rivals send theirs: over many seasons something reaches you ----------
  {
    const h = boot(9562);
    inRivalTown(h);
    for (const l of h.greatGame.lords) if (l && !l.isPlayer) { l.favour = -8; l.chest = 200; }
    const lines = [];
    const push = h.pushLog.bind(h);
    h.pushLog = (msg, color) => { lines.push(String(msg && msg.text ? msg.text : msg)); return push(msg, color); };
    for (let s = 4; s < 40; s++) { h._season = s; h.coin = 0; h.agentsSeason(); }
    const heard = lines.filter((t) => /agent of|writing letters|caught|envoy/.test(t)).length;
    if (!(heard > 0)) fail('7 rivals', 'thirty-six seasons of hostile houses and no agent ever reached you');
    else ok(`7 hostile houses' agents reach you (${heard} lines in 36 seasons), through the same rule`);
  }
  // ---- 8. the save keeps the roster, the eyes, the bank; older saves restore none
  {
    g.coin = 500;
    g.agents.push({ id: 'x', cls: 'confessor', name: 'Wren the Quiet', skill: 5, depth: 1, wage: 2, on: 'House X', kind: 'sway', townKey: 'k', townName: 'T' });
    g.swayBank = { k: 4 };
    const st = JSON.parse(JSON.stringify(g.serializeRun()));
    const r = boot(9561);
    r._restoreRun(st);
    const okRoster = (r.agents || []).some((a) => a.name === 'Wren the Quiet' && a.kind === 'sway');
    const okEyes = (r.spiesOn || {})[here.lord.name] === g.spiesOn[here.lord.name];
    const okBank = (r.swayBank || {}).k === 4;
    delete st.agents; delete st.spiesOn; delete st.swayBank; delete st.innHired;
    const o = boot(9561);
    o._restoreRun(st);
    const okOld = Array.isArray(o.agents) && !o.agents.length && o.spiesOn && !Object.keys(o.spiesOn).length;
    if (!okRoster || !okEyes || !okBank) fail('8 save', `roster ${okRoster} eyes ${okEyes} bank ${okBank}`);
    else if (!okOld) fail('8 save', 'an older save did not restore an empty roster');
    else ok('8 the save keeps agents, eyes and the sway bank; an older save restores none');
  }
}

console.log(problems.length ? `AGENTS HARNESS: ${problems.length} problem(s)` : 'AGENTS HARNESS: all held');
process.exit(problems.length ? 1 : 0);
