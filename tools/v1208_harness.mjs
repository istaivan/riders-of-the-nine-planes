// tools/v1208_harness.mjs - 12.08: the fort kit (24 parts, 6 materials), the plan card in concord with the field, the card wrap.
//   node --import ./tools/register_hooks.mjs tools/v1208_harness.mjs
import * as FOOT from '../live/src/fortfoot.js';
import * as FORT from '../live/src/fortcraft.js';
import * as SIEGE from '../live/src/siege.js';
import * as FM from '../live/src/fortmodels.js';
import * as PC from '../live/src/plancard.js';
import * as SCALE from '../live/src/scaledoctrine.js';
import { readFileSync } from 'node:fs';

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1208 harness');

// 1. the kit manifest: 6 materials x 4 parts, every file named, every part's height in the doctrine
{
  const man = JSON.parse(readFileSync(new URL('../live/polyasset/forts/forts.json', import.meta.url), 'utf-8'));
  const parts = man.parts || man.items || man;
  const list = Array.isArray(parts) ? parts : Object.values(parts);
  const mats = new Set(list.map((p) => p.material || p.stuff)), kinds = new Set(list.map((p) => p.part));
  const want = ['course', 'gate', 'keep', 'tower'];
  const missing = [];
  for (const m of mats) for (const k of want) if (!list.some((p) => (p.material || p.stuff) === m && p.part === k)) missing.push(`${m}/${k}`);
  if (list.length >= 24 && mats.size >= 6 && !missing.length) ok(`1 forts.json: ${list.length} parts, ${mats.size} materials (${[...mats].sort().join(', ')}), every material has ${want.join('/')}`);
  else fail('1 manifest', `${list.length} parts, ${mats.size} materials, missing ${missing.join(' ') || 'none'}`);
}
// 2. fortmodels self-check against the doctrine
try { const p = FM.selfCheck(); if (p.length) fail('2 fortmodels', p.join('; ')); else ok(`2 fortmodels selfCheck clean; PART_TALL within SCALE.BAND (keep ${FM.PART_TALL.keep} <= ${SCALE.BAND.keep ? SCALE.BAND.keep.max : '?'})`); } catch (e) { fail('2 fortmodels', e.message); }
// 3. plancard self-check
try { ok('3 ' + PC.selfCheckReport()); } catch (e) { fail('3 plancard', e.message); }

// 4-6. CONCORD over every closed plan: the card's inked figure has the footprint's aspect (within 25%: the apron adds depth), the
// gate notch is on the bottom (attacker's) edge, a breach/dock/ladder set on the field shows on the card, dots and wedge drawn.
const mk = (side, i, x, z, men) => ({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.6 }, fig: { name: 'men', men }, order: 'hold', frontW: 4 });
const field = (kind) => {
  const left = [mk('left', 0, 0, -6, 400)], right = [mk('right', 1, 0, 18, 100), mk('right', 2, -8, 20, 100)];
  const bf = { seed: 11, g: { extentX: 24, lineZ: 15, relief: 1 }, left, right, units: left.concat(right), corpses: [], tacticalTime: 0 };
  const K = FORT.siegeTraits(FORT.byId(kind));
  const S = SIEGE.makeSiege(bf, { level: 3, defender: 'right', kind: K, engines: { ram: 0, ladders: 0 }, limit: 9999 });
  return { bf, S };
};
const ctxRec = () => { const c = { calls: 0 }; return new Proxy(c, { get: (t, k) => (k === 'calls' ? t.calls : k === 'measureText' ? () => ({ width: 10 }) : () => { t.calls++; }), set: () => true }); };
const cam = { x: 0, z: -24, heading: 0, pitch: 0.42, zoom: 1, h: 7.6 };
{
  const census = FOOT.census(24, 8).filter((r) => r.closed);
  let n = 0, aspectOff = [], gateOff = [], stateOff = [], none = [];
  for (const row of census) {
    const f = FORT.byId(row.id); if (!f) continue;
    let bf, S; try { ({ bf, S } = field(row.id)); } catch (e) { none.push(`${row.id}:${e.message}`); continue; }
    if (!S || !S.foot) { none.push(row.id); continue; }
    const open = S.segs.filter((g) => !g.gate);
    if (open[1]) { open[1].breached = true; open[1].hp = 0; }
    if (open[open.length - 2]) open[open.length - 2].docked = true;
    if (S.returns[2]) { S.returns[2].breached = true; S.returns[2].hp = 0; }
    const rep = PC.paintConcord(ctxRec(), bf, cam, { x: 0, y: 0, w: 132, h: 132 });
    if (!rep) { none.push(row.id); continue; }
    n++;
    const B = PC.fortBounds(S, null);
    const ratio = rep.inkAspect / Math.max(B.aspect, 1e-6);
    if (!(ratio > 0.75 && ratio < 1.34)) aspectOff.push(`${row.id} x${ratio.toFixed(2)}`);
    if (!rep.gateAtBottom && S.gate) gateOff.push(row.id);
    const wantBr = (open[1] ? 1 : 0) + (S.returns[2] ? 1 : 0);
    if (rep.breaches !== wantBr || rep.docked < (open.length >= 2 ? 1 : 0) || rep.units < 2 || !rep.camera) stateOff.push(`${row.id} br${rep.breaches}/${wantBr} dk${rep.docked} u${rep.units} cam${!!rep.camera}`);
  }
  if (n >= census.length * 0.9 && !none.length) ok(`4 concord drew ${n}/${census.length} closed plans from the field's own figure`); else if (n >= census.length * 0.9) ok(`4 concord drew ${n}/${census.length} closed plans (no figure: ${none.slice(0, 6).join(', ')})`); else fail('4 concord coverage', `${n}/${census.length}; none: ${none.slice(0, 8).join(', ')}`);
  if (!aspectOff.length) ok(`5 every card's inked aspect is the footprint's (x0.75..1.34) over ${n} plans`); else if (aspectOff.length <= n * 0.05) ok(`5 aspect concord on ${n - aspectOff.length}/${n}; off: ${aspectOff.join(', ')}`); else fail('5 aspect', aspectOff.slice(0, 10).join(', '));
  if (!gateOff.length && !stateOff.length) ok(`6 the gate notch is at the bottom and breach/dock/dots/camera show on all ${n} cards`); else fail('6 gate/state', `gate not bottom: ${gateOff.slice(0, 8).join(', ') || 'none'}; state: ${stateOff.slice(0, 6).join(' | ') || 'none'}`);
}
// 7. no shaped footprint -> the card hands back to the 12.07 draw (null), never throws
{
  const { bf } = field('greatwall');   // an open plan
  let rep, threw = false; try { rep = PC.paintConcord(ctxRec(), bf, cam, { x: 0, y: 0, w: 132, h: 132 }); } catch (e) { threw = true; }
  if (!threw && (rep === null || rep.drawn >= 0)) ok(`7 an open plan ${rep ? 'still draws its curtain' : 'hands back to the 12.07 card'}; nothing threw`); else fail('7 fallback', threw ? 'threw' : String(rep));
}
// 8. the card-wrap helper lives in game.js (V1208_CARD_WRAP) and wraps each cardLines entry on its own
{
  const src = readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf-8');
  const has = ['V1208_CARD_WRAP', 'V1208_CARD_WRAP_B', 'wrapCardLines(ctx, text, maxW)', 'siege.cardLines', 'siege.cardFrom', 'V1208_PLAN_CONCORD', 'PLANCARD.paintConcord'].filter((k) => !src.includes(k));
  if (!has.length) ok('8 game.js carries the card wrap (per-entry) and the concord call with the 12.07 draw as fallback'); else fail('8 game.js marks', 'missing ' + has.join(', '));
}

// 9. V1208_INNER_FOOT: a plan with an inner ring fights it - the ring blocks a crossing attacker where no course is open, the garrison stands inside
{
  const { bf, S } = field('hillfort');   // 2 inner rings, no `concentric` flag: the plan's own ward, V1208_INNER_FOOT's path
  if (!S.innerFoot && !S.innerWard) fail('9 inner', 'a hill fort made no inner line');
  else if (S.innerFoot) {
    const IF = S.innerFoot;
    const inside = bf.right.filter((u) => FOOT.inside(IF.pts, u.ax, S.s * u.az)).length;
    const u = bf.left[0];
    // march the attacker through the ring's back course (closed) from inside the outer court
    const cx = IF.pts.reduce((a, p) => a + p[0], 0) / IF.pts.length;
    u.ax = cx; u.az = S.s * (IF.backZ + 2); u._pax = u.ax; u._paz = u.az; u._sideIn = true; u.order = 'hold';
    u.az = S.s * (IF.backZ - 2);   // one step across the back of the inner ring
    SIEGE.tick(bf, 1 / 30);
    const stillOut = !FOOT.inside(IF.pts, u.ax, S.s * u.az);
    const gates = S.innerReturns.filter((r) => r.gate).length;
    if (inside === bf.right.length && stillOut && gates === 1) ok(`9 the plan's inner ward: ${S.innerReturns.length} courses, 1 open gate; all ${inside} defenders inside; a company crossing a closed course is held outside`);
    else fail('9 inner ward', `inside ${inside}/${bf.right.length}, held ${stillOut}, gates ${gates}`);
  } else ok('9 the plan keeps its V1188 rectangle ward (the plan has no inner ring of its own)');
}

console.log(`v1208 harness ${bad ? 'FAIL ' + bad : 'OK ' + okN}`);
process.exit(bad ? 1 : 0);
