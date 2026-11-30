// tools/v1213_footprint_harness.mjs - V1213_FOOTPRINT (12.13, Claude Opus 5.5). Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1213_footprint_harness.mjs
// Douglas decided 2026-11-13: big-bodied beast warbands - fewer heads by MASS, frontage by GIRTH, VALUE-PRESERVING. Heads are a view
// of the unit's weight (men / mass); the fight reads men. Gates: the view (card, bodies, width), the small unchanged, the knob, and
// THE ODDS - the same fields on fixed seeds fought to a result with the rule on and off, through the REAL makeField + advanceTactical:
// win rate within 5 points and each side's mean loss within 5 points.
import * as SCALE from '../live/src/scaledoctrine.js';
import * as STAGE from '../live/src/monsterstage.js';
import * as BF from '../live/src/battlefield.js';

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1213 footprint harness');

for (const [n, M] of [['scaledoctrine', SCALE], ['monsterstage', STAGE]]) { const p = M.selfCheck(); if (p.length) fail(`0 ${n}`, p.join('; ')); else ok(`0 ${n}.selfCheck clean`); }

const wb = (species, men) => ({ species, fig: { job: 'wing', name: species }, men, men0: men });

// 1. the view: heads = weight / mass for the big; the small keep their dice as men
{
  const rows = ['kobolds', 'goblins', 'troglodytes', 'hobgoblins', 'gnolls', 'bugbears', 'ogres', 'skyreavers'].map((s) => {
    const u = wb(s, 510), c = STAGE.cast(u);
    return { s, heads: STAGE.headsOfMen(510, c), mass: SCALE.massOf(c.id, c.kind), foot: STAGE.visualFootprintOf(u), card: STAGE.cardOf(u) };
  });
  const small = rows.filter((r) => ['kobolds', 'goblins', 'troglodytes'].includes(r.s));
  const ogre = rows.find((r) => r.s === 'ogres');
  if (small.every((r) => r.heads === 510 && r.foot === 1) && ogre.heads === Math.round(510 / ogre.mass) && ogre.card === `ogres · ${ogre.heads}` && ogre.foot < 0.4)
    ok(`1 a 510-men warband: ${rows.map((r) => `${r.s} ${r.heads} heads (x${r.mass.toFixed(2)}, width x${r.foot.toFixed(2)})`).join(', ')}`);
  else fail('1 view', JSON.stringify(rows));
}

// 2. the width on the REAL deploy: an ogre warband at company scale stands narrower with the rule on; off restores 12.12 exactly
const scene = (s) => ({ kind: 'host', scale: 'company', left: [{ men: 300, name: s, job: 'wing', species: s }, { men: 150, name: 'foot', job: 'foot' }], right: [{ men: 150, name: 'foot', job: 'foot' }, { men: 150, name: 'foot', job: 'foot' }, { men: 150, name: 'foot', job: 'foot' }] });
{
  SCALE.setFootprint(false); const off = BF.makeField(scene('ogres'), 7).left[0].frontW;
  SCALE.setFootprint(true); SCALE.setFootprintDeploy(true); const on = BF.makeField(scene('ogres'), 7).left[0].frontW;
  SCALE.setFootprintDeploy(false); const shipped = BF.makeField(scene('ogres'), 7).left[0];
  const drawn = shipped.frontW * STAGE.visualFootprintOf(shipped);
  if (on < off * 0.6 && shipped.frontW === off && drawn < off * 0.6) ok(`2 an ogre warband of 300 men's weight: slot ${shipped.frontW.toFixed(1)} as 12.12 (deploy knob OFF), its bodies drawn in ${drawn.toFixed(1)}; with the deploy knob on it would stand ${on.toFixed(1)} wide`);
  else fail('2 width', `on ${on} off ${off}`);
}

// 3. THE ODDS: the same fields, fought to a result on fixed seeds, rule on vs off
function fight(species, seed, on, deploy = false) {
  SCALE.setFootprint(on); SCALE.setFootprintDeploy(deploy);
  const bf = BF.makeField(scene(species), seed);
  bf.autoAdvance = true; bf.g.attrition = true;
  let t = 0; const dt = 1 / 15;
  while (!bf.resolved && t < 600) { BF.advanceTactical(bf, dt); t += dt; }
  const loss = (arr) => { let a = 0, b = 0; for (const u of arr) { a += u.men0 | 0; b += u.men | 0; } return a ? (a - b) / a : 0; };
  return { won: bf.resolved === 'victory' ? 1 : 0, la: loss(bf.left), lb: loss(bf.right), t, resolved: bf.resolved || 'none' };
}
{
  const seeds = Array.from({ length: 24 }, (_, i) => 1000 + i * 37);
  const rows = [], infoRows = [];
  let worst = 0, unresolved = 0;
  for (const s of ['ogres', 'gnolls', 'bugbears']) {
    const on = seeds.map((sd) => fight(s, sd, true)), off = seeds.map((sd) => fight(s, sd, false));
    const dep = seeds.map((sd) => fight(s, sd, true, true));   // INFO: the mechanical width, measured and NOT shipped
    infoRows.push(`${s} deploy-narrowed: win ${(dep.reduce((x, r) => x + r.won, 0) / dep.length * 100).toFixed(0)}%`);
    unresolved += on.concat(off).filter((r) => r.resolved === 'none').length;
    const mean = (a, k) => a.reduce((x, r) => x + r[k], 0) / a.length;
    const dWin = Math.abs(mean(on, 'won') - mean(off, 'won')), dLa = Math.abs(mean(on, 'la') - mean(off, 'la')), dLb = Math.abs(mean(on, 'lb') - mean(off, 'lb'));
    worst = Math.max(worst, dWin, dLa, dLb);
    rows.push(`${s}: win ${(mean(off, 'won') * 100).toFixed(0)}%->${(mean(on, 'won') * 100).toFixed(0)}%, own loss ${(mean(off, 'la') * 100).toFixed(0)}->${(mean(on, 'la') * 100).toFixed(0)}%, foe loss ${(mean(off, 'lb') * 100).toFixed(0)}->${(mean(on, 'lb') * 100).toFixed(0)}%`);
  }
  SCALE.setFootprint(true); SCALE.setFootprintDeploy(false);
  console.log('  INFO 3 the mechanical width (knob off, 12.14): ' + infoRows.join(', '));
  const msg = `${rows.join('; ')} (24 seeds each; ${unresolved} unresolved in 600 s)`;
  if (worst <= 0.05) ok(`3 THE ODDS hold within 5 points: ${msg}`);
  else fail('3 odds', `worst drift ${(worst * 100).toFixed(1)} points: ${msg}`);
}

console.log(bad ? `v1213 footprint harness FAILED ${bad} (ok ${okN})` : `v1213 footprint harness OK ${okN}`);
process.exit(bad ? 1 : 0);
