// v1241_souls_harness.mjs - V1241_SOULS_SPLASH + V1241_SOULS_SAID (Riders 12.41, Claude Opus 5.5).
//
// Douglas, 2026-11-18: SOULS barely moves after a lost Total War field - a bug, or reasonable because the house is many places
// besides where the cavalier rides? If reasonable, explain it on the splash; and the retinue who die should come off SOULS.
// Measured: the field's host is raised from board power and the levy (not counted out of SOULS); the riding's own dead come off
// SOULS one for one. This harness holds the splash and the report to those numbers.
//
//  1. the BATTLE page says who the field's dead were, in the deck's width, and its "seven tenths" is the code's power cap
//  2. a real lost field: the report's "N of them rode with you: SOULS -N" is the riding's own drop, SOULS fell by at least N,
//     board power fell, and the next host raised is smaller - every claim on the page, measured
//
// Run: node --import ./tools/register_hooks.mjs tools/v1241_souls_harness.mjs
import { installDom, pressKey } from './domstub.mjs';
installDom();
const { STORY } = await import('../live/src/screens.js');
const PU = await import('../live/src/pursuit.js');
const BF = await import('../live/src/battlefield.js');
const HOSTS = await import('../live/src/hosts.js');
const { houseTally } = await import('../live/src/column.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1241 souls harness');

// ---- 1 ----
{
  const body = (STORY.battle && STORY.battle.body) || [];
  const at = body.findIndex((l) => /WHO THE FIELD.S DEAD WERE/.test(l));
  const block = at >= 0 ? body.slice(at, body.indexOf('', at)) : [];
  const widest = Math.max(0, ...body.map((l) => String(l).length));
  const said = block.join(' ');
  if (at >= 0 && /comes off SOULS, one for one/.test(said) && /seven\s+tenths/.test(said) && /next host you raise is smaller/.test(said)
      && PU.FELT.powerCap === 0.7 && Math.max(...block.map((l) => l.length)) <= Math.max(72, widest))
    ok(`1 the BATTLE page says who the field's dead were (${block.length} lines, widest ${Math.max(...block.map((l) => l.length))}); its "seven tenths" is FELT.powerCap ${PU.FELT.powerCap}`);
  else fail('1 splash', JSON.stringify({ at, lines: block.length, cap: PU.FELT.powerCap }));
}

// ---- 2: a real Game, a real field ----
function boot(seed) {
  const dom = globalThis.__riderDom; dom.resetListeners();
  const g = new Game(dom.canvas); g.loop = () => {}; g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0; while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0; while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null; g.debugElevate(); g.cutscene = null; g.heraldOffice = null;
  const proto = (g.muster && g.muster[0]) || { name: 'a spearman', hp: 10, hpMax: 10 };
  while ((g.muster || []).length < 30) (g.muster = g.muster || []).push({ ...proto, id: `pm${g.muster.length}`, hp: 10, hpMax: 10 });
  if (g.ascent && (g.ascent.power | 0) < 30) g.ascent.power = 30;
  if (g.greatGame && g.greatGame.syncPlayer) g.greatGame.syncPlayer(g.ascent);
  for (const rg of regionsOf(g.reach, 'reach')) { g.regionId = rg.id; g.march = null; g.enterMarch(true); if (g.march) break; }
  g.state = 'march';
  return g;
}
function field(g, hostMen) {
  const foe = (g.greatGame.lords || []).find((l) => l && !l.isPlayer && !l.ruined);
  g.openHostField({ id: 'h' + hostMen, kind: 'house', owner: foe.id, ownerName: foe.name, men: hostMen, tier: HOSTS.tierOf(hostMen).id }, foe);
  const bf = g.cut3d.bf; g.cut3d.started = true; bf.autoAdvance = true;
  const men0 = bf.left.reduce((s, u) => s + (u.men | 0), 0);
  for (let i = 0; i < 12000 && !bf.resolved; i++) BF.advanceTactical(bf, 0.05);
  g.combatLeave();
  g.state = 'march';
  return { resolved: bf.resolved, brought: men0 };
}
{
  const g = boot(4242);
  const said = []; const push0 = g.pushLog.bind(g); g.pushLog = (m, ...rest) => { said.push(String(m)); return push0(m, ...rest); };
  const t0 = houseTally(g.party, g.muster, g.ascent), p0 = g.ascent.power | 0;
  const f1 = field(g, 25000);
  const t1 = houseTally(g.party, g.muster, g.ascent), p1 = g.ascent.power | 0;
  const line = said.find((l) => /rode with you: SOULS -\d+|None of them rode with you/.test(l)) || '';
  const m = /(\d+) of them rode with you: SOULS -(\d+)/.exec(line);
  const n = m ? +m[2] : (/None of them/.test(line) ? 0 : -1);
  const ridingDrop = t0.riding - t1.riding;
  const f2 = field(g, 25000);
  if (n >= 1 && m && +m[1] === n && n === ridingDrop && t0.souls - t1.souls >= n && p1 < p0 && f2.brought < f1.brought)
    ok(`2 a lost field (${f1.resolved}): "${line.slice(0, 60)}..." - the riding fell by ${ridingDrop}, SOULS ${t0.souls} -> ${t1.souls}, board power ${p0} -> ${p1}, the next host ${f1.brought} -> ${f2.brought}`);
  else fail('2 said', JSON.stringify({ line, n, ridingDrop, souls: [t0.souls, t1.souls], power: [p0, p1], brought: [f1.brought, f2.brought] }));
}

console.log(bad ? `v1241 souls FAILED ${bad} / OK ${okN}` : `v1241 souls OK ${okN}`);
process.exit(bad ? 1 : 0);
