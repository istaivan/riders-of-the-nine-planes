// ============================================================================
// THE GREAT FIELD'S HUD, MEASURED — v11.56 (owed, docs/GREAT_GAME_ANALYSIS_v11_55.md §4: "the great field registers only
// one menuHit (its own buttons live in _battleCardHits and the control bar) … a second probe over those stores is owed").
//
// A siege with a full enemy list (twelve wings, eight cards a side drawn), at four window sizes: the unit cards
// (_battleCardHits), the tactical buttons (_tacticalBtnHits) and the plan inset (its own placement rule, the same
// formula the painter uses) — every pair that overlaps, and anything off the screen. Writes _out/field-hud.json.
//   node --import ./tools/register_hooks.mjs tools/field_hud_probe.mjs
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';
import { writeFileSync } from 'node:fs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const { claimParcel } = await import('../live/src/ascent.js');
const { regionsOf } = await import('../live/src/reach.js');

const SIZES = [[1920, 1080], [1366, 768], [1280, 720], [1024, 600]];
const dom = globalThis.__riderDom;
const over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const rows = [];
for (const [W, H] of SIZES) {
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = 11560;
  g.newRun(MOUNTS[0], { seed: 11560 });
  let k = 0; while (g.state === 'booting' && k++ < 400) g.tickBoot();
  k = 0; while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
  g.cutscene = null;
  claimParcel(g.ascent, PLANES.find((p) => p.id === 'material'), 0, null);
  g.greatGame.seatPlayer(g.ascent);
  g.ascent.rung = 3; g.movesMade = 600;
  for (const r of regionsOf(g.reach, 'reach')) { g.regionId = r.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'march';
  const lord = g.greatGame.lords.find((l) => l && !l.isPlayer);
  lord.power = 160; lord.captains = [{}, {}];
  g.openSiege({ attackerIsYou: true, lord, level: 3, at: { x: g.march.x, y: g.march.y }, name: 'the probe fortress' });
  if (typeof g.beginGreatField === 'function') g.beginGreatField();
  g.vw = W; g.vh = H;
  try { g.canvas.width = W; g.canvas.height = H; } catch (_) { /* the stub */ }
  for (let f = 0; f < 3; f++) g.render();   // twice so the inset reads the cards' last frame
  const rects = [];
  for (const h of g._battleCardHits || []) rects.push({ id: `card:${h.leftSide ? 'L' : 'R'}${h.card && h.card.i}`, x: h.x, y: h.y, w: h.w, h: h.h });
  for (const h of g._tacticalBtnHits || []) rects.push({ id: `btn:${h.id}`, x: h.x, y: h.y, w: h.w, h: h.h });
  // the inset, by the painter's own rule (V1151_INSET_PLACE, V1155_INSET_CARDS): box 132 and its caption below
  const top = g.cut3d && g.cut3d._top != null ? g.cut3d._top : 0;
  const cardsBottom = Math.max(0, ...rects.filter((r) => r.id.startsWith('card:R')).map((r) => r.y + r.h));
  const box = 132;
  const by = Math.max(top + 30, cardsBottom + 10, H - 214 - (box + 30));
  if (g.cut3d && g.cut3d.bf && g.cut3d.bf.siege) rects.push({ id: 'inset:plan', x: W - box - 14, y: by, w: box, h: box + 24 });
  const pairs = [];
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) if (over(rects[i], rects[j])) pairs.push(`${rects[i].id} x ${rects[j].id}`);
  const off = rects.filter((r) => r.x < 0 || r.y < 0 || r.x + r.w > W || r.y + r.h > H).map((r) => r.id);
  rows.push({ size: `${W}x${H}`, cards: rects.filter((r) => r.id.startsWith('card')).length, buttons: rects.filter((r) => r.id.startsWith('btn')).length, inset: rects.find((r) => r.id === 'inset:plan') || null, overlaps: pairs, offscreen: off });
  console.log(`${W}x${H}: ${rows[rows.length - 1].cards} cards, ${rows[rows.length - 1].buttons} buttons, inset ${by}..${by + box + 24}; overlaps ${pairs.length ? pairs.join(', ') : 'none'}; off-screen ${off.length ? off.join(', ') : 'none'}`);
}
writeFileSync(new URL('../_out/field-hud.json', import.meta.url), JSON.stringify(rows, null, 2));
