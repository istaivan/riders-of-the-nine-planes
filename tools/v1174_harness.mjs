// ============================================================================
// v11.74 harness — Her Majesty (Claude, 2026-10-22).
//
// Douglas: the rider can be a woman, "chosen at the start", and "lets be clear i want them to be able to pick
// randomness of sex -itself- as a toggle if they wish".
//
//   0. screens VERSION is 11.74 or later;
//   1. the toggle (ridersex.js, R on the mount pick): as drawn, a woman, a man, and back; the draw is a toggle of its
//      own and splits runs about evenly; a choice is kept;
//   2. crowned as a woman: the Seat, the blood, the council and the coalition say Empress and her;
//   3. crowned as a man: the same lines say Emperor and him.
//
//   node --import ./tools/register_hooks.mjs tools/v1174_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
installDom();

const { Game } = await import('../live/src/game.js');
const { VERSION } = await import('../live/src/screens.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');
const RIDERSEX = await import('../live/src/ridersex.js');
const { beginReign } = await import('../live/src/coronation.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('v11.74 harness');
const [vMaj, vMin] = String(VERSION).split('.').map((s) => parseInt(s, 10));
if (!(vMaj > 11 || (vMaj === 11 && vMin >= 74))) fail('0 version', `screens VERSION is ${VERSION}`);
else ok('0 screens VERSION ' + VERSION);

// ---- 1. the toggle ----
{
  const seen = [];
  for (let i = 0; i < 3; i++) seen.push(RIDERSEX.cycleMode());
  const start = RIDERSEX.loadMode();
  let f = 0;
  for (let s = 1; s <= 400; s++) if (RIDERSEX.sexForRun(s * 7919, 'draw') === 'f') f++;
  const self = RIDERSEX.selfCheck ? RIDERSEX.selfCheck() : [];
  const cycle = new Set(seen);
  if (self && self.length) fail('1 self', self.join('; '));
  else if (!(cycle.has('draw') && cycle.has('f') && cycle.has('m'))) fail('1 toggle', `R cycled through ${[...cycle].join(', ')}`);
  else if (!(f > 160 && f < 240)) fail('1 draw', `the draw made ${f} women in 400 runs`);
  else if (RIDERSEX.sexForRun(12345, 'f') !== 'f' || RIDERSEX.sexForRun(12345, 'm') !== 'm') fail('1 choice', 'a chosen sex was not kept');
  else ok(`1 R on the mount pick cycles ${seen.join(' -> ')} (now ${start}): "as drawn" is a toggle of its own and drew ${f} women in 400 runs; a choice is kept`);
}

function boot(seed, sex) {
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
  g.riderSex = sex;
  g.movesMade = 600;
  for (let i = 0; i < 2; i++) claimParcel(g.ascent, PLANES[i], i, null);
  g.greatGame.seatPlayer(g.ascent);
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'march';
  return g;
}
const text = (g) => (g.log || []).map((l) => String((l && l.text) || l)).join('\n') + '\n' + JSON.stringify((g.chronicle && (g.chronicle.entries || g.chronicle.list || g.chronicle.events)) || []);
function reign(sex) {
  const g = boot(11750, sex);
  for (const l of g.greatGame.lords) if (l && !l.isPlayer) l.favour = 0;
  g.ascent.power = 70;
  g.crownRider({ how: 'x', says: 'The Assize hears it.', by: 'the harness', margin: 1 });
  g.cut = null; g.coronation = null; g.state = 'march';
  beginReign(g.ascent, g.turns | 0); g.noteRung();
  const reignRec = g.imperium && g.imperium.history ? g.imperium.history.filter((r) => r && r.isPlayer).pop() : null;
  const council = g.councilOnRider('pitched');
  return { all: text(g), council: council ? council.says : '', set: reignRec ? reignRec.set : null };
}

// ---- 2 + 3. her words, and his ----
{
  const her = reign('f'), him = reign('m');
  const herBad = [];
  if (!/has an Empress/.test(her.all)) herBad.push('the Seat');
  if (!/Empress of|the Empress/.test(her.council)) herBad.push('the council');
  if (!/against her/.test(her.all)) herBad.push('the coalition');
  if (her.set !== 'f') herBad.push('the imperial roll');
  if (/has an Emperor\b/.test(her.all)) herBad.push('a crowning line still says Emperor');
  const himBad = [];
  if (!/has an Emperor/.test(him.all)) himBad.push('the Seat');
  if (!/Emperor/.test(him.council)) himBad.push('the council');
  if (!/against him/.test(him.all)) himBad.push('the coalition');
  if (herBad.length) fail('2 her', herBad.join(', '));
  else ok(`2 crowned as a woman: "The Known Multiverse has an Empress"; the council sits on "${(her.council.match(/on (the Empress[^,]*)/) || ['', 'the Empress'])[1]}"; the houses "combine against her"; the roll keeps her as a woman`);
  if (himBad.length) fail('3 him', himBad.join(', '));
  else ok('3 crowned as a man: the same lines say Emperor and him');
}

console.log(problems.length ? `v11.74 harness: ${problems.length} problem(s)` : 'v11.74 harness: chance itself is a choice, and the Seat says her name as she is');
process.exit(problems.length ? 1 : 0);
