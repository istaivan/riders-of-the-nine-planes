// v12.04 — a retainer risen from the muster is a mark on the roguelike map, not the word.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installDom } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS, ENEMIES } = await import('../live/src/data.js');
const { describeTile } = await import('../live/src/look.js');
const dom = globalThis.__riderDom;

let passed = 0;
const ok = (cond, label) => { assert.ok(cond, label); passed += 1; console.log('  ok      ' + label); };
const word = (s) => /undefined/i.test(String(s == null ? '' : s));
const mark = (s) => typeof s === 'string' && s.length > 0 && !word(s);

function boot(seed) {
  dom.resetListeners();
  const game = new Game(dom.canvas); game.loop = () => {};
  game.newRun(MOUNTS[0], { seed });
  for (let i = 0; game.state === 'booting' && i < 400; i++) game.tickBoot();
  game.cutscene = null;
  game.vw = 320; game.vh = 180;
  game.state = 'play';
  game.world = { w: 8, h: 8, tiles: Array.from({ length: 8 }, () => Array(8).fill(0)) };
  game.player.x = 2; game.player.y = 2;
  if (!game.paneState) game.paneState = {};
  game.paneState.party = 'scrunched';
  return game;
}
function levy(id, extra) {
  return Object.assign({
    id, name: 'Road-Warden Levy', job: 'Road-Warden Levy',
    alive: true, hp: 12, hpMax: 12, atk: 3,
  }, extra || {});
}

const src = readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
ok(!/fillText\(c\.glyph[,)]/.test(src), '1 the party map does not paint a raw glyph');
ok(!/fillText\(e\.glyph[,)]/.test(src), '1b a foe on that map does not paint a raw glyph');
ok(typeof boot(1).standingMark === 'function', '1c the map has one mark for a standing figure');

{
  const g = boot(12044);
  const said = [];
  // The same call the playfield makes. A hole, the word itself, a real mark, a foe's own mark.
  said.push(g.standingMark(undefined));
  said.push(g.standingMark('undefined'));
  said.push(g.standingMark('Undefined'));
  said.push(g.standingMark('k'));
  said.push(g.standingMark(undefined, 'W'));
  said.push(g.standingMark('undefined', (ENEMIES.wolf || {}).glyph || 'w'));
  ok(said.slice(0, 3).every((t) => t === 'p') && said[3] === 'k' && said[4] === 'W' && mark(said[5]),
    '2 a missing mark paints p, a real mark stays, a foe keeps its own');
  ok(!said.some(word), '2b none of those paints is the word');
}

{
  const g = boot(12047);
  const foot = (g.party || []).find((c) => c && c.alive);
  const kept = foot && foot.glyph;
  const man = levy('acc-rose', { hpMax: 20, hp: 20, squadOf: foot.id, x: 4, y: 2 });
  const stay = levy('stay-muster', { squadOf: 'nobody-else', x: 5, y: 2, hpMax: 10 });
  g.muster = [man, stay];
  const before = g.party.length;
  const rose = g.tryBattlefieldPromotion('kill');
  ok(rose && rose.id === 'acc-rose', '3 the levy is the one who rises');
  ok(mark(rose.glyph) && rose.glyph === g.standingMark(rose.glyph), '3b his map mark is a character');
  ok(mark(rose.name) && !word(rose.name), '3c his name is a name');
  ok(rose.x === 4 && rose.y === 2, '3d he keeps the tile he was standing on');
  ok(g.party.includes(rose) && g.party.length === before + 1, '3e the party gains him and only him');
  ok(!g.party.includes(stay) && (g.muster || []).some((m) => m && m.id === 'stay-muster'),
    '3f the man who did not rise stays off the map, in the muster');
  ok(foot.glyph === kept && mark(kept), '3g the footman keeps his own mark');
  ok(g.paneState.party === 'scrunched', '3h the pane was scrunched; the mark does not wait for it');
  const look = describeTile(g, rose.x, rose.y);
  const text = `${look && look.brief || ''} ${look && look.detail || ''}`;
  ok(look && look.kind === 'party' && !word(text), '3i looking at him does not say the word: ' + (look && look.brief));
}

{
  const g = boot(12048);
  const foot = (g.party || []).find((c) => c && c.alive);
  foot.x = 3; foot.y = 2;
  const heir = levy('heir-measure', { squadOf: foot.id, x: 4, y: 2 });
  heir.glyph = 'k';
  const stay = levy('stay-muster', { squadOf: 'nobody-else' });
  g.muster = [heir, stay];
  const n = g.party.length;
  g.afterCasualties({ dead: [{ where: 'party', who: foot }], hurt: [] });
  const stood = (g.party || []).find((c) => c && c.id === 'heir-measure');
  ok(stood && stood.glyph === 'k', '4 a successor who already has a mark keeps it');
  ok(mark(stood.name) && !word(stood.name), '4b his name is a name');
  ok(g.party.length === n && !g.party.includes(foot), '4c he takes the fallen retainer\'s place');
  ok(!g.party.includes(stay) && (g.muster || []).some((m) => m && m.id === 'stay-muster'),
    '4d the rest of the muster is not put on the floor');
}

{
  const g = boot(12049);
  const foot = (g.party || []).find((c) => c && c.alive);
  foot.x = 3; foot.y = 2;
  const heir = levy('heir-hole', { squadOf: foot.id, x: 4, y: 2 });
  delete heir.glyph;
  g.muster = [heir];
  g.afterCasualties({ dead: [{ where: 'party', who: foot }], hurt: [] });
  const stood = (g.party || []).find((c) => c && c.id === 'heir-hole');
  ok(stood && mark(stood.glyph) && stood.glyph === g.standingMark(stood.glyph),
    '5 a successor with no mark is given one');
  const look = describeTile(g, stood.x, stood.y);
  const text = `${look && look.brief || ''} ${look && look.detail || ''}`;
  ok(look && look.kind === 'party' && !word(text), '5b looking at him does not say the word');
}

{
  const g = boot(12046);
  g.folk = [{ kind: 'lesser', x: 2, y: 3, rung: 0 }];
  g.party.push({ given: 'Aldric', alive: true, hp: 10, hpMax: 10, x: 3, y: 2 });
  const folk = describeTile(g, 2, 3);
  const party = describeTile(g, 3, 2);
  ok(folk && !word(folk.brief) && !word(folk.detail),
    '6 a nameless follower is not called the word: ' + (folk && folk.brief) + ' / ' + (folk && folk.detail));
  ok(party && party.kind === 'party' && !word(party.brief) && !word(party.detail),
    '6b a retainer with only a given name is not called the word: ' + (party && party.brief) + ' / ' + (party && party.detail));
  ok(g.standingMark(g.party[g.party.length - 1].glyph) === 'p', '6c his map mark is p until a maker gives him one');
}

console.log('v1204 map word OK ' + passed);
