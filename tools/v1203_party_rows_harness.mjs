// v12.03 — the inner six stay the floor. A cavalier's direct reports are not
// closed at the old mark, and the party pane lists them under the six.
import assert from 'node:assert/strict';
import { installDom } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const SQUADS = await import('../live/src/squads.js');
const TRICKLE = await import('../live/src/trickle.js');

let passed = 0;
const ok = (cond, label) => { assert.ok(cond, label); passed += 1; console.log('  ok      ' + label); };
const quiet = (name, problems) => {
  const list = problems || [];
  ok(list.length === 0, name + (list[0] ? ': ' + list[0] : ''));
};

quiet('1 squads selfCheck', SQUADS.selfCheck());
quiet('2 trickle selfCheck', TRICKLE.selfCheck());

{
  const officer = { id: 'cav', name: 'Brannoc', alive: true, promoted: true, job: 'Knight' };
  const men = [];
  for (let i = 0; i < 9; i++) men.push({ id: 'r' + i, name: 'man ' + i, job: 'Spear', alive: true });
  SQUADS.formSquads([officer], men);
  ok(SQUADS.squadSize(officer, men) === 9, '3 nine men follow one cavalier');
  const rows = SQUADS.paneRoster([officer], men);
  ok(rows.length === 10 && rows[0].tier === 'floor' && rows.slice(1).every((r) => r.tier === 'report' && r.of === officer),
    '3b the nine sit under him in the pane');
}

{
  const rich = [];
  for (let i = 0; i < 12; i++) rich.push({ name: 'relic', slotType: 'hold', relic: true });
  const cap = { id: 'footman_p', job: 'Veteran Retainer', alive: true, held: rich };
  const full = [];
  for (let i = 0; i < 8; i++) full.push({ id: 'm' + i, alive: true, squadOf: cap.id, job: 'Spear' });
  const t = TRICKLE.tickRecruit(cap, full, 'downs', 0);
  ok(!!t.hires, '4 a cavalier with eight men is not told the squad is full' + (t.why ? ': ' + t.why : ''));
  const muster = [];
  const done = TRICKLE.commitHire(cap, t.hires, t.spend, muster, 1);
  ok(!!done.man && muster.length === 1 && muster[0].squadOf === cap.id, '4b the hire is pushed onto his squad');
}

function boot(seed) {
  const game = new Game(globalThis.__riderDom.canvas);
  game.loop = () => {};
  game.newRun(MOUNTS[0], { seed });
  for (let i = 0; game.state === 'booting' && i < 400; i++) game.tickBoot();
  game.cutscene = null;
  game.state = 'play';
  game.vw = 1280;
  game.vh = 800;
  return game;
}

{
  const g = boot(12032);
  g.party = [];
  g.muster = [];
  for (let i = 0; i < 6; i++) {
    const where = g.enlistFollower({
      id: 'f' + i, name: 'Floor ' + i, job: 'Knight', alive: true,
      hp: 12, hpMax: 12, atk: 3, glyph: 'c',
    });
    ok(where === 'party', '5 hire ' + i + ' is a floor row');
  }
  const seventh = g.enlistFollower({
    id: 'seventh', name: 'the seventh', job: 'Spear', alive: true,
    hp: 10, hpMax: 10, atk: 2, glyph: 'p', squadOf: g.party[0].id,
  });
  ok(seventh === 'muster', '6 the seventh is spoken for');
  ok(g.party.filter((c) => c && c.alive).length === 6, '6b the floor is still six');
  ok((g.muster || []).some((m) => m && m.squadOf === g.party[0].id), '6c the seventh is on the muster under the first cavalier');
  const rows = SQUADS.paneRoster(g.party, g.muster);
  ok(rows.filter((r) => r.tier === 'floor').length === 6, '6d six floor rows');
  ok(rows.slice(6).some((r) => r.tier === 'report' && r.of && r.of.id === g.party[0].id), '6e the seventh is a row under the six');

  g.vh = 280;
  const fit = g.partyFit();
  ok(fit.roster.length > fit.fitRows && fit.fitRows >= 1, '7 a short pane paints fewer rows than the list (' + fit.fitRows + ' of ' + fit.roster.length + ')');
  g.partyScroll = 0;
  g.nudgePartyScroll(99);
  ok(g.partyScroll === fit.roster.length - fit.fitRows, '7b the scroll reaches the last direct report');
  g.partyScroll = fit.roster.length - fit.fitRows;
  g.beginMenuHits();
  const pr = g.partyPaneRect();
  g.drawPartyPanel(pr.x, pr.y);
  const last = fit.roster[fit.roster.length - 1].who;
  const hit = g.menuKeyAt(pr.x + 30, pr.y + 24);
  ok(hit === 'chain:' + (last.id || last.name) || hit === 'pane:party', '7c the open pane still owns its rows (' + hit + ')');

  // V1204_BAR_WHEEL — a click arms a skinny vertical bar. The wheel scrolls
  // it only while the pointer stays on that strip. Leaving gives the wheel back.
  const wheel = (dy) => g.onWheel({ deltaY: dy, deltaX: 0, shiftKey: false, preventDefault() {} });
  const up = () => g.onPointerUp({ pointerId: 1 });
  const track = g._partyTrack;
  ok(!!track && track.w <= 8, '8 the party pane paints a skinny vertical bar');
  const held = g.partyScroll;
  g._wheelBar = null;
  g.zoom = 1;
  g.mx = track.x + 1;
  g.my = track.y + 2;
  wheel(120);
  ok(g.zoom !== 1 && g.partyScroll === held, '8b wheel on that bar zooms until it is clicked');

  g.partyPointerDown(track.x + 1, track.y + 1);
  up();
  ok(g._wheelBar === 'party' && !g._partyDrag, '8c a click arms it, and letting go does not');
  g.partyScroll = 0;
  g.zoom = 1;
  g.mx = track.x + 1;
  g.my = track.y + 2;
  wheel(120);
  ok(g.partyScroll === 1 && g.zoom === 1, '8d wheel on the armed strip scrolls one row and does not zoom');

  g.partyScroll = 0;
  g.zoom = 1;
  g.mx = track.x - 30;
  g.my = track.y + 4;
  wheel(120);
  ok(g._wheelBar == null && g.partyScroll === 0 && g.zoom !== 1, '8e the rest of the pane still zooms');

  g.partyPointerDown(track.x + 1, track.y + 1);
  up();
  g.onPointerMove({ clientX: track.x + 80, clientY: track.y + 4, pointerId: 2 });
  ok(g._wheelBar == null, '8f leaving the strip disarms it');
  g.partyScroll = 0;
  g.zoom = 1;
  g.mx = track.x + 1;
  g.my = track.y + 2;
  wheel(120);
  ok(g.partyScroll === 0 && g.zoom !== 1, '8g coming back without a click zooms');

  g.partyPointerDown(track.x + 1, track.y + 1);
  up();
  g.partyScroll = 0;
  g.zoom = 1;
  g.mx = track.x + 1;
  g.my = track.y - 12;
  wheel(120);
  ok(g._wheelBar == null && g.partyScroll === 0 && g.zoom !== 1, '8h the same column above the bar is not the bar');

  g.log = [];
  g.logScroll = 0;
  for (let i = 0; i < 14; i++) g.pushLog('a line of the riding, number ' + i);
  g.beginMenuHits();
  g.drawLog();
  const lv = g._sbars && g._sbars['log-v'];
  ok(!!(g._logBand && lv && lv.axis === 'v' && lv.w <= 18), '9 the log paints a skinny vertical bar');
  if (g._sbars['log-h']) {
    g._wheelBar = null;
    g.scrollBarDown('log-h', g._sbars['log-h'].x + 4, g._sbars['log-h'].y);
    ok(g._wheelBar == null, '9b the flat log bar is not this rule');
  }
  g._wheelBar = null;
  g.logScroll = 0;
  g.zoom = 1;
  g.mx = g._logBand.x + 20;
  g.my = g._logBand.y + 8;
  wheel(-80);
  ok(g.logScroll === 1 && g.zoom === 1, '9c wheel on the log text still scrolls and does not zoom');
  g.scrollBarDown('log-v', lv.x + 1, lv.y + 4);
  ok(g._wheelBar === 'log-v', '9d a click arms the log bar');
  g.logScroll = 1;
  g.zoom = 1;
  g.mx = lv.x + 1;
  g.my = lv.y + 4;
  wheel(-80);
  ok(g.logScroll === 2 && g.zoom === 1, '9e wheel on the armed log bar scrolls and does not zoom');
  g.logScroll = 2;
  g.zoom = 1;
  g.mx = g._logBand.x + 20;
  g.my = g._logBand.y + 8;
  wheel(-80);
  ok(g._wheelBar == null && g.logScroll === 3 && g.zoom === 1, '9f leaving the log bar still scrolls the band');

  g.state = 'play';
  g.refPlate = { page: 0, scroll: 10 };
  g._refScrollMax = 500;
  g.splashScroll = 0;
  g._splashScrollMax = 500;
  g.scrollBarHit('page', 'v', 1100, 120, 7, 240, 120, 30, 500, 10, (v) => { g.splashScroll = v; });
  g._wheelBar = null;
  g.scrollBarDown('page', 1102, 200);
  ok(g._wheelBar === 'page', '10 a click arms the plate bar');
  const plate0 = g.refPlate.scroll;
  const splash0 = g.splashScroll;   // V1204_BAR_WHEEL_PLATE — the click setter already wrote this
  g.zoom = 1;
  g.mx = 1102;
  g.my = 180;
  wheel(100);
  ok(Math.abs(g.refPlate.scroll - (plate0 + 60)) < 1e-6 && g.splashScroll === splash0 && g.zoom === 1,
    '10b the armed plate bar keeps the plate wheel and does not zoom');
  const plate1 = g.refPlate.scroll;
  g.mx = 40;
  g.my = 40;
  wheel(100);
  ok(g._wheelBar == null && Math.abs(g.refPlate.scroll - (plate1 + 60)) < 1e-6, '10c the plate still scrolls off the bar');
  g.refPlate = null;

  g.state = 'splash';
  g.splashScroll = 0;
  g._splashScrollMax = 500;
  g._wheelBar = null;
  g.mx = 20;
  g.my = 20;
  wheel(100);
  ok(Math.abs(g.splashScroll - 55) < 1e-6, '10d the splash page still scrolls off its bar');
  g.scrollBarHit('page', 'v', 1100, 120, 7, 240, 120, 30, 500, 0, (v) => { g.splashScroll = v; });
  g.scrollBarDown('page', 1102, 160);
  g.splashScroll = 0;
  g.mx = 1102;
  g.my = 160;
  wheel(100);
  ok(g._wheelBar === 'page' && Math.abs(g.splashScroll - 55) < 1e-6, '10e a click on the splash bar keeps that same step');
  g.state = 'play';
  g._wheelBar = null;

  g.state = 'atlas';
  g.atlasScale = 'lattice';
  g.alephFocus = 0;
  g.zoom = 1;
  const step = (700 - 80) / 4;
  g._alephBar = { x: 1240, top: 80, bot: 700, n: 4, at: g.last || 0 };
  g._wheelBar = null;
  g.mx = 1240;
  g.my = 80 + step + 4;
  wheel(120);
  ok(g.zoom !== 1 && g.alephFocus === 0, '11 wheel on the realm column zooms until it is clicked');
  g.beginMenuHits();
  g.menuHit(1240 - 4, 80 + step, 26, step, 'aleph:realm:1');
  ok(g.alephPointerDown(1240, 80 + step + 4, { shiftKey: false }) === true, '11b the realm bar takes the click');
  up();
  ok(g._wheelBar === 'aleph' && g.alephFocus === 1 && !g._alephDrag, '11c and arms the column');
  g.zoom = 1;
  g.mx = 1240;
  g.my = 80 + step + 4;
  wheel(120);
  ok(g.alephFocus === 2 && g.zoom === 1, '11d wheel on the armed column steps a realm and does not zoom');
  g.onPointerMove({ clientX: 400, clientY: 200, pointerId: 4 });
  ok(g._wheelBar == null, '11e leaving the column disarms it');
  g.alephFocus = 2;
  g.zoom = 1;
  g.mx = 1240;
  g.my = 200;
  wheel(120);
  ok(g.alephFocus === 2 && g.zoom !== 1, '11f the column zooms again until the next click');
  g.state = 'play';
  g._wheelBar = null;

  g.state = 'town';
  g.kitOpen = false;
  g.bagOpen = false;
  g.partyPointerDown(track.x + 1, track.y + 1);
  up();
  g.partyScroll = 0;
  g.zoom = 1;
  g.mx = track.x + 1;
  g.my = track.y + 2;
  wheel(120);
  ok(g._wheelBar === 'party' && g.partyScroll === 1 && g.zoom === 1, '12 a town party bar does the same');
  g.paneState.party = 'hidden';
  g._wheelBar = 'party';
  g.partyScroll = 0;
  g.zoom = 1;
  wheel(120);
  ok(g._wheelBar == null && g.partyScroll === 0 && g.zoom !== 1, '12b a hidden party pane does not keep the wheel');
  g.paneState.party = 'open';
  g.state = 'play';
  g.kitOpen = true;
  g._wheelBar = 'party';
  g.partyScroll = 0;
  g.zoom = 1;
  g.mx = track.x + 1;
  g.my = track.y + 2;
  wheel(120);
  ok(g.partyScroll === 0 && g.zoom === 1 && g._wheelBar === 'party', '12c an open pack is not taken by the armed bar');
  g.kitOpen = false;
}


console.log('v1203 party rows OK ' + passed);
