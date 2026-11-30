// v1132 harness — the bar counts parcels, the flight recorder replays, and a
// journey sometimes begins on open country. Muted; real Game methods only.
//   node --import ./tools/register_hooks.mjs tools/v1132_harness.mjs
import { installDom, pressKey } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const CUT = await import('../live/src/cutaway.js');
const BATTLE = await import('../live/src/battle.js');
const DOMPLATE = await import('../live/src/dominionplate.js');
const FLIGHTREC = await import('../live/src/flightrec.js');
const dom = globalThis.__riderDom;

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };
const boot = (seed, opts = {}) => {
  dom.resetListeners();
  const g = new Game(dom.canvas); g.render = () => {}; g.loop = () => {};
  g.beginBoot(MOUNTS[0], Object.assign({ seed }, opts));
  let guard = 0; while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  g.cutscene = null;
  return g;
};
console.log('v1132 harness');

// 1. THE BAR COUNTS PARCELS. Douglas: towns rose and the bar still said
// "1 parcel". One holding on one plane, five parcels deep, three towns: the
// top bar (which always carries the host) must say five, not one.
{
  const S = DOMPLATE.statement({ holdings: [{ planeId: 'frost', planeName: 'Frost', folds: 4 }],
    clients: [{ planeId: 'frost' }, { planeId: 'frost' }, { planeId: 'frost' }] });
  const parts = DOMPLATE.ribbonParts(S, { commanders: 1, soldiers: 4, feudal: 'Baron' });
  const places = parts.find((p) => p.id === 'places');
  if (!places || places.text !== '5 parcels, 3 towns' || places.short !== '5p 3t') fail(`the bar reads "${places && places.text}" for five parcels and three towns`);
  else ok('the top bar says 5 parcels, 3 towns for one holding five parcels deep');
  const dp = DOMPLATE.selfCheck();
  if (dp.length) fail('dominionplate selfCheck: ' + dp.join('; ')); else ok('dominionplate selfCheck holds (ten parcels read as ten)');
}

// 2. THE FLIGHT RECORDER. Every opened battle and ceremony is stamped with the
// path that opened it, and the stamped state restores into a fresh Game.
{
  const fr = FLIGHTREC.selfCheck();
  if (fr.length) fail('flightrec selfCheck: ' + fr.join('; ')); else ok('flightrec ring keeps 12, drops the oldest, survives damage');

  const g = boot(113201);
  g.state = 'play';
  dom.storage && dom.storage.clear && dom.storage.clear();
  const persist = await import('../live/src/persist.js');
  persist.persistSet(FLIGHTREC.KEY, '[]');
  g.autosave();
  g._battleCause = 'column-cutaway';
  g.enterCombatView(CUT.hostScene(BATTLE.armyOf({ power: 40, captains: [1] }), BATTLE.armyOf({ power: 30, captains: [1] }),
    'your column', 'the host', g.battleContext('your column', 'the host')));
  try { g.combatLeave(); } catch (_) {}
  g.state = 'play';
  g.enterParcelView(CUT.parcelScene('lost', { plane: 'Parcel IX of Frost', taker: 'House Probe' }));
  const ring = FLIGHTREC.entries();
  const kinds = ring.map((e) => `${e.reason}:${e.facts.cause || '-'}`);
  if (kinds.join(',') !== 'threshold:-,battle:column-cutaway,ceremony:lost') fail('recorded moments: ' + kinds.join(','));
  else ok('a threshold, a battle (column-cutaway) and a ceremony (lost) are recorded, in order');
  const battle = ring[1];
  const { VERSION } = await import('../live/src/screens.js');   // the game's own version, never a pinned literal
  if (!battle || battle.v !== VERSION || typeof battle.facts.turns !== 'number' || !('nearestFoe' in battle.facts)) fail('a battle moment lacks its version or its facts');
  else ok(`a battle moment carries v${battle.v}, the turn, the party and the nearest foe`);
  if (g._battleCause !== null) fail('the battle cause is not cleared after use'); else ok('the cause is cleared once a battle has opened');

  // Replay: the stamped state restores into a brand-new Game.
  const r = new Game(dom.canvas); r.render = () => {}; r.loop = () => {};
  const restored = r._restoreRun(JSON.parse(JSON.stringify(battle.state)));
  if (!restored || r.runSeed !== g.runSeed || (r.depth | 0) !== (g.depth | 0)) fail('a recorded state does not restore into a fresh Game');
  else ok('a recorded battle restores into a fresh Game (same seed, same plane)');
  if (FLIGHTREC.entries().length !== 3) fail('a restore recorded a moment of its own'); else ok('a restore is replaying, not living: nothing new recorded');

  // F8 never throws headless and reports what it kept.
  const before = g.log.length;
  let threw = null;
  try { pressKey('F8'); } catch (e) { threw = e; }
  const said = g.log.slice(-1)[0];
  const line = typeof said === 'string' ? said : (said && said.text) || '';
  if (threw || !/FLIGHT RECORDER: 3 moments/.test(line)) fail(`F8: ${threw ? threw.message : line} (log ${before})`);
  else ok('F8 hands the ring over (headless: kept, and says so)');
}

// 3. THE COUNTRY START. A start from the draw sometimes rides out onto open
// country; a harness newRun never does.
{
  let country = 0, galleries = 0, odd = 0;
  for (let s = 1; s <= 30; s++) {
    const g = boot(s * 7349, { countryRoll: true });
    if (g.state === 'march' && g.march && g.march.country) {
      country++;
      if (!g.player || !g.reach || !String(g.regionId || '').startsWith(g.planeDef.id)) odd++;
    } else if (g.state === 'play' && g.world) galleries++;
    else odd++;
  }
  if (odd) fail(`${odd} country-roll starts landed in neither the country nor the galleries`);
  if (country < 3 || galleries < 10) fail(`country starts ${country}, gallery starts ${galleries} of 30 — the roll is not "sometimes"`);
  else ok(`from the draw: ${country}/30 begin on open country, ${galleries}/30 in the galleries`);
  let harness = 0;
  for (let s = 1; s <= 30; s++) { const g = boot(s * 7349); if (g.state !== 'play') harness++; }
  if (harness) fail(`${harness} harness starts left the galleries`); else ok('a plain newRun (every harness) still begins in the galleries, 30/30');
}

if (problems.length) { console.log(`V1132 FAIL (${problems.length})`); process.exit(1); }
console.log('V1132 PASS');
process.exit(0);
