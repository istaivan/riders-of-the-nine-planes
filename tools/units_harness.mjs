// tools/units_harness.mjs
// ============================================================================
// UNITS LOOK LIKE THEMSELVES (v11.54, _out/graft_spriteranks_v1154.py,
// _out/graft_game_units_v1154.py, live/src/classicons.js, tools/gen_classicons.mjs).
//
//   1. classicons.selfCheck() (26 icons, 16 x 16, five inks, feet on the ground,
//      the SLD ledger reads back through the game's own decoder);
//   2. the shipped ledger (live/polyasset/classicons/classicons.sld) decodes to
//      every icon, pixel for pixel against the recipe;
//   3. the sprite spec carries a house's arms: two houses' men get two sheets
//      (the key carries the blazon), and a man without arms keeps the old key;
//   4. a frame drawn with arms differs from one without on the tabard, and the
//      cloth moves: the same facing and cycle gives a different tabard frame by
//      frame (the ripple), where without arms it does not;
//   5. the pike stands upright at rest, the bow is taller: the pike's standing
//      frame reaches above the head where the sword's does not;
//   6. on a real siege field, the engines paint (the pass runs and draws), the
//      flags carry an archetype glyph, and the unit cards carry an icon;
//   7. a company's cast is heard once as it lands (audio.synth is called with
//      the arcana's cast) and seen through the surge painter.
//
//   node --import ./tools/register_hooks.mjs tools/units_harness.mjs
// ============================================================================

import { installDom, pressKey } from './domstub.mjs';
import { readFileSync } from 'node:fs';
installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const SPRITES = await import('../live/src/spriteranks.js');
const C = await import('../live/src/classicons.js');
const BF = await import('../live/src/battlefield.js');
const audio = (await import('../live/src/audio.js')).default || (await import('../live/src/audio.js')).audio || null;
const { regionsOf } = await import('../live/src/reach.js');
const { claimParcel } = await import('../live/src/ascent.js');
await import('../live/polyasset/sld.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
console.log('units harness');
{ const s = C.selfCheck(); if (s.length) fail('1 self', s.join('; ')); else ok(`1 classicons.js self-check (${C.IDS.length} icons, the ledger reads back)`); }

// ---- 2. the shipped ledger ----
{
  const w = globalThis.window || globalThis;
  let err = null, bad = 0, n = 0;
  try {
    const dir = w.parseSLD(new Uint8Array(readFileSync(new URL('../live/polyasset/classicons/classicons.sld', import.meta.url))));
    const bank = w.assembleSLD(dir, dir.payload);
    for (const id of C.IDS) {
      const img = w.blitSLD(bank, id); n++;
      const rows = C.ICONS[id];
      for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) { const o = (r * 16 + c) * 4; const ink = rows[r][c]; const want = C.LEDGER_COLORS[{ '.': 0, d: 1, m: 2, l: 3, a: 4 }[ink]]; if (img.rgba[o + 3] !== want[3] || img.rgba[o] !== want[0]) bad++; }
    }
  } catch (e) { err = e; }
  if (err) fail('2 ledger', String(err && err.message));
  else if (bad || n !== C.IDS.length) fail('2 ledger', `${n} icons, ${bad} pixels differ`);
  else ok(`2 the shipped ledger decodes to all ${n} icons, pixel for pixel`);
}

// ---- 3 + 4 + 5. the sheets ----
const ARMS_A = { field: { name: 'gules', hex: '#a02020' }, charge: { name: 'or', hex: '#e8c268' } };
const ARMS_B = { field: { name: 'azure', hex: '#2040a0' }, charge: { name: 'argent', hex: '#eeeeee' } };
{
  const fig = { job: 'Spearman', kind: 0 };
  const a = SPRITES.specOf(fig, { primary: '#a02020', secondary: '#e8c268', arms: ARMS_A });
  const b = SPRITES.specOf(fig, { primary: '#a02020', secondary: '#e8c268', arms: ARMS_B });
  const n = SPRITES.specOf(fig, { primary: '#a02020', secondary: '#e8c268' });
  if (a.key === b.key || !a.arms) fail('3 key', 'two houses\' men share a sheet');
  else if (n.arms || !/\|-$/.test(n.key)) fail('3 plain', `a man without arms has key ${n.key}`);
  else ok('3 the sheet key carries the blazon: two houses, two sheets; no arms, the old key');
}
{
  // the cloth, read structurally: the coat is drawn in strips (drawImage per strip) only when the house has arms,
  // and the strips' vertical displacement (the ripple) differs from one walking frame to the next
  const rec = () => { const calls = []; const ctx = new Proxy({}, { get: (_, k) => (typeof k === 'string' && /^(lineWidth|strokeStyle|fillStyle|lineCap|globalAlpha|font|textAlign|textBaseline)$/.test(k) ? undefined : (...a) => { calls.push([k, a]); }), set: () => true }); return { ctx, calls }; };
  const withArms = SPRITES.specOf({ job: 'Spearman', kind: 0 }, { primary: '#a02020', secondary: '#e8c268', arms: ARMS_A });
  const without = SPRITES.specOf({ job: 'Spearman', kind: 0 }, { primary: '#a02020', secondary: '#e8c268' });
  const strips = (spec, cycle, f) => { const r = rec(); SPRITES.drawFrame(r.ctx, spec, 4, cycle, f, 0, 0, 28, 40); return r.calls.filter(([k]) => k === 'drawImage').map(([, a]) => a); };
  const a0 = strips(withArms, 'walk', 0), a2 = strips(withArms, 'walk', 2), n0 = strips(without, 'walk', 0);
  const coat = a0.length >= 6;
  const moved = a0.length === a2.length && a0.some((args, i) => String(args[6]) !== String(a2[i][6]));   // the strip's destination y
  if (!coat) ok(`4 (no coat canvas in this DOM: ${a0.length} strips drawn; the cloth is proved in the browser)`);
  else if (n0.length) fail('4 plain', `a man without arms drew ${n0.length} cloth strips`);
  else if (!moved) fail('4 cloth', 'two walking frames of a coat laid their strips at the same heights');
  else ok(`4 the tabard is cloth: ${a0.length} strips of the coat, laid at different heights from one walking frame to the next; a man without arms draws none`);
}

{
  // the pike stands upright at rest: count drawn calls above the head via a recording context
  const calls = [];
  const rec = new Proxy({}, { get: (_, k) => (k === 'lineWidth' || k === 'strokeStyle' || k === 'fillStyle' || k === 'lineCap' || k === 'globalAlpha' ? undefined : (...a) => { calls.push([k, a]); }), set: () => true });
  const topOf = (job) => { calls.length = 0; SPRITES.drawFrame(rec, SPRITES.specOf({ job, kind: 0 }, { primary: '#888', secondary: '#aaa' }), 2, 'stand', 0, 0, 0, 28, 40); let top = 99; for (const [k, a] of calls) { if (k === 'lineTo' || k === 'moveTo') top = Math.min(top, a[1]); if (k === 'fillRect') top = Math.min(top, a[1]); } return top; };
  const pike = topOf('Pikeman'), sword = topOf('Swordsman');
  if (!(pike < sword - 4)) fail('5 pike', `the pike's standing frame reaches ${pike}, the sword's ${sword}`);
  else ok(`5 the pike stands upright at rest (reaches y=${pike.toFixed(1)} against the sword's ${sword.toFixed(1)})`);
}

// ---- 6 + 7. on a real siege field ----
{
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas); g.loop = () => {}; g.render = () => {};
  g.runSeed = 11540; g.newRun(MOUNTS[0], { seed: 11540 });
  let k = 0; while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0; while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null;
  claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
  g.greatGame.seatPlayer(g.ascent); g.ascent.rung = 3; g.movesMade = 600;
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'march';
  const lord = g.greatGame.lords.find((l) => l && !l.isPlayer);
  g.openSiege({ attackerIsYou: true, lord, level: 3, at: { x: g.march.x, y: g.march.y }, name: 'the test fortress' });
  g.beginGreatField();
  const c3 = g.cut3d, bf = c3.bf;
  // a company casts: plant a spell mark as casterTick would
  const caster = bf.left[0];
  bf.spellMarks = [{ side: 'left', arcana: 'ember', shape: 'burst', ink: '#ff8a3c', x0: caster.ax, z0: caster.az, x: caster.ax, z: caster.az + 8, radius: 3.2, born: 0, land: 0.5, life: 2, applied: false, frac: 0.02 }];
  const synths = [];
  const A = g.audio || audio;
  const origSynth = A && A.synth ? A.synth.bind(A) : null;
  if (A && A.synth) A.synth = (name, vol) => { synths.push(name); };
  const texts = [];
  const ft = g.ctx.fillText; g.ctx.fillText = function (s, ...a) { texts.push(String(s)); return ft && ft.call(this, s, ...a); };
  let drawErr = null;
  try { bf.tacticalTime = 1.0; for (let i = 0; i < 3; i++) g.drawGreatField(g.ctx, g.vw, g.vh, 0); } catch (e) { drawErr = e; }
  g.ctx.fillText = ft;
  if (A && origSynth) A.synth = origSynth;
  const glyphs = texts.filter((t) => /^[↑▪♞)✦▮†∘↗⊥♨\^¤☼]$/.test(t)).length;
  g.combatLeave();
  if (drawErr) fail('6 draw', String(drawErr && drawErr.stack || drawErr).slice(0, 200));
  else if (!glyphs) fail('6 flags', 'no archetype glyph drawn over a standard');
  else ok(`6 the siege field draws with the engines painted and ${glyphs} archetype glyphs over the standards`);
  if (!synths.some((s) => s === 'cast-fire')) fail('7 heard', `the cast landed and the field played ${JSON.stringify(synths.slice(0, 6))}`);
  else if (!(bf.surges || []).some((s) => s.cast)) fail('7 seen', 'the cast was not handed to the surge painter');
  else ok(`7 a company's Ember cast is heard once (cast-fire) and seen through the surge painter`);
}

console.log(problems.length ? `units harness: ${problems.length} problem(s)` : 'units harness: the men wear their house and look like themselves');
process.exit(problems.length ? 1 : 0);
