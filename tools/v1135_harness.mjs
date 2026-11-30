// v1135 harness — essence burned for speed you do not have. Muted; real Game
// methods: locked for a cavalier, armed on the first press and paid on the
// second, rising for the same spell, cooling on a new plane, eased by station,
// clicked from the chip, refused when the purse is short.
//   node --import ./tools/register_hooks.mjs tools/v1135_harness.mjs
import { installDom, pressKey } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const OC = await import('../live/src/overcharge.js');
const dom = globalThis.__riderDom;

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };
console.log('v1135 harness');

const sc = OC.selfCheck();
if (sc.length) fail('overcharge selfCheck: ' + sc.join('; ')); else ok('overcharge: 10/30/60/100, x1.6 a rush, a station curve that steepens toward the throne');

dom.resetListeners();
const g = new Game(dom.canvas); g.render = () => {}; g.loop = () => {};
g.newRun(MOUNTS[0], { seed: 113501 });
let guard = 0; while (g.state === 'booting' && guard++ < 400) g.tickBoot();
g.cutscene = null; g.state = 'play';
const SUNDER = 6;   // Sundering Charge: needs speed 5
const slow = () => { g.player.momentum = 1; };

// 1. A cavalier without a following has not learned it: no quote, the old fizzle.
g.ascent.rung = 0; g.essence = 500; slow();
if (g.overchargeQuote(SUNDER) !== null) fail('a cavalier was quoted'); else ok('a cavalier with no following gets no quote');
pressKey('6'); pressKey('6');
if (g.essence !== 500) fail('a cavalier burned essence'); else ok('pressing twice as a cavalier burns nothing');

// 2. Learned: the first press arms and says the price; the second pays and casts.
g.ascent.rung = 1; g.ascent.power = 0; g.spellRushes = {}; g.last = 10; slow();
const q1 = g.overchargeQuote(SUNDER);
if (!q1 || q1.short !== 4 || q1.essence !== 100) fail(`quote for 4 short: ${JSON.stringify(q1)}`); else ok('4 speed short quotes 100✦');
pressKey('6');
if (g.essence !== 500) fail('the first press paid'); else ok('the first press arms and pays nothing');
g.last = 10.5; pressKey('6');
if (g.essence !== 400 || (g.spellRushes[SUNDER] | 0) !== 1) fail(`the second press did not pay 100 (essence ${g.essence})`); else ok('the second press pays 100✦ and casts');

// 3. The same spell again costs more; a slow second press does not count.
slow();
const q2 = g.overchargeQuote(SUNDER);
if (!q2 || q2.essence !== 160) fail(`second rush: ${q2 && q2.essence}`); else ok('rushing it again costs 160✦ (x1.6)');
g.last = 20; pressKey('6'); g.last = 22; pressKey('6');
if (g.essence !== 400) fail('a second press 2 s later paid'); else ok('a second press after the moment has passed re-arms instead of paying');

// 4. The chip: a click pays at once, and the spell bar offers it only when affordable.
g.vw = 1280; g.vh = 800; g.paneState = Object.assign({}, g.paneState || {}, { spells: 'open' });
slow(); g.drawSpellBar();
const chip = (g._spellHits || []).find((h) => h.key === `burn:6`);
if (!chip) fail('the dim card offered no chip'); else ok('the dim Sundering Charge card carries its burn chip');
slow(); g.burnCast('6');
if (g.essence !== 240 || (g.spellRushes[SUNDER] | 0) !== 2) fail(`the chip did not pay 160 (essence ${g.essence})`); else ok('a click on the chip pays 160✦ at once');
g.essence = 50; slow(); g._spellHits = []; g.drawSpellBar();
if ((g._spellHits || []).some((h) => h.key === 'burn:6')) fail('an unaffordable chip is clickable'); else ok('an unaffordable price is shown but not clickable');
g.last = 30; pressKey('6'); g.last = 30.4; pressKey('6');
if (g.essence !== 50) fail('an unaffordable burn was paid'); else ok('pressing twice with a short purse pays nothing');

// 5. A new plane cools the rushes by half.
g.spellRushes = { [SUNDER]: 3 };
g.state = 'play'; g.depth = (g.depth | 0) + 1; g.march = null; g.buildPlane();
if ((g.spellRushes[SUNDER] | 0) !== 1) fail(`rushes after a new plane: ${JSON.stringify(g.spellRushes)}`); else ok('a new plane halves the rushes (3 -> 1)');

// 6. Station eases it: the Emperor pays less than the cavalier-with-a-following.
// The new plane re-ran noteRung, which reads the rung from the real party: the
// test's borrowed rung is restored by hand (a following is the real unlock).
g.ascent.rung = 1; g.spellRushes = {}; slow();
const plain = g.overchargeQuote(SUNDER).essence;
g.ascent.emperor = true; g.ascent.power = 100;
const crowned = g.overchargeQuote(SUNDER).essence;
g.ascent.emperor = false;
if (!(crowned < plain) || crowned !== 60) fail(`station: ${plain} -> ${crowned}`); else ok(`station eases it: ${plain}✦ for a new lord, ${crowned}✦ on the throne with full power`);

if (problems.length) { console.log(`V1135 FAIL (${problems.length})`); process.exit(1); }
console.log('V1135 PASS');
process.exit(0);
