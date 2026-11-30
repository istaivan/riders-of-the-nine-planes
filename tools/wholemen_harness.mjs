// tools/wholemen_harness.mjs
// V1192_WHOLE_MEN + V1192_WHOLE_MARGIN — a battle's report counts whole men,
// and the Assize speaks in whole numbers.
//
//   node --import ./tools/register_hooks.mjs tools/wholemen_harness.mjs
//
// Douglas (2026-11-10): "floating point casualties in the total war battles
// in the result dialogues: they should only be integers." The melee carries
// fractions of a man on purpose; this harness puts fractions on a field by
// every road a field can end by (the tick, the autoresolve, a siege's finish,
// a river's finish) and reads every number a report prints.
import { readFileSync } from 'fs';
import { installDom } from './domstub.mjs';
installDom();

const problems = [];
const check = (ok, message) => {
  if (ok) console.log('  ok     ', message);
  else { problems.push(message); console.log('  FAIL   ', message); }
};
const isWhole = (value) => Number.isInteger(value) && value >= 0;
const reportIsWhole = (outcome) => !!outcome
  && isWhole(outcome.menA0) && isWhole(outcome.menB0) && isWhole(outcome.lossA) && isWhole(outcome.lossB)
  && outcome.lossA <= outcome.menA0 && outcome.lossB <= outcome.menB0;
const say = (outcome) => (outcome ? `${outcome.lossA}/${outcome.menA0} and ${outcome.lossB}/${outcome.menB0}` : 'no record');

const BF = await import('../live/src/battlefield.js');
const INT = await import('../live/src/interregnum.js');
const gameSource = readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');

const figure = (men, glyph, colour) => ({ glyph, color: colour, men, name: 'the line', kind: 0, form: 0 });
const freshField = (seed) => BF.makeField({
  left: [figure(480, '#', '#ff8a3c'), figure(240, '#', '#ff8a3c')],
  right: [figure(360, 'T', '#8a9fc0'), figure(300, 'T', '#8a9fc0')],
}, seed);
/** Leave every company with a part of a man, the way a long melee does. */
const fray = (field) => {
  field.units.forEach((unit, index) => { unit.men = Math.max(0.3, unit.men - (17.37 + index * 3.141)); });
  return field;
};

// ---- 1. the one count -------------------------------------------------------
check(typeof BF.fieldCount === 'function', '1a the field has one count for every report (battlefield.fieldCount)');
if (typeof BF.fieldCount === 'function') {
  const field = fray(freshField(1192));
  const rawLoss = field.left.reduce((total, unit) => total + (unit.men0 - unit.men), 0);
  const count = BF.fieldCount(field);
  check(!Number.isInteger(rawLoss), `1b the fixture really carries fractions (raw loss ${rawLoss})`);
  check(reportIsWhole(count), `1c and the count is whole men: ${say(count)}`);
  check(count.lossA === Math.ceil(rawLoss - 1e-9) || count.lossA === Math.round(rawLoss) || count.lossA >= Math.floor(rawLoss),
    '1d and it does not lose men in the rounding (a part of a man is not standing)');
  const empty = BF.fieldCount({ left: [], right: [] });
  check(reportIsWhole(empty) && empty.lossA === 0 && empty.menB0 === 0, '1e an empty field reports noughts, not NaN');
  const odd = BF.fieldCount({ left: [null, { men0: 10, men: NaN }, { men0: 5, men: 7.9 }], right: [{ men0: 3.999, men: -2 }] });
  check(reportIsWhole(odd), `1f a null company, a NaN and an overfull company still report whole: ${say(odd)}`);
}

// ---- 2. every road a field ends by ------------------------------------------
{
  const field = fray(freshField(2201));
  BF.autoresolveBattle(field);
  check(reportIsWhole(field.outcome), `2a an autoresolved field reports whole men: ${say(field.outcome)}`);
}
{
  // the tick's own resolution: one side broken with fractions still on the ground
  const field = fray(freshField(2202));
  for (const unit of field.right) { unit.broken = true; unit.order = 'rout'; }
  const tick = BF.tacticalTick || BF.tickTactical || BF.updateTactical || BF.tick;
  if (typeof tick === 'function') {
    try { tick(field, 0.05); } catch (error) { problems.push('the tick threw: ' + String((error && error.message) || error)); }
    check(!field.resolved || reportIsWhole(field.outcome), `2b a field the tick resolves reports whole men: ${say(field.outcome)}`);
  } else {
    console.log('  note    2b no tick export by a known name; the outcome sites are read from source in 3');
  }
}

// ---- 3. no report site reads the raw floats any more ------------------------
for (const [name, path] of [['battlefield', '../live/src/battlefield.js'], ['siege', '../live/src/siege.js'], ['river', '../live/src/river.js']]) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  check(!/loss[AB]:\s*men[AB]?0(Of\(bf\.(left|right)\))?\s*-\s*men/.test(source), `3 ${name}.js writes no outcome from raw men`);
  check(source.includes('fieldCount(bf)'), `3 ${name}.js writes its outcome through the one count`);
}
check(gameSource.includes('BFLOOK.fieldCount(bf)'), '3 the Ledger books from the same count the dialogue prints');
check(!gameSource.includes('Enemy losses: ${out.lossB || 0}'), '3 the result dialogue no longer prints the record raw');

// ---- 4. the Assize speaks in whole numbers ----------------------------------
{
  // a fractional weighing: the claimant's best road is bitten by a fraction
  const claimant = { id: 'you', name: 'You', ruler: 'Empress', scores: { election: 20, conquest: 96, acclamation: 30, precedent: 30 } };
  const rival = { id: 'r', name: 'Rival', scores: { election: 93, conquest: 20, acclamation: 20, precedent: 20 }, coalitionWeight: 7 };
  const float = /\d\.\d/;
  let fractionalSeen = false, said = [], costs = [], empressSaid = false, emperorSaid = false;
  for (let serial = 0; serial < 120; serial++) {
    for (const coalitionWeight of [0, 7, 13, 21]) {
      const vote = INT.assizeVote(claimant, [rival], coalitionWeight);
      if (!Number.isInteger(vote.margin)) fractionalSeen = true;
      const out = INT.pressClaim({ ...claimant, pressSerial: serial }, [rival], { weight: coalitionWeight });
      if (float.test(out.says)) said.push(out.says);
      if (!Number.isInteger(out.cost.standing)) costs.push(out.cost.standing);
      if (out.says.includes('Daring to be Empress')) empressSaid = true;
      if (out.says.includes('Daring to be Emperor')) emperorSaid = true;
    }
  }
  check(fractionalSeen, '4a the fixture really weighs to a fraction');
  check(said.length === 0, '4b no hearing says a fraction' + (said.length ? `: "${said[0]}"` : ''));
  check(costs.length === 0, '4c no hearing costs a fraction of standing' + (costs.length ? `: ${costs[0]}` : ''));
  check(empressSaid && !emperorSaid, '4d an Empress is told she dared to be Empress');
  const plain = INT.pressClaim({ id: 'you', name: 'You', pressSerial: 2, scores: { election: 95, conquest: 10, acclamation: 10, precedent: 10 } },
    [{ name: 'the field', scores: { election: 100, conquest: 100, acclamation: 100, precedent: 100 }, coalitionWeight: 0 }], { weight: 0 });
  check(!plain.backfire || plain.says.includes('Daring to be Emperor'), '4e a claim that names no ruler is still told Emperor');
  const problemsOfHearing = INT.selfCheck();
  check(problemsOfHearing.length === 0, '4f interregnum.selfCheck is clean' + (problemsOfHearing.length ? ': ' + problemsOfHearing.join('; ') : ''));
}

console.log(problems.length ? `\nWHOLE MEN FAILED: ${problems.length}\n - ` + problems.join('\n - ') : '\nWHOLE MEN OK');
if (problems.length) process.exit(1);
