// ============================================================================
// VOLUNTEERS HARNESS — v10.93: a friendly town's drifters follow a commander
// who has nobody under him; once per town per season; mostly a trickle,
// sometimes a surge; and the town barely notices.
//
//   node --import ./tools/register_hooks.mjs tools/volunteers_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const V = await import('../live/src/volunteers.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.render = () => {}; g.loop = () => {};
g.runSeed = 10931;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();
k = 0;
while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
g.cutscene = null;

console.log('volunteers harness');
{
  const s = V.selfCheck();
  if (s.length) fail('0 self-check', s.join('; ')); else ok('0 volunteers.js self-check');
}
let town = null;
for (const r of regionsOf(g.reach, 'reach')) {
  g.regionId = r.id; g.march = null; g.enterMarch(true);
  town = g.march.objects.find((o) => o.kind === 'city' && o.faction);
  if (town) break;
}
g.state = 'march';
const lead = g.party.find((c) => c && c.alive);
const under = () => (g.muster || []).filter((m) => m && (m.squadOf === lead.id)).length;
const vols = () => (g.muster || []).filter((m) => m && m.volunteer).length;

// ---- 1. a cold town sends nobody ---------------------------------------------------------
town.regard = -4;
g._season = 1;
g.townVolunteers(town);
if (vols()) fail('1 cold', 'a cold town sent volunteers');
else ok('1 a cold town sends nobody');

// ---- 2. a friendly town sends men to the commander with none, by riding in ------------------
town.regard = 4;
let got = 0, season = 2;
for (; season < 40 && !got; season++) {
  g._season = season;
  town.visited = true;
  g.resolveMarchNode(town);
  got = under();
}
if (!got) fail('2 join', `a friendly town sent ${lead.name} nobody in forty seasons`);
else {
  const man = (g.muster || []).find((m) => m.squadOf === lead.id);
  ok(`2 riding into a friendly town, ${got} ${man.name.toLowerCase().replace(/man$/, got === 1 ? "man" : "men")} follow ${lead.name} (season ${season - 1})`);
}

// ---- 3. once per town per season --------------------------------------------------------------
{
  const n0 = vols();
  g.resolveMarchNode(town);
  if (vols() !== n0) fail('3 once', 'riding in again the same season shook more loose');
  else ok('3 riding in again the same season sends nobody more');
}

// ---- 4. over many towns and seasons: mostly a trickle, sometimes a surge, the town barely touched -----
{
  const kinds = { trickle: 0, handful: 0, surge: 0 };
  let biggest = 0;
  for (let s = 0; s < 300; s++) {
    for (const v of V.volunteerVisit(s * 7919, [{ id: 'x', alive: true, job: 'Retainer' }], [])) {
      kinds[v.kind]++; biggest = Math.max(biggest, v.n);
    }
  }
  const client = { population: 9 };
  const lost = V.soulsLost(16, client.population);
  if (!(kinds.surge > 0 && kinds.trickle > kinds.surge)) fail('4 shape', JSON.stringify(kinds));
  else if (lost > 1) fail('4 drain', `a surge of 16 took ${lost} souls from a town of 9`);
  else ok(`4 three hundred visits: ${kinds.trickle} trickles, ${kinds.handful} handfuls, ${kinds.surge} surges (biggest ${biggest}); a surge of 16 takes ${lost} soul from a town of 9`);
}

// ---- 5. a commander who already has men draws nobody ------------------------------------------------
{
  const before = vols();
  g._season = 999; town.volunteered = null;
  const others = g.party.filter((c) => c && c.alive && c !== lead);
  for (const c of others) g.muster.push({ id: `has-${c.id}`, squadOf: c.id, alive: true });
  g.townVolunteers(town);
  const toLead = (g.muster || []).filter((m) => m.volunteer && m.squadOf === lead.id).length;
  const toOthers = (g.muster || []).filter((m) => m.volunteer && others.some((c) => c.id === m.squadOf)).length;
  if (toOthers) fail('5 has men', 'a commander who already had men drew volunteers');
  else ok(`5 commanders who already lead men draw nobody (lead now has ${under()}; ${vols() - before} new this season went to the line or to him)`);
  void toLead;
}

console.log(problems.length ? `\nVOLUNTEERS HARNESS: ${problems.length} FAIL` : '\nVOLUNTEERS HARNESS: all ok');
process.exit(problems.length ? 1 : 0);
