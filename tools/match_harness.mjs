// ============================================================================
// MATCH HARNESS — the marriage, the loss of a horse, and the works pool.
//
//   node --import ./tools/register_hooks.mjs tools/match_harness.mjs
//
// v4.90. Three systems that shipped in the same release and share one
// property: each of them changes the run PERMANENTLY on a single event, and
// none of them can be undone by the player.
//
//   A MARRIAGE lifts you up to two rungs and hands you land you did not take.
//   LOSING A MOUNT takes the animal away, which nothing in this game could do
//     before this version — which is precisely why `homingChance` sat written
//     and unwired at v4.83.
//   THE WORKS POOL spends down and yields forever.
//
// Anything irreversible needs something watching it, so this drives the real
// `Game` and asserts the parts a self-check cannot reach: that the dowry
// really lands as parcels, that the CAP really binds, that the land that goes
// home in a widowhood is the land that came with the wife and not the land you
// took yourself, and that a horse with a name really can come back.
// ============================================================================
import { installDom } from './domstub.mjs';

installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const { RUNG, RUNG_LABEL } = await import('../live/src/ascent.js');
const { ROUTE } = await import('../live/src/naming.js');
const { homingChance } = await import('../live/src/answering.js');
const { MAX_LIFT, CEILING } = await import('../live/src/marriage.js');

let n = 0;
const problems = [];
const ok = (m) => console.log(`  ok      ${++n} ${m}`);
const fail = (m) => { problems.push(m); console.log(`  FAIL    ${++n} ${m}`); };

function boot(seed) {
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.render = () => {};
  g.loop = () => {};
  g.runSeed = (seed || 1) >>> 0;
  g.newRun(MOUNTS[0], { seed: g.runSeed });   // v9.20 — pinned, not the clock
  let guard = 0;
  while (g.state === 'booting' && guard++ < 400) g.tickBoot();
  return g;
}

/**
 * Put the player in a position a house would actually consider.
 *
 * The first version of this gave a viscount one parcel and six spearmen and
 * expected a house of twenty power to take him. It refused — correctly, and
 * with the exact reason in the refusal: *"Wold counts the men behind you
 * before it counts anything else, and there are not enough of them."* Which is
 * the system working and the fixture being wrong. What a house wants is rung,
 * REAL retinue weight (which rewards breadth of profession, not headcount),
 * renown, and land of your own.
 */
function eligible(g) {
  g.ascent.rung = RUNG.housed;
  g.score = 2400;
  g.ascent.holdings = [
    { designation: 'A', strength: 8, tithe: 2, whence: 'taken by you' },
    { designation: 'B', strength: 7, tithe: 2, whence: 'taken by you' },
    { designation: 'C', strength: 6, tithe: 1, whence: 'taken by you' },
  ];
  const jobs = ['Spear', 'Bill', 'Sling', 'Arbalest'];
  g.party[0].promoted = true;
  const second = { id: 'serj_p', name: 'Serjeant', job: 'Veteran Retainer',
                   alive: true, promoted: true, hp: 30, hpMax: 30 };
  g.party.push(second);
  for (let i = 0; i < 10; i++) {
    g.muster.push({
      id: `m${i}`, alive: true, job: jobs[i % jobs.length],
      squadOf: (i % 2 ? second.id : g.party[0].id),
    });
  }
  return g;
}

console.log('match harness — the treaty, the horse, and the pool');
console.log('');

// --- A HOUSE MUCH LARGER THAN YOU SAYS NO, AND SAYS WHY --------------------
{
  const g = boot(7001);
  const house = { id: 'big', name: 'The Great Chapter', power: 60 };
  g.greatGame.lords.push(house);
  const before = (g.ascent.holdings || []).length;
  g.proposeMatch({ lordId: 'big', name: house.name, kind: 'lord' });
  if (g.match) fail('a landless cavalier married a house of sixty power');
  else ok('a house far larger than you refuses, and the run is unchanged');
  if ((g.ascent.holdings || []).length !== before) fail('a refused match still moved land');
}

// --- A MATCH OF YOUR OWN SIZE LANDS, WITH LAND AND CHILDREN ----------------
const g = eligible(boot(7002));
const house = { id: 'wold', name: 'Wold', power: 20, generation: 0 };
g.greatGame.lords.push(house);
{
  const landBefore = g.ascent.holdings.length;
  const partyBefore = g.party.length + g.muster.length;
  const rungBefore = g.ascent.rung | 0;
  const powerBefore = house.power | 0;
  g.proposeMatch({ lordId: 'wold', name: house.name, kind: 'lord' });

  if (!g.match) fail('a house of your own size still refused');
  else ok(`married to ${g.match.houseName}, ${g.match.dowry.parcels} parcels in the dowry`);
  if (g.ascent.holdings.length <= landBefore) fail('the dowry brought no actual land');
  else ok(`${g.ascent.holdings.length - landBefore} parcel(s) really arrived on the ledger`);
  if ((house.power | 0) >= powerBefore) fail('the land came out of the air, not off the board');
  else ok('and it came OFF the spouse’s house, not out of the air');
  if (g.party.length + g.muster.length <= partyBefore) fail('no stepchildren arrived');
  else ok(`${g.party.length + g.muster.length - partyBefore} stepchild(ren) ride with you from today`);
  const kids = [].concat(g.party, g.muster).filter((c) => c && c.stepchild);
  if (kids.some((k) => (k.blooded | 0) < 4)) fail('a house sent a green child');
  else if (kids.some((k) => !k.promoted)) fail('a house’s child arrived without a command');
  else if (kids.length) ok(`and they are blooded already (${kids.map((k) => k.blooded).join(', ')} fights)`);

  const lift = (g.ascent.rung | 0) - rungBefore;
  if (lift < 0) fail('the marriage lowered you');
  else if (lift > MAX_LIFT) fail(`the marriage lifted ${lift} rungs, past the cap of ${MAX_LIFT}`);
  else ok(`lifted ${lift} rung(s) — never more than ${MAX_LIFT}, and never past ${CEILING}`);
  if ((g.ascent.rung | 0) > CEILING) fail('somebody married their way onto the Imperial Seat');
}

// --- AND THE LIFT IS REAL WHEN THERE IS ROOM FOR ONE -----------------------
//
// The case above starts at three parcels and the dowry does not cross the next
// threshold, which is honest and proves nothing about the headline. Finding a
// case that does was itself informative: the ladder above `housed` is gated on
// `ascent.power`, not on parcels, so A MARRIAGE LIFTS YOU THROUGH THE LAND AND
// ONLY AS FAR AS THE LAND GOES. It cannot buy the top of the ladder at all,
// which is a stronger cap than MAX_LIFT and one nobody designed on purpose.
// Recorded here rather than forced.
//
// So: a man with ONE parcel, a broad following and a great deal said about
// him, marrying a small house. One more parcel is one more rung.
{
  const g6 = boot(7005);
  g6.ascent.rung = RUNG.seated;
  g6.score = 4000;
  g6.ascent.holdings = [{ designation: 'A', strength: 8, tithe: 2, whence: 'taken by you' }];
  const jobs = ['Spear', 'Bill', 'Sling', 'Arbalest', 'Sap', 'Serjeant'];
  g6.party[0].promoted = true;
  const cap2 = { id: 'c2_p', name: 'Serjeant', job: 'Veteran Retainer',
                 alive: true, promoted: true, hp: 30, hpMax: 30 };
  const cap3 = { id: 'c3_p', name: 'Under-Serjeant', job: 'Veteran Retainer',
                 alive: true, promoted: true, hp: 28, hpMax: 28 };
  g6.party.push(cap2, cap3);
  for (let i = 0; i < 18; i++) {
    g6.muster.push({
      id: `q${i}`, alive: true, job: jobs[i % jobs.length],
      squadOf: [g6.party[0].id, cap2.id, cap3.id][i % 3],
    });
  }
  const h6 = { id: 'wold6', name: 'Wold', power: 9, generation: 0 };
  g6.greatGame.lords.push(h6);
  const was = g6.ascent.rung | 0;
  g6.proposeMatch({ lordId: 'wold6', name: h6.name, kind: 'lord' });
  const now = g6.ascent.rung | 0;
  if (!g6.match) fail('a well-followed baron was refused by a small house');
  else if (now <= was) fail(`the dowry lifted nobody (${was} -> ${now})`);
  else ok(`a baron married one parcel and is ${RUNG_LABEL[now]} — `
        + `${now - was} rung, and the LADDER did the lifting, not a stamp on a field`);
  if (now > was + MAX_LIFT) fail('the cap did not bind on the land');
  else ok('and the cap binds on the land, which is the one source of truth for rung');
}

// --- AND YOU CANNOT DO IT TWICE --------------------------------------------
if (!g.match) {
  fail('no match was made, so the rest of the treaty cannot be tested');
} else {
  const second = { id: 'other', name: 'Another House', power: 20 };
  g.greatGame.lords.push(second);
  const was = g.match.houseName;
  g.proposeMatch({ lordId: 'other', name: second.name, kind: 'lord' });
  if (g.match.houseName !== was) fail('a married cavalier married again');
  else ok('one treaty of that kind per run, and it says so');

  // --- THE BOARD HOLDS IT AGAINST YOU --------------------------------------
  const withMatch = g.myCoalition().weight | 0;
  const keep = g.match;
  g.match = null;
  const without = g.myCoalition().weight | 0;
  g.match = keep;
  if (withMatch <= without) fail('marrying into land costs nothing on the board');
  else ok(`the board is ${withMatch - without} readier to combine against a man who married land`);

  // --- WIDOWHOOD TAKES THE DOWRY AND LEAVES YOUR CONQUESTS -----------------
  const mine = g.ascent.holdings.filter((h) => h.whence === 'taken by you').length;
  const dowry = g.ascent.holdings.filter((h) => /^dowry of/.test(h.whence || '')).length;
  const { widowed } = await import('../live/src/marriage.js');
  const w = widowed(g.match);
  if (!w) fail('the spouse could not be widowed');
  else if (w.kept) fail('a marriage with no issue kept the land');
  else {
    g.returnParcels(w.parcels, g.match.houseName);
    const mineNow = g.ascent.holdings.filter((h) => h.whence === 'taken by you').length;
    const dowryNow = g.ascent.holdings.filter((h) => /^dowry of/.test(h.whence || '')).length;
    if (mineNow !== mine) fail('the widowhood reached into land you took yourself');
    else ok(`the ${dowry - dowryNow} dowry parcel(s) went home and your ${mine} stayed`);
  }
}

// --- LOSING A HORSE, AND GETTING HER BACK ----------------------------------
{
  const g2 = boot(7003);
  const was = g2.mount;
  // Name her the way one of your own people would: the strongest homing in
  // the table, which is the whole reason that route exists.
  g2.mount.given = { text: 'Marrow', route: ROUTE.retainer, turn: 0, witness: 'your people' };
  const chance = homingChance(g2.mount);
  g2.loseMount('A test took her.');
  if (g2.mount === was) fail('the mount was not actually taken');
  else ok(`the horse is gone and the rider is on foot (${chance} in a hundred she returns)`);
  if (!g2._lostMount) fail('nothing remembers her, so nothing can bring her back');
  if ((g2.player.momentum | 0) !== 0) fail('a man on foot kept his gallop');

  // Drive the roll both ways rather than hoping.
  let came = 0;
  for (let d = 0; d < 40; d++) {
    const t = boot(7100 + d);
    t.mount.given = { text: 'Marrow', route: ROUTE.retainer, turn: 0, witness: 'x' };
    const lost = t.mount;
    t.loseMount('taken');
    t.depth = d;
    t._tickHoming();
    if (t.mount === lost) came++;
  }
  if (came === 0) fail('a named horse never came back in forty tries');
  else if (came === 40) fail('a named horse ALWAYS came back, which is not a chance');
  else ok(`over forty losses she came back ${came} times — a real roll, near ${chance}%`);

  // A NAMELESS HORSE IS GONE. This is the contrast that gives naming its point.
  const t = boot(7200);
  delete t.mount.given;
  const gone = t.mount;
  t.loseMount('taken');
  t._tickHoming();
  if (t.mount === gone) fail('a nameless horse found her way home');
  else ok('a horse with no name is simply gone, and nobody calls for her');
}

// --- THE WORKS POOL FILLS, SPENDS, AND YIELDS FOREVER ----------------------
{
  const g3 = eligible(boot(7004));
  g3.works = 40;
  const before = g3.works | 0;
  g3.buildWork('1');
  if ((g3.works | 0) >= before) fail('a work was built for nothing');
  else ok(`a work cost ${before - (g3.works | 0)} out of the pool`);
  if (!g3.builtWorks || !g3.builtWorks.length) fail('nothing was recorded as built');
  else if (!g3.worksYield || !Object.keys(g3.worksYield).length) {
    fail('the work yields nothing, which is the only reason to build one');
  } else ok(`and it yields ${JSON.stringify(g3.worksYield)} every season from now`);
  g3.works = 0;
  const poor = g3.builtWorks.length;
  g3.buildWork('3');
  if (g3.builtWorks.length !== poor) fail('a work was built out of an empty pool');
  else ok('an empty pool builds nothing, and says what it wanted');
}

console.log('');
if (problems.length) {
  console.log(`${problems.length} match problem(s)`);
  process.exit(1);
}
console.log('match harness: the treaty binds, the horse can come home, the pool is real.');
process.exit(0);
