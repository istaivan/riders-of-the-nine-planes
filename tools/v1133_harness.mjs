// v1133 harness — the Hall of Riders reads the whole rider: the coronet of the
// highest rank reached, and what was held at the fall. Muted; real methods.
//   node --import ./tools/register_hooks.mjs tools/v1133_harness.mjs
import { installDom } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const dom = globalThis.__riderDom;

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };
console.log('v1133 harness');

dom.resetListeners();
const g = new Game(dom.canvas); g.render = () => {}; g.loop = () => {};
g.newRun(MOUNTS[0], { seed: 113301 });
let guard = 0; while (g.state === 'booting' && guard++ < 400) g.tickBoot();
g.cutscene = null;
g.state = 'play';

// 1. The peak is the highest dignity reached, and it is not given back.
g.ascent.holdings = [{ planeId: 'frost', planeName: 'Frost', designation: 'IX', folds: 8, strength: 8 }];
g.ascent.clients = [{ name: 'a burgh', planeId: 'frost' }, { name: 'a market', planeId: 'frost' }];
g.noteRung();
const peak = g.ascent.peakPeer;
if (!peak || !peak.coronet || !(peak.weight > 0)) fail(`no peak recorded for a whole plane (${JSON.stringify(peak)})`);
else ok(`a whole plane records a peak: ${peak.id} (coronet ${peak.coronet}, weight ${peak.weight})`);
const before = JSON.stringify(peak);
g.ascent.holdings = [{ planeId: 'frost', planeName: 'Frost', designation: 'IX', folds: 4, strength: 8 }];
g.noteRung();
if (JSON.stringify(g.ascent.peakPeer) !== before) fail('losing ground lowered the peak'); else ok('losing ground does not lower the peak');

// 2. The peak survives a save and a restore.
const r = new Game(dom.canvas); r.render = () => {}; r.loop = () => {};
r._restoreRun(JSON.parse(JSON.stringify(g.serializeRun())));
if (JSON.stringify(r.ascent && r.ascent.peakPeer) !== before) fail('the peak did not survive a reload'); else ok('the peak survives a save and a restore');

// 3. A fall that makes the Hall carries every tally.
g.party = (g.party || []).filter(Boolean);
g.score = 987654;
g.scores = null;
g.finishRun();
if (g.state !== 'initials') fail(`a top score did not reach initials (state ${g.state})`);
g.commitInitials();
const top = (g.scores || [])[0] || {};
const want = { parcels: 5, towns: 2, planes: 1 };
const missing = ['commanders', 'troops', 'parcels', 'towns', 'planes', 'power'].filter((k) => typeof top[k] !== 'number');
if (missing.length) fail('the entry lacks ' + missing.join(', '));
else if (top.parcels !== want.parcels || top.towns !== want.towns || top.planes !== want.planes) fail(`tally ${JSON.stringify(top)}`);
else ok(`the entry carries the fall: ${top.parcels} parcels, ${top.towns} towns, ${top.planes} plane, ${top.commanders} cmdr, ${top.troops} troops, power ${top.power}`);
if (!top.peak || top.peak.coronet !== peak.coronet) fail('the entry lacks the peak coronet'); else ok(`the entry carries the peak coronet (${top.peak.coronet})`);

// 4. The table draws at a desktop width and at a small itch iframe, with the
// new entry beside the shipped defaults (which carry no tally).
for (const [vw, vh] of [[1280, 800], [640, 480]]) {
  g.vw = vw; g.vh = vh;
  let threw = null;
  try { g.drawScoresSplash(); } catch (e) { threw = e; }
  if (threw) fail(`the Hall threw at ${vw}x${vh}: ${threw.message}`); else ok(`the Hall draws at ${vw}x${vh}`);
}
if (!(g.scores || []).some((s) => s && s.commanders == null)) fail('no tally-less entry was drawn beside the new one');
else ok('old entries without a tally still sit in the table (they read "-")');

if (problems.length) { console.log(`V1133 FAIL (${problems.length})`); process.exit(1); }
console.log('V1133 PASS');
process.exit(0);
