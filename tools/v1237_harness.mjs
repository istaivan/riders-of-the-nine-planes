// tools/v1237_harness.mjs - Riders 12.37 (Claude Opus 5.5, 2026-11-17): the siege engines' judgment, on the REAL makeSiege / SIEGE.tick.
//  1. V1237_ENGINE_SENSE: Douglas's scene - a ram bound for the gate while the courses either side of the gate are already breached: its company
//     drops the ram and goes in by a gap (knob off: it rams on, as he watched); a ladder party with a breach beside its course drops its ladders
//  2. V1237_RAM_ANY_WALL: the gate takes the first ram; a second ram is given a course and beats a breach through it (knob off: both at the gate)
//  3. V1237_ENGINE_PICKUP: a ram whose bearers are destroyed on the way, the piece whole, is taken up by another company and reaches the gate;
//     the same with a breach already open beside the gate: it is left lying (the need obsolete) - knob off: abandoned where it stands
// Run: node --import ./tools/register_hooks.mjs tools/v1237_harness.mjs
import { installDom } from './domstub.mjs';
installDom();
const SIEGE = await import('../live/src/siege.js');
const BF = await import('../live/src/battlefield.js');
const { FORTIFICATIONS, siegeTraits } = await import('../live/src/fortcraft.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1237 harness');
const K = (id) => siegeTraits(FORTIFICATIONS.find((f) => f.id === id));
const FLAT = { source: 'test', label: 'test', at: () => ({ h: 0.4, water: false, wood: false, road: false }) };
const foot = (n, men = 220) => Array.from({ length: n }, () => ({ men, name: 'foot', job: 'foot' }));
const alive = (u) => u && u.men > 0 && !u.broken && !u.withdrawn;
function siegeOf(engines, nAtk = 6) {
  const bf = BF.makeField({ kind: 'host', scale: 'company', left: foot(nAtk), right: foot(3, 160) }, 9001, FLAT);
  bf.autoAdvance = true; bf.g.attrition = true;
  const S = SIEGE.makeSiege(bf, { level: 3, defender: 'right', engines, kind: K('castrum'), limit: 600 });
  return { bf, S };
}
const step = (bf) => { SIEGE.before(bf); BF.advanceTactical(bf, 0.05); SIEGE.tick(bf, 0.05); };
const lines = (S) => (S.lines || []).concat(S._said ? Object.keys(S._said) : []);

// ---- 1 ----
function scene1(sense) {
  SIEGE.setEngineSense(sense);
  try {
    const { bf, S } = siegeOf({ ram: 1, ladders: 0, onager: 0 });
    const ram = S.engines.find((e) => e.id === 'ram'), crew = ram.unit;
    const gi = S.segs.findIndex((g) => g.gate);
    for (const i of [gi - 1, gi + 1]) { const g = S.segs[i]; if (g) { g.hp = 0; g.breached = true; } }   // the gaps either side of the gate
    const back = ((S.enclosure && S.enclosure.backZ) || 30) - 3;   // the garrison at the rear of the court: the gaps unguarded (as Douglas watched them)
    for (const d of bf.right) { d.az = S.s * back; d.vz = d.az; }
    const gate0 = S.gate.hp; let t = 0, droppedAt = null, inAt = null;
    for (; t < 30 && !bf.resolved && !S.result; t += 0.05) {
      step(bf);
      if (ram.done && ram.abandoned && droppedAt == null) droppedAt = t;
      if (crew._sideIn && inAt == null) inAt = t;
    }
    return { gateTaken: Math.round(gate0 - Math.max(0, S.gate.hp)), droppedAt, inAt, abandoned: !!ram.abandoned, mootBy: ram.mootBy || null, t: Math.round(t) };
  } finally { SIEGE.setEngineSense(true); }
}
{
  const on = scene1(true), off = scene1(false);
  if (on.abandoned && on.droppedAt != null && on.gateTaken === 0 && on.inAt != null && !off.abandoned && off.gateTaken > 0)
    ok(`1 the ram bound for the gate with the wall breached either side (the gaps unguarded, 30 s): its company drops it at ${on.droppedAt.toFixed(1)} s (way ${on.mootBy}), the gate takes 0 strokes, and the company is inside at ${on.inAt.toFixed(1)} s; knob off (12.36): it rams on, the gate takes ${off.gateTaken}`);
  else fail('1 sense', JSON.stringify({ on, off }));
}
{
  SIEGE.setEngineSense(true);
  const { bf, S } = siegeOf({ ram: 0, ladders: 1, onager: 0 });
  const lad = S.engines.find((e) => e.id === 'ladders');
  const g = S.segs[lad.seg]; const nb = S.segs[lad.seg + 1] && !S.segs[lad.seg + 1].gate ? S.segs[lad.seg + 1] : S.segs[lad.seg - 1];
  nb.hp = 0; nb.breached = true;
  for (let t = 0; t < 20; t += 0.05) step(bf);
  if (lad.abandoned && !g.laddered) ok(`1b a ladder party with a breach one course off drops its ladders (way ${lad.mootBy}) instead of climbing`);
  else fail('1b ladders', JSON.stringify({ abandoned: lad.abandoned, laddered: g.laddered, work: lad.work }));
}

// ---- 2 ----
function scene2(anyWall) {
  SIEGE.setRamAnyWall(anyWall);
  try {
    const { bf, S } = siegeOf({ ram: 2, ladders: 0, onager: 0 }, 6);
    const rams = S.engines.filter((e) => e.id === 'ram');
    const atGate = rams.map((e) => SIEGE.ramAtGate(S, e));
    const wallRam = rams.find((e) => !SIEGE.ramAtGate(S, e));
    const g = wallRam ? S.segs[wallRam.seg] : null, hp0 = g ? g.hp : null;
    let t = 0, breachAt = null;
    for (; t < 240 && !bf.resolved && !S.result; t += 0.05) { step(bf); if (g && g.breached && breachAt == null) breachAt = t; }
    return { atGate, seg: wallRam ? wallRam.seg : null, hp0, hp: g ? Math.round(g.hp) : null, breachAt, by: wallRam ? wallRam.done : null, t: Math.round(t) };
  } finally { SIEGE.setRamAnyWall(true); }
}
{
  const on = scene2(true), off = scene2(false);
  if (on.atGate[0] === true && on.atGate[1] === false && on.seg != null && (on.breachAt != null || on.hp < on.hp0) && off.atGate.every(Boolean))
    ok(`2 two rams: the first at the gate, the second given course ${on.seg} - ${on.breachAt != null ? `it beats a breach through it at ${on.breachAt.toFixed(1)} s` : `the course down to ${on.hp} of ${on.hp0}`}; knob off (12.36): both at the gate`);
  else fail('2 ram any wall', JSON.stringify({ on, off }));
}

// ---- 3 ----
function scene3(pickup, gapNearGate) {
  SIEGE.setEnginePickup(pickup);
  try {
    const { bf, S } = siegeOf({ ram: 1, ladders: 0, onager: 0 }, 6);
    const ram = S.engines.find((e) => e.id === 'ram'), first = ram.unit;
    let t = 0, killedAt = null, pickAt = null, workAt = null;
    const gate0 = S.gate.hp;
    for (; t < 150 && !bf.resolved && !S.result; t += 0.05) {
      step(bf);
      if (killedAt == null && t > 3) {   // the bearers destroyed on the way, the piece whole
        first.men = 0; killedAt = t;
        if (gapNearGate) { const gi = S.segs.findIndex((g) => g.gate); const g = S.segs[gi + 1]; g.hp = 0; g.breached = true; }   // and a gap opens beside the gate at that moment: the need is gone
      }
      if (killedAt != null && pickAt == null && ram.unit && ram.unit !== first) pickAt = t;
      if (pickAt != null && workAt == null && S.gate.hp < gate0) workAt = t;
    }
    SIEGE.setEngineSense(true);
    return { orphaned: killedAt != null, dead: ram.dead, done: ram.done, abandoned: !!ram.abandoned, picked: ram.pickedUp | 0, pickAt, workAt, gateTaken: Math.round(gate0 - Math.max(0, S.gate.hp)), t: Math.round(t) };
  } finally { SIEGE.setEnginePickup(true); SIEGE.setEngineSense(true); }
}
{
  const wanted = scene3(true, false), obsolete = scene3(true, true), off = scene3(false, false);
  if (wanted.picked >= 1 && wanted.pickAt != null && wanted.workAt != null
      && obsolete.picked === 0 && (obsolete.dead || obsolete.abandoned) && obsolete.gateTaken === 0
      && off.dead && off.picked === 0)
    ok(`3 the ram's bearers destroyed on the way, the piece whole: another company takes it up at ${(wanted.pickAt).toFixed(1)} s and it is at the gate at ${wanted.workAt.toFixed(1)} s (the gate takes ${wanted.gateTaken}${wanted.dead ? '; the ram later burns under the oil at the gate' : ''}); when a gap opens beside the gate as the bearers fall, nobody takes it up (the need obsolete); knob off (12.36): abandoned where it stands`);
  else fail('3 pickup', JSON.stringify({ wanted, obsolete, off }));
}

{   // 4. the self-check and the old siege gates' frame: a ram alone still goes for the gate
  const { S } = siegeOf({ ram: 1, ladders: 2, onager: 0 });
  const p = SIEGE.selfCheck ? SIEGE.selfCheck() : [];
  if (!p.length && SIEGE.ramAtGate(S, S.engines.find((e) => e.id === 'ram'))) ok('4 siege self-check clean; a lone ram still goes for the gate');
  else fail('4 self', JSON.stringify(p).slice(0, 300));
}

{   // 5. V1237_MOAT_SENSE - a moat where the terrain beside the fort makes sense of one
  const W = await import('../live/src/fortwater.js');
  const G = (fn, wet) => ({ source: 'test', label: 'test', at: (x, z) => ({ h: fn(x, z), water: !!(wet && wet(x, z)), wood: false, road: false }) });
  const RIVER = () => G((x, z) => (z < -6 ? 0.12 : 0.4), (x, z) => z < -6), DRY = () => G(() => 0.4);
  const mk = (side, i, x, z, men) => ({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.6 }, fig: { name: 'men', men }, order: 'hold', frontW: 4 });
  const toy = (ground) => { const left = [mk('left', 0, -6, -30, 400)], right = [mk('right', 1, 0, 30, 100)]; return { seed: 7, g: { extentX: 24, lineZ: 15, relief: 1.7, contact: 2.4 }, left, right, units: left.concat(right), corpses: [], tacticalTime: 0, siegeOpts: {}, ground }; };
  const around = (here, n) => ({ tiles: [n, n, n, n, here, n, n, n, n], from: 'test' });
  const sg = (ground, id, ar) => { const bf = toy(ground); const S = SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 1, ladders: 1 }, kind: K(id), limit: 9999, around: ar }); return S; };
  const wetBy = sg(RIVER(), 'wasserburg', around('plains', 'water'));
  const dryPlain = sg(DRY(), 'wasserburg', around('plains', 'plains'));
  const ringPlain = sg(DRY(), 'ringfort', around('plains', 'plains'));
  const ringRock = sg(DRY(), 'ringfort', around('mountain', 'hills'));
  const none = sg(RIVER(), 'wasserburg', null);   // no terrain handed in: 12.36 exactly
  W.setMoatSense(false); let old; try { old = sg(DRY(), 'wasserburg', around('plains', 'plains')); } finally { W.setMoatSense(true); }
  const r = { wetBy: wetBy.moat && wetBy.moat.wet, dryPlain: dryPlain.moat ? dryPlain.moat.dug !== false : false, dryLine: (dryPlain.lines || []).find((l) => /NO MOAT/.test(l)), ringPlain: ringPlain.moat && ringPlain.moat.dug && !ringPlain.moat.wet, ringRock: ringRock.moat ? ringRock.moat.dug !== false : false, rockLine: (ringRock.lines || []).find((l) => /NO DITCH/.test(l)), none: none.moat && none.moat.wet, old: old.moat && old.moat.dug };
  if (r.wetBy && !r.dryPlain && r.dryLine && r.ringPlain && !r.ringRock && r.rockLine && r.none && r.old)
    ok(`5 moats by the terrain beside the fort: a water castle with water beside it is moated (wet); with none beside it, no moat ("${r.dryLine.slice(0, 60)}..."); a ringfort's dry ditch on plains, none on mountain rock; no terrain handed in, 12.36's moat; knob off, 12.36`);
  else fail('5 moat sense', JSON.stringify(r).slice(0, 500));
  const src = (await import('node:fs')).readFileSync('live/src/game.js', 'utf8');
  if (src.includes('aroundHere = this.siegeTerrainAround(o.at)') && src.includes('around: aroundHere')) ok('5b every siege the game opens hands its March 3x3 to the moat (computed once as aroundHere, V1238_H1237)');
  else fail('5b wired', 'openSiege does not hand the terrain in');
}

{   // 6. V1237_LEVY_PEOPLE - the plane's own people turn out, a few friendly beasts among them, drawn as themselves
  const LF = await import('../live/src/levyfolk.js');
  const LP = await import('../live/src/levypeople.js');
  const BATTLE = await import('../live/src/battle.js');
  const MASS = await import('../live/src/mass.js');
  const fs6 = await import('node:fs');
  const tally = (arcana, plane) => { const t = {}; for (let i = 0; i < 400; i++) { const r = LF.peopleOf(`g${i}`, arcana, plane, false); t[r] = (t[r] | 0) + 1; } return t; };
  const fire = tally('ember', 'fire'), frost = tally('rime', 'frost'), mat = tally('verdure', 'material'), nodes = tally('aether', 'nodes');
  LF.setPlanePeople(false); let old; try { old = LF.peopleOf('g7', 'ember', 'fire', false) === LF.raceOf('g7'); } finally { LF.setPlanePeople(true); }
  const pct = (t, k) => Math.round(100 * (t[k] | 0) / 400);
  const r6 = { ashOnFire: pct(fire, 'ashling'), rimeOnFrost: pct(frost, 'rimeling'), menOnMaterial: pct(mat, 'human'), brassStoneOnNodes: pct(nodes, 'brasskin') + pct(nodes, 'stonewrought'), menOnFire: pct(fire, 'human'), old };
  if (r6.ashOnFire >= 55 && r6.rimeOnFrost >= 55 && r6.menOnMaterial >= 65 && r6.brassStoneOnNodes >= 55 && r6.menOnFire < 40 && old)
    ok(`6 the plane's own people turn out (400 countrysides each): the Ember Wastes ${r6.ashOnFire}% ashling (${r6.menOnFire}% men), the Rime Expanse ${r6.rimeOnFrost}% rimeling, the Nodes ${r6.brassStoneOnNodes}% brasskin or stonewrought, the Material plane ${r6.menOnMaterial}% men; knob off, 12.36's hash`);
  else fail('6 people', JSON.stringify(r6));

  // the levy book answers with the same people, and armyOf dresses the levy with it (one rule for every house)
  const book = LF.emptyBook();
  const ans = LF.answer(book, { regionId: 'g11', lordId: 'z', day: 1, seasonIndex: 1, seasonOfYear: 1, arcana: 'rime', plane: 'frost', name: 'a frost country' });
  const house = { power: 200, holdings: new Set(['g11']), captains: [1, 2] };
  let beastKey = null; for (let i = 0; i < 400 && !beastKey; i++) { const b = LP.beastsOf(`g${i}`, 'rime'); if (b && b.id === 'ogres') beastKey = `g${i}`; }
  let goblinKey = null; for (let i = 0; i < 400 && !goblinKey; i++) { const b = LP.beastsOf(`g${i}`, 'verdure'); if (b && b.id === 'goblins') goblinKey = `g${i}`; }
  const lev = (o) => BATTLE.armyOf(house, o).find((w) => w && !w.company && w.levyGear && (w.kind | 0) === BATTLE.WING.levy);
  const bare = lev({});
  const dressed = lev({ levyPeople: ans.race, levyPeopleName: ans.peopleName, levyKey: 'g11', levyArcana: null });
  const ogre = lev({ levyPeople: 'rimeling', levyPeopleName: 'rimeling herders', levyKey: beastKey, levyArcana: 'rime' });
  const gob = lev({ levyPeople: 'thornborn', levyPeopleName: 'thornborn planters', levyKey: goblinKey, levyArcana: 'verdure' });
  LP.setLevyBeasts(false); let off; try { off = lev({ levyPeople: 'rimeling', levyKey: beastKey, levyArcana: 'rime' }); } finally { LP.setLevyBeasts(true); }
  let chance = 0, sky = 0; for (let i = 0; i < 1000; i++) { if (LP.beastsOf(`c${i}`, 'umbra')) chance++; if (LP.beastsOf(`c${i}`, 'aether')) sky++; }
  const r6b = { race: ans.race, people: dressed && dressed.levyGear.people, line: dressed && dressed.levyGear.line, ogres: ogre && ogre.levyGear.beasts, gobs: gob && gob.levyGear.beasts,
    strength: [bare && bare.strength, ogre && ogre.strength], men: [bare && bare.men, ogre && ogre.men], off: !!(off && !off.levyGear.beasts && off.strength === bare.strength), chance, sky };
  const okb = bare && dressed && ogre && gob && off && r6b.people === ans.race && String(r6b.line).includes(ans.peopleName) && r6b.ogres && r6b.gobs
    && r6b.ogres.n < r6b.gobs.n && ogre.men === bare.men + r6b.ogres.n && ogre.strength === bare.strength + Math.round(bare.strength * LP.BEAST_SHARE)
    && r6b.ogres.n === Math.max(1, Math.round(bare.men * LP.BEAST_SHARE / LP.bulkOf('ogres'))) && chance > 250 && chance < 450 && sky === 0 && r6b.off;
  if (okb) ok(`6b the levy book's people dress the levy (${ans.race}: "${String(r6b.line).slice(0, 70)}"); a frost countryside keeping ogres brings ${r6b.ogres.n} of them among ${bare.men} (3% of the weight: strength ${bare.strength} -> ${ogre.strength}), a verdure one ${r6b.gobs.n} goblins; ${chance / 10}% of umbra countrysides keep beasts, no aether one (a sky-reaver is no neighbour); knob off, none`);
  else fail('6b dress', JSON.stringify(r6b).slice(0, 600));

  // drawn as themselves: the mass card's heads take the people's skin; the glyph head the skin; the beasts' mark their own form at their height
  const u = { side: 'left', i: 2, men0: 9000, men: 9000, marks0: 10, marks: 10, fig: { kind: 4, job: 'levy', levyGear: dressed.levyGear } };
  const uo = { side: 'left', i: 3, men0: 9000, men: 9000, marks0: 10, marks: 10, fig: { kind: 4, job: 'levy', levyGear: ogre.levyGear } };
  const fills = [];
  const make = document.createElement.bind(document);
  document.createElement = (t) => { const c = make(t); if (t === 'canvas') { const cx = c.getContext('2d'); cx.fillRect = () => { fills.push(String(cx.fillStyle)); }; } return c; };
  let painted, beastPainted;
  try {
    MASS.setAtlas({ width: 1280, height: 84, complete: true });
    const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
    painted = MASS.paintMark(ctx, u, 0, 100, 200, 40, {}, { col: 0, facing: 0 }, '#2a4d8f', 0, null, { blitMan: () => true });
    beastPainted = MASS.paintMark(ctx, uo, LP.beastMarkOf(uo), 100, 200, 40, {}, { col: 0, facing: 0 }, '#2a4d8f', 0, null, { blitMan: () => true });
  } finally { document.createElement = make; }
  const look = LP.lookOf(dressed.levyGear.people);
  const lift = (hex) => { const v = parseInt(hex.slice(1), 16); return '#' + [16, 8, 0].map((sh) => Math.round(((v >> sh) & 255) + (255 - ((v >> sh) & 255)) * 0.2).toString(16).padStart(2, '0')).join(''); };
  const skinFills = look ? fills.filter((f) => look.skins.map(lift).includes(f)).length : 0;
  const gm = LP.glyphMark({ head: 'n', body: '#6e5a44', weapon: 'Y' }, u, 3), gb = LP.glyphMark({ head: 'n', body: '#6e5a44', weapon: 'Y' }, uo, LP.beastMarkOf(uo));
  const r6c = { painted, beastPainted, skinFills, headInk: gm.headInk, beastHead: gb.head, beastScale: LP.markScale(uo, LP.beastMarkOf(uo), MASS.FIG_REL), plainScale: LP.markScale(u, 3), form: !!LP.beastForm(uo, LP.beastMarkOf(uo)), people: look && look.id };
  const src = (f) => fs6.readFileSync(`live/src/${f}`, 'utf8');
  const wired = src('game.js').includes('LEVYPEOPLE.beastForm(u, m.k)') && src('game.js').includes('LEVYPEOPLE.paintSpriteHead(') && src('battlefield.js').includes('LEVYPEOPLE.glyphMark(') && src('greatgame.js').includes('levyPeople: out.race');
  if (painted && beastPainted === false && skinFills > 0 && look && look.skins.includes(gm.headInk) && gb.head === 'O' && Math.abs(r6c.beastScale - 1.45 * MASS.FIG_REL) < 1e-9 && r6c.plainScale === 1 && r6c.form && wired)
    ok(`6c drawn as themselves: a ${look.id} mass card tints ${skinFills} heads in the people's own skins; the glyph head takes the skin (${gm.headInk}); the ogres' mark is left to the sprite path as their own form ('${gb.head}', ${r6c.beastScale.toFixed(2)} of a man in a crowd); the game, the field and the board wired`);
  else fail('6c drawn', JSON.stringify(Object.assign(r6c, { wired })).slice(0, 500));
}

console.log(bad ? `v1237 FAILED ${bad} / OK ${okN}` : `v1237 OK ${okN}`);
process.exit(bad ? 1 : 0);
