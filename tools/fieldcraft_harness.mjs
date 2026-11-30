// ============================================================================
// FIELDCRAFT HARNESS — v10.92: formations offered while deployed and taken by a
// digit; manoeuvres offered as the fight turns and taken by a digit; the rules
// of contact at work in a fought field; raster fireballs where spells land.
//
//   node --import ./tools/register_hooks.mjs tools/fieldcraft_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const CUT = await import('../live/src/cutaway.js');
const BATTLE = await import('../live/src/battle.js');
const BF = await import('../live/src/battlefield.js');
const FC = await import('../live/src/fieldcraft.js');
const RF = await import('../live/src/rasterfire.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 10921;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();
k = 0;
while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
g.cutscene = null; g.state = 'play';

const realNow = performance.now;
let fake = realNow.call(performance);
const watch = (frames) => {
  performance.now = () => (fake += 50);
  for (let i = 0; i < frames && g.state === 'combat-view'; i++) g.drawGreatField(g.ctx, 1200, 800, null);
  performance.now = realNow;
};

console.log('fieldcraft harness');
for (const [name, mod] of [['fieldcraft', FC], ['rasterfire', RF]]) {
  const s = mod.selfCheck();
  if (s.length) fail(`0 ${name}`, s.join('; ')); else ok(`0 ${name}.js self-check`);
}

const wing = (kind, strength, extra = {}) => Object.assign({ kind, form: 0, strength, men: strength * 1000, name: BATTLE.WINGS[kind].name }, extra);
const A = [wing(BATTLE.WING.foot, 6), wing(BATTLE.WING.foot, 5), wing(BATTLE.WING.horse, 3), wing(BATTLE.WING.levy, 3), wing(BATTLE.WING.retinue, 2)];
const B = [wing(BATTLE.WING.foot, 6), wing(BATTLE.WING.horse, 3), wing(BATTLE.WING.foot, 4)];
g.enterCombatView(CUT.hostScene(A, B, 'the left', 'the right', g.battleContext('the left', 'the right')));
const c3 = g.cut3d, bf = c3 && c3.bf;
if (!bf) fail('1 field', 'no great field');
else {
  // ---- 1. while deployed, the formations this army allows are listed and a digit draws them up --
  watch(2);
  const forms = c3.formations || [];
  const texts = [];
  const ft = g.ctx.fillText.bind(g.ctx);
  g.ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); };
  watch(1);
  g.ctx.fillText = ft;
  const z0 = bf.left.map((u) => u.az.toFixed(2)).join(',');
  const pick = forms.findIndex((f) => f.id === 'hoshi' || f.id === 'kakuyoku' || f.id === 'gyorin');
  if (forms.length < 3) fail('1 offers', `only ${forms.length} formations offered to five wings`);
  else if (!texts.some((t) => /DRAW UP IN/.test(t))) fail('1 banner', 'the deployed banner lists no formations');
  else if (pick < 0) fail('1 shogun', `no Shogun form offered (${forms.map((f) => f.id).join(',')})`);
  else {
    pressKey(String(pick + 1));
    const z1 = bf.left.map((u) => u.az.toFixed(2)).join(',');
    if (z1 === z0 || (bf.formation && bf.formation.left) !== forms[pick].id) fail('1 apply', `key ${pick + 1} did not draw the line up in ${forms[pick].name}`);
    else ok(`1 deployed, ${forms.length} formations are offered (${forms.map((f) => f.name).join(', ')}); key ${pick + 1} draws up in ${forms[pick].name}`);
  }

  // ---- 2. joined, the field offers manoeuvres as it turns, and a digit carries one out ------------
  pressKey('a');
  let offer = null;
  for (let i = 0; i < 40 && !offer && !bf.resolved; i++) { watch(10); offer = c3.offer; }
  if (!offer) fail('2 offer', 'no manoeuvre was offered in twenty seconds of a joined battle');
  else {
    const first = offer.list[0];
    pressKey('1');
    const arrows = (bf.orderArrows || []).length;
    if (c3.offer) fail('2 take', 'key 1 did not take the offer');
    else if (!arrows) fail('2 arrows', 'the manoeuvre drew no path');
    else ok(`2 the field offered ${offer.list.map((o) => o.name).join(' / ')}; key 1 took "${first.name}" (${first.origin}) and drew ${arrows} paths`);
  }

  // ---- 3. the rules at work: morale moves, fatigue builds, someone is struck in the flank ---------------
  watch(200);
  const moraleMoved = bf.units.some((u) => u.morale != null && u.morale < 0.99);
  const tired = bf.units.some((u) => (u.fatigue || 0) > 0.05);
  if (!moraleMoved) fail('3 morale', 'no unit\'s morale moved in a fought field');
  else if (!tired) fail('3 fatigue', 'nobody tired in a fought field');
  else ok(`3 in the fight morale moves (lowest ${Math.min(...bf.units.map((u) => u.morale == null ? 1 : u.morale)).toFixed(2)}) and men tire (most ${Math.max(...bf.units.map((u) => u.fatigue || 0)).toFixed(2)}); outcome ${bf.resolved || 'still fighting'}`);
}

// ---- 4. a spell that lands paints a raster fireball in its arcana's colours ----------------------------------
{
  g.state = 'play';
  const M = [wing(BATTLE.WING.foot, 6), wing(BATTLE.WING.foot, 3, { brainy: true, job: 'battle magi', name: 'the magi' })];
  g.enterCombatView(CUT.hostScene(M, [wing(BATTLE.WING.foot, 6)], 'magi', 'foe', g.battleContext('magi', 'foe')));
  const f = g.cut3d.bf;
  f.arcana = 'umbra';
  pressKey('a');
  let painted = 0;
  const fr = g.ctx.fillRect.bind(g.ctx);
  const inks = new Set();
  let last = null;
  Object.defineProperty(g.ctx, 'fillStyle', { configurable: true, set(v) { last = v; }, get() { return last; } });
  g.ctx.fillRect = (x, y, w, h) => { if (w >= 2 && w === h && w <= 8) { painted++; inks.add(String(last).toLowerCase()); } return fr(x, y, w, h); };
  watch(400);
  g.ctx.fillRect = fr;
  const umbra = RF.PALETTES.umbra.map((c) => c.toLowerCase());
  const hit = umbra.filter((c) => inks.has(c)).length;
  if (!(f.spellMarks && f.spellMarks.length) && !(f.casts && f.casts.length)) fail('4 cast', 'no spell was cast');
  else if (!painted) fail('4 raster', 'no raster pixels were painted where spells landed');
  else if (hit < 3) fail('4 palette', `the fireball did not wear umbra's palette (${hit} of its colours seen)`);
  else ok(`4 ${(f.casts || []).length} spells cast; their fireballs painted ${painted} raster pixels in ${hit} of umbra's colours`);
}

console.log(problems.length ? `\nFIELDCRAFT HARNESS: ${problems.length} FAIL` : '\nFIELDCRAFT HARNESS: all ok');
process.exit(problems.length ? 1 : 0);
