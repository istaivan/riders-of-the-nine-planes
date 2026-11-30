// tools/v1187_harness.mjs
// V1187_KEPT — promised but not wired, wired: the whole-plane tithe lands,
// a cut-off parcel keeps its coin, DEFICITS names a real shortfall, payday
// exposes its sums, an unwilling lesser says why in place, town orders find
// a town from your own inn, self orders are not "caught", escort reports,
// audience favour lands on favour's scale, the Company lines do not collide.
//
//   node --import ./tools/register_hooks.mjs tools/v1187_harness.mjs
import { readFileSync } from 'fs';
import { installDom } from './domstub.mjs';
installDom();

const problems = [];
const check = (ok, msg) => {
  if (ok) console.log('  ok     ', msg);
  else { problems.push(msg); console.log('  FAIL   ', msg); }
};
const gs = readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
const SCR = await import('../live/src/screens.js');
const HOLDING = await import('../live/src/holding.js');
const AGENTS = await import('../live/src/agents.js');
const PARLEY = await import('../live/src/parley.js');
const STORESPLATE = await import('../live/src/storesplate.js');

const [maj, min] = String(SCR.VERSION).split('.').map(Number);
check(maj > 11 || (maj === 11 && min >= 87), '0 the version is 11.87 or later');

// ---- 1. Dominion sums ---------------------------------------------------------
{
  const h = { coin: 100, goods: [], garrisonStrength: 20, tenure: 'fealty' };
  const out = HOLDING.account(h, { coin: 0, goods: [], cutOff: true });
  check(out.wages === 1 && out.remit === 0 && out.kept === 99, `1a a cut-off parcel pays its garrison and remits nothing (wages ${out.wages}, remit ${out.remit}, kept ${out.kept})`);
}
check(/if \(t\.whole\) this\.essence = \(this\.essence \| 0\) \+ \(t\.tithe \| 0\)/.test(gs), '1b the whole-plane tithe the season announces is credited');
check(/essenceIn = sum\(V\.filter\(\(v\) => v\.kind === 'plane' && v\.whole\)/.test(readFileSync(new URL('../live/src/exchequer.js', import.meta.url), 'utf8')), '1c the Exchequer counts only whole-plane tithes, as booked');
{
  const rows = STORESPLATE.deficitRows({ grain: 1 }, { grain: 20 });
  const g = rows.find((r) => r.id === 'grain');
  check(!!g && g.deficit === '-19', `1d DEFICITS names a real shortfall (have 1, need 20 -> ${g && g.deficit})`);
}
check(/lastPayday = \{ bill, paidCoin, pledged, forgiven \}/.test(gs), '1e payday exposes asked, paid and pledged coin');

// ---- 2. people ----------------------------------------------------------------
{
  const f = { kind: 'lesser', name: 'Probe', id: 'probe1', hp: 10, hpMax: 10, atk: 2, alive: true, grudge: 2 };
  const opts = PARLEY.optionsFor(f, { rung: 0, seed: 1, host: 0, coin: 50, standing: 0 });
  const take = opts.find((o) => /Take them on/.test(o.label || ''));
  check(!!take, '2a an unwilling lesser still shows the take row');
  if (take) check(take.can === false && !!take.why, '2b and it says why, in place');
}
{
  const seq = (xs) => { let i = 0; return () => xs[Math.min(i++, xs.length - 1)]; };
  const res = AGENTS.runMission({ skill: 1, depth: 0 }, 'escort', null, {}, seq([0.99, 0.0]));
  check(res.caught === false, '2c a failed self order is not caught in its own house');
  const res2 = AGENTS.runMission({ skill: 1, depth: 0 }, 'remove', 'x', { wardens: 3 }, seq([0.99, 0.0]));
  check(res2.caught === true, '2d while a failed hard errand abroad still can be');
}
check(/case 'escort':/.test(gs), '2e an escort season reports like a hunt does');
check(/lord\.favour = \(lord\.favour \| 0\) \+ Math\.max\(-2, Math\.min\(2,/.test(gs), '2f audience warmth lands on the favour scale (small integers)');
check(/nearestOrderTown\(\)/.test(gs), '2g town orders can be given from your own inn');

// ---- 3. words on the Company pane ----------------------------------------------
check(!/py \+ 58\)/.test(gs.slice(gs.indexOf('drawCompany()'), gs.indexOf('drawCompany()') + 4000)), '3a the symbiosis line no longer draws over the pool line');

// ---- 4. the field in detail -----------------------------------------------------
const FORT = await import('../live/src/fortcraft.js');
const BG = await import('../live/src/battleground.js');
const bsrc = readFileSync(new URL('../live/src/battlefield.js', import.meta.url), 'utf8');
const ssrc = readFileSync(new URL('../live/src/siege.js', import.meta.url), 'utf8');
check(/starN = sky === 'eclipse'/.test(gs) && /ringed planet/.test(gs), '4a the sky: graded stars and a ringed planet in the lattice');
check(/kind: near\.id/.test(readFileSync(new URL('../live/src/battleground.js', import.meta.url), 'utf8')), '4b the ground sampler names its kind');
check(BG.REACH_GROUND.scrub.id === 'scrub', '4c reach kinds carry their id');
check(/crows over a strewn field/.test(bsrc) && /dust at marching feet/.test(bsrc), '4d crows and marching dust in the field renderer');
{
  const d = FORT.planDetailOf(FORT.byId('ringfort'));
  check(!!(d && d.ditch && d.bank2), `4e the ringfort plan reads ditch + second bank (${JSON.stringify(d)})`);
}
check(/PD\.ditch/.test(ssrc) && /PD\.keep/.test(ssrc) && /PD\.bank2/.test(ssrc), '4f the siege draws the plan furniture');

// ---- 5. essence WMD: fireball below, firestorm at master tacticians -------------
{
  const BF = await import('../live/src/battlefield.js');
  const mkU = (side, i, x, z, men, extra = {}) => Object.assign({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.8 }, files: 6, fig: {}, order: 'hold' }, extra);
  const mkBf = (master) => {
    const cmd = mkU('left', 0, 0, -10, 900, master ? { isCommander: true, fig: { kind: 5, name: 'Probe Magus' } } : {});
    const bf = { seed: 7, tacticalTime: 0, g: { extentX: 24, lineZ: 15, contact: 2.4, attrition: true }, left: [cmd], right: [mkU('right', 0, 0, 10, 1000)], corpses: [], casts: master ? [{ side: 'left', i: 0 }, { side: 'left', i: 0 }] : [] };
    bf.units = bf.left.concat(bf.right);
    return bf;
  };
  const plan = { spellId: 'probe', name: 'Probe Blast', arcana: 1, shape: 'charge-blast', frac: 0.2, ink: '#ff9a4a', glyph: '✦', byPlayer: true };
  const bfM = mkBf(true);
  const adv = BF.surgeAdvice(bfM, 'left');
  check(adv.skill >= 55, `5a probe tactician reads master tier (skill ${adv.skill})`);
  const rM = BF.essenceSurge(bfM, 'left', plan);
  check(!!(rM && rM.mark && rM.mark.sustain), '5b a master tactician’s discharge is sustained (firestorm)');
  let fellAt = [];
  for (let k = 0; k < 140; k++) { bfM.tacticalTime = k * 0.05; const before = bfM.right[0].men; BF.casterTick(bfM, 0.05); if (bfM.right[0].men < before) fellAt.push(+(k * 0.05).toFixed(2)); }
  check(fellAt.length >= 3, `5c and it pulses on the same ground, repeatedly (fell at ${fellAt.join(', ')})`);
  const bfL = mkBf(false);
  const rL = BF.essenceSurge(bfL, 'left', plan);
  check(!!(rL && rL.mark && !rL.mark.sustain), '5d an ordinary tactician’s discharge stays a one-off (fireball)');
  let fellL = 0;
  for (let k = 0; k < 140; k++) { bfL.tacticalTime = k * 0.05; const before = bfL.right[0].men; BF.casterTick(bfL, 0.05); if (bfL.right[0].men < before) fellL++; }
  check(fellL === 1, `5e landing exactly once (${fellL})`);
  // the summit: a seeking firestorm walks to the next formation, then spends itself
  const bfS = mkBf(true);
  bfS.casts = Array.from({ length: 5 }, () => ({ side: 'left', i: 0 }));   // veterancy to the cap: skill 75
  bfS.right.push(mkU('right', 1, 7, 12, 1000));
  bfS.units = bfS.left.concat(bfS.right);
  const advS = BF.surgeAdvice(bfS, 'left');
  const rS = BF.essenceSurge(bfS, 'left', plan);
  check(!!(rS && rS.mark && rS.mark.seeking), `5f at the summit (skill ${advS.skill}) the storm is seeking`);
  const x0 = rS && rS.mark.x, z0 = rS && rS.mark.z;
  bfS.right[0].men = 40;   // the first clump is spent; the second stands whole nearby
  let moved = false;
  for (let k = 0; k < 140; k++) { bfS.tacticalTime = k * 0.05; BF.casterTick(bfS, 0.05); if (rS.mark.x !== x0 || rS.mark.z !== z0) moved = true; }
  check(moved && bfS.right[1].men < 1000, `5g and it walks onto the next formation (second company at ${bfS.right[1].men})`);
  check(!bfS.spellMarks || !bfS.spellMarks.includes(rS.mark) || (rS.mark.pulsesLeft | 0) <= 0, '5h and still dissipates');
}

console.log(problems.length ? `V1187 FAIL ${problems.length}` : 'V1187 OK');
process.exit(problems.length ? 1 : 0);
