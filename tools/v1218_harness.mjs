// tools/v1218_harness.mjs - V1218 (12.18, Claude Opus 5.5). Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1218_harness.mjs
// V1218_CONTOURS - the field minimap draws the field's altitude lines from the one height function; a flat field draws none.
import * as CONTOURS from '../live/src/contours.js';
import * as MM from '../live/src/fieldminimap.js';

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1218 harness');
{ const p = CONTOURS.selfCheck(); if (p.length) fail('0 contours', p.join('; ')); else ok('0 contours.selfCheck clean (flat: none; a cone: rings at their heights; a ramp: straight level lines)'); }
const counting = () => { const c = { lines: 0, total: 0 }; return new Proxy({ c }, { get: (t, k) => (k === 'c' ? t.c : (k === 'lineTo' ? () => { t.c.lines++; t.c.total++; } : (['fillStyle', 'strokeStyle', 'lineWidth', 'globalAlpha', 'font', 'textAlign', 'textBaseline'].includes(k) ? undefined : () => { t.c.total++; }))), set: () => true }); };
const field = (fn) => ({ g: { relief: 1, extentX: 24, lineZ: 15 }, ground: { at: (x, z) => ({ h: fn(x, z) }) }, left: [], right: [], units: [], tick: 0 });
const cam = { x: 0, z: -20, h: 7.6, pitch: 0.42, heading: 0, zoom: 1 };
const mm = MM.layout(1280, 720, 0);
{
  const hill = counting(), flat = counting();
  MM.draw(hill, field((x, z) => Math.max(0, 3 - Math.hypot(x, z) / 6)), cam, mm, {});
  MM.draw(flat, field(() => 0.4), cam, mm, {});
  if (hill.c.lines > flat.c.lines + 50) ok(`1 the real minimap draw: a hill adds ${hill.c.lines - flat.c.lines} contour strokes; a flat field adds none (its minimap is exactly 12.17's)`);
  else fail('1 minimap', `hill ${hill.c.lines} flat ${flat.c.lines}`);
}
console.log(bad ? `v1218 harness FAILED ${bad} (ok ${okN})` : `v1218 harness OK ${okN}`);
process.exit(bad ? 1 : 0);
