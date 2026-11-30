// v1240 harness - TRUE PLANE MOVES (Douglas via Copilot, 2026-11-17 22:57):
// "make sure the player isn't translated to other planes of existence suddenly
// due to any glitches ... make sure all plane-moves are logical"; at the start
// on the Material it "briefly say they went to one of the fancy planes ... yet
// they were going elsewhere in material plane".
// MEASURED before the fix (_out/muse-v1240-resume/probe_plane_doors.txt,
// probe_section_cost.txt): a first-plane moongate open at turn 0 threw to
// plane 48/50 while saying "1 plane at a stride"; every same-plane section
// gate replayed a full plane arrival (+35 essence, +15 shield, a Great Game
// turn, planesRidden++, the 3.2s banner) - ping-ponging gates farmed all five.
import { installDom } from './domstub.mjs';
installDom();
const REACH = await import('../live/src/reach.js');
const fs = await import('node:fs');
let bad = 0;
const ok = (m) => console.log('  ok  ' + m);
const fail = (m, d) => { bad++; console.log(`  FAIL ${m} ${d || ''}`); };
console.log('v1240 harness');

const FAKE = ['material', 'fire', 'frost', 'shadow', 'verdant', 'caverns', 'bureau', 'nodes', 'seal']
  .map((id, i) => ({ id, name: id, arcana: 'verdure', depth: i + 1 }));
const lcg = (seed) => { let k = seed >>> 0; return () => { k = (Math.imul(k, 1103515245) + 12345) >>> 0; return (k % 10000) / 10000; }; };

// 1. THE MOONGATE'S STRIDE - its own lore says 1-4 planes (data.moongateReach);
//    the lattice throw used to pick ANY plane in the book.
{
  const map = REACH.buildReach(5, FAKE);
  const from = REACH.regionsOf(map, 'material')[0].id;
  const idx = (id) => FAKE.findIndex((p) => p.id === REACH.regionAt(map, id).realm);
  const landed = new Set();
  let inStride = true;
  for (let i = 0; i < 60; i++) {
    const to = REACH.arrivalFor(map, from, 'moongate', lcg(1000 + i * 37), FAKE);
    landed.add(idx(to));
    if (!(idx(to) >= 1 && idx(to) <= 4)) inStride = false;
  }
  REACH.setMoongateStride(false);
  const wild = REACH.arrivalFor(map, from, 'moongate', () => 0.99, FAKE);
  REACH.setMoongateStride(true);
  if (inStride && landed.size >= 2 && idx(wild) === FAKE.length - 1)
    ok(`1 a moongate throws its lore's stride (planes 1-4 deeper: landed ${[...landed].sort().join(',')}), still blind within it; knob off restores the any-plane throw of 12.39 (index ${idx(wild)})`);
  else fail('1 moongate stride', JSON.stringify({ landed: [...landed], inStride, wild: idx(wild) }));
}

// 2. THE RIFT LANDS ON A PLANE - anywhere, as its fiction says, but a plane:
//    never a Reach cell with a plane level built on top of it.
{
  const map = REACH.buildReach(7, FAKE);
  const from = REACH.regionsOf(map, 'material')[0].id;
  let clean = true; const realms = new Set();
  for (let i = 0; i < 80; i++) {
    const to = REACH.arrivalFor(map, from, 'ley', lcg(5000 + i * 91), FAKE);
    const r = REACH.regionAt(map, to);
    realms.add(r && r.realm);
    if (!r || r.realm === 'reach' || to === from) clean = false;
  }
  if (clean && realms.size >= 3)
    ok(`2 a ley rift lands on a plane every time (80 throws, ${realms.size} realms, never the Reach, never home) - anywhere, but somewhere a plane level can honestly stand`);
  else fail('2 ley lands', JSON.stringify({ clean, realms: [...realms] }));
}

// Full-Game boots for the sayings and the section ledger.
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
function boot(seed) {
  globalThis.__riderDom.resetListeners();
  const g = new Game(globalThis.__riderDom.canvas);
  g.loop = () => {}; g.render = () => {};
  g.newRun(MOUNTS[0], { seed });
  let n = 0;
  while (g.state === 'booting' && n++ < 400) g.tickBoot();
  return g;
}
function tapLogs(g) {
  const logs = [];
  const p0 = g.pushLog.bind(g);
  g.pushLog = (t, c) => { logs.push(String(t)); return p0(t, c); };
  return logs;
}

// 3. THE MOONGATE SAYS WHERE IT THREW YOU (seed 12345: open at turn 0;
//    12.39 said "1 plane" and landed on plane 48, The Winded Pan).
{
  const g = boot(12345);
  const logs = tapLogs(g);
  let said = null, d = -1;
  if (g.state === 'play' && g.moongate) {
    g.player.x = g.moongate.x; g.player.y = g.moongate.y;
    g.checkTileEvents();
    d = g.depth;
    said = logs.find((l) => /moongate/i.test(l)) || null;
  }
  if (d >= 1 && d <= 4 && said && g.planeDef && said.includes(g.planeDef.name))
    ok(`3 the first-plane moongate now lands within its stride (depth ${d}, ${g.planeDef.name}) and says so: "${said}"`);
  else fail('3 moongate say', JSON.stringify({ d, said, plane: g.planeDef && g.planeDef.id, hasGate: !!g.moongate }));
}

// 4. A SECTION IS NOT A PLANE - riding sideways inside the Material pays no
//    endowment, raises no shield, moves no board, splashes no banner.
{
  const g = boot(12345);
  const logs = tapLogs(g);
  g.planeBanner = 0;
  const before = { e: g.essence, s: g.player.buffs.shield, r: g.register.planesRidden, t: g.greatGame && g.greatGame.turn };
  const crossed = g.state === 'play' && g.crossBorder('left', 0) && g.crossBorder('right', 0);
  const after = { e: g.essence, s: g.player.buffs.shield, r: g.register.planesRidden, t: g.greatGame && g.greatGame.turn };
  const splashed = logs.some((l) => /^Plane \d+:/.test(l));
  if (crossed && JSON.stringify(before) === JSON.stringify(after) && g.planeBanner === 0 && !splashed
      && g.planeDef && g.planeDef.id === 'material' && g.depth === 0)
    ok(`4 two gate crossings inside the Material changed only the ground: essence ${after.e}, shield ${after.s}, board turn ${after.t}, planes ridden ${after.r} - all as at boot, no splash, no "Plane 1:" (12.39 paid +70/+30, two board turns and two banners)`);
  else fail('4 section arrival', JSON.stringify({ crossed, before, after, banner: g.planeBanner, splashed }));
}

// 5. KNOB OFF IS 12.39 - every section a fresh plane arrival again.
{
  REACH.setSectionArrival(false);
  const g = boot(12345);
  g.planeBanner = 0;
  const e0 = g.essence;
  const crossed = g.state === 'play' && g.crossBorder('left', 0);
  const paid = g.essence - e0;
  REACH.setSectionArrival(true);
  if (crossed && paid > 0 && g.planeBanner === 3.2)
    ok(`5 REACH.setSectionArrival(false) restores 12.39 exactly: the crossing paid ${paid} essence and raised the 3.2s plane banner`);
  else fail('5 section knob', JSON.stringify({ crossed, paid, banner: g.planeBanner }));
}

// 6. WIRED - one flag, read at each grant; the crossing sentence still spoken.
{
  const src = fs.readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
  const rsrc = fs.readFileSync(new URL('../live/src/reach.js', import.meta.url), 'utf8');
  const n = (src.match(/_sectionMove/g) || []).length;
  if (n >= 8 && src.includes('REACH.sectionArrivalOn()') && rsrc.includes('V1240_MOONGATE_STRIDE') && rsrc.includes('V1240_LEY_PLANES'))
    ok(`6 wired: crossBorder arms _sectionMove and _surveyPlane/_populatePlane read it at ${n} sites (endowment, visits, banner, the board's turn, the sayings); reach carries both arrival knobs`);
  else fail('6 wired', JSON.stringify({ n }));
}

console.log(bad ? `v1240 FAILED ${bad}` : 'v1240 OK 6');
process.exitCode = bad ? 1 : 0;
