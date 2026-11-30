// tools/v1221_harness.mjs - V1221 (12.21, Claude Opus 5.5) gates. Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1221_harness.mjs
// V1221_FIELD_MOUNTS - Aura's 3D mounts off the 80 panes, on the Great Field (live/src/fieldmounts.js, mountpalette.js):
// 1. the palette: one row for each of the 80 panes (mountcards.RASTER), coat and accent as #rrggbb
// 2. every one of the 80 rides a body (its own, else its class kit) with a tint from its pane; a per-mount body draws untinted; the
//    companies ride their sprite family's class in a natural coat
// 3. the seat: on a ready painter the mount stands at the man's feet, Aura's troop-horse rider sits at 0.74 of it in the unit's livery
//    (a heraldic tincture object read as heraldry reads it), the decal on the mount's back line; a ghost mount at GHOST_ALPHA
// 4. loading: until BOTH bodies are loaded paintMan draws nothing (the field's sprite stands) and asks for both
// 5. the field painter: the hook stands between the sprite sheet and its blit; both liveries go through cssOf (V1221_LIVERY_CSS)
import fs from 'node:fs';
const FM = await import('../live/src/fieldmounts.js');
const TRUEB = await import('../live/src/truebodies.js');   // V1230_TRUE_BODIES
const { MOUNT_PALETTE, COUNT } = await import('../live/src/mountpalette.js');
const { RASTER } = await import('../live/src/mountcards.js');
const { MOUNTS } = await import('../live/src/data.js');
const MM = await import('../live/src/monstermodels.js');
const ARC = await import('../live/src/arcscenes.js');
const FC = await import('../live/src/fortcraft.js');
const KINDS_ALL = FC.FORTIFICATIONS.map((f) => FC.siegeTraits(f));

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1221 harness');
MM.useManifest(JSON.parse(fs.readFileSync(new URL('../live/polyasset/models/models.json', import.meta.url), 'utf8')));
const HEX = /^#[0-9a-f]{6}$/;

// 0
{ const p = FM.selfCheck(); if (p.length) fail('0 self', p.join('; ')); else ok('0 fieldmounts.selfCheck clean'); }

// 1
{
  const ids = [...RASTER], rows = Object.keys(MOUNT_PALETTE);
  const missing = ids.filter((i) => !MOUNT_PALETTE[i]), badHex = rows.filter((i) => !HEX.test(MOUNT_PALETTE[i].coat) || (MOUNT_PALETTE[i].accent !== null && !HEX.test(MOUNT_PALETTE[i].accent)));
  const accents = rows.filter((i) => MOUNT_PALETTE[i].accent).length;
  if (ids.length === 80 && COUNT === 80 && !missing.length && !badHex.length) ok(`1 the palette: all 80 panes sampled (coat + accent; ${accents} with an accent, ${80 - accents} plain-coated) - behemoth ${MOUNT_PALETTE.behemoth.coat} / ${MOUNT_PALETTE.behemoth.accent}`);
  else fail('1 palette', `raster ${ids.length} count ${COUNT} missing ${missing.join(',')} bad ${badHex.join(',')}`);
}

// 2
{
  TRUEB.setTrueBodies(false);   // V1230_TRUE_BODIES - this gate measures 12.21's rule; 12.30's true bodies are gated in v1230 gate 2
  const spec = { mounted: true, key: 'k' };
  const byClass = {}, noBody = [], noTint = [];
  for (const id of RASTER) {
    const m = MOUNTS.find((x) => x.id === id);
    if (!m) { noBody.push(id + '(no MOUNTS row)'); continue; }
    const fm = FM.mountOf({ i: 0 }, spec, m);
    byClass[fm.cls] = (byClass[fm.cls] || 0) + 1;
    if (!fm.body) noBody.push(id);
    const own = fm.body === 'mount-' + id;
    if (!own && !(fm.tint && HEX.test(fm.tint) && fm.pane)) noTint.push(id);
  }
  const uni = FM.mountOf({ i: 0 }, spec, MOUNTS.find((x) => x.id === 'unicorn'));
  const beh = FM.mountOf({ i: 0 }, spec, MOUNTS.find((x) => x.id === 'behemoth'));
  const co = FM.mountOf({ i: 3 }, { mounted: true, mount: 'horse', key: 'h' }), wolf = FM.mountOf({ i: 1 }, { mounted: true, mount: 'wolf', key: 'w' });
  const behOk = beh.body === ARC.bodyFor(ARC.classOf(MOUNTS.find((x) => x.id === 'behemoth')), 'behemoth') && beh.tint === FM.tintOf(MOUNT_PALETTE.behemoth.coat) && beh.accent === MOUNT_PALETTE.behemoth.accent;
  if (!noBody.length && !noTint.length && uni.body === 'mount-unicorn' && uni.tint === null && uni.touches.horn && behOk && co.cls === 'horse' && co.tint === FM.COATS[3] && wolf.cls === 'beast')
    ok(`2 all 80 ride a body tinted from their pane ${JSON.stringify(byClass)}; the behemoth on ${beh.body} at ${beh.tint} (accent ${beh.accent}); the unicorn on its own body, untinted, horned; a company horse in ${co.tint}; wolf riders on the beast kit`);
  else fail('2 bodies', `noBody ${noBody.join(',')} noTint ${noTint.join(',')} uni ${JSON.stringify(uni)} beh ${JSON.stringify(beh)} co ${JSON.stringify(co)} wolf ${wolf.cls}`);
  TRUEB.setTrueBodies(true);   // V1230_TRUE_BODIES
}

// 3
{
  const calls = [];
  const fake = { isReady: () => true, loaded: () => true, entryFor: (id) => MM.entryFor(id), paintCore: (c, id, x, y, H, o) => { calls.push({ id, x, y, H, o }); return true; } };
  const ops = [];
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { ops.push(k); }), set: (t, k, v) => { t[k] = v; return true; } });
  const night = MOUNTS.find((x) => x.id === 'nightmare');
  const fm = FM.mountOf({ i: 0, dir: 1 }, { mounted: true, key: 'n' }, night);
  const drew = FM.paintMan(ctx, fake, fm, 300, 400, 20, { heading: 0, pitch: 0.6 }, { dir: 1 }, { hex: '#2A4D8F', fur: false });
  const tall = (MM.entryFor(fm.body) || {}).height || 1.6, Hm = 20 * tall, Hr = Hm * FM.RIDER_OF_MOUNT;
  const m = calls[0], r = calls[1];
  const seatOk = m && r && m.id === fm.body && m.y === 400 && Math.abs(m.H - Hm) < 1e-9 && r.id === FM.RIDER_ID && Math.abs(r.y - (400 - FM.SEAT * Hm + FM.HANG * Hr)) < 1e-9 && Math.abs(r.H - Hr) < 1e-9;
  const flames = ops.filter((o) => o === 'quadraticCurveTo').length;
  const ghost = { ...fm, touches: { ghost: true } }; calls.length = 0;
  FM.paintMan(ctx, fake, ghost, 0, 0, 10, {}, { dir: 1 }, '#ffffff');
  if (drew && seatOk && r.o.tint === '#2a4d8f' && fm.touches.flame && flames === 3 && calls[0].o.alpha === FM.GHOST_ALPHA)
    ok(`3 the seat: the nightmare (${fm.body}, ${tall} men) at the man's feet, Aura's troop-horse rider hips at ${FM.SEAT} of it, feet hanging ${FM.HANG.toFixed(3)} of his ${Hr.toFixed(1)} px, in the livery's tincture ${r.o.tint}; three flame tongues on its back line; a ghost at alpha ${FM.GHOST_ALPHA}`);
  else fail('3 seat', `drew ${drew} seatOk ${seatOk} tint ${r && r.o.tint} flame ${fm.touches.flame} tongues ${flames} ghost ${calls[0] && calls[0].o.alpha}`);
}

// 4
{
  const asked = [];
  const half = { isReady: () => true, loaded: (id) => { asked.push(id); return id !== FM.RIDER_ID; }, entryFor: () => ({ height: 1.6 }), paintCore: () => { throw new Error('drew while loading'); } };
  const ctx = new Proxy({}, { get: () => () => {}, set: () => true });
  const fm = FM.mountOf({ i: 0 }, { mounted: true, mount: 'horse', key: 'h2' });
  let drew = null; try { drew = FM.paintMan(ctx, half, Object.assign({}, fm, { body: fm.body || 'mount-horse' }), 0, 0, 10, {}, {}, '#ffffff'); } catch (e) { drew = 'threw: ' + e.message; }
  if (drew === false && asked.includes(FM.RIDER_ID) && asked.length === 2) ok('4 loading: with the rider not yet in, nothing is drawn (the sprite stands) and both bodies were asked for');
  else fail('4 loading', `drew ${drew} asked ${JSON.stringify(asked)}`);
}

// 5
{
  const src = fs.readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
  const iSheet = src.indexOf('const sheet = this.sheetForUnit(u, livery1, livery2, unitArms);'), iHook = src.indexOf('FIELDMOUNTS.paintMan(ctx, MODELS, fm, px, py, hPx, c3.cam, u, livery1', iSheet), iBlit = src.indexOf('SPRITES.blitMan(ctx, sheet, cell, px, py, hPx)', iSheet);
  const liv = src.includes('const livery1 = FIELDMOUNTS.cssOf(') && src.includes('const livery2 = FIELDMOUNTS.cssOf(');
  if (iSheet > 0 && iHook > iSheet && iBlit > iHook && liv) ok('5 the field painter: a horseman takes the 3D path between his sheet and its blit (the sprite the fallback); both liveries read through cssOf');
  else fail('5 wiring', `sheet ${iSheet} hook ${iHook} blit ${iBlit} liveries ${liv}`);
}

// V1221_WATER - the moat where water can reach (live/src/fortwater.js), on the REAL makeSiege / terrainPace / slopeFactor:
// 6. a moat kind beside a river is WET (waded, sites.PACE.wade); the same kind on dry ground is a DRY ditch (scrambled) and the card says
//    so; the gate's causeway stays whole; the painter's glyph follows the real state
// 7. a planned-dry ditch is dug dry; a kind with no ditch, or setWater(false), leaves the ground and the siege untouched
// 8. the moat in a fight, measured: the same assault on a wasserburg (a water kind: no seat) with its moat dug and without, fixed seeds
{
  const SIEGE = await import('../live/src/siege.js');
  const BF = await import('../live/src/battlefield.js');
  const W = await import('../live/src/fortwater.js');
  const { FORTIFICATIONS, siegeTraits } = await import('../live/src/fortcraft.js');
  const { terrainPace, PACE } = await import('../live/src/sites.js');
  const CONFORM = await import('../live/src/fortconform.js');
  const K = (id) => siegeTraits(FORTIFICATIONS.find((f) => f.id === id));
  const G = (fn, wet) => ({ source: 'test', label: 'test', at: (x, z) => ({ h: fn(x, z), water: !!(wet && wet(x, z)), wood: false, road: false }) });
  const FLAT = G(() => 0.4), RIVER = G((x, z) => (z < -6 ? 0.12 : 0.4), (x, z) => z < -6);   // a river running across the field 12+ paces before the wall
  const mk = (side, i, x, z, men) => ({ side, i, ax: x, az: z, vx: x, vz: z, men0: men, men, marks0: 10, marks: 10, dir: side === 'left' ? 1 : -1, g: { file: 0.9, rank: 0.6 }, fig: { name: 'men', men }, order: 'hold', frontW: 4 });
  const field = (ground) => { const left = [mk('left', 0, -6, -30, 400)], right = [mk('right', 1, 0, 30, 100)]; return { seed: 7, g: { extentX: 24, lineZ: 15, relief: 1.7, contact: 2.4 }, left, right, units: left.concat(right), corpses: [], tacticalTime: 0, siegeOpts: {}, ground }; };
  const besiege = (ground, k, water = true) => { W.setWater(water); try { const bf = field(ground); const S = SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 1, ladders: 1 }, kind: K(k), limit: 9999 }); return { bf, S }; } finally { W.setWater(true); } };
  // 6
  {
    const wet = besiege(RIVER, 'wasserburg'), dry = besiege(FLAT, 'wasserburg');
    const at = (r, x) => r.bf.ground.at(x, r.S.s * (SIEGE.wallAt(r.S, x) - 2.9));
    const cw = at(wet, 8), cd = at(dry, 8), gate = at(wet, wet.S.gate.x + 0.5);
    const u = mk('left', 5, 8, wet.S.s * (SIEGE.wallAt(wet.S, 8) - 2.9), 200);
    const pIn = BF.slopeFactor(wet.bf, u, 0), pOut = BF.slopeFactor(wet.bf, Object.assign({}, u, { az: u.az - 6 }), 0);
    if (wet.S.moat && wet.S.moat.wet && cw.water && cw.wade && Math.abs(terrainPace(cw) - PACE.wade) < 1e-9 && dry.S.moat && !dry.S.moat.wet && cd.ditch && !cd.water
        && Math.abs(terrainPace(cd) - CONFORM.DITCH_PACE) < 1e-9 && !gate.moat && dry.S.lines.some((l) => /THE MOAT IS DRY/.test(l)) && wet.S.lines.some((l) => /THE MOAT: water reaches it/.test(l)) && pIn < pOut)
      ok(`6 a wasserburg by a river: its moat WET (water ${wet.S.moat.dist} paces off), waded at x${terrainPace(cw)} - a company in it moves at x${pIn.toFixed(2)} against x${pOut.toFixed(2)} before it; on dry ground the same moat is a DRY ditch (scrambled at x${terrainPace(cd)}) and the card says "${dry.S.lines.find((l) => /MOAT IS DRY/.test(l)).slice(0, 60)}..."; the causeway whole`);
    else fail('6 moat', JSON.stringify({ wet: wet.S.moat, dry: dry.S.moat, cw, cd, gate, pIn, pOut }));
  }
  // 7
  {
    const ring = besiege(FLAT, 'ringfort'), c = ring.bf.ground.at(5, ring.S.s * (SIEGE.wallAt(ring.S, 5) - 2.9));
    const nd = KINDS_NO_DITCH();
    let same = 0; const diff = [];
    for (const id of nd) { const a = besiege(FLAT, id, true), b = besiege(FLAT, id, false); if (JSON.stringify(a.S) === JSON.stringify(b.S) && a.bf.ground === FLAT) same++; else diff.push(id); }
    const off = besiege(RIVER, 'wasserburg', false);
    if (ring.S.moat && !ring.S.moat.planned && c.ditch && !diff.length && !off.S.moat && off.bf.ground === RIVER)
      ok(`7 a ringfort's planned dry ditch is dug dry; all ${same} kinds with no ditch: siege and ground untouched; setWater(false) leaves even the wasserburg as 12.20 drew it`);
    else fail('7 untouched', `ring ${JSON.stringify(ring.S.moat)} ditch ${c.ditch} diff ${diff.slice(0, 6).join(',')} off ${JSON.stringify(off.S.moat)}`);
  }
  // 8
  {
    const scene = () => ({ kind: 'host', scale: 'company', left: Array.from({ length: 6 }, () => ({ men: 220, name: 'foot', job: 'foot' })), right: [0, 1].map(() => ({ men: 160, name: 'foot', job: 'foot' })) });
    const assault = (seed, water) => {
      W.setWater(water);
      try {
        const bf = BF.makeField(scene(), seed, RIVER); bf.autoAdvance = true; bf.g.attrition = true;
        const S = SIEGE.makeSiege(bf, { level: 2, defender: 'right', engines: { ram: 1, ladders: 2, tower: 1 }, kind: K('wasserburg'), limit: 300 });
        const men0 = bf.left.reduce((a, u) => a + (u.men | 0), 0);
        let t = 0; while (!S.result && !bf.resolved && t < 320) { SIEGE.before(bf); BF.advanceTactical(bf, 0.05); SIEGE.tick(bf, 0.05); t += 0.05; }
        return { r: SIEGE.result(bf) || 'none', t: Math.round(t), lost: men0 - bf.left.reduce((a, u) => a + (u.men | 0), 0), wet: !!(S.moat && S.moat.wet) };
      } finally { W.setWater(true); }
    };
    const seeds = [9001, 350311, 4242, 1221];
    const off = seeds.map((s) => assault(s, false)), on = seeds.map((s) => assault(s, true));
    const sum = (a) => `taken ${a.filter((r) => r.r === 'taken').length}/${a.length}, ${Math.round(a.reduce((x, r) => x + r.t, 0) / a.length)} s, attackers lost ${Math.round(a.reduce((x, r) => x + r.lost, 0) / a.length)}`;
    console.log('      8 per seed off ' + JSON.stringify(off.map((r) => [r.r, r.t, r.lost])) + ' on ' + JSON.stringify(on.map((r) => [r.r, r.t, r.lost])));
    if (on.every((r) => r.wet) && on.every((r) => r.r !== 'none') && off.every((r) => r.r !== 'none')) ok(`8 the moat in a fight, MEASURED (reported, not tuned): no moat dug - ${sum(off)}; the wet moat - ${sum(on)}`);
    else fail('8 fight', `on ${JSON.stringify(on)} off ${JSON.stringify(off)}`);
  }
}
function KINDS_NO_DITCH() { return KINDS_ALL.filter((k) => !(k.detail && k.detail.ditch)).map((k) => k.id); }

console.log(bad ? `v1221 FAILED ${bad} / OK ${okN}` : `v1221 OK ${okN}`);
process.exit(bad ? 1 : 0);
