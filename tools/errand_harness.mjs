// ============================================================================
// ERRAND HARNESS — v10.87: the town's errand. A press that does not take names
// one short thing at a § near the gate; doing it once makes the next press
// bring the town over. Y on a town treats. A § is never a dead end.
//
//   node --import ./tools/register_hooks.mjs tools/errand_harness.mjs
//
// Douglas, 2026-10-17: the § "needs to be linear and a short enough quest to
// unlock ability to press a town", "something be a Challenge they have to Do
// like fight a small battle or a puzzle", "as simple as letting someone have
// an item from the pack too", "plausible things to perform that Already Work
// in the Mechanics of the Game".
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');
const { describeMarchTile } = await import('../live/src/look.js');
const { makeConsumable } = await import('../live/src/victuals.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {}; g.loop = () => {};
  g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0;
  while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  return g;
}

/** Rival house towns on a March, the rider able to press. */
function onMarch(g) {
  for (const r of regionsOf(g.reach, 'reach')) {
    g.regionId = r.id; g.march = null; g.enterMarch(true);
    const towns = g.march.objects.filter((o) => o.kind === 'city' && o.faction && g.lordOfFaction(o.faction) && !g.lordOfFaction(o.faction).isPlayer);
    if (towns.length >= 2) { g.state = 'march'; return towns; }
  }
  return null;
}

/** Press until the town says it is thinking (the errand), or it comes over. */
function pressUntilErrand(g, site) {
  for (let i = 0; i < 80; i++) {
    g.turns = (g.turns | 0) + 1;
    g.pressTownWithLord({ city: site });
    if (site.errand || site.liege === 'you') return;
  }
}

console.log('errand harness');
const g = boot(10871);
g.debugElevate(); g.cutscene = null;
const towns = onMarch(g);
// The elevated rider takes any town on the first press, which never shows a refusal. The press is
// handed the worst case it can read (a green rider, a great hall, cold regard, no sworn lord), so
// the refusal and its errand run through the real pressTownWithLord.
g.swornForPress = () => [];
g.townPressCtx = () => ({ green: 3, scale: 3, regard: -40, fit: -1, game: -40, sworn: false, why: 'harness: the worst case' });
if (!towns) fail('0 march', 'no March with two rival towns');
else {
  const m = g.march;
  // ---- 1. Y on a town treats, even with paid work waiting ------------------------------
  {
    const site = towns[0];
    m.x = site.x; m.y = site.y;
    g.commission = { id: 'test-work', school: 'chirurgy', title: 'a test work', obstacle: 'x', solves: 'y', worth: { coin: 5, standing: 1 } };
    pressKey('y');
    if (!g.commission) fail('1 Y', 'Y on a town took the paid work instead of treating');
    else if (!g.pendingDiplomacy) fail('1 Y', 'Y on a town did not open the treat pane');
    else ok('1 Y on a town treats; the paid work still waits');
    g.pendingDiplomacy = null; g.commission = null;
  }

  // ---- 2. every kind of errand: named, near, said on hover, done once, then the press works
  const kinds = ['tally', 'band', 'toll', 'gift', 'trade'];
  let ti = 0;
  for (const kind of kinds) {
    const site = towns[ti % towns.length]; ti++;
    if (site.liege === 'you') { ok(`2 ${kind}: skipped (the town already came over)`); continue; }
    site.errand = null;
    pressUntilErrand(g, site);
    if (site.liege === 'you') { ok(`2 ${kind}: the town came over on the press itself`); continue; }
    const e = site.errand;
    const o = e && m.objects.find((x) => x.kind === 'commission' && x.errand && x.x === e.x && x.y === e.y && !x.used);
    if (!e || !o) { fail(`2 ${kind}`, 'a press that did not take named no errand'); continue; }
    const far = Math.max(Math.abs(e.x - site.x), Math.abs(e.y - site.y));
    if (far > 7) fail(`2 ${kind} near`, `the § is ${far} squares from the gate`);
    o.errand.kind = kind; e.kind = kind;
    m.x = o.x > 1 ? o.x - 1 : o.x + 1; m.y = o.y;   // the look is fog-honest: stand beside it to read it
    const look = describeMarchTile(g, o.x, o.y);
    if (!/errand/i.test(look.brief)) fail(`2 ${kind} hover`, `the § reads "${look.brief}"`);
    // the means to do it
    if (kind === 'gift') g.kit.pack.push(makeConsumable('field_ration'));
    if (kind === 'toll') g.essence = 50;
    if (kind === 'band') m.move = m.moveMax;
    m.x = o.x; m.y = o.y;
    let tries = 0;
    while (!(site.errand && site.errand.state === 'done') && tries++ < 12) {
      g.player.hp = g.player.hpMax;
      // V1155 — another go is a LATER turn: the band's clash is seeded by errand:at:turns:day, so a retry on the same
      // turn re-rolls the same roll (13 identical losses once the 11.55 seams re-dealt the March). In play, turns pass.
      g.turns = (g.turns | 0) + 1;
      g.resolveCommissionNode(o);
      const p = g.pendingTownErrand;
      if (!p) break;
      pressKey(kind === 'tally' ? String(p.answer) : 'y');
    }
    if (!(site.errand && site.errand.state === 'done')) {
      if (kind === 'trade' && !g.schoolsPresent().size) ok('2 trade: nobody in the riding has a craft, so the town would never name this one (errandKinds)');
      else fail(`2 ${kind} do`, `the errand was not done in ${tries} tries: "${(g.marchMsg && g.marchMsg.text) || ''}"`);
      continue;
    }
    m.x = site.x; m.y = site.y;
    g.pressTownWithLord({ city: site });
    if (site.liege !== 'you') fail(`2 ${kind} press`, `the press after the errand did not bring ${site.name} over`);
    else ok(`2 ${kind}: "${e.title}" ${far} squares from ${site.name}, done once, and the next press brings it over`);
  }

  // ---- 3. a wrong tally is another go, not a dead end ------------------------------------
  {
    const site = towns.find((t) => t.liege !== 'you') || towns[1];
    site.liege = null; site.errand = null;
    pressUntilErrand(g, site);
    const e = site.errand;
    const o = e && m.objects.find((x) => x.kind === 'commission' && x.errand && x.x === e.x && x.y === e.y && !x.used);
    if (!o) ok('3 skipped: the town came over on the press');
    else {
      o.errand.kind = 'tally'; m.x = o.x; m.y = o.y;
      g.resolveCommissionNode(o);
      const wrong = String((g.pendingTownErrand.answer % 3) + 1);
      pressKey(wrong);
      if (!g.pendingTownErrand || site.errand.state === 'done') fail('3 wrong', 'a wrong tally did not give a fresh one');
      else { pressKey(String(g.pendingTownErrand.answer)); if (site.errand.state !== 'done') fail('3 right', 'the fresh tally answered right did not count'); else ok('3 a wrong tally costs a step and gives a fresh one; answered right, it counts'); }
    }
  }

  // ---- 4. paid work with nobody of its trade can be given up --------------------------------
  {
    const o = { kind: 'commission', x: m.x, y: m.y, school: 'no-such-trade', title: 'odd work', obstacle: 'It stands there.', id: 'odd', used: false, worth: { coin: 3, standing: 1 } };
    m.objects.push(o);
    g.resolveCommissionNode(o);
    pressKey('y');
    if (!o.used) fail('4 give up', 'paid work nobody could do could not be given up');
    else ok('4 paid work nobody in the riding can do is given up with y');
  }
}

console.log(problems.length ? `\nERRAND HARNESS: ${problems.length} FAIL` : '\nERRAND HARNESS: all ok');
process.exit(problems.length ? 1 : 0);
