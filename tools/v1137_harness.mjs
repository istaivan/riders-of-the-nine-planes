// v1137 harness — the whole host takes the field. A side still fields at most
// maxWings() wings, but past that wings fold instead of being cut: every bit of
// strength arrives, the company's own people included, and a friend's lances
// are never folded away. Muted; real battle modules.
//   node --import ./tools/register_hooks.mjs tools/v1137_harness.mjs
import { installDom } from './domstub.mjs';
installDom();
const BATTLE = await import('../live/src/battle.js');
const SINEWS = await import('../live/src/sinews.js');
const CUT = await import('../live/src/cutaway.js');
const BF = await import('../live/src/battlefield.js');

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };
console.log('v1137 harness');
const W = BATTLE.WING, total = (a) => a.reduce((s, w) => s + (w.strength | 0), 0);

// 1. The fold itself.
{
  const army = [
    { kind: W.foot, strength: 50 }, { kind: W.foot, strength: 5 }, { kind: W.levy, strength: 7 }, { kind: W.horse, strength: 30 },
    { kind: W.horse, strength: 4 }, { kind: W.foot, strength: 40, company: true }, { kind: W.foot, strength: 6, company: true },
    { kind: W.flyers, strength: 9, company: true }, { kind: W.retinue, strength: 12, company: true },
    { kind: W.retinue, strength: 15, company: true, friend: true, name: "A friend's lances" },
    { kind: W.siege, strength: 3, company: true },
  ];
  const out = BATTLE.foldToCap(army, 8);
  if (out.length !== 8) fail(`folded to ${out.length}, not 8`); else ok('eleven wings fold to the cap of eight');
  if (total(out) !== total(army)) fail(`strength ${total(army)} -> ${total(out)}`); else ok(`strength conserved exactly (${total(out)})`);
  if (!out.some((w) => w.friend && w.strength === 15)) fail('the friend was folded'); else ok("a friend's lances keep their own wing");
  const coBefore = total(army.filter((w) => w.company)), coAfter = total(out.filter((w) => w.company));
  if (coAfter !== coBefore) fail(`company strength ${coBefore} -> ${coAfter}: a house wing folded into the company`); else ok('house wings folded among themselves first; the company keeps its own strength');
  if (BATTLE.foldToCap(army.slice(0, 5), 8).length !== 5) fail('a small army was folded'); else ok('an army under the cap is left alone');
}

// 2. A very large house: the whole company reaches the army, friend included.
const company = { horse: 40, foot: 80, levy: 60, garrison: 90, siege: 10, flyers: 12, retinue: 20, friendWing: { name: 'A friend', strength: 15 } };
const big = { id: 'you', name: 'Your house', power: 140,
  holdings: new Set(Array.from({ length: 30 }, (_, i) => `material:${i % 4},${i % 2}`)),
  captains: [1, 2, 3], vassals: Array.from({ length: 12 }, (_, i) => ({ id: 'v' + i })),
  advanced: { levy: 3, foot: 3, horse: 3, siege: 2, flyers: 2, retinue: 2, shot: 2, wall: 1 }, company };
for (const defending of [false, true]) {
  const want = SINEWS.companyWings(Object.assign({}, company, { defending }), { WING: BATTLE.WING, FORM: BATTLE.FORM }, 0);
  const army = BATTLE.armyOf(big, { defending });
  const got = total(army.filter((w) => w.company));
  if (army.length > BATTLE.maxWings()) fail(`${army.length} wings past the cap`);
  else if (got !== total(want)) fail(`${defending ? 'defending' : 'attacking'}: company strength ${total(want)} wanted, ${got} on the army`);
  else ok(`${defending ? 'defending' : 'attacking'}: the whole company (${got} strength, ${want.length} kinds) is on the army in ${army.length} wings`);
  if (!army.some((w) => w.friend)) fail(`${defending ? 'defending' : 'attacking'}: the friend's lances are missing`); else ok(`${defending ? 'defending' : 'attacking'}: the friend's lances ride`);
  const scene = CUT.hostScene(army, BATTLE.armyOf({ id: 'foe', name: 'foe', power: 60, holdings: new Set(['fire:0,0']), captains: [1] }), 'you', 'foe', {});
  const field = BF.makeField(scene, 7);
  const left = (field && (field.left || (field.units || []).filter((u) => u.side === 'left'))) || [];
  if (left.length !== army.length) fail(`the field drew ${left.length} of ${army.length} wings`); else ok(`the field draws all ${left.length} wings`);
}

// 3. A small house is untouched by the fold.
{
  const small = { id: 'h', name: 'a small house', power: 25, holdings: new Set(['frost:0,0']), captains: [1] };
  const army = BATTLE.armyOf(small, {});
  if (army.length > BATTLE.maxWings() || army.some((w) => w.strength <= 0)) fail('a small house came out wrong'); else ok(`a small house fields ${army.length} wings, unfolded`);
}

if (problems.length) { console.log(`V1137 FAIL (${problems.length})`); process.exit(1); }
console.log('V1137 PASS');
process.exit(0);
