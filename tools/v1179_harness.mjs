// tools/v1179_harness.mjs
// V1179_LEVY_FOLK — the countryside answers on its own, one scale, every lord.
// A commander's company fills to that troop's size.
//
//   node --import ./tools/register_hooks.mjs tools/v1179_harness.mjs
import { installDom } from './domstub.mjs';
installDom();

const LEVY = await import('../live/src/levyfolk.js');
const UNITS = await import('../live/src/unittypes.js');
const BATTLE = await import('../live/src/battle.js');

const problems = [];
const check = (ok, msg) => {
  if (ok) console.log('  ok     ', msg);
  else { problems.push(msg); console.log('  FAIL   ', msg); }
};

const folk = LEVY.selfCheck();
check(folk.length === 0, '1 levyfolk selfCheck ' + (folk.join('; ') || 'clean'));
const units = UNITS.selfCheck();
check(units.length === 0, '2 unittypes selfCheck ' + (units.join('; ') || 'clean'));

check(UNITS.commandCap('knights') === 24, '3 an untyped knight company is still 24');
check(UNITS.commandCap('foot') === 100 && UNITS.commandCap('archers') === 60 && UNITS.commandCap('flyers') === 12, '4 the cap is the troop type');
check(UNITS.commandCap('knights', { rankMul: 1 + 16 / 24, wingScale: 1 }) === 40, '5 rank still adds what it added');
check(UNITS.commandCap('levy', { groundId: 'plains' }) > UNITS.commandCap('levy', { groundId: 'pass' }), '6 levy ground changes the company');
check(UNITS.commandCap('knights', { wingScale: 1.4 }) > 24 && UNITS.commandCap('knights', { wingScale: 0.5 }) < 24, '7 supply and morale change the company');
const b24 = UNITS.accrualBands(24);
check(b24.low === 6 && b24.mid === 12, '8 the old pace at 24 is 6 and 12');
check(UNITS.accrualBands(UNITS.commandCap('foot')).low > 6, '9 a foot company fills through the same brackets');

const house = { power: 80, holdings: new Set(['a']), captains: [1] };
const full = BATTLE.armyOf(house, {});
const half = BATTLE.armyOf(house, { levyScale: 0.5 });
const none = BATTLE.armyOf(house, { levyScale: 0 });
const levyOf = (army) => army.find((w) => w && !w.company && (w.kind | 0) === BATTLE.WING.levy);
const footOf = (army) => army.find((w) => w && !w.company && (w.kind | 0) === BATTLE.WING.foot);
check(levyOf(full) && levyOf(full).men > 0, '10 a house with ground still fields a levy');
check(!levyOf(none), '11 a country that has gone home is not on the field');
check(levyOf(half) && levyOf(half).men < levyOf(full).men && levyOf(half).strength < levyOf(full).strength, '12 a thin turnout is fewer men and less strength');
check(footOf(half).men === footOf(full).men && footOf(half).strength === footOf(full).strength, '13 the foot does not absorb the peasants who stayed home');

const book = LEVY.emptyBook();
const a = LEVY.answer(book, { regionId: 'ash', lordId: 'you', day: 10, seasonIndex: 0, player: true, name: 'the Ash Vale', holderMorale: 100 });
const home = LEVY.answer(book, { regionId: 'ash', lordId: 'you', day: 10 + LEVY.termDays('human', 0, ''), seasonIndex: 0, player: true, name: 'the Ash Vale', holderMorale: 100 });
check(a.scale > 0 && home.scale === 0 && home.kind === 'home', '14 they go home when the term is served, however glad they were');

check(LEVY.risingCap(1) === 1 && LEVY.risingCap(9) === 4, '15 calm is one wild levy; the worst case is four');
check(LEVY.risingHeadcount(100, 2) <= 600 && LEVY.risingHeadcount(40, 1) < 200, '16 a wild levy is one company, not a great host');

const many = LEVY.emptyBook();
many.pressure = 1;
many.seasonIndex = 1;
for (let i = 0; i < 10; i++) {
  many.regions['c' + i] = { morale: 20, fatigue: 90, anger: 95, regard: { z: -80 }, pendingRise: true, race: 'human', name: 'a country', lastSeason: 1 };
}
const got = LEVY.seasonRest(many);
check(got.risings.length === 1, '17 a calm board does not put ten peasant armies on the map (' + got.risings.length + ')');

console.log(problems.length ? `V1179 FAIL ${problems.length}` : 'V1179 OK');
process.exit(problems.length ? 1 : 0);
