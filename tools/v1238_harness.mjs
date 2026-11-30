// v1238 harness - THE SKY CASTLE (V1225_SOON_SKY_CASTLE), THE SKY BRIDGE, THE DEEPER CUT.
// Gates: 1 the siting table; 2 a real siege over its cleft: the ram crosses the span and bites the gate,
// nobody stands in the cleft off the span, knobs restore 12.37; 3 the cleft's ground cut below its lips;
// 4 the game wired (openSiege lays the chasm, picks the kind, flies the opening).
import { installDom } from './domstub.mjs';
installDom();
const CHASM = await import('../live/src/chasm.js');
const BF = await import('../live/src/battlefield.js');
const SIEGE = await import('../live/src/siege.js');
const RIVER = await import('../live/src/river.js');
const FC = await import('../live/src/fortcraft.js');
const fs = await import('node:fs');
let bad = 0;
const ok = (m) => console.log('  ok  ' + m);
const fail = (m, d) => { bad++; console.log(`  FAIL ${m} ${d || ''}`); };
console.log('v1238 harness');

// 1. THE SITING - only a really powerful house's capital, only with a mountain in or beside its square
{
  const plain = Array(9).fill('plains'), peak = [...plain]; peak[1] = 'mountain';
  const base = { capital: true, power: 90, level: 3 };
  const rows = [
    ['capital, mighty, peak beside', CHASM.skyCastleAt(peak, base) === true],
    ['no mountain', CHASM.skyCastleAt(plain, base) === false],
    ['not a capital', CHASM.skyCastleAt(peak, { ...base, capital: false }) === false],
    ['a lesser house', CHASM.skyCastleAt(peak, { ...base, power: CHASM.SKY_POWER - 1 }) === false],
    ['a lesser fort', CHASM.skyCastleAt(peak, { ...base, level: 2 }) === false],
    ['a nest', CHASM.skyCastleAt(peak, { ...base, nest: true }) === false],
    ['an inner circuit', CHASM.skyCastleAt(peak, { ...base, circuit: 1 }) === false],
    ['no terrain handed in', CHASM.skyCastleAt(null, base) === false],
  ];
  CHASM.setSkyCastles(false); const off = CHASM.skyCastleAt(peak, base) === false; CHASM.setSkyCastles(true);
  if (rows.every((r) => r[1]) && off) ok(`1 the sky castle sites only on a mighty capital beside a mountain (${rows.map((r) => r[0]).join('; ')}; knob off, never)`);
  else fail('1 siting', JSON.stringify(rows.map((r) => r[1])) + ' off=' + off);
}

// 2. THE SIEGE OVER ITS CLEFT - the bridge is the only road, and the ram takes it to the gate
{
  const foot = (n, men = 220) => Array.from({ length: n }, () => ({ men, name: 'foot', job: 'foot' }));
  const run = () => {
    const bf = BF.makeField({ kind: 'host', scale: 'company', left: foot(6), right: foot(2, 160) }, 9001, null);
    bf.autoAdvance = true; bf.g.attrition = true;
    const r = RIVER.layRiver(bf, { planeId: 'material', attacker: 'left', chasm: { why: 'sky', span: 'cantilever' } });
    r.skyCastle = true;
    const S = SIEGE.makeSiege(bf, { level: 3, defender: 'right', engines: { ram: 1, onager: 1 }, kind: FC.siegeTraits(FC.byId('cloudmonastery')), limit: 300 });
    S.skyCastle = true;
    let on = 0, off = 0, ramFarZ = -Infinity, t = 0;
    const gate0 = S.gate.hp;
    while (!S.result && !bf.resolved && t < 300) {
      RIVER.before(bf); SIEGE.before(bf); BF.advanceTactical(bf, 0.05); SIEGE.tick(bf, 0.05); RIVER.tick(bf, 0.05);
      for (const u of bf.units) { if (!(u.men > 0) || u.withdrawn) continue; if (Math.abs(u.az - r.z) < r.w / 2 - 0.3) { if (Math.abs(u.ax - r.bridge) <= r.span.w / 2 + 0.3) on++; else off++; } }
      const ram = S.engines.find((e) => e.id === 'ram');
      if (ram && ram.unit) ramFarZ = Math.max(ramFarZ, ram.unit.az);
      t += 0.05;
    }
    return { on, off, ramFarZ, farLip: r.z + r.w / 2, gate: S.gate.hp, gate0, broken: S.gate.broken, t: Math.round(t), result: SIEGE.result(bf), line: /THE SKY CASTLE/.test(r.lines.join(' ')) };
  };
  const a = run();
  if (a.off === 0 && a.on > 0 && a.ramFarZ > a.farLip && (a.broken || a.gate < a.gate0) && a.line)
    ok(`2 the siege over its cleft: ${a.on} company-steps on the span, 0 in the drop; the ram crossed (far z ${a.ramFarZ.toFixed(1)} past the far lip ${a.farLip}) and the gate ${a.broken ? 'is down' : `took ${(a.gate0 - a.gate).toFixed(0)}`} in ${a.t} s; the field says THE SKY CASTLE`);
  else fail('2 sky siege', JSON.stringify(a));
}

// 3. THE DEEPER CUT - the cleft's own ground, below its lips; knob off, 12.37's flat 0
{
  const bf = BF.makeField({ kind: 'host', scale: 'company', left: [{ men: 100, name: 'foot', job: 'foot' }], right: [{ men: 100, name: 'foot', job: 'foot' }] }, 7, null);
  const r = RIVER.layRiver(bf, { planeId: 'material', attacker: 'left', chasm: { why: 'gorge', span: 'arch' } });
  const cleft = bf.ground.at(r.bridge + 8, r.z), deck = bf.ground.at(r.bridge, r.z);
  CHASM.setChasmDepth(false); const flat = bf.ground.at(r.bridge + 8, r.z).h; CHASM.setChasmDepth(true);
  if (cleft.chasm && cleft.h <= (r.lipH || 0.36) - CHASM.DEPTH + 1e-9 && deck.bridge && Math.abs(deck.h - r.lipH) < 1e-9 && flat === 0)
    ok(`3 the cut: cleft ground at ${cleft.h.toFixed(2)} against lips of ${(r.lipH || 0.36).toFixed(2)} (${CHASM.DEPTH} men down), the span's deck at lip height; knob off, 12.37's 0`);
  else fail('3 depth', JSON.stringify({ cleft: cleft.h, lipH: r.lipH, deckH: deck.h, flat }));
}

// 4. THE GAME WIRED - openSiege sites it, lays it, flies it; the siege never re-steers a hop
{
  const game = fs.readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
  const siege = fs.readFileSync(new URL('../live/src/siege.js', import.meta.url), 'utf8');
  const river = fs.readFileSync(new URL('../live/src/river.js', import.meta.url), 'utf8');
  const wired = game.includes('CHASM.skyCastleAt(aroundHere') && game.includes("FORTCRAFT.byId('skycastle')") && game.includes("why: 'sky'") && game.includes('rSky.skyCastle = true') && game.includes('c3.bf.siege.skyCastle = true');
  const bridge = (siege.match(/!u\._thenCross/g) || []).length >= 2;
  const deck = river.includes('r.skyCastle') && CHASM.linesOf('sky', 'cantilever')[0].startsWith('THE SKY CASTLE');
  if (wired && bridge && deck) ok('4 wired: openSiege sites the skycastle kind and lays its cleft with the span; the siege leaves a river hop its target (both re-steers); the cloud deck is drawn and said');
  else fail('4 wired', JSON.stringify({ wired, bridge, deck }));
}

// 5. V1238_CAST_BY_IDENTITY - a mount's glyph never casts its rider as an Edge Beast
{
  const STAGE = await import('../live/src/monsterstage.js');
  const DATA = await import('../live/src/data.js');
  const pegFig = { glyph: 'Ψ', name: 'Cloud Pegasus', job: '', isCommander: true };
  const elkFig = { glyph: 'Ѧ', name: 'Rime Elk', job: '' };
  const outFig = { glyph: 'Ψ', name: 'the Pyrelisk', job: 'outsider' };
  const glyphFig = { glyph: 'Ѧ', name: 'a kiln wight', job: 'adjunct', glyphOnly: true };
  const a = STAGE.cast({ fig: pegFig }), b = STAGE.cast({ fig: elkFig }), c = STAGE.cast({ fig: outFig }), d = STAGE.cast({ fig: glyphFig });
  const collisions = DATA.MOUNTS.filter((m) => ['Θ', 'Ѧ', 'Ҥ', 'Ψ', '₲', 'Ʊ'].includes(m.glyph)).map((m) => m.id);
  if (!a && !b && c && c.id === 'pyrelisk' && d && d.id === 'maulwyrm' && collisions.length >= 2)
    ok(`5 cast by identity, not glyph: a fig carrying the Cloud Pegasus's Ψ (and the Rime Elk's Ѧ) casts as nothing; the outsider and glyphOnly figs still cast as their beasts; ${collisions.length} mount glyphs collide with Edge glyphs (${collisions.join(', ')}) and none can miscast now`);
  else fail('5 cast identity', JSON.stringify({ a: a && a.id, b: b && b.id, c: c && c.id, d: d && d.id, collisions }));
}

// 6. V1238_POSE_ON_IDENTITY - every gesture's posture encoded as the identity's deformation, interpolated by k
{
  const G = await import('../live/src/gesturecore.js');
  const plans = Object.values(G.PLANS);
  const gestures = new Set();
  for (const P of plans) for (const gid of Object.keys(P.strikes || {})) gestures.add(gid);
  const missing = [...gestures].filter((g2) => !G.DEFORM[g2]);
  const rest = G.deformOf('pounce', 0), peak = G.deformOf('pounce', 1), mid = G.deformOf('pounce', 0.5);
  const coil = G.deformOf('pounce', 0, 'crouch', 1);
  const pyr = { fig: { glyph: 'Ψ', name: 'the Pyrelisk', job: 'outsider' }, heads: 1, men: 500, men0: 500, ax: 0, az: 0, inCombat: true };
  const STAGE2 = await import('../live/src/monsterstage.js');
  const castP = STAGE2.cast(pyr);
  pyr.loosedAt = 9.85;   // its ray just loosed (activeGesture's volley road, as v1212's harness drives it)
  let posed = null;
  for (let tt = 9.9; tt < 11 && !posed; tt += 0.05) { const p = G.pose(pyr, tt, castP, null, null, 0); if (p && p.deform && p.k > 0.2) posed = p; }
  if (!missing.length && rest.rot === 0 && rest.sx === 1 && peak.rot === G.DEFORM.pounce.rot && Math.abs(mid.rot - peak.rot / 2) < 1e-9 && coil.sy < 0.9 && posed)
    ok(`6 pose on identity: all ${gestures.size} strike gestures carry an encoded deform; pounce interpolates rest (rot 0) -> mid (${mid.rot.toFixed(2)}) -> peak (${peak.rot}), the crouch coils first (sy ${coil.sy.toFixed(2)}); a Pyrelisk in the press poses with deform rot ${posed.deform.rot.toFixed(2)} at k ${posed.k.toFixed(2)} - its own body, no core swap`);
  else fail('6 pose deform', JSON.stringify({ missing, rest, peak, mid, coil, posed: !!posed }));
}

// 7. The painter applies it (and the knob restores the 12.37 cross-fade)
{
  const src = fs.readFileSync(new URL('../live/src/monstermodels.js', import.meta.url), 'utf8');
  const MODELS = await import('../live/src/monstermodels.js');
  const on = MODELS.poseOnIdentity() === true && MODELS.setPoseOnIdentity(false) === false && MODELS.setPoseOnIdentity(true) === true;
  if (src.includes('POSE_IDENTITY && pose.deform') && src.includes('stats.poseIdentity') && on)
    ok('7 paintPose draws the identity under the deform (one body at every posture); setPoseOnIdentity(false) restores the 12.37 core cross-fade whole');
  else fail('7 paintPose identity', JSON.stringify({ wired: src.includes('POSE_IDENTITY && pose.deform'), on }));
}

console.log(bad ? `v1238 FAILED ${bad}` : 'v1238 OK 7');
process.exit(bad ? 1 : 0);
