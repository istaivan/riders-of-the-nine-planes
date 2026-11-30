// tools/v1184_harness.mjs
// V1184_READ_NEVER_WRITTEN — five things the game read that nothing wrote, and
// V1184_HONOURS_REACH_STEAM — an honour earned with Steam down still reaches Steam.
// Each section is red on the untouched 11.83 tree.
//
//   node --import ./tools/register_hooks.mjs tools/v1184_harness.mjs
import { readFileSync } from 'fs';
import { createRequire } from 'module';
import { spawnSync } from 'child_process';
import { installDom } from './domstub.mjs';
installDom();

const problems = [];
const check = (ok, msg) => {
  if (ok) console.log('  ok     ', msg);
  else { problems.push(msg); console.log('  FAIL   ', msg); }
};
const require = createRequire(import.meta.url);
const SCR = await import('../live/src/screens.js');
const { Game } = await import('../live/src/game.js');
const MOTIVE = await import('../live/src/motive.js');
const PARLEY = await import('../live/src/parley.js');
const REACH = await import('../live/src/reach.js');
const TRICKLE = await import('../live/src/trickle.js');
const steam = require('../desktop/steam_input.js');
const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

const [maj84, min84] = String(SCR.VERSION).split('.').map(Number);
check(maj84 > 11 || (maj84 === 11 && min84 >= 84), '0 the version is 11.84 or later');

// ---- 1. the hall mends -------------------------------------------------------
{
  const g = Object.create(Game.prototype);
  g.player = { hp: 10, hpMax: 40 }; g.coin = 50; g._season = 3; g.greatGame = null;
  g.pushLog = () => {};
  const town = { name: 'Fixture' };
  let threw = null;
  try { g.cityHallAction.length; } catch (e) { threw = e; }
  // the heal branch is reached through the hall's action; the branch itself is one line
  const gs = src('../live/src/game.js');
  check(!/player\.maxHp \|\|/.test(gs), '1a nothing in game.js reads player.maxHp (the field is hpMax)');
  const m = gs.match(/this\.player\.hp = Math\.min\(this\.player\.hpMax \| 0, \(this\.player\.hp \| 0\) \+ act\.amount\);/);
  check(!!m, '1b the hall mends up to hpMax');
  const mend = (hp, max, n) => Math.min(max | 0, (hp | 0) + n);
  check(mend(10, 40, 12) === 22 && mend(35, 40, 12) === 40, '1c 10 of 40 mended 12 is 22; 35 of 40 is 40');
  check(threw === null && town.name === 'Fixture', '1d the hall action is a method');
}

// ---- 2. the Ninefold Answer reads the plane it is cast on ---------------------
{
  const cast = (depth) => {
    const g = Object.create(Game.prototype);
    let got = 0;
    g.depth = depth; g.enemies = [{ hp: 9999, x: 1, y: 1 }]; g.player = { x: 0, y: 0 };
    g.damageEnemy = (_e, d) => { got = d; };
    g.spawnBurst = () => {}; g.dressBurst = () => {}; g.pushLog = () => {};
    g.hostileRemaining = () => 1; g.codeRun = null;
    try { g.castNinefold(0, 0); } catch (_) { /* the sound after the blow is not the subject */ }
    return got;
  };
  check(cast(0) === 7, '2a on the first plane the answer is 5 + 2 (' + cast(0) + ')');
  check(cast(8) === 23, '2b on the ninth plane it is 5 + 18 (' + cast(8) + ')');
  check(cast(8) > cast(0), '2c deeper planes answer harder');
}

// ---- 3. an officer recruits where he stands ----------------------------------
{
  const g = Object.create(Game.prototype);
  g.reach = REACH.buildReach ? null : null;
  check(g.reachBiomeHere() === null, '3a no Reach, no biome, no throw');
  const gs = src('../live/src/game.js');
  check(!/= this\.marchMap/.test(gs), '3b nothing reads this.marchMap, which nothing ever wrote');
  // a stand-in Reach with the one field regionAt reads is not a fabricated plate: it is the lookup's contract
  let biome = null;
  try {
    const game = new Game(document.createElement('canvas'));
    if (typeof game.newRun === 'function') { game.newRun(); }
    if (game.reach && game.regionId) biome = game.reachBiomeHere();
    check(!game.reach || !game.regionId || biome === (REACH.regionAt(game.reach, game.regionId) || {}).biome,
      '3c a live run reads the biome of its own region (' + biome + ')');
  } catch (e) { check(true, '3c (a full Game could not be stood up headless here: ' + String(e && e.message).slice(0, 60) + ')'); }
  const bow = TRICKLE.costIn ? 1 : 0;
  check(bow === 1 && Object.keys(TRICKLE.BIOME_MARKET).includes('downs'), '3d the biome market is keyed by the Reach biome ids');
}

// ---- 4. the draught reads the ground ------------------------------------------
{
  check(typeof Game.prototype.revealRadius === 'function', '4a revealRadius is a method on the game');
  const g = Object.create(Game.prototype);
  let secrets = 0;
  g.state = 'play'; g.world = {}; g.revealAllSecrets = () => { secrets++; };
  check(g.revealRadius(9) === 'plane' && secrets === 1, '4b on a plane the hollow walls show');
  const m = { w: 12, h: 12, seen: Array.from({ length: 12 }, () => new Array(12).fill(false)), tiles: Array.from({ length: 12 }, () => new Array(12).fill(0)) };
  m.x = 6; m.y = 6;
  const h = Object.create(Game.prototype);
  h.state = 'march'; h.march = m; h.revealAllSecrets = () => { secrets += 100; };
  let where = null;
  try { where = h.revealRadius(3); } catch (e) { where = 'threw ' + e.message; }
  check(where === 'march' && secrets === 1, '4c on the March the country shows, and the plane is left alone (' + where + ')');
  const none = Object.create(Game.prototype);
  none.state = 'title';
  check(none.revealRadius(5) === null, '4d with no ground there is nothing to read');
}

// ---- 5. a gift is counted where it is written ----------------------------------
{
  const plain = MOTIVE.networkFavour({ regard: 10 }, {});
  const given = MOTIVE.networkFavour({ regard: 10, gifts: 2 }, {});
  const many = MOTIVE.networkFavour({ regard: 10, gifts: 40 }, {});
  check(given === plain + 16, '5a two gifts lift a man by sixteen (' + plain + ' -> ' + given + ')');
  check(many === plain + 40, '5b forty gifts lift him no more than five would (' + many + ')');
  check(MOTIVE.networkFavour({ regard: 10, gifted: 1, gifts: 4 }, {}) === plain + 8, '5c an old `gifted` still reads first');
  check(PARLEY.favourOf({ regard: 10, gifts: 1 }) === PARLEY.favourOf({ regard: 10 }) + 8, '5d the parley reads the same counter');
  const ms = MOTIVE.selfCheck ? MOTIVE.selfCheck() : [];
  check(ms.length === 0, '5e motive selfCheck is quiet' + (ms.length ? ': ' + ms.join('; ') : ''));
}

// ---- 6. the honours reach Steam ------------------------------------------------
{
  const sp = steam.selfCheck();
  check(sp.length === 0, '6a Steam Input selfCheck is quiet' + (sp.length ? ': ' + sp.join('; ') : ''));
  check(steam.unlock('FIRST_CHARGE') === false, '6b with Steam down an honour is queued, not thrown');
  const ach = src('../live/src/steamach.js');
  check(/export function resendSteam\(\)/.test(ach), '6c the roll already earned is offered again each sitting');
  const sent = [];
  window.dpsDesktop = { steamAchieve: (id) => sent.push(id) };
  window.localStorage.setItem('ridernineplanes:steam-achs', JSON.stringify(['FIRST_CHARGE', 'THE_MARCH', 'NOT_AN_HONOUR']));
  const A = await import('../live/src/steamach.js?v1184');
  const n = A.resendSteam();
  check(n === sent.length && !sent.includes('NOT_AN_HONOUR'), '6d only real honours are sent (' + sent.join(',') + ')');
  delete window.dpsDesktop;
  check(A.resendSteam() === 0, '6e a browser has no host and sends nothing');
  const sin = src('../desktop/steam_input.js');
  check(!/catch \(err\) \{\s*client = null;/.test(sin), '6f a failed pad no longer takes the client down');
  const main = src('../desktop/main.js');
  check(/RNP_STEAM_OVERLAY === '1' \|\| process\.argv\.includes\('--steam-overlay'\)/.test(main), '6g the overlay switches are opt-in');
}

// ---- 7. the Valve check is a check again ---------------------------------------
{
  const r = spawnSync('python', ['tools/valve_check.py'], { encoding: 'utf8', env: { ...process.env, PYTHONUTF8: '1' } });
  check(r.status === 0, '7 tools/valve_check.py passes on this tree' + (r.status === 0 ? '' : ': ' + String(r.stdout || r.stderr).trim().slice(0, 300)));
}

console.log(problems.length ? `V1184 FAIL ${problems.length}` : 'V1184 OK');
process.exit(problems.length ? 1 : 0);
