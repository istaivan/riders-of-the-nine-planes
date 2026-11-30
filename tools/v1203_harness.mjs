// v12.03 — the window triple answers in town, on the plane, and on the march.
// Home restores the three panes. The Atlas keeps Home. At zoom 1 the south
// glyph in a town sits above the open spell pane.
import assert from 'node:assert/strict';
import { installDom } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const PANES = await import('../live/src/panes.js');
const SCREENS = await import('../live/src/screens.js');

let passed = 0;
const ok = (cond, label) => { assert.ok(cond, label); passed += 1; console.log('  ok      ' + label); };
const quiet = (name, problems) => {
  const list = problems || [];
  ok(list.length === 0, name + (list[0] ? ': ' + list[0] : ''));
};

function boot(seed) {
  const game = new Game(globalThis.__riderDom.canvas);
  game.loop = () => {};
  game.newRun(MOUNTS[0], { seed });
  for (let i = 0; game.state === 'booting' && i < 400; i++) game.tickBoot();
  game.cutscene = null;
  game.state = 'play';
  game.vw = 320;
  game.vh = 180;
  return game;
}

function press(g, key) {
  g.onKey({
    key,
    preventDefault() {},
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
  });
}

quiet('1 panes selfCheck', PANES.selfCheck());
{ const pkgV = JSON.parse((await import('node:fs')).readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version.split('.').slice(0, 2).map((n) => String(+n)).join('.');   // V1223_KNOWN_SIX - was a literal '12.06'
  const scrV = String(SCREENS.VERSION).split('.').map((n) => String(+n)).join('.');
  ok(scrV === pkgV, `1b screens ${SCREENS.VERSION} is the shipped package's ${pkgV}`); }
ok(PANES.MARK === 'V1203_PANE_KEYS' && PANES.RESET_KEY === 'Home', '1c the reset key is Home');

function verbs(g, label) {
  g.paneState = { spells: 'open', log: 'open', party: 'open' };
  press(g, 'pane:spells:scrunch');
  press(g, 'pane:log:hide');
  press(g, 'pane:party:hide');
  ok(g.paneState.spells === 'scrunched' && g.paneState.log === 'hidden' && g.paneState.party === 'hidden',
    label + ' the triple changes the three panes');
  press(g, 'pane:log');
  ok(g.paneState.log === 'hidden', label + ' a swallow is not a verb');
  press(g, 'Home');
  ok(g.paneState.spells === 'open' && g.paneState.log === 'open' && g.paneState.party === 'open',
    label + ' Home restores all three');
}

{
  const g = boot(12031);
  verbs(g, '2 play');
  g.state = 'town';
  verbs(g, '3 town');
  g.state = 'march';
  g.march = g.march || { x: 2, y: 2, objects: [] };
  verbs(g, '4 march');
  g.state = 'atlas';
  g.atlasScale = 'lattice';
  g.paneState = { spells: 'hidden', log: 'scrunched', party: 'hidden' };
  press(g, 'Home');
  ok(g.paneState.spells === 'hidden' && g.paneState.log === 'scrunched' && g.paneState.party === 'hidden',
    '5 atlas Home does not restore the panes');
}

function townOf(g) {
  g.town = {
    w: 20, h: 16, name: 'Test', size: 'town',
    tiles: Array.from({ length: 16 }, () => Array(20).fill(1)),
    buildings: [],
    gates: [],
  };
  g.townPos = { x: 10, y: 15 };
  g.townSite = null;
  g.townFolk = [];
  g.state = 'town';
  g.zoom = 1;
  g.vw = 1280;
  g.vh = 800;
  g.paneState = { spells: 'open', log: 'open', party: 'open' };
  g.render();
}

{
  const g = boot(12032);
  townOf(g);
  const hit = (g._menuHits || []).find((h) => h.key === 'pane:spells:scrunch');
  ok(!!hit, '6 town draws the spell scrunch');
  ok(hit && g.menuKeyAt(hit.x + 2, hit.y + 2) === 'pane:spells:scrunch',
    '6b the scrunch corner answers, and the log does not swallow it');
  const home = (g._menuHits || []).find((h) => h.key === 'Home');
  ok(!!home, '6c the Home chip is drawn');
  ok(home && g.menuKeyAt(home.x + 2, home.y + 2) === 'Home', '6d the Home chip answers');
  const logHit = (g._menuHits || []).find((h) => h.key === 'pane:log:scrunch');
  const partyHit = (g._menuHits || []).find((h) => h.key === 'pane:party:scrunch');
  ok(!!logHit && g.menuKeyAt(logHit.x + 2, logHit.y + 2) === 'pane:log:scrunch', '6e the log corner answers');
  ok(!!partyHit && g.menuKeyAt(partyHit.x + 2, partyHit.y + 2) === 'pane:party:scrunch', '6f the party corner answers');
  const v = g._townView;
  const glyphY = v.oy + (g.townPos.y + 0.95) * v.cell;
  const ceiling = g.townGroundCeiling();
  ok(glyphY < ceiling, '7 at zoom 1 the south glyph clears the open spell pane (' + Math.round(glyphY) + ' < ' + Math.round(ceiling) + ')');
  press(g, 'pane:spells:scrunch');
  g.render();
  const v2 = g._townView;
  ok(v2.oy + (g.townPos.y + 0.95) * v2.cell < g.townGroundCeiling(), '7b still clear when the bar is scrunched');
  press(g, 'pane:spells:hide');
  g.render();
  const v3 = g._townView;
  ok(v3.oy + (g.townPos.y + 0.95) * v3.cell < g.townGroundCeiling(), '7c still clear when the bar is hidden');
  press(g, 'Home');
  ok(g.paneState.spells === 'open' && g.paneState.log === 'open' && g.paneState.party === 'open',
    '8 Home in the drawn town restores the panes');
  press(g, 'I');
  ok(g.kitOpen === 'pack', '9 I in a town opens the pack');
  g.render();
  ok(!!g._kitRect, '9b the pack page is drawn');
  const kitX = (g._menuHits || []).find((h) => h.key === 'Escape' && g._kitRect
    && h.x >= g._kitRect.px && h.x <= g._kitRect.px + g._kitRect.pw
    && h.y >= g._kitRect.py && h.y <= g._kitRect.py + g._kitRect.ph);
  ok(!!kitX, '9c the pack page has its close');
  press(g, 'Escape');
  ok(g.kitOpen == null && g.state === 'town', '9d Escape closes the pack and stays in town');
  press(g, 'O');
  ok(g.companyOpen === true, '10 O in a town opens the company');
  g.render();
  ok((g._menuHits || []).some((h) => h.key === 'Escape'), '10b the company page draws its close');
  press(g, 'ArrowUp');
  ok(g.townPos.y === 15 && g.companyOpen === true, '10c a step does not walk under the company page');
  press(g, 'Escape');
  ok(g.companyOpen === false && g.state === 'town', '10d Escape closes the company and stays in town');
  press(g, 'i');
  ok(!!g.bagOpen, '11 i in a town opens the saddlebag');
  g.render();
  const before = g.townPos.y;
  press(g, 'ArrowUp');
  ok(g.townPos.y === before && !!g.bagOpen, '11b a step does not walk under the saddlebag');
  press(g, 'Escape');
  ok(!g.bagOpen && g.state === 'town', '11c Escape closes the saddlebag and stays in town');
}

console.log('v1203 harness OK ' + passed);
