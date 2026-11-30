// v1242_harness.mjs - V1242_ONE_COUNT + V1242_PURSUIT_SAID (Riders 12.42, Claude Opus 5.5). A FIELD LEFT UNFOUGHT IS FOUGHT,
// AND COUNTED AS THE FIELD.
//
// Measured before (_out/claude-v1242/unfought_probe.mjs): Z before Begin booked the battle twin's forecast, not the field it had just
// decided (a field the dialogue called DECISIVE VICTORY was charged as a total rout); ESC before Begin booked the forecast whole (the
// twin counts a routed host as wholly lost: every man, every seed), with no pursuit, spirit or oath; and the forecast's winner
// ('left'/'right') was compared with the scene's sides ('A'/'B'), so the forecast path always ruled the rider badly beaten.
//
//  1. onecount's own selfCheck, and the knob restores 12.41
//  2. Z before Begin, a field the commanders WIN: the house is charged the field's own count (what the dialogue prints), never
//     "badly beaten from the rout"; the pursuit is ridden on the beaten foe and said once
//  3. ESC before Begin: the captains fight it out (the field is decided), the rider is told so, the books are the field's count and
//     its pursuit, not the forecast's whole host
//  4. ESC before Begin on a siege the rider attacks: fought out by the siege's own clock; the siege has a result and the books follow it
//  5. the knob off (setOneCount(false)) is 12.41: ESC before Begin leaves the field undecided and books the forecast
//  6. the forecast path (no live field) reads its winner in the scene's sides: a forecast WIN is "bloodied", a forecast loss "badly beaten"
//  7. the BATTLE page and the drawn-up line say what leaving before A does
//
// Run: node --import ./tools/register_hooks.mjs tools/v1242_harness.mjs
import { installDom, pressKey } from './domstub.mjs';
installDom();
const OC = await import('../live/src/onecount.js');
const { STORY } = await import('../live/src/screens.js');
const BF = await import('../live/src/battlefield.js');
const SIEGE = await import('../live/src/siege.js');
const HOSTS = await import('../live/src/hosts.js');
const SITES = await import('../live/src/sites.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { regionsOf } = await import('../live/src/reach.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1242 harness');

function boot(seed) {
  const dom = globalThis.__riderDom; dom.resetListeners();
  const g = new Game(dom.canvas); g.loop = () => {}; g.runSeed = seed >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let k = 0; while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0; while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null; g.debugElevate(); g.cutscene = null; g.heraldOffice = null;
  const proto = (g.muster && g.muster[0]) || { name: 'a spearman', hp: 10, hpMax: 10 };
  while ((g.muster || []).length < 30) (g.muster = g.muster || []).push({ ...proto, id: `pm${g.muster.length}`, hp: 10, hpMax: 10 });
  if (g.ascent && (g.ascent.power | 0) < 30) g.ascent.power = 30;
  if (g.greatGame && g.greatGame.syncPlayer) g.greatGame.syncPlayer(g.ascent);
  for (const rg of regionsOf(g.reach, 'reach')) { g.regionId = rg.id; g.march = null; g.enterMarch(true); if (g.march) break; }
  g.state = 'march';
  if (g.player) g.player.hp = g.player.hpMax;
  const said = []; const push0 = g.pushLog.bind(g); g.pushLog = (m, ...rest) => { said.push(String(m)); return push0(m, ...rest); };
  g._said = said;
  return g;
}
const foeOf = (g) => (g.greatGame.lords || []).find((l) => l && !l.isPlayer && !l.ruined);
function hostField(g, men) {
  const foe = foeOf(g);
  g.openHostField({ id: 'h' + men, kind: 'house', owner: foe.id, ownerName: foe.name, men, tier: HOSTS.tierOf(men).id }, foe);
  return { c3: g.cut3d, bf: g.cut3d.bf, plan: g.cut && g.cut.scene && g.cut.scene.plan };
}
const sufferN = (said) => { const l = said.find((s) => /^Your forces suffer \d+ field casualties/.test(s)); return l ? +/suffer (\d+)/.exec(l)[1] : null; };
const pursuitLines = (said) => said.filter((s) => /^THE PURSUIT:/.test(s));

// ---- 1 ----
{
  const p = OC.selfCheck();
  if (!p.length && OC.oneCountOn()) ok('1 onecount.selfCheck clean (the sides, the verdict, the count, the knob back to 12.41)');
  else fail('1 selfCheck', JSON.stringify(p));
}

// ---- 2 ----
{
  let found = null;
  for (const [seed, men] of [[4242, 6000], [4242, 3000], [9001, 4000], [7, 5000]]) {
    const g = boot(seed);
    const f = hostField(g, men);
    g.autoresolveField(f.c3);
    if (f.bf.resolved !== 'victory') continue;
    const shown = Math.round((f.bf.outcome && f.bf.outcome.lossA) || 0);
    const p0 = g.ascent.power | 0;
    g.combatLeave();
    const count = BF.fieldCount(f.bf);
    found = { seed, men, shown, booked: sufferN(g._said), countA: count.lossA, forecast: f.plan && f.plan.lossA, p0, p1: g.ascent.power | 0,
      beaten: g._said.some((s) => /badly beaten/.test(s)), pursuit: f.bf.pursuit, said: pursuitLines(g._said) };
    break;
  }
  if (!found) fail('2 victory', 'no candidate field was won by the commanders');
  else if (found.booked === found.shown && found.booked === found.countA && !found.beaten && found.pursuit && found.pursuit.side === 'right'
      && found.pursuit.cut > 0 && found.said.length === 1 && found.p1 > found.p0 - 21)
    ok(`2 Z before Begin, a won field (seed ${found.seed} v ${found.men}): booked ${found.booked} = the dialogue's ${found.shown} (the forecast said ${found.forecast}); no rout; power ${found.p0} -> ${found.p1}; the foe ridden down ${found.pursuit.cut}, said once`);
  else fail('2 victory', JSON.stringify(found));
}

// ---- 3 ----
{
  const g = boot(9001);
  const f = hostField(g, 12000);
  const men0 = f.bf.left.reduce((s, u) => s + (u.men | 0), 0);
  g.combatLeave();
  const count = BF.fieldCount(f.bf);
  const booked = sufferN(g._said);
  const told = g._said.some((s) => /^You leave the field before it is joined\. Your captains fight it out without you/.test(s));
  const pl = pursuitLines(g._said);
  if (f.bf.resolved && told && booked === count.lossA && f.bf.pursuit && f.bf.pursuit.cut > 0 && pl.length === 1 && booked < men0)
    ok(`3 ESC before Begin: fought out (${f.bf.resolved}), the rider told; booked ${booked} of ${men0} = the field's count with its pursuit (${f.bf.pursuit.cut}), said once; the forecast's ${f.plan && f.plan.lossA} of ${f.plan && f.plan.menA0} not read`);
  else fail('3 esc', JSON.stringify({ resolved: f.bf.resolved, told, booked, countA: count.lossA, men0, pursuit: f.bf.pursuit, pl: pl.length }));
}

// ---- 4 ----
{
  const g = boot(11703);
  const lord = foeOf(g);
  const opened = g.openSiege({ attackerIsYou: true, lord, level: 2, at: { x: g.march.x, y: g.march.y }, name: 'the probe fort', site: SITES.SITE_BY_ID.level });
  const bf = g.cut3d && g.cut3d.bf;
  if (!opened || !bf || !bf.siege) fail('4 siege', `the siege did not open (${opened})`);
  else {
    const t0 = Date.now();
    g.combatLeave();
    const res = SIEGE.result(bf);
    const count = BF.fieldCount(bf);
    const booked = sufferN(g._said);
    if (bf.resolved && res && booked === count.lossA)
      ok(`4 ESC before Begin on a siege you attack: fought out by its own clock (${bf.resolved}, the fort ${res}, ${((Date.now() - t0) / 1000).toFixed(1)} s); booked ${booked} = the field's count`);
    else fail('4 siege', JSON.stringify({ resolved: bf.resolved, res, booked, countA: count.lossA }));
  }
}

// ---- 5 ----
{
  OC.setOneCount(false);
  try {
    const g = boot(9001);
    const f = hostField(g, 12000);
    g.combatLeave();
    const booked = sufferN(g._said);
    const forecast = f.plan ? Math.min(f.plan.lossA | 0, Math.max(1, f.plan.menA0 | 0)) : -1;
    if (!f.bf.resolved && booked === forecast && !g._said.some((s) => /^You leave the field before it is joined/.test(s)))
      ok(`5 knob off = 12.41: ESC before Begin leaves the field undecided and books the forecast (${booked} of ${f.plan.menA0})`);
    else fail('5 knob', JSON.stringify({ resolved: f.bf.resolved, booked, forecast }));
  } finally { OC.setOneCount(true); }
}

// ---- 6 ----
{
  const verdictOf = (winner) => {
    const g = boot(4242);
    const pName = (g.greatGame.playerLord && g.greatGame.playerLord.name) || 'you';
    g.cut3d = null;
    const scene = { kind: 'host', nameA: pName, nameB: 'the forecast foe', plan: { winner, lossA: 100, menA0: 1000, lossB: 900, menB0: 1000 } };
    g.applyBattleCasualties(scene, {});
    return g._said.some((s) => /badly beaten/.test(s)) ? 'beaten' : g._said.some((s) => /left you bloodied/.test(s)) ? 'bloodied' : 'none';
  };
  const win = verdictOf('left'), loss = verdictOf('right');
  OC.setOneCount(false);
  let old;
  try { old = verdictOf('left'); } finally { OC.setOneCount(true); }
  if (win === 'bloodied' && loss === 'beaten' && old === 'beaten')
    ok(`6 the forecast in the scene's sides: a forecast win at 10% loss is "${win}", a forecast loss "${loss}" (12.41 read the win as "${old}")`);
  else fail('6 sides', JSON.stringify({ win, loss, old }));
}

// ---- 7 ----
{
  const body = (STORY.battle && STORY.battle.body) || [];
  const at = body.findIndex((l) => /A FIELD LEFT UNFOUGHT/.test(l));
  const block = at >= 0 ? body.slice(at, body.indexOf('', at)) : [];
  const widest = Math.max(0, ...body.filter((_, i) => i < at || i >= at + block.length).map((l) => String(l).length));
  const g = boot(4242);
  hostField(g, 6000);
  const hint = g._said.some((s) => /before A, your captains fight it out without you/.test(s));
  g.combatLeave();
  if (at >= 0 && /captains fight it out/.test(block.join(' ')) && /pursuit/.test(block.join(' ')) && Math.max(...block.map((l) => l.length)) <= Math.max(72, widest) && hint)
    ok(`7 the BATTLE page says what leaving before A does (${block.length} lines), and the drawn-up line says it on the field`);
  else fail('7 words', JSON.stringify({ at, lines: block.length, hint }));
}

console.log(bad ? `v1242 FAILED ${bad} / OK ${okN}` : `v1242 OK ${okN}`);
process.exit(bad ? 1 : 0);
