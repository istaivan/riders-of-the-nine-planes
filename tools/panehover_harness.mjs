// ============================================================================
// PANE HOVER HARNESS — v10.89: the party pane holds the pointer in the maze,
// its rows answer for their members, and the chip on a row's right answers
// for the men under him, as a rebus of their kit.
//
//   node --import ./tools/register_hooks.mjs tools/panehover_harness.mjs
//
// Douglas, 2026-10-17: "get the party pane to have the mouse's focus ... right
// now it ignores the party pane but runs its hover tool tip on the terrain
// underneath"; "hovering a little to the right over the for example 'INF28'
// ... a breakdown ... do they have a shield or a weapon or magic items".
// Real pointer events through onPointerMove; soldiers from the real roster maker.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const SQUADKIT = await import('../live/src/squadkit.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);
const mv = (x, y) => ({ clientX: x, clientY: y, preventDefault() {} });

const dom = globalThis.__riderDom;
dom.resetListeners();
const g = new Game(dom.canvas);
g.loop = () => {};
g.runSeed = 10891;
g.newRun(MOUNTS[0], { seed: g.runSeed });
let k = 0;
while (g.state === 'booting' && k++ < 400) g.tickBoot();
k = 0;
while (g.cutscene && k++ < 12) { if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' '); }
g.debugElevate(); g.cutscene = null; g.heraldOffice = null; g.state = 'play'; g.cut3d = null;
g._sendStipendMen({ men: 6, to: 'kinsman' }, g.party[0]);
g._sendStipendMen({ men: 3, to: 'you' }, null);

console.log('pane hover harness');
{
  const s = SQUADKIT.selfCheck();
  if (s.length) fail('0 squadkit', s.join('; ')); else ok('0 squadkit.js self-check');
}
g.render();
const pr = g.partyPaneRect();
if (!pr) fail('1 pane', 'no party pane in plain play');
else {
  // ---- 1. the pane's rows survive the frame (the Dominion bar is showing) --------------------
  const keys = (g._menuHits || []).map((h) => h.key);
  if (!keys.includes('pane:party')) fail('1 rows', `no pane:party row after a frame (rows: ${keys.slice(0, 20).join(' ')})`);
  else if (!keys.some((x) => x.startsWith('tab:'))) fail('1 bar', 'the Dominion bar was not showing, so the test proves nothing');
  else ok(`1 with the Dominion bar showing, the pane keeps its rows (${keys.filter((x) => x.startsWith('chain:')).length} member rows)`);

  // ---- 2. a member row answers for the member, not the tile under it ----------------------------
  g.onPointerMove(mv(pr.x + 70, pr.y + 30));
  if (!g.partyHover) fail('2 member', `the pointer over a member row read the tile ${JSON.stringify(g.hoverTile)}`);
  else if (g.hoverTile) fail('2 tile', 'the tile under the pane still answered');
  else ok(`2 the pointer over a row names ${g.partyHover.name}; the tile under the pane stays quiet`);

  // ---- 3. the chip answers for the men under him, as a rebus --------------------------------------
  const menOf = (c) => (g.muster || []).filter((m) => m && (m.squadOf === c.id || m.squadOf === c.name)).length;
  const lead = pr.living.slice().sort((a, b) => menOf(b) - menOf(a))[0];   // the commander with the most men
  const row = pr.living.indexOf(lead);
  const ry = pr.y + 20 + row * pr.rowH + 14;
  g.onPointerMove(mv(pr.x + pr.w - 40, ry));
  const texts = [];
  const ft = g.ctx.fillText.bind(g.ctx);
  const rects = [];
  const fr = g.ctx.fillRect.bind(g.ctx);
  g.ctx.fillText = (t, x, y, ...a) => { texts.push(String(t)); return ft(t, x, y, ...a); };
  g.ctx.fillRect = (x, y, w, h) => { if (w === 6 && h === 6) rects.push(1); return fr(x, y, w, h); };
  g.drawTooltip();
  g.ctx.fillText = ft; g.ctx.fillRect = fr;
  const men = (g.muster || []).filter((m) => m && (m.squadOf === lead.id || m.squadOf === lead.name));
  const all = texts.join(' | ');
  if (g.partyHover !== lead || !g.partyHoverChip) fail('3 chip', `the chip did not take the pointer (hover ${g.partyHover && g.partyHover.name}, chip ${g.partyHoverChip})`);
  // v10.97 — the chip's shout follows the person
  else if (!/(HIS|HER|THEIR) OWN fighting power/.test(all)) fail('3 meaning', `the card does not say what the chip means: ${all.slice(0, 200)}`);
  else if (!/a shield/.test(all) || !/a weapon/.test(all) || !/something magic/.test(all)) fail('3 rebus', 'the card lacks the weapon/shield/magic rows');
  else if (men.length && rects.length < men.length * SQUADKIT.KIT_ROWS.length) fail('3 pips', `${rects.length} pips for ${men.length} men`);
  else ok(`3 the chip of ${lead.name} reads ${men.length} men as ${SQUADKIT.KIT_ROWS.length} rows of pips (${rects.length} pips): "${texts[2] || ''}"`);

  // ---- 4. the counts are the men's real kit ------------------------------------------------------
  if (men.length) {
    men[0].kit = men[0].kit || { pack: [], worn: {} };
    men[0].kit.worn = Object.assign({}, men[0].kit.worn, { shield: { name: 'test buckler', slotType: 'shield', bonuses: { ac: 1 } } });
    const s = SQUADKIT.squadKit(men);
    if (!(s.counts.shield >= 1)) fail('4 counts', 'a buckler put on a man was not counted');
    else ok(`4 a buckler put on one man shows: shields ${s.counts.shield}/${s.n}, weapons ${s.counts.weapon}/${s.n}; the squad is ${s.word}`);
  }
}

console.log(problems.length ? `\nPANE HOVER HARNESS: ${problems.length} FAIL` : '\nPANE HOVER HARNESS: all ok');
process.exit(problems.length ? 1 : 0);
