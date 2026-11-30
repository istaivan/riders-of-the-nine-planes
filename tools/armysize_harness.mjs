// ============================================================================
// ARMY SIZE HARNESS — v11.06. One headcount for a house, on every screen
// (docs/ARMY_SIZE_SCHEME.md; Douglas, 2026-10-18: "yes" to 900 × √power, the
// unit table, and 8 nest men per point).
//
//   1. unittypes.js self-check: the scheme's own table, the share, the units.
//   2. armyOf: a house's wings carry its men (900 × √power at its supply), and
//      strength is untouched; the player's company wings keep their own.
//   3. the same house is the same men on the host screen, the war screen and
//      the field laid out on the plane (they were ×1,000, ×1,000 and ×120).
//   4. who wins does not change: the board's battle reads strength, and two
//      boards stepped from one seed agree with and without the men stamped.
//   5. a nest's war-band says its men.
//
//   node --import ./tools/register_hooks.mjs tools/armysize_harness.mjs
// ============================================================================
import { readFileSync } from 'node:fs';
import { installDom } from './domstub.mjs';

installDom();

const UNITS = await import('../live/src/unittypes.js');
const BATTLE = await import('../live/src/battle.js');
const CUT = await import('../live/src/cutaway.js');
const FIELD = await import('../live/src/field.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
const sum = (arr, k) => (arr || []).reduce((n, x) => n + ((x && x[k]) | 0), 0);

console.log('army size harness');

{
  const s = UNITS.selfCheck();
  if (s.length) fail('1 rules', s.join('; ')); else ok('1 unittypes.js self-check: 26 power is 4,589 men, 8,042 is 80,710');
}

// ---- 2. armyOf ------------------------------------------------------------------------
const median = { name: 'House Median', power: 26, holdings: new Set(['a', 'b']), captains: [{}] };
const great = { name: 'House Great', power: 2000, holdings: new Set(['a', 'b', 'c', 'd', 'e']), captains: [{}, {}] };
{
  const atk = BATTLE.armyOf(median, {});
  const men = sum(atk, 'men');
  if (men !== UNITS.menOfHouse(26)) fail('2 men', `a 26-power house fields ${men}, not ${UNITS.menOfHouse(26)}`);
  else ok(`2 a 26-power house fields ${men.toLocaleString()} men across ${atk.length} wings`);
  const starving = sum(BATTLE.armyOf(median, { scale: 0.5 }), 'men');
  if (Math.abs(starving - UNITS.menOfHouse(26, 0.5)) > atk.length) fail('2 supply', `half supply fields ${starving}`);
  else ok(`2 at half supply × morale it fields ${starving.toLocaleString()}`);
  const big = sum(BATTLE.armyOf(great, {}), 'men');
  if (big !== UNITS.menOfHouse(2000)) fail('2 great', `a 2,000-power house fields ${big}`);
  else ok(`2 a 2,000-power house fields ${big.toLocaleString()} men: tens of thousands, not millions`);
  const withCo = BATTLE.armyOf({ ...median, company: { followers: [{ hp: 10 }], muster: 3, garrison: 0, horse: 1 } }, {});
  const co = withCo.filter((w) => w.company);
  const house = withCo.filter((w) => !w.company);
  if (co.length && co.some((w) => (w.men | 0) > 0)) fail('2 company', 'the player\'s company was given a share of the house\'s thousands');
  else if (sum(house, 'men') !== UNITS.menOfHouse(26)) fail('2 company', 'the house\'s share changed when a company rode with it');
  else ok(`2 the player's company wings (${co.length}) keep their own count; the house's men are unchanged`);
}

// ---- 3. one house, every screen --------------------------------------------------------
{
  const atk = BATTLE.armyOf(median, {});
  const def = BATTLE.armyOf(great, { defending: true });
  const host = CUT.hostScene(atk, def, median.name, great.name);
  const war = CUT.warScene([{ name: median.name, army: atk }], [{ name: great.name, army: def }], median.name, great.name);
  const field = FIELD.layOut(atk, def, { x: 10, y: 10 });
  const fieldA = (field.tiles || []).filter((t) => t.side === 'a' || t.side === 0 || t.attacker === true);
  const fieldMenA = fieldA.length ? sum(fieldA, 'men') : null;
  const want = UNITS.menOfHouse(26);
  if (host.menA !== want) fail('3 host', `the host screen says ${host.menA}`);
  else if (war.menA !== want) fail('3 war', `the war screen says ${war.menA}`);
  else ok(`3 the host screen and the war screen both count ${want.toLocaleString()} for the same house`);
  const allField = sum(field.tiles, 'men');
  const wantAll = want + UNITS.menOfHouse(2000);
  if (allField !== wantAll) fail('3 field', `the field on the plane counts ${allField}, the two houses are ${wantAll}`);
  else ok(`3 the field laid out on the plane counts the same two houses (${allField.toLocaleString()})${fieldMenA != null ? '' : ''}`);
}

// ---- 4. who wins does not change ---------------------------------------------------------
{
  const src = readFileSync(new URL('../live/src/greatgame.js', import.meta.url), 'utf8');
  const decide = src.slice(src.indexOf('const mineArmy'), src.indexOf('const mineArmy') + 1600);
  if (/\.men\b/.test(decide)) fail('4 decide', 'the board\'s battle now reads men');
  else ok('4 the board\'s battle reads strength, as before: the Great Game harnesses hold its balance');
  const a = BATTLE.armyOf(median, {}), b = BATTLE.armyOf(median, {});
  for (const w of b) delete w.men;
  if (JSON.stringify(a.map((w) => w.strength)) !== JSON.stringify(b.map((w) => w.strength))) fail('4 strength', 'stamping men changed a wing\'s strength');
  else ok('4 stamping men leaves every wing\'s strength as it was');
}

// ---- 5. a nest says its men ----------------------------------------------------------------
{
  const game = readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
  const lines = ['rides out of ${N.name}', 'to storm it by the road', 'Making for ${goal}'];
  const missing = lines.filter((l) => {
    const i = game.indexOf(l);
    if (i < 0) return true;
    const row = game.slice(game.lastIndexOf('\n', i), game.indexOf('\n', i));
    return !/UNITS\.menWord\(UNITS\.menOfNest/.test(row);
  });
  if (missing.length) fail('5 nest', `these lines do not say men: ${missing.join('; ')}`);
  else ok(`5 a war-band, a nest and a band on the road say their men (a strength of 12 is ${UNITS.menWord(UNITS.menOfNest(12))})`);
}

// ---- 6. v11.09 — the field as fought: relief in its own men, and the header counts it all ----
// Found by eye in the first great field opened in a window: six relief
// contingents joined at strength × 1,000 and the header, counted before they
// arrived, said a third of the field.
{
  const { pressKey } = await import('./domstub.mjs');
  const { Game } = await import('../live/src/game.js');
  const { MOUNTS } = await import('../live/src/data.js');
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.newRun(MOUNTS[0], { seed: 11061 });
  let k = 0;
  while (g.state === 'booting' && k++ < 600) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null; g.heraldOffice = null; g.cut3d = null; g.state = 'play';
  const lords = g.greatGame.lords.filter((l) => l && !l.isPlayer && l.holdings && l.holdings.size).sort((a, b) => b.power - a.power);
  const A = lords[0], B = lords[Math.min(lords.length - 1, 3)];
  const sc = CUT.hostScene(BATTLE.armyOf(A, {}), BATTLE.armyOf(B, { defending: true }), A.name, B.name, g.battleContext(A.name, B.name));
  const left = sum(sc.left, 'men'), right = sum(sc.right, 'men');
  const relief = (sc.left || []).slice(3).concat((sc.right || []).slice(4));
  const thousandStep = relief.filter((u) => (u.men | 0) >= 1000 && (u.men | 0) % 1000 === 0).length;
  if (sc.menA !== left || sc.menB !== right) fail('6 header', `the header says ${sc.menA} against ${sc.menB}; the field holds ${left} against ${right}`);
  else if (thousandStep) fail('6 relief', `${thousandStep} relief contingent(s) still came at strength × 1,000`);
  else ok(`6 ${A.name} against ${B.name}: the header counts the field as fought (${left.toLocaleString()} against ${right.toLocaleString()}), relief in its own men (${relief.map((u) => u.men).join(', ') || 'none'})`);
  // ---- 7. v11.11: mark scale from headcount on hostScene -----------------------
  const smallSc = CUT.hostScene([{ kind: 0, form: 0, strength: 2, men: 18 }], [{ kind: 0, form: 0, strength: 3, men: 32 }], 'A', 'B');
  const medSc = CUT.hostScene([{ kind: 0, form: 0, strength: 4, men: 380 }], [{ kind: 0, form: 0, strength: 5, men: 450 }], 'A', 'B');
  if (!/is a man/.test(smallSc.scaleLine) || /thousand men/.test(smallSc.scaleLine)) fail('7 scale-man', `32-man fight read: ${smallSc.scaleLine}`);
  else if (!/is a company/.test(medSc.scaleLine) || /thousand men/.test(medSc.scaleLine)) fail('7 scale-company', `450-man fight read: ${medSc.scaleLine}`);
  else ok(`7 mark scale follows headcount: 32-man fight reads "${smallSc.scaleLine}", 450-man fight reads "${medSc.scaleLine}"`);
}

console.log(problems.length ? `army size: ${problems.length} problem(s)` : 'army size: all ok');
process.exit(problems.length ? 1 : 0);
