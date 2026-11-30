// tools/v1220_harness.mjs - V1220 (12.20, Claude Opus 5.5) gates. Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1220_harness.mjs
// V1220_CONFORM - THE FORT THAT HUGS THE HILL (live/src/fortconform.js), on the REAL makeSiege / wallAt / makeField / advanceTactical:
// 0. the self-checks (fortconform, siege)
// 1. a FLAT field: all 139 kinds' sieges are JSON-identical with CONFORM on and off, and the ground is untouched
// 2. the SEAT: on a hill beside the fort, a summit kind's plaza takes the height, a contour kind's inside stands above its approach,
//    a plain kind takes flatter ground
// 3. the HUG: siege.wallAt adds exactly fortconform.hugAt; the hugged front lies on its contour (the gate's height) within half a band
// 4. the CLIFF: courses on a cliff are marked, hp x CLIFF_HP, and no ladder or tower is posted to one
// 5. the NECK DITCH: a spur kind cuts it into the height field; sites.terrainPace and battlefield.slopeFactor slow a company in it
// 6. STRONGER AS HISTORY (Douglas 2026-11-14): the same assault on the same hill, CONFORM off vs on, fixed seeds - measured, reported
// 7. the real March: sieges opened by the real game on booted worlds conform by their kinds and fight without a throw (a census)
import { installDom, pressKey } from './domstub.mjs';
installDom();
const SIEGE = await import('../live/src/siege.js');
const BF = await import('../live/src/battlefield.js');
const CONFORM = await import('../live/src/fortconform.js');
const SLOPES = await import('../live/src/slopes.js');
const { levelsFor } = await import('../live/src/contours.js');
const { FORTIFICATIONS, siegeTraits } = await import('../live/src/fortcraft.js');
const { terrainPace } = await import('../live/src/sites.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1220 harness');

const G = (fn) => ({ source: 'test', label: 'test ground', at: (x, z) => ({ h: fn(x, z), water: false, wood: false, road: false }) });
const FLAT = G(() => 0.4);
const HILL = G((x, z) => 0.2 + 0.6 * Math.exp(-((x - 6) ** 2 + (z - 20) ** 2) / 260));
const mk = (side, i, x, z, men, extra = {}) => Object.assign({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.6 }, fig: { name: 'men', men }, order: 'hold', frontW: 4 }, extra);
const field = (ground) => {
  const left = [mk('left', 0, -6, -30, 400), mk('left', 2, 6, -30, 300)], right = [mk('right', 1, 0, 30, 100)];
  return { seed: 7, g: { extentX: 24, lineZ: 15, relief: 1.7, contact: 2.4 }, left, right, units: left.concat(right), corpses: [], tacticalTime: 0, siegeOpts: {}, ground };
};
const KINDS = FORTIFICATIONS.map((f) => siegeTraits(f));
const besiege = (ground, K, on, engines = { ram: 1, ladders: 2, tower: 1 }) => {
  CONFORM.setConform(on);
  try { const bf = field(ground); const S = SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines, kind: K, limit: 9999 }); return { bf, S }; }
  finally { CONFORM.setConform(true); }
};

// 0
{ const a = CONFORM.selfCheck(), b = SIEGE.selfCheck(); if (a.length || b.length) fail('0 self', a.concat(b).join('; ')); else ok('0 fortconform.selfCheck and siege.selfCheck clean'); }

// 1
{
  // V1221_ISOLATE - 12.21 digs a plan's ditch whatever CONFORM says (fortwater.js, gated in v1221 gate 7); this gate is CONFORM's flat identity
  const WATER = await import('../live/src/fortwater.js'); WATER.setWater(false);
  let same = 0; const diff = [];
  for (const K of KINDS) {
    const off = besiege(FLAT, K, false), on = besiege(FLAT, K, true);
    if (JSON.stringify(off.S) === JSON.stringify(on.S) && on.bf.ground === FLAT && !on.S.conform && !on.S.hug) same++; else diff.push(K.id);
  }
  WATER.setWater(true);
  if (!diff.length && same === KINDS.length) ok(`1 a flat field: all ${same} kinds' sieges identical with CONFORM on and off; the ground untouched`);
  else fail('1 flat', `${diff.length} changed: ${diff.slice(0, 8).join(', ')}`);
}

// 2
{
  const K = (id) => KINDS.find((k) => k.id === id);
  const H = (bf, x, z) => SLOPES.heightOf(bf, x, z);
  const sm = { off: besiege(HILL, K('motte'), false), on: besiege(HILL, K('motte'), true) };
  const plz = (r) => H(r.bf, r.S.plaza.x, r.S.plaza.z);
  // the fort's OWN inside: its enclosure's depth and 0.85 of its width (the ground a contour fort cuts off - not an arbitrary front strip)
  const ins = (r) => { const s = r.S.s, WZ = s * r.S.z, D = r.S.enclosure ? r.S.enclosure.depth : 14, X = r.S.X * 0.85; let a = 0, n = 0; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 5; j++) { a += H(r.bf, -X + (2 * X * i) / 8, s * (WZ + 2 + ((D - 3) * j) / 5)); n++; } return a / n; };
  const out = (r) => { const s = r.S.s, WZ = s * r.S.z; let a = 0, n = 0; for (let x = -16; x <= 16; x += 4) for (let u = WZ - 12; u <= WZ - 3; u += 3) { a += H(r.bf, x, s * u); n++; } return a / n; };
  const ct = { off: besiege(HILL, K('hillfort'), false), on: besiege(HILL, K('hillfort'), true) };
  const sdOf = (r) => { const v = []; const s = r.S.s, WZ = s * r.S.z; for (let x = -20; x <= 20; x += 4) for (let u = WZ; u <= WZ + 14; u += 2) v.push(H(r.bf, x, s * u)); const m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); };
  const SHELF = G((x, z) => 0.2 + 0.03 * Math.max(0, x + 4));   // level ground to the west, a rise to the east: a plain kind takes the level
  const pl = { off: besiege(SHELF, K('castrum'), false), on: besiege(SHELF, K('castrum'), true) };
  const said = sm.on.S.lines.some((l) => l.startsWith('THE FORT TAKES ITS GROUND (summit)'));
  if (plz(sm.on) > plz(sm.off) + 0.1 && (ins(ct.on) - out(ct.on)) > (ins(ct.off) - out(ct.off)) + 0.05 && sdOf(pl.on) < sdOf(pl.off) && said)
    ok(`2 the seat on a hill beside the fort: a motte's plaza ${plz(sm.off).toFixed(2)} -> ${plz(sm.on).toFixed(2)} high (moved ${sm.on.S.conform.ox}, ${sm.on.S.conform.oz}); a hillfort's inside over its approach ${(ins(ct.off) - out(ct.off)).toFixed(2)} -> ${(ins(ct.on) - out(ct.on)).toFixed(2)}; a castrum's ground sd ${sdOf(pl.off).toFixed(3)} -> ${sdOf(pl.on).toFixed(3)}; the card says "${sm.on.S.lines.find((l) => l.startsWith('THE FORT TAKES'))}"`);
  else fail('2 seat', `motte ${plz(sm.off)} -> ${plz(sm.on)}; hillfort ${ins(ct.off) - out(ct.off)} -> ${ins(ct.on) - out(ct.on)}; castrum ${sdOf(pl.off)} -> ${sdOf(pl.on)}; said ${said}`);
}

// 3
{
  const K = KINDS.find((k) => k.id === 'hillfort');
  const { bf, S } = besiege(HILL, K, true);
  let wired = S.hug ? 0 : -1, worst = 0;
  if (S.hug) for (let x = -S.X; x <= S.X; x += 1.7) {
    const w1 = SIEGE.wallAt(S, x); const h = S.hug; S.hug = null; const w0 = SIEGE.wallAt(S, x); S.hug = h;
    worst = Math.max(worst, Math.abs(w1 - w0 - CONFORM.hugAt(h, x))); wired++;
  }
  let lo = Infinity, hi = -Infinity; for (let x = -24; x <= 24; x += 2) for (let z = -30; z <= 30; z += 2) { const v = SLOPES.heightOf(bf, x, z); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const L = levelsFor(lo, hi), band = L.length > 1 ? L[1].h - L[0].h : (hi - lo);
  const s = S.s, WZ = s * S.z, h0 = SLOPES.heightOf(bf, S.gate.x, s * WZ);
  let free = 0, on = 0;
  for (let k = 0; k <= CONFORM.HUG_N; k++) {
    const x = -S.X + (2 * S.X * k) / CONFORM.HUG_N, off = S.hug ? S.hug.off[k] : 0;
    if (Math.abs(off) >= CONFORM.HUG - 0.15) continue;   // a clamped column: its contour runs further than the hug may sway
    free++; if (Math.abs(SLOPES.heightOf(bf, x, s * (WZ + off)) - h0) <= band / 2) on++;
  }
  if (wired > 0 && worst < 1e-9 && free > 0 && on / free >= 0.9)
    ok(`3 the hug: wallAt adds exactly hugAt (${wired} points); ${on}/${free} free columns lie on the gate's contour within half a band (${(band / 2).toFixed(3)}); ${CONFORM.HUG_N + 1 - free} clamped at +-${CONFORM.HUG}`);
  else fail('3 hug', `wired ${wired} worst ${worst} on ${on}/${free} band ${band}`);
}

// 3b. V1220_RIDGE - a ridge kind's front rides a WINDING crest: it turns where the ridge turns (the chain along the ridge)
{
  const crest = (x) => 9 + 1.5 * Math.sin(x / 8);
  const RIDGE = G((x, z) => 0.2 + 0.7 * Math.exp(-((z - crest(x)) ** 2) / 6));
  const K = KINDS.find((k) => k.id === 'greatwall');
  const { bf, S } = besiege(RIDGE, K, true);
  const c = S.conform || {}, s = S.s;
  let near = 0, n = 0;
  const offs = S.hug ? S.hug.off : [];
  for (let k = 0; k <= CONFORM.HUG_N; k++) {
    const x = -S.X + (2 * S.X * k) / CONFORM.HUG_N, zf = SIEGE.wallAt(S, x);
    let bu = zf, bh = -Infinity; for (let u = zf - 3; u <= zf + 3; u += 0.05) { const h = SLOPES.heightOf(bf, x, s * u); if (h > bh) { bh = h; bu = u; } }
    n++; if (Math.abs(bu - zf) <= 0.5) near++;
  }
  const turn = offs.length ? Math.max(...offs) - Math.min(...offs) : 0;
  if (c.cls === 'ridge' && near / n >= 0.9 && turn >= 1.5) ok(`3b the Great Wall rides a winding crest: ${near}/${n} columns of its front within 0.5 of the crest; the front turns ${turn.toFixed(2)} where the ridge turns (seat ${c.ox}, ${c.oz})`);
  else fail('3b ridge', `cls ${c.cls} near ${near}/${n} turn ${turn} seat ${c.ox},${c.oz}`);
}

// 4
{
  const CLIFFG = G((x, z) => (x < -4 ? (z > 9 ? 0.95 : 0.2) : 0.3));   // a step of 0.75 raw (1.28 at relief 1.7) on the west half
  const K = KINDS.find((k) => k.id === 'hillfort');   // a kind that brings ladders (the plateau kind is noLadders)
  const { S } = besiege(CLIFFG, K, true, { ram: 1, ladders: 3, tower: 1 });
  const cl = S.segs.filter((g) => g.cliff), plain = S.segs.filter((g) => !g.cliff && !g.gate);
  const posted = S.engines.filter((e) => e.id === 'ladders' || e.id === 'tower').map((e) => S.segs[e.seg]);
  const hpOk = cl.every((g) => g.hp === Math.round(S.walls.segHp * CONFORM.CLIFF_HP));
  if (cl.length && plain.length && posted.length && posted.every((g) => !g.cliff) && hpOk && S.lines.some((l) => /on a cliff/.test(l)))
    ok(`4 the cliff is the wall: ${cl.length} course(s) on the cliff at ${cl[0].hp} hp (others ${S.walls.segHp}); ${posted.length} ladder/tower part(ies) posted, none to a cliff`);
  else fail('4 cliff', `cliffs ${cl.length} plain ${plain.length} posted ${JSON.stringify(posted.map((g) => g && g.i))} hpOk ${hpOk}`);
}

// 5
{
  const SPUR = G((x, z) => 0.2 + 0.7 * Math.exp(-(x * x) / 90) * (z > -10 ? 1 : Math.exp(-((z + 10) ** 2) / 40)));
  const K = KINDS.find((k) => k.id === 'promontory');
  const on = besiege(SPUR, K, true), off = besiege(SPUR, K, false);
  const nk = on.S.conform && on.S.conform.ditch;
  if (!nk) fail('5 ditch', 'no ditch: ' + JSON.stringify(on.S.conform));
  else {
    const z = on.S.s * (nk.u0 + nk.u1) / 2, x = nk.x;
    const c = on.bf.ground.at(x, z), c0 = off.bf.ground.at(x - on.S.conform.ox, z - on.S.conform.oz);
    const u = mk('left', 5, x, z, 200), heading = 0;
    const pOn = BF.slopeFactor(on.bf, u, heading), pOff = BF.slopeFactor(Object.assign({}, on.bf, { ground: off.bf.ground }), Object.assign({}, u, { ax: x - on.S.conform.ox, az: z - on.S.conform.oz }), heading);
    if (c.ditch && Math.abs(terrainPace(c) - CONFORM.DITCH_PACE) < 1e-9 && c.h < c0.h && pOn < pOff && on.S.lines.some((l) => /neck ditch/.test(l)))
      ok(`5 the neck ditch across a spur's level approach (x ${nk.x}, width ${nk.w}): the ground ${c0.h.toFixed(2)} -> ${c.h.toFixed(2)}, pace x${terrainPace(c)}; a company in it climbs out at x${pOn.toFixed(2)} (x${pOff.toFixed(2)} without)`);
    else fail('5 ditch', `ditch ${c.ditch} pace ${terrainPace(c)} h ${c.h} vs ${c0.h} slope ${pOn} vs ${pOff}`);
  }
}

// 6
{
  // the CONTESTED assault (measured, _out/v1220/measure_v1220.mjs B): 6 companies of 220 take the motte with CONFORM off; 4 never do
  const scene = () => ({ kind: 'host', scale: 'company', left: Array.from({ length: 6 }, () => ({ men: 220, name: 'foot', job: 'foot' })), right: [0, 1].map(() => ({ men: 160, name: 'foot', job: 'foot' })) });
  const K = KINDS.find((k) => k.id === 'motte');
  const assault = (seed, on) => {
    CONFORM.setConform(on); SIEGE.setEngineSense(false);   // V1237_H1220 - gate 6 measures the hill seat, not 12.37's engine sense (H14, measured: sense off alone restores it)
    try {
      const bf = BF.makeField(scene(), seed, HILL); bf.autoAdvance = true; bf.g.attrition = true;
      const S = SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 1, ladders: 2, tower: 1 }, kind: K, limit: 300 });
      const men0 = bf.left.reduce((a, u) => a + (u.men | 0), 0);
      let t = 0; while (!S.result && !bf.resolved && t < 320) { SIEGE.before(bf); BF.advanceTactical(bf, 0.05); SIEGE.tick(bf, 0.05); t += 0.05; }
      const r = SIEGE.result(bf) || 'none';
      return { r, t: Math.round(t), lost: men0 - bf.left.reduce((a, u) => a + (u.men | 0), 0), cls: S.conform ? S.conform.cls : null };
    } finally { CONFORM.setConform(true); SIEGE.setEngineSense(true); }   // V1237_H1220
  };
  const seeds = [9001, 350311, 4242, 1220, 777, 31337];
  const off = seeds.map((s) => assault(s, false)), on = seeds.map((s) => assault(s, true));
  const taken = (a) => a.filter((r) => r.r === 'taken'), tTake = (a) => (taken(a).length ? taken(a).reduce((x, r) => x + r.t, 0) / taken(a).length : Infinity);
  const held = (a) => a.filter((r) => r.r === 'held').length, lost = (a) => Math.round(a.reduce((x, r) => x + r.lost, 0) / a.length), tm = (a) => Math.round(a.reduce((x, r) => x + r.t, 0) / a.length);
  const line = `off: taken ${taken(off).length}/${seeds.length} (at ${Math.round(tTake(off))} s), attackers lost ${lost(off)} men; ON (the motte on its hill): taken ${taken(on).length}/${seeds.length}${taken(on).length ? ` (at ${Math.round(tTake(on))} s)` : ''}, attackers lost ${lost(on)} men`;
  console.log('      6 per seed off ' + JSON.stringify(off.map((r) => [r.r, r.t, r.lost])) + ' on ' + JSON.stringify(on.map((r) => [r.r, r.t, r.lost])));
  if (on.every((r) => r.cls === 'summit') && taken(off).length > 0 && (taken(on).length < taken(off).length || (taken(on).length === taken(off).length && tTake(on) > tTake(off) + 5))) ok(`6 stronger as history, measured on a contested assault: ${line}`);
  else fail('6 stronger', line);
}

// 7
{
  const { Game } = await import('../live/src/game.js');
  const { MOUNTS, PLANES } = await import('../live/src/data.js');
  const { regionsOf } = await import('../live/src/reach.js');
  const { claimParcel } = await import('../live/src/ascent.js');
  const dom = globalThis.__riderDom;
  const boot = (seed) => {
    dom.resetListeners();
    const g = new Game(dom.canvas); g.loop = () => {}; g.render = () => {};
    g.runSeed = seed >>> 0; g.newRun(MOUNTS[0], { seed: g.runSeed });
    let k = 0; while (g.state === 'booting' && k++ < 400) g.tickBoot();
    k = 0; while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
    g.cutscene = null;
    claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null); g.greatGame.seatPlayer(g.ascent); g.ascent.rung = 3; g.movesMade = 600;
    for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
    g.state = 'march';
    return g;
  };
  const census = {}; let opened = 0, threw = 0, conformed = 0, cliffs = 0, ditches = 0, sites = 0;
  for (const seed of [9001, 350311]) {
    const g = boot(seed); const m = g.march; const lord = g.greatGame.lords.find((l) => l && !l.isPlayer);
    const spots = [];
    for (let y = 2; y < m.h - 2 && spots.length < 6; y += Math.max(1, Math.floor(m.h / 7))) spots.push({ x: Math.min(m.w - 3, 3 + spots.length * Math.max(1, Math.floor(m.w / 7))), y });
    for (const at of spots) {
      try {
        if (!g.openSiege({ attackerIsYou: true, lord, level: 2, at, name: 'the census fort' })) continue;
        const bf = g.cut3d.bf, S = bf.siege; opened++;
        if (S.site) sites++;
        const c = S.conform; const key = c ? c.cls : (S.site ? 'site' : 'unconformed');
        census[key] = (census[key] || 0) + 1; if (c) { conformed++; cliffs += c.cliffs; if (c.ditch) ditches++; }
        g.beginGreatField(); for (let k = 0; k < 200 && !S.result; k++) { SIEGE.before(bf); BF.advanceTactical(bf, 0.05); SIEGE.tick(bf, 0.05); }
        g.combatLeave();
      } catch (e) { threw++; console.log('      7 threw: ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); try { g.combatLeave(); } catch (_) { /* already out */ } }
    }
  }
  if (opened >= 6 && !threw) ok(`7 the real March (seeds 9001, 350311): ${opened} sieges opened by the game, ${conformed} conformed to their ground ${JSON.stringify(census)}; ${cliffs} cliff courses, ${ditches} neck ditch(es); 10 s of each fought without a throw`);
  else fail('7 census', `opened ${opened} threw ${threw} ${JSON.stringify(census)}`);
}

// 8. V1220_SHRINE_FOE (Douglas 2026-11-14): a shrine razed on an OPEN field insults the ground's house only if you were its foe
{
  const CIVIL = await import('../live/src/civilbuildings.js');
  const cq = CIVIL.consequencesOf({ razed: ['civil-shrine'] });
  const varr = () => ({ id: 'L1', name: 'House Varr', favour: 3, power: 20, essenceBank: 10 });
  const run = (foeName) => { const L = varr(), ground = { who: 'lord', lord: L, how: 'town' }; const p = CIVIL.book(cq, CIVIL.payerOf(null, ground, [L]), { essence: 9, ascent: {} }, CIVIL.foeOnItsGround(ground, foeName)); return { favour: L.favour, insult: p.insult }; };
  const foe = run('House Varr'), byId = run('L1'), other = run('House Ost'), none = run(null);
  const src = (await import('node:fs')).readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
  if (foe.favour === 1 && byId.favour === 1 && other.favour === 3 && none.favour === 3 && !CIVIL.foeOnItsGround({ who: 'you' }, 'House Varr') && src.includes('CIVIL.foeOnItsGround(ground, foeName)'))
    ok(`8 a shrine burnt on House Varr's ground: fighting House Varr there costs 2 favour (by name or id); fighting House Ost there, defending it, or your own ground - none`);
  else fail('8 shrine foe', JSON.stringify({ foe, byId, other, none }));
}

console.log(bad ? `v1220 FAILED ${bad} / OK ${okN}` : `v1220 OK ${okN}`);
process.exit(bad ? 1 : 0);
