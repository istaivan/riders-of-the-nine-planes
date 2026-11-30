// v11.97 — THE BENCH SITS, driven through the Game's own doors.
// bench.js's selfCheck holds the ladder's arithmetic; this proves the joins: the rash-press
// writer, the graded sentence on the rider, the yearly session on rival houses by the same
// ladder, a breach tried once (and across a save), and the page that shows it.
import assert from 'node:assert/strict';
import { installDom } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const BENCH = await import('../live/src/bench.js');
const ASCENT = await import('../live/src/ascent.js');
const { regionsOf } = await import('../live/src/reach.js');
const dom = globalThis.__riderDom;

let passed = 0;
const ok = (cond, label) => { assert.ok(cond, label); passed += 1; console.log('  ok      ' + label); };

function boot(seed) {
  dom.resetListeners();
  const game = new Game(dom.canvas); game.loop = () => {};
  game.newRun(MOUNTS[0], { seed });
  for (let i = 0; game.state === 'booting' && i < 400; i++) game.tickBoot();
  game.cutscene = null; game.state = 'play';
  return game;
}
const breachOf = (lord, n) => Array.from({ length: n }, (_, i) => ({ kind: 'undeclared', by: String(lord.id), byName: lord.name, against: 'x', againstName: 'a house', turn: i + 1 }));

console.log('v1197 harness — the Bench sits');

// ---- 1. the writer that never existed: a rash town press is counted -------------------------
{
  const g = boot(11971);
  for (const region of regionsOf(g.reach, 'reach')) { g.regionId = region.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'march';
  const town = (g.march.objects || []).find((o) => o && (o.kind === 'town' || o.kind === 'city'));
  assert.ok(town, 'a town on the March to press');
  g.party = []; g.muster = [];
  ok((g.rashTownPresses | 0) === 0, '1a a new ride has pressed nothing rashly');
  g.pressTownWithLord({ city: town });
  ok(g.rashTownPresses === 1, '1b a town pressed by a riding too small to press it is entered against the house');
  g.pressTownWithLord({ city: town });
  ok(g.rashTownPresses === 1, '1c leaning on the key in one season is one press');
  g._season = (g._season | 0) + 1;
  g.pressTownWithLord({ city: town });
  ok(g.rashTownPresses === 2, '1d the next season it is another');
}

// ---- 2. the graded ladder on the rider's house ----------------------------------------------
{
  const g = boot(11972);
  const planes = PLANES.slice(0, 4);
  planes.forEach((plane, i) => ASCENT.claimParcel(g.ascent, plane, i, null));
  g.greatGame.seatPlayer(g.ascent);
  const held = () => g.ascent.holdings.length;
  // Fine: net 2
  g.coin = 100; g.rashTownPresses = 2;   // raw 6, clout 4 -> net 2
  let got = g.landsraadSentence({ capital: false });
  ok(got.title === 'Fine' && g.coin === 100 - 2 * BENCH.FINE_PER_POINT && held() === 4, '2a net 2 is a fine of thirty, and no ground');
  ok(g.rashTownPresses === 0 && g.gearRefusals === 0, '2b what was sentenced is struck from the particulars');
  got = g.landsraadSentence({ capital: false });
  ok(got.title === 'Censure' && g.coin === 70, '2c the same acts are not fined twice');
  // Attainder, graded: a sworn lord released, and ground past five points
  g.ascent.swornLords = [{ id: 's1', name: 'Lord Probe' }];
  g.rashTownPresses = 3;   // raw 9, clout 4 -> net 5
  got = g.landsraadSentence({ capital: false });
  ok(got.title === 'Attainder' && got.lords === 1 && g.ascent.swornLords.length === 0, '2d net 5 is Attainder: the sworn lord is released');
  ok(got.parcels === 1 && held() === 3, '2e and past five points a parcel is escheated (the tier that only took coin before)');
  // no sworn lord left: ground instead
  g.rashTownPresses = 3;   // raw 9, clout 3 -> net 6
  got = g.landsraadSentence({ capital: false });
  ok(got.lords === 0 && got.parcels === 2 && held() === 1, '2f with no sworn lord to release, the Attainder is paid in ground');
  // the last ground is not taken; an empty attainder is a fine
  g.coin = 500; g.rashTownPresses = 3;   // raw 9, clout 1 -> net 8: in session, Attainder
  got = g.landsraadSentence({ capital: false });
  ok(got.title === 'Attainder' && held() === 1 && got.fine === 8 * BENCH.FINE_PER_POINT && g.coin === 500 - got.fine, '2g the last ground is not taken: the empty Attainder is fined instead');
  ok(g.player.hp > 0 && g.state !== 'dead', '2h and a session never ends a ride, whatever the grievance');
  // only a failed press can
  g.rashTownPresses = 5;
  g.applyLandsraadVerdict();
  ok(g.player.hp <= 0, '2i the same grievance at a failed press for the Seat is capital, as it was');
}

// ---- 3. the session: every house, the same ladder, once ------------------------------------
{
  const g = boot(11973);
  ASCENT.claimParcel(g.ascent, PLANES[0], 0, null);
  g.greatGame.seatPlayer(g.ascent);
  const gg = g.greatGame;
  assert.ok(g.culture && Array.isArray(g.culture.breaches), 'the customs are attached');
  const rivals = gg.lords.filter((l) => l && !l.isPlayer && !l.ruined && l.holdings && l.holdings.size >= 1);
  const big = rivals.slice().sort((a, b) => b.holdings.size - a.holdings.size)[0];
  const quiet = rivals.find((l) => l !== big);
  g.culture.breaches.push(...breachOf(big, 6));   // raw 12, clout <= 5 -> net >= 7: Attainder in session
  const before = { power: big.power | 0, ground: big.holdings.size, quietPower: quiet.power | 0, quietGround: quiet.holdings.size };
  g._season = 3; g._restoring = false;
  g.benchSeason();
  ok(big.holdings.size === before.ground && (big.power | 0) === before.power, '3a the Landsraad does not sit out of season');
  g._season = 4;
  g.benchSeason();
  const lostGround = before.ground - big.holdings.size, lostPower = before.power - (big.power | 0);
  ok(lostGround > 0 || lostPower > 0, `3b in session a rival in breach is sentenced by the same ladder (ground -${lostGround}, power -${lostPower})`);
  ok(big.holdings.size >= 1, '3c and keeps its last ground, as the rider does');
  ok((quiet.power | 0) === before.quietPower && quiet.holdings.size === before.quietGround, '3d a house with no breach is not touched');
  ok(BENCH.untried(g.culture, big.id).length === 0, '3e every breach it was tried for is marked tried');
  const after = { power: big.power | 0, ground: big.holdings.size };
  g._season = 8;
  g.benchSeason();
  ok((big.power | 0) === after.power && big.holdings.size === after.ground, '3f the next sitting does not try them again');
  ok(/Landsraad sat/.test((g.log || []).map((l) => l.text || l).join('\n')) || !!g._lastSession, '3g the sitting is said');
  // the page
  const page = g.customsPageSections();
  const section = page.find((s) => s.head === 'THE LANDSRAAD IN SESSION');
  ok(section && section.rows.length >= 3 && /next sitting is in \d season/.test(section.rows.join(' ')) && !/undefined|NaN/.test(section.rows.join(' ')), '3h THE CUSTOMS page shows the house’s standing and the next sitting');
  g.vw = 960; g.vh = 600;
  g.drawCustomsPage();
  ok(true, '3i the page draws with the new section');
  // a breach tried stays tried across a save
  const saved = JSON.parse(JSON.stringify(g.serializeRun()));
  const h = boot(11974);
  h.deserializeRun(saved);
  ok(h.culture && BENCH.untried(h.culture, big.id).length === 0, '3j a tried breach is still tried after a reload');
}

// ---- 4. presentation: the sky and the tack on the March's bottom line -----------------------
{
  const GROUND = await import('../live/src/ground.js');
  const g = boot(11975);
  for (const region of regionsOf(g.reach, 'reach')) { g.regionId = region.id; g.march = null; g.enterMarch(true); break; }
  g.state = 'march';
  const m = g.march;
  const dayOf = (wanted) => { let d = 2; while (GROUND.skyFor(g.runSeed | 0, GROUND.countryOf(g), d) !== wanted) d++; return d; };
  m.day = dayOf('storm');
  let card = g.marchStatCard('DAY').lines.join('\n');
  ok(/sky today: storm/.test(card) && /lost/.test(card) && /Weather Book/.test(card) && !/undefined|NaN/.test(card), '4a the DAY card says a storm, what it costs, and how the Book is kept');
  GROUND.fileBook(g);
  card = g.marchStatCard('DAY').lines.join('\n');
  ok(/kept whole by the Weather Book/.test(card), '4b and, once the Book is kept, that the day is whole');
  m.day = dayOf('fair');
  ok(/sky today: fair/.test(g.marchStatCard('DAY').lines.join('\n')), '4c a fair day says fair');
  GROUND.ground(g).wear[g.mount.id] = GROUND.WEAR_GALL + 5;
  card = g.marchStatCard('TRAVEL').lines.join('\n');
  ok(/tack 405 of 400: galled/.test(card), '4d the TRAVEL card says how the tack stands');
  g.vw = 1280; g.vh = 720; m.day = dayOf('storm');
  g.render();
  const chip = (g._marchStats || []).find((s) => s.key === 'DAY');
  ok(chip && chip.w > 0, '4e the March draws with the sky beside the day, and the DAY chip keeps its hover rect');
}

console.log(`\nV1197 OK: ${passed} checks — one law for the rider and every rival, and the Landsraad sits`);
process.exit(0);
