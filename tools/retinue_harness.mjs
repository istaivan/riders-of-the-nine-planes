// ============================================================================
// RETINUE HARNESS — the trickle loop, end to end, through the real Game.
//
//   node --import ./tools/register_hooks.mjs tools/retinue_harness.mjs
//
// v4.77. The new pathway is deliberately SILENT: you hand a retainer a helmet
// he cannot use, and some planes later there is an extra man in the party
// pane. There is no dialogue, no approval and no confirmation anywhere in it,
// which means the whole feature's observable output is a number going up.
//
// A number that is wrong looks exactly like a number that is right. So this
// drives the actual `Game` — the real give, the real refusal rules, the real
// per-plane tick — and asserts the chain at every link:
//
//   give something useless  ->  he TAKES it (the old code refused)
//   it becomes SURPLUS      ->  and surplus is a purse
//   the plane turns over    ->  he spends the purse on a man
//   the man is in a SQUAD   ->  and the squad has a profession
//   the squad has WEIGHT    ->  and weight is standing
//
// Plus the two failure modes that would make it a lie: an officer must not
// hire from an empty purse, and the items really must leave when he does.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { purseOfRetainer, sortKit, census, retinueWeight, musterRoll }
  = await import('../live/src/trickle.js');
const { shortName, personalName } = await import('../live/src/elevation.js');

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {};
  g.loop = () => {};
  g.runSeed = (seed || 1) >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });   // v9.20 — pinned, not the clock
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  guard = 0;
  while (g.cutscene && guard++ < 12) {
    if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' ');
  }
  return g;
}

console.log('retinue harness — give, hold, spend, muster');
console.log('');

const g = boot(4477);
const foot = (g.party || [])[0];

// --- THE FOOTMAN IS A PERSON ------------------------------------------------
if (!foot) { fail('there is no footman at all'); }
else if (!foot.given) fail('the footman still has no name of his own');
else ok(`the footman is ${foot.given}, not "Footman"`);
if (foot && personalName(foot, 999) !== foot.given) fail('his name can be overwritten');

// --- HE TAKES WHAT HE CANNOT USE -------------------------------------------
// The old `refuseGive` said "he would not know what to do with it" and handed
// it back. That refusal was throwing away capital.
const wand = { name: 'a wand of nothing', slotType: 'hold', bonuses: { pow: 4 } };
const barding = { name: 'a chanfron', slotType: 'chanfron', bonuses: { ac: 3 } };
{
  const why1 = g.refuseGive(wand, foot);
  const why2 = g.refuseGive(barding, foot);
  if (why1) fail(`a wand he cannot read was refused: ${why1}`);
  else if (why2) fail(`barding for a horse he has not got was refused: ${why2}`);
  else ok('he accepts a wand he cannot read and tack for a horse he has not got');

  if (g.canFasten(wand, foot)) fail('he claims he can fasten on a wand');
  else if (g.canFasten(barding, foot)) fail('a man on foot claims he can wear a chanfron');
  else ok('accepting is not the same as wearing — both are surplus');
}

// --- AND WHAT IS STILL REFUSED IS WHAT IS NOT YOURS TO GIVE ----------------
{
  const sworn = { name: 'sworn blade', slotType: 'wield', sworn: true };
  const errand = { name: 'the charm', slotType: 'neck', errand: true };
  const food = { name: 'a pie', consumable: true };
  const bad = [sworn, errand, food].filter((it) => !g.refuseGive(it, foot));
  if (bad.length) fail(`${bad.length} thing(s) that are not yours to give were accepted`);
  else ok('sworn gear, errand goods and food are still refused, and say why');
}

// --- SURPLUS IS A PURSE ----------------------------------------------------
{
  const before = purseOfRetainer(foot);
  g.kit.pack.push(wand);
  g.finishGive(g.kit.pack.length - 1, foot);
  const after = purseOfRetainer(foot);
  if (after <= before) fail(`the gift added nothing to his purse (${before} -> ${after})`);
  else ok(`the wand is capital: ${before} -> ${after} in hand`);
  const held = sortKit(foot);
  if (!held.surplus.some((it) => it === wand)) fail('the wand is not in his surplus');
  else ok('and it is really in his keeping, not vanished');
}

// --- AN OFFICER WITH NOTHING HIRES NOBODY ----------------------------------
{
  const g2 = boot(4478);
  const f2 = (g2.party || [])[0];
  f2.promoted = true;
  if (f2.kit && f2.kit.pack) f2.kit.pack.length = 0;
  f2.baggage = [];
  f2.held = [];
  f2.purse = 0;
  const before = (g2.muster || []).length;
  g2._tickRetinue();
  if ((g2.muster || []).length > before) fail('an officer with an empty purse hired somebody');
  else ok('an empty purse hires nobody — the coin is real');
}

// --- A FUNDED OFFICER HIRES, AND THE GOODS GO ------------------------------
{
  const g3 = boot(4479);
  const f3 = (g3.party || [])[0];
  f3.promoted = true;
  f3.baggage = [];
  for (let i = 0; i < 14; i++) {
    f3.baggage.push({ name: `relic ${i}`, slotType: 'hold', relic: true });
  }
  const purseBefore = purseOfRetainer(f3);
  const goodsBefore = sortKit(f3).surplus.length;
  const menBefore = (g3.muster || []).length;
  // FIVE PLANES, not one. An officer hires on about half the planes he
  // crosses — `tickRecruit` rolls against 55 and a stranger really can say no
  // — so a harness that demanded a hire on the first tick would be asserting
  // a coin flip and failing half the time for no reason. Descending is what
  // the player does, and it is what this measures.
  for (let d = 0; d < 5; d++) { g3.depth = d; g3._tickRetinue(); }
  const menAfter = (g3.muster || []).length;
  const goodsAfter = sortKit(f3).surplus.length;
  if (menAfter <= menBefore) fail(`a well-found officer hired nobody (${purseBefore} in hand)`);
  else ok(`a funded officer took on ${menAfter - menBefore} man/men, unprompted`);
  if (goodsAfter >= goodsBefore) fail('the man was free — no goods left his keeping');
  else ok(`and ${goodsBefore - goodsAfter} thing(s) went to pay for him`);

  // THE SQUAD HAS A SHAPE, not just a size. This is the abbreviated pane.
  const c = census(f3, g3.muster);
  if (!c.size) fail('the new man is in nobody’s squad');
  else if (!/\d+ \w/.test(c.line)) fail(`the census does not name professions: ${c.line}`);
  else ok(`the pane reads "${shortName(f3)}  ${c.size}   ${c.line}"`);

  const w = retinueWeight(g3.party, g3.muster);
  if (w <= 0) fail('a retinue with men in it has no weight');
  else ok(`weight of retinue ${w}, which is standing the ascent can read`);
}

// --- THE CACHE TITHE -------------------------------------------------------
// Five to ten per cent of a coin cache, off the top, into a purse that is not
// on the HUD. Small enough to miss; over nine planes it is a squad.
{
  const g4 = boot(4480);
  const f4 = (g4.party || [])[0];
  f4.promoted = true;
  const purseBefore = (f4.purse | 0);
  const coinBefore = (g4.coin | 0);
  g4.applyReward({ kind: 'coin', amount: 200 }, 0, 0);
  const took = (f4.purse | 0) - purseBefore;
  const got = (g4.coin | 0) - coinBefore;
  if (took <= 0) fail('the riding took no share of a cache');
  else if (took < 10 || took > 20) fail(`the share was ${took} of 200 — outside 5-10%`);
  else ok(`the riding took ${took} of 200 (${(took / 2).toFixed(0)}%) into a purse off the HUD`);
  if (got + took !== 200) fail(`the arithmetic lost coin: ${got} + ${took} != 200`);
  else ok('and not one coin went missing in the split');

  const g5 = boot(4481);
  const coin5 = (g5.coin | 0);
  g5.party = [];
  g5.muster = [];
  g5.applyReward({ kind: 'coin', amount: 200 }, 0, 0);
  if ((g5.coin | 0) - coin5 !== 200) fail('a rider with nobody behind him still paid a share');
  else ok('a lone rider owes nobody a share, and keeps all 200');
}

// --- AND THE OFFICERS ARE THE ONES WHO HOLD IT -----------------------------
{
  const roll = musterRoll(g.party, g.muster);
  if (roll.some((r) => r.officer && !r.officer.alive && r.size)) {
    fail('a dead officer still commands a squad');
  } else ok('every squad on the roll has a living officer over it');
}

// --- v6.31 — MAY_BEAR IS ISSUED, AND THE TWIN AGREES WITH THE RULE ---------
// The Rust retinue (ret_may_bear, through polyglot.js) is now the preferred
// answer for what a retainer may fasten on. In this harness there is no wasm,
// so PG.mayBear runs the JS twin — which is exactly the point: the twin must
// agree with rust/src/retinue.rs Serves::may_bear over the whole grid, and
// the companions.js door must agree with the twin.
{
  const { mayBear } = await import('../live/src/companions.js');
  const { PG } = await import('../live/src/polyglot.js');

  // Same ids as rust/src/retinue.rs GearKind. Ranks 0..5 = drover..household.
  // v6.98 — THE TABLE FOLLOWS THE SOURCE. The gates below are the v6.77
  // Serves::may_bear, copied from rust/src/retinue.rs: a runner (rank 1) is
  // trusted with a lance, a blade and a device; mail, helm and shield are
  // for anyone on foot; barding and charm for anybody. The v6.31 table that
  // sat here (lance >= 2, device >= 3, mail >= 1) was the OLD wall, so the
  // harness had been failing against the code it was meant to guard.
  const RUST_RULE = [
    { kind: 0, name: 'Lance',  gate: (r) => r >= 1 },
    { kind: 1, name: 'Blade',  gate: (r) => r >= 1 },
    { kind: 2, name: 'Mail',   gate: () => true },
    { kind: 3, name: 'Helm',   gate: () => true },
    { kind: 4, name: 'Shield', gate: () => true },
    { kind: 5, name: 'Barding', gate: () => true },
    { kind: 6, name: 'Charm',  gate: () => true },
    { kind: 7, name: 'Device', gate: (r) => r >= 1 },
  ];
  const ITEM = {
    0: { slotType: 'wield', name: 'a war lance' },
    1: { slotType: 'wield', name: 'a sword' },
    2: { slotType: 'body' },
    3: { slotType: 'head' },
    4: { slotType: 'shield' },
    5: { slotType: 'saddle' },
    6: { slotType: 'wrist' },
    7: { device: true },
  };
  let checked = 0;
  let disagreed = 0;
  for (const { kind, name, gate } of RUST_RULE) {
    for (let rank = 0; rank <= 5; rank++) {
      const want = gate(rank) ? 1 : 0;
      const twin = PG.mayBear(rank, kind);
      const door = mayBear({ rung: rank }, ITEM[kind]) ? 1 : 0;
      checked++;
      if (twin !== want) {
        disagreed++;
        fail(`${name} at rank ${rank}: twin said ${twin}, rule says ${want}`);
      }
      if (door !== want) {
        disagreed++;
        fail(`${name} at rank ${rank}: the door said ${door}, rule says ${want}`);
      }
    }
  }
  if (disagreed) fail(`${disagreed} may_bear disagreement(s) across ${checked} checks`);
  else ok(`may_bear agrees with the Rust rule on all ${checked} rank x kind checks, door and twin alike`);
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} retinue problem(s)`);
  process.exit(1);
}
console.log('retinue harness: what you give them really becomes people.');
process.exit(0);
