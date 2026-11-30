// v12.04 — measure what the roguelike map would print for a glyph-less retainer.
// Prints facts. Does not assert. Exits 0 so the reading is the result.
import { installDom } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS, ENEMIES } = await import('../live/src/data.js');
const { describeTile } = await import('../live/src/look.js');
const dom = globalThis.__riderDom;

function boot(seed) {
  dom.resetListeners();
  const game = new Game(dom.canvas); game.loop = () => {};
  game.newRun(MOUNTS[0], { seed });
  for (let i = 0; game.state === 'booting' && i < 400; i++) game.tickBoot();
  game.cutscene = null;
  game.vw = 320; game.vh = 180;
  return game;
}

function painted(ch) {
  // The DOMString conversion fillText applies when the argument is missing.
  return ch == null ? 'undefined' : String(ch);
}

function floor() {
  const tiles = Array.from({ length: 8 }, () => Array(8).fill(0));
  return { w: 8, h: 8, tiles };
}

const missingFoes = Object.entries(ENEMIES).filter(([, e]) => !e || !e.glyph).map(([id]) => id);
console.log('MEASURE enemy protos missing a glyph: ' + (missingFoes.length ? missingFoes.join(', ') : 'none'));

{
  const g = boot(12044);
  g.state = 'play';
  g.world = floor();
  g.player.x = 2; g.player.y = 2;
  if (g.paneState) g.paneState.party = 'scrunched';
  const officer = (g.party || []).find((c) => c && c.alive) || { id: 'foot', name: 'Footman', alive: true };
  const man = {
    id: 'acc-measure', name: 'Road-Warden Levy', job: 'Road-Warden Levy',
    alive: true, hp: 12, hpMax: 12, atk: 3, squadOf: officer.id || officer.name,
    x: 4, y: 2,
  };
  g.muster = [man, { id: 'stay', name: 'Oat', job: 'spearman', alive: true, hp: 10, hpMax: 10, squadOf: 'nobody-else', x: 5, y: 2 }];
  let rose = null;
  try { rose = g.tryBattlefieldPromotion('kill'); }
  catch (e) { console.log('MEASURE promotion threw: ' + (e && e.message)); }
  console.log('MEASURE promotion glyph=' + JSON.stringify(rose && rose.glyph)
    + ' painted=' + JSON.stringify(painted(rose && rose.glyph))
    + ' name=' + JSON.stringify(rose && rose.name)
    + ' pane=' + (g.paneState && g.paneState.party)
    + ' inParty=' + ((g.party || []).includes(rose))
    + ' musterLeft=' + ((g.muster || []).map((m) => m && m.id).join(',')));
}

{
  const g = boot(12045);
  g.state = 'play';
  g.world = floor();
  g.player.x = 2; g.player.y = 2;
  const officer = (g.party || []).find((c) => c && c.alive);
  if (!officer) { console.log('MEASURE no officer'); }
  else {
    officer.x = 3; officer.y = 2;
    const heir = {
      id: 'heir-measure', name: 'Road-Warden Levy', job: 'Road-Warden Levy',
      alive: true, hp: 12, hpMax: 12, squadOf: officer.id || officer.name, x: 4, y: 2,
    };
    const stay = { id: 'stay', name: 'Oat', job: 'spearman', alive: true, hp: 10, hpMax: 10, squadOf: 'nobody-else' };
    g.muster = [heir, stay];
    try {
      g.afterCasualties({ dead: [{ where: 'party', who: officer }], hurt: [] });
    } catch (e) { console.log('MEASURE succession threw: ' + (e && e.message)); }
    const stood = (g.party || []).find((c) => c && c.id === 'heir-measure');
    console.log('MEASURE succession glyph=' + JSON.stringify(stood && stood.glyph)
      + ' painted=' + JSON.stringify(painted(stood && stood.glyph))
      + ' name=' + JSON.stringify(stood && stood.name)
      + ' partyIds=' + ((g.party || []).map((c) => c && c.id).join(','))
      + ' musterIds=' + ((g.muster || []).map((m) => m && m.id).join(',')));
  }
}

{
  const g = boot(12046);
  g.state = 'play';
  g.world = floor();
  g.player.x = 2; g.player.y = 2;
  g.folk = [{ kind: 'lesser', x: 2, y: 3, rung: 0, alive: true }];
  g.party.push({ given: 'Aldric', alive: true, hp: 10, hpMax: 10, x: 3, y: 2 });
  let folk = '', party = '';
  try { folk = (describeTile(g, 2, 3) || {}).brief || ''; }
  catch (e) { folk = 'THREW ' + (e && e.message); }
  try { party = (describeTile(g, 3, 2) || {}).brief || ''; }
  catch (e) { party = 'THREW ' + (e && e.message); }
  console.log('MEASURE folk brief=' + JSON.stringify(folk));
  console.log('MEASURE party brief=' + JSON.stringify(party));
}
console.log('MEASURE done');
