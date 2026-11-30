// v1138 harness — the long reign: sharper beats the longer the Seat is held,
// both ways, and blood in the water after a lost battle. Pure coronation.js,
// thousands of seeded seasons. Also: the DEMESNE footer names what it counts,
// and the top bar's plane chip reads the plane you are on.
//   node --import ./tools/register_hooks.mjs tools/v1138_harness.mjs
import { installDom } from './domstub.mjs';
installDom();
const COR = await import('../live/src/coronation.js');
const DOMPLATE = await import('../live/src/dominionplate.js');

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };
console.log('v1138 harness');

// The Emperor's claim weighs 150 (90 + 60); the pretender's 120 (60 + 60), a
// ratio of 0.80: under the old flat 85% they would never press at all.
const mine = { name: 'you', scores: { election: 90, conquest: 60, acclamation: 60, precedent: 60 } };
const near = { name: 'a near house', scores: { election: 60, conquest: 60, acclamation: 60, precedent: 60 } };
const trial = (seasons, blood, roll) => {
  const ascent = { emperor: true, reign: { held: true, seasons: seasons - 1, pretenders: [], blood: blood ? Object.assign({}, blood) : null } };
  const ev = COR.reignSeason(ascent, mine, [near], 6, roll);
  return ev.kind;
};
const sweep = (seasons, blood) => {
  const tally = { quiet: 0, held: 0, unseated: 0, valley: 0 };
  for (let i = 0; i < 4000; i++) {
    const roll = ((Math.imul(i + 1, 2654435761) >>> 0) % 100000) / 100000;
    const ascent = { emperor: true, reign: { held: true, seasons: seasons - 1, pretenders: [], blood: blood ? Object.assign({}, blood) : null } };
    const ev = COR.reignSeason(ascent, mine, [near], 6, roll);
    tally[ev.kind] = (tally[ev.kind] | 0) + 1;
    if (/long peace/.test(ev.says)) tally.valley++;
  }
  const t = 4000;
  return { press: (tally.held + tally.unseated) / t, unseat: tally.unseated / t, valley: tally.valley / t };
};

// 1. The tide: grows with the reign, capped, and the honeymoon untouched.
if (COR.tideOf(1) !== 0 || COR.tideOf(2) !== 0) fail('the honeymoon has a tide'); else ok('the honeymoon seasons have no tide');
if (!(COR.tideOf(6) > COR.tideOf(4)) || COR.tideOf(60) !== COR.TIDE_CAP) fail('the tide does not grow to its cap'); else ok(`the tide grows ${COR.TIDE_STEP * 100}% a season to a cap of ${COR.TIDE_CAP * 100}%`);
const swings = Array.from({ length: 4000 }, (_, i) => COR.swingOf(((Math.imul(i + 7, 40503) >>> 0) % 100000) / 100000));
const lows = swings.filter((s) => s < -0.5).length / swings.length, highs = swings.filter((s) => s > 0.5).length / swings.length;
if (Math.abs(lows - highs) > 0.05) fail(`the swing is lopsided (${lows.toFixed(2)} low / ${highs.toFixed(2)} high)`); else ok(`the swing is mirrored: ${(lows * 100).toFixed(0)}% low seasons, ${(highs * 100).toFixed(0)}% high`);

// 2. Early and late reigns against the same near house.
const early = sweep(3, null), late = sweep(20, null);
if (early.press > 0.02) fail(`an early reign is pressed ${early.press} by a house at 80%`); else ok(`season 3: a house at 80% of the Seat presses ${(early.press * 100).toFixed(1)}% of seasons`);
if (!(late.press > early.press + 0.05)) fail(`a long reign is not sharper (${late.press})`); else ok(`season 20: the same house presses ${(late.press * 100).toFixed(1)}% (the peaks)`);
if (late.valley < 0.10) fail(`too few valleys in a long reign (${late.valley})`); else ok(`season 20: ${(late.valley * 100).toFixed(1)}% of seasons are a long peace (the valleys)`);
if (late.unseat > 0.20) fail(`a long reign without blood unseats ${late.unseat} a season: a Kobayashi Maru`); else ok(`season 20, no blood: unseated in ${(late.unseat * 100).toFixed(1)}% of seasons — escapable`);

// 3. Blood in the water: more pressing, more unseating, and it fades.
const bled = sweep(20, COR.bloodFor(12000));
if (!(bled.press > late.press && bled.unseat >= late.unseat)) fail(`blood did not sharpen it (${bled.press} / ${bled.unseat})`); else ok(`after a great lost battle: pressed ${(bled.press * 100).toFixed(1)}%, unseated ${(bled.unseat * 100).toFixed(1)}% of seasons`);
if (COR.bloodFor(1500) !== null || COR.bloodFor(2000).seasons !== 3 || COR.bloodFor(10000).seasons !== 5) fail('battle sizes'); else ok('a skirmish draws no blood; a pitched battle 3 seasons; a great one 5');
const reign = { held: true, seasons: 10, pretenders: [] };
COR.bleed(reign, 12000);
const bites = [];
for (let s = 0; s < 6; s++) { bites.push(COR.biteOf(reign).toFixed(2)); COR.reignSeason({ emperor: true, reign }, mine, [near], 6, 0.99); }
if (!(parseFloat(bites[0]) > 0 && bites[5] === '0.00')) fail(`the scent did not fade: ${bites.join(' ')}`); else ok(`the scent fades: ${bites.join(' -> ')}`);

// 4. The top bar's plane chip: only on a plane you hold, and in that plane's own terms.
{
  const S = DOMPLATE.statement({ holdings: [{ planeId: 'frost', planeName: 'Frost', folds: 2 }], clients: [{ planeId: 'frost' }, { planeId: 'frost' }] });
  const here = { name: 'Frost', parcels: 3, cap: 9, towns: 2 };
  const parts = DOMPLATE.ribbonParts(S, { commanders: 0, soldiers: 1, feudal: 'Graf', here });
  const chip = parts.find((p) => p.id === 'here');
  if (!chip || chip.text !== 'Frost 3/9 · 2 towns · 33%') fail(`the plane chip reads "${chip && chip.text}"`); else ok(`on Frost the bar adds "${chip.text}"`);
  if (parts[parts.length - 1].id !== 'here') fail('the plane chip is not the first to drop'); else ok('the plane chip is last, so it drops first when the bar is narrow');
  if (DOMPLATE.ribbonParts(S, { commanders: 0, soldiers: 1, feudal: 'Graf' }).some((p) => p.id === 'here')) fail('a chip with no plane'); else ok('off your ground, no plane chip');
}

if (problems.length) { console.log(`V1138 FAIL (${problems.length})`); process.exit(1); }
console.log('V1138 PASS');
process.exit(0);
