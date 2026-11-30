// ============================================================================
// FIELD SCHOOLS HARNESS — v11.56. The ten traditions reach the great field.
//
//   1. fieldschools.js self-check (chirurgy trades men; hedgecraft spends its
//      satchel and stops)
//   2. a house's army carries its household schools, one to a wing, and the
//      same schools the board reads (householdSchools); the rider's own house is
//      never hashed; the company carries exactly the schools it is given
//   3. the school reaches the field figure and the card ("· Chirurgy")
//   4. every school works on a live field within 30 s, and its first working is
//      drained once for the log
//   5. drill: a drilled company takes less from the same melee
//
//   node --import ./tools/register_hooks.mjs tools/field_schools_harness.mjs
// ============================================================================
import { installDom } from './domstub.mjs';
installDom();
const SCH = await import('../live/src/fieldschools.js');
const BATTLE = await import('../live/src/battle.js');
const BF = await import('../live/src/battlefield.js');
const FC = await import('../live/src/fieldcraft.js');
const { hostScene, SCALE } = await import('../live/src/cutaway.js');
const { householdSchools, TRADITIONS } = await import('../live/src/retinuemagic.js');
const { noiseGround } = await import('../live/src/battleground.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('field schools harness');

{ const s = SCH.selfCheck(); if (s.length) fail('1 self', s.join('; ')); else ok('1 fieldschools.js self-check (chirurgy trades men; hedgecraft spends its satchel)'); }

const house = (id, power, n, extra) => Object.assign({ id, name: id, power, holdings: new Set(Array.from({ length: n }, (_, i) => `${id}:${i}`)), captains: [{}] }, extra || {});
{
  const A = house('house_ashmont', 40, 3);
  const army = BATTLE.armyOf(A, { advanced: null });
  const want = householdSchools(A.id, A.power);
  const got = army.filter((w) => w.school).map((w) => w.school);
  const P = house('you', 40, 3, { isPlayer: true, company: { horse: 3, foot: 4, schools: ['chirurgy', 'drill'] } });
  const parmy = BATTLE.armyOf(P, { advanced: null });
  const pHouse = parmy.filter((w) => !w.company && w.school).length;
  const pCo = parmy.filter((w) => w.company && w.school).map((w) => w.school);
  if (got.join() !== want.slice(0, got.length).join() || !got.length) fail('2 house', `the army carries ${got.join(',')} where the board reads ${want.join(',')}`);
  else if (pHouse) fail('2 rider', `${pHouse} of the rider's own house wings were given hashed schools`);
  else if (pCo.join() !== 'chirurgy,drill') fail('2 company', `the company carries ${pCo.join(',')}`);
  else ok(`2 ${A.id} fields ${got.map((s) => TRADITIONS[s].name).join(', ')} (the board's household schools); the rider's company fields exactly its followers' (${pCo.join(', ')}); the rider's house is not hashed`);
  const sc = hostScene(army, BATTLE.armyOf(house('house_b', 30, 2), { defending: true, advanced: null }), 'A', 'B', { seed: 3 });
  const bf = BF.makeField(sc, 3, noiseGround(3));
  const cards = BF.unitCards(bf).left.filter((c) => c.school);
  if (!cards.length || !cards.every((c) => c.text.includes(TRADITIONS[c.school].name))) fail('3 card', `cards: ${BF.unitCards(bf).left.map((c) => c.text).join(' | ')}`);
  else ok(`3 the school reaches the field and the card: "${cards[0].text}"`);
}

// ---- 4. every school works ----
{
  const fig = (name, men, school, extra) => Object.assign({ name, men, glyph: 'W', color: '#c9a86a', kind: 0, form: 0, school, schoolName: TRADITIONS[school].name }, extra || {});
  const worked = {};
  for (const school of Object.keys(SCH.SCHOOL_FIELD)) {
    const left = [fig('their line', 900, school, school === 'plainsong' ? { reserve: true } : {}), fig('the friends', 700, 'drill', { kind: 1 }), { name: 'the bows', men: 500, glyph: 'b', color: '#c9a86a', kind: 2, form: 0, ranged: true }];
    const right = [{ name: 'the foe', men: 900, glyph: 'T', color: '#8a9fc0', kind: 0, form: 0 }, { name: 'the foe 2', men: 900, glyph: 'T', color: '#8a9fc0', kind: 0, form: 0 }];
    const bf = BF.makeField({ kind: 'host', scale: SCALE.host, nameA: 'a', nameB: 'b', left, right, beats: 8, menA: 2100, menB: 1800, seed: 5 }, 5, noiseGround(5));
    if (school === 'chirurgy') bf.left[1].men = Math.round(bf.left[1].men0 * 0.6);
    if (school === 'plainsong') for (const u of bf.left) u.morale = 0.5;
    for (let t = 0; t < 30 / 0.05 && !bf.resolved; t++) { BF.advanceTactical(bf, 0.05); SCH.tick(bf, 0.05); }
    const said = SCH.drain(bf).filter((w) => w.school === school);
    worked[school] = said.length;
  }
  const silent = Object.entries(worked).filter(([, n]) => n !== 1).map(([s, n]) => `${s}:${n}`);
  if (silent.length) fail('4 work', `schools that did not work once in the log: ${silent.join(', ')}`);
  else ok(`4 all ten traditions work on a live field within 30 s, each said once: ${Object.keys(worked).map((s) => TRADITIONS[s].name).join(', ')}`);
}

// ---- 5. drill holds ----
{
  const mk = (drilled) => ({ side: 'right', i: 0, heading: Math.PI, dir: -1, ax: 0, az: 2, men: 1000, men0: 1000, _drillUntil: drilled ? 99 : 0, fig: { kind: 0 } });
  const att = { side: 'left', i: 0, heading: 0, dir: 1, ax: 0, az: 0, men: 1000, men0: 1000, clashTimer: 5, fig: { kind: 0 } };
  const bf = { tacticalTime: 1, ground: null };
  const plain = FC.meleeFactor(bf, att, mk(false)), drilled = FC.meleeFactor(bf, att, mk(true));
  if (!(drilled < plain) || Math.abs(drilled / plain - 0.85) > 1e-9) fail('5 drill', `plain ${plain}, drilled ${drilled}`);
  else ok(`5 a drilled company takes ${(drilled / plain).toFixed(2)} of the same blow`);
}

console.log(problems.length ? `field schools harness: ${problems.length} problem(s)` : 'field schools harness: the traditions take the field');
process.exit(problems.length ? 1 : 0);
