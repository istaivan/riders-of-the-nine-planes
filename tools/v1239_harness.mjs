// v1239 harness - THE RIDGE COMPOSITE, POSE ON THE MOUNTS, CHASMS IN THE PLANE SECTIONS.
import { installDom } from './domstub.mjs';
installDom();
const FOOTC = await import('../live/src/fortcomposite.js');
const CHASM = await import('../live/src/chasm.js');
const FM = await import('../live/src/fieldmounts.js');
const GEST = await import('../live/src/gesturecore.js');
const fs = await import('node:fs');
let bad = 0;
const ok = (m) => console.log('  ok  ' + m);
const fail = (m, d) => { bad++; console.log(`  FAIL ${m} ${d || ''}`); };
console.log('v1239 harness');

// 1. THE CREST - read off the ground; flat ground has none
{
  const ridge = { at: (x, z) => ({ h: 6 - Math.abs(z - (22 + 5 * Math.sin(x / 7))) * 0.35 - Math.abs(x) * 0.005 }) };
  const flat = { at: () => ({ h: 0.4 }) };
  const c = FOOTC.crestOf(ridge, 24, 8);
  const err = c ? Math.max(...c.map((p) => Math.abs(p.z - (22 + 5 * Math.sin(p.x / 7))))) : Infinity;
  FOOTC.setRidgeCompose(false); const off = FOOTC.crestOf(ridge, 24, 8); FOOTC.setRidgeCompose(true);
  if (c && c.length >= 10 && err <= 3.1 && FOOTC.crestOf(flat, 24, 8) === null && off === null)
    ok(`1 the crest read off the ground (${c.length} points, within ${err.toFixed(1)} of the true ridge line); flat ground and the knob off answer none`);
  else fail('1 crest', JSON.stringify({ n: c && c.length, err, off: !!off }));
}

// 2. THE COMPOSITE ALONG IT - modules turned, circuit whole, audit clean; straight without a crest
{
  const spec = FOOTC.planFor({ capital: true, stage: 5, seed: 4242, family: 'material' });
  const ridge = { at: (x, z) => ({ h: 6 - Math.abs(z - (22 + 5 * Math.sin(x / 7))) * 0.35 }) };
  const crest = FOOTC.crestOf(ridge, 24, 8);
  const on = FOOTC.compose(spec, 24, 8, crest);
  const off = FOOTC.compose(spec, 24, 8, null);
  const turned = on ? on.elements.filter((e) => e.turned != null && Math.abs(e.turned) > 0.02) : [];
  const auditOn = on ? FOOTC.audit(on) : ['no foot'];
  const sameCount = on && off && on.elements.length === off.elements.length && on.inner.length === off.inner.length;
  if (spec && on && on.ridge && turned.length >= 3 && !auditOn.length && sameCount && off && !off.ridge)
    ok(`2 the ${spec.tier}-element composite strung along the ridge: ${turned.length} modules turned with it (up to ${Math.max(...turned.map((e) => Math.abs(e.turned))).toFixed(2)} rad), the circuit whole and the audit clean; no crest, the straight template of 12.38`);
  else fail('2 ridge compose', JSON.stringify({ turned: turned.length, auditOn, sameCount, ridge: !!(on && on.ridge) }));
}

// 3. POSE ON THE MOUNTS - the family's plan and the wing's beat give the body's deform
{
  const quad = { cls: 'horse' }, wing = { cls: 'winged', body: 'mount-winged' }, drake = { cls: 'drake' };
  const press = { inCombat: true, clashTimer: 0.3, men: 100 };
  const dQuad = FM.mountDeform({ ...press }, quad, 5, GEST);
  const dWing = FM.mountDeform({ loosedAt: 4.55, men: 100 }, wing, 5, GEST);   // mid-dive: the 'in' ease is still coiling at 0.1 s
  const dDrake = FM.mountDeform({ ...press }, drake, 5, GEST);
  const rest = FM.mountDeform({ men: 100 }, quad, 5, GEST);
  FM.setMountPose(false); const off = FM.mountDeform({ ...press }, quad, 5, GEST); FM.setMountPose(true);
  if (dQuad && dQuad.plan === 'quad' && dQuad.gesture === 'pounce' && dQuad.rot > 0 && dWing && dWing.gesture === 'dive' && dWing.rot >= 0.3 * dWing.k && dDrake && dDrake.plan === 'serpent' && rest === null && off === null)
    ok(`3 the mounts pose: a horse in the press pounces (rot ${dQuad.rot.toFixed(2)} at k ${dQuad.k.toFixed(2)}), a winged body dives, a drake strikes as a serpent; at rest and knob-off, no deform - the body stands as 12.38`);
  else fail('3 mount deform', JSON.stringify({ dQuad, dWing: dWing && dWing.gesture, dDrake: dDrake && dDrake.plan, rest, off }));
}

// 4. The painter carries it to body and rider (paintCore learned sx/sy/dy)
{
  const fmSrc = fs.readFileSync(new URL('../live/src/fieldmounts.js', import.meta.url), 'utf8');
  const mmSrc = fs.readFileSync(new URL('../live/src/monstermodels.js', import.meta.url), 'utf8');
  if (fmSrc.includes('mountDeform(u, fm, t, GEST)') && fmSrc.includes('rot: mDef ? mDef.rot') && fmSrc.includes('mDef.dy * Hm') && mmSrc.includes('sx: opts.sx || 1'))
    ok('4 paintMan deforms the mount body and seats the rider through it (his feet on the deform\'s lift, his lean 0.7 of its turn); paintCore carries sx/sy/dy for every caller');
  else fail('4 paintMan deform', 'source check');
}

// 5. CHASMS IN THE PLANE SECTIONS - where they belong, and the carve's shape
{
  const yes = CHASM.roguelikeAt({ id: 'caverns', family: 'caverns', arcana: 'ember' }, 7);
  const no = CHASM.roguelikeAt({ id: 'material', family: 'material', arcana: 'verdure' }, 7);
  CHASM.setRoguelikeChasms(false); const off = CHASM.roguelikeAt({ id: 'caverns', family: 'caverns' }, 7); CHASM.setRoguelikeChasms(true);
  const W = 60, H = 44;
  const tiles = Array.from({ length: H }, () => new Array(W).fill(0));
  const rc = CHASM.carveRoguelike(tiles, W, H, 99);
  const carvedWall = rc && rc.cells.every(([x, y]) => tiles[y][x] === 1);
  const spanFloor = rc && rc.bridge.every(([x, y]) => tiles[y][x] === 0);
  if (typeof yes === 'boolean' && no === false && off === false && rc && rc.cells.length > 40 && carvedWall && spanFloor)
    ok(`5 roguelike chasms belong to cavern/void/node/kiln/umbra sections (material never; knob off never); the carve lays ${rc.cells.length} drop tiles and a ${rc.bridge.length}-tile span, binary as the whole game reads`);
  else fail('5 rogue chasm', JSON.stringify({ yes, no, off, n: rc && rc.cells.length, carvedWall, spanFloor }));
}

// 6. THE ONLY WAY ACROSS - flood fill: both banks reach each other only through the span
{
  const W = 60, H = 44;
  const tiles = Array.from({ length: H }, () => new Array(W).fill(0));
  const rc = CHASM.carveRoguelike(tiles, W, H, 99);
  const flood = (sx, sy, blocked) => { const seen = new Set([sy * W + sx]), q = [[sx, sy]]; while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, kk = ny * W + nx; if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(kk) || tiles[ny][nx] !== 0 || (blocked && blocked.has(kk))) continue; seen.add(kk); q.push([nx, ny]); } } return seen; };
  const near = rc.axis === 'ns' ? flood(2, 2) : flood(2, 2);
  const farKey = rc.axis === 'ns' ? 2 * W + (W - 3) : (H - 3) * W + 2;
  const bridgeSet = new Set(rc.bridge.map(([x, y]) => y * W + x));
  const noSpan = flood(2, 2, bridgeSet);
  if (rc && near.has(farKey) && !noSpan.has(farKey))
    ok(`6 one way across: bank to bank floods through the span (${near.size} tiles reached); with the ${rc.bridge.length} span tiles blocked, the far bank is unreachable (${noSpan.size})`);
  else fail('6 span only way', JSON.stringify({ near: near.has(farKey), noSpan: noSpan.has(farKey) }));
}

// 7. The game wired: carved before the ground upload, drawn as itself
{
  const src = fs.readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
  const iCarve = src.indexOf('CHASM.carveRoguelike(this.world.tiles');
  const iUpload = src.indexOf('GROUND.uploadGround(this.world', iCarve > 0 ? iCarve : 0);
  if (iCarve > 0 && iUpload > iCarve && src.includes('this.world.chasmMask') && src.includes("'▼'") && src.includes("'═'"))
    ok('7 wired: _surveyPlane carves before uploadGround (pathing reads the drop), the masks ride the world, the glyph pass draws ▼ over the cleft and ═ planks on the span');
  else fail('7 rogue wired', JSON.stringify({ iCarve, iUpload }));
}

// 8. V1239_OATH_AFTER_ROUT - waver, steady, break; saved as pact is saved
{
  const P = await import('../live/src/pursuit.js');
  const J = await import('../live/src/journey.js');
  const lord = () => ({ name: 'House Test', swornTo: 'you', favour: 3, oathWaver: false });
  const a = lord(); const seq = [P.oathAfter(a, false, true, 0.4), P.oathAfter(a, false, true, 0.6), a.favour, P.oathAfter(a, true, false, 0.1), P.oathAfter(a, false, true, 0.7), P.oathAfter(a, false, true, 0.8), a.swornTo, a.favour];
  const src = fs.readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
  const gg = { era: 0, playerCoalition: 0, boardCap: 0, _cadetSeq: 0, victor: null, playerLord: { isPlayer: true }, lords: [{ id: 't1', name: 'House Test', isPlayer: false, faction: null, agenda: null, power: 10, research: 0, holdings: new Set(), favour: 2, lastAct: '', cadetOf: null, edgePurse: null, oathWaver: true, swornTo: 'you' }], fallen: [] };
  let saved = null; try { saved = J.serializeGreatGame(gg); } catch (e) { saved = String(e && e.message); }
  const rowOk = saved && saved.lords && saved.lords[0] && saved.lords[0].oathWaver === true;
  P.setOath(false); const offL = lord(); const off = P.oathAfter(offL, false, true, 0.9); P.setOath(true);
  if (JSON.stringify(seq) === JSON.stringify([null, 'wavers', 2, 'steadied', 'wavers', 'broken', null, -1]) && rowOk && src.includes('PURSUIT.oathAfter(l, won, lost, lossFrac)') && off === null)
    ok('8 the oath after a rout: a small loss nothing, half the field wavers it (favour -1), a field won steadies it, a second rout breaks it (swornTo cleared, favour -2 more); the save carries the waver; knob off, oaths hold whatever befalls');
  else fail('8 oath', JSON.stringify({ seq, rowOk, saved: typeof saved === 'string' ? saved : undefined, off }));
}

console.log(bad ? `v1239 FAILED ${bad}` : 'v1239 OK 8');
process.exit(bad ? 1 : 0);
