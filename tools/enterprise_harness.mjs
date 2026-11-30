// ============================================================================
// ENTERPRISE HARNESS — the Civ-1 plate for wonders, agents, caravans and
// proof, through the real play paths. v9.86.
//
//   node --import ./tools/register_hooks.mjs tools/enterprise_harness.mjs
//
// Douglas, 2026-10-14: the Great Game's newest systems — wonders (v9.62),
// Inn agents (v9.56), caravans (v9.68), proof (v9.50) — had never been
// connected to the 4X strategy / Civ-1-style menu bar. This harness holds
// the plate, the drop, the row acts, and the declared war over a wonder.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const DOM = await import('../live/src/dominion.js');
const ENT = await import('../live/src/enterpriseplate.js');
const WONDERS = await import('../live/src/wonders.js');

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

console.log('enterprise harness');
{
  const sc = ENT.selfCheck();
  if (sc.length) fail('0 self-check', sc.join('; ')); else ok('0 enterpriseplate.js self-check');
}

// ---- 1. the bar carries ENTERPRISE (R) at a house, not before -----------------
{
  const seated = DOM.menusFor(2).map((m) => m.id);
  const housed = DOM.menusFor(3).map((m) => m.id);
  if (seated.includes('enterprise')) fail('1 bar', 'a seated rider has the Enterprise');
  else if (!housed.includes('enterprise')) fail('1 bar', `the housed bar reads ${housed.join(',')}`);
  else ok('1 the housed bar carries ENTERPRISE (R); the seated bar does not');
}

const g = boot(9861);
g.state = 'march';
g._season = 9;
g.coin = 500;
// a house, with ground: three parcels
try { while ((g.ascent.holdings || []).length < 3) g.grantParcel('enterprise fixture'); g.noteRung(); } catch (e) { fail('setup', e.message); }

// ---- 2. an empty enterprise says so, on every tab, and draws -----------------
{
  let threw = null;
  try {
    g.wonders = []; g.agents = []; g.spiesOn = {}; g.caravans = [];
    g.toggleDominion('enterprise');
    if (g.dominionPage !== 'enterprise') throw new Error('the ENTERPRISE plate did not open');
    for (const t of ENT.TABS) {
      g.ledgerKey(t.key);
      if (g.ledgerState('enterprise').tab !== t.id) throw new Error(`${t.key} did not open ${t.id}`);
      g.ledgerKey('S'); g.ledgerKey('ArrowDown');
      g.beginMenuHits(); g.drawDominionBar(); g.drawDominionPage();
      const hits = Object.keys(g.ledgerState('enterprise').hits);
      if (!hits.some((k) => /^en:tab:/.test(k)) || !hits.some((k) => /^en:sort:/.test(k))) throw new Error(`${t.id} registered no en: hits (${hits.length})`);
      g._ledgerHoverKey = hits.find((k) => /^en:row:/.test(k)) || hits[0]; g.drawLedgerHover(); g._ledgerHoverKey = null;
    }
    const drop = g.dropItemsFor('enterprise');
    if (!drop.length) throw new Error('the drop is empty');
    g.onKey({ key: 'Escape', preventDefault() {} });
    if (g.dominionPage) throw new Error('Escape did not close the plate');
  } catch (e) { threw = e; }
  if (threw) fail('2 plate', threw.message + '\n' + threw.stack);
  else ok('2 the ENTERPRISE plate opens, draws every tab through the registry, sorts, walks, hovers, drops, and closes');
}

// ---- 3. real rows from real state (no fabricated plate data) -----------------
{
  const w = WONDERS.inventWonder('9861:test:9:0', { house: 'your house', place: 'Heskford', arcana: 'rime', deeds: ['Corran Ford'] });
  g.wonders = [Object.assign(w, { holder: 'you', holderName: 'You', at: null, atName: 'Heskford', progress: 3, done: false, began: 9, feared: false })];
  g.agents = [{ id: 'agent:t:9:0', cls: 'watcher', name: 'Wren the Quiet', skill: 4, depth: 1, wage: 3, on: 'House Test', kind: 'watch', done: 2 }];
  g.spiesOn = { 'House Test': 1 };
  g.caravans = [{ id: 'cv:test:1', kind: 'caravan', owner: 'you', ownerName: 'You', march: 'nowhere', x: 1, y: 1, tx: 2, ty: 2,
    from: { name: 'Heskford' }, to: { name: 'Corran' }, purpose: 'wonder', wonderId: w.id, wonderName: w.name,
    load: { coin: 40, goods: { iron: 3 } }, power: 30, eta: 2 }];
  let threw = null;
  try {
    const D = g.enterprisePlateData();
    if (D.wonders.length !== 1 || D.wonders[0].name !== w.name) throw new Error(`wonders read ${JSON.stringify(D.wonders)}`);
    if (!D.agents.some((r) => r.kind === 'ent_agent' && r.name === 'Wren the Quiet')) throw new Error('the watcher is not a row');
    if (!D.agents.some((r) => r.kind === 'ent_eyes')) throw new Error('eyes in House Test are not a row');
    if (D.caravans.length !== 1 || !/abroad/.test(D.caravans[0].state)) throw new Error(`caravans read ${JSON.stringify(D.caravans)}`);
    if (D.proof.length < 7) throw new Error('the proof tab is short');
    const counts = D.counts;
    if (counts.myRising !== 1 || counts.agents !== 1 || counts.wages !== 3 || counts.trains !== 1) throw new Error(`counts read ${JSON.stringify(counts)}`);
    g.toggleDominion('enterprise');
    g.beginMenuHits(); g.drawDominionBar(); g.drawDominionPage();
    // Enter on the wonder acts (opens its town if it can, else says where it rises) without throwing
    g.ledgerState('enterprise').tab = 'wonders'; g.ledgerState('enterprise').sel = 0;
    g.ledgerKey('Enter');
    g.ledgerState('enterprise').tab = 'proof'; g.ledgerState('enterprise').sel = 0;
    g.ledgerKey('Enter');
    if (g.dominionPage !== 'arsenal') throw new Error(`Enter on proof opened ${g.dominionPage}, not the ARSENAL`);
    g.dominionPage = null;
  } catch (e) { threw = e; }
  if (threw) fail('3 rows', threw.message + '\n' + threw.stack);
  else ok('3 every tab reads the real board: wonder, watcher, eyes, train abroad, proof — and Enter acts');
}

// ---- 4. a declared Great-Game war over a wonder, once, both sides -------------
{
  let threw = null;
  try {
    const lords = (g.greatGame && g.greatGame.lords) || [];
    const rivals = lords.filter((l) => l && !l.isPlayer);
    if (rivals.length < 2) throw new Error(`only ${rivals.length} rival houses on the board`);
    const builder = rivals[0], foe = rivals[1];
    foe.favour = -5; foe.power = 90; foe.chest = 100;
    builder.chest = 200;
    const cand = WONDERS.inventWonder('9861:war:9', { house: builder.name, place: 'Corran' });
    const work = Object.assign(cand, { holder: builder.id, holderName: builder.name, at: null, atName: 'Corran',
      progress: Math.max(0, (cand.required * 3) / 4 - 1), done: false, began: 9, feared: false, needs: { coin: 1 } });
    g.wonders = [work];
    const log0 = (g.greatGame.log || []).length;
    g.worksSeason();
    if (!work.war) throw new Error('no war was declared over a three-quarter wonder with a hostile house watching');
    const notes = (g.greatGame.log || []).slice(log0);
    if (!notes.some((s) => /moves against/.test(String(s.text || s)) && String(s.text || s).includes(work.name))) {
      throw new Error(`the board's log does not carry the war: ${JSON.stringify(notes.map((s) => s.text || s))}`);
    }
    const war1 = work.war;
    // and once only: a second season does not declare it again
    work.progress = Math.max(0, work.progress - 2); work.feared = false;
    g.worksSeason();
    if (work.war !== war1) throw new Error(`the war was re-declared (${war1} -> ${work.war})`);
    // the save keeps it
    const saved = g.serializeRun();
    const sw = (saved.wonders || []).find((x) => x.id === work.id);
    if (!sw || sw.war !== war1) throw new Error('the declared war did not ride the save');
  } catch (e) { threw = e; }
  if (threw) fail('4 war', threw.message + '\n' + threw.stack);
  else ok('4 at three quarters a hostile house declares war over the wonder — once, on the board, in the save');
}

if (problems.length) { console.log(`enterprise harness: ${problems.length} problem(s)`); process.exit(1); }
console.log('enterprise harness: the bar now carries the whole enterprise');
