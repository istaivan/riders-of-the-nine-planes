// ============================================================================
// SIEGEWORKS - V1222_ENGINES (Riders 12.22, Claude Opus 5.5). THE SIEGE TRAIN, TRIPLED: SAPPERS, MINES AND THE ENGINES BETWEEN.
//
// Douglas, 2026-11-14: "feel free in all of this to about triple the total number of siege engine types and sapper things. make sure
// there are sappers digging ditch things too and the mining (meaning explosive stuff) ... a la captain macmorris in henry V".
// siege.js had five engines (ram, tower, ladders, onager, ballista). Twelve more, each wired to a mechanic that exists:
//  AT RANGE (stand alone, like the onager; siege.js's loop reads ENGINES[id] and now `targets`):
//   trebuchet  the counterweight engine: the longest reach and the heaviest stone, slow to wind
//   mangonel   the traction engine: quick and light - more stones, smaller
//   bombard    the great gun (Orban's at Constantinople, 1453): a heavy ball, a long reload
//   firepot    fire-pots thrown at the wall: a TIMBER or EARTH course burns (FIRE_DPS while it burns); stone shrugs them off
//   springald  a quick torsion bolt-thrower at the men on the wall, like a ballista
//  AT A COURSE (a company bears it to its course, like the ladders):
//   sappers    pick-and-shovel men. They dig an APPROACH SAP to the wall (a covered trench: a company in it takes half the wall
//              towers' shot), FILL the ditch at their course if it was dug, then UNDERMINE it - a gallery propped with timber, the
//              props fired, the course above settles and falls (the medieval mine, Rochester 1215: the pig fat in the props)
//   mine       the POWDER MINE (Harfleur, 1415 - Shakespeare's Captain Macmorris: "the mines is not according to the disciplines of
//              the war"): a gallery under the course packed with powder; when it goes up the course AND its neighbour come down and
//              the men on that stretch of wall are thrown off it
//   bore       the terebra: an iron-pointed beam that works a COURSE the way the ram works the gate
//   fascines   a fascine cart: fills the moat at its course four times as fast as a ladder party throwing bundles
//   crow       Vegetius' tolleno: a swung basket that lifts a few men onto the wall over any moat - no fill needed
//  COVER (no work of its own; bound to a company that has one):
//   sow        the cat, the penthouse: a roofed shed over the ram's crew - the oil off the gatehouse takes a third
//   mantlet    pavises carried before a ladder party: the wall towers' shot takes half
// The plane's laws bind them (fortwater.planeOf): on a STATIC plane nothing is dug - no sap, no undermining, no mine; a WET moat
// slows a mine by half (the gallery must go under the water). extraTrain decides which a real siege brings (game.openSiege).
// ============================================================================
import { FILL, moatFluid, planeOf } from './fortwater.js';

export const MARK = 'V1222_ENGINES';

/** The twelve new rows of siege.ENGINES (merged into it by siege.js). Design values beside the old five. */
export const NEW_ENGINES = Object.freeze({
  trebuchet: { id: 'trebuchet', name: 'a trebuchet', glyph: 'T', hp: 70, range: 40, reload: 10, dmg: 40, hit: 0.5, targets: 'wall', lob: true },
  mangonel:  { id: 'mangonel', name: 'a mangonel', glyph: 'Y', hp: 50, range: 24, reload: 4, dmg: 12, hit: 0.55, targets: 'wall', lob: true },
  bombard:   { id: 'bombard', name: 'a bombard', glyph: '=', hp: 90, range: 36, reload: 18, dmg: 70, hit: 0.45, targets: 'wall' },
  firepot:   { id: 'firepot', name: 'a fire-pot thrower', glyph: '*', hp: 45, range: 26, reload: 7, dmg: 0, fire: 14, hit: 0.5, targets: 'wall', lob: true },
  springald: { id: 'springald', name: 'a springald', glyph: '+', hp: 40, range: 30, reload: 3, kill: 0.02, hit: 0.6, targets: 'men' },
  sappers:   { id: 'sappers', name: 'sappers', glyph: '^', hp: 30, sap: 18, under: 45 },
  mine:      { id: 'mine', name: 'a mine', glyph: 'o', hp: 30, dig: 50, blastKill: 0.12 },
  bore:      { id: 'bore', name: 'a bore', glyph: '-', hp: 90, rate: 3 },
  fascines:  { id: 'fascines', name: 'a fascine cart', glyph: '#', hp: 20, rate: 4 },
  crow:      { id: 'crow', name: 'a crow', glyph: 'L', hp: 60, lift: 7 },
  sow:       { id: 'sow', name: 'a sow', glyph: 'n', hp: 120, oil: 0.3 },
  mantlet:   { id: 'mantlet', name: 'mantlets', glyph: '|', hp: 40, cover: 0.5 },
});
export const RANGED = Object.freeze(['trebuchet', 'mangonel', 'bombard', 'firepot', 'springald']);
export const WORKERS = Object.freeze(['sappers', 'mine', 'bore', 'fascines', 'crow']);
import * as ARSENAL from './siegearsenal.js';   // V1226_SIEGE_DIVERSITY
export const COVER = Object.freeze(['sow', 'mantlet']);
const WORKER = new Set(WORKERS);
/** Engines whose work is moot once their course is breached (siege.js's contingency drops them; ladders and tower were there already). */
export const MOOT = new Set(['ladders', 'tower', 'sappers', 'mine', 'bore', 'crow']);
export function isWorker(id) { return WORKER.has(id); }

export const CREW = 40;         // V1222_ENGINES_CREWS - the men in a worker's own party (sappers, miners, the bore's swingers ...)
export const SAP_LEN = 14;      // paces of approach trench, from the wall's foot back toward the lines
export const SAP_COVER = 0.5;   // the wall towers' shot on a company in a sap
export const FIRE_DPS = 2;      // a burning course loses this much hp a second ...
const FIRE_TAKE = { timber: 1, wood: 1, thorn: 1, earth: 0.4, turf: 0.4, ice: 0.6 };   // ... by what it is made of (stone, brick: nothing)

/** Which of the new engines a real siege brings (game.openSiege adds them to its train). means: the attacker's rung, or power / 20. */
export function extraTrain({ level = 1, kind = null, attackerIsYou = false, rung = 0, power = 0 } = {}) {
  const means = attackerIsYou ? (rung | 0) : (power || 0) / 20;
  const stuff = String((kind && kind.stuff) || '');
  const ditch = !!(kind && kind.detail && kind.detail.ditch), wet = !!(kind && (kind.moat || (kind.detail && kind.detail.water && kind.detail.ditch)));
  const out = { mantlet: 1 };
  if (ditch || level >= 2) out.sappers = 1;
  if (level >= 2 && /stone|brick/.test(stuff) && means >= 3) out.mine = 1;
  if (level >= 2 && means >= 2) out.bore = 1;
  if (wet) out.fascines = 1;
  if (wet && level >= 2 && !(kind && kind.noLadders)) out.crow = 1;
  if (level >= 2 || (kind && kind.oil)) out.sow = 1;
  if (level >= 3 && means >= 3) out.trebuchet = 1;
  if (level <= 2 && means >= 2) out.mangonel = 1;
  if (level >= 3 && means >= 5) out.bombard = 1;
  if (level >= 2 && means >= 2) out.springald = 1;
  if (/timber|earth|thorn|wood|turf/.test(stuff)) out.firepot = 1;
  return out;
}

/** The cover engines, bound to the companies that have the work they shelter (made done: they are carried, not worked). */
export function attachCover(siege, want) {
  const ram = siege.engines.find((e) => e.id === 'ram' && e.unit);
  if ((want.sow | 0) > 0 && ram) siege.engines.push({ id: 'sow', name: NEW_ENGINES.sow.name, unit: ram.unit, seg: ram.seg, hp: NEW_ENGINES.sow.hp, done: true, dead: false, x: ram.x, z: ram.z, permit: 0, cover: true });
  const climbers = siege.engines.filter((e) => (e.id === 'ladders' || e.id === 'tower' || e.id === 'crow') && e.unit);
  for (let n = 0; n < (want.mantlet | 0) && n < climbers.length; n++) {
    const c = climbers[n];
    siege.engines.push({ id: 'mantlet', name: NEW_ENGINES.mantlet.name, unit: c.unit, seg: c.seg, hp: NEW_ENGINES.mantlet.hp, done: true, dead: false, x: c.x, z: c.z, permit: 0, cover: true });
  }
}

/** The share of the wall towers' shot a company takes: half behind mantlets, half again in a sap. */
export function coverOf(siege, u) {
  let k = 1;
  if ((siege.engines || []).some((e) => e.id === 'mantlet' && e.unit === u && !e.dead)) k *= NEW_ENGINES.mantlet.cover;
  if ((siege.engines || []).some((e) => e.id === 'gallery' && e.unit === u && !e.dead)) k *= ARSENAL.ARSENAL_ENGINES.gallery.cover;
  if (inSap(siege, u)) k *= SAP_COVER;
  return k;
}
/** The share of the oil off the gatehouse the ram's crew takes: a third under a sow. */
export function oilCover(siege, u) {
  return (siege.engines || []).some((e) => e.id === 'sow' && e.unit === u && !e.dead) ? NEW_ENGINES.sow.oil : 1;
}
/** Is a company standing in one of the sappers' approach trenches? */
export function inSap(siege, u) {
  for (const p of siege.saps || []) {
    if (Math.abs(u.ax - p.x) > 1.6) continue;
    const zz = siege.s * u.az;
    if (zz >= Math.min(p.u0, p.u1) - 0.5 && zz <= Math.max(p.u0, p.u1) + 0.5) return true;
  }
  return false;
}

/** A fire-pot lands on a course: a timber or earth one burns. */
export function setFire(siege, seg, secs) {
  if (!seg || seg.breached) return false;
  const k = FIRE_TAKE[(siege.walls && siege.walls.stuff) || ''] || 0;
  if (!(k > 0)) return false;
  seg.fire = Math.max(seg.fire || 0, secs);
  return true;
}
/** Each siege second: burning courses lose hp by what they are made of, and fall when it is gone. */
export function burnTick(siege, step, say) {
  const k = FIRE_TAKE[(siege.walls && siege.walls.stuff) || ''] || 0;
  for (const g of siege.segs || []) {
    if (!(g.fire > 0)) continue;
    g.fire = Math.max(0, g.fire - step);
    if (!(k > 0) || g.breached) continue;
    g.hp -= FIRE_DPS * k * step;
    say(`burn:${g.i}`, 'A course of the wall is burning. The defenders throw water and earth at it, and it burns on.');
    if (g.hp <= 0) { g.hp = 0; g.breached = true; say(`burnt:${g.i}`, 'A BREACH! The burning course falls in on itself, and the gap smokes.'); }
  }
}

/**
 * One step of a worker engine at its course (siege.tick calls it where the ladders and the ram work, once the company is THERE).
 * c: { siege, seg, u, step, strength, L, near (defenders by), kill(unit, men), say(key, line), segs }
 */
export function work(e, c) {
  const { siege, seg, step, strength } = c;
  const E = NEW_ENGINES[e.id];
  const stat = planeOf(siege.planeId).morphic === 'static';
  const wetMoat = !!(siege.moat && siege.moat.wet && siege.moat.dug !== false);
  if (seg.breached) { e.done = true; return; }
  if (e.id === 'sappers') {
    if (stat) { e.done = true; c.say('static:sap', 'The sappers strike the ground and the ground does not move: this plane does not consent to be dug.'); return; }
    const wz = c.wallAt ? c.wallAt((seg.x0 + seg.x1) / 2) : 8;
    if (!e.sapped) {   // the approach trench, from the foot of the wall back toward the lines
      e.sapW = (e.sapW || 0) + step * strength;
      const k = Math.min(1, e.sapW / E.sap);
      siege.saps = siege.saps || [];
      let p = siege.saps.find((q) => q.e === e.seg);
      if (!p) { p = { e: e.seg, x: (seg.x0 + seg.x1) / 2, u0: wz - 3.8, u1: wz - 3.8 }; siege.saps.push(p); }
      p.u1 = wz - 3.8 - SAP_LEN * k;
      c.say('sap', 'Sappers dig a trench toward the wall, throwing the earth up on the side the arrows come from.');
      if (k >= 1) { e.sapped = true; c.say(`sapped:${e.seg}`, 'The sap reaches the foot of the wall: a covered way to it, for anyone who will use it.'); }
      return;
    }
    if (siege.moat && siege.moat.dug !== false && !seg.filled) {   // the ditch at their course, twice as fast as a ladder party
      e.fillW = (e.fillW || 0) + step * strength * 2;
      if (c.near) c.kill(c.u, 0.01 * c.u.men0 * step);
      const need = siege.moat.wet ? FILL.wet.ladders * moatFluid(siege.moat.fluid).fill : FILL.dry.tower;
      c.say(`sapfill:${e.seg}`, 'The sappers fill the ditch at the foot of the wall with the spoil of their own trench.');
      if (e.fillW >= need) { seg.filled = true; c.say(`filled:${e.seg}`, 'The ditch is filled at one course.'); }
      return;
    }
    e.underW = (e.underW || 0) + step * strength;   // the gallery under the course, propped with timber
    if (c.near) c.kill(c.u, 0.006 * c.u.men0 * step);
    c.say(`under:${e.seg}`, 'The sappers go under the wall. Somewhere beneath the course there is a gallery, and timber props, and the smell of pitch.');
    if (e.underW >= E.under * (wetMoat ? 1.5 : 1)) { seg.breached = true; seg.hp = 0; e.done = true; c.say(`fell:${e.seg}`, 'A BREACH! The sappers fire the props in their gallery: the course above settles, cracks, and comes down.'); }
    return;
  }
  if (e.id === 'mine') {
    if (stat) { e.done = true; c.say('static:mine', 'The miners cannot drive a gallery here: the plane does not consent to be dug.'); return; }
    e.digW = (e.digW || 0) + step * strength;
    c.say(`mine:${e.seg}`, 'A mine is being driven under the wall. The miners pack it with powder, keg by keg, by the light of one lamp.');
    if (e.digW < E.dig * (wetMoat ? 1.5 : 1)) return;
    seg.breached = true; seg.hp = 0; e.done = true;
    const nb = (c.segs || []).filter((g) => !g.gate && !g.breached && Math.abs(g.i - seg.i) === 1);
    for (const g of nb.slice(0, 1)) { g.hp = 0; g.breached = true; }
    for (const d of c.def || []) if (d && d.men > 0 && !d.broken && Math.abs(d.ax - (seg.x0 + seg.x1) / 2) < 6) c.kill(d, E.blastKill * d.men0);
    c.say(`blast:${e.seg}`, 'THE MINE GOES UP. Two courses of the wall lift, hang, and come down, and the men who were on them come down with them.');
    return;
  }
  if (e.id === 'bore') {
    seg.hp -= E.rate * strength * ((c.L && c.L.wallTake) || 1) * step;
    if (c.near) c.kill(c.u, 0.008 * c.u.men0 * step);
    c.say(`bore:${e.seg}`, 'A bore grinds at a course of the wall, an iron point on a beam, swung by forty men.');
    if (seg.hp <= 0) { seg.hp = 0; seg.breached = true; e.done = true; c.say(`bored:${e.seg}`, 'A BREACH! The bore has eaten through the course.'); }
    return;
  }
  if (e.id === 'fascines') {
    if (!(siege.moat && siege.moat.dug !== false) || seg.filled) { e.done = true; return; }
    e.fillW = (e.fillW || 0) + step * strength * E.rate;
    const need = siege.moat.wet ? FILL.wet.ladders * moatFluid(siege.moat.fluid).fill : FILL.dry.tower;
    c.say(`fascines:${e.seg}`, 'A fascine cart tips its bundles into the ditch, and goes back for more.');
    if (e.fillW >= need) { seg.filled = true; e.done = true; c.say(`filled:${e.seg}`, 'The ditch is filled at one course.'); }
    return;
  }
  if (e.id === 'crow') {
    e.work = (e.work || 0) + step * strength;
    if (c.near) c.kill(c.u, 0.012 * c.u.men0 * step);
    c.say(`crow:${e.seg}`, 'A crow swings its basket up over the moat and the parapet, with men in it.');
    if (e.work >= E.lift) { seg.laddered = true; e.done = true; c.say(`crowed:${e.seg}`, 'They are on the wall from the crow\'s basket!'); }
  }
}

/** V1226_ENGINE_FACING / V1227_DEFENDER_ENGINE_AIM - unit world direction [fx, fz] from an engine toward its target, or outward for defenders. */
export function engineAim(S, e) {
  const s = (S && S.s) || 1;
  const defDir = (e && e.friendly) ? -s : s;
  if (!S || !e) return [0, defDir];
  let tx = e.tx, tz = e.tz;
  if (tx == null || tz == null) {
    if (e.friendly) return [0, -s];
    if ((e.id === 'ram' || e.id === 'sow') && S.gate) {
      tx = S.gate.x;
      tz = s * (S.wallZ ? S.wallZ(S.gate.x) : 8);
    } else if (e.rseg) {
      tx = e.rseg.x;
      tz = s * e.rseg.z;
    } else if (e.seg != null && S.segs && S.segs[e.seg]) {
      const seg = S.segs[e.seg];
      tx = (seg.x0 + seg.x1) / 2;
      tz = s * (S.wallZ ? S.wallZ(tx) : 8);
    } else if (e.x != null) {
      tx = e.x;
      tz = s * (S.wallZ ? S.wallZ(e.x) : 8);
    }
  }
  if (tx == null || tz == null || e.x == null || e.z == null) return [0, defDir];
  const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz);
  return d > 0.25 ? [dx / d, dz / d] : [0, defDir];
}

/** V1226_ENGINE_FACING - project and draw every siege engine in world space along its true attack axis toward the wall. */
export function paintAllEngines(ctx, S, bf, at, manH = 1.6) {   // V1226_ENGINE_SCALE_FIX - proportional world-aligned siege machines
  if (!ctx || !S || !S.engines || !at) return 0;
  const wallH = (S.walls && S.walls.height) || 2.2;
  const list = [];
  for (const e of S.engines) {
    if (e.dead && e.id !== 'tower') continue;
    const foot = at(e.x, e.z, 0, e.x, e.z);
    const head = at(e.x, e.z, manH, e.x, e.z);
    if (!foot || !head || foot.depth < 2.0 || foot.depth > 38) continue;
    list.push({ e, foot, h: Math.max(4, Math.min(72, foot.y - head.y)) });
  }
  list.sort((a, b) => (b.foot.depth || 0) - (a.foot.depth || 0));
  const segLine = (a, b, w, col) => {
    if (!a || !b) return;
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(1, w);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };
  const poly = (pts, fill, stroke) => {
    const ok = pts.filter(Boolean);
    if (ok.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(ok[0].x, ok[0].y);
    for (let i = 1; i < ok.length; i++) ctx.lineTo(ok[i].x, ok[i].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  };
  let drawn = 0;
  for (const { e, foot, h } of list) {
    const [fx, fz] = engineAim(S, e);
    const rx = fz, rz = -fx;
    e.facing = [fx, fz];
    const p3 = (fwd, up, right = 0) => at(e.x + fx * fwd + rx * right, e.z + fz * fwd + rz * right, up, e.x, e.z);   // V1226_ENGINE_SCALE_FIX - uniform world units across x/y/z
    const wood = e.dead ? '#5a3a20' : '#8b5a2b';
    const timberDark = e.dead ? '#3a2515' : '#633e1b';
    const iron = '#9aa4b0';
    const hide = e.dead ? '#3a2a20' : '#6b5a48';
    const rope = '#d8ccb2';
    const lw = Math.max(1, h * 0.08);
    ctx.lineWidth = lw;
    if (e.id === 'ram' || e.id === 'sow') {
      const lenF = e.id === 'sow' ? 1.55 : 1.8, lenB = 1.45, wR = 0.78, eaveH = manH * 0.72, topH = manH * 1.18;
      for (const sf of [-0.95, 0.95]) for (const sr of [-wR, wR]) {
        const w = p3(sf, 0.18, sr);
        if (w) { ctx.fillStyle = '#3d2817'; ctx.beginPath(); ctx.arc(w.x, w.y, Math.max(1.5, h * 0.15), 0, Math.PI * 2); ctx.fill(); }
      }
      poly([p3(-lenB, 0.22, -wR), p3(lenF * 0.85, 0.22, -wR), p3(lenF * 0.85, eaveH, -wR), p3(-lenB, eaveH, -wR)], hide, timberDark);
      poly([p3(-lenB, 0.22, wR), p3(lenF * 0.85, 0.22, wR), p3(lenF * 0.85, eaveH, wR), p3(-lenB, eaveH, wR)], hide, timberDark);
      poly([p3(-lenB, eaveH, -wR), p3(lenF * 0.85, eaveH, -wR), p3(lenF * 0.85, topH, 0), p3(-lenB, topH, 0)], '#7d6854', timberDark);
      poly([p3(-lenB, eaveH, wR), p3(lenF * 0.85, eaveH, wR), p3(lenF * 0.85, topH, 0), p3(-lenB, topH, 0)], hide, timberDark);
      if (e.id === 'ram') {
        const bBack = p3(-1.35, eaveH * 0.65, 0), bTip = p3(lenF + 0.4, eaveH * 0.7, 0), headTip = p3(lenF + 0.78, eaveH * 0.7, 0);
        segLine(bBack, bTip, Math.max(2, h * 0.18), wood);
        segLine(bTip, headTip, Math.max(2.5, h * 0.24), iron);
      }
    } else if (e.id === 'tower') {
      const hw = 0.88, th = Math.max(wallH * 1.15, manH * 1.9);
      const bfl = p3(hw, 0.15, -hw), bfr = p3(hw, 0.15, hw), bbl = p3(-hw, 0.15, -hw), bbr = p3(-hw, 0.15, hw);
      const tfl = p3(hw, th, -hw), tfr = p3(hw, th, hw), tbl = p3(-hw, th, -hw), tbr = p3(-hw, th, hw);
      poly([bbl, bfl, tfl, tbl], hide, timberDark);
      poly([bbr, bfr, tfr, tbr], hide, timberDark);
      poly([bbl, bbr, tbr, tbl], timberDark, wood);
      poly([bfl, bfr, tfr, tfl], '#7e6a56', wood);
      for (let k = 1; k < 4; k++) {
        const yy = th * k / 4;
        segLine(p3(-hw, yy, -hw), p3(hw, yy, -hw), lw * 0.8, wood);
        segLine(p3(-hw, yy, hw), p3(hw, yy, hw), lw * 0.8, wood);
      }
      if (e.done) {
        const br0 = p3(hw, th * 0.95, -0.5), br1 = p3(hw, th * 0.95, 0.5);
        const br2 = p3(hw + 1.4, th * 0.95, 0.5), br3 = p3(hw + 1.4, th * 0.95, -0.5);
        poly([br0, br1, br2, br3], wood, timberDark);
      }
      for (const sf of [-hw * 0.8, hw * 0.8]) for (const sr of [-hw, hw]) {
        const w = p3(sf, 0.14, sr);
        if (w) { ctx.fillStyle = '#3d2817'; ctx.beginPath(); ctx.arc(w.x, w.y, Math.max(1.5, h * 0.15), 0, Math.PI * 2); ctx.fill(); }
      }
      if (e.dead && tfl) {
        ctx.fillStyle = 'rgba(255,122,42,0.78)';
        for (let k = 0; k < 4; k++) { const fp = p3((k - 1.5) * 0.35, th + 0.15, (k % 2 ? 0.2 : -0.2)); if (fp) ctx.fillRect(fp.x - h * 0.1, fp.y - h * 0.45, h * 0.2, h * 0.45); }
      }
    } else if (e.id === 'ladders' || e.id === 'crow') {
      const topFwd = e.done ? 0.85 : 0.45;
      for (const sr of [-0.32, 0.32]) segLine(p3(-0.7, 0, sr), p3(topFwd, 2.35, sr), Math.max(1, h * 0.08), wood);
      for (let k = 1; k < 7; k++) {
        const t = k / 7;
        segLine(p3(-0.7 + (topFwd + 0.7) * t, 2.35 * t, -0.32), p3(-0.7 + (topFwd + 0.7) * t, 2.35 * t, 0.32), Math.max(1, h * 0.06), wood);
      }
      if (e.id === 'crow') segLine(p3(-0.3, 1.8, 0), p3(1.1, 2.5, 0), lw, '#b6894a');
    } else if (e.id === 'onager' || e.id === 'mangonel' || e.id === 'trebuchet' || e.id === 'firepot') {
      const big = e.id === 'trebuchet' ? 1.45 : (e.id === 'mangonel' ? 0.85 : 1.0);
      const cw = 0.62 * big, cl = 1.05 * big;
      poly([p3(-cl, 0.24, -cw), p3(cl, 0.24, -cw), p3(cl, 0.5, cw), p3(-cl, 0.5, cw)], timberDark, wood);
      segLine(p3(-0.2, 0.38, -cw), p3(0, 1.65 * big, -cw * 0.35), lw, wood);
      segLine(p3(-0.2, 0.38, cw), p3(0, 1.65 * big, cw * 0.35), lw, wood);
      const cocked = (e.reload || 0) > 0.5;
      const armAng = cocked ? -0.5 : 0.7;
      const tipF = Math.sin(armAng) * 1.9 * big;
      const tipU = 0.55 + Math.cos(armAng) * 2.1 * big;
      const pivot = p3(0, 0.55 * big, 0), tip = p3(tipF, tipU, 0);
      segLine(pivot, tip, Math.max(1.5, lw * 1.15), wood);
      if (tip) {
        ctx.fillStyle = e.id === 'firepot' ? '#ff6a28' : iron;
        ctx.beginPath(); ctx.arc(tip.x, tip.y, Math.max(2, h * 0.16 * big), 0, Math.PI * 2); ctx.fill();
      }
      if (e.id === 'trebuchet') {
        const cwBox = p3(0.42, 1.25 * big, 0);
        if (cwBox) { ctx.fillStyle = '#4a321d'; ctx.fillRect(cwBox.x - h * 0.2, cwBox.y - h * 0.16, h * 0.4, h * 0.32); }
      }
      for (const sf of [-cl * 0.7, cl * 0.7]) for (const sr of [-cw, cw]) {
        const w = p3(sf, 0.18, sr);
        if (w) { ctx.fillStyle = wood; ctx.beginPath(); ctx.arc(w.x, w.y, Math.max(1.5, h * 0.15), 0, Math.PI * 2); ctx.fill(); }
      }
    } else if (e.id === 'ballista' || e.id === 'springald') {
      const base = p3(0, 0, 0), topP = p3(0, 1.15, 0);
      segLine(base, topP, Math.max(1.5, lw * 1.1), timberDark);
      const tail = p3(-0.95, 1.15, 0), nose = p3(1.15, 1.25, 0);
      segLine(tail, nose, Math.max(1.5, lw * 1.2), wood);
      const lArm = p3(0.85, 1.22, -0.95), rArm = p3(0.85, 1.22, 0.95), notch = p3(-0.35, 1.18, 0);
      segLine(lArm, p3(0.95, 1.03, 0), lw, wood);
      segLine(p3(0.95, 1.03, 0), rArm, lw, wood);
      segLine(lArm, notch, Math.max(1, h * 0.04), rope);
      segLine(rArm, notch, Math.max(1, h * 0.04), rope);
    } else if (e.id === 'bombard') {
      poly([p3(-1.1, 0.1, -0.55), p3(1.0, 0.1, -0.55), p3(1.0, 0.38, 0.55), p3(-1.1, 0.38, 0.55)], wood, timberDark);
      segLine(p3(-0.7, 0.5, 0), p3(1.3, 1.05, 0), Math.max(3, h * 0.38), '#323840');
      segLine(p3(-0.7, 0.5, 0), p3(0.4, 0.8, 0), Math.max(3.5, h * 0.44), '#555e68');
    } else if (e.id === 'bore') {
      segLine(p3(-1.2, 0.5, 0), p3(1.5, 0.55, 0), Math.max(2, h * 0.2), wood);
      segLine(p3(1.3, 0.55, 0), p3(1.75, 0.55, 0), Math.max(2.5, h * 0.24), iron);
    } else if (e.id === 'sappers' || e.id === 'mine') {
      segLine(p3(-0.8, 0.05, -0.5), p3(0.9, 0.05, 0), Math.max(2, h * 0.14), '#4c3824');
      segLine(p3(-0.8, 0.05, 0.5), p3(0.9, 0.05, 0), Math.max(2, h * 0.14), '#4c3824');
      if (e.id === 'mine') {
        const m = p3(0.2, 0.35, 0);
        if (m) { ctx.fillStyle = '#1f1814'; ctx.beginPath(); ctx.arc(m.x, m.y, Math.max(2.5, h * 0.28), 0, Math.PI * 2); ctx.fill(); }
      }
    } else if (e.id === 'fascines') {
      for (const sr of [-0.3, 0, 0.3]) segLine(p3(0.3, 0.2, sr - 0.1), p3(0.3, 0.2, sr + 0.1), Math.max(2, h * 0.18), '#7a6236');
    } else if (e.id === 'mantlet') {
      poly([p3(0.55, 0.05, -0.95), p3(0.55, 0.05, 0.95), p3(0.35, 1.35, 0.95), p3(0.35, 1.35, -0.95)], wood, iron);
    } else if (!ARSENAL.paintArsenalEngine(ctx, e, S, bf, at, p3, manH)) {
      poly([p3(-0.8, 0.15, -0.5), p3(0.9, 0.15, -0.5), p3(0.9, 0.6, 0.5), p3(-0.8, 0.6, 0.5)], timberDark, wood);
      segLine(p3(0, 0.55, 0), p3(1.3, 0.9, 0), Math.max(2, lw * 1.1), '#9fd8ff');
    }
    drawn++;
  }
  return drawn;
}

export function selfCheck() {
  const p = [];
  if (Object.keys(NEW_ENGINES).length !== 12) p.push('the new train is not twelve engines');
  const t = extraTrain({ level: 3, kind: { stuff: 'stone', moat: true, detail: { ditch: true, water: true } }, attackerIsYou: true, rung: 5 });
  for (const id of ['sappers', 'mine', 'bore', 'fascines', 'crow', 'sow', 'mantlet', 'trebuchet', 'bombard', 'springald']) if (!(t[id] > 0)) p.push(`a great siege of a moated stone fort brings no ${id}`);
  if (extraTrain({ level: 1, kind: { stuff: 'timber' } }).firepot !== 1) p.push('a timber fort draws no fire-pots');
  const segs = [0, 1, 2].map((i) => ({ i, x0: i * 4, x1: i * 4 + 4, hp: 50, hp0: 50 }));
  const S = { s: 1, walls: { stuff: 'stone' }, segs, engines: [], saps: [], planeId: 'material', moat: null };
  const said = [];
  const c = { siege: S, seg: segs[1], u: { men0: 100, men: 100 }, step: 0.5, strength: 1, L: { wallTake: 1 }, near: false, kill: () => {}, say: (k) => said.push(k), segs, def: [], wallAt: () => 8 };
  const mine = { id: 'mine', seg: 1 };
  for (let k = 0; k < 120 && !mine.done; k++) work(mine, c);
  if (!segs[1].breached || !(segs[0].breached || segs[2].breached) || !said.includes('blast:1')) p.push('the powder mine did not bring down two courses');
  const segs2 = [{ i: 0, x0: 0, x1: 4, hp: 50, hp0: 50 }];
  const S2 = { s: 1, walls: { stuff: 'stone' }, segs: segs2, engines: [], saps: [], planeId: 'frost', moat: null };
  const sap = { id: 'sappers', seg: 0 };
  work(sap, Object.assign({}, c, { siege: S2, seg: segs2[0], segs: segs2 }));
  if (!sap.done || segs2[0].breached) p.push('sappers dug on a static plane');
  const S3 = { s: 1, walls: { stuff: 'timber' }, segs: [{ i: 0, hp: 10, hp0: 10 }] };
  setFire(S3, S3.segs[0], 14); for (let k = 0; k < 200; k++) burnTick(S3, 0.1, () => {});
  if (!S3.segs[0].breached) p.push('a burning timber course did not fall');
  const aimRam = engineAim({ s: 1, gate: { x: 0 }, wallZ: () => 8 }, { id: 'ram', x: 0, z: -4 });
  if (!(aimRam[1] > 0.99 && Math.abs(aimRam[0]) < 1e-6)) p.push(`ram does not aim at the gate: ${aimRam}`);
  const aimFlank = engineAim({ s: 1, segs: [{ i: 0, x0: 10, x1: 14 }], wallZ: () => 8 }, { id: 'onager', x: 0, z: -4, seg: 0 });
  if (!(aimFlank[0] > 0.6 && aimFlank[1] > 0.6)) p.push(`flank engine aim wrong: ${aimFlank}`);
  const aimDef = engineAim({ s: 1, wallZ: () => 8 }, { id: 'onager', x: 0, z: 8, friendly: true });
  const aimDefL = engineAim({ s: -1, wallZ: () => 8 }, { id: 'ballista', x: 0, z: -8, friendly: true });
  if (!(aimDef[1] === -1 && aimDefL[1] === 1)) p.push(`defender engine faces inward: ${aimDef} / ${aimDefL}`);
  return p;
}
