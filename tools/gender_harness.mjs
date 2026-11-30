// ============================================================================
// GENDER HARNESS — v10.97: one sex. Cadota Ashnothsdaughter is a woman, and
// the squad card says so. The player's own sex is not decided here.
//
//   node --import ./tools/register_hooks.mjs tools/gender_harness.mjs
// ============================================================================
import { installDom } from './domstub.mjs';

installDom();

const GENDER = await import('../live/src/gender.js');
const { folkName } = await import('../live/src/folk.js');
const ADVANCE = await import('../live/src/advance.js');
const ADDR = await import('../live/src/address.js');
const { styleOf, peerById, titleOf } = await import('../live/src/peerage.js');
const { Game } = await import('../live/src/game.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

console.log('gender harness');

const sc = GENDER.selfCheck();
if (sc.length) fail('0 self-check', sc.join('; '));
else ok('0 gender.js self-check');

const adv = ADVANCE.selfCheck();
if (adv.length) fail('0 advance', adv.join('; '));
else ok('0 advance.js self-check');

let sons = 0, daughters = 0;
for (let i = 0; i < 200; i++) {
  const f = folkName(0xC0DA0000 + i * 997, i, 'f');
  const m = folkName(0xA11E0000 + i * 991, i, 'm');
  if (GENDER.nameSex(f) === 'm') sons++;
  if (GENDER.nameSex(m) === 'f') daughters++;
}
if (sons) fail('1 forge', sons + ' of 200 womens names were read as men');
else ok('1 two hundred womens names, none read as a man');
if (daughters) fail('1 forge-m', daughters + ' of 200 mens names were read as women');
else ok('1 two hundred mens names, none read as a woman');

const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 10971;
g.turns = 3;

const cadota = {
  name: 'Cadota Ashnothsdaughter', christened: true, sex: 'm',
  look: { sex: 'm', beard: 'full', kind: 'human' },
  id: 'cadota', alive: true, job: 'Retainer', glyph: 'c',
};
g.ensurePerson(cadota, 0);
if (cadota.sex !== 'f') fail('2 cadota', `sex stayed ${cadota.sex}`);
else if (!cadota.look || cadota.look.sex !== 'f') fail('2 cadota', `the face stayed ${cadota.look && cadota.look.sex}`);
else if (cadota.look.beard !== 'none') fail('2 cadota', `the beard stayed ${cadota.look.beard}`);
else ok('2 Cadota Ashnothsdaughter is a woman, and the beard is gone');

const head = g.squadKitHead(cadota, { n: 0, word: '', avgWorth: 0 }, 'Inf', 4).join(' | ');
if (!/no men under her yet/.test(head) || /under him/.test(head)) fail('3 hover', head);
else if (!/her own fighting power/.test(head)) fail('3 hover', head);
else ok('3 the empty squad says no men under her');

const held = g.squadKitHead(cadota, { n: 3, word: 'armed', avgWorth: 2 }, 'Inf', 9).join(' | ');
if (!/3 men under her/.test(held) || !/HER OWN fighting power/.test(held) || !/her men are/.test(held)) fail('3 held', held);
else if (/under him| his men|HIS OWN/.test(held)) fail('3 held', held);
else ok('3 a squad under her says her, and the men stay men');

const recruit = { id: 'recruit-plain', alive: true };
g.ensurePerson(recruit, 4);
if (recruit.sex !== 'm' && recruit.sex !== 'f') fail('4 recruit', `sex ${recruit.sex}`);
else if (!recruit.look || recruit.look.sex !== recruit.sex) fail('4 recruit', `look ${recruit.look && recruit.look.sex} sex ${recruit.sex}`);
else ok('4 a new persons face matches the stored sex (' + recruit.sex + ')');

const foot = { id: 'footman', name: 'Footman', alive: true, job: 'Retainer' };
g.ensurePerson(foot, 1);
if (foot.sex !== 'm' || !foot.look || foot.look.sex !== 'm') fail('5 footman', 'the footmans writing says he, stored ' + foot.sex + ', face ' + (foot.look && foot.look.sex));
else if (!foot.christened || foot.name === 'Footman') fail('5 footman', 'not christened: ' + foot.name);
else if (GENDER.nameSex(foot.name) === 'f') fail('5 footman', 'a mans forged name reads as a woman: ' + foot.name);
else ok(`5 the footman is ${foot.name}, a man, face and name`);

const serg = { id: 'sergeant', name: 'Shield-Sergeant', alive: true, job: 'Guard' };
g.ensurePerson(serg, 2);
if (serg.sex !== 'f' || !serg.look || serg.look.sex !== 'f') fail('5 sergeant', 'the sergeants writing says she, stored ' + serg.sex + ', face ' + (serg.look && serg.look.sex) + ', name ' + serg.name);
else if (GENDER.nameSex(serg.name) === 'm') fail('5 sergeant', 'a womans forged name reads as a man: ' + serg.name);
else ok(`5 the sergeant is ${serg.name}, a woman, face and name`);

const why = ADVANCE.mayRide({ alive: true, name: 'Cadota', sex: 'f' }).why;
if (!/under her/.test(why) || /under him/.test(why)) fail('6 ride', why);
else ok('6 she is told what she still wants, under her');

const baronPeer = peerById('baron');
if (styleOf(baronPeer, true, 'house-cadota') !== 'Baroness of') fail('7 style', styleOf(baronPeer, true, 'house-cadota'));
else if (styleOf(baronPeer, false, 'house-wat') !== 'Baron of') fail('7 style-m', styleOf(baronPeer, false, 'house-wat'));
else ok('7 Baroness of, and Baron of');
let mouth = null;
for (let i = 0; i < 80 && !mouth; i++) {
  const id = 'mouth-' + i;
  if (titleOf(baronPeer, id).style === 'Baron of') mouth = id;
}
if (!mouth) fail('7 mouth', 'no house key drew the baron mouth');
else {
  const baronF = ADDR.addressLord({
    id: mouth, name: 'Cadota Ashnothsdaughter', sex: 'f',
    parcels: 1, planes: 0, power: 12, holdings: new Set(['a']),
  });
  const baronM = ADDR.addressLord({
    id: mouth, name: 'Wat FitzHallam', sex: 'm',
    parcels: 1, planes: 0, power: 12, holdings: new Set(['a']),
  });
  if (!/Baroness/.test(baronF.full)) fail('7 baroness', baronF.full);
  else if (/Baroness/.test(baronM.full)) fail('7 baron', baronM.full);
  else ok('7 she is ' + baronF.short + '; he stays ' + baronM.short);
}

const mq = peerById('marquess');
const mouths = new Set();
for (let i = 0; i < 24; i++) mouths.add(styleOf(mq, true, 'house-' + i));
const one = styleOf(mq, true, 'house-cadota');
if (one !== styleOf(mq, true, 'house-cadota')) fail('8 march', 'the house changed mouths');
else if (!/Marchioness|Marquise|Marchesa|Marchess/.test(one)) fail('8 march', one);
else if (/Marquess/.test(one)) fail('8 march', one);
else if (mouths.size < 2) fail('8 march', 'no variation: ' + [...mouths].join(', '));
else ok(`8 a marcher lady is ${one}; ${mouths.size} mouths across houses`);

if (GENDER.sexOf({ sex: 'm', name: 'Cadota Ashnothsdaughter' }) !== 'm') fail('9 stored', 'a stored sex did not win');
else ok('9 a stored sex still wins until the person is adopted');

console.log(problems.length ? ('GENDER HARNESS: ' + problems.length + ' FAIL') : 'GENDER HARNESS: all ok');
process.exit(problems.length ? 1 : 0);
