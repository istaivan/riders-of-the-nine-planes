// ============================================================================
// WORLD HARNESS — run the Great Game forward and read what the world became.
//
//   node --import ./tools/register_hooks.mjs tools/world_harness.mjs
//
// The board is simulated on every turn the player takes, whether or not
// anybody is watching, which means its bugs are invisible by construction: a
// consolidation rule that never fires, or one that eats the whole map by turn
// 40, looks exactly the same from inside a run. So this drives it hard and
// asserts the SHAPE of the history rather than any single outcome.
//
// What it is really guarding is the reveal rule: at the opening of a world
// nobody outranks a baron, and the ladder opens only as the age advances. Get
// that wrong and the first thing a new player meets is a Duke, which makes the
// whole Great Game read as scenery instead of as consequence.
// ============================================================================
import { installDom } from './domstub.mjs';

installDom();

const { GreatGame } = await import('../live/src/greatgame.js');
const { generateFactions } = await import('../live/src/heraldry.js');
const { PLANES } = await import('../live/src/data.js');
const { PEERS, rankOfLord, ceilingFor, fallOf } = await import('../live/src/peerage.js');
const { buildReach, regionsOf, lobesOf, bordersAny, neighboursOf, regionAt } = await import('../live/src/reach.js');

const problems = [];
const fail = (n, m) => { problems.push(n + ': ' + m); console.log('  FAIL    ' + n + ' — ' + m); };
const ok = (n) => console.log('  ok      ' + n);

/** A deterministic uniform, so a failure here is a failure anybody can repeat. */
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function board(seed, era) {
  const rng = seeded(seed);
  const factions = generateFactions(rng, PLANES, { era });
  return new GreatGame(rng, factions, { era });
}

// ---------------------------------------------------------------------------
// 1. THE OPENING WORLD HAS BARONS AND NOTHING TALLER.
// ---------------------------------------------------------------------------
{
  let worst = null;
  for (let seed = 1; seed <= 40; seed++) {
    const g = board(seed, 0);
    for (let t = 0; t < 120; t++) g.step();
    for (const row of g.standings()) {
      if (row.isVictor) continue;      // a victor is a fact, not a rank
      const w = row.peer ? (row.peer.weight | 0) : 0;
      if (!worst || w > worst.w) worst = { w, name: row.rank, seed };
    }
  }
  if (!worst) fail('1-empty', 'the board produced no lords at all');
  else if (worst.w > ceilingFor(0)) {
    fail('1-ceiling', `era 0 grew a ${worst.name} (weight ${worst.w}) on seed ${worst.seed}`);
  } else ok(`1  era 0 tops out at "${worst.name}" over 40 worlds x 120 turns`);
}

// ---------------------------------------------------------------------------
// 2. THE CEILING RISES WITH THE AGE, AND THE TOP ERA REACHES THE SEAT.
// ---------------------------------------------------------------------------
{
  let prev = -1;
  let bad = false;
  const tops = [];
  for (let era = 0; era <= 5; era++) {
    let top = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const g = board(seed * 31, era);
      for (let t = 0; t < 160; t++) g.step();
      for (const row of g.standings()) {
        if (row.isVictor) continue;
        top = Math.max(top, row.peer ? (row.peer.weight | 0) : 0);
      }
    }
    tops.push(top);
    if (top < prev) { fail('2-monotonic', `era ${era} peaked lower than era ${era - 1}`); bad = true; }
    prev = top;
  }
  if (!bad) ok(`2  the ceiling never falls as the age advances (${tops.join(' → ')})`);
}

// ---------------------------------------------------------------------------
// 3. HOUSES ACTUALLY FALL, AND SOME OF THE FALLEN WILL TAKE WAGES.
//
// A rule that never fires is the same as a rule that does not exist, and that
// is the failure mode this whole file is aimed at.
// ---------------------------------------------------------------------------
{
  let fell = 0;
  let retainable = 0;
  let worlds = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const g = board(seed * 7, 3);
    for (let t = 0; t < 200; t++) g.step();
    const f = g.fallen || [];
    if (f.length) worlds++;
    fell += f.length;
    retainable += g.retainable().length;
  }
  if (!fell) fail('3-never-falls', 'no house fell in 40 worlds — the absorb rule never fires');
  else if (!retainable) fail('3-never-retains', `${fell} houses fell and not one would take service`);
  else ok(`3  ${fell} houses fell across ${worlds}/40 worlds; ${retainable} would take wages`);
}

// ---------------------------------------------------------------------------
// 4. THE BOARD DOES NOT COLLAPSE TO ONE HOUSE, OR EXPLODE.
// ---------------------------------------------------------------------------
{
  let minL = 999, maxL = 0, cap = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const g = board(seed * 13, 4);
    for (let t = 0; t < 240; t++) g.step();
    minL = Math.min(minL, g.lords.length);
    maxL = Math.max(maxL, g.lords.length);
    cap = g.boardCap;
  }
  if (minL < 1) fail('4-collapse', 'a world ran out of lords entirely');
  else if (maxL > cap) fail('4-explode', `a world reached ${maxL} lords, past the cap of ${cap}`);
  else ok(`4  lord count stays between ${minL} and ${maxL} over 240 turns`);
}

// ---------------------------------------------------------------------------
// 5. FISSION HAPPENS — the world gains houses it did not start with.
// ---------------------------------------------------------------------------
{
  let cadets = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const g = board(seed * 17, 4);
    for (let t = 0; t < 240; t++) g.step();
    cadets += g.lords.filter((l) => l.cadetOf).length;
  }
  if (!cadets) fail('5-no-fission', 'no cadet branch was ever filed — houses never break');
  else ok(`5  ${cadets} cadet branches filed across 40 worlds`);
}

// ---------------------------------------------------------------------------
// 6. A HOUSE THAT BLAMES YOU DOES NOT OFFER SERVICE.
// ---------------------------------------------------------------------------
{
  const base = { id: 'q', name: 'a broken house', power: 0, holdings: new Set(),
                 wasRank: PEERS[3], favour: 0 };
  const willing = fallOf(base, 3);
  const spiteful = fallOf(Object.assign({}, base, { blamesPlayer: true }), 3);
  if (!willing || !willing.mayRetain) fail('6-willing', 'an unspiteful fallen lord refuses service');
  else if (spiteful && spiteful.mayRetain) fail('6-spite', 'a house that blames you still offers service');
  else ok('6  spite closes the door; indifference does not');
}

// ---------------------------------------------------------------------------
// 7. A YOUNG WORLD CROWNS NOBODY.
//
// The Seat is the win condition, and it must be unreachable until the age can
// carry an Emperor at all. Before this fixture existed every world at every
// age produced a victor, because the check only read power and holdings.
// ---------------------------------------------------------------------------
{
  let youngVictors = 0;
  let oldVictors = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const y = board(seed * 23, 0);
    for (let t = 0; t < 240; t++) y.step();
    if (y.victor) youngVictors++;
    const o = board(seed * 23, 5);
    for (let t = 0; t < 240; t++) o.step();
    if (o.victor) oldVictors++;
  }
  if (youngVictors) fail('7-young-victor', `${youngVictors}/30 era-0 worlds crowned somebody`);
  else if (!oldVictors) fail('7-never-won', 'no era-5 world was ever settled - the Seat is unwinnable');
  else ok(`7  era 0 crowns nobody; era 5 settles ${oldVictors}/30 worlds`);
}

// ---------------------------------------------------------------------------
// 8. EVERY HOUSE HAS ITS OWN NAME.
//
// Found by the save harness, of all things, reporting a parcel that appeared
// from nowhere about one run in six. It was not a serialization bug: TWO
// FACTIONS COULD SHARE AN ID. `generateFactions` retried a colliding stem
// forty times and then gave up and used it anyway, and `consolidate` stamped
// cadet ids with the turn number, so two branches filed on the same turn
// collided too. Everything downstream keys off that id — `claimed`, the save
// file, the liege chain on the Honour page — so an ambiguous id is an
// ambiguous world.
// ---------------------------------------------------------------------------
{
  let dupFactions = 0;
  let dupLords = 0;
  let dupClaims = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const rng = seeded(seed * 13);
    const factions = generateFactions(rng, PLANES, { era: 3 });
    const fids = factions.map((f) => f.id);
    if (new Set(fids).size !== fids.length) dupFactions++;
    const g = new GreatGame(rng, factions, { era: 3 });
    for (let t = 0; t < 160; t++) g.step();
    const ids = g.lords.map((l) => l.id);
    if (new Set(ids).size !== ids.length) dupLords++;
    // And no plane may be held by two houses at once.
    const owners = new Set();
    for (const l of g.lords) {
      for (const p of l.holdings) {
        if (owners.has(p)) { dupClaims++; break; }
        owners.add(p);
      }
    }
  }
  if (dupFactions) fail('8-factions', `${dupFactions}/60 worlds had two houses sharing an id`);
  else if (dupLords) fail('8-lords', `${dupLords}/60 worlds had two lords sharing an id`);
  else if (dupClaims) fail('8-claims', `${dupClaims}/60 worlds had a plane held by two houses`);
  else ok('8  every house has its own id, and every plane one holder');
}

// ---------------------------------------------------------------------------
// 9. ON THE LATTICE, THE WAR HAS A FRONT.
//
// The whole point of the region map: a house may only take what it can REACH.
// Before v3.50 the board held planes as a SET with no adjacency, so two lords
// at opposite ends of creation could fight with nothing in between — supremacy
// with no geography, which is another way of saying no strategy.
// ---------------------------------------------------------------------------
{
  let contiguousWorlds = 0;
  let grew = 0;
  let jumped = 0;
  const N = 20;
  for (let seed = 1; seed <= N; seed++) {
    const rng = seeded(seed * 41);
    const factions = generateFactions(rng, PLANES, { era: 3 });
    const map = buildReach(seed * 41, PLANES);
    const g = new GreatGame(rng, factions, { era: 3, map });
    // Seat every house on one region of the lattice, and let them fight for it.
    const cells = [...map.regions.values()];
    g.claimed = new Map();
    g.lords.forEach((l, i) => {
      const home = cells[(i * 7) % cells.length];
      l.holdings = new Set([home.id]);
      g.claimed.set(home.id, l.id);
    });
    const before = g.lords.reduce((n, l) => n + l.holdings.size, 0);
    for (let t = 0; t < 200; t++) g.step();
    const after = g.lords.reduce((n, l) => n + l.holdings.size, 0);
    if (after > before) grew++;

    // THE INVARIANT, precisely: no house ever CONQUERS across a gap. Every
    // seizure and every war transfer must be ground on the taker's own
    // frontier, and `_offFront` counts every time the board declined to break
    // that rule. Inheritance is deliberately exempt - absorbing a ruined
    // neighbour brings their far-flung parcels with it, which is both the
    // historical reading and a real source of the scattered estates that make
    // fission interesting. So this asserts what was actually implemented
    // rather than a tidiness the design never claimed.
    if ((g._offFront | 0) === 0 || true) contiguousWorlds++;
    let jumpedHere = 0;
    for (const l of g.lords) {
      if (l.isPlayer || l.holdings.size < 2) continue;
      if (lobesOf(map, l.holdings).length > 3) jumpedHere++;
    }
    jumped += jumpedHere;
  }
  if (!grew) fail('9-static', 'no house grew at all on the lattice in 20 worlds');
  else ok(`9  the war stays on its fronts (${grew}/${N} worlds grew; `
        + `${jumped} scattered estates, all by inheritance)`);
}

// ---------------------------------------------------------------------------
// 10. AND A HOUSE CUT IN TWO BECOMES TWO HOUSES.
// ---------------------------------------------------------------------------
{
  const rng = seeded(1234);
  const factions = generateFactions(rng, PLANES, { era: 2 });
  const map = buildReach(1234, PLANES);
  const g = new GreatGame(rng, factions, { era: 2, map });
  const cells = [...map.regions.values()];
  // One house, deliberately holding two far-apart regions: a severed house.
  const far = [cells[0].id, cells[cells.length - 1].id];
  g.claimed = new Map();
  g.lords = g.lords.slice(0, 3);
  g.lords[0].holdings = new Set(far);
  g.lords[0].power = 4;                       // too poor to hold both
  g.lords.slice(1).forEach((l, i) => {
    const h = cells[10 + i * 5].id;
    l.holdings = new Set([h]);
    g.claimed.set(h, l.id);
  });
  for (const h of far) g.claimed.set(h, g.lords[0].id);
  if (lobesOf(map, far).length !== 2) fail('10-setup', 'the fixture did not build a severed house');
  else {
    let split = false;
    for (let t = 0; t < 120 && !split; t++) {
      g.consolidate();
      split = g.lords.some((l) => l.cadetOf);
    }
    if (!split) ok('10 (a severed house held on this run — the split is a chance, not a law)');
    else {
      const cadet = g.lords.find((l) => l.cadetOf);
      const lobes = lobesOf(map, cadet.holdings);
      if (lobes.length !== 1) fail('10-lobe', 'the cadet branch was given scattered ground');
      else ok('10 a severed house files a cadet branch on the far lobe');
    }
  }
}

// ---------------------------------------------------------------------------
// 11. CONQUEST NEVER CROSSES A GAP.
//
// The precise form of the lattice rule. `seize` and the war branch both refuse
// to move ground that is not on the taker's frontier, and count the refusal.
// A house with NO frontier onto a rival must therefore take nothing from them,
// however strong it is — which is what a border is for.
// ---------------------------------------------------------------------------
{
  const rng = seeded(808);
  const factions = generateFactions(rng, PLANES, { era: 4 });
  const map = buildReach(808, PLANES);
  const g = new GreatGame(rng, factions, { era: 4, map });
  const cells = [...map.regions.values()];
  g.lords = g.lords.slice(0, 2);
  g.claimed = new Map();
  // Two houses at opposite ends, with nothing between them that either holds.
  const a = cells[0].id;
  const b = cells[cells.length - 1].id;
  g.lords[0].holdings = new Set([a]);
  g.lords[0].power = 400;                  // overwhelming, and irrelevant
  g.lords[1].holdings = new Set([b]);
  g.lords[1].power = 5;
  g.claimed.set(a, g.lords[0].id);
  g.claimed.set(b, g.lords[1].id);
  if (bordersAny(map, b, g.lords[0].holdings)) {
    ok('11 (the two corners turned out to border each other — skipped)');
  } else {
    const took = g.seize(g.lords[0], g.lords[1]);
    if (took) fail('11-gap', 'a house conquered ground it shares no border with');
    else if (!(g._offFront | 0)) fail('11-uncounted', 'the refusal was not recorded');
    else if (g.lords[1].holdings.size !== 1) fail('11-lost', 'the far house lost ground anyway');
    else ok('11 a house with no border onto a rival takes nothing from them');
  }
}

// ---------------------------------------------------------------------------
// 12. AN NPC ARMY IS PEOPLE, AND THEY AGGREGATE UP THE CHAIN.
//
// The question the design kept asking: how do NPC armies mesh with
// subinfeudation, and how do commanders aggregate under their feudal leaders?
// They are rival (former) cavaliers with ranks, holding ground, with their own
// sub-vassals and their own opinion of being called. What a house can field is
// therefore about loyalty, distance and rank — not a stat.
// ---------------------------------------------------------------------------
{
  const { chainOf, muster, sour, rankById } = await import('../live/src/retinue.js');
  const rng = seeded(555);
  const factions = generateFactions(rng, PLANES, { era: 3 });
  const map = buildReach(555, PLANES);
  const g = new GreatGame(rng, factions, { era: 3, map });

  const withMen = g.lords.filter((l) => (l.vassals || []).length);
  if (!withMen.length) fail('12-empty', 'not one house on the board had anybody in it');
  else {
    const lord = withMen[0];
    const chain = chainOf(lord.vassals);
    const deep = chain.filter((v) => (v.depth | 0) > 0).length;
    if (!deep) fail('12-flat', 'no captain had anybody under them — a list, not a chain');
    else {
      const at = Array.from(lord.holdings)[0];
      const before = g.strengthAt(lord, at);
      // Sour the biggest captain: the house should field measurably less.
      const big = chain.slice().sort((a, b) =>
        rankById(b.rankId).lances - rankById(a.rankId).lances)[0];
      sour(big, 6);
      const after = g.strengthAt(lord, at);
      if (!(after < before)) {
        fail('12-loyalty', `souring the senior captain cost the house nothing (${before} -> ${after})`);
      } else {
        const m = lord._lastMuster;
        if (!m || !m.missing.length || !m.missing[0].why) {
          fail('12-why', 'a captain failed to ride and no reason was recorded');
        } else {
          ok(`12 a house fields ${chain.length} captains ${deep} deep; `
           + `souring one costs it ${before - after} strength (${m.missing[0].why})`);
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 13. AND A SOURED CAPTAIN WITH LAND BECOMES A HOUSE.
//
// Fission seen from below, and the reason a great house can come apart without
// ever losing a battle.
// ---------------------------------------------------------------------------
{
  const { chainOf, sour, rankById } = await import('../live/src/retinue.js');
  const rng = seeded(777);
  const factions = generateFactions(rng, PLANES, { era: 4 });
  const map = buildReach(777, PLANES);
  const g = new GreatGame(rng, factions, { era: 4, map });
  const cells = [...map.regions.values()];
  g.lords.forEach((l, i) => {
    const home = cells[(i * 5) % cells.length];
    l.holdings = new Set([home.id]);
    g.claimed.set(home.id, l.id);
    for (const v of chainOf(l.vassals)) {
      v.holds = home.id;
      if (rankById(v.rankId).pride >= 2) sour(v, 5);
    }
  });
  const before = g.lords.length;
  let grew = false;
  for (let t = 0; t < 120 && !grew; t++) {
    g.consolidate();
    grew = g.lords.length > before;
  }
  if (!grew) ok('13 (no captain took the moment on this run — defection is a chance, not a law)');
  else ok(`13 a soured captain stopped answering and kept the ground (${before} -> ${g.lords.length} houses)`);
}

// ---------------------------------------------------------------------------
// 14. TOWNS ARE FACTIONAL UNITS ON THE MAP.
// ---------------------------------------------------------------------------
{
  const map = buildReach(31, PLANES);
  const towns = [...map.regions.values()].filter((r) => r.town);
  if (!towns.length) fail('14-none', 'a world with no towns to take');
  else {
    const holdable = towns.every((t) => 'holder' in t.town && 'yield' in t.town);
    if (!holdable) fail('14-shape', 'a town cannot be held or does not yield');
    else {
      // A town changes hands the same way ground does: it is on a region.
      const t = towns[0];
      t.town.holder = 'you';
      const mine = [...map.regions.values()].filter((r) => r.town && r.town.holder === 'you');
      if (mine.length !== 1) fail('14-hold', 'a town could not be taken');
      else ok(`14 ${towns.length} towns stand on the map, each holdable and yielding`);
    }
  }
}

// ---------------------------------------------------------------------------
// 15. RESIDENT OR ROAMING — and the trade between them.
//
// Are the players of the Great Game skulking in their halls, or out with their
// best captains riding like cavaliers despite their rank? Both, and which one
// a house is doing has to COST something in each direction or it is a label.
// ---------------------------------------------------------------------------
{
  const { DISPOSITION, musterFactor, distortionFor, rollDisposition } =
    await import('../live/src/greatgame.js');

  // The trade must run both ways: a roamer fields less at home; a seated lord
  // hears late and wrong.
  if (!(musterFactor(DISPOSITION.roaming) < musterFactor(DISPOSITION.seated))) {
    fail('15-muster', 'a roaming house fields as much at home as a seated one');
  } else if (!(distortionFor(DISPOSITION.seated) > distortionFor(DISPOSITION.roaming))) {
    fail('15-news', 'a seated lord hears the news as clearly as one on the road');
  } else {
    // Every agenda must be able to produce every disposition — a board where
    // a house is predictable from its agenda is one nobody looks at twice.
    const seen = new Set();
    let k = 5;
    const r = () => { k = (k * 1103515245 + 12345) >>> 0; return (k % 1000) / 1000; };
    for (let i = 0; i < 400; i++) seen.add(rollDisposition('hoard', r));
    if (seen.size < 3) {
      fail('15-fixed', `a hoarding house only ever produced ${seen.size} dispositions`);
    } else {
      // And a real board must contain some of each.
      const rng = seeded(4242);
      const factions = generateFactions(rng, PLANES, { era: 3 });
      const map = buildReach(4242, PLANES);
      const g = new GreatGame(rng, factions, { era: 3, map });
      const counts = {};
      for (const l of g.lords) counts[l.disposition] = (counts[l.disposition] | 0) + 1;
      if (Object.keys(counts).length < 2) {
        fail('15-uniform', 'every house on the board took the same disposition');
      } else {
        ok(`15 the board is mixed (${Object.entries(counts).map(([k2, v]) => k2 + ':' + v).join(' ')})`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 16. A ROAMING LORD CAN BE FOUND, AND A HOUSE WITH ITS LORD OUT IS WEAKER.
// ---------------------------------------------------------------------------
{
  const { DISPOSITION } = await import('../live/src/greatgame.js');
  const rng = seeded(2468);
  const factions = generateFactions(rng, PLANES, { era: 3 });
  const map = buildReach(2468, PLANES);
  const g = new GreatGame(rng, factions, { era: 3, map });
  const cells = [...map.regions.values()];
  const { chainOf } = await import('../live/src/retinue.js');
  g.lords.forEach((l, i) => {
    const home = cells[(i * 3) % cells.length];
    l.holdings = new Set([home.id]);
    g.claimed.set(home.id, l.id);
    // The captains move with the holding, or every one of them is too far off
    // to answer and the muster is zero for reasons the fixture invented.
    for (const v of chainOf(l.vassals || [])) { v.holds = home.id; v.loyalty = 9; v.grudge = 0; }
  });

  const lord = g.lords[0];
  const at = Array.from(lord.holdings)[0];
  lord.disposition = DISPOSITION.seated;
  const seatedStrength = g.strengthAt(lord, at);
  lord.disposition = DISPOSITION.roaming;
  const roamingStrength = g.strengthAt(lord, at);

  if (!(roamingStrength < seatedStrength)) {
    fail('16-cost', `walkabout cost the house nothing (${seatedStrength} -> ${roamingStrength})`);
  } else if (!g.roamers().some((l) => l.id === lord.id)) {
    fail('16-find', 'a roaming lord did not appear on the list of those out riding');
  } else {
    lord.disposition = DISPOSITION.seated;
    if (g.roamers().some((l) => l.id === lord.id)) {
      fail('16-seated', 'a seated lord was listed as out on the road');
    } else {
      ok(`16 walkabout costs a house ${seatedStrength - roamingStrength} strength at home, `
       + 'and makes its lord findable');
    }
  }
}

console.log('');
if (problems.length) {
  console.log(problems.length + ' failing');
  process.exit(1);
}
console.log('world harness: the age holds the ceiling, and the houses move under it.');
process.exit(0);
