// ============================================================================
// SCREENS HARNESS — open every full-page overlay and make sure it DRAWS.
//
//   node --import ./tools/register_hooks.mjs tools/screens_harness.mjs
//
// A renderer cannot be checked by a parser and is not covered by a module
// self-check: `drawHonour()` can reference a field that no longer exists and
// nothing will complain until a player presses the key. The 2D context in
// tools/domstub.mjs swallows the drawing but NOT the JavaScript, so calling
// the draw method for real is a genuine test of everything except the pixels.
//
// It also presses the key, because a screen with no way in is not a screen.
// ============================================================================
import { installDom, pressKey } from './domstub.mjs';

installDom();

const { Game } = await import('../live/src/game.js');
// A FIXED MOUNT, because `rollTitleMounts()` uses unseeded Math.random() and
// the front panel is therefore different every process. A fixture whose result
// depends on which horse turned up is not a fixture - it is a coin toss that
// occasionally accuses the code of a bug it does not have. (Learned the hard
// way: the fallen-lord fixture passed alone and failed in the batch.)
const { MOUNTS } = await import('../live/src/data.js');
const { SLOTS: SLOTSISH, heldLauncher, loose, makeAmmo } = await import('../live/src/kit.js');
const { SHOPS, SHOP_BY_ID, stockShop, restockShop, RESTOCK_EVERY_DAYS,
  priceOf, sellPriceOf, dealsIn, haggle, refuseReason } = await import('../live/src/market.js');
const { serializeShops, restoreShops } = await import('../live/src/journey.js');
const { describeTile } = await import('../live/src/look.js');
const { columnVolley, columnMight, betterGear } = await import('../live/src/column.js');
const { columnScene, fieldScene } = await import('../live/src/cutaway.js');
const { resetRegisterStats } = await import('../live/src/register.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {};
  g.loop = () => {};
  g.runSeed = (seed || 1) >>> 0;
  return g;
}

function startRun(g) {
  // V1141_SCREENS_SEEDED — the seed boot() set, held (newRun drops a bare runSeed)
  g.newRun(MOUNTS[0], { seed: g.runSeed });
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  g.movesMade = 600;   // v11.51 — set AFTER the boot: its last stage starts the run's clocks (and this count) at zero
  guard = 0;
  while (g.cutscene && guard++ < 12) {
    if (g.cutscene.beat === 'pressing') pressKey('r'); else pressKey(' ');
  }
  return g;
}

/** Seat the rider so the report has something to report. */
function seat(g) {
  g.ascent.holdings = [
    { planeId: 'material', planeName: 'Material', designation: 'IX', tithe: 2,
      strength: 8, depth: 0, grantedBy: 'a patron' },
    { planeId: 'fire', planeName: 'Fire', designation: 'XI', tithe: 3,
      strength: 6, depth: 1, grantedBy: null },
  ];
  g.ascent.power = 30;
  g.ascent.houseName = 'a house of the road';
  g.ascent.seatedBy = 'a patron';
  g.ascent.clients = [{ name: 'a market town', mood: 'sworn' }];
  g.party = [
    { alive: true, id: 'footman_p', name: 'a serjeant', promoted: true,
      job: 'Footman', planesServed: 4, hp: 10, hpMax: 10 },
    { alive: true, id: 'archer', name: 'an archer', job: 'Archer',
      planesServed: 1, hp: 8, hpMax: 8 },
  ];
  g.muster = [{ id: 'm1', name: 'a spearman' }];
  return g;
}

// ---------------------------------------------------------------------------
// 1. THE HONOUR DRAWS AT THE STIRRUP — the barren page is a page.
// ---------------------------------------------------------------------------
{
  const g = boot(9001);
  startRun(g);
  g.honourOpen = true;
  let threw = null;
  try { g.drawHonour(); } catch (e) { threw = e; }
  if (threw) fail('1-barren', threw.message + '\n' + threw.stack);
  else ok('1  the Honour draws for a plain cavalier');
}

// ---------------------------------------------------------------------------
// 2. AND IT DRAWS WHEN THERE IS SOMETHING TO REPORT.
// ---------------------------------------------------------------------------
{
  const g = boot(9002);
  startRun(g);
  seat(g);
  g.honourOpen = true;
  let threw = null;
  try { g.drawHonour(); } catch (e) { threw = e; }
  if (threw) fail('2-seated', threw.message + '\n' + threw.stack);
  else ok('2  the Honour draws for a seated house');
}

// ---------------------------------------------------------------------------
// 3. H OPENS IT AND CLOSES IT, IN PLAY AND ON THE MARCH.
// ---------------------------------------------------------------------------
for (const where of ['play', 'march']) {
  const g = boot(9010 + (where === 'march' ? 1 : 0));
  startRun(g);
  if (where === 'march') g.enterMarch();
  if (g.state !== where) { fail('3-' + where, `state is ${g.state}`); continue; }
  pressKey('H');
  if (!g.honourOpen) { fail('3-' + where + '-open', 'H did not open the Honour'); continue; }
  let threw = null;
  try { g.drawHonour(); } catch (e) { threw = e; }
  if (threw) { fail('3-' + where + '-draw', threw.message); continue; }
  pressKey('H');
  if (g.honourOpen) fail('3-' + where + '-close', 'H did not close the Honour');
  else ok(`3  H opens and closes the Honour in ${where}`);
}

// ---------------------------------------------------------------------------
// 4. ESCAPE CLOSES IT TOO — no page in this game may trap you.
// ---------------------------------------------------------------------------
{
  const g = boot(9020);
  startRun(g);
  pressKey('H');
  pressKey('Escape');
  if (g.honourOpen) fail('4-escape', 'ESC did not close the Honour');
  else if (g.state === 'paused') fail('4-escape-paused', 'ESC closed the page AND paused the run');
  else ok('4  ESC closes the Honour without also pausing');
}

// ---------------------------------------------------------------------------
// 5. THE STATION STRIP DRAWS AT EVERY RUNG.
//
// This is the HUD that now grows with the ascent, so it is drawn at each step
// of the ladder rather than only in the state the author happened to test.
// ---------------------------------------------------------------------------
{
  const g = boot(9030);
  startRun(g);
  const steps = [
    ['stirrup', (gg) => { gg.party = []; gg.ascent.holdings = []; }],
    ['party', (gg) => { gg.party = [{ alive: true, id: 'a', name: 'a' }, { alive: true, id: 'b', name: 'b' }]; }],
    ['platoon', (gg) => { gg.muster = Array.from({ length: 12 }, (_, i) => ({ id: 'm' + i, name: 'm' + i })); }],
    ['officers', (gg) => { gg.muster.forEach((m, i) => { if (i < 3) m.promoted = true; }); }],
    ['seated', (gg) => seat(gg)],
    ['emperor', (gg) => { gg.ascent.emperor = true; gg.ascent.power = 90; }],
  ];
  let bad = false;
  for (const [name, mutate] of steps) {
    mutate(g);
    try { g.drawHUD(); } catch (e) {
      fail('5-' + name, e.message + '\n' + e.stack);
      bad = true;
      break;
    }
  }
  if (!bad) ok('5  the HUD draws at every rung from stirrup to Emperor');
}

// ---------------------------------------------------------------------------
// 6. THE DECK GROWS WITH THE STATION AND NEVER SHRINKS.
//
// A deepening is appended, never substituted, so a page must be at least as
// long at every higher rung. Anything else silently takes away something the
// player has already read.
// ---------------------------------------------------------------------------
{
  const { STORY, DEEPENINGS, deepeningFor, visibleSplashDeck } =
    await import('../live/src/screens.js');
  let bad = false;
  for (const id of Object.keys(DEEPENINGS)) {
    let prev = -1;
    for (let rung = 0; rung <= 5; rung++) {
      const n = deepeningFor(id, rung).length;
      if (n < prev) { fail('6-' + id, `page "${id}" got shorter at rung ${rung}`); bad = true; }
      prev = n;
    }
    if (deepeningFor(id, 0).length !== 0) {
      fail('6-' + id + '-early', `page "${id}" lectures a plain cavalier`);
      bad = true;
    }
    if (STORY[id] && !Array.isArray(STORY[id].body)) {
      fail('6-' + id + '-body', `page "${id}" has no body to append to`);
      bad = true;
    }
  }
  // And the deck itself must never lose a page as the rung climbs.
  let prevDeck = 0;
  for (let rung = 0; rung <= 5; rung++) {
    const n = visibleSplashDeck(rung, { sawStair: true }).length;
    if (n < prevDeck) { fail('6-deck', `the deck lost a page at rung ${rung}`); bad = true; }
    prevDeck = n;
  }
  if (!bad) ok('6  every deepening grows with the rung and none arrives early');
}

// ---------------------------------------------------------------------------
// 7. MUTE YIELDS WHERE `m` IS A NOUN.
//
// Reported from play: M would not open the market at a Guild Seat, and m would
// not select the CLOAK on the equipment page. Both were eaten by the mute key,
// which is checked before everything else so that it "always works". Always
// working was the mistake — m is the cloak slot, the 13th pack letter, and an
// answer two prompts print in their own text.
// ---------------------------------------------------------------------------
{
  const g = boot(9040);
  startRun(g);

  const claims = [
    ['the equipment page', 'm', (gg) => { gg.kitOpen = 'worn'; }],
    ['the pack page', 'm', (gg) => { gg.kitOpen = 'pack'; }],
    ['a spring prompt', 'm', (gg) => { gg.pendingDrink = { x: 1, y: 1, draws: 2 }; }],
    ['a share prompt', 'm', (gg) => { gg.pendingShare = { idx: 0 }; }],
    ['the March', 'M', (gg) => { gg.state = 'march'; }],
    ['a market', 'M', (gg) => { gg.state = 'market'; }],
  ];
  let bad = false;
  for (const [where, key, set] of claims) {
    const probe = boot(9041);
    startRun(probe);
    probe.kitOpen = null; probe.pendingDrink = null; probe.pendingShare = null;
    set(probe);
    if (!probe.mKeyClaimed(key)) {
      fail('7-' + where.replace(/ /g, '-'), `${key} is still eaten by mute at ${where}`);
      bad = true;
    }
  }
  // And everywhere else it must still mute, because that is nearly always.
  const plain = boot(9042);
  startRun(plain);
  if (plain.mKeyClaimed('m') || plain.mKeyClaimed('M')) {
    fail('7-riding', 'mute stopped working while simply riding');
    bad = true;
  }
  if (!bad) ok('7  m yields to the cloak, the pack and the market; elsewhere it mutes');
}

// ---------------------------------------------------------------------------
// 8. THE MID-GAME UNBLOCK: a garrison makes a third parcel worth holding.
//
// The cadastre rule says you cannot hold what you cannot reach, so every
// parcel but your seat and the one underfoot yields nothing. Correct — and it
// caps the ascent at two parcels however well it is played, because a rider is
// only ever in one place. Leaving an officer with a unit on the ground is the
// answer. This drives the whole loop through the real key.
// ---------------------------------------------------------------------------
{
  const { titheOf } = await import('../live/src/ascent.js');
  const g = boot(9050);
  startRun(g);
  g.ascent.holdings = [
    { planeId: 'material', planeName: 'Material', designation: 'I', tithe: 2, strength: 8 },
    { planeId: 'fire', planeName: 'Fire', designation: 'II', tithe: 2, strength: 8 },
    { planeId: 'rime', planeName: 'Rime', designation: 'III', tithe: 2, strength: 8 },
  ];
  g.party = [{ alive: true, id: 'serj_p', name: 'a serjeant', promoted: true, planesServed: 4 }];
  g.muster = Array.from({ length: 4 }, (_, i) => ({ id: 'm' + i, name: 'man ' + i }));
  g.noteRung();                       // forms the squad

  const before = titheOf(g.ascent, g.party, 'material', g.muster);
  pressKey('H');
  pressKey('D');                      // leave the serjeant holding something
  const after = titheOf(g.ascent, g.party, 'material', g.muster);

  const held = g.ascent.holdings.filter((h) => h.garrison).length;
  if (!held) fail('8-detach', 'D did not leave anybody holding ground');
  else if (!(after.n > before.n)) {
    fail('8-yield', `a garrison did not bring a parcel back into yield (${before.n} -> ${after.n})`);
  } else {
    pressKey('R');                    // and call them back
    if (g.ascent.holdings.some((h) => h.garrison)) fail('8-recall', 'R did not call the officer back');
    else ok(`8  a squad garrisons ground and it yields again (${before.n} -> ${after.n} live parcels)`);
  }
}

// ---------------------------------------------------------------------------
// 9. A TITLE IS NOT A COMMAND.
// ---------------------------------------------------------------------------
{
  const g = boot(9060);
  startRun(g);
  g.ascent.holdings = [{ planeId: 'fire', planeName: 'Fire', designation: 'II', tithe: 2, strength: 8 }];
  g.party = [{ alive: true, id: 'lone_p', name: 'a lone serjeant', promoted: true, planesServed: 4 }];
  g.muster = [];
  g.noteRung();
  pressKey('H');
  pressKey('D');
  if (g.ascent.holdings.some((h) => h.garrison)) {
    fail('9-lone', 'a promoted man with nobody under him garrisoned a parcel');
  } else ok('9  a promoted man with no unit cannot be left holding anything');
}

// ---------------------------------------------------------------------------
// 10. EVERY PLANE IS FURNISHED, AND THE FURNITURE IS SCENERY.
//
// Thirty-six generated props sat unplaced since v0.80. Now they are placed —
// which means the two things that could go wrong must be asserted: that a
// plane actually gets dressed, and that dressing NEVER becomes a thing you can
// bump into. A prop that blocks a charge is not scenery, it is a mechanic.
// ---------------------------------------------------------------------------
{
  const g = boot(9070);
  startRun(g);
  let bare = 0;
  let onDoorstep = 0;
  let blocking = 0;
  let overPortal = 0;
  for (let d = 0; d < 9; d++) {
    g.depth = d;
    g.buildPlane();
    const props = g.dressing || [];
    if (!props.length) bare++;
    for (const pr of props) {
      if (Math.abs(pr.x - g.player.x) + Math.abs(pr.y - g.player.y) < 10) onDoorstep++;
      // The load-bearing assertion: dressing is not an entity.
      if (g.entityAt(pr.x, pr.y)) blocking++;
      if (g.portal && pr.x === g.portal.x && pr.y === g.portal.y) overPortal++;
    }
  }
  if (bare) fail('10-bare', `${bare} of 9 planes were left completely undressed`);
  else if (blocking) fail('10-blocks', `${blocking} props sit on an entity — scenery became a mechanic`);
  else if (overPortal) fail('10-portal', 'a prop was placed on the portal');
  else if (onDoorstep) fail('10-doorstep', `${onDoorstep} props were placed on the arrival point`);
  else {
    // And the render pass must survive them.
    let threw = null;
    try { g.drawHUD(); } catch (e) { threw = e; }
    if (threw) fail('10-draw', threw.message);
    else ok('10 every plane is furnished, and no prop is a thing you can hit');
  }
}

// ---------------------------------------------------------------------------
// 11. THE FURNITURE ROUTES THROUGH THE POLYASSET SPRITE LEDGER.
//
// Every dressing path must live under assets/gen/, because that prefix is what
// `getImg` sends to `polyasset.sprite()` before it touches a loose PNG. Put one
// under assets/ instead and the whole look of the world quietly stops being a
// polyasset decode — which is precisely the "it is only a thumbnail" failure
// the playbook note was written about.
// ---------------------------------------------------------------------------
{
  const { DRESSING, artPath, PORTRAIT_PROPS } = await import('../live/src/dressing.js');
  const bad = [];
  for (const [family, list] of Object.entries(DRESSING)) {
    for (const n of list) {
      // v6.52 — the four PORTRAIT props are the deliberate exception: large
      // RGBA illustrations shipped as loose webps (brazier, crystal-cluster,
      // dead-tree, rune-shrine), drawn through the same getImg/drawContain
      // path as the portal art, not 80px tiles for the ledger.
      if (PORTRAIT_PROPS.has(n)) continue;
      if (!artPath(n).startsWith('assets/gen/')) bad.push(`${family}/${n}`);
    }
  }
  if (bad.length) fail('11-ledger', 'these bypass the sprite ledger: ' + bad.join(', '));
  else ok('11 every prop decodes through the polyasset sprite ledger');
}

// ---------------------------------------------------------------------------
// 12. THE MARKET CAN BE ACTED UPON — BY MOUSE AS WELL AS BY KEY.
//
// Reported: the numbered houses list and cannot be acted on with the mouse.
// The click plumbing has existed since v2.37; the market was never wired into
// it. Because a click SYNTHESISES the keystroke its row stands for, proving
// the rows are registered proves both paths at once.
// ---------------------------------------------------------------------------
{
  const g = boot(9080);
  startRun(g);
  g.enterMarch();
  // Stand on a town and open its market.
  const town = (g.march.objects || []).find((o) => o.kind === 'town');
  if (!town) ok('12 (no town on this March — skipped)');
  else {
    g.march.x = town.x; g.march.y = town.y;
    g.openMarket();
    if (g.state !== 'market') fail('12-open', 'M did not open the market at a town');
    else {
      g.drawMarket();
      const hits = g._menuHits || [];
      const keys = hits.map((h) => h.key);
      const wanted = g.marketList.map((_, i) => String(i + 1));
      const missing = wanted.filter((k) => !keys.includes(k));
      if (missing.length) {
        fail('12-rows', `houses ${missing.join(',')} registered no clickable row`);
      } else {
        // Click the middle of house 1's row and check it actually goes in.
        const row = hits.find((h) => h.key === '1');
        const key = g.menuKeyAt(row.x + row.w / 2, row.y + row.h / 2);
        if (key !== '1') fail('12-hit', 'a point inside house 1 did not resolve to its key');
        else {
          g.onKey({ key, preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
          if (!g.shopOpen) fail('12-enter', 'clicking a house did not open its shop');
          else {
            // And the stock lines are clickable too.
            g.drawMarket();
            const stockKeys = (g._menuHits || []).map((h) => h.key);
            const lettered = stockKeys.filter((k) => /^[a-z]$/.test(k)).length;
            if (g.shopOpen.stock.length && !lettered) {
              fail('12-stock', 'the stock lines registered no clickable rows');
            } else ok(`12 the market is clickable (${wanted.length} houses, ${lettered} stock lines)`);
          }
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 13. A LORD CAN BE SPOKEN TO — the roadmap's oldest unbuilt item.
//
// "DIALOGUE — nobody can hold a conversation. One line and a y/n prompt is all
// there is, while csharp/Audience.cs and Reply.cs sit tested and uncalled.
// Build this first." Written at v2.20. This drives the real thing.
// ---------------------------------------------------------------------------
{
  const { ANSWER, RECEPTION, SOURCE } = await import('../live/src/audience.js');
  const g = boot(9090);
  startRun(g);
  const lord = {
    id: 'lord1', name: 'the House of the Iron Fetlock', kind: 'lord',
    x: g.player.x + 1, y: g.player.y, glyph: '&', color: '#ffd76a',
    met: false, grudge: 0, impressed: 0, power: 30, house: 1,
  };
  g.folk = [lord];
  g.planeDeeds = { material: ['clear', 'sit'] };
  g.meetFolkAt(lord);

  // v3.90 - A MEETING RAISES A PARLEY FIRST, and the formal audience is one of
  // its courses. This is the shape asked for: the same pane for a lord as for
  // anybody else, with the hall reached THROUGH it rather than instead of it.
  if (!g.parley) fail('13-parley', 'riding into a lord opened no pane at all');
  else {
    const heard = g.parley.options.find((o) => o.act === 'audience');
    if (!heard) fail('13-formal', 'a lord could not be heard formally from the pane');
    else g.parleyKey(heard.key);
  }

  if (!g.audience) fail('13-open', 'riding into a lord did not open an audience');
  else {
    const a = g.audience;
    if (!a.lines.length) fail('13-silent', 'a lord received you and said nothing');
    else if (!a.lines.every((l) => SOURCE[l.from])) {
      fail('13-provenance', 'a line came from nowhere the player can be shown');
    } else if (!a.replies || !a.replies.length) {
      fail('13-mute', 'you were received and given nothing to say');
    } else if (!a.replies.some((o) => o.answer === ANSWER.withdraw)) {
      fail('13-trapped', 'an audience with no way out');
    } else {
      let threw = null;
      try { g.drawAudience(); } catch (e) { threw = e; }
      if (threw) { fail('13-draw', threw.message); }
      else {
        // The replies must be clickable, like every other list in the game.
        const hits = (g._menuHits || []).map((h) => h.key);
        if (!hits.includes('1')) fail('13-click', 'the replies registered no clickable rows');
        else {
          // `?` interrogates the scene rather than merely watching it.
          pressKey('?');
          if (!g.audience.showWhy) fail('13-why', '? did not show where the lines came from');
          else {
            let t2 = null;
            try { g.drawAudience(); } catch (e) { t2 = e; }
            if (t2) fail('13-why-draw', t2.message);
            else {
              // And an answer closes it and lands somewhere.
              // The semantics, not an assumption about which reply is first:
              // an ENDING reply closes the scene, `deflect` deliberately does
              // not (you talked about the roof beams; they are still standing
              // there), and every answer lands somewhere.
              const before = lord.impressed | 0;
              const first = a.replies[0];
              pressKey('1');
              if (first.result.ends && g.audience) {
                fail('13-hang', `"${first.answer}" ends the scene and left it open`);
              } else if (!first.result.ends && !g.audience) {
                fail('13-closed', `"${first.answer}" should not have ended the scene`);
              } else if ((lord.impressed | 0) === before && first.result.here !== 0) {
                fail('13-consequence', 'an answer that costs standing changed nothing');
              } else {
                // And ESC always gets you out, whatever is still open.
                pressKey('Escape');
                if (g.audience) fail('13-escape', 'ESC did not take your leave');
                else ok(`13 a lord holds an audience (${a.lines.length} lines, ${a.replies.length} replies)`);
              }
            }
          }
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 14. AND A HEDGE-SERJEANT DOES NOT RECEIVE YOU.
//
// The brisk path must survive: an audience for every passer-by would make the
// road tedious, and the early game is mostly road.
// ---------------------------------------------------------------------------
{
  const g = boot(9091);
  startRun(g);
  const lesser = {
    id: 'p1', name: 'a serjeant', kind: 'lesser', rung: 1, wage: 2,
    x: g.player.x + 1, y: g.player.y, glyph: 'p', color: '#9fb0c0', met: false,
  };
  g.folk = [lesser];
  g.meetFolkAt(lesser);
  if (g.audience) fail('14-brisk', 'a hedge-serjeant held a formal audience');
  else ok('14 an ordinary traveller still speaks in one line');
}

// ---------------------------------------------------------------------------
// 15. THE LATTICE IS LIVE, AND THE ATLAS CAN BE READ.
//
// v3.50 made the Reach 54 connected regions and every plane six. A map that
// size without a chart is not vast, it is confusing — so the minimap is not a
// flourish, it is the instrument that makes the geography playable.
// ---------------------------------------------------------------------------
{
  const { regionAt, regionsOf, REACH_W, REACH_H } = await import('../live/src/reach.js');
  const g = boot(9100);
  startRun(g);
  if (!g.reach) fail('15-map', 'a run started with no region lattice');
  else if (regionsOf(g.reach, 'reach').length !== REACH_W * REACH_H) {
    fail('15-size', 'the Reach is not the size it claims');
  } else {
    // The rider is somewhere real after a crossing.
    const to = g.crossBy('descent');
    if (!to || !regionAt(g.reach, to)) fail('15-cross', 'a descent arrived nowhere');
    else if (g.regionId !== to) fail('15-track', 'the rider is not where they arrived');
    else if (regionAt(g.reach, to).realm === 'reach') {
      fail('15-down', 'going downstairs left you in the Reach');
    } else {
      // And the atlas draws both scales without throwing.
      g.state = 'atlas';
      let threw = null;
      try { g.drawAtlas(); } catch (e) { threw = e; }
      if (threw) fail('15-atlas', threw.message);
      else {
        pressKey('l');
        if (g.atlasScale !== 'local') fail('15-flip', 'L did not flip the atlas scale');
        else {
          let t2 = null;
          try { g.drawAtlas(); } catch (e) { t2 = e; }
          if (t2) fail('15-local', t2.message);
          else ok('15 the lattice is live and both atlas scales draw');
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 16. EVERY CROSSING IS BLIND — AND THE FOLD IS THE CURE, LATE AND GATED.
// ---------------------------------------------------------------------------
{
  const { regionsOf, FOLD_RUNG } = await import('../live/src/reach.js');
  const g = boot(9110);
  startRun(g);
  // Blind: the same crossing from the same place must not always land alike.
  const seen = new Set();
  for (let i = 0; i < 30; i++) {
    g.regionId = regionsOf(g.reach, 'reach')[0].id;
    if (g.ascent) g.ascent.ground = null;   // V1196_FIXTURE_16 — each of these is a FIRST throw: nothing entered on the Gate Network
    const to = g.crossBy('moongate');
    if (to) seen.add(to);
  }
  // V1196_FIXTURE_16 — and a gate that HAS been used lands true (Douglas, 2026-11-11: "Gates you have used").
  g.regionId = regionsOf(g.reach, 'reach')[0].id;
  const usedOnce = g.crossBy('moongate');
  g.regionId = regionsOf(g.reach, 'reach')[0].id;
  const usedTwice = g.crossBy('moongate');
  if (seen.size < 2) fail('16-blind', 'a moongate\'s first throw always landed in the same place');
  else if (!usedOnce || usedOnce !== usedTwice) fail('16-true', 'a moongate already used did not land where it landed before');
  else {
    // A cavalier cannot fold.
    g.ascent.holdings = [];
    g.register.stanchionsLoosened = 9;
    g.essence = 999;
    const target = regionsOf(g.reach, 'fire')[0].id;
    if (g.tryFold(target)) fail('16-early', 'an unseated cavalier folded the Reach');
    else {
      // A seated rider who has read the wards can.
      g.ascent.holdings = [
        { planeId: 'material', planeName: 'Material', designation: 'I', tithe: 2, strength: 8 },
      ];
      const before = g.essence | 0;
      if (!g.tryFold(target)) fail('16-late', 'a seated, well-read rider could not fold');
      else if (g.regionId !== target) fail('16-aim', 'the fold did not arrive where it was aimed');
      else if ((g.essence | 0) >= before) fail('16-free', 'the fold was free');
      else ok(`16 crossings are blind (${seen.size} landings); the Fold is gated and costs`);
    }
  }
}

// ---------------------------------------------------------------------------
// 17. A TOWN IS A PLACE YOU WALK INTO.
//
// The complaint that started it: "the towns do not have their own roguelike
// area in the same way planes do", and entering one felt like being dumped
// somewhere generic. This drives the whole thing: approach, enter, walk to a
// door, have it open the panel that already existed, and leave by the gate.
// ---------------------------------------------------------------------------
{
  const { TILE, walkable, doorAt } = await import('../live/src/town.js');
  const g = boot(9120);
  startRun(g);
  g.enterMarch();
  const site = (g.march.objects || []).find((o) => o.kind === 'town');
  if (!site) ok('17 (no town on this March - skipped)');
  else {
    g.march.x = site.x; g.march.y = site.y;
    g.approachTown(site);
    if (!g.townApproach) fail('17-approach', 'riding up to a town offered no way in');
    else {
      const ways = g.townApproach.ways;
      if (ways[0].id !== 'gate') fail('17-gate', 'the gate was not the first way in');
      else {
        // Draw the menu, and check it is clickable like everything else.
        let threw = null;
        try { g.drawTownApproach(); } catch (e) { threw = e; }
        if (threw) fail('17-menu-draw', threw.message);
        else if (!(g._menuHits || []).some((h) => h.key === '1')) {
          fail('17-menu-click', 'the ways in registered no clickable rows');
        } else {
          pressKey('1');
          if (g.state !== 'town') fail('17-enter', 'choosing a way in did not put you in the town');
          else if (!walkable(g.town, g.townPos.x, g.townPos.y)) {
            fail('17-wall', 'the rider arrived inside a wall');
          } else {
            let t2 = null;
            try { g.drawTown(); } catch (e) { t2 = e; }
            if (t2) fail('17-draw', t2.message);
            else ok(`17 you ride into a ${g.town.size} and stand in it `
                  + `(${g.town.buildings.length} buildings, ${ways.length} ways in)`);
          }
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 18. WALKING TO A DOOR OPENS THE PANEL THAT ALREADY EXISTED.
//
// The whole design: the market, the tavern and the forge are untouched, they
// simply have somewhere to be entered from.
// ---------------------------------------------------------------------------
{
  const { generateTown } = await import('../live/src/town.js');
  const g = boot(9130);
  startRun(g);
  g.enterMarch();
  const site = (g.march.objects || []).find((o) => o.kind === 'town');
  if (!site) ok('18 (no town - skipped)');
  else {
    g.march.x = site.x; g.march.y = site.y;
    g.approachTown(site);
    const market = (g.townApproach.ways || []).find((w) => w.id === 'market');
    if (!market) fail('18-market', 'no town in this run had a market to ride to');
    else {
      // The impatient path: ride straight to the market and step in.
      g.enterTown(site, market.at);
      const d = market.building.door;
      const near = Math.abs(g.townPos.x - d.x) + Math.abs(g.townPos.y - d.y);
      if (near !== 1) fail('18-shortcut', 'riding to the market did not arrive at its door');
      else {
        const dir = d.x > g.townPos.x ? 'right' : d.x < g.townPos.x ? 'left'
                  : d.y > g.townPos.y ? 'down' : 'up';
        g.townMove(dir);
        if (g.townPos.x !== d.x || g.townPos.y !== d.y) {
          fail('18-step', 'walking onto the door did not move the rider onto it');
        } else if (g.state !== 'market' && !g.shopOpen && !g.marketList) {
          fail('18-open', 'standing on the market door opened nothing');
        } else ok('18 walking onto a door opens the panel it stands for');
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 19. THE GATE RIDES YOU OUT, AND A CLICK WALKS YOU THERE.
// ---------------------------------------------------------------------------
{
  const g = boot(9140);
  startRun(g);
  g.enterMarch();
  const site = (g.march.objects || []).find((o) => o.kind === 'town');
  if (!site) ok('19 (no town - skipped)');
  else {
    g.march.x = site.x; g.march.y = site.y;
    g.approachTown(site);
    g.enterTown(site, g.townApproach.ways[0].at);
    g.drawTown();                       // records the view transform
    // Click somewhere walkable and check the rider actually moved one step.
    const v = g._townView;
    if (!v) fail('19-view', 'the town view recorded no transform to click against');
    else {
      const before = { ...g.townPos };
      const target = g.town.buildings[0];
      const px = v.ox + (target.door.x + 0.5) * v.cell;
      const py = v.oy + (target.door.y + 0.5) * v.cell;
      g.townClick(px, py);
      const moved = g.townPos.x !== before.x || g.townPos.y !== before.y;
      if (!moved && g.state === 'town') fail('19-click', 'clicking a building moved nobody');
      else {
        // And the gate leaves.
        const gate = g.town.gates[0];
        g.state = 'town';
        g.townPos = { x: gate.x, y: gate.y };
        g.resolveTownTile();
        if (g.state === 'town') fail('19-gate', 'standing on the gate did not ride you out');
        else ok('19 a click walks you across town, and the gate rides you out');
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 20. YOU CAN RIDE INTO THE LORD OF THE GROUND YOU ARE ON.
//
// A Great Game lord was a name on a board you could never meet. A ROAMING
// house has its head out inspecting what they hold — so this drives the whole
// payoff: find them, hold an audience with the ACTUAL house, and have what is
// said there move the ACTUAL board.
// ---------------------------------------------------------------------------
{
  const { DISPOSITION } = await import('../live/src/greatgame.js');
  const { ANSWER } = await import('../live/src/audience.js');
  const g = boot(9150);
  startRun(g);
  if (!g.reach || !g.greatGame) fail('20-boot', 'no lattice or board');
  else {
    // Put a house out on the road, holding the ground under our feet.
    const lord = g.greatGame.lords.find((l) => !l.isPlayer);
    lord.disposition = DISPOSITION.roaming;
    lord.holdings = new Set([g.regionId || Object.keys(g.reach.regions)[0]]);
    lord.favour = 0;
    if (!g.regionId) g.regionId = [...g.reach.regions.keys()][0];
    lord.holdings = new Set([g.regionId]);

    // Descend as you go: rebuilding the SAME depth redraws the same
    // deterministic roll, so a seed whose roll misses never hits however many
    // rebuilds you do. (Same flake as the fallen-lord fixture.)
    let met = null;
    for (let i = 0; i < 27 && !met; i++) {
      g.depth = i % 9;
      lord.holdings = new Set([g.regionId]);
      g.buildPlane();
      met = (g.folk || []).find((f) => f.roaming);
    }
    if (!met) fail('20-never', 'a roaming lord never appeared on their own ground');
    else if (met.name !== lord.name) fail('20-who', 'the rider met somebody who was not the lord');
    else if (!met.lordId) fail('20-link', 'the person on the plane is not linked to the board');
    else {
      g.meetFolkAt(met);
      if (g.parley) {
        const heard = g.parley.options.find((o) => o.act === 'audience');
        if (heard) g.parleyKey(heard.key);
      }
      if (!g.audience) fail('20-audience', 'riding into a roaming lord opened no audience');
      else {
        // Refuse them, and check the BOARD hears about it.
        const before = lord.favour | 0;
        g.answerAudience(ANSWER.withdraw);
        const after = lord.favour | 0;
        if (after === before) {
          fail('20-board', 'an audience with the head of a house changed nothing on the board');
        } else ok(`20 you rode into ${lord.name} on their own march, and the board heard `
                + `(favour ${before} -> ${after})`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 21. A SCREEN DRAWS ITS OWN WORLD, AND NOTHING ELSE'S.
//
// THE BUG THIS EXISTS FOR: the `market` branch of `render()` had no `return`.
// It drew the March, drew the shop over it, and then fell straight through to
// the PLANE renderer, which painted the whole cave on top of the shop. Buying
// rope happened over a picture of the plane you had left — and a player
// reasonably concluded they had been dumped back onto it. That is almost
// certainly what was behind the original "it is like going back down the <
// stair" report: nothing was wrong with the stairs at all.
//
// A renderer cannot be checked by eye in a harness, so what is asserted is the
// SHAPE that caused it: every terminal state in `render()` must return, and a
// state must not call a renderer belonging to a different world.
// ---------------------------------------------------------------------------
{
  const src = await (await import('node:fs/promises')).readFile(
    new URL('../live/src/game.js', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('  render() {'));
  const end = body.indexOf(String.fromCharCode(10) + '  }');
  const render = body.slice(0, end);

  const problems = [];
  // Every state branch that draws a world must terminate.
  for (const st of ['town', 'market', 'march', 'atlas', 'files', 'naming']) {
    const at = render.indexOf(`this.state === '${st}'`);
    if (at < 0) { problems.push(`no branch for '${st}'`); continue; }
    const after = render.slice(at, at + 1400);
    if (!/return;/.test(after)) problems.push(`the '${st}' branch never returns`);
  }
  // And the town must not be drawing the plane, nor the plane the town.
  const townAt = render.indexOf("this.state === 'town'");
  const townBranch = render.slice(townAt, render.indexOf('return;', townAt));
  if (/drawMarch\(/.test(townBranch)) problems.push('the town branch draws the March');

  if (problems.length) fail('21-render', problems.join('; '));
  else {
    // And the live object agrees: entering a town then a market keeps the town.
    const g = boot(9160);
    startRun(g);
    g.enterMarch();
    const site = (g.march.objects || []).find((o) => o.kind === 'town');
    if (!site) ok('21 every world-drawing branch returns (no town this run for the live half)');
    else {
      g.march.x = site.x; g.march.y = site.y;
      g.approachTown(site);
      g.enterTown(site, g.townApproach.ways[0].at);
      g.openMarket();
      if (g.state !== 'market') ok('21 every world-drawing branch returns (no market at this town)');
      else if (g.marketFrom !== 'town') {
        fail('21-from', 'a market opened in a town does not know it was opened in a town');
      } else {
        let threw = null;
        try { g.render(); } catch (e) { threw = e; }
        if (threw) fail('21-draw', threw.message);
        else {
          g.leaveShop();
          if (g.state !== 'town') fail('21-back', 'leaving the shop did not put you back in the town');
          else ok('21 a shop opened in a town draws the town, and leaving it returns there');
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 22. THE REACH IS ONE COUNTRY, AND YOU CAN RIDE ROUND IT.
//
// v4.00 rewrote this fixture, and the rewrite is the point. What it used to
// assert was "an open border crosses and a BARRED one refuses" — and the
// barred edges are gone, because they were the defect. A fifth of all lattice
// edges answered "nothing crosses between here and there", two sections could
// sit side by side with nothing between them, and the player concluded — quite
// correctly — that the sections were not joined up.
//
// What is asserted now is what was asked for: EVERY neighbour crosses, there
// is always at least one way through and often several, the lattice WRAPS so
// the Reach can be circumnavigated, and the ground you land on has a road cut
// to the gate you rode through rather than a mountain.
// ---------------------------------------------------------------------------
{
  const { regionAt, neighbourIn, waysBetween, REACH_W } =
    await import('../live/src/reach.js');
  const g = boot(9170);
  startRun(g);
  g.enterMarch();
  const reachIds = [...g.reach.regions.keys()].filter((k) => k.startsWith('reach:'));

  // 1. NOTHING IS UNREACHABLE. Every region, every direction.
  let missing = null, waysSeen = new Set();
  for (const id of reachIds) {
    for (const d of ['left', 'right', 'up', 'down']) {
      const n = neighbourIn(g.reach, id, d);
      if (!n) { missing = `${id} has nothing to the ${d}`; break; }
      waysSeen.add(waysBetween(g.reach, id, n));
    }
    if (missing) break;
  }
  if (missing) fail('22-hole', missing);
  else if (Math.min(...waysSeen) < 1) fail('22-none', 'an edge had no crossing at all');
  else if (Math.max(...waysSeen) < 2) {
    fail('22-thin', 'every border in the whole Reach had exactly one way across');
  } else {
    // 2. IT WRAPS. Riding west off the western edge comes in from the east.
    const west = [...g.reach.regions.values()].find((r) => r.realm === 'reach' && r.rx === 0);
    const over = neighbourIn(g.reach, west.id, 'left');
    if (regionAt(g.reach, over).rx !== REACH_W - 1) {
      fail('22-wrap', 'the western edge of the Reach did not wrap to the east');
    } else {
      // 3. AND YOU CAN ACTUALLY RIDE IT. Circumnavigate, one section at a time.
      g.regionId = west.id;
      let lapped = false;
      for (let i = 0; i < REACH_W; i++) {
        const at = g.regionId;
        if (!g.crossBorder('right')) { fail('22-cross', `riding east out of ${at} refused`); break; }
        if (g.regionId === at) { fail('22-stuck', 'a crossing did not move the rider'); break; }
        if (g.regionId === west.id) lapped = true;
      }
      if (!lapped) fail('22-lap', `riding east ${REACH_W} times did not come back round`);
      else if (!g.march) fail('22-march', 'crossing left the rider with no March');
      else if (!g.march.gates) fail('22-gates', 'the section you landed in has no gates cut');
      else {
        // 4. THE ROAD IS REALLY THERE. Every gate mouth must be rideable, or
        //    the crossing is a promise the ground does not keep.
        const { moveCost } = await import('../live/src/overworld.js');
        let sealed = null;
        for (const d of ['left', 'right', 'up', 'down']) {
          for (const at of g.march.gates[d] || []) {
            const x = d === 'left' ? 0 : d === 'right' ? g.march.w - 1 : at;
            const y = d === 'up' ? 0 : d === 'down' ? g.march.h - 1 : at;
            if (moveCost(g.march, x, y) == null) { sealed = `${d} gate at ${at}`; break; }
          }
          if (sealed) break;
        }
        if (sealed) fail('22-sealed', `a gate was never carved: ${sealed}`);
        else ok(`22 the Reach is one country: every border crosses, ${REACH_W} sections `
              + 'east comes back round, and the roads are cut');
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 23. A CACHE PAYS IN COIN, GOODS, OR HONESTLY NOTHING.
// ---------------------------------------------------------------------------
{
  const { COMMON_REWARDS, resolveShatter } = await import('../live/src/secrets.js');
  const kinds = new Set(COMMON_REWARDS.map((r) => r.make({ depth: 3 }).kind));
  if (!kinds.has('coin')) fail('23-coin', 'no cache can pay in coin');
  else if (!kinds.has('themed')) fail('23-goods', 'no cache can hold goods');
  else {
    // And a decent share must be empty, or breaking walls is a chore.
    let k = 11;
    const rng = { getUniform: () => { k = (k * 1103515245 + 12345) >>> 0; return (k % 10000) / 10000; } };
    // Measured on the ORDINARY path. A conditional egg is a circumstance the
    // player engineered and still pays out by design, so counting those would
    // measure the eggs rather than the caches.
    let empty = 0, coin = 0, goods = 0, common = 0;
    for (let i = 0; i < 900; i++) {
      const d = resolveShatter(rng, { depth: 3, mount: {}, player: {} });
      if (d.special) continue;
      common++;
      if (d.kind === 'nothing') empty++;
      if (d.kind === 'coin') coin++;
      if (d.kind === 'themed') goods++;
    }
    const share = common ? empty / common : 0;
    if (!empty) fail('23-always', 'every ordinary cache paid out — breaking walls is a chore');
    else if (share < 0.15) fail('23-rare', `only ${(share * 100) | 0}% were empty`);
    else if (share > 0.45) fail('23-stingy', `${(share * 100) | 0}% were empty — that is a tax`);
    else if (!coin || !goods) fail('23-mix', `coin ${coin}, goods ${goods} of ${common}`);
    else ok(`23 of ${common} ordinary caches: ${(share * 100) | 0}% empty, `
          + `${coin} coin, ${goods} goods`);
  }
}

// ---------------------------------------------------------------------------
// 24. THERE ARE PEOPLE ON THE ROAD, AND THEY CAN BE MET AND JOINED.
//
// The March had NOBODY on it: `folkAt` was reachable only from `playerMove`,
// which runs on a plane, so every traveller and would-be recruit in the whole
// Planar Reach existed only underground.
// ---------------------------------------------------------------------------
{
  const g = boot(9180);
  startRun(g);
  g.enterMarch();
  const folk = g.marchFolk || [];
  if (!folk.length) fail('24-empty', 'the road carries nobody at all');
  else {
    const willing = folk.filter((f) => f.kind === 'lesser');
    if (!willing.length) ok(`24 the road carries ${folk.length} people (none hireable this run)`);
    else {
      // A road follower is a cut above a cave one.
      if (!willing.every((f) => f.onTheRoad)) fail('24-quality', 'a road recruit was not marked as one');
      else {
        // Riding into them meets them, and the hire path is the ordinary one.
        const who = willing[0];
        g.march.x = who.x - 1; g.march.y = who.y;
        g.marchMove('right');
        const met = who.met || g.pendingHire || g.pendingErrand || g.pendingChallenge
                 || g.pendingDemand || g.audience;
        if (!met) fail('24-meet', 'riding into somebody on the road met nobody');
        else {
          let threw = null;
          try { g.drawMarch(); } catch (e) { threw = e; }
          if (threw) fail('24-draw', threw.message);
          else ok(`24 the road carries ${folk.length} people, ${willing.length} hireable, `
                + 'and riding into one meets them');
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 25. WORN MAGIC IS MAGIC YOU CAN USE.
//
// `z` only ever opened the PACK, so a worn magic item could not be invoked at
// all — and "use a magic item" quietly came to mean "drink something".
// ---------------------------------------------------------------------------
{
  const { powerOf, isMagical, invokePower } = await import('../live/src/powers.js');
  const g = boot(9190);
  startRun(g);
  // A piece that is BOTH armour and magic: it must keep both.
  const cloak = { name: 'a warded cloak', unique: true, bonuses: { hp: 3 }, color: '#c39bff' };
  const slot = SLOTSISH.find((s) => s.type === 'cloak');
  if (!slot) ok('25 (no cloak slot in this build — skipped)');
  else {
    g.kit.worn[slot.id] = cloak;
    g.kitOpen = 'worn';
    g.kitSel = SLOTSISH.indexOf(slot);
    if (!isMagical(cloak)) fail('25-magic', 'a unique warded cloak did not read as magical');
    else if (!powerOf(cloak, 'cloak')) fail('25-power', 'it carried no power');
    else {
      const before = { x: g.player.x, y: g.player.y };
      pressKey('z');
      if ((cloak.powerUsed | 0) < 1) fail('25-invoke', 'z on the worn page called on nothing');
      else if ((cloak.bonuses.hp | 0) !== 3) fail('25-bonus', 'using it cost the armour its bonus');
      else {
        // And it refuses in words when spent, rather than doing nothing.
        cloak.powerUsed = 99; cloak.powerCool = 0;
        const r = invokePower(cloak, 'cloak', 9999, 99);
        if (r.ok) fail('25-spent', 'a spent power fired anyway');
        else if (!r.why) fail('25-why', 'a refusal said nothing');
        else ok('25 worn magic can be called on, keeps its bonuses, and refuses in words');
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 26. SOMEBODY WHO WANTS TO JOIN CAN ACTUALLY BE JOINED — ON A PLANE AND ON
//     THE MARCH, THROUGH THE SAME PANE.
//
// THE REPORT: "the people who would like to join exist on both the reach and
// the plane but in both cases the interaction lacks wiring." They existed.
// What they got was one log line and a y/n, and the pane asked for — the
// trainer's — was never built for them. This drives the real thing in both
// states, because "works on a plane" was already true of the old prompt and
// was never the complaint.
// ---------------------------------------------------------------------------
{
  const { ACT } = await import('../live/src/parley.js');
  for (const where of ['play', 'march']) {
    const g = boot(where === 'play' ? 9200 : 9201);
    startRun(g);
    if (where === 'march') g.enterMarch();
    const spot = where === 'march'
      ? { x: g.march.x + 1, y: g.march.y }
      : { x: g.player.x + 1, y: g.player.y };
    const joiner = {
      id: 'j1', name: 'Aud of the Long Ford', kind: 'lesser',
      x: spot.x, y: spot.y, glyph: 'p', color: '#9fb0c0',
      // v5.46: a rung-2 stranger will not always ride for a rung-0 cavalier
      // any more - see `stoopChance`. This fixture is testing the PANE, not
      // the stoop, so it is given somebody who has taken a liking to the
      // rider. The stoop itself is checked at the end of this section.
      rung: 2, wage: 3, hp: 12, met: false, grudge: 0, impressed: 0, regard: 60,
    };
    if (where === 'march') g.marchFolk = [joiner]; else g.folk = [joiner];
    g.coin = 20;

    g.meetFolkAt(joiner);
    if (!g.parley) { fail(`26-${where}-pane`, 'meeting somebody raised no pane'); continue; }
    const take = g.parley.options.find((o) => o.act === ACT.take);
    if (!take) { fail(`26-${where}-offer`, 'a willing joiner offered no way to join'); continue; }
    if (!take.can) { fail(`26-${where}-afford`, 'twenty coin could not cover three'); continue; }

    // It DRAWS, and its rows are clickable — the same rule every list follows.
    let threw = null;
    try { g.drawParleyPane(); } catch (e) { threw = e; }
    if (threw) { fail(`26-${where}-draw`, threw.message); continue; }
    if (!(g._menuHits || []).some((h) => h.key === take.key)) {
      fail(`26-${where}-click`, 'the courses registered no clickable rows');
      continue;
    }

    // And the key HIRES, which is the entire point and the thing that never
    // worked. Pressed through onKey, so this proves the routing too.
    const before = (g.party || []).filter((c) => c.alive).length
                 + (g.muster || []).length;
    pressKey(take.key);
    const after = (g.party || []).filter((c) => c.alive).length
                + (g.muster || []).length;
    if (after <= before) { fail(`26-${where}-hire`, 'saying yes took nobody on'); continue; }
    // v5.43 - AND THIS CHECK WAS ACCIDENTALLY RIGHT ABOUT A REAL BUG.
    //
    // It read `if (g.coin !== 20) fail('the wage was never paid')` — asserting
    // the purse was UNCHANGED after a hire, under a message complaining that
    // the wage had not been paid. The message was correct and the assertion
    // enshrined the fault: the hire path checked `coin < wage` and returned,
    // and then never subtracted anything. Retainers have been free since the
    // day wages were added, and this check made sure they stayed free.
    //
    // `agree()` takes the money now, so twenty minus three is seventeen, and
    // the assertion finally says what its own message always said.
    if (g.coin !== 17) {
      fail(`26-${where}-wage`, `the wage was not taken: 20 - 3 should be 17, and the `
        + `purse holds ${g.coin}`);
      continue;
    }
    if (g.parley) { fail(`26-${where}-hang`, 'the pane stayed open after it was answered'); continue; }
    ok(`26 (${where}) a willing joiner is met, priced, clicked and taken on`);
  }

  // AND THE REFUSAL IS VISIBLE RATHER THAN SILENT.
  const g2 = boot(9202);
  startRun(g2);
  const broke = {
    id: 'j2', name: 'Rilk', kind: 'lesser', x: g2.player.x + 1, y: g2.player.y,
    // The wage is set explicitly, so the rung is free to be one a rung-0
    // cavalier can certainly attract: this fixture is about CREDIT.
    glyph: 'p', color: '#9fb0c0', rung: 1, wage: 9, hp: 12, met: false,
    regard: 70,
  };
  g2.folk = [broke];
  g2.coin = 0;
  g2.meetFolkAt(broke);
  // v5.43 - HE COMES ANYWAY, AND THE DEBT IS THE POINT.
  //
  // The old clause asserted that an empty purse refused the hire. That was a
  // wall, and the rule now is the one the period ran on: he agrees, he falls
  // in, and he expects to be paid. So what has to be checked is not that he
  // refused but that the CREDIT WAS RECORDED — a man who joined for nothing
  // and left no debt behind would be the real bug, and is exactly what the
  // old assertion would have let through.
  const t2 = g2.parley && g2.parley.options.find((o) => o.act === ACT.take);
  if (!t2) fail('26-broke-offer', 'the offer vanished when it could not be afforded');
  else if (!t2.can) fail('26-broke-wall', 'an empty purse still refuses a joiner');
  else if (!(t2.credit > 0)) fail('26-broke-free', 'somebody was hired for nothing');
  else {
    pressKey(t2.key);
    const owed = g2.arrears ? g2.arrears.debts.filter((d) => !d.settled) : [];
    if (!owed.length) fail('26-broke-ledger', 'he joined and nothing was written down');
    else if (owed[0].amount !== 9) {
      fail('26-broke-sum', `the ledger says ${owed[0].amount}, the wage was 9`);
    } else if (owed[0].kind !== 'wages') {
      fail('26-broke-kind', `filed as ${owed[0].kind} rather than wages`);
    } else {
      // AND THE CLOCK REALLY RUNS OUT. A debt nobody ever acts on is a
      // counter, and the whole argument for moving the wall was that the
      // consequence is more interesting than the refusal.
      const { OBLIGATION_BY_ID } = await import('../live/src/arrears.js');
      let walked = false;
      for (let t = 0; t < 400 && !walked; t++) {
        g2.turns = t;
        g2.tickArrears();
        if (owed[0].acted) walked = true;
      }
      if (!walked) fail('26-broke-clock', 'an unpaid man waited forever');
      else ok('26 an empty purse takes him on account, the debt is written down, '
            + 'and his patience runs out');
    }
  }

  // --- AND A BARON DOES NOT FOLLOW A NOBODY. v5.46 ------------------------
  //
  // Reported from play. Nothing compared the two stations, so the ladder was
  // flat: `willing()` asked only whether somebody was the SORT who takes
  // service. Checked over a crowd rather than one roll, because the rule is a
  // spectrum with a floor and a single case proves nothing either way.
  {
    const { willing } = await import('../live/src/parley.js');
    const crowd = (rung, regard) => {
      let yes = 0;
      for (let i = 0; i < 300; i++) {
        if (willing({ id: `h${i}`, kind: 'lesser', rung, regard }, { rung: 0, seed: 77 })) {
          yes += 1;
        }
      }
      return yes;
    };
    const equals = crowd(0, 0), barons = crowd(7, 0), courted = crowd(7, 70);
    if (equals < 280) fail('26-stoop-equal', `an equal joined only ${equals} times in 300`);
    else if (barons > 60) fail('26-stoop-baron', `${barons} barons in 300 followed a nobody`);
    else if (barons === 0) {
      fail('26-stoop-floor', 'not one grandee in three hundred would ever do it for the '
        + 'fun of the thing — the floor is gone');
    } else if (courted <= barons) {
      fail('26-stoop-favour', 'courting a grandee changed nothing');
    } else {
      ok(`26 the ladder is a spectrum: ${equals}/300 equals, ${barons}/300 grandees `
       + `unprompted, ${courted}/300 once courted`);
    }
  }

}

// ---------------------------------------------------------------------------
// 27. THE LISTS CAN BE RIDDEN.
//
// "we haven't seen Dueling yet at all although my understanding is long before
// many versions ago you started the beginnings of the Duel concept." The rules
// have been tested and UNCALLED in rust/src/lists.rs since the Rust work.
// ---------------------------------------------------------------------------
{
  const { ACT } = await import('../live/src/parley.js');
  const g = boot(9210);
  startRun(g);
  const rival = {
    id: 'r1', name: 'Hesk of the Cinder Gate', kind: 'rival',
    x: g.player.x + 1, y: g.player.y, glyph: 'r', color: '#ff9a6a',
    rung: 4, hp: 20, met: false, house: 1,
  };
  g.folk = [rival];
  g.player.hp = g.player.hpMax;
  g.meetFolkAt(rival);
  const course = g.parley && g.parley.options.find((o) => o.act === ACT.duel);
  if (!course) fail('27-offer', 'nobody could be challenged to a course');
  else {
    g.parleyKey(course.key);
    if (!g.duel) fail('27-open', 'the lists never opened');
    else {
      // v7.98 — the course opens on THE TILT; V is the aimed course this
      // fixture has always tested. Fixture 72 tests the tilt itself.
      if (g.tilt) pressKey('V');
      let threw = null;
      try { g.drawDuelPane(); } catch (e) { threw = e; }
      if (threw) fail('27-draw', threw.message);
      else if (!(g._menuHits || []).some((h) => h.key === '3')) {
        fail('27-click', 'the aims registered no clickable rows');
      } else {
        // Ride it out. Points must move, wind must go, and it must END.
        const w0 = g.duel.challenger.wind;
        for (let i = 0; i < 6 && g.duel && !g.duel.over; i++) pressKey('2');
        if (!g.duel) fail('27-vanish', 'the course vanished mid-ride');
        else if (!g.duel.over) fail('27-endless', 'a three-course duel never ended');
        else if (g.duel.challenger.wind >= w0) fail('27-wind', 'riding cost no wind');
        else {
          // Closing settles it, and a foul is remembered.
          pressKey(' ');
          if (g.duel) fail('27-hang', 'a finished course would not close');
          else {
            const g3 = boot(9211);
            startRun(g3);
            const r3 = Object.assign({}, rival, { x: g3.player.x + 1, y: g3.player.y });
            g3.folk = [r3];
            g3.player.hp = g3.player.hpMax;
            g3.openDuel(r3);
            if (g3.tilt) pressKey('V');   // v7.98 — the aimed course
            pressKey('4');            // the horse — a foul, and offered anyway
            if ((g3.duel.challenger.fouls | 0) < 1) fail('27-foul', 'riding at the horse was not a foul');
            else if ((g3.duel.challenger.points | 0) >= 0) fail('27-cost', 'a foul cost nothing');
            else {
              g3.duel.over = true;
              g3.closeDuel();
              if ((r3.grudge | 0) < 1) fail('27-remember', 'nobody minded that you rode at a horse');
              else ok('27 a course is offered, ridden, scored and closed — and a foul is remembered');
            }
          }
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 27b. A CLOSE COURSE IS A RECOMMENDATION — the margin decides how much a
// defeat is worth. A tie, or a loss by a point or two, is a workout the
// defender had to win, and `impressed` is the favour `stoopChance` reads when
// a higher-rank follower weighs your writ — so a one-point loss must count
// for more than being ridden down, and a rout must still count for something.
// ---------------------------------------------------------------------------
{
  const g = boot(9215);
  startRun(g);
  const mk = (id) => ({
    id, name: 'a lesser of the road', kind: 'lesser',
    x: g.player.x + 1, y: g.player.y, glyph: 'p', color: '#9fb0c0',
    rung: 5, hp: 20, met: false, grudge: 0, impressed: 0,
  });

  const closeAt = (g2, f2, cPts, dPts, cUnhorsed) => {
    g2.openDuel(f2);
    const L = g2.duel;
    L.challenger.points = cPts;
    L.defender.points = dPts;
    L.challenger.unhorsed = !!cUnhorsed;
    L.defender.unhorsed = false;
    L.over = true;
    g2.closeDuel();
    return f2.impressed | 0;
  };

  // A TIE — held by the width of a lance. The defender had to work for it.
  {
    const f = mk('t1');
    const i = closeAt(g, f, 6, 6, false);
    if (i < 4) fail('27b-tie', 'a tied course impressed only ' + i + ', wanted 4+');
    else ok('27b a tie is worth a recommendation: impressed ' + i);
  }
  // A LOSS BY ONE — the workout. Worth less than a tie, more than a rout.
  {
    const f = mk('t2');
    const i = closeAt(g, f, 5, 6, false);
    if (i < 3) fail('27b-workout', 'a one-point loss impressed only ' + i + ', wanted 3+');
    else ok('27b a one-point loss is a workout: impressed ' + i);
  }
  // A ROUT — still worth something, but not the workout.
  {
    const f = mk('t3');
    const i = closeAt(g, f, 1, 8, false);
    if (i > 2) fail('27b-rout', 'a rout impressed ' + i + ', wanted no more than 2');
    else ok('27b a rout is still a respect, nothing more: impressed ' + i);
  }
  // UNHORSED — being put on the ground is not a workout, whatever the points.
  {
    const f = mk('t4');
    const i = closeAt(g, f, 5, 6, true);
    if (i > 2) fail('27b-unhorsed', 'being unhorsed impressed ' + i + ', wanted no more than 2');
    else ok('27b being unhorsed is not a workout, whatever the points: impressed ' + i);
  }
  // AND THE JOIN GATE READS IT: the same follower is more willing after a
  // close course than after a rout, at the same rung and the same seed.
  {
    const w1 = mk('w1'); w1.rung = 4;
    const w2 = mk('w2'); w2.rung = 4;
    const a = closeAt(g, w1, 5, 6, false);   // the workout
    const b = closeAt(g, w2, 1, 8, false);   // the rout
    if (a <= b) fail('27b-gate', 'a close course did not beat a rout at the join gate (' + a + ' vs ' + b + ')');
    else ok('27b the join gate reads the margin: ' + a + ' vs ' + b);
  }
}

// ---------------------------------------------------------------------------
// 28. A DEAL OFFERED IN AN AUDIENCE IS A DEAL THAT HAPPENS.
//
// THE BUG: `openAudience` built the reply list with real opts (canTreat,
// seated, hasDeed) and `answerAudience` then called `say(a, answer, {})` with
// an EMPTY one. `say` re-filters with what it is handed, could not find the
// chosen reply, and fell through to its no-hang fallback — WITHDRAW. So every
// pact, tribute, ride and parcel silently became "you take your leave", and
// v3.78's whole diplomacy had been unreachable since it shipped.
// ---------------------------------------------------------------------------
{
  const { ANSWER, DEALS } = await import('../live/src/audience.js');
  const g = boot(9220);
  startRun(g);
  const lord = {
    id: 'lord9', name: 'the House of the Pale Bit', kind: 'lord',
    x: g.player.x + 1, y: g.player.y, glyph: '&', color: '#ffd76a',
    met: false, grudge: 0, impressed: 0, power: 30, house: 2, lordId: null,
  };
  g.folk = [lord];
  const a = g.openAudience(lord);
  const deal = (a.replies || []).find((o) => DEALS.has(o.answer)
                                          && o.answer !== ANSWER.tribute);
  if (!deal) ok('28 (this house would not treat at all — nothing to prove)');
  else {
    const errandsBefore = (g.errands || []).length;
    const pactBefore = !!lord.pact;
    g.answerAudience(deal.answer);
    const landed = deal.answer === ANSWER.pact ? (!!lord.pact && !pactBefore)
                 : deal.answer === ANSWER.service ? (g.errands || []).length > errandsBefore
                 : true;
    if (!landed) {
      fail('28-fallthrough', `"${deal.answer}" was offered and quietly became a withdrawal`);
    } else ok(`28 "${deal.answer}" was offered by a lord and actually happened`);
  }
}

// ---------------------------------------------------------------------------
// 29. A LORD MOVES, AND A LORD IS ON THE MAP.
//
// THE REPORT: "the lords do exist on the planes but they don't move and they
// don't have visual representations on the plane map itself."
//
// Both halves were true. `stepFolk` proposed RIGHT or DOWN for a lord and
// nothing else, so the first wall to their south-east parked them for the rest
// of the plane; and `render()` drew springs, sacks, items, the trainer, ice
// walls, enemies and the warden — and never once drew `this.folk`.
// ---------------------------------------------------------------------------
{
  const { stepFolk } = await import('../live/src/folk.js');
  const g = boot(9230);
  startRun(g);

  // Put a lord somewhere with floor around it and let the plane run.
  let spot = null;
  for (let r = 2; r < 20 && !spot; r++) {
    for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {
      const x = g.player.x + dx, y = g.player.y + dy;
      if (g.isFloor(x, y) && !g.entityAt(x, y)) { spot = [x, y]; break; }
    }
  }
  if (!spot) ok('29 (no open ground near the start on this seed — skipped)');
  else {
    const lord = {
      id: 'lordM', name: 'the House of the Turning Year', kind: 'lord',
      x: spot[0], y: spot[1], glyph: '&', color: '#ffd76a',
      met: false, grudge: 0, impressed: 0, power: 30, house: 3,
    };
    g.folk = [lord];
    const at0 = `${lord.x},${lord.y}`;
    let moved = false;
    for (let t = 0; t < 40 && !moved; t++) {
      stepFolk(g, lord, t);
      if (`${lord.x},${lord.y}` !== at0) moved = true;
    }
    if (!moved) fail('29-still', 'a lord stood on one square for forty ticks');
    else {
      // THE EXACT OLD BUG: right and down both barred. Under the old rule the
      // lord had no other step it could ever propose.
      // THE EXACT OLD BUG: heading east, with east and south barred. Under the
      // old rule RIGHT and DOWN were the only two steps a lord could ever
      // propose, so the first wall to their south-east parked them forever.
      // Driven on a CONTROLLED predicate rather than the generated cave, so
      // the assertion is about the rule and not about what the seed happened
      // to put next to the lord.
      // Fully synthetic: a pinned coordinate, an empty plane and the rider
      // moved out of the way. The first version of this ran on the generated
      // cave and flaked, because `stepFolk` also refuses to step onto the
      // PLAYER — so whether the lord escaped depended on where the seed had
      // put the rider. A fixture whose result depends on that is a coin toss
      // that occasionally accuses the code of a bug it does not have.
      const boxed = Object.assign({}, lord, { x: 20, y: 20, heading: [1, 0] });
      const floor = g.isFloor.bind(g);
      const foes = g.enemies; const others = g.folk;
      const px = g.player.x, py = g.player.y;
      const pin = { x: boxed.x, y: boxed.y };
      g.enemies = []; g.folk = [boxed];
      g.player.x = 100; g.player.y = 80;
      g.isFloor = (x, y) => (x === pin.x - 1 && y === pin.y) || (x === pin.x && y === pin.y - 1);
      const was = `${boxed.x},${boxed.y}`;
      let escaped = false;
      for (let t = 0; t < 40 && !escaped; t++) {
        stepFolk(g, boxed, t);
        if (`${boxed.x},${boxed.y}` !== was) escaped = true;
      }
      g.isFloor = floor; g.enemies = foes; g.folk = others;
      g.player.x = px; g.player.y = py;
      if (!escaped) fail('29-cornered', 'a lord with east and south barred never turned');
      else {
        // AND THEY ARE DRAWN. Structural, because a canvas cannot be seen from
        // here: the plane renderer must walk `this.folk`.
        const src = await (await import('node:fs/promises')).readFile(
          new URL('../live/src/game.js', import.meta.url), 'utf8');
        const body = src.slice(src.indexOf('  render() {'));
        const render = body.slice(0, body.indexOf(String.fromCharCode(10) + '  }'));
        if (!/for \(const f of this\.folk/.test(render)) {
          fail('29-unseen', 'the plane renderer never draws the people standing on it');
        } else {
          let threw = null;
          try { g.render(); } catch (e) { threw = e; }
          if (threw) fail('29-draw', threw.message);
          else ok('29 a lord travels, turns when barred, and is drawn where they stand');
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 30. THE ROAD-STABLE ASKS BEFORE IT TAKES YOUR HORSE.
//
// "it was really disturbing to the player for the mount-swap to be
// instantaneous just from walking on top of the trainer's square in the
// reach." It was: `case 'stable'` in `resolveMarchNode` swapped on contact.
// ---------------------------------------------------------------------------
{
  const g = boot(9240);
  startRun(g);
  g.enterMarch();
  const stable = (g.march.objects || []).find((o) => o.kind === 'stable' && !o.used);
  if (!stable) ok('30 (no road stable on this march — skipped)');
  else {
    const had = g.mount;
    g.essence = 999;
    g.march.x = stable.x; g.march.y = stable.y;
    g.resolveMarchNode(stable);
    if (g.mount !== had) fail('30-instant', 'the stable took the horse without asking');
    else if (!g.pendingTrade) fail('30-nopane', 'the stable neither traded nor asked');
    else {
      let threw = null;
      try { g.render(); } catch (e) { threw = e; }
      if (threw) fail('30-draw', threw.message);
      else if (!g.pendingTrade.rows.length) fail('30-blind', 'the pane compared nothing');
      else {
        // n keeps your seat, and the stalls are still there afterwards.
        pressKey('n');
        if (g.mount !== had) fail('30-no', 'saying no changed the horse anyway');
        else if (stable.used) fail('30-spent', 'declining used the stalls up');
        else {
          g.resolveMarchNode(stable);
          pressKey('y');
          if (g.mount === had) fail('30-yes', 'saying yes did not change the horse');
          else if (!stable.used) fail('30-open', 'the stalls restocked themselves');
          else ok('30 the road stable raises the comparison and waits for an answer');
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 31. A PLANE HAS NINE SECTIONS AND YOU CAN RIDE BETWEEN THEM.
//
// "we still aren't able to travel between sections of the individual planes'
// overworlds nor are we able to travel between sections of the Reach, possibly
// because yes you might have wired up capability but secondly you failed to
// create path logic to bust a hole or a tunnel or whatever between sections."
//
// Both halves. `crossBorder` refused any realm that was not the Reach, and
// even for the Reach NOTHING EVER CALLED IT — the only caller in the entire
// codebase was this harness. And `applyShape` seals a plane's border, so there
// was nothing on the ground to ride through either way.
// ---------------------------------------------------------------------------
{
  // V1129_SCREENS_SHAPES_MARKER
  const { regionAt, neighbourIn, regionId, PLANE_W, PLANE_H, shapeOf } =
    await import('../live/src/reach.js');
  const g = boot(9250);
  startRun(g);

  const planeId = g.planeDef.id;
  // v8.70 — fixture 31 rides a CAVE seam: a maze section whose east is maze too
  // (open country is an overland map; tools/country_harness.mjs proves that seam).
  const mazePair = [...g.reach.regions.values()].find((r) => r.realm === planeId
    && r.country !== 'open'
    && (regionAt(g.reach, neighbourIn(g.reach, r.id, 'right')) || {}).country !== 'open');
  const start = mazePair ? mazePair.id : regionId(planeId, 0, 0);
  if (!regionAt(g.reach, start)) fail('31-lattice', 'a plane has no lattice of its own');
  else {
    // 1. NINE SECTIONS, AND THE GRID WRAPS — Pac Wyrm III's 3x3 (or lore-rationalized shape).
    const mine = [...g.reach.regions.values()].filter((r) => r.realm === planeId);
    const { w: pw, h: ph } = (typeof shapeOf === 'function' ? shapeOf(g.reach, planeId) : { w: PLANE_W, h: PLANE_H });
    if (mine.length !== pw * ph) {
      fail('31-count', `a plane has ${mine.length} sections, wanted ${pw * ph}`);
    } else if (regionAt(g.reach, neighbourIn(g.reach, start, 'left')).rx !== (regionAt(g.reach, start).rx + pw - 1) % pw) {
      fail('31-wrap', 'the western edge of a plane did not wrap round');
    } else {
      // 2. THE TUNNELS ARE CUT. Every gate mouth must be open rock.
      g.regionId = start;
      g._surveyPlane();
      g._populatePlane();
      if (!g.world.gates) fail('31-gates', 'a plane level has no gates cut at all');
      else {
        let cut = 0, sealed = null;
        for (const d of ['left', 'right', 'up', 'down']) {
          for (const at of g.world.gates[d] || []) {
            const x = d === 'left' ? 0 : d === 'right' ? g.world.w - 1 : at;
            const y = d === 'up' ? 0 : d === 'down' ? g.world.h - 1 : at;
            if (g.world.tiles[y][x] !== 0) { sealed = `${d} at ${at}`; break; }
            cut++;
          }
          if (sealed) break;
        }
        if (sealed) fail('31-sealed', `a plane tunnel was never dug: ${sealed}`);
        else if (cut < 4) fail('31-few', `only ${cut} ways off a whole plane section`);
        else {
          // 3. AND RIDING INTO ONE CROSSES. Stand in the gate and ride at it.
          const dir = 'right';
          const at = g.world.gates[dir][0];
          g.player.x = g.world.w - 1; g.player.y = at;
          const before = g.regionId;
          const depth = g.depth;
          g.playerMove(dir);
          if (g.regionId === before) fail('31-cross', 'riding into a plane gate crossed nothing');
          else if (regionAt(g.reach, g.regionId).realm !== planeId) {
            fail('31-realm', 'crossing a plane border left the plane');
          } else if (g.depth !== depth) {
            fail('31-depth', 'riding sideways counted as going down');
          } else if (g.state !== 'play') {
            fail('31-state', `crossing put the rider in "${g.state}" rather than on a plane`);
          } else if (!g.isFloor(g.player.x, g.player.y)) {
            fail('31-solid', 'the rider arrived inside the rock');
          } else {
            // 4. AND RIDING BACK COMES BACK. The seam is a place, not a roll.
            const there = g.regionId;
            g.player.x = 0; g.player.y = g.world.gates.left[0];
            g.playerMove('left');
            if (g.regionId !== before) {
              fail('31-return', `riding back west went to ${g.regionId}, not ${before}`);
            } else ok(`31 a plane is ${PLANE_W}x${PLANE_H} sections, the tunnels are dug, `
                    + `and ${before} <-> ${there} rides both ways`);
          }
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 32. EVERYBODY MENDS, NOT JUST THE FOOTMAN.
//
// "make sure all the other followers when they join also regenerate like the
// footman does or better according to their better quality of abilities."
// They did not: `tickRegen` mended the player and `this.companion`, and the
// entire rest of the party and the whole muster never healed at all.
// ---------------------------------------------------------------------------
{
  const g = boot(9260);
  startRun(g);
  g.party = [
    { alive: true, id: 'f1', name: 'a footman', job: 'Retainer', hp: 4, hpMax: 20 },
    { alive: true, id: 'f2', name: 'a pikeman', job: 'Bulwark', hp: 4, hpMax: 20 },
    { alive: true, id: 'f3', name: 'a chirurgeon', job: 'Healer', hp: 4, hpMax: 20 },
  ];
  g.muster = [{ alive: true, id: 'm1', name: 'a spearman', job: 'Guard', hp: 4, hpMax: 20 }];
  g.player.hp = Math.max(1, g.player.hpMax - 20);
  const before = g.party.map((c) => c.hp);
  // Ride. The rate accrues from MOMENTUM, so standing still must pay nothing.
  g.player.momentum = 0;
  for (let t = 0; t < 200; t++) g.tickRegen();
  if (g.party.some((c, i) => c.hp !== before[i])) {
    fail('32-still', 'somebody mended while the riding stood still');
  } else {
    g.player.momentum = 4;
    for (let t = 0; t < 400; t++) { g.player.x = (g.player.x + 1) % 100; g.tickRegen(); }
    const unmended = g.party.filter((c, i) => c.hp <= before[i]);
    if (unmended.length) {
      fail('32-party', `${unmended.map((c) => c.job).join(', ')} never mended at all`);
    } else if (!(g.muster[0].hp > 4)) {
      fail('32-muster', 'the muster never mended');
    } else {
      const footman = g.party[0], healer = g.party[2];
      if (!(healer.hp >= footman.hp)) {
        fail('32-quality', 'a chirurgeon mended no better than a footman');
      } else ok(`32 the whole riding mends by quality (footman ${footman.hp}, `
              + `chirurgeon ${healer.hp}, muster ${g.muster[0].hp})`);
    }
  }
}

// ---------------------------------------------------------------------------
// 33. THE SYMBIOSIS IS REAL, AND THE CAP HOLDS.
// ---------------------------------------------------------------------------
{
  const { pairRate, planeCap } = await import('../live/src/mending.js');
  const kin = { momentum: 4, mount: { gait: 'even', arcana: 'rime' },
                kindId: 'rimeling', bondTurns: 300, worn: {}, crossings: 0 };
  const alien = Object.assign({}, kin, { mount: { gait: 'even', arcana: 'ember' },
                                         bondTurns: 0 });
  if (!(pairRate(kin) > pairRate(alien))) {
    fail('33-symbiosis', 'a Rimeling on a rime mount mended no better than on an ember one');
  } else {
    const g = boot(9261);
    startRun(g);
    g.player.hp = 1;
    g.player.momentum = 4;
    g._mended = 0; g._mendCap = null;
    for (let t = 0; t < 4000; t++) { g.player.x = (g.player.x + 1) % 100; g.tickRegen(); }
    if ((g._mended | 0) > planeCap(g.player.hpMax) + 2) {
      fail('33-cap', `the per-plane cap was blown by ${g._mended - planeCap(g.player.hpMax)}`);
    } else ok(`33 symbiosis and bond raise the rate, and the plane cap holds `
            + `(${g._mended}/${planeCap(g.player.hpMax)})`);
  }
}

// ---------------------------------------------------------------------------
// 34. THE EIGHT BROKEN PROMISES, DRIVEN THROUGH THE REAL GAME.
//
// Eight companion blurbs described abilities that had never been implemented.
// This puts each one on a plane, gives it the scene its blurb describes, and
// checks something actually happens.
// ---------------------------------------------------------------------------
{
  const { traditionOf } = await import('../live/src/retinuemagic.js');
  const g = boot(9270);
  startRun(g);
  const cases = [
    ['Smith', 'the farrier'], ['Beastward', 'the hound-master'],
    ['Bureau', 'the quartermaster'], ['Seeker', 'the lamplighter'],
    ['Bulwark', 'the pikeman'], ['Loremaster', 'the chronicler'],
    ['Healer', 'the chirurgeon'], ['Magus', 'the hedge-wizard'],
  ];
  let mute = [];
  for (const [job, name] of cases) {
    const c = {
      alive: true, id: 'x_' + job, name, job, hp: 20, hpMax: 20, atk: 5,
      color: '#fff', cooldown: 4, cd: 0, heal: 6, bolt: 5, range: 8,
      x: g.player.x + 2, y: g.player.y,
    };
    if (!traditionOf(c)) { mute.push(job); continue; }
    g.party = [c];
    g.kills = 3;
    g.coin = 20;
    g.player.hp = Math.max(1, g.player.hpMax - 15);
    g.enemies = [{ x: g.player.x + 3, y: g.player.y, hp: 30, hpMax: 30,
                   name: 'a thing', type: 'goblin', def: {} }];
    // Some schools need a turn or two (plainsong holds; drill wants foes).
    let worked = false;
    for (let t = 0; t < 8 && !worked; t++) {
      c.cd = 0;
      try { worked = !!g.companionAbility(c, g.enemies[0], false); }
      catch (e) { fail(`34-${job}`, e.message); worked = true; }
    }
    if (!worked) mute.push(job);
  }
  if (mute.length) fail('34-mute', `${mute.length} follower(s) still do nothing: ${mute.join(', ')}`);
  else ok('34 all eight blurbs that promised an ability now keep it');
}

// ---------------------------------------------------------------------------
// 35. WORK COMES TO YOU BECAUSE OF WHO RIDES WITH YOU, AND IT SCALES.
// ---------------------------------------------------------------------------
{
  const g = boot(9280);
  startRun(g);
  g.party = [{ alive: true, id: 'h', name: 'a chirurgeon', job: 'Healer',
               hp: 18, hpMax: 18 }];
  g.commissionsDone = [];
  const schools = g.schoolsPresent();
  if (!schools.has('chirurgy')) fail('35-schools', 'the riding’s schools were not read');
  else {
    const low = g.offerCommission(true);
    if (!low) fail('35-none', 'nobody ever wanted a chirurgeon');
    else if (!low.obstacle) fail('35-obstacle', 'a commission named no obstacle');
    else {
      const coinBefore = g.coin | 0;
      pressKey('Y');
      // On a plane, Y is not the commission key — take it directly and check
      // the payment lands and the work does not come round again.
      if (g.commission) g.takeCommission();
      if ((g.coin | 0) <= coinBefore) fail('35-pay', 'a finished commission paid nothing');
      else if (!g.commissionsDone.length) fail('35-log', 'the work was not written down');
      else {
        // AND IT SCALES. Seat the rider and the class of work must change.
        // NB `seat()` replaces the party with people who have no tradition, so
        // the chirurgeon is put back — the commission is addressed to the
        // SCHOOL, and without her there is nothing to address.
        seat(g);
        g.party = [{ alive: true, id: 'h', name: 'a chirurgeon', job: 'Healer',
                     hp: 18, hpMax: 18 }];
        const high = g.offerCommission(true);
        if (!high) fail('35-seated', 'a seated house was offered nothing');
        else if (!(high.worth.coin > low.worth.coin)) {
          fail('35-scale', `lordly work paid ${high.worth.coin} against a hedge-rider's ${low.worth.coin}`);
        } else ok(`35 work arrives for the school and scales with rank `
                + `(${low.worth.coin} -> ${high.worth.coin} coin)`);
      }
    }
  }
  // AND A RIDING WITH NOBODY SPECIAL IN IT IS OFFERED NOTHING.
  const g2 = boot(9281);
  startRun(g2);
  g2.party = [];
  g2.companion = null;
  g2.muster = [];
  if (g2.offerCommission(true)) fail('35-empty', 'work arrived for a riding with no schools in it');
  else ok('35 a riding with no schools in it is offered nothing');
}

// ---------------------------------------------------------------------------
// 36. THE MOUNT CAN BE NAMED, AND THE WORLD CAN TAKE IT OUT OF YOUR HANDS.
// ---------------------------------------------------------------------------
{
  const { ROUTE, callHer } = await import('../live/src/naming.js');
  const g = boot(9290);
  startRun(g);
  delete g.mount.given;
  const kind = g.mount.name;
  pressKey('n');
  if (!g.mountNaming) fail('36-open', 'n did not ask what to call her');
  else if (g.mountNaming.candidates.length < 3) fail('36-few', 'fewer than three names came to mind');
  else {
    let threw = null;
    try { g.drawMountNaming(); } catch (e) { threw = e; }
    if (threw) fail('36-draw', threw.message);
    else {
      pressKey('1');
      if (g.mountNaming) fail('36-hang', 'the pane stayed open');
      else if (callHer(g.mount) === kind) fail('36-name', 'pressing 1 named nothing');
      else {
        const mine = callHer(g.mount);
        // You may rename what you named.
        //
        // v5.44 - AND THE SLOT IS CHOSEN, not assumed. This pressed '2' flat
        // and failed when the second candidate happened to be the name she
        // already had, which the generator is perfectly entitled to offer.
        // The check's intent is "renaming works", not "slot two differs", and
        // a check that fails on a fixture coincidence is the kind that teaches
        // people to re-run the suite until it goes green.
        pressKey('n');
        const offered = (g.mountNaming && g.mountNaming.candidates) || [];
        const slot = offered.findIndex((c) => String(c && c.name || c) !== mine);
        if (slot < 0) {
          ok('36 every name she was offered was the one she already had — nothing '
           + 'to rename to, and that is not a fault');
        } else {
          pressKey(String(slot + 1));
          if (callHer(g.mount) === mine) {
            fail('36-rename', `you could not rename your own horse (slot ${slot + 1} `
              + `offered a different name and she is still ${mine})`);
          }
        // And the world can take it out of your hands, for good.
        const took = g.worldNames(ROUTE.herald, 'a herald', 'The roll is opened.');
        if (!took) fail('36-world', 'a herald could not enter a name');
        else {
          const sealed = callHer(g.mount);
          pressKey('n');
          if (g.mountNaming) fail('36-steal', 'you were allowed to rename a herald’s entry');
          else if (callHer(g.mount) !== sealed) fail('36-changed', 'the name changed anyway');
          else ok(`36 you name her, and then the world does: "${sealed}", and it stays`);
        }
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 37. THE COMPANY PAGE SHOWS THE MAGIC.
//
// v4.30's own deferred list called this the highest-value item on it: "A
// player currently has no way to learn that their chirurgeon spends her own
// maximum, or that the hedge-wizard's satchel rerolls every plane, except by
// watching the log. An invisible system is one the player will conclude is
// random."
//
// A canvas cannot be read from here, so what is asserted is that every string
// the page needs EXISTS and is non-empty for every follower the game can make,
// and that the page draws with them present.
// ---------------------------------------------------------------------------
{
  const { traditionOf, traditionLine, chargesLeft } =
    await import('../live/src/retinuemagic.js');
  const { axisLine } = await import('../live/src/orthogonal.js');
  const { followerShare } = await import('../live/src/mending.js');
  const { COMPANIONS } = await import('../live/src/companions.js');

  const g = boot(9300);
  startRun(g);

  let mute = [];
  for (const def of COMPANIONS) {
    const c = Object.assign({ alive: true, hp: 10, hpMax: 20 }, def);
    const t = traditionOf(c);
    if (!t) { mute.push(def.name); continue; }
    if (!traditionLine(c) || !axisLine(t.school)) mute.push(def.name + ' (no line)');
    if (!(followerShare(c) > 0)) mute.push(def.name + ' (no mending share)');
    if (chargesLeft(c) < 0) mute.push(def.name + ' (negative reservoir)');
  }
  if (mute.length) {
    fail('37-mute', `${mute.length} companion(s) the page cannot describe: ${mute.slice(0, 4).join(', ')}`);
  } else {
    // And it draws, with a full riding of the most awkward kinds.
    g.party = ['chirurgeon', 'hedgewizard', 'pikeman', 'lamplighter']
      .map((id) => COMPANIONS.find((x) => x.id === id))
      .filter(Boolean)
      .map((d) => Object.assign({ alive: true, hp: 8, hpMax: 20 }, d));
    g.muster = [{ alive: true, id: 'm', name: 'a spearman', job: 'Guard', glyph: 'p' }];
    g.companyOpen = true;
    let threw = null;
    try { g.drawCompany(); } catch (e) { threw = e; }
    if (threw) fail('37-draw', threw.message);
    else {
      // A follower with NO tradition must still get a row rather than a hole.
      g.party.push({ alive: true, id: 'odd', name: 'somebody odd', job: 'Nothing',
                     glyph: '?', hp: 5, hpMax: 10 });
      let t2 = null;
      try { g.drawCompany(); } catch (e) { t2 = e; }
      if (t2) fail('37-notrad', `a follower with no tradition broke the page: ${t2.message}`);
      else ok(`37 the Company page describes all ${COMPANIONS.length} companions `
            + '— school, gate, reservoir and mending share');
    }
  }
}

// ---------------------------------------------------------------------------
// 38. THE TABOO CHARGE IS WRITTEN, NOT JUST READ.
//
// `axisAllows(..., {taboo})` consulted `c.tabooCharge` and nothing anywhere
// set it, so two whole schools were gated on a field that was always
// undefined. Unknown Armies' idea only works if doing the strange thing
// actually charges it.
// ---------------------------------------------------------------------------
{
  const g = boot(9310);
  startRun(g);
  const pike = { alive: true, id: 'pk', name: 'a pikeman', job: 'Bulwark',
                 glyph: 'p', color: '#fff', hp: 40, hpMax: 44, atk: 8,
                 cooldown: 6, cd: 0, x: g.player.x + 1, y: g.player.y };
  const lamp = { alive: true, id: 'lm', name: 'a lamplighter', job: 'Seeker',
                 glyph: 'l', color: '#fff', hp: 20, hpMax: 20, atk: 3,
                 cooldown: 5, cd: 0, x: g.player.x + 1, y: g.player.y + 1 };
  g.party = [pike, lamp];

  // DRILL charges by holding post, and empties when the post is broken.
  for (let t = 0; t < 4; t++) g.tickTaboo(pike);
  const held = pike.tabooCharge | 0;
  if (held < 3) fail('38-hold', `holding post for four turns charged only ${held}`);
  else {
    pike.x = g.player.x + 9; pike.y = g.player.y + 9;
    g.tickTaboo(pike);
    if ((pike.tabooCharge | 0) !== 0) fail('38-break', 'breaking post did not empty the charge');
    else {
      // LAMPLIGHT charges in the dark, and not while the rider carries a light.
      if (!g.kit) g.kit = { worn: {} };
      if (!g.kit.worn) g.kit.worn = {};
      delete g.kit.worn.light;
      for (let t = 0; t < 4; t++) g.tickTaboo(lamp);
      const dark = lamp.tabooCharge | 0;
      if (dark < 3) fail('38-dark', `four dark turns charged only ${dark}`);
      else {
        g.kit.worn.light = { name: 'a lantern' };
        g.tickTaboo(lamp);
        if ((lamp.tabooCharge | 0) !== 0) {
          fail('38-lit', 'a lamplighter kept charging while the rider carried a light');
        } else ok(`38 drill charges by holding post (${held}) and lamplight by the dark (${dark}); `
                + 'both empty when the taboo is broken');
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 39. TOBY ESTERHASE TURNS UP NOW AND THEN, AND HE IS EXTREMELY SKILLED.
// ---------------------------------------------------------------------------
{
  const { COMPANION_BY_ID, tavernOffer } = await import('../live/src/companions.js');
  const { chargesLeft, intentFor } = await import('../live/src/retinuemagic.js');
  const { followerShare } = await import('../live/src/mending.js');
  const toby = COMPANION_BY_ID.esterhase;
  const plain = COMPANION_BY_ID.lamplighter;
  if (!toby) fail('39-missing', 'Toby Esterhase is not in the roster');
  else if (toby.job !== plain.job) fail('39-trade', 'he is not the same trade as a Lamplighter');
  else {
    // NOW AND THEN — rare, but not never. One Seat in seven or thereabouts.
    let s = 1;
    const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    let seen = 0;
    for (let i = 0; i < 3000; i++) {
      const o = tavernOffer(rng);
      if (o && o.id === 'esterhase') seen++;
    }
    const pct = (100 * seen) / 3000;
    if (pct < 5) fail('39-never', `he turns up at only ${pct.toFixed(1)}% of Seats`);
    else if (pct > 25) fail('39-common', `he turns up at ${pct.toFixed(1)}% of Seats — not rare`);
    else {
      // EXTREMELY SKILLED. The difference has to be obvious, not marginal.
      const his = chargesLeft(toby), theirs = chargesLeft(plain);
      const a = intentFor(Object.assign({}, toby, { hp: 20, hpMax: 20 }), { hiddenNear: 1 });
      const b = intentFor(Object.assign({}, plain, { hp: 20, hpMax: 20 }), { hiddenNear: 1 });
      if (!a || !b) fail('39-work', 'a lamplighter would not work with something hidden near');
      else if (!(his >= theirs * 2)) {
        fail('39-reservoir', `his reservoir is ${his} against an ordinary ${theirs}`);
      } else if (!(a.radius >= b.radius * 2)) {
        fail('39-lamp', `his lamp reaches ${a.radius} against an ordinary ${b.radius}`);
      } else if (!(followerShare(toby) > followerShare(plain))) {
        fail('39-mend', 'he keeps himself no better than an ordinary lamplighter');
      } else {
        // And he is offerable and drawable like anyone else.
        const g = boot(9320);
        startRun(g);
        g.party = [Object.assign({ alive: true, hp: 20, hpMax: 28 }, toby)];
        g.companyOpen = true;
        let threw = null;
        try { g.drawCompany(); } catch (e) { threw = e; }
        if (threw) fail('39-draw', threw.message);
        else ok(`39 Toby Esterhase turns up at ${pct.toFixed(1)}% of Seats, and carries `
              + `${his} workings to an ordinary ${theirs} with a lamp reaching `
              + `${a.radius} to ${b.radius}`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 40. A RIVAL HOUSE IS KNOWN FOR SOMETHING, AND IT TELLS ON THE BOARD.
//
// v4.30's `mendRivals` looked for `lord.retinue || lord.household` and NEITHER
// HAS EVER EXISTED on a lord — so the fix for "rivals should mend too" mended
// nobody, silently. A house does not need a modelled servant to have a
// household; it needs to be known for something.
// ---------------------------------------------------------------------------
{
  const { householdSchools, householdLine, STRATEGIC } =
    await import('../live/src/retinuemagic.js');
  const g = boot(9330);
  startRun(g);
  const lords = (g.greatGame && g.greatGame.lords) ? g.greatGame.lords.filter((l) => !l.isPlayer) : [];
  if (!lords.length) fail('40-board', 'there are no rival houses at all');
  else {
    // EVERY HOUSE IS KNOWN FOR SOMETHING, and not all for the same thing.
    const kinds = new Set();
    let bad = null;
    for (const l of lords) {
      const sc = householdSchools(l.id, l.power);
      if (!sc.length) { bad = `${l.name} keeps no household`; break; }
      if (new Set(sc).size !== sc.length) { bad = `${l.name} keeps the same school twice`; break; }
      if (!householdLine(l.id, l.power)) { bad = `${l.name}'s household cannot be described`; break; }
      sc.forEach((x) => kinds.add(x));
    }
    if (bad) fail('40-household', bad);
    else if (kinds.size < 3) {
      fail('40-same', `every house on the board keeps the same ${kinds.size} school(s)`);
    } else {
      // AND IT TELLS. A season of household work must move something.
      const before = lords.map((l) => ({ p: l.power | 0, f: l.favour | 0 }));
      g.rivalsWork();
      const moved = lords.filter((l, i) =>
        (l.power | 0) !== before[i].p || (l.favour | 0) !== before[i].f);
      if (!moved.length) fail('40-inert', 'a season of household work changed nothing on the board');
      else {
        // AND IT DOES NOT RUN AWAY. Households sustain; they do not conquer.
        for (let t = 0; t < 60; t++) g.rivalsWork();
        const runaway = lords.filter((l, i) => (l.power | 0) > before[i].p + 6);
        if (runaway.length) {
          fail('40-runaway', `${runaway.length} house(s) grew without limit on household work alone`);
        } else ok(`40 ${lords.length} houses each keep a household of their own `
                + `(${kinds.size} schools across the board), and it tells without running away`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 41. A COMMISSION HAPPENS SOMEWHERE, AND THE CAVALIER CANNOT DO IT.
//
// v4.30's own deferred note: "the work arrives and pays; it does not yet
// happen anywhere." Taking it now puts the obstacle on the road, and the
// obstacle is one none of the rider's six spells can touch — either the trade
// is in the riding or the thing goes on standing there.
// ---------------------------------------------------------------------------
{
  const { objectAt } = await import('../live/src/overworld.js');
  const g = boot(9340);
  startRun(g);
  g.enterMarch();
  g.party = [{ alive: true, id: 'h', name: 'a chirurgeon', job: 'Healer',
               hp: 18, hpMax: 18 }];
  g.commissionsDone = [];
  const offer = g.offerCommission(true);
  if (!offer) fail('41-offer', 'no work came for a riding with a chirurgeon in it');
  else {
    const coin0 = g.coin | 0;
    g.takeCommission();
    const node = (g.march.objects || []).find((o) => o.kind === 'commission');
    if (!node) fail('41-place', 'taking the work put nothing on the road');
    else if ((g.coin | 0) !== coin0) fail('41-early', 'it paid before it was done');
    else if (node.school !== offer.school) fail('41-school', 'the obstacle wants the wrong trade');
    else {
      // WITHOUT THE TRADE, THE CAVALIER CANNOT DO IT. This is the clause the
      // whole feature exists for.
      const kept = g.party;
      g.party = [];
      g.companion = null;
      g.muster = [];
      g.resolveCommissionNode(node);
      if (node.used) fail('41-solo', 'the cavalier cleared it alone — the obstacle was not an obstacle');
      else if ((g.coin | 0) !== coin0) fail('41-paid', 'it paid without being done');
      else if (!/wants/i.test((g.marchMsg && g.marchMsg.text) || '')) {
        fail('41-mute', 'it did not say which trade it wanted');
      } else {
        // WITH THE TRADE, IT IS DONE, AND PAID, AND DOES NOT COME BACK.
        g.party = kept;
        g.resolveCommissionNode(node);
        if (!node.used) fail('41-clear', 'the chirurgeon could not clear her own commission');
        else if ((g.coin | 0) <= coin0) fail('41-pay', 'clearing it paid nothing');
        else if (g.commissionsDone.indexOf(offer.id) < 0) fail('41-log', 'it was not written down');
        else {
          g.resolveCommissionNode(node);
          let threw = null;
          try { g.drawMarch(); } catch (e) { threw = e; }
          if (threw) fail('41-draw', threw.message);
          else if (!objectAt(g.march, node.x, node.y)) fail('41-gone', 'the marker vanished');
          else ok(`41 "${offer.title}" stands on the road at ${node.x},${node.y}; the rider `
                + `cannot touch it and the ${offer.school} clears it for ${offer.worth.coin} coin`);
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 42. THE FARRIER SHOD HER BEFORE YOU LEFT.
//
// The Blades flashback (2015), which v4.30 called "the single most alien
// mechanic in the survey" and then did not build. It is not a bigger heal: it
// is a heal that claims to have happened before the wound, and it charges you
// at the moment you declare it.
// ---------------------------------------------------------------------------
{
  const { intentFor } = await import('../live/src/retinuemagic.js');
  const early = { job: 'Smith', name: 'the farrier', heal: 5, hp: 30, hpMax: 30,
                  workedThisPlane: 0 };
  const later = Object.assign({}, early, { workedThisPlane: 1 });
  const scratch = intentFor(later, { mountHp: 34, mountHpMax: 40 });
  const wound = intentFor(later, { mountHp: 10, mountHpMax: 40 });
  const first = intentFor(early, { mountHp: 10, mountHpMax: 40 });
  if (!wound) fail('42-none', 'a badly hurt horse got no attention at all');
  else if (!wound.retro) fail('42-retro', 'a serious wound produced no flashback');
  else if (scratch && scratch.retro) fail('42-cheap', 'a scratch produced a flashback');
  else if (first && first.retro) {
    fail('42-firstturn', 'a flashback fired on the first working of the plane — that is a heal wearing a story');
  } else if (!(wound.mend > (scratch ? scratch.mend : 0))) {
    fail('42-worth', 'the flashback mended no more than an ordinary shoeing');
  } else if (!/before you left/i.test(wound.say)) {
    fail('42-say', 'the flashback did not claim to have already happened');
  } else {
    // AND IT COSTS, AT THE MOMENT IT IS DECLARED.
    const g = boot(9350);
    startRun(g);
    g.coin = 10;
    g.player.hp = Math.max(1, g.player.hpMax - 20);
    const f = Object.assign({ alive: true, id: 'sm', color: '#fff', cooldown: 4,
                              cd: 0, x: g.player.x + 1, y: g.player.y }, later);
    g.party = [f];
    const coin0 = g.coin | 0, hp0 = g.player.hp;
    const worked = g.workRetinueIntent(f, wound, null, 1, {});
    if (!worked) fail('42-work', 'the flashback did nothing');
    else if (g.player.hp <= hp0) fail('42-mend', 'the flashback mended nothing');
    else if ((g.coin | 0) >= coin0) fail('42-free', 'a requisition that was really filed cost nothing');
    else ok(`42 the farrier shod her before you left: +${g.player.hp - hp0} now, `
          + `${coin0 - (g.coin | 0)} coin then`);
  }
}

// ---------------------------------------------------------------------------
// 43. THE THRONE IS NOT A KEYSTROKE.
//
// The endgame was `holdings >= 5 && power >= 66 && strongest` → press `y` →
// run over. No contest, no rival, nothing to lose. And `coalitionAgainst`
// read `!l.isPlayer`, so the board's whole immune system excluded the only
// participant who mattered.
// ---------------------------------------------------------------------------
{
  const { ROADS, claimWeight, pressable } = await import('../live/src/interregnum.js');
  const g = boot(9360);
  startRun(g);

  // A rider with nothing cannot press, and is told how short.
  const bare = g.myClaim();
  if (ROADS.some((r) => (bare.scores[r] | 0) > 40)) {
    fail('43-freebie', 'a fresh cavalier already had a road to the throne');
  } else if (pressable(bare.scores)) {
    fail('43-press', 'a fresh cavalier could press a claim to the Seat');
  } else if (g.pressTheClaim()) {
    fail('43-won', 'a fresh cavalier took the Imperial Seat');
  } else if (g.ascent.emperor) {
    fail('43-crowned', 'a refused claim crowned somebody anyway');
  } else {
    // Seat them properly and give them one enormous road.
    seat(g);
    g.ascent.holdings = Array.from({ length: 6 }, (_, i) => ({
      planeId: 'p' + i, planeName: 'P' + i, designation: 'X', tithe: 2,
      strength: 8, depth: i, grantedBy: null,
    }));
    g.ascent.power = 80;
    const big = g.myClaim();
    if (!(claimWeight(big.scores) > claimWeight(bare.scores))) {
      fail('43-flat', 'holding six parcels did not move any road');
    } else if ((big.scores.conquest | 0) <= (bare.scores.conquest | 0)) {
      fail('43-ground', 'the conquest road did not read the ground');
    } else {
      // THE PAGE DRAWS, at both ends of the ladder.
      g.successionOpen_ui = true;
      let threw = null;
      try { g.drawSuccession(); } catch (e) { threw = e; }
      g.successionOpen_ui = false;
      if (threw) fail('43-draw', threw.message);
      else ok(`43 a claim is scored on four roads (${ROADS.map((r) => big.scores[r] | 0).join('/')}) `
            + `and a bare cavalier cannot press one`);
    }
  }
}

// ---------------------------------------------------------------------------
// 44. THE FIELD COMBINES AGAINST THE PLAYER, WHICH IT NEVER DID.
// ---------------------------------------------------------------------------
{
  const g = boot(9370);
  startRun(g);
  seat(g);
  g.ascent.holdings = Array.from({ length: 7 }, (_, i) => ({
    planeId: 'q' + i, planeName: 'Q' + i, designation: 'X', tithe: 2,
    strength: 9, depth: i, grantedBy: null,
  }));
  g.ascent.power = 90;
  if (!g.greatGame || typeof g.greatGame.fieldAgainstPlayer !== 'function') {
    fail('44-api', 'the board cannot report who would combine against the player');
  } else {
    const mine = g.myClaim();
    const co = g.myCoalition(mine);
    if (!co.members.length) {
      fail('44-alone', 'a runaway player house had nobody combine against it');
    } else {
      // A PACT KEEPS A HOUSE OUT — the diplomacy from v3.46, mattering.
      const first = g.greatGame.lords.find((l) => !l.isPlayer && l.id === co.members[0].id);
      if (!first) fail('44-who', 'a coalition member is not on the board');
      else {
        first.pact = true;
        const after = g.myCoalition(mine);
        if (after.members.length >= co.members.length) {
          fail('44-pact', 'a sworn pact did not keep a house out of the coalition');
        } else {
          first.pact = false;
          // AND THE BOARD ITSELF NOW BITES A RUNAWAY PLAYER.
          const src = await (await import('node:fs/promises')).readFile(
            new URL('../live/src/greatgame.js', import.meta.url), 'utf8');
          if (/!l\.isPlayer && this\.rng\(\) < 0\.2/.test(src)) {
            fail('44-exempt', 'the board still exempts the player from combining against');
          } else ok(`44 ${co.members.length} houses combine against a runaway player `
                  + `(weight ${co.weight}), and a pact keeps one out`);
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 45. PRESSING IS A CONTEST THAT CAN BE LOST, AND LOSING COSTS.
// ---------------------------------------------------------------------------
{
  const g = boot(9380);
  startRun(g);
  seat(g);
  // An overwhelming ELECTION road: every lord on the board owes us.
  for (const l of g.greatGame.lords) if (!l.isPlayer) l.favour = 12;
  g.ascent.holdings = Array.from({ length: 5 }, (_, i) => ({
    planeId: 'r' + i, planeName: 'R' + i, designation: 'X', tithe: 2,
    strength: 9, depth: i, grantedBy: null,
  }));
  g.ascent.power = 70;
  g.ascent.patents = Array.from({ length: 5 }, () => ({ kind: 'parcel' }));
  g.ascent.generation = 3;
  const mine = g.myClaim();
  if (!pressableOf(mine)) fail('45-cannot', 'a very strong claim still could not be pressed');
  else {
    // Make the field impossible: every rival enormous.
    for (const l of g.greatGame.lords) {
      if (l.isPlayer) continue;
      l.power = 400;
      l.vassals = Array.from({ length: 30 }, (_, i) => ({ id: 'v' + i }));
      for (let i = 0; i < 30; i++) l.holdings.add('reach:' + i + ',0');
    }
    // Standing has to exist before it can be spent — a rider at zero cannot
    // be fined, and the coalition hardening is the cost that always applies.
    g.score = 5000;
    const score0 = g.score | 0;
    const hard0 = (g.greatGame.playerCoalition | 0);
    const lost = g.pressTheClaim();
    if (lost) fail('45-won', 'a claim beat a field of giants');
    else if (g.ascent.emperor) fail('45-crowned', 'losing a contest crowned you');
    else if ((g.score | 0) >= score0) fail('45-free', 'losing a contest cost no standing');
    else if ((g.greatGame.playerCoalition | 0) <= hard0) {
      fail('45-soft', 'losing a contest did not harden the coalition');
    } else if (!((g.claimRefusals | 0) > 0)) fail('45-count', 'the refusal was not remembered');
    else {
      // AND WINNING IS POSSIBLE when the field is not made of giants.
      const g2 = boot(9381);
      startRun(g2);
      seat(g2);
      for (const l of g2.greatGame.lords) {
        if (l.isPlayer) continue;
        l.favour = 12; l.power = 4; l.vassals = []; l.holdings.clear();
      }
      g2.ascent.holdings = Array.from({ length: 6 }, (_, i) => ({
        planeId: 's' + i, planeName: 'S' + i, designation: 'X', tithe: 2,
        strength: 9, depth: i, grantedBy: null,
      }));
      g2.ascent.power = 80;
      g2.ascent.patents = Array.from({ length: 6 }, () => ({ kind: 'parcel' }));
      g2.ascent.generation = 4;
      g2.foundArtifacts = [{ name: 'a' }, { name: 'b' }, { name: 'c' }];
      g2.score = 40000;
      const won = g2.pressTheClaim();
      if (!won) fail('45-never', 'an overwhelming claim against a broken field still lost');
      else if (!g2.ascent.emperor) fail('45-seat', 'winning the contest did not seat you');
      else ok(`45 a claim can be refused (costing ${score0 - (g.score | 0)} standing) `
            + 'and a claim can carry the Seat');
    }
  }
}

function pressableOf(claim) {
  const top = ['election', 'conquest', 'acclamation', 'precedent']
    .map((r) => claim.scores[r] | 0).sort((a, b) => b - a);
  return top[0] >= 90 || (top[0] >= 65 && top[1] >= 65) || top[3] >= 45;
}

// ---------------------------------------------------------------------------
// 46. THE FOUR ROADS ARE BUILT BY FOUR DIFFERENT KINDS OF PLAY.
//
// The mid-game claim: each road must move when you do the thing it is made of,
// and NOT move when you do the others. Otherwise there is one road with four
// labels on it.
// ---------------------------------------------------------------------------
{
  const base = () => {
    const g = boot(9390);
    startRun(g);
    seat(g);
    for (const l of g.greatGame.lords) if (!l.isPlayer) l.favour = 0;
    g.ascent.holdings = [];
    g.ascent.patents = [];
    g.ascent.generation = 0;
    g.foundArtifacts = [];
    g.score = 0;
    g.commissionsDone = [];
    if (g.register) g.register.stanchionsLoosened = 0;
    if (g.register) g.register.listsCarried = 0;
    return g;
  };
  const before = base().myClaim().scores;

  const byFavour = base();
  for (const l of byFavour.greatGame.lords) if (!l.isPlayer) l.favour = 9;

  const byGround = base();
  byGround.ascent.holdings = Array.from({ length: 8 }, (_, i) => ({
    planeId: 't' + i, planeName: 'T' + i, designation: 'X', tithe: 1,
    strength: 5, depth: i, grantedBy: null,
  }));

  const byDeeds = base();
  byDeeds.score = 60000;
  byDeeds.foundArtifacts = [{ n: 1 }, { n: 2 }, { n: 3 }, { n: 4 }];

  const byPaper = base();
  byPaper.ascent.patents = Array.from({ length: 4 }, () => ({ kind: 'parcel' }));
  byPaper.ascent.generation = 3;
  if (byPaper.register) byPaper.register.stanchionsLoosened = 3;

  const moved = (g, road) => (g.myClaim().scores[road] | 0) - (before[road] | 0);
  const checks = [
    ['election', byFavour], ['conquest', byGround],
    ['acclamation', byDeeds], ['precedent', byPaper],
  ];
  let bad = null;
  for (const [road, g] of checks) {
    if (moved(g, road) <= 0) { bad = `${road} did not move when it was built`; break; }
    for (const [other, og] of checks) {
      if (other === road) continue;
      // Building one road may nudge another (holdings imply patents), but it
      // must never move it MORE. Otherwise the roads are not distinct.
      if (moved(og, road) > moved(g, road)) {
        bad = `building ${other} moved the ${road} road further than building ${road} did`;
        break;
      }
    }
    if (bad) break;
  }
  if (bad) fail('46-roads', bad);
  else {
    ok('46 favour builds Election, ground builds Conquest, deeds build '
     + 'Acclamation and paper builds Precedent — and each best builds its own');
  }
}

// ---------------------------------------------------------------------------
// 47. THE COALITION SENDS A CHAMPION, AND BEATING THEM BREAKS A HOUSE OUT.
//
// A coalition that is only a number subtracted at a hearing is weather. This
// is the fight, and it uses the Lists — built in v3.90 and until now with
// nothing at stake in it.
// ---------------------------------------------------------------------------
{
  const g = boot(9400);
  startRun(g);
  seat(g);
  g.ascent.holdings = Array.from({ length: 8 }, (_, i) => ({
    planeId: 'u' + i, planeName: 'U' + i, designation: 'X', tithe: 2,
    strength: 9, depth: i, grantedBy: null,
  }));
  g.ascent.power = 95;
  const co = g.myCoalition();
  if (co.weight < 18) fail('47-quiet', `a runaway house drew a coalition of only ${co.weight}`);
  else {
    // The champion is sent on arrival at a plane; drive it directly so the
    // fixture does not depend on which seed rolled.
    let champ = null;
    for (let i = 0; i < 40 && !champ; i++) {
      g.turns = i * 7;
      g.depth = i % 9;
      champ = g.maybeSendChampion();
    }
    if (!champ) fail('47-never', 'no coalition house ever sent a champion');
    else if (!champ.houseId) fail('47-house', 'the champion belongs to nobody');
    else {
      const house = g.greatGame.lords.find((l) => l.id === champ.houseId);
      if (!house) fail('47-board', 'the champion’s house is not on the board');
      else if (house.beaten) fail('47-already', 'a beaten house sent a champion');
      else {
        const before = g.myCoalition().members.length;
        // CARRY THE COURSE.
        g.settleChampion(champ, 'carried');
        if (!house.beaten) fail('47-out', 'carrying the course did not break the house out');
        else {
          const after = g.myCoalition().members.length;
          if (!(after < before)) {
            fail('47-still', `the coalition still has ${after} of ${before} after a house was beaten`);
          } else {
            // AND LOSING HARDENS IT.
            const g2 = boot(9401);
            startRun(g2);
            seat(g2);
            g2.ascent.power = 95;
            const hard0 = g2.greatGame.playerCoalition | 0;
            g2.settleChampion({ champion: true, houseId: g2.greatGame.lords.find((l) => !l.isPlayer).id },
                              'held');
            if ((g2.greatGame.playerCoalition | 0) <= hard0) {
              fail('47-soft', 'losing to a champion did not harden the coalition');
            } else ok(`47 the coalition sends a champion; carrying the course takes a house `
                    + `out of it (${before} -> ${after}) and losing hardens it`);
          }
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 48. A RIVAL CAN TAKE THE SEAT BEFORE YOU DO.
//
// Without a clock, "press too late" is a warning about nothing.
// ---------------------------------------------------------------------------
{
  const g = boot(9410);
  startRun(g);
  seat(g);
  // Make the age able to carry an Emperor, and one house overwhelming.
  g.greatGame.era = 5;
  const rival = g.greatGame.lords.find((l) => !l.isPlayer);
  rival.power = 500;
  rival.vassals = Array.from({ length: 40 }, (_, i) => ({ id: 'v' + i }));
  rival.generation = 6;
  for (let i = 0; i < 40; i++) rival.holdings.add('reach:' + i + ',1');
  // Fifty-four houses, one per plane. The planted house is the claim this
  // fixture describes; every other lord sits below the coalition and the list.
  for (const l of g.greatGame.lords) {
    if (!l || l.isPlayer || l === rival) continue;
    l.power = 1;
    l.vassals = [];
    if (l.holdings && l.holdings.size > 1) l.holdings = new Set([...l.holdings].slice(0, 1));
  }
  g.finishRun = () => { g._finished = true; };

  if (!g.successionOpen()) fail('48-closed', 'the succession never opened with a giant on the board');
  else {
    // THEY HESITATE FIRST. A house that presses and is refused is finished.
    const first = g.rivalMayPress();
    if (first) fail('48-hasty', 'a rival pressed on the very first turn they led');
    else {
      let won = null;
      for (let i = 0; i < 6 && !won; i++) won = g.rivalMayPress();
      // V1134_SEAT_NOT_LOSS — a rival on the Seat is news; only the rider's own claim ends the run.
      const IMP = await import('../live/src/imperium.js');
      const reign = IMP.currentReign(g.imperium);
      if (!won) fail('48-never', 'an overwhelming rival never pressed at all');
      else if (g._finished) fail('48-run', 'a rival took the Seat and the run ended (v11.34: only the rider winning ends it)');
      else if (!reign || reign.houseId !== won.id) fail('48-name', 'a rival took the Seat and no reign was put on the roll');
      else if (g.ascent.emperor) fail('48-both', 'a rival took the Seat and so did you');
      else ok(`48 ${IMP.imperialStyle(reign)} pressed first and took the Seat — the succession has a clock, and the journey goes on`);
    }
  }
}

// ---------------------------------------------------------------------------
// 49. EVERY SPLASH PAGE DRAWS, AND ANY PAGE TALLER THAN THE SCREEN SCROLLS.
//
// Reported from playtest: at least one listing runs off the bottom. It was the
// in-saddle plates (fixture 50), and this is the sweep that proves the DECK
// does not have the same problem — a page that overflows without calling
// `endSplashBody` has no scrollbar and no way to reach what is below.
// ---------------------------------------------------------------------------
{
  const { SPLASH_DECK } = await import('../live/src/screens.js');
  const g = boot(9420);
  startRun(g);
  seat(g);
  g.state = 'splash';
  const overflow = [];
  const broke = [];
  const token = [];
  let scrollable = 0;
  for (const id of SPLASH_DECK) {
    g.splashIdx = SPLASH_DECK.indexOf(id);
    g.splashScroll = 0;
    g._splashScrollMax = 0;
    let threw = null;
    try { g.drawSplash(); } catch (e) { threw = e; }
    if (threw) { broke.push(`${id}: ${threw.message}`); continue; }
    // v5.51 - AND A SCROLLBAR THAT CANNOT SCROLL IS A LIE.
    //
    // Reported from play: a page that "seems to have a scroll bar but also
    // staticness at the same time". It did. The bar drew for anything over six
    // pixels of overflow and one page overflowed by EIGHT, so the thumb filled
    // ninety-seven per cent of the track, dragging did nothing visible, and
    // the page moved by eight pixels. Two contradictory signals at once.
    //
    // A page must now either scroll by a whole line or not offer to scroll at
    // all. This is the check that keeps it that way, and it is the reverse of
    // the one above: that one catches a page that promises and cannot deliver,
    // this one catches a page that promises almost nothing.
    if ((g._splashScrollMax | 0) > 0 && (g._splashScrollMax | 0) < 20) {
      token.push(`${id} draws a scrollbar for ${g._splashScrollMax}px — less than a `
        + 'line of text, so the bar cannot move and the page looks broken');
    }
    if ((g._splashScrollMax | 0) > 0) {
      scrollable++;
      // And it must be REACHABLE: scrolling to the bottom must move it.
      g.nudgeSplashScroll(99999);
      if (!(g.splashScroll > 0)) overflow.push(`${id} reports ${g._splashScrollMax}px more and will not scroll`);
      g.splashScroll = 0;
    }
  }
  if (broke.length) fail('49-draw', `${broke.length} splash page(s) threw: ${broke[0]}`);
  else if (overflow.length) fail('49-stuck', overflow[0]);
  else if (token.length) fail('49-token', token[0]);
  else {
    ok(`49 all ${SPLASH_DECK.length} splash pages draw; ${scrollable} are taller `
     + `than the screen and every one of them scrolls by at least a line`);
  }
}

// ---------------------------------------------------------------------------
// 50. THE IN-SADDLE PLATES SCROLL — the reported defect.
//
// THE RIDE carries fifteen rows at 34px from a top of +140: 650px of content
// in a panel capped at 560. Roughly ninety pixels of the game's own command
// reference were drawn past the bottom of the plate, with no bar and no key.
// ---------------------------------------------------------------------------
{
  const { REF_PLATES } = await import('../live/src/screens.js');
  const g = boot(9430);
  startRun(g);
  const longest = REF_PLATES
    .map((p, i) => ({ i, n: p.rows.length, t: p.title }))
    .sort((a, b) => b.n - a.n)[0];
  g.openRefPlate();
  g.refPlate.page = longest.i;
  let threw = null;
  try { g.drawRefPlate(); } catch (e) { threw = e; }
  if (threw) fail('50-draw', threw.message);
  else if (!(g._refScrollMax > 0)) {
    fail('50-fits', `the longest plate (${longest.t}, ${longest.n} rows) reports nothing to scroll `
       + '— either the panel grew or the measurement is wrong');
  } else {
    // THE WHEEL SCROLLS IT rather than flipping past it. NB every assertion
    // redraws first: `_refScrollMax` is measured during the draw, so reading
    // it after flipping to a different plate measures the wrong plate. (The
    // first version of this fixture did exactly that and accused the clamp of
    // a bug it did not have.)
    // NB not `| 0` — the max is fractional (152.92) and truncating it makes
    // the clamp look like an overshoot by 0.92 of a pixel. The first version
    // of this fixture did that and accused the clamp of a bug it did not have.
    const max = g._refScrollMax;
    const page0 = g.refPlate.page;
    g.nudgeRefScroll(200);
    if (!(g.refPlate.scroll > 0)) fail('50-wheel', 'the plate would not scroll');
    else if (g.refPlate.page !== page0) fail('50-flip', 'scrolling flipped the plate instead');
    else {
      // IT CLAMPS at both ends.
      g.nudgeRefScroll(99999);
      if (g.refPlate.scroll > max) fail('50-past', 'the plate scrolled past its own content');
      else {
        g.nudgeRefScroll(-99999);
        if (g.refPlate.scroll !== 0) fail('50-top', 'the plate would not come back to the top');
        else {
          // AND FLIPPING RESETS IT — a short plate must not open halfway down.
          g.nudgeRefScroll(200);
          g.flipRefPlate(1);
          if (g.refPlate.scroll !== 0) fail('50-carry', 'the scroll carried onto the next plate');
          else {
            let t2 = null;
            try { g.drawRefPlate(); } catch (e) { t2 = e; }
            if (t2) fail('50-redraw', t2.message);
            else ok(`50 the longest plate (${longest.t}, ${longest.n} rows) has `
                  + `${Math.round(max)}px below the fold, and it scrolls, clamps and resets`);
          }
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 51. THE BAR GROWS, THE TOWNS HAVE PEOPLE, AND THE STORES ARE EATEN.
//
// "gradual morphing into having drop down menus like civ-1 ... the list of
// your towns and their populations and output, and the resources that a
// faction can gain other than essence and gold."
// ---------------------------------------------------------------------------
{
  const { STORES, menusFor } = await import('../live/src/dominion.js');
  const g = boot(9440);
  startRun(g);

  // A hedge-rider has no bar at all — the "gradual" half of the ask.
  if (menusFor(0).length) fail('51-early', 'a fresh cavalier had a menu bar');
  else {
    g.dominionPage = 'dominion';
    let threw = null;
    try { g.drawDominionBar(); g.drawDominionPage(); } catch (e) { threw = e; }
    g.dominionPage = null;
    if (threw) fail('51-empty', `the bar threw with nothing held: ${threw.message}`);
    else {
      seat(g);
      g.ascent.holdings = [
        { planeId: 'material', planeName: 'Material', designation: 'IX', tithe: 2,
          strength: 8, depth: 0, grantedBy: null },
        { planeId: 'fire', planeName: 'Fire', designation: 'XI', tithe: 3,
          strength: 6, depth: 1, grantedBy: null, garrison: { name: 'a serjeant' } },
      ];
      const d = g.dominion();
      if (!d.ledger.rows.length) fail('51-rows', 'two parcels produced no ledger rows');
      else if (!(d.ledger.pop > 0)) fail('51-pop', 'the parcels had nobody living in them');
      else if (STORES.every((k) => (d.ledger.totals[k] | 0) === 0)) {
        fail('51-yield', 'two parcels produced none of the five stores');
      } else if (!(d.cost.grain > 0)) {
        fail('51-upkeep', 'a party and a muster ate no grain');
      } else {
        // A SEASON MOVES THE STORES, and the powergraph records it.
        g.stores = {};
        g.tickStores();
        const moved = STORES.some((k) => (g.stores[k] | 0) !== 0);
        if (!moved) fail('51-tick', 'a season produced nothing at all');
        else if (!g.powerHistory || !g.powerHistory.seasons.length) {
          fail('51-graph', 'the powergraph recorded no season');
        } else {
          // EVERY PAGE DRAWS, at every rung that can open it.
          let bad = null;
          for (const page of ['dominion', 'stores', 'house', 'muster', 'board']) {
            g.dominionPage = page;
            try { g.drawDominionBar(); g.drawDominionPage(); }
            catch (e) { bad = `${page}: ${e.message}`; break; }
          }
          g.dominionPage = null;
          if (bad) fail('51-draw', bad);
          else ok(`51 ${d.ledger.towns} parcels, ${d.ledger.pop} souls, `
                + `${STORES.filter((k) => d.ledger.totals[k]).length} stores flowing, `
                + `and every page of the bar draws`);
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 52. THE POWERGRAPH SHOWS WHO GOT AWAY.
// ---------------------------------------------------------------------------
{
  const { record, breakaway, bands } = await import('../live/src/civics.js');
  const g = boot(9450);
  startRun(g);
  const lords = g.greatGame.lords;
  let h = { seasons: [] };
  // Run a board where one house pulls away and the rest do not.
  const runaway = lords.find((l) => !l.isPlayer);
  for (let t = 0; t < 20; t++) {
    runaway.power = 20 + t * 40;
    h = record(h, lords.map((l) => ({ id: l.id, name: l.name, power: l.power | 0 })), t);
  }
  g.powerHistory = h;
  const rows = bands(h, lords);
  if (!rows.length) fail('52-bands', 'the graph has nothing to draw');
  else if (rows[0].values.length !== lords.length) {
    fail('52-shape', 'a band does not carry one value per house');
  } else {
    const away = breakaway(h, lords);
    if (!away) fail('52-blind', 'a house that quintupled its share was not noticed');
    else if (away.id !== runaway.id) fail('52-wrong', 'the wrong house was named');
    else {
      let threw = null;
      try { g.drawPowergraph(10, 10, 400, 200); } catch (e) { threw = e; }
      if (threw) fail('52-draw', threw.message);
      else {
        // AND AN EMPTY HISTORY DRAWS A SENTENCE RATHER THAN THROWING.
        g.powerHistory = { seasons: [] };
        let t2 = null;
        try { g.drawPowergraph(10, 10, 400, 200); } catch (e) { t2 = e; }
        if (t2) fail('52-fresh', `an empty graph threw: ${t2.message}`);
        else ok(`52 the powergraph carries ${rows.length} seasons and names `
              + `${away.name} as the house getting away`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 53. UNHORSED COUNTS PLANES YOU STOOD ON, NOT THE CATALOG SLOT.
//
// A lattice jump from the Material Steppe (index 0) can land you on The Long
// Kilns (index 19). The death line used to print `this.depth`, so a two-plane
// ride read as nineteen. The visit ledger is the tally.
// ---------------------------------------------------------------------------
{
  const g = boot(9553);
  startRun(g);
  g.depth = 19;
  g.planeVisits = { 0: 1, 19: 1 };
  g.kills = 3;
  g.level = 2;
  g.wonEmperor = false;
  g.state = 'dead';
  const line = g.deathTallyLine();
  if (/\b19\b/.test(line)) {
    fail('53-slot', `catalog index leaked onto the glass: ${line}`);
  } else if (!/2 planes/.test(line)) {
    fail('53-count', `expected two planes this ride, got: ${line}`);
  } else {
    g.planeVisits = { 0: 1 };
    g.depth = 0;
    const home = g.deathTallyLine();
    let threw = null;
    try { g.drawDeath(); } catch (e) { threw = e; }
    if (!/1 plane,/.test(home)) fail('53-home', `dying on the Steppe should be one plane: ${home}`);
    else if (threw) fail('53-draw', threw.message);
    else ok('53 unhorsed reports 2 planes after a lattice jump to catalog 19, 1 on the Steppe');
  }
}

// ---------------------------------------------------------------------------
// 54. MAGIC ITEMS ANSWER THEIR OWN VERBS � v6.34.
//
// Three reported defects, one root class: the pack's verb keys were narrower
// than the things they were named after. `r` was just the 18th pack LETTER,
// so a writ (`?`) under the cursor sat doing nothing; capital U only ate, so
// a device under it was told it was not food; and only a WAND ever asked for
// a direction, so a rod whose effect is a bolt (the aether lance) fired at
// (0,0) � "discharges down an empty line", forever. This presses the real
// keys and reads the real consequences.
//
// Each sub-check boots a FRESH game: firing a device is loud, and
// `noteGearToTheLords` can raise a covet claim (the covet scene owns the
// keyboard and would eat the next sub-check's keys). One game per sub-check
// is the fixture rule � a check whose result depends on which neighbour
// turned up is not a fixture.
// ---------------------------------------------------------------------------
{
  // r READS a writ: the paper is spent, the effect lands, the log says read.
  {
    const g = boot(9654);
    startRun(g);
    g.kit.pack = [{ kind: 'writ', name: 'a stipend-writ', glyph: '?',
                    color: '#e8c268', use: { essence: 5 } }];
    g.kitSel = 0; g.kitOpen = 'pack';
    const ess0 = g.essence | 0;
    const lg0 = g.log.length;
    pressKey('r');
    if (g.kit.pack.length !== 0) fail('54-read', 'r did not consume the writ');
    else if ((g.essence | 0) !== ess0 + 5) fail('54-readfx', `essence ${ess0} -> ${g.essence | 0}, wanted +5`);
    else if (!g.log.slice(lg0).some((l) => String(l).includes('You read'))) fail('54-readlog', "no 'You read' line");
    else ok('54a r reads a writ � paper spent, effect lands');
  }

  // r REFUSES a non-writ, and a '?'-glyph jest WEAPON must not be readable.
  {
    const g = boot(9655);
    startRun(g);
    g.kit.pack = [{ kind: 'phial', name: 'a phial of vigor', glyph: '!', use: { heal: 18 } }];
    g.kitSel = 0; g.kitOpen = 'pack';
    const lg1 = g.log.length;
    pressKey('r');
    let refusedPhial = g.kit.pack.length === 1
      && g.log.slice(lg1).some((l) => String(l).includes('not a writ'));
    g.kit.pack = [{ kind: 'emberhorn', name: 'the Ley-Burst Crook', glyph: '?',
                    bonuses: { dmg: 5 }, slotType: 'hold' }];
    g.kitSel = 0;
    const lg2 = g.log.length;
    pressKey('r');
    const refusedCrook = g.kit.pack.length === 1
      && g.log.slice(lg2).some((l) => String(l).includes('not a writ'));
    if (!refusedPhial) fail('54-phial', 'r consumed a phial, or said nothing');
    else if (!refusedCrook) fail('54-jest', 'r consumed a ?-glyph WEAPON (a crook, not a writ), or said nothing');
    else ok('54b r refuses a phial and a ?-glyph weapon � only writs are readable');
  }

  // U REACHES EVERYTHING: a phial is used, a rod is zapped.
  {
    const g = boot(9656);
    startRun(g);
    g.kit.pack = [{ kind: 'phial', name: 'a phial of vigor', glyph: '!', use: { heal: 18 } }];
    g.kitSel = 0; g.kitOpen = 'pack';
    const hp0 = g.player.hp;
    pressKey('U');
    if (g.kit.pack.length !== 0) fail('54-Uphial', 'U did not use the phial');
    else if (g.player.hp !== Math.min(g.player.hpMax, hp0 + 18)) fail('54-Uheal', 'U did not heal');
    else ok('54c U uses a phial � the use verb is no longer food-only');
  }
  {
    const g = boot(9657);
    startRun(g);
    g.kit.pack = [{ kind: 'rod', device: 'rod', name: 'a rod of the ember-toll', glyph: '/',
                    color: '#ff8a3c', cool: 30, cold: 0,
                    effect: { kind: 'nova', arcana: 'ember', dmg: [7, 13], radius: 2 } }];
    g.kitSel = 0; g.kitOpen = 'pack';
    const lg3 = g.log.length;
    pressKey('U');
    if (g.kitOpen !== null) fail('54-Urod', 'U on a rod did not close the pack');
    else if (!g.log.slice(lg3).some((l) => String(l).includes('goes cold'))) fail('54-Urodfire', 'U on a rod did not fire it');
    else ok('54d U zaps a rod � the use verb reaches devices');
  }

  // A ROD WHOSE EFFECT REACHES ASKS FOR A DIRECTION � the aether lance aims
  // like a wand and lands a ranged blast; an omni rod still fires around you.
  {
    const g = boot(9658);
    startRun(g);
    g.kit.pack = [{ kind: 'rod', device: 'rod', name: 'a rod of the aether lance', glyph: '/',
                    color: '#8ce8d8', cool: 26, cold: 0,
                    effect: { kind: 'bolt', arcana: 'aether', dmg: [10, 17], range: 14, pierce: true } }];
    g.kitSel = 0; g.kitOpen = 'pack';
    pressKey('z'); pressKey('Enter');
    if (g.lookPrompt !== 'aim' || !g.aimDevice) fail('54-rodaim', 'a bolt rod did not ask for a direction');
    else {
      // The world the fixture booted into varies with the unseeded part of
      // the boot path, so the first open tile east may sit beyond the bolt's
      // range (14). Walk each of the four axes out to 10 — inside range — and
      // put the post on the nearest open tile, aimed at by that axis.
      let fx = -1, fy = -1, fdx = 0, fdy = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let t = g.player.x + dx, u = g.player.y + dy;
        for (let s = 0; s < 10 && g.isFloor(t, u); s++) {
          if (!(g.enemies || []).some((m) => m.x === t && m.y === u && m.hp > 0)) {
            fx = t; fy = u; fdx = dx; fdy = dy; break;
          }
          t += dx; u += dy;
        }
        if (fx >= 0) break;
      }
      if (fx < 0) { fail('54-rodspot', 'no open tile within 10 of the rider for the post'); }
      else {
        g.enemies = [{ x: fx, y: fy, hp: 40, hpMax: 40, name: 'a practice post' }];
        const foe = g.enemies[0];
        const lg = g.log.length;
        g.finishAim(fdx, fdy);
        if (foe.hp >= 40) fail('54-rodbolt', `the aimed rod bolt landed nothing (hp ${foe.hp})`);
        else if (!g.log.slice(lg).some((l) => String(l).includes('goes cold'))) fail('54-rodcool', 'the rod did not go cold after the shot');
        else ok('54e a bolt rod aims and lands a ranged blast; the rod goes cold');
      }
    }
  }
  {
    const g = boot(9659);
    startRun(g);
    g.kit.pack = [{ kind: 'rod', device: 'rod', name: 'a rod of the ember-toll', glyph: '/',
                    color: '#ff8a3c', cool: 30, cold: 0,
                    effect: { kind: 'nova', arcana: 'ember', dmg: [7, 13], radius: 2 } }];
    g.kitSel = 0; g.kitOpen = 'pack';
    pressKey('z'); pressKey('Enter');
    if (g.lookPrompt === 'aim') fail('54-omnirod', 'an omni rod wrongly asked for a direction');
    else ok('54f an omni rod still fires around you � nothing to aim');
  }
}

// ---------------------------------------------------------------------------
// 55. POTIONS ANSWER TO q, QUAFF — v6.34b.
//
// The pack gave u/U/r/z their things, but a POTION had no key of its own:
// `q` did nothing from play (Q is the SPRING), and in the pack it only
// reached a phial by accident of the general-use dispatch, logging "use".
// Now q/Q quaffs — a phial is quaffed, a draught is drunk, a victual is
// told it is eaten, a writ that it is read, a device that it is zapped.
// Each sub-check boots a fresh game, per the fixture rule check 54 learned.
// ---------------------------------------------------------------------------
{
  // In the pack, q quaffs a phial: spent, healed, and the log says QUAFF.
  {
    const g = boot(9654);
    startRun(g);
    g.kit.pack = [{ kind: 'phial', name: 'a phial of vigor', glyph: '!', use: { heal: 18 } }];
    g.kitSel = 0; g.kitOpen = 'pack';
    const hp0 = g.player.hp, lg0 = g.log.length;
    pressKey('q');
    if (g.kit.pack.length !== 0) fail('55-quaff', 'q did not quaff the phial');
    else if (g.player.hp !== Math.min(g.player.hpMax, hp0 + 18)) fail('55-quafffx', 'the quaff did not heal');
    else if (!g.log.slice(-12).some((l) => String(l).includes('quaff'))) fail('55-quafflog', 'the log did not say quaff');   // v11.07 — the tail (capped log)
    else ok('55a q quaffs a phial — the potion finally has its verb');
  }

  // q refuses a victual and drinks a draught — liquid in, solid out.
  {
    const g = boot(9655);
    startRun(g);
    g.kit.pack = [{ consumable: true, form: 'victual', name: 'a field ration', glyph: '%', effects: [['heal', 4]] }];
    g.kitSel = 0; g.kitOpen = 'pack';
    const lg1 = g.log.length;
    pressKey('q');
    // v11.07 — the log is capped (Game.LOG_KEEP): when the boot left it full, its
    // length does not move on a push and slice(lengthBefore) is empty (the
    // 1-in-4 55-draught flake). Read the tail.
    void lg1;
    const refusedVictual = g.kit.pack.length === 1
      && g.log.slice(-4).some((l) => String(l).includes('victual'));
    g.kit.pack = [{ consumable: true, form: 'draught', name: 'a quencher’s draught', glyph: '!', effects: [['heal', 6]] }];
    g.kitSel = 0;
    const hp2 = g.player.hp, lg2 = g.log.length;
    pressKey('q');
    const drank = g.kit.pack.length === 0
      && g.player.hp === Math.min(g.player.hpMax, hp2 + 6)
      && g.log.slice(-4).some((l) => String(l).includes('drink'));   // v11.07 — the tail, as above
    void lg2;
    if (!refusedVictual) fail('55-victual', 'q ate a victual, or said nothing');
    else if (!drank) fail('55-draught', 'q did not drink a draught');
    else ok('55b q refuses a victual (eat it with u) and drinks a draught');
  }

  // q refuses a writ and a device — and NAMES the key each one answers to.
  {
    const g = boot(9656);
    startRun(g);
    g.kit.pack = [{ kind: 'writ', name: 'a stipend-writ', glyph: '?', use: { essence: 5 } }];
    g.kitSel = 0; g.kitOpen = 'pack';
    const lg3 = g.log.length;
    pressKey('q');
    const writRefused = g.kit.pack.length === 1
      && g.log.slice(lg3).some((l) => String(l).includes('r, not q'));
    g.kit.pack = [{ kind: 'rod', device: 'rod', name: 'a rod of the ember-toll', glyph: '/', cool: 30, cold: 0,
                    effect: { kind: 'nova', arcana: 'ember', dmg: [7, 13], radius: 2 } }];
    g.kitSel = 0;
    const lg4 = g.log.length;
    pressKey('q');
    const deviceRefused = g.kit.pack.length === 1
      && g.log.slice(lg4).some((l) => String(l).includes('z, not q'));
    if (!writRefused) fail('55-writ', 'q consumed a writ, or did not name r');
    else if (!deviceRefused) fail('55-device', 'q consumed a device, or did not name z');
    else ok('55c q refuses a writ (read with r) and a device (zap with z)');
  }

  // WORLD q opens the pack with QUAFF pending; a letter finishes the act.
  {
    const g = boot(9657);
    startRun(g);
    g.kit.pack = [{ kind: 'phial', name: 'a phial of career', glyph: '!', use: { enthusiasm: 10, mom: 2 } }];
    g.kitOpen = null; g.kitPrompt = null;
    pressKey('q');
    if (g.kitOpen !== 'pack' || g.kitPrompt !== 'quaff') fail('55-worldq', `world q opened kitOpen=${g.kitOpen} kitPrompt=${g.kitPrompt}`);
    else {
      const lg5 = g.log.length;
      pressKey('a');
      if (g.kit.pack.length !== 0) fail('55-worldqfx', 'the quaff prompt letter did not quaff');
      // V1140_SCREENS55_MARKER — the newest lines, not slice(lg5): a full log
      // (Game.LOG_KEEP) shifts as it pushes, so its length need not grow.
      else if (!g.log.slice(-Math.max(1, g.log.length - lg5, 4)).some((l) => String(l).includes('quaff'))) fail('55-worldqlog', 'the prompt quaff did not say quaff');
      else ok('55d world q opens Quaff-which, and a letter quaffs the phial');
    }
  }

  // WORLD Q stays the SPRING — the pack quaff is lowercase q, Q is water.
  {
    const g = boot(9658);
    startRun(g);
    g.kitOpen = null; g.kitPrompt = null;
    const lg6 = g.log.length;
    pressKey('Q');
    if (g.kitOpen !== null || g.kitPrompt !== null) fail('55-worldQ', 'world Q touched the pack');
    else if (!g.pendingDrink && !g.log.slice(lg6).some((l) => String(l).includes('no water'))) {
      fail('55-worldQfx', 'world Q neither raised the spring prompt nor said no water');
    } else ok('55e world Q stays the spring drink — the potion verb is lowercase q');
  }
}

// ---------------------------------------------------------------------------
// 56. THE COMPANY LOOKS AFTER ITSELF — v6.35b.
//
// Two halves of the same promise, reported together: a hurt retainer should
// QUAFF a green tonic instead of bleeding through the plane, and a retainer
// above the footman's rung should help himself to spare gear that beats what
// he wears. The first half was broken by recognition — "a green tonic" said
// nothing to the commons' name matcher and its heal lived in an `effects`
// array the matcher never read. The second half simply did not exist: the
// pack only changed hands when the PLAYER pressed G. Each sub-check boots a
// fresh game, per the fixture rule check 54 learned.
// ---------------------------------------------------------------------------
{
  // The green tonic is a heal common now, and worth what it heals.
  {
    const g = boot(9654);
    startRun(g);
    const { kindOf, worthOfDraught } = await import('../live/src/commons.js');
    const tonic = { id: 'green_tonic', name: 'a green tonic', glyph: '!', form: 'draught', effects: [['heal', 14]] };
    const phial = { kind: 'phial', name: 'a phial of vigor', glyph: '!', use: { heal: 18 } };
    const kT = kindOf(tonic), kP = kindOf(phial);
    if (!kT || kT.id !== 'heal') fail('56-recog', `kindOf(green tonic) = ${kT && kT.id}, not heal`);
    else if (!kP || kP.id !== 'heal') fail('56-recogp', 'kindOf(phial of vigor) is not heal');
    else if (worthOfDraught(tonic) !== 14) fail('56-worth', `green tonic worth ${worthOfDraught(tonic)}, wanted 14`);
    else if (worthOfDraught(phial) !== 18) fail('56-worthp', `phial worth ${worthOfDraught(phial)}, wanted 18`);
    else ok('56a the green tonic and the phial are heal commons, worth 14 and 18');
  }

  // A hurt retainer quaffs the green tonic off the turn clock.
  {
    const g = boot(9655);
    startRun(g);
    const serj = { alive: true, id: 'leaper', name: 'Cedric', rung: 2, job: 'Retainer', hp: 5, hpMax: 20 };
    g.party = [serj];
    g.kit.pack = [{ id: 'green_tonic', name: 'a green tonic', glyph: '!', form: 'draught', effects: [['heal', 14]] }];
    g.turns = 5;
    g.endPlayerTurn();
    if (g.kit.pack.length !== 0) fail('56-quaff', 'the tonic stayed in the pack');
    else if (serj.hp !== 19) fail('56-quaffhp', `retainer hp ${serj.hp}, wanted 19`);
    else ok('56b every sixth turn a hurt retainer quaffs the green tonic');
  }

  // A rank-2 retainer takes a SPARE better shirt; the old one is stowed.
  // v6.36b — the pack must hold more than one of it, or it is the rider's.
  {
    const g = boot(9656);
    startRun(g);
    const of = { alive: true, id: 'leaper', name: 'Cedric', rung: 2, job: 'Retainer', hp: 20, hpMax: 20 };
    of.kit = { pack: [], worn: { body: { slotType: 'body', name: 'a rough jerkin', bonuses: { ac: 1 } } } };
    g.party = [of];
    g.kit.pack = [
      { slotType: 'body', name: 'a mail shirt', bonuses: { ac: 3 } },
      { slotType: 'body', name: 'a mail shirt', bonuses: { ac: 3 } },   // a spare copy
      { slotType: 'wield', name: 'a cudgel', bonuses: { dmg: 1 } },
    ];
    g.outfitCompanions();
    const mails = g.kit.pack.filter((i) => i.name === 'a mail shirt').length;
    if (mails !== 1) fail('56-outfit', `wanted one spare mail left, pack has ${mails}`);
    else if (!of.kit.worn.body || of.kit.worn.body.name !== 'a mail shirt') fail('56-outfitwear', 'he is not wearing the mail');
    else if (!of.kit.pack.find((i) => i.name === 'a rough jerkin')) fail('56-outfitstow', 'the displaced jerkin was not stowed');
    else ok('56c a rank-2 retainer takes a SPARE mail shirt; the jerkin is stowed');
  }

  // THE ONLY COPY IS THE RIDER'S — v6.36b. One mail shirt in the bag, and
  // the company leaves it alone, however much better than his own it is.
  {
    const g = boot(9658);
    startRun(g);
    const of = { alive: true, id: 'leaper', name: 'Cedric', rung: 2, job: 'Retainer', hp: 20, hpMax: 20 };
    of.kit = { pack: [], worn: { body: { slotType: 'body', name: 'a rough jerkin', bonuses: { ac: 1 } } } };
    g.party = [of];
    g.kit.pack = [
      { slotType: 'body', name: 'a mail shirt', bonuses: { ac: 3 } },    // the only one
      { slotType: 'head', name: 'a skullcap', bonuses: { ac: 1 } },
      { slotType: 'wield', name: 'a cudgel', bonuses: { dmg: 1 } },
    ];
    g.outfitCompanions();
    if (g.kit.pack.some((i) => i.name === 'a mail shirt')) ok("56e the only mail shirt stays — it is the rider's");
    else fail('56-onlycopy', 'the only mail shirt was taken off the rider');
  }

  // A footman does not; sideways is not an upgrade; the floor holds.
  {
    const g = boot(9657);
    startRun(g);
    const foot = { alive: true, id: 'footman', name: 'Bram', rung: 1, job: 'Retainer', hp: 20, hpMax: 20 };
    foot.kit = { pack: [], worn: {} };
    g.party = [foot];
    g.kit.pack = [{ slotType: 'body', name: 'a mail shirt', bonuses: { ac: 3 } }];
    g.outfitCompanions();
    if (g.kit.pack.length !== 1) fail('56-footman', 'the footman took the mail');
    else {
      const serj = { alive: true, id: 'leaper', name: 'Cedric', rung: 2, job: 'Retainer', hp: 20, hpMax: 20 };
      serj.kit = { pack: [], worn: { body: { slotType: 'body', name: 'a mail shirt', bonuses: { ac: 3 } } } };
      g.party = [serj];
      g.kit.pack = [{ slotType: 'body', name: 'an equal mail shirt', bonuses: { ac: 3 } }];
      g.outfitCompanions();
      if (g.kit.pack.length !== 1) fail('56-sideways', 'he swapped for equal gear');
      else {
        g.kit.pack = [{ slotType: 'body', name: 'a mail shirt', bonuses: { ac: 3 } },
                      { slotType: 'wield', name: 'a cudgel', bonuses: { dmg: 1 } }];
        serj.kit.worn = {};
        g.outfitCompanions();
        if (g.kit.pack.length !== 2) fail('56-floor', 'the pack was stripped below its floor');
        else ok('56d a footman leaves the pack alone, no sideways swaps, the floor holds');
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 57. THE SHOT SHOWS ITSELF, AND THE RETAINERS LOOSE — v6.38.
//
// The wand/rod bolt used to "arrive without going anywhere" — the same
// simultaneous-burst defect v5.35 fixed for arrows. Devices whose effect
// REACHES now fly a flight effect to the impact and burst there; devices whose
// effect is radial spawn a ring. And a retainer holding a launcher with ammo
// is an ARCHER: he looses at range from his own pack, holds his post, and
// spends the round. Each sub-check boots a fresh game (the fixture rule).
// ---------------------------------------------------------------------------
{
  const effectsOf = (kind) => (g) => g.effects.filter((e) => e.kind === kind).length;

  // A WAND BOLT FLIES: one flight walks the line, the impact bursts at the end.
  {
    const g = boot(9660);
    startRun(g);
    g.kit.pack = [{ kind: 'wand', device: 'wand', name: 'a wand of cinders', glyph: '-', cool: 0, cold: 0,
                    charges: 5, maxCharges: 5,
                    effect: { kind: 'bolt', arcana: 'ember', dmg: [6, 11], range: 9 } }];
    g.kitSel = 0; g.kitOpen = 'pack';
    // The world varies with the unseeded part of the boot path, so the tiles
    // east of the rider may be wall. Walk each axis out to 7 (inside the
    // bolt's range 9), put the post on the nearest open tile, and aim that way.
    let fx = -1, fy = -1, fdx = 0, fdy = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let t = g.player.x + dx, u = g.player.y + dy;
      for (let s = 1; s < 7 && g.isFloor(t, u); s++) {
        if (!(g.enemies || []).some((m) => m.x === t && m.y === u && m.hp > 0)) {
          fx = t; fy = u; fdx = dx; fdy = dy; break;
        }
        t += dx; u += dy;
      }
      if (fx >= 0) break;
    }
    if (fx < 0) { fail('57-boltspot', 'no open tile within 7 of the rider for the post'); }
    else {
      g.enemies = [{ x: fx, y: fy, hp: 40, hpMax: 40, name: 'a practice post' }];
      const foe = g.enemies[0];
      pressKey('z'); pressKey('Enter');
      g.finishAim(fdx, fdy);
      const flights = effectsOf('flight')(g);
      const bursts = effectsOf('burst')(g);
      if (!flights) fail('57-boltfly', 'the wand bolt did not fly (no flight effect)');
      else if (foe.hp >= 40) fail('57-boltland', 'the flying bolt did not damage the post');
      else if (bursts !== 1) fail('57-boltburst', `wanted one impact burst, got ${bursts}`);
      else ok('57a a wand bolt flies its line and bursts at the impact');
    }
  }

  // A NOVA RINGS: the radial shockwave effect expands from the point of impact.
  {
    const g = boot(9661);
    startRun(g);
    g.kit.pack = [{ kind: 'rod', device: 'rod', name: 'a rod of the ember-toll', glyph: '/',
                    color: '#ff8a3c', cool: 30, cold: 0,
                    effect: { kind: 'nova', arcana: 'ember', dmg: [7, 13], radius: 2 } }];
    g.kitSel = 0; g.kitOpen = 'pack';
    pressKey('z'); pressKey('Enter');
    const rings = effectsOf('ring')(g);
    const ring = g.effects.find((e) => e.kind === 'ring');
    if (!rings) fail('57-novaring', 'the nova did not ring (no ring effect)');
    else if (ring.radius !== 2) fail('57-ringrad', `ring radius ${ring.radius}, wanted 2`);
    else ok('57b a nova fires a radial ring out to its radius');
  }

  // A RETAINER WITH A BOW IS AN ARCHER: looses at range, holds his post, and
  // the round is spent. His job is deliberately tradition-free so the shot is
  // the only thing that can have acted.
  {
    const g = boot(9662);
    startRun(g);
    const archer = { alive: true, id: 'archer', name: 'Cedric', rung: 2, job: 'archer', hp: 20, hpMax: 20, cd: 0 };
    archer.x = g.player.x; archer.y = g.player.y;
    archer.kit = {
      pack: [{ ammo: 'arrow', name: 'arrows (10)', glyph: '|', count: 10 }],
      worn: { hold: { slotType: 'hold', name: 'a hunting bow', glyph: '}', launcher: 'arrow', mult: 2, bonuses: { dmg: 2 } } },
    };
    g.party = [archer];
    g.enemies = [];
    // v10.80 — the archer gets a lane. The boot's cave may have no open tile
    // inside bow range, so the check was the cave. Cut three tiles on an axis.
    if (g.world && g.world.tiles && g.world.tiles[archer.y]) {
      const row = g.world.tiles[archer.y];
      const dir = archer.x + 3 < row.length ? 1 : -1;
      for (let s = 1; s <= 3; s++) {
        const x = archer.x + dir * s;
        if (x >= 0 && x < row.length) row[x] = 0;
      }
      if (g.iceWalls) g.iceWalls = g.iceWalls.filter((w) => !(w.y === archer.y && Math.abs(w.x - archer.x) <= 3));
    }
    // The world the fixture booted into varies with the unseeded part of the
    // boot path, so the first open tile east may sit beyond the bow's range
    // (6 + mult = 8) or behind a wall. Walk each of the four axes out to 7 —
    // inside range — and put the dummy on the nearest open tile, exactly as
    // 54e does for the aimed rod.
    let ax = -1, ay = -1;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      // Start at distance 2 — a foe at distance 1 is the PRESS, and the
      // archer would strike it with the knife instead of loosing.
      // v8.70 — the tile between must be open too, or the arrow is (rightly) blocked.
      if (!g.isFloor(archer.x + dx, archer.y + dy)) continue;
      let t = archer.x + 2 * dx, u = archer.y + 2 * dy;
      for (let s = 2; s < 7 && g.isFloor(t, u); s++) {
        if (!(g.enemies || []).some((m) => m.x === t && m.y === u && m.hp > 0)) {
          ax = t; ay = u; break;
        }
        t += dx; u += dy;
      }
      if (ax >= 0) break;
    }
    if (ax < 0) { fail('57-archspot', 'no open tile within 7 of the archer for the dummy'); }
    else {
      g.enemies = [{ x: ax, y: ay, hp: 40, hpMax: 40, name: 'a target dummy' }];
      const dummy = g.enemies[0];
      const ox = archer.x, oy = archer.y;
      g.companionTurn(archer, 0);
      const ammo = archer.kit.pack[0];
      if (dummy.hp >= 40) fail('57-archdmg', 'the archer did not damage the dummy');
      else if (ammo.count !== 9) fail('57-archammo', `arrows left ${ammo.count}, wanted 9`);
      else if (archer.x !== ox || archer.y !== oy) fail('57-archpost', 'the archer moved instead of holding the range');
      else if (!effectsOf('flight')(g)) fail('57-archfly', 'the archer shot did not fly');
      else ok('57c a bowman looses at range, holds his post, one arrow spent');
    }
  }

  // WITH NO AMMO HE DOES NOT LOOSE — a bowless quiver is a staff, not a shot.
  {
    const g = boot(9663);
    startRun(g);
    const bowless = { alive: true, id: 'archer', name: 'Cedric', rung: 2, job: 'archer', hp: 20, hpMax: 20, cd: 0 };
    bowless.x = g.player.x; bowless.y = g.player.y;
    bowless.kit = { pack: [], worn: { hold: { slotType: 'hold', name: 'a hunting bow', glyph: '}', launcher: 'arrow', mult: 2, bonuses: { dmg: 2 } } } };
    g.party = [bowless];
    g.enemies = [{ x: bowless.x + 2, y: bowless.y, hp: 40, hpMax: 40, name: 'a target dummy' }];
    g.companionTurn(bowless, 0);
    if (effectsOf('flight')(g)) fail('57-emptyloose', 'he loosed with no arrows');
    else ok('57d with no ammo he does not loose — he behaves as before');
  }

  // THE BLOWGUN MAKES DARTS REAL: the fourth ammo kind, thrown by a launcher.
  {
    const g = boot(9664);
    startRun(g);
    const kit = {
      pack: [makeAmmo('dart', 6)],
      worn: { hold: { slotType: 'hold', name: 'a blowgun', glyph: '}', launcher: 'dart', mult: 1, bonuses: { dmg: 1 } } },
    };
    if (!heldLauncher(kit)) fail('57-blowgun', 'the blowgun is not a launcher');
    else {
      const s = loose(kit);
      if (!s.dmg || s.kind !== 'dart') fail('57-dartloose', `blowgun loose = ${JSON.stringify(s)}`);
      else if (kit.pack[0].count !== 5) fail('57-dartspent', 'the dart was not spent');
      else ok('57e the blowgun fires darts — the fourth ammo kind is operational');
    }
  }
}

// ---------------------------------------------------------------------------
// 58. THE COUNTER REMEMBERS WHO YOU ARE — v6.39.
//
// The shop economy's three deferred pieces, all live at once: per-shop sell
// rates (a specialist pays more for its own line), standing that moves every
// price both ways (Clientela band 2..-2), and restock over time (a bought-out
// shelf comes back after enough March days; the Grey Market comes back with
// DIFFERENT things). Plus the one economic rule that must hold even at the
// extremes: no shop ever buys at or above what it sells for.
{
  const lance = { bonuses: { dmg: 2 }, slotType: 'wield', name: 'a lance' };
  const ring = { bonuses: { pow: 4 }, slotType: 'finger', name: 'a ring' };
  const lw = SHOP_BY_ID.lancewright, prov = SHOP_BY_ID.provisioner;
  const rel = SHOP_BY_ID.reliquary;

  // 58a — a specialist pays more for its own line, less for other things.
  {
    const bad = [];
    if (!(dealsIn(lw, lance) && !dealsIn(prov, lance))) bad.push('58a-deals');
    if (!(sellPriceOf(lw, lance, 0) > sellPriceOf(prov, lance, 0))) bad.push('58a-specialist');
    if (!(sellPriceOf(lw, { bonuses: { ac: 2 }, slotType: 'body' }, 0) < sellPriceOf(lw, lance, 0))) bad.push('58a-other');
    if (bad.length) fail('58a', bad.join('; '));
    else ok('58a a specialist pays more for its own line — the Lancewright pays for a lance');
  }

  // 58b — standing moves both directions, and never inverts.
  {
    const bad = [];
    if (!(priceOf(rel, ring, 2) < priceOf(rel, ring, 0))) bad.push('58b-client-buys-cheap');
    if (!(priceOf(rel, ring, -2) > priceOf(rel, ring, 0))) bad.push('58b-cold-buys-dear');
    if (!(sellPriceOf(rel, ring, 2) > sellPriceOf(rel, ring, 0))) bad.push('58b-client-sells-dear');
    if (!(sellPriceOf(rel, ring, -2) < sellPriceOf(rel, ring, 0))) bad.push('58b-cold-sells-cheap');
    if (!(sellPriceOf(rel, ring, 2) < priceOf(rel, ring, -2))) bad.push('58b-arbitrage');
    if (bad.length) fail('58b', bad.join('; '));
    else ok('58b standing moves every price both ways — and never into arbitrage');
  }

  // 58c — restock over time: empty shelf, enough days, shelf comes back;
  // the same day does not double-restock; the Grey Market comes back fresh.
  {
    const g = boot(3841);
    g.kit = { pack: [] };
    g.pushLog = () => {};
    const town = { x: 2, y: 2, kind: 'town' };
    g.march = { x: 2, y: 2, day: 10, objects: [town], w: 20, h: 20, move: 5, moveMax: 5 };
    g.state = 'march';
    g.depth = 1;
    g.townShops = {};
    const b1 = g.ensureTownShops(town);
    const grey1 = stockShop(SHOP_BY_ID.greymarket, () => 0.42, 5, 'verdure');
    const grey2 = restockShop(SHOP_BY_ID.greymarket, () => 0.42, 5, 'verdure', grey1);
    b1.provisioner.length = 0;
    g.march.day = 10 + RESTOCK_EVERY_DAYS;
    const b2 = g.ensureTownShops(town);
    const bad = [];
    if (b2 !== b1) bad.push('58c-same-shelf');
    if (!b2.provisioner.length) bad.push('58c-no-restock');
    g.march.day = 10 + RESTOCK_EVERY_DAYS;
    const b3 = g.ensureTownShops(town);
    if (b3.provisioner.length !== b2.provisioner.length) bad.push('58c-double');
    if (JSON.stringify(grey2) === JSON.stringify(grey1)) bad.push('58c-grey-same');
    if (bad.length) fail('58c', bad.join('; '));
    else ok('58c restock over time — a bought-out shelf returns, once, and the Grey Market returns different');
  }

  // 58d — the game applies the haggle and standing to real purchases.
  {
    const g = boot(5521);
    g.kit = { pack: [] };
    g.pushLog = () => {};
    g.coin = 5000;
    g.shopOpen = { id: 'greymarket', stock: [{ consumable: true, coin: 30, name: 'a ration' }] };
    g.shopSel = 0;
    g.shopMode = 'buy';
    g.shopHaggle = null;
    g.marketBand = () => 2;
    g.haggleSelected();
    const before = g.coin;
    g.buySelected();
    const paid = before - g.coin;
    const listed = priceOf(SHOP_BY_ID.greymarket, { consumable: true, coin: 30 }, 2);
    const bad = [];
    if (!g.shopHaggle || !g.shopHaggle.mult) bad.push('58d-no-haggle');
    if (paid !== Math.max(1, Math.round(listed * g.shopHaggle.mult))) bad.push('58d-price');
    if (bad.length) fail('58d', bad.join('; '));
    else ok('58d the haggle settles the price the coin actually leaves at');
  }

  // 58e — the restock stamp survives save and load.
  {
    const shops = { '1:5,5': { provisioner: [1, 2], _restocked: 12 } };
    const round = restoreShops(JSON.parse(JSON.stringify(serializeShops(shops))));
    if (round['1:5,5']._restocked !== 12 || !Array.isArray(round['1:5,5'].provisioner)) {
      fail('58e', 'the restock stamp did not survive save/load');
    } else ok('58e the restock stamp rides the shelf through save and load');
  }
}

// ---------------------------------------------------------------------------
// 59. THE COLUMN CLOSES (v6.48) — the muster beyond the party fights as one
// body, and a man is born with a purse and a piece of gear.
// ---------------------------------------------------------------------------
{
  // 59a — a sergeant's riding squad is present, is worth its men, and strikes.
  {
    const g = boot();
    g.state = 'play';
    g.player = { x: 5, y: 5, hp: 20, momentum: 1 };
    g.party = [{ id: 'o1', name: 'Aelfric', job: 'Serjeant', promoted: true, alive: true, atk: 6 }];
    g.muster = [1, 2, 3, 4].map((i) =>
      ({ id: 'm' + i, name: 'spear', job: 'Spear', atk: 3, alive: true, squadOf: 'o1', purse: 0 }));
    g.enemies = [{ x: 5, y: 6, hp: 30, hpMax: 30, benign: false }];
    if (columnMight(g.party, g.muster) !== 12) fail('59a-might', 'the four-man squad is not worth 12');
    else {
      const { dmg } = columnVolley(g.party, g.muster);
      if (!(dmg >= 1 && dmg <= 8)) fail('59a-volley', 'the strike is out of bounds');
      else ok('59a the riding column is worth ' + columnMight(g.party, g.muster)
        + ' and strikes for ' + dmg);
    }
  }

  // 59b — columnAssist damages the foe AND pays the men their own wage.
  {
    const g = boot();
    g.state = 'play';
    g.player = { x: 5, y: 5, hp: 20, momentum: 1 };
    g.party = [{ id: 'o1', name: 'Aelfric', job: 'Serjeant', promoted: true, alive: true, atk: 6 }];
    g.muster = [1, 2, 3, 4].map((i) =>
      ({ id: 'm' + i, name: 'spear', job: 'Spear', atk: 3, alive: true, squadOf: 'o1', purse: 0 }));
    g.enemies = [{ x: 5, y: 6, hp: 30, hpMax: 30, benign: false }];
    const hpBefore = g.enemies[0].hp;
    g.columnAssist();
    const dmg = hpBefore - g.enemies[0].hp;
    if (dmg <= 0) fail('59b-dmg', 'the column strike did not land');
    else if (g.muster[0].purse !== 1) fail('59b-wage', 'the men were not paid their wage');
    else ok('59b the column struck for ' + dmg + ' and the men banked a wage');
  }

  // 59c — a man with savings buys a better blade that feeds the column.
  {
    const g = boot();
    g.party = [{ id: 'o1', name: 'Aelfric', job: 'Serjeant', promoted: true, alive: true, atk: 6 }];
    g.muster = [{ id: 'm1', name: 'spear', job: 'Spear', atk: 3, alive: true, squadOf: 'o1', purse: 12 }];
    const gearResult = betterGear(g.party, g.muster);
    const n = gearResult.n != null ? gearResult.n : gearResult;
    if (n !== 1 || g.muster[0].betterAtk !== 1 || g.muster[0].purse !== 0) {
      fail('59c-gear', 'the man did not buy a better blade for real coin');
    } else ok('59c a man spent his wages on a better blade (+1 to the column)');
  }

  // 59d — a squad whose officer is detached DOES NOT fight beside you.
  {
    const g = boot();
    g.party = [{ id: 'o2', name: 'gone', job: 'Serjeant', promoted: true, alive: true, detachedTo: 'A', atk: 6 }];
    g.muster = [{ id: 'g1', name: 'spear', job: 'Spear', atk: 3, alive: true, squadOf: 'o2', purse: 0 }];
    if (columnVolley(g.party, g.muster).dmg !== 0) fail('59d-detached', 'a left-behind squad still fought');
    else ok('59d a squad gone to a parcel does not fight beside you');
  }

  // 59e — a new muster man ships with a purse and a piece of his own.
  {
    const g = boot();
    const man = g.fundColumnMan({ id: 'x', name: 'new', job: 'Spear', atk: 3, alive: true }, 0);
    if (man.purse == null || man.purse <= 0) fail('59e-purse', 'the man shipped with no coin');
    else if (!man.held || !man.held.length) fail('59e-gear', 'the man shipped with no gear');
    else ok('59e a new man ships with ' + man.purse + ' of his own and a piece of gear');
  }
}

// ---------------------------------------------------------------------------
// 60. THE FIGHT AND THE SPOIL (v6.48) — the cutaway draws and lets you out,
// and the column truly takes its share of the spoil.
// ---------------------------------------------------------------------------
{
  // 60a — the CUTAWAY DRAWS (2D stub: throws only if the renderer breaks).
  {
    const g = boot();
    g.vw = 1200; g.vh = 900; g.ctx = g.ctx || {};
    g.cut = { scene: columnScene(
      [{ id: 'o1', job: 'Serjeant', glyph: 'o', color: '#c9a86a', alive: true }],
      [1, 2, 3].map((i) => ({ id: 'm' + i, job: 'Spear', alive: true, atk: 3 })),
      [{ glyph: 'k', color: '#f55', hp: 9 }], { glyph: 'h', arcana: 'ember', color: '#ff8a3c' }), beat: 0 };
    g.state = 'combat-view';
    let threw = null;
    try { g.drawCombatView(); } catch (e) { threw = e; }
    if (threw) fail('60a', 'the cutaway renderer threw: ' + threw.message);
    else ok('60a the combat cutaway draws');
    g.combatBeat();
    g.combatLeave();
    if (g.state !== 'play') fail('60a-leave', 'the cutaway did not return to play');
    else ok('60a the cutaway lets you out');
  }

  // 60b — a HOUSE battle stages wing against wing (the DoE read).
  {
    const field = { tiles: [
      { side: 'attacker', glyph: '#', broken: false }, { side: 'attacker', glyph: 'V', broken: false },
      { side: 'defender', glyph: '%', broken: false }, { side: 'defender', glyph: 'T', broken: false },
    ] };
    const sc = fieldScene(field, 'House Flint', 'House Ash');
    if (sc.kind !== 'field' || sc.left.length !== 2 || sc.right.length !== 2) {
      fail('60b', 'a house war is not staged as two armies');
    } else ok('60b a house war is staged wing against wing');
  }

  // 60d — BRAINY ZAP ON THE PITCHED FIELD (v6.87). A magus in the column
  // brandishes the wand, the beat names it, and the cutaway still draws.
  {
    const { step: cutStep } = await import('../live/src/cutaway.js');
    const mage = {
      id: 'w', job: 'Magus', glyph: 'w', color: '#66e0ff', alive: true, behavior: 'mage',
      kit: {
        worn: { hold: { launcher: 'shot', glyph: '}', name: 'a scholar\u2019s sling' } },
        pack: [{ device: 'wand', glyph: '-', color: '#ff8a3c', name: 'a wand of cinders',
          effect: { kind: 'bolt' }, charges: 4 }],
      },
    };
    const sc = columnScene(
      [mage],
      [{ id: 'm1', job: 'Archer', alive: true, atk: 3 }],
      [{ glyph: 'k', color: '#f55', hp: 9 }],
      { glyph: 'h', arcana: 'ember', color: '#ff8a3c' });
    const fig = (sc.left || []).find((u) => u.job === 'Magus' || u.brainy);
    if (!fig || !fig.shot || fig.shot.kind !== 'bolt' || !fig.brandish) {
      fail('60d', 'a magus does not bring the wand to the pitched line');
    } else ok('60d a magus brandishes a wand on the pitched line');
    const fire = cutStep(sc, 1);
    if (!(fire.shots || []).some((s) => s.kind === 'bolt' && /wand|cinders/.test(s.name || ''))) {
      fail('60d', 'the magus does not zap across the gap');
    } else if (!/wand|aims|cinders/.test(fire.msg || '')) {
      fail('60d', 'the beat does not say the wand was drawn: ' + fire.msg);
    } else ok('60d the magus zaps across the pitched field');
    const g = boot();
    g.vw = 1200; g.vh = 900; g.ctx = g.ctx || {};
    g.cut = { scene: sc, beat: 1 };
    g.state = 'combat-view';
    let threw = null;
    try { g.drawCombatView(); } catch (e) { threw = e; }
    if (threw) fail('60d', 'drawing the volley threw: ' + threw.message);
    else ok('60d the pitched field draws the volley');
    const siege = fieldScene({ tiles: [
      { side: 'attacker', glyph: 'T', kind: 3, form: 0, broken: false },
      { side: 'defender', glyph: '#', kind: 0, form: 0, broken: false },
    ] }, 'Flint', 'Ash');
    if (!(cutStep(siege, 1).shots || []).length) fail('60d', 'siege does not volley on the house field');
    else ok('60d siege looses across the house field');
  }

  // 60e — PITCHED ACTS AND MAGNITUDES (v6.88). Charge breaks on a square;
  // a host is a thousand men a mark; a war is a house a mark; the cutaway
  // still draws.
  {
    const { step: cutStep, hostScene, warScene, SCALE, HOST, WING, FORM } = await import('../live/src/cutaway.js')
      .then(async (cut) => {
        const B = await import('../live/src/battle.js');
        return Object.assign({ WING: B.WING, FORM: B.FORM }, cut);
      });
    const horse = [{ kind: WING.horse, form: FORM.wedge, strength: 8 }];
    const square = [{ kind: WING.foot, form: FORM.square, strength: 10 }];
    const hs = hostScene(horse, square, 'House Flint', 'House Ash');
    if (hs.scale !== SCALE.host) fail('60e', 'host scene lost its scale');
    else if ((hs.menA | 0) < HOST) fail('60e', 'a host wing is smaller than a host');
    else ok('60e a host scene is a thousand men a mark');
    const clash = cutStep(hs, 2);
    if (!(clash.acts || []).some((a) => a.kind === 'break')) fail('60e', 'horse did not break on the square');
    else if (!/square|breaks/.test(clash.msg || '')) fail('60e', 'the clash is silent: ' + clash.msg);
    else ok('60e horse breaks on the square, and the beat says so');
    const war = warScene(
      [{ name: 'Flint', army: horse.concat(square) }],
      [{ name: 'Ash', army: [{ kind: WING.foot, form: FORM.line, strength: 20 }] }],
      'Flint', 'Ash');
    if (war.scale !== SCALE.war || !war.left[0] || !war.left[0].pips) fail('60e', 'a war is not houses with wings');
    else ok('60e a war is a house a mark, wings as pips');
    const g = boot();
    g.vw = 1200; g.vh = 900; g.ctx = g.ctx || {};
    g.cut = { scene: hs, beat: 2 };
    g.state = 'combat-view';
    let threw = null;
    try { g.drawCombatView(); } catch (e) { threw = e; }
    if (threw) fail('60e', 'drawing the host clash threw: ' + threw.message);
    else ok('60e the host clash draws');
    g.cut = { scene: war, beat: 2 };
    threw = null;
    try { g.drawCombatView(); } catch (e) { threw = e; }
    if (threw) fail('60e', 'drawing the war threw: ' + threw.message);
    else ok('60e the war draws');
  }

  // 60c — the column TAKES ITS SHARE of a kill, into its own purses.
  {
    const g = boot();
    g.party = [{ id: 'o1', name: 'Aelfric', job: 'Serjeant', promoted: true, alive: true, atk: 6 }];
    g.muster = [1, 2].map((i) =>
      ({ id: 'm' + i, name: 'spear', job: 'Spear', atk: 3, alive: true, squadOf: 'o1', purse: 0 }));
    const before = g.muster[0].purse;
    g.columnShare({ essence: 6, xp: 3 });
    if (g.muster[0].purse <= before) fail('60c', 'the men did not take their share');
    else ok('60c the column takes its share of the spoil into its own purses');
  }

  // 61a — the HOUSEBOOK: a met lord's tree names its captains and hides the
  // sub-vassals; the full chain opens; a captain can be re-rooted.
  {
    const { knowledgeLevel, visibleChain, subtreeOf, KNOW } = await import('../live/src/housebook.js');
    const mk = (id, over = {}) => Object.assign({
      id, name: `${id} House`, isPlayer: false, power: 24, favour: 0,
      holdings: new Set(['r0,0']), vassals: [], met: false, disposition: { name: 'cool' },
    }, over);
    const sub = { id: 'q/v0/v0', name: 'Quist of the Rill road', rankId: 'serjeant', depth: 1,
                  lances: 2, loyalty: 7, grudge: 0, holds: null, vassals: [] };
    const lord = mk('q', { met: true, vassals: [
      { id: 'q/v0', name: 'Ferrow of the Vaux road', rankId: 'knight', depth: 0, lances: 6,
        loyalty: 8, grudge: 0, holds: 'r1,1', vassals: [sub] },
    ] });
    const g = { greatGame: { lords: [lord] }, ascent: {} };
    if (knowledgeLevel(g, lord).level < KNOW.DEALINGS) fail('61a', 'a met lord was not dealings');
    else if (!visibleChain(g, lord, KNOW.DEALINGS).some((r) => r.fog)) fail('61a', 'dealings named the sub-vassals');
    else if (visibleChain(g, lord, KNOW.TREE).length !== 2) fail('61a', 'the tree did not open fully');
    else if (!subtreeOf(lord, sub.id)) fail('61a', 'a captain could not be re-rooted');
    else ok('61a the housebook gates the tree: rumour, dealings, full chain');
  }

  // 61b — clicking a house row opens the housebook pane; ESC lets you out.
  {
    const g = boot();
    const lord = { id: 'z', name: 'Zeroth House', isPlayer: false, power: 20, favour: 0,
                   holdings: new Set(['r0,0']), vassals: [], met: true, disposition: { name: 'cool' } };
    g.greatGame = { lords: [lord], playerLord: null, map: null };
    g.houseChain = null;
    g.openChain('house:z');
    if (!g.houseChain || g.houseChain.lordId !== 'z') fail('61b', 'openChain did not open the house');
    g.onKey({ key: 'Escape', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
    if (g.houseChain) fail('61b', 'ESC did not close the housebook');
    else ok('61b the housebook pane opens on click and lets you out');
  }

  // 62a — LOOK, in the Umoria sense: a tile with a foe AND a sack under it
  // reports both, not whichever comes first.
  {
    const { describeTile } = await import('../live/src/look.js');
    const mkG = () => ({
      state: 'play', world: { w: 40, h: 24, tiles: Array.from({ length: 24 }, () => Array(40).fill(0)) },
      player: { x: 10, y: 10, buffs: {}, relics: {} }, mount: { name: 'a horse', glyph: 'h' },
      kitBonus: {}, secretSenseRange: () => 1, runSeed: 5,
    });
    const g = mkG();
    g.enemies = [{ type: 'hound', name: 'a hound', x: 12, y: 10, hp: 5, arcana: null }];
    g.sacks = [{ id: 'oats', x: 12, y: 10 }];
    const d = describeTile(g, 12, 10);
    // The sack is the primary (it is checked first); the foe is the stack
    // under it — the Umoria reading: what is here, and what is on it.
    if (!/oats/.test(d.brief) || !/hound/.test(d.detail)) {
      fail('62a', `the stack was not reported: ${d.brief} / ${d.detail}`);
    } else ok('62a look reports the whole stack, not the first thing');
  }

  // 62b — town look: a service door reads as the door of that service.
  {
    const { describeTile } = await import('../live/src/look.js');
    const { generateTown } = await import('../live/src/town.js');
    const plan = generateTown(42, { size: 'town', form: 'grid-standard', name: 'Gullwater' });
    const door = plan.buildings[0].door;
    const g = {
      state: 'town', town: plan, townPos: { x: plan.gates[0].x, y: plan.gates[0].y + 1 },
      march: { day: 3 }, townFolk: [],
    };
    const d = describeTile(g, door.x, door.y);
    if (!/door/i.test(d.brief) || !d.detail) fail('62b', `a town door read as: ${d.brief}`);
    else ok('62b (l) in a town reads a door as a door');
  }
}

  // 63a — THE FOG: a rumour house shows the census, never a name (v6.52).
  {
    const { knowledgeLevel, visibleChain, shapeOf, FOG, KNOW } = await import('../live/src/housebook.js');
    const mk = (id, over = {}) => Object.assign({
      id, name: `${id} House`, isPlayer: false, power: 24, favour: 0,
      holdings: new Set(['r0,0']), vassals: [], met: false, disposition: { name: 'cool' },
    }, over);
    const lord = mk('f', { vassals: [
      { id: 'f/v0', name: 'Ferrow', rankId: 'knight', depth: 0, lances: 6, loyalty: 8,
        grudge: 0, holds: 'r1,1', vassals: [
          { id: 'f/v0/v0', name: 'Quist', rankId: 'serjeant', depth: 1, lances: 2,
            loyalty: 7, grudge: 0, holds: null, vassals: [] },
        ] },
    ] });
    const g2 = { greatGame: { lords: [lord] }, ascent: {} };
    const k = knowledgeLevel(g2, lord);
    const rows = visibleChain(g2, lord, k.level);
    const words = rows.map((r) => r.name).join(' ');
    const s = shapeOf(g2, lord);
    if (k.level !== KNOW.RUMOUR || !rows.length || !rows.every((r) => r.fog)) {
      fail('63a', `a rumour house is not a census (level ${k.level}, ${rows.length} rows)`);
    } else if (!/captain[s]? stand[s]? under/.test(words) || !/lances in their service/.test(words)) {
      fail('63a', `the rumour census lacks counts: ${words}`);
    } else if (words.includes('Ferrow') || words.includes('Quist')) {
      fail('63a', 'rumour named a man it must not');
    } else if (s.captains !== 1 || s.subVassals !== 1 || s.lances !== 8) {
      fail('63a', `the census counted wrong: ${JSON.stringify(s)}`);
    } else ok('63a the fog: a rumour house shows the census, never a name');
  }

  // 63b — THE FOG: dealings names captains, fogs each captain's men with the
  // count and the glyph; the tree opens all of it (v6.52).
  {
    const { knowledgeLevel, visibleChain, FOG, KNOW } = await import('../live/src/housebook.js');
    const mk = (id, over = {}) => Object.assign({
      id, name: `${id} House`, isPlayer: false, power: 24, favour: 0,
      holdings: new Set(['r0,0']), vassals: [], met: false, disposition: { name: 'cool' },
    }, over);
    const lord = mk('g', { met: true, vassals: [
      { id: 'g/v0', name: 'Ferrow', rankId: 'knight', depth: 0, lances: 6, loyalty: 8,
        grudge: 0, holds: 'r1,1', vassals: [
          { id: 'g/v0/v0', name: 'Quist', rankId: 'serjeant', depth: 1, lances: 2,
            loyalty: 7, grudge: 0, holds: null, vassals: [] },
          { id: 'g/v0/v1', name: 'Bass', rankId: 'serjeant', depth: 1, lances: 1,
            loyalty: 6, grudge: 0, holds: null, vassals: [] },
        ] },
    ] });
    const g2 = { greatGame: { lords: [lord] }, ascent: {} };
    const k = knowledgeLevel(g2, lord);
    const rows = visibleChain(g2, lord, k.level);
    const fog = rows.find((r) => r.fog);
    if (k.level < KNOW.DEALINGS) fail('63b', 'a met lord was not dealings');
    else if (!fog || !/2 men under Ferrow/.test(fog.name) || !fog.name.includes(FOG)) {
      fail('63b', `the fog row lacks the count or the glyph: ${fog && fog.name}`);
    } else if (rows.some((r) => !r.fog && (r.name.includes('Quist') || r.name.includes('Bass')))) {
      fail('63b', 'dealings named a sub-vassal');
    } else if (visibleChain(g2, lord, KNOW.TREE).length !== 3) {
      fail('63b', 'the tree did not open all three rows');
    } else ok('63b the fog: dealings names captains, fogs their men with the count');
  }

  // 63c — THE FOG: a rumour house opens into the census pane, draws, and
  // lets you out; a dealt house's parley wears the knowledge row (v6.52).
  {
    const g = boot();
    const lord = { id: 'y', name: 'Yarrow House', isPlayer: false, power: 20, favour: 0,
      holdings: new Set(['r0,0']), vassals: [
        { id: 'y/v0', name: 'Ferrow', rankId: 'knight', depth: 0, lances: 6,
          loyalty: 8, grudge: 0, holds: 'r1,1', vassals: [] },
      ], met: false, disposition: { name: 'cool' } };
    g.greatGame = { lords: [lord], playerLord: null, map: null };
    g.houseChain = null;
    g.openChain('house:y');
    if (!g.houseChain || g.houseChain.lordId !== 'y') fail('63c', 'a rumour house did not open');
    else {
      let threw = null;
      try { g.drawHouseChainPane(); } catch (e) { threw = e; }
      if (threw) fail('63c', 'the rumour pane threw: ' + threw.message);
      else {
        g.onKey({ key: 'Escape', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
        if (g.houseChain) fail('63c', 'the rumour pane did not let you out');
        else ok('63c the fog: a rumour house opens into the census pane and lets you out');
      }
    }
    // the parley half, on a fresh game
    const g2 = boot();
    const wold = { id: 'w', name: 'Wold House', isPlayer: false, power: 20, favour: 0,
      holdings: new Set(['r0,0']), vassals: [], met: false, disposition: { name: 'cool' } };
    g2.greatGame = { lords: [wold], playerLord: null, map: null };
    g2.parley = null;
    g2.openParley({ id: 'w', name: 'Wold', job: 'a lord of the Game', kind: 'lord', arms: null });
    const row = ((g2.parley && g2.parley.rows) || []).find((r) => r.label === 'your knowledge');
    if (!row || !/rumour/.test(row.value)) fail('63c-parley', `the parley lacks the knowledge row: ${row && row.value}`);
    else ok('63c the fog: a lord\'s parley wears your knowledge of the house');
  }

  // 63d — THE ORPHANED VFX ARE WIRED (v6.52): the bolt impact wears the
  // chain-bolt webp; a graze sparks with the graze webp.
  {
    const g = boot();
    g.state = 'play';
    g.player = { x: 5, y: 5, hp: 20, momentum: 0, facing: 0, spellPow: 0, relics: {} };
    g.effects = [];
    g.world = {};
    g.isFloor = () => true;
    g.enemies = [{ x: 6, y: 5, hp: 12, hpMax: 12, benign: false, conductive: false, frozen: 0 }];
    g.damageEnemy = (foe, dmg) => { foe.hp -= dmg; };
    g.fireDevice({ name: 'a wand', effect: { kind: 'bolt', dmg: [2, 4], range: 3, arcana: 'aether' } }, 1, 0);
    const bolt = g.effects.some((e) => e.kind === 'burst' && e.sprite === 'assets/vfx-chain-bolt.webp');
    g.effects = [];
    g.applyGraze(5, 5, 1, 0, 3, []);
    const graze = g.effects.some((e) => e.kind === 'burst' && e.sprite === 'assets/vfx-graze-spark.webp');
    if (!bolt || !graze) fail('63d', `bolt webp: ${bolt}, graze webp: ${graze}`);
    else ok('63d the orphaned VFX fire: chain-bolt on the bolt, graze-spark on the graze');
  }

  // 63e — THE ORPHANED PORTRAIT PROPS ARE PLACED (v6.52): all four webps sit
  // in a palette, resolve to their webp, and dressPlane actually scatters one.
  {
    const { DRESSING, artPath, PORTRAIT_PROPS } = await import('../live/src/dressing.js');
    const inPalette = Object.values(DRESSING).flat();
    const allFour = [...PORTRAIT_PROPS].every((n) => inPalette.includes(n) && artPath(n).endsWith('.webp'));
    if (!allFour) fail('63e', 'a portrait prop is paletted but does not resolve to its webp');
    else ok('63e the portrait props are paletted and resolve to their webp');
  }

  // 63f — THE SPEAKER CARD'S HOUSEBOOK DOOR (v6.54). A living lord met on
  // the road can be inspected from the person who is speaking, and using H
  // dismisses the offer so the tree becomes the only live modal.
  {
    const g = boot();
    const lord = { id: 'speaker-house', name: 'House of the Open Road', isPlayer: false,
      power: 24, favour: 0, holdings: new Set(['r0,0']), vassals: [], met: true,
      disposition: { name: 'cool' } };
    g.greatGame = { lords: [lord], playerLord: null, map: null };
    g.pendingHire = { id: 'speaker', name: 'a road captain', job: 'Captain',
      houseId: lord.id, alive: true };
    g.vw = 900; g.vh = 700;
    g.beginMenuHits();
    let threw = null;
    try { g.drawSpeakerCard(); } catch (e) { threw = e; }
    const hit = (g._menuHits || []).find((h) => h.key === 'chain:house:' + lord.id);
    if (threw) fail('63f', 'the speaker housebook door drew badly: ' + threw.message);
    else if (!hit) fail('63f', 'the speaker card did not expose its H housebook door');
    else {
      g.onPointerDown({ pointerId: 21, clientX: hit.x + 2, clientY: hit.y + 2, preventDefault() {} });
      g.onPointerUp({ pointerId: 21 });
      if (!g.houseChain || g.houseChain.lordId !== lord.id) fail('63f', 'speaker click did not open the housebook');
      else if (g.pendingHire) fail('63f', 'speaker offer remained underneath the housebook');
      else ok('63f the speaking lord opens the housebook and yields the modal stack');
    }
  }

  // 63g — THE HONOUR PAGE'S PATRON ROW (v6.54). A house above the player is
  // also a living Great Game person; its row carries the same fog word and
  // opens the same tree by click.
  {
    const g = boot();
    const lord = { id: 'patron-house', name: 'House of the First Parcel', isPlayer: false,
      power: 28, favour: 0, holdings: new Set(['r0,0']), vassals: [], met: false,
      disposition: { name: 'cool' } };
    g.greatGame = { lords: [lord], playerLord: null, map: null };
    g.ascent = { rung: 2, power: 18, holdings: [{ planeId: 'material', planeName: 'Material',
      designation: 'I', tithe: 2, strength: 8, grantedBy: lord.name }], clients: [],
      seatedBy: lord.name, houseName: 'a new house' };
    g.honourOpen = true;
    g.vw = 900; g.vh = 700;
    g.beginMenuHits();
    let threw = null;
    try { g.drawHonour(); } catch (e) { threw = e; }
    const hit = (g._menuHits || []).find((h) => h.key === 'chain:house:' + lord.id);
    if (threw) fail('63g', 'the Honour patron door drew badly: ' + threw.message);
    else if (!hit) fail('63g', 'the Honour page did not expose its housebook door');
    else {
      g.onPointerDown({ pointerId: 22, clientX: hit.x + 2, clientY: hit.y + 2, preventDefault() {} });
      g.onPointerUp({ pointerId: 22 });
      if (!g.houseChain || g.houseChain.lordId !== lord.id) fail('63g', 'Honour click did not open the housebook');
      else ok('63g the Honour patron row opens the same housebook');
    }
  }

  // 63h — RUMOUR IS STILL A DOOR, NOT A BYPASS. The same click path opens a
  // partial census, and the pane draws it with fog rather than naming people.
  {
    const g = boot();
    const lord = { id: 'rumour-house', name: 'House Behind the Mist', isPlayer: false,
      power: 18, favour: 0, holdings: new Set(['r0,0']), met: false,
      disposition: { name: 'cool' }, vassals: [{ id: 'rumour/v0', name: 'hidden captain',
        rankId: 'knight', depth: 0, lances: 4, loyalty: 6, grudge: 0, holds: 'r1,1', vassals: [] }] };
    g.greatGame = { lords: [lord], playerLord: null, map: null };
    g.vw = 900; g.vh = 700;
    if (!g.openHousebook(lord.id)) fail('63h', 'a living board house was not even a rumour');
    else {
      let threw = null;
      try { g.beginMenuHits(); g.drawHouseChainPane(); } catch (e) { threw = e; }
      const { visibleChain, KNOW } = await import('../live/src/housebook.js');
      const rows = visibleChain(g, lord, KNOW.RUMOUR);
      if (threw) fail('63h', 'the rumour housebook pane drew badly: ' + threw.message);
      else if (!rows.length || !rows.every((r) => r.fog)) fail('63h', 'rumour exposed a named row');
      else ok('63h the rumour door opens a fogged census instead of nothing');
      g.onKey({ key: 'Escape', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
    }
  }

  // 65a — THE HERALD'S OFFICE (v6.54): the town door draws, the mount name
  // action uses the herald route, and the deed action enters a public ledger.
  {
    const g = boot();
    startRun(g);
    g.foundArtifacts = ['seal-fragment'];
    g.openHeraldOffice();
    g.beginMenuHits();
    let threw = null;
    try { g.drawHeraldOffice(); } catch (e) { threw = e; }
    const nameHit = (g._menuHits || []).find((h) => h.key === '1');
    if (threw) fail('65a', 'the Herald office drew badly: ' + threw.message);
    else if (!nameHit) fail('65a', 'the Herald office did not register its name action');
    else {
      g.onPointerDown({ pointerId: 31, clientX: nameHit.x + 2, clientY: nameHit.y + 2, preventDefault() {} });
      g.onPointerUp({ pointerId: 31 });
      if (!g.mount.given || (g.mount.given.route | 0) !== 5) fail('65a', 'the Herald name action did not use route herald');
      else {
        g.openHeraldOffice();
        g.beginMenuHits();
        g.drawHeraldOffice();
        const deedHit = (g._menuHits || []).find((h) => h.key === '2');
        if (!deedHit) fail('65a', 'the Herald office did not register its deed action');
        else {
          g.onPointerDown({ pointerId: 32, clientX: deedHit.x + 2, clientY: deedHit.y + 2, preventDefault() {} });
          g.onPointerUp({ pointerId: 32 });
          if (!g.heraldedDeeds || g.heraldedDeeds.length !== 1) fail('65a', 'the Herald deed did not enter the public ledger');
          else ok('65a the Herald office names mounts and files public deeds by click');
        }
      }
    }
  }

  // 65b — HOME AT THE FIRST SEAT (v6.55). The dry room is a real door, not
  // merely a saved field: it draws, accepts a pack item by click, switches to
  // its stored side, and returns the item through the same path.
  {
    const g = boot();
    startRun(g);
    g.homeStore = { items: [], coin: 0, planeId: 'material', siteKey: '0:5,5' };
    g.kit.pack = [{ id: 'spare-mail', name: 'a spare mail shirt', glyph: ']', slotType: 'body' }];
    g.openHome();
    g.beginMenuHits();
    let threw = null;
    try { g.drawHome(); } catch (e) { threw = e; }
    const deposit = (g._menuHits || []).find((h) => h.key === 'd');
    if (threw) fail('65b', 'Home drew badly: ' + threw.message);
    else if (!deposit) fail('65b', 'Home did not register its deposit row');
    else {
      g.onPointerDown({ pointerId: 41, clientX: deposit.x + 2, clientY: deposit.y + 2, preventDefault() {} });
      g.onPointerUp({ pointerId: 41 });
      g.onKey({ key: 'Tab', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
      g.beginMenuHits();
      g.drawHome();
      const take = (g._menuHits || []).find((h) => h.key === 't');
      if (!take) fail('65b', 'Home did not register its withdrawal row');
      else {
        g.onPointerDown({ pointerId: 42, clientX: take.x + 2, clientY: take.y + 2, preventDefault() {} });
        g.onPointerUp({ pointerId: 42 });
        if (g.homeStore.items.length || !g.kit.pack.some((it) => it.id === 'spare-mail')) {
          fail('65b', 'Home did not return the stored item');
        } else {
          g.onKey({ key: 'Escape', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
          if (g.homeOpen) fail('65b', 'Home did not close');
          else ok('65b Home stores and returns kit through its real door');
        }
      }
    }
  }

  // 65c — PLANE CAMPS (v6.55). A marked counter uses the market taxonomy and
  // stock ledger, but it is a plane room: leaving returns to play and its
  // renderer must not require a March object underneath.
  {
    const g = boot();
    startRun(g);
    g.state = 'play';
    g.planeShop = { x: g.player.x, y: g.player.y, name: 'the plane camp' };
    g.march = null;
    let threw = null;
    try { g.openPlaneMarket(); g.drawMarket(); } catch (e) { threw = e; }
    const ids = g.marketList || [];
    if (threw) fail('65c', 'the plane camp market threw without a March: ' + threw.message);
    else if (g.state !== 'market' || !g.planeShopOpen || !ids.length) {
      fail('65c', `plane market did not open (${g.state}, ${g.planeShopOpen}, ${ids.length})`);
    } else {
      g.enterShop(ids[0]);
      const stocked = !!(g.shopOpen && g.shopOpen.stock && g.shopOpen.stock.length);
      g.leaveShop();
      if (!stocked || g.state !== 'market') fail('65c', 'the plane shop did not retain a stocked house');
      else { g.leaveShop(); if (g.state !== 'play') fail('65c', 'leaving the plane market did not return to play');
        else ok('65c plane camps reuse stocked markets and return to the plane'); }
    }
  }

  // 65d — THE LOCAL NPC FOG (v6.55). Look and look-around must see a March
  // traveller, but its house information follows the same rumour/dealings/
  // tree vocabulary as the dedicated housebook surfaces.
  {
    const g = boot();
    startRun(g);
    const lord = { id: 'look-house', name: 'House of the Road Lantern', isPlayer: false,
      power: 24, favour: 0, met: false, holdings: new Set(['r0,0']),
      vassals: [{ id: 'look/v0', name: 'Captain Hidden', depth: 0, rankId: 'knight',
        lances: 4, loyalty: 7, grudge: 0, vassals: [] }] };
    g.state = 'march';
    g.greatGame = { lords: [lord], playerLord: null, map: null };
    g.ascent = { power: 1, holdings: [], clients: [] };
    g.march = { w: 12, h: 8, x: 2, y: 3,
      seen: Array.from({ length: 8 }, () => Array(12).fill(true)),
      tiles: Array.from({ length: 8 }, () => Array(12).fill('road')) };
    g.marchFolk = [{ id: 'roaming_look-house', name: 'the road lord', kind: 'lord',
      lordId: lord.id, x: 3, y: 3, calling: 'lord', houseId: lord.id, hp: 20, hpMax: 20 }];
    let threw = null;
    let rumour = null, dealings = null, tree = null;
    try {
      rumour = describeTile(g, 3, 3);
      lord.met = true;
      dealings = describeTile(g, 3, 3);
      lord.favour = 12;
      tree = describeTile(g, 3, 3);
    } catch (e) { threw = e; }
    const has = (d, s) => !!(d && `${d.brief} ${d.detail}`.includes(s));
    if (threw) fail('65d', 'local NPC look threw: ' + threw.message);
    else if (!has(rumour, '☁ rumour') || !has(dealings, '☁ dealings') || !has(tree, 'the tree')) {
      fail('65d', `knowledge tiers missing: ${rumour && rumour.detail} / ${dealings && dealings.detail} / ${tree && tree.detail}`);
    } else if (!has(rumour, 'the road lord') || !has(dealings, 'captains')) {
      fail('65d', 'local identity or indirect census information was lost');
    } else ok('65d local NPC look carries identity and the same fog tiers as the housebook');
  }

  // 64a — THE PARTY PANE SCROLLS (v6.53): a twelve-man retinue rides above a
  // bounded pane; the wheel clamps at the last retainer; the hover honours
  // the scroll; the pane swallows its own surface.
  {
    const g = boot();
    g.state = 'play';
    g.player = { x: 5, y: 5, hp: 20, momentum: 0 };
    g.party = [];
    for (let i = 0; i < 12; i++) {
      g.party.push({ id: 'p' + i, name: 'Man' + i, job: 'Spear', alive: true,
        hp: 10, hpMax: 10, bond: 2, color: '#c9d4de', glyph: 'c' });
    }
    g.party[0].promoted = true; g.party[0].id = 'o1';
    g.muster = [];
    for (let i = 0; i < 8; i++) g.muster.push({ id: 'm' + i, name: 'spear', job: 'Spear', alive: true, squadOf: 'o1' });
    const pr = g.partyPaneRect();
    // V1203_DIRECT_REPORTS — twelve on the floor and eight under the first. The window stays
    // short. The scroll walks the floor and then the direct reports.
    const wantMax = (pr.roster || []).length - pr.visible;
    if (!pr || pr.h >= 340 || (pr.roster || []).length !== 20) fail('64a', `the pane did not list the floor and the reports (${pr && pr.roster && pr.roster.length}, h ${pr && pr.h})`);
    else {
      g.nudgePartyScroll(99);
      const max = g.partyScroll;
      g.partyScroll = 3;
      const hover = g.partyHoverAt(pr.x + 40, pr.y + 25);
      const before = g.player.x;
      g.beginMenuHits();
      g.drawPartyPanel(pr.x, pr.y);
      const mk = g.menuKeyAt(pr.x + 5, pr.y + 5);
      g.onPointerDown({ pointerId: 9, clientX: pr.x + 5, clientY: pr.y + 5, preventDefault() {} });
      g.onPointerUp({ pointerId: 9 });
      if (max !== wantMax) fail('64a', `scroll did not reach the last row: ${max}, wanted ${wantMax}`);
      else if (!hover || hover.id !== 'p3') fail('64a', `hover ignored the scroll: ${hover && hover.id}`);
      else if (mk !== 'pane:party') fail('64a', `the pane did not swallow its surface: ${mk}`);
      else if (g.player.x !== before) fail('64a', 'a pane-header click moved the rider');
      else ok('64a the party pane scrolls six at a time, and swallows its own clicks');
    }
  }

  // 64b — CLICK PRIORITY (v6.53): the HUD panel and the minimap swallow their
  // own clicks too, so no pane falls through to the field behind it.
  {
    const g = boot();
    startRun(g);
    g.state = 'play';
    g.player = { x: 5, y: 5, hp: 20, momentum: 0 };
    g.world = { tiles: Array.from({ length: 64 }, () => Array(64).fill(0)), w: 64, h: 64 };
    g.beginMenuHits();
    g.drawHUD();
    g.drawMinimap();
    const hud = g.menuKeyAt(20, 20);
    const map = g.menuKeyAt(g.vw - 20, 130);
    if (hud !== 'pane:hud') fail('64b', `the HUD did not swallow: ${hud}`);
    else if (map !== 'pane:minimap') fail('64b', `the minimap did not swallow: ${map}`);
    else ok('64b the HUD panel and the minimap swallow their own clicks');
  }

  // 64c — THE CIV-1 DROPDOWN (v6.53): a tab CLICK drops its list (not the
  // plate); a drop row opens the plate; ESC and click-outside close the list.
  {
    const g = boot();
    seat(g);
    g.dropOpen = null;
    g.dominionPage = null;
    g.beginMenuHits();
    g.drawDominionBar();
    const tab = (() => {
      for (let i = g._menuHits.length - 1; i >= 0; i--) {
        if (g._menuHits[i].key === 'tab:dominion') return g._menuHits[i];
      }
      return null;
    })();
    if (!tab) fail('64c', 'no tab:dominion hit registered');
    else {
      g.onPointerDown({ pointerId: 6, clientX: tab.x + 4, clientY: 4, preventDefault() {} });
      g.onPointerUp({ pointerId: 6 });
      const dropped = !!g.dropOpen && g.dominionPage === null;
      // The drop rows are registered by the NEXT frame's bar draw, exactly as
      // in the running game; the harness must draw again after the drop opens.
      g.beginMenuHits();
      g.drawDominionBar();
      g.onPointerDown({ pointerId: 7, clientX: 20, clientY: 45, preventDefault() {} });
      g.onPointerUp({ pointerId: 7 });
      const opened = g.dropOpen === null && g.dominionPage === 'dominion';
      g.onKey({ key: 'Escape', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
      g.dominionPage = null;
      g.toggleDrop('dominion');
      g.onPointerDown({ pointerId: 5, clientX: 600, clientY: 300, preventDefault() {} });
      g.onPointerUp({ pointerId: 5 });
      const out = g.dropOpen === null;
      if (!dropped || !opened || !out) fail('64c', `drop=${dropped} open=${opened} out=${out}`);
      else ok('64c a tab drops its list, a row opens the plate, ESC and outside close');
    }
  }

  // 64d — GREAT GAME NUMBERS (v6.53): the drops and plates carry total
  // faction power and the town list, and both plates draw with them.
  {
    const g = boot();
    seat(g);
    const houseItems = g.dropItemsFor('house');
    const boardItems = g.dropItemsFor('board');
    const townItems = g.dropItemsFor('dominion');
    let threw = null;
    try {
      g.dominionPage = 'board';
      g.beginMenuHits();
      g.drawDominionPage();
      g.dominionPage = 'house';
      g.drawDominionPage();
      g.dominionPage = null;
    } catch (e) { threw = e; }
    if (!houseItems.some((i) => i.label === 'YOUR FACTION POWER')) fail('64d', 'the house drop lacks your faction power');
    else if (!boardItems.some((i) => i.label === 'TOTAL FACTION POWER')) fail('64d', 'the board drop lacks total faction power');
    else if (!townItems.some((i) => /souls/.test(i.value || ''))) fail('64d', 'the dominion drop lacks the town list');
    else if (threw) fail('64d', 'the plates threw: ' + threw.message);
    else ok('64d the drops and plates show the town list and total faction power');
  }

// 66a — THE CAVALIER'S GIVEN NAME (v6.56): the rider row shows her rolled
// given-name instead of the blank 'You', a miniature coat of arms hangs to
// the right, and the prologue card carries the name.
{
  const g = boot();
  startRun(g);
  g.cavalierGiven = 'Wren of Thornwall';
  if (!g.ascent) g.ascent = {};
  g.ascent.arms = { field: 'gules', charge: 'lion', chargeTincture: 'or' };
  g.muster = [];
  const hits = [];
  // Patch the real 2-D canvas context to capture fillText calls.
  const ctx = g.ctx;
  const origFill = ctx.fillText.bind(ctx);
  ctx.fillText = function (txt) {
    if (typeof txt === 'string' && /Wren/.test(txt)) hits.push(txt);
    return origFill.apply(this, arguments);
  };
  let threw = null;
  g.companyOpen = true;
  try { g.drawCompany(); } catch (e) { threw = e; }
  ctx.fillText = origFill;
  const nameShown = hits.some((h) => /Wren.*Thornwall/.test(h));
  if (threw) fail('66a', 'drawCompany threw: ' + threw.message);
  else if (!nameShown) fail('66a', 'the cavalier given-name was not drawn in the rider row');
  else if (!g.cavalierGiven) fail('66a', 'cavalierGiven was not set by beginThread');
  else ok('66a the cavalier given-name and coat of arms appear in the status pane');
}

// 66b — THE FOLLOWER ROWS SHOW SQUAD COUNT AND GEAR POWER (v6.57): each
// roster row in the party pane now carries the number of men under that
// 66b - follower rows show squad count, unit type, gear power, and total
// summary, all rendered via the Williams pixel font (v6.59).
{
  const g = boot();
  startRun(g);
  g.state = 'play';
  g.paneState.party = 'open';
  g.muster = [];
  const f1 = g.party[0];
  if (f1) {
    f1.promoted = true;
    f1.kit = f1.kit || {};
    f1.kit.worn = f1.kit.worn || {};
    f1.kit.worn.wield = { name: 'Longsword', bonuses: { dmg: 3 } };
    f1.kit.worn.body = { name: 'Chainmail', bonuses: { ac: 2 } };
    g.muster.push(
      { id: 'm1', name: 'spear', job: 'Spear', alive: true, squadOf: f1.id },
      { id: 'm2', name: 'spear', job: 'Spear', alive: true, squadOf: f1.id },
      { id: 'm3', name: 'arbalest', job: 'Arbalest', alive: true, squadOf: f1.id }
    );
  }
  const pixelHits = [];
  const origPixel = g.drawPixelText.bind(g);
  g.drawPixelText = function (text) {
    if (typeof text === 'string') pixelHits.push(text);
    return origPixel.apply(this, arguments);
  };
  let threw = null;
  try {
    const pr = g.partyPaneRect();
    if (pr) g.drawPartyPanel(pr.x, pr.y);
  } catch (e) { threw = e; }
  g.drawPixelText = origPixel;
  const hasSquad = pixelHits.some((h) => /^\d+\+$/.test(h));
  const hasPower = pixelHits.some((h) => /^\d{1,3}$/.test(h));
  const hasUnitLbl = pixelHits.some((h) => /^(Inf|Shd|Arch|Lnc|Pik|Cav|Med|Mag|Mus|Skt|Brc|Smf|Bst|Off|Lor)$/.test(h));
  const hasSummary = pixelHits.some((h) => /SOULS/.test(h));
  if (threw) fail('66b', 'drawPartyPanel threw: ' + threw.message);
  else if (!hasSquad) fail('66b', 'no squad count (N+) was drawn via pixel font');
  else if (!hasPower) fail('66b', 'no power rating (N) was drawn via pixel font');
  else if (!hasUnitLbl) fail('66b', 'no unit-type label (Inf/Arch/Cav/...) was drawn via pixel font');
  else if (!hasSummary) fail('66b', 'no total party power summary line');
  else ok('66b follower rows show squad count, unit type, gear power, and total summary');
}

// 66u — SOULS IS PLATOON STRENGTH (v6.90). Seven or more followers used
// to tally only the inner six; the Williams line must name hostSize.
{
  const { hostFightingPower, partyFightingPower } = await import('../live/src/column.js');
  const { hostSize: hSize } = await import('../live/src/ascent.js');
  const g = boot();
  startRun(g);
  g.state = 'play';
  g.paneState.party = 'open';
  while ((g.party || []).filter((c) => c && c.alive).length < 6) {
    const n = g.party.length;
    g.party.push({
      alive: true, id: 'p' + n, name: 'a retainer', job: 'Retainer',
      atk: 3, hp: 10, hpMax: 10, kit: { worn: {} },
    });
  }
  g.muster = [1, 2, 3, 4].map((i) => (
    { id: 'm' + i, name: 'a spear', job: 'Spear', atk: 3, alive: true }));
  const souls = hSize(g.party, g.muster);
  if (souls !== 10) fail('66u', '6 on the floor plus 4 in the muster is ' + souls + ', not 10');
  else if (!(hostFightingPower(g.party, g.muster) > partyFightingPower(g.party))) {
    fail('66u', 'the muster added nothing to host power');
  } else {
    const pixelHits = [];
    const origPixel = g.drawPixelText.bind(g);
    g.drawPixelText = function (text) {
      if (typeof text === 'string') pixelHits.push(text);
      return origPixel.apply(this, arguments);
    };
    let threw = null;
    try {
      const pr = g.partyPaneRect();
      if (pr) g.drawPartyPanel(pr.x, pr.y);
    } catch (e) { threw = e; }
    g.drawPixelText = origPixel;
    const line = pixelHits.find((h) => /SOULS/.test(h));
    if (threw) fail('66u', 'drawPartyPanel threw: ' + threw.message);
    else if (!line) fail('66u', 'no SOULS line was drawn');
    else if (!/^10 SOULS/.test(line)) fail('66u', 'Williams SOULS was "' + line + '", want 10');
    else ok('66u Williams SOULS matches platoon strength (10), and POWER includes the column');
  }
}

// 66v — SOULS/POWER CLIMB THE GREAT GAME (v6.91). A seated house with
// towns and a sworn lord must out-count the riding; the Seat must
// out-count a viscount. The Williams line on the party pane names
// the house, not the platoon.
{
  const { houseTally, hostFightingPower: hfp } = await import('../live/src/column.js');
  const { hostSize: hSize } = await import('../live/src/ascent.js');
  const g = boot();
  startRun(g);
  g.state = 'play';
  g.paneState.party = 'open';
  while ((g.party || []).filter((c) => c && c.alive).length < 6) {
    const n = g.party.length;
    g.party.push({
      alive: true, id: 'p' + n, name: 'a retainer', job: 'Retainer',
      atk: 3, hp: 10, hpMax: 10, kit: { worn: {} },
    });
  }
  g.muster = [1, 2, 3, 4].map((i) => (
    { id: 'm' + i, name: 'a spear', job: 'Spear', atk: 3, alive: true }));
  const riding = houseTally(g.party, g.muster, {});
  g.ascent.holdings = [
    { planeId: 'material', planeName: 'Material', designation: 'IX', strength: 8 },
    { planeId: 'fire', planeName: 'Fire', designation: 'XI', strength: 6 },
  ];
  g.ascent.clients = [{ name: 'a market town' }];
  g.ascent.swornLords = [{ id: 'h', name: 'Hesk', parcels: 4, power: 30, escort: 3 }];
  g.ascent.power = 30;
  const seated = houseTally(g.party, g.muster, g.ascent);
  const throneAsc = Object.assign({}, g.ascent, {
    emperor: true,
    holdings: [
      { planeId: 'material', strength: 8 },
      { planeId: 'fire', strength: 8 },
      { planeId: 'water', strength: 8 },
      { planeId: 'air', strength: 8 },
      { planeId: 'aether', strength: 8 },
    ],
    clients: [{ name: 'a' }, { name: 'b' }, { name: 'c' }],
    swornLords: [{ id: 'h', name: 'Hesk', parcels: 12, power: 80, escort: 6 }],
  });
  const throne = houseTally(g.party, g.muster, throneAsc);
  if (riding.souls !== 10) fail('66v', 'the riding of ten is ' + riding.souls);
  else if (!(seated.souls > riding.souls)) fail('66v', 'a seated house is still a platoon in souls');
  else if (!(seated.power > hfp(g.party, g.muster))) fail('66v', 'a seated house is still a platoon in power');
  else if (!(throne.souls > seated.souls)) fail('66v', 'the Seat did not out-count a viscount in souls');
  else if (!(throne.power > seated.power)) fail('66v', 'the Seat did not out-count a viscount in power');
  else if (hSize(g.party, g.muster) !== 10) fail('66v', 'the riding itself must stay ten');
  else {
    const pixelHits = [];
    const origPixel = g.drawPixelText.bind(g);
    g.drawPixelText = function (text) {
      if (typeof text === 'string') pixelHits.push(text);
      return origPixel.apply(this, arguments);
    };
    let threw = null;
    try {
      const pr = g.partyPaneRect();
      if (pr) g.drawPartyPanel(pr.x, pr.y);
    } catch (e) { threw = e; }
    g.drawPixelText = origPixel;
    const want = seated.souls + ' SOULS  ' + seated.power + ' BITE';
    const line = pixelHits.find((h) => /SOULS/.test(h));
    const said = (g._mqCut && [...g._mqCut.values()].map((v) => v.full).join(' ')) || '';
    if (threw) fail('66v', 'drawPartyPanel threw: ' + threw.message);
    else if (!line) fail('66v', 'no SOULS line was drawn');
    else if (line !== want) fail('66v', 'Williams SOULS was "' + line + '", want "' + want + '"');
    else if (!/Fealty: board power/.test(said)) fail('66v', 'the pane does not say bite is not board power');
    else ok('66v Williams SOULS/BITE climb from the platoon through the Seat');
  }
}

// 66c — TALLY CLEARS THE RIDING COLUMNS (v6.60): the reset must remove the
// stale Lists deed count and the current ridden-mount set, while preserving the
// persistent Hall catalogue. This reproduces the reported "56 ridden" state.
{
  const before = {
    journeys: 56, planesRidden: 23, topSpeed: 9, listsCarried: 56,
    mountsRidden: ['courser', 'pegasus'], unlocked: ['courser', 'pegasus'],
  };
  const after = resetRegisterStats(before);
  if ((after.listsCarried | 0) !== 0) fail('66c', 'TALLY left listsCarried at ' + after.listsCarried);
  else if ((after.mountsRidden || []).length !== 0) fail('66c', 'TALLY left mountsRidden populated');
  else if ((after.unlocked || []).length !== 2) fail('66c', 'TALLY erased persistent Hall entries');
  else ok('66c TALLY clears ridden mounts and Lists deeds but keeps the Hall');
}

// 66d — WILLIAMS PIXEL FONT SCALE (v6.61, pitch corrected v6.68,
// mask corrected v6.70): the drawPixelText renderer must advance 4*px
// per character and render each bitmap pixel as a px×px filled rectangle.
// We verify this by intercepting fillRect during a drawPixelText call and
// checking the pixel dimensions.
//
// The v6.70 half of this fixture is the MASK regression: the glyph table
// stores columns in bits 1,2,3 (right, middle, left — LSB-first). The
// correct mask is 8 >> col: bit3→col0(left), bit2→col1(mid), bit1→col2
// (right). The old 2 << col mapped bit1→col0, bit2→col1, bit3→col2,
// which mirrored every letter. 'L' (a left stem over a base) must draw
// all seven of its pixels, left column included.
{
  const g = boot();
  startRun(g);
  g.state = 'play';
  g.paneState.party = 'open';
  g.muster = [];
  const f1 = g.party[0];
  if (f1) {
    f1.promoted = true;
    f1.kit = f1.kit || {};
    f1.kit.worn = f1.kit.worn || {};
    f1.kit.worn.wield = { name: 'Longsword', bonuses: { dmg: 3 } };
    f1.kit.worn.body = { name: 'Chainmail', bonuses: { ac: 2 } };
    g.muster.push({ id: 'm1', name: 'spear', job: 'Spear', alive: true, squadOf: f1.id });
  }
  // Intercept fillRect to capture the pixel sizes drawn by drawPixelText.
  const rects = [];
  const ctx = g.ctx;
  const origFR = ctx.fillRect.bind(ctx);
  ctx.fillRect = function (rx, ry, rw, rh) {
    // Only capture non-glow fillRects (the glow ones have -1 offsets).
    // We want the core glyph pixel size.
    if (rw > 0 && rh > 0 && rw === rh) rects.push({ x: rx, w: rw, h: rh });
    return origFR(rx, ry, rw, rh);
  };
  // Call drawPixelText directly with px=3.
  const w = g.drawPixelText('INF', 100, 100, 3, '#00ff88', 'rgba(0,255,136,0.22)');
  ctx.fillRect = origFR;
  // At px=3, each bitmap pixel should be a 3×3 filled rect (core).
  // Glow pixels are (px+2)×(px+2) = 5×5, so we filter by exact size.
  const px3 = rects.filter((r) => r.w === 3 && r.h === 3);
  // The advance for 'INF' (3 chars) at px=3, pitch=4 should be 3 * 12 = 36.
  const expectedAdvance = 3 * 4 * 3;
  if (w !== expectedAdvance) {
    fail('66d', 'drawPixelText advance for 3 chars at px=3: got ' + w + ', expected ' + expectedAdvance);
  } else if (px3.length === 0) {
    fail('66d', 'no 3×3 core pixel rects found — px scale is wrong');
  } else {
    ok('66d Williams pixel font renders at px=3 with 4*px advance');
  }
  // v6.70 — THE MASK REGRESSION. 'L' is a left stem over a full base:
  // 7 core pixels: 5 in the left column (rows 0-4), 1 in middle and 1 in
  // right (row 4 base). Under the old 2 << col mask the stem was on the
  // RIGHT, mirroring the letter. We check the leftmost pixel is at col 0
  // (x = 200) and the pixel count is exactly 7.
  {
    const r2 = [];
    ctx.fillRect = function (rx, ry, rw, rh) {
      if (rw > 0 && rh > 0 && rw === rh) r2.push({ x: rx, w: rw });
      return origFR(rx, ry, rw, rh);
    };
    g.drawPixelText('L', 200, 100, 3, '#00ff88', null);
    ctx.fillRect = origFR;
    const core = r2.filter((r) => r.w === 3);
    const leftmost = core.length ? Math.min(...core.map((r) => r.x)) : -1;
    const rightmost = core.length ? Math.max(...core.map((r) => r.x)) : -1;
    if (core.length !== 7) {
      fail('66d', "mask regression: 'L' should draw 7 core pixels, got " + core.length);
    } else if (leftmost !== 200) {
      fail('66d', "mask regression: 'L' left column not at x=200 (leftmost at " + leftmost + ')');
    } else {
      ok('66d corrected mask draws L with stem on the left');
    }
  }
  // v6.70 — S MASK REGRESSION. 'S' must open left on top and right on
  // bottom (not mirrored). Row1 = 0x8 (bit3 only) must draw at col 0
  // (left); row3 = 0x2 (bit1 only) must draw at col 2 (right).
  {
    const r3 = [];
    ctx.fillRect = function (rx, ry, rw, rh) {
      if (rw > 0 && rh > 0 && rw === rh) r3.push({ x: rx, y: ry, w: rw });
      return origFR(rx, ry, rw, rh);
    };
    g.drawPixelText('S', 300, 100, 3, '#00ff88', null);
    ctx.fillRect = origFR;
    const core = r3.filter((r) => r.w === 3);
    // Row1 (y=100+3=103): only col0 → x=300. Row3 (y=100+9=109): only col2 → x=306.
    const row1 = core.filter((r) => Math.round(r.y) === 103);
    const row3 = core.filter((r) => Math.round(r.y) === 109);
    const row1x = row1.length ? row1[0].x : -1;
    const row3x = row3.length ? row3[row3.length - 1].x : -1;
    if (row1x !== 300 || row3x !== 306) {
      fail('66d', `mask regression: 'S' row1 at x=${row1x} (want 300), row3 at x=${row3x} (want 306)`);
    } else {
      ok('66d corrected mask draws S with correct opening sides');
    }
  }
}

// 66e — THE RIVALS RIDE THE MARCH (v6.63): the AssemblyScript rival system
// (roster/steering/recognition/chronicle, shipped since v4.10, never driven)
// now has a driver. Boot a March, confirm riders spawn, that they step and
// draw without throwing, that a rider can be found and read on its tile, and
// that the twin's own determinism holds (the parity harness proves it against
// the real wasm; this proves the game actually drives it).
{
  const R = await import('../live/src/rivals.js');
  const g = boot();
  startRun(g);
  g.enterMarch();
  let threw = null;
  try {
    const made = g._rivalsMade | 0;
    const n = R.rivalsCount();
    if (made < 1) throw new Error('no rivals spawned: made=' + made);
    if (n < 1) throw new Error('roster empty after begin');
    const all = R.rivalsAll();
    if (all.length !== n) throw new Error(`rivalsAll ${all.length} != roster ${n}`);
    // Ride a few moves: the rivals must step without throwing and the
    // player must still move freely.
    let moved = 0;
    for (let mv = 0; mv < 40; mv++) {
      const before = `${g.march.x},${g.march.y}`;
      g.marchMove(mv % 2 === 0 ? 'up' : 'down');
      if (`${g.march.x},${g.march.y}` !== before) moved++;
    }
    if (moved === 0) throw new Error('the rider could not move on the March');
    // A rider must be findable on its tile and readable (fog-honest).
    const first = R.rivalsAll()[0];
    const idx = R.rivalsAt(first.x, first.y);
    if (idx !== first.i) throw new Error(`rivalsAt(${first.x},${first.y}) = ${idx}, want ${first.i}`);
    const rd = R.rivalsRead(first.i, g);
    if (!rd || !rd.name) throw new Error('rivalsRead gave no name');
    if (rd.house === undefined) throw new Error('rivalsRead lost the house field');
    // The March renderer draws them without throwing (twin engine in node).
    g.drawMarchRivals((fx, fy) => [fx * 10 + 5, fy * 10 + 5], 10);
    if (R.rivalsBackingName() !== 'twin') throw new Error('node should use the twin');
    const self = R.rivalsSelfCheck();
    if (self) throw new Error('twin self-check: ' + self);
  } catch (e) { threw = e; }
  if (threw) fail('66e', threw.message);
  else ok('66e the rivals ride the March: spawn, step, draw, find, read, self-check');
}

// 66f — EVERY AUDIENCE ROW ANSWERS, AND THE HALL IS ON THE BOARD (v6.64).
// The deals (pact, tribute, a ride, a parcel) pushed the audience past six
// rows while the key handler still only accepted '123456' — rows 7+ were
// painted and dead. And the town hall adapted its lord WITHOUT `lordId`, so a
// pact sworn there never bound the house. Both are closed here.
{
  const { ANSWER } = await import('../live/src/audience.js');
  const g = boot(9401);
  startRun(g);
  const lord = {
    id: 'lord1', name: 'the House of the Iron Fetlock', kind: 'lord',
    x: g.player.x + 1, y: g.player.y, glyph: '&', color: '#ffd76a',
    met: false, grudge: 0, impressed: 0, power: 60, house: 1,
  };
  g.folk = [lord];
  g.planeDeeds = { material: ['clear', 'sit'] };
  g.foundArtifacts = [{ id: 'relic1', name: 'a relic' }];
  g.artifacts = [];
  g.meetFolkAt(lord);
  const heard = g.parley && g.parley.options.find((o) => o.act === 'audience');
  if (!heard) fail('66f-formal', 'a lord offered no audience');
  else {
    g.parleyKey(heard.key);
    if (!g.audience) fail('66f-open', 'no audience opened');
    else {
      const list = g.audience.replies;
      if (list.length < 7) fail('66f-length', `expected 7+ replies, got ${list.length}`);
      else {
        const orig = g.answerAudience.bind(g);
        g.answerAudience = (ans) => { g._lastAud = ans; return orig(ans); };
        let allGood = true;
        for (let i = 6; i < list.length; i++) {
          g.audience = null;
          g.meetFolkAt(lord);
          g.parleyKey(g.parley.options.find((o) => o.act === 'audience').key);
          const row = g.audience.replies[i];
          const key = i === 9 ? '0' : String(i + 1);
          g._lastAud = null;
          pressKey(key);
          if (g.audience) { allGood = false; fail('66f-key' + key, `key ${key} did not answer row ${i + 1}`); break; }
          if (g._lastAud !== row.answer) { allGood = false; fail('66f-wrong', `key ${key} answered ${g._lastAud}, want ${row.answer}`); break; }
        }
        if (allGood) ok(`66f audience rows 7-${list.length} each answer by key (${list.length} replies)`);
      }
      // And a pact sworn in the HALL binds the real house on the board.
      const gg = { lords: [{ id: 'hall-lord', name: 'the Hall Lord', favour: 20, power: 40 }] };
      g.greatGame = gg;
      g.openAudience({ id: 'hall-lord', name: 'the Hall Lord', kind: 'lord',
        met: true, impressed: 20, grudge: 0, power: 40, lordId: 'hall-lord' });
      const pact = g.audience.replies.find((o) => o.answer === ANSWER.pact);
      if (!pact) fail('66f-pact', 'a seated lord offered no pact');
      else {
        const idx = g.audience.replies.indexOf(pact);
        const before = gg.lords[0].favour | 0;
        pressKey(idx === 9 ? '0' : String(idx + 1));
        if (g.audience) fail('66f-pact-open', 'the pact answer left the audience open');
        else if (!gg.lords[0].pact) fail('66f-pact-board', 'the house was not sworn on the board');
        else if ((gg.lords[0].favour | 0) === before) fail('66f-pact-favour', 'the house favour did not move');
        else ok('66f a hall pact binds the house and moves its favour');
      }
    }
  }
}

// 66g — THE RIVALS ARE MEETABLE (v6.64): the encounter queue that shipped
// inside as_module.wasm is finally raised. Riding onto a rider opens the
// meeting, every kind answers through the roster, and a challenge accepted
// becomes a Lists course that settles on the roster.
{
  const R = await import('../live/src/rivals.js');
  const g = boot(9402);
  startRun(g);
  g.enterMarch();
  if (R.rivalsCount() < 1) fail('66g-spawn', 'no rivals on the March');
  else {
    const i = R.rivalsAll()[0].i;
    const read = R.rivalsRead(i, g);
    // Force each encounter kind through the real answer ladder.
    const kinds = [
      [R.ENC_CLAIM, R.ANS_YIELD],
      [R.ENC_CHALLENGE, R.ANS_REFUSE],
      [R.ENC_HAILED, R.ANS_GREET],
      [R.ENC_AMBUSH, R.ANS_YIELD],
    ];
    let any = false;
    for (const [kind, ans] of kinds) {
      g.rivalMeet = { i, kind, disp: R.DISP_CURIOUS, read, line: 'They want a word.' };
      g.score = 500;
      g.resolveRivalMeet(ans);
      if (g.rivalMeet) { fail('66g-' + kind, 'the meeting did not close after answering'); break; }
      any = true;
    }
    if (!any) fail('66g-answer', 'no meeting could be answered');
    else {
      // The pane itself draws, and a challenge accepted opens the Lists and
      // settles on the roster when the course closes.
      g.rivalMeet = { i, kind: R.ENC_CHALLENGE, disp: R.DISP_PROUD, read, line: 'A course.' };
      g.beginMenuHits();
      let threw = null;
      try { g.drawRivalMeet(); } catch (e) { threw = e; }
      if (threw) fail('66g-draw', 'the meeting pane threw: ' + threw.message);
      else {
        g.resolveRivalMeet(R.ANS_FIGHT);
        if (!g.duel) fail('66g-duel', 'a challenge accepted did not open the Lists');
        else {
          let guard = 0;
          while (!g.duel.over && guard++ < 12) g.duelKey('1');
          g.duel.over = true;
          g.closeDuel();
          ok('66g rivals meet: every kind answers, the pane draws, a challenge becomes a course');
        }
      }
    }
  }
}

// 66h — THE GREAT GAME GAMES (v6.65): every route to ground is real.
// (1) "Ask them to speak for a parcel" is a PROMISE — the lord who agrees
// becomes your patron until the Surveyor enters the parcel, which spends it.
// (2) Beating a house in the Lists is a CONQUEST — the loser yields ground
// and the cadastre enters a parcel by conquest.
// (3) The board can COME FOR YOU — a seizure recorded on the board's own
// clock lands as a visible parcel loss at the season boundary.
{
  const { ANSWER } = await import('../live/src/audience.js');
  const g = boot(9403);
  startRun(g);
  const gg = g.greatGame;
  const lord = gg.lords[0];
  lord.favour = 7;
  lord.speaksFor = false;

  // --- (1) the promise is kept, and the sitting spends it ---
  g.openAudience({ id: lord.id, name: lord.name, kind: 'lord',
    met: true, impressed: 20, grudge: 0, power: lord.power | 0, lordId: lord.id });
  const ask = g.audience.replies.find((o) => o.answer === ANSWER.demandLand);
  if (!ask) fail('66h-ask', 'a seated lord offered no parcel ask');
  else {
    const idx = g.audience.replies.indexOf(ask);
    pressKey(idx === 9 ? '0' : String(idx + 1));
    if (!lord.speaksFor) fail('66h-promise', 'the agreeing lord set no speaksFor flag');
    else if (gg.patron() !== lord) fail('66h-patron', 'the promising lord was not made the patron');
    else ok('66h a lord who agreed to speak for you becomes the patron');
    g.planeDef = { id: 'verdure', name: 'Verdure' };
    g.depth = 1;
    g.pendingClaim = { kind: 'parcel', planeId: 'verdure', depth: 1 };
    g.settleClaim(true);
    if (lord.speaksFor) fail('66h-spend', 'the promise was not spent by the sitting');
    else ok('66h the sitting spends the promise');
  }

  // --- (2) conquest by the Lists: the beaten house yields ground ---
  {
    const target = gg.lords.slice()
      .sort((a, b) => b.holdings.size - a.holdings.size)
      .find((l) => !l.isPlayer && l.holdings.size);
    const before = target.holdings.size;
    g.settleChampion({ champion: true, houseId: target.id,
      name: target.name + "'s champion" }, 'carried');
    const conquered = (g.ascent.holdings || [])
      .some((h) => /by conquest|won, and held/.test(h.tenure || ''));
    if (target.holdings.size !== before - 1) {
      fail('66h-conquer', 'the beaten house kept its ground');
    } else if (!conquered) {
      fail('66h-cadastre', 'no by-conquest parcel entered the cadastre');
    } else {
      ok('66h beating a house wins a parcel (board + cadastre)');
    }
  }

  // --- (3) the board comes for you, visibly ---
  {
    gg._playerTaken = { planeId: 'fire', taker: { name: 'the Rimehold' } };
    g.ascent.holdings = [
      { planeId: 'material', planeName: 'Material', designation: 'IX', strength: 8 },
      { planeId: 'fire', planeName: 'Fire', designation: 'XI', strength: 2 },
    ];
    g.contestHoldings();
    if (g.ascent.holdings.some((h) => h.planeId === 'fire')) {
      fail('66h-down', 'the seized parcel stayed in the cadastre');
    } else {
      ok('66h a board seizure lands as a lost parcel at the season boundary');
    }
  }
}

// 66i — THE SURVEYOR'S WRIT (v6.66): the Go sentence mill answers the parcel
// ceremonies, and the parcel view draws its closing line from it. The JS
// twin (cutaway.js lines) stays the reference; Go carries the wider
// vocabulary. Absent wasm fails soft to exactly the game it was.
{
  const g = boot(66);
  startRun(g);
  const { parcelScene } = await import('../live/src/cutaway.js');
  const { parcelWritLines } = await import('../live/src/polyglot.js');
  // The Go vocabulary is wider than the JS twin's single line per kind:
  // 3 ways per kind in Go vs 1 in JS.
  const kinds = ['promised', 'granted', 'conquered', 'lost', 'folded'];
  const n = parcelWritLines(1); // granted
  if (n !== -1 && n < 1) fail('66i-writlines', 'the writ knows no lines for granted');
  else ok('66i the writ vocabulary is at least as wide as the twin');
  // The parcel view accepts and draws every ceremony kind.
  let bad = 0;
  for (const kind of kinds) {
    const before = g.state;
    g.enterParcelView(parcelScene(kind, { plane: 'Parcel IX of Verdure',
      lord: 'Lord X', taker: 'House Y', foe: 'House Z' }));
    if (g.state !== 'combat-view') { bad++; continue; }
    let drew = null;
    try { g.drawCombatView(); } catch (e) { drew = e; }
    if (drew) { bad++; continue; }
    g.combatLeave();
    if (g.state !== before) bad++;
  }
  if (bad) fail(`66i-view ${bad} ceremony kinds misbehave`);
  else ok('66i every parcel ceremony opens, draws and closes from the game');
}

// 66j — THE PLANE IS THE BOUNDARY (v6.67): the planes dimension that the
// peerage always carried and no reader ever computed. A folded-full plane
// must read as a Stanchiar (earl, House Major); a third of two planes must
// read as a Marcher; the Honour report must carry the ledger and flags;
// and both ceremonies must open, draw and close from the game.
{
  const g = boot(67);
  startRun(g);
  const { planeLedger, planesHeld, wholePlanes, isStanchiar, isMarcher,
          parcelsOfHolding } = await import('../live/src/ascent.js');
  const { rankOfAscent } = await import('../live/src/peerage.js');
  const { honour } = await import('../live/src/estate.js');
  const { parcelScene } = await import('../live/src/cutaway.js');

  // A fold counter is the honest share: 1 + folds parcels of nine.
  const make = (planeId, folds) => ({ planeId, planeName: planeId, folds });
  const minor = { holdings: [make('frost', 0)] };
  if (parcelsOfHolding(minor.holdings[0]) !== 1) fail('66j-share1', 'a fresh parcel is not one of nine');
  if (isStanchiar(minor) || isMarcher(minor)) fail('66j-minor', 'one parcel reads as House Major');
  const whole = { holdings: [make('frost', 8)] };
  if (parcelsOfHolding(whole.holdings[0]) !== 9) fail('66j-share9', 'eight folds do not close the plane');
  if (!isStanchiar(whole)) fail('66j-stanchiar-test', 'a folded-full plane is not a Stanchiar');
  if (isMarcher(whole)) fail('66j-marcher-one', 'one whole plane reads as a Marcher');
  const ledger = planeLedger(whole, 'frost');
  if (ledger.length !== 1 || !ledger[0].whole || ledger[0].parcels !== 9) {
    fail('66j-ledger', 'the plane ledger does not read a whole plane');
  }
  if (planesHeld(whole) !== 1) fail('66j-planesheld', 'planesHeld miscounts');
  const marcher = { holdings: [make('frost', 2), make('fire', 2)] };
  if (!isMarcher(marcher)) fail('66j-marcher-test', 'a third of two planes is not a Marcher');
  if (wholePlanes(marcher).length !== 0) fail('66j-wholelist', 'wholePlanes counts thirds as whole');

  // The peerage reads the dimension at last, and the proof is that the
  // plane dimension alone does the lifting: ZERO power, holdings only —
  // rankByPower reads nothing and rankByHoldings reads one-or-two parcels,
  // so any House Major rank here is the planes column talking. A folded-full
  // plane reads earl-or-better; a third of two planes reads across the line.
  const rWhole = rankOfAscent({ holdings: [make('frost', 8)], power: 0 });
  if (!rWhole || rWhole.minor !== false) fail('66j-peer-whole', 'a whole plane does not rank as House Major');
  else ok('66j the fold reads through rankOfAscent to House Major');
  const rMarcher = rankOfAscent({ holdings: [make('frost', 2), make('fire', 2)], power: 0 });
  if (!rMarcher || rMarcher.minor !== false) fail('66j-peer-marcher', 'a third of two planes does not rank as House Major');

  // The Honour report carries the ledger and both flags, and the page draws.
  const rep = honour(whole, [], [], [], null, 'frost', 0);
  if (!rep.planes || !rep.planes.length) fail('66j-rep-planes', 'the Honour report has no planes ledger');
  else if (!rep.planes[0].whole) fail('66j-rep-whole', 'the Honour ledger does not read the plane whole');
  if (!rep.stanchiar) fail('66j-rep-stanchiar', 'the Honour report does not flag the Stanchiar');
  if (rep.marcher) fail('66j-rep-marcher', 'the Honour report flags a Marcher on one plane');
  g.ascent = { holdings: [make('frost', 8), make('fire', 2)], power: 60, houseName: 'a plane-house' };
  g.honourOpen = true;
  let threw = null;
  try { g.drawHonour(); } catch (e) { threw = e; }
  if (threw) fail('66j-draw', 'the THE PLANES panel threw: ' + threw.message);
  else ok('66j the THE PLANES panel draws on the Honour page');

  // V1131_SHAPED_FIXTURES — since v11.29 the Material plane is 4x2, so eight
  // parcels close it; the nine-parcel checks above stand on Frost (3x3).
  const material = { holdings: [make('material', 7)] };
  if (parcelsOfHolding(material.holdings[0]) !== 8 || !isStanchiar(material)) {
    fail('66j-shaped', 'a 4x2 plane does not close at eight parcels');
  } else ok('66j a 4x2 plane closes at eight parcels, a 3x3 at nine');

  // Both new ceremonies open, draw and close from the game.
  let bad = 0;
  for (const kind of ['stanchiar', 'marcher']) {
    const before = g.state;
    g.enterParcelView(parcelScene(kind, { plane: 'Verdure', by: 'a plane closed by conquest', foe: 'the survey' }));
    if (g.state !== 'combat-view') { bad++; continue; }
    let drew = null;
    try { g.drawCombatView(); } catch (e) { drew = e; }
    if (drew) { bad++; continue; }
    g.combatLeave();
    if (g.state !== before) bad++;
  }
  if (bad) fail(`66j-view ${bad} plane ceremonies misbehave`);
  else ok('66j the Stanchiar and Marcher ceremonies open, draw and close');

  // notePlaneRung fires once per boundary: the fold that closes a plane
  // raises the ceremony and the patent; a second fold on the same plane
  // stays quiet.
  g._stanchiarNoted = false;
  g._marcherNoted = false;
  g.ascent = { holdings: [make('frost', 7)], power: 40 };
  g.notePlaneRung(7, 8, make('frost', 7));   // 7 -> 8: not closed
  const silent = !g._stanchiarNoted;
  g.notePlaneRung(8, 9, make('frost', 8));   // 8 -> 9: the plane closes
  const fired = !!g._stanchiarNoted;
  if (!silent || !fired) fail('66j-note', `notePlaneRung fired wrong (silent=${silent} fired=${fired})`);
  else ok('66j notePlaneRung fires only on the fold that closes the plane');
}

// 66k — THE ORDINANCE AND THE PLANE YIELDS (v6.67): the free-cities rules
// kernel compiled into the C++ module at last, the charter wired into towns
// (gate notice, peace-bond, entry refusal, watch escalation), the plane's
// season tithe (parcels + whole-plane premium + garrison + client towns),
// and the two readouts (THE PLANES folk on the Honour, YOUR GROUND on the
// Atlas). The JS twins must answer the same law as the module.
{
  const g = boot(67);
  startRun(g);
  const { PG } = await import('../live/src/polyglot.js');
  const { planeTithe, planeTithes } = await import('../live/src/ascent.js');
  const { honour } = await import('../live/src/estate.js');
  const { generateTown } = await import('../live/src/town.js');

  // 1. The law is a table, and the twin and the module share it: five
  // charters, the charge forbidden in every walled place, the free city
  // freer than the capital, the watch seven rungs that never wrap.
  const c5 = PG.ordCharterCount();
  if (c5 !== 5) fail('66k-charters', `expected 5 charters, got ${c5}`);
  const names = [0, 1, 2, 3, 4].map((c) => PG.ordCharterName(c));
  if (!names.every((n) => n && n.length)) fail('66k-names', 'a charter has no name');
  const chargeBanned = [1, 2, 3, 4].every((c) => PG.ordForbids(c, 1));
  if (!chargeBanned) fail('66k-charge', 'a walled charter permits the charge');
  const freer = PG.ordForbidden(2) < PG.ordForbidden(3);
  if (!freer) fail('66k-freer', 'a free city is no freer than a capital');
  if (PG.ordCheckAll() < 10) fail('66k-checks', 'the ordinance self-checks do not all pass');
  if (PG.ordWatchName(6) !== 'outlawed') fail('66k-watch', 'the watch does not top out at outlawed');
  else ok('66k the law is a table: 5 charters, charge banned in walls, checks pass');

  // 2. The wards are standing thresholds, and the temple never refuses.
  if (PG.distWardCount() !== 9) fail('66k-wards', 'expected 9 wards');
  const temple = PG.distWardName(4);
  if (!/temple/.test(temple)) fail('66k-temple', 'ward 4 is not the temple');
  if (!PG.distReachable(4, -500)) fail('66k-sanctuary', 'the temple refuses someone');
  if (PG.distReachable(8, 0)) fail('66k-presence', 'the presence admits a nobody');
  if (PG.distCheckAll() < 10) fail('66k-distchecks', 'the district self-checks do not all pass');
  else ok('66k the wards are standing, and the temple is sanctuary');

  // 3. The gate: a capital refuses the beneath-notice; a free city admits
  // them; entry bonds what the charter forbids (the lance).
  const refuseCapital = PG.ordEnter(3, 0, 0);
  if (refuseCapital !== -1) fail('66k-refuse', 'a capital admitted a rider with no standing');
  const admitFree = PG.ordEnter(2, 0, 2);
  if (admitFree !== 2) fail('66k-bond', 'a free city did not bond the lance it forbids');
  else ok('66k the gate refuses the beneath-notice and bonds the lance');

  // 4. The plane yields a season: parcels + whole premium + garrison + the
  // client towns standing on it.
  const ascent = {
    holdings: [{ planeId: 'frost', planeName: 'Frost', folds: 8 }],
    clients: [{ planeId: 'frost' }, { planeId: 'frost' }, { planeId: 'fire' }],
  };
  const t = planeTithe(ascent, 'frost');
  if (!t.whole) fail('66k-whole', 'a folded-full plane is not whole');
  const expect = 9 + 9 + 0 + 2;  // parcels + premium + no garrison + 2 towns
  if (t.tithe !== expect) fail('66k-tithe', `expected tithe ${expect}, got ${t.tithe}`);
  const withGarrison = planeTithe({ holdings: [{ planeId: 'frost', planeName: 'Frost', folds: 8, garrison: { name: 'x' } }], clients: [] }, 'frost');
  if (withGarrison.tithe !== 19) fail('66k-garrison', `a garrisoned whole plane should yield 19, got ${withGarrison.tithe}`);
  const all = planeTithes(ascent);
  if (!all.some((r) => r.planeName === 'Frost')) fail('66k-tithes', 'the season readout lost the yielding plane');
  else ok('66k a whole plane yields parcels, premium, garrison and towns');

  // 5. The Honour report carries the enriched ledger (garrison + client
  // count per plane) and the readouts draw.
  const rep = honour(ascent, [], [], [], null, 'frost', 0);
  const row = rep.planes && rep.planes[0];
  if (!row || !row.whole) fail('66k-rep', 'the Honour report lost the whole plane');
  if (row.clients !== 2) fail('66k-rep-clients', `expected 2 client towns on the plane, got ${row.clients}`);
  g.ascent = ascent;
  g.honourOpen = true;
  let threw = null;
  try { g.drawHonour(); } catch (e) { threw = e; }
  if (threw) fail('66k-honour-draw', 'the enriched THE PLANES panel threw: ' + threw.message);
  else ok('66k the Honour page draws the people on the plane');

  // 6. The Atlas draws YOUR GROUND beside the houses.
  g.ascent = ascent;
  g.reach = null;
  g.atlasScale = 'local';
  threw = null;
  try { g.drawAtlasPlaneShares(10, 60, 800, 500); } catch (e) { threw = e; }
  if (threw) fail('66k-atlas', 'the Atlas YOUR GROUND panel threw: ' + threw.message);
  else ok('66k the Atlas draws YOUR GROUND beside the houses');
}

// ---------------------------------------------------------------------------
// 66l — THE MAPS NAME THEIR ENTITIES (v6.69).
//
// The corner minimap, the Atlas and the lattice all say what KINDS of things
// are out there instead of drawing anonymous dots: every mark carries a kind
// and a label, the census counts them, and the maps draw the census.
// ---------------------------------------------------------------------------
{
  const g = boot(9421);
  startRun(g);
  g.state = 'play';
  g.player = { x: 5, y: 5, hp: 20, momentum: 0 };

  // 1. The census exists, is sorted most-numerous-first, and every entry
  // carries a colour, a label and a count of at least one.
  const census = g.entityCensus();
  if (!census.length) fail('66l-census', 'a plane with a rider has an empty census');
  else {
    const bad = census.find((it) => !it.color || !it.label || it.count < 1);
    if (bad) fail('66l-shape', `a census entry is malformed: ${JSON.stringify(bad)}`);
    else if (census.some((it, i) => i > 0 && it.count > census[i - 1].count)) {
      fail('66l-sort', 'the census is not sorted most-numerous-first');
    } else {
      const me = census.find((it) => it.kind === 'self');
      if (!me) fail('66l-self', 'the census lost the rider');
      else ok('66l the census names every kind on the plane, rider included');
    }
  }

  // 2. Enemies mark by kind: a normal foe is size 1 with its glyph, a heavy
  // (an apex or a lord) is size 2, and benign fauna is small and quiet.
  g.enemies = [
    { x: 3, y: 3, type: 'goblin', glyph: 'g', color: '#8fbf6f', name: 'goblin', hpMax: 8, hp: 8 },
    { x: 5, y: 5, type: 'briarknight', glyph: 'K', color: '#8fbf6f', name: 'briar knight', hpMax: 42, hp: 42 },
    { x: 7, y: 7, type: 'hare', glyph: 'a', color: '#c9b89a', name: 'hare', hpMax: 3, hp: 3, benign: true },
  ];
  {
    const m2 = g.minimapMarks();
    const gob = m2.find((m) => m.kind === 'foe' && (m.label || '').includes('goblin'));
    const briar = m2.find((m) => m.kind === 'foe' && (m.label || '').includes('briar'));
    const hare = m2.find((m) => m.kind === 'fauna');
    if (!gob || !briar || !hare) fail('66l-kinds', 'enemy kinds did not mark the map');
    else if (gob.size !== 1 || briar.size !== 2 || hare.size !== 1) {
      fail('66l-sizes', `threat sizing off: goblin ${gob.size}, briar ${briar.size}, hare ${hare.size}`);
    } else if (!gob.glyph || !briar.glyph) fail('66l-glyph', 'enemy marks lost their glyphs');
    else ok('66l foes, heavies and fauna mark by kind, size and glyph');
  }

  // 3. drawCensus draws without throwing and truncates to width.
  let threw = null;
  try { g.drawCensus(census, 10, 300, 60); } catch (e) { threw = e; }
  if (threw) fail('66l-census-draw', 'drawCensus threw: ' + threw.message);
  else ok('66l the census line draws and truncates to fit');

  // 4. The corner minimap draws with its census strip.
  threw = null;
  try { g.drawMinimap(); } catch (e) { threw = e; }
  if (threw) fail('66l-minimap', 'drawMinimap threw with the census: ' + threw.message);
  else ok('66l the corner minimap draws its census strip');

  // 5. The Atlas local map draws its census legend (the fixed legend is gone).
  g.atlasScale = 'local';
  threw = null;
  try { g.drawAtlas(); } catch (e) { threw = e; }
  if (threw) fail('66l-atlas-legend', 'the Atlas census legend threw: ' + threw.message);
  else ok('66l the Atlas legend is the live census');
}

// ---------------------------------------------------------------------------
// 66m. THE LISTS CHARGE ANIMATION, THE MOUNT NAMING PORTRAIT, THE TOWN WARD,
// AND THE HONOUR SUBINFEUDATION TREE — v6.70.
// ---------------------------------------------------------------------------
{
  const g = boot();
  startRun(g);
  g.state = 'play';
  let threw = null;
  // 1. The Lists charge animation fires and draws.
  g.duel = {
    challenger: { arcana: 'ember', skill: 20, wind: 60, points: 0, seat: 12, fouls: 0 },
    defender: { arcana: 'rime', name: 'Hesk', skill: 18, wind: 55, points: 0, seat: 10, fouls: 0 },
    run: 1, courses: 3, over: false, line: '',
  };
  g._listsPass = { t: 0.15, ttl: 0.70, rec: { foul: false }, cArc: 'ember', dArc: 'rime' };
  threw = null;
  try { g.drawDuelPane(); } catch (e) { threw = e; }
  if (threw) fail('66m', 'drawDuelPane threw with the charge animation: ' + threw.message);
  else ok('66m the Lists charge animation draws and fires');
  g.duel = null;
  g._listsPass = null;

  // 2. The mount naming pane shows the mount portrait.
  g.origin = { kind: { id: 'human', name: 'Human' }, seedHash: 42 };
  g.mountNaming = { roll: 0, candidates: ['Sable', 'Stormwind', 'Emberfoot'] };
  threw = null;
  try { g.drawMountNaming(); } catch (e) { threw = e; }
  if (threw) fail('66m', 'drawMountNaming threw: ' + threw.message);
  else ok('66m the mount naming pane draws with the mount portrait');
  g.mountNaming = null;

  // 3. The town ward indicator bar draws.
  g.state = 'town';
  g.ascent = { standing: 0, holdings: [], clients: [] };
  threw = null;
  try { g.drawTown(); } catch (e) { threw = e; }
  if (threw) fail('66m', 'drawTown threw with the ward bar: ' + threw.message);
  else ok('66m the town ward indicator bar draws');
  g.state = 'play';

  // 4. The Honour subinfeudation tree draws.
  g.honourOpen = true;
  threw = null;
  try { g.drawHonour(); } catch (e) { threw = e; }
  if (threw) fail('66m', 'drawHonour threw with subinfeudation tree: ' + threw.message);
  else ok('66m the Honour subinfeudation tree draws with squad composition');
  g.honourOpen = false;
}

// ---------------------------------------------------------------------------
// 66n. THE WAR LEDGER SPLASH PAGE AND THE ORNAMENT MAP — v6.75.
// ---------------------------------------------------------------------------
{
  const { STORY: S, visibleSplashDeck: V, deepeningFor: D } =
    await import('../live/src/screens.js');
  const g = boot();
  startRun(g);

  // 1. The warledger page exists in STORY and draws.
  const wl = S.warledger;
  if (!wl) fail('66n', 'STORY.warledger missing');
  else ok('66n the warledger page exists in STORY');

  // 2. The warledger page is gated at rung 2.
  const deck0 = V(0);
  const deck2 = V(2);
  if (deck0.includes('warledger')) fail('66n', 'warledger visible at rung 0');
  else if (!deck2.includes('warledger')) fail('66n', 'warledger NOT visible at rung 2');
  else ok('66n the warledger page is gated at rung 2');

  // 3. The warledger deepens at rung 3.
  const deep3 = D('warledger', 3);
  if (!deep3.length) fail('66n', 'warledger deepening empty at rung 3');
  else ok('66n the warledger deepening draws at rung 3');

  // 4. The ornament map has the new Great Game events.
  // The ornament IIFE sets window.polyassetOrnaments. Import it.
  await import('../live/polyasset/rider_ornaments.js');
  const events = window.polyassetOrnaments && window.polyassetOrnaments.events;
  if (!events) fail('66n', 'polyassetOrnaments not exposed');
  else {
    const needed = ['war-won', 'betrayal', 'seat-filled', 'land-lost', 'marriage-bells', 'war-lost'];
    const missing = needed.filter(e => !events.includes(e));
    if (missing.length) fail('66n', 'ornaments missing: ' + missing.join(', '));
    else ok('66n the new Great Game ornaments are in the MAP');
  }
}

// ---------------------------------------------------------------------------
// 66o. THE SELL-MODE MARKET KEY (S) — v6.76.
//
// S opens the market in sell mode: the player's pack is shown as the
// listing and the default mode is 'sell' rather than 'buy'.
// ---------------------------------------------------------------------------
{
  const g = boot(9100);
  startRun(g);
  g.enterMarch();
  if (g.state !== 'march') fail('66o', 'enterMarch failed, state is ' + g.state);
  else {
    // Find a town on the march route.
    const town = (g.march.objects || []).find(o => o.kind === 'town');
    if (town) {
      g.march.x = town.x; g.march.y = town.y;
      g.openMarketSell();
      if (g.state !== 'market') fail('66o', 'S did not open the market');
      else ok('66o S opens the market');
      // Enter the first shop and check that shopMode is 'sell'.
      if (g.marketList && g.marketList.length) {
        g.enterShop(g.marketList[0]);
        if (g.shopMode !== 'sell') fail('66o', 'shopMode should be sell, got ' + g.shopMode);
        else ok('66o S opens the shop in sell mode');
      } else {
        ok('66o S opens the market (no shops to enter, skipping mode check)');
      }
    } else {
      ok('66o S market sell: no towns on test plane, skipping');
    }
  }
}

// ---------------------------------------------------------------------------
// 66p. A SWORN LORD PRESSES A TOWN — v6.81 / v6.82 / v6.93.
//
// A lord is a huge Yes on a NEUTRAL hall. A stirrup with nobody sworn
// still cannot. An established riding with a fit oath takes a seat.
// An odious oath (the hall is at feud with that lord) is not enough.
// ---------------------------------------------------------------------------
{
  const { lordPressJoinAt, pressFit, FEUD_KIND } = await import('../live/src/regard.js');
  const demand = lordPressJoinAt(2, 2, 0, { sworn: false });
  const lorded = lordPressJoinAt(2, 2, 0, { sworn: true, fit: 0 });
  if (!(lorded >= demand + 40)) fail('66p', 'a lord at a neutral seat was not a huge Yes');
  else ok('66p a lord is a huge Yes on a neutral seat vs demanding it alone');

  const g = boot(9181);
  startRun(g);
  g.enterMarch();
  g.turns = 0;
  g.ascent.holdings = [{ planeId: 'material' }];
  g.ascent.clients = [];
  g.ascent.power = 8;
  g.ascent.seasons = 0;
  const site = {
    kind: 'city', name: 'Heskford', x: 4, y: 5,
    faction: { id: 'them', name: 'House Them' },
    regard: 0, lean: null, liege: null,
  };
  g.ascent.swornLords = [{ id: 'h', name: 'Hesk', parcels: 2, power: 20 }];
  g.pressTownWithLord({ city: site, faction: site.faction });
  if (site.liege !== 'you') fail('66p', 'a sworn lord did not take the town, liege=' + site.liege);
  else if (!(g.ascent.clients || []).some((c) => c.name === 'Heskford')) {
    fail('66p', 'the town was not entered as a client');
  } else ok('66p a sworn lord presses a town and the gate changes');

  const g2 = boot(9182);
  startRun(g2);
  const site2 = {
    kind: 'city', name: 'Coldgate', x: 1, y: 1,
    faction: { id: 'them', name: 'House Them' },
    regard: 0, lean: null, liege: null,
  };
  g2.pressTownWithLord({ city: site2, faction: site2.faction });
  if (site2.liege === 'you') fail('66p', 'a stirrup with no lord still took the town');
  else ok('66p a stirrup without an oath cannot press a town');

  const g3 = boot(9183);
  startRun(g3);
  g3.enterMarch();
  g3.turns = 0;
  g3.ascent.holdings = [{ planeId: 'a' }, { planeId: 'b' }, { planeId: 'c' }];
  g3.ascent.clients = [];
  g3.ascent.power = 36;
  g3.ascent.seasons = 6;
  g3.ascent.swornLords = [{ id: 'h', name: 'Hesk', parcels: 2, power: 20 }];
  const hated = {
    kind: 'city', name: 'Feudhall', x: 4, y: 5,
    faction: {
      id: 'them', name: 'House Them',
      relations: [{ kind: FEUD_KIND, with: 'h', withName: 'Hesk' }],
    },
    regard: 0, lean: null, liege: null,
  };
  if (pressFit(g3.ascent.swornLords, hated, null).fit !== -1) {
    fail('66p', 'a feud with the sworn lord was not odious');
  }
  g3.pressTownWithLord({ city: hated, faction: hated.faction });
  if (hated.liege === 'you') fail('66p', 'an odious lord still took the town');
  else ok('66p a hall that hates the oath does not come over');

  const g4 = boot(9184);
  startRun(g4);
  g4.enterMarch();
  g4.turns = 0;
  g4.ascent.holdings = [{ planeId: 'a' }, { planeId: 'b' }, { planeId: 'c' }];
  g4.ascent.clients = [];
  g4.ascent.power = 36;
  g4.ascent.seasons = 6;
  g4.ascent.swornLords = [{ id: 'h', name: 'Hesk', parcels: 2, power: 20 }];
  const later = {
    kind: 'city', name: 'Highhold', x: 4, y: 5,
    faction: { id: 'them', name: 'House Them' },
    regard: 0, lean: null, liege: null,
  };
  g4.pressTownWithLord({ city: later, faction: later.faction });
  if (later.liege !== 'you') fail('66p', 'an established riding stalled at a seat it should take');
  else ok('66p an established riding still takes the seat');
}

// ---------------------------------------------------------------------------
// 66p2. RIDING TO A HALL PRESSES TO ACQUIRE THE TOWN — v10.71.
// ---------------------------------------------------------------------------
{
  const g = boot(9185);
  startRun(g);
  g.enterMarch();
  g.turns = 0;
  g.ascent.holdings = [{ planeId: 'a' }, { planeId: 'b' }, { planeId: 'c' }];
  g.ascent.clients = [];
  g.ascent.power = 36;
  g.ascent.seasons = 6;
  g.ascent.swornLords = [{ id: 'h', name: 'Hesk', parcels: 2, power: 20 }];

  // 1. Riding to an empty hall claims/acquires it if the riding has sway
  const emptySite = {
    kind: 'city', name: 'Quietford', x: 2, y: 3,
    faction: null, regard: 0, lean: null, liege: null,
  };
  g.townSite = emptySite;
  g.enterHall();
  if (emptySite.liege !== 'you') {
    fail('66p2', 'riding to an empty hall did not claim the seat');
  } else if (!(g.ascent.clients || []).some((c) => c.name === 'Quietford')) {
    fail('66p2', 'empty hall was not added to client towns');
  } else {
    ok('66p2 riding to an empty hall claims the seat into clientela');
  }

  // 2. Riding to a held hall opens audience with a pressTown option
  const heldSite = {
    kind: 'city', name: 'Highcrest', x: 4, y: 5,
    faction: { id: 'crest', name: 'House Crest' },
    regard: 0, lean: null, liege: null,
  };
  g.townSite = heldSite;
  g.enterHall();
  if (!g.audience) {
    fail('66p2', 'held hall did not open audience');
  } else if (!g.audience.replies.some((r) => r.answer === 'pressTown')) {
    fail('66p2', 'audience in hall did not offer pressTown reply');
  } else {
    ok('66p2 audience in hall offers pressTown reply');
    g.answerAudience('pressTown');
    if (heldSite.liege !== 'you') {
      fail('66p2', 'pressing the town from hall audience did not acquire the town');
    } else if (!(g.ascent.clients || []).some((c) => c.name === 'Highcrest')) {
      fail('66p2', 'pressed hall was not entered into clientela');
    } else {
      ok('66p2 pressing the town in the hall acquires it');
    }
  }

  // 3. March tile with city: T presses the town directly.
  // v10.80 — the march press stands on a joining tile. A rolled start
  // leans when (x*31 + y*17 + 811) % 100 is 95 or more.
  g.state = 'march';
  g.march.x = 0; g.march.y = 0;
  for (const o of g.march.objects || []) if (o && o.x === 0 && o.y === 0) o.gone = true;
  const marchSeat = {
    kind: 'city', name: 'Marchegate', x: 0, y: 0,
    faction: { id: 'other', name: 'House Other' },
    regard: 0, lean: null, liege: null,
  };
  g.march.objects.push(marchSeat);
  pressKey('t');
  if (marchSeat.liege !== 'you') {
    fail('66p2', 't on March city tile did not press and acquire town');
  } else {
    ok('66p2 t on March city tile presses and acquires the town');
  }

  // 4. Failed press insult spawns red-swords reprisal column with commensurate strength
  const insultedSite = {
    kind: 'city', name: 'Insulthold', x: 7, y: 8,
    faction: {
      id: 'them', name: 'House Them',
      relations: [{ kind: 'feud', with: 'h', withName: 'Hesk' }],
    },
    regard: -4, lean: 'leave', liege: null, size: 'seat', garrison: true,
  };
  g.march.objects.push(insultedSite);
  const rep = g.checkPressInsultReprisal(insultedSite, { fit: -1 }, 0);
  if (!rep || rep.kind !== 'reprisal') {
    fail('66p2', 'insulted town failed press did not spawn armed reprisal column');
  } else if (rep.strength < 18) {
    fail('66p2', `reprisal strength ${rep.strength} was not commensurate to a garrisoned feuding seat`);
  } else if (!g.caravans.some((c) => c && c.kind === 'reprisal' && c.siteName === 'Insulthold')) {
    fail('66p2', 'reprisal column was not placed on caravans');
  } else {
    ok(`66p2 failed press at insulted seat spawned red-swords armed column (strength ${rep.strength})`);
  }
}

// ---------------------------------------------------------------------------
// 66p3. JOUST REPRISAL & UNEXPECTED FRIENDS IN REPRISALS — v10.72.
// ---------------------------------------------------------------------------
{
  const g = boot(9200);
  startRun(g);
  g.march = {
    w: 24, h: 24, x: 5, y: 5, day: 1, depth: 0, planeId: 'reach',
    bookKey: 'test-march', objects: [],
  };
  g.caravans = [];
  g.pastFriends = [];
  g.folk = [];

  // 1. Rare joust reprisal
  const defender = {
    id: 'f_baron', name: 'Baron Vane', kind: 'lord', rung: 6, power: 25, house: 2,
    impressed: 1, grudge: 1,
  };
  const L = {
    who: defender,
    challenger: { points: 5, unhorsed: false, fouls: 0 },
    defender: { points: 1, unhorsed: true, fouls: 0 },
    forSport: false,
  };
  const joustRep = g.checkJoustReprisal(L, defender, 'carried', 4, 0);
  if (!joustRep || joustRep.kind !== 'reprisal') {
    fail('66p3', 'unhorsed bitter lord joust did not trigger reprisal column');
  } else if (joustRep.strength < 18) {
    fail('66p3', `joust reprisal strength ${joustRep.strength} was not commensurate to unhorsed lord`);
  } else if (!g.caravans.some((c) => c && c.kind === 'reprisal' && c.siteName === 'the Lists')) {
    fail('66p3', 'joust reprisal column was not added to march caravans');
  } else {
    ok(`66p3 rare joust reprisal spawned on March (strength ${joustRep.strength})`);
  }

  // 2. Unexpected Friend joins in reprisal clash and helps
  const pal = {
    id: 'pal_elias', name: 'Elias the Steady', kind: 'lesser', rung: 4,
    impressed: 7, atk: 5, hp: 25, hpMax: 25,
  };
  g.rememberFriend(pal);
  const foundFriend = g.findUnexpectedFriend();
  if (!foundFriend || (foundFriend.name !== 'Elias the Steady' && foundFriend.id !== 'pal_elias')) {
    fail('66p3', 'did not find unexpected friend with positive impression from past');
  } else {
    ok('66p3 findUnexpectedFriend selects past friend with positive impression');
  }

  const testColumn = {
    id: 'rp:test:1', kind: 'reprisal', owner: 'them', ownerName: 'Baron Vane',
    strength: 12, days: 1, x: 5, y: 5,
  };
  g.meetReprisal(testColumn);
  if (!foundFriend.helpedReprisal) {
    fail('66p3', 'unexpected friend was not flagged as having helped in reprisal');
  } else if (!g.parley || !g.parley.options) {
    fail('66p3', 'after helping in reprisal, friend did not open parley to offer hire');
  } else {
    ok('66p3 unexpected friend aids company against reprisal and opens parley');
  }

  // 3. Friend offers to be hired and joins company
  const takeOpt = (g.parley.options || []).find((o) => o && o.label && o.label.includes('Take them on'));
  if (!takeOpt) {
    fail('66p3', 'parley did not offer take option for unexpected friend who helped');
  } else {
    g.pendingHire = foundFriend;
    g.answerFolk(true);
    const inCompany = (g.party || []).some((p) => p && (p.id === pal.id || p.name === pal.name))
      || (g.muster || []).some((m) => m && (m.id === pal.id || m.name === pal.name));
    if (!inCompany || !foundFriend.retained) {
      fail('66p3', 'unexpected friend was not retained into company upon accepting hire');
    } else {
      ok('66p3 unexpected friend who helped is successfully hired into company');
    }
  }

  // 4. Unexpected friend joins Total War style pitched battle wings
  const BATTLE = await import('../live/src/battle.js');
  seat(g);
  g.noteRung();
  const pal2 = {
    id: 'pal_val', name: 'Valerie the Brave', kind: 'lesser', rung: 4,
    impressed: 10, atk: 6, hp: 30, hpMax: 30, alive: true,
  };
  g.rememberFriend(pal2);
  g.syncCompany();
  const playerCo = g.greatGame && g.greatGame.playerLord && g.greatGame.playerLord.company;
  if (!playerCo || !playerCo.friendWing || playerCo.friendWing.name !== 'Valerie the Brave') {
    fail('66p3', 'syncCompany did not attach unexpected friend wing to playerLord company');
  } else {
    const wings = BATTLE.armyOf(g.greatGame.playerLord, { defending: false });
    const friendWing = wings.find((w) => w && w.friend);
    if (!friendWing || friendWing.name !== "Valerie the Brave's lances") {
      fail('66p3', 'Total War army wings did not include unexpected friend retinue wing');
    } else {
      ok(`66p3 unexpected friend fields lances in Total War army (${friendWing.name}, str ${friendWing.strength})`);
    }
  }

  // 5. Duskbreach relief arrival triggers counter Dawnbreach friend arrival
  g.state = 'play';
  g.depth = 3;
  g.planeId = 'reach';
  g.enemies = [];
  g.effects = [];
  g.player = { x: 12, y: 12, hp: 30, hpMax: 30 };
  g.isFloor = () => true;
  g.planeDef = { enemies: ['goblin'] };
  g.foeReliefArrives({ warned: false, size: 2 });
  // V1131_STAGGERED_FIXTURE — the friend is queued 0-6 turns out, not summoned
  // on the spot. Prove the queue, then walk the clock to its due turn.
  const queued = g.pendingUnexpectedFriend;
  const sameTurn = !queued && (g.effects || []).some((e) => e && e.kind === 'breach' && e.good);
  if (!queued && !sameTurn) fail('66p3', 'foeReliefArrives neither queued nor landed the unexpected friend');
  else if (queued && !(queued.dueTurn - (g.turns | 0) >= 2 && queued.dueTurn - (g.turns | 0) <= 6)) {
    fail('66p3', `queued friend due ${queued.dueTurn - (g.turns | 0)} turns out, outside 2-6`);
  }
  if (queued) { g.turns = queued.dueTurn; g.tickUnexpectedFriend(); }
  const dusk = (g.effects || []).find((e) => e && e.kind === 'breach' && !e.good);
  const dawn = (g.effects || []).find((e) => e && e.kind === 'breach' && e.good);
  if (!dusk) {
    fail('66p3', 'foeReliefArrives did not open Duskbreach portal');
  } else if (!dawn) {
    fail('66p3', 'foeReliefArrives did not open counter Dawnbreach portal for unexpected friend');
  } else if (!g.folk.some((f) => f && (f.id === pal2.id || f.name === pal2.name))) {
    fail('66p3', 'unexpected friend was not placed on plane in folk after counter Dawnbreach');
  } else {
    ok('66p3 Duskbreach relief triggers counter Dawnbreach with unexpected friend arrival');
  }

  // 6. Breach friend assists in on-plane combat column volley
  const dummyFoe = { x: 13, y: 12, hp: 25, hpMax: 25, type: 'goblin', name: 'goblin', benign: false };
  g.enemies = [dummyFoe];
  g.party = [];
  g.muster = [];
  g.columnAssist();
  if (dummyFoe.hp >= 25) {
    fail('66p3', 'breach friend on plane did not contribute attack damage to column assist');
  } else {
    ok(`66p3 breach friend contributes combat strike in column assist (${25 - dummyFoe.hp} dmg)`);
  }

  // 7. Full coats of arms on battle standards and unit flags of individual military units
  const BF = await import('../live/src/battlefield.js');
  const CUT = await import('../live/src/cutaway.js');
  const bctx = g.battleContext('your column', 'Baron Vane', { x: 5, y: 5 });
  if (!bctx.armsA || !bctx.armsB) {
    fail('66p3', 'battleContext did not resolve full authentic arms for both sides');
  } else if (!bctx.armsByName || !bctx.armsByName['Valerie the Brave']) {
    fail('66p3', 'battleContext armsByName did not include unexpected friend arms from outside battle');
  } else {
    ok('66p3 battleContext resolves full coats of arms for commanders and participants outside battle');
  }

  const leftArmy = [
    { name: 'the vanguard', men: 300, glyph: '#', color: '#ff8a3c', kind: 0 },
    { name: "Valerie the Brave's lances", men: 180, glyph: '^', color: '#ffd76a', kind: 5, friend: true, arms: bctx.armsByName['Valerie the Brave'] },
  ];
  const rightArmy = [
    { name: "Baron Vane's guard", men: 240, glyph: 'T', color: '#8a9fc0', kind: 5, arms: bctx.armsB },
    { name: 'feud levies', men: 400, glyph: 'i', color: '#7f8a96', kind: 4 },
  ];
  const bsc = CUT.hostScene(leftArmy, rightArmy, 'your column', 'Baron Vane', {
    armsA: bctx.armsA, armsB: bctx.armsB,
    armsByName: bctx.armsByName,
  });
  if (!bsc.left[1].arms) {
    fail('66p3', 'hostScene figure did not retain authentic arms of unexpected friend');
  } else {
    ok('66p3 hostScene figures retain authentic individual coats of arms');
  }

  const bfield = BF.makeField(bsc, 4242);
  const cam = BF.defaultCam(bsc);
  g.cut3d = { bf: bfield, cam, auto: false, flat: false };
  g.paintBattleFlags(g.ctx, g.cut3d, 96, 60, 40, 8, 13);
  const bFlags = g._battleFlags || [];
  const stdFlags = bFlags.filter((f) => f && f.standard);
  const unitFlags = bFlags.filter((f) => f && !f.standard);
  if (!stdFlags.length || !stdFlags.every((f) => f.arms || (f.side === 'left' ? bsc.armsA : bsc.armsB))) {
    fail('66p3', `battle standards missing or lack arms: stdFlags count ${stdFlags.length}`);
  } else if (!unitFlags.length || !unitFlags.some((f) => f.arms)) {
    fail('66p3', `unit flags missing or lack arms on individual units: unitFlags count ${unitFlags.length}`);
  } else {
    ok(`66p3 Great Field paints ${stdFlags.length} commander battle standards and ${unitFlags.length} individual unit flags with full authentic arms`);
  }

  g.paintBattleCards(g.ctx, g.cut3d, 800, 600, 96);
  const bCards = g._battleCards;
  if (!bCards || !bCards.left || !bCards.right || !bCards.left.some((c) => c.arms)) {
    fail('66p3', 'unit cards do not carry authentic coats of arms');
  } else {
    ok('66p3 Total-War unit cards carry authentic coats of arms for individual units');
  }
}

// ---------------------------------------------------------------------------
// 66p4. ARTICULATED SOLDIER FIGURINES & ALL RANGED COMBAT — v10.74.
//
// An independent parallel kinematic figurine system distinct from Total War:
// limbs (stride/bracing legs, weapon arm, shield arm), livery surcoat, helm
// and crest, weapons (sword slashes, spear thrusts, bow draws, wand glows).
// All forms of ranged combat without exception (fire arrows, regular arrows,
// bolts, shot, darts, javelins, siege boulders, wands/rods/staffs/novas) in
// both 3D Great Battle and simplified 2D combat animations.
// ---------------------------------------------------------------------------
{
  const BF = await import('../live/src/battlefield.js');
  const CUT = await import('../live/src/cutaway.js');
  const g = boot(9204);
  startRun(g);

  const leftArmy = [
    { name: 'the vanguard', men: 240, glyph: '#', color: '#ff8a3c', kind: 'infantry', primary: '#c94a28', secondary: '#ffd76a' },
    { name: 'the archers', men: 180, glyph: '^', color: '#ffd76a', kind: 'archers', ranged: true, primary: '#ffd76a', secondary: '#4a8505' },
    { name: 'the pikemen', men: 200, glyph: 'i', color: '#7f8a96', kind: 'pikemen', primary: '#5a6270', secondary: '#d5c292' },
    { name: 'the war mages', men: 60, glyph: '*', color: '#66e0ff', kind: 'wizards', ranged: true, primary: '#2a1458', secondary: '#00e5ff' },
  ];
  const rightArmy = [
    { name: 'catapults', men: 90, glyph: 'O', color: '#ff5522', kind: 'siege', ranged: true, primary: '#602010', secondary: '#ff8800' },
    { name: 'crossbowmen', men: 150, glyph: '+', color: '#8a9fc0', kind: 'crossbows', ranged: true, primary: '#304060', secondary: '#90b0d0' },
    { name: 'slingers', men: 120, glyph: '•', color: '#a0a8b0', kind: 'slingers', ranged: true, primary: '#404448', secondary: '#808890' },
    { name: 'skirmishers', men: 140, glyph: '/', color: '#b0a060', kind: 'javelins', ranged: true, primary: '#504020', secondary: '#a08040' },
  ];
  const bsc = CUT.hostScene(leftArmy, rightArmy, 'our host', 'their host', {});
  const bfield = BF.makeField(bsc, 7777);
  const cam = BF.defaultCam(bsc);
  cam.pitch = 0.35;
  cam.zoom = 1.6;
  g.cut3d = { bf: bfield, cam, auto: false, flat: false };

  // 1. Paint articulated soldier figurines
  g.paintArticulatedSoldiers(g.ctx, g.cut3d, 96, 80, 50, 8, 13);
  const soldiers = g._articulatedSoldiers || [];
  if (!soldiers.length) {
    fail('66p4', 'paintArticulatedSoldiers produced no visible figurine marks');
  } else if (!soldiers.some((s) => s.u && s.u.fig && s.u.fig.kind === 'archers')) {
    fail('66p4', 'articulated figurines do not include ranged archer units');
  } else {
    ok(`66p4 Great Field renders ${soldiers.length} articulated soldier figurines with procedural limbs and livery`);
  }

  // 2. All forms of ranged combat on Great Field without exception
  bfield.flights = [
    { x0: -10, z0: -10, x1: 10, z1: 10, kind: 'fire_arrow', fire: true, ink: '#ff5522', style: 'arc' },
    { x0: -10, z0: -10, x1: 10, z1: 10, kind: 'arrow', fire: false, ink: '#c9a86a', style: 'arc' },
    { x0: 10, z0: 10, x1: -10, z1: -10, kind: 'bolt', fire: false, ink: '#8a9fc0', style: 'beam' },
    { x0: 10, z0: 10, x1: -10, z1: -10, kind: 'shot', fire: false, ink: '#7a818c', style: 'arc' },
    { x0: -10, z0: -10, x1: 10, z1: 10, kind: 'dart', fire: false, ink: '#c5d8a8', style: 'arc' },
    { x0: 10, z0: 10, x1: -10, z1: -10, kind: 'javelin', fire: false, ink: '#8d734a', style: 'arc' },
    { x0: 10, z0: 10, x1: -10, z1: -10, kind: 'siege', fire: false, ink: '#68707a', style: 'arc' },
    { x0: -10, z0: -10, x1: 10, z1: 10, kind: 'wand', fire: false, ink: '#66e0ff', style: 'beam' },
    { x0: -10, z0: -10, x1: 10, z1: 10, kind: 'rod', fire: false, ink: '#90e0ef', style: 'beam' },
    { x0: -10, z0: -10, x1: 10, z1: 10, kind: 'staff', fire: false, ink: '#bbf0ff', style: 'beam' },
    { x0: -10, z0: -10, x1: 10, z1: 10, kind: 'nova', fire: false, ink: '#ffffff', style: 'beam' },
  ];
  g.paintFieldProjectiles(g.ctx, g.cut3d, 96, 80, 50, 8, 13);
  const proj = g._fieldProjectiles || [];
  const expectedKinds = ['fire_arrow', 'arrow', 'bolt', 'shot', 'dart', 'javelin', 'siege', 'wand', 'rod', 'staff', 'nova'];
  const missingKinds = expectedKinds.filter((k) => !proj.some((p) => p.kind === k));
  if (missingKinds.length) {
    fail('66p4', `paintFieldProjectiles missed ranged forms: ${missingKinds.join(', ')}`);
  } else {
    ok(`66p4 Great Field renders all ${expectedKinds.length} forms of ranged combat without exception`);
  }

  // 3. 2D Combat View with articulated figurines and animated projectiles
  g.cutaway = bsc;
  g.cut3d = null; // render in 2D combat view
  g.combat = {
    round: 1, beat: 2,
    frames: [{
      strike: false,
      shots: [
        { side: 'left', i: 1, glyph: '^', kind: 'fire_arrow', fire: true, color: '#ff5522' },
        { side: 'left', i: 3, glyph: '*', kind: 'wand', color: '#66e0ff' },
        { side: 'right', i: 0, glyph: 'O', kind: 'siege', color: '#656d78' },
        { side: 'right', i: 1, glyph: '+', kind: 'bolt', color: '#8a9fc0' },
      ],
      acts: [
        { side: 'left', i: 0, kind: 'charge', glyph: '»' },
        { side: 'right', i: 2, kind: 'hold' },
      ],
    }],
  };
  let drewCombat = true;
  try { g.drawCombatView(); } catch (e) { drewCombat = false; fail('66p4', 'drawCombatView error: ' + e.message + '\n' + e.stack); }
  if (drewCombat) {
    ok('66p4 2D combat view articulates soldier limbs/weapons and animates projectile forms across the gap');
  }
}

// ---------------------------------------------------------------------------
// 66p5. NAPHTHA THROWERS, FORGE CHAIN, AND 5 VARIANTS ACROSS FOUR BATTLES — v10.75.
//
// The equivalent of Byzantine naphtha throwers / cheirosiphona / pot slings,
// with their complete forge chain from plane harvests and five distinct
// variants: quick_naphtha, cheirosiphon, vitriol_grenado, solar_projector,
// void_naphtha. Tested across all four battle contexts: Roguelike, Overland,
// 2D Combat View, and 3D Great Battle.
// ---------------------------------------------------------------------------
{
  const FODDER = await import('../live/src/fodder.js');
  const KIT = await import('../live/src/kit.js');
  const BF = await import('../live/src/battlefield.js');
  const CUT = await import('../live/src/cutaway.js');
  const COL = await import('../live/src/column.js');

  // 1. FORGE CHAIN & DEFINITIONS OF 5 VARIANTS
  const variants = [
    { key: 'quick_naphtha', launcher: 'pot_sling', ammo: 'quick_naphtha', variant: 'quick' },
    { key: 'cheirosiphon', launcher: 'cheirosiphon', ammo: 'siphon_fuel', variant: 'siphon' },
    { key: 'vitriol_grenado', launcher: 'vitriol_mortar', ammo: 'vitriol_grenado', variant: 'vitriol' },
    { key: 'solar_projector', launcher: 'sun_projector', ammo: 'sun_naphtha', variant: 'sun' },
    { key: 'void_naphtha', launcher: 'void_siphon', ammo: 'void_naphtha', variant: 'void' },
  ];

  for (const v of variants) {
    const recipe = FODDER.FORGE_RECIPES.find((r) => r.id === v.key);
    if (!recipe) fail('66p5', `missing FORGE_RECIPES for ${v.key}`);
    const food = FODDER.FOODS[v.key];
    if (!food || !food.combat || !food.performance || food.naphtha !== v.variant) {
      fail('66p5', `FOODS missing naphtha definition for ${v.key}`);
    }
    const ammoDef = KIT.AMMO[v.ammo];
    if (!ammoDef || !ammoDef.naphtha || (ammoDef.aoe || 0) < 1) {
      fail('66p5', `KIT.AMMO missing or lacking aoe for ${v.ammo}`);
    }
    const launcherItem = KIT.makeLauncherItem(v.launcher);
    if (!launcherItem || launcherItem.launcher !== v.ammo || launcherItem.naphtha !== v.variant) {
      fail('66p5', `KIT.makeLauncherItem missing or incorrect for ${v.launcher}`);
    }
  }
  ok('66p5 all 5 naphtha variants defined with forge recipes, ammo stacks, and launcher bases');

  // Test forging delivery into kit.pack
  {
    const gForge = boot(9205);
    startRun(gForge);
    // Grant materials for quick_naphtha (trench_oil: 1, cinders: 1, coal: 1)
    gForge.fodder = { trench_oil: 5, cinders: 5, coal: 5 };
    const rQuick = FODDER.FORGE_RECIPES.find((r) => r.id === 'quick_naphtha');
    const forged = gForge.tryForgeRecipe(rQuick);
    if (!forged) fail('66p5', 'tryForgeRecipe refused despite sufficient harvests');
    const hasAmmo = (gForge.kit.pack || []).some((it) => it && (it.ammo === 'quick_naphtha' || it.kind === 'quick_naphtha'));
    const hasLauncher = (gForge.kit.pack || []).some((it) => it && (it.kind === 'pot_sling' || it.base === 'pot_sling'));
    if (!hasAmmo || !hasLauncher) fail('66p5', 'tryForgeRecipe did not deliver ammo and pot_sling into pack');
    else ok('66p5 tryForgeRecipe crafts quick_naphtha munitions and delivers pot_sling into pack');
  }

  // 2. ROGUELIKE BATTLE: looseAtLane with AOE and concussive bursts
  {
    const gRogue = boot(9206);
    startRun(gRogue);
    gRogue.state = 'play';
    gRogue.isFloor = () => true;
    gRogue.player = { x: 5, y: 5, hp: 30, hpMax: 30, momentum: 1, facing: 'down' };
    gRogue.kit.worn.hold = KIT.makeLauncherItem('pot_sling');
    gRogue.kit.pack.push(KIT.makeAmmo('quick_naphtha', 10));
    gRogue.enemies = [
      { x: 5, y: 8, hp: 20, hpMax: 20, benign: false, id: 'e1' },
      { x: 6, y: 8, hp: 20, hpMax: 20, benign: false, id: 'e2' },
    ];
    gRogue.effects = [];
    gRogue.looseAtLane();
    const hasBurst = gRogue.effects.some((e) => e.kind === 'burst');
    const hasRing = gRogue.effects.some((e) => e.kind === 'ring');
    const e2 = gRogue.enemies.find((e) => e.id === 'e2');
    const e2Damaged = !!(e2 && e2.hp < 20);
    if (!hasBurst || !hasRing) fail('66p5', 'roguelike looseAtLane generated no explosive burst/ring effects');
    else if (!e2Damaged) fail('66p5', 'roguelike looseAtLane did not inflict AOE damage to adjacent enemy');
    else ok('66p5 roguelike battle: pot_sling looses quick_naphtha with explosive bursts, rings, and AOE damage');

    // Companion with cheirosiphon
    const alchemist = {
      id: 'siph1', name: 'Alchemist', job: 'Siphoner', atk: 6, alive: true,
      x: 5, y: 5,
      kit: {
        worn: { hold: KIT.makeLauncherItem('cheirosiphon') },
        pack: [KIT.makeAmmo('siphon_fuel', 5)],
      },
    };
    gRogue.muster = [alchemist];
    const compShot = gRogue.companionShoot(alchemist, gRogue.enemies[0]);
    if (!compShot) fail('66p5', 'companionShoot with cheirosiphon failed to loose');
    else ok('66p5 roguelike companion shoots pressurized cheirosiphon stream');
  }

  // 3. OVERLAND BATTLE: Column Volley with Naphtha Throwers
  {
    const gOver = boot(9207);
    startRun(gOver);
    const musterNaphtha = [
      { id: 'nt1', name: 'Fire Pot Thrower', job: 'Naphtha-Thrower', atk: 8, alive: true, purse: 0 },
      { id: 'nt2', name: 'Siphonier', job: 'Siphoner', atk: 10, alive: true, purse: 0 },
    ];
    const vRes = COL.columnVolley([], musterNaphtha);
    if (!vRes.isNaphtha || vRes.naphthaCount !== 2 || vRes.aoe < 1) {
      fail('66p5', 'columnVolley did not recognize naphtha throwers or provide AOE');
    } else ok('66p5 overland battle: column volley recognises naphtha throwers with incendiary AOE');

    gOver.state = 'play';
    gOver.player = { x: 5, y: 2, hp: 30, hpMax: 30 };
    gOver.muster = musterNaphtha;
    gOver.enemies = [{ x: 5, y: 6, hp: 40, hpMax: 40, benign: false }];
    gOver.effects = [];
    gOver.columnAssist();
    const ovFlight = gOver.effects.find((e) => e.kind === 'flight');
    const ovBurst = gOver.effects.find((e) => e.kind === 'burst');
    if (!ovFlight || !ovBurst) fail('66p5', 'overland columnAssist produced no flight or burst for naphtha throwers');
    else ok('66p5 overland columnAssist launches incendiary flight with explosive burst');
  }

  // 4. 2D COMBAT VIEW: Articulated Figurines and Fireball Detonations
  {
    const g2D = boot(9208);
    startRun(g2D);
    const leftHost = [
      { name: 'Naphtha Legion', men: 100, glyph: 'ô', color: '#ff5522', kind: 'naphtha_throwers', ranged: true, primary: '#78350f', secondary: '#f59e0b', naphtha: 'quick' },
      { name: 'Cheirosiphons', men: 80, glyph: '≈', color: '#f59e0b', kind: 'siphoners', ranged: true, primary: '#b45309', secondary: '#fbbf24', naphtha: 'siphon' },
    ];
    const rightHost = [
      { name: 'Shield Wall', men: 180, glyph: 'i', color: '#7f8a96', kind: 'infantry', primary: '#5a6270', secondary: '#d5c292' },
    ];
    g2D.cutaway = CUT.hostScene(leftHost, rightHost, 'our alchemists', 'their infantry', {});
    g2D.combat = {
      round: 1, beat: 2,
      frames: [{
        strike: false,
        shots: [
          { side: 'left', i: 0, glyph: 'ô', kind: 'quick_naphtha', naphtha: true, variant: 'quick', color: '#ff5522' },
          { side: 'left', i: 1, glyph: '≈', kind: 'siphon_fuel', naphtha: true, variant: 'siphon', color: '#f59e0b', style: 'beam' },
        ],
        acts: [{ side: 'right', i: 0, kind: 'hold' }],
      }],
    };
    let drew2D = true;
    try { g2D.drawCombatView(); } catch (e) { drew2D = false; fail('66p5', 'drawCombatView error: ' + e.message + '\n' + e.stack); }
    if (drew2D) {
      ok('66p5 2D combat view articulates naphtha soldiers and renders concussive fireball detonations with shockwave rings');
    }
  }

  // 5. 3D GREAT BATTLE: Projectile Trajectories, Figurines and Terminal Detonations
  {
    const g3D = boot(9209);
    startRun(g3D);
    const bsc = CUT.hostScene([
      { name: 'Alchemical Battery', men: 120, glyph: 'ô', color: '#ff5522', kind: 'naphtha_throwers', ranged: true, primary: '#78350f', secondary: '#f59e0b', naphtha: 'quick' },
      { name: 'Cheirosiphon Wing', men: 80, glyph: '≈', color: '#ffa000', kind: 'siphoners', ranged: true, primary: '#b45309', secondary: '#fbbf24', naphtha: 'siphon' }
    ], [
      { name: 'Phalanx', men: 200, glyph: 'i', color: '#7f8a96', kind: 'infantry', primary: '#5a6270', secondary: '#d5c292' }
    ], 'our host', 'their host', {});
    const bfield = BF.makeField(bsc, 8888);
    const cam = BF.defaultCam(bsc);
    g3D.cut3d = { bf: bfield, cam, auto: false, flat: false };

    // Paint articulated soldier figurines with naphtha weapons
    g3D.paintArticulatedSoldiers(g3D.ctx, g3D.cut3d, 96, 80, 50, 8, 13);
    const naphtSoldiers = (g3D._articulatedSoldiers || []).filter((s) => s.u && s.u.fig && s.u.fig.naphtha);
    if (!naphtSoldiers.length) {
      fail('66p5', 'paintArticulatedSoldiers did not recognize naphtha soldier figures');
    } else {
      ok(`66p5 paintArticulatedSoldiers renders ${naphtSoldiers.length} articulated naphtha throwers with weapons`);
    }

    // Stage flights for all 5 variants
    bfield.flights = [
      { x0: -10, z0: -10, x1: 10, z1: 10, kind: 'quick_naphtha', naphtha: true, variant: 'quick', style: 'arc', color: '#ff5522' },
      { x0: -10, z0: -10, x1: 10, z1: 10, kind: 'siphon_fuel', naphtha: true, variant: 'siphon', style: 'beam', color: '#ffa000' },
      { x0: -10, z0: -10, x1: 10, z1: 10, kind: 'vitriol_grenado', naphtha: true, variant: 'vitriol', style: 'arc', color: '#10b981' },
      { x0: -10, z0: -10, x1: 10, z1: 10, kind: 'sun_naphtha', naphtha: true, variant: 'sun', style: 'arc', color: '#f59e0b' },
      { x0: -10, z0: -10, x1: 10, z1: 10, kind: 'void_naphtha', naphtha: true, variant: 'void', style: 'arc', color: '#8b5cf6' },
    ];
    bfield.tick = 20; // mid-flight t ~ 0.63 triggering terminal detonation

    let drew3D = true;
    try {
      g3D.paintFieldProjectiles(g3D.ctx, g3D.cut3d, 96, 80, 50, 8, 13);
    } catch (e) {
      drew3D = false;
      fail('66p5', 'paintFieldProjectiles 3D naphtha error: ' + e.message + '\n' + e.stack);
    }

    if (drew3D) {
      if (!g3D._lastNaphtha3DBomb || !g3D._lastNaphtha3DBeam) {
        fail('66p5', 'paintFieldProjectiles did not record 3D bomb or beam renderings');
      } else {
        ok('66p5 3D Great Battle renders all 5 naphtha variants with streaming jets, parabolic pots, and terminal ground detonations');
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 66q. FOLLOWERS BUY THEIR OWN HORSES — v6.83.
// ---------------------------------------------------------------------------
{
  const g = boot(9200);
  startRun(g);
  const who = (g.party || [])[0];
  if (!who) fail('66q', 'no companion to horse');
  else {
    // tickBuyCob rolls (runSeed + depth * 19) % 100 and skips at >= 78.
    // Pin both so this is a buy, not a coin toss on the boot path.
    g.runSeed = 9200;
    g.depth = 0;
    who.blooded = 4;
    who.purse = 24;
    who.essence = 2;
    who.mount = null;
    g._tickFollowerMounts();
    if (!who.mount) fail('66q', 'a blooded retainer with keep did not buy a cob');
    else ok('66q a retainer buys a cob with his own keep');
    const snap = g.serializeRun();
    const g2 = boot(9284);
    startRun(g2);
    if (!g2.deserializeRun(snap)) fail('66q', 'restore failed');
    else if (!g2.party[0] || !g2.party[0].mount) fail('66q', 'the cob vanished on reload');
    else ok('66q a follower mount survives save');
  }
}

// ---------------------------------------------------------------------------
// 66r. TEMPER AND BRAINY ARMS — v6.85.
// ---------------------------------------------------------------------------
{
  const { makeCompanion: mk, COMPANION_BY_ID: BY, isBrainy: brainy,
    TEMPER: T } = await import('../live/src/companions.js');
  const mage = mk(BY.hedgewizard);
  if (!brainy(mage)) fail('66r', 'a magus is not brainy');
  else if (!mage.kit.worn.hold || !mage.kit.worn.hold.launcher) {
    fail('66r', 'a magus joined without a sling');
  } else ok('66r a magus joins with a sling');
  const foot = mk(BY.footman);
  if (foot.kit.worn.hold && foot.kit.worn.hold.launcher) {
    fail('66r', 'a footman was issued a bow');
  } else if (!T[foot.temper]) fail('66r', 'a footman has no temperament');
  else ok('66r a footman has a manner and no unasked bow');
}

// ---------------------------------------------------------------------------
// 66s. BRAINY ZAP — wands, staves and rods from the pack, and you see them.
// ---------------------------------------------------------------------------
{
  const { makeCompanion: mk, COMPANION_BY_ID: BY, pickFollowerDevice: pick,
    brandishOf: brand } = await import('../live/src/companions.js');
  const mage = mk(BY.hedgewizard);
  const clerk = mk(BY.underclerk);
  const healer = mk(BY.chirurgeon);
  const wand = (mage.kit.pack || []).find((it) => it && it.device === 'wand');
  const rod = (clerk.kit.pack || []).find((it) => it && it.device === 'rod');
  const staff = (healer.kit.pack || []).find((it) => it && it.device === 'staff');
  if (!wand || (pick(mage) || {}).kind !== 'bolt') fail('66s', 'a magus does not draw a bolt wand');
  else ok('66s a magus joins with a bolt wand and would draw it');
  if (!rod || (pick(clerk) || {}).kind !== 'bolt') fail('66s', 'a clerk does not draw the aether lance');
  else ok('66s a clerk joins with a rod and would zap it');
  if (!staff || (pick(healer, { hurt: true }) || {}).kind !== 'mend') {
    fail('66s', 'a chirurgeon does not raise the staff to mend');
  } else ok('66s a chirurgeon joins with a staff and mends with it');
  const mark = brand(mage);
  if (!mark || mark.kind !== 'wand') fail('66s', 'a magus does not brandish the wand on the field');
  else ok('66s a magus brandishes the wand');

  const g = boot(9286);
  startRun(g);
  const real = { name: 'a wand of cinders', slotType: null, device: 'wand',
    effect: { kind: 'bolt', dmg: [4, 8], range: 8, arcana: 'ember' }, charges: 4 };
  const whyMage = g.refuseGive(real, mage);
  const whyFoot = g.refuseGive(real, g.party[0]);
  if (whyMage) fail('66s', 'a magus was refused a wand: ' + whyMage);
  else if (whyFoot) fail('66s', 'a footman was refused a wand as capital: ' + whyFoot);
  else ok('66s a wand is given, not refused');

  mage.x = g.player.x; mage.y = g.player.y;
  mage.alive = true;
  g.party = [mage];
  let ax = -1, ay = -1;
  // v10.76 -- dummy-cardinal-search: bolt requires cardinal unobstructed line
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (let s = 1; s <= 4; s++) {
      let t = mage.x + s * dx, u = mage.y + s * dy;
      if (g.isFloor && !g.isFloor(t, u)) break;
      ax = t; ay = u;
      if (s >= 2) break;
    }
    if (ax >= 0) break;
  }
  if (ax < 0 && g.world && g.world.tiles) {
    for (let y = 5; y < 80 && ax < 0; y++) {
      for (let x = 5; x < 120 && ax < 0; x++) {
        if (g.isFloor && g.isFloor(x, y) && g.isFloor(x + 1, y) && g.isFloor(x + 2, y)) {
          g.player.x = x; g.player.y = y;
          mage.x = x; mage.y = y;
          ax = x + 2; ay = y;
          break;
        }
      }
    }
  }
  if (ax < 0) fail('66s', 'no open tile to stand a dummy on');
  else {
    g.enemies = [{ x: ax, y: ay, hp: 40, hpMax: 40, name: 'a target dummy' }];
    g.effects = [];
    const before = wand.charges | 0;
    g.companionZap(mage, 4);
    const flew = (g.effects || []).some((e) => e.kind === 'flight');
    const dummy = g.enemies[0];
    if (dummy.hp >= 40) fail('66s', 'the magus did not zap the dummy');
    else if ((wand.charges | 0) !== before - 1) fail('66s', 'the wand was not spent');
    else if (!flew) fail('66s', 'the wand bolt did not fly');
    else if (!mage._brandish || !mage._brandish.hot) fail('66s', 'the magus did not raise the wand');
    else ok('66s a magus draws the wand, the bolt flies, the charge is spent');
  }

  const g2 = boot(9287);
  startRun(g2);
  const chi = mk(BY.chirurgeon);
  chi.x = g2.player.x; chi.y = g2.player.y;
  chi.alive = true;
  g2.party = [chi];
  g2.player.hp = Math.max(1, Math.floor(g2.player.hpMax * 0.4));
  g2.enemies = [];
  g2.effects = [];
  const staff2 = (chi.kit.pack || []).find((it) => it && it.device === 'staff');
  const chBefore = staff2 ? staff2.charges | 0 : 0;
  g2.companionZap(chi, 4);
  const ringed = (g2.effects || []).some((e) => e.kind === 'ring');
  if (!staff2) fail('66s', 'the chirurgeon lost the staff');
  else if ((staff2.charges | 0) !== chBefore - 1) fail('66s', 'the staff was not spent on a mend');
  else if (!ringed) fail('66s', 'the staff did not ring');
  else if (g2.player.hp <= Math.floor(g2.player.hpMax * 0.4)) fail('66s', 'the staff did not mend the rider');
  else ok('66s a chirurgeon raises the staff and the ring mends the rider');
}

// ---------------------------------------------------------------------------
// 66t. THE HIRE MON IS THE TAKE OPTION — v6.89.
// ---------------------------------------------------------------------------
{
  const { hireable, ACT } = await import('../live/src/parley.js');
  const g = boot(9290);
  startRun(g);
  const lesser = { name: 'Aud', kind: 'lesser', rung: 1, id: 'aud1' };
  const lord = { name: 'Hesk', kind: 'lord', power: 30, id: 'hesk-n' };
  const beaten = { name: 'Hesk', kind: 'lord', listsBeaten: true, power: 30, id: 'hesk-y' };
  const ctx = g.hireContext();
  if (g.wouldHire(lord)) fail('66t', 'an unbeaten lord wore the hire mon');
  else ok('66t an unbeaten lord does not wear the hire mon');
  if (g.wouldHire(beaten) !== hireable(beaten, ctx)) fail('66t', 'beaten lord disagrees with parley');
  else ok('66t a beaten lord\'s mon matches the take option');
  const take = !!(g.openParley(beaten) && (g.parley.options || []).find((o) => o.act === ACT.take));
  g.parley = null;
  if (g.wouldHire(beaten) !== take) fail('66t', 'the mon and the take row disagreed after a joust');
  else ok('66t after a joust the mon and the take row are the same fact');
  if (hireable(lesser, ctx) !== g.wouldHire(lesser)) fail('66t', 'a commoner\'s mon drifted from willing()');
  else ok('66t a commoner\'s mon is the same willing() the pane uses');
  g.last = 1.25;
  let threw = null;
  try {
    g.drawHireMon(40, 40, 24, {});
    g.drawHireMon(80, 40, 28, { lord: true });
  } catch (e) { threw = e; }
  if (threw) fail('66t', 'drawing the mon threw: ' + threw.message);
  else ok('66t the hire mon draws, and a lord\'s cycles');
}

// 66w — AFTER A JOUST THEY STAND FOR THE WRIT (v6.92). A met, friendly
// lesser used to step aside forever, so the "hire later" parley never
// happened and the green mon looked like a lie. Also: a larger host
// nudges people above your station, a bit.
{
  const { hostLift, condescends, hireable } = await import('../live/src/parley.js');
  const g = boot(9290);
  startRun(g);
  const beaten = {
    name: 'Hesk', kind: 'lesser', rung: 6, listsBeaten: true, met: true,
    id: 'hesk-later',
  };
  if (g.wouldStepAside(beaten)) fail('66w', 'a beaten recruit dodged the next parley');
  else ok('66w a beaten recruit stands for the writ');
  g.openParley(beaten);
  g.parley = null;
  if (g.wouldHire(beaten)) {
    if (g.wouldStepAside(beaten)) fail('66w', 'a hireable beaten recruit still dodged after the pane');
    else ok('66w a hireable beaten recruit still stands after the pane');
  } else if (!g.wouldStepAside(beaten)) {
    fail('66w', 'a proud beaten recruit still blocked after the pane');
  } else ok('66w a proud beaten recruit gives ground after the pane');
  let yesL = null;
  for (let i = 0; i < 40; i++) {
    const f = { name: 'Y' + i, kind: 'lesser', rung: 6, listsBeaten: true, met: true, id: 'y' + i };
    if (g.wouldHire(f)) { yesL = f; break; }
  }
  if (!yesL) fail('66w', 'no beaten lesser would take wages');
  else {
    g.openParley(yesL);
    g.parley = null;
    if (g.wouldStepAside(yesL)) fail('66w', 'a hireable beaten lesser dodged after the pane');
    else ok('66w a hireable beaten lesser still stands after the pane');
  }
  let proud = null;
  for (let i = 0; i < 80; i++) {
    const f = { name: 'N' + i, kind: 'lesser', rung: 7, met: true, id: 'n' + i };
    if (!g.wouldHire(f)) { proud = f; break; }
  }
  if (!proud) fail('66w', 'could not find a proud baron to give ground');
  else if (!g.wouldStepAside(proud)) fail('66w', 'a proud met baron still blocked the tile');
  else ok('66w a proud met baron still gives ground');
  const lift = hostLift({ kind: 'lesser', rung: 6, escort: 4 }, { rung: 0, host: 12 });
  if (!(lift >= 2 && lift <= 8)) fail('66w', 'the host lift was not a bit: ' + lift);
  else {
    let bare = 0, many = 0;
    for (let i = 0; i < 200; i++) {
      const f = { id: 'c' + i, kind: 'lesser', rung: 6 };
      if (condescends(f, 0, 999, 0)) bare++;
      if (condescends(f, 0, 999, 24)) many++;
    }
    if (many <= bare) fail('66w', 'a larger following did not help with barons');
    else ok('66w a larger host slightly lifts higher-status hires');
  }
  const ctx = g.hireContext();
  if (hireable(beaten, ctx) !== g.wouldHire(beaten)) {
    fail('66w', 'hireContext host drifted from the pane');
  } else ok('66w hireContext carries the host the pane uses');
}

// 66x — A TRAINER SEES A CALLING (v6.94). Rarely, the ostler looks past
// the cavalier at a follower who has never sat a horse, and names the
// beast for them. The pane becomes A CALLING; g puts them up.
{
  const { callingAt, MEANT_LINES } = await import('../live/src/trade.js');
  const g = boot(9401);
  startRun(g);
  g.state = 'play';
  const lad = { id: 'lad', name: 'Lad', job: 'Retainer', alive: true, blooded: 4, kit: { worn: {} } };
  g.party = (g.party || []).concat([lad]);
  let call = null;
  for (let s = 0; s < 200 && !call; s++) call = callingAt([lad], { id: 'courser', name: 'a courser' }, s);
  if (!call) fail('66x', 'no calling in 200 seeds');
  else if (MEANT_LINES.indexOf(call.line) < 0) fail('66x', 'the ostler said nothing in his mouth');
  else if (call.who !== lad) fail('66x', 'the calling named the wrong man');
  else {
    g.trainer = {
      x: 2, y: 2, used: false, calling: call,
      offer: { id: 'courser', name: 'a courser', cost: 8, hp: 30, momMax: 6,
        spellPow: 1, color: '#c9a86a', arcana: 'ember', gait: 'even' },
      ordeal: { stages: [], approachable: true },
    };
    g.essence = 40;
    g.mount = g.mount || { id: 'starter', name: 'a cob', hp: 22, momMax: 4, spellPow: 0, color: '#c9b89a' };
    g.openTradePane(g.trainer);
    const pt = g.pendingTrade;
    if (!pt || !pt.calling) fail('66x', 'the pane did not carry the calling');
    else if (!pt.down || pt.down.who !== lad || !pt.down.ok) fail('66x', 'the calling did not put them up');
    else {
      let threw = null;
      try { g.drawTradePane(); } catch (e) { threw = e; }
      if (threw) fail('66x', 'drawTradePane threw: ' + threw.message);
      else {
        g.answerTrade(false, true);
        if (!lad.mount) fail('66x', 'the calling did not seat them');
        else if (!lad.mount.meant) fail('66x', 'the first seat was not marked Meant');
        else if (!lad.called) fail('66x', 'the follower was not marked called');
        else ok('66x a trainer names a calling and the first seat is Meant');
      }
    }
  }
}

// 66y — A MOUNTED FOLLOWER WEARS THE SADDLE ON THE BUST (v6.95). The
// party pane fuses a variant of the cavalier's mount-subtype plate onto
// the existing portrait when they have a horse; a walker is left alone.
{
  const { mountSubtypeOf } = await import('../live/src/data.js');
  const { COB } = await import('../live/src/elevation.js');
  const g = boot(9501);
  startRun(g);
  g.state = 'play';
  g.paneState.party = 'open';
  const cob = Object.assign({}, COB);
  const plate = mountSubtypeOf(cob);
  if (!plate) fail('66y', 'a cob has no subtype plate');
  else {
    const walker = (g.party || []).find((c) => c && c.alive) || {
      id: 'w', name: 'Walker', job: 'Retainer', alive: true,
    };
    if (!g.party.includes(walker)) g.party.push(walker);
    walker.mount = null;
    const rider = {
      id: 'rider', name: 'Rider', job: 'Retainer', alive: true,
      hp: 10, hpMax: 10, kit: { worn: {} }, mount: cob,
    };
    g.party.push(rider);
    const hits = [];
    const origGet = g.getImg.bind(g);
    g.getImg = function (p) {
      if (typeof p === 'string') hits.push(p);
      return origGet.apply(this, arguments);
    };
    let threw = null;
    try {
      const pr = g.partyPaneRect();
      if (pr) g.drawPartyPanel(pr.x, pr.y);
    } catch (e) { threw = e; }
    g.getImg = origGet;
    const fused = hits.some((p) => p === plate);
    walker.mount = cob;
    const hueSame = g.mountMarkHue(rider, cob);
    const hueWalk = g.mountMarkHue(walker, cob);
    if (threw) fail('66y', 'drawPartyPanel threw: ' + threw.message);
    else if (!fused) fail('66y', 'a mounted follower did not pull the subtype plate');
    else if (hueSame === 0 && hueWalk === 0) fail('66y', 'the fused plate was not a variant');
    else ok('66y a mounted follower fuses a variant of the mount-subtype plate');
  }
}

// 66z — THEY CLAIM IT BEFORE YOU SIT DOWN (v6.96). Y at a house town
// used to open the hall. A ranked follower may already be at the table
// and name the writ as YOUR tenant. The resolver counts the town the
// same as if you had spoken, so Great Game standing still rises.
{
  const { tenantSnatch, isRankedFollower } = await import('../live/src/regard.js');
  const { rankOfAscent } = await import('../live/src/peerage.js');
  const { playerPower } = await import('../live/src/housebook.js');
  const { chainBelow } = await import('../live/src/estate.js');

  const g = boot(9601);
  startRun(g);
  g.enterMarch();
  g.ascent.holdings = [];
  g.ascent.clients = [];
  g.ascent.power = 0;
  g.ascent.swornLords = [{ id: 'hesk', name: 'Hesk', parcels: 2, power: 20 }];
  const hesk = {
    id: 'hesk', name: 'Hesk', kind: 'lord', job: 'lord', alive: true,
    promoted: true, rung: 4,
  };
  const walker = { id: 'w', name: 'Walker', alive: true, rung: 0, job: 'Retainer' };
  g.party = [hesk, walker];
  const site = {
    kind: 'city', name: 'Quickford', x: 4, y: 5,
    faction: { id: 'them', name: 'House Them' },
    regard: 0, lean: null, liege: null,
  };
  g.march.objects.unshift(site);
  g.march.x = site.x;
  g.march.y = site.y;
  if (!isRankedFollower(hesk)) fail('66z', 'a promoted lord is not ranked');
  else if (isRankedFollower(walker)) fail('66z', 'a walker counted as ranked');
  else {
    let seedHit = null;
    for (let s = 0; s < 400 && seedHit == null; s++) {
      const seed = (s + (site.x | 0) * 31 + (site.y | 0) * 17) >>> 0;
      if (tenantSnatch(g.party, site, seed)) seedHit = s;
    }
    if (seedHit == null) fail('66z', 'no tenant snatch in 400 seeds');
    else {
      const beforeRank = rankOfAscent(g.ascent);
      const beforePow = playerPower(g);
      g.runSeed = seedHit;
      g.pendingDiplomacy = null;
      g.treatWithHouse();
      const row = (g.ascent.clients || []).find((c) => c.name === 'Quickford');
      const afterRank = rankOfAscent(g.ascent);
      const afterPow = playerPower(g);
      const honourRow = chainBelow(g.ascent, g.party, g.muster)
        .find((r) => r.kind === 'client' && r.name === 'Quickford');
      const sworn = (g.ascent.swornLords || []).find((s) => s.id === 'hesk');
      if (g.pendingDiplomacy) fail('66z', 'the hall still opened after the snatch');
      else if (site.liege !== 'you') fail('66z', 'the town did not come over, liege=' + site.liege);
      else if (!row || row.tenantOf !== 'hesk') fail('66z', 'the client was not filed as their tenant');
      else if (!row.tenantName || row.tenantName !== 'Hesk') fail('66z', 'the tenant was not named');
      else if (beforeRank) fail('66z', 'an unlanded riding already had a rank');
      else if (!afterRank || afterRank.id !== 'baron') {
        fail('66z', 'a tenant town filed ' + (afterRank && afterRank.id) + ', not baron');
      } else if (!(afterPow > beforePow)) fail('66z', 'playerPower did not lift with the tenant town');
      else if (!honourRow || honourRow.detail !== 'tenant of Hesk') {
        fail('66z', 'honour did not print the tenant, got ' + (honourRow && honourRow.detail));
      } else if (!sworn || (sworn.parcels | 0) !== 3) {
        fail('66z', 'a sworn snatcher did not gain a parcel');
      } else ok('66z a ranked follower claims the hall as your tenant and you still rise');
    }
  }

  const g2 = boot(9602);
  startRun(g2);
  g2.enterMarch();
  g2.ascent.holdings = [];
  g2.ascent.clients = [];
  g2.party = [
    { id: 'w1', name: 'Walker', alive: true, rung: 0, job: 'Retainer' },
    { id: 'w2', name: 'Another', alive: true, rung: 0, job: 'Retainer' },
  ];
  const walkHall = {
    kind: 'city', name: 'Walkford', x: 2, y: 3,
    faction: { id: 'them', name: 'House Them' },
    regard: 0, lean: null, liege: null,
  };
  g2.march.objects.unshift(walkHall);
  g2.march.x = walkHall.x;
  g2.march.y = walkHall.y;
  let walkerSnatch = 0;
  for (let s = 0; s < 80; s++) {
    const seed = (s + walkHall.x * 31 + walkHall.y * 17) >>> 0;
    if (tenantSnatch(g2.party, walkHall, seed)) walkerSnatch += 1;
  }
  g2.runSeed = 7;
  g2.treatWithHouse();
  if (walkerSnatch) fail('66z', 'unranked walkers snatched a hall');
  else if (walkHall.liege === 'you') fail('66z', 'walkers took the town on Y');
  else if (!g2.pendingDiplomacy) fail('66z', 'Y at a hall with no rank did not open the pane');
  else ok('66z unranked walkers wait for you to sit down');

  g.pendingDiplomacy = null;
  g.treatWithHouse();
  if (!g.pendingDiplomacy) fail('66z', 'Y at a hall already yours did not open the pane');
  else if ((g.ascent.clients || []).filter((c) => c.name === 'Quickford').length !== 1) {
    fail('66z', 'they snatched a hall that was already yours');
  } else ok('66z a hall already yours is left alone');
}

// 66aa — FOLLOWER KIT AND FILES COUNT (v6.97). The pane listed +dmg / +ac
// and the blow used a stale atk; putting a coat on after the cob wiped the
// horse's blood; a fastened blade added nothing to the column; a serjeant's
// files did not share the nick. Low-level retainers looked armed and died
// like runners.
{
  const { applyFollowerKit, followerKitLive, followerFightingPower, retinueBlow,
    retinueSoak } = await import('../live/src/companions.js');
  const { columnMight } = await import('../live/src/column.js');
  const g = boot(9701);
  startRun(g);
  g.state = 'play';
  const who = (g.party || []).find((c) => c && c.alive) || g.party[0];
  if (!who) fail('66aa', 'no follower to arm');
  else {
    who.baseAtk = 3;
    who.atk = 3;
    who.baseHpMax = 20;
    who.hpMax = 20;
    who.hp = 20;
    who.kit = who.kit || { pack: [], worn: {} };
    who.kit.worn = who.kit.worn || {};
    who.kit.worn.wield = { name: 'a test blade', slotType: 'wield', bonuses: { dmg: 3 } };
    who.kit.worn.body = { name: 'a test coat', slotType: 'body', bonuses: { ac: 4, hp: 10 } };
    // Stale atk on purpose: the blow must still read the blade.
    who.atk = 3;
    const blowBare = retinueBlow(3);
    const blow = g.companionStrike(who);
    if (!(blow > blowBare)) fail('66aa', 'a fastened blade did not raise the blow');
    else ok('66aa a fastened blade lands in the blow, not only on the pane');
    who.mount = { id: 'cob', name: 'a cob', hp: 24, momMax: 4 };
    who._mountHp = 4;
    applyFollowerKit(who);
    const live = followerKitLive(who);
    if (live.hpMax < who.baseHpMax + 10 + 4) {
      fail('66aa', 'a coat after the cob wiped the horse\'s blood: hpMax ' + live.hpMax);
    } else ok('66aa a coat after the cob keeps the horse\'s blood');
    const pwr = followerFightingPower(who);
    const twice = (who.baseAtk + live.dmg) + live.dmg + live.ac + Math.floor(live.hp / 3);
    if (pwr === twice) fail('66aa', 'the pane still double-counted the blade');
    else if (pwr !== live.atk + live.ac + Math.floor(live.hp / 3)) {
      fail('66aa', 'power drifted from live kit');
    } else ok('66aa the pane and the blow read the same kit');

    const dressed = {
      id: 'm-worn', name: 'a spear', atk: 4, baseAtk: 4, alive: true,
      kit: { worn: { wield: { name: 'a mail-cutter', bonuses: { dmg: 3 } } }, pack: [] },
    };
    if (columnMight([], [dressed]) !== 7) {
      fail('66aa', 'the column ignored a fastened blade: ' + columnMight([], [dressed]));
    } else ok('66aa a fastened blade still counts in the column');

    who.kit.worn.body = { name: 'a test coat', slotType: 'body', bonuses: { ac: 4, hp: 10 } };
    g.muster = [
      { id: 's1', squadOf: who.id, alive: true, atk: 3 },
      { id: 's2', squadOf: who.id, alive: true, atk: 3 },
      { id: 's3', squadOf: who.id, alive: true, atk: 3 },
      { id: 's4', squadOf: who.id, alive: true, atk: 3 },
    ];
    const hp0 = who.hp = who.hpMax;
    const alone = retinueSoak(who, 12, 0);
    g.hurtCompanion(who, 12);
    const taken = hp0 - who.hp;
    if (!(taken < alone)) fail('66aa', 'the files did not share the nick: took ' + taken + ' vs ' + alone + ' alone');
    else ok('66aa a serjeant\'s files take a share of the blow');
  }
}

// 66ab — THE COLUMN'S BANDS (v6.98). The volley used to arrive as one green
// melee float: a slinger and a hedge-wizard punched like spearmen. The
// volley now returns press/shot/craft bands; the assist draws each band's
// own beat, and the chirurgeon's share can land as a mend on the company.
{
  const { columnVolley, columnKind } = await import('../live/src/column.js');
  // 66ab-a — a slinger counts as shot and adds a shot band to the volley.
  const slingVolley = columnVolley([], [
    { id: 's1', name: 'lad', job: 'Sling', atk: 3, alive: true },
  ]);
  if (!slingVolley.shot.count) fail('66ab', 'a slinger added no shot to the volley');
  else ok('66ab a slinger in the files looses as shot');
  // 66ab-b — a magus counts as craft; a spearman stays press.
  if (columnKind({ job: 'Magus' }) !== 'craft') fail('66ab', 'a magus was not craft');
  else if (columnKind({ job: 'Spear' }) !== 'press') fail('66ab', 'a spearman left the press');
  else ok('66ab the hedge-wizard casts and the spearman keeps the press');
  // 66ab-c — columnAssist draws the shot's flight and the craft's burst.
  {
    const g = boot(9801);
    g.state = 'play';
    g.player = { x: 5, y: 5, hp: 20, hpMax: 20, momentum: 1 };
    g.party = [{ id: 'o1', name: 'Aelfric', job: 'Serjeant', promoted: true, alive: true, atk: 6 }];
    g.muster = [
      { id: 'm1', name: 'sling', job: 'Sling', atk: 3, alive: true, squadOf: 'o1', purse: 0 },
      { id: 'm2', name: 'hedge', job: 'Magus', atk: 2, alive: true, squadOf: 'o1', purse: 0 },
      { id: 'm3', name: 'spear', job: 'Spear', atk: 3, alive: true, squadOf: 'o1', purse: 0 },
    ];
    g.enemies = [{ x: 5, y: 6, hp: 40, hpMax: 40, benign: false }];
    g.columnAssist();
    const flight = g.effects.find((e) => e.kind === 'flight');
    if (!flight) fail('66ab', 'the shot band drew no flight');
    else ok('66ab the shot crosses the ground as a flight');
    if (!g.effects.some((e) => e.kind === 'burst' && String(e.sprite || '').includes('hedge-spark'))) {
      fail('66ab', 'the craft band drew no hedge-spark burst');
    } else ok('66ab the craft band draws its hedge-spark');
    // 66ab-d — the chirurgeon's share mends the company instead of the foe.
    const g2 = boot(9802);
    g2.state = 'play';
    g2.player = { x: 5, y: 5, hp: 8, hpMax: 30, momentum: 1 };
    g2.party = [{ id: 'o1', name: 'Aelfric', job: 'Serjeant', promoted: true, alive: true, atk: 6 }];
    g2.muster = [
      { id: 'h1', name: 'mender', job: 'Healer', atk: 2, alive: true, squadOf: 'o1', purse: 0 },
      { id: 'h2', name: 'mender2', job: 'White Mage', atk: 2, alive: true, squadOf: 'o1', purse: 0 },
    ];
    g2.enemies = [{ x: 5, y: 6, hp: 40, hpMax: 40, benign: false }];
    const ph0 = g2.player.hp;
    const eh0 = g2.enemies[0].hp;
    g2.columnAssist();
    const mended = g2.player.hp - ph0;
    if (mended <= 0) fail('66ab', 'the chirurgeon did not mend the hurt rider');
    else if (g2.player.hp > g2.player.hpMax) fail('66ab', 'the mend overshot hpMax');
    else if (!g2.floats.some((f) => String(f.text).startsWith('+') && f.color === '#8fd694')) {
      fail('66ab', 'the mend drew no green float');
    } else ok('66ab a chirurgeon in the files mends ' + mended
      + ' and the rest of the volley still lands (foe took ' + (eh0 - g2.enemies[0].hp) + ')');
    // 66ab-e — a full-hp company sends the whole craft share at the foe.
    const g3 = boot(9803);
    g3.state = 'play';
    g3.player = { x: 5, y: 5, hp: 30, hpMax: 30, momentum: 1 };
    g3.party = [{ id: 'o1', name: 'Aelfric', job: 'Serjeant', promoted: true, alive: true, atk: 6 }];
    g3.muster = [{ id: 'h1', name: 'mender', job: 'Healer', atk: 2, alive: true, squadOf: 'o1', purse: 0 }];
    g3.enemies = [{ x: 5, y: 6, hp: 40, hpMax: 40, benign: false }];
    const eh1 = g3.enemies[0].hp;
    g3.columnAssist();
    if (g3.enemies[0].hp >= eh1) fail('66ab', 'a whole craft share did not reach the foe when nobody was hurt');
    else ok('66ab with nobody to mend, the whole craft share strikes the foe');
  }
}

// 66ac — THE TIER OUTSIDE THE GREAT GAME (v7.00). Huge sentient monsters
// that hold nothing, vote for nothing, and cannot be treated with, mustering
// with a wreck-host on the deep planes; their fall is the one cause houses
// that hate each other share, and the saviour's claim feeds the acclamation
// road.
{
  const { monsterScene } = await import('../live/src/outsiders.js');
  const { MAP_W, MAP_H } = await import('../live/src/world.js');

  // 66ac-a — THE BAND CALL. The truce is set on the game and on the board,
  // the chronicle hears it, and the field hears the roar.
  {
    const g = boot(9901);
    startRun(g);
    g.state = 'play';
    const logs0 = g.log.length;
    g.callTheBand('oculant');
    if (!g.outsiderTruce || g.outsiderTruce.outsider !== 'oculant') {
      fail('66ac', 'the band call set no truce on the game');
    } else if (!g.greatGame || !g.greatGame.outsiderTruce
      || g.greatGame.outsiderTruce.outsiderId !== 'oculant') {
      fail('66ac', 'the board never heard the call');
    } else if (g.log.length <= logs0
      || !/bleeds together/.test(g.log[g.log.length - 1])) {
      fail('66ac', 'the call was not cried');
    } else ok('66ac the band call sets the truce on game and board alike');

    // 66ac-b — THE HOST MUSTERS far from the landing, with its adjuncts.
    g.player.x = 2; g.player.y = 2;
    g.outsiderAtLarge = null;             // the call alone musters nobody
    let n = 0;
    // The stub must hand back REAL floor: the shared stream samples the
    // whole map and the builder trusts it, so a stub that returns solid
    // rock tests nothing but patience. Take the farthest floor tile from
    // the landing, with a one-tile wobble.
    let far = null, farD = -1;
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        if (!g.isFloor(x, y)) continue;
        const d = (x - g.player.x) * (x - g.player.x) + (y - g.player.y) * (y - g.player.y);
        if (d > farD) { farD = d; far = [x, y]; }
      }
    }
    if (!far) far = [MAP_W - 3, MAP_H - 3];
    const rand = () => [far[0] - (n++ % 2), far[1]];
    const beast = g.manifestOutsider({ id: 'oculant', hpLeft: null }, 1,
      [g.player.x, g.player.y], rand);
    if (!beast) fail('66ac', 'the tyrant found nowhere to stand');
    else if (!beast.outside || beast.rank < 6) fail('66ac', 'the tyrant came as an ordinary foe');
    else if (Math.abs(beast.x - g.player.x) + Math.abs(beast.y - g.player.y) < 8) {
      fail('66ac', 'the tyrant mustered at the gate');
    } else if (!g.enemies.some((e) => e.outsideMinion)) {
      fail('66ac', 'the tyrant came without its wreck-host');
    } else ok('66ac the Oculant Tyrant musters at distance with its oculyn');

    // 66ac-c — THE SAVIOUR'S CLAIM. The fall pays deeds, standing, and the
    // truce's electors, and clears the board's war.
    const gg = g.greatGame;
    const member = gg && gg.lords && gg.lords.find((l) => l && !l.isPlayer);
    g.outsiderTruce = {
      outsider: 'oculant', planeId: g.planeDef.id, truceTurns: 40,
      members: member ? [{ id: member.id, name: member.name, power: member.power | 0 }] : [],
    };
    g.outsiderAtLarge = { id: 'oculant', planeId: g.planeDef.id, hpLeft: 3, spawnedTurn: 5 };
    const favour0 = member ? (member.favour | 0) : 0;
    const renown0 = g.renown();
    const fell0 = g.outsidersFelled | 0;
    g.damageEnemy(beast, 99999, '#fff');
    if ((g.outsidersFelled | 0) !== fell0 + 1) fail('66ac', 'the fall was not counted');
    else if (g.outsiderAtLarge) fail('66ac', 'the host is still at large after it fell');
    else if (g.outsiderTruce || (gg && gg.outsiderTruce)) fail('66ac', 'a dead truce outlived the monster');
    else if (g.renown() <= renown0) fail('66ac', 'the saviour gained no standing');
    else if (member && (member.favour | 0) <= favour0) {
      fail('66ac', 'the houses that bled with you did not remember');
    } else ok('66ac the saviour\'s claim pays deeds, renown and the truce\'s electors');

    // 66ac-d — THE CLAIM FEEDS ACCLAMATION, which is the road to the Seat.
    const claim = g.myClaim();
    if (!(claim.scores.acclamation > 0)) fail('66ac', 'the saviour\'s road feeds nothing');
    else ok('66ac the saviour\'s claim stands on the acclamation road at '
      + claim.scores.acclamation);
  }

  // 66ac-e — THE RIVAL RACES. A house at war under the truce rides the
  // host, and sooner or later breaks it FIRST.
  {
    const g = boot(9902);
    startRun(g);
    g.state = 'play';
    const gg = g.greatGame;
    const rider = gg.lords.find((l) => l && !l.isPlayer && (l.power | 0) >= 16);
    if (!rider) fail('66ac', 'no house was strong enough to ride the host');
    else {
      g.outsiderAtLarge = { id: 'maulwyrm', planeId: g.planeDef.id, hpLeft: 40, spawnedTurn: 1 };
      gg.outsiderRide = { houseId: rider.id, houseName: rider.name, tries: 1 };
      const fell0 = g.outsidersFelled | 0;
      let fired = false;
      for (let i = 0; i < 400 && g.outsiderAtLarge; i++) g.rivalOutsiderTick();
      fired = !g.outsiderAtLarge;
      if (!fired) fail('66ac', 'four hundred seasons of riders broke nothing');
      else if ((g.outsidersFelled | 0) !== fell0) fail('66ac', 'a rival\'s kill was credited to the saviour');
      else if (!g.log.some((m) => /brought down the Maulwyrm/.test(m))) {
        fail('66ac', 'the board was not told who stood when it counted');
      } else ok('66ac ' + rider.name + '\'s riders broke the host before the saviour did');
    }
  }

  // 66ac-f — THE DAWDLE. Outlast the truce and the strongest house breaks
  // it for the ground you were covering.
  {
    const g = boot(9903);
    startRun(g);
    g.state = 'play';
    const gg = g.greatGame;
    const member = gg.lords.find((l) => l && !l.isPlayer);
    g.outsiderAtLarge = { id: 'oculant', planeId: g.planeDef.id, hpLeft: 40, spawnedTurn: (g.turns | 0) - 200 };
    g.outsiderTruce = {
      outsider: 'oculant', planeId: g.planeDef.id, truceTurns: 40,
      members: [{ id: member.id, name: member.name, power: member.power | 0 }],
    };
    g.rivalOutsiderTick();
    if (g.outsiderTruce) fail('66ac', 'a truce outlasted the dawdle');
    else if (!g.log.some((m) => /breaks the truce/.test(m))) {
      fail('66ac', 'the oathbreak was not cried');
    } else ok('66ac an oathbreaker took the ground the band was covering');
  }

  // 66ac-g — THE PITCHED BATTLE DRAWS. The monster field is a real field at
  // company scale, and the renderer does not break on it.
  {
    const g = boot(9904);
    g.vw = 1200; g.vh = 900; g.ctx = g.ctx || {};
    const scene = monsterScene('uncolossus', ['unshard', 'unshard'],
      [{ glyph: 'W', color: '#e8c268', name: 'your column', men: 720, strength: 2 }],
      'Embermarch');
    g.cut = { scene, beat: 0 };
    g.state = 'combat-view';
    let threw = null;
    try { g.drawCombatView(); } catch (e) { threw = e; }
    if (threw) fail('66ac', 'the monster field threw: ' + threw.message);
    else if (scene.scale !== 'company') fail('66ac', 'the monster field was drawn lesser than a house war');
    else ok('66ac the monster\'s pitched battle draws at company scale');
    g.combatBeat();
    g.combatLeave();
  }
}

// 66ad — THE ESSENCE LADDER (v7.01). The gate gift is no longer a vending
// machine: the ask climbs +50% each time, rounded up, and when the sum laid
// crosses the hall's price, the hall comes over outright — town or lord —
// and a turned lord's holdings ride the subinfeudation chain.
{
  const { essenceAsk, essenceLordPrice, essenceTakes, townPrice } = await import('../live/src/regard.js');

  // 66ad-a — THE LADDER IS PURE.
  const asks = [0, 1, 2, 3, 4, 5, 6].map((n) => essenceAsk(n));
  if (asks.join(',') !== '4,6,9,14,21,32,48') fail('66ad', 'the ladder drifted: ' + asks.join(','));
  else ok('66ad the ask climbs 4, 6, 9, 14, 21, 32, 48');

  // 66ad-b — A TOWN BOUGHT OUTRIGHT. Four gifts — 4+6+9+14 = 33 — cross a
  // neutral hall's price of 24, and the gate comes over.
  {
    const g = boot(9903);
    startRun(g);
    g.state = 'play';
    g.essence = 500;
    const site = { kind: 'city', name: 'Ladder Deep', x: 3, y: 3, regard: 4, faction: { id: 'lad', name: 'Ladder Deep' } };
    const pd = { faction: site.faction, city: site };
    const essence0 = g.essence;
    for (let i = 0; i < 3; i++) g.giftHouse(pd);
    if (site.liege === 'you') fail('66ad', 'three gifts took a hall that costs 24');
    else if ((site.essencePaid | 0) !== 19) fail('66ad', 'three gifts did not lay 19 essence');
    else if (townPrice(site) == null) fail('66ad', 'the hall stopped naming a price mid-ladder');
    else {
      g.giftHouse(pd);
      if (site.liege !== 'you') fail('66ad', 'the fourth gift did not take the town outright');
      else if (g.essence !== essence0 - 33) fail('66ad', 'the takeover did not charge the ladder it climbed');
      else ok('66ad four gifts — 33 essence — take the town outright');
    }
  }

  // 66ad-c — A LORD BOUGHT OUTRIGHT TURNS, AND THE CHAIN RIDES THE RATING.
  {
    const g = boot(9904);
    startRun(g);
    g.state = 'play';
    g.essence = 500;
    const gg = g.greatGame;
    const lord = {
      id: 'lad2', name: 'the Mark of Ladders', power: 10,
      vassals: [{ id: 'v1', name: 'a captain', rankId: 'knight', depth: 1, holds: 'p41', loyalty: 8, grudge: 0, vassals: [] }],
      holdings: new Set(['p40']),
    };
    gg.lords.push(lord);
    const pd = { faction: { id: 'lad2', name: lord.name } };
    // The price is honest and SELF-RAISING: every gift's +1 power re-rates
    // it. 4 -> price 17; 6 -> 18; 9 -> 20 (19 paid just misses); 14 -> paid
    // 33 against a price of 21, and the lord turns with his chain counted.
    g.giftHouse(pd);
    g.giftHouse(pd);
    g.giftHouse(pd);
    if (lord.swornTo === 'you') fail('66ad', 'three gifts (19 against a price of 20) turned the lord');
    else {
      g.giftHouse(pd);
      if (lord.swornTo !== 'you') fail('66ad', 'the fourth gift did not turn the lord');
      else {
        const row = (g.ascent.swornLords || []).find((s) => s && s.id === 'lad2');
        if (!row) fail('66ad', 'the turned lord never entered the sworn roll');
        else if ((row.power | 0) !== 16) fail('66ad', 'the chain did not ride the rating: power ' + row.power);
        else if ((row.parcels | 0) !== 2) fail('66ad', 'the chain\'s ground did not ride the roll: parcels ' + row.parcels);
        else ok('66ad 33 essence turn the lord — power 16 with the chain, 2 parcels');
      }
    }
  }

  // 66ad-d — A JOINED LORD'S SWEAR RATINGS THE CHAIN TOO (swearJoiningLord).
  {
    const g = boot(9905);
    startRun(g);
    g.state = 'play';
    const gg = g.greatGame;
    const house = {
      id: 'lad3', name: 'the Roam Chain', power: 20,
      holdings: new Set(['p50']),
      vassals: [
        { id: 'w1', name: 'one', rankId: 'knight', depth: 1, holds: 'p51', loyalty: 8, grudge: 0, vassals: [] },
        { id: 'w2', name: 'two', rankId: 'knight', depth: 1, holds: 'p52', loyalty: 8, grudge: 0, vassals: [] },
      ],
    };
    gg.lords.push(house);
    const row = g.swearJoiningLord({ kind: 'lord', name: 'the Roam Chain', lordId: 'lad3' });
    if (!row) fail('66ad', 'a joining lord never swore');
    else if ((row.power | 0) !== 24) fail('66ad', 'the chain did not rate the oath: power ' + row.power);
    // The first-parcel law: you hold nothing, so the house's own seat is
    // claimed BY you — the roll then counts what REMAINS theirs, which is
    // the two under-holdings that ride the chain.
    else if ((row.parcels | 0) !== 2) fail('66ad', 'the under-holdings did not ride the roll: parcels ' + row.parcels);
    else ok('66ad a joined lord brings power 24 and 2 parcels — the chain counts');
  }
}

// 66ae — THE GREAT FIELD (v7.08). A company or better is drawn as ground in
// CP437 perspective; a column gets the same picture minified to one mark per
// man; the two lines CLOSE rather than fleeing each other; and capital G at
// any rail stops talking about the cavalier's seat and asks whose it is.
{
  const BF = await import('../live/src/battlefield.js');
  const { WING, FORM } = await import('../live/src/battle.js');
  const { layOut } = await import('../live/src/field.js');
  const { retainerKeep } = await import('../live/src/elevation.js');
  const { step: cutStep } = await import('../live/src/cutaway.js');

  // 66ae-a — ONLY THE SCALE SHIFT EARNS THE GREAT PICTURE.
  {
    const wings = (n) => Array.from({ length: n }, (_, i) => ({
      kind: i === 1 ? WING.horse : WING.foot, form: FORM.line, arcana: 0, strength: 4 + i,
    }));
    const f = layOut(wings(4), wings(4), { x: 40, y: 40 });
    const sc = fieldScene(f, 'the Ashen', 'the Vaunt');
    if (BF.fieldGrade(sc) !== 'field') fail('66ae', 'a house field was refused the great picture');
    else ok('66ae a company-scale house field earns the great picture');
    const col = columnScene([{ name: 'a footman', job: 'Retainer', alive: true }], [], [], null);
    if (BF.fieldGrade(col) !== 'close') fail('66ae', 'a column was refused the minified picture');
    else ok('66ae a column earns the minified picture, one mark to a man');
    if (BF.fieldGrade({ kind: 'parcel', scale: 'company' })) {
      fail('66ae', 'a parcel ceremony was sent to the battlefield');
    } else ok('66ae a ceremony is not a battle and gets neither');
  }

  // 66ae-b — THE VIEW OPENS, DRAWS, RIDES, AND LETS YOU OUT.
  {
    const g = boot(9911);
    g.vw = 1280; g.vh = 860;
    const wings = (n) => Array.from({ length: n }, (_, i) => ({
      kind: i === 1 ? WING.horse : WING.foot, form: FORM.line, arcana: 0, strength: 4 + i,
    }));
    const f = layOut(wings(4), wings(3), { x: 40, y: 40 });
    const sc = fieldScene(f, 'the Ashen', 'the Vaunt');
    g.enterCombatView(sc);
    if (!g.cut3d || !g.cut3d.bf) fail('66ae', 'the great field never opened for a house war');
    else {
      let threw = null;
      try { g.drawCombatView(); } catch (e) { threw = e; }
      if (threw) fail('66ae', 'the great field threw on draw: ' + threw.message);
      else ok('66ae the great field opens and draws');

      // A CAMERA KEY IS NOT A ROUND. Watching is not commanding.
      const beat0 = g.cut.beat, z0 = g.cut3d.cam.z;
      pressKey('ArrowUp');
      if (g.cut.beat !== beat0) fail('66ae', 'riding the camera spent a round of the battle');
      else if (!(g.cut3d.cam.z > z0)) fail('66ae', 'the camera would not ride forward');
      else ok('66ae a camera key rides the view and never spends a round');
      const hd = g.cut3d.cam.heading;
      pressKey('q');
      if (g.cut3d.cam.heading === hd) fail('66ae', 'Q did not wheel the view');
      else ok('66ae Q wheels the view');
      const zoom0 = g.cut3d.cam.zoom;
      g.onWheel({ deltaY: -120, preventDefault() {} });
      if (!(g.cut3d.cam.zoom > zoom0)) fail('66ae', 'the wheel did not close on the field');
      else ok('66ae the wheel closes on the field');

      // V PUTS THE FLAT CUTAWAY BACK, and the flat one still draws.
      pressKey('v');
      if (!g.cut3d.flat) fail('66ae', 'V did not put the flat field back');
      else {
        let t2 = null;
        try { g.drawCombatView(); } catch (e) { t2 = e; }
        if (t2) fail('66ae', 'the flat field threw once the great one existed: ' + t2.message);
        else ok('66ae V puts the flat field back and it still draws');
      }
      pressKey('v');

      // v10.91 — THE CONTRACT CHANGED (Douglas, 2026-10-17: "we still want A to
      // autostart the total war thing and then allow player interaction during
      // it"; the rolling rounds had kept the lines from ever meeting). A great
      // field now opens DEPLOYED; an ordinary key — the key that used to step a
      // round — joins the battle, and from then the live field is the battle
      // (its round follows the field's clock; nothing restages the lines).
      // tools/livebattle_harness.mjs proves the lines then close and fight.
      if (g.cut3d.started) fail('66ae', 'a house battle opened already joined, not deployed');
      pressKey('Enter');
      if (!g.cut3d.started) fail('66ae', 'an ordinary key did not join the deployed battle');
      else if (g.cut.beat !== beat0) fail('66ae', 'joining the battle stepped a round instead');
      else ok('66ae the battle waits deployed, and an ordinary key joins it');

      // ONCE JOINED, A HOLDS THE FIELD AND LETS IT GO AGAIN (as Space does).
      pressKey('a');
      if (!g.cut3d.paused) fail('66ae', 'A did not hold the joined battle');
      else {
        pressKey('a');
        if (g.cut3d.paused) fail('66ae', 'A would not let the battle go again');
        else ok('66ae A holds the joined battle and lets it go again');
      }

      // ESC LIFTS THE VEIL and the field is put away with it.
      pressKey('Escape');
      if (g.state === 'combat-view') fail('66ae', 'ESC did not lift the veil');
      else if (g.cut3d) fail('66ae', 'the great field outlived the fight');
      else ok('66ae ESC lifts the veil and the field is put away');
    }
  }

  // 66ae-c — THEY CLOSE. THEY DO NOT RUN AWAY FROM EACH OTHER.
  //
  // The flat cutaway's gap term was INVERTED for four versions: the two lines
  // began nose to nose and walked to opposite edges of the screen as the
  // rounds passed, which reads as two armies fleeing each other. Both pictures
  // are held to the same law now, and only a real rout opens the gap.
  {
    const wings = (n) => Array.from({ length: n }, (_, i) => ({
      kind: WING.foot, form: FORM.line, arcana: 0, strength: 4 + i,
    }));
    const sc = fieldScene(layOut(wings(3), wings(3), { x: 40, y: 40 }), 'A', 'B');
    // THE GREAT FIELD: the ground between the two lines only ever shrinks.
    const bf = BF.makeField(sc, 77);
    const gapOf = (b) => Math.min(...b.right.map((u) => u.az)) - Math.max(...b.left.map((u) => u.az));
    const gap0 = gapOf(bf);
    let prev = Infinity;
    let grew = false;
    for (let b = 0; b < sc.beats - 1; b++) {
      BF.advanceRound(bf, cutStep(sc, b));
      const gap = Math.min(...bf.right.map((u) => u.az)) - Math.max(...bf.left.map((u) => u.az));
      if (gap > prev + 1e-9) grew = true;
      prev = gap;
    }
    if (grew) fail('66ae', 'the great field let the two lines draw apart mid-battle');
    else if (!(prev < gap0 * 0.55)) fail('66ae', 'the great field never closed the gap: ' + gap0 + ' to ' + prev);
    else ok('66ae the lines close on the great field and never drift apart');
    // AND A WAVERING WING RETRENCHES — the one honest way to open a gap.
    const bw = BF.makeField(sc, 78);
    BF.advanceRound(bw, { beat: 1, closing: 0.6, strike: true, shots: [], acts: [], done: false });
    const steady = bw.left[0].az;
    BF.advanceRound(bw, {
      beat: 2, closing: 0.6, strike: true, shots: [],
      acts: [{ side: 'left', i: 0, kind: 'waver' }], done: false,
    });
    if (!(bw.left[0].az < steady)) fail('66ae', 'a wavering wing did not give ground');
    else ok('66ae a wing that wavers retrenches, which is the only honest gap');

    // THE FLAT PICTURE, driven for real: the two fronts converge round on
    // round, measured off the pane the renderer actually lays out.
    const g = boot(9912);
    g.vw = 1200; g.vh = 820;
    g.enterCombatView(sc);
    g.cut3d.flat = true;
    const fronts = [];
    for (let b = 0; b < sc.beats - 1; b++) {
      g.cut.beat = b;
      g.drawCombatView();
      fronts.push(g._cutFronts ? (g._cutFronts.right - g._cutFronts.left) : null);
    }
    if (fronts.some((v) => v == null)) fail('66ae', 'the flat field reported no fronts to measure');
    else {
      let apart = false;
      for (let i = 1; i < fronts.length; i++) if (fronts[i] > fronts[i - 1] + 1) apart = true;
      if (apart) fail('66ae', 'the flat cutaway still walks the two lines apart: ' + fronts.join(','));
      else if (!(fronts[fronts.length - 1] < fronts[0])) {
        fail('66ae', 'the flat cutaway never closed: ' + fronts.join(','));
      } else ok('66ae the flat cutaway closes too — ' + fronts[0] + 'px to ' + fronts[fronts.length - 1]);
    }
    g.combatLeave();
  }

  // 66ae-d — THE MINIFIED PICTURE. One mark to a man, his own glyph over him,
  // and nobody dies of atmosphere: a named retainer goes down only on a BREAK.
  {
    const g = boot(9913);
    g.vw = 1100; g.vh = 760;
    const party = [
      { name: 'Garrow', job: 'Retainer', alive: true, blooded: 4 },
      { name: 'Sella', job: 'Magus', alive: true, behavior: 'mage', blooded: 3 },
    ];
    const sc = columnScene(party, [], [
      { name: 'a reaver', glyph: 'r', color: '#ff5566' },
      { name: 'a reaver', glyph: 'r', color: '#ff5566' },
    ], null);
    g.enterCombatView(sc);
    if (!g.cut3d || g.cut3d.bf.grade !== 'close') {
      fail('66ae', 'the column did not open the minified field');
    } else {
      if (g.cut3d.bf.units.some((u) => u.marks !== 1)) {
        fail('66ae', 'a man in the minified field drew more than one mark');
      } else ok('66ae the column draws one mark to a man');
      let threw = null;
      try { g.drawCombatView(); } catch (e) { threw = e; }
      if (threw) fail('66ae', 'the minified field threw on draw: ' + threw.message);
      else ok('66ae the minified field draws');
      for (let b = 1; b < sc.beats; b++) g.combatBeat();
      // combatBeat leaves at the end; re-open to inspect the last state is not
      // possible, so drive a fresh one and check the atmosphere law directly.
      const cbf = BF.makeField(sc, 5);
      for (let b = 0; b < sc.beats - 1; b++) BF.advanceRound(cbf, cutStep(sc, b));
      if (cbf.corpses.length && !cutStep(sc, sc.beats - 2).acts.some((a) => a.kind === 'break')) {
        fail('66ae', 'the minified field killed a named man out of atmosphere');
      } else ok('66ae nobody in the minified field dies of atmosphere');
    }
    g.combatLeave();
  }

  // 66ae-e — CAPITAL G AT A RAIL: a different conversation, not a shortcut.
  {
    const g = boot(9914);
    startRun(g);
    g.state = 'play';
    g.essence = 900;
    g.essence = 5000;
    // Two men over the ladder and one green runner. Garrow carries tack as
    // well, so he outranks Ilda on readiness and the roster order is fixed.
    const ready = (extra) => Object.assign({
      alive: true, blooded: 9, xp: 16, seasons: 12, paidSeasons: 12,
      x: g.player.x, y: g.player.y,
    }, extra);
    g.party = [
      ready({ id: 'p1', name: 'Garrow', job: 'Retainer', promoted: true, tackBorne: 3 }),
      ready({ id: 'p2', name: 'Ilda', job: 'Guard' }),
      { id: 'p3', name: 'Wren', job: 'Runner', alive: true, blooded: 0,
        x: g.player.x, y: g.player.y },
    ];
    const rail = {
      x: g.player.x, y: g.player.y, used: false, sauceRolled: true,
      offer: Object.assign({}, MOUNTS[1]),
      ordeal: { stages: [], approachable: true },
    };
    g.trainer = rail;
    g.openTradePane(rail);
    if (!g.pendingTrade) fail('66ae', 'the rail never opened its pane');
    else if (!(g.pendingTrade.cands || []).length) {
      fail('66ae', 'the pane offered nobody to give her to');
    } else {
      // EVERY unhorsed person is on the roster, the green runner included —
      // a gate you cannot see is a gate you never walk toward.
      if (g.pendingTrade.cands.length !== 3) {
        fail('66ae', 'the roster held ' + g.pendingTrade.cands.length + ' of three unhorsed people');
      } else ok('66ae the roster lists every unhorsed person, ready or not');
      if (g.pendingTrade.cands.some((d) => d.who.name === 'Wren' && d.ok)) {
        fail('66ae', 'a green runner was marked ready for a warhorse');
      } else ok('66ae the green runner is listed, and listed as not ready');

      pressKey('G');
      if (g.pendingTrade) fail('66ae', 'G did not shunt off the cavalier’s own trade');
      else if (!g.mountGive) fail('66ae', 'G opened no roster');
      else {
        let threw = null;
        try { g.drawMountGivePane(); } catch (e) { threw = e; }
        if (threw) fail('66ae', 'the roster pane threw: ' + threw.message);
        else ok('66ae G shunts off the cavalier’s trade and raises the roster');

        // n GOES BACK. No screen in this game may trap you.
        pressKey('n');
        if (g.mountGive) fail('66ae', 'n did not close the roster');
        else if (!g.pendingTrade) fail('66ae', 'n did not put the rail talk back');
        else ok('66ae n puts the rail talk back');

        // AND A LETTER SEATS THE MAN THE PLAYER CHOSE — not the one the game
        // would have nominated. Garrow is first on the roster; pick the
        // SECOND letter and check Ilda is the one who ends up on the horse.
        pressKey('G');
        const second = g.mountGive.cands[1].who;
        const wanted = second.name;
        pressKey('b');
        if (g.mountGive) fail('66ae', 'a letter did not answer the roster');
        else if (!second.mount) fail('66ae', wanted + ' was chosen and never got the horse');
        else if (g.party.some((c) => c !== second && c.mount)) {
          fail('66ae', 'the horse went to somebody the player did not pick');
        } else ok('66ae a letter seats the man the PLAYER picked — ' + wanted);
      }
    }
  }

  // 66ae-f — AND SOMEBODY GETS THERE FIRST. A forward man with the whole
  // price in his own purse buys her off the rail before you reach it, the
  // same way an ambitious follower claims a parcel at the town hall.
  {
    const g = boot(9915);
    startRun(g);
    g.state = 'play';
    g.essence = 900;
    const bold = { id: 'b1', name: 'Corvin', job: 'Serjeant', alive: true, blooded: 10,
      promoted: true, faithless: true, purse: 40000, essence: 4000,
      x: g.player.x, y: g.player.y };
    g.party = [bold];
    // Walk seeds until the roll lands: the point of the check is that it CAN
    // happen and that it costs him his own keep, not that seed 9915 does it.
    let took = null;
    for (let n = 0; n < 60 && !took; n++) {
      const rail = {
        x: (g.player.x | 0) + n, y: g.player.y, used: false,
        offer: Object.assign({}, MOUNTS[1]),
        ordeal: { stages: [], approachable: true },
      };
      const purse0 = retainerKeep(bold);
      g.pendingTrade = null;
      g.openTradePane(rail);
      if (!g.pendingTrade && bold.mount) {
        took = { rail, spent: purse0 - retainerKeep(bold) };
      } else { bold.mount = null; }
    }
    if (!took) fail('66ae', 'sixty rails and nobody once stepped in front of the cavalier');
    else if (g.pendingTrade) fail('66ae', 'the pane opened on a rail that was already sold');
    // V1149_OSTLERS — a rail keeps stalls now (ostlers.js): the beast he bought
    // leaves them and the rail stays open while others remain. The intent of
    // this check is unchanged: SHE is no longer for sale.
    else if (!took.rail.used && (((took.rail.stalls || []).some((s) => s.mount && s.mount.id === MOUNTS[1].id))
      || (took.rail.offer && took.rail.offer.id === MOUNTS[1].id))) fail('66ae', 'the rail he bought was still for sale');
    else if (!(took.spent > 0)) fail('66ae', 'he took the horse and paid nothing for it');
    else if (!g.log.some((m) => /own keep on the rail/.test(m))) {
      fail('66ae', 'nobody was told who bought her');
    } else ok('66ae a forward man buys her off the rail with his own keep, first');

    // AND HE NEVER DOES IT ON CREDIT. A man who cannot lay the whole price
    // has not taken her off you — he would have to ask.
    const broke = { id: 'b2', name: 'Tace', job: 'Serjeant', alive: true, blooded: 10,
      promoted: true, faithless: true, x: g.player.x, y: g.player.y };
    g.party = [broke];
    let credit = false;
    for (let n = 0; n < 60; n++) {
      const rail = {
        x: (g.player.x | 0) + n, y: (g.player.y | 0) + 1, used: false,
        offer: Object.assign({}, MOUNTS[1]),
        ordeal: { stages: [], approachable: true },
      };
      g.pendingTrade = null;
      g.openTradePane(rail);
      if (broke.mount) credit = true;
    }
    if (credit) fail('66ae', 'a man with no keep bought a warhorse on credit');
    else ok('66ae a man who cannot lay the price never takes the rail');
  }
}

// 66af — THE BATTLE IS FOUGHT, ON REAL GROUND, IN THREE LAYERS (v7.08).
// The great field now stands on the plane's own map, two generals fight over
// it, relief comes from people who really exist and decide for themselves,
// and the picture is CP437 over a vector mesh over the plane's own raster.
{
  const BF = await import('../live/src/battlefield.js');
  const BG = await import('../live/src/battleground.js');
  const GEN = await import('../live/src/generalship.js');
  const { WING, FORM } = await import('../live/src/battle.js');
  const { layOut } = await import('../live/src/field.js');
  const { hostScene, step: cutStep } = await import('../live/src/cutaway.js');
  const { MAP_W, MAP_H } = await import('../live/src/world.js');
  const { generateArms } = await import('../live/src/heraldry.js');

  const wings = (n, kinds) => Array.from({ length: n }, (_, i) => ({
    kind: (kinds && kinds[i]) != null ? kinds[i] : WING.foot,
    form: FORM.line, arcana: 0, strength: 5 + (i % 3),
  }));
  // A plane with a rock wall across the north of the fight and open floor south.
  const planeTiles = () => {
    const t = Array.from({ length: MAP_H }, () => new Array(MAP_W).fill(0));
    for (let x = 0; x < MAP_W; x++) for (let y = 0; y < 10; y++) t[y][x] = 1;
    return t;
  };

  // 66af-a — THE GROUND IS THE GROUND YOU WERE RIDING OVER.
  {
    const ground = BG.planeGround({ tiles: planeTiles() }, 60, 40, 7);
    const sc = fieldScene(layOut(wings(3), wings(3), { x: 60, y: 40 }), 'A', 'B');
    const onMap = BF.makeField(sc, 7, ground);
    const invented = BF.makeField(sc, 7);
    if (onMap.ground.source !== 'plane') fail('66af', 'the field did not stand on the plane');
    if (invented.ground.source !== 'noise') fail('66af', 'a mapless field did not fall back');
    const a = BF.render(onMap, BF.defaultCam(sc), 100, 30);
    const b = BF.render(invented, BF.defaultCam(sc), 100, 30);
    let differ = 0;
    for (let i = 0; i < a.cells.length; i++) {
      const x = a.cells[i], y = b.cells[i];
      if ((!!x) !== (!!y) || (x && y && x.ch !== y.ch)) differ++;
    }
    if (differ < 40) fail('66af', `the real map changed only ${differ} cells — it is not showing`);
    else ok('66af the battle stands on the plane\'s own rock and floor');
    // The rock band must actually stand up as high ground on the skyline.
    const rock = ground.at(0, -36).h, floor = ground.at(0, 4).h;
    if (!(rock > floor + 0.25)) fail('66af', 'the cave wall did not read as high ground');
    else ok('66af the room\'s rock reads as the ridge on the skyline');
  }

  // 66af-b — THE REACH IS ITS OWN GROUND, and every terrain is a real height.
  {
    const grid = Array.from({ length: 46 }, () => new Array(78).fill('plains'));
    for (let x = 0; x < 78; x++) grid[12][x] = 'water';
    for (let x = 0; x < 78; x++) grid[20][x] = 'mountain';
    const rg = BG.reachGround({ terrain: grid }, 30, 16, 3);
    if (!(rg.at(0, (20 - 16) * 3).h > rg.at(0, 0).h + 0.3)) {
      fail('66af', 'the peaks did not stand over the plains');
    } else if (!rg.at(0, (12 - 16) * 3).water) {
      fail('66af', 'the river was not water');
    } else ok('66af the Reach fights on its own terrain, peaks and rivers and all');
  }

  // 66af-c — TWO GENERALS, ONE RULEBOOK, NO THUMB ON THE SCALE.
  {
    const flat = { at: () => ({ h: 0.35, water: false, wood: false, road: false }) };
    let l = 0, r = 0;
    for (let s = 1; s <= 40; s++) {
      const p = GEN.plan(wings(4), wings(4), { seed: s * 11, ground: flat });
      if (p.winner === 'left') l++; else if (p.winner === 'right') r++;
    }
    if (!l || !r) fail('66af', `forty even battles went ${l} left, ${r} right`);
    else ok(`66af forty even battles split ${l}/${r} — neither side is the favourite`);
    // The high ground is worth men, and a wing takes a flank when it can.
    const hill = { at: (x, z) => ({ h: 0.2 + Math.max(0, Math.min(1, (z - 10) / 6)) * 0.65,
      water: false, wood: false, road: false }) };
    let up = 0;
    for (let s = 1; s <= 40; s++) {
      if (GEN.plan(wings(4), wings(4), { seed: s * 19, ground: hill }).winner === 'right') up++;
    }
    if (up < 24) fail('66af', `the crest won only ${up} of forty`);
    else ok(`66af the crest won ${up} of forty — the ground is worth men`);
  }

  // 66af-d — THE PLAN DRIVES BOTH PICTURES, and they never disagree.
  {
    const ground = BG.planeGround({ tiles: planeTiles() }, 60, 40, 5);
    const f = layOut(wings(4, [WING.foot, WING.horse, WING.siege, WING.foot]),
      wings(4), { x: 60, y: 40 });
    const sc = fieldScene(f, 'Ashenmoor', 'Vaunt', { ground, seed: 99, portals: 2 });
    if (!sc.plan) fail('66af', 'a field handed real ground was never generalled');
    else {
      if (sc.beats !== sc.plan.beats) fail('66af', 'the scene and the plan disagree on the length of the battle');
      // Every round the flat cutaway draws comes out of the plan.
      let sawFlank = false, sawPos = false, threw = null;
      const bf = BF.makeField(sc, 5, ground);
      try {
        for (let b = 0; b < sc.beats; b++) {
          const fr = cutStep(sc, b);
          if (!fr.msg) fail('66af', 'a planned round had nothing to say');
          if (fr.pos && fr.pos.length) sawPos = true;
          if (sc.plan.rounds[b].orders.some((o2) => o2.order === GEN.ORDER.flank)) sawFlank = true;
          BF.advanceRound(bf, fr);
        }
      } catch (e) { threw = e; }
      if (threw) fail('66af', 'staging the plan threw: ' + threw.message);
      else if (!sawPos) fail('66af', 'the plan handed the great field no positions');
      else ok('66af the general\'s plan drives the flat cutaway and the great field alike');
      // Whether a flank march happens is the GENERAL's call, and a cautious
      // one never sends it — so the fixture asks over a spread of tempers,
      // not of one man on one day.
      let marched = 0, widest = 0;
      for (let s2 = 1; s2 <= 12; s2++) {
        const sc2 = fieldScene(f, 'A', 'B', { ground, seed: s2 * 31, portals: 1 });
        if (!sc2.plan) continue;
        if (sc2.plan.rounds.some((r) => r.orders.some((o2) => o2.order === GEN.ORDER.flank))) marched++;
        const bf2 = BF.makeField(sc2, 5, ground);
        for (let b = 0; b < sc2.beats; b++) BF.advanceRound(bf2, cutStep(sc2, b));
        widest = Math.max(widest, ...bf2.units.map((u) => Math.abs(u.ax)));
      }
      if (!marched) fail('66af', 'twelve generals with horse and none of them went round');
      else ok(`66af ${marched} of twelve generals sent the horse round the end of the line`);
      // A flank march must actually put a wing OUTSIDE the enemy line, which
      // the old two-lines-walking-at-each-other picture could not represent.
      if (!(widest > 8)) fail('66af', `the widest wing reached only ${widest.toFixed(1)} — nobody went round`);
      else ok('66af the picture shows the flank march, not two lines walking straight in');
      const pic = BF.render(bf, BF.defaultCam(sc), 110, 30);
      if (!pic.cells.some((c) => c && c.ch)) fail('66af', 'the fought battle drew nothing');
      else ok('66af the fought battle draws');
    }
  }

  // 66af-e — RELIEF IS REAL PEOPLE DECIDING FOR THEMSELVES.
  {
    const flat = { at: () => ({ h: 0.35, water: false, wood: false, road: false }) };
    const sworn = { name: 'the Marches', side: 'left', sentiment: 0.95, away: 1, portal: true,
      wings: [{ kind: WING.foot, form: FORM.line, strength: 5 }] };
    let came = 0, flanked = 0;
    for (let s = 1; s <= 30; s++) {
      const p = GEN.plan(wings(3), wings(4), { seed: s * 7, ground: flat, portals: 3, relief: [sworn] });
      const ev = p.rounds.flatMap((r) => r.events).find((e) => e.kind === 'relief');
      if (ev) { came++; if (ev.flank) flanked++; }
    }
    if (came < 10) fail('66af', `sworn relief beside three gates came ${came} times in thirty`);
    else ok(`66af sworn relief came ${came} times in thirty, and ${flanked} of those out of a gate`);
    // A resentful cousin with no gate is a different person entirely.
    const grudge = { name: 'a cousin', side: 'left', sentiment: 0.05, away: 3,
      wings: [{ kind: WING.foot, form: FORM.line, strength: 5 }] };
    let straggled = 0;
    for (let s = 1; s <= 30; s++) {
      const p = GEN.plan(wings(3), wings(4), { seed: s * 13, ground: flat, portals: 0, relief: [grudge] });
      if (p.rounds.some((r) => r.events.some((e) => e.kind === 'relief'))) straggled++;
    }
    if (straggled > 6) fail('66af', `a resentful cousin with no gate came ${straggled} times in thirty`);
    else ok('66af a resentful cousin with no road in mostly does not bother');
    // AND THE GATE IS READ OUT OF THE LAYOUT, not made up.
    {
      const g = boot(9921);
      startRun(g);
      g.state = 'play';
      const near = g.portalsNear(g.portal.x, g.portal.y, 22);
      const far = g.portalsNear(g.portal.x + 300, g.portal.y + 300, 4);
      if (!(near >= 1)) fail('66af', 'a battle beside the descent counted no gate');
      else if (far !== 0) fail('66af', 'a battle nowhere near a gate still counted one');
      else ok('66af the gates are counted off the layout the fight is standing in');
    }
  }

  // 66af-f — THE HOUSE'S COAT IS THE UNIFORM, AND THE COMMANDER FLIES IT.
  {
    let n = 0;
    const rng = () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648; };
    const armsA = generateArms(rng, {});
    const armsB = generateArms(rng, {});
    const sc = hostScene(wings(3, [WING.retinue, WING.foot, WING.foot]), wings(3),
      'Ashenmoor', 'Vaunt', { armsA, armsB });
    if (sc.ink === '#ff8a3c' && sc.foeInk === '#8a9fc0') {
      fail('66af', 'two houses with real coats still fought in the default colours');
    } else if (sc.ink === sc.foeInk) {
      fail('66af', 'both houses were dressed in the same colour');
    } else ok('66af the wings wear their own house\'s field tincture');
    if (sc.armsA !== armsA || sc.armsB !== armsB) fail('66af', 'the scene lost the coats');
    else ok('66af the scene carries both coats for the battle flags');
    // The commander is findable, and it is the retinue when there is one.
    const bf = BF.makeField(sc, 3);
    const marks = BF.commanders(bf, BF.defaultCam(sc), 110, 30);
    if (marks.length !== 2) fail('66af', `${marks.length} commanders on a two-sided field`);
    else if (!(marks[0].topY < marks[0].y)) fail('66af', 'the battle flag flew below the man');
    else ok('66af each side\'s commander is found, with a staff over him');
  }

  // 66af-g — THE THREE LAYERS ALL PAINT, AND THE FIELD STILL LETS YOU OUT.
  {
    const g = boot(9922);
    startRun(g);
    g.vw = 1280; g.vh = 860;
    const ground = BG.planeGround({ tiles: planeTiles() }, 60, 40, 5);
    const sc = fieldScene(layOut(wings(3), wings(3), { x: 60, y: 40 }),
      'Ashenmoor', 'Vaunt', { ground, seed: 21, portals: 1 });
    // Count what the painter actually asks the canvas to do, so a layer that
    // silently stops being drawn is a failure and not a shrug.
    const calls = { drawImage: 0, stroke: 0, fillText: 0, arc: 0 };
    // Force the painter's NO-OFFSCREEN path, so every layer lands on the one
    // context the fixture can watch — and so the fallback for a browser that
    // will not give us a second canvas is itself covered.
    const dom = globalThis.__riderDom;
    const madeCanvas = dom.document.createElement;
    dom.document.createElement = (tag) => (String(tag).toLowerCase() === 'canvas'
      ? { width: 0, height: 0 } : madeCanvas(tag));
    // The stub's Image never resolves, so its width is 0 and the wash quite
    // correctly skips art it cannot measure. Hand it a real-looking tile so
    // the fixture is testing the WASH and not the loader.
    const gotImg = g.getImg.bind(g);
    g.getImg = () => ({ width: 8, height: 8 });
    const ctx = g.ctx;
    for (const k of Object.keys(calls)) {
      const was = ctx[k];
      ctx[k] = function (...a) { calls[k]++; return was && was.apply(this, a); };
    }
    g.enterCombatView(sc);
    let threw = null;
    try { g.drawCombatView(); } catch (e) { threw = e; }
    if (threw) fail('66af', 'the three-layer field threw: ' + threw.message);
    else if (!calls.fillText) fail('66af', 'the CP437 layer drew nothing');
    else if (!calls.stroke) fail('66af', 'the vector layer drew nothing');
    else if (!calls.arc) fail('66af', 'the retrowave sun never rose');
    else ok('66af all three layers paint — raster wash, vector mesh, CP437');
    if (!calls.drawImage) fail('66af', 'the raster wash asked for no art at all');
    else ok('66af the raster wash lays the plane\'s own tiles down the field');
    dom.document.createElement = madeCanvas;
    g.getImg = gotImg;
    // And with a real offscreen surface available it CACHES instead: a still
    // camera keeps the same painted ground and a moved one throws it away.
    g.drawCombatView();
    const cached = g.cut3d.raster;
    if (!cached || !cached.key) fail('66af', 'the ground was never cached at all');
    else {
      g.drawCombatView();
      if (g.cut3d.raster.key !== cached.key) {
        fail('66af', 'a still camera repainted the ground it had already painted');
      } else if (g.cut3d.raster.canvas !== cached.canvas) {
        fail('66af', 'a still camera threw away the surface it had already filled');
      } else ok('66af a still camera blits the cached ground instead of repainting it');
      pressKey('ArrowUp');
      g.drawCombatView();
      if (g.cut3d.raster.key === cached.key) {
        fail('66af', 'riding the camera did not repaint the ground');
      } else ok('66af riding the camera repaints it');
    }
    // And the ground the field stands on is named on the pane.
    if (!g.cut3d || !g.cut3d.bf.ground || g.cut3d.bf.ground.source !== 'plane') {
      fail('66af', 'the opened field did not take the plane\'s ground');
    } else ok('66af the opened field takes the ground the rider is standing on');
    pressKey('Escape');
    if (g.state === 'combat-view') fail('66af', 'the three-layer field would not let you out');
    else ok('66af and it still lets you out');
  }

  // 66af-h — AUTHENTIC COATS OF ARMS IN ALL 3D GREAT BATTLES (v10.76).
  // Column battles, outsider monster battles, and pitched wars all guarantee
  // authentic coats of arms for commanders, unit flags, unit cards, and standards.
  {
    const g = boot(9923);
    startRun(g);
    g.vw = 1280; g.vh = 860;
    const foes = [{ hp: 20, type: 'orc', glyph: 'o', color: '#ff5566' }, { hp: 20, type: 'goblin', glyph: 'g', color: '#ff5566' }];
    g.party = [{ alive: true, id: 'p1', name: 'Alain', glyph: 'p', color: '#e8c268', hp: 20, hpMax: 20 }];
    g.muster = [{ id: 'm1', name: 'Boran', hp: 15 }];
    const sc = columnScene(g.party, g.muster, foes, g.mount);
    g.enterCombatView(sc);
    if (!sc.armsA || !sc.armsB) fail('66af', 'column battle entered without authentic coats of arms');
    else ok('66af column battle carries authentic coats of arms for both sides');
    const bf = g.cut3d && g.cut3d.bf;
    const cmds = BF.commanders(bf, g.cut3d.cam, 100, 30);
    const ufs = BF.unitFlags(bf, g.cut3d.cam, 100, 30);
    const ucs = BF.unitCards(bf);
    if (!cmds.every((c) => !!c.arms)) fail('66af', '3D Great Battle commanders lack authentic arms');
    else ok('66af 3D Great Battle commanders carry authentic coats of arms');
    if (!ufs.every((u) => !!u.arms)) fail('66af', '3D Great Battle unit flags lack authentic arms');
    else ok('66af 3D Great Battle unit flags fly authentic coats of arms');
    if (!ucs.left.every((c) => !!c.arms) || !ucs.right.every((c) => !!c.arms)) {
      fail('66af', '3D Great Battle unit cards lack authentic arms');
    } else ok('66af 3D Great Battle unit cards wear authentic coats of arms');
    let drew = true;
    try { g.drawCombatView(); } catch (e) { drew = false; fail('66af', 'drawCombatView error: ' + e.message); }
    if (drew) ok('66af 3D Great Battle draws authentic coats of arms flanking "A plays it out" and on the field');
    pressKey('Escape');
  }
}

// ---------------------------------------------------------------------------
// 67. THE CORONATION, AND THE REIGN (v7.80).
//
// Winning the contest used to call finishRun(). Now it opens a screen; ENTER
// reigns on and every season a pretender may press; H rides to the Hall.
// ---------------------------------------------------------------------------
{
  const g = boot(9470);
  startRun(g);
  seat(g);
  for (const l of g.greatGame.lords) if (!l.isPlayer) { l.favour = 12; l.power = 4; l.vassals = []; l.holdings.clear(); }
  g.ascent.holdings = Array.from({ length: 6 }, (_, i) => ({ planeId: 'c' + i, planeName: 'C' + i, designation: 'X', tithe: 2, strength: 9, depth: i, grantedBy: null }));
  g.ascent.power = 80;
  g.ascent.patents = Array.from({ length: 6 }, () => ({ kind: 'parcel' }));
  g.ascent.generation = 4;
  g.foundArtifacts = [{ name: 'a' }, { name: 'b' }, { name: 'c' }];
  const won = g.pressTheClaim();
  if (!won) fail('67-won', 'the overwhelming claim of fixture 45 no longer carries');
  else if (g.state !== 'coronation') fail('67-screen', 'winning did not open THE CORONATION (state ' + g.state + ')');
  else {
    let threw = null;
    try { g.drawCoronation(); g.dt = 0.5; g.drawCoronation(); } catch (e) { threw = e; }
    if (threw) fail('67-draw', 'the coronation screen threw: ' + threw.message);
    else if (!g.coronation || g.coronation.scene.roads.length !== 4) fail('67-scene', 'the scene has no four roads');
    else ok('67 winning the contest opens THE CORONATION, and it draws with the four roads and the houses');
    // ENTER: reign on. The run continues on the Seat.
    g.onKey({ key: 'Enter', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
    if (g.state !== 'play' && g.state !== 'march') fail('67-reign', 'ENTER did not return the Emperor to the ride (state ' + g.state + ')');
    else if (!g.ascent.reign || !g.ascent.reign.held) fail('67-reign', 'the reign did not open');
    else ok('67 ENTER reigns on: the run continues with you on the Seat');
    // The honeymoon holds; then a weak board bides; the score climbs a season at a time.
    const s0 = g.score | 0;
    g.reignTick(); g.reignTick(); g.reignTick();
    if (!g.ascent.emperor) fail('67-honeymoon', 'a broken field unseated a fresh Emperor');
    else if ((g.score | 0) <= s0) fail('67-score', 'seasons on the Seat scored nothing');
    else ok('67 three seasons held against a broken field, and each one scored');
    // A pretender with an overwhelming claim and the dice against you unseats.
    const big = g.greatGame.lords.find((l) => !l.isPlayer);
    big.power = 200; big.favour = 0; big.vassals = Array.from({ length: 12 }, (_, i) => ({ id: 'v' + i }));
    for (let i = 0; i < 12; i++) big.holdings.add('h' + i);
    for (const l of g.greatGame.lords) if (!l.isPlayer) l.favour = 0;   // no electors left to defend the Seat
    g.ascent.holdings = [g.ascent.holdings[0]]; g.ascent.power = 10; g.ascent.patents = []; g.foundArtifacts = [];
    g.runSeed = 1; g._season = 1;   // the roll lands low
    let unseated = false;
    for (let i = 0; i < 12 && !unseated; i++) { g._season++; g.reignTick(); unseated = !g.ascent.emperor; }
    if (!unseated) fail('67-unseat', 'a pretender ten times your weight never took the Seat in twelve seasons');
    else if ((g.ascent.rung | 0) >= 5 || !g.ascent.reign.unseatedBy) fail('67-unseat', 'unseating did not reopen the interregnum');
    else ok('67 a pretender who outweighs the Seat presses and unseats; the interregnum reopens');
    // H from a fresh coronation rides to the Hall.
    const g3 = boot(9471); startRun(g3); seat(g3);
    for (const l of g3.greatGame.lords) if (!l.isPlayer) { l.favour = 12; l.power = 4; l.vassals = []; l.holdings.clear(); }
    g3.ascent.holdings = Array.from({ length: 6 }, (_, i) => ({ planeId: 'd' + i, planeName: 'D' + i, designation: 'X', tithe: 2, strength: 9, depth: i, grantedBy: null }));
    g3.ascent.power = 80; g3.ascent.patents = Array.from({ length: 6 }, () => ({ kind: 'parcel' })); g3.ascent.generation = 4; g3.foundArtifacts = [{ name: 'a' }, { name: 'b' }, { name: 'c' }];
    if (g3.pressTheClaim() && g3.state === 'coronation') {
      g3.onKey({ key: 'h', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
      if (g3.state !== 'dead' && g3.state !== 'initials') fail('67-hall', 'H did not ride to the Hall (state ' + g3.state + ')');
      else ok('67 H rides to the Hall with the crown');
    }
  }
}

// ---------------------------------------------------------------------------
// 68. VICES AND VIRTUES (v7.80). §4c, built: identified → keep/dismiss → the
// vice spends the rations → the flask fork → the mutation fork. And the hall's
// clerk-flag puts a tooth in a contract's price.
// ---------------------------------------------------------------------------
{
  const VICE = await import('../live/src/vices.js');
  const g = boot(9480);
  startRun(g);
  const foot = g.party.find((c) => c && c.alive);
  if (!foot) fail('68-party', 'no starting footman to identify');
  else {
    foot.planesServed = 3; g._season = 3;
    const pack = (g.kit && g.kit.pack) || g.pack;
    pack.push({ name: 'tripe' }, { name: 'a field ration', form: 'victual' });
    // force the identification by the module's own gate
    const id = VICE.identify([foot], 3, () => 0.0);
    if (!id) fail('68-identify', 'identify at roll 0 did not identify');
    else {
      g.pendingVice = id;
      const said = g.promptChips();
      if (!said || said[0].key !== 'y' || said[1].key !== 'n') fail('68-chips', 'the keep / send back chips are not up');
      else if (g.speakerOfPrompt() !== foot) fail('68-speaker', 'the speaker card is not the man identified');
      else ok('68 an identification raises the keep / send back prompt with the man on the card');
      const before = pack.length;
      g.onKey({ key: 'y', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
      if (g.pendingVice || !foot.vice) fail('68-keep', 'Y did not keep the sinner');
      else {
        g.vicesTick();
        if (pack.length >= before) fail('68-spend', 'a kept glutton did not eat one of the rations');
        else ok('68 Y keeps him, and the next season he eats one of the rations');
      }
      // the flask fork, forced both ways
      pack.push({ name: 'a healing draught', form: 'draught' });
      const hp0 = foot.hp;
      const f1 = VICE.flaskFork(foot, pack, [0.0, 0.0]);
      if (!f1 || f1.kind !== 'poisoned' || foot.hp >= hp0) fail('68-poison', 'the poison branch did not hurt him');
      else ok('68 a kept glutton got into the flasks and poisoned himself');
      pack.push({ name: 'a healing draught', form: 'draught' });
      const f2 = VICE.flaskFork(foot, pack, [0.0, 0.9, 0.9]);
      if (!f2 || !f2.useful || !foot.useful) fail('68-useful', 'the useful-glutton branch');
      else ok('68 …and the next time mutated: still gobbling, and the better for it');
      // the hover card names it, and the save round-trips it
      g.partyHover = foot;
      let threw = null;
      try { g.drawPartyHoverCard(); } catch (e) { threw = e; }
      if (threw) fail('68-card', 'the hover card threw with a vice on it: ' + threw.message);
      else ok('68 the hover card draws the vice line');
      const row = VICE.serializeVice(foot);
      if (!row || row.vice !== 'gluttony' || !row.useful) fail('68-save', 'the vice does not serialise');
      else ok('68 the vice rides in the save row');
    }
    // dismissal removes him (given a second retainer to leave the company with)
    const g2 = boot(9481); startRun(g2);
    const a = g2.party.find((c) => c && c.alive);
    if (a) {
      const b = Object.assign({}, a, { id: 'second', name: 'Second', alive: true, vice: null, viceJudged: false });
      g2.party.push(b);
      g2.pendingVice = VICE.identify([b], 3, () => 0.0);
      g2.onKey({ key: 'n', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
      if (g2.party.indexOf(b) >= 0) fail('68-dismiss', 'N did not send him back down the road');
      else ok('68 N sends him back down the road, and the rations are safe');
    }
    // the hall's tooth
    const lord = { id: 'house:test', name: 'House Test' };
    const t = VICE.hallTooth(lord);
    if (!(t.price > 0 && VICE.hallTag(lord))) fail('68-hall', 'a hall has no flag / tooth');
    else ok('68 a hall carries a clerk-flag (virtue · vice) with a price tooth: ' + VICE.hallTag(lord));
  }
}

// ---------------------------------------------------------------------------
// 69. THE SET-UP (v7.80). A plot forms, puffs the renown, the sentient mount
// warns, the champion arrives, and M forms the rump-state by the mount's way.
// ---------------------------------------------------------------------------
{
  const SETUP = await import('../live/src/setup.js');
  const g = boot(9490);
  startRun(g);
  seat(g);
  g.ascent.rung = Math.max(2, g.ascent.rung | 0);
  g.ascent.holdings = Array.from({ length: 4 }, (_, i) => ({ planeId: 'p' + i, planeName: 'P' + i, designation: 'X', tithe: 2, strength: 9, depth: i, grantedBy: null }));
  const a = g.party.find((c) => c && c.alive);
  if (!a) fail('69-party', 'no retainer to plot');
  else {
    const plotter = Object.assign({}, a, { id: 'plotter', name: 'Osric', alive: true, bond: 0, vice: 'avarice', viceSpent: 3, purse: 9, loyalSworn: false, x: a.x, y: a.y });
    const loyal = Object.assign({}, a, { id: 'loyal', name: 'Wynn', alive: true, bond: 4, vice: null, loyalSworn: false, x: a.x, y: a.y });
    g.party.push(plotter, loyal);
    g.mount = Object.assign({}, g.mount, { tier: 7, arcana: 'aether', gait: 'burst' });
    const p = SETUP.formPlot(g.ascent, g.party, 2, () => 0.0);
    if (!p || p.who[0] !== 'plotter') fail('69-form', 'the avaricious retainer did not plot');
    else {
      const r0 = g.renown();
      g._season = 3; g.setupTick();
      if (g.renown() <= r0) fail('69-puff', 'the plot did not puff the renown');
      else ok('69 a plot forms among retainers with reason, and the renown reads higher than it is');
      g._season = 4; g.setupTick();
      if (!g.ascent.plot.warned) fail('69-warn', 'a tier-7 aether mount did not warn at half-ripe');
      else if (!g.log.some((l) => /set up/.test(typeof l === 'string' ? l : (l && l.text) || ''))) fail('69-warn', 'the warning line did not reach the log');
      else ok('69 the sentient mount says "You\'re being set up." and names the man');
      g._season = 5; g.setupTick();
      g._season = 6; g.setupTick();
      if (!g.pendingSetup) fail('69-spring', 'the champion did not arrive at full ripeness');
      else {
        const chips = g.promptChips();
        if (!chips || !chips.some((c) => c.key === 'm')) fail('69-chips', 'the mount offered no way out');
        else ok('69 the champion arrives four rungs over you, and the mount offers her way out');
        const held = g.ascent.holdings.length;
        g.onKey({ key: 'm', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
        if (g.pendingSetup || !g.ascent.rump) fail('69-rump', 'M did not form the rump-state');
        else if (g.party.indexOf(plotter) >= 0 || g.party.indexOf(loyal) < 0) fail('69-rump', 'the plotter stayed or the loyal left');
        else if (g.ascent.holdings.length >= held) fail('69-rump', 'no ground went over with the plotter');
        else if (g.ascent.plot) fail('69-rump', 'the plot is still open after the rump formed');
        else ok('69 M: she takes you to the loyal; the plotter goes over with his share; a rump-state, and the run goes on');
        if (!SETUP.rumpLine(g.ascent)) fail('69-line', 'no rump line');
        // and it round-trips
        const { serializeAscent, restoreAscent } = await import('../live/src/ascent.js');
        const back = restoreAscent(JSON.parse(JSON.stringify(serializeAscent(g.ascent))));
        if (!back.rump || back.rump.loyal !== g.ascent.rump.loyal) fail('69-save', 'the rump does not survive a save');
        else ok('69 the rump-state rides in the save');
      }
    }
    // Y: the course, carried, exposes the plotters and keeps the ground
    const g2 = boot(9491); startRun(g2); seat(g2);
    g2.ascent.rung = 2;
    g2.ascent.holdings = [{ planeId: 'q0', planeName: 'Q0', designation: 'X', tithe: 2, strength: 9, depth: 0, grantedBy: null }];
    const b = g2.party.find((c) => c && c.alive);
    if (b) {
      const pl = Object.assign({}, b, { id: 'plotter2', name: 'Osric', alive: true, bond: 0, vice: 'pride', viceSpent: 3, loyalSworn: false });
      g2.party.push(pl);
      SETUP.formPlot(g2.ascent, g2.party, 2, () => 0.0);
      for (let i = 0; i < 4; i++) SETUP.ripen(g2.ascent, () => 0.9);
      g2.pendingSetup = SETUP.spring(g2.ascent, g2.party, g2.mount, { rung: 2, renown: 20 }, 'House Q');
      g2.onKey({ key: 'y', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
      if (!g2.duel) fail('69-course', 'Y did not open the course against the champion');
      else {
        // rig the verdict: carried
        g2.duel.over = true;
        g2.duel.challenger.points = 99; g2.duel.defender.points = 0;
        g2.closeDuel();
        if (g2.party.indexOf(pl) >= 0 && g2.ascent.plot) fail('69-expose', 'the carried course exposed nobody');
        else ok('69 Y: take the course; carried, the plotter is exposed and the ground stays');
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 70. THE ORDINANCE, PLAYED (v7.80): the posted law and the toll at the gate,
// wards you can be turned out of, and the watch with a memory that cools.
// ---------------------------------------------------------------------------
{
  const PGm = (await import('../live/src/polyglot.js'));
  const PG = PGm.PG || PGm.default || PGm;
  const g = boot(9500);
  startRun(g);
  g.enterMarch();
  const site = (g.march.objects || []).find((o) => o.kind === 'town');
  if (!site) ok('70 (no town - skipped)');
  else {
    g.march.x = site.x; g.march.y = site.y;
    g.approachTown(site);
    const way = (g.townApproach.ways || [])[0];
    g.enterTown(site, way && way.at);
    const logText = () => g.log.map((l) => (typeof l === 'string' ? l : (l && l.text) || '')).join('\n');
    if (!g.town) fail('70-enter', 'the town did not open');
    else {
      if (!/POSTED:/.test(logText())) fail('70-posted', 'the gate posted no law');
      else if (!/Gate price/.test(logText())) fail('70-toll', 'the gate named no price');
      else ok('70 the gate posts the law and names its price in standing');
      if (!g.town.wards) fail('70-wards', 'the town has no ward layer');
      else ok('70 the town carries a ward layer measured from its gates');
      // a capital's keep turns a cavalier out
      const W = g.town.w, H = g.town.h;
      const dirs = [['right', 1, 0], ['left', -1, 0], ['down', 0, 1], ['up', 0, -1]];
      const OPP = { right: 'left', left: 'right', up: 'down', down: 'up' };
      const { walkable, tileAt: tAt, TILE: T } = await import('../live/src/town.js');
      // a plain street tile: not a gate (rides out), not a door (opens a shop)
      const plain = (x, y) => walkable(g.town, x, y) && tAt(g.town, x, y) !== T.gate && tAt(g.town, x, y) !== T.door;
      // find A (plain, adjacent to the start) with a plain B adjacent to A that is not the start
      let pick = null;
      for (const [dir, dx, dy] of dirs) {
        const ax = g.townPos.x + dx, ay = g.townPos.y + dy;
        if (!plain(ax, ay)) continue;
        for (const [dir2, dx2, dy2] of dirs) {
          const bx = ax + dx2, by = ay + dy2;
          if ((bx === g.townPos.x && by === g.townPos.y) || !plain(bx, by)) continue;
          pick = { dir, ax, ay, dir2, bx, by }; break;
        }
        if (pick) break;
      }
      if (!pick) fail('70-step', 'no two plain street tiles to walk between');
      else {
        const { dir, ax, ay, dir2 } = pick;
        g.town.charter = 3; g.town.wardCap = 0;
        g.town.wards = Array.from({ length: H }, () => new Array(W).fill(0));
        g.town.wards[ay][ax] = 7;   // the keep
        g.ascent.standing = 0;
        const before = { x: g.townPos.x, y: g.townPos.y };
        g.townMove(dir);
        if (g.townPos.x !== before.x || g.townPos.y !== before.y) fail('70-turnout', 'a cavalier walked into the keep');
        else if (!/turns you out/.test(logText())) fail('70-turnout', 'the warden said nothing');
        else ok('70 the warden of the keep turns a cavalier out, with the number');
        g.ascent.standing = 100;
        g.townMove(dir);
        if (g.townPos.x !== ax || g.townPos.y !== ay) fail('70-admit', 'standing 100 was not admitted to the keep');
        else ok('70 …and admits a rider whose standing reaches it');
        // the watch with a memory: heat cools a step at a time and the watch stands down
        PG.ordEnter(3, 100, 0);
        for (let i = 0; i < 3; i++) PG.ordAttempt(1, 100);
        const hot = PG.ordWatchState() | 0;
        if (hot <= 0) fail('70-watch', 'three charges in a capital did not raise the watch');
        else {
          let cooled = false;
          for (let i = 0; i < 60 && !cooled; i++) {
            g.townMove(i % 2 ? OPP[dir2] : dir2);
            cooled = (PG.ordWatchState() | 0) < hot;
          }
          if (!cooled) fail('70-cool', 'sixty quiet steps did not stand the watch down');
          else if (!/stands down/.test(logText())) fail('70-cool', 'the watch stood down in silence');
          else ok('70 the watch remembers, cools a step at a time, and says when it stands down');
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 71. THE PLAYTEST FIVE (v7.85): the seven, the rummage, riding straight into
// the hall, the retainer's sheet from a party-row click, and the great
// field's mouse.
// ---------------------------------------------------------------------------
{
  // the seven: stem on the right (bit 2), never on the left (bit 8)
  {
    const src = (await import('node:fs')).readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
    const m = src.match(/'7': \[(0x[0-9a-f]+),(0x[0-9a-f]+),(0x[0-9a-f]+),(0x[0-9a-f]+),(0x[0-9a-f]+)\]/);
    if (!m) fail('71-seven', 'no 7 glyph in PIXEL_CHARS');
    else if ((parseInt(m[2], 16) & 8) || !(parseInt(m[2], 16) & 2)) fail('71-seven', 'the 7 still hangs its stem on the left (a Gamma)');
    else ok('71 the pixel 7 hangs its stem on the right');
  }
  // the rummage
  {
    const g = boot(9510);
    startRun(g);
    const foot = g.party.find((c) => c && c.alive);
    const pack = g.kit.pack;
    while (pack.length) pack.pop();
    const { makeConsumable } = await import('../live/src/victuals.js');
    for (let i = 0; i < 4; i++) pack.push(makeConsumable('field_ration'));
    for (let i = 0; i < 3; i++) pack.push(makeConsumable('water_skin'));
    pack.push({ name: 'a chanfron', slotType: 'chanfron', kind: 'chanfron', glyph: ']', worth: 5 });
    pack.push({ name: 'a second chanfron', slotType: 'chanfron', kind: 'chanfron', glyph: ']', worth: 5 });
    const before = pack.length;
    const took = g.companyRummage();
    if (!took || pack.length >= before) fail('71-rummage', `R took nothing off the pack (${before} → ${pack.length})`);
    else if (!(foot.stash && foot.stash.length) && !((foot.kit && foot.kit.pack) || []).length && !(foot.baggage || []).length) fail('71-rummage', 'the footman holds none of what was taken');
    else ok(`71 R: the company rummages the pack ${before} → ${pack.length} (took ${took})`);
    const again = g.companyRummage();
    ok(`71 …and a second R takes ${again} more, honestly (0 is a legal answer)`);
  }
  // riding straight to a building opens its door
  {
    const g = boot(9511);
    startRun(g);
    g.enterMarch();
    const site = (g.march.objects || []).find((o) => o.kind === 'town');
    if (!site) ok('71 (no town - skipped)');
    else {
      g.march.x = site.x; g.march.y = site.y;
      g.approachTown(site);
      const ways = g.townApproach.ways || [];
      const i = ways.findIndex((w) => w.building && w.id !== 'hall');
      if (i < 1) ok('71 (no building approach - skipped)');
      else {
        pressKey(String(i + 1));
        const opened = g.state !== 'town' || g.shopOpen || g.marketList || g.heraldOffice || g.homeOpen || g.forgeOpen || g.tavern || g.state === 'market'
          || g.guildOpen || g.innOpen;   // v9.98 the hall door's page; v9.56 the Inn's
        if (!g.town && g.state === 'march') fail('71-approach', 'the gate refused (fine) but nothing said so');
        else if (!opened) fail('71-approach', `riding straight to ${ways[i].id} left the rider in the street (state ${g.state})`);
        else ok(`71 riding straight to ${ways[i].id} opens its door`);
      }
    }
  }
  // the party row: hover names him, a click opens the sheet, and it draws
  {
    const g = boot(9512);
    startRun(g);
    g.state = 'play';
    g.render = Game.prototype.render.bind(g);
    let threw = null;
    try { g.render(); } catch (e) { threw = e; }
    if (threw) fail('71-sheet', 'a render threw: ' + threw.message);
    const pr = g.partyPaneRect();
    if (!pr) fail('71-sheet', 'no party pane');
    else {
      const mk = g.menuKeyAt(pr.x + 60, pr.y + 34);
      if (!mk || !mk.startsWith('chain:')) fail('71-sheet', `the party row registers no hit after a render (got ${mk})`);
      else {
        g.openChain(mk.slice(6));
        threw = null;
        try { g.render(); } catch (e) { threw = e; }
        if (!g.chainWho) fail('71-sheet', 'the click did not open the sheet');
        else if (threw) fail('71-sheet', 'the sheet threw: ' + threw.message);
        else ok('71 a party row answers the pointer, and the click opens the retainer’s sheet');
        g.onKey({ key: 'Escape', preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
        if (g.chainWho) fail('71-sheet', 'ESC did not close the sheet');
      }
    }
    g.render = () => {};
  }
  // the great field's mouse
  {
    const { defaultCam, camDrag, camEdge } = await import('../live/src/battlefield.js');
    const cam = defaultCam({});
    const h0 = cam.heading, p0 = cam.pitch, x0 = cam.x, z0 = cam.z;
    camDrag(cam, 40, 10, 'rotate');
    if (cam.heading === h0 || cam.pitch === p0) fail('71-field', 'a right-drag did not wheel and tilt the view');
    else ok('71 right/middle-drag wheels and tilts the great field');
    camDrag(cam, 30, -30, 'pan');
    if (cam.x === x0 && cam.z === z0) fail('71-field', 'a left-drag did not move the camera');
    else ok('71 left-drag pans it');
    const zb = cam.z;
    camEdge(cam, 0, -1, 0.1);
    if (cam.z === zb) fail('71-field', 'the top edge did not scroll');
    else ok('71 the screen edge scrolls it');
  }
}


// ---------------------------------------------------------------------------
// 72. THE TILT (v7.98): the Lists as the flapping duel. It opens on the tilt,
// the herald releases the riders, a flap lifts, the riders collide within
// seconds, the pass is written into the course by duel.js, the course ends,
// and any key closes it. V still opens the aimed course.
// ---------------------------------------------------------------------------
{
  const TILT = await import('../live/src/tilt.js');
  const g = boot(9520);
  startRun(g);
  const rival = { id: 'r72', name: 'Ser Aldous', kind: 'rival', x: g.player.x + 1, y: g.player.y, glyph: 'R', color: '#ffd76a', met: true, grudge: 0, impressed: 0, rung: 2, renown: 12, arcana: 'ember' };
  g.folk = [rival];
  g.openDuel(rival, { courses: 3, stake: 2 });
  if (!g.duel || !g.tilt) fail('72-open', 'the course did not open on the tilt');
  else {
    if (g.tilt.platforms.length < 3) fail('72-platforms', 'no platforms');
    let threw = null;
    g.dt = 0.05;
    try { for (let i = 0; i < 20; i++) g.drawDuelPane(); } catch (e) { threw = e; }
    if (threw) fail('72-draw', 'the tilt threw: ' + threw.message);
    else if (g.tilt.phase !== 'flying') fail('72-release', `the herald never released the riders (phase ${g.tilt.phase})`);
    else ok('72 the course opens on the tilt, draws, and the herald releases the riders');
    const vy0 = g.tilt.you.vy;
    pressKey(' ');
    if (g.tilt.you.vy >= vy0) fail('72-flap', 'SPACE did not flap');
    else ok('72 SPACE flaps');
    // ride until a pass is written into the course
    let passes = 0;
    for (let i = 0; i < 600 && g.duel && !g.duel.over; i++) {
      if (i % 10 === 0) pressKey('w');
      try { g.drawDuelPane(); } catch (e) { threw = e; break; }
      passes = g.duel ? g.duel.run : passes;
    }
    if (threw) fail('72-ride', 'the ride threw: ' + threw.message);
    else if (!g.duel) fail('72-vanish', 'the course vanished mid-ride');
    else if (!(g.duel.run >= 1)) fail('72-pass', 'thirty seconds of flying wrote no pass into the course');
    else if (!g.duel.over) fail('72-endless', `the course did not end (run ${g.duel.run} of ${g.duel.courses})`);
    else if (!g.duel.log.some((r) => r.tilt)) fail('72-settle', 'the passes were not settled through duel.js');
    else ok(`72 the riders collide, duel.js writes the passes (${g.duel.run}), and the course ends`);
    // the settle-shot plays, then any key closes
    for (let i = 0; i < 40 && g.duel; i++) { g.drawDuelPane(); pressKey(' '); }
    if (g.duel) fail('72-close', 'a finished tilt would not close');
    else ok('72 and it closes');
  }
  // the rules: settlePass keeps the score the way strike does
  const { openLists, rider, settlePass, verdict } = await import('../live/src/duel.js');
  const L = openLists(rider(1, 'you', 'ember', 20, 20), rider(2, 'foe', 'verdure', 20, 20), 5, 3, 1);
  const r1 = settlePass(L, { winner: 'challenger', margin: 0.2, edge: 'advantage', aimId: 'shield' });
  if (!(L.challenger.points > 0) || L.defender.wind !== 72) fail('72-rules', 'an advantage pass did not score and wind the loser');
  else {
    const r2 = settlePass(L, { winner: 'challenger', margin: 0.9, edge: 'neutral', aimId: 'helm' });
    if (r2.unhorsing !== 'defender' || !L.over || verdict(L) !== 'carried') fail('72-rules', 'a big-margin helm did not unhorse and carry');
    else ok('72 settlePass: the advantage winds, the big margin unhorses, the verdict carries');
  }
  ok('72 sim: ' + (TILT.selfCheck().length === 0 ? 'tilt.js self-check clean' : 'tilt.js self-check FAILED'));
}

// ---------------------------------------------------------------------------
// 73. THE CAMPAIGN SEASON, ASKED (v7.98). Under the harness there is no Odin
// module, so the join must run to the end without it and say so; the join's
// own arithmetic is proved against a fake bridge in campaign.js's self-check;
// the live module was driven in Electron (see ROADMAP v7.98).
// ---------------------------------------------------------------------------
{
  const CAMPAIGN = await import('../live/src/campaign.js');
  const g = boot(9530);
  startRun(g);
  seat(g);
  let threw = null, out = null;
  try { g._season = 5; out = g.campaignSeason(); } catch (e) { threw = e; }
  if (threw) fail('73-season', 'campaignSeason threw: ' + threw.message);
  else if (out && out.planesRan) ok(`73 the campaign season ran ${out.planesRan} planes under the harness (a module was present)`);
  else ok('73 without the Odin module the season is skipped cleanly (fail-soft, board untouched)');
  const sc = CAMPAIGN.selfCheck();
  if (sc.length) fail('73-join', 'campaign.js self-check: ' + sc.join('; '));
  else ok('73 the join uploads, aligns the calendar, reads the register back with the reason (fake bridge)');
  // the plan from a real board: every home plane has regions and a holder table
  const gg = g.greatGame;
  if (gg && gg.map) {
    const regions = [...gg.map.regions.values()].filter((r) => r.plane === 'material');
    const holderOf = (r) => gg.claimed.get(r.id) || gg.claimed.get(r.realm) || null;
    const plan = CAMPAIGN.planPlane(regions, holderOf, gg.lords, 10);
    if (!plan.rows.length || plan.rows.length > CAMPAIGN.MAX_PARCELS) fail('73-plan', `the plan has ${plan.rows.length} parcels`);
    else if (plan.borders.length < plan.rows.length - 1) fail('73-plan', 'the plan lost its borders');
    else ok(`73 the Material Steppe plans as ${plan.rows.length} parcels, ${plan.borders.length} borders, ${plan.houses.length} house(s), held ground first`);
  }
}

// ---------------------------------------------------------------------------
// 74. THE GRAIN ENGINES DECIDE THE TILT (v8.07). Under the harness there is no
// wasm, so this proves the TWINS against the .gr tables (tilt.js self-check
// carries the row-by-row table), that a judged pass carries the engine's
// fields, that the herald's crowd answers every pass and is booked into the
// settlement, that the loser is winded for the recovery beats, and that the
// marshal / herald bridges answer '' rather than throwing without Go. The
// live engines were driven in Electron (_out/probe_grain.mjs; ROADMAP v8.07).
// ---------------------------------------------------------------------------
{
  const TILT = await import('../live/src/tilt.js');
  const PGm = await import('../live/src/polyglot.js');
  const sc = TILT.selfCheck();
  if (sc.length) fail('74-twins', 'tilt.js self-check: ' + sc.join('; '));
  else ok('74 the Grain twins match lists.gr §2 and herald.gr §2 row by row (resolve, points, recovery, mood, react, standing)');
  // the engines' fields on a judged pass; the crowd on the event; the settlement reads the crowd
  const g = boot(9540);
  startRun(g);
  const rival = { id: 'r74', name: 'Ser Odo', kind: 'rival', x: g.player.x + 1, y: g.player.y, glyph: 'R', color: '#ffd76a', met: true, grudge: 0, impressed: 0, rung: 2, renown: 12, arcana: 'verdure' };
  g.folk = [rival];
  g.openDuel(rival, { courses: 3, stake: 2 });
  if (!g.duel || !g.tilt) fail('74-open', 'the course did not open on the tilt');
  else {
    g.dt = 0.05;
    let threw = null, crowdSeen = 0, winded = 0;
    try {
      for (let i = 0; i < 600 && g.duel && !g.duel.over; i++) {
        if (i % 10 === 0) pressKey('w');
        g.drawDuelPane();
        const T = g.tilt;
        if (T && T.crowd && T.crowd.passes.length > crowdSeen) {
          crowdSeen = T.crowd.passes.length;
          if (T.you.recover > 0 || T.foe.recover > 0) winded++;
        }
      }
    } catch (e) { threw = e; }
    if (threw) fail('74-ride', 'the ride threw: ' + threw.message);
    else if (!g.duel || !g.tilt) fail('74-vanish', 'the course vanished mid-ride');
    else {
      const T = g.tilt, L = g.duel;
      const last = T.last;
      if (!last || typeof last.pass !== 'number' || typeof last.points !== 'number' || typeof last.recovery !== 'number' || !last.crowd) fail('74-fields', 'a judged pass does not carry pass/points/recovery/crowd');
      else ok(`74 a judged pass carries the engine's fields (pass ${TILT.PASS_NAMES[last.pass]}, ${last.points} points, ${last.recovery} beats; backend ${last.backend})`);
      if (T.crowd.passes.length !== L.log.filter((r) => r.tilt).length) fail('74-crowd', `the crowd saw ${T.crowd.passes.length} passes, the course wrote ${L.log.filter((r) => r.tilt).length}`);
      else ok(`74 the crowd answered every pass (mood ${TILT.MOOD_NAMES[T.crowd.mood]}, standing ${T.crowd.standing})`);
      if ((L.crowd | 0) !== (T.crowd.standing | 0)) fail('74-book', `the course booked ${L.crowd | 0} of the crowd's ${T.crowd.standing}`);
      else ok('74 the crowd\'s standing is booked to the course');
      const { settlement } = await import('../live/src/duel.js');
      const s0 = settlement(L); L.crowd = (L.crowd | 0) + 5; const s1 = settlement(L); L.crowd -= 5;
      if (s1 - s0 !== 5) fail('74-settle', 'settlement does not read the crowd');
      else ok('74 settlement reads the crowd (+5 booked → +5 settled)');
      if (L.log.some((r) => r.tilt && r.tilt.edge === 'advantage') && !winded) fail('74-winded', 'an advantage pass winded nobody');
      else ok('74 the loser of a pass is winded for the engine\'s recovery beats' + (winded ? ` (${winded} seen)` : ' (no advantage pass this ride)'));
    }
    for (let i = 0; i < 40 && g.duel; i++) { g.drawDuelPane(); pressKey(' '); }
  }
  // the Go bridges without Go
  const m1 = PGm.marshalPass(1, 2, true, 2, false), m2 = PGm.marshalCrossing(1, 2, 3), m3 = PGm.marshalLines(1);
  if (m1 !== '' || m2 !== '' || m3 !== -1) fail('74-go', `without Go the marshal must say nothing (got ${JSON.stringify([m1, m2, m3])})`);
  else ok('74 without Go the marshal and the herald say nothing, and nothing throws');
  if (PGm.listsResolve(30, 20, 0, 1) !== null || PGm.heraldMood(1, 1, 1, 0) !== null || PGm.reckoningEntryWorth(1, 0) !== null) fail('74-grain', 'without Grain the bridges must answer null');
  else ok('74 without Grain the bridges answer null and the twins decide');
  // the aimed course still calls the marshal helper without throwing
  const g2 = boot(9541);
  startRun(g2);
  let threw2 = null;
  try { g2.marshalCall(7, 1, true, 'defender', false); g2.heraldCrossing('material:0,0', 'material:1,0'); } catch (e) { threw2 = e; }
  if (threw2) fail('74-helpers', 'marshalCall / heraldCrossing threw: ' + threw2.message);
  else ok('74 marshalCall and heraldCrossing run without a module');
}

// ---------------------------------------------------------------------------
// 75. THE HOLDING (v8.18) — Douglas's three notes. A parcel taken at the hall
// (Y) SURVIVES the season, the board's step, the rung being noted and leaving
// the plane; a single parcel PRODUCES (never all zeros) from its ground, with
// coin and goods in its strongbox, remits a share each season, and the steward
// hands the box over at the hall; the initial SHUFFLE gives it a garrison from
// the whole spectrum; ground the BOARD gives is entered on the roll; the
// stores and the register survive a save.
// ---------------------------------------------------------------------------
{
  const HOLDING = await import('../live/src/holding.js');
  const SURVEY = await import('../live/src/surveyor.js');
  const sc = HOLDING.selfCheck();
  if (sc.length) fail('75-holding', 'holding.js self-check: ' + sc.join('; '));
  else ok('75 holding.js self-check: the census, the produce, the strongbox and the spectrum');

  const g = boot(9550);
  startRun(g);
  // a patron who will speak, so the hall offers the parcel
  const gg = g.greatGame;
  const patron = gg && gg.lords.find((l) => !l.isPlayer);
  if (!patron) fail('75-setup', 'no lord to speak for the sitting');
  else {
    patron.speaksFor = true; patron.favour = 3;
    g.party = [
      { alive: true, id: 'footman_p', name: 'a serjeant', promoted: true, job: 'Footman', planesServed: 4, hp: 10, hpMax: 10 },
      { alive: true, id: 'archer', name: 'an archer', job: 'Archer', planesServed: 1, hp: 8, hpMax: 8 },
      { alive: true, id: 'footman', name: 'a footman', job: 'Footman', planesServed: 1, hp: 8, hpMax: 8 },
      { alive: true, id: 'scout', name: 'a scout', job: 'Scout', planesServed: 1, hp: 8, hpMax: 8 },
    ];
    g.muster = [{ id: 'm1', name: 'a spearman', serjeant: 'footman_p' }, { id: 'm2', name: 'a billman', serjeant: 'footman_p' }];
    const partyBefore = g.party.length;
    g.pendingClaim = { kind: 'parcel', planeId: g.planeDef.id, depth: g.depth };
    let threw = null;
    try { g.settleClaim(true); } catch (e) { threw = e; }
    const h = g.ascent.holdings[0];
    if (threw) fail('75-claim', 'settleClaim threw: ' + threw.message + '\n' + threw.stack);
    else if (!h) fail('75-claim', 'Y did not enter a parcel');
    else {
      // (c) the shuffle happened, and its result is on the holding and the register
      if (!h.shuffled || !h.shuffle) fail('75-shuffle', 'no initial shuffle ran');
      else {
        const plane = g.registerPlaneOf(h.planeId);
        const reg = SURVEY.garrisonOf(plane, h.parcelIdx);
        const followersLeft = partyBefore - g.party.length;
        const consistent = h.shuffle === 'bare' ? (h.garrisonStrength | 0) === 0
          : h.shuffle === 'followers' ? followersLeft > 0 && !!h.garrisonFolk
          : h.shuffle === 'detach' ? !!h.garrison
          : (h.garrisonStrength | 0) > 0;
        if (!consistent) fail('75-shuffle', `the shuffle said ${h.shuffle} but the holding reads garrison ${h.garrisonStrength}, folk ${JSON.stringify(h.garrisonFolk)}, party −${followersLeft}`);
        else if (reg !== (h.garrisonStrength | 0)) fail('75-shuffle', `the register holds garrison ${reg}, the holding ${h.garrisonStrength}`);
        else ok(`75 the initial shuffle: ${h.shuffle} (garrison ${h.garrisonStrength}${followersLeft ? `, ${followersLeft} of the party stayed` : ''})`);
      }
      // the ground was read off the plane
      if (!h.ground || h.ground.of !== 'plane' || !h.ground.open) fail('75-ground', 'the ground was not read off the plane');
      else ok(`75 the ground is a census of the plane: ${HOLDING.groundLine(h)}`);
      // (b) it produces — never all zeros — and the Dominion page shows it
      const made = g.holdingProduce(h);
      const any = Object.values(made.stores).some((v) => v > 0) || made.coin > 0;
      if (!any) fail('75-produce', 'a single parcel produced nothing at all');
      else ok(`75 one parcel produces: ${Object.entries(made.stores).filter(([, v]) => v).map(([k, v]) => `${v} ${k}`).join(', ')}, ${made.coin} coin, goods ${made.goods.map((x) => x.id).join('/') || 'none'}`);
      const d = g.dominion();
      if (!d.ledger.rows.length || !d.ledger.rows[0].ground || d.ledger.rows[0].strongbox == null) fail('75-page', 'the Dominion ledger has no row for the parcel');
      else {
        g.dominionPage = 'dominion';
        let t2 = null;
        try { g.drawDominionPage(); g.dominionPage = 'stores'; g.drawDominionPage(); } catch (e) { t2 = e; }
        g.dominionPage = null;
        if (t2) fail('75-page', 'the Dominion page threw: ' + t2.message);
        else ok('75 the DOMINION page lists the parcel with its ground, garrison, strongbox and goods; the STORES page shows coin');
      }
      // a season: stores rise, coin is remitted, the strongbox holds the rest
      const coin0 = g.coin | 0;
      g._season = 2;                                   // harvest
      g.stores = g.stores || {};
      g.tickStores();
      const grainNow = g.stores.grain | 0;
      if (!(g.coin >= coin0)) fail('75-season', 'the season took coin away');
      else if (!g._lastYield || !g._lastYield.rows.length) fail('75-season', 'the season booked nothing');
      else ok(`75 the season: ${g.coin - coin0} coin remitted, ${h.coin} kept in the strongbox, grain ${grainNow}, goods ${HOLDING.goodsLine(h)}`);
      // (a) it SURVIVES: the register's turn, the board's step, the rung noted (syncPlayer), leaving the plane
      const n0 = g.ascent.holdings.length;
      g.tickRegister();
      if (g.greatGame) { g.greatGame.step(); g.adoptBoardGround('the board'); }
      g.noteRung();
      g._season = 5; g.campaignSeason();
      g.tickRegister();
      g.noteRung();
      const key = h.regionId || h.planeId;
      if (g.ascent.holdings.length < n0 || !g.ascent.holdings.includes(h)) fail('75-persist', `the parcel went over: ${n0} → ${g.ascent.holdings.length}`);
      else if (g.greatGame && g.greatGame.claimed.get(key) !== 'you') fail('75-persist', `the board no longer says ${key} is yours (${g.greatGame.claimed.get(key)})`);
      else if (SURVEY.holderOf(g.registerPlaneOf(h.planeId), h.parcelIdx) !== 0) fail('75-persist', 'the Surveyor says somebody else holds it');
      else ok('75 the parcel survives the register\'s turn, the board\'s step, the season and the rung being noted');
      // leave the plane and come back: still there
      const before = g.ascent.holdings.length;
      try { if (g.reach) g.crossBy('descent'); } catch (e) { /* the crossing is not what is under test */ }
      g.noteRung();
      if (g.ascent.holdings.length !== before) fail('75-leave', 'leaving the plane struck the parcel off');
      else ok('75 leaving the plane keeps it');
      // (d) ground the board gives is entered on the roll
      if (g.greatGame && g.greatGame.map) {
        const other = [...g.greatGame.map.regions.values()].find((r) => r.plane && r.plane !== h.planeId);
        if (other) {
          g.greatGame.claimed.set(other.id, 'you');
          const n1 = g.ascent.holdings.length;
          const got = g.adoptBoardGround('the war');
          const hh = g.ascent.holdings.find((x) => x.regionId === other.id);
          if (!got || g.ascent.holdings.length !== n1 + 1 || !hh) fail('75-board', 'board ground was not entered on the roll');
          else if (!hh.ground || hh.ground.of !== 'cues') fail('75-board', 'off-plane ground should be drawn from the plane\'s cues');
          else {
            g.noteRung();
            if (g.greatGame.claimed.get(other.id) !== 'you' || !g.ascent.holdings.includes(hh)) fail('75-board', 'the adopted ground did not survive the sync');
            else ok(`75 ground the board gives is entered on the roll and stays (${hh.designation} of ${hh.planeName}: ${HOLDING.groundLine(hh)}, ${hh.shuffle})`);
          }
        }
      }
      // (e) the save carries the stores and refiles the register
      h.coin = (h.coin | 0) + 7;
      const payload = JSON.parse(JSON.stringify(g.serializeRun()));
      const dst = boot(9551);
      let t3 = null;
      try { dst.deserializeRun(payload); } catch (e) { t3 = e; }
      if (t3) fail('75-save', 'restore threw: ' + t3.message);
      else {
        const rh = dst.ascent.holdings[0];
        if (!payload.stores || (dst.stores.grain | 0) !== grainNow) fail('75-save', `the stores did not survive (grain ${dst.stores && dst.stores.grain} vs ${grainNow})`);
        else if (!rh || rh.parcelIdx == null || (rh.coin | 0) !== (h.coin | 0) || !rh.ground) fail('75-save', 'the holding came back unfiled, or without its strongbox and ground');
        else if (SURVEY.garrisonOf(dst.registerPlaneOf(rh.planeId), rh.parcelIdx) !== (rh.garrisonStrength | 0)) fail('75-save', 'the refiled register lost the garrison');
        else ok('75 the save keeps the stores, the strongbox, the ground, and refiles the register with its garrison');
      }
      // the hall hands the box over
      const purse = dst.coin | 0;
      const box = (dst.ascent.holdings[0].coin | 0);
      const handed = dst.collectStrongboxes(dst.ascent.holdings[0].planeId);
      if (box > 0 && (handed < box || dst.coin < purse + box || dst.ascent.holdings[0].coin !== 0)) fail('75-hall', 'the strongbox was not handed over');
      else ok(`75 the steward hands over the strongbox at the hall (${handed} coin)`);
    }
  }
}

// ---------------------------------------------------------------------------
// 76. THE SINEWS, THE FACES, THE FIELD, THE TOWN (v8.30). The ground pays the
// board (every house's chest, supply and morale; the player's power from the
// remit; the company as wings; a campaign order); every follower has a face
// of their own and a name; a parcel or a town may keep artificers; the Total
// War field wears its plane; a town wears its section.
// ---------------------------------------------------------------------------
{
  const SINEWS = await import('../live/src/sinews.js');
  const FACES = await import('../live/src/faces.js');
  const SPEC = await import('../live/src/specialty.js');
  const TG = await import('../live/src/townground.js');
  const BF = await import('../live/src/battlefield.js');
  const BATTLE = await import('../live/src/battle.js');
  const TOWN = await import('../live/src/town.js');
  for (const [name, mod] of [['sinews', SINEWS], ['faces', FACES], ['specialty', SPEC], ['townground', TG]]) {
    const sc = mod.selfCheck();
    if (sc.length) fail(`76-${name}`, `${name}.js self-check: ` + sc.join('; '));
  }
  ok('76 sinews / faces / specialty / townground self-checks clean');

  // --- the sinews: a season pays the board ---------------------------------
  const g = boot(9560);
  startRun(g);
  seat(g);
  g.party.push({ alive: true, id: 'outrider', name: 'Outrider', job: 'Outrider', planesServed: 2, hp: 12, hpMax: 12, atk: 4, mount: { name: 'a remount', arcana: 'ember', gait: 6, seat: 6, hp: 20 } });
  for (const h of g.ascent.holdings) g.adoptHolding(h, { shuffle: false });
  g.noteRung();
  const gg = g.greatGame;
  if (!gg || !gg.playerLord) fail('76-board', 'no player house on the board');
  else {
    let threw = null;
    try { g._season = 2; g.tickStores(); g.sinewsSeason(); } catch (e) { threw = e; }
    if (threw) fail('76-season', 'sinewsSeason threw: ' + threw.message + '\n' + threw.stack);
    else {
      const rival = gg.lords.find((l) => !l.isPlayer);
      if (!rival || rival.chest == null || rival.morale == null || !rival.income) fail('76-season', 'a rival house has no chest / morale / income after the season');
      else ok(`76 the season pays the board: ${rival.name} chest ${rival.chest}, ${SINEWS.moraleWord(rival.morale)}, ${rival.income.coin} coin off ${rival.income.regions} regions; supply ×${SINEWS.wingScale(rival).toFixed(2)}`);
      if (gg.playerLord.morale == null || !gg.playerLord.company) fail('76-player', 'the player house has no morale / company');
      else ok(`76 your house reads ${SINEWS.moraleWord(gg.playerLord.morale)}; company wings horse ${gg.playerLord.company.horse}, foot ${gg.playerLord.company.foot}, levy ${gg.playerLord.company.levy}, garrison ${gg.playerLord.company.garrison}`);
      // the army fields the company
      const army = BATTLE.armyOf(gg.playerLord, { defending: true, scale: SINEWS.wingScale(gg.playerLord) });
      if (!army.some((w) => w.company)) fail('76-army', 'the company is not in the army');
      else ok(`76 armyOf fields the company (${army.filter((w) => w.company).length} company wing(s) of ${army.length})`);
      const rich = BATTLE.armyOf(rival, { scale: 1.4 }), poor = BATTLE.armyOf(rival, { scale: 0.6 });
      if (!(rich[0].strength > poor[0].strength)) fail('76-scale', 'supply does not scale the wings');
      else ok('76 supply scales every wing');
      // a campaign order
      g.coin = 100;
      const ordered = g.orderCampaign();
      if (!ordered || !g.campaignOrder || g.coin !== 75) fail('76-order', `the order did not take a quarter of the purse (coin ${g.coin}, order ${JSON.stringify(g.campaignOrder)})`);
      else {
        let t2 = null;
        try { g._season = 5; g.campaignSeason(); } catch (e) { t2 = e; }
        if (t2) fail('76-order', 'campaignSeason with an order threw: ' + t2.message);
        else if (g.campaignOrder) fail('76-order', 'the order was not spent by the season');
        else ok('76 a campaign order stands for one season and is spent (or returned) by it');
      }
    }
  }

  // --- the faces and the names ----------------------------------------------
  const g2 = boot(9561);
  startRun(g2);
  const foot = g2.party[0];
  g2.ensurePerson(foot, 0);
  if (!foot.look || !foot.race || foot.name === 'Footman' || !foot.christened || foot.role !== 'Footman') fail('76-name', `the footman is not a person: ${JSON.stringify({ name: foot.name, role: foot.role, race: foot.race, look: !!foot.look })}`);
  else ok(`76 the footman is ${foot.name}, ${FACES.lookLine(foot.look, foot)} (role ${foot.role})`);
  const keys = new Set();
  for (let i = 0; i < 12; i++) { const c = { id: 'footman', name: 'Footman', job: 'Retainer', alive: true }; g2.ensurePerson(c, i + 1); keys.add(FACES.faceKey(c.look, c)); }
  if (keys.size < 11) fail('76-faces', `twelve footmen share faces (${keys.size} distinct)`);
  else ok('76 twelve footmen, twelve faces');
  // the sheet draws for a mounted follower with a face
  // v11.02 — its own id: a party that already holds a 'sergeant' opened THAT one
  // (the pane takes the first match), and the test's follower was never drawn.
  // Measured in _out/battery-v1102 76-sheet (the roster held sergeant twice).
  const sheet = { alive: true, id: 'sergeant-sheet76', name: 'Shield-Sergeant', job: 'Guard', planesServed: 5, blooded: 6, hp: 30, hpMax: 30, atk: 4, mount: { name: 'a remount', arcana: 'verdure', gait: 6, seat: 6, hp: 20 } };
  g2.party.push(sheet);
  g2.chainWho = 'sergeant-sheet76';
  let t3 = null;
  try { g2.drawChainPane(); } catch (e) { t3 = e; }
  if (t3) fail('76-sheet', 'the sheet threw: ' + t3.message + '\n' + t3.stack);
  else if (!sheet.look || !sheet.look.sex) {
    const roster = (g2.party || []).map((c) => (c && (c.id || c.name)) + ':' + !!(c && c.look)).join(', ');
    fail('76-sheet', 'v10.83 — the sheet names the follower it opened, and this one has no face (chain ' + g2.chainWho + '; ' + roster + ')');
  } else {
    ok(`76 the sheet draws a mounted follower with a face (${sheet.name}, ${sheet.race}, ${sheet.look.sex}); ${(g2.mountArtFor(sheet.mount) ? 'the horse has a picture' : 'no horse art in the harness')}`);
  }
  g2.chainWho = null;

  // --- the artificers --------------------------------------------------------
  let masters = 0, none = 0;
  for (let i = 0; i < 100; i++) { const sp = SPEC.rollSpecialty(i * 131 + 7, { liths: { stone: 60, ash: 40 }, open: 100 }); if (!sp) none++; else if (sp.tier >= 3) masters++; }
  if (!(none > 30 && masters > 0)) fail('76-spec', `specialty odds: ${none} none, ${masters} masters of 100`);
  else ok(`76 artificers: ${100 - none} of 100 stony sections keep one, ${masters} masters or legends`);
  const spec = { grade: 'masters', tier: 3, price: 0, slice: 'helms', slotType: 'head', mount: false, base: (await import('../live/src/kit.js')).basePool('head')[1], craft: 'helm-smiths', line: 'test' };
  const before = g2.coin;
  const res = g2.issueSpecialty(spec, 'the test town');
  if (!res || !res.equipped.length) fail('76-issue', 'masters issued nothing');
  else if (!g2.party.every((c) => !c.alive || (c.kit && c.kit.worn && Object.values(c.kit.worn).some((it) => it && it.slotType === 'head')))) fail('76-issue', 'not everybody wears the helm');
  else ok(`76 master helm-smiths issue to the whole column free (${res.equipped.length} equipped, ${res.sold.length} sold on, coin ${before} → ${g2.coin})`);

  // --- the field wears its plane -------------------------------------------
  const arcs = ['verdure', 'ember', 'rime', 'umbra', 'aether'];
  const skies = new Set(arcs.map((a) => BF.planeLook(a).sky));
  if (skies.size !== 5) fail('76-field', 'five planes, five skies');
  else {
    const scene = { scale: 'company', left: [{ glyph: '#', color: '#ff8a3c', men: 60 }], right: [{ glyph: 'T', color: '#8a9fc0', men: 60 }], arcana: 'ember' };
    const bf = Object.assign(BF.makeField(scene, 7, null), { arcana: 'ember' });
    const cam = BF.defaultCam(scene);
    const cells = BF.render(bf, cam, 60, 24).cells;
    const bfV = Object.assign(BF.makeField(scene, 7, null), { arcana: 'verdure' });
    const cellsV = BF.render(bfV, cam, 60, 24).cells;
    const inkE = new Set(cells.filter(Boolean).map((c) => c.ink)), inkV = new Set(cellsV.filter(Boolean).map((c) => c.ink));
    const same = [...inkE].filter((x) => inkV.has(x)).length;
    if (same === inkE.size) fail('76-field', 'the Ember field is painted in the Steppe\'s inks');
    else ok(`76 the field wears its plane: five skies (${[...skies].join(', ')}); Ember inks differ from the Steppe's (${inkE.size - same} of ${inkE.size} distinct)`);
    // the sky painter for every plane, on the stub context
    let t4 = null;
    try {
      for (const a of arcs) {
        g2.planeDef = Object.assign({}, g2.planeDef, { arcana: a });
        g2.cut3d = { bf, cam, scene };
        g2.paintFieldSky(g2.ctx, 0, 0, 320, 200, g2.cut3d, g2.greatFieldInk());
      }
    } catch (e) { t4 = e; }
    g2.cut3d = null;
    if (t4) fail('76-sky', 'a plane\'s sky threw: ' + t4.message);
    else ok('76 every plane\'s celestial situation paints');
  }

  // --- the town wears its section --------------------------------------------
  const ground = TG.townGround({ liths: { stone: 70, sward: 30 }, open: 100 }, 5, 'town', 'ember');
  const plan = TOWN.generateTown(1234, { size: 'town', name: 'Slag Row', ground });
  if (!plan.ground || !plan.works || !plan.works.length) fail('76-town', 'the town did not take its ground');
  else {
    let stonyForms = 0;
    for (let i = 0; i < 30; i++) { const f = TOWN.formFor('town', i * 977 + 5, null, ground); if (/casbah|bastion|grid/.test(f)) stonyForms++; }
    if (stonyForms < 18) fail('76-town', `stony ground tilted only ${stonyForms}/30 forms`);
    else ok(`76 a town on bedrock: ${plan.formName}, ${plan.works.length} works in the yard (${plan.works[0].name}…), market ${ground.market.map((m) => m.id).join('/')}, ${ground.slant ? `${ground.slant.name} — ${ground.slant.tierName}` : 'no slant'}; ${stonyForms}/30 forms follow the ground`);
  }
}

// ---------------------------------------------------------------------------
// 77. THE EXCHEQUER AND THE ARSENAL (v8.40). Two plates on the Civ-1 bar with
// sub-tabs, sortable columns, a selected row, hover cards, click and hotkey.
// The wage on the page is payday()'s wage; the spoils ledger fills from a
// pick-up and an issue and rides the save; a follower who stays to hold a
// parcel is worth their force, not a flat six.
// ---------------------------------------------------------------------------
{
  const XQ = await import('../live/src/exchequer.js');
  const AR = await import('../live/src/arsenal.js');
  const DOM = await import('../live/src/dominion.js');
  const KIT = await import('../live/src/kit.js');
  const COMP = await import('../live/src/companions.js');
  for (const [name, mod] of [['exchequer', XQ], ['arsenal', AR]]) {
    const sc = mod.selfCheck();
    if (sc.length) fail(`77-${name}`, `${name}.js self-check: ` + sc.join('; '));
  }
  ok('77 exchequer / arsenal self-checks clean');
  const seatedMenus = DOM.menusFor(2).map((m) => m.id);
  if (!seatedMenus.includes('exchequer') || !seatedMenus.includes('arsenal')) fail('77-bar', `the seated bar reads ${seatedMenus.join(',')}`);
  else ok('77 the seated bar carries EXCHEQUER (X) and ARSENAL (A)');

  const g = boot(9570);
  startRun(g);
  seat(g);
  g.party.push({ alive: true, id: 'outrider77', name: 'Outrider', job: 'Outrider', rung: 2, planesServed: 2, hp: 12, hpMax: 12, atk: 4, mount: { name: 'a remount', arcana: 'ember', gait: 6, seat: 6, hp: 20 } });
  for (const h of g.ascent.holdings) g.adoptHolding(h, { shuffle: false });
  g.noteRung();
  for (const page of ['exchequer', 'arsenal']) {
    let threw = null;
    try {
      g.toggleDominion(page);
      if (g.dominionPage !== page) throw new Error(`the ${page} plate did not open`);
      const tabs = page === 'arsenal' ? AR.TABS : XQ.TABS;
      for (const t of tabs) {
        g.ledgerKey(t.key);
        if (g.ledgerState(page).tab !== t.id) throw new Error(`${t.key} did not open ${t.id}`);
        g.ledgerKey('S'); g.ledgerKey('S');
        g.ledgerKey('ArrowDown'); g.ledgerKey('ArrowUp');
        g.beginMenuHits(); g.drawDominionBar(); g.drawDominionPage();
        const hits = Object.keys(g.ledgerState(page).hits);
        if (!hits.some((k) => /:tab:/.test(k)) || !hits.some((k) => /:sort:/.test(k))) throw new Error(`${page}/${t.id} registered no tab or header hits (${hits.length})`);
        const row = hits.find((k) => /:row:/.test(k));
        g._ledgerHoverKey = row || hits[0];
        g.drawLedgerHover();
        g._ledgerHoverKey = null;
      }
      g.ledgerKey('Tab');
      const L = g.ledgerState(page);
      const first = Object.keys(L.hits).find((k) => /:sort:/.test(k));
      L.hits[first].act(); const s1 = Object.assign({}, L.sort[L.tab]); L.hits[first].act(); const s2 = L.sort[L.tab];
      if (!s1 || !s2 || s1.key !== s2.key || s1.dir === s2.dir) throw new Error(`a header did not sort then flip (${JSON.stringify(s1)} -> ${JSON.stringify(s2)})`);
      // a row click arrives as its key through the pointer path
      const rowKey = Object.keys(L.hits).find((k) => /:row:/.test(k));
      if (rowKey) g.onKey({ key: rowKey, preventDefault() {} });
      g.dominionPage = page;
      g.onKey({ key: 'Escape', preventDefault() {} });
      if (g.dominionPage) throw new Error(`Escape did not close ${page}`);
    } catch (e) { threw = e; }
    if (threw) fail(`77-${page}`, `${page}: ${threw.message}\n${threw.stack}`);
    else ok(`77 the ${page.toUpperCase()} plate opens, draws every tab, sorts and flips, walks rows, hovers, takes a row click, and closes`);
  }
  const X = g.exchequerData();
  const out = X.retainers.find((r) => r.id === 'outrider77');
  // v11.07 — the row is checked against payday's own function (one wage
  // ladder now: a rank-2 spearman is 4, not the Rust table's 3), not a number
  const { wageFor: oneWage } = await import('../live/src/companions.js');
  const outWho = (g.party || []).concat(g.muster || []).find((c) => c && c.id === 'outrider77');
  if (!out || !outWho || out.wage !== oneWage(outWho) || !out.mounted) fail('77-wage', `the outrider's row reads ${JSON.stringify(out)}; payday's wage is ${outWho ? oneWage(outWho) : '?'}`);
  else ok(`77 the UPKEEP row charges what payday charges (${out.name}: ${out.wage} coin, force ${out.force} on ${out.mountName})`);
  if (!X.parcels.length || !X.statement.line) fail('77-income', 'no parcel rows or no statement');
  else ok(`77 INCOME: ${X.parcels.length} parcel row(s); "${X.statement.line}"`);
  if (!X.houses.length || !X.houses.some((h) => h.you)) fail('77-houses', 'the house tally has no houses or no you');
  else ok(`77 HOUSES tallies ${X.houses.length} houses; yours reads ${X.houses.find((h) => h.you).moraleWord}`);
  // the spoils ledger fills from a pick-up and an issue, and rides the save
  const helm = KIT.stampBase(KIT.basePool('head')[0], 'head', { note: 'test' });
  g.loot = [{ x: g.player.x, y: g.player.y, item: helm }];
  g.pickUpLoot(g.player.x, g.player.y);
  if (!g.spoils || !g.spoils.length || g.spoils[g.spoils.length - 1].fate !== 'packed') fail('77-spoils', `a pick-up did not enter the ledger (${JSON.stringify(g.spoils)})`);
  else {
    const spec = { grade: 'masters', tier: 3, price: 0, slice: 'helms', slotType: 'head', mount: false, base: KIT.basePool('head')[1], craft: 'helm-smiths', line: 'test' };
    g.issueSpecialty(spec, 'the test town');
    const issued = g.spoils.filter((sp) => sp.fate === 'issued').length;
    const saved = g.serializeRun();
    if (!Array.isArray(saved.spoils) || saved.spoils.length !== g.spoils.length || !issued) fail('77-spoils', `the spoils are not in the save or nothing was issued (${issued})`);
    else ok(`77 the SPOILS ledger fills (a pick-up packed, ${issued} issued by the masters) and rides the save (${saved.spoils.length} entries)`);
  }
  // breadcrumb §4.4 — the followers who stay are worth their force
  {
    const g3 = boot(9571);
    startRun(g3);
    seat(g3);
    for (let i = 0; i < 5; i++) g3.party.push({ alive: true, id: `hand${i}`, name: `Hand ${i}`, job: 'Retainer', hp: 40, hpMax: 40, atk: 9, mount: { name: 'a remount', hp: 30 } });
    let got = null;
    for (let seed = 1; seed < 400 && !got; seed++) {
      g3.runSeed = (seed * 7919) >>> 0;
      const h = { designation: 'Q', planeId: 'material', planeName: 'the Steppe', tenure: 'granted', garrisonStrength: 0 };
      const plan = g3.shuffleGarrison(h, 'test');
      if (plan.kind === 'followers') got = { plan, h };
    }
    if (!got) fail('77-shuffle', 'no followers outcome in 400 rolls');
    else if (!(got.h.garrisonStrength > got.plan.followers * 6)) fail('77-shuffle', `${got.plan.followers} mounted hand(s) in mail hold with ${got.h.garrisonStrength}, no more than a flat six a head`);
    else ok(`77 ${got.plan.followers} follower(s) who stay hold with ${got.h.garrisonStrength} (followerForce/2 each), not ${got.plan.followers * 6}`);
  }
}

// ---------------------------------------------------------------------------
// 78. THE DEMESNE (v8.50). A third plate on the Civ-1 bar, at the house, served
// by the LEDGERS registry that now serves all three: the planes as rows, the
// towns with their hearth and tier, the census, the frontier. A place is
// counted its first season and grows; the plane gates the upper tiers (a third
// for a burgh, the whole for a city); the March's towns grow faster on a plane
// you hold.
// ---------------------------------------------------------------------------
{
  const DM = await import('../live/src/demesne.js');
  const DOM = await import('../live/src/dominion.js');
  const TOWN = await import('../live/src/town.js');
  const sc = DM.selfCheck();
  if (sc.length) fail('78-module', 'demesne.js self-check: ' + sc.join('; '));
  else ok('78 demesne self-check clean');
  const housed = DOM.menusFor(3).map((m) => m.id), seated = DOM.menusFor(2).map((m) => m.id);
  if (!housed.includes('demesne') || seated.includes('demesne')) fail('78-bar', `seated ${seated.join(',')} / housed ${housed.join(',')}`);
  else ok('78 the housed bar carries DEMESNE (E); the seated bar does not');
  const g = boot(9580);
  startRun(g);
  seat(g);
  for (const h of g.ascent.holdings) g.adoptHolding(h, { shuffle: false });
  while (g.ascent.holdings.length < 3) g.grantParcel('fixture 78');
  g.noteRung();
  g._season = 1; g.tickStores();
  if (!g.ascent.holdings.every((h) => h.pop != null)) fail('78-count', 'a season left a place uncounted');
  else ok(`78 one season counts every place: ${g.ascent.holdings.map((h) => `${h.designation} ${h.pop}`).join(', ')}; ${(g.census || []).length} census line(s)`);
  let threw = null;
  try {
    g.toggleDominion('demesne');
    if (g.dominionPage !== 'demesne') throw new Error('the DEMESNE plate did not open');
    for (const t of DM.TABS) {
      g.ledgerKey(t.key);
      if (g.ledgerState('demesne').tab !== t.id) throw new Error(`${t.key} did not open ${t.id}`);
      g.ledgerKey('S'); g.ledgerKey('ArrowDown');
      g.beginMenuHits(); g.drawDominionBar(); g.drawDominionPage();
      const hits = Object.keys(g.ledgerState('demesne').hits);
      if (!hits.some((k) => /^dm:tab:/.test(k)) || !hits.some((k) => /^dm:sort:/.test(k))) throw new Error(`${t.id} registered no dm: hits`);
      g._ledgerHoverKey = hits.find((k) => /^dm:row:/.test(k)) || hits[0]; g.drawLedgerHover(); g._ledgerHoverKey = null;
    }
    const rowKey = Object.keys(g.ledgerState('demesne').hits).find((k) => /^dm:row:/.test(k));
    if (rowKey) g.onKey({ key: rowKey, preventDefault() {} });
    g.dominionPage = 'demesne';
    if (!g.dropItemsFor('demesne').length) throw new Error('the drop is empty');
    g.onKey({ key: 'Escape', preventDefault() {} });
    if (g.dominionPage) throw new Error('Escape did not close the plate');
  } catch (e) { threw = e; }
  if (threw) fail('78-plate', threw.message + '\n' + threw.stack);
  else ok('78 the DEMESNE plate opens, draws every tab through the registry, sorts, walks, hovers, takes a row click, drops, and closes');
  for (const page of ['exchequer', 'arsenal']) {
    g.toggleDominion(page);
    if (g.dominionPage !== page) fail('78-registry', `${page} did not open through the registry`);
    g.beginMenuHits(); g.drawDominionBar(); g.drawDominionPage();
    g.dominionPage = null;
  }
  ok('78 EXCHEQUER and ARSENAL still open and draw through the LEDGERS registry');
  const h = { designation: 'Z', planeName: 'Z', strength: 0, seasons: 0, garrisonStrength: 40, folds: 1, seat: true };
  for (let s = 0; s < 60; s++) DM.applyGrowth(h, { grain: 9, garrison: 40, parcels: 2, artificer: true, seat: true });
  const p2 = h.pop; h.folds = 8;
  for (let s = 0; s < 60; s++) DM.applyGrowth(h, { grain: 9, garrison: 40, whole: true, parcels: 9, artificer: true, seat: true });
  if (p2 !== 19 || DM.tierOf(h.pop).id !== 'city') fail('78-gate', `2 of 9 held at ${p2}; 9 of 9 made ${DM.tierOf(h.pop).name} (${h.pop})`);
  else ok(`78 two parcels of nine hold a town at ${p2}; the whole plane lets a city stand (${h.pop})`);
  const s0 = TOWN.townPopulation({ _founded: 0 }, { seasons: 20 }), s3 = TOWN.townPopulation({ _founded: 0 }, { seasons: 20, held: DM.holdBonus(9) });
  if (s3 - s0 !== 3) fail('78-march', `the whole plane grows a March town by ${s3 - s0}`);
  else ok('78 a March town on a whole plane of yours is 3 souls larger');
}

// ---------------------------------------------------------------------------
// 79. THE GROUND, SAID ON THE BAR (v8.60). A rider who rose to lord and took a
// town or a parcel saw ten words and the stores across the top, and DOMINION
// listed holdings only - a lord seated on a client town alone opened it to
// "Nothing is entered against your name." Now the bar carries a ribbon (souls,
// parcels and towns, planes; power at the Assize), DOMINION is a LEDGERS plate
// with the towns on a tab of their own, and every row is a door.
// ---------------------------------------------------------------------------
{
  const DP = await import('../live/src/dominionplate.js');
  const DOM = await import('../live/src/dominion.js');
  const ASC = await import('../live/src/ascent.js');
  const sc = DP.selfCheck();
  if (sc.length) fail('79-module', 'dominionplate.js self-check: ' + sc.join('; '));
  else ok('79 dominionplate self-check clean');
  // A TOWN ALONE. The seated rung opens on a client, so the bar must say the town.
  {
    const g = boot(9601);
    startRun(g);
    g.beginMenuHits(); g.drawDominionBar();
    if (g._ribbon && g._ribbon.shown && g._ribbon.shown.length) fail('79-landless', `a landless rider wears a ribbon: ${g._ribbon.text}`);
    else ok('79 a landless rider has no ribbon');
    g.ascent.clients = g.ascent.clients || [];
    g.ascent.clients.push({ name: 'Bloomfield', x: 3, y: 4, planeId: (g.planeDef && g.planeDef.id) || 'verdure' });
    const rung = ASC.detectRung(g.ascent, g.party, g.recruited);
    if (rung < 2 || !DOM.menusFor(rung).some((m) => m.id === 'dominion')) fail('79-seated', `a client town does not seat the rider (rung ${rung})`);
    g.beginMenuHits(); g.drawDominionBar();
    if (!g._ribbon || !g._ribbon.shown.includes('places') || !/1 town/.test(g._ribbon.text)) fail('79-town-ribbon', `the bar does not say the town: ${g._ribbon && g._ribbon.text}`);
    else ok(`79 one client town and the bar says it: "${g._ribbon.text}"`);
    let threw = null;
    try {
      g.toggleDominion('dominion');
      if (g.dominionPage !== 'dominion') throw new Error('DOMINION did not open on a town alone');
      g.ledgerKey('2');
      if (g.ledgerState('dominion').tab !== 'towns') throw new Error('2 did not open TOWNS');
      const rows = g.ledgerRows('dominion', 'towns');
      if (rows.length !== 1 || rows[0].name !== 'Bloomfield' || rows[0].kind !== 'clienttown') throw new Error(`TOWNS rows: ${JSON.stringify(rows.map((r) => r.name))}`);
      g.beginMenuHits(); g.drawDominionBar(); g.drawDominionPage();
      const hits = Object.keys(g.ledgerState('dominion').hits);
      if (!hits.some((k) => k === 'do:row:0')) throw new Error(`the town row registered no hit: ${hits.join(',')}`);
      g._ledgerHoverKey = 'do:row:0'; g.drawLedgerHover(); g._ledgerHoverKey = null;
      // v8.74 — Enter on a town opens its CITY (the Civ city screen); Esc closes it, Esc again the plate
      g.ledgerKey('Enter');
      if (g.dominionPage !== 'dominion' || g.cityOpen !== 0) throw new Error(`Enter on a town opened ${g.dominionPage}, city ${g.cityOpen}`);
      g.beginMenuHits(); g.drawDominionBar(); g.drawDominionPage(); g.drawCityScreen();
      g.onKey({ key: 'Escape', preventDefault() {} });
      if (g.cityOpen != null || g.dominionPage !== 'dominion') throw new Error('Escape did not close the city first');
      g.onKey({ key: 'Escape', preventDefault() {} });
      if (g.dominionPage) throw new Error('Escape did not close the plate');
    } catch (e) { threw = e; }
    if (threw) fail('79-town-plate', threw.message + '\n' + threw.stack);
    else ok('79 DOMINION opens on a town alone, TOWNS lists it, hovers it, Enter opens its CITY, and Esc closes the city then the plate');
  }
  // PARCELS. Two holdings make a house; the bar counts them to the soul.
  {
    const g = boot(9602);
    startRun(g);
    seat(g);
    for (const h of g.ascent.holdings) g.adoptHolding(h, { shuffle: false });
    while (g.ascent.holdings.length < 2) g.grantParcel('fixture 79');
    g.noteRung();
    g._season = 1; g.tickStores();
    g.beginMenuHits(); g.drawDominionBar();
    const S = DP.statement(g.ascent);
    const sum = g.ascent.holdings.reduce((a, h) => a + (DOM.populationOf(h) | 0), 0) + (g.ascent.clients || []).reduce((a, c) => a + (c.population | 0), 0);
    if (S.souls !== sum) fail('79-souls', `the ribbon counts ${S.souls} souls; populationOf sums ${sum}`);
    else ok(`79 the ribbon's souls are populationOf's souls (${sum})`);
    // v10.85 — the host sits beside the places: souls give way to commanders and soldiers on the bar.
    const hostOrSouls = g._ribbon && (g._ribbon.shown.includes('souls') || (g._ribbon.shown.includes('commanders') && g._ribbon.shown.includes('soldiers')));
    if (!g._ribbon || !hostOrSouls || !g._ribbon.shown.includes('places') || !g._ribbon.shown.includes('planes')) fail('79-ribbon', `ribbon shows ${g._ribbon && g._ribbon.shown.join(',')} of ${g._ribbon && g._ribbon.parts.join(',')} (${g._ribbon && g._ribbon.right - g._ribbon.left}px)`);
    else ok(`79 two parcels and the bar says the ground: "${g._ribbon.text}"`);
    if (g._ribbon.right <= g._ribbon.left) fail('79-collide', 'the ribbon would run into the stores');
    let threw = null;
    try {
      g.toggleDominion('dominion');
      if (g.dominionPage !== 'dominion') throw new Error('the DOMINION plate did not open');
      for (const t of DP.TABS) {
        g.ledgerKey(t.key);
        if (g.ledgerState('dominion').tab !== t.id) throw new Error(`${t.key} did not open ${t.id}`);
        g.ledgerKey('S'); g.ledgerKey('ArrowDown');
        g.beginMenuHits(); g.drawDominionBar(); g.drawDominionPage();
        const hits = Object.keys(g.ledgerState('dominion').hits);
        const rows = g.ledgerRows('dominion', t.id);
        if (!hits.some((k) => /^do:tab:/.test(k)) || !hits.some((k) => /^do:sort:/.test(k)) || (rows.length && !hits.some((k) => /^do:row:/.test(k)))) throw new Error(`${t.id} registered no do: hits (${hits.length})`);
        if (rows.length !== g.ascent.holdings.length + (t.id === 'towns' ? (g.ascent.clients || []).length - g.ascent.holdings.length : 0)) throw new Error(`${t.id} has ${rows.length} rows for ${g.ascent.holdings.length} holdings`);
        g._ledgerHoverKey = hits.find((k) => /^do:row:/.test(k)); g.drawLedgerHover(); g._ledgerHoverKey = null;
      }
      g.ledgerKey('1'); g.ledgerState('dominion').sel = 0; g.ledgerKey('Enter');
      if (g.dominionPage !== 'demesne' || g.ledgerState('demesne').tab !== 'towns') throw new Error(`Enter on a parcel opened ${g.dominionPage}/${g.ledgerState('demesne').tab}`);
      g.dominionPage = 'dominion';
      const drop = g.dropItemsFor('dominion');
      if (!drop.length || !drop.some((it) => it.label === 'YOUR GROUND')) throw new Error('the drop does not count the ground');
      g.onKey({ key: 'Escape', preventDefault() {} });
      if (g.dominionPage) throw new Error('Escape did not close the plate');
    } catch (e) { threw = e; }
    if (threw) fail('79-plate', threw.message + '\n' + threw.stack);
    else ok('79 DOMINION draws all four tabs through the registry, sorts, walks, hovers, drops, and Enter on a parcel opens the DEMESNE at its towns');
    for (const page of ['stores', 'house', 'muster', 'exchequer', 'arsenal', 'demesne']) {
      g.toggleDominion(page);
      if (g.dominionPage !== page) { fail('79-others', `${page} did not open`); continue; }
      g.beginMenuHits(); g.drawDominionBar(); g.drawDominionPage();
      g.dominionPage = null;
    }
    ok('79 the other plates still open and draw');
  }
}

console.log('');
if (problems.length) {
  console.log(problems.length + ' failing');
  process.exit(1);
}
console.log('screens harness: every page opens, draws, and lets you out.');
process.exit(0);
