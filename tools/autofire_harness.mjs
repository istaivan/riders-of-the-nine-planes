// ============================================================================
// AUTOFIRE HARNESS — v10.90: the AUTO control fires a ready offence device at a
// sensible target through the keypress's own door; device bolts fly by their
// kind (a rod's lance, each arcana's trail) from whoever fired them; touch
// effects send a mote; and casting wings work magic on the great field.
//
//   node --import ./tools/register_hooks.mjs tools/autofire_harness.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const AUTO = await import('../live/src/autofire.js');
const BF = await import('../live/src/battlefield.js');
const CUT = await import('../live/src/cutaway.js');
const BATTLE = await import('../live/src/battle.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.render = () => {}; g.loop = () => {};
g.runSeed = 10901;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();
k = 0;
while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
g.cutscene = null; g.state = 'play';

console.log('autofire harness');
{
  const s = AUTO.selfCheck();
  if (s.length) fail('0 self-check', s.join('; ')); else ok('0 autofire.js self-check');
}

/** An open stretch of floor east of the rider, and one foe on it. */
function stage(dist, hp) {
  const p = g.player;
  for (let i = 1; i <= dist + 1; i++) if (g.world && g.world.tiles && g.world.tiles[p.y]) g.world.tiles[p.y][p.x + i] = 0;
  const foe = { type: 'brigand', name: 'a brigand', x: p.x + dist, y: p.y, hp, hpMax: hp, atk: 5, glyph: 'b', color: '#d98f5a' };
  g.enemies = [foe];
  return foe;
}

// ---- 1. off: nothing fires --------------------------------------------------------------
const wand = { name: 'test wand of sparks', device: 'wand', glyph: '/', charges: 4, maxCharges: 4, effect: { kind: 'bolt', arcana: 'ember', dmg: [9, 9], range: 7 } };
g.kit.pack.push(wand);
let foe = stage(4, 30);
g.setAutofire(false, 100);
g.endPlayerTurn();
if (wand.charges !== 4) fail('1 off', 'AUTO off and the wand fired anyway');
else ok('1 AUTO off: nothing fires');

// ---- 2. on: the wand fires down the line at the foe, through fireDevice, and flies -------------
g.setAutofire(true, 100);
g.effects = [];
const hp0 = foe.hp;
g._autoFiredAt = null;
g.endPlayerTurn();
const flight = (g.effects || []).find((e) => e.kind === 'flight' && e.style === 'beam');
if (wand.charges !== 3) fail('2 fire', `the wand did not fire (charges ${wand.charges})`);
else if (!(foe.hp < hp0)) fail('2 hit', 'the bolt did not reach the foe');
else if (!flight || flight.variant !== 'ember' || flight.from[0] !== g.player.x) fail('2 flight', `the bolt did not fly from the rider as ember (${JSON.stringify(flight && { v: flight.variant, from: flight.from })})`);
else ok(`2 AUTO on: the wand fired east at the brigand (${hp0} -> ${foe.hp} HP), a beam from the rider in ember`);

// ---- 3. cadence and reserve: cautious waits and keeps charges back ------------------------------------
g.setAutofire(true, 10);
wand.charges = 2;
foe.hp = 30;
g._autoFiredAt = g.turns | 0;
g.endPlayerTurn();
const waited = wand.charges === 2;
g._autoFiredAt = -99;
g.endPlayerTurn();
if (!waited) fail('3 cadence', 'a cautious AUTO fired on the very next turn');
else if (wand.charges !== 2) fail('3 reserve', `a cautious AUTO spent a reserved charge (${wand.charges} left)`);
else ok('3 cautious AUTO waits its turns and keeps its last two charges');

// ---- 4. a rod's bolt is a heavier lance; a touch effect sends a mote ------------------------------------
g.setAutofire(false, 50);
const rod = { name: 'test rod', device: 'rod', glyph: '-', cold: 0, cool: 5, effect: { kind: 'bolt', arcana: 'rime', dmg: [8, 8], range: 7 } };
g.effects = [];
foe = stage(3, 40);
g.fireDevice(rod, 1, 0);
const lance = (g.effects || []).find((e) => e.kind === 'flight' && e.style === 'beam');
const shover = { name: 'test wand of shoving', device: 'wand', charges: 3, effect: { kind: 'teleother', arcana: 'umbra' } };
g.effects = [];
g.fireDevice(shover, 0, 0);
const mote = (g.effects || []).find((e) => e.kind === 'flight' && e.style === 'arc');
if (!lance || !lance.heavy || lance.variant !== 'rime') fail('4 rod', `the rod's bolt is not a heavy rime lance (${JSON.stringify(lance && { h: lance.heavy, v: lance.variant })})`);
else if (!mote) fail('4 mote', 'the shove sent nothing to its target');
else ok('4 a rod fires a heavy rime lance; a shove sends an umbra mote to the one it moves');

// ---- 5. a retainer's device flies from the retainer -----------------------------------------------------
{
  const c = (g.party || []).find((x) => x && x.alive) || null;
  if (!c) ok('5 skipped: no retainer');
  else {
    c.x = g.player.x; c.y = g.player.y + 1;
    for (let i = 1; i <= 5; i++) if (g.world.tiles[c.y]) g.world.tiles[c.y][c.x + i] = 0;
    g.enemies = [{ type: 'brigand', name: 'a brigand', x: c.x + 3, y: c.y, hp: 30, hpMax: 30 }];
    g.effects = [];
    const cw = { name: 'retainer wand', device: 'wand', charges: 3, effect: { kind: 'bolt', arcana: 'aether', dmg: [5, 5], range: 6 } };
    g.companionFireDevice(c, cw, 1, 0);
    const f = (g.effects || []).find((e) => e.kind === 'flight' && e.style === 'beam');
    if (!f || f.from[0] !== c.x || f.from[1] !== c.y || f.variant !== 'aether') fail('5 retainer', `the retainer's bolt did not fly from him (${JSON.stringify(f && f.from)})`);
    else ok(`5 ${c.name}'s wand flies from where he stands, in aether`);
  }
}

// ---- 6. the great field: casting wings work magic, and men fall where it lands ---------------------------
{
  const wing = (kind, strength, extra = {}) => Object.assign({ kind, form: 0, strength, men: strength * 1000, name: BATTLE.WINGS[kind].name }, extra);
  const A = [wing(BATTLE.WING.foot, 8), wing(BATTLE.WING.retinue, 2), wing(BATTLE.WING.foot, 4, { brainy: true, job: 'battle magi', name: 'the magi', arcana: 'ember' })];
  const B = [wing(BATTLE.WING.foot, 8), wing(BATTLE.WING.levy, 4)];
  const sc = CUT.hostScene(A, B, 'the left', 'the right', {});
  const bf = BF.makeField(sc, 101, null);
  bf.arcana = 'rime';
  bf.autoAdvance = true;
  const casters = bf.units.filter((u) => BF.isCaster(u));
  const men0 = bf.right.reduce((n, u) => n + u.men, 0);
  for (let i = 0; i < 900 && !bf.resolved; i++) BF.advanceTactical(bf, 0.05);
  const casts = bf.casts || [];
  const shapes = new Set((bf.spellMarks || []).map((m) => m.shape).concat(casts.map((c) => c.name)));
  if (!casters.length) fail('6 casters', 'no wing on the field casts');
  else if (!casts.length) fail('6 casts', 'no spell was cast in 45 seconds');
  else ok(`6 ${casters.length} casting wings cast ${casts.length} spells (${[...new Set(casts.map((c) => c.name))].join(', ')}); the right went ${men0} -> ${bf.right.reduce((n, u) => n + u.men, 0)} men`);
  try { BF.render(bf, BF.defaultCam(sc), 160, 60); ok('7 the field draws its spells'); } catch (e) { fail('7 draw', e.message); }
  void shapes;
}

console.log(problems.length ? `\nAUTOFIRE HARNESS: ${problems.length} FAIL` : '\nAUTOFIRE HARNESS: all ok');
process.exit(problems.length ? 1 : 0);
